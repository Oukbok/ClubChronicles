"""Kragen einer Trikotvorlage sauber und symmetrisch machen (Wunsch Pascal 14.12.2026: V-Ausschnitt
"schlecht ausgeschnitten"). Spiegelt die bessere Halsseite auf die andere (Schatten, Alpha, Masken)
und füllt die Kerbe oben im Rückenkragen, damit die Oberkante gerade mit runden Ecken verläuft.

  python3 -I scripts/kits-collar-mirror.py images/kits vneck 500 right 175 150
    <ordner> <schnitt> <mitte_x> <gute_seite left|right> <bis_y> <halbbreite>
"""
import sys
import numpy as np
from PIL import Image

d, cut, cx, good, ymax, half = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
sh = np.array(Image.open(f'{d}/{cut}_shade.webp').convert('RGB')).astype(np.float32)
mk = np.array(Image.open(f'{d}/{cut}_mask.webp').convert('RGBA')).astype(np.float32)
m2 = np.array(Image.open(f'{d}/{cut}_mask2.webp').convert('RGB')).astype(np.float32)
H, W = sh.shape[:2]
FEATHER = 12.0

def mirror(img):
    out = img.copy()
    for x in range(W):
        dx = x - cx
        if dx == 0 or abs(dx) > half:
            continue
        if (good == 'right' and dx < 0) or (good == 'left' and dx > 0):
            xs = 2 * cx - x
            if not 0 <= xs < W:
                continue
            # weiche Kante zum Rest (seitlich und unten)
            for y in range(ymax + int(FEATHER)):
                w = min(1.0, (half - abs(dx)) / FEATHER, (ymax + FEATHER - y) / FEATHER)
                if w <= 0:
                    continue
                out[y, x] = img[y, xs] * w + img[y, x] * (1 - w)
    return out

sh, mk, m2 = mirror(sh), mirror(mk), mirror(m2)
# Masken binär halten (wie kits-clean-masks.py), Alpha hart
mk[..., :3] = np.where(mk[..., :3] > 127, 255, 0)
mk[..., 3] = np.where(mk[..., 3] > 127, 255, 0)
m2 = np.where(m2 > 127, 255, 0)

# Kerbe oben im Rückenkragen füllen: in jeder Spalte des Kragens beginnt das Trikot auf gleicher Höhe
a = mk[..., 3]
top = np.full(W, H)
for x in range(W):
    ys = np.where(a[:40, x] > 0)[0]
    if len(ys):
        top[x] = ys[0]
cols = [x for x in range(cx - half, cx + half + 1) if top[x] < 40]
flat = None
if cols:
    flat = int(top[cols].min())
    plateau = [x for x in cols if top[x] <= flat + 2]
    xa, xb = min(plateau), max(plateau)
    # nur zwischen den äußersten Punkten der Oberkante füllen (runde Ecken bleiben)
    for x in range(xa, xb + 1):
        t = int(top[x])
        if t > flat:
            src = min(t + 6, 39)
            for y in range(flat, t):
                mk[y, x] = mk[src, x]
                sh[y, x] = sh[src, x]
                m2[y, x] = m2[src, x]

Image.fromarray(sh.clip(0, 255).astype(np.uint8)).convert('L').save(f'{d}/{cut}_shade.webp', quality=90, method=6)
Image.fromarray(mk.astype(np.uint8), 'RGBA').save(f'{d}/{cut}_mask.webp', lossless=True, method=6)
Image.fromarray(m2.astype(np.uint8)).convert('L').save(f'{d}/{cut}_mask2.webp', lossless=True, method=6)
print('ok', cut, 'Kante oben', flat)
