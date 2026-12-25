import sys, json
from collections import deque
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8931/"
errs, out = [], {}
DIRS = {(0, -1): "ArrowUp", (0, 1): "ArrowDown", (-1, 0): "ArrowLeft", (1, 0): "ArrowRight"}

def bfs_step(M, P, ens):
    """Next step toward stairs (tile 2), avoiding walls and enemy tiles."""
    blocked = {(e["x"], e["y"]) for e in ens}
    start = (P["x"], P["y"])
    q = deque([start]); prev = {start: None}; goal = None
    while q:
        x, y = q.popleft()
        if M[y][x] == 2 and (x, y) != start:
            goal = (x, y); break
        for dx, dy in DIRS:
            n = (x + dx, y + dy)
            if n in prev or not (0 <= n[1] < len(M) and 0 <= n[0] < len(M[0])):
                continue
            if M[n[1]][n[0]] == 0 or n in blocked:
                continue
            prev[n] = (x, y); q.append(n)
    if not goal:
        return None
    cur = goal
    while prev[cur] != start:
        cur = prev[cur]
    return (cur[0] - start[0], cur[1] - start[1])

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome",
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                        user_agent="Mozilla/5.0 (Linux; Android 14; SM-A165F) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36")
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.on("response", lambda r: errs.append(f"http{r.status}: {r.url}") if r.status >= 400 else None)
    pg.on("requestfailed", lambda r: errs.append(f"reqfail: {r.url}"))
    # seed an existing save (same key/shape the game itself writes)
    pg.add_init_script("localStorage.setItem('shadow_dungeon_v1', JSON.stringify({gold:200,best:3,up:{hp:0,atk:0,pot:0},cls:0,snd:0,wins:1}))")
    pg.goto(URL, wait_until="load", timeout=60000)
    pg.wait_for_timeout(800)
    out["boot"] = pg.evaluate("""() => ({menu: !document.getElementById('menu').classList.contains('hide'),
        cards: document.querySelectorAll('.c').length,
        portraits: document.querySelectorAll('.c canvas.port').length,
        overflowX: document.documentElement.scrollWidth > 390,
        stat: document.getElementById('stat').textContent})""")
    # press every class card, end on warrior; buy a permanent upgrade with seeded gold
    for i in (1, 2, 0):
        pg.evaluate(f"document.querySelectorAll('.c')[{i}].click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelectorAll('#shop .up button')[0].click()"); pg.wait_for_timeout(300)  # +4 hp, 30 gold
    out["after_shop"] = pg.evaluate("() => JSON.parse(localStorage.getItem('shadow_dungeon_v1'))")
    # start run and play like a human: BFS to stairs, fight adjacent, drink when hurt
    pg.evaluate("document.getElementById('go').click()"); pg.wait_for_timeout(600); print("phase: play", flush=True)
    steps = fights = drinks = picks = 0
    cachedM=None; cachedFloor=None
    for _ in range(150):
        st = pg.evaluate("""() => { const s = __t.state();
            return {P: {x: s.P.x, y: s.P.y, hp: s.P.hp, mhp: s.P.mhp, pot: s.P.pot, gold: s.P.gold, kills: s.P.kills},
                    floor: s.floor, M: null, ens: s.ens.map(e => ({x: e.x, y: e.y, t: e.t, hp: e.hp})),
                    pick: !document.getElementById('pick').classList.contains('hide'),
                    end: !document.getElementById('end').classList.contains('hide')} }""")
        if st["end"] or st["floor"] >= 2:
            break
        if st["pick"]:
            pg.evaluate("document.querySelector('#opts button').click()"); picks += 1; pg.wait_for_timeout(300); continue
        if cachedFloor != st["floor"]:
            cachedM = pg.evaluate("() => __t.state().M"); cachedFloor = st["floor"]
        st["M"] = cachedM
        P = st["P"]
        if P["hp"] < P["mhp"] * 0.45 and P["pot"] > 0:
            pg.evaluate("document.getElementById('pot').click()"); drinks += 1; pg.wait_for_timeout(280); continue
        adj = [e for e in st["ens"] if abs(e["x"] - P["x"]) + abs(e["y"] - P["y"]) == 1]
        if adj:
            e = adj[0]
            pg.keyboard.press(DIRS[(e["x"] - P["x"], e["y"] - P["y"])]); fights += 1
        else:
            step = bfs_step(st["M"], P, st["ens"])
            if step is None:
                pg.evaluate("document.getElementById('wait').click()")
            else:
                pg.keyboard.press(DIRS[step])
        steps += 1
        pg.wait_for_timeout(130)  # human pace
    out["play"] = {"steps": steps, "fights": fights, "drinks": drinks, "picks": picks,
                   "floor": st["floor"], "hp": st["P"]["hp"], "kills": st["P"]["kills"], "gold": st["P"]["gold"]}
    # pad + wait + swipe input paths
    if not st["end"]:
        pg.evaluate("document.querySelector(\"#pad button[data-d='0,1']\").click()"); pg.wait_for_timeout(300)
        pg.evaluate("document.getElementById('wait').click()"); pg.wait_for_timeout(300)
        out["inputs"] = "pad/wait/tap ok"
    print("phase: inputs done", out["play"], flush=True)
    out["draw_ms"] = pg.evaluate("() => { const t0 = performance.now(); for (let i = 0; i < 30; i++) __t.redraw(); return +((performance.now()-t0)/30).toFixed(2) }")
    out["fps"] = pg.evaluate("""() => new Promise(r => { let n = 0; const t0 = performance.now();
        const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(+(n/2).toFixed(1)) };
        requestAnimationFrame(f) })""")
    # death -> save -> back to menu
    pg.evaluate("""() => { const s = __t.state(); s.P.hp = 1; s.P.gold = 17;
        const spots = [[1,0],[-1,0],[0,1],[0,-1]].map(([a,b]) => [s.P.x+a, s.P.y+b])
            .filter(([x,y]) => s.M[y] && s.M[y][x] === 1);
        if (spots[0]) s.ens.push({t:'z',n:'غول',e:'🧟',x:spots[0][0],y:spots[0][1],hp:20,mhp:20,atk:99,xp:1,g:1,sl:false});
        __t.tick(); }""")
    pg.wait_for_timeout(1200)
    out["death"] = pg.evaluate("""() => ({end: !document.getElementById('end').classList.contains('hide'),
        save: JSON.parse(localStorage.getItem('shadow_dungeon_v1'))})""")
    print("phase: death done", out["death"], flush=True)
    pg.wait_for_selector("#end:not(.hide)", timeout=15000)
    pg.evaluate("document.getElementById('back').click()"); pg.wait_for_timeout(400)
    # mage ranged attack still works
    pg.evaluate("document.querySelectorAll('.c')[2].click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('go').click()"); pg.wait_for_timeout(600)
    out["mage"] = pg.evaluate("""() => { const s = __t.state(), P = s.P;
        let done = null;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
            const x = P.x + dx*2, y = P.y + dy*2;
            if (s.M[y] && s.M[y][x] === 1 && s.M[P.y+dy][P.x+dx] === 1) {
                s.ens.length = 0;
                s.ens.push({t:'r',n:'فار',e:'🐀',x,y,hp:5,mhp:5,atk:2,xp:3,g:2,sl:true});
                __t.act(dx, dy);
                done = {enemyHp: s.ens.length ? s.ens[0].hp : 0, killed: s.ens.length === 0};
                break; } }
        return done; }""")
    # service worker + offline reload
    pg.wait_for_timeout(1200)
    out["sw"] = pg.evaluate("""async () => { const r = await navigator.serviceWorker.getRegistration();
        return {registered: !!r, caches: await caches.keys()} }""")
    print("phase: offline", flush=True)
    ctx.set_offline(True)
    pg.reload(wait_until="load", timeout=30000)
    pg.wait_for_timeout(900)
    out["offline"] = pg.evaluate("() => ({menu: !document.getElementById('menu').classList.contains('hide'), title: document.title})")
    ctx.set_offline(False)
    b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
print("ERRORS:", json.dumps(errs, ensure_ascii=False))
assert not errs, errs
assert out["boot"]["menu"] and out["boot"]["cards"] == 3 and out["boot"]["portraits"] == 3 and not out["boot"]["overflowX"]
assert out["after_shop"]["gold"] == 170 and out["after_shop"]["up"]["hp"] == 1, out["after_shop"]
assert out["play"]["floor"] >= 2 or out["play"]["kills"] > 0, out["play"]
assert out["death"]["end"] and out["death"]["save"]["gold"] >= 170 + 17, out["death"]
assert out["mage"] and (out["mage"]["enemyHp"] < 5 or out["mage"]["killed"]), out["mage"]
assert out["sw"]["registered"] and any("v9" in c for c in out["sw"]["caches"]), out["sw"]
assert out["offline"]["menu"], out["offline"]
print("TEST PASS")
