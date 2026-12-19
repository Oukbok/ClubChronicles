// Mannschaftsversammlung ohne UI (game/teamMeeting.ts, Wunsch Pascal 8.12.2026).
// Prüft: Anlass (Krise / wichtiges Spiel / ohne), Themen je Anlass, Wirkung auf die Kabine,
// Abstand 14 Tage, Abnutzung, Sonderprämie wird gebucht, Fokus wirkt genau im nächsten Spiel
// (Match-Engine), Hinweis im Newscenter nur einmal je Anlass, Speicherfeld räumt sich auf.
//   npm run test:meeting
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { roomOf } from '../src/game/dressingRoomGame';
import { boostNow } from '../src/engine/dressingRoom';
import {
  crisisReason, holdMeeting, meetingHintDaily, meetingOccasion, meetingTopics, type MeetingTopic,
} from '../src/game/teamMeeting';
import { createOwnMatchSim, findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { processDay, type DayUi } from '../src/game/day';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = {
  onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {},
  onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false,
};
function load(file = 'public/saves/test-1990.txt'): Game {
  const raw = readFileSync(file, 'utf8');
  const slot = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = slot.game as Game;
  prepareLoadedGame(g);
  (g as any).simAutoManage = true;
  return g;
}
// Wirksamer Stand (mit Abklingen): alte, schon abgeklungene Einträge räumt die Versammlung weg.
const moodNow = (g: Game) => { const dr = roomOf(g.clubs[g.managedClubId]); return (dr.boosts ?? []).filter((b) => b.pid === '*').reduce((s, b) => s + boostNow(b, g.calendar.currentDate), 0); };
const rngOf = (v: number) => () => v;
// Tag weiter; ein fälliges eigenes Spiel wird schnell simuliert (sonst hält der Tageslauf an).
const step = (g: Game) => { if (!processDay(g, ui)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } } };

// 1) Krise: Form künstlich auf vier Niederlagen
{
  const g = load();
  const club = g.clubs[g.managedClubId];
  const row = g.table.rows.find((r) => r.clubId === club.id)!;
  row.form = ['W', 'L', 'L', 'L', 'L'];
  roomOf(club).meetings = []; // die Vorlage hat Versammlungen des Autopiloten kurz vor dem Stichtag (sonst „zu viel“)
  ok(!!crisisReason(g, club), `Krise erkannt: ${crisisReason(g, club)}`);
  const occ = meetingOccasion(g);
  ok(occ.kind === 'krise' || occ.kind === 'spiel', `Anlass: ${occ.kind} – ${occ.title}`);
  const ts = meetingTopics(g, 'krise').map((t) => t.id);
  ok(ts.includes('zusammenhalt') && ts.includes('klartext') && ts.length === 4, `Krisenthemen: ${ts.join(', ')}`);
  const before = moodNow(g);
  const r = holdMeeting(g, occ.kind === 'krise' ? 'zusammenhalt' : 'ruhe', rngOf(0.01));
  ok(r.ok && moodNow(g) > before, `Gelungene Versammlung hebt die Teamstimmung (${before.toFixed(1)} → ${moodNow(g).toFixed(1)}), Urteil ${r.verdict}`);
  ok((r.reactions?.length ?? 0) >= 5 && r.reactions!.every((x) => !/\d/.test(x.text)), `${r.reactions?.length} Reaktionen, nur Worte (keine Zahlen)`);
  const again = holdMeeting(g, 'zusammenhalt', rngOf(0.01));
  ok(!again.ok && /wieder ab/.test(again.text), 'Zweite Versammlung am selben Tag gesperrt (14 Tage)');
}

// 2) Misslungener Klartext ohne Anlass senkt die Stimmung
{
  const g = load();
  const row = g.table.rows.find((r) => r.clubId === g.managedClubId)!;
  row.form = ['W', 'W', 'D', 'W', 'W'];
  roomOf(g.clubs[g.managedClubId]).mood = 70;
  const occ = meetingOccasion(g);
  if (occ.kind === 'ruhe') {
    const before = moodNow(g);
    const r = holdMeeting(g, 'klartext', rngOf(0.99));
    ok(r.ok && moodNow(g) < before && r.tone !== 'pos', `Klartext ohne Anlass verpufft und schadet (${r.verdict})`);
  } else ok(true, `(übersprungen, Anlass ${occ.kind})`);
}

// 3) Wichtiges Spiel: Tage bis zu einem großen Spiel vorspulen, Fokus wirkt im Spiel
{
  const g = load('public/saves/test-2020.txt');
  let found = false;
  for (let d = 0; d < 300 && !found; d++) {
    const occ = meetingOccasion(g);
    if (occ.kind === 'spiel') {
      found = true;
      ok(true, `Großes Spiel erkannt: ${occ.title} am ${occ.game!.date}`);
      const ts = meetingTopics(g, 'spiel');
      const pr = ts.find((t) => t.id === 'praemie')!;
      ok(!!pr.cost && pr.cost > 0, `Sonderprämie kostet ${pr.cost}`);
      const bal = g.clubs[g.managedClubId].finances.balance;
      const r = holdMeeting(g, 'praemie' as MeetingTopic, rngOf(0.01));
      ok(r.ok && g.clubs[g.managedClubId].finances.balance === bal - pr.cost!, 'Prämie gebucht');
      const fo = roomOf(g.clubs[g.managedClubId]).focus;
      ok(!!fo && fo.date === occ.game!.date && fo.f > 1, `Fokus für ${fo?.date}: ${fo?.f}`);
      // bis zum Spieltag laufen und Sim mit/ohne Fokus vergleichen
      for (let k = 0; k < 10; k++) {
        const due = findOwnMatchDue(g);
        if (due && due.date === occ.game!.date) {
          const s1 = createOwnMatchSim(g, due, false)!;
          const keep = roomOf(g.clubs[g.managedClubId]).focus;
          delete roomOf(g.clubs[g.managedClubId]).focus;
          const s0 = createOwnMatchSim(g, due, false)!;
          roomOf(g.clubs[g.managedClubId]).focus = keep;
          const side = s1.home.club.id === g.managedClubId ? 'home' : 'away';
          const c1 = s1.team(side).players.reduce((s, m) => s + m.cond, 0), c0 = s0.team(side).players.reduce((s, m) => s + m.cond, 0);
          ok(Math.abs(c1 / c0 - keep!.f) < 0.002, `Engine: Fokus wirkt im Spiel (${(c1 / c0).toFixed(3)} ≈ ${keep!.f})`);
          break;
        }
        step(g);
      }
      // nach dem Spiel räumt der Tageslauf den Fokus weg
      for (let k = 0; k < 5; k++) { step(g); meetingHintDaily(g, g.calendar.currentDate); }
      ok(!roomOf(g.clubs[g.managedClubId]).focus || roomOf(g.clubs[g.managedClubId]).focus!.date >= g.calendar.currentDate, 'Fokus nach dem Spiel aufgeräumt');
    }
    if (!found) step(g);
  }
  ok(found, 'Innerhalb von 300 Tagen ein großes Spiel gefunden');
}

// 4) Hinweis im Newscenter: höchstens einmal je Anlass
{
  const g = load();
  const row = g.table.rows.find((r) => r.clubId === g.managedClubId)!;
  row.form = ['L', 'L', 'L', 'L'];
  const mine = () => personOf(g).messages.filter((m) => m.from === 'Co-Trainer' && /versammlung/i.test(m.shortText)).length;
  const n0 = mine();
  meetingHintDaily(g, g.calendar.currentDate);
  meetingHintDaily(g, g.calendar.currentDate);
  const n1 = mine();
  const occ = meetingOccasion(g);
  ok(occ.kind === 'spiel' ? n1 - n0 <= 1 : n1 - n0 === 1, `Hinweis einmal (${n1 - n0} neue Nachricht: ${personOf(g).messages[0].subject})`);
}

console.log(fails ? `${fails} Fehler` : 'Mannschaftsversammlung: alles in Ordnung.');
process.exit(fails ? 1 : 0);
