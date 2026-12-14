// Trikotvorstellung zum Saisonstart (game/kitLaunch.ts) ohne Oberfläche:
//   node scripts/run-ts.mjs tests/kit-launch-test.ts [stand.txt] [ausgabe.txt]
// Spielt den Stand bis zum Saisonwechsel und bis zur Vorstellung im Juli, prüft: neue Trikots in Club.kits,
// Vereinsfarben im Heimtrikot, ab 1993 Ausweichtrikot in Sonderfarbe, Urteil + Wert je Trikot, Fenster fällig,
// Nachricht, genau eine Vorstellung je Saison. Optional Ausgabe-Stand mit offenem Fenster (für Screenshots).
// Dazu Entwurf: Heim immer in Grundfarbe, Ausweich mit Abstand zu Heim/Auswärts, deterministisch.
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { migratePositions2 } from '../src/game/positions2Migration';
import { kitLaunchLog, pendingKitLaunch } from '../src/game/kitLaunch';
import { THIRD_FROM, designKit, SPECIAL_COLORS } from '../src/data/kitLaunchDesign';
import { colorDist, kitKey, resolveKit } from '../src/data/kits';
import { personOf } from '../src/game/person';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } };
const [inp = 'public/saves/test-1990.txt', out] = process.argv.slice(2);
const raw = readFileSync(inp, 'utf8');
const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
migratePositions2(g);
g.simAutoManage = true;
const club = g.clubs[g.managedClubId];

// Entwurf
for (const year of [1976, 1985, 1996, 2008, 2024]) {
  const h = designKit(club, 'home', year, 'x');
  ok(colorDist(h.kit.primary, club.colors.primary) < 0.05, `${year}: Heimtrikot nicht in Grundfarbe`);
  ok(kitKey(resolveKit(h.kit)) === kitKey(resolveKit(designKit(club, 'home', year, 'x').kit)), `${year}: nicht deterministisch`);
  if (year >= THIRD_FROM) {
    const t = designKit(club, 'third', year, 'x'), a = designKit(club, 'away', year, 'x');
    ok(SPECIAL_COLORS.some((c) => c.key === t.special && c.hex === t.kit.primary), `${year}: Ausweich ohne Sonderfarbe`);
    ok(colorDist(t.kit.primary, h.kit.primary) > 0.2 && colorDist(t.kit.primary, a.kit.primary) > 0.2, `${year}: Ausweich zu nah an Heim/Auswärts`);
  }
}

let guard = 0;
while (!CalendarEngine.isSeasonOver(g.calendar) && guard++ < 400) processDay(g, HEADLESS_UI);
startNextSeason(g);
if (g.briefing) g.briefing.pending = undefined;
const before = JSON.stringify(club.kits ?? null);
guard = 0;
while (!pendingKitLaunch(g) && guard++ < 80) processDay(g, HEADLESS_UI);
const rec = pendingKitLaunch(g);
ok(rec, 'keine Vorstellung bis Mitte September');
if (rec) {
  const year = Number(g.season.slice(0, 4));
  console.log(`${g.calendar.currentDate} ${g.season} · ${rec.maker} · Fanstimmung ${rec.mood}`);
  for (const k of rec.kits) console.log(`  ${k.slot}: ${resolveKit(k.kit).style} ${k.kit.primary} ${k.score} % – ${k.text}`);
  ok(rec.kits.length === (year >= THIRD_FROM ? 3 : 2), `Anzahl Trikots ${rec.kits.length}`);
  ok(JSON.stringify(club.kits) !== before && club.kits?.home === rec.kits[0].kit, 'Club.kits nicht gesetzt');
  ok(rec.kits.every((k) => k.score >= 5 && k.score <= 98 && k.text.length > 10), 'Wert/Urteil fehlt');
  ok(Math.abs(rec.mood) <= 3, 'Fanstimmung zu stark');
  ok((personOf(g).messages ?? []).some((m: { subject: string }) => m.subject === `Neue Trikots ${g.season}`), 'Nachricht fehlt');
  for (let i = 0; i < 20; i++) processDay(g, HEADLESS_UI);
  ok(kitLaunchLog(g).filter((r) => r.season === g.season).length === 1, 'mehr als eine Vorstellung je Saison');
  if (out) {
    const auto = g.simAutoManage; delete g.simAutoManage;
    data.meta.gameDate = g.calendar.currentDate; data.meta.season = g.season;
    writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
    g.simAutoManage = auto;
    console.log('Stand mit offener Vorstellung →', out);
  }
}
console.log(fails ? `Trikotvorstellung: ${fails} Fehler` : 'Trikotvorstellung: alles in Ordnung');
process.exit(fails ? 1 : 0);
