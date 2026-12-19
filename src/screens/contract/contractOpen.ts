// Öffnet den Verhandlungstisch (screens/contract/ContractScreen.tsx) von überall:
// Spielerprofil (Aktionsleiste, Reiter Vertrag), Rechtsklick-Menü, Nachrichten,
// Kader › Verträge, Transfermarkt/Spielerpool/Verhandlungen (Transfer) und die
// Mitarbeiter-Seiten sowie Finanzen › Sponsoring (Sponsoren, Namensrechte). Die Spiel-Shell (shell/GameShell.tsx) hört auf das Ereignis,
// hält die Zeit an und zeigt den Bildschirm.
import { closeAllProfiles } from '../../ui/closeProfiles';

export type ContractOpenReq =
  | { kind: 'renew'; pid: string }
  | { kind: 'transfer'; talkId: string }
  /** Leihe: du leihst einen Spieler aus (game/loanTalks.ts). */
  | { kind: 'loan'; talkId: string }
  /** Mitarbeiter: Person vom Arbeitsmarkt für eine Stelle (`role`) oder ein eigener Mitarbeiter (Verlängerung). */
  | { kind: 'staff'; id: string; role?: string; replaceId?: string }
  /** Sponsor: Angebot aus Sponsoring 2.0 (`offerId`), Namensrechte am Stadion (`naming` = Firma) oder Sponsor-Ereignis (`event`). */
  | { kind: 'sponsor'; offerId?: string; naming?: string; event?: string };

export const CONTRACT_SCREEN_EVENT = 'fm:contract-screen';

export function openContractScreen(req: ContractOpenReq): void {
  if (typeof window === 'undefined') return;
  // Aus einem Profil heraus: Profile schließen, der Verhandlungstisch steht vorn (Wunsch Pascal).
  closeAllProfiles();
  window.dispatchEvent(new CustomEvent<ContractOpenReq>(CONTRACT_SCREEN_EVENT, { detail: req }));
}
