import os
import requests

key = os.environ.get("MB_AUTH_KEY")
if not key:
    raise SystemExit("MB_AUTH_KEY is not set")

r = requests.post(
    "https://mb-api.abuse.ch/api/v1/",
    headers={"Auth-Key": key},
    data={"query": "get_recent", "selector": "time"},
    timeout=30,
)
data = r.json()
print("Status:", data.get("query_status"))
print("Samples listed:", len(data.get("data") or []))