#!/usr/bin/env python3
"""Generate the PWA icons the manifest/sw.js already reference (were 404)."""
from PIL import Image, ImageDraw
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent

def icon(size, maskable=False):
    S = 1024
    im = Image.new('RGB', (S, S), (16, 10, 14))
    d = ImageDraw.Draw(im, 'RGBA')
    pad = 150 if maskable else 40
    # stone wall bricks
    for r in range(8):
        for c in range(-1, 4):
            x = c * 300 + (150 if r % 2 else 0)
            y = r * 128
            d.rounded_rectangle([x + 6, y + 6, x + 294, y + 122], 14, fill=(52, 40, 48))
            d.line([x + 10, y + 12, x + 290, y + 12], fill=(92, 72, 82), width=6)
    # arched doorway
    cx = S // 2
    w = (S - pad * 2) * 0.52
    top, bot = pad + 90, S - pad
    d.rounded_rectangle([cx - w / 2 - 46, top - 46, cx + w / 2 + 46, bot], 190, fill=(104, 80, 92))
    d.rounded_rectangle([cx - w / 2, top, cx + w / 2, bot], 160, fill=(8, 5, 10))
    # warm glow inside
    for r in range(240, 0, -20):
        d.ellipse([cx - r, bot - 330 - r * .7, cx + r, bot - 330 + r * .7], fill=(255, 140, 50, 14))
    # steps
    for i in range(4):
        ww = w * (0.86 - i * 0.13)
        y = bot - 60 - i * 62
        d.rounded_rectangle([cx - ww / 2, y, cx + ww / 2, y + 46], 10, fill=(86 - i * 10, 66 - i * 8, 76 - i * 8))
    # torches
    for sx in (-1, 1):
        tx = cx + sx * (w / 2 + 120)
        ty = top + 210
        d.line([tx, ty + 190, tx, ty + 40], fill=(90, 60, 36), width=30)
        for r, col in [(86, (255, 120, 40, 90)), (58, (255, 160, 60, 170)), (34, (255, 225, 160, 255))]:
            d.polygon([(tx - r * .62, ty + 46), (tx, ty - r * 1.7), (tx + r * .62, ty + 46)], fill=col)
    # sword over doorway
    d.polygon([(cx - 26, top + 120), (cx + 26, top + 120), (cx + 14, bot - 300), (cx, bot - 240), (cx - 14, bot - 300)], fill=(223, 233, 244))
    d.polygon([(cx, top + 120), (cx + 26, top + 120), (cx + 14, bot - 300), (cx, bot - 240)], fill=(169, 188, 205))
    d.rounded_rectangle([cx - 92, top + 96, cx + 92, top + 130], 14, fill=(232, 184, 75))
    d.rounded_rectangle([cx - 18, top + 30, cx + 18, top + 100], 12, fill=(74, 46, 26))
    d.ellipse([cx - 30, top - 8, cx + 30, top + 52], fill=(232, 184, 75))
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(root / 'icon-192.png')
icon(512).save(root / 'icon-512.png')
icon(512, maskable=True).save(root / 'icon-maskable-512.png')
print('icons written')
