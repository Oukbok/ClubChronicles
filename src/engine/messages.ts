// =============================================================================
// Club Chronicles — Nachrichten-/E-Mail-System
// =============================================================================
// Erzeugt und verwaltet Inbox-Nachrichten ("Nachrichten"-Bereich).
// Jede Nachricht ist eine kleine E-Mail (Absender, Betreff, Datum, Fließtext)
// mit Gelesen/Ungelesen-Status. Wird in App.tsx bei Spiel-Events befüllt.
// =============================================================================
import { InboxMessage, MessageCategory, MsgImpact } from '../types';
import { seqId } from './idSeq';

/** Erzeugt eine eindeutige, serialisierbare Nachrichten-ID (laufende Nummer des Spielstands, engine/idSeq.ts). */
export function newMessageId(): string {
  return seqId('msg-');
}

/** Parameter zum Erstellen einer Nachricht. */
export interface MessageInput {
  date: string;
  category: MessageCategory;
  from: string;
  subject: string;
  shortText: string;
  bodyText: string;
  actionRequired?: boolean;
  relatedId?: string;
  impact?: MsgImpact[];
}

/** Baut ein vollständiges {@link InboxMessage}-Objekt (ungelesen). */
export function makeMessage(input: MessageInput): InboxMessage {
  return {
    id: newMessageId(),
    date: input.date,
    category: input.category,
    from: input.from,
    subject: input.subject,
    shortText: input.shortText,
    bodyText: input.bodyText,
    read: false,
    actionRequired: input.actionRequired ?? false,
    relatedId: input.relatedId,
    ...(input.impact?.length ? { impact: input.impact } : {}),
  };
}

/**
 * Fügt eine Nachricht vorne in die Liste ein (neueste zuerst) und begrenzt die
 * Gesamtzahl, damit der Speicherstand nicht unbegrenzt wächst.
 */
export function pushMessage(list: InboxMessage[], msg: InboxMessage, max = 80): void {
  list.unshift(msg);
  if (list.length > max) list.length = max;
}

/** Anzahl ungelesener Nachrichten (für Badge). */
export function unreadCount(list: InboxMessage[]): number {
  return list.reduce((n, m) => (m.read ? n : n + 1), 0);
}

/** Deutsche Labels je Kategorie (für UI). */
export const CATEGORY_META: Record<MessageCategory, { label: string }> = {
  transfer: { label: 'Transfer' },
  injury: { label: 'Medizin' },
  match: { label: 'Spiel' },
  board: { label: 'Vorstand' },
  contract: { label: 'Vertrag' },
  training: { label: 'Training' },
  media: { label: 'Presse' },
  cup: { label: 'Pokal' },
  milestone: { label: 'Meilenstein' },
  general: { label: 'Allgemein' },
};

/**
 * Wichtige Nachrichten: offene Entscheidungen (Ereignis mit Auswahl, noch nicht gelöst).
 * Solange es eine gibt, ist „Weiter“ gesperrt und verweist auf die Nachrichten.
 */
export function pendingDecisions(list: InboxMessage[]): InboxMessage[] {
  return list.filter((m) => m.choices?.length && m.eventRef && !m.eventRef.resolved);
}

/** Älteste Nachricht, die noch eine Entscheidung verlangt (Ziel des roten Briefs „Nachrichten“). */
export function oldestPendingDecision(list: InboxMessage[]): InboxMessage | undefined {
  const open = pendingDecisions(list);
  let best: InboxMessage | undefined, bestIdx = -1;
  for (const m of open) {
    const i = list.indexOf(m);
    // Älter = früheres Datum; bei gleichem Datum die weiter hinten einsortierte (Liste ist neu → alt).
    if (!best || m.date < best.date || (m.date === best.date && i > bestIdx)) { best = m; bestIdx = i; }
  }
  return best;
}

/** Ereignis: Newscenter springt zur ältesten offenen Entscheidung (auch wenn es schon offen ist). */
export const JUMP_DECISION_EVENT = 'fm:jump-decision';
