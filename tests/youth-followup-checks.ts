// Folgevertrag des letzten A-Jugend-Jahrgangs (Wunsch Pascal, game/youthFollowUp.ts): Hinweise zu
// Saisonbeginn/Rückrunde, Verhandlungstisch für Jugendspieler, Angebot eines anderen Vereins mit
// Vorvertrag + Ausbildungsentschädigung, 1. Juli: Folgevertrag → Profikader, ohne Vertrag → weg.
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { chooseEventOption } from '../src/game/eventsGame';
import { openRenewal, renewBlocker, submitRenewal, type NegState } from '../src/game/contractTalk';
import { FOLLOW_NOTE, FOLLOW_OFFER, lastYearYouth, makeYouthOffer, migrateYouthFollowNotes, offerChance, secondHalfStart, withoutFollowUp } from '../src/game/youthFollowUp';
import type { Game } from '../src/game/state';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

export function runYouthFollowUpChecks(): void {
  const fail = (m: string): never => { console.error('FEHLER:', m); process.exit(1); };
  const ok = (c: unknown, m: string) => { if (!c) fail(m); console.log('OK  ', m); };
  const until = (g: Game, d: string) => {
    for (let i = 0; i < 500 && g.calendar.currentDate < d; i++) {
      if (CalendarEngine.isSeasonOver(g.calendar)) startNextSeason(g); else processDay(g, HEADLESS_UI);
    }
  };
  const g = createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  until(g, '1975-07-04');
  const last = lastYearYouth(g).sort((a, b) => b.overall - a.overall);
  ok(last.length >= 3, `letzter A-Jugend-Jahrgang: ${last.length} Spieler`);
  ok(last.every((p) => p.contract.expiryDate === '1976-06-30'), 'Jugendverträge enden am 30.6.1976');
  const isNote = (m: import('../src/types').InboxMessage) => m.from === 'Leiter Jugendakademie' && /ohne Folgevertrag$/.test(m.subject);
  const note = personOf(g).messages.find(isNote);
  ok(note && last.every((p) => note.bodyText.includes(p.fullName)), 'Hinweis zu Saisonbeginn nennt jeden Spieler');
  ok(note && !note.choices && !note.eventRef && !note.actionRequired, 'Hinweis ist keine Entscheidung (keine Knöpfe, keine Frist)');
  // Alter Stand: Hinweis noch als Entscheidung mit Knöpfen → beim Laden nur noch Hinweis
  const old = { ...note!, id: 'alt', bodyText: 'x am Verhandlungstisch an (Knöpfe unten oder Rechtsklick › „Profivertrag anbieten“).', actionRequired: true,
    choices: [{ id: `renew:${last[0].id}`, label: 'Vertrag anbieten' }, { id: 'later', label: 'Später entscheiden' }],
    eventRef: { type: FOLLOW_NOTE, deadline: '1976-06-29', defaultChoice: 'later' } };
  // Postfach gehört seit Mehrspieler 2a der Person (personOf(g).messages)
  personOf(g).messages.push(old as any);
  migrateYouthFollowNotes(g); migrateYouthFollowNotes(g);
  personOf(g).messages = personOf(g).messages.filter((m) => m !== old);
  ok(!old.choices && !old.eventRef && !old.actionRequired && old.bodyText.endsWith('an: Rechtsklick auf den Namen › „Profivertrag anbieten“.'), 'alte Entscheidung wird beim Laden zum Hinweis');
  const exp = last.map((p) => offerChance(p) * 18);
  console.log(`erwartete Angebote je Saison (Rückrunde, 18 Montage): ${exp.reduce((a, b) => a + b, 0).toFixed(2)} für ${last.length} Spieler (bester ${exp[0].toFixed(2)})`);
  // Folgevertrag am Verhandlungstisch
  const [a, b, c] = last;
  ok(renewBlocker(g, a) === null, `Verhandlungstisch offen für ${a.fullName}`);
  let st = openRenewal(g, a.id);
  ok(typeof st !== 'string', 'Gespräch beginnt');
  for (let i = 0; i < 7 && typeof st !== 'string' && st.status === 'open'; i++) { submitRenewal(g, a.id, { ...(st as NegState).ask }); st = openRenewal(g, a.id); }
  ok(a.followUp && g.youthPlayers[a.id] && a.contract.expiryDate > '1976-06-30', `Folgevertrag: ${a.followUp?.wage} je Woche, bis ${a.contract.expiryDate}, bleibt bis 30.6. in der Jugend`);
  ok(!!renewBlocker(g, a), 'zweiter Folgevertrag gesperrt');
  const rt = JSON.parse(JSON.stringify(g)) as Game; prepareLoadedGame(rt);
  ok(rt.youthPlayers[a.id]?.followUp?.wage === a.followUp!.wage, 'Folgevertrag übersteht Speichern/Laden');
  // Rückrunde: zweiter Hinweis, Angebot eines anderen Vereins
  const rr = secondHalfStart(g)!;
  ok(rr > '1975-11-01' && rr < '1976-03-01', `Rückrunde beginnt ${rr}`);
  until(g, rr);
  processDay(g, HEADLESS_UI);
  ok(clubMgmt(g).youthNotes?.includes('1975-R') && personOf(g).messages.some((m) => isNote(m) && m.date >= rr), 'zweiter Hinweis zur Rückrunde');
  ok(withoutFollowUp(g).some((p) => p.id === b.id), `${b.fullName} ohne Folgevertrag`);
  const to = Object.values(g.clubs).find((x) => x.id !== g.managedClubId && x.playerIds.length > 15 && !x.id.startsWith('am'))!;
  const offer = makeYouthOffer(g, b, to.id, g.calendar.currentDate);
  ok(offer.choices!.some((x) => x.id === `renew:${b.id}`) && offer.choices!.some((x) => x.id === 'let'), 'Angebot: Profivertrag anbieten oder ziehen lassen');
  chooseEventOption(g, offer, 'let');
  ok(b.contract.preContractClubId === to.id, `${b.fullName} unterschreibt Vorvertrag bei ${to.name}`);
  ok(!!renewBlocker(g, b), 'mit Vorvertrag kein Folgevertrag mehr');
  // 1. Juli
  const bal0 = g.clubs[g.managedClubId].finances.balance;
  until(g, '1976-07-03');
  ok(g.calendar.currentDate >= '1976-07-03', `Saisonwechsel bis ${g.calendar.currentDate}`);
  const mine = g.clubs[g.managedClubId];
  ok(mine.playerIds.includes(a.id) && !a.isYouth && !a.followUp && g.players[a.id], `${a.fullName} im Profikader (Gehalt ${a.contract.weeklyWage})`);
  ok(b.clubId === to.id && to.playerIds.includes(b.id) && !g.youthPlayers[b.id], `${b.fullName} wechselt zu ${to.name}`);
  ok(!mine.youthPlayerIds.includes(c.id) && !mine.playerIds.includes(c.id), `${c.fullName} ohne Folgevertrag weg`);
  ok(personOf(g).messages.some((m) => m.subject === 'A-Jugend: Folgeverträge und Abgänge'), 'Nachricht zum 1. Juli');
  console.log(`Kasse 30.6. → 3.7.: ${bal0} → ${mine.finances.balance} (inkl. Ausbildungsentschädigung)`);
}
