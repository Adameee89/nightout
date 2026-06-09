import os, sys, asyncio, httpx
from datetime import datetime, timezone
from playwright.async_api import async_playwright, TimeoutError
from supabase import create_client

SUPABASE_URL = "https://czufhtdogxjqwijqdbpl.supabase.co"
SERVICE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6dWZodGRvZ3hqcXdpanFkYnBsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDgzMTgzMSwiZXhwIjoyMDk2NDA3ODMxfQ.HhtKVsIsuorbfMhtmPEFmx2RGuvobK5HdFic7Cd5Jb8"
STORAGE_BUCKET = "club-posts"

supabase = create_client(SUPABASE_URL, SERVICE_KEY)

NEW_HANDLES = [
    "freestylerbelgrade_official",
    "leto_belgrade",
    "komitet_betonhala",
    "hypebelgrade",
    "the_bank_belgrade",
    "club_werige",
    "atlantisgarden",
    "plitviceclub",
    "cubalibre_nightclub",
]

def upload_image(handle, filename, image_url):
    try:
        resp = httpx.get(image_url, follow_redirects=True, timeout=30)
        resp.raise_for_status()
        content = resp.content
        ct = resp.headers.get("content-type", "image/jpeg")
        ext = "jpg"
        if "png" in ct: ext = "png"
        elif "webp" in ct: ext = "webp"
        path = f"{handle}/{filename}.{ext}"
        supabase.storage.from_(STORAGE_BUCKET).upload(
            path=path, file=content,
            file_options={"content-type": ct, "upsert": "true"},
        )
        return f"{SUPABASE_URL}/storage/v1/object/public/{STORAGE_BUCKET}/{path}"
    except Exception as e:
        print(f"    Upload failed: {e}")
        return None

def parse_caption(og_text):
    if not og_text: return None
    idx = og_text.find(': "')
    if idx == -1: return None
    cap = og_text[idx + 3:].strip()
    if cap.endswith('".'): cap = cap[:-2]
    elif cap.endswith('"'): cap = cap[:-1]
    cap = cap.strip()
    return cap if cap else None

async def try_login(page):
    url = page.url.lower()
    if "login" not in url:
        return True
    username = os.getenv("INSTA_USER", "goodrealstories")
    password = os.getenv("INSTA_PASS", "Fulespapir13579")
    if not username or not password:
        return False
    print("  Logging in...", flush=True)
    await page.wait_for_timeout(3000)
    try:
        await page.fill('input[name="email"]', username, timeout=5000)
        await page.fill('input[name="pass"]', password, timeout=5000)
        await page.keyboard.press("Enter")
        await page.wait_for_timeout(10000)
    except:
        return False
    for text in ["Not now", "Not Now", "Save Info"]:
        try:
            btn = await page.wait_for_selector(f'button:has-text("{text}")', timeout=3000)
            if btn:
                await btn.click()
                await page.wait_for_timeout(2000)
        except: pass
    url2 = page.url.lower()
    return "login" not in url2

async def scrape_club(handle, club_id):
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
            locale="en-US",
        )
        page = await context.new_page()
        print(f"\n{'='*60}", flush=True)
        print(f"@{handle}", flush=True)
        print(f"{'='*60}", flush=True)

        # Try to go directly to profile
        ok = False
        try:
            await page.goto(f"https://www.instagram.com/{handle}/", timeout=20000, wait_until="domcontentloaded")
            await page.wait_for_timeout(8000)
            ok = True
        except Exception as e:
            print(f"  Initial load: {e}", flush=True)

        if ok and "login" in page.url.lower():
            logged_in = await try_login(page)
            if logged_in:
                try:
                    await page.goto(f"https://www.instagram.com/{handle}/", timeout=20000, wait_until="domcontentloaded")
                    await page.wait_for_timeout(8000)
                except:
                    pass

        print(f"  URL: {page.url[:70]}", flush=True)

        profile_pic_url = await page.evaluate("""
            () => {
                const m = document.querySelector('meta[property="og:image"]');
                return m ? m.getAttribute('content') || '' : '';
            }
        """)

        posts = await page.evaluate("""
            () => {
                const links = document.querySelectorAll('a[href*="/p/"]');
                const seen = new Set();
                const results = [];
                for (const link of links) {
                    const m = link.href.match(/\\/p\\/([^\\/]+)/);
                    if (!m || seen.has(m[1])) continue;
                    seen.add(m[1]);
                    if (results.length >= 5) break;
                    const img = link.querySelector('img');
                    results.push({
                        shortcode: m[1],
                        image_url: img ? img.src : '',
                    });
                }
                return results;
            }
        """)

        print(f"  Found {len(posts)} posts", flush=True)
        await page.close()

        for post in posts:
            sc = post["shortcode"]
            try:
                pp = await context.new_page()
                await pp.goto(f"https://www.instagram.com/p/{sc}/", timeout=15000, wait_until="domcontentloaded")
                await pp.wait_for_timeout(4000)
                og_desc, pub_time = await pp.evaluate("""
                    () => {
                        const d = document.querySelector('meta[property="og:description"]');
                        const og = d ? d.getAttribute('content') || '' : '';
                        const p = document.querySelector('meta[property="article:published_time"]');
                        const pt = p ? p.getAttribute('content') || '' : '';
                        return [og, pt];
                    }
                """)
                post["caption"] = parse_caption(og_desc)
                if pub_time:
                    post["post_date"] = pub_time
                await pp.close()
            except Exception as e:
                print(f"    Post {sc} scrape failed: {e}", flush=True)
                post["caption"] = None
            if not post.get("post_date"):
                post["post_date"] = datetime.now(timezone.utc).isoformat()
            await asyncio.sleep(1)

        for post in posts:
            if post.get("image_url"):
                url = upload_image(handle, post["shortcode"], post["image_url"])
                if url:
                    post["image_url"] = url
            await asyncio.sleep(1)

        if profile_pic_url and profile_pic_url != "https://www.instagram.com/":
            logo_url = upload_image(handle, "logo", profile_pic_url)
            if logo_url:
                supabase.table("clubs").update({"logo_url": logo_url}).eq("id", club_id).execute()
                print(f"  Logo updated", flush=True)
        else:
            print(f"  No profile pic found", flush=True)

        for post in posts:
            post["club_id"] = club_id
            post["instagram_handle"] = handle

        if posts:
            result = supabase.table("club_posts").upsert(posts, on_conflict="shortcode").execute()
            print(f"  Upserted {len(result.data)} posts", flush=True)
        else:
            print(f"  No posts found", flush=True)

        await browser.close()

async def main():
    clubs_query = supabase.table("clubs").select("id, instagram_handle").in_("instagram_handle", NEW_HANDLES).execute()
    clubs = [(c["instagram_handle"], c["id"]) for c in clubs_query.data]
    print(f"Scraping {len(clubs)} clubs...", flush=True)
    for handle, club_id in clubs:
        try:
            await asyncio.wait_for(scrape_club(handle, club_id), timeout=90)
            await asyncio.sleep(3)
        except asyncio.TimeoutError:
            print(f"  TIMEOUT scraping @{handle}", flush=True)
        except Exception as e:
            print(f"  ERROR scraping @{handle}: {e}", flush=True)
    print("\nDone!", flush=True)

if __name__ == "__main__":
    if sys.platform == "win32":
        loop = asyncio.ProactorEventLoop()
        asyncio.set_event_loop(loop)
        try:
            loop.run_until_complete(main())
        finally:
            loop.close()
    else:
        asyncio.run(main())
