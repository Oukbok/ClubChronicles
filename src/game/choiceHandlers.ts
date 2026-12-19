// Anmeldung der Entscheidungs-Nachrichten (KI-Angebote, Vereinsereignisse …).
// Eigene Datei ohne Laufzeit-Importe: So steht die Tabelle schon, bevor ein Modul
// seinen Typ anmeldet, egal in welcher Reihenfolge die Module geladen werden
// (vorher in eventsGame.ts; bei Kreis-Importen war sie dort noch undefined).
import type { Game } from './state';
import type { MessageEventRef } from '../types';

export const CHOICE_HANDLERS: Record<string, (g: Game, ref: MessageEventRef, choice: string) => { text: string; money?: { amount: number; text: string } }> = {};
