// =============================================================================
// FINALTAG IM 3D-STADION – DATEN AUS DEM SPIEL (Wunsch Pascal 14.12.2026).
// Findet das nächste (oder gerade gespielte) Endspiel des eigenen Vereins im
// Landespokal, Europapokal oder Supercup, den Pokal dazu (dieselbe Form wie in
// der Vitrine), die Trikots beider Mannschaften und – nach dem Spiel – den
// Sieger. Daraus baut die Stadionseite die Szene (stadium3d/ceremony.ts).
// Nur lesen – nichts wird im Spielstand abgelegt.
// =============================================================================
import { kitBuild, keeperKit } from '../data/kitEra';
import type { FigureLook } from '../stadium3d/ceremonyFigures';
import { resolveKit } from '../data/kits';
import { yearOf } from '../engine/economy';
import type { Club } from '../types';
import type { CeremonyInput } from '../stadium3d/ceremony';
import { ownFixtureOn } from './euroFixture';
import { isV2 } from './euroSetup';
import { isIcMatchId } from './intercontinental';
import type { Game } from './state';
import { anyClubName } from './staffLean';
import { shapeOf, type TrophyShape } from './trophyCabinet';

export interface FinalDay {
  date: string; comp: string; oppId: string; oppName: string;
  /** Eigener Verein hat im Endspiel Heimrecht (bzw. ist zuerst genannt). */
  home: boolean;
  trophy: TrophyShape;
  /** Nach dem Spiel: Sieger (Vereins-ID); vorher null. */
  winner: string | null;
}

/** Tage vor bzw. nach dem Endspiel, in denen die Stadionseite den Finaltag zeigt. */
const AHEAD = 21, AFTER = 4;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** Nächstes bzw. gerade gespieltes Endspiel des eigenen Vereins (Hinspiel eines Finales mit zwei Spielen zählt nicht). */
export function finalDayOf(g: Game): FinalDay | null {
  const me = g.managedClubId, today = g.calendar.currentDate.slice(0, 10);
  const from = addDays(today, -AFTER), to = addDays(today, AHEAD);
  const evs = g.calendar.events.filter((e) => e.date >= from && e.date <= to && (e.type === 'cup_matchday' || e.type === 'euro_matchday' || e.type === 'super_cup'))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  // zuerst ein Endspiel ab heute, sonst das zuletzt gespielte
  const found: FinalDay[] = [];
  for (const ev of evs) {
    const y = yearOf(ev.date);
    if (ev.type === 'cup_matchday' && ev.cupRoundIndex != null && isV2(g.cup)) {
      const rounds = g.cup.rounds, r = rounds[ev.cupRoundIndex];
      if (!r || ev.cupRoundIndex !== rounds.length - 1) continue;
      const tie = r.ties.find((t) => t.homeClubId === me || t.awayClubId === me);
      if (!tie) continue;
      const legs = tie.legs?.length ?? 1, slot = ev.leg ?? 0;
      // Hin-/Rückspiel: nur das letzte Spiel; Wiederholungsspiel nur, wenn es angesetzt ist
      if (r.legs === 2 ? slot !== 1 : slot !== legs - 1 && !(slot === 0 && legs <= 1)) continue;
      found.push({ date: ev.date, comp: `Pokal · ${r.name}`, oppId: tie.homeClubId === me ? tie.awayClubId : tie.homeClubId, oppName: '', home: tie.homeClubId === me, trophy: shapeOf('pokal', y), winner: tie.winnerClubId });
    } else if (ev.type === 'euro_matchday' && ev.euroComp && ev.cupRoundIndex != null) {
      const cup = g.euroCups?.[ev.euroComp];
      if (!isV2(cup)) continue;
      const r = cup.rounds[ev.cupRoundIndex];
      if (!r?.drawn || r.kind !== 'ko' || ev.cupRoundIndex !== cup.rounds.length - 1) continue;
      const tie = r.ties.find((t) => t.homeClubId === me || t.awayClubId === me);
      if (!tie || (ev.leg ?? 0) !== (tie.legs?.length ?? 1) - 1) continue;
      found.push({ date: ev.date, comp: r.name, oppId: tie.homeClubId === me ? tie.awayClubId : tie.homeClubId, oppName: '', home: tie.homeClubId === me, trophy: shapeOf(ev.euroComp, y), winner: tie.winnerClubId });
    } else if (ev.type === 'super_cup') {
      const of = ownFixtureOn(g, ev, me);
      if (!of || !/\bFinale\b|Endspiel/.test(of.comp)) continue;
      const res = of.match?.result;
      const winner = res && res.homeGoals !== res.awayGoals ? ((res.homeGoals > res.awayGoals) === of.home ? me : of.opp) : null;
      found.push({ date: ev.date, comp: of.comp, oppId: of.opp, oppName: '', home: of.home, trophy: isIcMatchId(ev.matchId) ? 'welt' : shapeOf('super', y), winner });
    }
  }
  const pick = found.find((f) => f.date >= today && !f.winner) ?? [...found].reverse().find((f) => f.date <= today && f.winner) ?? null;
  if (pick) pick.oppName = anyClubName(g, pick.oppId);
  return pick;
}

const lum = (hex: string) => { const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
const near = (a: string, b: string) => { const p = (h: string) => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }; const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 90; };

/** Trikot (Hemd, Hose, Stutzen) eines Vereins; Vereine ohne Datensatz-Trikot nach ihren Farben. */
function looksOf(g: Game, id: string, year: number, which: 'home' | 'away'): { kit: FigureLook; keeper: FigureLook; colors: [string, string] } {
  const club = g.clubs[id] as Club | undefined;
  if (club) {
    const b = kitBuild(club, which, year), kb = kitBuild(club, 'keeper', year), k = resolveKit(keeperKit(club, year));
    return { kit: { shirt: b.kit.primary, shorts: b.shorts, socks: b.socks, build: b }, keeper: { shirt: k.primary, shorts: kb.shorts, socks: kb.socks, build: kb }, colors: [club.colors?.primary ?? b.kit.primary, club.colors?.secondary ?? b.kit.secondary] as [string, string] };
  }
  const c = (g.simClubs?.[id] ?? g.euroClubs?.[id])?.colors ?? { primary: '#3b4a6b', secondary: '#f1f1ee' };
  const [p, s] = which === 'home' ? [c.primary, c.secondary] : [c.secondary, c.primary];
  return { kit: { shirt: p, shorts: lum(p) > 0.85 ? '#1d1f24' : s, socks: p }, keeper: { shirt: '#3a3f47', shorts: '#1d1f24', socks: '#3a3f47' }, colors: [c.primary, c.secondary] as [string, string] };
}

/**
 * Szene des Finaltags. Vor dem Spiel ist der eigene Verein Sieger der Siegerehrung („so könnte es aussehen“),
 * nach dem Spiel der echte Sieger. Ohne Endspiel (Vorschau): Gegner in neutralem Blau.
 */
export function ceremonyInput(g: Game, f: FinalDay | null, year = yearOf(g.calendar.currentDate)): CeremonyInput {
  const me = g.managedClubId, opp = f?.oppId ?? '';
  const homeId = f && !f.home ? opp : me, awayId = homeId === me ? opp : me;
  const h = looksOf(g, homeId, year, 'home');
  let a = looksOf(g, awayId, year, 'home');
  if (!awayId) a = { kit: { shirt: '#2f5fa8', shorts: '#f1f1ee', socks: '#2f5fa8' }, keeper: { shirt: '#3a3f47', shorts: '#1d1f24', socks: '#3a3f47' }, colors: ['#2f5fa8', '#f1f1ee'] };
  // Farben zu ähnlich: Gäste im Ausweichtrikot
  else if (near(a.kit.shirt, h.kit.shirt)) a = looksOf(g, awayId, year, 'away');
  if (near(a.kit.shirt, h.kit.shirt)) a = { ...a, kit: { shirt: lum(h.kit.shirt) > 0.6 ? '#25324f' : '#f1f1ee', shorts: lum(h.kit.shirt) > 0.6 ? '#25324f' : '#f1f1ee', socks: lum(h.kit.shirt) > 0.6 ? '#25324f' : '#f1f1ee' } };
  const winner: 0 | 1 = f?.winner ? (f.winner === homeId ? 0 : 1) : homeId === me ? 0 : 1;
  return { year, trophy: f?.trophy ?? 'pokal', kits: [h.kit, a.kit], keepers: [h.keeper, a.keeper], winner, colors: winner === 0 ? h.colors : a.colors };
}
