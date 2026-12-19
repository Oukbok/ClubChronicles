// =============================================================================
// PRESSEKONFERENZEN — Wirkung der Antworten (Risiko-System, Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Sichere Antworten (ruhig, bescheiden, ausweichen, mahnen …): kleine Wirkung
//   sofort und sicher.
// Mutige Antworten (Kampfansage, selbstbewusst, Klartext, Spieler stark reden,
//   sticheln): sofort nur ein kleiner Teil, der Rest ist eine Wette auf das
//   nächste eigene Spiel. Abgerechnet wird gegen die Erwartung: Sieg als
//   Außenseiter oder dem Favoriten Paroli bieten zahlt viel, Niederlage gegen
//   einen Schwächeren kostet viel. Hohes Risiko (×2,2) gewinnt und verliert mehr
//   als mittleres (×1,4). Wer „Sieg“ verspricht und nicht gewinnt, verliert immer.
// Co-Trainer schicken: keine Wirkung, leicht mehr Mediendruck.
// Im Bildschirm werden keine Zahlen gezeigt (Wunsch Pascal), die Abrechnung kommt
// nach dem Spiel als Meldung ins Newscenter. Große Anlässe wirken ×1,5.
// =============================================================================
import { makeMessage, pushMessage } from '../../engine/messages';
import { calculateTeamStrength } from '../../engine/match';
import type { MatchOutcome } from '../../engine/match/types';
import { moraleJolt } from '../moraleJolt';
import { ensureEnvironment } from '../environmentGame';
import type { OwnMatchInfo } from '../ownMatch';
import type { Game } from '../state';
import { isDerby, isFinal, pcState } from './facts';
import { flowOf, resultOf } from './flow';
import { everydayChance, markHeld } from './build';
import { pressFreq } from './freq';
import type { PcAnswer, PcBet, PcEffect, PcOccasion, PressConference } from './types';
import type { MsgImpact } from '../../types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export { riskOf } from './risk';
import { riskOf } from './risk';
import { personOf } from '../person';
export const RISK_MULT = [1, 1.4, 2.2] as const;
/** Grundmaß der Abrechnung (Extremfall Derby-Kampfansage, groß, perfekt ≈ +10 Fan-Stimmung). */
export const PAYOUT = 0.5;
/** Anteil der Wirkung, der bei mutigen Antworten sofort eintritt. */
export const BOLD_NOW = 0.35;

/** Wirkung ausführen (Werte schon skaliert). */
function exec(g: Game, fx: PcEffect, k: number, playerId: string | undefined, label: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const r = (v: number | undefined) => Math.round((v ?? 0) * k);
  if (r(fx.team)) for (const id of club.playerIds) moraleJolt(g, g.players[id], r(fx.team), label);
  if (r(fx.player) && playerId) moraleJolt(g, g.players[playerId], r(fx.player), label);
  const env = ensureEnvironment(g);
  if (fx.fans) env.fanMood = clamp(env.fanMood + fx.fans * k, 0, 100);
  if (fx.media) env.mediaPressure = clamp(env.mediaPressure + fx.media * k, 0, 100);
  if (fx.board) club.boardConfidence = Math.round(clamp((club.boardConfidence ?? 60) + fx.board * k, 0, 100));
}

/** Antwort gegeben: sichere Wirkung sofort, mutige zum kleinen Teil sofort + Wette. */
export function applyAnswer(g: Game, c: PressConference, qi: number, a: PcAnswer): void {
  const m = c.major ? 1.5 : 1;
  const risk = riskOf(a);
  const q = c.questions[qi];
  exec(g, a.fx, risk ? m * BOLD_NOW : m, q.playerId, 'Pressekonferenz');
  if (!risk) return;
  const st = pcState(g);
  const bet: PcBet = { matchId: c.phase === 'pre' ? c.matchId : undefined, date: c.date, risk, fx: scaleFx(a.fx, m), playerId: q.playerId, quote: a.text, occasion: c.title };
  st.bets = [...(st.bets ?? []).slice(-8), bet];
}

function scaleFx(fx: PcEffect, m: number): PcEffect {
  const o: PcEffect = { ...fx };
  for (const k of ['team', 'player', 'fans', 'board', 'media'] as const) if (o[k]) o[k] = o[k]! * m;
  return o;
}

/** Co-Trainer geschickt. */
export function applySkip(g: Game): void {
  const env = ensureEnvironment(g);
  env.mediaPressure = clamp(env.mediaPressure + 2, 0, 100);
}

/** Gewicht einer Antwort für die Schlagzeile (laute Antworten gewinnen). */
function loudness(a: PcAnswer): number {
  const f = a.fx;
  return Math.abs(f.team ?? 0) + Math.abs(f.player ?? 0) + Math.abs(f.fans ?? 0) + Math.abs(f.board ?? 0) + Math.abs(f.media ?? 0) / 2 + (f.rival ? 3 : 0) + (f.claim ? 3 : 0);
}

/** Schlagzeile der Runde (lauteste Antwort mit Schlagzeile) oder null. */
export function headlineOf(c: PressConference, picks: (number | null)[]): { head: string; outlet: string; quote: string } | null {
  let best: { head: string; outlet: string; quote: string; w: number } | null = null;
  c.questions.forEach((q, i) => {
    const ai = picks[i];
    if (ai == null) return;
    const a = q.answers[ai];
    if (!a?.head) return;
    const w = loudness(a);
    if (!best || w > best.w) best = { head: a.head, outlet: q.reporter.outlet, quote: a.text, w };
  });
  return best;
}

/** Runde abschließen: Verlauf, Schlagzeile ins Newscenter. `picks` = gewählte Antwort je Frage (null = keine). */
export function finishConference(g: Game, c: PressConference, picks: (number | null)[], skipped: boolean): void {
  const st = pcState(g);
  const keys = c.questions.flatMap((q, i) => [q.askKey ?? `${q.id}.q`, ...(picks[i] != null ? [q.answers[picks[i]!].key] : [])]);
  markHeld(g, c, keys);
  if (skipped) { st.skipped = (st.skipped ?? 0) + 1; applySkip(g); return; }
  st.answered = (st.answered ?? 0) + 1;
  const h = headlineOf(c, picks);
  // Frage und Antwort zusammen (Wunsch Pascal 19.12.2026: Zitate allein versteht man ohne Kontext nicht).
  const coach = (personOf(g).manager?.name ?? '').trim().split(/\s+/).pop() || 'Trainer';
  const quotes = c.questions.map((q, i) => (picks[i] != null
    ? `Frage von ${q.reporter.name} (${q.reporter.outlet}): „${q.text}“\n${coach}: „${q.answers[picks[i]!].text}“`
    : '')).filter(Boolean);
  const subject = h ? h.head : `Pressekonferenz: ${c.title}`;
  const msg = makeMessage({
    date: g.calendar.currentDate, category: 'media', from: h?.outlet ?? 'Presse',
    subject, shortText: h ? `„${h.quote}“` : 'Die Presse berichtet über deine Pressekonferenz.',
    bodyText: `${c.title} · ${c.sub}\n\n${quotes.join('\n\n')}`,
  });
  msg.read = true; // gerade selbst erlebt – nicht noch einmal als „ungelesen“
  pushMessage(personOf(g).messages, msg);
}

// -----------------------------------------------------------------------------
// Nach dem Spiel: Ansagen prüfen, Runde nach dem Spiel vormerken
// -----------------------------------------------------------------------------
function ownGoals(info: OwnMatchInfo, o: MatchOutcome): [number, number] {
  const hg = o.result.homeGoals, ag = o.result.awayGoals;
  return info.side === 'home' ? [hg, ag] : [ag, hg];
}

/** Ausgang eines K.-o.-Spiels für den eigenen Verein: weiter, raus oder offen (Hinspiel/Wiederholung). */
function koResult(g: Game, info: OwnMatchInfo, o: MatchOutcome): 'weiter' | 'raus' | null {
  if (!info.knockout || /hinspiel/i.test(info.stageNote ?? '')) return null;
  const me = g.managedClubId;
  const [gf, ga] = ownGoals(info, o);
  if (o.penalties) { const mine = info.side === 'home' ? o.penalties.home : o.penalties.away; const oth = info.side === 'home' ? o.penalties.away : o.penalties.home; return mine > oth ? 'weiter' : 'raus'; }
  let my = gf, ot = ga;
  const fl = info.firstLeg;
  if (fl) {
    my += fl.home === me ? fl.hg : fl.ag; ot += fl.home === me ? fl.ag : fl.hg;
    if (my === ot && fl.awayGoals) {
      const myAway = (fl.home === me ? 0 : fl.ag) + (info.side === 'away' ? gf : 0);
      const otAway = (fl.home === me ? fl.ag : 0) + (info.side === 'home' ? ga : 0);
      if (myAway !== otAway) return myAway > otAway ? 'weiter' : 'raus';
    }
  }
  if (my === ot) return null;
  return my > ot ? 'weiter' : 'raus';
}

/** Beim Abschluss des eigenen Spiels (game/ownMatch.ts): Ansagen einlösen, Runde danach vormerken. */
export function afterOwnMatch(g: Game, info: OwnMatchInfo, o: MatchOutcome): void {
  if (personOf(g).nationalOnly) return;
  const st = pcState(g);
  // Eine vorgemerkte Runde gehört nur zu ihrem Spiel: mit dem nächsten Spiel verfällt sie.
  st.pendingPost = undefined;
  const [gf, ga] = ownGoals(info, o);
  settleBets(g, info, gf, ga, o);
  const me = g.clubs[g.managedClubId];
  const oppId = info.side === 'home' ? info.awayId : info.homeId;
  const opp = g.clubs[oppId];
  const ko = koResult(g, info, o);
  const fin = info.knockout && isFinal(info.label);
  const underdog = info.competition === 'Pokal' && !!opp && !!me && (opp.reputation ?? 0) < (me.reputation ?? 0) - 15;
  const derby = isDerby(g, me, opp);
  let occ: PcOccasion | null = null, major = false;
  if (fin && ko === 'weiter') { occ = 'pokalsieg'; major = true; }
  else if (ko === 'raus' && underdog) { occ = 'sensation'; major = true; }
  else if (ko === 'raus') { occ = 'pokalaus'; major = fin; }
  else if (derby && gf !== ga) { occ = gf > ga ? 'derbysieg' : 'derbypleite'; major = true; }
  else if (gf - ga >= 4) occ = 'kantersieg';
  else if (ga - gf >= 3) occ = 'klatsche';
  else if (info.competition === 'Liga' && everydayChance(`${info.matchId}|post`, pressFreq(g))) occ = 'normal';
  if (!occ) return;
  const side = me?.id;
  const scorers = new Map<string, number>();
  let sentOffId: string | undefined;
  for (const e of o.events) {
    if (e.clubId !== side || !e.playerId) continue;
    if (e.type === 'goal' || e.type === 'penalty_goal') scorers.set(e.playerId, (scorers.get(e.playerId) ?? 0) + 1);
    if (e.type === 'red_card' || e.type === 'yellow_red_card') sentOffId = e.playerId;
  }
  const hero = [...scorers.entries()].sort((a, b) => b[1] - a[1])[0];
  const { flow, injuredId } = flowOf(o, info.side, g.managedClubId);
  if (ko === 'weiter') flow.push('through');
  st.pendingPost = {
    res: resultOf(gf, ga, o, info.side), flow, injId: injuredId,
    matchId: info.matchId, date: info.date, homeId: info.homeId, occasion: occ, major, gf, ga, oppId, comp: info.competition, label: info.label,
    heroId: hero && hero[1] >= 2 ? hero[0] : undefined, sentOffId, out: ko === 'raus', won: occ === 'pokalsieg', underdog,
  };
}

/** Erwartete Punkte-Quote (0–1) aus der Teamstärke, Heimvorteil eingerechnet. */
function expectation(g: Game, info: OwnMatchInfo): number {
  const me = g.clubs[g.managedClubId], opp = g.clubs[info.side === 'home' ? info.awayId : info.homeId];
  let d = 0;
  try { if (me && opp) d = calculateTeamStrength(me, g.players).overall - calculateTeamStrength(opp, g.players).overall; } catch { d = (me?.reputation ?? 50) - (opp?.reputation ?? 50); }
  if (info.side === 'home' && !info.venue) d += 2; else if (!info.venue) d -= 2;
  return 1 / (1 + Math.exp(-d / 6));
}

/** Leistung gegen die Erwartung (−1 … +1): Sieg als Außenseiter hoch, Paroli gegen den Favoriten zählt. */
export function performance(gf: number, ga: number, exp: number): number {
  const pts = gf > ga ? 1 : gf === ga ? 0.5 : 0;
  let p = pts - exp;
  if (gf < ga && ga - gf === 1 && exp < 0.35) p = Math.max(p, 0.05); // knapp verloren gegen den klaren Favoriten
  return clamp(p * 1.6, -1, 1);
}

/** Offene Wetten mit dem eben gespielten Spiel abrechnen. */
function settleBets(g: Game, info: OwnMatchInfo, gf: number, ga: number, o: MatchOutcome): void {
  const st = pcState(g);
  const due = (st.bets ?? []).filter((b) => (b.matchId ? b.matchId === info.matchId : b.date < info.date));
  if (!due.length) return;
  st.bets = (st.bets ?? []).filter((b) => !due.includes(b));
  const exp = expectation(g, info);
  const perf0 = performance(gf, ga, exp);
  const opp = g.clubs[info.side === 'home' ? info.awayId : info.homeId]?.name ?? 'den Gegner';
  const lines: string[] = [];
  let total = 0;
  const sum = { team: 0, fans: 0, board: 0, media: 0 };
  for (const b of due) {
    let perf = perf0;
    if (b.fx.claim === 'win' && gf <= ga) perf = Math.min(perf, -0.4);
    if (b.fx.claim === 'notlose' && gf < ga) perf = Math.min(perf, -0.3);
    // Spieler stark geredet: zählt, was er selbst zeigt (Tor oder gute Note)
    let pPerf = perf;
    if (b.playerId) {
      const last = g.players[b.playerId]?.history?.matches?.slice(-1)[0];
      const played = last && last.date === info.date && last.minutes > 0;
      pPerf = !played ? -0.2 : last!.goals > 0 ? 1 : last!.rating >= 7 ? 0.5 : last!.rating < 5.5 ? -0.6 : -0.1;
      void o;
    }
    const k = PAYOUT * RISK_MULT[b.risk] * (b.fx.rival ? 1.3 : 1);
    const pos = (v: number | undefined) => Math.max(0, v ?? 0);
    const fx: PcEffect = {
      team: (pos(b.fx.team) + 1) * perf * k,
      player: b.playerId ? (Math.abs(b.fx.player ?? 0) + 1) * pPerf * k : 0,
      fans: (pos(b.fx.fans) + 1.5) * perf * k,
      board: perf < 0 ? (1 + pos(b.fx.board)) * perf * k : pos(b.fx.board) * perf * k,
      media: perf < 0 ? -4 * perf * k : -2 * perf * k,
    };
    exec(g, fx, 1, b.playerId, 'Worte aus der Pressekonferenz');
    sum.team += Math.round(fx.team ?? 0); sum.fans += fx.fans ?? 0; sum.board += fx.board ?? 0; sum.media += fx.media ?? 0;
    total += perf;
    lines.push(`„${b.quote}“ (${b.occasion}) – ${perf > 0.25 ? 'voll aufgegangen' : perf > 0 ? 'aufgegangen' : perf > -0.25 ? 'knapp daneben' : 'nach hinten losgegangen'}.`);
  }
  const good = total > 0;
  const subject = good ? (total > 0.5 ? 'Wort gehalten!' : 'Die Worte haben sich gelohnt') : (total < -0.5 ? 'Große Worte, nichts dahinter' : 'Die Presse erinnert an deine Worte');
  const lead = good
    ? `Nach dem ${gf}:${ga} gegen ${opp} feiern Fans und Mannschaft deine mutigen Worte aus der Pressekonferenz.`
    : `Nach dem ${gf}:${ga} gegen ${opp} holt die Zeitung deine Worte aus der Pressekonferenz wieder hervor. Fans und Vorstand sind verstimmt, der Mediendruck steigt.`;
  pushMessage(personOf(g).messages, makeMessage({ date: info.date, category: 'media', from: 'Presse', subject, shortText: lead.split('. ')[0].replace(/\.$/, '') + '.', bodyText: `${lead}\n\n${lines.join('\n')}`, impact: pcImpact(sum) }));
}

/** Auswirkung der Worte auf einen Blick (Wunsch Pascal 19.12.2026): Moral, Fans, Vorstand, Mediendruck. */
function pcImpact(sum: { team: number; fans: number; board: number; media: number }): MsgImpact[] {
  const out: MsgImpact[] = [];
  const add = (label: string, v: number, goodUp = true) => {
    const r = Math.round(v);
    if (!r) return;
    out.push({ label, value: `${r > 0 ? '+' : '−'}${Math.abs(r)}`, tone: (r > 0) === goodUp ? 'pos' : 'neg' });
  };
  add('Moral', sum.team); add('Fans', sum.fans); add('Vorstand', sum.board); add('Mediendruck', sum.media, false);
  return out;
}
