// =============================================================================
// Pressekonferenzen ohne UI: eine Saison (Start 1975, optional anderes Jahr) über
// den Tagesablauf; vor jedem fälligen eigenen Spiel und nach jedem Spiel wird wie
// in der Oberfläche geprüft, ob eine Runde fällig ist, zufällig geantwortet und
// abgeschlossen. Prüft: Anzahl je Saison, keine offenen Platzhalter, kurze Texte,
// Abwechslung (kaum gleiche Fragen hintereinander), Wirkung kommt an, Modus „aus“.
//   npm run test:pressconf [startjahr=1975]
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { dueConference, pressFreqOf, setPressFreq, type PcMode } from '../src/game/pressConf';
import { applyAnswer, finishConference } from '../src/game/pressConf/apply';
import { BUILTIN_PRESS } from '../src/data/pressConf/pool';
import { checkQuestion } from '../src/game/pressConf/conditions';
import { Game } from '../src/game/state';
import { checkSituations, moodClash } from './press-conf-situations';
import { personOf } from '../src/game/person';
import { exactText, setLanguage } from '../src/i18n';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };

// --- Vorlagen: jede Frage hat Fassungen, ≥ 3 Antworten mit Fassungen, Platzhalter passen --------
const bad = BUILTIN_PRESS.flatMap(checkQuestion);
for (const e of bad.slice(0, 30)) ok(false, `Vorlage ${e}`);
ok(bad.length === 0, `Vorlagen fehlerfrei (${bad.length} Fehler)`);
const ids = BUILTIN_PRESS.map((q) => q.id);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
ok(dup.length === 0, `${ids.length} Fragen-Vorlagen, IDs eindeutig ${dup.length ? dup.join(', ') : ''}`);
const asks = BUILTIN_PRESS.reduce((a, q) => a + q.ask.length, 0);
const answers = BUILTIN_PRESS.reduce((a, q) => a + q.answers.length, 0);
const says = BUILTIN_PRESS.reduce((a, q) => a + q.answers.reduce((b, x) => b + x.say.length, 0), 0);
console.log(`     Pool: ${ids.length} Fragen, ${asks} Fragefassungen, ${answers} Antworten, ${says} Antwortfassungen`);
const KNOWN = new Set(['gegner', 'verein', 'stadt', 'gstadt', 'trainer', 'platz', 'gplatz', 'wettbewerb', 'ergebnis', 'spieltag', 'punkte', 'letztes', 'hinspiel', 'spieler', 'n']);
for (const q of BUILTIN_PRESS) {
  const all = [...q.ask, ...q.answers.flatMap((a) => [...a.say, ...(a.react ?? []), ...(a.head ?? [])])].join(' ');
  for (const m of all.matchAll(/\{(\w+)\}/g)) if (!KNOWN.has(m[1])) ok(false, `Vorlage ${q.id}: unbekannter Platzhalter {${m[1]}}`);
  if (/\{letztes\}/.test(all) && !q.when?.last) ok(false, `Vorlage ${q.id}: {letztes} ohne when.last`);
  if (/\{hinspiel\}/.test(all) && !q.when?.firstLeg) ok(false, `Vorlage ${q.id}: {hinspiel} ohne when.firstLeg`);
  if (/\{ergebnis\}/.test(all) && q.phase !== 'post') ok(false, `Vorlage ${q.id}: {ergebnis} vor dem Spiel`);
}

// --- Antworten passen zur Frage (Wunsch Pascal 12/2026) ----------------------------------------
// Fassungen einer Frage werden frei mit den Antwortfassungen kombiniert: Jede Antwort muss also auf
// jede Fragefassung passen. Prüfbar: Ja/Nein-Antworten nur, wenn alle Fassungen Ja/Nein-Fragen sind
// (keine W-Frage, kein „A oder B?“). Dazu: keine Drei-Punkte-Regel vor 1995, keine Familie des Managers.
const W_WORD = /^(Wie|Was|Wer|Wen|Wem|Wessen|Welche[rsnm]?|Wo|Wohin|Woher|Wann|Warum|Wieso|Weshalb|Wozu|Wo[rh]?[a-zäöü]+)\b/;
const lastSentence = (t: string) => t.split(/(?<=[.!:])\s+/).pop() ?? t;
const isYesNo = (t: string) => { const l = lastSentence(t); return !W_WORD.test(l) && !/\boder\b/.test(l); };
const YES_NO = /^(Ja|Nein|Natürlich|Doch|Klar|Selbstverständlich|Absolut|Sicher)\b[.,!]/;
let fit = 0;
for (const q of BUILTIN_PRESS) {
  const open = q.ask.filter((a) => !isYesNo(a));
  for (const a of q.answers) for (const s of a.say) {
    if (open.length && YES_NO.test(s)) { fit++; ok(false, `Vorlage ${q.id}: „${s}“ antwortet mit Ja/Nein auf „${open[0]}“`); }
    if ((q.when?.years?.[0] ?? 1975) < 1995 && q.id !== 'e75_zwei_punkte' && /drei Punkte|zwei Punkte verloren|zwei verloren/i.test(s)) { fit++; ok(false, `Vorlage ${q.id}: Drei-Punkte-Regel vor 1995: „${s}“`); }
    if (/\b[Mm]eine[rmn]? (Familie|Frau|Mann|Mutter|Vater|Eltern|Oma|Opa|Kinder|Tochter|Sohn|Schwester|Bruder|Verwandtschaft)\b/.test(s)) { fit++; ok(false, `Vorlage ${q.id}: Familie des Managers: „${s}“`); }
  }
}
ok(fit === 0, `Antworten passen zu allen Fragefassungen (${fit} Fehler)`);

// --- Fragen passen zur Lage (Ergebnis, Verlauf, Serie, Tabelle) – tests/press-conf-situations.ts
checkSituations(ok);
// Englisch (Wunsch Pascal 12/2026): jeder Text des Pools hat eine englische Fassung mit denselben Platzhaltern.
{
  await setLanguage('en');
  const marks = (t: string) => [...t.matchAll(/\{([a-z]+)\}/g)].map((m) => m[1]).sort().join(',');
  let miss = 0, n = 0;
  for (const q of BUILTIN_PRESS) for (const t of [...q.ask, ...q.answers.flatMap((a) => [...a.say, ...(a.head ?? []), ...(a.react ?? [])])]) {
    n++; const en = exactText(t);
    if (!en || marks(en) !== marks(t)) { miss++; if (miss <= 10) console.log(`     ${q.id}: ${en ? 'Platzhalter' : 'fehlt'}: „${t}“`); }
  }
  ok(miss === 0, `Englisch: ${n - miss} von ${n} Texten übersetzt, Platzhalter gleich`);
  await setLanguage('de');
}

function run(mode: PcMode, startYear: number) {
  seed = 1975;
  const g: Game = createNewGame({
    managedClubId: 'fra', startYear,
    manager: { name: 'Pascal Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  } as any);
  (g as any).simAutoManage = true;
  setPressFreq(g, mode);
  const held: { date: string; title: string; qs: string[]; phase: string }[] = [];
  let open = 0, msgs = 0, stale = 0, clash = 0;
  let lastId = '';
  const handle = (due: ReturnType<typeof findOwnMatchDue>) => {
    const c = dueConference(g, due, mode);
    if (!c) return;
    if (c.phase === 'post') {
      // Runde nach dem Spiel gehört zum zuletzt gespielten Spiel, und ihre Texte passen zum Ergebnis
      if (c.matchId !== lastId) { stale++; ok(false, `Runde nach dem Spiel zu einem älteren Spiel (${c.matchId} statt ${lastId})`); }
      const [h, a] = (c.score ?? '').split(':').map(Number);
      const mine = c.homeId === g.managedClubId ? h - a : a - h;
      const res = mine > 0 ? 'w' : mine < 0 ? 'l' : null;
      if (res) for (const q of c.questions) for (const t of [q.text, ...q.answers.map((x) => x.text)]) {
        const why = moodClash(t, res);
        if (why) { clash++; ok(false, `Runde ${c.sub}: ${q.id}: ${why}: „${t}“`); }
      }
    }
    const picks = c.questions.map((q, i) => {
      const ai = Math.floor(Math.random() * q.answers.length);
      applyAnswer(g, c, i, q.answers[ai]);
      return ai;
    });
    for (const q of c.questions) for (const t of [q.text, ...q.answers.flatMap((a) => [a.text, a.react, a.head])]) if (/\{\w+\}/.test(t)) open++;
    const before = personOf(g).messages[0];
    finishConference(g, c, picks, false);
    msgs += personOf(g).messages[0] !== before && personOf(g).messages[0].category === 'media' ? 1 : 0;
    held.push({ date: g.calendar.currentDate, title: c.title, qs: c.questions.map((q) => q.id), phase: c.phase });
  };
  let n = 0, games = 0, skip = false;
  while (!CalendarEngine.isSeasonOver(g.calendar) && n++ < 1200) {
    const went = processDay(g, ui);
    if (!went) {
      const due = findOwnMatchDue(g);
      // Jedes vierte Spiel ohne Runde danach (Fenster übersprungen): die Vormerkung darf nicht zum nächsten Spiel wandern
      // (und vor dem nächsten Spiel keine Runde): Die Vormerkung darf nicht zum nächsten Spiel wandern.
      if (due) { if (!skip) handle(due); quickSimOwnMatch(g, due); lastId = due.matchId; skip = ++games % 4 === 0; if (!skip) handle(null); processDay(g, ui); }
    }
  }
  const bets = personOf(g).messages.filter((m) => /Wort gehalten|gelohnt|Große Worte|erinnert an deine Worte/.test(m.subject)).length;
  return { g, held, open, msgs, bets, stale, clash };
}

const year = Number(process.argv[2]) || 1975;
const r = run('occasional', year);
console.log(r.held.map((h) => `  ${h.date} ${h.phase === 'pre' ? 'vor ' : 'nach'} ${h.title.padEnd(28)} ${h.qs.join(', ')}`).join('\n'));
ok(r.held.length >= 4 && r.held.length <= 22, `Saison ${year}: ${r.held.length} Pressekonferenzen (Ziel 4–22)`);
ok(r.open === 0, `keine offenen Platzhalter (${r.open})`);
ok(r.stale === 0 && r.clash === 0, `Runden nach dem Spiel gehören zum letzten Spiel und passen zum Ergebnis (${r.stale} alt, ${r.clash} Widersprüche)`);
ok(r.msgs === r.held.length, `jede Runde gibt eine Meldung im Newscenter (${r.msgs})`);
ok(r.bets >= 1, `mutige Antworten werden nach dem Spiel abgerechnet (${r.bets} Meldungen in den letzten 80)`);
let repeats = 0;
for (let i = 1; i < r.held.length; i++) repeats += r.held[i].qs.filter((q) => r.held[i - 1].qs.includes(q)).length;
const all = r.held.flatMap((h) => h.qs);
ok(repeats <= Math.ceil(r.held.length / 3), `kaum gleiche Fragen in aufeinanderfolgenden Runden (${repeats})`);
ok(new Set(all).size >= Math.min(12, all.length * 0.5), `Abwechslung: ${new Set(all).size} verschiedene Fragen bei ${all.length} gestellten`);
const many = run('frequent', year);
ok(many.held.length > r.held.length * 1.4, `„Häufig“: ${many.held.length} statt ${r.held.length} (Gelegentlich)`);
ok(many.open === 0 && many.stale === 0 && many.clash === 0, `„Häufig“: Platzhalter/Lage sauber (${many.open}/${many.stale}/${many.clash})`);
let manyRepeats = 0;
for (let i = 1; i < many.held.length; i++) manyRepeats += many.held[i].qs.filter((q) => many.held[i - 1].qs.includes(q)).length;
ok(manyRepeats <= Math.ceil(many.held.length / 3), `„Häufig“: kaum gleiche Fragen hintereinander (${manyRepeats})`);
// Alte Stände ohne Wert und alte Einstellungen laufen auf „Gelegentlich“
ok(pressFreqOf(undefined) === 'occasional' && pressFreqOf('normal') === 'occasional' && pressFreqOf('gross') === 'occasional' && pressFreqOf('aus') === 'off', 'alte Werte → Gelegentlich bzw. Aus');
const off = run('off', year);
ok(off.held.length === 0, `„Aus“: keine Pressekonferenz (${off.held.length})`);

console.log(fails ? `\n${fails} Fehler` : '\nAlles OK');
process.exit(fails ? 1 : 0);
