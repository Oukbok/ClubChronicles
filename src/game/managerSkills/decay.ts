// =============================================================================
// MANAGER-FÄHIGKEITEN — Verfall und Saisonbilanz (Wunsch Pascal 15.12.2026)
// -----------------------------------------------------------------------------
// „Mit der Zeit soll man Skillwerte verlieren, sodass man permanent nachfüllen muss. Begründet
// wird das, dass sich der Fußball und der Umgang mit Spielern weiterentwickeln. Wenn man gut
// performt, soll man aber genug haben, um seine Fähigkeiten hoch zu halten und noch welche für
// die aktivierbaren Optionen übrig zu haben.“
//
//   • Verfall: Zum Saisonwechsel veraltet jede Fähigkeit über Stufe 4 (neutral) ein Stück
//     (`DECAY_RATE` je Stufe, höhere Stufen schneller, Schwierigkeit ×0,75/1/1,25). Ist der
//     Vorrat `wear` voll, sinkt die Stufe um eins. Stufe 4 und darunter veraltet nie.
//   • Auffrischen: Eine verlorene Stufe bis zur höchsten je erreichten (`peak`) kostet nur
//     einen beliebigen Punkt („was du einmal konntest, lernst du schnell wieder“), state.ts.
//   • Saisonbilanz: jede Saison Punkte nach Leistung (`seasonPoints`): Saisonziel erreicht,
//     klar übertroffen, Titel, Aufstieg. Das ist die laufende Punktequelle neben der Erfahrung;
//     Meilensteine gibt es nur einmal.
// Alles liegt im Zustand des Managers (`MgrSkillState.wear/peak/decaySeason`, optional, keine
// Migration). Aufruf `mgrSkillsSeasonEnd` aus careerSeasonStart (game/careerGame.ts) nach der
// Saisonbilanz; idempotent je Saison.
// =============================================================================
import { makeMessage, pushMessage } from '../../engine/messages';
import type { Game } from '../state';
import { personOf } from '../person';
import { grantPoint, mgrLog, mgrSkillsPeek, peakOf, type MgrSkillState } from './state';
import { MGR_LABEL, MGR_NEUTRAL, MGR_SKILLS, type MgrSkill, type PointRank } from './skills';

/** Bis zu dieser Stufe veraltet nichts (Grundwissen bleibt). */
export const DECAY_FLOOR = MGR_NEUTRAL;
/**
 * Anteil einer Stufe, der je Saison veraltet (Index = Stufe). Stufe 9 verliert so etwa alle drei
 * Spielzeiten eine Stufe, Stufe 5 alle sieben. Kalibriert mit tests/skill-decay-bench.ts und dem Autopiloten
 * über 40 Jahre (docs/systems/career.md, Abschnitt Verfall).
 */
export const DECAY_RATE: readonly number[] = [0, 0, 0, 0, 0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.45];
/** Schwierigkeit: Leicht veraltet langsamer, Schwer schneller. */
export const DECAY_DIFF: Record<'easy' | 'normal' | 'hard', number> = { easy: 0.75, normal: 1, hard: 1.25 };

export function decayFactor(g: Game): number {
  const d = g.difficulty;
  return DECAY_DIFF[(d === 'easy' || d === 'hard' ? d : 'normal') as keyof typeof DECAY_DIFF];
}

/** Veralten dieser Stufe je Saison (0 = gar nicht). */
export function decayRate(g: Game, level: number): number {
  return (DECAY_RATE[Math.max(0, Math.min(10, Math.round(level)))] ?? 0) * decayFactor(g);
}

/** Wie weit die Fähigkeit schon veraltet ist (0…1, bei 1 sinkt die Stufe). */
export function wearOf(st: MgrSkillState, k: MgrSkill): number {
  return st.wear?.[k] ?? 0;
}

/** Sinkt diese Fähigkeit zum nächsten Saisonwechsel um eine Stufe (Vorschau, ohne Änderung)? */
export function dropsNextSeason(g: Game, st: MgrSkillState, k: MgrSkill): boolean {
  const lv = st.lv[k];
  return lv > DECAY_FLOOR && wearOf(st, k) + decayRate(g, lv) >= 1 - 1e-9;
}

/** Spielzeiten, bis die Fähigkeit eine Stufe verliert (null = veraltet nicht). */
export function seasonsToDrop(g: Game, st: MgrSkillState, k: MgrSkill): number | null {
  const lv = st.lv[k];
  const r = decayRate(g, lv);
  if (lv <= DECAY_FLOOR || r <= 0) return null;
  return Math.max(1, Math.ceil((1 - wearOf(st, k) - 1e-9) / r));
}

/** Punkte der Saisonbilanz je Rang (Leistung der abgelaufenen Saison) und je Grund. */
export interface SeasonPoints { bronze: number; silver: number; gold: number; why: { t: string; r: 'bronze' | 'silver' | 'gold'; n: number }[] }

/** Saisonbilanz (Wunsch Pascal 15.12.2026: wer gut abschneidet, hält seine Fähigkeiten hoch und hat Punkte übrig). */
export const SEASON_RULES = {
  goal: 2,          // Saisonziel erreicht: Bronze
  beat: 1,          // drei Plätze besser als gefordert oder Meister, ohne dass es gefordert war: Silber
  top3: 1,          // Platz 2 oder 3 in der 1. Liga: Silber
  euro: 1,          // im Europapokal gespielt (ohne Titel): Bronze
} as const;

/** Saisonbilanz-Punkte aus dem Ergebnis der Saison (Platz, Erwartung, Titel). */
export function seasonPoints(r: { pos: number; exp: number; tier: number; titles: readonly string[]; euro?: boolean }): SeasonPoints {
  const out: SeasonPoints = { bronze: 0, silver: 0, gold: 0, why: [] };
  const add = (t: string, rank: 'bronze' | 'silver' | 'gold', n: number) => { out[rank] += n; out.why.push({ t, r: rank, n }); };
  if (r.pos <= r.exp) add('Saisonziel erreicht', 'bronze', SEASON_RULES.goal);
  if (r.pos <= r.exp - 3 || (r.pos === 1 && r.exp > 1)) add('Saisonziel klar übertroffen', 'silver', SEASON_RULES.beat);
  if (r.tier === 1 && r.pos >= 2 && r.pos <= 3) add('Spitzenplatz in der 1. Liga', 'silver', SEASON_RULES.top3);
  if (r.euro && !r.titles.includes('Europapokal')) add('Im Europapokal gespielt', 'bronze', SEASON_RULES.euro);
  for (const t of r.titles) {
    if (t === 'Meisterschaft' || t === 'Europapokal') { add(t, 'gold', 1); add(t, 'silver', 1); }
    else if (t === 'Pokalsieg' || t === 'Aufstieg') add(t, 'silver', 1);
  }
  return out;
}

/** Münzen eines Grunds in Worten (Nachricht). */
const COIN_WORDS: Record<'bronze' | 'silver' | 'gold', [string, string]> = {
  bronze: ['ein Bronzepunkt', 'Bronzepunkte'], silver: ['ein Silberpunkt', 'Silberpunkte'], gold: ['ein Goldpunkt', 'Goldpunkte'],
};
const coinWords = (r: 'bronze' | 'silver' | 'gold', n: number) => (n === 1 ? COIN_WORDS[r][0] : `${n} ${COIN_WORDS[r][1]}`);

/** Saisonbilanz-Vormerkung im Fenster „Neue Fähigkeitspunkte“ (Quelle je Rang). */
// Rang je Quelle: `newsRank` in state.ts.
export const SEASON_SRC: Record<'bronze' | 'silver' | 'gold', string> = { bronze: 'season-b', silver: 'season-s', gold: 'season-g' };
export const isSeasonSrc = (src: string): boolean => src.startsWith('season-');

function addNews(st: MgrSkillState, src: string, n: number, date: string): void {
  if (n <= 0) return;
  const list = (st.news ??= []);
  const same = list.find((x) => x.src === src);
  if (same) { same.n += n; same.date = date; } else list.push({ src, n, date });
}

/** Fähigkeiten veralten lassen (eine Saison). Liefert die gesunkenen Fähigkeiten mit alter Stufe. */
export function applyDecay(g: Game, st: MgrSkillState): { k: MgrSkill; from: number }[] {
  const lost: { k: MgrSkill; from: number }[] = [];
  const wear = (st.wear ??= {});
  const peak = (st.peak ??= {});
  for (const k of MGR_SKILLS) {
    const lv = st.lv[k];
    peak[k] = peakOf(st, k);
    if (lv <= DECAY_FLOOR) { delete wear[k]; continue; }
    const w = (wear[k] ?? 0) + decayRate(g, lv);
    if (w >= 1 - 1e-9) {
      st.lv[k] = lv - 1;
      lost.push({ k, from: lv });
      // Rest verfällt nicht weiter: höchstens eine Stufe je Saison.
      wear[k] = Math.round(Math.min(0.5, w - 1) * 1000) / 1000;
    } else wear[k] = Math.round(w * 1000) / 1000;
    if (!wear[k]) delete wear[k];
  }
  return lost;
}

/**
 * Saisonwechsel (careerSeasonStart, nach careerSeasonReview): Saisonbilanz-Punkte gutschreiben,
 * dann veralten lassen; eine Nachricht fasst beides zusammen. Einmal je Saison.
 */
export function mgrSkillsSeasonEnd(g: Game): void {
  if (personOf(g).nationalOnly) return;
  const st = mgrSkillsPeek(g);
  if (!st || st.decaySeason === g.season) return;
  st.decaySeason = g.season;
  const date = g.calendar.currentDate;
  const stints = personOf(g).career?.stints ?? [];
  const seasons = stints[stints.length - 1]?.seasons ?? [];
  const last = seasons[seasons.length - 1];
  let pts: SeasonPoints = { bronze: 0, silver: 0, gold: 0, why: [] };
  if (last && last.season === g.season) {
    // Erwartung = Saisonziel als Platz (careerSeasonReview: ok = Platz ≤ Erwartung); ältere Einträge ohne `exp`.
    const exp = last.exp ?? (last.ok ? last.pos : last.pos - 1);
    const cups = g.euroCups;
    const euro = !!cups && [cups.ec, cups.cwc, cups.uefa].some((c) => c?.participantIds.includes(g.managedClubId));
    pts = seasonPoints({ pos: last.pos, exp, tier: last.tier, titles: last.titles ?? [], euro });
  }
  for (const r of ['bronze', 'silver', 'gold'] as const) {
    for (let i = 0; i < pts[r]; i++) grantPoint(st, { rank: r as PointRank, src: SEASON_SRC[r], date });
    addNews(st, SEASON_SRC[r], pts[r], date);
  }
  const got = pts.bronze + pts.silver + pts.gold;
  if (got) mgrLog(st, date, got === 1 ? 'Saisonbilanz: ein Fähigkeitspunkt' : `Saisonbilanz: ${got} Fähigkeitspunkte`);
  const lost = applyDecay(g, st);
  for (const x of lost) mgrLog(st, date, `${MGR_LABEL[x.k]} sinkt von Stufe ${x.from} auf ${x.from - 1}.`);
  if (!got && !lost.length) return;
  // Jede Zeile ein ganzer Satz (Übersetzung über die Sprachschicht, deutscher Text = Schlüssel).
  const body: string[] = [];
  if (got) {
    body.push(got === 1 ? 'Deine Saisonbilanz bringt dir einen Fähigkeitspunkt.' : `Deine Saisonbilanz bringt dir ${got} Fähigkeitspunkte.`);
    body.push(pts.why.map((w) => `${w.t}: ${coinWords(w.r, w.n)}`).join('\n'));
  } else body.push('Diese Saison bringt dir keine Punkte aus der Saisonbilanz. Erreiche das Saisonziel oder gewinne einen Titel, dann gibt es Punkte.');
  if (lost.length) {
    body.push('Der Fußball entwickelt sich weiter: neue Trainingslehren, neue Taktiken, ein anderer Umgang mit Spielern. Ein Teil deines Wissens ist veraltet.');
    body.push(lost.map((x) => `${MGR_LABEL[x.k]} sinkt von Stufe ${x.from} auf ${x.from - 1}.`).join('\n'));
    body.push('Eine verlorene Stufe frischst du mit einem beliebigen Punkt wieder auf, bis zu deiner bisher höchsten Stufe.');
  }
  body.push('Verteilen kannst du die Punkte unter Privat › Fähigkeiten.');
  pushMessage(personOf(g).messages, makeMessage({
    date, category: 'milestone', from: 'Deine Laufbahn',
    subject: lost.length ? 'Saisonbilanz: deine Fähigkeiten' : got === 1 ? 'Saisonbilanz: ein Fähigkeitspunkt' : `Saisonbilanz: ${got} Fähigkeitspunkte`,
    shortText: [got === 1 ? 'Die Saison bringt dir einen Fähigkeitspunkt.' : got ? `Die Saison bringt dir ${got} Fähigkeitspunkte.` : '',
      lost.length === 1 ? 'Eine Fähigkeit ist veraltet.' : lost.length ? `${lost.length} Fähigkeiten sind veraltet.` : ''].filter(Boolean).join(' '),
    bodyText: body.join('\n\n'),
  }));
}
