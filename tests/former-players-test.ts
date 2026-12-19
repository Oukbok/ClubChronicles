// Ehemalige Spieler (game/formerPlayers.ts, Wunsch Pascal 12/2026): Wer geehrt ist oder eine
// bemerkenswerte Karriere hatte, bleibt nach dem Karriereende mit dem Stand seines letzten Tages
// als Spieler abrufbar (Werte, Statistik, Entwicklung); Kennungswechsel (Verkauf ins Ausland,
// Verein verlässt die Spielerliga) lösen sich auf. Lädt die 50-Jahre-Vorlage und spielt bis
// über den Saisonwechsel.
//   npm run test:former          (SAVE=… für einen anderen Spielstand)
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, type DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import type { Game } from '../src/game/state';
import { currentPlayerId, formerState, honourIndex, MAX_WORLD } from '../src/game/formerPlayers';
import { isRetired, profileOf } from '../src/game/formerProfile';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const file = process.env.SAVE ?? 'public/saves/test-2020.txt';
const raw = readFileSync(file, 'utf8');
const slot = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = slot.game as Game;
prepareLoadedGame(g);
(g as any).simAutoManage = true;
if (process.env.WATCH) g.players = new Proxy(g.players, { deleteProperty(t, k) { if (k === process.env.WATCH) console.log("DELETE", g.calendar.currentDate, new Error().stack?.split("\n").slice(2, 7).join(" | ")); return Reflect.deleteProperty(t, k); } });

const ui: DayUi = {
  onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {},
  onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false,
};
const tick = () => { if (!processDay(g, ui)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } } };

const honoured = () => [...honourIndex(g).keys()];
const resolved = (ids: string[]) => ids.filter((id) => profileOf(g, id));
const full = (ids: string[]) => ids.filter((id) => { const p = profileOf(g, id)?.p; return !!p; });

const ids0 = honoured();
const res0 = new Set(resolved(ids0));
// Europapokal-Gegner (`w_…`) haben nur für das Duell einen vollen Kader – sie zählen nicht.
const full0 = new Set(full(ids0).filter((id) => !id.startsWith('w_')));
// Eingefrorene Weltspieler (Pool verlassen) sind auf MAX_WORLD begrenzt: ist die Liste voll, gehen die ältesten.
const world0 = new Set(Object.keys(formerState(g)?.w ?? {}));
console.log(`Start ${g.calendar.currentDate}: ${ids0.length} Geehrte, ${res0.size} mit Profil/Eckdaten, ${full0.size} mit vollem Profil`);
ok(res0.size === ids0.length, `Alle Geehrten klickbar (Profil oder Eckdaten): ${res0.size}/${ids0.length}`);

const t0 = Date.now();
let days = 0;
while (!CalendarEngine.isSeasonOver(g.calendar) && days < 400) { tick(); days++; }
startNextSeason(g);
for (let i = 0; i < 30; i++) tick();
console.log(`… ${days + 30} Tage bis ${g.calendar.currentDate} (${Math.round((Date.now() - t0) / 1000)} s)`);

const st = formerState(g);
const nFull = Object.keys(st?.p ?? {}).length, nWorld = Object.keys(st?.w ?? {}).length, nAlias = Object.keys(st?.a ?? {}).length;
console.log(`Eingefroren: ${nFull} volle Profile, ${nWorld} Weltspieler, ${nAlias} Kennungswechsel · ${Math.round(JSON.stringify(st ?? {}).length / 1024)} KB`);
ok(nFull > 0, 'Karriereenden des Saisonwechsels eingefroren');

// Wer vorher ein volles Profil hatte, behält es (aktiv, neue Kennung oder eingefroren)
const worldFull = Object.keys(formerState(g)?.w ?? {}).length >= MAX_WORLD;
const lost = [...full0].filter((id) => !profileOf(g, id)?.p && !(worldFull && (world0.has(id) || world0.has(currentPlayerId(g, id)))));
ok(lost.length === 0, `Volle Profile der Geehrten bleiben erhalten (${full0.size - lost.length}/${full0.size})${lost.length ? ' – fehlt: ' + lost.slice(0, 5).join(', ') : ''}`);
const ids1 = honoured();
const res1 = resolved(ids1);
ok(res1.length === ids1.length, `Alle Geehrten nach dem Saisonwechsel klickbar: ${res1.length}/${ids1.length}`);

// Eingefrorenes Profil: Stand des letzten Tages
const sample = Object.values(st?.p ?? {})[0];
if (sample) {
  const p = profileOf(g, sample.id)?.p;
  ok(!!p && isRetired(p) && !!p.attributes && !!p.careerStats && (p.development?.abilityHistory?.length ?? 0) > 0,
    `${sample.fullName}: Werte, Statistik und Entwicklung eingefroren (Karriereende ${sample.retiredOn})`);
  ok(!g.players[sample.id], 'Eingefrorener Spieler steht nicht mehr im Spielerbestand');
}

// DUMP=pfad: Spielstand nach dem Lauf (für Screenshots)
if (process.env.DUMP) writeFileSync(process.env.DUMP, 'LZ1:' + compressToUTF16(JSON.stringify({ ...slot, game: g })));

if (fails) { console.error(`${fails} Prüfung(en) fehlgeschlagen`); process.exit(1); }
console.log('Alles in Ordnung.');
