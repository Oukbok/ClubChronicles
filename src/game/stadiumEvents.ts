// =============================================================================
// STADION – VERANSTALTUNGEN, Spielablauf: Schalter je Veranstaltung und die
// Abrechnung einmal im Jahr im Juli (Regeln: engine/stadiumEvents.ts).
// Während eines Umbaus fällt der Sommer aus.
// =============================================================================
import { economyScale, formatMoney, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { StadiumEventKey, stadiumEventOffers } from '../engine/stadiumEvents';
import { clamp } from '../engine/worldRandom';
import { ensureEnvironment } from './environmentGame';
import { personOf } from './person';
import type { Game } from './state';

export function setStadiumEvent(g: Game, key: StadiumEventKey, on: boolean): void {
  const st = g.clubs[g.managedClubId].stadium;
  st.events = { ...(st.events ?? {}), [key]: on };
}

/** Täglich (billig): im Juli die Veranstaltungen des Sommers abrechnen, einmal je Jahr. */
export function stadiumEventsDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  const ev = club?.stadium.events;
  if (!ev || (!ev.athletics && !ev.concerts)) return;
  const year = yearOf(today), md = today.slice(5);
  if (md < '07-10' || md > '07-31' || (ev.lastYear ?? 0) >= year) return;
  ev.lastYear = year;
  if (club.stadium.blockProject || club.stadiumProject) return; // Baustelle: kein Veranstalter kommt
  const k = economyScale(year);
  const lines: string[] = [];
  let net = 0, mood = 0;
  for (const o of stadiumEventOffers(club, year)) {
    if (!ev[o.key] || !o.available) continue;
    const inc = Math.round(o.incomeBase * k), cost = Math.round(o.costBase * k);
    book(club.finances, today, inc, 'commercial', `Stadionmiete ${o.name}`, true);
    if (cost) book(club.finances, today, -cost, 'stadium_maintenance', 'Neuer Rollrasen nach den Konzerten', true);
    net += inc - cost; mood += o.mood;
    lines.push(`${o.name}${o.count > 1 ? ` (${o.count} Abende)` : ''}: ${formatMoney(inc, year)} Miete${cost ? `, ${formatMoney(cost, year)} für neuen Rasen` : ''}`);
  }
  if (!lines.length) return;
  if (mood) { const env = ensureEnvironment(g); env.fanMood = clamp(env.fanMood + mood, 0, 100); }
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'board', from: 'Geschäftsstelle', subject: 'Veranstaltungen im Stadion abgerechnet',
    shortText: `Der Sommer im Stadion bringt ${formatMoney(net, year)}.`,
    bodyText: `Die Veranstaltungen dieses Sommers sind abgerechnet:\n\n${lines.join('\n')}\n\nUnter dem Strich bleiben ${formatMoney(net, year)}.${mood < 0 ? ' Einige Fans sind über den Zustand des Rasens verärgert.' : ''}`,
  }));
}
