// Gemeinsame Bausteine des Vereinsprofils (Reiter in src/components/club/).
import { ClubMatchLine, ClubProfileData } from '../../game/clubProfile';
import type { SeasonPlacement } from '../../game/clubRecords';
import { Game } from '../../game/state';
import { Club, ClubCoach } from '../../types';
import { getFormation } from '../../data/formations';
import { fmtDateShort, fmtRep } from '../../ui/format';
import { DashBox, Empty, KV, Meter } from '../../ui/DashPage';
import { ClubLink } from './ClubLink';
import { NatFlag } from '../competition/CountryFlag';
import { coachRecordOf, recordText } from '../../game/coachRecord';
import { t, tr } from '../../i18n';
import { currentStint, ensureCareer, stintRecord } from '../../game/careerState';
import { headCoachRows } from '../../game/headCoaches';
import { smoothPath, type Pt } from '../../ui/smoothPath';
import { useState } from 'react';
import { leagueName } from '../../data/leagueNames';
import { coachOfClub } from '../../game/worldCoaches';
import { staffOfClub } from '../../game/staffWorld';
import { isLeagueClub } from '../../engine/clubEconomy';
import { roleLevel, roleName } from '../../engine/staffSkills';
import { personOf } from '../../game/person';

import { decSep } from '../../i18n';
export interface ClubTabProps {
  g: Game;
  d: ClubProfileData;
  openPlayer: (id: string) => void;
}

export const FORM_LETTER = { W: 'S', D: 'U', L: 'N' } as const;

/** Spielzeile: Datum · Wettbewerb · Gegner (H/A, klickbar) · Ergebnis. */
export function MatchLine({ m }: { m: ClubMatchLine }) {
  return (
    <div className="dlist-row cmx-match">
      <span className="meta cmx-date">{fmtDateShort(m.date).dmy}</span>
      <span className="cmx-comp" title={m.comp}>{m.comp === 'Liga' || m.comp === 'Pokal' ? m.comp : 'Europa'}</span>
      <span className="grow cmx-opp"><ClubLink id={m.oppId}>{m.opponent}</ClubLink> <span className="muted">({m.homeAway})</span></span>
      <span className={`dres ${m.result ? 'dres-' + m.result : ''}`}>{m.score ?? '–:–'}</span>
    </div>
  );
}

// Trainer der KI-Vereine: `Club.coach` / `Club.coachHistory` (game/coachCarousel.ts), Bilanz game/coachRecord.ts,
// du selbst über game/careerState.ts.
// Vereine ohne vollen Kader (Sim-Vereine, Ausland): Cheftrainer im Pool der Welt (game/worldCoaches.ts).
const coachOf = (g: Game, d: ClubProfileData): ClubCoach | undefined => d.fullClub?.coach ?? coachOfClub(g, d.clubId);
const PHIL_DE: Record<string, string> = { jugend: 'Jugend', einkauf: 'Einkauf', ausgewogen: 'Ausgewogen' };
const REASON_DE: Record<string, string> = { entlassen: 'entlassen', ruhestand: 'Ruhestand', abgeworben: 'abgeworben', vertragsende: 'Vertragsende' };

const COACH_STYLE_DE: Record<string, string> = { offensiv: 'offensiv', ausgewogen: 'ausgewogen', defensiv: 'defensiv', konter: 'Konter' };

/** Amtszeit als „seit 03.1979 · 2,4 Jahre“. */
function tenure(since: string, today: string): string {
  const d = Math.max(0, Math.round((Date.parse(today) - Date.parse(since)) / 86400000));
  return `seit ${since.slice(5, 7)}.${since.slice(0, 4)} · ${d >= 365 ? `${(d / 365).toFixed(1).replace('.', decSep())} Jahre` : `${d} Tage`}`;
}

function Predecessors({ club }: { club?: Club }) {
  const list = (club?.coachHistory ?? []).slice(-3).reverse();
  if (!list.length) return null;
  return <>
    <div className="dsec">Vorgänger</div>
    {list.map((h) => (
      <KV key={h.name + h.to} k={`${h.from.slice(0, 4)}–${h.to.slice(0, 4)} · ${h.human ? 'du' : h.name}`}
        v={`${h.rec ? `${h.rec.w}-${h.rec.d}-${h.rec.l}` : '–'} · ${REASON_DE[h.reason] ?? h.reason}`} />
    ))}
  </>;
}

export function CoachBox({ g, d, rows }: { g: Game; d: ClubProfileData; rows?: 1 | 2 }) {
  const today = g.calendar.currentDate;
  if (d.isPlayerClub) {
    const m = personOf(g).manager;
    const st = currentStint(g);
    const hc = headCoachRows(g).find((e) => e.live);
    return (
      <DashBox title="Manager & Trainer" icon="tactics" right="du" info="deineTrainer">
        <div className="cmx-coach-name">{m.name}</div>
        <KV k="Alter · Nationalität" v={`${Number(today.slice(0, 4)) - m.birthYear} · ${m.nationality}`} />
        <KV k="Im Amt" v={tenure(st.from, today)} />
        <KV k={st.recFrom ? `Ligabilanz seit ${st.recFrom}` : 'Ligabilanz'} v={recordText(stintRecord(g, st))} strong />
        <KV k="Dein Ansehen" v={Math.round(ensureCareer(g).rep)} />
        <div className="dsec">Cheftrainer</div>
        {hc ? <>
          <KV k={hc.name} v={tenure(hc.from, today)} />
          <KV k="Ligabilanz" v={recordText(hc.r)} />
        </> : <KV k="Cheftrainer" v="nicht besetzt" />}
        <Predecessors club={d.fullClub} />
      </DashBox>
    );
  }
  const c = coachOf(g, d);
  const league = !!d.fullClub && isLeagueClub(d.fullClub);
  const rec = league ? coachRecordOf(g, d.fullClub!) : null;
  const staff = league ? [] : staffOfClub(g, d.clubId);
  return (
    <DashBox title={league || !c ? 'Trainer' : 'Trainer & Stab'} icon="tactics" info="trainerBilanz" rows={rows} right={c ? `seit ${c.since.slice(0, 4)}` : undefined}>
      {c ? <>
        <div className="cmx-coach-name">{c.name}</div>
        <KV k="Alter · Nationalität" v={<span className="kv-flag">{c.age} · <NatFlag nat={c.nationality} height={14} /></span>} />
        <KV k="Stil · Philosophie" v={`${tr(COACH_STYLE_DE[c.style] ?? c.style)} · ${tr(PHIL_DE[c.philosophy] ?? c.philosophy)}`} />
        {c.preferredFormation && <KV k="Lieblingssystem" v={getFormation(c.preferredFormation).label} />}
        <KV k="Amtszeit" v={tenure(c.since, today)} />
        {league && <KV k={!c.rec && c.since < `${g.season.slice(0, 4)}-07-01` ? `Ligabilanz ${g.season}` : 'Ligabilanz'} v={rec ? recordText(rec) : '–'} strong />}
        {!!rec?.titles && <KV k="Meistertitel" v={rec.titles} />}
        <KV k="Ansehen" v={fmtRep(c.reputation)} />
        <Meter label="Druck vom Vorstand" value={Math.round(c.pressure)} max={100} text={`${Math.round(c.pressure)} %`}
          color={c.pressure >= 70 ? 'var(--red)' : undefined} />
        {league ? <Predecessors club={d.fullClub} /> : staff.length > 0 && <>
          <div className="dsec">Stab</div>
          {staff.map((m) => <KV key={m.id} k={`${roleName(m.roleId)} · ${m.name}`} v={roleLevel(m.skills, m.roleId)} />)}
        </>}
      </> : <Empty icon="tactics">Trainer: unbekannt</Empty>}
    </DashBox>
  );
}

/** Mannschaftsteil-Vergleich als Spiegelbalken: dieser Verein links, dein Verein rechts. */
export function UnitCompare({ d, ownName, ownId }: { d: ClubProfileData; ownName: string; ownId?: string }) {
  const w = (v: number) => `${Math.max(4, Math.min(100, ((v - 30) / 65) * 100))}%`;
  return (
    <div className="cmx-cmp">
      <div className="cmx-cmp-head">
        <span className="cmx-cmp-name"><ClubLink id={d.clubId}>{d.shortName}</ClubLink></span><span className="cmx-cmp-name r"><ClubLink id={ownId}>{ownName}</ClubLink> (du)</span>
      </div>
      {d.units.map((u) => {
        const better = u.theirs > u.ours ? 'them' : u.ours > u.theirs ? 'us' : '';
        return (
          <div key={u.key} className="cmx-cmp-row">
            <span className={`cmx-cmp-v ${better === 'them' ? 'hi' : ''}`}>{u.theirs || '–'}</span>
            <span className="cmx-cmp-track l"><span className={`cmx-cmp-fill ${better === 'them' ? 'hi' : ''}`} style={{ width: w(u.theirs) }} /></span>
            <span className="cmx-cmp-lbl">{u.label}</span>
            <span className="cmx-cmp-track"><span className={`cmx-cmp-fill ${better === 'us' ? 'hi' : ''}`} style={{ width: w(u.ours) }} /></span>
            <span className={`cmx-cmp-v r ${better === 'us' ? 'hi' : ''}`}>{u.ours || '–'}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Kurzurteil aus dem Mannschaftsteil-Vergleich. */
export function verdict(d: ClubProfileData): string {
  if (!d.units.length) return '';
  const diff = d.units.map((u) => ({ u, x: u.theirs - u.ours })).sort((a, b) => b.x - a.x);
  const total = diff.reduce((s, e) => s + e.x, 0) / diff.length;
  const lead = total >= 4 ? 'Klar stärker besetzt als dein Team.' : total >= 1.5 ? 'Etwas stärker besetzt als dein Team.'
    : total <= -4 ? 'Klar schwächer besetzt als dein Team.' : total <= -1.5 ? 'Etwas schwächer besetzt als dein Team.' : 'Auf Augenhöhe mit deinem Team.';
  const best = diff[0], worst = diff[diff.length - 1];
  // Jeder Satz einzeln übersetzt (zusammengesetzt findet das Wörterbuch ihn nicht).
  const parts = [t(lead)];
  if (best.x >= 3) parts.push(t('Vorsicht im Bereich {0} (+{1}).', tr(best.u.label), best.x));
  if (worst.x <= -3) parts.push(t('Angreifbar: {0} ({1}).', tr(worst.u.label), worst.x));
  return parts.join(' ');
}

// -----------------------------------------------------------------------------
// Verlaufslinie der Platzierungen über alle Ligaebenen
// -----------------------------------------------------------------------------
/** Beschriftung einer Ebene: Ligenname des Landes (data/leagueNames.ts), DDR-Ebenen „DDR“. */
const TIER_NAME = (t: number, cc?: string) => (t >= 100 ? 'DDR' : leagueName(cc, t));

export function PlacementChart({ seasons, cc }: { seasons: SeasonPlacement[]; cc?: string }) {
  const [hov, setHov] = useState<number | null>(null);
  if (!seasons.length) return null;
  // Ebenen als Bänder untereinander (je Ebene so hoch wie ihre größte Liga).
  const tiers = [...new Set(seasons.map((s) => s.tier))].sort((a, b) => a - b);
  const bandH: Record<number, number> = {};
  for (const t of tiers) bandH[t] = Math.max(...seasons.filter((s) => s.tier === t).map((s) => s.size));
  const off: Record<number, number> = {};
  let acc = 0;
  for (const t of tiers) { off[t] = acc; acc += bandH[t]; }
  const total = acc;
  const W = 820, H = 240, padL = 96, padR = 14, padT = 20, padB = 26; // oben Platz für die Platz-Beschriftung über Punkten der 1. Liga
  const n = seasons.length;
  const x = (i: number) => padL + (n === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (n - 1));
  const y = (s: SeasonPlacement) => padT + ((off[s.tier] + s.pos - 0.5) / total) * (H - padT - padB);
  const labelEvery = Math.max(1, Math.ceil(n / 8));
  const path = smoothPath(seasons.map((s, i): Pt => [x(i), y(s)]));
  const step = n > 1 ? (W - padL - padR) / (n - 1) : W - padL - padR;
  const hs = hov != null ? seasons[hov] : null;
  // Hover-Kärtchen: Saison + Platz + Liga, an den Rand geklemmt.
  const tip = hs ? (() => {
    const l1 = `Saison ${hs.season}${hs.live ? ' (laufend)' : ''}`, l2 = `${hs.pos}. Platz · ${hs.league}`;
    const w = Math.max(l1.length, l2.length) * 6.2 + 22, h = 42;
    const px = x(hov!), py = y(hs);
    const tx = Math.min(W - padR - w, Math.max(padL, px - w / 2));
    const ty = py - h - 14 >= 2 ? py - h - 14 : py + 14;
    return { l1, l2, w, h, tx, ty };
  })() : null;
  return (
    <svg className="cmx-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Platzierungen der vergangenen Saisons" onMouseLeave={() => setHov(null)}>
      {tiers.map((t, i) => {
        const y0 = padT + (off[t] / total) * (H - padT - padB);
        const h = (bandH[t] / total) * (H - padT - padB);
        return (
          <g key={t}>
            <rect x={padL} y={y0} width={W - padL - padR} height={h} className={i % 2 ? 'cmx-band alt' : 'cmx-band'} />
            {i > 0 && <line x1={padL} x2={W - padR} y1={y0} y2={y0} className="cmx-sep" />}
            <text x={padL - 8} y={y0 + 14} textAnchor="end" className="cmx-axis">{TIER_NAME(t, cc)}</text>
          </g>
        );
      })}
      <path d={path} className="cmx-line" />
      {hs && <line x1={x(hov!)} x2={x(hov!)} y1={padT} y2={H - padB} className="cmx-guide" />}
      {seasons.map((s, i) => (
        <g key={s.season}>
          <circle cx={x(i)} cy={y(s)} r={(s.pos === 1 ? 6 : 4.5) + (hov === i ? 2 : 0)} className={`cmx-dot ${s.pos === 1 ? 'top' : ''} ${s.live ? 'live' : ''}`} />
          {(n <= 12 || s.pos === 1 || i === n - 1) && (
            <text x={x(i)} y={y(s) - 9} textAnchor="middle" className="cmx-val">{s.pos}.</text>
          )}
          {(i % labelEvery === 0 && n - 1 - i >= labelEvery / 2) || i === n - 1 ? (
            <text x={x(i)} y={H - 8} textAnchor="middle" className="cmx-axis">{s.season.slice(2)}</text>
          ) : null}
        </g>
      ))}
      {/* Trefferflächen je Saison über die volle Höhe */}
      {seasons.map((s, i) => (
        <rect key={`h${s.season}`} x={x(i) - step / 2} y={padT} width={step} height={H - padT - padB} className="cmx-hit" onMouseEnter={() => setHov(i)} />
      ))}
      {tip && (
        <g className="cmx-tip" pointerEvents="none">
          <rect x={tip.tx} y={tip.ty} width={tip.w} height={tip.h} rx={5} />
          <text x={tip.tx + 10} y={tip.ty + 17} className="cmx-tip-a">{tip.l1}</text>
          <text x={tip.tx + 10} y={tip.ty + 34} className="cmx-tip-b">{tip.l2}</text>
        </g>
      )}
    </svg>
  );
}
