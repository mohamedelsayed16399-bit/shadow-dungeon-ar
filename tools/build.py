#!/usr/bin/env python3
"""Assemble upgraded index.html from pristine original + renderer.js.
Only visual hooks are added to game logic (facing/attack/hurt flags);
balance, save key and rules are byte-identical otherwise."""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'tools/original-index.html').read_text(encoding='utf-8')
renderer = (root / 'tools/renderer.js').read_text(encoding='utf-8')

def rep(s, old, new):
    assert old in s, f'MISSING: {old[:80]}'
    assert s.count(old) == 1, f'NOT UNIQUE ({s.count(old)}): {old[:80]}'
    return s.replace(old, new)

# viewport-fit + portrait/HUD css
src = rep(src, 'content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"',
          'content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"')
src = rep(src, '</style><style>/* simfix3-E',
          '.port{width:66px;height:66px;display:block;margin:0 auto 2px;position:static}'
          '#et{background:none;color:#ff5a5a;-webkit-text-fill-color:#ff5a5a}'
          '#lsbox{margin:14px auto 4px;font-size:13px;opacity:.85}'
          '#lsbox button,#pwa-install-btn{background:#2a1a22;color:#fff;border:1px solid #5a3040;border-radius:9px;padding:7px 12px;margin:2px}'
          '#hud{background:linear-gradient(180deg,#241318,#140d10);border-bottom:1px solid #4a2a35}'
          '#pad button{background:linear-gradient(180deg,#38222e,#24151e);box-shadow:0 3px 8px rgba(0,0,0,.5)}'
          '#pad button:active{background:#5a3040}'
          '.ov{background:radial-gradient(ellipse at 50% 18%,#33181e,#080406 62%)}'
          '</style><style>/* simfix3-E')

# animation hooks (visual flags only)
src = rep(src, ' const e=enAt(nx,ny);', ' const e=enAt(nx,ny);P._face=[dx,dy];')
src = rep(src, 'if(tgt){dmgE(tgt', 'if(tgt){P._atk=0;dmgE(tgt')
src = rep(src, 'dmgE(e,d,cr);tick();return}', 'P._atk=0;dmgE(e,d,cr);tick();return}')
src = rep(src, 'function dmgE(e,d,crit){e.hp-=d;', 'function dmgE(e,d,crit){e.hp-=d;e._hurt=1;')
src = rep(src, 'const dm=Math.max(1,e.atk-P.ar+R(-1,1));',
          'e._atk=0;e._face=[Math.sign(P.x-e.x),Math.sign(P.y-e.y)];const dm=Math.max(1,e.atk-P.ar+R(-1,1));')
src = rep(src, 'if(clear){const dm=Math.max(1,e.atk-P.ar+R(-1,0));',
          'if(clear){e._atk=0;e._face=[Math.sign(P.x-e.x),Math.sign(P.y-e.y)];const dm=Math.max(1,e.atk-P.ar+R(-1,0));')

# DPR-aware resize + atlas rebuild
old_rs = ("function rs(){W=innerWidth;H=innerHeight-70-150;cv.width=W;cv.height=H;"
          "cv.style.width=W+'px';cv.style.height=H+'px';TS=Math.floor(Math.min(W/9,H/11));"
          "VX=Math.floor(W/TS/2);VY=Math.floor(H/TS/2);if(P)draw()}")
new_rs = ("function rs(){W=innerWidth;H=innerHeight-70-150;DPR=Math.min(window.devicePixelRatio||1,1.5);"
          "cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);"
          "cv.style.width=W+'px';cv.style.height=H+'px';TS=Math.floor(Math.min(W/9,H/11));"
          "VX=Math.floor(W/TS/2);VY=Math.floor(H/TS/2);buildAtlas();if(P)draw()}")
src = rep(src, old_rs, new_rs)

# replace draw() + FT interval with renderer
start = src.index('function draw(){')
end = src.index("document.querySelectorAll('#pad button')")
assert 'setInterval' in src[start:end]
src = src[:start] + renderer + '\n' + src[end:]

# menu class portraits (drawn, not emoji)
src = rep(src, "d.innerHTML='<b>'+k.e+'</b>'+k.n",
          "d.innerHTML='<canvas class=port width=96 height=96></canvas>'+k.n")
src = rep(src, 'c.appendChild(d)});const k=CLS[sv.cls];',
          'c.appendChild(d);drawPortrait(d.querySelector(\'canvas\'),i)});const k=CLS[sv.cls];')

src = rep(src, '<link rel="apple-touch-icon" href="icon.svg">',
          '<link rel="apple-touch-icon" href="icon.svg"><link rel="icon" href="icon.svg" type="image/svg+xml">')
src = rep(src, '<div style="margin:12px;text-align:center">', '<div id="lsbox">')

# test hooks
src = rep(src, 'window.__t={newRun,act,state:()=>({P,ens,floor,M,its}),tick,gen};',
          'window.__t={newRun,act,state:()=>({P,ens,floor,M,its}),tick,gen,redraw:draw,drink,hash};')

out = root / 'index.html'
out.write_text(src, encoding='utf-8')
print(f'built {out} {len(src)} bytes')
