// Alle Trikot-Vorlagen je Epoche (data/kitTemplates.ts) mit drei Farbsätzen, dazu der Kragen vergrößert.
// Bündelt tests/kit-gallery/templates.mjs.
import { resolveKit } from '../../src/data/kits';
import { kitCanvas } from '../../src/components/kit/kitRenderer';
import { allShirtTemplates, templateGeometry } from '../../src/data/kitTemplates';
import type { Kit, KitCut, KitStyle } from '../../src/types';

const SETS: [string, string, string, KitStyle][] = [
  ['#c8102e', '#f4f4f2', '#111418', 'einfarbig'], ['#f4f4f2', '#c8102e', '#1b1e24', 'einfarbig'],
  ['#1b2a55', '#5f97cf', '#f4f4f2', 'streifen'], ['#f2c010', '#151515', '#151515', 'rauten'],
];
(window as unknown as { render: (only?: string) => Promise<void> }).render = async (only?: string) => {
  const keys = allShirtTemplates().filter((k) => !only || k.startsWith(only)).sort();
  const px = 300, cols = SETS.length + 2;
  const out = document.createElement('canvas');
  out.width = cols * px; out.height = keys.length * (px + 26);
  const x = out.getContext('2d')!;
  x.fillStyle = '#d9d6cf'; x.fillRect(0, 0, out.width, out.height);
  for (let r = 0; r < keys.length; r++) {
    const key = keys[r];
    const m = key.match(/^(crew|vneck|polo)(\d{4})(l?)(b?)$/)!;
    for (let i = 0; i < SETS.length + 2; i++) {
      const [a, b, c, st] = SETS[Math.min(i, SETS.length - 1)];
      const kit: Kit = { primary: a, secondary: b, accent: c, collar: i === 1 ? '#c8102e' : c, cuff: i === 1 ? '#c8102e' : c, pattern: 'solid', style: st,
        cut: m[1] as KitCut, era: Number(m[2]), long: m[3] === 'l', count: 7, width: 0.45 };
      const big = i >= SETS.length;
      const k2 = big ? { ...kit, primary: i === SETS.length ? '#c8102e' : '#f4f4f2', collar: i === SETS.length ? '#111418' : '#c8102e', style: 'einfarbig' as KitStyle } : kit;
      const cv = await kitCanvas(resolveKit(k2), null, big ? 1024 : px, true, m[4] === 'b');
      const gx = i * px, gy = r * (px + 26);
      if (cv) {
        if (big) { const g = templateGeometry(key); const w = 0.36 * 1024; x.drawImage(cv, g.center * 1024 - w / 2, 0, w, w, gx, gy, px, px); }
        else x.drawImage(cv, gx, gy, px, px);
      }
    }
    x.fillStyle = '#1b1e24'; x.font = '600 15px sans-serif';
    x.fillText(key, 8, r * (px + 26) + px + 18);
  }
  out.id = 'gallery';
  document.body.appendChild(out);
};
