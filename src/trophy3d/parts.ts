// =============================================================================
// POKALE IN 3D – BAUSTEINE. Drehkörper aus einem Profil, Henkel, Ringe, Lorbeerkranz,
// Ball, Sockel je Epoche und die Werkstoffe (Silber, Gold, Holz, Lack, Marmor, Kristall).
// Farben stehen nur hier (wie stadium3d/palette.ts) – nicht im CSS.
// =============================================================================
import {
  CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  SphereGeometry, SplineCurve, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Material,
} from 'three';
import type { TrophyEra } from './designs';

export const TROPHY_COLORS = {
  silver: '#d7dbe0', silverWarm: '#d9d4c8', gold: '#e2b458', goldPale: '#e9cd8e', bronze: '#b0774a', chrome: '#eef1f4',
  walnut: '#4a2f1f', oak: '#6e4b2e', lacquer: '#15171a', marble: '#e8e6e1', marbleDark: '#2a2c30', redMarble: '#6d3528',
  enamel: '#1f3f7a', crystal: '#eaf3ff', malachite: '#1f6b4f', ribbon: '#8b1f2a',
} as const;

const cache = new Map<string, Material>();

/** Werkstoffe (einmal je Art und Epoche angelegt; die Epoche ändert die Politur). */
export function mat(kind: 'silver' | 'gold' | 'bronze' | 'chrome' | 'wood' | 'oak' | 'lacquer' | 'marble' | 'marbleDark' | 'redMarble' | 'enamel' | 'crystal' | 'glass' | 'malachite' | 'ribbon', era: TrophyEra = 'tv'): Material {
  const key = `${kind}:${era}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const polish = era === 'classic' ? 0.26 : era === 'tv' ? 0.17 : 0.1;
  const c = TROPHY_COLORS;
  let m: Material;
  switch (kind) {
    case 'silver': m = new MeshStandardMaterial({ color: era === 'classic' ? c.silverWarm : c.silver, metalness: 1, roughness: polish }); break;
    case 'gold': m = new MeshStandardMaterial({ color: era === 'classic' ? c.goldPale : c.gold, metalness: 1, roughness: polish + 0.04 }); break;
    case 'bronze': m = new MeshStandardMaterial({ color: c.bronze, metalness: 1, roughness: 0.32 }); break;
    case 'chrome': m = new MeshStandardMaterial({ color: c.chrome, metalness: 1, roughness: 0.05 }); break;
    case 'wood': m = new MeshStandardMaterial({ color: c.walnut, metalness: 0, roughness: 0.45 }); break;
    case 'oak': m = new MeshStandardMaterial({ color: c.oak, metalness: 0, roughness: 0.5 }); break;
    case 'lacquer': m = new MeshPhysicalMaterial({ color: c.lacquer, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }); break;
    case 'marble': m = new MeshPhysicalMaterial({ color: c.marble, metalness: 0, roughness: 0.22, clearcoat: 0.6 }); break;
    case 'marbleDark': m = new MeshPhysicalMaterial({ color: c.marbleDark, metalness: 0, roughness: 0.2, clearcoat: 0.8 }); break;
    case 'redMarble': m = new MeshPhysicalMaterial({ color: c.redMarble, metalness: 0, roughness: 0.25, clearcoat: 0.6 }); break;
    case 'enamel': m = new MeshPhysicalMaterial({ color: c.enamel, metalness: 0.2, roughness: 0.15, clearcoat: 1 }); break;
    case 'malachite': m = new MeshPhysicalMaterial({ color: c.malachite, metalness: 0, roughness: 0.2, clearcoat: 1 }); break;
    case 'ribbon': m = new MeshStandardMaterial({ color: c.ribbon, roughness: 0.7, side: DoubleSide }); break;
    case 'glass': m = new MeshPhysicalMaterial({ color: c.crystal, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.15, ior: 1.5, transparent: true, opacity: 0.55 }); break;
    case 'crystal': m = new MeshPhysicalMaterial({ color: c.crystal, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.4, ior: 1.9, iridescence: 0.4, transparent: true, opacity: 0.7, envMapIntensity: 2.2 }); break;
  }
  cache.set(key, m);
  return m;
}

export const mesh = (geo: BufferGeometry, m: Material, y = 0) => { const o = new Mesh(geo, m); o.position.y = y; o.castShadow = true; o.receiveShadow = true; return o; };

/** Drehkörper aus Profilpunkten [Radius, Höhe] von unten nach oben (weich durch eine Kurve gelegt). */
export function lathe(profile: [number, number][], m: Material, segs = 96, smooth = true): Mesh {
  const pts = profile.map(([r, y]) => new Vector2(Math.max(r, 0.0005), y));
  const line = smooth ? new SplineCurve(pts).getSpacedPoints(Math.max(60, profile.length * 10)) : pts;
  return mesh(new LatheGeometry(line, segs), m);
}

/** Wulst / Band als liegender Ring in Höhe y. */
export function ring(r: number, y: number, tube: number, m: Material): Mesh {
  const o = mesh(new TorusGeometry(r, tube, 16, 96), m, y);
  o.rotation.x = Math.PI / 2;
  return o;
}

/** Henkel: Rohr durch Punkte [Abstand von der Achse, Höhe], je Seite gedreht (n Henkel rundum). */
export function handles(path: [number, number][], tube: number, m: Material, n = 2, phase = 0): Group {
  const g = new Group();
  const curve = new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, 0)));
  const geo = new TubeGeometry(curve, 64, tube, 12, false);
  for (let i = 0; i < n; i++) {
    const h = mesh(geo, m);
    h.rotation.y = phase + (i * Math.PI * 2) / n;
    g.add(h);
  }
  return g;
}

/** Klassischer Ball (Ikosaeder, facettiert) in Höhe y. */
export function ball(r: number, y: number, m: Material): Mesh {
  const geo = new IcosahedronGeometry(r, 1);
  return mesh(geo, m, y);
}

/** Kugel (glatt) in Höhe y. */
export const sphere = (r: number, y: number, m: Material) => mesh(new SphereGeometry(r, 48, 32), m, y);

/** Lorbeerkranz: kleine Blätter (gestauchte Kugeln) auf einem Kreis, in der Ebene x/y (für Teller). */
export function laurel(r: number, m: Material, leaves = 36, gap = 0.55): Group {
  const g = new Group();
  const geo = new SphereGeometry(1, 10, 8);
  const span = Math.PI * 2 - gap;
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + gap / 2 + (i / (leaves - 1)) * span;
    for (const side of [-1, 1]) {
      const leaf = mesh(geo, m);
      leaf.scale.set(r * 0.05, r * 0.022, r * 0.018);
      const rr = r + side * r * 0.035;
      leaf.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0);
      leaf.rotation.z = a + Math.PI / 2 + side * 0.5;
      g.add(leaf);
    }
  }
  return g;
}

/** Sockel je Epoche: Nussbaum mit Silberband, schwarzer Lack, Marmor mit dunklem Fuß. Gibt Höhe der Oberkante zurück. */
export function plinth(g: Group, era: TrophyEra, r: number, h: number, square = false): number {
  const segs = square ? 4 : 64;
  const geo = (rt: number, rb: number, hh: number) => { const c = new CylinderGeometry(rt, rb, hh, segs); if (square) c.rotateY(Math.PI / 4); return c; };
  if (era === 'classic') {
    g.add(mesh(geo(r * 0.92, r, h * 0.7), mat('wood', era), h * 0.35));
    g.add(mesh(geo(r * 0.94, r * 0.94, h * 0.12), mat('silver', era), h * 0.7 + h * 0.06));
    g.add(mesh(geo(r * 0.8, r * 0.88, h * 0.18), mat('wood', era), h * 0.82 + h * 0.09));
  } else if (era === 'tv') {
    g.add(mesh(geo(r * 0.9, r, h * 0.92), mat('lacquer', era), h * 0.46));
    g.add(mesh(geo(r * 0.86, r * 0.9, h * 0.08), mat('silver', era), h * 0.96));
  } else {
    g.add(mesh(geo(r, r, h * 0.3), mat('marbleDark', era), h * 0.15));
    g.add(mesh(geo(r * 0.88, r * 0.88, h * 0.7), mat('marble', era), h * 0.65));
  }
  return h;
}

export const tint = (m: Material, hex: string) => { (m as MeshStandardMaterial).color = new Color(hex); return m; };
