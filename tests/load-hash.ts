// Spielstand laden, n Tage spielen, Hash des ganzen Stands (unsichtbare Umbauten: main ↔ Zweig gleich?).
//   node --max-old-space-size=6000 scripts/run-ts.mjs tests/load-hash.ts [tage=40]   (SAVE=public/saves/test-2030.txt)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, type DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import type { Game } from '../src/game/state';
let seed = 12345;
Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const raw = readFileSync(process.env.SAVE ?? 'public/saves/test-2030.txt', 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
prepareLoadedGame(g);
(g as any).simAutoManage = true;
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false } as DayUi;
const tick = () => { if (!processDay(g, ui)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } } };
const days = Number(process.argv[2] ?? 40);
const h = () => createHash('sha1').update(JSON.stringify(g)).digest('hex').slice(0, 12);
console.log('LOAD', g.calendar.currentDate, h());
for (let d = 1; d <= days; d++) { tick(); if (d % 20 === 0) console.log('DAY', d, g.calendar.currentDate, h()); }
