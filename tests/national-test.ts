// Nationalmannschaften ohne UI (Wunsch Pascal #36): Turnierformate 4/8/16/24/32/48,
// Länderspielfenster ohne eigenes Pflichtspiel, Abstellung + Rückkehr, Länderspiele
// an Player.intl, EM 1976 im Spielablauf, Marktwert-Schub; aufgelöste Staaten (tests/nation-era-checks.ts).
//   node scripts/run-ts.mjs tests/national-test.ts [bis-datum]
import { createNewGame } from '../src/game/newGame';
import { processDay, type DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { nationalState } from '../src/game/national/nationalGame';
import { tournamentEditions } from '../src/game/national/tournamentArchive';
import { allStrengths, candidatesByNation, pickSquad, realDepth } from '../src/game/national/pool';
import { fillPool, isFillId } from '../src/game/national/fill';
import { buildTournament } from '../src/game/national/tournament';
import { NATION_BY_CODE, confOf } from '../src/data/nationalTeams';
import { intlValueFactor } from '../src/engine/clubEconomy';
import { ownFixtures } from '../src/game/trainingWeek';
import { TOURNAMENTS } from '../src/data/nationalTeams';
import { runJobChecks } from './national-job-checks';
import { MORE_CUPS } from '../src/data/moreCups';
import { ageStrengths, pickAgeSquad } from '../src/game/national/youthPool';
import { runNationEraChecks } from './nation-era-checks';

let fails = 0;
const ok = (c: unknown, l: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${l}`); if (!c) fails++; };
const until = process.argv[2] || '1976-06-28'; // der 30.6. braucht den Saisonwechsel (startNextSeason)
const ui: DayUi = { onOwnMatch() {}, onRatingCeremony() {}, onSeasonEnd() {}, onCupDraw: (d) => d.involvesMe, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false };
const g = createNewGame({ managedClubId: 'muc', manager: { name: 'T', nationality: 'GER', birthYear: 1945, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
(g as any).simAutoManage = true;

// Formate unabhängig vom Spielablauf
const str = allStrengths(g, g.calendar.currentDate);
ok(str.size >= 50 && (str.get('GER') ?? 0) > 70, `Stärken für ${str.size} Nationen, GER ${str.get('GER')}, BRA ${str.get('BRA')}`);
for (const teams of [4, 8, 16, 24, 32, 48]) {
  const def = TOURNAMENTS.find((t) => t.teams === teams)!;
  const t = buildTournament(def, str, def.year, def.place);
  const final = t.matches.filter((m) => m.stage === 'F');
  const n = new Set(t.teams).size;
  ok(n === teams && final.length === 1 && t.winner && t.result[t.winner] && t.matches.every((m) => m.date >= def.start && m.date <= def.end),
    `${def.kind} ${def.year}: ${n} Teams, ${t.matches.length} Spiele, Sieger ${t.winner}, Finale ${final[0]?.a}–${final[0]?.b} am ${final[0]?.date}`);
}

// Weitere Turniere (data/moreCups.ts): Olympia, Goldpokal, Regional- und Jugendturniere mit festen Feldern/Quoten.
for (const [kind, year] of [['OL', 1976], ['OL', 1992], ['MU', 1980], ['GC', 1976], ['GC', 2004], ['SE', 1996], ['EA', 2003], ['U20', 1997], ['U17', 2025], ['U21', 1978], ['U21', 2017]] as const) {
  const def = MORE_CUPS.find((d) => d.kind === kind && d.year === year)!;
  const S = def.age || kind === 'OL' ? ageStrengths(g, g.calendar.currentDate, def) : str;
  const t = buildTournament(def, S, def.year, def.place);
  const n = new Set(t.teams).size;
  // Feste Felder: nur Länder, die es (im Startjahr der Prüfung) gibt.
  const want = def.field ? Math.min(def.teams, def.field.filter((c) => S.has(c)).length) : def.teams;
  ok(def && n === want && t.winner && (!def.field || t.teams.every((c) => def.field!.includes(c))) && def.hosts.every((h) => t.teams.includes(h)),
    `${kind} ${year}: ${n}/${want} Teams, ${t.matches.length} Spiele, Sieger ${t.winner}`);
}
{
  const def = MORE_CUPS.find((d) => d.kind === 'U20' && d.year === 1977)!;
  for (const nat of ['GER', 'TUN', 'BRA']) {
    const sq = pickAgeSquad(g, nat, g.calendar.currentDate, def);
    ok(sq.length === 18 && sq.every((c) => c.age <= 20 && c.name) && sq.filter((c) => c.pos === 'TW').length >= 2,
      `U20-Aufgebot ${nat}: ${sq.length} Spieler, Alter ${Math.min(...sq.map((c) => c.age))}–${Math.max(...sq.map((c) => c.age))}, echte ${sq.filter((c) => !c.fill).length}`);
  }
}

// Historische Modi (bracket.ts): Zwischenrunde 1978/1982, Spiel um Platz 3, Turnierbaum, Golden/Silver Goal.
{
  const T = (kind: string, year: number) => buildTournament(TOURNAMENTS.find((t) => t.kind === kind && t.year === year)!, str, year, '');
  const w78 = T('WM', 1978), w82 = T('WM', 1982), w98 = T('WM', 1998), e84 = T('EM', 1984), e80 = T('EM', 1980);
  const zr = (t: typeof w78) => t.groups.filter((gr) => gr.name.startsWith('Zwischenrunde'));
  ok(zr(w78).length === 2 && zr(w78).every((gr) => gr.teams.length === 4) && !w78.matches.some((m) => m.stage === 'SF') && w78.matches.filter((m) => m.stage === 'P3').length === 1,
    `WM 1978: Zwischenrunde 2 × 4, Sieger ins Finale, Zweite um Platz 3 (${zr(w78).map((gr) => gr.teams.join('/')).join(' · ')})`);
  ok(zr(w82).length === 4 && zr(w82).every((gr) => gr.teams.length === 3) && w82.matches.filter((m) => m.stage === 'SF').length === 2 && w82.matches.some((m) => m.stage === 'P3'),
    `WM 1982: Zwischenrunde 4 × 3, Halbfinale, Spiel um Platz 3`);
  const r16 = w98.matches.filter((m) => m.stage === 'R16');
  const grOf = (c: string) => w98.groups.findIndex((gr) => gr.teams.includes(c));
  ok(r16.length === 8 && r16.every((m) => grOf(m.a) !== grOf(m.b) && Math.abs(grOf(m.a) - grOf(m.b)) === 1 && Math.min(grOf(m.a), grOf(m.b)) % 2 === 0),
    `WM 1998: Achtelfinale nach Turnierbaum (Gruppen A–B, C–D …)`);
  ok(!e84.matches.some((m) => m.stage === 'P3') && e80.matches.some((m) => m.stage === 'P3') && !e80.matches.some((m) => m.stage === 'SF'),
    `EM 1980 mit Spiel um Platz 3 der Gruppenzweiten, EM 1984 ohne`);
  const confs = w98.groups.map((gr) => gr.teams.map((c) => confOf(NATION_BY_CODE[c], 1998)));
  ok(confs.every((cs) => cs.filter((c) => c === 'UEFA').length <= 2 && ['CONMEBOL', 'CAF', 'AFC', 'CONCACAF'].every((k) => cs.filter((c) => c === k).length <= 1)),
    `WM 1998: Auslosung mit Töpfen, höchstens ein Team je Verband (Europa zwei) je Gruppe`);
  let gg = 0, sg = 0, nv = 0;
  for (let y = 0; y < 6; y++) for (const def of TOURNAMENTS.filter((t) => t.year === 1996 || t.year === 1998 || t.year === 2004 || t.year === 2006)) {
    const t = buildTournament({ ...def, year: def.year }, new Map([...str].map(([c, v]) => [c, v + y * 0.01])), def.year, '');
    for (const m of t.matches) { if (m.extra === 'gG') gg++; if (m.extra === 'sG') sg++; if (m.extra === 'nV' && (def.year === 1996 || def.year === 1998)) nv++; }
  }
  ok(nv === 0, `EM 1996/WM 1998 ohne normale Verlängerung (Golden Goal ${gg}, Silver Goal ${sg})`);
}

// Erzeugte Nationalspieler (fill.ts): Länder ohne Spieler in der Spielwelt bekommen ein volles Aufgebot.
{
  const d = g.calendar.currentDate, by = candidatesByNation(g, d);
  for (const nat of ['BOL', 'KEN', 'THA', 'FIJ', 'HAI']) {
    const sq = pickSquad(g, nat, d);
    const gk = sq.filter((c) => c.pos === 'TW').length;
    // Seit alle Länder eine erste Liga haben (#116), füllen erzeugte Spieler nur noch auf.
    const fill = sq.filter((c) => isFillId(c.id));
    ok(sq.length === 22 && gk === 3 && fill.every((c) => c.clubId === '' && c.name.includes(' ')) && (fill.length > 0 || realDepth(g, nat, d) >= 22),
      `${nat}: Aufgebot ${sq.length} (${fill.length} erzeugt, ${gk} Torhüter), z. B. ${sq[0]?.name} ${sq[0]?.ov}, Stärke ${Math.round(allStrengths(g, d).get(nat) ?? 0)}`);
  }
  const ger = by.get('GER') ?? [];
  ok(!ger.some((c) => c.fill), `Deutschland ohne erzeugte Spieler (${ger.length} Kandidaten)`);
  const a = fillPool('BOL', 1980).find((c) => c.id === 'nf~BOL~1958~0'), b = fillPool('BOL', 1984).find((c) => c.id === 'nf~BOL~1958~0');
  ok(!!a && !!b && a.name === b.name && b.age === a.age + 4, `derselbe erzeugte Spieler über die Jahre: ${a?.name} ${a?.age} → ${b?.age} Jahre (${a?.ov} → ${b?.ov})`);
  ok(!(by.get('SMR')), 'San Marino 1975 noch nicht im Weltverband');
}

let awaySeen = 0, clash = 0;
const tick = () => {
  const went = processDay(g, ui);
  if (!went) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } }
};
const t0 = Date.now();
while (g.calendar.currentDate < until) {
  tick();
  if (g.calendar.currentDate.endsWith('-01')) console.log(`  … ${g.calendar.currentDate} (${Math.round((Date.now() - t0) / 1000)} s)`);
  const me = g.clubs[g.managedClubId];
  const away = me.playerIds.filter((id) => g.players[id]?.availability === 'international');
  if (away.length) {
    awaySeen++;
    if (ownFixtures(g, g.calendar.currentDate, g.calendar.currentDate).size && g.calendar.currentDate.slice(5, 7) !== '06') { clash++; console.log('  Kollision', g.calendar.currentDate, [...ownFixtures(g, g.calendar.currentDate, g.calendar.currentDate).values()].map((f) => f.comp).join()); }
  }
}
const st = nationalState(g);
ok(st.windows.length >= 4, `Länderspielfenster 1975/76: ${st.windows.map((w) => w.dates.join('+')).join(', ')}`);
ok(st.windows.every((w) => w.matches.length > 20), 'in jedem Fenster spielen alle Nationen');
ok(awaySeen > 0, `Spieler des eigenen Vereins abgestellt (${awaySeen} Tage)`);
ok(clash === 0, `keine Abstellung an eigenen Spieltagen außerhalb der Turniere (${clash})`);
const capped = Object.values(g.players).filter((p) => p.intl?.caps);
ok(capped.length > 30, `${capped.length} Spieler mit Länderspielen`);
const ger = capped.filter((p) => p.nationality === 'GER').sort((a, b) => (b.intl!.caps) - (a.intl!.caps));
ok(ger.length >= 18, `GER-Nationalspieler: ${ger.slice(0, 5).map((p) => `${p.fullName} ${p.intl!.caps}/${p.intl!.goals}`).join(', ')}`);
if (until >= '1976-06-21') {
  const em = st.archive.find((a) => a.kind === 'EM' && a.year === 1976);
  ok(em, `EM 1976: ${em ? `${em.winner} vor ${em.runnerUp}, GER ${em.home}` : 'fehlt'}`);
  // Wettbewerbe › Europameisterschaft: Turnier schlank archiviert, Ausgaben vor dem Start aus der Geschichte.
  const past = st.past?.find((p) => p.kind === 'EM' && p.year === 1976);
  ok(past && past.matches.length >= 3 && past.winner === em?.winner && past.matches.every((m) => !m.scorers), `EM 1976 im Archiv: ${past ? `${past.matches.length} Spiele, Torjäger ${past.top[0]?.[0] ?? '–'}` : 'fehlt'}`);
  const eds = tournamentEditions(g, 'EM');
  ok(eds.some((e) => e.year === 1976 && e.source === 'past' && e.t) && eds.some((e) => e.year === 1972 && e.source === 'history' && e.winner === 'GER'), `EM-Ausgaben: ${eds.map((e) => `${e.year}/${e.source}`).join(' ')}`);
  const tp = capped.find((p) => p.intl?.tourn?.length);
  ok(tp && intlValueFactor(tp, 1976) > 1, `Turnierteilnehmer mit Marktwert-Faktor ${tp ? intlValueFactor(tp, 1976).toFixed(2) : '-'}`);
  ok(!Object.values(g.players).some((p) => p.availability === 'international' && !st.away[p.id]), 'alle Abgestellten zurück');
  // Kontinentalturniere (data/continentalCups.ts) laufen neben WM/EM.
  for (const [kind, year, n] of [['SA', 1975, 10], ['AF', 1976, 8], ['AS', 1976, 6]] as const) {
    const p = st.past?.find((x) => x.kind === kind && x.year === year);
    const conf = { SA: 'CONMEBOL', AF: 'CAF', AS: 'AFC' }[kind];
    ok(p && p.teams.length === n && p.winner && p.result[p.winner] && p.teams.every((c) => confOf(NATION_BY_CODE[c], year) === conf),
      `${kind} ${year}: ${p ? `${p.teams.length} Teams, ${p.matches.length} Spiele, Sieger ${p.winner} (${p.result[p.winner]}) vor ${p.runnerUp}` : 'fehlt'}`);
  }
  // Qualifikationsgruppen (qualification.ts): EM 1976 aus der Gruppenphase, Gastgeber gesetzt.
  const q = (st.quals ?? []).find((x) => x.key === 'EM 1976|UEFA');
  const em76 = st.past?.find((p) => p.kind === 'EM' && p.year === 1976);
  ok(q?.done && q.groups.length === 8 && q.qualified?.length === 4 && em76 && q.qualified.every((c) => em76.teams.includes(c)) && q.fx.every((f) => f.ga != null) && q.fx.filter((f) => f.r >= 1000).length === 8,
    `EM-Qualifikation 1976: ${q ? `${q.groups.length} Gruppen, Viertelfinale Hin und Rück, ${q.fx.length} Spiele, qualifiziert ${q.qualified?.join(', ')}` : 'fehlt'}`);
  const qm = st.windows.flatMap((w) => w.matches).filter((m) => m.stage === 'EM-Qualifikation');
  ok(qm.length > 0 && qm.every((m) => confOf(NATION_BY_CODE[m.a], 1975) === 'UEFA'), `EM-Qualifikationsspiele in den Fenstern: ${qm.length}, nur Europa`);
  const af = (st.quals ?? []).find((x) => x.key.startsWith('AF 1978'));
  ok(af && af.groups.length > 0, `Qualifikation Afrika 1978 läuft: ${af ? `${af.groups.length} Gruppen, ${af.fx.filter((f) => f.ga != null).length}/${af.fx.length} gespielt` : 'fehlt'}`);
  const gc = st.past?.find((x) => x.kind === 'GC' && x.year === 1976);
  ok(gc && gc.teams.length === 7 && gc.winner && !gc.groups.some((gr) => gr.teams.length !== 7), `Golfpokal 1976: ${gc ? `${gc.teams.length} Teams jeder gegen jeden, Sieger ${gc.winner}` : 'fehlt'}`);
  const sa = tournamentEditions(g, 'SA');
  ok(sa.some((e) => e.year === 1975 && e.source === 'past') && sa.some((e) => e.year === 1967 && e.source === 'history' && e.winner === 'URU'), `Südamerika-Ausgaben: ${sa.slice(0, 4).map((e) => `${e.year}/${e.source}`).join(' ')} …`);
  // Einsätze werden verbucht: Südamerikaner der Spielwelt mit Einsätzen (wer berufen wird, hängt vom Zufall des Spielstands ab).
  const sam = (p: { nationality: string }) => confOf(NATION_BY_CODE[p.nationality], 1975) === 'CONMEBOL';
  const bra = Object.values(g.players).filter((p) => sam(p) && p.intl?.tourn?.some((x) => x.t === 'SA 1975'));
  ok(bra.length > 0 || !Object.values(g.players).some((p) => sam(p) && p.overall >= 70), `Südamerikaner mit Einsätzen in der Südamerikameisterschaft 1975: ${bra.length}`);
}
runJobChecks(ok, until >= '1976-06-21');
runNationEraChecks(ok); // aufgelöste Staaten (legt eigene Spiele an – zuletzt)
console.log(fails ? `\n${fails} Fehler.` : '\nNationalmannschaften: alle Prüfungen bestanden.');
process.exit(fails ? 1 : 0);
