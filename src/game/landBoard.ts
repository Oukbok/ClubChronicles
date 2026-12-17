// =============================================================================
// GELÄNDE — NACHRICHTEN DER STADT UND VORSCHLÄGE DES VORSTANDS (Wunsch Pascal
// 17.12.2026: „Weder Stab-Mitglied noch Co-Trainer, sondern der Vorstand soll das
// vorschlagen. Die Stadt entwickelt sich bitte auch weiter.“)
//
// Täglich für den eigenen Verein (aus game/groundsGame.ts):
//  • Die Stadt kündigt Neubauten und Schließungen an (engine/landCity.ts) und meldet
//    die Fertigstellung. Grenzt das Grundstück an eigenes Land und lässt es sich noch
//    kaufen, schreibt der Vorstand selbst und rät, vorher zuzugreifen.
//  • Höchstens alle acht Monate macht der Vorstand einen Vorschlag: ein leeres
//    eigenes Grundstück mit einem Mietobjekt bebauen oder eine Immobilie in der
//    Nachbarschaft kaufen und vermieten – nur, wenn das Geld locker reicht.
// Nur Hinweise, nichts geschieht ohne den Manager.
// =============================================================================
import { Game } from './state';
import { Club } from '../types';
import { ClubGrounds } from '../types/grounds';
import { LAND_BY_ID, LAND_KINDS, LandKind, SIDE_NAME, isAdjacent, isOwned, statusOf, usedOn } from '../engine/landMap';
import { cityDates, cityNews } from '../engine/landCity';
import { formatMoney, yearOf } from '../engine/economy';
import { makeMessage, pushMessage } from '../engine/messages';
import { personOf } from './person';
import { ensureLand, plotOffer } from './landGame';
import { GROUNDS_MODULES } from '../data/groundsCatalog';
import { buildCost, levelOf } from '../engine/grounds';
import { roomFor } from '../engine/landSites';

/** Warum der Vorstand ein Gebäude des Vereinsviertels vorschlägt (ein Satz). */
const QUARTER_WHY: Record<string, string> = {
  busPark: 'Die Reisebusse der Gästefans parken bisher in den Wohnstraßen. Ein eigener Busparkplatz bringt Parkgebühren und trennt die Fanlager auf dem Weg ins Stadion.',
  bolzplatz: 'Ein Bolzplatz für die Kinder aus dem Viertel kostet wenig und bindet die Nachbarschaft an den Verein.',
  hotel: 'Ein Vereinshotel vermietet Zimmer an Gästefans, Geschäftsleute und Gastmannschaften und bringt jeden Monat Geld, auch ohne Spieltag.',
  office: 'Ein Geschäftshaus am Stadion vermietet Büros und Läden; Partner des Vereins sitzen gern in Sichtweite der Tribüne.',
  eventHall: 'Eine Veranstaltungshalle holt Konzerte, Messen und Hallensport ans Stadion und füllt das Gelände an spielfreien Tagen.',
  solar: 'Ein Solarfeld auf einem freien Grundstück verkauft Strom und braucht kaum Pflege.',
  mobility: 'Eine Mobilitätsstation mit Leihrädern und Ladesäulen entlastet die Anreise am Spieltag.',
};

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const where = (id: string) => { const p = LAND_BY_ID[id]; return `an der Seite ${SIDE_NAME[p.side]} (${p.row === 1 ? 'an der Ringstraße' : 'zweite Reihe'}, ${p.size} Parzellen)`; };
const NEW_THING: Record<LandKind, string> = {
  wald: 'ein Wald', brache: 'Brachland', garten: 'Kleingärten', haeuser: 'ein Wohngebiet mit Reihen- und Doppelhäusern',
  gewerbe: 'ein Gewerbehof mit Halle und Büros', wohnblock: 'ein Wohnblock mit Mietwohnungen',
};

function msg(g: Game, date: string, from: string, subject: string, body: string) {
  pushMessage(personOf(g).messages, makeMessage({ date, category: 'board', from, subject, shortText: body.split('\n')[0].slice(0, 120), bodyText: body }));
}

/** Täglich für den eigenen Verein. */
export function landBoardDaily(g: Game, club: Club, gr: ClubGrounds, today: string): void {
  // Erst wenn das Gelände auf die Grundstückskarte umgestellt ist (beim ersten Öffnen von Stadion & Gelände);
  // der tägliche Lauf stellt alte Spielstände nicht nebenbei um.
  if (!gr.land?.granted) return;
  const st = ensureLand(club, gr, today);
  if (!st.cityDay) { st.cityDay = today; st.boardNext ??= addDays(today, 90); return; } // kein Nachholen beim ersten Mal
  if (st.cityDay < today) {
    for (const { change: c, what } of cityNews(club.id, gr.location, st.cityDay, today)) {
      if (isOwned(st, c.plot) || st.returned?.[c.plot]) continue;
      const d = cityDates(c.year), from = LAND_KINDS[c.from].name;
      if (what === 'done') {
        msg(g, today, 'Stadtverwaltung', c.to === 'brache' ? 'Betrieb am Stadion geschlossen' : 'Neubau am Stadion fertig',
          c.to === 'brache' ? `Der Betrieb ${where(c.plot)} hat geschlossen, die Gebäude sind abgerissen. Das Gelände liegt jetzt brach und lässt sich als Bauland kaufen.`
            : `Fertig: ${where(c.plot)} steht jetzt ${NEW_THING[c.to]}. Das Viertel um das Stadion wächst.`);
        continue;
      }
      const o = plotOffer(club, gr, c.plot, today);
      const plan = c.to === 'brache' ? `Der Betrieb ${where(c.plot)} schließt. Ab Herbst ${c.year - 1} wird abgerissen, im Sommer ${c.year} ist das Gelände frei.`
        : `Die Stadt hat ${where(c.plot)} den Bau genehmigt: Wo heute ${from} ist, entsteht ${NEW_THING[c.to]}. Baubeginn im Herbst ${c.year - 1}, fertig im Sommer ${c.year}.`;
      if (o?.ok && c.to !== 'brache' && isAdjacent(st, c.plot)) {
        msg(g, today, 'Vorstand', 'Vorstand: Grundstück vor dem Neubau sichern?',
          `${plan}\n\nDer Vorstand rät, das Grundstück vorher zu kaufen: Bis zum ${Number(d.start.slice(8, 10))}.${Number(d.start.slice(5, 7))}.${d.start.slice(0, 4)} ist es noch für ${formatMoney(o.price, yearOf(today))} zu haben. Danach steht dort ${NEW_THING[c.to]}, und der Platz für den Verein ist weg.\n\nGrundstück anklicken unter Verein › Stadion & Gelände.`);
      } else msg(g, today, 'Stadtverwaltung', 'Stadtplanung rund um das Stadion', plan);
    }
    st.cityDay = today;
  }
  if (!st.boardNext || st.boardNext <= today) {
    const idea = boardIdea(g, club, gr, today);
    if (idea) msg(g, today, 'Vorstand', idea.subject, idea.body);
    st.boardNext = addDays(today, idea ? 240 : 60);
  }
}

/** Bester Vorschlag des Vorstands heute oder nichts. */
function boardIdea(g: Game, club: Club, gr: ClubGrounds, today: string): { subject: string; body: string } | null {
  const st = gr.land;
  if (!st) return null;
  const bal = club.finances.balance, year = yearOf(today), fm = (n: number) => formatMoney(n, year);
  // 1. Gebäude des Vereinsviertels: auf eigenem Land, verfügbar, Geld reicht locker (neueste zuerst)
  const qs = GROUNDS_MODULES.filter((m) => m.plot && levelOf(gr, m.key) === 0 && m.levels[0].unlock <= year
    && !gr.projects.some((p) => p.module === m.key))
    .map((m) => ({ m, cost: buildCost(m.key, 1, year) }))
    .filter(({ m, cost }) => bal >= cost * 2 && roomFor(club, gr, m.key, m.levels[0].area).ok)
    .sort((a, b) => b.m.levels[0].unlock - a.m.levels[0].unlock || a.cost - b.cost);
  if (qs[0]) {
    const { m, cost } = qs[0], l = m.levels[0];
    return { subject: `Vorstand: ${l.name} im Vereinsviertel?`,
      body: `${QUARTER_WHY[m.key] ?? ''}\n\nDer Vorstand schlägt vor: ${l.name} auf freiem Vereinsland (${l.area} ${l.area === 1 ? 'Parzelle' : 'Parzellen'}). Baukosten ${fm(cost)}, Bauzeit ${l.days} Tage.\n\nGrundstück anklicken unter Verein › Stadion & Gelände › „Hier bauen“.` };
  }
  // 2. Leeres eigenes Bauland, das seit über einem halben Jahr ungenutzt liegt: Mietobjekt bauen
  for (const [id, h] of Object.entries(st.plots)) {
    if (h.fixed || statusOf(st, id, today) !== 'ready' || usedOn(st, id) > 0 || addDays(h.since, 270) > today) continue;
    const o = plotOffer(club, gr, id, today);
    const best = o?.builds.filter((b) => b.ok).sort((a, b) => a.payback - b.payback)[0];
    if (!best || bal < best.cost * 2) continue;
    return { subject: 'Vorstand: Mietobjekt auf freiem Vereinsland',
      body: `Das Grundstück ${where(id)} gehört dem Verein und liegt leer. Der Vorstand schlägt vor, dort ${best.name === 'Mietshaus' ? 'ein Mietshaus' : best.name === 'Gewerbehof' ? 'einen Gewerbehof' : 'Wohnhäuser'} zu bauen und zu vermieten.\n\nBaukosten ${fm(best.cost)}, Bauzeit ${best.days} Tage, danach etwa ${fm(best.annual)} Miete im Jahr, die mit den Preisen steigt. Nach etwa ${best.payback} Jahren hat sich der Bau bezahlt gemacht – Geld, das dem Verein dann jedes Jahr sicher bleibt.\n\nWird das Land später für eigene Gebäude gebraucht, lässt sich das Mietobjekt räumen.\n\nGrundstück anklicken unter Verein › Stadion & Gelände.` };
  }
  // 3. Immobilie in der Nachbarschaft kaufen und vermieten (kürzeste Amortisation)
  const cands = Object.keys(LAND_BY_ID).map((id) => plotOffer(club, gr, id, today)).filter((o) => o?.rent?.ok && !o.premium && bal >= (o.rent?.price ?? 0) * 3);
  const pick = cands.sort((a, b) => a!.rent!.payback - b!.rent!.payback || a!.rent!.price - b!.rent!.price)[0];
  if (pick?.rent) {
    const name = LAND_KINDS[pick.plot.kind].name;
    return { subject: 'Vorstand: Immobilie kaufen und vermieten?',
      body: `${name} ${where(pick.plot.id)} stehen zum Verkauf. Der Vorstand schlägt vor, sie zu kaufen und zu vermieten, statt das Geld auf dem Konto liegen zu lassen.\n\nKaufpreis ${fm(pick.rent.price)}, Miete im ersten Jahr etwa ${fm(pick.rent.annual)}, danach steigend mit den Preisen. Nach etwa ${pick.rent.payback} Jahren hat die Miete den Kauf eingespielt; das Grundstück grenzt an Vereinsland und kann später auch geräumt und bebaut werden.\n\nGrundstück anklicken unter Verein › Stadion & Gelände.` };
  }
  void g;
  return null;
}
