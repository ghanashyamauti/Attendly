import sys
import os
import uuid
import urllib.request
import urllib.error
import json

base_url = "http://localhost:8000"
test_slug = f"test_pricing_{uuid.uuid4().hex[:6]}"

# 1. Sign Up a new Starter workspace
signup_data = {
    "name": "Starter Test College",
    "slug": test_slug,
    "admin_email": "admin@starter-test.com",
    "admin_name": "Starter Admin",
    "admin_password": "Password@123",
    "plan_tier": "starter"
}

req = urllib.request.Request(
    f"{base_url}/saas/signup",
    data=json.dumps(signup_data).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST"
)

print(f"Creating Starter workspace: {test_slug}...")
try:
    with urllib.request.urlopen(req) as response:
        print("Signup Response Status:", response.status)
        print("Signup Response Body:", response.read().decode())
except Exception as e:
    print("Signup Failed:", e)
    sys.exit(1)

# 2. Check Status and verify plan_tier
status_req = urllib.request.Request(f"{base_url}/saas/tenant/{test_slug}/status", method="GET")
try:
    with urllib.request.urlopen(status_req) as response:
        data = json.loads(response.read().decode())
        print("\nStatus Response:", data)
        assert data["plan_tier"] == "starter", f"Expected plan_tier to be 'starter', got {data['plan_tier']}"
        print("[OK] Plan tier successfully verified as 'starter'!")
except Exception as e:
    print("Status Check Failed:", e)
    sys.exit(1)

# 3. Test check_pricing_limit directly inside the database
# Import app parts to test limit checks at function level
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.database import SessionLocal, tenant_context
from app.pricing_limits import check_pricing_limit

db = SessionLocal()
try:
    print("\nTesting check_pricing_limit directly...")
    tenant_context.set(test_slug)
    
    # 3.1 Verify branding customization is BLOCKED on starter plan
    try:
        check_pricing_limit(db, "branding")
        print("[ERROR] Branding was NOT blocked on starter (Unexpected!)")
        sys.exit(1)
    except Exception as e:
        # Should be an HTTPException with status code 403
        if hasattr(e, "status_code") and e.status_code == 403:
            print("[OK] Branding customization correctly blocked on starter (Expected!):", e.detail)
        else:
            print("[ERROR] Branding block threw unexpected error:", e)
            sys.exit(1)

    # 3.2 Verify adding HOD when current count is 0 is ALLOWED
    try:
        check_pricing_limit(db, "hods", count_to_add=1)
        print("[OK] Adding first HOD is allowed (Expected!)")
    except Exception as e:
        print("[ERROR] Adding first HOD failed:", e)
        sys.exit(1)

finally:
    db.close()
    
    # Clean up the test database schema
    print("\nCleaning up test workspace...")
    del_req = urllib.request.Request(f"{base_url}/saas/tenant/{test_slug}/delete", method="POST")
    try:
        # Note: only temporary demo workspaces startswith 'demo_' can be deleted via endpoint,
        # but for testing, let's run a manual DB query or delete in python.
        db = SessionLocal()
        from sqlalchemy import text
        from app.database import sanitize_schema_name
        db.execute(text("SET search_path TO public"))
        db.execute(text("DELETE FROM public.tenants WHERE slug = :slug"), {"slug": test_slug})
        schema_name = sanitize_schema_name(test_slug)
        db.execute(text(f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE'))
        db.commit()
        db.close()
        print("[OK] Test workspace cleaned up successfully.")
    except Exception as e:
        print("Cleanup failed:", e)
