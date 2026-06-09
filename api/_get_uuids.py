import os
from supabase import create_client
supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
r = supabase.table("clubs").select("id, instagram_handle").neq("instagram_handle", None).neq("instagram_handle", "").execute()
for c in r.data:
    print(f"{c['instagram_handle']:20s} {c['id']}")
