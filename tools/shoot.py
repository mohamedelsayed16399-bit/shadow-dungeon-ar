import sys, json
from playwright.sync_api import sync_playwright
# usage: shoot.py <url> <prefix>   (prefix e.g. screenshots/before)
url, prefix = sys.argv[1], sys.argv[2]
errs = []
STAGE = """() => {
  const s = window.__t.state(), P = s.P, M = s.M;
  // reveal a room around player by walking visibility: just place enemies on nearby floor tiles
  const spots = [];
  for (let r = 1; r <= 5; r++)
    for (let y = P.y - r; y <= P.y + r; y++)
      for (let x = P.x - r; x <= P.x + r; x++)
        if (M[y] && M[y][x] === 1 && !(x === P.x && y === P.y) && !spots.some(q => q[0] === x && q[1] === y))
          spots.push([x, y]);
  const want = ['s','z','b','m','a','r','v','k'];
  s.ens.length = 0;
  // rebuild enemies from EN-like templates via existing spawn path: use act-safe plain objects
  const tpl = {r:['فار',5,2],b:['خفاش',4,3],s:['هيكل',12,4],z:['غول',20,6],a:['رامي',7,4],m:['سلايم',9,3],v:['لص',9,2],k:['حارس الظلام',60,8]};
  const emo = {r:'🐀',b:'🦇',s:'💀',z:'🧟',a:'🏹',m:'🟢',v:'🥷',k:'👹'};
  P.hp = P.mhp = 9999; // screenshot staging only: survive the staged crowd
  const far = spots.filter(q => Math.abs(q[0]-P.x)+Math.abs(q[1]-P.y) >= 2);
  const used = new Set();
  want.forEach((t, i) => {
    let sp = t === 'z' ? spots[0] : far[Math.min(i * 4, far.length - 1)];
    if (sp && used.has(sp[0] + ',' + sp[1])) sp = far.find(q => !used.has(q[0] + ',' + q[1]));
    if (!sp) return; used.add(sp[0] + ',' + sp[1]);
    s.ens.push({t, n: tpl[t][0], e: emo[t], x: sp[0], y: sp[1], hp: tpl[t][1], mhp: tpl[t][1],
                atk: tpl[t][2], xp: 5, g: 5, sl: true, boss: t === 'k' || undefined,
                fly: t === 'b' || undefined, rng: t === 'a' || undefined});
  });
  // a chest + gold + potion + torch-item nearby if item kinds exist
  s.its.push({x: spots[1][0], y: spots[1][1], k: 'c'}, {x: spots[2][0], y: spots[2][1], k: 'g'},
             {x: spots[4][0], y: spots[4][1], k: 'p'});
  if (window.__t.redraw) window.__t.redraw();
  return {px: P.x, py: P.y, ens: s.ens.map(e => [e.t, e.x, e.y]), floor: s.floor};
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome",
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                    user_agent="Mozilla/5.0 (Linux; Android 14; SM-A165F) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36")
    pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("response", lambda r: errs.append(f"http{r.status}: {r.url}") if r.status >= 400 else None)
    pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    pg.goto(url, wait_until="load", timeout=60000)
    pg.wait_for_timeout(900)
    pg.screenshot(timeout=90000,path=f"{prefix}-1-menu.png")
    pg.click("#go")
    pg.wait_for_timeout(600)
    print("stage:", json.dumps(pg.evaluate(STAGE), ensure_ascii=False))
    pg.evaluate("window.__t.tick()")  # force a draw so staged enemies render in both versions
    pg.wait_for_timeout(500)
    pg.screenshot(timeout=90000,path=f"{prefix}-2-dungeon.png")
    # walk a few steps (real input path) then attack toward nearest enemy if adjacent-able
    for k in ["ArrowRight", "ArrowDown", "ArrowRight", "ArrowUp"]:
        pg.keyboard.press(k); pg.wait_for_timeout(260)
    pg.screenshot(timeout=90000,path=f"{prefix}-3-walk.png")
    # attack moment + dragon boss + merchant staging
    pg.evaluate("""() => { const s = window.__t.state(), P = s.P, M = s.M;
      const free = (x, y) => M[y] && M[y][x] === 1 && !s.ens.some(e => e.x === x && e.y === y);
      const near = [];
      for (let r = 2; r <= 4; r++) for (let y = P.y - r; y <= P.y + r; y++) for (let x = P.x - r; x <= P.x + r; x++)
        if (free(x, y) && !near.some(q => q[0] === x && q[1] === y)) near.push([x, y]);
      const k = s.ens.find(e => e.t === 'k');
      if (k && near[0]) { k.t = 'K'; k.n = 'ملك الزنزانة'; k.hp = k.mhp = 120; k.x = near[0][0]; k.y = near[0][1]; k._v = null; }
      if (near[3]) s.its.push({x: near[3][0], y: near[3][1], k: 'M'});
      s.its.push({x: P.x, y: P.y, k: 'c'});
      const adj = s.ens.find(e => Math.abs(e.x - P.x) + Math.abs(e.y - P.y) === 1);
      if (adj) window.__t.act(adj.x - P.x, adj.y - P.y); }""")
    pg.wait_for_timeout(130)
    pg.screenshot(timeout=90000,path=f"{prefix}-4-attack-dragon.png")
    # props shot: stairs + chest + items, crowd cleared
    pg.evaluate("""() => { const s = window.__t.state(), P = s.P, M = s.M;
      let st = null; for (let y = 0; y < M.length; y++) for (let x = 0; x < M[y].length; x++) if (M[y][x] === 2) st = [x, y];
      s.ens.length = 0; s.its.length = 0;
      if (st) { const adj = [[1,0],[-1,0],[0,1],[0,-1]].map(([a,b]) => [st[0]+a, st[1]+b]).find(([x,y]) => M[y] && M[y][x] === 1);
        if (adj) { P.x = adj[0]; P.y = adj[1]; P._v = null; }
        s.its.push({x: st[0], y: st[1] + 1, k: 'c'}, {x: st[0] + 1, y: st[1], k: 'w'},
                   {x: st[0] - 1, y: st[1], k: 'a'}, {x: st[0], y: st[1] - 1, k: 'h'}); }
      if (window.__t.redraw) window.__t.redraw(); }""")
    pg.wait_for_timeout(600)
    pg.screenshot(timeout=90000,path=f"{prefix}-5-stairs-props.png")
    pg.evaluate("""() => { const s = window.__t.state(), P = s.P, M = s.M;
      outer: for (let y = 1; y < M.length - 1; y++) for (let x = 1; x < M[y].length - 1; x++) {
        if (M[y][x] === 0 && M[y+1][x] > 0 && window.__t.hash(x, y, 61) > .875) {
          P.x = x; P.y = Math.min(M.length - 1, y + 2); if (M[P.y][P.x] === 0) P.y = y + 1;
          P._v = null; break outer; } }
      window.__t.redraw(); }""")
    pg.wait_for_timeout(600)
    pg.screenshot(timeout=90000,path=f"{prefix}-6-pillar.png")
    b.close()
print("ERRORS:", json.dumps(errs, ensure_ascii=False))
