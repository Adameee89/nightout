import os, json
from supabase import create_client

os.environ["SUPABASE_URL"] = "https://czufhtdogxjqwijqdbpl.supabase.co"
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6dWZodGRvZ3hqcXdpanFkYnBsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDgzMTgzMSwiZXhwIjoyMDk2NDA3ODMxfQ.HhtKVsIsuorbfMhtmPEFmx2RGuvobK5HdFic7Cd5Jb8"

supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])

clubs = [
    {
        "name": "Freestyler",
        "slug": "freestyler",
        "instagram_handle": "freestylerbelgrade_official",
        "address": "Usce bb",
        "city": "Belgrade",
        "lat": 44.826,
        "lng": 20.432,
        "description": "Belgrade nightlife icon since 2001 on the Sava river. Premium VIP tables, high-energy dance floor with R&B, hip-hop, and house music.",
        "website_url": "https://freestylerclub.com",
    },
    {
        "name": "Leto",
        "slug": "leto",
        "instagram_handle": "leto_belgrade",
        "address": "Sajamski kej, Bulevar Vojvode Misica bb",
        "city": "Belgrade",
        "lat": 44.804,
        "lng": 20.441,
        "description": "Summer nightclub on the Sava river with a stunning view, popular Belgrade destination for warm-season nightlife.",
        "website_url": "https://leto-splav.com",
    },
    {
        "name": "Komitet",
        "slug": "komitet",
        "instagram_handle": "komitet_betonhala",
        "address": "Beton Hala, Karadjordjeva 2-4",
        "city": "Belgrade",
        "lat": 44.817,
        "lng": 20.449,
        "description": "Popular night club in Beton Hala with live music, known for authentic Belgrade nightlife experience.",
        "website_url": "https://komitet.rs",
    },
    {
        "name": "Hype",
        "slug": "hype",
        "instagram_handle": "hypebelgrade",
        "address": "Karadjordjeva 46",
        "city": "Belgrade",
        "lat": 44.819,
        "lng": 20.450,
        "description": "First luxury and high class night club in Belgrade, featuring a futuristic and minimalist interior with sleek lighting.",
        "website_url": "https://hypebelgrade.com",
    },
    {
        "name": "The Bank",
        "slug": "the-bank",
        "instagram_handle": "the_bank_belgrade",
        "address": "Crnogorska 12",
        "city": "Belgrade",
        "lat": 44.821,
        "lng": 20.451,
        "description": "First premium R&B club in this part of Europe, located in the heart of Savamala. Award-winning venue with top-notch service.",
        "website_url": "https://thebank.rs",
    },
    {
        "name": "Werige",
        "slug": "werige",
        "instagram_handle": "club_werige",
        "address": "Kisacka 60",
        "city": "Belgrade",
        "lat": 44.821,
        "lng": 20.458,
        "description": "Epicentar nocnog zivota sa vrhunskom atmosferom, live muzikom i sirokim spektrom koktela.",
        "website_url": "",
    },
    {
        "name": "Atlantis Garden",
        "slug": "atlantis-garden",
        "instagram_handle": "atlantisgarden",
        "address": "Marsala Tita bb",
        "city": "Belgrade",
        "lat": 44.815,
        "lng": 20.460,
        "description": "Popular discotheque in Vojvodina with unique garden setting, featuring exclusive performances and themed nights.",
        "website_url": "",
    },
    {
        "name": "Plitvice",
        "slug": "plitvice",
        "instagram_handle": "plitviceclub",
        "address": "Cara Dusana 14",
        "city": "Belgrade",
        "lat": 44.818,
        "lng": 20.458,
        "description": "Popular night club with great atmosphere, music, and unforgettable parties.",
        "website_url": "https://plitviceclub.com",
    },
    {
        "name": "Cuba Libre",
        "slug": "cuba-libre",
        "instagram_handle": "cubalibre_nightclub",
        "address": "Laze Teleckog 13",
        "city": "Belgrade",
        "lat": 44.822,
        "lng": 20.455,
        "description": "Your favourite night club since 2005, famous for great cocktails and unforgettable nights.",
        "website_url": "",
    },
]

for c in clubs:
    try:
        existing = supabase.table("clubs").select("id").eq("instagram_handle", c["instagram_handle"]).execute()
        if existing.data:
            print(f"SKIP {c['name']} (@{c['instagram_handle']}) - already exists")
            continue

        result = supabase.table("clubs").insert(c).execute()
        print(f"OK   {c['name']} -> {result.data[0]['id']}")
    except Exception as e:
        print(f"FAIL {c['name']}: {e}")

print()
all_clubs = supabase.table("clubs").select("id, name, instagram_handle").neq("instagram_handle", None).neq("instagram_handle", "").execute()
for c in all_clubs.data:
    print(f"{c['instagram_handle']:30s} {c['name']:20s} {c['id']}")
