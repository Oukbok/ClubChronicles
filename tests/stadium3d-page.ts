// Testseite für tests/stadium3d-shots.mjs: zeigt Beispielstadien in der 3D-Ansicht (ohne Spiel).
import { Box3, Color, Vector3 } from 'three';
import type { BlockId, RoofType, SeatType, StadiumBlock } from '../src/types';
import { loadModels } from '../src/stadium3d/props';
import { setFacadeBase } from '../src/stadium3d/look';
import { setSurfaceBase } from '../src/stadium3d/turf';
setFacadeBase('facades/');
setSurfaceBase('surfaces/');
import { loadCeremonyModels } from '../src/stadium3d/ceremonyModels';
import { addTrainingMoves } from '../src/stadium3d/trainingMoves';
import { sampleFig } from '../src/stadium3d/drillPlay';
import { setCeremonyPropBase } from '../src/stadium3d/ceremonyProps';
import { kitBuild } from '../src/data/kitEra';
import type { Club } from '../src/types';
import { rebuildBlocks } from '../src/engine/stadiumStandard';
import { StadiumViewer, stadiumStill } from '../src/stadium3d/viewer';
import type { StadiumInput } from '../src/stadium3d/build';
import { sceneConditions, type WeatherKind } from '../src/weather3d/conditions';
import { buyPlot, emptyLand, grantLand, landMapOf, orderClearing } from '../src/engine/landMap';
import { INFRA_AREA } from '../src/data/groundsCatalog';
import { plotViews } from '../src/views/club/stadium/plotViews';
import { cityChanges, cityMapAt } from '../src/engine/landCity';
import { FanDisplay, fanDisplay } from '../src/engine/fanDisplay';
import { buildFlora, type PlantInst } from '../src/stadium3d/flora/instances';
import { SPECIES, type TreeId } from '../src/stadium3d/flora/species';

type T = [SeatType, number][];
const IDS: Record<string, BlockId[]> = {
  main: ['main_n', 'main_m', 'main_s'], opp: ['opp_n', 'opp_m', 'opp_s'], north: ['north_w', 'north_e'], south: ['south_w', 'south_e'],
  curve: ['curve_nw', 'curve_ne', 'curve_sw', 'curve_se'],
};
function make(parts: Record<string, [T, RoofType, number?]>): StadiumBlock[] {
  return Object.entries(parts).flatMap(([k, [tiers, roof, lounges]]) => IDS[k].map((id) => ({
    id, tiers: tiers.map(([seat, rows]) => ({ seat, rows })), roof, vip: false, lounges: lounges ?? 0,
  })));
}
export const SAMPLES: Record<string, { blocks: StadiumBlock[]; track?: boolean; primary: string }> = {
  // Dorfplatz: nur eine kleine Haupttribüne
  small: { primary: '#1f5fa8', blocks: make({ main: [[['bank', 8]], 'partial'], opp: [[], 'none'], north: [[], 'none'], south: [[], 'none'], curve: [[], 'none'] }) },
  // 1975: Stehränge, Haupttribüne mit Sitzen und Dach, offene Ecken niedrig
  bowl: { primary: '#2e7d4f', blocks: make({ main: [[['bank', 26], ['bank', 16]], 'partial'], opp: [[['steh', 26]], 'none'], north: [[['steh', 26]], 'none'], south: [[['steh', 26]], 'none'], curve: [[['steh', 26]], 'none'] }) },
  // 1995: zwei Ränge, Ecken offen, Dächer
  boxes: { primary: '#c0392b', blocks: make({ main: [[['schale', 26], ['schale', 26]], 'full', 6], opp: [[['schale', 26], ['schale', 16]], 'full'], north: [[['steh', 26]], 'partial'], south: [[['schale', 26]], 'partial'], curve: [[], 'none'] }) },
  // Große Arena: drei Ränge rundum, Logenband, volles Dach
  arena: { primary: '#d4a017', blocks: make({ main: [[['schale', 36], ['business', 16], ['schale', 36]], 'full', 10], opp: [[['schale', 36], ['schale', 26], ['schale', 36]], 'full', 4], north: [[['schale', 36], ['schale', 26], ['schale', 26]], 'full'], south: [[['steh', 36], ['schale', 26], ['schale', 26]], 'full'], curve: [[['schale', 36], ['schale', 26], ['schale', 26]], 'full'] }) },
  // Mit Laufbahn
  track: { primary: '#5b3fa0', track: true, blocks: make({ main: [[['schale', 26], ['schale', 16]], 'full'], opp: [[['schale', 26]], 'partial'], north: [[['steh', 16]], 'none'], south: [[['steh', 16]], 'none'], curve: [[['steh', 16]], 'none'] }) },
};
// Umfeld: je Beispiel andere Ausbaustufen (0 = leerer Bauplatz)
const VENUES = ['tickets', 'catering', 'merchandising', 'megastore', 'parking', 'transit', 'hospitality', 'vereinsheim', 'fanZone', 'museum'];
const venuesOf = (lv: number) => VENUES.map((key, i) => ({ key, max: 4, level: key === 'tickets' ? 1 : Math.max(0, Math.min(4, lv + ((i * 7) % 3) - 1)) }));
const LEVEL: Record<string, number> = { small: 0, bowl: 1, boxes: 2, arena: 4, track: 2 };
// Ausstattung je Beispiel: von der Handtafel bis zum Videowürfel
const EQUIP: Record<string, object> = {
  small: { board: 'hand', spots: ['north'], ads: 'holz', floodlight: 0 },
  bowl: { board: 'elektro', spots: ['north', 'sw'], ads: 'holz', floodlight: 2 },
  boxes: { board: 'video', spots: ['ne', 'south'], ads: 'prisma', floodlight: 3 },
  arena: { board: 'cube', spots: ['center'], ads: 'led', floodlight: 4 },
  track: { board: 'led', spots: ['north'], ads: 'druck', floodlight: 3 },
};
const w = window as unknown as Record<string, unknown>;
let viewer: StadiumViewer | null = null;
w.viewer = () => viewer;
w.show = (name: string, az?: number, el?: number, zoom?: number) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  if (az != null) viewer.az = az;
  if (el != null) viewer.el = el;
  if (zoom != null) viewer.zoom = zoom;
  viewer.resize();
  viewer.set({ ...SAMPLES[name], venues: venuesOf(LEVEL[name]), equipment: EQUIP[name] });
  // Hervorhebungen wie im Spiel: Auswahl einer ganzen Tribüne, geplante Blöcke, ein Block im Bau
  viewer.setMarks(name === 'boxes' ? { selected: 'opp_m', group: ['opp_n', 'opp_m', 'opp_s'], ghost: ['curve_nw', 'curve_sw'], building: ['north_w', 'north_e'], venue: 'merchandising' } : {});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Stilblatt: dasselbe Stadion in einer Stillinie und Epoche (z. B. „C3“); die Größe wächst mit der Epoche
const STYLE_BASE = ['bowl', 'boxes', 'boxes', 'arena', 'arena'];
w.showStyle = (key: string, az = 0.6, el = 0.5, zoom = 2.3) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  const ep = Number(key[1]), base = SAMPLES[STYLE_BASE[ep]];
  const blocks = base.blocks.map((b) => (ep === 0 && b.tiers.length ? { ...b, roof: b.id.startsWith('main') ? 'full' as const : b.id.startsWith('opp') ? 'partial' as const : 'none' as const } : ep === 2 && !b.tiers.length ? { ...b, tiers: [{ seat: 'schale' as const, rows: 26 }], roof: 'full' as const } : ep === 2 ? { ...b, roof: 'full' as const } : b));
  viewer.set({ blocks, primary: base.primary, styles: Object.fromEntries(blocks.map((b) => [b.id, key])), equipment: { ads: (['holz', 'druck', 'prisma', 'led', 'led'] as const)[ep], floodlight: 2 } });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Arena mit Regenbogen-Lichtband (Typ C3, 17.12.2026): ganzes Stadion in einem Typ, optional am Abend mit Flutlicht
w.showArena = (key = 'C3', az = 0.6, el = 0.42, zoom = 1.9, night = false) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2025, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = 0; viewer.pz = 0;
  viewer.resize();
  const base = SAMPLES[STYLE_BASE[3]];
  const blocks = base.blocks.map((b) => ({ ...b, tiers: [{ seat: 'schale' as const, rows: 26 }, { seat: 'schale' as const, rows: 26 }], roof: 'full' as const }));
  viewer.set({ blocks, primary: base.primary, styles: Object.fromEntries(blocks.map((b) => [b.id, key])), equipment: { ads: 'led', floodlight: 3 } });
  viewer.setMarks({});
  if (night) viewer.setNight(true);
  viewer.still();
  return Number(cv.dataset.frames);
};
// Anzeigen in jedem Stil (Prüfung Pascal 15.12.2026): geschlossenes Stadion mit vollem Dach, darin Videoring, Dachring und Würfel
w.showStyleBoards = (key: string, az = 1.3, el = 0.16, zoom = 0.6, boards = [{ kind: 'ring', spots: [] }, { kind: 'halo', spots: [] }, { kind: 'modcube', spots: ['center'] }]) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2025, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = 0; viewer.pz = 0;
  viewer.resize();
  const base = SAMPLES[STYLE_BASE[2]];
  const blocks = base.blocks.map((b) => ({ ...b, tiers: [{ seat: 'schale' as const, rows: 24 }, { seat: 'schale' as const, rows: 18 }], roof: 'full' as const }));
  viewer.set({ blocks, primary: base.primary, styles: Object.fromEntries(blocks.map((b) => [b.id, key])), equipment: { boards, ads: 'led', floodlight: 3 } });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Zehn Vorschläge für die Siebziger (styleParts.ts PROPOSALS_70): je ein einheitliches Stadion ('a') und dasselbe
// als gewachsenes Stadion aus verschieden großen, teils überdachten Blöcken ('b').
type Part = [T, RoofType];
const st = (rows: number): T => [['steh', rows]], bk = (...rows: number[]): T => rows.map((r) => ['bank', r] as ['bank', number]);
export const SEVENTIES: { name: string; track?: boolean; primary: string; main: Part; opp: Part; north: Part; south: Part; curve: Part; roofedCurves?: string[] }[] = [
  { name: 'Betonschüssel', track: true, primary: '#2e7d4f', main: [bk(26, 16), 'full'], opp: [st(26), 'none'], north: [st(26), 'none'], south: [st(26), 'none'], curve: [st(26), 'none'] },
  { name: 'Backstein und Giebel', primary: '#a3262a', main: [bk(26, 16), 'full'], opp: [st(26), 'full'], north: [st(26), 'full'], south: [st(26), 'none'], curve: [[], 'none'] },
  { name: 'Sichtbeton mit Rippen', primary: '#1f5fa8', main: [bk(26, 26), 'full'], opp: [bk(26, 16), 'full'], north: [st(26), 'none'], south: [st(26), 'none'], curve: [st(16), 'none'] },
  { name: 'Stahlfachwerk', primary: '#1f5fa8', main: [bk(26, 16), 'full'], opp: [[['steh', 26], ['bank', 16]], 'full'], north: [st(36), 'none'], south: [st(36), 'none'], curve: [[], 'none'] },
  { name: 'Erdwälle', primary: '#2e7d4f', main: [bk(16), 'full'], opp: [st(16), 'none'], north: [st(16), 'none'], south: [st(16), 'none'], curve: [st(16), 'none'] },
  { name: 'Zeltdach', track: true, primary: '#d4a017', main: [bk(26, 26), 'full'], opp: [st(26), 'none'], north: [st(26), 'none'], south: [st(26), 'none'], curve: [st(26), 'none'], roofedCurves: ['curve_nw', 'curve_ne', 'north_w', 'north_e'] },
  { name: 'Pressekanzel und Flachdach', primary: '#5b3fa0', main: [bk(26, 26), 'full'], opp: [st(26), 'none'], north: [bk(16), 'full'], south: [st(16), 'none'], curve: [[], 'none'] },
  { name: 'Holztribünen', primary: '#2e7d4f', main: [bk(16), 'full'], opp: [bk(16), 'full'], north: [st(16), 'partial'], south: [st(16), 'none'], curve: [[], 'none'] },
  { name: 'Tonnendächer', primary: '#1f5fa8', main: [bk(26), 'full'], opp: [bk(26), 'full'], north: [st(26), 'full'], south: [st(26), 'none'], curve: [[], 'none'] },
  { name: 'Bogengänge', primary: '#a3262a', main: [[['steh', 26], ['bank', 16]], 'full'], opp: [[['steh', 26], ['bank', 16]], 'none'], north: [[['steh', 26], ['bank', 16]], 'none'], south: [[['steh', 26], ['bank', 16]], 'none'], curve: [[['steh', 26], ['bank', 16]], 'none'] },
];
const sc = (...rows: number[]): T => rows.map((r) => ['schale', r] as ['schale', number]);
// Epoche ab 1988: Sitzschalen, mehr Dach, erste geschlossene Ecken
export const EIGHTIES: typeof SEVENTIES = [
  { name: 'Pylonendächer', primary: '#1f5fa8', main: [sc(26, 16), 'full'], opp: [sc(26, 16), 'full'], north: [sc(26), 'full'], south: [sc(26), 'full'], curve: [[], 'none'] },
  { name: 'Backstein mit Kragdach', primary: '#a3262a', main: [sc(26, 26), 'full'], opp: [sc(26), 'full'], north: [st(26), 'full'], south: [sc(26), 'partial'], curve: [[], 'none'] },
  { name: 'Betonrippen', track: true, primary: '#2e7d4f', main: [sc(26, 26), 'full'], opp: [sc(26, 16), 'full'], north: [st(26), 'none'], south: [st(26), 'none'], curve: [st(26), 'none'] },
  { name: 'Erdwall mit Betondach', primary: '#2e7d4f', main: [sc(26), 'full'], opp: [sc(26), 'full'], north: [st(16), 'none'], south: [st(16), 'none'], curve: [st(16), 'none'] },
  { name: 'Großer Fachwerkträger', primary: '#1f5fa8', main: [sc(26, 26), 'full'], opp: [sc(26), 'full'], north: [sc(26), 'full'], south: [sc(26), 'full'], curve: [[], 'none'] },
  { name: 'Stahlbogen und Giebelfassade', primary: '#c45a8a', main: [sc(26, 16), 'full'], opp: [sc(26), 'full'], north: [sc(16), 'none'], south: [sc(16), 'none'], curve: [[], 'none'] },
  { name: 'Raumfachwerk mit geschlossenen Ecken', primary: '#1f5fa8', main: [sc(26), 'full'], opp: [sc(26), 'full'], north: [sc(26), 'full'], south: [sc(26), 'full'], curve: [sc(26), 'full'] },
  { name: 'Membranring', track: true, primary: '#5b3fa0', main: [sc(26, 16), 'full'], opp: [sc(26, 16), 'full'], north: [sc(26, 16), 'full'], south: [sc(26, 16), 'full'], curve: [sc(26, 16), 'full'] },
  { name: 'Treppentürme und Trägerrost', primary: '#0e7c86', main: [sc(26, 26, 16), 'full'], opp: [sc(26, 26, 16), 'full'], north: [sc(26, 26), 'none'], south: [sc(26, 26), 'none'], curve: [sc(26, 26), 'none'] },
  { name: 'Blechkasten in Vereinsfarbe', primary: '#d4a017', main: [sc(26, 16), 'full'], opp: [sc(26), 'full'], north: [sc(16), 'partial'], south: [st(26), 'partial'], curve: [[], 'none'] },
];
// Epoche ab 2003: reine Sitzplatzarenen, meist rundum geschlossen, zwei bis drei Ränge
const ar = (main: T, rest: T, corners: boolean, o: Partial<(typeof SEVENTIES)[number]> = {}): Pick<(typeof SEVENTIES)[number], 'main' | 'opp' | 'north' | 'south' | 'curve'> => ({ main: [main, 'full'], opp: [rest, 'full'], north: [rest, 'full'], south: [rest, 'full'], curve: [corners ? rest : [], corners ? 'full' : 'none'], ...o });
export const NOUGHTIES: typeof SEVENTIES = [
  { name: 'Ziegelbögen mit Glasband', primary: '#a3262a', ...ar(sc(26, 26), sc(26, 16), false) },
  { name: 'Betonrippen mit hellem Dach', primary: '#2e7d4f', ...ar(sc(26, 26), sc(26, 26), true) },
  { name: 'Hohe Masten tragen das Dach', primary: '#1f5fa8', ...ar(sc(26, 16, 26), sc(26, 26), true) },
  { name: 'Runde weiße Hülle', primary: '#c0392b', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Glaskasten', primary: '#d4a017', ...ar(sc(26, 26), sc(26, 16), false) },
  { name: 'Bogen über Glasfassade', primary: '#0e7c86', ...ar(sc(26, 16, 26), sc(26, 26), true) },
  { name: 'Pylonen und Rautengitter', primary: '#5b3fa0', ...ar(sc(26, 26), sc(26, 26), false) },
  { name: 'Wellendach über Lamellen', primary: '#1f5fa8', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Großer Träger, Blech in Vereinsfarbe', primary: '#c0392b', ...ar(sc(26, 26), sc(26, 16), true) },
  { name: 'Membrandach auf V-Stützen', track: true, primary: '#2e7d4f', ...ar(sc(26, 26), sc(26, 26), true) },
];
// Epoche ab 2022: geschlossene Arenen mit steilen Rängen, Dachring, Holz, Grün und Licht
export const TWENTIES: typeof SEVENTIES = [
  { name: 'Ziegelbögen, dunkler Dachring', primary: '#a3262a', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Weiße Rippenhülle', primary: '#2e7d4f', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Seilnetzdach, Glasfassade', primary: '#1f5fa8', ...ar(sc(26, 16, 26), sc(26, 16, 26), true) },
  { name: 'Hülle mit Membranring', primary: '#c0392b', ...ar(sc(36, 16, 26), sc(36, 16, 26), true) },
  { name: 'Lamellenfassade mit Dachring', primary: '#d4a017', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Holzlamellen und Gründach', primary: '#0e7c86', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Medienfassade, Solardach', primary: '#5b3fa0', ...ar(sc(26, 16, 26), sc(26, 16, 26), true) },
  { name: 'Faltdach über Rautengitter', primary: '#1f5fa8', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Holzbau mit Solargewölbe', primary: '#c0392b', ...ar(sc(26, 26), sc(26, 26), true) },
  { name: 'Weißes Raumfachwerk über Glas', primary: '#2e7d4f', ...ar(sc(36, 26), sc(36, 26), true) },
];
// Epoche ab 2030: Grün, Holz, Solar und Licht, große geschlossene Arenen
export const THIRTIES: typeof SEVENTIES = [
  { name: 'Geschwungenes Gründach über Ziegelbögen', primary: '#a3262a', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'V-Stützen, Betonband, Gründach', primary: '#2e7d4f', ...ar(sc(36, 16, 26), sc(36, 16, 26), true) },
  { name: 'Gefaltetes Dach, Rautengitter', primary: '#1f5fa8', ...ar(sc(36, 16, 26), sc(36, 16, 26), true) },
  { name: 'Weiße Hülle, geschwungene Dachkante', primary: '#c0392b', ...ar(sc(36, 16, 26), sc(36, 16, 26), true) },
  { name: 'Medienfassade mit Leuchtbändern', primary: '#d4a017', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Holzlamellen, gewelltes Solardach', primary: '#0e7c86', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Kristalldach über Leuchtbändern', primary: '#5b3fa0', ...ar(sc(36, 16, 26), sc(36, 16, 26), true) },
  { name: 'Holzring mit Gründach', primary: '#1f5fa8', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Membrangewölbe auf Rautengitter', primary: '#c0392b', ...ar(sc(36, 26), sc(36, 26), true) },
  { name: 'Gefaltetes Solardach über Glas', primary: '#2e7d4f', ...ar(sc(36, 16, 26), sc(36, 16, 26), true) },
];
const PROPOSALS: Record<string, { list: typeof SEVENTIES; year: number; board: string; ads: string; floodlight: number }> = {
  X: { list: SEVENTIES, year: 1975, board: 'elektro', ads: 'holz', floodlight: 2 }, Y: { list: EIGHTIES, year: 1990, board: 'video', ads: 'prisma', floodlight: 3 }, Z: { list: NOUGHTIES, year: 2006, board: 'led', ads: 'led', floodlight: 4 }, W: { list: TWENTIES, year: 2024, board: 'cube', ads: 'led', floodlight: 4 }, V: { list: THIRTIES, year: 2034, board: 'modcube', ads: 'led', floodlight: 4 },
};
function seventiesBlocks(i: number, grown: boolean, list = SEVENTIES): StadiumBlock[] {
  const s = list[i], blk = (id: string, [tiers, roof]: Part): StadiumBlock => ({ id: id as StadiumBlock['id'], tiers: tiers.map(([seat, rows]) => ({ seat, rows })), roof, vip: false, lounges: 0 });
  if (!grown) return (['main', 'opp', 'north', 'south', 'curve'] as const).flatMap((k) => IDS[k].map((id) => blk(id, s.roofedCurves?.includes(id) ? [s[k][0], 'full'] : s[k])));
  // gewachsen: Mitte der Haupttribüne wie im Entwurf, alles andere verschieden groß, teils offen, teils leer; jeder zweite Entwurf gespiegelt
  const flip = i % 2 === 1, sw = (id: string) => (flip ? id.replace(/_n$/, '_S').replace(/_s$/, '_n').replace('_S', '_s').replace(/_w$/, '_E').replace(/_e$/, '_w').replace('_E', '_e') : id);
  const small = Math.min(16, s.main[0][0]?.[1] ?? 16);
  const plan: Record<string, Part> = {
    main_n: [bk(small), 'none'], main_m: s.main, main_s: [[s.main[0][0]], 'partial'],
    opp_n: [list === SEVENTIES ? st(26) : sc(26), 'none'], opp_m: [s.opp[0].length ? s.opp[0] : st(26), s.opp[1] === 'none' ? 'partial' : s.opp[1]], opp_s: [st(16), 'none'],
    north_w: [st(26), s.north[1] === 'none' ? 'none' : 'partial'], north_e: [st(16), 'none'], south_w: [st(i % 3 ? 26 : 36), 'none'], south_e: [[], 'none'],
    curve_nw: [s.curve[0].length ? st(16) : [], 'none'], curve_ne: [[], 'none'], curve_sw: [s.track ? st(16) : [], 'none'], curve_se: [[], 'none'],
  };
  return Object.entries(plan).map(([id, p]) => blk(sw(id), p));
}
w.showSeventies = (i: number, grown = false, az = 0.6, el = 0.5, zoom = 2.3) => (w.showProposal as (...a: unknown[]) => number)('X', i, grown, az, el, zoom);
w.showProposal = (set: string, i: number, grown = false, az = 0.6, el = 0.5, zoom = 2.3, px = 0, pz = 0) => {
  const P = PROPOSALS[set];
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: P.year, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const s = P.list[i], blocks = seventiesBlocks(i, grown, P.list);
  viewer.set({ blocks, primary: s.primary, track: s.track, styles: Object.fromEntries(blocks.map((b) => [b.id, set + i])), equipment: { boards: w.proposalBoards, board: w.proposalBoard ?? (grown && (P.board === 'cube' || P.board === 'modcube') ? 'led' : P.board), spots: w.proposalBoard ? ['north', 'south'] : ['north'], ads: P.ads, floodlight: P.floodlight } });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Außenhülle (hull.ts): großes Stadion mit Hülle, auf Wunsch am Abend mit Zuschauern
w.showHull = (kind: 'lattice' | 'light' | 'green', night = false, az = 0.6, el = 0.42, zoom = 2.6, primary = '#c8102e') => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2030, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  viewer.setNight(night);
  const base = SAMPLES.arena;
  viewer.set({ blocks: base.blocks, primary, hull: kind, venues: venuesOf(4), equipment: { ads: 'led' },
    crowd: night ? { rate: 0.9, home: primary, alt: '#f1f1ec', fanBlocks: ['north_w', 'north_e'], awayBlocks: ['curve_se'], away: '#2f6fb5' } : undefined });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Neubau aus einem Guss (engine/stadiumStandard.ts rebuildBlocks): rundum dieselben Ränge
w.showRebuild = (capacity: number, standing: 0 | 1 | 2, key = 'E4', az = 0.6, el = 0.6, zoom = 2.3) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  const blocks = rebuildBlocks({ capacity, standing, roof: 'full', lounges: 0, vip: true }, 2030);
  viewer.set({ blocks, primary: '#c8102e', styles: Object.fromEntries(blocks.map((b) => [b.id, key])), equipment: { ads: 'led', floodlight: 3 } });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Spieltag: Zuschauer nach Auslastung, Fankurve Nord, Gästeblock Südost; night = Abendspiel
w.showCrowd = (rate: number, night: boolean, sample = 'boxes', az = 0.6, el = 0.5, zoom = 2.2) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  const base = SAMPLES[sample];
  viewer.setNight(night);
  viewer.set({ blocks: base.blocks, primary: base.primary, styles: Object.fromEntries(base.blocks.map((b) => [b.id, 'C2'])), equipment: { ads: 'prisma', floodlight: 2, board: 'elektro', spots: ['north'] },
    crowd: { rate, home: base.primary, alt: '#f1f1ec', fanBlocks: ['north_w', 'north_e'], awayBlocks: ['curve_se'], away: '#2f6fb5' } });
  viewer.setMarks({});
  viewer.still();
  const n = viewer.crowdCount;
  return n;
};
// Fans und Choreos (stadium3d/fans.ts): Kurve Nord, Gäste Südost; Jahr, Land, Rivalität, Änderungen an der Beschreibung
w.showFans = (o: { year: number; cc: string; heat?: number; rate?: number; set?: Partial<FanDisplay>; night?: boolean; sample?: string; az?: number; el?: number; zoom?: number; px?: number; pz?: number; t?: number; goal?: boolean }) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = o.az ?? 1.57; viewer.el = o.el ?? 0.28; viewer.zoom = o.zoom ?? 0.75; viewer.px = o.px ?? -40; viewer.pz = o.pz ?? 0;
  viewer.resize();
  const base = SAMPLES[o.sample ?? 'boxes'];
  viewer.setNight(!!o.night);
  const display = { ...fanDisplay({ year: o.year, cc: o.cc, rivalHeat: o.heat ?? 0, rate: o.rate ?? 0.95, seed: 'probe' }), ...(o.set ?? {}) };
  viewer.set({ blocks: base.blocks, primary: base.primary, styles: Object.fromEntries(base.blocks.map((b) => [b.id, o.year < 1988 ? 'A0' : o.year < 2003 ? 'C1' : 'E2'])), equipment: { ads: 'prisma', floodlight: 3, board: 'elektro', spots: ['south'] },
    crowd: { rate: o.rate ?? 0.95, home: base.primary, alt: '#f1f1ec', fanBlocks: ['north_w', 'north_e'], awayBlocks: ['curve_se'], away: '#2f6fb5' }, fans: { display, awayAlt: '#f1f1ec' } });
  viewer.setMarks({});
  if (o.goal) viewer.celebrate(1);
  // feste Zeit: Torjubel wirkt 1,5 s nach dem Tor (celebrate nimmt die Uhr der Seite)
  viewer.poseAt(o.goal ? performance.now() / 1000 + 1.5 : (o.t ?? 3));
  viewer.still();
  return { display, counts: viewer.fanCounts };
};
w.showLand = (plots: number, az = 0.5, el = 0.75, zoom = 3.6) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: true, land: plots });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Gelände-Karte: Nachbarschaft je Lage; `own` = einige Grundstücke gekauft (Räumung, Rodung, stehender Wald, Bauland)
w.showPlots = (location: 'innenstadt' | 'stadtteil' | 'stadtrand', own: boolean, az = 0.5, el = 0.75, zoom = 5.2, px = 0, pz = 0, sample = 'track') => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const map = landMapOf('probe', location), st = emptyLand();
  if (own) {
    const row1 = (side: string) => map.filter((p) => p.side === side && p.row === 1);
    const [wa, wb, wc] = row1('west');
    buyPlot(map, st, wa.id, '1990-01-01'); st.plots[wa.id] = { since: '1990-01-01' };
    buyPlot(map, st, wb.id, '1990-06-10'); if (wb.kind === 'wald') orderClearing(st, wb.id, '1990-06-10');
    buyPlot(map, st, wc.id, '1990-06-10');
    const [sa, sb] = row1('south');
    buyPlot(map, st, sa.id, '1990-01-01'); st.plots[sa.id] = { since: '1990-01-01' }; st.sites.parking = { [sa.id]: 2 };
    const [na] = row1('north'); buyPlot(map, st, na.id, '1990-05-20');
    const [ea] = row1('east'); buyPlot(map, st, ea.id, '1990-04-01');
    void sb;
  }
  const base = SAMPLES[sample];
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, plots: plotViews(map, st, '1990-07-01') });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Nachbarschaft in einem Jahr (Häuser je Epoche, unkaufbare Viertel außen)
w.showEra = (year: number, location: 'innenstadt' | 'stadtteil' | 'stadtrand' = 'stadtteil', az = 0.5, el = 0.75, zoom = 5.2, px = 0, pz = 0) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, year, plots: plotViews(landMapOf('probe', location), emptyLand(), '1990-07-01') });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Die Stadt entwickelt sich (engine/landCity.ts) + Mietobjekte des Vereins (engine/landRent.ts): Stand an einem Tag
w.showCity = (day: string, location: 'innenstadt' | 'stadtteil' | 'stadtrand' = 'innenstadt', az = 0.5, el = 0.75, zoom = 5.2, px = 0, pz = 0, rentals = '') => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const st = emptyLand();
  // rentals = "id:kind:baujahr,…" – eigene Mietobjekte (Baujahr leer = gekaufter Bestand)
  for (const r of rentals.split(',').filter(Boolean)) { const [id, kind, built] = r.split(':'); st.plots[id] = { since: '1980-01-01', kind: kind as never, rent: { base: 1, cost: 1, earned: 0, built: built ? Number(built) : undefined } }; }
  const map = cityMapAt('probe', location, day).map((p) => st.plots[p.id] ? { ...p, kind: st.plots[p.id].kind!, works: undefined, plan: undefined, builtYear: st.plots[p.id].rent!.built } : p);
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, year: Number(day.slice(0, 4)), plots: plotViews(map, st, day) });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Vereinsviertel (stadium3d/quarter.ts): je Grundstück der Süd- und Ostseite ein Bau; `spec` = "id:key:parzellen,…" (leer = Vorgabe)
w.showQuarter = (year: number, level: number, az = 0.5, el = 0.75, zoom = 5.2, px = 0, pz = 0, spec = '') => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const map = landMapOf('probe', 'stadtteil'), st = emptyLand(), levels: Record<string, number> = {};
  const want = spec || 's1a:busPark:1,s1a:bolzplatz:1,s1b:hotel:2,s1c:office:2,s2a:eventHall:3,s2b:solar:2,s2b:mobility:1';
  for (const part of want.split(',')) { const [id, key, n] = part.split(':'); st.plots[id] = { since: '1980-01-01' }; (st.sites[key] ??= {})[id] = Number(n); levels[key] = level; }
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, year, plots: plotViews(map, st, `${year}-07-01`, levels) });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
w.cityChanges = (location: 'innenstadt' | 'stadtteil' | 'stadtrand') => cityChanges('probe', location);
// Einrichtungen auf dem Gelände in einer Ausbaustufe (1–5)
w.showCampus = (lv: number, az = 1.57, el = 0.75, zoom = 2.6, px = -370, pz = 0) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const map = landMapOf('probe', 'stadtrand');
  const keys: [string, 'west' | 'east'][] = [['trainingCenter', 'west'], ['youthAcademy', 'west'], ['nlz', 'west'], ['performanceCenter', 'west'], ['medical', 'east'], ['rehaCenter', 'east']];
  const st = grantLand(map, keys.map(([key, prefer]) => ({ key, parcels: INFRA_AREA[key][lv], prefer })).filter((n) => n.parcels > 0), '1990-01-01');
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, plots: plotViews(map, st, '1990-07-01', Object.fromEntries(keys.map(([k]) => [k, lv]))) });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Verkehr: Hauptstraße und Bahndamm im Süden je Ausbaustufe der Anbindung (0–4)
w.showTransit = (lv: number, az = 0.35, el = 0.42, zoom = 1.3, px = 0, pz = 520) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, venues: [{ key: 'transit', level: lv, max: 4 }], plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') });
  viewer.setMarks({});
  viewer.poseAt(6);
  viewer.still();
  return Number(cv.dataset.actors);
};
// Animationen: Darsteller auf eine feste Zeit stellen; gibt ihre Zahl zurück
// Wege der Leute auf dem Vorplatz (paths.ts): alle Einrichtungen in Stufe 3, Blick von oben
w.showWalk = (az = 0.4, el = 1.15, zoom = 1.9, px = 0, pz = 0) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, venues: ['merchandising', 'megastore', 'catering', 'museum', 'vereinsheim', 'fanZone'].map((key) => ({ key, level: 3, max: 5 })), plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') });
  viewer.setMarks({});
  viewer.poseAt(6);
  viewer.still();
  return Number(cv.dataset.actors);
};
w.pose = (t: number) => { const cv = document.getElementById('cv') as HTMLCanvasElement; viewer?.poseAt(t); viewer?.still(); return Number(cv.dataset.actors); };
// Wetter und Tageszeit (src/weather3d): Spieltag mit Zuschauern, Wetter, Datum und Anstoßzeit (Frankfurt)
w.showWeather = (weather: WeatherKind, date: string, time: string, sample = 'boxes', az = 0.6, el = 0.5, zoom = 2.2, t = 0) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  const base = SAMPLES[sample];
  const c = sceneConditions({ weather, date, time, lat: 50.11, lon: 8.68, seed: 'test' });
  viewer.setConditions(c);
  viewer.set({ blocks: base.blocks, primary: base.primary, styles: Object.fromEntries(base.blocks.map((b) => [b.id, 'C2'])), equipment: { ads: 'prisma', floodlight: 3, board: 'elektro', spots: ['north'] },
    crowd: { rate: 0.85, home: base.primary, alt: '#f1f1ec', fanBlocks: ['north_w', 'north_e'], awayBlocks: ['curve_se'], away: '#2f6fb5' } });
  viewer.setMarks({});
  if (t) (performance as unknown as { now: () => number }).now = () => t * 1000;
  viewer.still();
  return { frames: Number(cv.dataset.frames), weather: cv.dataset.weather, c };
};
w.dayAgain = () => { viewer?.setConditions(null); if (viewer) { viewer.px = 0; viewer.pz = 0; } };
w.stillAgain = () => viewer?.still();
// Baustellen: Gerüst an der Gegengerade, Nordseite abgeräumt und im Rohbau (Fortschritt 0–1)
w.showSite = (progress: number, az = 2.3, el = 0.55, zoom = 2.4) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom;
  viewer.resize();
  const base = SAMPLES.boxes;
  const by = (id: string) => base.blocks.find((b) => b.id === id)!;
  const grow = (id: string) => ({ ...by(id), tiers: [{ seat: 'schale' as const, rows: 26 }, { seat: 'schale' as const, rows: 26 }], roof: 'full' as const });
  const sites = Object.fromEntries([
    ...['opp_n', 'opp_m', 'opp_s'].map((id) => [id, { kind: 'scaffold', progress, target: by(id) }]),
    ...['north_w', 'north_e', 'curve_nw', 'curve_ne'].map((id) => [id, { kind: 'rising', progress, target: grow(id) }]),
  ]);
  viewer.set({ blocks: base.blocks, primary: base.primary, sites: sites as never, styles: Object.fromEntries(base.blocks.map((b) => [b.id, 'C1'])), equipment: { ads: 'druck' } });
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
w.screenOf = (t: { block?: string; venue?: string }) => viewer?.screenOf(t as never) ?? null;
w.pick = (x: number, y: number) => viewer?.pick(x, y) ?? null;
w.still = (name: string) => stadiumStill(SAMPLES[name], 640, 360).length;
// fertige Modelle (props.ts) vor dem ersten Bild laden; die Testseite liefert sie unter /models/
w.models = await loadModels('models/').catch(() => false);
const cerModels = await loadCeremonyModels('models/ceremony/');
// Fußball-Bewegungen fürs Training (trainingMoves.ts) gleich mit laden, damit der Betrachter sie vorfindet
if (cerModels) await addTrainingMoves(cerModels, 'models/training/');
w.ceremonyModels = !!cerModels;
setCeremonyPropBase('models/ceremony/');
w.ready = true;
// Kamera frei setzen (Nahaufnahmen der fertigen Modelle)
w.cam = (az: number, el: number, zoom: number, px = 0, pz = 0) => { if (!viewer) return 0; viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz; viewer.still(); return 1; };
// Finaltag (stadium3d/ceremony.ts): Podest mit Pokal, Einlaufen, Siegerehrung; Zeit t nach dem Start des Ablaufs
w.showFinal = async (o: { year: number; phase: 'idle' | 'walkout' | 'award'; t?: number; trophy?: string; sample?: string; night?: boolean; az?: number; el?: number; zoom?: number; px?: number; pz?: number }) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.resize();
  const base = SAMPLES[o.sample ?? 'arena'];
  viewer.setNight(!!o.night);
  const display = fanDisplay({ year: o.year, cc: 'ger', rivalHeat: 20, rate: 0.95, seed: 'finale' });
  viewer.set({ blocks: base.blocks, primary: '#c8102e', styles: Object.fromEntries(base.blocks.map((b) => [b.id, o.year < 1988 ? 'A0' : o.year < 2003 ? 'C1' : 'E2'])), equipment: { ads: o.year < 1990 ? 'holz' : 'led', floodlight: 3, board: 'video', spots: ['south'] },
    crowd: { rate: 0.97, home: '#c8102e', alt: '#f1f1ec', fanBlocks: ['north_w', 'north_e'], awayBlocks: ['south_w', 'south_e'], away: '#2f5fa8' }, fans: { display, awayAlt: '#f1f1ec' } });
  viewer.setMarks({});
  // Trikots aus dem Trikot-Baukasten (zwei Beispielvereine)
  const club = (id: string, primary: string, secondary: string) => ({ id, name: id, colors: { primary, secondary } }) as unknown as Club;
  const look = (c: Club, which: 'home' | 'keeper') => { const b = kitBuild(c, which, o.year); return { shirt: b.kit.primary, shorts: b.shorts, socks: b.socks, build: b }; };
  const red = club('test-rot', '#c8102e', '#f4f4f0'), blue = club('test-blau', '#2f5fa8', '#f4f4f0');
  viewer.setCeremony({ year: o.year, trophy: (o.trophy ?? 'henkel') as never, kits: [look(red, 'home'), look(blue, 'home')],
    keepers: [look(red, 'keeper'), look(blue, 'keeper')], winner: 0, colors: ['#c8102e', '#f1f1ec'] });
  const t0 = 1000;
  if (o.phase !== 'idle') viewer.playCeremony(o.phase, t0);
  if (o.az != null) viewer.az = o.az;
  if (o.el != null) viewer.el = o.el;
  if (o.zoom != null) viewer.zoom = o.zoom;
  if (o.px != null) viewer.px = o.px;
  if (o.pz != null) viewer.pz = o.pz;
  viewer.poseAt(t0 + (o.t ?? 0));
  const cer = (viewer as unknown as { ceremony?: { propsReady?: Promise<void>; trophyReady?: Promise<void> } }).ceremony;
  await cer?.propsReady?.catch(() => {}); await cer?.trophyReady?.catch(() => {});
  return new Promise((r) => setTimeout(() => { viewer!.poseAt(t0 + (o.t ?? 0)); viewer!.still(); r(cv.dataset.ceremony); }, o.phase === 'walkout' ? 1500 : 4000));
};
// Video des Finaltags: Länge der Szene und ein Bild zur Zeit t (Kamera optional)
w.finalLength = () => ((viewer as unknown as { ceremony?: { script?: { duration: number } } }).ceremony?.script?.duration ?? 0);
w.finalFrame = (t: number, cam?: { az?: number; el?: number; zoom?: number; px?: number; pz?: number }) => {
  if (cam) Object.assign(viewer as object, cam);
  viewer!.poseAt(1000 + t);
};
w.finalCam = () => { const v = viewer as unknown as Record<string, number>; return { az: v.az, el: v.el, zoom: v.zoom, px: v.px, pz: v.pz }; };
// Freier Blick (Prüfbilder hoch hängender Teile wie des Videowürfels): Kamera an (x, y, z), Blick auf (tx, ty, tz), three-Koordinaten
w.peek = (x: number, y: number, z: number, tx: number, ty: number, tz: number) => {
  const v = viewer as unknown as { camera: import('three').PerspectiveCamera; renderer: import('three').WebGLRenderer; scene: import('three').Scene };
  v.camera.near = 0.5; v.camera.updateProjectionMatrix();
  v.camera.position.set(x, y, z); v.camera.lookAt(tx, ty, tz); v.camera.updateMatrixWorld();
  v.renderer.render(v.scene, v.camera);
};
// Vereinsbauten rund ums Stadion (venues.ts) in einem Jahr und einer Stufe; mit `key` blickt die Kamera auf diesen Bau
w.showVenues = (year: number, lv: number, key?: string, az = 0.6, el = 0.35, zoom = 0.35, land = 0) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.resize();
  const base = SAMPLES.boxes;
  viewer.set({ blocks: base.blocks, primary: base.primary, land, year, venues: VENUES.map((k) => ({ key: k, level: k === 'tickets' ? 1 : lv, max: 5 })), plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') });
  const at = key ? (viewer as unknown as { model: { anchors: Record<string, [number, number, number]> } }).model.anchors[key === 'gate' ? 'gate:0' : `venue:${key}`] : null;
  // mit `key`: `az` ist der Versatz zur Blickrichtung vom Stadion auf die Front des Baus
  viewer.az = at ? Math.atan2(-at[0], -at[1]) + az : az; viewer.el = el; viewer.zoom = zoom; viewer.px = at ? at[0] : 0; viewer.pz = at ? at[1] : 0;
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Pflanzen (flora/): alle Baumarten in einer Reihe vor dem Stadion, Klima aus der Lage, Jahreszeit aus dem Datum
w.showFlora = (geo: [number, number] | null, date: string, az = 0, el = 0.12, zoom = 0.55, px = 0, pz = 190) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const base = SAMPLES.boxes;
  viewer.set({ blocks: base.blocks, primary: base.primary, land: 0, year: 2010, geo: geo ?? undefined, date, venues: venuesOf(2), plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') });
  const v = viewer as unknown as { scene: import('three').Scene };
  const ids = Object.keys(SPECIES) as TreeId[];
  const list: PlantInst[] = ids.map((id, i) => ({ kind: 'tree', id, x: (i - ids.length / 2) * 11, y: 200, z: 0, h: SPECIES[id].height * 0.8, rot: i, v: i % 3, tint: 0.5 }));
  list.push({ kind: 'bush', x: -20, y: 193, z: 0.7, r: 1.2, rz: 0.9, rot: 0, v: 0, color: '#4a7847' }, { kind: 'bush', x: -16, y: 193, z: 0.6, r: 1, rz: 0.8, rot: 1, v: 1, color: '#c8473f' });
  list.push({ kind: 'hedge', x: 10, y: 193, z: 0, len: 12, wid: 0.8, hgt: 1.4, rot: 0, color: '#4a7847' });
  const old = v.scene.getObjectByName('flora-lineup'); if (old) v.scene.remove(old);
  const g = buildFlora(list); g.name = 'flora-lineup'; g.scale.set(1, 1, 1); v.scene.add(g);
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Messung (Ruckeln, 15.12.2026): Zeichenaufrufe, Dreiecke je Bild, Anteil der Pflanzen; `flora=false` blendet sie aus
w.perf = (flora = true, frames = 5, hide = '') => {
  const v = viewer as unknown as { renderer: { info: { autoReset: boolean; reset(): void; render: { calls: number; triangles: number } }; render(s: unknown, c: unknown): void }; scene: import('three').Scene; camera: unknown };
  const top: Record<string, number> = {}, cnt: Record<string, number> = {}, per: Record<string, number> = {};
  let fm = 0, fi = 0, ftri = 0, om = 0, otri = 0, shadowFlora = 0;
  v.scene.traverse((o) => {
    const m = o as import('three').Mesh & { count?: number; isInstancedMesh?: boolean };
    if (!m.isMesh) return;
    const g = m.geometry, t = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    let fl = false; for (let x: import('three').Object3D | null = o; x; x = x.parent) if (x.userData.flora) fl = true;
    if (fl) { const k = (m.name || 'bush/hedge').replace(/:\d+$/, '').replace(/:\d+:/, ':'); top[k] = (top[k] ?? 0) + t * (m.count ?? 1); cnt[k] = (cnt[k] ?? 0) + (m.name.endsWith(':0') || !m.name ? m.count ?? 1 : 0); per[k] = t; m.visible = flora && !(hide && (hide === 'cards' ? (m.material as { alphaTest?: number }).alphaTest! > 0 : hide === 'bush' ? !m.name : hide === 'shadow' ? false : m.name.includes(hide))); if (hide === 'shadow') m.castShadow = false; fm++; fi += m.count ?? 1; ftri += t * (m.count ?? 1); if (m.castShadow) shadowFlora++; } else { om++; otri += t * (m.isInstancedMesh ? m.count ?? 1 : 1); }
  });
  const info = v.renderer.info; info.autoReset = false; info.reset();
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) v.renderer.render(v.scene, v.camera);
  const ms = (performance.now() - t0) / frames;
  const r = { calls: info.render.calls / frames, triangles: info.render.triangles / frames, ms, floraMeshes: fm, floraInstances: fi, floraTris: ftri, shadowFlora, otherMeshes: om, otherTris: otri, top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k} n=${cnt[k]} tri=${Math.round(n)} per=${per[k]}`) };
  info.autoReset = true;
  return r;
};
// Winter ohne Spieltag (winterWeather): Schneefall, kahle Laubbäume, Schnee auf Wiesen und Nadelbäumen
w.showWinter = (az = 0.9, el = 0.35, zoom = 1.4, px = 120, pz = 140) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2025, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = px; viewer.pz = pz;
  viewer.resize();
  const base = SAMPLES.track;
  viewer.set({ blocks: base.blocks, primary: base.primary, track: base.track, land: 0, year: 2025, geo: [50.1, 8.7], date: '2026-01-15', plots: plotViews(landMapOf('probe', 'stadtrand'), emptyLand(), '1990-07-01') });
  viewer.setConditions(sceneConditions({ weather: 'schnee', date: '2026-01-15', time: '13:30', lat: 50.1, lon: 8.7, floodlight: false, seed: 'probe' }));
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Messung Trägheit (15.12.2026, tests/stadium3d-perf.mjs): Aufbau, Treffertest (Hover/Klick), Hervorheben, Bild – je in ms (Hauptthread)
w.bench = (year = 2025, location: 'innenstadt' | 'stadtteil' | 'stadtrand' = 'stadtteil', zoom = 3.3) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 1990, quality: 'high', animate: false });
  viewer.az = 0.5; viewer.el = 0.7; viewer.zoom = zoom; viewer.px = 0; viewer.pz = 0;
  viewer.resize();
  const base = SAMPLES.arena;
  const input = { blocks: base.blocks, primary: base.primary, land: 0, year, geo: [50.1, 8.7] as [number, number], date: '2026-06-01', venues: venuesOf(3), plots: plotViews(landMapOf('probe', location), emptyLand(), '1990-07-01') };
  let t = performance.now();
  viewer.set(input);
  const build = performance.now() - t;
  t = performance.now(); viewer.still(); const first = performance.now() - t;
  const r = cv.getBoundingClientRect(), picks: number[] = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const t0 = performance.now(); viewer.pick(r.left + (r.width * (i + 0.5)) / 6, r.top + (r.height * (j + 0.5)) / 5); picks.push(performance.now() - t0);
  }
  picks.sort((a, b) => a - b);
  t = performance.now(); for (let i = 0; i < 10; i++) viewer.setMarks({ selected: i % 2 ? 'main_m' : 'opp_m', blocksActive: true }); const marks = (performance.now() - t) / 10;
  const v = viewer as unknown as { draw(fast?: boolean): void; renderer: { getContext(): WebGLRenderingContext } };
  const gl = v.renderer.getContext();
  t = performance.now(); for (let i = 0; i < 3; i++) { v.draw(); gl.finish(); } const frame = (performance.now() - t) / 3;
  let meshes = 0, tris = 0;
  (viewer as unknown as { scene: import('three').Scene }).scene.traverse((o) => { const m = o as import('three').Mesh & { count?: number }; if (!m.isMesh) return; meshes++; const g = m.geometry; tris += ((g.index ? g.index.count : g.getAttribute('position').count) / 3) * (m.count ?? 1); });
  return { build: Math.round(build), firstFrame: Math.round(first), pickMedian: +picks[15].toFixed(1), pickMax: +picks[29].toFixed(1), setMarks: +marks.toFixed(1), frame: Math.round(frame), meshes, mtris: +(tris / 1e6).toFixed(2) };
};
// Treffertest je Teil des Modells: welche Gruppen kosten beim Überfahren Zeit
w.pickCost = () => {
  const v = viewer as unknown as { model: { group: import('three').Group }; ray: import('three').Raycaster; camera: import('three').Camera; place(): void };
  v.place();
  const out: Record<string, number> = {};
  const pts: [number, number][] = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) pts.push([((i + 0.5) / 6) * 2 - 1, ((j + 0.5) / 5) * 2 - 1]);
  const { Vector2 } = { Vector2: (v.ray.ray.origin.constructor as unknown as { prototype: unknown }) && (null as unknown) } as never; void Vector2;
  let list = v.model.group.children;
  for (let d = 0; d < 3; d++) {
    let worst = list[0], wt = -1;
    for (const c of list) { const t0 = performance.now(); for (const [x, y] of pts) { v.ray.setFromCamera({ x, y } as never, v.camera); v.ray.intersectObject(c, true); } const t = performance.now() - t0; if (t > wt) { wt = t; worst = c; } }
    if (!worst.children.length) break;
    list = worst.children;
  }
  for (const c of list) {
    const t0 = performance.now();
    for (const [x, y] of pts) { v.ray.setFromCamera({ x, y } as never, v.camera); v.ray.intersectObject(c, true); }
    const m = c as import('three').Mesh & { count?: number }; let tri = 0; c.traverse((o) => { const q = o as typeof m; if (q.isMesh) { const g = q.geometry; tri += ((g.index ? g.index.count : g.getAttribute('position').count) / 3) * (q.count ?? 1); } });
    const k = (c.name || c.userData.blockId || c.userData.venueKey || c.type) + (c.userData.flora ? ':flora' : '') + ` n=${c.children.length} tri=${Math.round(tri / 1000)}k ${(m as { isInstancedMesh?: boolean }).isInstancedMesh ? 'inst' + m.count : ''}`;
    out[k] = (out[k] ?? 0) + (performance.now() - t0) / pts.length;
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, ms]) => `${k} ${ms.toFixed(2)}`);
};
// Ablauf beim Öffnen wie im Spiel: frischer Betrachter, ein Aufruf von set(); danach zählt `openStats` Aufbauten, Bilder, Shader
w.openLike = (year = 2025) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  const T0 = performance.now(), marks: Record<string, number> = {};
  const mark = (k: string) => { marks[k] ??= Math.round(performance.now() - T0); };
  // Bildabstände der ersten Sekunden: alles über 50 ms ist ein sichtbares Hängen
  const gaps: [number, number][] = []; let prev = performance.now();
  const tick = () => { const n = performance.now(); if (n - prev > 50) gaps.push([Math.round(prev - T0), Math.round(n - prev)]); prev = n; if (n - T0 < 8000) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  let progFirst: string[] = [];
  const v = new StadiumViewer(cv, { year, quality: 'high', onFrame: () => { if (!marks.firstFrame) progFirst = (raw.renderer.info.programs ?? []).map((p) => (p as { name: string; cacheKey: string }).name + '|' + (p as { cacheKey: string }).cacheKey.slice(0, 160)); mark('firstFrame'); } });
  mark('ctor');
  const raw = v as unknown as { set(i: unknown): void; renderer: { info: { programs: unknown[] | null } } };
  const sets: number[] = [], t0 = performance.now(), orig = raw.set.bind(v);
  raw.set = (i: unknown) => { sets.push(Math.round(performance.now() - t0)); const a = performance.now(); orig(i); sets.push(Math.round(performance.now() - a)); };
  v.resize();
  const base = SAMPLES.arena;
  v.set({ blocks: base.blocks, primary: base.primary, land: 0, year, geo: [50.1, 8.7], date: '2026-06-01', venues: venuesOf(3), plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') } as never);
  mark('set');
  w.openProgs = () => { const warm = (window as unknown as { __warmKeys?: string[] }).__warmKeys ?? []; const all = (raw.renderer.info.programs ?? []).map((p) => (p as { cacheKey: string }).cacheKey); const extra = all.filter((k) => !warm.includes(k)); return extra.map((k) => { let best = '', bd = 1e9; for (const w2 of warm) { let d = 0; const a = k.split(','), b = w2.split(','); for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) d++; if (d < bd) { bd = d; const a2 = k.split(','), b2 = w2.split(','); best = a2.map((x, i) => x !== b2[i] ? `#${i}:${b2[i]}->${x}` : '').filter(Boolean).join(' '); } } return k.slice(0, 40) + ' || ' + best.slice(0, 300); }); };
  w.openStats = () => ({ warm: cv.dataset.warmPrograms, sets, marks, gaps, frames: Number(cv.dataset.frames), programs: raw.renderer.info.programs?.length ?? 0 });
  return 1;
};
// Bildrate beim Drehen (echte Grafikkarte nötig): `mode` schaltet einzelne Kosten ab – base | noshadow (Schatten nur einmal) | noao (ohne Nachbearbeitung) | dpr1
w.fps = (mode = 'base', frames = 90) => new Promise((done) => {
  const v = viewer as unknown as { draw(fast?: boolean): void; renderer: import('three').WebGLRenderer; composer: unknown; az: number };
  const r = v.renderer, comp = v.composer, dpr = r.getPixelRatio();
  if (mode === 'noshadow') { r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; }
  if (mode === 'noao') v.composer = null;
  if (mode === 'dpr1') { viewer!.setSize((r.domElement as HTMLCanvasElement).clientWidth, (r.domElement as HTMLCanvasElement).clientHeight, 1); }
  const gl = r.getContext(); const times: number[] = []; let n = 0, last = performance.now();
  const step = () => {
    v.az += 0.01; v.draw(false); gl.finish();
    const now = performance.now(); if (n++ > 3) times.push(now - last); last = now;
    if (n < frames) requestAnimationFrame(step);
    else {
      r.shadowMap.autoUpdate = true; v.composer = comp; if (mode === 'dpr1') viewer!.setSize((r.domElement as HTMLCanvasElement).clientWidth, (r.domElement as HTMLCanvasElement).clientHeight, dpr);
      times.sort((a, b) => a - b);
      done({ mode, dpr, size: [r.domElement.width, r.domElement.height], median: +times[times.length >> 1].toFixed(1), p90: +times[Math.floor(times.length * 0.9)].toFixed(1), gpu: (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '?'; })() });
    }
  };
  requestAnimationFrame(step);
});
// Vorschaubild je Stadiontyp für den Planer (Wunsch Pascal 16.12.2026): ein Tribünenblock freigestellt auf hellgrauem Grund,
// Navy-Sitze, von schräg vorn oben – gleiches Format wie die übrigen Planer-Fotos (images/stadium-planner/).
w.showCard = (key: string) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2025, quality: 'high', animate: false });
  viewer.resize();
  const ep = Number(key[1]);
  const rows = [[16, 12], [18, 14], [20, 16], [22, 18], [22, 18]][ep];
  const block: StadiumBlock = { id: 'opp_m', tiers: rows.map((r) => ({ seat: 'schale' as SeatType, rows: r })), roof: 'full', vip: ep >= 2, lounges: ep >= 2 ? 1 : 0 } as StadiumBlock;
  viewer.set({ blocks: [block], primary: '#24407a', styles: { opp_m: key }, equipment: { ads: 'druck', floodlight: 0 } });
  const v = viewer as unknown as { scene: import('three').Scene; camera: import('three').PerspectiveCamera; place: () => void; fog: import('three').Fog; model: { group: import('three').Group } };
  // nur der Block: Spielfeld, Park, Umgebung und Himmel weg
  v.scene.traverse((o) => { if (o === v.scene) return; if (o.parent === v.scene && o !== v.model.group && !(o as import('three').Light).isLight) o.visible = false; });
  for (const c of v.model.group.children) c.visible = c.userData.blockId === 'opp_m';
  v.scene.background = new Color('#e9eaec'); v.fog.near = 1e5; v.fog.far = 2e5;
  const box = new Box3(), only = v.model.group.children.filter((c) => c.visible);
  for (const c of only) box.expandByObject(c);
  const ctr = box.getCenter(new Vector3()), size = box.getSize(new Vector3()).length(), zf = ep >= 3 ? 1.3 : 1.15;
  // Blick von hinten seitlich oben: Fassade, Dach und Ränge zugleich
  const toPitch = new Vector3(-ctr.x, 0, -ctr.z).normalize(), side = new Vector3(toPitch.z, 0, -toPitch.x);
  const camPos = ctr.clone().addScaledVector(toPitch, -size * 0.85 * zf).addScaledVector(side, size * 1.05 * zf).add(new Vector3(0, size * 0.55 * zf, 0));
  v.place = () => { v.camera.position.copy(camPos); v.camera.lookAt(ctr.x, ctr.y - size * 0.04, ctr.z); v.camera.near = 0.5; v.camera.far = 3000; v.camera.fov = 30; v.camera.updateProjectionMatrix(); v.camera.updateMatrixWorld(); };
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// VIP-Bereich und Logen (Wunsch Pascal 17.12.2026): Haupttribüne mit VIP-Bereich in der Mitte und Logenband, Blick vom Feld
w.showVip = (key: string, az = Math.PI, el = 0.18, zoom = 0.55, pz = 20, extra: Partial<StadiumInput> = {}, tiers = 2, cam?: number[]) => {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2025, quality: 'high', animate: false });
  viewer.az = az; viewer.el = el; viewer.zoom = zoom; viewer.px = 0; viewer.pz = pz;
  viewer.resize();
  const ep = Number(key[1]);
  const base = SAMPLES[STYLE_BASE[ep]];
  const blocks = base.blocks.map((b) => b.id.startsWith('main') || b.id.startsWith('opp') ? { ...b, tiers: [{ seat: 'schale' as const, rows: 26 }, { seat: 'schale' as const, rows: 16 }].slice(0, tiers), roof: 'full' as const, lounges: b.id === 'main_m' ? 6 : b.id.startsWith('main') ? 3 : b.id === 'opp_m' ? 4 : 0, vip: b.id === 'main_m' } : b);
  viewer.set({ blocks, primary: base.primary, styles: Object.fromEntries(blocks.map((b) => [b.id, key])), equipment: { ads: 'led', floodlight: 2 }, ...extra });
  if (cam) {
    const v = viewer as unknown as { camera: import('three').PerspectiveCamera; place: () => void };
    v.place = () => { v.camera.position.set(cam[0], cam[1], cam[2]); v.camera.lookAt(cam[3], cam[4], cam[5]); v.camera.near = 0.3; v.camera.far = 3000; v.camera.fov = 40; v.camera.updateProjectionMatrix(); v.camera.updateMatrixWorld(); };
  }
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
};
// Training (drills.ts): Lage aller Figuren mit Drehbuch zur Zeit t (für Nahaufnahmen der Übungen)
w.drillSpots = (t = 6) => {
  const m = (viewer as unknown as { model?: { actors: import('../src/stadium3d/acc').Actor[] } }).model;
  return (m?.actors ?? []).filter((a) => a.play).map((a) => { const f = sampleFig(a.play!, t, a.scale ?? 1); return [Math.round(f.x * 10) / 10, Math.round(f.z * 10) / 10, f.clip]; });
};
