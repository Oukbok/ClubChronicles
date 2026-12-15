"""Shirt templates per era for the kit renderer (Wunsch Pascal 15.12.2026: neu, hochwertig, je Epoche).

Input: for each template a pair of square renders made with Gemini (same chat, "exactly the same
image"), so both are pixel-aligned:
  <name>-photo.jpg   plain white shirt on flat anthracite, with fabric structure
  <name>-mask.jpg    the same image colour-coded: collar #FF0000, cuffs #00FF00,
                     visible inside #0000FF, sleeves #FFFF00, rest white
Names: <era>-<cut>[-back] or <era>-keeper-<cut>[-back] (long sleeves -> key suffix l),
e.g. 1970-crew, 1970-crew-back, 1990-polo, 2000-keeper-vneck.

Output images/kits/<cut><era>[b]_{shade,mask,mask2}.webp (1024², like the old templates):
  shade  luminance, 0.5 = average fabric (the shader multiplies by shade*2) – keeps the knit
  mask   r collar, g cuff, b sleeve (incl. cuff), a outline
  mask2  inside of the shirt (one colour in the shader)
and prints the geometry (centre, body half width, top, hem, crest box) as JSON for
src/data/kitTemplates.ts.

Usage: python3 -I scripts/kits-shirt-templates.py <input folder> images/kits src/data/kitTemplateGeometry.ts
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter

SIZE = 1024
MARGIN = 8
DETAIL = 0.9   # extra fine structure (knit, mesh, jacquard)


def smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def grow(a, px):
    return np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(px * 2 + 1))) > 127


def shrink(a, px):
    return np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(px * 2 + 1))) > 127


def largest(mask):
    """Keep connected parts larger than 1 % (drop specks), via a coarse flood fill."""
    small = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize((256, 256), Image.NEAREST)) > 127
    lab = np.zeros(small.shape, np.int32)
    n, keep = 0, []
    for y0, x0 in zip(*np.where(small)):
        if lab[y0, x0]:
            continue
        n += 1
        st = [(y0, x0)]
        lab[y0, x0] = n
        c = 0
        while st:
            y, x = st.pop()
            c += 1
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < 256 and 0 <= xx < 256 and small[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    st.append((yy, xx))
        if c > 0.01 * 256 * 256 * 0.05:
            keep.append(n)
    k = np.isin(lab, keep)
    k = np.asarray(Image.fromarray((k * 255).astype(np.uint8)).resize(mask.shape[::-1], Image.NEAREST)) > 127
    return mask & grow(k, 2)


def classify(m):
    r, g, b = m[..., 0], m[..., 1], m[..., 2]
    red = (r > 150) & (g < 110) & (b < 110)
    green = (g > 150) & (r < 140) & (b < 140)
    blue = (b > 140) & (r < 110) & (g < 130)
    yellow = (r > 150) & (g > 150) & (b < 120)
    return red, green, blue, yellow


def soft(mask, r=1.2):
    """Clean a hard JPEG class mask (open/close) and anti-alias its edge."""
    m = shrink(grow(mask, 2), 2)
    m = grow(shrink(m, 1), 1)
    return blur(m.astype(np.float32), r)


def process(src, name):
    photo = np.asarray(Image.open(os.path.join(src, name + '-photo.jpg')).convert('RGB')).astype(np.float32)
    code = np.asarray(Image.open(os.path.join(src, name + '-mask.jpg')).convert('RGB')).astype(np.float32)
    H, W = photo.shape[:2]
    bg = np.median(np.concatenate([photo[:40, :40].reshape(-1, 3), photo[:40, -40:].reshape(-1, 3)]), 0)
    dist = np.sqrt(((photo - bg) ** 2).sum(2))
    alpha = smooth(dist, 18, 55)
    solid = largest(alpha > 0.5)
    alpha = alpha * grow(solid, 3)

    red, green, blue, yellow = classify(code)
    collar, cuff, inner = soft(red & solid), soft(green & solid), soft(blue & solid)
    sleeve = np.maximum(soft((yellow | green) & solid, 1.5), cuff)

    lum = photo.mean(2) / 255.0
    body = solid & (collar < 0.1) & (inner < 0.1) & (cuff < 0.1)
    base = np.median(lum[body])
    shade = lum / base * 0.5
    if inner.max() > 0.5:
        # inside: own level, so the shader decides how dark the one colour is (soft light only)
        ib = inner > 0.5
        ishade = lum / max(np.median(lum[ib]), 1e-3) * 0.5
        shade = shade * (1 - inner) + ishade * inner
    # fabric structure a bit stronger, so it also shows on dark and saturated colours (Wunsch Pascal 15.12.2026)
    detail = shade - blur(shade * 0.5, 2.5) * 2
    shade = shade + detail * DETAIL
    shade = np.clip(shade, 0, 1)
    # edge pixels mix with the dark background -> take the shade from just inside instead
    core = shrink(solid, 3)
    fill = shade.copy()
    for _ in range(6):
        g = np.asarray(Image.fromarray((np.where(core, fill, 0) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))).astype(np.float32) / 255
        fill = np.where(core, fill, g)
        core = grow(core, 2)
    shade = np.where(shrink(solid, 3), shade, fill)

    ys, xs = np.where(solid)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    scale = (SIZE - 2 * MARGIN) / max(x1 - x0 + 1, y1 - y0 + 1)
    # horizontal centre = symmetry axis of the torso (middle of the hem)
    hem_rows = solid[int(y1 - (y1 - y0) * 0.08)]
    hx = np.where(hem_rows)[0]
    cx = (hx.min() + hx.max()) / 2
    ox = SIZE / 2 - cx * scale
    oy = MARGIN - y0 * scale

    def place(a, mode=Image.BILINEAR):
        img = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
        out = img.transform((SIZE, SIZE), Image.AFFINE, (1 / scale, 0, -ox / scale, 0, 1 / scale, -oy / scale), resample=Image.BICUBIC)
        return np.asarray(out)

    A = place(alpha)
    S = place(shade)
    R, G, B, I = place(collar), place(cuff), place(sleeve), place(inner)
    S = np.where(A > 0, S, 128).astype(np.uint8)
    return {'shade': S, 'mask': np.dstack([R, G, B, A]), 'mask2': I,
            'geo': geometry(A > 127, R > 127, B > 127)}


def geometry(solid, collar, sleeve):
    ys, xs = np.where(solid)
    top, hem = ys.min() / SIZE, ys.max() / SIZE
    # torso width just below the sleeves (contiguous run around the hem centre)
    hrow = np.where(solid[int(ys.max() - (ys.max() - ys.min()) * 0.06)])[0]
    cx = (hrow.min() + hrow.max()) / 2
    sy = np.where(sleeve.any(1))[0]
    y_ch = int(min(sy.max() + 0.03 * SIZE, ys.max() - 0.2 * SIZE)) if len(sy) else int(ys.min() + (ys.max() - ys.min()) * 0.45)
    row = solid[y_ch] & ~sleeve[y_ch]
    l = r = int(round(cx))
    while l > 0 and row[l - 1]:
        l -= 1
    while r < SIZE - 1 and row[r + 1]:
        r += 1
    half = (r - l) / 2
    side = collar.copy()
    side[:, int(cx - half * 0.35):int(cx + half * 0.35) + 1] = False   # without placket / V point
    cy = np.where(side)[0]
    neck = cy.max() / SIZE if len(cy) else top + 0.15
    # crest on the left chest (viewer's right), like the old templates
    cw = half * 0.55 / SIZE
    crest = [round(cx / SIZE + half / SIZE * 0.32, 4), round(neck + 0.04, 4), round(cw, 4), round(cw * 1.2, 4)]
    return {'center': round(float(cx) / SIZE, 4), 'bodyHalf': round(float(half) / SIZE, 4), 'top': round(float(top), 4), 'hem': round(float(hem), 4), 'crest': [float(x) for x in crest]}


def main():
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else 'images/kits'
    geo = {}
    for f in sorted(os.listdir(src)):
        if not f.endswith('-photo.jpg'):
            continue
        name = f[:-len('-photo.jpg')]
        if not os.path.exists(os.path.join(src, name + '-mask.jpg')):
            print('ohne Maske:', name, file=sys.stderr)
            continue
        parts = name.split('-')
        long = parts[1] == 'keeper'
        if long: parts = [parts[0]] + parts[2:]
        era, cut, back = parts[0], parts[1], len(parts) > 2 and parts[2] == 'back'
        key = f'{cut}{era}' + ('l' if long else '') + ('b' if back else '')
        r = process(src, name)
        Image.fromarray(r['shade']).save(os.path.join(out, key + '_shade.webp'), quality=92, method=6)
        Image.fromarray(r['mask'], 'RGBA').save(os.path.join(out, key + '_mask.webp'), lossless=True, method=6)
        Image.fromarray(r['mask2']).save(os.path.join(out, key + '_mask2.webp'), lossless=True, method=6)
        geo[key] = r['geo']
        print(key, r['geo'], file=sys.stderr)
    if len(sys.argv) > 3:
        lines = ['// Erzeugt von scripts/kits-shirt-templates.py (Lage von Rumpf und Wappen je Vorlage, Anteile der Bildbreite).',
                 "import type { CutGeometry } from './kitStudio';", '',
                 'export const TEMPLATE_GEOMETRY: Record<string, CutGeometry> = {']
        for k in sorted(geo):
            v = geo[k]
            lines.append(f"  {k}: {{ center: {v['center']}, bodyHalf: {v['bodyHalf']}, top: {v['top']}, hem: {v['hem']}, "
                         f"crest: [{', '.join(str(x) for x in v['crest'])}] }},")
        lines.append('};')
        open(sys.argv[3], 'w').write('\n'.join(lines) + '\n')
    print(json.dumps(geo, indent=1))


if __name__ == '__main__':
    main()
