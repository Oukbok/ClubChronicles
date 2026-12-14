// =============================================================================
// Pitchside Legacy — Kalender-Engine
// Erzeugt den Saisonkalender und steuert das Auto-Advance (1 Tag/Sek).
// =============================================================================

import { CalendarEvent, GameCalendar, Match } from '../types';
import { findWinterBreak } from './winterBreak';
import { seqId } from './idSeq';
import { isGerman, numLocale } from '../i18n';

/** Termin-ID: laufende Nummer des Spielstands (engine/idSeq.ts). */
function eid(): string { return seqId('ev_'); }

// -----------------------------------------------------------------------------
// Saisonkalender erzeugen
// -----------------------------------------------------------------------------
/** Baut das Saison-Label aus dem Startjahr: 1975 → "1975/76". */
export function seasonLabel(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export function generateSeasonCalendar(
  matches: Match[],
  seasonStart = '1975-07-01',
  seasonEnd = '1976-06-30',
): GameCalendar {
  const events: CalendarEvent[] = [];
  // Alle Fenster-/Meilenstein-Termine werden aus dem Startjahr abgeleitet, damit
  // der Kalender für JEDE Saison (1975/76 … 2030+) korrekt erzeugt wird.
  const y0 = parseInt(seasonStart.slice(0, 4), 10);   // Startjahr (Sommer)
  const y1 = y0 + 1;                                   // Folgejahr (Frühjahr)
  const label = seasonLabel(y0);

  events.push({
    id: eid(), date: seasonStart, type: 'season_start',
    title: `Saisonstart ${label}`, description: 'Die neue Ligasaison beginnt!',
    processed: false, requiresAction: false,
  });

  // Spieltage
  for (const m of matches) {
    events.push({
      id: eid(), date: m.date, type: 'matchday',
      title: `Spieltag ${m.matchday}`, description: 'Ligaspieltag',
      matchId: m.id, processed: false, requiresAction: false,
    });
  }

  // Transferfenster: Sommer 1.7.–31.8., Winter 1.1.–31.1. – dieselben Tage wie die
  // tatsächliche Sperre (game/transferTalks.ts `inTransferWindow`).
  events.push({
    id: eid(), date: `${y0}-07-01`, type: 'transfer_window_open',
    title: 'Transferfenster geöffnet', description: 'Das Sommer-Transferfenster ist bis zum 31. August offen.',
    processed: false, requiresAction: false,
  });
  events.push({
    id: eid(), date: `${y0}-08-31`, type: 'transfer_window_close',
    title: 'Transferfenster geschlossen', description: 'Das Sommer-Transferfenster schließt.',
    processed: false, requiresAction: false,
  });
  events.push({
    id: eid(), date: `${y1}-01-01`, type: 'transfer_window_open',
    title: 'Winter-Transferfenster', description: 'Das Winter-Transferfenster ist bis zum 31. Januar offen.',
    processed: false, requiresAction: false,
  });
  events.push({
    id: eid(), date: `${y1}-01-31`, type: 'transfer_window_close',
    title: 'Transferfenster geschlossen', description: 'Das Winter-Transferfenster schließt.',
    processed: false, requiresAction: false,
  });

  // Auf-/Abwertungsrunden (Entwicklung 12/2026): nur Ereignisse, das Training wirkt wöchentlich.
  // Winter am 02.01.; die Saison-Bewertung steht am Tag nach dem letzten Ligaspiel und wartet
  // (game/ratingRounds.ts) auf Pokal und Europapokal. Jede Runde hält an (requiresAction).
  events.push({
    id: eid(), date: `${y1}-01-02`, type: 'rating_update',
    title: 'Leistungsbewertung', description: 'Winter-Bewertung',
    processed: false, requiresAction: true,
  });
  {
    const lastLeague = matches.reduce((a, m) => (m.date > a ? m.date : a), `${y1}-05-01`);
    const latest = CalendarEngine.addDays(seasonEnd, -2);
    const d = CalendarEngine.addDays(lastLeague, 1);
    events.push({
      id: eid(), date: d < latest ? d : latest, type: 'rating_update',
      title: 'Leistungsbewertung', description: 'Saison-Bewertung',
      processed: false, requiresAction: true,
    });
  }

  // Winterpause: Tag nach dem letzten Spieltag vor der Pause (aus dem Spielplan,
  // engine/winterBreak.ts). Fallback für Spielpläne ohne erkennbare Pause.
  const wb = findWinterBreak(matches.map((m) => m.date), y0);
  const fmt = (d: string) => `${parseInt(d.slice(8), 10)}.${parseInt(d.slice(5, 7), 10)}.`;
  events.push({
    id: eid(), date: wb ? CalendarEngine.addDays(wb.last, 1) : `${y0}-12-21`, type: 'winter_break',
    title: 'Winterpause',
    description: wb
      ? `Die Liga geht in die Winterpause – weiter geht es am ${fmt(wb.first)}${wb.first.slice(0, 4)}.`
      : 'Die Liga geht in die Winterpause.',
    processed: false, requiresAction: false,
  });

  events.push({
    // Der 30.6. selbst wird nicht mehr verarbeitet (Saison gilt dann als beendet) → Stichtag 29.6.
    id: eid(), date: CalendarEngine.addDays(seasonEnd, -1), type: 'season_end',
    title: 'Saisonende', description: `Die Saison ${label} ist beendet.`,
    processed: false, requiresAction: false,
  });

  events.sort((a, b) => a.date.localeCompare(b.date));

  return {
    currentDate: seasonStart, seasonStartDate: seasonStart, seasonEndDate: seasonEnd,
    isRunning: false, speedMs: 1000, events,
  };
}

// -----------------------------------------------------------------------------
// CalendarEngine — reine Datums-Logik (UI steuert das Intervall)
// -----------------------------------------------------------------------------
export class CalendarEngine {
  /** Gibt alle unverarbeiteten Events an einem Datum zurück. */
  static eventsOn(cal: GameCalendar, date: string): CalendarEvent[] {
    return cal.events.filter((e) => e.date === date);
  }

  /** Nächstes unverarbeitetes Event ab (inkl.) currentDate. */
  static nextEvent(cal: GameCalendar): CalendarEvent | null {
    const future = cal.events
      .filter((e) => !e.processed && e.date >= cal.currentDate)
      .sort((a, b) => a.date.localeCompare(b.date));
    return future[0] ?? null;
  }

  /**
   * Datum um einen Tag vorschieben (ISO).
   * WICHTIG: durchgehend in UTC gerechnet (T00:00:00Z + setUTCDate), damit die
   * Berechnung unabhängig von der Zeitzone des Browsers ist. Mit lokaler Zeit
   * (z.B. Europe/Berlin, UTC+2) führte toISOString() zu einem Off-by-one, wodurch
   * das Datum nicht vorrückte ("Voranschreiten funktioniert nicht").
   */
  static nextDay(dateISO: string): string {
    const d = new Date(dateISO + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  }

  /** Addiert n Tage zu einem ISO-Datum (UTC, korrekt über Monats-/Jahresgrenzen). */
  static addDays(dateISO: string, n: number): string {
    const d = new Date(dateISO + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /** Ob das Saisonende erreicht ist. */
  static isSeasonOver(cal: GameCalendar): boolean {
    return cal.currentDate >= cal.seasonEndDate;
  }

  /** Immer deutsch („Sa, 15. Aug 1980“): für gespeicherte Spieltexte (Meldungen, Gesprächszeilen).
   *  Die Übersetzung erkennt das deutsche Datum im Satz; ein schon übersetztes Datum in einem
   *  deutschen Satz fände sie nicht (Klicktest 14.12.2026: Auslosungs-Meldung halb deutsch). */
  static formatDateDe(dateISO: string): string {
    return CalendarEngine.formatDate(dateISO, true);
  }

  /** Formatiert ein ISO-Datum als "Sa, 15. Aug 1980" (zeitzonen-unabhängig, UTC). */
  static formatDate(dateISO: string, de = false): string {
    const d = new Date(dateISO + 'T00:00:00Z');
    if (!de && !isGerman()) {
      // Andere Sprachen: britische Schreibweise Gebietsschema der Sprache, z. B. „Sat 15 Aug 1980“ (zusammengesetzt findet das Wörterbuch es nicht).
      const en = d.toLocaleDateString(numLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      return en.replace(/,/g, '').replace(/\bSept\b/, 'Sep');
    }
    const days = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    return `${days[d.getUTCDay()]}, ${d.getUTCDate()}. ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
}
