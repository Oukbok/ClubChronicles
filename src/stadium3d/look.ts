// =============================================================================
// STADION IN 3D – OBERFLÄCHEN, HIMMEL, UMGEBUNGSLICHT (Wunsch Pascal 12/2026:
// „weniger Minecraft, realistischer“). Alles wird im Browser gezeichnet, keine
// Bilddateien: kleine Kacheln auf einem Canvas (Beton mit Schalungsfugen,
// Ziegelverband, Trapezblech, einzelne Sitze, Pflaster, Wiese …), die sich über
// die Textur-Koordinaten in Metern (acc.ts) wiederholen. Die Kacheln sind hell
// und werden mit der Materialfarbe aus palette.ts multipliziert – Farben bleiben
// also dort. Nur viewer.ts ruft das hier auf; build.ts läuft weiter ohne DOM.
// =============================================================================
import {
  TextureLoader,
  BackSide, CanvasTexture, Mesh, MeshBasicMaterial, PMREMGenerator, RepeatWrapping, SRGBColorSpace, Scene, SphereGeometry,
  type MeshStandardMaterial, type Texture, type WebGLRenderer,
} from 'three';
import { FX, SKY, type Mat } from './palette';

type Ctx = CanvasRenderingContext2D;
/** Fester Zufall je Kachel: jedes Stadion sieht bei jedem Öffnen gleich aus. */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const grey = (v: number, a = 1) => `rgba(${Math.round(v)},${Math.round(v)},${Math.round(v)},${a})`;

interface Tile { w: number; h: number; mu: number; mv: number; draw: (g: Ctx, w: number, h: number, r: () => number) => void; bump?: number }
/** Sprenkel: viele kleine, kaum sichtbare Flecken – nimmt Flächen das Glatte. */
function speckle(g: Ctx, w: number, h: number, r: () => number, n: number, lo: number, hi: number, size = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = grey(lo + r() * (hi - lo), 0.5);
    const s = 1 + r() * size;
    g.fillRect(r() * w, r() * h, s, s);
  }
}
/** Weiche Wolken (große Flecken) für Wiese, Putz und Wetterspuren. */
function blotch(g: Ctx, w: number, h: number, r: () => number, n: number, lo: number, hi: number, rad: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, q = rad * (0.5 + r());
    // über die Ränder hinaus wiederholen, damit die Kachel nahtlos bleibt
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q);
      const v = lo + r() * (hi - lo);
      gr.addColorStop(0, grey(v, 0.35)); gr.addColorStop(1, grey(v, 0));
      g.fillStyle = gr; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2);
    }
  }
}

const TILES: Record<string, Tile> = {
  // Ortbeton: Schalungsfugen alle 1,25 m, Arbeitsfugen alle 5 m, Sprenkel und Wetterspuren
  concrete: { w: 256, h: 256, mu: 5, mv: 5, bump: 0.25, draw: (g, w, h, r) => {
    g.fillStyle = grey(236); g.fillRect(0, 0, w, h);
    blotch(g, w, h, r, 26, 205, 250, 40); speckle(g, w, h, r, 2600, 200, 255);
    g.fillStyle = grey(196, 0.55); for (let i = 0; i < 4; i++) g.fillRect(0, (i * h) / 4, w, 1);
    g.fillStyle = grey(170, 0.7); g.fillRect(0, 0, 2, h);
  } },
  // Fertigteil-Fassade: Platten 3 × 3,2 m mit Fuge, jede Platte eine Spur anders
  panel: { w: 256, h: 256, mu: 6, mv: 6.4, bump: 0.3, draw: (g, w, h, r) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = grey(236 + r() * 8); g.fillRect((i * w) / 2, (j * h) / 2, w / 2, h / 2); }
    blotch(g, w, h, r, 14, 210, 250, 36); speckle(g, w, h, r, 1800, 205, 255);
    g.fillStyle = grey(150, 0.8); for (let i = 0; i < 2; i++) { g.fillRect((i * w) / 2, 0, 2, h); g.fillRect(0, (i * h) / 2, w, 2); }
  } },
  // Putz: nur Wolken und feine Körnung
  plaster: { w: 128, h: 128, mu: 4, mv: 4, draw: (g, w, h, r) => { g.fillStyle = grey(240); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 12, 215, 252, 30); speckle(g, w, h, r, 900, 215, 255, 1); } },
  // Ziegel im Läuferverband: 4 Steine × 8 Lagen je Kachel (1 m × 0,62 m)
  brick: { w: 256, h: 160, mu: 1, mv: 0.62, bump: 0.6, draw: (g, w, h, r) => {
    g.fillStyle = grey(250); g.fillRect(0, 0, w, h);
    const bw = w / 4, bh = h / 8;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      g.fillStyle = grey(176 + r() * 52);
      const x = i * bw + (j % 2 ? bw / 2 : 0);
      g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3);
      if (x < 0) g.fillRect(x + w + 1.5, j * bh + 1.5, bw - 3, bh - 3);
    }
    speckle(g, w, h, r, 700, 170, 240, 1);
  } },
  // Trapezblech: Rippen alle 30 cm
  ribbed: { w: 128, h: 32, mu: 1.2, mv: 1.2, bump: 0.9, draw: (g, w, h) => {
    for (let i = 0; i < 4; i++) {
      const x = (i * w) / 4, gr = g.createLinearGradient(x, 0, x + w / 4, 0);
      gr.addColorStop(0, grey(205)); gr.addColorStop(0.18, grey(252)); gr.addColorStop(0.6, grey(240)); gr.addColorStop(0.82, grey(214)); gr.addColorStop(1, grey(205));
      g.fillStyle = gr; g.fillRect(x, 0, w / 4 + 1, h);
    }
  } },
  // Dachbahnen: Nähte alle 2 m, leichte Wetterspuren
  seam: { w: 128, h: 128, mu: 4, mv: 4, bump: 0.35, draw: (g, w, h, r) => {
    g.fillStyle = grey(240); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 10, 214, 252, 30);
    g.fillStyle = grey(186, 0.85); for (let i = 0; i < 2; i++) g.fillRect((i * w) / 2, 0, 2, h);
  } },
  // Dachziegel: Reihen mit versetzten Pfannen
  rooftile: { w: 128, h: 128, mu: 1.6, mv: 1.6, bump: 0.7, draw: (g, w, h, r) => {
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {
      const x = i * 32 + (j % 2 ? 16 : 0), gr = g.createLinearGradient(0, j * 32, 0, j * 32 + 32);
      const v = 206 + r() * 36; gr.addColorStop(0, grey(v + 14)); gr.addColorStop(0.85, grey(v - 10)); gr.addColorStop(1, grey(150));
      g.fillStyle = gr; g.fillRect(x + 1, j * 32, 30, 32); if (x < 0) g.fillRect(x + w + 1, j * 32, 30, 32);
    }
  } },
  // Schalensitze: ein Sitz je halbem Meter, dunkle Lücke dazwischen
  seat: { w: 32, h: 16, mu: 0.5, mv: 1, draw: (g, w, h) => {
    g.fillStyle = grey(96); g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(3, 0, w - 3, 0); gr.addColorStop(0, grey(226)); gr.addColorStop(0.5, grey(255)); gr.addColorStop(1, grey(226));
    g.fillStyle = gr; g.fillRect(3, 0, w - 6, h);
  } },
  // Holzbänke: Bohlen von 2,4 m mit Stoß und Maserung
  bench: { w: 128, h: 16, mu: 2.4, mv: 1, draw: (g, w, h, r) => {
    g.fillStyle = grey(236); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = grey(200 + r() * 50, 0.5); g.fillRect(r() * w, r() * h, 6 + r() * 20, 1); }
    g.fillStyle = grey(120); g.fillRect(0, 0, 2, h);
  } },
  // Glasband: Pfosten alle 1,5 m, Riegel alle 3 m, Scheiben leicht verschieden
  glazing: { w: 128, h: 128, mu: 3, mv: 3, draw: (g, w, h, r) => {
    for (let i = 0; i < 2; i++) { g.fillStyle = grey(214 + r() * 40); g.fillRect((i * w) / 2, 0, w / 2, h); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, grey(255, 0.25)); gr.addColorStop(1, grey(150, 0.25)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = grey(110); for (let i = 0; i < 2; i++) g.fillRect((i * w) / 2, 0, 3, h); g.fillRect(0, 0, w, 3);
  } },
  // Asphalt: dunkle Körnung, helle Flicken
  asphalt: { w: 128, h: 128, mu: 6, mv: 6, draw: (g, w, h, r) => { g.fillStyle = grey(232); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 14, 196, 250, 34); speckle(g, w, h, r, 2400, 180, 255, 1); } },
  // Betonpflaster des Vorplatzes: Platten 1,2 m, Felder 4,8 m
  paving: { w: 256, h: 256, mu: 4.8, mv: 4.8, draw: (g, w, h, r) => {
    g.fillStyle = grey(238); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = grey(233 + r() * 9); g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    blotch(g, w, h, r, 8, 222, 248, 50); speckle(g, w, h, r, 1600, 218, 252, 1);
    g.fillStyle = grey(200, 0.5); g.fillRect(0, 0, 1, h); g.fillRect(0, 0, w, 1);
  } },
  // Wiese: große Flecken (Wuchs, Trockenstellen) und Halme
  meadow: { w: 512, h: 512, mu: 140, mv: 140, draw: (g, w, h, r) => { g.fillStyle = grey(236); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 60, 186, 255, 80); blotch(g, w, h, r, 90, 196, 252, 34); blotch(g, w, h, r, 200, 206, 250, 12); speckle(g, w, h, r, 14000, 196, 255, 1); } },
  // Gartenrasen: dezente Mähstreifen alle 1,5 m mit weichem Übergang, leichte Flecken (Halme kommen aus dem Foto, turf.ts)
  turf: { w: 256, h: 256, mu: 6, mv: 6, draw: (g, w, h, r) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 4; i++) gr.addColorStop(i / 4, i % 2 ? 'rgb(212,212,212)' : 'rgb(250,250,250)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blotch(g, w, h, r, 26, 214, 252, 30);
  } },
  // Rasen der Trainingsplätze: gleichmäßig mit leichten Flecken, keine Streifen (die Mähbahnen sind eigene Flächen)
  pitchTurf: { w: 256, h: 256, mu: 12, mv: 12, draw: (g, w, h, r) => { g.fillStyle = grey(240); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 30, 226, 252, 24); } },
  // Gartenplatten: 60 cm mit dunkler Fuge
  // Kies/Splitt der Parkwege: warmer Grund, dichte helle und dunkle Körner, leichte Fahrspuren
  gravel: { w: 256, h: 256, mu: 3, mv: 3, bump: 0.35, draw: (g, w, h, r) => { g.fillStyle = grey(232); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 16, 214, 248, 26); speckle(g, w, h, r, 9000, 150, 255, 2); speckle(g, w, h, r, 2500, 120, 200, 1); } },
  slabs: { w: 128, h: 128, mu: 1.2, mv: 1.2, draw: (g, w, h, r) => {
    g.fillStyle = grey(168); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = grey(228 + r() * 18); g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    speckle(g, w, h, r, 700, 205, 252, 1);
  } },
  // Laub: dichte helle und dunkle Tupfen
  leaves: { w: 128, h: 128, mu: 3.2, mv: 3.2, draw: (g, w, h, r) => { g.fillStyle = grey(214); g.fillRect(0, 0, w, h); blotch(g, w, h, r, 90, 150, 255, 9); speckle(g, w, h, r, 1500, 160, 255, 2); } },
  // Rinde und Erde: grobe Körnung
  rough: { w: 64, h: 64, mu: 1.5, mv: 1.5, draw: (g, w, h, r) => { g.fillStyle = grey(226); g.fillRect(0, 0, w, h); speckle(g, w, h, r, 900, 170, 255, 2); } },
};

/** Welche Kachel ein Material trägt (alles andere bleibt einfarbig: Stahl, Lampen, Bildflächen, Markierungen). */
const TILE_OF: Partial<Record<Mat, keyof typeof TILES>> = {
  concrete: 'concrete', deck: 'concrete', terrace: 'concrete', soffit: 'concrete', wall: 'concrete', pad: 'paving', facade: 'panel', fascia: 'plaster', plaster: 'plaster', shell: 'plaster',
  brick: 'brick', clad: 'ribbed', cladClub: 'ribbed', cladDark: 'ribbed', roof: 'seam', roofDark: 'seam', roofGreen: 'meadow', membrane: 'seam', tile: 'rooftile',
  seat: 'seat', seatComfort: 'seat', seatBusiness: 'seat', seatMain: 'seat', seatOpp: 'seat', seatNorth: 'seat', seatSouth: 'seat', seatCurve: 'seat', seatTextMain: 'seat', seatTextOpp: 'seat', seatVip: 'seat', bench: 'bench', glass: 'glazing', glassClear: 'glazing', dark: 'plaster', hullGreen: 'leaves',
  asphalt: 'asphalt', bank: 'meadow', tree: 'leaves', treeDark: 'leaves', treeLight: 'leaves', hedge: 'leaves', trunk: 'rough', earth: 'rough', road: 'asphalt', lawn: 'turf', pitchA: 'pitchTurf', pitchB: 'pitchTurf', paved: 'slabs', sand: 'rough', parkLawn: 'meadow', gravel: 'gravel',
};

/** Fassadenbilder der Häuser (facadeHouses.ts): Material → Datei in `assets/stadium3d/facades/`. */
const FACADES = Object.fromEntries(FX.map((n) => [`fx_${n}`, n])) as Partial<Record<Mat, string>>;
const facadeCache = new Map<string, Texture>();
let facadeBase = 'assets/stadium3d/facades/';
/** Anderer Ablageort (Testseite). */
export const setFacadeBase = (base: string) => { facadeBase = base; };
/** Legt die Fassadenbilder auf ihre Materialien; `onLoad` meldet ein frisch geladenes Bild (neu zeichnen). */
export function applyFacades(mats: Record<Mat, MeshStandardMaterial>, aniso: number, onLoad: () => void) {
  for (const [m, name] of Object.entries(FACADES) as [Mat, string][]) {
    let t = facadeCache.get(name);
    if (!t) { t = new TextureLoader().load(`${facadeBase}${name}.jpg`, onLoad); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; facadeCache.set(name, t); }
    mats[m].map = t; mats[m].needsUpdate = true;
  }
}

/** Erzeugt die Kacheln einmal je Ansicht und hängt sie an die Materialien eines Stadions. */
export class Surfaces {
  private cache = new Map<string, CanvasTexture>();
  /** `res` = Vielfaches der Kachelgröße (hohe Grafikstufe: 2); `plain` = Materialien ohne Kachel (einzelne Sitze brauchen kein Sitzmuster). */
  constructor(private aniso: number, private res = 1, private plain: Mat[] = []) {}
  tile(name: keyof typeof TILES, scale = 1): CanvasTexture {
    const id = `${name}:${scale}`;
    let t = this.cache.get(id);
    if (!t) {
      const d = TILES[name], cv = document.createElement('canvas');
      cv.width = d.w * this.res; cv.height = d.h * this.res;
      const g = cv.getContext('2d')!;
      g.scale(this.res, this.res);
      d.draw(g, d.w, d.h, rng(name.length * 7919 + d.w));
      t = new CanvasTexture(cv);
      t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = this.aniso;
      t.repeat.set(scale / d.mu, scale / d.mv);
      this.cache.set(id, t);
    }
    return t;
  }
  apply(mats: Record<Mat, MeshStandardMaterial>) {
    for (const [m, name] of Object.entries(TILE_OF) as [Mat, keyof typeof TILES][]) {
      const mat = mats[m];
      if (!mat || this.plain.includes(m)) continue;
      mat.map = this.tile(name);
      const b = TILES[name].bump;
      if (b) { mat.bumpMap = mat.map; mat.bumpScale = b; }
      mat.needsUpdate = true;
    }
  }
  dispose() { for (const t of this.cache.values()) t.dispose(); this.cache.clear(); }
}

/** Himmel als senkrechter Verlauf (Zenit → Dunst am Horizont); nachts dunkel. */
export function skyTexture(night: boolean): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256), s = night ? SKY.night : SKY.day;
  gr.addColorStop(0, s[0]); gr.addColorStop(0.55, s[1]); gr.addColorStop(1, s[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Umgebungslicht aus dem Himmel: blau von oben, warm vom Boden – gibt Glas und Stahl etwas zu spiegeln. */
export function skyEnvironment(renderer: WebGLRenderer): Texture {
  const cv = document.createElement('canvas');
  cv.width = 4; cv.height = 128;
  const g = cv.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, SKY.day[0]); gr.addColorStop(0.46, SKY.day[2]); gr.addColorStop(0.52, SKY.bounce); gr.addColorStop(1, SKY.bounce);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const map = new CanvasTexture(cv); map.colorSpace = SRGBColorSpace;
  const scene = new Scene(), dome = new Mesh(new SphereGeometry(50, 24, 12), new MeshBasicMaterial({ map, side: BackSide }));
  scene.add(dome);
  const pm = new PMREMGenerator(renderer), env = pm.fromScene(scene, 0.04).texture;
  pm.dispose(); dome.geometry.dispose(); (dome.material as MeshBasicMaterial).dispose(); map.dispose();
  return env;
}
