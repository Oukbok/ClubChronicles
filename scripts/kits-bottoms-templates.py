"""Shorts and socks templates for the kit renderer (Wunsch Pascal 14.12.2026).

Input: square renders of plain white shorts/socks on a flat dark background
(generated with Gemini, same camera and light for all), e.g. folder with
shorts-1975.jpg … shorts-2010.jpg, socks-classic.jpg, socks-modern.jpg.

Output (1024², like the shirt templates) images/kits/<cut>_{shade,mask,mask2}.webp:
  shade  luminance, 0.5 = flat fabric
  mask   alpha = outline; shorts: r waistband, g hem band, b side panels
                          socks:  r cuff, g ring zone, b foot
  mask2  visible inside (waist/sock opening) -> one plain colour
and prints the geometry (outline box in image fractions) for src/data/kitBottoms.ts.

Usage: python3 -I scripts/kits-bottoms-templates.py <input folder> [images/kits]
"""
import sys, json
import numpy as np
from PIL import Image, ImageFilter

CUTS = {
    'shorts1975': 'shorts-1975', 'shorts1980': 'shorts-1980', 'shorts1990': 'shorts-1990',
    'shorts2000': 'shorts-2000', 'shorts2010': 'shorts-2010',
    'socksclassic': 'socks-classic', 'socksmodern': 'socks-modern',
}

def smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)

def components(mask):
    """Label 4-connected components (simple flood fill on rows, numpy-friendly)."""
    H, W = mask.shape
    lab = np.zeros((H, W), np.int32)
    n = 0
    sizes = {}
    for y0, x0 in zip(*np.where(mask)):
        if lab[y0, x0]:
            continue
        n += 1
        stack = [(y0, x0)]
        lab[y0, x0] = n
        cnt = 0
        while stack:
            y, x = stack.pop()
            cnt += 1
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    stack.append((yy, xx))
        sizes[n] = cnt
    return lab, sizes

def outline(lum, bg):
    a = smooth(lum - bg, 22, 60)
    solid = a > 0.5
    # keep the big parts (1 for shorts, 2 for socks), fill holes
    small = Image.fromarray((solid * 255).astype(np.uint8)).resize((512, 512), Image.NEAREST)
    lab, sizes = components(np.asarray(small) > 0)
    keep = [k for k, v in sizes.items() if v > 0.02 * 512 * 512]
    big = np.isin(lab, keep)
    big = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).resize(lum.shape[::-1], Image.NEAREST)) > 0
    big = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    a = np.where(big, a, 0)
    # holes inside the outline (dark folds) become solid
    inv = ~(a > 0.5)
    lab2, sizes2 = components(np.asarray(Image.fromarray((inv * 255).astype(np.uint8)).resize((512, 512), Image.NEAREST)) > 0)
    border = set(np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]])))
    holes = np.isin(lab2, [k for k in sizes2 if k not in border])
    holes = np.asarray(Image.fromarray((holes * 255).astype(np.uint8)).resize(lum.shape[::-1], Image.NEAREST)) > 0
    a = np.where(holes, 1.0, a)
    # mirror symmetry around the image centre (renders are centred), straight clean edges
    a = (a + a[:, ::-1]) / 2
    a = smooth(a, 0.3, 0.7)
    return a

def opening(a, x0, x1, rim, top, band):
    """Visible inside of an opening: the band between the back edge (top outline) and the mirrored front edge."""
    solid = a > 0.5
    inner = np.zeros_like(solid)
    cols = [x for x in range(x0, x1 + 1) if solid[top:top + 40, x].any()]
    if len(cols) < 10:
        return inner, top
    yt = np.array([np.argmax(solid[:, x]) for x in cols])
    edge = max(3, len(cols) // 25)
    yc = np.median(np.concatenate([yt[:edge], yt[-edge:]]))
    for i, x in enumerate(cols):
        lo = yt[i] + rim
        hi = min(int(2 * yc - yt[i] - rim), band)
        if hi > lo:
            inner[lo:hi, x] = True
    return inner, int(yc)

def fold_row(lum, a, x0, x1, ylo, yhi):
    """Darkest row (fold/seam) in a range, measured on the middle of the part."""
    xm0 = x0 + (x1 - x0) // 4; xm1 = x1 - (x1 - x0) // 4
    prof = [lum[y, xm0:xm1][a[y, xm0:xm1] > 0.5].mean() if (a[y, xm0:xm1] > 0.5).any() else 255 for y in range(ylo, yhi)]
    k = 5
    prof = np.convolve(prof, np.ones(k) / k, mode='same')
    return ylo + int(np.argmin(prof[k:-k])) + k

def build(src):
    im = Image.open(src).convert('RGB')
    rgb = np.asarray(im).astype(np.float32)
    lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    bg = float(np.median(np.concatenate([lum[:40].ravel(), lum[-40:].ravel()])))
    a = outline(lum, bg)
    H, W = a.shape
    solid = a > 0.5
    ys, xs = np.where(solid)
    top, bottom, left, right = ys.min(), ys.max(), xs.min(), xs.max()
    fabric = np.median(lum[solid])
    shade = np.clip(0.5 + (lum - fabric) / 255 * 1.35, 0, 1)
    return rgb, lum, a, solid, shade, (top, bottom, left, right)

def shorts(src):
    rgb, lum, a, solid, shade, (top, bottom, left, right) = build(src)
    H, W = a.shape
    waist = fold_row(lum, a, left, right, top + 120, top + 300)
    inner, _ = opening(a, left, right, 10, top, waist)
    inner &= solid
    r = np.zeros_like(a); g = np.zeros_like(a); b = np.zeros_like(a)
    r[top:waist + 4, :] = 1
    # hem band along the bottom of each leg
    for x in range(left, right + 1):
        col = np.where(solid[:, x])[0]
        if not len(col):
            continue
        bx = col.max()
        if bx > top + 0.72 * (bottom - top):
            g[bx - 26:bx + 3, x] = 1
    # side panels: outer strip of each leg below the waistband
    for y in range(waist + 4, bottom + 1):
        row = np.where(solid[y])[0]
        if not len(row):
            continue
        b[y, row.min():row.min() + 95] = 1
        b[y, row.max() - 94:row.max() + 1] = 1
    g = np.where(r > 0, 0, g)
    return a, shade, r, g, b, inner, (top, bottom, left, right, waist)

def socks(src):
    rgb, lum, a, solid, shade, (top, bottom, left, right) = build(src)
    H, W = a.shape
    mid = W // 2
    lx0 = left; lx1 = mid - 1 - int(np.argmax(solid[:, :mid][:, ::-1].any(0)))
    cuff = fold_row(lum, a, lx0, lx1, top + 150, top + 420)
    inner = np.zeros_like(solid)
    for x0, x1 in ((lx0, lx1), (W - 1 - lx1, W - 1 - lx0)):
        o, _ = opening(a, x0, x1, 8, top, cuff)
        inner |= o
    inner &= solid
    r = np.zeros_like(a); g = np.zeros_like(a); b = np.zeros_like(a)
    r[top:cuff + 4, :] = 1
    ring_top = cuff + 40
    for k in range(2):
        g[ring_top + k * 70: ring_top + k * 70 + 38, :] = 1
    ankle = top + int(0.80 * (bottom - top))
    b[ankle:, :] = 1
    return a, shade, r, g, b, inner, (top, bottom, left, right, cuff)

def save(out, cut, a, shade, r, g, b, inner):
    def img(x):
        return Image.fromarray(np.clip(x * 255, 0, 255).astype(np.uint8))
    S = 1024
    al = a
    mask = np.stack([r * al, g * al, b * al, al], -1)
    Image.fromarray(np.clip(mask * 255, 0, 255).astype(np.uint8), 'RGBA').resize((S, S), Image.LANCZOS).save(f'{out}/{cut}_mask.webp', lossless=True, method=6)
    img(shade).resize((S, S), Image.LANCZOS).save(f'{out}/{cut}_shade.webp', quality=90, method=6)
    img(inner.astype(np.float32) * al).resize((S, S), Image.LANCZOS).convert('RGB').save(f'{out}/{cut}_mask2.webp', lossless=True, method=6)

def main(folder, out):
    geo = {}
    for cut, name in CUTS.items():
        src = f'{folder}/{name}.jpg'
        res = (shorts if cut.startswith('shorts') else socks)(src)
        a, shade, r, g, b, inner, (top, bottom, left, right, band) = res
        save(out, cut, a, shade, r, g, b, inner)
        n = a.shape[0]
        geo[cut] = {k: round(v / n, 4) for k, v in (('top', top), ('bottom', bottom), ('left', left), ('right', right), ('band', band))}
        print(cut, geo[cut])
    print(json.dumps(geo))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'images/kits')
