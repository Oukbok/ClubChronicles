// =============================================================================
// STADION IN 3D. Zeigt die Blöcke des Spiels und das Umfeld als drehbares Modell
// (links ziehen verschiebt, rechts dreht, Mausrad zoomt, W/A/S/D bzw. Pfeiltasten verschieben, Q/E drehen) und meldet Klicks auf Blöcke und Plätze.
// Hervorgehoben werden Auswahl, ganze Tribüne, geplante Blöcke und Blöcke im Bau.
// three.js und die Szene (src/stadium3d/) werden erst hier nachgeladen.
// Beschriftungen liegen als HTML über dem Canvas und folgen der Kamera.
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import { BLOCK_NAME, blockCapacity } from '../../../engine/stadiumBlocks';
import type { BlockId, StadiumBlock } from '../../../types';
import type { Marks, StadiumViewer, ViewerOptions } from '../../../stadium3d/viewer';

/** Der eine Betrachter des Spiels (siehe Stadium3D): Canvas, Weiterleitung der Rückrufe an die gerade zeigende Ansicht. */
interface Kept { v: StadiumViewer; cv: HTMLCanvasElement; h: { current: ViewerOptions }; owner: object | null; stale?: boolean }
let kept: Kept | null = null;
/** Betrachter freigeben (Spiel verlassen). */
export function dropStadiumViewer() { if (!kept) return; if (kept.owner) kept.stale = true; else { kept.v.dispose(); kept.cv.remove(); kept = null; } }
// andere Grafikstufe in den Einstellungen: beim nächsten Öffnen neu aufbauen
if (typeof window !== 'undefined') window.addEventListener('fm-stadium-quality', () => dropStadiumViewer());
import type { Venue } from './venues';
import { CompareSlider } from './CompareSlider';
import { needsBench, rateBench } from '../../../ui/stadiumQuality';
import { blockStyle, styleKey } from '../../../engine/stadiumStyles';
import type { BlockSite } from '../../../engine/stadiumSites';
import type { CrowdInput } from '../../../stadium3d/crowd';
import type { StadiumInput } from '../../../stadium3d/build';
import type { PlotView } from '../../../stadium3d/neighbourhood';
import type { EquipmentInput } from '../../../stadium3d/equipment';
import type { SceneConditions } from '../../../weather3d/conditions';
import type { CeremonyInput, CeremonyPhase } from '../../../stadium3d/ceremony';

interface Pt { clientX: number; clientY: number; shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }
interface Props {
  blocks: StadiumBlock[]; primary: string; track?: boolean; year: number;
  /** Sitzfarben je Tribüne und Schriftzüge (engine/stadiumLook.ts resolveLook). */
  seatLook?: StadiumInput['seatLook'];
  /** Ausstattung: Tafel mit Orten, Banden, Flutlicht-Stufe (engine/stadiumExtras.ts, Modul floodlight). */
  equipment?: EquipmentInput;
  /** Baujahr des Stadions: bestimmt den Stil von Blöcken ohne eigenes Baujahr. */
  built?: number;
  /** Zugekaufte Nachbargrundstücke (Anzahl) – zeigt auch die Grundstücksgrenze. */
  land?: number;
  /** Gelände-Karte: Grundstücke der Nachbarschaft (stadium3d/neighbourhood.ts). */
  plots?: PlotView[];
  /** Spieltagsansicht: Zuschauer nach Auslastung; Wetter und Tageszeit (weather3d/conditions.ts), fehlt = klarer Nachmittag. */
  crowd?: CrowdInput; weather?: SceneConditions | null;
  /** Pflanzen (stadium3d/flora): Lage der Stadt (Klima) und Datum (Jahreszeit, monatsgenau übergeben, sonst baut das Modell täglich neu). */
  geo?: [number, number]; date?: string;
  /** Fans und Choreos in der Kurve (nur mit `crowd`, stadium3d/fans.ts); `goal` hochzählen löst den Torjubel aus. */
  fans?: StadiumInput['fans']; goal?: number;
  /** Finaltag (stadium3d/ceremony.ts): Podest mit Pokal am Tunnel; `play` startet Einlaufen oder Siegerehrung (n hochzählen). */
  ceremony?: CeremonyInput | null; play?: { phase: CeremonyPhase; n: number } | null;
  /** Baustellen des laufenden Umbaus (engine/stadiumSites.ts). */
  sites?: Partial<Record<BlockId, BlockSite>>;
  venues?: Venue[]; venueActive?: (v: Venue) => boolean; selectedVenue?: string | null;
  /** Grundstücke der Nachbarschaft anklickbar; gewähltes Grundstück; Klick meldet die ID. */
  plotsActive?: boolean; selectedPlot?: string | null;
  /** Kaufbare Grundstücke (gelber Streifen im Modell). */
  plotsBuyable?: string[]; onPlot?: (id: string, at: Pt) => void;
  /** Planer Vereinsviertel: geplantes Gebäude halb durchsichtig, Partner-Grundstücke gelb umrandet. */
  plotPreview?: Marks['plotPreview'];
  /** Planer: Gebäudekarte aus dem Grundstücksfenster über das Modell ziehen; meldet das Grundstück unter dem Zeiger und den Abwurf. */
  onPlotDrag?: (id: string | null) => void; onPlotDrop?: (id: string) => void;
  selected?: BlockId | null; group?: BlockId[]; ghost?: BlockId[]; building?: BlockId[]; blocksActive?: boolean;
  /** Planer: Blöcke einer Tribüne leuchten beim Überfahren gemeinsam, die Beschriftung nennt die Tribüne (`linkName`). */
  link?: BlockId[][]; linkName?: (id: BlockId) => string;
  /** Vorher/Nachher (CompareSlider.tsx): Stadion heute; die Kamera springt auf das ganze Stadion, rechts vom Schieber das Standbild. */
  compare?: StadiumBlock[] | null;
  onSelect?: (id: BlockId | null, at?: Pt) => void;
  onVenue?: (v: Venue, at: Pt) => void;
  onHover?: (id: BlockId | null) => void;
  /** Unsichtbar vorladen (StadiumPreload): bauen und Shader übersetzen, aber nichts zeichnen. */
  hidden?: boolean;
  /** Zweite Fassung im Leerlauf vorbauen (mit bzw. ohne Zuschauer), damit „Spieltag“ sofort umschaltet. */
  also?: Partial<Props> & Pick<Props, 'blocks' | 'primary' | 'year'>;
  /** Shader übersetzt und Bilder/Formen hochgeladen (nach jedem Aufbau bzw. Wechsel der Fassung). */
  onWarmed?: () => void;
}

export function Stadium3D(p: Props) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const viewer = useRef<StadiumViewer | null>(null);
  const shownOnce = useRef(false);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [gen, setGen] = useState(0);
  const [attached, setAttached] = useState(0);
  const [hover, setHover] = useState<BlockId | null>(null);
  const props = useRef(p);
  props.current = p;
  const venues = p.venues ?? [];
  // Schlüssel der sichtbaren Form: neu bauen nur, wenn sich daran etwas ändert
  const key = JSON.stringify([p.blocks.map((b) => [b.id, b.tiers.map((t) => [t.seat, t.rows]), b.roof, b.lounges, b.vip]), p.primary, !!p.track, p.crowd ?? null, p.fans ?? null, p.land ?? null, (p.plots ?? []).map((x) => [x.id, x.kind, x.state, Math.round((x.progress ?? 0) * 10), x.sites ?? null]), Object.entries(p.sites ?? {}).map(([id, s]) => [id, s!.kind, Math.round(s!.progress * 20)]), p.blocks.map((b) => styleKey(blockStyle(b, { built: p.built }))), venues.map((v) => [v.key, v.level]), p.equipment, p.geo ?? null, p.date ?? null, p.year, p.seatLook ?? null]);
  const inputOf = (c: Props | NonNullable<Props['also']>) => ({ year: c.year, blocks: c.blocks, primary: c.primary, track: c.track, crowd: c.crowd, fans: c.fans, land: c.land, plots: c.plots, sites: c.sites, styles: Object.fromEntries(c.blocks.map((b) => [b.id, styleKey(blockStyle(b, { built: c.built }))])), equipment: c.equipment, venues: (c.venues ?? []).map((v) => ({ key: v.key, level: v.level, max: v.max })), geo: c.geo, date: c.date, seatLook: c.seatLook });
  const input = () => inputOf(props.current);
  const active = venues.filter((v) => (p.venueActive ? p.venueActive(v) : true)).map((v) => v.key);
  const marks: Marks = { link: p.link, selected: p.selected, group: p.group, ghost: p.ghost, building: p.building, venue: p.selectedVenue, blocksActive: p.blocksActive !== false, venuesActive: active, plot: p.selectedPlot ?? null, plotsActive: !!p.plotsActive, plotsBuyable: p.plotsBuyable, plotPreview: p.plotPreview ?? null };
  const marksKey = JSON.stringify(marks);

  useEffect(() => {
    let dead = false;
    let ro: ResizeObserver | null = null;
    const token = {};
    let benching = false;
    // Fertige Modelle (Zuschauer, Requisiten) vor dem ersten Aufbau laden, höchstens 2,5 s: sonst baut der Betrachter das
    // Stadion zweimal auf, sobald sie da sind (Ruckeln beim Erscheinen, Pascal 15.12.2026)
    const models = import('../../../stadium3d/props').then(({ loadModels }) => Promise.race([loadModels(), new Promise((r) => setTimeout(r, 2500))])).catch(() => undefined);
    const handlers: ViewerOptions = {
      // Grafikstufe automatisch (ui/stadiumQuality.ts): einmal je Grafikkarte beim unsichtbaren Vorladen messen; zu langsam
      // = eine Stufe herunter und den Betrachter neu anlegen, bevor der Spieler die Seite sieht
      onWarm: () => {
        props.current.onWarmed?.();
        const v = viewer.current;
        if (!v || benching || !props.current.hidden || !v.high || !needsBench(v.gpu)) return;
        benching = true;
        void v.benchAsync().then((ms) => {
          benching = false;
          if (dead || viewer.current !== v || !Number.isFinite(ms)) return;
          const next = rateBench(v.gpu, v.tier, ms);
          if (next) { dropStadiumViewer(); setGen((n) => n + 1); }
        });
      },
      // „bereit“ erst mit dem ersten Bild (bis dahin übersetzt der Betrachter die Shader im Hintergrund, der Ladehinweis bleibt)
      onFrame: () => { if (!shownOnce.current) { shownOnce.current = true; setState('ready'); } },
      onPick: (t, at) => {
        const c = props.current;
        if (t?.block) c.onSelect?.(t.block, at);
        else if (t?.venue) { const ven = (c.venues ?? []).find((x) => x.key === t.venue); if (ven) c.onVenue?.(ven, at); }
        else if (t?.plot) c.onPlot?.(t.plot, at);
        else c.onSelect?.(null);
      },
      onHover: (t) => { setHover(t?.block ?? null); props.current.onHover?.(t?.block ?? null); },
      // Beschriftungen direkt verschieben (kein Neuzeichnen von React je Bild)
      onLabels: (pos) => {
        // erst alles schreiben, dann einmal lesen, dann verschieben: ein Layout je Bild statt eines je Beschriftung
        const els = Array.from(labels.current?.children ?? []) as HTMLElement[];
        if (!els.length) return;
        const shown = els.filter((el) => { const q = pos[el.dataset.at ?? '']; const d = q ? '' : 'none'; if (el.style.display !== d) el.style.display = d; return !!q; });
        if (!shown.length) return;
        const obs = obstacles(labels.current!);
        const size = shown.map((el) => [el.offsetWidth, el.offsetHeight]);
        shown.forEach((el, i) => {
          const q = pos[el.dataset.at ?? '']!;
          const at = clearOf(q.x, q.y, size[i][0], size[i][1], obs);
          el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -100%)`;
        });
      },
    };
    let mine: Kept | null = null;
    Promise.all([import('../../../stadium3d/viewer'), models]).then(([{ StadiumViewer }]) => {
      if (dead || !host.current) return;
      // Ein Betrachter für das ganze Spiel: beim Verlassen der Seite bleibt er mit dem fertigen Stadion im Speicher, beim
      // nächsten Öffnen ist alles sofort da (Wunsch Pascal 17.12.2026); StadiumPreload baut ihn schon vorher unbemerkt auf
      if (kept && !kept.owner) mine = kept;
      else {
        const cv = document.createElement('canvas');
        cv.className = 's3d-canvas';
        const h: { current: ViewerOptions } = { current: handlers };
        const v = new StadiumViewer(cv, {
          year: props.current.year, steps: true,
          onFrame: () => h.current.onFrame?.(), onWarm: () => h.current.onWarm?.(), onPick: (t, at) => h.current.onPick?.(t, at), onHover: (t) => h.current.onHover?.(t), onLabels: (pos) => h.current.onLabels?.(pos),
        });
        (cv as unknown as { stadium: StadiumViewer }).stadium = v; // für Tests: screenOf()
        mine = { v, cv, h, owner: null };
        if (!kept) kept = mine;
      }
      mine.owner = token; mine.h.current = handlers; setAttached((n) => n + 1);
      const { v, cv } = mine;
      cv.dataset.state = 'loading';
      host.current.prepend(cv);
      canvas.current = cv;
      viewer.current = v;
      v.setPaused(!!props.current.hidden);
      v.resize();
      v.setConditions(props.current.weather ?? null);
      v.set(input());
      v.setCeremony(props.current.ceremony ?? null);
      v.setMarks(marks);
      v.render();
      ro = new ResizeObserver(() => v.resize());
      ro.observe(cv);
    }).catch(() => { if (!dead) setState('error'); });
    return () => {
      dead = true; ro?.disconnect(); viewer.current = null; canvas.current = null;
      const m = mine as Kept | null;
      if (!m) return;
      if (m === kept && !m.stale) { m.owner = null; m.v.setPaused(true); m.cv.remove(); }
      else { if (m === kept) kept = null; m.v.dispose(); m.cv.remove(); }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gen]);
  useEffect(() => { if (canvas.current) canvas.current.dataset.state = state; }, [state]);
  useEffect(() => { viewer.current?.setPaused(!!p.hidden); }, [p.hidden]);
  const alsoKey = p.also ? JSON.stringify(inputOf(p.also)) : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (props.current.also) viewer.current?.prebuild(inputOf(props.current.also)); }, [alsoKey, key, attached]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { viewer.current?.set(input()); }, [key]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { viewer.current?.setMarks(marks); }, [marksKey]);
  const wxKey = JSON.stringify(p.weather ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { viewer.current?.setConditions(p.weather ?? null); }, [wxKey]);
  useEffect(() => { if (p.goal) viewer.current?.celebrate(1); }, [p.goal]);
  const cerKey = JSON.stringify(p.ceremony ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { viewer.current?.setCeremony(p.ceremony ?? null); }, [cerKey, key]);
  useEffect(() => { if (p.play) viewer.current?.playCeremony(p.play.phase); }, [p.play?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  // Neue Beschriftungen (Hover, Auswahl) brauchen ein Bild, damit sie ihre Lage bekommen
  useEffect(() => { viewer.current?.render(); }, [hover, p.selected, p.selectedVenue, marksKey, key]);

  // Vorher/Nachher: Standbild des heutigen Stadions aus einer Übersicht, Kamera danach zurück, sobald der Regler aus ist
  const [shot, setShot] = useState<string | null>(null);
  const cmpKey = p.compare ? JSON.stringify(p.compare.map((b) => [b.id, b.tiers, b.roof, b.lounges, b.vip])) : '';
  useEffect(() => {
    const v = viewer.current;
    if (!v || !p.compare || state !== 'ready') { setShot(null); return; }
    const cam = { az: v.az, el: v.el, zoom: v.zoom, px: v.px, pz: v.pz };
    Object.assign(v, { az: 0.5, el: 0.9, zoom: 3.0, px: 0, pz: 0 });
    v.setMarks({ blocksActive: true });
    v.set({ ...input(), blocks: p.compare }, true);
    const img = v.still('image/jpeg', 0.92);
    v.set(input(), true); v.setMarks(marks); v.render();
    setShot(img);
    return () => { if (viewer.current) { Object.assign(viewer.current, cam); viewer.current.render(); } };
  }, [cmpKey, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = hover ?? p.selected ?? null;
  const sb = shown ? p.blocks.find((b) => b.id === shown) : null;
  return (
    // Klicks wertet der Betrachter selbst aus (Klick ins Leere meldet onSelect(null)) – nicht an die Seite weiterreichen
    <div className="s3d" ref={host} onClick={(e) => e.stopPropagation()}
      onDragOver={(e) => { if (!p.onPlotDrag || !e.dataTransfer.types.includes('application/x-cc-building')) return; e.preventDefault(); const id = viewer.current?.pick(e.clientX, e.clientY)?.plot ?? null; e.dataTransfer.dropEffect = id ? 'move' : 'none'; p.onPlotDrag(id); }}
      onDragLeave={() => p.onPlotDrag?.(null)}
      onDrop={(e) => { const id = viewer.current?.pick(e.clientX, e.clientY)?.plot; if (!id || !p.onPlotDrop) return; e.preventDefault(); p.onPlotDrop(id); }}>
      <div className="s3d-labels" ref={labels}>
        {venues.filter((v) => p.selectedVenue === v.key || active.includes(v.key)).map((v) => (
          <div key={v.key} data-at={`venue:${v.key}`} className={`s3d-tag ${p.selectedVenue === v.key ? 'on' : ''} ${v.level || v.kind === 'tickets' ? '' : 'free'}`} style={{ display: 'none' }}>
            {v.name}{v.kind === 'tickets' ? '' : v.level ? ` · ${v.level}/${v.max}` : ' · frei'}
          </div>
        ))}
        {sb && <div key="blk" data-at={sb.id} className="s3d-tag strong" style={{ display: 'none' }}>{p.linkName ? p.linkName(sb.id) : `${BLOCK_NAME[sb.id]} · ${blockCapacity(sb).toLocaleString('de-DE')}`}</div>}
      </div>
      {shot && p.compare && <CompareSlider shot={shot} />}
      {state !== 'ready' && <div className={`s3d-note${state === 'loading' ? ' loading' : ''}`}>{state === 'loading' ? '3D-Ansicht wird geladen …' : 'Die 3D-Ansicht lässt sich auf diesem Gerät nicht starten.'}</div>}
    </div>
  );
}

type Box = { l: number; t: number; r: number; b: number };
/** Leisten und Fenster der Seite, die eine Beschriftung im Modell nicht verdecken darf (Regel Pascal: nichts überlappt). */
function obstacles(layer: HTMLElement): Box[] {
  const page = layer.closest('.sv-wrap');
  if (!page) return [];
  const o = (page as HTMLElement).getBoundingClientRect(), k = o.width / Math.max(1, (page as HTMLElement).offsetWidth);
  return Array.from(page.querySelectorAll<HTMLElement>('.sv-kpis, .sv-bar, .spl, .sv-pop, .sv-final')).map((e) => {
    const r = e.getBoundingClientRect();
    return { l: (r.left - o.left) / k, t: (r.top - o.top) / k, r: (r.right - o.left) / k, b: (r.bottom - o.top) / k };
  });
}
/** Ankerpunkt (Mitte unten) einer Beschriftung so verschieben, dass sie neben statt unter einer Leiste liegt. */
function clearOf(x: number, y: number, w: number, h: number, obs: Box[]): { x: number; y: number } {
  const pad = 6;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const o of obs) {
      const l = x - w / 2, r = x + w / 2, t = y - h, b = y;
      if (r <= o.l || l >= o.r || b <= o.t || t >= o.b) continue;
      // kleinster Weg hinaus: nach unten, oben, rechts oder links
      const ways = [{ x, y: o.b + h + pad }, { x, y: o.t - pad }, { x: o.r + w / 2 + pad, y }, { x: o.l - w / 2 - pad, y }];
      const best = ways.sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0];
      x = best.x; y = best.y; moved = true;
    }
    if (!moved) break;
  }
  return { x, y };
}
