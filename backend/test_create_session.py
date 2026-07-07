import urllib.request
import urllib.error
import json

base_url = "http://localhost:8000"

# 1. Create Session
req = urllib.request.Request(f"{base_url}/saas/tenant/demo/create-session", method="POST")
try:
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
        print("Create Session Response:", response.status, data)
        slug = data["slug"]
        token = data["session_token"]
except Exception as e:
    print("Create Session Failed:", e)
    slug = None

if slug:
    # 2. Test status check without token
    req_status = urllib.request.Request(f"{base_url}/saas/tenant/{slug}/status", method="GET")
    try:
        with urllib.request.urlopen(req_status) as response:
            print("Status without token succeeded (unexpected!):", response.status, response.read().decode())
    except urllib.error.HTTPError as e:
        print("Status without token correctly failed with status:", e.code, e.read().decode())
    except Exception as e:
        print("Status without token failed:", e)

    # 3. Test status check with token
    req_status_with = urllib.request.Request(f"{base_url}/saas/tenant/{slug}/status", method="GET")
    req_status_with.add_header("X-Tenant-Session-Token", token)
    try:
        with urllib.request.urlopen(req_status_with) as response:
            print("Status with token succeeded (expected!):", response.status, response.read().decode())
    except Exception as e:
        print("Status with token failed:", e)
