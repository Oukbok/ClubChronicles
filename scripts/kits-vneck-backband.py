"""Rückenkragen des V-Ausschnitts kräftiger (Wunsch Pascal 14.12.2026: oben „zu viel ausgeschnitten“).
Das Rückenband reicht bis BAND_Y; sein Schatten wird aus dem bisherigen schmalen Band gestreckt,
die Innenfläche beginnt darunter.  python3 -I scripts/kits-vneck-backband.py images/kits
"""
import sys
import numpy as np
from PIL import Image

d = sys.argv[1]
TOP, OLD_BOTTOM, BAND_Y = 8, 22, 36
sh = np.array(Image.open(f'{d}/vneck_shade.webp').convert('L')).astype(np.float32)
mk = np.array(Image.open(f'{d}/vneck_mask.webp').convert('RGBA'))
m2 = np.array(Image.open(f'{d}/vneck_mask2.webp').convert('L'))
src = sh.copy()
for x in range(sh.shape[1]):
    col = (m2[TOP:BAND_Y + 1, x] > 127) | (mk[TOP:BAND_Y + 1, x, 0] > 127)
    if not col.any() or mk[TOP + 2, x, 3] < 128:
        continue
    for y in range(TOP, BAND_Y + 1):
        if m2[y, x] > 127 or mk[y, x, 0] > 127:
            sy = TOP + (y - TOP) * (OLD_BOTTOM - TOP) / (BAND_Y - TOP)
            y0 = int(sy); f = sy - y0
            sh[y, x] = src[y0, x] * (1 - f) + src[y0 + 1, x] * f
            mk[y, x, 0] = 255
            m2[y, x] = 0
Image.fromarray(sh.clip(0, 255).astype(np.uint8)).save(f'{d}/vneck_shade.webp', quality=90, method=6)
Image.fromarray(mk, 'RGBA').save(f'{d}/vneck_mask.webp', lossless=True, method=6)
Image.fromarray(m2).save(f'{d}/vneck_mask2.webp', lossless=True, method=6)
print('ok vneck Rückenband bis', BAND_Y)
