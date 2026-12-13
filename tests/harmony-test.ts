// Harmonie zwischen Spielern ohne UI:  npm run test:harmony
// Nachbarn (alle Formationen), Sättigung/Abbau, Stufen und Wirkung, Persönliches, Spielablauf über Wochen
// (gemeinsame Minuten, Speichergröße), Wirkung in der Match-Engine, Determinismus der Ereignisse,
// Migration einer alten Vorlage aus public/saves.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { MatchSim } from '../src/engine/match/sim';
import { FORMATIONS, getFormation } from '../src/data/formations';
import { lineupLinks, neighborsOf } from '../src/engine/lineupLinks';
import {
  GRADE_LABEL, addPairMinutes, dayNo, effectiveGames, emptyHarmony, gradeOf, harmonyOf, linkBoost, pairTuple, playSaturation, playerBoosts, pruneHarmony, validHarmony,
} from '../src/engine/harmony';
import { personalFactors, personalValue, speaks } from '../src/engine/harmonyPersonal';
import { addHarmonyEvent, harmonyTeamEvent, lineupHarmony, migrateHarmony, pairHarmony, playerHarmonyBoost } from '../src/game/harmonyGame';
import type { Game } from '../src/game/state';
import type { Club, Player } from '../src/types';
import { personOf } from '../src/game/person';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };
const reseed = (s: number) => { let seed = s; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; };
const newGame = (): Game => {
  reseed(7);
  return createNewGame({
    managedClubId: 'mgl', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
};

// ---------------------------------------------------------------------------
// 1) Nachbarn
// ---------------------------------------------------------------------------
{
  let bad = '', wideBad = '', gkBad = '';
  for (const f of FORMATIONS) {
    const gk = f.slots.find((s) => s.position === 'TW')!;
    const links = lineupLinks(f.slots, gk.id);
    const pos = new Map(f.slots.map((s) => [s.id, s]));
    for (const s of f.slots) {
      const nb = neighborsOf(links, s.id);
      if (s !== gk && (nb.length < 2 || nb.length > 6)) bad += ` ${f.id}:${s.position}=${nb.length}`;
      // Außenspieler: Partner derselben Seite (Vorder- oder Hintermann), sofern die Formation einen hat
      if (s !== gk && Math.abs(s.x - 50) > 25) {
        const mates = f.slots.filter((o) => o !== s && o !== gk && Math.sign(o.x - 50) === Math.sign(s.x - 50) && Math.abs(o.x - 50) > 12 && Math.abs(o.y - s.y) >= 4);
        if (mates.length && !nb.some((id) => mates.includes(pos.get(id)!))) wideBad += ` ${f.id}:${s.position}`;
      }
    }
    const gkNb = neighborsOf(links, gk.id).map((id) => pos.get(id)!);
    if (!gkNb.length || gkNb.some((o) => !['IV', 'LIB', 'LV', 'RV'].includes(o.position))) gkBad += ` ${f.id}:${gkNb.map((o) => o.position)}`;
    if (links.some((l) => l.dist > 0.42 * 105 + 0.05 && !l.wide)) bad += ` ${f.id}:zu-weit`;
  }
  check(!bad, `alle ${FORMATIONS.length} Formationen: jeder Feldspieler hat zwei bis sechs Nachbarn${bad}`);
  check(!wideBad, `Außenspieler sind mit ihrem Seitenpartner verbunden${wideBad}`);
  check(!gkBad, `Torwart hängt nur an Verteidigern, nie am Sturm${gkBad}`);
  for (const id of ['4-3-3', '4-4-2', '3-5-2', '5-3-2', '5-4-1', 'libero-1-4-3-2', 'libero-1-3-3-3']) check(getFormation(id).id === id, `Formation ${id} geprüft`);
  const f = getFormation('4-4-2');
  const has = (links: ReturnType<typeof lineupLinks>, a: string, b: string) => links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  const l442 = lineupLinks(f.slots, 's1');
  check(has(l442, 's2', 's6') && has(l442, 's5', 's9') && l442.find((l) => l.a === 's2' && l.b === 's6')?.wide === true, '4-4-2: Außenverteidiger ↔ Außenmittelfeld als Seitenpartner markiert');
  check(has(l442, 's3', 's4') && has(l442, 's1', 's3') && has(l442, 's1', 's4') && !has(l442, 's1', 's10'), '4-4-2: Innenverteidiger untereinander und mit dem Torwart, Torwart nicht mit dem Sturm');
  // frei verschobene Slots: Ergebnis hängt nur von den Lagen ab, Reihenfolge der Eingabe egal
  const moved = f.slots.map((s) => (s.id === 's6' ? { ...s, x: 8, y: 30 } : s));
  const a = lineupLinks(moved, 's1'), b = lineupLinks([...moved].reverse(), 's1');
  const norm = (ls: typeof a) => ls.map((l) => [l.a, l.b].sort().join('-')).sort().join(',');
  check(norm(a) === norm(b) && has(a, 's2', 's6'), 'frei verschobener Slot: gleiche Verbindungen bei anderer Reihenfolge, Seitenpartner bleibt');
  check(lineupLinks(f.slots.slice(0, 1)).length === 0 && lineupLinks(f.slots.slice(0, 10), 's1').length > 10, 'ein Spieler = keine Verbindung; zehn Spieler (Platzverweis) funktionieren');
}

// ---------------------------------------------------------------------------
// 2) Sättigung, Abbau, Stufen, Wirkung
// ---------------------------------------------------------------------------
{
  const s10 = playSaturation(10), s30 = playSaturation(30), s90 = playSaturation(90);
  check(s10 > 25 && s10 < 32 && s30 > 60 && s30 < 66 && s90 > 93 && s30 - s10 > s90 - s30, `Sättigung: 10 Spiele ${s10.toFixed(0)}, 30 ${s30.toFixed(0)}, 90 ${s90.toFixed(0)} – die ersten bringen am meisten`);
  check(effectiveGames(100, 100) === 10 && Math.abs(effectiveGames(100, 0) - 3.5) < 1e-9, 'nebeneinander zählt voll, sonst ein gutes Drittel');
  check(gradeOf(78, false) === 'blind' && gradeOf(77, false) === 'gut' && gradeOf(62, false) === 'gut' && gradeOf(61, false) === 'okay' && gradeOf(36, false) === 'okay' && gradeOf(35, false) === 'fremd' && gradeOf(95, true) === 'reibung', 'Stufen: Blind ab 78, Gut ab 62, Okay ab 36, sonst Fremd; Reibung schlägt alles');
  check(gradeOf(90, false, 80, 70) === 'gut' && gradeOf(90, false, 95, 52) === 'gut' && gradeOf(90, false, 95, 45) === 'okay' && gradeOf(70, false, 50, 70) === 'okay' && gradeOf(90, false, 95, 60) === 'blind',
    'Gut/Blind nur mit genug Spielen nebeneinander und ohne menschliche Hürde; Blind braucht eine persönliche Bindung');
  check(Object.values(GRADE_LABEL).join() === 'Blind,Gut,Okay,Fremd,Reibung', 'Stufen heißen Blind, Gut, Okay, Fremd, Reibung');
  check(linkBoost(95, false) === 0.03 && linkBoost(78, false) === 0.025 && linkBoost(62, false) === 0.01 && Math.abs(linkBoost(77, false) - 0.02) < 1e-9 && Math.abs(linkBoost(50, false)) < 0.001 && linkBoost(20, false) === -0.01 && linkBoost(90, true) === -0.03, 'Wirkung je Verbindung: Blind bis +3 %, Gut +1…+2 %, Okay ≈ 0, Fremd bis −1 %, Reibung −3 %');
  check(Math.abs(linkBoost(90, false, 'okay') - 0.004) < 1e-9, 'gedeckelte Stufe wirkt wie das obere Ende ihrer Stufe');
  let mono = true; for (let v = 1; v <= 100; v++) if (linkBoost(v, false) < linkBoost(v - 1, false)) mono = false;
  check(mono, 'Wirkung steigt stetig mit dem Wert');
  const pb = playerBoosts([{ a: 'x', b: 'y', boost: 0.03 }, { a: 'x', b: 'z', boost: -0.01 }, { a: 'y', b: 'z', boost: -0.03 }]);
  check(Math.abs(pb.x - 1.01) < 1e-9 && pb.y === 1 && Math.abs(pb.z - 0.98) < 1e-9, 'Faktor je Spieler = Mittelwert seiner Verbindungen');
  // Speicher: Nachbar-Minuten doppelt, Abbau, Abgänge
  const st = emptyHarmony('1975-08-01');
  const d0 = dayNo('1975-08-01');
  for (let i = 0; i < 10; i++) { addPairMinutes(st, 'a', 'b', 90, 90, d0 + i * 7); addPairMinutes(st, 'a', 'c', 90, 0, d0 + i * 7); }
  const ab = pairTuple(st, 'a', 'b')!, ac = pairTuple(st, 'a', 'c')!;
  check(ab[0] === 100 && ab[1] === 100 && ac[0] === 100 && ac[1] === 0, 'zehn Spiele: Speicher hält alle gemeinsamen Spiele und davon die nebeneinander');
  addPairMinutes(st, 'a', 'c', 90, 0, d0 + 63 + 150 + 900);
  check(pairTuple(st, 'a', 'c')![0] < 50 && pairTuple(st, 'a', 'c')![0] > 40, 'lange Pause: gemeinsame Spiele verblassen (≈ ein Drittel je Jahr), neue kommen dazu');
  pruneHarmony(st, ['a', 'b'], d0 + 2000);
  check(!!pairTuple(st, 'a', 'b') && !pairTuple(st, 'a', 'c') && !st.r.includes('c'), 'Abgang: Paare des Spielers werden gelöscht, die übrigen bleiben');
  addPairMinutes(st, 'a', 'd', 90, 0, d0 + 2000);
  check(st.r.indexOf('d') === 2 && !!pairTuple(st, 'a', 'd') && pairTuple(st, 'a', 'b')![0] === 100, 'frei gewordene Kader-Nummer wird neu vergeben, alte Paare unberührt');
}

// ---------------------------------------------------------------------------
// 3) Neues Spiel: Vorbelegung, Persönliches, Schnittstelle
// ---------------------------------------------------------------------------
const g = newGame();
const me = g.clubs.mgl;
const P = g.players;
{
  const all = Object.values(g.clubs).filter((c) => c.playerIds?.length >= 11);
  check(all.every((c) => validHarmony(c.harmony)), `neues Spiel: alle ${all.length} Vereine mit Kader haben einen Harmonie-Speicher`);
  const lh = lineupHarmony(g, 'mgl');
  check(lh.pairs.length >= 17 && lh.pairs.length <= 26 && lh.pairs.every((p) => p.reasons.length >= 1 && p.reasons.length <= 3 && p.reasons.every((r) => /[.!]$/.test(r) && !/undefined|NaN/.test(r))), `lineupHarmony: ${lh.pairs.length} Paare, je ein bis drei Sätze`);
  const dist: Record<string, number> = {};
  for (const p of lh.pairs) dist[p.grade] = (dist[p.grade] ?? 0) + 1;
  console.log(`     eigene Startelf: Mittel ${lh.mean} (${GRADE_LABEL[lh.grade]}), Wirkung ${lh.effectPct} %, Stufen ${JSON.stringify(dist)}`);
  for (const p of lh.pairs.slice(0, 4)) console.log(`     ${P[p.a].lastName}–${P[p.b].lastName}: ${GRADE_LABEL[p.grade]} [${p.parts.play}/${p.parts.past}/${p.parts.personal}] ${p.reasons.join(' ')}`);
  const pb = playerHarmonyBoost(g, 'mgl');
  check(Object.keys(pb).length === 11 && Object.values(pb).every((v) => v >= 0.97 && v <= 1.03), 'playerHarmonyBoost: elf Spieler, Faktor zwischen 0,97 und 1,03');
  const [x, y] = [lh.pairs[0].a, lh.pairs[0].b];
  const p1 = pairHarmony(g, x, y)!, p2 = pairHarmony(g, y, x)!;
  check(p1.value === p2.value && p1.grade === p2.grade && Math.abs(p1.value - (0.55 * p1.parts.play + 0.15 * p1.parts.past + 0.3 * p1.parts.personal)) <= 1.5, 'pairHarmony: symmetrisch, Wert = 55 % Zusammenspiel + 15 % Vergangenheit + 30 % Persönliches');
  check(pairHarmony(g, x, Object.values(g.clubs).find((c) => c.id !== 'mgl' && c.playerIds?.length)!.playerIds[0]) === null, 'pairHarmony: Spieler verschiedener Vereine → null');
  const before = JSON.stringify(me.harmony);
  lineupHarmony(g, 'mgl'); pairHarmony(g, x, y);
  check(JSON.stringify(me.harmony) === before, 'Lesefunktionen ändern den Speicher nicht');
  // Persönliches
  const A = P[me.playerIds[0]], B = P[me.playerIds[1]];
  const clone = (p: Player, o: Partial<Player>, attrs: Partial<Player['attributes']> = {}, dev: Partial<Player['development']> = {}): Player =>
    ({ ...p, ...o, attributes: { ...p.attributes, ...attrs }, development: { ...p.development, ...dev }, persona: undefined });
  const base = { land: 'Deutsch', yearsA: 5, yearsB: 5 };
  const bra = clone(A, { id: 'tst_bra', nationality: 'BRA' }), ger = clone(B, { id: 'tst_ger', nationality: 'GER' });
  const f0 = personalFactors({ ...base, a: bra, b: ger, yearsA: 0 }), f2 = personalFactors({ ...base, a: bra, b: ger, yearsA: 3.2 });
  check(f0.some((f) => f.key === 'sprache' && f.pts <= -20) && !f2.some((f) => f.key === 'sprache'), 'Sprache: neu im Land = deutlicher Abzug, nach gut zwei Jahren keiner mehr');
  check(speaks(bra, 'Deutsch', 1) > 0.3 && speaks(bra, 'Deutsch', 1) < 0.8 && speaks(clone(A, { nationality: 'AUT' }), 'Deutsch', 0) === 1, 'Sprache wächst mit der Zeit; gleicher Sprachraum zählt als Muttersprache');
  check(personalFactors({ ...base, a: bra, b: clone(B, { id: 'tst_por', nationality: 'POR' }), yearsA: 0, yearsB: 0 }).some((f) => f.key === 'landsleute' && f.pts > 0), 'gleicher Sprachraum in der Fremde verbindet');
  const old = clone(A, { id: 'tst_old', age: 32, naturalPosition: 'IV', nationality: 'GER' }, { leadership: 80, teamwork: 70 }, { professionalism: 75 });
  const kid = clone(B, { id: 'tst_kid', age: 19, naturalPosition: 'IV', nationality: 'GER' }, {}, { professionalism: 60 });
  check(personalFactors({ ...base, a: old, b: kid }).some((f) => f.key === 'mentor' && f.pts === 12 && f.text.includes(old.lastName)), 'Mentor: Erfahrener und Junger auf verwandter Position');
  check(!personalFactors({ ...base, a: clone(old, {}, {}, { professionalism: 30 }), b: kid }).some((f) => f.key === 'mentor'), 'kein Mentor ohne Vorbild-Charakter');
  const pro = clone(A, { id: 'tst_pro', nationality: 'GER' }, {}, { professionalism: 85 }), lazy = clone(B, { id: 'tst_lazy', nationality: 'GER' }, {}, { professionalism: 25 });
  check(personalFactors({ ...base, a: pro, b: lazy }).some((f) => f.key === 'profi' && f.pts < 0), 'Musterprofi und Lebemann reiben sich');
  const hot1 = clone(A, { id: 'tst_h1', nationality: 'GER' }, { aggression: 90, composure: 30 }), hot2 = clone(B, { id: 'tst_h2', nationality: 'GER' }, { aggression: 88, composure: 35 });
  const calm1 = clone(A, { id: 'tst_c1', nationality: 'GER' }, { aggression: 30, composure: 80 }, { professionalism: 60 }), calm2 = clone(B, { id: 'tst_c2', nationality: 'GER' }, { aggression: 35, composure: 75 }, { professionalism: 62 });
  check(personalFactors({ ...base, a: hot1, b: hot2 }).some((f) => f.key === 'hitzkopf') && personalFactors({ ...base, a: calm1, b: calm2 }).some((f) => f.key === 'ruhig' && f.pts > 0), 'zwei Hitzköpfe reiben sich, zwei ruhige Typen passen');
  const r1 = clone(A, { id: 'tst_r1', nationality: 'GER', naturalPosition: 'TW', overall: 70, age: 27 }), r2 = clone(B, { id: 'tst_r2', nationality: 'GER', naturalPosition: 'TW', overall: 69, age: 25 });
  r1.persona = { ...(clone(A, {}).persona as any), v: 1, ehrgeiz: 70, loyalitaet: 50, geld: 50, heimat: 50, abenteuer: 50, rampenlicht: 50, familie: 50 };
  r2.persona = { ...r1.persona! };
  check(personalFactors({ ...base, a: r1, b: r2 }).some((f) => f.key === 'konkurrenz') && !personalFactors({ ...base, a: r1, b: r2, bothPlay: true }).some((f) => f.key === 'konkurrenz'), 'Konkurrenz um denselben Platz – nicht, wenn beide spielen');
  {
    const ids = me.playerIds;
    let found: [string, string] | null = null, n = 0, tot = 0;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const f = personalFactors({ ...base, a: P[ids[i]], b: P[ids[j]] }); tot++;
      if (f.some((x) => x.key === 'draht')) { n++; found ??= [ids[i], ids[j]]; }
    }
    const ph0 = found && pairHarmony(g, found[0], found[1]);
    check(!!ph0 && ph0.parts.play >= 80 && (ph0.grade === 'gut' || ph0.grade === 'blind' || ph0.grade === 'okay') && /Draht/.test(ph0.reasons[0]) && n / tot > 0.01 && n / tot < 0.12,
      `Sofort-Draht: ${n} von ${tot} Paaren (${(100 * n / tot).toFixed(1)} %), harmonieren sofort (${ph0 ? GRADE_LABEL[ph0.grade] : '–'}), Grund zuerst`);
  }
  check(personalValue([]) === 50 && personalValue([{ key: 'x', pts: -80, text: '' }]) === 0, 'Persönliches: Grundwert 50 (neutral), begrenzt auf 0–100');
  // Streit → Reibung, Nachricht, Schlichten
  const [s1, s2] = [P[x], P[y]];
  const msgs0 = personOf(g).messages.length;
  check(addHarmonyEvent(g, me, s1, s2, 's', 'kritik', g.calendar.currentDate, 90), 'Streit lässt sich eintragen');
  const ph = pairHarmony(g, x, y)!;
  check(ph.grade === 'reibung' && ph.feud && ph.boost === -0.03 && /^Streit nach öffentlicher Kritik im /.test(ph.reasons[0]), `Streit → Stufe Reibung, −3 %, Grund zuerst: „${ph.reasons[0]}“`);
  check(personOf(g).messages.length === msgs0 + 1 && /Streit/.test(personOf(g).messages[0].subject), 'Nachricht an den eigenen Verein bei Streit zwischen Stammspielern');
  check(!addHarmonyEvent(g, me, s1, s2, 's', 'rangelei', g.calendar.currentDate, 90), 'kein zweites Ereignis für dasselbe Paar');
  let settled = false;
  for (let i = 0; i < 12 && !settled; i++) { harmonyTeamEvent(g, `1975-09-${String(10 + i).padStart(2, '0')}`); settled = !pairHarmony(g, x, y)!.feud; }
  check(settled, 'Mannschaftsabend legt den Streit bei (spätestens nach einigen Anläufen bzw. durch Verkürzen)');
  me.harmony!.e = undefined; me.harmony!.n = undefined;
  check(addHarmonyEvent(g, me, s1, s2, 'f', 'zimmer', g.calendar.currentDate) && pairHarmony(g, x, y)!.parts.personal > ph.parts.personal + 30, 'Freundschaft hebt das Persönliche');
  me.harmony!.e = undefined; me.harmony!.n = undefined;
}

// ---------------------------------------------------------------------------
// 4) Wirkung in der Match-Engine
// ---------------------------------------------------------------------------
{
  const others = Object.values(g.clubs).filter((c) => c.id !== 'mgl' && c.playerIds?.length >= 14);
  const opp = others[0];
  const sim = new MatchSim(opp, others[1], P, { year: 1975, seed: 5, date: g.calendar.currentDate });
  const hfs = sim.home.players.filter((m) => m.started).map((m) => m.hf ?? 1);
  const want = playerHarmonyBoost(g, opp.id);
  const same = sim.home.players.filter((m) => m.started).every((m) => Math.abs((m.hf ?? 1) - (want[m.id] ?? 1)) < 0.004);
  check(hfs.length === 11 && hfs.every((v) => v >= 0.97 && v <= 1.03) && hfs.some((v) => v !== 1), `Engine: jeder Startspieler trägt seinen Harmonie-Faktor (${Math.min(...hfs).toFixed(3)} … ${Math.max(...hfs).toFixed(3)})`);
  check(same, 'Engine und playerHarmonyBoost liefern denselben Faktor');
  // Blind gegen Fremd: dieselben zwei Mannschaften, einmal mit vollem Speicher und lauter Freundschaften (Blind
  // verlangt seit 12/2026 auch eine persönliche Bindung), einmal mit leerem Speicher der Heimelf
  const run = (mode: 'blind' | 'fremd' | 'echt', n: number) => {
    const keep = opp.harmony;
    let pts = 0, gf = 0, ga = 0;
    for (let i = 0; i < n; i++) {
      if (mode !== 'echt') {
        const st = emptyHarmony(mode === 'blind' ? '1960-01-01' : '1975-09-06');
        if (mode === 'blind') for (const a of opp.playerIds) for (const b of opp.playerIds) if (a < b) { addPairMinutes(st, a, b, 90 * 300, 90 * 300, dayNo('1975-09-01')); (st.e ??= []).push({ a, b, k: 'f', c: 'erfolg', d: dayNo('1975-08-01') }); }
        opp.harmony = st;
      }
      const s = new MatchSim(opp, others[1], P, { year: 1975, seed: 1000 + i, date: '1975-09-06' });
      while (!s.finished) s.step();
      const [h, a] = s.score();
      pts += h > a ? 3 : h === a ? 1 : 0; gf += h; ga += a;
    }
    opp.harmony = keep;
    return { ppg: pts / n, gd: (gf - ga) / n };
  };
  const N = Number(process.env.N ?? 500);
  const hi = run('blind', N), lo = run('fremd', N);
  console.log(`     ${N} Spiele: Heimelf mit vollem Zusammenspiel ${hi.ppg.toFixed(2)} Punkte/Spiel, Tordifferenz ${hi.gd.toFixed(2)} · ohne gemeinsame Spiele ${lo.ppg.toFixed(2)}, ${lo.gd.toFixed(2)}`);
  check(hi.gd > lo.gd && hi.gd - lo.gd < 0.6, 'eingespielte Elf schneidet besser ab als eine fremde – klein, aber spürbar');
}

// ---------------------------------------------------------------------------
// 5) Spielablauf, Determinismus, Speichergröße
// ---------------------------------------------------------------------------
{
  const play = (days: number) => {
    const gg = newGame();
    (gg as any).simAutoManage = true;
    for (let i = 0; i < days; i++) processDay(gg, HEADLESS_UI);
    return gg;
  };
  const DAYS = Number(process.env.DAYS ?? 120);
  const a = play(DAYS), b = play(DAYS);
  const ev = (x: Game) => JSON.stringify(Object.values(x.clubs).map((c) => [c.id, c.harmony?.e ?? [], c.harmony?.p ?? {}]));
  check(ev(a) === ev(b), `Determinismus: zwei Läufe über ${DAYS} Tage mit gleichem Seed – gleiche Paare und Ereignisse`);
  const mine = a.clubs.mgl.harmony!;
  const pairs = Object.keys(mine.p).length;
  const top = Object.values(mine.p).sort((x, y) => y[0] - x[0])[0];
  check(pairs > 60 && pairs < 420 && top[0] > 30, `eigener Verein nach ${DAYS} Tagen: ${pairs} Paare, meiste gemeinsame Spiele ${(top[0] / 10).toFixed(1)}`);
  const whole = JSON.stringify(a).length;
  const harm = Object.values(a.clubs).reduce((s, c) => s + (c.harmony ? JSON.stringify(c.harmony).length + 11 : 0), 0);
  const n = Object.values(a.clubs).filter((c) => c.harmony).length;
  console.log(`     Speicher: ${n} Vereine, Harmonie ${(harm / 1024).toFixed(0)} KB von ${(whole / 1048576).toFixed(2)} MB = ${(harm / whole * 100).toFixed(2)} %`);
  check(harm / whole < 0.03, 'Harmonie belegt weniger als drei Prozent des Spielstands');
  const events = Object.values(a.clubs).flatMap((c) => c.harmony?.e ?? []);
  console.log(`     Ereignisse nach ${DAYS} Tagen: ${events.filter((e) => e.k === 's').length} Streit, ${events.filter((e) => e.k === 'f').length} Freundschaft (alle Vereine)`);
  const lh = lineupHarmony(a, 'mgl');
  console.log(`     eigene Startelf danach: Mittel ${lh.mean} (${GRADE_LABEL[lh.grade]}), Wirkung ${lh.effectPct} %`);
  // Speichern → Laden: gleiche Harmonie
  const copy: Game = JSON.parse(JSON.stringify(a));
  prepareLoadedGame(copy);
  check(JSON.stringify(lineupHarmony(copy, 'mgl')) === JSON.stringify(lineupHarmony(a, 'mgl')), 'Speichern → Laden: Harmonie unverändert, Migration fasst bestehende Speicher nicht an');
}

// ---------------------------------------------------------------------------
// 6) Migration einer alten Vorlage
// ---------------------------------------------------------------------------
{
  const file = process.env.SAVE ?? 'public/saves/test-1990.txt';
  const txt = readFileSync(file, 'utf8');
  const raw = JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4)) : txt);
  const old: Game = raw.game ?? raw;
  for (const c of Object.values(old.clubs) as Club[]) delete c.harmony; // Vorlage auf den Stand vor der Harmonie bringen
  prepareLoadedGame(old);
  const all = (Object.values(old.clubs) as Club[]).filter((c) => !c.guest && c.playerIds?.length >= 11);
  check(all.length > 10 && all.every((c) => validHarmony(c.harmony)), `alte Vorlage (${file.split('/').pop()}): ${all.length} Vereine nachgerüstet`);
  const lh = lineupHarmony(old, old.managedClubId);
  const dist: Record<string, number> = {};
  for (const p of lh.pairs) dist[GRADE_LABEL[p.grade]] = (dist[GRADE_LABEL[p.grade]] ?? 0) + 1;
  console.log(`     eigene Startelf: Mittel ${lh.mean} (${GRADE_LABEL[lh.grade]}), ${JSON.stringify(dist)}`);
  for (const p of lh.pairs.slice(0, 3)) console.log(`     ${old.players[p.a].lastName}–${old.players[p.b].lastName}: ${GRADE_LABEL[p.grade]} – ${p.reasons.join(' ')}`);
  check(lh.pairs.length >= 15 && lh.mean >= 45 && lh.pairs.some((p) => p.parts.play >= 60), 'Vorbelegung: eine eingespielte Stammelf startet nicht bei null');
  const snap = JSON.stringify(old.clubs[old.managedClubId].harmony);
  migrateHarmony(old);
  check(JSON.stringify(old.clubs[old.managedClubId].harmony) === snap, 'Migration ist idempotent');
  let ok = true;
  try { for (let i = 0; i < 10; i++) processDay(old, HEADLESS_UI); } catch (e) { ok = false; console.log(e); }
  check(ok, 'alte Vorlage läuft nach der Nachrüstung zehn Tage weiter');
}

console.log(fails ? `\n${fails} Fehler` : '\nHarmonie: alle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
