// =============================================================================
// Newscenter-Liste „Stapel“ (Wahl Pascal 17.12.2026, Mockup 04): offene Entscheidungen
// stehen oben im Block „Wartet auf dich“, gleichartige Meldungen (Arztberichte,
// „Vor dem großen Spiel“, wöchentliche Jugend-Meldungen …) werden zu einer Zeile mit
// Anzahl gestapelt. Reine Anzeige-Logik, nichts wird gespeichert.
// =============================================================================
import type { InboxMessage, MsgImpact } from '../../../types';
import { WD_SHORT } from '../../../ui/format';
import { needsDecision } from '../inboxFilter';

export interface NewsRow {
  /** Nachrichten-ID oder `stack:<schlüssel>`. */
  id: string;
  /** Neueste zuerst; bei einer einzelnen Nachricht genau eine. */
  msgs: InboxMessage[];
  /** Zeile mit mehreren gleichartigen Meldungen. */
  stack: boolean;
  /** Titel in der Liste (Stapel: gemeinsamer Betreff bzw. sein Anfang). */
  title: string;
}

const dayNo = (iso: string) => Math.floor(Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / 864e5);

/** Anfang des Betreffs vor dem Doppelpunkt („Arztbericht: 2 kleine Ausfälle“ → „Arztbericht“). */
function subjectBase(s: string): string {
  const i = s.indexOf(':');
  return i > 0 && i <= 40 ? s.slice(0, i).trim() : s.trim();
}

/** Schlüssel gleichartiger Meldungen: Kategorie + Betreff (bzw. Anfang vor „:“), Zahlen gleichgesetzt. */
export function stackKey(m: InboxMessage): string {
  return `${m.category}|${subjectBase(m.subject).replace(/\d+/g, '#')}`;
}

/** Liste in „Wartet auf dich“ (offene Entscheidungen) und gestapelte Zeilen zerlegen; Reihenfolge wie `list`. */
export function buildNewsRows(list: InboxMessage[]): { wait: NewsRow[]; rows: NewsRow[] } {
  const wait: NewsRow[] = [];
  const rows: NewsRow[] = [];
  const byKey = new Map<string, NewsRow>();
  for (const m of list) {
    if (needsDecision(m)) { wait.push({ id: m.id, msgs: [m], stack: false, title: m.subject }); continue; }
    const k = stackKey(m);
    const hit = byKey.get(k);
    if (hit) { hit.msgs.push(m); continue; }
    const r: NewsRow = { id: `stack:${k}`, msgs: [m], stack: false, title: m.subject };
    byKey.set(k, r);
    rows.push(r);
  }
  for (const r of rows) {
    if (r.msgs.length < 2) { r.id = r.msgs[0].id; continue; }
    r.stack = true;
    const same = r.msgs.every((m) => m.subject === r.msgs[0].subject);
    r.title = same ? r.msgs[0].subject : subjectBase(r.msgs[0].subject);
  }
  return { wait, rows };
}

/** Kurzes Datum in der Liste: „Heute“, „Gestern“, in der letzten Woche „So 08.12.“, sonst „08.12.“.
 *  `withYear` (Zeitleiste eines Stapels, Wunsch Pascal 19.12.2026): Datum immer mit Jahr „25.11.30“. */
export function shortDay(iso: string, today: string, withYear = false): string {
  const d = dayNo(today) - dayNo(iso);
  if (d <= 0) return 'Heute';
  if (d === 1) return 'Gestern';
  const dm = `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
  if (d < 7 && !withYear) return `${WD_SHORT[new Date(iso.slice(0, 10) + 'T00:00:00Z').getUTCDay()]} ${dm}`;
  return iso.slice(0, 4) === today.slice(0, 4) && !withYear ? dm : `${dm}${iso.slice(2, 4)}`;
}

/** Restzeit bis zur Frist einer Entscheidung: „noch 7 Tage“, „noch 1 Tag“, „heute fällig“. */
export function daysLeftText(deadline: string, today: string): string {
  const d = dayNo(deadline) - dayNo(today);
  return d <= 0 ? 'heute fällig' : d === 1 ? 'noch 1 Tag' : `noch ${d} Tage`;
}

const MONEY = /(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?\s(?:Bio|Mrd|Mio|Tsd)\.|\d+)\s(DM|€|EUR)/;

/**
 * Auswirkung einer Meldung auf einen Blick (Wunsch Pascal 19.12.2026: „man sollte auf den ersten Blick sehen,
 * wie viel es kostet“): gespeicherte `impact`, sonst der erste Geldbetrag im Text (Kosten mit „−“), sonst die
 * Moral-Reaktion der Spieler. Leer, wenn nichts zu erkennen ist.
 */
export function impactOf(m: InboxMessage): MsgImpact[] {
  if (m.impact?.length) return m.impact;
  const text = `${m.subject}\n${m.shortText}\n${m.bodyText}`;
  const hit = MONEY.exec(text);
  if (hit) {
    const cost = /Strafe|Rechnung|Gebühr|kostet|Kosten|zahlen|Ausgabe|Schaden|Nachzahlung/i.test(text);
    const gain = !cost && /Einnahme|Prämie|erhält|erhältst|Spende|Gewinn|überweist|Zuschuss|Erlös|bringt/i.test(text);
    const value = `${cost ? '−' : gain ? '+' : ''}${hit[1]} ${hit[2]}`;
    return [{ label: cost ? 'Kosten' : gain ? 'Einnahme' : 'Betrag', value, tone: cost ? 'neg' : gain ? 'pos' : undefined }];
  }
  if (m.moraleFx?.length) {
    const avg = Math.round(m.moraleFx.reduce((s, x) => s + x.d, 0) / m.moraleFx.length);
    if (avg) return [{ label: 'Moral', value: `${avg > 0 ? '+' : '−'}${Math.abs(avg)}`, tone: avg > 0 ? 'pos' : 'neg' }];
  }
  return [];
}

/** Eine Zeile eines Stapels in der Zeitleiste: Überschrift + Zusatz. */
export function stackEntry(m: InboxMessage, sameSubject: boolean): { title: string; sub: string } {
  // Gleicher Betreff (z. B. wöchentliche Meldungen): erste Aufzählungszeile bzw. Kurztext als Überschrift.
  const bullet = m.bodyText.split('\n').map((l) => l.trim()).find((l) => l.startsWith('•'))?.replace(/^•\s*/, '');
  if (sameSubject) return { title: bullet ?? m.shortText ?? m.subject, sub: bullet ? m.shortText : '' };
  const i = m.subject.indexOf(':');
  return { title: i > 0 && i <= 40 ? m.subject.slice(i + 1).trim() : m.subject, sub: bullet ?? m.shortText };
}

/** Text ohne den Vorspann, wenn der Text genau damit beginnt (Wunsch Pascal: nichts doppelt). */
export function bodyWithoutLead(m: InboxMessage): string {
  const lead = m.shortText?.trim();
  const body = m.bodyText ?? '';
  if (lead && lead !== body.trim() && body.trimStart().startsWith(lead)) return body.trimStart().slice(lead.length).replace(/^\s+/, '');
  return body;
}
