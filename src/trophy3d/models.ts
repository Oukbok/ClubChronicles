// =============================================================================
// POKALE IN 3D – GEBAUTE MODELLE. Je Form ein eigener, erfundener Pokal aus den Bausteinen
// in parts.ts (Drehkörper, Henkel, Ringe …). Sie sind der Rückfall, solange keine GLB-Datei
// für die Form freigeschaltet ist (data/trophyModels.ts), und laufen ohne Ladezeit.
// Maße: Höhe ≈ 1, Fuß auf y = 0, Achse = y.
// =============================================================================
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Shape, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three';
import type { TrophyDesignId, TrophyEra } from './designs';
import { ball, handles, lathe, laurel, mat, mesh, plinth, ring, sphere } from './parts';

type Builder = (era: TrophyEra) => Group;

/** Profil versetzen (Höhe + dy). */
const up = (p: [number, number][], dy: number): [number, number][] => p.map(([r, y]) => [r, y + dy]);

/** Aufrechter Teller mit Ständer (Meisterteller, Staffelplakette). */
function plate(era: TrophyEra, opts: { r: number; modern: boolean; small?: boolean }): Group {
  const g = new Group();
  const base = opts.small ? 0.1 : 0.12;
  if (opts.small) {
    // Schild aus Eiche, darauf der Teller
    g.add(mesh(new BoxGeometry(0.62, base, 0.24), mat(era === 'classic' ? 'wood' : 'lacquer', era), base / 2));
    const s = new Shape();
    s.moveTo(-0.34, 0.95); s.lineTo(0.34, 0.95); s.lineTo(0.34, 0.45); s.quadraticCurveTo(0.3, 0.2, 0, 0.12); s.quadraticCurveTo(-0.3, 0.2, -0.34, 0.45); s.closePath();
    const shield = mesh(new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), mat('oak', era));
    shield.position.set(0, base - 0.08, -0.04);
    g.add(shield);
  } else {
    plinth(g, era, 0.36, base, opts.modern);
    // schräger Halter
    g.add(mesh(new BoxGeometry(0.44, 0.06, 0.12), mat(opts.modern ? 'chrome' : 'silver', era), base + 0.03));
  }
  const cy = opts.small ? 0.58 : base + opts.r + 0.04;
  const disc = new Group();
  disc.position.set(0, cy, opts.small ? 0.03 : 0);
  disc.rotation.x = opts.small ? 0 : -0.12;
  const face = (geo: CylinderGeometry, m: ReturnType<typeof mat>, z = 0) => { const o = mesh(geo, m); o.rotation.x = Math.PI / 2; o.position.z = z; return o; };
  const R = opts.r;
  disc.add(face(new CylinderGeometry(R, R, 0.035, 128), mat('silver', era)));
  const rimT = new TorusGeometry(R, 0.018, 16, 128);
  disc.add(mesh(rimT, mat(opts.modern ? 'chrome' : 'silver', era)));
  if (opts.modern) {
    const en = new TorusGeometry(R * 0.72, R * 0.09, 12, 128);
    const e = mesh(en, mat('enamel', era)); e.scale.z = 0.25; e.position.z = 0.02; disc.add(e);
    disc.add(face(new CylinderGeometry(R * 0.42, R * 0.46, 0.05, 96), mat('chrome', era), 0.03));
    const b = ball(R * 0.22, 0, mat('silver', era)); b.position.z = 0.08; disc.add(b);
  } else {
    for (const k of [0.86, 0.8, 0.74]) { const t = mesh(new TorusGeometry(R * k, 0.004, 8, 128), mat('silver', 'classic')); t.position.z = 0.019; disc.add(t); }
    const l = laurel(R * 0.58, mat('gold', era)); l.position.z = 0.03; disc.add(l);
    const b = ball(R * 0.22, 0, mat('gold', era)); b.position.z = 0.06; disc.add(b);
  }
  g.add(disc);
  return g;
}

/** Deckelpokal mit Kugelknauf (Landespokal klassisch, Pokalsieger, DDR). */
function lidded(era: TrophyEra, o: { bands?: boolean; slim?: boolean; handles?: boolean; base?: 'plinth' | 'red'; noKnob?: boolean }): Group {
  const g = new Group();
  const h = o.base === 'red' ? 0.08 : 0.16;
  if (o.base === 'red') g.add(lathe([[0.22, 0], [0.22, 0.06], [0.2, 0.08]], mat('redMarble', era), 64, false));
  else plinth(g, era, 0.24, h);
  const w = o.slim ? 0.8 : 1;
  const body: [number, number][] = [[0.17 * w, 0], [0.16 * w, 0.02], [0.06, 0.05], [0.035, 0.12], [0.03, 0.2], [0.07, 0.26], [0.16 * w, 0.34], [0.21 * w, 0.46], [0.22 * w, 0.58], [0.205 * w, 0.62]];
  g.add(lathe(up(body, h), mat('silver', era)));
  const lid: [number, number][] = [[0.215 * w, 0.62], [0.2 * w, 0.66], [0.13 * w, 0.72], [0.05, 0.76], [0.025, 0.78], [0.0005, 0.785]];
  g.add(lathe(up(lid, h), mat('silver', era)));
  g.add(ring(0.21 * w, h + 0.62, 0.012, mat(o.bands ? 'gold' : 'silver', era)));
  if (o.bands) for (const y of [0.4, 0.5]) g.add(ring(0.205 * w, h + y, 0.012, mat('gold', era)));
  if (!o.noKnob) g.add(ball(0.045, h + 0.82, mat(o.bands ? 'gold' : 'silver', era)));
  if (o.handles !== false) g.add(handles([[0.2 * w, h + 0.56], [0.32 * w, h + 0.56], [0.33 * w, h + 0.45], [0.24 * w, h + 0.36], [0.17 * w, h + 0.35]], 0.016, mat('silver', era)));
  return g;
}

const BUILD: Record<TrophyDesignId, Builder> = {
  schale: (era) => plate(era, { r: 0.42, modern: false }),
  teller: (era) => plate(era, { r: 0.24, modern: false, small: true }),
  ddr: (era) => lidded(era, { bands: true, handles: false, base: 'red' }),
  pokal: (era) => lidded(era, {}),
  cwc: (era) => lidded(era, { slim: true }),

  henkel: (era) => {
    // hohe Amphore mit zwei schmalen, gedrehten Schlaufen an der Schulter (keine großen Ohren)
    const g = new Group(); const h = plinth(g, era, 0.22, 0.16);
    const body: [number, number][] = [[0.15, 0], [0.13, 0.02], [0.05, 0.06], [0.04, 0.14], [0.08, 0.2], [0.2, 0.36], [0.23, 0.5], [0.2, 0.64], [0.12, 0.72], [0.1, 0.78], [0.13, 0.84], [0.125, 0.85]];
    g.add(lathe(up(body, h), mat('silver', era)));
    g.add(ring(0.105, h + 0.77, 0.012, mat('silver', era)));
    g.add(handles([[0.13, h + 0.8], [0.27, h + 0.82], [0.3, h + 0.68], [0.22, h + 0.56]], 0.014, mat('silver', era), 2, Math.PI / 2));
    return g;
  },
  uefa: (era) => {
    // Tulpenvase mit durchbrochenem Gitterband (gekreuzte Schrauben)
    const g = new Group(); const h = plinth(g, era, 0.2, era === 'modern' ? 0.26 : 0.18, era === 'modern');
    const body: [number, number][] = [[0.13, 0], [0.05, 0.04], [0.04, 0.16], [0.1, 0.26], [0.15, 0.42], [0.17, 0.58], [0.21, 0.7], [0.215, 0.72]];
    g.add(lathe(up(body, h), mat('silver', era)));
    for (const dir of [1, -1]) for (let k = 0; k < 8; k++) {
      const pts: Vector3[] = [];
      for (let i = 0; i <= 20; i++) { const t = i / 20; const y = 0.3 + t * 0.26; const r = 0.12 + t * 0.055 + 0.01; const a = (k / 8) * Math.PI * 2 + dir * t * 1.6; pts.push(new Vector3(Math.cos(a) * r, h + y, Math.sin(a) * r)); }
      g.add(mesh(new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.007, 8), mat('silver', era)));
    }
    return g;
  },
  konferenz: (era) => {
    // kantiger Obelisk aus Glas mit Goldband und Stahlkern
    const g = new Group(); const h = plinth(g, era, 0.2, 0.12, true);
    const ob = mesh(new CylinderGeometry(0.06, 0.15, 0.78, 4), mat('glass', era), h + 0.39); ob.rotation.y = Math.PI / 4; g.add(ob);
    const core = mesh(new CylinderGeometry(0.02, 0.05, 0.7, 4), mat('chrome', era), h + 0.36); core.rotation.y = Math.PI / 4; g.add(core);
    const band = mesh(new CylinderGeometry(0.128, 0.134, 0.05, 4), mat('gold', era), h + 0.2); band.rotation.y = Math.PI / 4; g.add(band);
    g.add(ball(0.06, h + 0.82, mat('gold', era)));
    return g;
  },
  welt: (era) => {
    // goldene Kugel, gehalten von vier geschwungenen Armen
    const g = new Group(); const h = plinth(g, era, 0.2, 0.2);
    g.add(lathe(up([[0.14, 0], [0.12, 0.04], [0.05, 0.1], [0.04, 0.3], [0.06, 0.36]], h), mat('gold', era)));
    g.add(handles([[0.05, h + 0.34], [0.16, h + 0.44], [0.2, h + 0.6], [0.12, h + 0.74]], 0.015, mat('gold', era), 4));
    const globe = new Group(); globe.position.y = h + 0.6;
    globe.add(sphere(0.15, 0, mat('silver', era)));
    for (let i = 0; i < 4; i++) { const t = mesh(new TorusGeometry(0.152, 0.005, 8, 96), mat('gold', era)); t.rotation.y = (i * Math.PI) / 4; globe.add(t); }
    const eq = mesh(new TorusGeometry(0.152, 0.006, 8, 96), mat('gold', era)); eq.rotation.x = Math.PI / 2; globe.add(eq);
    g.add(globe);
    return g;
  },
  halle: (era) => {
    const g = new Group(); const h = plinth(g, era, 0.16, 0.12);
    if (era === 'classic') {
      g.add(lathe(up([[0.11, 0], [0.04, 0.04], [0.03, 0.18], [0.07, 0.24], [0.16, 0.36], [0.18, 0.46], [0.17, 0.47]], h), mat('bronze', era)));
      g.add(handles([[0.17, h + 0.42], [0.25, h + 0.4], [0.22, h + 0.28], [0.1, h + 0.25]], 0.012, mat('bronze', era)));
    } else {
      g.add(lathe(up([[0.1, 0], [0.09, 0.3], [0.13, 0.5], [0.12, 0.52]], h), mat('glass', era), 64, false));
      g.add(ball(0.06, h + 0.26, mat('silver', era)));
    }
    return g;
  },
  jugend: (era) => {
    const g = new Group(); const h = plinth(g, era, 0.14, 0.1);
    g.add(lathe(up([[0.1, 0], [0.035, 0.04], [0.025, 0.16], [0.06, 0.22], [0.13, 0.32], [0.14, 0.4], [0.13, 0.41]], h), mat('silver', era)));
    g.add(handles([[0.135, h + 0.37], [0.2, h + 0.36], [0.19, h + 0.26], [0.09, h + 0.23]], 0.01, mat('silver', era)));
    // Bänder in Vereinsfarbe-neutralem Rot
    for (const s of [-1, 1]) { const r = mesh(new BoxGeometry(0.03, 0.22, 0.004), mat('ribbon', era), h + 0.2); r.position.x = s * 0.06; r.position.z = 0.1; r.rotation.z = s * 0.15; g.add(r); }
    return g;
  },
  uyl: (era) => {
    const g = new Group(); const h = plinth(g, era, 0.14, 0.1, true);
    const col = mesh(new CylinderGeometry(0.07, 0.07, 0.6, 6), mat('glass', era), h + 0.3); g.add(col);
    g.add(ball(0.08, h + 0.68, mat('silver', era)));
    g.add(ring(0.075, h + 0.6, 0.008, mat('silver', era)));
    return g;
  },
  aufstieg: (era) => {
    const g = new Group();
    g.add(mesh(new BoxGeometry(0.5, 0.06, 0.18), mat(era === 'classic' ? 'wood' : 'lacquer', era), 0.03));
    const board = mesh(new BoxGeometry(0.44, 0.62, 0.04), mat(era === 'classic' ? 'oak' : 'lacquer', era), 0.37); board.position.z = -0.05; board.rotation.x = -0.1; g.add(board);
    const rib = mesh(new BoxGeometry(0.08, 0.26, 0.01), mat('ribbon', era), 0.58); rib.position.z = -0.01; rib.rotation.x = -0.1; g.add(rib);
    const medal = mesh(new CylinderGeometry(0.11, 0.11, 0.02, 64), mat('gold', era), 0.38); medal.rotation.x = Math.PI / 2 - 0.1; medal.position.z = 0.0; g.add(medal);
    const b = ball(0.045, 0.38, mat('gold', era)); b.position.z = 0.02; g.add(b);
    return g;
  },
  stern: () => {
    const g = new Group();
    g.add(mesh(new CylinderGeometry(0.13, 0.15, 0.2, 64), mat('lacquer', 'modern'), 0.1));
    g.add(ring(0.132, 0.2, 0.006, mat('gold', 'modern')));
    const s = new Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.13 : 0.32; const a = Math.PI / 2 + (i * Math.PI) / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    s.closePath();
    const star = mesh(new ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2 }), mat('crystal', 'modern'));
    star.geometry.center();
    star.position.y = 0.2 + 0.33;
    g.add(star);
    return g;
  },
};

/** Fertiges Modell einer Form; Höhe auf 1 gebracht, Fuß auf y = 0. */
export function buildTrophy(id: TrophyDesignId, era: TrophyEra): Group {
  const g = BUILD[id](era);
  g.userData.design = id;
  return g;
}
