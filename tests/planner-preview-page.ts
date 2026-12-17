// Testseite für tests/planner-previews.mjs: Vorschaubilder der Planer-Kacheln (images/stadium-planner/*.webp) aus dem
// echten 3D-Modell (Wunsch Pascal 17.12.2026: beim Durchklicken darf sich das Stadion nicht verschieben, nur die
// Tribünen ändern sich). Je Bildsatz dasselbe Stadion und dieselbe feste Kamera; nur die gewählte Eigenschaft wechselt.
import { Box3, Color, Vector3 } from 'three';
import type { BlockId, RoofType, SeatType, StadiumBlock, StadiumTier } from '../src/types';
import { loadModels } from '../src/stadium3d/props';
import { setFacadeBase } from '../src/stadium3d/look';
import { setSurfaceBase } from '../src/stadium3d/turf';
import { StadiumViewer } from '../src/stadium3d/viewer';
import { setCorners } from '../src/engine/stadiumStands';
import type { CornerState, SpaceKind } from '../src/engine/stadiumRules';
setFacadeBase('facades/');
setSurfaceBase('surfaces/');

const IDS: Record<string, BlockId[]> = {
  main: ['main_n', 'main_m', 'main_s'], opp: ['opp_n', 'opp_m', 'opp_s'], north: ['north_w', 'north_e'], south: ['south_w', 'south_e'],
  curve: ['curve_nw', 'curve_ne', 'curve_sw', 'curve_se'],
};
type Tiers = [SeatType, number, SpaceKind?][];
type Part = { tiers: Tiers; roof: RoofType; vip?: boolean | BlockId[]; lounges?: number };
function make(parts: Record<string, Part>): StadiumBlock[] {
  return Object.entries(parts).flatMap(([k, p]) => IDS[k].map((id) => ({
    id, roof: p.tiers.length ? p.roof : 'none', lounges: p.lounges ?? 0,
    vip: Array.isArray(p.vip) ? p.vip.includes(id) : !!p.vip,
    tiers: p.tiers.map(([seat, rows, space]): StadiumTier => (space && space !== 'normal' ? { seat, rows, space } : { seat, rows })),
  })));
}
const allStyle = (blocks: StadiumBlock[], key: string) => Object.fromEntries(blocks.map((b) => [b.id, key]));

// Grundstadion der Gesamtansichten: zwei Ränge auf den Geraden, ein Rang hinter den Toren, niedrige Kurven
const SIDE: Tiers = [['schale', 22], ['schale', 14]], END: Tiers = [['schale', 22]];
function stadium(o: { end?: [SeatType, SeatType]; roof?: RoofType; corners?: CornerState; endRoof?: RoofType } = {}): StadiumBlock[] {
  const [n, s] = o.end ?? ['schale', 'schale'], roof = o.roof ?? 'full';
  const b = make({ main: { tiers: SIDE, roof }, opp: { tiers: SIDE, roof }, north: { tiers: [[n, 22]], roof: o.endRoof ?? roof }, south: { tiers: [[s, 22]], roof: o.endRoof ?? roof }, curve: { tiers: END, roof } });
  return setCorners(b, o.corners ?? 'low', 2000);
}

const w = window as unknown as Record<string, unknown>;
let viewer: StadiumViewer | null = null;
type View = { cam: [number, number, number]; at: [number, number, number]; fov: number; field?: boolean };
// Feste Kameras je Bildsatz (Spiel-Koordinaten von three: x längs, y oben, z quer; Haupttribüne bei +z)
const OVERVIEW: View = { cam: [165, 140, 180], at: [-2, -4, 0], fov: 34, field: true };
const VIEWS: Record<string, View> = {
  overview: OVERVIEW,
  // Stehplätze hinter den Toren: von hoch über der Gegengerade, beide Hintertortribünen von der Seite
  ends: { cam: [0, 175, -165], at: [0, -4, 6], fov: 36, field: true },
  vip: { cam: [0, 13, 4], at: [0, 11, 60], fov: 54, field: true },
  seat: { cam: [8, 11, 27], at: [22, 4, 44], fov: 38, field: true },
};

function render(blocks: StadiumBlock[], view: View, extra: { styles?: Record<string, string>; ads?: string; year?: number } = {}) {
  const cv = document.getElementById('cv') as HTMLCanvasElement;
  viewer ??= new StadiumViewer(cv, { year: 2025, quality: 'high', animate: false });
  viewer.resize();
  viewer.set({ blocks, primary: '#24407a', styles: extra.styles, equipment: { ads: (extra.ads ?? 'druck') as 'druck', floodlight: 0 } });
  const v = viewer as unknown as { scene: import('three').Scene; camera: import('three').PerspectiveCamera; place: () => void; fog: import('three').Fog; model: { group: import('three').Group }; field?: import('three').Mesh; plaza?: import('three').Mesh };
  // Freigestellt wie die übrigen Planer-Bilder: Park, Umgebung und Himmel weg, Stadion mit Spielfeld und Umlauf bleibt
  v.scene.traverse((o) => { if (o === v.scene) return; if (o.parent === v.scene && o !== v.model.group && o !== v.field && o !== v.plaza && !(o as import('three').Light).isLight) o.visible = false; });
  // Park um den Umlauf (eine große Gruppe ohne Block) ausblenden
  for (const c of v.model.group.children) if (!c.userData.blockId && new Box3().setFromObject(c).getSize(new Vector3()).x > 250) c.visible = false;
  if (v.field) v.field.visible = true;
  if (v.plaza) v.plaza.visible = true;
  v.scene.background = new Color('#e9eaec'); v.fog.near = 1e5; v.fog.far = 2e5;
  v.place = () => {
    v.camera.position.set(...view.cam); v.camera.lookAt(...view.at);
    v.camera.near = 0.3; v.camera.far = 3000; v.camera.fov = view.fov; v.camera.updateProjectionMatrix(); v.camera.updateMatrixWorld();
  };
  viewer.setMarks({});
  viewer.still();
  return Number(cv.dataset.frames);
}

// Bildsätze: Name → Stadion. Innerhalb eines Satzes gleiche Kamera, gleiches Stadion bis auf die gewählte Eigenschaft.
const STYLE = 'B2';
w.shot = (name: string) => {
  const [set, val] = name.split(/-(.+)/);
  if (set === 'goal') {
    const end: [SeatType, SeatType] = val === '0' ? ['schale', 'schale'] : val === '1' ? ['schale', 'steh'] : ['steh', 'steh'];
    const b = stadium({ end, endRoof: 'none' });
    return render(b, VIEWS.ends, { styles: allStyle(b, STYLE) });
  }
  if (set === 'corner') { const b = stadium({ corners: val as CornerState }); return render(b, VIEWS.overview, { styles: allStyle(b, STYLE) }); }
  if (set === 'roof') { const b = stadium({ roof: val as RoofType }); return render(b, VIEWS.overview, { styles: allStyle(b, STYLE) }); }
  if (set === 'vip') {
    const vip: BlockId[] = val === 'all' ? IDS.main : val === 'mid' ? ['main_m'] : [];
    const b = make({ main: { tiers: SIDE, roof: 'full', vip }, opp: { tiers: SIDE, roof: 'full' }, north: { tiers: END, roof: 'full' }, south: { tiers: END, roof: 'full' }, curve: { tiers: [], roof: 'none' } });
    return render(b, VIEWS.vip, { styles: allStyle(b, STYLE), ads: 'led' });
  }
  if (set === 'seat' || set === 'space') {
    const tier: [SeatType, number, SpaceKind?] = set === 'seat' ? [val as SeatType, 14] : ['schale', 14, val as SpaceKind];
    const b = make({ main: { tiers: [tier], roof: 'none' }, opp: { tiers: [], roof: 'none' }, north: { tiers: [], roof: 'none' }, south: { tiers: [], roof: 'none' }, curve: { tiers: [], roof: 'none' } });
    return render(b, VIEWS.seat, { styles: allStyle(b, STYLE) });
  }
  if (set === 'style') {
    // style-<Linie>-<Jahr>: ganzes Stadion in diesem Stil; je Epoche dasselbe Stadion und dieselbe Kamera
    const [line, year] = val.split('-');
    const ep = [1975, 1988, 2003, 2022, 2030].indexOf(Number(year));
    const b = ep === 0 ? stadium({ roof: 'full', corners: 'low' }) : stadium({ corners: ep >= 3 ? 'full' : 'low' });
    return render(b, VIEWS.overview, { styles: allStyle(b, line + ep), ads: (['holz', 'druck', 'prisma', 'led', 'led'] as const)[ep] });
  }
  throw new Error(`unbekanntes Bild ${name}`);
};
await loadModels('models/');
w.ready = true;
