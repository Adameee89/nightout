import os
import re
import sys
import asyncio
from datetime import datetime, timedelta, timezone

import httpx
from playwright.async_api import async_playwright
from supabase import create_client, Client

from gemini_extract import extract_event, encode_caption

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
STORAGE_BUCKET = "club-posts"


def get_supabase_client() -> Client | None:
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        print("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment")
        return None
    return create_client(url, key)


def upsert_posts(supabase: Client, rows: list[dict]) -> None:
    if not rows:
        return
    result = supabase.table("club_posts").upsert(rows, on_conflict="shortcode").execute()
    print(f"  Upserted {len(result.data)} posts")


def upload_image(supabase: Client, handle: str, filename: str, image_url: str) -> str | None:
    """Download image_url, upload to Supabase Storage, return public URL."""
    try:
        resp = httpx.get(image_url, follow_redirects=True, timeout=30)
        resp.raise_for_status()
        content = resp.content
        content_type = resp.headers.get("content-type", "image/jpeg")

        ext = "jpg"
        if "png" in content_type:
            ext = "png"
        elif "webp" in content_type:
            ext = "webp"

        path = f"{handle}/{filename}.{ext}"
        supabase.storage.from_(STORAGE_BUCKET).upload(
            path=path,
            file=content,
            file_options={"content-type": content_type, "upsert": "true"},
        )
        public_url = f"{SUPABASE_URL}/storage/v1/object/public/{STORAGE_BUCKET}/{path}"
        print(f"    Uploaded -> {path}")
        return public_url
    except Exception as e:
        print(f"    Image upload failed for {filename}: {e}")
        return None


async def scrape_profile(handle: str, limit: int = 5, browser_context=None) -> tuple[list[dict], str]:
    """Scrape recent Instagram posts + profile picture from a public profile using Playwright."""
    if browser_context is None:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context(
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                ),
                locale="en-US",
            )
            return await _do_scrape(context, handle, limit)
    else:
        return await _do_scrape(browser_context, handle, limit)


async def _has_login_form(page) -> bool:
    """Check if the page has a visible Instagram login form."""
    url = page.url.lower()
    if "accounts/login" in url or "login" in url:
        return True
    try:
        has_email = await page.evaluate("document.querySelector('input[name=\"email\"]') !== null")
        has_pass = await page.evaluate("document.querySelector('input[name=\"pass\"]') !== null")
        return has_email and has_pass
    except:
        return False


async def login_if_needed(page) -> bool:
    """Check if we're on a login page and log in if credentials are available."""
    if not await _has_login_form(page):
        return True
    username = os.getenv("INSTA_USER")
    password = os.getenv("INSTA_PASS")
    if not username or not password:
        print("  Login required but INSTA_USER/INSTA_PASS not set")
        return False
    print("  Logging in...")
    try:
        await page.fill('input[name="email"]', username, timeout=5000)
        await page.fill('input[name="pass"]', password, timeout=5000)
        await page.keyboard.press("Enter")
        await page.wait_for_timeout(12000)
    except Exception as e:
        print(f"  Login fill failed: {e}")
        return False
    # dismiss dialogs
    for text in ["Not now", "Not Now", "Save Info"]:
        try:
            btn = await page.wait_for_selector(f'button:has-text("{text}")', timeout=3000)
            if btn:
                await btn.click()
                await page.wait_for_timeout(2000)
        except:
            pass
    return not await _has_login_form(page)


async def _do_scrape(context, handle: str, limit: int) -> tuple[list[dict], str]:
    page = await context.new_page()

    # Visit Instagram home first to establish session
    # (some profiles redirect to login if accessed directly)
    try:
        await page.goto("https://www.instagram.com/", timeout=20000, wait_until="domcontentloaded")
        await page.wait_for_timeout(5000)
    except Exception:
        pass

    # If there's a login form on the home page, fill it
    await login_if_needed(page)

    # Navigate to the profile
    await page.goto(f"https://www.instagram.com/{handle}/", timeout=30000, wait_until="domcontentloaded")
    await page.wait_for_timeout(12000)

    # if redirected to login, try to authenticate
    if await _has_login_form(page):
        await login_if_needed(page)
        try:
            await page.goto(f"https://www.instagram.com/{handle}/", timeout=30000, wait_until="domcontentloaded")
            await page.wait_for_timeout(10000)
        except Exception:
            pass

    # -- extract profile picture from og:image meta --
    profile_pic_url = await page.evaluate("""
        () => {
            const meta = document.querySelector('meta[property="og:image"]');
            return meta ? meta.getAttribute('content') || '' : '';
        }
    """)

    # -- extract posts from DOM --
    posts = await page.evaluate(f"""
        () => {{
            const links = document.querySelectorAll('a[href*="/p/"]');
            const seen = new Set();
            const results = [];
            for (const link of links) {{
                const m = link.href.match(/\\/p\\/([^\\/]+)/);
                if (!m || seen.has(m[1])) continue;
                seen.add(m[1]);
                if (results.length >= {limit}) break;
                const img = link.querySelector('img');
                results.push({{
                    shortcode: m[1],
                    image_url: img ? img.src : '',
                }});
            }}
            return results;
        }}
    """)

    await page.close()

    # -- scrape each post page for caption and timestamp --
    for p in posts:
        shortcode = p["shortcode"]
        try:
            pp = await context.new_page()
            await pp.goto(f"https://www.instagram.com/p/{shortcode}/", timeout=20000, wait_until="domcontentloaded")
            await pp.wait_for_timeout(5000)

            og_desc, pub_time = await pp.evaluate("""
                () => {
                    const d = document.querySelector('meta[property="og:description"]');
                    const og = d ? d.getAttribute('content') || '' : '';
                    const p = document.querySelector('meta[property="article:published_time"]');
                    const pt = p ? p.getAttribute('content') || '' : '';
                    return [og, pt];
                }
            """)

            p["caption"] = _parse_caption(og_desc)
            if pub_time:
                p["post_date"] = pub_time
            await pp.close()
        except Exception as e:
            print(f"    Could not scrape post {shortcode}: {e}")
            p["caption"] = None

        # fallback date
        if not p.get("post_date"):
            p["post_date"] = datetime.now(timezone.utc).isoformat()

        await asyncio.sleep(1.5)

    return posts, profile_pic_url


def _parse_caption(og_text: str) -> str | None:
    """Extract caption text from og:description meta content."""
    if not og_text:
        return None
    idx = og_text.find(': "')
    if idx == -1:
        return None
    cap = og_text[idx + 3:]
    cap = cap.strip()
    if cap.endswith('".'):
        cap = cap[:-2]
    elif cap.endswith('"'):
        cap = cap[:-1]
    cap = cap.strip()
    return cap if cap else None


MONTHS_SR = {
    "januar": 1, "jan": 1, "januara": 1,
    "februar": 2, "feb": 2, "februara": 2,
    "mart": 3, "marta": 3, "mar": 3,
    "april": 4, "apr": 4, "aprila": 4,
    "maj": 5, "maja": 5,
    "jun": 6, "juna": 6,
    "jul": 7, "jula": 7,
    "avgust": 8, "avg": 8, "avgusta": 8,
    "septembar": 9, "sep": 9, "septembra": 9,
    "oktobar": 10, "okt": 10, "oktobra": 10,
    "novembar": 11, "nov": 11, "novembra": 11,
    "decembar": 12, "dec": 12, "decembra": 12,
}

MONTHS_EN = {
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
}

WEEKDAYS = {
    "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
    "friday": 4, "saturday": 5, "sunday": 6,
    "ponedeljak": 0, "utorak": 1, "srijeda": 2, "cetvrtak": 3,
    "petak": 4, "subota": 5, "nedelja": 6, "nedjelja": 6,
}


def _next_weekday(target: int) -> datetime:
    """Return the next occurrence of a given weekday (0=Monday) from today."""
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    days_ahead = target - today.weekday()
    if days_ahead <= 0:
        days_ahead += 7
    return today + timedelta(days=days_ahead)


def _extract_event_date(caption: str | None) -> str | None:
    """Try to extract an event date from a post caption.

    Returns ISO datetime string or None.
    """
    if not caption:
        return None
    text = caption.lower().strip()
    now = datetime.now(timezone.utc)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    # -- exact relative keywords --
    if re.search(r'\bve[čc]eras\b', text) or re.search(r'\btonight\b', text):
        return now.isoformat()
    if re.search(r'\bsutra\b', text) or re.search(r'\btomorrow\b', text):
        return (today + timedelta(days=1)).isoformat()
    if re.search(r'\bprekosutra\b', text) or re.search(r'\bday after tomorrow\b', text):
        return (today + timedelta(days=2)).isoformat()

    # -- this / next weekday pattern (English) --
    m = re.search(r'(this|next|coming)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)', text)
    if m:
        direction, day_name = m.group(1), m.group(2)
        target = WEEKDAYS[day_name]
        base = today
        if direction == "next":
            base += timedelta(days=7)
        days_ahead = target - base.weekday()
        if days_ahead <= 0:
            days_ahead += 7
        return (base + timedelta(days=days_ahead)).isoformat()

    # -- ovog / sledeceg / iduceg petak / subota (Serbian weekday) --
    m = re.search(r'(ovog|slede[ćc]eg|idu[ćc]eg|narednog)\s+(ponedeljak|utorak|srijeda|cetvrtak|petak|subota|nedelja|nedjelja)', text)
    if m:
        direction, day_name = m.group(1), m.group(2)
        target = WEEKDAYS[day_name]
        base = today
        if direction != "ovog":
            base += timedelta(days=7)
        days_ahead = target - base.weekday()
        if days_ahead <= 0:
            days_ahead += 7
        return (base + timedelta(days=days_ahead)).isoformat()

    # -- petak / subota alone (assume nearest upcoming) --
    for day_name in ["petak", "subota", "friday", "saturday"]:
        if re.search(r'\b' + day_name + r'\b', text):
            target = WEEKDAYS[day_name]
            days_ahead = target - today.weekday()
            if days_ahead <= 0:
                days_ahead += 7
            return (today + timedelta(days=days_ahead)).isoformat()

    # -- "15. jun" / "15. jun 2024" / "15.06." / "15.06.2024" (Serbian) --
    m = re.search(r'(\d{1,2})\.\s*(januar|jan|februar|feb|mart|mar|april|apr|maj|jun|jul|avgust|avg|septembar|sep|oktobar|okt|novembar|nov|decembar|dec)\.?\s*(\d{4})?', text)
    if m:
        day = int(m.group(1))
        month = MONTHS_SR[m.group(2)]
        year = int(m.group(3)) if m.group(3) else today.year
        try:
            return datetime(year, month, day, tzinfo=timezone.utc).isoformat()
        except ValueError:
            pass

    # -- "15.06." or "15.06.2024" --
    m = re.search(r'(\d{1,2})\.(\d{1,2})\.(\d{4})?', text)
    if m:
        day = int(m.group(1))
        month = int(m.group(2))
        year = int(m.group(3)) if m.group(3) else today.year
        try:
            return datetime(year, month, day, tzinfo=timezone.utc).isoformat()
        except ValueError:
            pass

    # -- "June 15" / "June 15th" / "15 June" (English) --
    m = re.search(r'(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})(st|nd|rd|th)?', text)
    if m:
        month = MONTHS_EN[m.group(1)]
        day = int(m.group(2))
        try:
            return datetime(today.year, month, day, tzinfo=timezone.utc).isoformat()
        except ValueError:
            pass

    m = re.search(r'(\d{1,2})(st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)', text)
    if m:
        day = int(m.group(1))
        month = MONTHS_EN[m.group(3)]
        try:
            return datetime(today.year, month, day, tzinfo=timezone.utc).isoformat()
        except ValueError:
            pass

    return None


async def main():
    supabase = get_supabase_client()
    if not supabase:
        sys.exit(1)

    clubs_response = (
        supabase.table("clubs")
        .select("id, instagram_handle, logo_url")
        .neq("instagram_handle", "")
        .neq("instagram_handle", None)
        .execute()
    )
    clubs = clubs_response.data
    if not clubs:
        print("No clubs with instagram_handle found in database")
        sys.exit(0)

    print(f"Found {len(clubs)} clubs with Instagram handles\n", flush=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            ),
            locale="en-US",
        )

        for club in clubs:
            handle = club["instagram_handle"].lstrip("@")
            club_id = club["id"]
            print(f"{'='*60}", flush=True)
            print(f"@{handle} (uuid: {club_id[:8]}...)", flush=True)
            print(f"{'='*60}", flush=True)

            try:
                posts_data, profile_pic_url = await asyncio.wait_for(
                    scrape_profile(handle, browser_context=context),
                    timeout=120,
                )
            except asyncio.TimeoutError:
                print(f"  TIMEOUT scraping @{handle}", flush=True)
                continue
            except Exception as e:
                print(f"  Error: {e}", flush=True)
                continue

            # rehost post images through Supabase Storage (bypasses IG CORP block)
            for post in posts_data:
                orig_url = post.get("image_url", "")
                if orig_url:
                    storage_url = upload_image(supabase, handle, post["shortcode"], orig_url)
                    if storage_url:
                        post["image_url"] = storage_url

                # Gemini event extraction from caption + image
                caption = post.get("caption")
                image_url = post.get("image_url", "")
                extracted = extract_event(caption, image_url)
                post["caption"] = encode_caption(caption, extracted)
                if extracted.get("isEvent"):
                    name = extracted.get("eventName") or "Unnamed"
                    print(f"    [gemini] Event detected: {name}")
                else:
                    print(f"    [gemini] No event")

                await asyncio.sleep(1)

            # rehost logo and update club
            if profile_pic_url:
                logo_storage_url = upload_image(supabase, handle, "logo", profile_pic_url)
                if logo_storage_url:
                    profile_pic_url = logo_storage_url
                current_logo = club.get("logo_url") or ""
                if profile_pic_url != current_logo:
                    supabase.table("clubs").update({"logo_url": profile_pic_url}).eq("id", club_id).execute()
                    print(f"  Logo updated")
                else:
                    print(f"  Logo already matches")

            for i, post in enumerate(posts_data):
                post["club_id"] = club_id
                post["instagram_handle"] = handle
                cap = (post.get("caption") or "")[:60]
                try:
                    print(f"  [{i+1}/{len(posts_data)}] {post['shortcode']} - {post['post_date'][:10]} - {cap}...", flush=True)
                except:
                    print(f"  [{i+1}/{len(posts_data)}] {post['shortcode']} - {post['post_date'][:10]} - (caption with special chars)...", flush=True)

            if posts_data:
                upsert_posts(supabase, posts_data)
            else:
                print("  No posts found")

            await asyncio.sleep(3)

        await browser.close()

    print("\nDone!")


if __name__ == "__main__":
    asyncio.run(main())
