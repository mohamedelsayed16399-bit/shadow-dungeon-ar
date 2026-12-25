import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:18731/"
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome",
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.goto(url, wait_until="load", timeout=60000)
    pg.wait_for_timeout(700)
    assert "زنزانة" in pg.title(), pg.title()
    pg.click("#go"); pg.wait_for_timeout(800)
    print("state:", pg.evaluate("() => ({hp: __t.state().P.hp, ens: __t.state().ens.length})"))
    print("draw ms:", pg.evaluate("() => { const t0 = performance.now(); for (let i = 0; i < 30; i++) __t.redraw(); return +((performance.now()-t0)/30).toFixed(2) }"))
    print("fps:", pg.evaluate("""() => new Promise(r => { let n = 0; const t0 = performance.now();
        const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(+(n/2).toFixed(1)) };
        requestAnimationFrame(f) })"""))
    print("errs:", errs)
    b.close()
