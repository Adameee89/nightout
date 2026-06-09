import os, sys, asyncio
from datetime import datetime, timezone
from supabase import create_client
from scrape import scrape_profile, upload_image, upsert_posts
from playwright.async_api import async_playwright

URL = os.getenv("SUPABASE_URL", "https://czufhtdogxjqwijqdbpl.supabase.co")
KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6dWZodGRvZ3hqcXdpanFkYnBsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDgzMTgzMSwiZXhwIjoyMDk2NDA3ODMxfQ.HhtKVsIsuorbfMhtmPEFmx2RGuvobK5HdFic7Cd5Jb8"
supabase = create_client(URL, KEY)

HANDLES = ["club_sax_subotica", "qbarsubotica", "x.o_belgrade", "spartanightclub", "whitegirl.bg"]


async def main():
    clubs = supabase.table("clubs").select("id, instagram_handle, logo_url").in_("instagram_handle", HANDLES).execute().data
    if not clubs:
        print("No clubs found for the given handles")
        return

    print(f"Scraping {len(clubs)} clubs", flush=True)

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
            print(f"\n{'='*60}")
            print(f"@{handle} (uuid: {club_id[:8]}...)")
            print(f"{'='*60}")

            try:
                posts_data, profile_pic_url = await asyncio.wait_for(
                    scrape_profile(handle, browser_context=context),
                    timeout=120,
                )
            except asyncio.TimeoutError:
                print(f"  TIMEOUT scraping @{handle}")
                continue
            except Exception as e:
                print(f"  Error: {e}")
                continue

            for post in posts_data:
                orig_url = post.get("image_url", "")
                if orig_url:
                    storage_url = upload_image(supabase, handle, post["shortcode"], orig_url)
                    if storage_url:
                        post["image_url"] = storage_url
                await asyncio.sleep(1)

            if profile_pic_url:
                logo_storage_url = upload_image(supabase, handle, "logo", profile_pic_url)
                if logo_storage_url:
                    profile_pic_url = logo_storage_url
                current_logo = club.get("logo_url") or ""
                if profile_pic_url != current_logo:
                    supabase.table("clubs").update({"logo_url": profile_pic_url}).eq("id", club_id).execute()
                    print(f"  Logo updated")

            for i, post in enumerate(posts_data):
                post["club_id"] = club_id
                post["instagram_handle"] = handle

            if posts_data:
                upsert_posts(supabase, posts_data)
            else:
                print("  No posts found")

            await asyncio.sleep(3)

        await browser.close()

    print("\nDone!")


if __name__ == "__main__":
    asyncio.run(main())
