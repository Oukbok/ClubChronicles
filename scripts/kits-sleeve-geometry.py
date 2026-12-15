#!/usr/bin/env python3
# Ärmelfläche je Trikotvorlage (Sponsoring › Trikot-Vorschau): sucht in images/kits/<vorlage>_mask.webp den
# Ärmel auf der rechten Bildseite (Blaukanal, ohne Bündchen) und das Bündchen (Grün+Blau), legt die Fläche in die
# Mitte des Oberarms und dreht sie entlang der Armrichtung (Schulter → Bündchen). Werte als Anteile der Bildbreite.
#   python3 -I scripts/kits-sleeve-geometry.py   → schreibt src/data/kitSleeveGeometry.ts
import glob, math, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = []
for f in sorted(glob.glob(os.path.join(ROOT, 'images/kits/*_mask.webp'))):
    key = os.path.basename(f)[:-len('_mask.webp')]
    if not key.startswith(('crew', 'vneck', 'polo')) or key.endswith('b'):
        continue
    m = np.asarray(Image.open(f).convert('RGBA')).astype(int)
    H, W = m.shape[:2]
    a = m[..., 3] > 128
    sleeve = a & (m[..., 2] > 128) & (m[..., 1] < 100)
    cuff = a & (m[..., 1] > 128) & (m[..., 2] > 128)
    right = np.zeros_like(a); right[:, W // 2:] = True
    sy, sx = np.nonzero(sleeve & right)
    cy, cx = np.nonzero(cuff & right)
    if len(sx) < 100 or len(cx) < 20:
        continue
    cuff_c = np.array([cx.mean(), cy.mean()])
    top = sy.min()
    long = key.endswith('l')
    # Oberarm: beim langen Ärmel nur das obere Drittel bis zum Bündchen, beim kurzen der ganze Ärmel
    lim = top + (cuff_c[1] - top) * (0.42 if long else 1.0)
    sel = sy <= lim
    p = np.array([sx[sel].mean(), sy[sel].mean()])
    d = cuff_c - p
    ang = math.degrees(math.atan2(d[1], d[0]))
    # Breite quer zur Armrichtung an der Stelle p
    v = d / np.linalg.norm(d); n = np.array([-v[1], v[0]])
    along = (sx - p[0]) * v[0] + (sy - p[1]) * v[1]
    across = (sx - p[0]) * n[0] + (sy - p[1]) * n[1]
    near = np.abs(along) < W * 0.01
    width = across[near].max() - across[near].min()
    # Mitte quer zum Arm nachziehen (Schwerpunkt kann am Rumpf kleben)
    mid = (across[near].max() + across[near].min()) / 2
    p = p + n * mid
    rows.append((key, p[0] / W, p[1] / H, ang - 90, width / W))

out = ['// Erzeugt von scripts/kits-sleeve-geometry.py (Ärmelfläche rechts im Bild je Vorlage: Mitte x/y, Drehung in Grad, Ärmelbreite).',
       '// Anteile der Bildbreite; Drehung 0 = Arm hängt senkrecht, negativ = Arm geht nach rechts unten.',
       'export const SLEEVE_GEOMETRY: Record<string, [number, number, number, number]> = {']
for key, x, y, r, w in rows:
    out.append(f'  {key}: [{x:.4f}, {y:.4f}, {r:.1f}, {w:.4f}],')
out.append('};')
open(os.path.join(ROOT, 'src/data/kitSleeveGeometry.ts'), 'w').write('\n'.join(out) + '\n')
print('\n'.join(out))
