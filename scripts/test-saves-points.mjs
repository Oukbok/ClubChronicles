// =============================================================================
// Test-Vorlagen: Fähigkeitspunkte zum Ausprobieren (Wunsch Pascal 15.12.2026)
//   Legt in jede Vorlage public/saves/test-<jahr>.txt ungenutzte Fähigkeitspunkte aller Stufen
//   (Bronze, Silber, Gold) auf das Konto des Managers (game.humans.h1.skills.bank), damit das
//   Vergeben im Fähigkeiten-Fenster getestet werden kann. Nur Testmaterial, nicht im fertigen Spiel.
//   Idempotent: vorherige Testpunkte (src „test“) werden ersetzt. Läuft am Ende von
//   scripts/make-test-saves.mjs, auch einzeln: node scripts/test-saves-points.mjs
// =============================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import lz from 'lz-string';

const YEARS = [1980, 1990, 2000, 2010, 2020, 2030];
/** Punkte je Rang (Bronze bis Stufe 6, Silber bis 7, Gold bis 10; Stufe 10 kostet zwei Goldpunkte). */
export const TEST_POINTS = { bronze: 20, silver: 12, gold: 16 };
const MARKER = 'LZ1:';

export function addTestPoints(years = YEARS) {
  const out = [];
  const stamped = new Set();
  for (const y of years) {
    const path = `public/saves/test-${y}.txt`;
    const raw = readFileSync(path, 'utf8');
    if (!raw.startsWith(MARKER)) throw new Error(`${path}: unbekanntes Format`);
    const save = JSON.parse(lz.decompressFromUTF16(raw.slice(MARKER.length)));
    const g = save.game;
    const st = g.humans?.h1?.skills;
    if (!st) throw new Error(`${path}: keine Manager-Fähigkeiten (humans.h1.skills)`);
    const date = g.calendar.currentDate;
    st.bank = st.bank.filter((p) => p.src !== 'test');
    for (const [rank, n] of Object.entries(TEST_POINTS)) {
      for (let i = 0; i < n; i++) st.bank.push({ rank, src: 'test', date });
    }
    // Alte Vormerkungen des Autopiloten nicht auf die Testpunkte beziehen (sonst „Das Triple +1 Goldpunkt“ ohne Grund).
    delete st.news;
    writeFileSync(path, MARKER + lz.compressToUTF16(JSON.stringify(save)));
    const count = (r) => st.bank.filter((p) => (r === 'bronze' ? ['start', 'xp', 'bronze'].includes(p.rank) : p.rank === r)).length;
    stamped.add(`test-${y}.txt`);
    out.push({ year: y, bronze: count('bronze'), silver: count('silver'), gold: count('gold') + count('platinum'), lv: st.lv });
  }
  stampIndex(stamped);
  return out;
}

/**
 * Erzeugungsdatum der geänderten Vorlagen auf heute setzen (Fehler 17.12.2026: nach #687 blieb `generated`
 * beim alten Tag, dadurch hielt `pruneBuiltinSlots` die alte Kopie im Spielspeicher – Pascal lud weiter den
 * Stand ohne Testpunkte). Mit neuem Datum räumt das Spiel ältere Kopien beim Start weg.
 */
function stampIndex(files) {
  const path = 'public/saves/index.json';
  const today = new Date().toISOString().slice(0, 10);
  const list = JSON.parse(readFileSync(path, 'utf8'));
  for (const b of list) {
    if (!files.has(b.file)) continue;
    b.generated = today;
    b.note = (b.note ?? '').replace(/\d{4}-\d{2}-\d{2}/, today);
  }
  writeFileSync(path, JSON.stringify(list, null, 2) + '\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const r of addTestPoints()) {
    console.log(`test-${r.year}: Bronze ${r.bronze}, Silber ${r.silver}, Gold ${r.gold} · Stufen ${Object.values(r.lv).join('/')}`);
  }
}
