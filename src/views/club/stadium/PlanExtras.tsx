// =============================================================================
// AUSSTATTUNG im Planungsmodus (Wunsch Pascal: ordentliche Kategorien mit schönen
// Auswahl-Kacheln statt kleiner Knöpfe). Vier Karten untereinander:
//   Anzeigen     – drei Typen nebeneinander (Anzeigetafel, Videowand, über dem Spielfeld): im Typ tauscht die Wahl,
//                  verschiedene Typen kombinierst du (Wunsch Pascal 15.12.2026); Orte im Stadionplan anklicken (bis 2 je Typ),
//   Banden       – Kacheln je Bandenart mit Werbefaktor,
//   Laufbahn     – zwei Kacheln mit/ohne.
// Jede Wahl landet im Entwurf; gebaut wird mit „Bauen“. Regeln/Kosten:
// engine/stadiumExtras.ts. CSS `.spx-*` in 28-stadium.css.
// =============================================================================
import type { ReactNode } from 'react';
import {
  ADS_KINDS, MAX_SPOTS, SPOT_NAME, TRACK_ADD_COST, TRACK_REMOVE_COST, adsKindsFor, boardDef, boardGroup, boardKindsFor, boardNeeds, boardsOf, usesSpots, withBoards,
  type AdsKind, type BoardGroup, type BoardKind, type BoardSpot, type StadiumExtras,
} from '../../../engine/stadiumExtras';
import { nominalCost } from '../../../game/stadiumGame';
import type { StadiumBlock, StandId } from '../../../types';
import Icon from '../../../components/Icon';
import { fmtDM } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { Photo } from './PlanArt';
import { pitchLines, stadiumRing } from './stadiumRing';

const span = (from: number, until?: number) => (until ? `${from || 'bis'}${from ? '–' : ' '}${until}` : from ? `ab ${from}` : 'immer');

/** Kleine Bilder je Auswahl (nur Linien in currentColor + Akzent über CSS). */
const BOARD_ART: Record<BoardKind | 'none', ReactNode> = {
  none: <><rect x="6" y="8" width="36" height="18" rx="2" className="ln dash" /></>,
  hand: <><rect x="6" y="6" width="36" height="20" rx="2" className="ln" /><rect x="10" y="10" width="7" height="12" className="fl" /><rect x="19" y="10" width="7" height="12" className="fl" /><rect x="31" y="10" width="7" height="12" className="fl" /><line x1="24" y1="26" x2="24" y2="31" className="ln" /></>,
  elektro: <><rect x="6" y="6" width="36" height="20" rx="2" className="ln" />{[0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5, 6].map((c) => <circle key={`${r}${c}`} cx={11 + c * 4.3} cy={11 + r * 5} r="1.3" className="ac" />))}<line x1="24" y1="26" x2="24" y2="31" className="ln" /></>,
  video: <><rect x="4" y="5" width="40" height="22" rx="2" className="ln" /><path d="M8 23 L18 14 L25 19 L31 12 L40 23 Z" className="fl" /><line x1="24" y1="27" x2="24" y2="31" className="ln" /></>,
  led: <><rect x="4" y="5" width="40" height="22" rx="2" className="fl2" /><path d="M8 23 L18 14 L25 19 L31 12 L40 23 Z" className="ac" /><circle cx="36" cy="10" r="2.5" className="ac" /></>,
  ring: <><rect x="4" y="5" width="40" height="24" rx="10" className="fl2" /><rect x="9" y="10" width="30" height="14" rx="5" className="pitch" /><rect x="6.5" y="7.5" width="35" height="19" rx="8" className="ln" /></>,
  halo: <><rect x="4" y="5" width="40" height="24" rx="10" className="ln" /><rect x="13" y="11" width="22" height="12" rx="3" className="fl2" /><rect x="16" y="13.5" width="16" height="7" rx="1.5" className="pitch" /></>,
  ledcube: <><rect x="3" y="20" width="13" height="9" rx="1" className="fl2" /><rect x="32" y="20" width="13" height="9" rx="1" className="fl2" /><path d="M24 3 L33 7 L33 16 L24 20 L15 16 L15 7 Z" className="ln" /><path d="M15 7 L24 11 L33 7 M24 11 L24 20" className="ln" /><path d="M17 9.5 L22.5 12 L22.5 17.5 L17 15 Z" className="ac" /></>,
  modcube: <><path d="M24 5 L42 10 L42 20 L24 25 L6 20 L6 10 Z" className="ln" /><path d="M6 10 L24 15 L42 10 M24 15 L24 25" className="ln" /><path d="M8 12.5 L22 16.5 L22 22.5 L8 18.5 Z" className="ac" /><path d="M26 16.5 L40 12.5 L40 18.5 L26 22.5 Z" className="fl" /><path d="M10 23 L24 27 L38 23 L38 26 L24 30 L10 26 Z" className="fl2" /></>,
  cube: <><path d="M24 4 L38 10 L38 24 L24 30 L10 24 L10 10 Z" className="ln" /><path d="M10 10 L24 16 L38 10 M24 16 L24 30" className="ln" /><path d="M12 13 L22 17.5 L22 26 L12 21.5 Z" className="ac" /><path d="M26 17.5 L36 13 L36 21.5 L26 26 Z" className="fl" /></>,
};
const ADS_ART: Record<AdsKind, ReactNode> = {
  holz: <><rect x="4" y="12" width="40" height="10" className="ln" />{[12, 20, 28, 36].map((x) => <line key={x} x1={x} y1="12" x2={x} y2="22" className="ln" />)}<line x1="6" y1="17" x2="42" y2="17" className="ln dash" /></>,
  druck: <><rect x="4" y="12" width="40" height="10" rx="1" className="ln" /><rect x="8" y="14.5" width="14" height="5" className="fl" /><rect x="26" y="14.5" width="14" height="5" className="ac" /></>,
  prisma: <>{[4, 15, 26, 37].map((x, i) => <path key={x} d={`M${x} 22 L${x + 3.5} 12 L${x + 7} 22 Z`} className={i % 2 ? 'ac' : 'fl'} />)}<line x1="3" y1="22" x2="45" y2="22" className="ln" /></>,
  led: <><rect x="4" y="12" width="40" height="10" rx="1" className="fl2" /><rect x="8" y="14.5" width="32" height="5" className="ac" /><line x1="4" y1="26" x2="44" y2="26" className="ln dash" /></>,
};
const TRACK_ART = (on: boolean) => (
  <>{on && <rect x="3" y="4" width="42" height="26" rx="11" className="fl" />}<rect x={on ? 10 : 6} y={on ? 9 : 6} width={on ? 28 : 36} height={on ? 16 : 22} className="pitch" /><line x1="24" y1={on ? 9 : 6} x2="24" y2={on ? 25 : 28} className="ln" />{on && <rect x="3" y="4" width="42" height="26" rx="11" className="ln" />}</>
);

/** Bild aus dem 3D-Modell je Wahl (Wunsch Pascal 17.12.2026, `node tests/planner-previews.mjs board,ads,track`):
 *  je Gruppe gleiches Stadion und fester Blick, nur die Ausstattung wechselt. Fehlt die Datei, bleibt die Zeichnung. */
function Tile({ on, disabled, title, art, photo, name, sub, note, onClick }: { on: boolean; disabled?: boolean; title?: string; art: ReactNode; photo?: string; name: string; sub: string; note?: string; onClick: () => void }) {
  const svg = <svg viewBox="0 0 48 34" className="spx-art" aria-hidden="true">{art}</svg>;
  return (
    <button className={`spx-tile ${on ? 'on' : ''}`} disabled={disabled} title={title} aria-pressed={on} onClick={onClick}>
      {on && <span className="spx-check"><Icon name="check" size={12} /></span>}
      {photo ? <span className="spx-pic"><Photo file={photo}>{svg}</Photo></span> : svg}
      <b>{name}</b>
      <small>{sub}</small>
      {note && <em>{note}</em>}
    </button>
  );
}

/** Standort-Plan: das Stadion als Ring von oben (stadiumRing.ts, wie die Tribünenauswahl), Norden links. Die Orte hinter den
 *  Toren und in den Kurven sind die Tribünen selbst zum Anklicken; gewählt = Navy gefüllt, belegt = blass. */
const RING = stadiumRing(4, 4, 296, 146, 30, 46);
const SPOT_STAND: Partial<Record<BoardSpot, StandId>> = { north: 'tor1', south: 'tor2', nw: 'ecke1', ne: 'ecke2', se: 'ecke3', sw: 'ecke4' };
const SPOT_SHORT: Record<BoardSpot, string> = { north: 'N', south: 'S', nw: 'NW', ne: 'NO', sw: 'SW', se: 'SO', center: '' };
function SpotMap({ chosen, taken, onToggle }: { chosen: BoardSpot[]; taken: BoardSpot[]; onToggle: (s: BoardSpot) => void }) {
  const spots: BoardSpot[] = ['north', 'south', 'nw', 'ne', 'sw', 'se'];
  return (
    <svg viewBox="0 0 300 150" className="spx-map" role="group" aria-label="Standort der Anzeigetafel">
      <path d={RING.seg.haupt} className="stand" /><path d={RING.seg.gegen} className="stand" />
      <rect x={RING.pitch.x} y={RING.pitch.y} width={RING.pitch.w} height={RING.pitch.h} rx="2" className="pitch" />
      <path d={pitchLines(RING.pitch)} className="line" />
      <circle cx={RING.pitch.x + RING.pitch.w / 2} cy={RING.pitch.y + RING.pitch.h / 2} r={RING.pitch.h * 0.15} className="line" />
      <text x={RING.mid.haupt[0]} y={RING.mid.haupt[1] + 3.5} className="cap">Haupttribüne</text>
      <text x={RING.mid.gegen[0]} y={RING.mid.gegen[1] + 3.5} className="cap">Gegengerade</text>
      {spots.map((s) => {
        const id = SPOT_STAND[s]!, on = chosen.includes(s), off = taken.includes(s);
        const [cx, cy] = RING.mid[id];
        if (off) return <g key={s} className="spot taken" aria-label={`${SPOT_NAME[s]}: belegt`} data-tip={`${SPOT_NAME[s]}: von einer anderen Anzeige belegt`}><path d={RING.seg[id]} /><text x={cx} y={cy + 4}>{SPOT_SHORT[s]}</text></g>;
        return (
          <g key={s} className={`spot ${on ? 'on' : ''}`} role="button" tabIndex={0} aria-pressed={on} aria-label={SPOT_NAME[s]} data-tip={SPOT_NAME[s]}
            onClick={() => onToggle(s)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(s); } }}>
            <path d={RING.seg[id]} />
            <text x={cx} y={cy + 4}>{SPOT_SHORT[s]}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Cat({ title, value, info, children }: { title: string; value: string; info?: ReactNode; children: ReactNode }) {
  return (
    <div className="spx-cat">
      <div className="spx-cat-h"><span>{title}{info}</span><b>{value}</b></div>
      {children}
    </div>
  );
}

/** `fresh` = Neubau: `cur` ist die mitgelieferte Ausstattung (im Baupreis enthalten), jede andere Wahl kostet den Aufpreis. */
export function PlanExtras({ x, cur, year, blocks, fresh, onChange }: {
  x: StadiumExtras; cur: StadiumExtras; year: number; blocks: StadiumBlock[]; fresh?: boolean; onChange: (x: StadiumExtras) => void;
}) {
  const sets = boardsOf(x), had = boardsOf(cur);
  const kinds = boardKindsFor(year, had.map((h) => h.kind));
  const ads = adsKindsFor(year, cur.ads);
  const price = (base: number) => fmtDM(nominalCost(base, year));
  const inGroup = (g: BoardGroup) => sets.find((t) => boardGroup(t.kind) === g);
  const takenBy = (g: BoardGroup) => sets.filter((t) => boardGroup(t.kind) !== g && usesSpots(t.kind)).flatMap((t) => t.spots);
  /** Wahl im Typ tauscht die Anzeige dieses Typs, die anderen Typen bleiben stehen. */
  const pick = (g: BoardGroup, k: BoardKind | 'none') => {
    const rest = sets.filter((t) => boardGroup(t.kind) !== g), old = inGroup(g);
    if (k === 'none') return onChange(withBoards(x, rest));
    const keep = old && usesSpots(old.kind) ? old.spots : [];
    const free = (['north', 'south', 'nw', 'ne', 'sw', 'se'] as BoardSpot[]).filter((sp) => !takenBy(g).includes(sp));
    onChange(withBoards(x, [...rest, { kind: k, spots: !usesSpots(k) ? (boardGroup(k) === 'mitte' && k !== 'halo' ? ['center'] : []) : keep.length ? keep : free.slice(0, 1) }]));
  };
  const toggleSpot = (g: BoardGroup, s: BoardSpot) => {
    const t = inGroup(g);
    if (!t || !usesSpots(t.kind)) return;
    const on = t.spots.includes(s);
    if (on && t.spots.length === 1) return;
    onChange(withBoards(x, sets.map((o) => (o === t ? { ...t, spots: on ? t.spots.filter((v) => v !== s) : [...t.spots, s].slice(-MAX_SPOTS) } : o))));
  };
  const GROUP_NAME: Record<BoardGroup, string> = { tafel: 'Anzeigetafel', wand: 'Videowand', mitte: 'Über dem Spielfeld' };
  const adsName = ADS_KINDS.find((a) => a.id === x.ads)!.name;
  const bestand = (same: boolean) => (same ? (fresh ? 'im Neubau enthalten' : 'Bestand') : undefined);
  return (
    <section className="bc-sec">
      <div className="bc-sec-h"><span>Ausstattung<InfoTip k="stadionAusstattung" /></span></div>
      <div className="spx">
        {(['tafel', 'wand', 'mitte'] as BoardGroup[]).map((g) => {
          const list = kinds.filter((k) => boardGroup(k.id) === g), t = inGroup(g);
          if (!list.length) return null;
          return (
            <Cat key={g} title={GROUP_NAME[g]} value={t ? boardDef(t.kind).name + (usesSpots(t.kind) ? ' · ' + t.spots.map((sp) => SPOT_NAME[sp]).join(' · ') : '') : 'Keine'}>
              <div className="spx-tiles">
                <Tile on={!t} art={BOARD_ART.none} photo={g === 'mitte' ? 'board-none' : 'board-none-wall'} name="Keine" sub={g === 'tafel' ? 'ohne Tafel' : g === 'wand' ? 'ohne Videowand' : 'nichts unter dem Dach'} note={bestand(!had.some((h) => boardGroup(h.kind) === g))} onClick={() => pick(g, 'none')} />
                {list.map((k) => {
                  const need = t?.kind === k.id ? '' : boardNeeds(k.id, blocks);
                  return <Tile key={k.id} on={t?.kind === k.id} disabled={!!need} title={need || k.text} art={BOARD_ART[k.id]} photo={`board-${k.id}`} name={k.name}
                    sub={`${span(k.from, k.until)} · ${price(k.cost)}${usesSpots(k.id) ? ' je Ort' : ''}`}
                    note={bestand(had.some((h) => h.kind === k.id)) ?? (need ? (k.id === 'ring' ? 'Ränge rundum nötig' : k.id === 'halo' ? 'gleich hohes volles Dach nötig' : 'volles Dach nötig') : undefined)} onClick={() => pick(g, k.id)} />;
                })}
              </div>
              {/* Gesperrte Anzeigen: Grund und was zu ändern ist, offen lesbar (Wunsch Pascal 15.12.2026) */}
              {[...new Set(list.filter((k) => t?.kind !== k.id).map((k) => boardNeeds(k.id, blocks)).filter(Boolean))].map((why) => <small key={why} className="spx-note spx-why">{why}</small>)}
              {t && usesSpots(t.kind) && (
                <div className="spx-where">
                  <SpotMap chosen={t.spots} taken={takenBy(g)} onToggle={(sp) => toggleSpot(g, sp)} />
                  <small className="spx-note">Klicke bis zu {MAX_SPOTS} Orte an. Zwei Tafeln sehen alle Ränge – voller Komfortwert; eine Tafel zählt drei Viertel.</small>
                </div>
              )}
            </Cat>
          );
        })}
        {new Set(kinds.map((k) => boardGroup(k.id))).size > 1 && <small className="spx-note">Die drei Typen kannst du kombinieren: Im selben Typ tauscht deine Wahl die Anzeige aus, ein anderer Typ kommt dazu. Für den Komfort zählt die beste Anzeige.</small>}

        <Cat title="Banden" value={adsName}>
          <div className="spx-tiles">
            {ads.map((a) => (
              <Tile key={a.id} on={x.ads === a.id} title={a.text} art={ADS_ART[a.id]} photo={`ads-${a.id}`} name={a.name}
                sub={`${span(a.from, a.until)} · ${price(a.cost)}`} note={bestand(cur.ads === a.id) ?? `Werbung ×${a.value.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`} onClick={() => onChange({ ...x, ads: a.id })} />
            ))}
          </div>
        </Cat>

        <Cat title="Laufbahn" value={x.track ? 'mit Laufbahn' : 'ohne Laufbahn'}>
          <div className="spx-tiles two">
            <Tile on={!x.track} art={TRACK_ART(false)} photo="track-0" name="Ohne Laufbahn" sub={cur.track ? `Rückbau ${price(TRACK_REMOVE_COST)}` : 'Fans nah am Feld'} note={bestand(!cur.track) ?? 'Stimmung +2'} onClick={() => onChange({ ...x, track: false })} />
            <Tile on={x.track} art={TRACK_ART(true)} photo="track-1" name="Mit Laufbahn" sub={cur.track ? 'Zuschauer weiter weg' : `Bau ${price(TRACK_ADD_COST)}`} note={bestand(cur.track) ?? 'Komfort und Stimmung −'} onClick={() => onChange({ ...x, track: true })} />
          </div>
        </Cat>
      </div>
    </section>
  );
}
