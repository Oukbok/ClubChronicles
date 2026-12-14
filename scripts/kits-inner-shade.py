"""Innenseite der Trikotvorlagen ruhig machen (Wunsch Pascal 14.12.2026: einfarbig, aber nicht starr).
Ersetzt den Schatten in der Innenfläche (mask2) durch einen weichen Lichtverlauf: oben im Rücken
dunkler, zum Ausschnitt hin heller, an den Seiten leicht abgedunkelt; ohne Falten oder Etikett.
Die Kante der Innenmaske wird leicht geglättet.

  python3 -I scripts/kits-inner-shade.py images/kits crew vneck polo
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

d = sys.argv[1]
for cut in sys.argv[2:]:
    sh = np.array(Image.open(f'{d}/{cut}_shade.webp').convert('L')).astype(np.float32) / 255
    m2img = Image.open(f'{d}/{cut}_mask2.webp').convert('L')
    m2 = np.array(m2img).astype(np.float32) / 255
    ys, xs = np.where(m2 > 0.5)
    y0, y1 = ys.min(), ys.max()
    cx = (xs.min() + xs.max()) / 2
    hw = max(1.0, (xs.max() - xs.min()) / 2)
    yy, xx = np.mgrid[0:sh.shape[0], 0:sh.shape[1]].astype(np.float32)
    t = np.clip((yy - y0) / max(1, y1 - y0), 0, 1)
    v = 0.31 + 0.12 * t ** 0.8 - 0.05 * np.clip(np.abs(xx - cx) / hw, 0, 1) ** 2
    # weiche Mischung: Innenmaske leicht weichgezeichnet, damit kein harter Rand entsteht
    # Verlauf reicht 2 px unter den Kragenrand: kein heller Rest der alten Vorlage an der Kante
    soft = np.array(m2img.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32) / 255
    w = np.clip(soft * 1.3, 0, 1)
    out = sh * (1 - w) + v * w
    Image.fromarray((out * 255).clip(0, 255).astype(np.uint8)).save(f'{d}/{cut}_shade.webp', quality=90, method=6)
    # Maske: Kante glätten (Shader nimmt smoothstep 0,1–0,6)
    Image.fromarray((np.array(m2img.filter(ImageFilter.GaussianBlur(0.8)))).astype(np.uint8)).save(f'{d}/{cut}_mask2.webp', lossless=True, method=6)
    print('ok', cut, int(y0), int(y1), round(cx, 1))
