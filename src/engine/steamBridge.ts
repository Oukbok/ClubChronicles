// =============================================================================
// Brücke zu Steam (nur Desktop-Fassung, desktop/steam.cjs über preload.cjs).
// Im Browser, ohne App-ID oder ohne laufenden Steam-Client liefert alles „aus“:
// `steamStatus()` → { available: false }, `steamUnlock` tut nichts.
// Der Editor läuft als Rahmen (iframe) bzw. eigenes Fenster: dort liegt die
// Brücke beim Spiel (`parent`/`opener`, gleicher Ursprung app://fm1975/).
// =============================================================================

export type SteamStatus =
  | { available: true; appId: number; fake?: boolean; user?: string }
  | { available: false; reason?: 'no-app-id' | 'no-module' | 'not-running' | 'restart' | 'off' | 'browser' };

export interface WorkshopPublish {
  /** Vorhandener Gegenstand (Aktualisieren), sonst neu anlegen. */
  itemId?: string;
  title: string;
  description?: string;
  changeNote?: string;
  fileName: string;
  content: string;
  preview?: Uint8Array;
  previewExt?: 'png' | 'jpg' | 'webp';
  tags?: string[];
  /** 0 öffentlich, 1 nur Freunde, 2 privat, 3 nicht gelistet (Steam). */
  visibility?: 0 | 1 | 2 | 3;
}

export interface WorkshopItem {
  itemId: string;
  /** Noch nicht heruntergeladen (Steam lädt im Hintergrund). */
  pending?: boolean;
  timestamp?: number;
  files: { name: string; data: Uint8Array }[];
}

export interface SteamApi {
  status(): Promise<SteamStatus>;
  /** Liefert die tatsächlich freigeschalteten Schlüssel zurück. */
  unlock(ids: string[]): Promise<string[]>;
  publish(p: WorkshopPublish): Promise<{ itemId: string; needsAgreement: boolean }>;
  subscribed(): Promise<WorkshopItem[]>;
  openItem(itemId: string): Promise<void>;
}

type Host = { clubChroniclesDesktop?: { steam?: SteamApi } };

function fromWindow(w: unknown): SteamApi | null {
  try {
    const s = (w as Host | null)?.clubChroniclesDesktop?.steam;
    return s && typeof s.status === 'function' ? s : null;
  } catch { return null; } // fremder Ursprung
}

/** Steam-Schnittstelle der Desktop-Hülle (auch aus dem Editor-Rahmen), sonst null. */
export function steamApi(): SteamApi | null {
  if (typeof window === 'undefined') return null;
  return fromWindow(window) ?? (window.parent !== window ? fromWindow(window.parent) : null) ?? fromWindow(window.opener);
}

let cached: Promise<SteamStatus> | null = null;

/** Steam-Zustand (einmal je Sitzung erfragt). */
export function steamStatus(): Promise<SteamStatus> {
  const api = steamApi();
  if (!api) return Promise.resolve({ available: false, reason: 'browser' });
  return (cached ??= api.status().catch((): SteamStatus => ({ available: false, reason: 'off' })));
}

/** Für Tests: Zustand neu erfragen. */
export function resetSteamStatus(): void { cached = null; }

/** Erfolge bei Steam freischalten (still, ohne Steam nichts). */
export async function steamUnlock(apiNames: string[]): Promise<string[]> {
  if (!apiNames.length) return [];
  const api = steamApi();
  if (!api || !(await steamStatus()).available) return [];
  try { return await api.unlock(apiNames); } catch { return []; }
}

/** Warum Steam aus ist – für Hinweise in der Oberfläche. */
export function steamOffText(s: SteamStatus): string {
  if (s.available === true) return '';
  switch (s.reason) {
    case 'browser': return 'Steam gibt es nur in der Desktop-Fassung.';
    case 'no-app-id': return 'Steam ist noch nicht eingerichtet (keine App-ID).';
    case 'no-module': return 'Steam-Anbindung fehlt in diesem Build.';
    case 'not-running': return 'Steam läuft nicht oder ist nicht angemeldet.';
    default: return 'Steam ist nicht verfügbar.';
  }
}
