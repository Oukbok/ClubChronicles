"""Polokragen sauber nachzeichnen (Wunsch Pascal 14.12.2026: Kragen beim Torwart schlecht ausgeschnitten).
Kragen (Rückenband, zwei Kragenspitzen, V-Leiste) und Innenseite als symmetrische Vielecke um die Mitte
der Vorlage; Alpha deckt den Kragen voll ab. Punkte = linke Hälfte, rechts gespiegelt.

  python3 -I scripts/kits-polo-collar.py images/kits
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

d = sys.argv[1]
CX = 520
SS = 4  # Überabtastung für glatte Kanten vor dem Schwellwert

def sym(left):
    """Vieleck aus der linken Hälfte (von oben Mitte im Uhrzeigersinn gegen) + Spiegelung."""
    right = [(2 * CX - x, y) for x, y in reversed(left)]
    return left + right

BACK = sym([(CX, 8), (438, 8), (427, 12), (422, 20), (426, 46), (CX, 46)])          # Rückenkragen
OPEN = sym([(CX, 46), (447, 46), (439, 50), (435, 58), (434, 70), (436, 124), (450, 129), (CX, 174)])                # Innenseite
FLAP = [(436, 8), (421, 15), (398, 33), (380, 62), (389, 147), (442, 136), (433, 126), (433, 46), (426, 40)]
FLAP_R = [(2 * CX - x, y) for x, y in FLAP]
VBAND = sym([(CX, 174), (450, 129), (443, 136), (CX, 190)])                           # V-Leiste

def poly_mask(polys):
    im = Image.new('L', (1024 * SS, 1024 * SS), 0)
    dr = ImageDraw.Draw(im)
    for p in polys:
        dr.polygon([(x * SS, y * SS) for x, y in p], fill=255)
    return np.array(im.resize((1024, 1024), Image.LANCZOS)) > 127

GUSSET = [(433, 124), (451, 128), (444, 137), (440, 137)]  # Zwickel zwischen Kragenspitze und V-Leiste
collar = poly_mask([BACK, FLAP, FLAP_R, VBAND, GUSSET, [(2 * CX - x, y) for x, y in GUSSET]])
OPEN_SQ = sym([(CX, 46), (433, 46), (433, 126), (450, 129), (CX, 174)])
inner = poly_mask([OPEN]) & ~collar
# Ecken zwischen gerundeter Öffnung und Kragen gehören zum Kragen (keine Lücke mit Stoffmuster)
collar |= poly_mask([OPEN_SQ]) & ~inner
mk = np.array(Image.open(f'{d}/polo_mask.webp').convert('RGBA'))
m2 = np.zeros((1024, 1024), np.uint8)
# Halsbereich neu: bisherige Kragen-/Innenmasken oben weg, dann die Vielecke
top = np.zeros((1024, 1024), bool); top[:200, 360:681] = True
mk[..., 0] = np.where(top, 0, mk[..., 0])
mk[..., 0] = np.where(collar, 255, mk[..., 0])
m2[inner] = 255
mk[..., 3] = np.where(collar | inner, 255, mk[..., 3])
# Ärmel/Bündchen-Masken nicht in den Kragen ragen lassen
mk[..., 1] = np.where(collar | inner, 0, mk[..., 1])
mk[..., 2] = np.where(collar | inner, 0, mk[..., 2])
Image.fromarray(mk, 'RGBA').save(f'{d}/polo_mask.webp', lossless=True, method=6)
Image.fromarray(m2).save(f'{d}/polo_mask2.webp', lossless=True, method=6)
print('ok polo', int(collar.sum()), int(inner.sum()))
