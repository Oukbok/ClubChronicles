// Spielstand mit offenem Fenster „Neuer Fähigkeitspunkt“ (views/private/SkillPointModal.tsx):
// legt zwei Meilensteine (Gold, Silber) und zwei Erfahrungspunkte als neu vor.
//   node scripts/run-ts.mjs tests/skill-popup-prep.ts <ein.txt> <aus.txt>
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import '../src/game/day'; // Ladereihenfolge wie im Spiel (sonst fehlen Entscheidungs-Handler beim Bündeln)
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { ensureMgrSkills } from '../src/game/managerSkills/state';

const [inp, out] = process.argv.slice(2);
const raw = readFileSync(inp, 'utf8');
const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
prepareLoadedGame(g);
const st = ensureMgrSkills(g);
const d = g.calendar.currentDate;
if (process.env.DECAY) {
  // Verfall (15.12.2026): Taktik und Athletik veraltet (auffrischbar), Saisonbilanz im Fenster.
  Object.assign(st.lv, { angriff: 7, abwehr: 6, athletik: 7, taktik: 7, fuehrung: 8, jugend: 5, verhandlung: 6, marketing: 4 });
  st.peak = { taktik: 8, athletik: 8 };
  st.wear = { fuehrung: 0.7, angriff: 0.5, jugend: 0.2 };
  st.bank = [{ rank: 'bronze', src: 'season-b', date: d }, { rank: 'bronze', src: 'season-b', date: d }, { rank: 'silver', src: 'season-s', date: d }, { rank: 'gold', src: 'season-g', date: d }];
  st.news = [{ src: 'season-b', n: 2, date: d }, { src: 'season-s', n: 1, date: d }, { src: 'season-g', n: 1, date: d }];
} else if (process.env.HIGH) {
  // Späte Karriere wie Pascals Stand 14.12.2026: hohe Stufen, ein Bronzepunkt, Grund „Das Triple“ schon verbraucht.
  Object.assign(st.lv, { angriff: 9, abwehr: 9, athletik: 9, taktik: 8, fuehrung: 9, jugend: 8, verhandlung: 10, marketing: 10 });
  st.bank = [{ rank: 'xp', src: 'xp', date: d }];
  st.news = [{ src: 'triple', n: 1, date: d }, { src: 'xp', n: 1, date: d }];
} else {
  st.bank.push({ rank: 'gold', src: 'meister1', date: d }, { rank: 'silver', src: 'europa', date: d }, { rank: 'xp', src: 'xp', date: d }, { rank: 'xp', src: 'xp', date: d });
  st.news = [{ src: 'europa', n: 1, date: d }, { src: 'meister1', n: 1, date: d }, { src: 'xp', n: 2, date: d }];
}
if (g.goldenBall) delete g.goldenBall.pending;
if (g.seasonAwards) delete g.seasonAwards.pending;
writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
console.log('Fähigkeitspunkt-Fenster vorbereitet →', out);
