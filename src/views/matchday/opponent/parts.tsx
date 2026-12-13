// =============================================================================
// Bausteine der Gegner-Seite (Wahl Pascal 13.12.2026, opponent-page-mockups/03 „Foto-Kopf“):
// Stadionbild über die ganze Breite mit Wappen und Kennzahlen, Kräftevergleich als
// Balken, Grundordnung auf einem liegenden Feld (gleiches Grün und gleiche Marker wie
// die eigene Taktik, components/tactics/ShapePitch.tsx), gefährlichste Spieler mit Gesicht.
// CSS `.opx-*` in 28-opponent.css, Marker-Klassen `.shp-*` aus 28-tactic-wizard.css.
// =============================================================================
import type { ReactNode } from 'react';
import type { Club, Player, Position } from '../../../types';
import { ovSpan } from '../../../game/knowledge';
import { EstValue } from '../../../components/EstValue';
import type { Game } from '../../../game/state';
import type { NextOpp, UnitRow } from '../../../game/opponentView';
import { oppName } from '../../../game/opponentView';
import ClubCrest from '../../../components/ClubCrest';
import { ClubLink } from '../../../components/club/ClubLink';
import FaceThumb from '../../../components/FaceThumb';
import PosBadge from '../../../components/PosBadge';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { posGroupKey } from '../../../ui/positionBadges';
import { fmtDateShort } from '../../../ui/format';
import { PhotoFigure } from '../../../ui/photo/PhotoKit';

const FORM_DE = { W: 'S', D: 'U', L: 'N' } as const;
const FORM_TIP = { W: 'Sieg', D: 'Unentschieden', L: 'Niederlage' } as const;

/** Letzte Spiele als Kästchen S/U/N (älteste zuerst). */
export function FormBoxes({ form }: { form: ('W' | 'D' | 'L')[] }) {
  if (!form.length) return <span className="opx-form-none">Noch keine Spiele</span>;
  return <span className="opx-form">{form.map((x, i) => <i key={i} className={x} title={FORM_TIP[x]}>{FORM_DE[x]}</i>)}</span>;
}

/** Kopf über die ganze Breite: Stadionbild, Heim · VS · Gast, Termin, rechts Kennzahlen des Gegners. */
export function OppStage({ g, nx, photo, venue, figs, form }: {
  g: Game; nx: NextOpp | null; photo: string | null; venue: string;
  figs: { label: string; value: ReactNode; sub?: ReactNode }[]; form?: ('W' | 'D' | 'L')[];
}) {
  const bg = photo ? { backgroundImage: `url(${photo})` } : undefined;
  if (!nx) {
    return (
      <div className={`pk-stage pk-bottom opx-stage ${photo ? '' : 'pk-none'}`} style={bg}>
        <div className="pk-stage-in"><span className="pk-cap">Nächstes Spiel</span><span className="pk-title">Kein weiteres Pflichtspiel angesetzt</span></div>
      </div>
    );
  }
  const me = g.managedClubId;
  const home = nx.home ? me : nx.opp, away = nx.home ? nx.opp : me;
  const team = (id: string) => (
    <ClubLink id={id} block className="opx-st-team">
      {g.clubs[id] ? <ClubCrest club={g.clubs[id]} size={120} /> : <span className="dvs-nocrest" />}
      <b>{oppName(g, id)}</b>
    </ClubLink>
  );
  return (
    <div className={`pk-stage pk-bottom opx-stage ${photo ? '' : 'pk-none'}`} style={bg}>
      <div className="pk-stage-in opx-st-in">
        <div className="opx-st-l">
          <span className="pk-cap">Nächstes Spiel · {nx.comp}</span>
          <div className="opx-st-vs">{team(home)}<span className="opx-st-x">VS</span>{team(away)}</div>
          <div className="opx-st-meta">
            <span>{fmtDateShort(nx.date).dmy}</span>
            {venue && <span translate="no">{venue}</span>}
            <span>{nx.home ? 'Heimspiel' : 'Auswärts'}</span>
          </div>
        </div>
        <div className="opx-st-r">
          {figs.length > 0 && <div className="pk-figs">{figs.map((f, i) => <PhotoFigure key={i} label={f.label} value={f.value} sub={f.sub} />)}</div>}
          {form && <div className="opx-st-form"><span className="pk-cap">Form</span><FormBoxes form={form} /></div>}
        </div>
      </div>
    </div>
  );
}

/** Kräftevergleich je Mannschaftsteil: links dein Team (grau), rechts der Gegner (Navy), Mitte der Abstand. */
export function UnitBars({ units, me, opp }: { units: UnitRow[]; me: string; opp: string }) {
  const w = (v: number) => `${Math.max(0, Math.min(100, ((v - 40) / 60) * 100))}%`;
  return (
    <div className="opx-units">
      <div className="opx-units-h"><span translate="no">{me}</span><span translate="no">{opp}</span></div>
      {units.map((u) => {
        const d = u.us - u.them;
        return (
          <div key={u.key} className="opx-unit">
            <b className="us">{u.us || '–'}</b>
            <span className="opx-ubar l"><i style={{ width: w(u.us) }} /></span>
            <span className="opx-unit-lab">{u.label}<small>{d > 0 ? `+${d} für dich` : d < 0 ? `${d} für dich` : 'gleich stark'}</small></span>
            <span className="opx-ubar r"><i style={{ width: w(u.them) }} /></span>
            <b>{u.them || '–'}</b>
          </div>
        );
      })}
    </div>
  );
}

export interface PitchDot { id: string; x: number; y: number; pos: Position; name: string; hl?: boolean }

/** Grundordnung auf einem liegenden Feld (eigenes Tor des Gegners links, Angriff nach rechts).
 *  Slot-Lagen wie in data/formations (x 0–100 von links nach rechts, y 0–100 vom gegnerischen Tor zum eigenen). */
export function OppPitch({ dots }: { dots: PitchDot[] }) {
  const W = 105, H = 68, PAD = 2.2;
  const X = (v: number) => PAD + (v / 100) * (W - 2 * PAD), Y = (v: number) => PAD + (v / 100) * (H - 2 * PAD);
  const L = { className: 'shp-line', fill: 'none' } as const;
  const r = 2.7;
  return (
    <svg className="shp big opx-pitch" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Grundordnung">
      <rect width={W} height={H} rx="1.5" className="shp-grass-b" />
      {Array.from({ length: 10 }, (_, i) => (i % 2 ? <rect key={i} x={PAD + (i * (W - 2 * PAD)) / 10} y={PAD} width={(W - 2 * PAD) / 10} height={H - 2 * PAD} className="shp-grass-a" /> : null))}
      <rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} {...L} />
      <line x1={W / 2} y1={PAD} x2={W / 2} y2={H - PAD} {...L} />
      <circle cx={W / 2} cy={H / 2} r={8.5} {...L} />
      <rect x={PAD} y={Y(21)} width={16} height={Y(79) - Y(21)} {...L} /><rect x={PAD} y={Y(37)} width={5.5} height={Y(63) - Y(37)} {...L} />
      <rect x={W - PAD - 16} y={Y(21)} width={16} height={Y(79) - Y(21)} {...L} /><rect x={W - PAD - 5.5} y={Y(37)} width={5.5} height={Y(63) - Y(37)} {...L} />
      {dots.map((d) => {
        const cx = X(100 - d.y), cy = Y(d.x);
        return (
          <g key={d.id} className={`shp-dot with g-${posGroupKey(d.pos) ?? 'mid'}${d.hl ? ' sel' : ''}`}>
            {d.hl && <circle cx={cx} cy={cy} r={r + 1.05} className="shp-halo" />}
            <circle cx={cx} cy={cy} r={r} className="shp-disc" />
            <text x={cx} y={cy + 0.08} className="shp-pos">{d.pos}</text>
            <text x={cx} y={cy + r + 1.2} className="shp-name" data-i18n="off">{d.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Karte eines gefährlichen Spielers: Gesicht, Position, Name, Stärke, Saisonwerte. */
export function DangerFace({ club, p, hurt }: { club: Club; p: Player; hurt?: string }) {
  const s = p.seasonStats;
  const goals = s?.goals ?? 0, assists = s?.assists ?? 0;
  return (
    <div className="opx-dface" data-pid={p.id}>
      <span className="opx-dface-img"><FaceThumb p={p} club={club} size={152} /></span>
      <PosBadge p={p} single />
      <PlayerLink id={p.id}><b className="opx-dface-n" translate="no">{p.fullName}</b></PlayerLink>
      <span className="opx-dface-v"><EstValue s={ovSpan(p)} color={false} /></span>
      <span className="opx-dface-s">{(s?.appearances ?? 0) > 0
        ? <>{p.age} J. · {goals} {goals === 1 ? 'Tor' : 'Tore'} · {assists} {assists === 1 ? 'Vorlage' : 'Vorlagen'}</>
        : <>{p.age} J.</>}</span>
      {hurt && <span className="opx-hurt">{hurt.startsWith('gesperrt') ? 'Gesperrt' : 'Verletzt'}</span>}
    </div>
  );
}
