"""V-Ausschnitt-Kragen als durchgehenden Ring nachzeichnen (Wunsch Pascal 14.12.2026: „Kragen muss
durchgängig sein“). Außenkante und Öffnung als symmetrische Vielecke um die Mitte; der Ring dazwischen
ist Kragen (Maske r), die Öffnung Innenseite (mask2). Der Schatten im Ring wird geglättet, damit der
Kragen ruhig und ohne Stufen wirkt. Danach `kits-inner-shade.py images/kits vneck` laufen lassen.

  python3 -I scripts/kits-vneck-collar.py images/kits
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

d = sys.argv[1]
CX, SS = 500, 4
# linke Hälfte, von oben Mitte nach unten Mitte
OUTER = [(CX, 9), (398, 9), (387, 13), (377, 22), (366, 34), (361, 46), (364, 58), (371, 70), (380, 81),
         (400, 99), (420, 112), (440, 124), (460, 136), (480, 147), (CX, 155)]
INNER = [(CX, 30), (402, 30), (392, 33), (384, 40), (380, 50), (383, 62), (391, 74), (402, 85),
         (418, 96), (437, 108), (458, 120), (479, 131), (CX, 139)]

def sym(left):
    return left + [(2 * CX - x, y) for x, y in reversed(left)]

def fill(poly):
    im = Image.new('L', (1024 * SS, 1024 * SS), 0)
    ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in sym(poly)], fill=255)
    return np.array(im.resize((1024, 1024), Image.LANCZOS)) > 127

outer, inner = fill(OUTER), fill(INNER)
ring = outer & ~inner
sh = np.array(Image.open(f'{d}/vneck_shade.webp').convert('L')).astype(np.float32) / 255
mk = np.array(Image.open(f'{d}/vneck_mask.webp').convert('RGBA'))
m2 = np.zeros((1024, 1024), np.uint8)
neck = np.zeros((1024, 1024), bool); neck[:175, CX - 165:CX + 166] = True
# alte Kragen-/Innenmasken im Halsbereich weg, neue setzen
mk[..., 0] = np.where(neck & ~ring, 0, mk[..., 0])
mk[..., 0] = np.where(ring, 255, mk[..., 0])
for c in (1, 2):
    mk[..., c] = np.where(outer, 0, mk[..., c])
m2[inner] = 255
# Alpha: Halsbereich genau die Außenkante (oben nichts überstehen lassen), sonst wie bisher
a = mk[..., 3]
top_band = np.zeros_like(neck); top_band[:30, CX - 130:CX + 131] = True
a = np.where(top_band & ~outer, 0, a)
a = np.where(outer, 255, a)
mk[..., 3] = a
# alter Kragenschatten knapp außerhalb des Rings: vom Stoff darunter übernehmen (kein dunkler Saum)
halo = np.array(Image.fromarray((outer * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(17))) > 127
halo &= ~outer & (a > 0)
ys, xs = np.where(halo)
for y, x in zip(ys, xs):
    for k in range(10, 30):
        yy = min(1023, y + k)
        if not halo[yy, x] and not outer[yy, x]:
            sh[y, x] = sh[yy, x]
            break
# Schatten im Ring: geglättet und begrenzt
blur = np.array(Image.fromarray((sh * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
sh = np.where(ring, np.clip(blur, 0.42, 0.58), sh)
Image.fromarray((sh * 255).clip(0, 255).astype(np.uint8)).save(f'{d}/vneck_shade.webp', quality=90, method=6)
Image.fromarray(mk, 'RGBA').save(f'{d}/vneck_mask.webp', lossless=True, method=6)
Image.fromarray(m2).save(f'{d}/vneck_mask2.webp', lossless=True, method=6)
print('ok vneck ring', int(ring.sum()), 'innen', int(inner.sum()))
