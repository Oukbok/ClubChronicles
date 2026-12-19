// =============================================================================
// Nachrichtenbilder der Zentrale je Absender (Wunsch Pascal: Bilder wechseln je Jahrzehnt –
// Brief und Telex in den 70ern, Fax, PC, Laptop, Tablet …).
// Fotos unter `images/news/<epoche>/<kategorie>[_NN].webp`, Verzeichnis `data/photoIndex.ts`
// (`node scripts/photo-index.mjs`). Bildvorgaben: Prompt im Projektordner bilder/ (Teil B).
// =============================================================================
import type { InboxMessage } from '../types';
import { pickPhoto } from './pressPhotos';

export type NewsKind =
  | 'inbox' | 'board-room' | 'sporting-director' | 'medical' | 'academy' | 'scouting' | 'office'
  | 'construction' | 'marketing' | 'federation' | 'fan-relations' | 'chronicle' | 'private';

/** Absender (Feld `from`) → Bildkategorie; Prüfung der Reihe nach, erster Treffer zählt. */
const SENDERS: [RegExp, NewsKind][] = [
  [/Arzt|Physio|Reha|Medizin/i, 'medical'],
  [/Jugend|Amateur|Nachwuchs|Internat/i, 'academy'],
  [/Scout/i, 'scouting'],
  [/Sportdirektor|Teammanager|Spielausschuss|Mannschaftsrat|Trainerstab|Co-Trainer/i, 'sporting-director'],
  [/Vorstand|Präsident|Mitgliederversammlung|Aufsichtsrat/i, 'board-room'],
  [/Geschäftsstelle|Finanz|Lizenz|Buchhaltung|Kasse|money/i, 'office'],
  [/Bau|Platzwart|Stadionbetrieb/i, 'construction'],
  [/Vermarktung|Marketing|Sponsor|Fanshop|Medienabteilung/i, 'marketing'],
  [/Verband|Kommission|Weltverband|Ligaverband|Polizei|Sportgericht/i, 'federation'],
  [/Sicherheit|Ordnungsdienst/i, 'federation'],
  [/Fan/i, 'fan-relations'],
  [/Chronik|Briefing/i, 'chronicle'],
  [/Privat/i, 'private'],
];

export function newsKindOf(m: InboxMessage): NewsKind {
  for (const [re, k] of SENDERS) if (re.test(m.from)) return k;
  if (m.category === 'milestone') return 'chronicle';
  if (m.category === 'board') return 'board-room';
  return 'inbox';
}

/**
 * Schlechte Nachricht (Strafe, Ausschreitungen, Rechnung, Krise …)? Dann keine fröhlichen Bilder
 * (Wunsch Pascal 19.12.2026: „glückliches Bild passt nicht zum Event“ – Handschlag bei Ausschreitungen).
 */
const BAD_NEWS = /Ausschreitung|Krawall|Randale|Pyrotechnik|Platzsturm|Schlägerei|Strafe|Geldbuße|Polizei|Rechnung|Gebühr|Sportgericht|Punktabzug|Lizenz(auflage|entzug)|verweigert|Insolvenz|Schulden|Mahnung|Entlass|Rücktritt|Krise|Protest|Pfiffe|Beschwerde|Ärger|Streit|Chaos|abgelehnt|lehnt ab|geplatzt|Abstieg|nichts dahinter|verstimmt|Diebstahl|Einbruch|Unfall|Schaden|Rückfall|Karriereende|Verletz/i;
export const isBadNews = (m: InboxMessage) => BAD_NEWS.test(`${m.subject} ${m.shortText}`);

/** Fröhliche Fassungen der Nachrichtenbilder (in allen Epochen gleich nummeriert): Anstoßen, Handschlag. */
const CHEERFUL: Partial<Record<NewsKind, number[]>> = { 'board-room': [6, 10], 'fan-relations': [3, 10] };

/** Nachrichtenbild zur Absender-Kategorie, sonst null (dann ggf. „inbox“ als allgemeines Bild). */
export function newsPhotoFor(m: InboxMessage, opts?: { fallbackInbox?: boolean }): string | null {
  const year = +m.date.slice(0, 4);
  const kind = newsKindOf(m);
  if (kind === 'inbox' && !opts?.fallbackInbox) return null;
  const skip = isBadNews(m) ? (file: string, v: number) => !!CHEERFUL[file as NewsKind]?.includes(v) : undefined;
  return pickPhoto('news', 'news', year, [kind], `${m.id}|${m.date}`, skip)
    ?? (opts?.fallbackInbox ? pickPhoto('news', 'news', year, ['inbox'], `${m.id}|${m.date}`, skip) : null);
}
