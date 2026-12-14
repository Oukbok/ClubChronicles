// Galerie aller Trikot-Muster (tests/kit-gallery/run.mjs bündelt diese Datei und rendert sie im Browser).
import { KIT_STYLES } from '../../src/data/kitStudio';
import { resolveKit } from '../../src/data/kits';
import { kitCanvas } from '../../src/components/kit/kitRenderer';
import type { Kit } from '../../src/types';

const COLORS: [string, string, string][] = [
  ['#c8102e', '#f4f4f2', '#111418'], ['#1b2a55', '#5f97cf', '#f4f4f2'], ['#1d5a31', '#f2f2ee', '#c9a64a'],
  ['#f2c010', '#151515', '#f4f4f2'], ['#56288a', '#c9a64a', '#f4f4f2'],
];
(window as unknown as { renderGallery: () => Promise<void> }).renderGallery = async () => {
  const px = 220, cols = 10;
  const out = document.createElement('canvas');
  out.width = cols * px; out.height = Math.ceil(KIT_STYLES.length / cols) * (px + 26);
  const x = out.getContext('2d')!;
  x.fillStyle = '#d9d6cf'; x.fillRect(0, 0, out.width, out.height);
  for (let i = 0; i < KIT_STYLES.length; i++) {
    const st = KIT_STYLES[i];
    const [a, b, c] = COLORS[i % COLORS.length];
    const kit: Kit = { primary: a, secondary: b, accent: c, collar: b, cuff: b, pattern: 'solid', style: st.key, cut: (['crew', 'vneck', 'polo'] as const)[i % 3] };
    const cv = await kitCanvas(resolveKit(kit), null, px, true);
    const gx = (i % cols) * px, gy = Math.floor(i / cols) * (px + 26);
    if (cv) x.drawImage(cv, gx, gy, px, px);
    x.fillStyle = '#1b1e24'; x.font = '600 14px sans-serif'; x.textAlign = 'center';
    x.fillText(`${i} ${st.label}`, gx + px / 2, gy + px + 18);
  }
  out.id = 'gallery';
  document.body.appendChild(out);
};
