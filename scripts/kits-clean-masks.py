"""Clean the kit studio masks (Wunsch Pascal 14.12.2026).

- mask2 (inside of the shirt): one solid region that fills everything between
  the collar ring, no pattern shining through, no gaps between collar and inside.
- mask alpha: clean hem and clean side edges at the bottom (no feet, no notches).

Usage: python3 -I scripts/kits-clean-masks.py images/kits
Writes <cut>_mask.webp / <cut>_mask2.webp in place (lossless).
"""
import sys
import numpy as np
from PIL import Image

def clean_inner(m, m2):
    collar = m[..., 0].astype(np.int32)
    alpha = m[..., 3].astype(np.int32)
    old = m2 > 20
    ys, _ = np.where(collar > 128)
    ymax = ys.max()
    allowed = (alpha > 128) & (collar < 128)
    inner = np.zeros_like(old)
    H, W = collar.shape
    for y in range(0, ymax + 1):
        row = allowed[y]
        x = 0
        while x < W:
            if not row[x]:
                x += 1
                continue
            s = x
            while x < W and row[x]:
                x += 1
            e = x - 1
            if not old[y, s:e + 1].any() and not (e - s < 60 and y > 0 and inner[y - 1, s:e + 1].any()):
                continue
            left = s > 0 and collar[y, s - 1] > 0 and any(collar[y, max(0, s - 4):s] > 128)
            right = e < W - 1 and collar[y, e + 1] > 0 and any(collar[y, e + 1:e + 5] > 128)
            if left and right:
                inner[y, s:e + 1] = True
    inner |= old & (collar < 128)
    # close single-row holes vertically
    for _ in range(2):
        up = np.roll(inner, 1, 0); dn = np.roll(inner, -1, 0)
        inner |= up & dn & (collar < 128) & (alpha > 128)
    # reach under the anti-aliased collar edge so the collar sits on a solid inside
    out = inner.copy()
    for dy in (-2, -1, 0, 1, 2):
        for dx in (-2, -1, 0, 1, 2):
            out |= np.roll(np.roll(inner, dy, 0), dx, 1) & (collar > 0) & (collar < 255)
    return (out * 255).astype(np.uint8)

def clean_hem(m):
    a = m[..., 3].astype(np.float32)
    H, W = a.shape
    solid = a > 128
    bottom = np.full(W, -1)
    for x in range(W):
        col = np.where(solid[:, x])[0]
        if len(col):
            bottom[x] = col.max()
    body = np.where(bottom > H * 0.8)[0]
    x0, x1 = body.min(), body.max()
    span = x1 - x0
    core = body[(body > x0 + span * 0.1) & (body < x1 - span * 0.1)]
    # robust: median filter of the bottom line, then quadratic fit
    b = bottom[core].astype(np.float32)
    k = 15
    med = np.array([np.median(b[max(0, i - k):i + k + 1]) for i in range(len(b))])
    coef = np.polyfit(core, med, 2)
    curve = np.polyval(coef, np.arange(W))
    yb = int(curve[x0:x1 + 1].min()) - 60
    # side edges: straight lines fitted on the rows above the hem zone
    rows = np.arange(yb - 120, yb)
    left = np.array([np.where(solid[y, :W // 2])[0].min() for y in rows])
    right = np.array([W // 2 + np.where(solid[y, W // 2:])[0].max() for y in rows])
    lc = np.polyfit(rows, left, 1); rc = np.polyfit(rows, right, 1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    lo = np.polyval(lc, yy); hi = np.polyval(rc, yy)
    cov = np.clip(curve[None, :] + 0.5 - yy, 0, 1)
    cov = np.minimum(cov, np.clip(xx - lo + 0.5, 0, 1))
    cov = np.minimum(cov, np.clip(hi - xx + 0.5, 0, 1))
    zone = yy >= yb
    new = np.where(zone, cov * 255, a)
    m = m.copy()
    m[..., 3] = np.clip(new, 0, 255).astype(np.uint8)
    # channels outside the new outline carry nothing
    for c in range(3):
        ch = m[..., c].astype(np.float32)
        m[..., c] = np.where(zone, np.minimum(ch, m[..., 3]), ch).astype(np.uint8)
    return m

def main(folder):
    for cut in ('crew', 'vneck', 'polo'):
        mp = f'{folder}/{cut}_mask.webp'; m2p = f'{folder}/{cut}_mask2.webp'
        m = np.array(Image.open(mp).convert('RGBA'))
        m2 = np.array(Image.open(m2p).convert('L'))
        inner = clean_inner(m, m2)
        m = clean_hem(m)
        Image.fromarray(m, 'RGBA').save(mp, lossless=True)
        Image.fromarray(inner, 'L').convert('RGB').save(m2p, lossless=True)
        print(cut, 'inner px', int((inner > 128).sum()))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'images/kits')
