// =============================================================================
// WM/EM – Teilnehmer, Gruppen, K.-o.-Runden (Wunsch Pascal, #36).
// Das Turnier wird beim Aufbau (Nominierung, 25 Tage vor dem Anpfiff) komplett
// ausgespielt und danach Tag für Tag aufgedeckt (Ergebnisse erst ab ihrem Datum
// sichtbar). Format nach Teilnehmerzahl wie historisch:
//   4 (EM 1976) Halbfinale + Finale · 8 (EM 1980) zwei Gruppen, Sieger ins Finale ·
//   8 (EM 1984–92) zwei Gruppen, Halbfinale · 16 vier Gruppen, Viertelfinale ·
//   24 sechs Gruppen + vier beste Dritte, Achtelfinale · 32 acht Gruppen,
//   Achtelfinale · 48 zwölf Gruppen + acht beste Dritte, Sechzehntelfinale.
// WM 1978/1982 mit zweiter Gruppenphase (Zwischenrunde, Stufen ZR …), Turnierbaum
// mit festen Plätzen (1A–2B …), Spiel um Platz 3, Golden/Silver Goal und die
// Auslosung mit Töpfen: bracket.ts.
// Kontinentalturniere (data/continentalCups.ts) bringen ihr Format mit (`fmt`):
// ungleiche Gruppen, Freilose ins Halbfinale, beste Dritte, Finalrunde als Gruppe
// (Stufen FR1 …) oder reine Liga (Spieltage G1 …, `double` = Hin und Rück).
// =============================================================================
import { NATION_BY_CODE, confOf, wmQuota, type Conf, type CupFormat, type TournamentDef, type TournamentKind } from '../../data/nationalTeams';
import { CHAMP_LABEL, KIND_CONF } from '../../data/continentalCups';
import { addDaysISO } from '../../engine/trainingPlan';
import { hashStr, mulberry32, simNationGoals } from '../../engine/leagues';
import { SECOND_PREFIX, bracketSlots, fillSlots, hasThirdPlace, isSecondGroup, koRuleOf, secondRoundOf, type KoRule } from './bracket';

export interface NtMatch {
  date: string; stage: string; a: string; b: string; ga: number; gb: number;
  /** n. V. / i. E. / Golden Goal / Silver Goal (Sieger nach Elfmeterschießen in `pw`). */
  extra?: 'nV' | 'iE' | 'gG' | 'sG'; pw?: string;
  /** Torschützen [Spieler-ID, Nation]. */
  scorers?: [string, string][];
}
export interface NtGroup { name: string; teams: string[] }
export interface Tournament {
  kind: TournamentKind; year: number; place: string; hosts: string[];
  start: string; end: string; nominate: string;
  teams: string[]; strength: Record<string, number>;
  groups: NtGroup[]; matches: NtMatch[];
  winner: string; runnerUp: string;
  /** Aufgebote: Nation → Spieler-IDs (volle Spieler und Weltspieler). */
  squads: Record<string, string[]>;
  /** Anzeigenamen der Aufgebote (Weltspieler haben keinen vollen Datensatz). */
  names: Record<string, [string, string, number, string]>; // id → [Name, Pos, Stärke, Vereins-ID]
  /** Letzter Spieltag je Nation (Aus/Endspiel) – danach reisen die Spieler heim. */
  out: Record<string, string>;
  /** Abgeschlossen (Wirkungen gebucht). */
  done?: boolean;
  /** Ergebnis je Nation („Weltmeister“, „Halbfinale“, „Vorrunde“ …). */
  result: Record<string, string>;
  /** Über Monate verteilt, Erstgenannter hat Heimrecht (Kontinentalturniere, optional). */
  spread?: boolean;
}

const STAGES: Record<string, string> = { R32: 'Sechzehntelfinale', R16: 'Achtelfinale', QF: 'Viertelfinale', SF: 'Halbfinale', P3: 'Spiel um Platz 3', F: 'Finale' };
for (let i = 1; i <= 12; i++) { STAGES[`G${i}`] = `${i}. Spieltag`; STAGES[`FR${i}`] = `Finalrunde, ${i}. Spieltag`; STAGES[`ZR${i}`] = `Zwischenrunde, ${i}. Spieltag`; }
export const STAGE_LABEL: Record<string, string> = STAGES;
/** Gruppen-/Ligaspiel (Vorrunde G…, Finalrunde FR…) statt K.-o. */
export const isGroupStage = (stage: string) => /^(G|FR|ZR)\d/.test(stage);
/** Gruppe nach der Vorrunde (Finalrunde oder Zwischenrunde). */
export const isLaterGroup = (name: string) => name === FINAL_GROUP || isSecondGroup(name);
/** Name der Finalrunden-Gruppe (t.groups). */
export const FINAL_GROUP = 'Finalrunde';

/** Format nach Teilnehmerzahl (WM/EM wie bisher), sonst das hinterlegte. */
export function formatOf(def: Pick<TournamentDef, 'kind' | 'year' | 'teams' | 'fmt'>): CupFormat {
  if (def.fmt) return def.fmt;
  const n = def.teams;
  if (n === 2 || n === 4) return { groups: 0, adv: 0 };
  if (n <= 5) return { groups: 0, adv: 0, league: true };
  if (n === 8) return { groups: 2, adv: def.kind === 'EM' && def.year === 1980 ? 1 : 2 };
  if (n <= 10) return n === 9 ? { groups: 3, adv: 1, best: 1 } : { groups: 2, adv: 2 };
  if (n <= 12) return { groups: 3, adv: 2, best: 2 };
  if (n === 24) return { groups: 6, adv: 2, best: 4 };
  if (n === 48) return { groups: 12, adv: 2, best: 8 };
  // 16, 32 und kleinere Felder als geplant (zu wenige Mitglieder): Vierergruppen, Rest über die besten Dritten.
  return { groups: Math.round(n / 4), adv: 2 };
}

/** Teilnehmer: Gastgeber (+ Gäste) + Beste nach (Stärke + Qualifikations-Zufall). */
export function qualify(def: TournamentDef, strength: Map<string, number>, year: number, salt = 0): string[] {
  // Qualifikations-Zufall je Spielstand (`salt`, game/national/rngSalt.ts): sonst qualifizieren sich überall dieselben.
  const noise = (c: string) => ((hashStr(`${def.kind}${def.year}|${c}|q${salt || ''}`) % 1000) / 1000 - 0.5) * 8;
  const ranked = [...strength.keys()].filter((c) => !def.hosts.includes(c))
    .map((c) => ({ c, v: (strength.get(c) ?? 60) + noise(c) })).sort((a, b) => b.v - a.v);
  const hosts = def.hosts.filter((h) => strength.has(h));
  const need = def.teams - hosts.length;
  // Feste Mitglieder (Golfpokal, Südost-/Ostasien, Goldpokal): Gastgeber + die Besten daraus.
  if (def.field) return [...hosts, ...ranked.filter((x) => def.field!.includes(x.c)).map((x) => x.c)].slice(0, def.teams);
  const conf = KIND_CONF[def.kind];
  if (conf && def.kind !== 'WM' && !def.quota) {
    // Kontinentalturnier: Gäste aus anderen Verbänden (Südamerika), dann die Besten des Verbandes.
    const guests = Array.isArray(def.invite) ? def.invite.filter((c) => strength.has(c) && !hosts.includes(c))
      : def.invite ? ranked.filter((x) => confOf(NATION_BY_CODE[x.c], year) === 'CONCACAF').slice(0, def.invite).map((x) => x.c) : [];
    const own = ranked.filter((x) => confOf(NATION_BY_CODE[x.c], year) === conf && !guests.includes(x.c)).map((x) => x.c);
    return [...hosts, ...guests, ...own].slice(0, def.teams);
  }
  const quota = def.quota ?? wmQuota(def.teams, def.year);
  const picked: string[] = [];
  for (const [conf, q] of Object.entries(quota) as [Conf, number][]) {
    const hostIn = hosts.filter((h) => confOf(NATION_BY_CODE[h], year) === conf).length;
    picked.push(...ranked.filter((x) => confOf(NATION_BY_CODE[x.c], year) === conf).slice(0, Math.max(0, q - hostIn)).map((x) => x.c));
  }
  let list = picked;
  if (list.length > need) list = ranked.filter((x) => list.includes(x.c)).slice(0, need).map((x) => x.c);
  for (const x of ranked) { if (list.length >= need) break; if (!list.includes(x.c)) list.push(x.c); }
  return [...hosts, ...list];
}

function koWinner(a: string, b: string, sa: number, sb: number, r: () => number, m: NtMatch, rule: KoRule): string {
  if (m.ga !== m.gb) return m.ga > m.gb ? a : b;
  // Verlängerung (auch mit Golden/Silver Goal): etwa jede dritte bringt ein Tor. Südamerika ab 1993: direkt Elfmeter.
  if (rule !== 'iE' && r() < 0.33) {
    const pa = 0.5 + (sa - sb) / 60;
    if (r() < pa) m.ga++; else m.gb++;
    m.extra = rule;
    return m.ga > m.gb ? a : b;
  }
  m.extra = 'iE';
  m.pw = r() < 0.5 + (sa - sb) / 120 ? a : b;
  return m.pw;
}

/** Spielrunden „jeder gegen jeden“ (Kreisverfahren), optional mit Rückrunde. */
function roundRobin(teams: string[], double?: boolean): [string, string][][] {
  const l: (string | null)[] = [...teams];
  if (l.length % 2) l.push(null);
  const n = l.length;
  const rounds: [string, string][][] = [];
  for (let k = 0; k < n - 1; k++) {
    const rd: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = l[i], b = l[n - 1 - i];
      if (a && b) rd.push(k % 2 ? [b, a] : [a, b]);
    }
    rounds.push(rd);
    l.splice(1, 0, l.pop()!);
  }
  return double ? [...rounds, ...rounds.map((rd) => rd.map(([a, b]) => [b, a] as [string, string]))] : rounds;
}

type Row = { c: string; g: number; place: number; pts: number; gd: number; gf: number };
function standings(teams: string[], ms: NtMatch[], three: boolean, S: (c: string) => number): Omit<Row, 'g' | 'place'>[] {
  return teams.map((c) => {
    let pts = 0, gf = 0, ga = 0;
    for (const m of ms) {
      if (m.a === c) { gf += m.ga; ga += m.gb; pts += m.ga > m.gb ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
      if (m.b === c) { gf += m.gb; ga += m.ga; pts += m.gb > m.ga ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
    }
    return { c, pts, gd: gf - ga, gf };
  }).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || S(y.c) - S(x.c));
}

const letter = (gi: number) => String.fromCharCode(65 + gi);
function shuffle<T>(list: T[], r: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Auslosung mit Töpfen wie bei den Verbänden: Topf 1 = Gastgeber (Gruppe A, B …) und die
 * Gesetzten nach Stärke, die übrigen Töpfe nach Stärke, je Topf gelost. WM: höchstens eine
 * Mannschaft je Verband in einer Gruppe (Europa höchstens zwei).
 */
function drawGroups(list: string[], nGroups: number, def: TournamentDef, host: Set<string>, S: (c: string) => number, r: () => number, year: number): NtGroup[] {
  const groups: NtGroup[] = Array.from({ length: nGroups }, (_, i) => ({ name: letter(i), teams: [] }));
  const seeded = [...list].sort((a, b) => (host.has(b) ? 1 : 0) - (host.has(a) ? 1 : 0) || S(b) - S(a));
  const conf = (c: string) => confOf(NATION_BY_CODE[c], year);
  const fits = (gr: NtGroup, c: string) => def.kind !== 'WM' || gr.teams.filter((x) => conf(x) === conf(c)).length < (conf(c) === 'UEFA' ? 2 : 1);
  for (let pot = 0; pot * nGroups < seeded.length; pot++) {
    const chunk = seeded.slice(pot * nGroups, (pot + 1) * nGroups);
    for (const c of pot === 0 ? chunk : shuffle(chunk, r)) {
      const open = groups.filter((gr) => gr.teams.length === pot);
      const gr = open.find((x) => fits(x, c)) ?? open[0] ?? groups.reduce((m, x) => (x.teams.length < m.teams.length ? x : m));
      gr.teams.push(c);
    }
  }
  return groups;
}

/** Auslosung ohne festen Baum: zufällig, Paarungen aus derselben Gruppe werden getauscht. */
function drawPairs(q: { c: string; g: number }[], r: () => number): string[] {
  const l = shuffle(q, r);
  for (let i = 0; i + 1 < l.length; i += 2) {
    if (l[i].g < 0 || l[i].g !== l[i + 1].g) continue;
    const j = l.findIndex((x, k) => k > i + 1 && x.g !== l[i].g && (k % 2 ? l[k - 1].g : l[k + 1]?.g) !== l[i + 1].g);
    if (j > 0) [l[i + 1], l[j]] = [l[j], l[i + 1]];
  }
  return l.map((x) => x.c);
}

/** Turnier aufbauen und vollständig ausspielen. `fixedTeams` = Teilnehmer stehen schon fest
 *  (Nationaltrainer: Qualifikation wird ein paar Tage vor der Nominierung entschieden;
 *  Turnier der Kontinentalmeister: Titelträger). */
export function buildTournament(def: TournamentDef, strengthAll: Map<string, number>, year: number, place: string, fixedTeams?: string[], salt = 0): Tournament {
  const teams = fixedTeams && fixedTeams.length >= 2 && (fixedTeams.length === def.teams || def.kind === 'KM' || def.kind === 'FI') ? fixedTeams : qualify(def, strengthAll, year, salt);
  const S = (c: string) => strengthAll.get(c) ?? 60;
  // Zufall je Spielstand: ohne `salt` gewann in jedem Spielstand dieselbe Nation (Realismus-Prüfung 12/2026).
  const r = mulberry32(hashStr(`${def.kind}|${def.year}|turnier${salt || ''}`));
  const host = new Set(def.hosts);
  const three = year >= 1994;
  const play = (a: string, b: string, stage: string, date: string): NtMatch => {
    // Gastgeber spielt „zu Hause“, sonst neutral (Heimvorteil per Zufall verteilt).
    // Verteilte Turniere (Hin- und Rückspiele, `spread`): der Erstgenannte hat Heimrecht.
    let home = a, away = b;
    if (def.spread) { /* a zu Hause */ } else if (host.has(b) && !host.has(a)) { home = b; away = a; } else if (!host.has(a) && r() < 0.5) { home = b; away = a; }
    const neutral = !def.spread && !host.has(home);
    const g0 = simNationGoals(S(home), S(away), neutral, r);
    return { date, stage, a, b, ga: home === a ? g0.home : g0.away, gb: home === a ? g0.away : g0.home };
  };
  const days = Math.max(1, Math.round((Date.parse(def.end) - Date.parse(def.start)) / 864e5));
  // Kleines Feld mit weniger Teilnehmern als geplant (Kontinentalmeister): K.-o.-Format nach Feldgröße.
  const full = teams.length === def.teams;
  const fmt = full ? formatOf(def) : formatOf({ ...def, teams: teams.length, fmt: undefined });
  const league = !!fmt.league;
  const byes = (fmt.bye ?? []).filter((c) => teams.includes(c));
  const nGroups = league ? 1 : fmt.groups;
  const groups: NtGroup[] = nGroups ? drawGroups(teams.filter((c) => !byes.includes(c)), nGroups, def, host, S, r, year) : [];
  const matches: NtMatch[] = [];
  const result: Record<string, string> = {};
  const out: Record<string, string> = {};
  const lastGame = (c: string) => matches.filter((m) => m.a === c || m.b === c).map((m) => m.date).sort().pop() ?? def.start;
  const finalGroup = fmt.final === 'group';
  const second = nGroups && !finalGroup && !league && full ? secondRoundOf(def) : null;
  const third = hasThirdPlace(def);
  const groupSpan = league ? days : Math.round(days * (finalGroup ? 0.5 : second ? 0.36 : 0.42));
  const roundsInto = (gs: NtGroup[], prefix: string, from: number, span: number, double?: boolean) => {
    const per = gs.map((gr) => roundRobin(gr.teams, double));
    const nRounds = Math.max(...per.map((x) => x.length));
    per.forEach((rounds, gi) => rounds.forEach((rd, mi) => rd.forEach(([a, b], k) => {
      const d = addDaysISO(def.start, Math.min(days, from + Math.round(mi / Math.max(1, nRounds) * span) + ((gi + k) % (league ? 2 : 4))));
      matches.push(play(a, b, `${prefix}${mi + 1}`, d));
    })));
  };
  // Gruppenphase (bzw. ganze Liga)
  const ranks: Row[] = [];
  if (nGroups) {
    roundsInto(groups, 'G', 0, groupSpan, fmt.double);
    groups.forEach((gr, gi) => standings(gr.teams, matches.filter((m) => gr.teams.includes(m.a)), three, S).forEach((t, place) => ranks.push({ ...t, g: gi, place })));
  }
  const placeOf = new Map(ranks.map((x) => [`${x.place + 1}${letter(x.g)}`, x.c]));
  const champ = CHAMP_LABEL[def.kind];
  const finishTable = (tab: Omit<Row, 'g' | 'place'>[], rest: string) => {
    tab.forEach((x, i) => { result[x.c] = i === 0 ? champ : i === 1 ? 'Zweiter' : rest; out[x.c] = lastGame(x.c); });
    return { winner: tab[0].c, runnerUp: tab[1]?.c ?? '' };
  };
  const goneAfterGroups = (ko: string[]) => { for (const x of ranks) if (!ko.includes(x.c) && !result[x.c]) { result[x.c] = 'Vorrunde'; out[x.c] = lastGame(x.c); } };
  let winner = '', runnerUp = '';
  if (league) {
    ({ winner, runnerUp } = finishTable(standings(teams, matches, three, S), 'Vorrunde'));
  } else {
    // Wer kommt weiter – und auf welchen Platz im Turnierbaum?
    let ko: string[];
    let koFrom = nGroups ? groupSpan + 3 : 0;
    let thirdPair: [string, string] | null = null;
    if (!nGroups) ko = drawPairs(teams.map((c) => ({ c, g: -1 })), r);
    else if (second) {
      // Zweite Gruppenphase (WM 1978/1982): Gruppen aus festen Vorrundenplätzen.
      const zr = second.groups.map((slots, i) => ({ name: `${SECOND_PREFIX} ${letter(i)}`, teams: slots.map((s) => placeOf.get(s)!).filter(Boolean) }));
      goneAfterGroups(zr.flatMap((gr) => gr.teams));
      const zrSpan = Math.round((days - groupSpan) * (second.then === 'final' ? 0.6 : 0.45));
      roundsInto(zr, 'ZR', groupSpan + 3, zrSpan);
      groups.push(...zr);
      const tabs = zr.map((gr) => standings(gr.teams, matches.filter((m) => m.stage.startsWith('ZR') && gr.teams.includes(m.a)), three, S));
      for (const tab of tabs) tab.forEach((x, i) => { if (i >= (second.then === 'final' && third ? 2 : 1)) { result[x.c] = 'Zwischenrunde'; out[x.c] = lastGame(x.c); } });
      ko = second.then === 'final' ? [tabs[0][0].c, tabs[1][0].c] : [tabs[0][0].c, tabs[2][0].c, tabs[1][0].c, tabs[3][0].c];
      if (second.then === 'final' && third) thirdPair = [tabs[0][1].c, tabs[1][1].c];
      koFrom = groupSpan + 4 + zrSpan;
    } else {
      const direct = ranks.filter((x) => x.place < fmt.adv);
      const byeRows: Row[] = byes.map((c) => ({ c, g: -1, place: -1, pts: 99, gd: 0, gf: 0 }));
      const n0 = direct.length + byeRows.length;
      const nBest = fmt.best ?? (finalGroup ? 0 : ([2, 4, 8, 16, 32].find((n) => n >= n0) ?? 32) - n0);
      const best = ranks.filter((x) => x.place === fmt.adv).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf).slice(0, nBest);
      const slots = finalGroup || !full ? null : bracketSlots(def, fmt);
      const filled = slots && fillSlots(slots, placeOf, best.map((x) => ({ c: x.c, g: letter(x.g) })));
      ko = finalGroup ? [...byeRows, ...direct, ...best].map((x) => x.c) : filled ?? drawPairs([...byeRows, ...direct, ...best], r);
      goneAfterGroups(ko);
      // Nur Gruppensieger ins Finale (EM 1980 …): die Zweiten spielen um Platz 3.
      if (ko.length === 2 && third && nGroups === 2 && placeOf.get('2A') && placeOf.get('2B')) {
        thirdPair = [placeOf.get('2A')!, placeOf.get('2B')!];
        for (const c of thirdPair) delete result[c];
      }
    }
    if (finalGroup) {
      groups.push({ name: FINAL_GROUP, teams: ko });
      const rounds = roundRobin(ko);
      const span = days - groupSpan - 1;
      rounds.forEach((rd, mi) => rd.forEach(([a, b], k) => {
        const d = mi === rounds.length - 1 ? addDaysISO(def.end, -(k % 2)) : addDaysISO(def.start, Math.min(days, groupSpan + 2 + Math.round(mi / rounds.length * span) + (k % 2)));
        matches.push(play(a, b, `FR${mi + 1}`, d));
      }));
      ({ winner, runnerUp } = finishTable(standings(ko, matches.filter((m) => m.stage.startsWith('FR')), three, S), 'Finalrunde'));
    } else {
      const stagesFor = (n: number) => (['R32', 'R16', 'QF', 'SF', 'F'] as const).slice(5 - Math.log2(n));
      const stages = stagesFor(ko.length);
      const koDays = Math.max(1, days - koFrom);
      const p3Date = days > 1 ? addDaysISO(def.end, -1) : def.end;
      const playKo = (a: string, b: string, st: string, date: string) => {
        const m = play(a, b, st, date);
        const w = koWinner(a, b, S(a), S(b), r, m, koRuleOf(def, st));
        matches.push(m);
        return { w, l: w === a ? b : a };
      };
      let round = ko;
      stages.forEach((st, si) => {
        const base = koFrom + Math.round((si / stages.length) * koDays);
        const next: string[] = [];
        for (let i = 0; i < round.length; i += 2) {
          // Spiele einer Runde über bis zu vier Tage, aber immer vor der nächsten Runde.
          const spreadDays = Math.max(1, Math.min(4, Math.floor(koDays / stages.length)));
          const date = st === 'F' ? def.end : addDaysISO(def.start, Math.max(0, Math.min(days - 1, base + ((i / 2) % spreadDays))));
          const { w, l } = playKo(round[i], round[i + 1], st, date);
          result[l] = STAGE_LABEL[st];
          out[l] = date;
          next.push(w);
        }
        if (st === 'SF' && third) thirdPair = [round.find((c) => !next.includes(c) && round.indexOf(c) < 2)!, round.find((c) => !next.includes(c) && round.indexOf(c) >= 2)!];
        round = next;
      });
      if (thirdPair && thirdPair[0] && thirdPair[1]) {
        const { w, l } = playKo(thirdPair[0], thirdPair[1], 'P3', p3Date);
        result[w] = 'Dritter'; result[l] = 'Vierter';
        out[w] = out[l] = p3Date;
      }
      winner = round[0];
      result[winner] = champ;
      out[winner] = def.end;
      const final = matches.find((m) => m.stage === 'F');
      runnerUp = final ? (final.a === winner ? final.b : final.a) : '';
    }
  }
  matches.sort((a, b) => a.date.localeCompare(b.date));
  return {
    kind: def.kind, year: def.year, place, hosts: def.hosts, start: def.start, end: def.end, nominate: addDaysISO(def.start, -25),
    teams, strength: Object.fromEntries(teams.map((c) => [c, S(c)])), groups, matches, winner, runnerUp, squads: {}, names: {}, out, result,
    ...(def.spread ? { spread: true } : {}),
  };
}

/** Tabelle einer Gruppe bis zu einem Datum (für die Anzeige). */
export function groupTable(t: Tournament, gr: NtGroup, upTo: string) {
  const three = t.year >= 1994;
  const pre = gr.name === FINAL_GROUP ? 'FR' : isSecondGroup(gr.name) ? 'ZR' : 'G';
  return gr.teams.map((c) => {
    let p = 0, pts = 0, gf = 0, ga = 0;
    for (const m of t.matches) {
      if (!isGroupStage(m.stage) || !m.stage.startsWith(pre) || m.date > upTo) continue;
      if (m.a === c) { p++; gf += m.ga; ga += m.gb; pts += m.ga > m.gb ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
      if (m.b === c) { p++; gf += m.gb; ga += m.ga; pts += m.gb > m.ga ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
    }
    return { c, p, pts, gf, ga };
  }).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
}
