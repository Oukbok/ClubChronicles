// =============================================================================
// STADION IN 3D. Zeigt die Blöcke des Spiels und das Umfeld als drehbares Modell
// (linke Maustaste dreht, Mausrad zoomt) und meldet Klicks auf Blöcke und Plätze.
// Hervorgehoben werden Auswahl, ganze Tribüne, geplante Blöcke und Blöcke im Bau.
// three.js und die Szene (src/stadium3d/) werden erst hier nachgeladen.
// Beschriftungen liegen als HTML über dem Canvas und folgen der Kamera.
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import { BLOCK_NAME, blockCapacity } from '../../../engine/stadiumBlocks';
import type { BlockId, StadiumBlock } from '../../../types';
import type { Marks, StadiumViewer } from '../../../stadium3d/viewer';
import type { Venue } from './venues';
import { blockStyle, styleKey } from '../../../engine/stadiumStyles';
import type { BlockSite } from '../../../engine/stadiumSites';
import type { CrowdInput } from '../../../stadium3d/crowd';
import type { StadiumInput } from '../../../stadium3d/build';
import type { PlotView } from '../../../stadium3d/neighbourhood';
import type { EquipmentInput } from '../../../stadium3d/equipment';
import type { SceneConditions } from '../../../weather3d/conditions';
import type { CeremonyInput, CeremonyPhase } from '../../../stadium3d/ceremony';

interface Pt { clientX: number; clientY: number }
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
  /** Fans und Choreos in der Kurve (nur mit `crowd`, stadium3d/fans.ts); `goal` hochzählen löst den Torjubel aus. */
  fans?: StadiumInput['fans']; goal?: number;
  /** Finaltag (stadium3d/ceremony.ts): Podest mit Pokal am Tunnel; `play` startet Einlaufen oder Siegerehrung (n hochzählen). */
  ceremony?: CeremonyInput | null; play?: { phase: CeremonyPhase; n: number } | null;
  /** Baustellen des laufenden Umbaus (engine/stadiumSites.ts). */
  sites?: Partial<Record<BlockId, BlockSite>>;
  venues?: Venue[]; venueActive?: (v: Venue) => boolean; selectedVenue?: string | null;
  /** Grundstücke der Nachbarschaft anklickbar; gewähltes Grundstück; Klick meldet die ID. */
  plotsActive?: boolean; selectedPlot?: string | null; onPlot?: (id: string, at: Pt) => void;
  selected?: BlockId | null; group?: BlockId[]; ghost?: BlockId[]; building?: BlockId[]; blocksActive?: boolean;
  onSelect?: (id: BlockId | null, at?: Pt) => void;
  onVenue?: (v: Venue, at: Pt) => void;
  onHover?: (id: BlockId | null) => void;
}

export function Stadium3D(p: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const viewer = useRef<StadiumViewer | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hover, setHover] = useState<BlockId | null>(null);
  const props = useRef(p);
  props.current = p;
  const venues = p.venues ?? [];
  // Schlüssel der sichtbaren Form: neu bauen nur, wenn sich daran etwas ändert
  const key = JSON.stringify([p.blocks.map((b) => [b.id, b.tiers.map((t) => [t.seat, t.rows]), b.roof, b.lounges, b.vip]), p.primary, !!p.track, p.crowd ?? null, p.fans ?? null, p.land ?? null, (p.plots ?? []).map((x) => [x.id, x.kind, x.state, Math.round((x.progress ?? 0) * 10), x.sites ?? null]), Object.entries(p.sites ?? {}).map(([id, s]) => [id, s!.kind, Math.round(s!.progress * 20)]), p.blocks.map((b) => styleKey(blockStyle(b, { built: p.built }))), venues.map((v) => [v.key, v.level]), p.equipment]);
  const input = () => ({ blocks: props.current.blocks, primary: props.current.primary, track: props.current.track, crowd: props.current.crowd, fans: props.current.fans, land: props.current.land, plots: props.current.plots, sites: props.current.sites, styles: Object.fromEntries(props.current.blocks.map((b) => [b.id, styleKey(blockStyle(b, { built: props.current.built }))])), equipment: props.current.equipment, venues: (props.current.venues ?? []).map((v) => ({ key: v.key, level: v.level, max: v.max })) });
  const active = venues.filter((v) => (p.venueActive ? p.venueActive(v) : true)).map((v) => v.key);
  const marks: Marks = { selected: p.selected, group: p.group, ghost: p.ghost, building: p.building, venue: p.selectedVenue, blocksActive: p.blocksActive !== false, venuesActive: active, plot: p.selectedPlot ?? null, plotsActive: !!p.plotsActive };
  const marksKey = JSON.stringify(marks);

  useEffect(() => {
    let dead = false;
    let ro: ResizeObserver | null = null;
    import('../../../stadium3d/viewer').then(({ StadiumViewer }) => {
      if (dead || !canvas.current) return;
      const cv = canvas.current;
      const v = new StadiumViewer(cv, {
        year: props.current.year,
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
          for (const el of Array.from(labels.current?.children ?? []) as HTMLElement[]) {
            const q = pos[el.dataset.at ?? ''];
            el.style.display = q ? '' : 'none';
            if (q) el.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(q.y)}px) translate(-50%, -100%)`;
          }
        },
      });
      viewer.current = v;
      (cv as unknown as { stadium: StadiumViewer }).stadium = v; // für Tests: screenOf()
      v.resize();
      v.setConditions(props.current.weather ?? null);
      v.set(input());
      v.setCeremony(props.current.ceremony ?? null);
      v.setMarks(marks);
      ro = new ResizeObserver(() => v.resize());
      ro.observe(cv);
      setState('ready');
    }).catch(() => { if (!dead) setState('error'); });
    return () => { dead = true; ro?.disconnect(); viewer.current?.dispose(); viewer.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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

  const shown = hover ?? p.selected ?? null;
  const sb = shown ? p.blocks.find((b) => b.id === shown) : null;
  return (
    // Klicks wertet der Betrachter selbst aus (Klick ins Leere meldet onSelect(null)) – nicht an die Seite weiterreichen
    <div className="s3d" onClick={(e) => e.stopPropagation()}>
      <canvas ref={canvas} className="s3d-canvas" data-state={state} />
      <div className="s3d-labels" ref={labels}>
        {venues.filter((v) => p.selectedVenue === v.key || active.includes(v.key)).map((v) => (
          <div key={v.key} data-at={`venue:${v.key}`} className={`s3d-tag ${p.selectedVenue === v.key ? 'on' : ''} ${v.level || v.kind === 'tickets' ? '' : 'free'}`} style={{ display: 'none' }}>
            {v.name}{v.kind === 'tickets' ? '' : v.level ? ` · ${v.level}/${v.max}` : ' · frei'}
          </div>
        ))}
        {sb && <div key="blk" data-at={sb.id} className="s3d-tag strong" style={{ display: 'none' }}>{BLOCK_NAME[sb.id]} · {blockCapacity(sb).toLocaleString('de-DE')}</div>}
      </div>
      {state !== 'ready' && <div className="s3d-note">{state === 'loading' ? '3D-Ansicht wird geladen …' : 'Die 3D-Ansicht lässt sich auf diesem Gerät nicht starten.'}</div>}
    </div>
  );
}
