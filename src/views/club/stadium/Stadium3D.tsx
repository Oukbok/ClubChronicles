// =============================================================================
// STADION IN 3D. Zeigt die Blöcke des Spiels und das Umfeld als drehbares Modell
// (linke Maustaste dreht, Mausrad zoomt) und meldet Klicks auf Blöcke und Plätze.
// Hervorgehoben werden Auswahl, ganze Tribüne, geplante Blöcke und Blöcke im Bau.
// three.js und die Szene (src/stadium3d/) werden erst hier nachgeladen.
// Beschriftungen liegen als HTML über dem Canvas und folgen der Kamera.
// Die Ansicht bleibt beim Verlassen der Seite erhalten (mit Grafikkarte): wer
// zurückkommt, sieht sofort das fertige Stadion. Vorbereitet wird sie unsichtbar
// im Leerlauf (StadiumPreload.tsx), damit das Öffnen der Seite nie ruckelt.
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import { BLOCK_NAME, blockCapacity } from '../../../engine/stadiumBlocks';
import type { BlockId, StadiumBlock } from '../../../types';
import type { Marks, StadiumViewer, Target } from '../../../stadium3d/viewer';
import type { Venue } from './venues';
import { CompareSlider } from './CompareSlider';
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
  plotsActive?: boolean; selectedPlot?: string | null; onPlot?: (id: string, at: Pt) => void;
  /** Kaufbare Grundstücke (gelber Rahmen im Modell). */
  plotsBuyable?: string[];
  selected?: BlockId | null; group?: BlockId[]; ghost?: BlockId[]; building?: BlockId[]; blocksActive?: boolean;
  /** Planer: Blöcke einer Tribüne leuchten beim Überfahren gemeinsam, die Beschriftung nennt die Tribüne (`linkName`). */
  link?: BlockId[][]; linkName?: (id: BlockId) => string;
  /** Vorher/Nachher (CompareSlider.tsx): Stadion heute; die Kamera springt auf das ganze Stadion, rechts vom Schieber das Standbild. */
  compare?: StadiumBlock[] | null;
  onSelect?: (id: BlockId | null, at?: Pt) => void;
  onVenue?: (v: Venue, at: Pt) => void;
  onHover?: (id: BlockId | null) => void;
  /** Unsichtbar vorbereiten (StadiumPreload.tsx): nach dem ersten Bild auch `alt` vorbauen, dann `onPrepared`. */
  prepare?: { alt?: Partial<StadiumInput> | null; altWeather?: SceneConditions | null; onPrepared: () => void };
}

/** Die eine erhaltene Ansicht (Canvas samt Betrachter) zwischen zwei Besuchen der Seite. */
let kept: { cv: HTMLCanvasElement; v: StadiumViewer; key: string; year: number; q: string } | null = null;
const qualityPref = () => { try { return localStorage.getItem('fm_stadium_quality') ?? ''; } catch { return ''; } };
/** Erhaltene Ansicht freigeben (anderer Spielstand, Grafikstufe geändert). */
export function dropKeptStadium() { kept?.v.dispose(); kept = null; }
/** Ansicht schon vorbereitet und aktuell? (StadiumPreload.tsx entscheidet damit, ob es etwas zu tun gibt.) */
export function keptStadiumYear(): number | null { return kept ? kept.year : null; }

export function Stadium3D(p: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const shownKey = useRef('');
  const labels = useRef<HTMLDivElement>(null);
  const viewer = useRef<StadiumViewer | null>(null);
  const shownOnce = useRef(false);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hover, setHover] = useState<BlockId | null>(null);
  const props = useRef(p);
  props.current = p;
  const venues = p.venues ?? [];
  // Schlüssel der sichtbaren Form: neu bauen nur, wenn sich daran etwas ändert
  const key = JSON.stringify([p.blocks.map((b) => [b.id, b.tiers.map((t) => [t.seat, t.rows]), b.roof, b.lounges, b.vip]), p.primary, !!p.track, p.crowd ?? null, p.fans ?? null, p.land ?? null, (p.plots ?? []).map((x) => [x.id, x.kind, x.state, Math.round((x.progress ?? 0) * 10), x.sites ?? null]), Object.entries(p.sites ?? {}).map(([id, s]) => [id, s!.kind, Math.round(s!.progress * 20)]), p.blocks.map((b) => styleKey(blockStyle(b, { built: p.built }))), venues.map((v) => [v.key, v.level]), p.equipment, p.geo ?? null, p.date ?? null]);
  const input = () => ({ blocks: props.current.blocks, primary: props.current.primary, track: props.current.track, crowd: props.current.crowd, fans: props.current.fans, land: props.current.land, plots: props.current.plots, sites: props.current.sites, styles: Object.fromEntries(props.current.blocks.map((b) => [b.id, styleKey(blockStyle(b, { built: props.current.built }))])), equipment: props.current.equipment, venues: (props.current.venues ?? []).map((v) => ({ key: v.key, level: v.level, max: v.max })), geo: props.current.geo, date: props.current.date });
  const active = venues.filter((v) => (p.venueActive ? p.venueActive(v) : true)).map((v) => v.key);
  const marks: Marks = { link: p.link, selected: p.selected, group: p.group, ghost: p.ghost, building: p.building, venue: p.selectedVenue, blocksActive: p.blocksActive !== false, venuesActive: active, plot: p.selectedPlot ?? null, plotsActive: !!p.plotsActive, plotsBuyable: p.plotsBuyable };
  const marksKey = JSON.stringify(marks);

  useEffect(() => {
    let dead = false;
    let ro: ResizeObserver | null = null;
    const handlers = {
      // „bereit“ erst mit dem ersten Bild (bis dahin übersetzt der Betrachter die Shader im Hintergrund, der Ladehinweis bleibt)
      onFrame: () => { if (!shownOnce.current) { shownOnce.current = true; setState('ready'); } },
      onPick: (t: Target | null, at: Pt) => {
        const c = props.current;
        if (t?.block) c.onSelect?.(t.block, at);
        else if (t?.venue) { const ven = (c.venues ?? []).find((x) => x.key === t.venue); if (ven) c.onVenue?.(ven, at); }
        else if (t?.plot) c.onPlot?.(t.plot, at);
        else c.onSelect?.(null);
      },
      onHover: (t: Target | null) => { setHover(t?.block ?? null); props.current.onHover?.(t?.block ?? null); },
      // Beschriftungen direkt verschieben (kein Neuzeichnen von React je Bild)
      onLabels: (pos: Record<string, { x: number; y: number } | null>) => {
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
    const attach = (cv: HTMLCanvasElement, v: StadiumViewer, lastKey: string) => {
      root.current!.insertBefore(cv, root.current!.firstChild);
      canvas.current = cv; viewer.current = v; shownKey.current = lastKey;
      (cv as unknown as { stadium: StadiumViewer }).stadium = v; // für Tests: screenOf()
      v.setHandlers(handlers);
      v.resume();
      v.resize();
      v.setConditions(props.current.weather ?? null);
      v.setMarks(marks);
      const build = () => { if (dead) return; if (shownKey.current !== key) { v.set(input()); shownKey.current = key; } v.setCeremony(props.current.ceremony ?? null); };
      // beim unsichtbaren Vorbereiten den Aufbau in eine eigene Aufgabe legen: zwei kurze statt einer langen Pause
      if (props.current.prepare && !lastKey) setTimeout(build, 80); else build();
      ro = new ResizeObserver(() => v.resize());
      ro.observe(cv);
    };
    // erhaltene Ansicht übernehmen, wenn sie zu diesem Spielstand passt
    const k = kept; kept = null;
    if (k && k.year === props.current.year && k.q === qualityPref()) attach(k.cv, k.v, k.key);
    else {
      k?.v.dispose();
      // Fertige Modelle (Zuschauer, Requisiten) vor dem ersten Aufbau laden, höchstens 2,5 s: sonst baut der Betrachter das
      // Stadion zweimal auf, sobald sie da sind (Ruckeln beim Erscheinen, Pascal 15.12.2026)
      const models = import('../../../stadium3d/props').then(({ loadModels }) => Promise.race([loadModels(), new Promise((r) => setTimeout(r, 2500))])).catch(() => undefined);
      Promise.all([import('../../../stadium3d/viewer'), models]).then(([{ StadiumViewer }]) => {
        if (dead || !root.current) return;
        const cv = document.createElement('canvas');
        cv.className = 's3d-canvas';
        root.current.insertBefore(cv, root.current.firstChild);
        attach(cv, new StadiumViewer(cv, { year: props.current.year, ...handlers }), '');
      }).catch(() => { if (!dead) setState('error'); });
    }
    return () => {
      dead = true; ro?.disconnect();
      const v = viewer.current, cv = canvas.current;
      viewer.current = null; canvas.current = null;
      if (!v || !cv) return;
      // mit Grafikkarte erhalten (Rückkehr ohne Neuaufbau), sonst freigeben
      if (v.high && !kept) { v.pause(); cv.remove(); kept = { cv, v, key: shownKey.current, year: props.current.year, q: qualityPref() }; }
      else { v.dispose(); cv.remove(); }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Zustand am Canvas für Tests (data-state)
  useEffect(() => { if (canvas.current) canvas.current.dataset.state = state; }, [state]);
  // Unsichtbar vorbereiten: nach dem ersten Bild und dem Zuschauer-Atlas die andere Ansicht (Spieltag an/aus) vorbauen
  useEffect(() => {
    if (!p.prepare || state !== 'ready') return;
    let stop = false; const t0 = performance.now();
    const idle = (f: () => void) => { const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 50); };
    const tick = () => {
      if (stop) return;
      const v = viewer.current;
      if (!v) return;
      // auf den Zuschauer-Atlas warten (höchstens 20 s), sonst bäckt das Vorbauen ihn in einem Rutsch
      if (!v.bakeDone && performance.now() - t0 < 20000) { setTimeout(tick, 250); return; }
      // andere Ansicht einmal ganz zeigen (unsichtbar): Modell bauen, Shader mit ihrem Licht übersetzen, Bilder und
      // Geometrien hochladen – danach zurück. Beide Modelle bleiben vorgebaut, der Wechsel kostet dann kaum noch etwas.
      const settled = (then: () => void) => { const w = () => { if (stop) return; const x = viewer.current; if (!x || x.busy) setTimeout(w, 200); else idle(then); }; w(); };
      idle(() => {
        const alt = props.current.prepare?.alt, x = viewer.current;
        if (stop || !x) return;
        if (!alt) { props.current.prepare?.onPrepared(); return; }
        x.setConditions(props.current.prepare?.altWeather ?? null); x.set({ ...input(), ...alt });
        settled(() => {
          const y = viewer.current; if (!y) return;
          y.setConditions(props.current.weather ?? null); y.set(input());
          settled(() => props.current.prepare?.onPrepared());
        });
      });
    };
    tick();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, !!p.prepare]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (viewer.current && shownKey.current !== key) { viewer.current.set(input()); shownKey.current = key; } }, [key]);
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
    v.set({ ...input(), blocks: p.compare });
    const img = v.still('image/jpeg', 0.92);
    v.set(input()); v.setMarks(marks); v.render();
    setShot(img);
    return () => { if (viewer.current) { Object.assign(viewer.current, cam); viewer.current.render(); } };
  }, [cmpKey, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = hover ?? p.selected ?? null;
  const sb = shown ? p.blocks.find((b) => b.id === shown) : null;
  return (
    // Klicks wertet der Betrachter selbst aus (Klick ins Leere meldet onSelect(null)) – nicht an die Seite weiterreichen
    <div className="s3d" ref={root} onClick={(e) => e.stopPropagation()}>
      <div className="s3d-labels" ref={labels}>
        {venues.filter((v) => p.selectedVenue === v.key || active.includes(v.key)).map((v) => (
          <div key={v.key} data-at={`venue:${v.key}`} className={`s3d-tag ${p.selectedVenue === v.key ? 'on' : ''} ${v.level || v.kind === 'tickets' ? '' : 'free'}`} style={{ display: 'none' }}>
            {v.name}{v.kind === 'tickets' ? '' : v.level ? ` · ${v.level}/${v.max}` : ' · frei'}
          </div>
        ))}
        {sb && <div key="blk" data-at={sb.id} className="s3d-tag strong" style={{ display: 'none' }}>{p.linkName ? p.linkName(sb.id) : `${BLOCK_NAME[sb.id]} · ${blockCapacity(sb).toLocaleString('de-DE')}`}</div>}
      </div>
      {shot && p.compare && <CompareSlider shot={shot} />}
      {state !== 'ready' && <div className="s3d-note">{state === 'loading' ? '3D-Ansicht wird geladen …' : 'Die 3D-Ansicht lässt sich auf diesem Gerät nicht starten.'}</div>}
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
