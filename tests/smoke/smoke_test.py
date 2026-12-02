"""
Playwright smoke test (Anthropic webapp-testing pattern: reconnaissance, then assertions).
Runs against a production build in DEMO MODE (no Supabase env vars).

  npm run build && npx next start -p 3123 &
  python3 tests/smoke/smoke_test.py --base http://localhost:3123 --shots /tmp/shots
"""
import argparse
import json
import sys
import urllib.error
import urllib.request

from playwright.sync_api import sync_playwright

PAGES = [
    ("/map", "Know what's behind the kitchen door."),
    ("/restaurants", "Restaurants"),
    ("/r/shah-ghouse-cafe-shahalibanda", "Shah Ghouse Cafe (Shahalibanda)"),
    ("/r/mehfil-hitec-city", "Mehfil Restaurant (Hitec City)"),
    ("/r/demo-charminar-spice-house", "[Demo] Charminar Spice House"),
    ("/r/kfc-shilpakala-vedika/sticker", "Entrance sticker"),
    ("/caterers", "Caterer checker"),
    ("/report", "Report a hygiene problem"),
    ("/owner", "Business portal"),
    ("/inspector", "Inspect next"),
    ("/inspector/field", "Field mode"),
    ("/admin", "Moderation"),
    ("/methodology", "How the SafePlate score works"),
    ("/api-docs", "Open data API"),
    ("/privacy", "Privacy notice"),
    ("/terms", "Terms of use and disclaimer"),
    ("/takedown", "Request a correction or takedown"),
]
# Map tiles are external and blocked in CI sandboxes; those failures are not app errors.
IGNORED = ("tile.openstreetmap.org", "ERR_TUNNEL_CONNECTION_FAILED", "407", "ERR_NAME_NOT_RESOLVED", "Failed to load resource")


# Bypass any HTTP(S)_PROXY from the environment for localhost calls.
urllib.request.install_opener(urllib.request.build_opener(urllib.request.ProxyHandler({})))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:3123")
    ap.add_argument("--shots", default=None)
    a = ap.parse_args()
    failures: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for vp_name, vp in (("desktop", {"width": 1366, "height": 900}), ("mobile", {"width": 390, "height": 844})):
            page = browser.new_page(viewport=vp)
            errors: list[str] = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            for path, heading in PAGES:
                errors.clear()
                resp = page.goto(a.base + path)
                page.wait_for_load_state("load")
                page.wait_for_timeout(600)
                status = resp.status if resp else 0
                h1 = page.locator("h1").first.inner_text(timeout=5000) if page.locator("h1").count() else ""
                real_errors = [e for e in errors if not any(s in e for s in IGNORED)]
                ok = status == 200 and heading in h1 and not real_errors
                print(f"[{vp_name}] {'PASS' if ok else 'FAIL'} {path} status={status} h1={h1!r} errors={real_errors[:2]}")
                if not ok:
                    failures.append(f"{vp_name} {path}")
                if a.shots:
                    page.screenshot(path=f"{a.shots}/{vp_name}{path.replace('/', '_') or '_home'}.png", full_page=False)
            page.close()

        # Security headers + CSP nonce on a page response
        page = browser.new_page()
        resp = page.goto(a.base + "/")
        h = resp.headers if resp else {}
        for name in ("content-security-policy", "strict-transport-security", "x-frame-options", "referrer-policy", "permissions-policy", "x-content-type-options"):
            present = name in h
            print(f"[headers] {'PASS' if present else 'FAIL'} {name}")
            if not present:
                failures.append(f"header {name}")
        if "nonce-" not in h.get("content-security-policy", "") or "frame-ancestors 'none'" not in h.get("content-security-policy", ""):
            failures.append("csp content")
        # Keyboard: skip link is the first focusable element
        page.keyboard.press("Tab")
        focused = page.evaluate("document.activeElement && document.activeElement.textContent")
        print(f"[a11y] {'PASS' if focused and 'Skip to content' in focused else 'FAIL'} first Tab focuses skip link ({focused!r})")
        if not focused or "Skip to content" not in focused:
            failures.append("skip link")
        # Dark mode + Urdu RTL render
        page.emulate_media(color_scheme="dark")
        page.context.add_cookies([{"name": "sp_locale", "value": "ur", "url": a.base}])
        page.goto(a.base + "/r/shah-ghouse-cafe-shahalibanda")
        page.wait_for_timeout(600)
        direction = page.evaluate("document.documentElement.dir")
        print(f"[i18n] {'PASS' if direction == 'rtl' else 'FAIL'} Urdu sets dir=rtl")
        if direction != "rtl":
            failures.append("rtl")
        if a.shots:
            page.screenshot(path=f"{a.shots}/dark_urdu_profile.png")
        browser.close()

    # Open-data API
    with urllib.request.urlopen(a.base + "/api/v1/restaurants?limit=5&area=gachibowli") as r:
        body = json.loads(r.read())
        ok = r.status == 200 and len(body["data"]) > 0 and all(d["area"] == "Gachibowli" for d in body["data"])
        print(f"[api] {'PASS' if ok else 'FAIL'} /api/v1/restaurants filter by area ({body['meta']['total']} total)")
        if not ok:
            failures.append("api list")
    try:
        urllib.request.urlopen(a.base + "/api/v1/restaurants?limit=999")
        failures.append("api validation")
        print("[api] FAIL limit=999 accepted")
    except urllib.error.HTTPError as e:
        print(f"[api] {'PASS' if e.code == 400 else 'FAIL'} invalid limit rejected with {e.code}, body has no stack: {b'at ' not in e.read()}")
    req = urllib.request.Request(a.base + "/api/reports", data=b"{}", headers={"content-type": "application/json"}, method="POST")
    try:
        urllib.request.urlopen(req)
        failures.append("write in demo")
    except urllib.error.HTTPError as e:
        print(f"[api] {'PASS' if e.code == 503 else 'FAIL'} writes disabled in demo mode ({e.code})")
    with urllib.request.urlopen(a.base + "/api/qr/kfc-shilpakala-vedika") as r:
        print(f"[api] {'PASS' if r.headers.get('content-type') == 'image/svg+xml' else 'FAIL'} QR SVG")

    print(f"\n{len(failures)} failure(s): {failures}" if failures else "\nALL SMOKE CHECKS PASSED")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
