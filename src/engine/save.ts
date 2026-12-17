// =============================================================================
// Club Chronicles — Speichern & Laden
// =============================================================================
// Speicherstände werden als JSON abgelegt – im Browser in IndexedDB, in der
// Desktop-Fassung als Dateien (engine/saveStore.ts), Rückfall localStorage. Der zentrale
// Game-Zustand ist ein reines Datenobjekt (Records + Arrays) und damit direkt
// serialisierbar. Zu jedem Slot wird Metadaten (Verein, Manager, Datum) geführt,
// damit der Lade-Screen eine Vorschau anzeigen kann.
// =============================================================================

import { type SaveBackend, desktopApi, idbAvailable, idbBackend, pickSaveBackend } from './saveStore';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';

/** Format-Version des Speicherstands (für spätere Migrationen). */
// v5: Ligareform-System (game.appliedReforms). Ältere Stände werden in doLoad
//     nachgerüstet und bleiben ladbar.
// v6: DDR-Ligasystem (DDR-Oberliga/DDR-Liga bis 1991/92, Wiedervereinigungs-
//     Reform). v5-Stände vor der Wende erhalten die DDR-Pyramide in doLoad
//     nachgerüstet; Stände ab 1991/92 gelten als bereits integriert.
// v7: Neues Spieler-Attribut "Frische" (0–100, unabhängig von der Fitness).
//     Ältere Stände ohne `frische` erhalten in doLoad den Wert 100 (bzw. die
//     aktuelle Fitness als sinnvollen Startwert) nachgerüstet.
// v8: Kosmetische Vereins-Anpassung — optionale Felder `Club.customCrest`
//     (Data-URL-Wappen) und `Club.kits` (Heim-/Auswärtstrikot). Beide sind
//     OPTIONAL: Altstände ohne diese Felder bleiben voll ladbar; das Wappen
//     fällt auf das generierte SVG zurück und die Trikots werden aus
//     `Club.colors` abgeleitet (siehe data/kits.ts, ClubCrest.tsx). Es ist
//     daher keine aktive Migration in doLoad nötig.
//     HINWEIS: Die im Vereins-Editor gesetzten Anpassungen werden zusätzlich
//     SPIELWEIT und save-unabhängig in einem EIGENEN localStorage-Schlüssel
//     abgelegt (`fm1975_club_overrides`, keyed nach club.id — siehe
//     data/clubOverrides.ts). Dieser Store liegt AUSSERHALB des Save-Schemas,
//     gilt über alle Spielstände hinweg und erfordert KEINE SAVE_VERSION-
//     Erhöhung. Das Save-Objekt wird lediglich abwärtskompatibel mitgepflegt.
// v10: Manager-KI — KI-Vereine haben Trainer (`Club.coach`, `Club.coachHistory`),
//     arbeitslose Trainer in `game.coachPool`, Kaderplanung in `game.aiMarket`.
//     Alle Felder optional; Altstände bekommen in doLoad (App.tsx →
//     migrateAiClubs, game/aiClubs.ts) Trainer zugewiesen.
// v11 (Sammel-Update): Hallenfußball (`game.indoor`: Turniere, Tour, Masters-Historie)
//     und Trainingslager (`game.camps`: Buchungen, KI-Lager, Verlauf). Beide optional,
//     Nachrüstung idempotent über migrateWinter (game/winterShared.ts) in doLoad.
//     Masters-Titel als TitleKind 'halle' in `clubRecords`.
// v11 (Sammel-Update): Stadionumfeld — optionales `Club.grounds` (Lage, Fläche,
//     Parkplätze, ÖPNV, Handel, Sicherheit, Hospitality, Medien, Bauvorhaben).
//     Altstände bekommen in doLoad (App.tsx → migrateGrounds, game/groundsGame.ts)
//     eine epochentypische Ausstattung; vorhandene Einrichtungen bleiben unverändert.
// v11 (Sammel-Update): Nachwuchs-Investitionen — `Club.youthInvest` (Bausteine,
//     Etat, Ausbildungsqualität, Ruf, Durchlässigkeit), `game.youthRace`,
//     `game.youthInvestTick`, `development.reserveMinutes`. Alle Felder optional;
//     Altstände werden in doLoad (App.tsx → migrateYouthInvest,
//     game/youthInvest.ts) idempotent aus der alten Akademie-Stufe abgeleitet.
// v11 (Sammel-Update): Finanzniveau realistisch (Erstligist 1975 ≈ 4,5 Mio. DM statt
//     ≈ 15 Mio.). Optionales Feld `Game.financeLevel` (fehlt = altes Niveau); doLoad
//     (App.tsx → migrateFinanceLevel, game/financeMigration.ts) rechnet Kontostände,
//     Bilanzen, Kredite, Gehälter, Budgets, Eintritt und Auslastung einmalig um.
export const SAVE_VERSION = 11;

/** Metadaten eines Speicherstands (für die Slot-Übersicht). */
export interface SaveMeta {
  /** Slot-Schlüssel (z.B. "slot-1" oder "auto"). */
  slot: string;
  /** Anzeigename des Spielstands. */
  name: string;
  managerName: string;
  clubName: string;
  clubId: string;
  season: string;
  /** Aktuelles In-Game-Datum (ISO). */
  gameDate: string;
  /** Realer Zeitstempel des Speicherns (ISO). */
  savedAt: string;
  version: number;
  /** Ironman-Stand (game/ironman.ts): wird nur vom eigenen Spiel geschrieben. */
  ironman?: boolean;
  /** Angaben für die Karte im Fenster „Spiel laden“ (game/saveCard.ts, seit 17.12.2026); fehlt bei älteren Ständen. */
  card?: import('../game/saveCard').SaveCard;
}

/** Ein vollständiger Speicherstand: Metadaten + serialisierter Spielzustand. */
export interface SaveSlot<T = unknown> {
  meta: SaveMeta;
  game: T;
}

const KEY_PREFIX = 'fm1980_save_';
const INDEX_KEY = 'fm1980_saves_index';
export const SETTINGS_KEY = 'fm1980_settings';

// Marker-Präfix für komprimierte Speicherstände. Ein Spielstand kann sehr groß
// werden (mehrere MB als JSON) und localStorage ist je Origin auf ~5 MB gedeckelt.
// Wir komprimieren den JSON daher mit lz-string (compressToUTF16, für die
// 2-Byte-Zeichen von localStorage optimiert) und legen ihn mit diesem Marker ab.
// Werte OHNE Marker sind unkomprimierte Altstände und bleiben abwärtskompatibel
// ladbar (siehe readSlot).
const LZ_MARKER = 'LZ1:';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Schreibt ein Save-Payload komprimiert in einen Slot.
 * Der JSON wird mit lz-string komprimiert und mit LZ_MARKER versehen.
 * Wirft bei Quota-Überschreitung (vom Aufrufer abgefangen).
 */
function writeSlot<T>(slot: string, payload: SaveSlot<T>): void {
  const json = JSON.stringify(payload);
  const compressed = LZ_MARKER + compressToUTF16(json);
  localStorage.setItem(KEY_PREFIX + slot, compressed);
}

/**
 * Liest ein Save-Payload aus einem Slot. Erkennt automatisch komprimierte
 * (LZ_MARKER) und unkomprimierte Altstände und liefert das geparste Objekt
 * bzw. null, falls der Slot leer/defekt ist.
 */
function readSlot<T>(slot: string): SaveSlot<T> | null {
  const raw = localStorage.getItem(KEY_PREFIX + slot);
  if (!raw) return null;
  if (raw.startsWith(LZ_MARKER)) {
    const json = decompressFromUTF16(raw.slice(LZ_MARKER.length));
    return safeParse<SaveSlot<T>>(json);
  }
  // Legacy: unkomprimierter Altstand
  return safeParse<SaveSlot<T>>(raw);
}

/** Ob localStorage in der aktuellen Umgebung verfügbar ist. */
export function storageAvailable(): boolean {
  try {
    const k = '__fm1980_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

/** Liest den Slot-Index (Liste aller Slot-Schlüssel). */
function readIndex(): string[] {
  return safeParse<string[]>(localStorage.getItem(INDEX_KEY)) ?? [];
}

function writeIndex(slots: string[]): void {
  localStorage.setItem(INDEX_KEY, JSON.stringify(Array.from(new Set(slots))));
}

// -----------------------------------------------------------------------------
// Speicherort (engine/saveStore.ts): Browser = IndexedDB, Desktop = Dateien im
// Benutzerordner; Rückfall localStorage. Die Metadaten liegen zusätzlich im
// Speicher (`metaCache`), damit Liste und freie Slots ohne Warten verfügbar sind.
// `initSaveStore` beim Start: lädt die Liste und zieht ältere Stände einmalig um
// (localStorage → Speicherort, in der Desktop-Fassung auch IndexedDB → Dateien;
// die Quelle wird erst nach erfolgreichem Schreiben gelöscht).
// -----------------------------------------------------------------------------
let backend: SaveBackend | null = null;
let metaCache: Map<string, SaveMeta> | null = null;
let initP: Promise<void> | null = null;

/** Desktop: Stände aus der IndexedDB früherer Fassungen in Dateien übernehmen (vorhandene Dateien gewinnen). */
async function moveIdbSaves(to: SaveBackend, known: Map<string, SaveMeta>): Promise<void> {
  if (!idbAvailable()) return;
  try {
    for (const m of await idbBackend.metas<SaveMeta>()) {
      if (!m?.slot) continue;
      if (!known.has(m.slot)) {
        const json = await idbBackend.get(m.slot);
        if (!json) continue;
        await to.put(m.slot, m, json);
        known.set(m.slot, m);
      }
      await idbBackend.remove(m.slot);
    }
  } catch { /* Rest bleibt in IndexedDB und wird beim nächsten Start erneut versucht */ }
}

export function initSaveStore(): Promise<void> {
  if (initP) return initP;
  initP = (async () => {
    const metas = new Map<string, SaveMeta>();
    metaCache = metas;
    const b = pickSaveBackend();
    if (b) {
      try {
        for (const m of await b.metas<SaveMeta>()) if (m?.slot) metas.set(m.slot, m);
        backend = b;
      } catch { backend = null; }
    }
    if (backend?.kind === 'desktop') await moveIdbSaves(backend, metas);
    if (!storageAvailable()) return;
    const idx = readIndex();
    if (!backend) {
      for (const slot of idx) { const s = readSlot(slot); if (s?.meta) metas.set(slot, s.meta); }
      return;
    }
    // Umzug alter localStorage-Stände (auch von Tests eingespielte) in den Speicherort.
    const left: string[] = [];
    for (const slot of idx) {
      const raw = localStorage.getItem(KEY_PREFIX + slot);
      if (!raw) continue;
      const json = raw.startsWith(LZ_MARKER) ? decompressFromUTF16(raw.slice(LZ_MARKER.length)) : raw;
      const s = safeParse<SaveSlot<unknown>>(json);
      if (!s?.meta) { left.push(slot); continue; }
      const meta = { ...s.meta, slot };
      try {
        await backend.put(slot, meta, json);
        metas.set(slot, meta);
        localStorage.removeItem(KEY_PREFIX + slot);
      } catch { left.push(slot); metas.set(slot, meta); }
    }
    writeIndex(left);
  })();
  return initP;
}

function cache(): Map<string, SaveMeta> {
  if (!metaCache) {
    // Vor initSaveStore (Tests, frühe Aufrufe): Liste aus localStorage.
    metaCache = new Map();
    if (storageAvailable()) for (const slot of readIndex()) { const s = readSlot(slot); if (s?.meta) metaCache.set(slot, s.meta); }
  }
  return metaCache;
}

/** Wo die Spielstände liegen (für die Einstellungen/Anzeige). */
export function saveBackend(): 'indexeddb' | 'desktop' | 'localstorage' { return backend?.kind ?? 'localstorage'; }

/**
 * Speichert einen Spielstand unter dem angegebenen Slot.
 * @returns true bei Erfolg.
 */
export async function saveGame<T>(slot: string, meta: Omit<SaveMeta, 'slot' | 'savedAt' | 'version'>, game: T): Promise<boolean> {
  const fullMeta: SaveMeta = {
    ...meta,
    slot,
    savedAt: new Date().toISOString(),
    version: SAVE_VERSION,
  };
  const payload: SaveSlot<T> = { meta: fullMeta, game };
  try {
    if (backend) {
      await backend.put(slot, fullMeta, JSON.stringify(payload));
    } else {
      if (!storageAvailable()) return false;
      writeSlot(slot, payload);
      const idx = readIndex();
      if (!idx.includes(slot)) writeIndex([...idx, slot]);
    }
    cache().set(slot, fullMeta);
    return true;
  } catch {
    return false; // z.B. Quota überschritten
  }
}

/** Lädt einen kompletten Speicherstand (Meta + Spielzustand). */
export async function loadGame<T>(slot: string): Promise<SaveSlot<T> | null> {
  // Gerade aus einer Vorlage kopiert: dasselbe Objekt statt erneut lesen und parsen (Leistung, 12/2026).
  const fresh = justImported;
  justImported = null;
  if (fresh && fresh.slot === slot) return fresh.payload as SaveSlot<T>;
  if (backend) {
    try {
      const json = await backend.get(slot);
      if (json) return safeParse<SaveSlot<T>>(json);
    } catch { /* Rückfall unten */ }
  }
  if (!storageAvailable()) return null;
  return readSlot<T>(slot);
}

/** Synchron über localStorage (nur für Tests/Werkzeuge ohne IndexedDB). */
export function saveGameSync<T>(slot: string, meta: Omit<SaveMeta, 'slot' | 'savedAt' | 'version'>, game: T): boolean {
  try {
    const fullMeta: SaveMeta = { ...meta, slot, savedAt: new Date().toISOString(), version: SAVE_VERSION };
    writeSlot(slot, { meta: fullMeta, game });
    const idx = readIndex();
    if (!idx.includes(slot)) writeIndex([...idx, slot]);
    return true;
  } catch { return false; }
}
export function loadGameSync<T>(slot: string): SaveSlot<T> | null { return readSlot<T>(slot); }

/** Listet alle vorhandenen Speicherstände (Metadaten), neueste zuerst. */
export function listSaves(): SaveMeta[] {
  const metas = [...cache().values()];
  metas.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  return metas;
}

/** Löscht einen Speicherstand. */
export function deleteSave(slot: string): void {
  cache().delete(slot);
  if (backend) backend.remove(slot).catch(() => {});
  if (!storageAvailable()) return;
  localStorage.removeItem(KEY_PREFIX + slot);
  writeIndex(readIndex().filter((s) => s !== slot));
}

/** Ob mindestens ein Speicherstand existiert. */
export function hasSaves(): boolean {
  return listSaves().length > 0;
}

/** Erzeugt einen freien nummerierten Slot-Schlüssel (slot-1, slot-2, ...). */
export function nextFreeSlot(): string {
  const used = new Set(cache().keys());
  for (let i = 1; i <= 99; i++) {
    const key = `slot-${i}`;
    if (!used.has(key)) return key;
  }
  return `slot-${Date.now()}`;
}

// -----------------------------------------------------------------------------
// Persistente App-Einstellungen (unabhängig vom Speicherstand)
// -----------------------------------------------------------------------------

/** Anzeige-Modus des Spiels (unabhängig von der gewählten Auflösung). */
export type DisplayMode = 'window' | 'borderless' | 'fullscreen';

/**
 * Gewählte Auflösung. `'auto'` = native Desktop-Auflösung (Spiel füllt den
 * Viewport responsiv). Andernfalls ein Wert der Form `"1920x1080"`, der das
 * Spiel in einem zentrierten Rahmen mit passendem Seitenverhältnis darstellt
 * (Letterboxing/Pillarboxing). Für spätere Steam-Version vorbereitet.
 */
export type ResolutionSetting = 'auto' | string;

/** Global persistierte Einstellungen (Startbildschirm → Einstellungen). */
export interface AppSettings {
  /** Auto-Advance-Geschwindigkeit in ms/Tag. */
  speedMs: number;
  /** Automatisch speichern (z.B. am Saisonende / bei Spieltagen). */
  autosave: boolean;
  /** Ton-/Effekt-Platzhalter für spätere Blöcke. */
  soundEnabled: boolean;
  /** Auflösung: 'auto' oder "BREITExHÖHE" (z.B. "1920x1080"). */
  resolution: ResolutionSetting;
  /** Anzeige-Modus: Fenster / Randlos / Vollbild. */
  displayMode: DisplayMode;
  /** UI-Skalierung in Prozent (80–150), Default 100. */
  uiScale: number;
  /** Tischplatte als Seitenhintergrund (ui/desk.ts `DESK_WOODS`, Standard 'nussbaum'). */
  desk?: string;
  /** Darstellung Hell/Dunkel (ui/theme.ts, styles/35-dark.css; Standard 'hell'). Eigenes Feld – `theme` war früher der Style. */
  colorMode?: 'hell' | 'dunkel';
  /** Hintergrundfoto-Epoche im hellen Look (ui/backdrop.ts): 'auto' (fehlt) = Jahrzehnt des Spieldatums, sonst '1970' … '2030'. */
  backdropEra?: 'auto' | '1970' | '1980' | '1990' | '2000' | '2010' | '2020' | '2030';
  /** Grafikstufe der 3D-Ansichten (ui/stadiumQuality.ts; fehlt = automatisch nach Rechner). */
  graphics3d?: 'auto' | 'high' | 'medium' | 'low';
  /** Lichtkegel des Flutlichts in 3D (ui/stadiumQuality.ts). */
  cones3d?: 'aus' | 'dezent' | 'kraeftig';
  /** Kleine Animationen in 3D (Training, Leute, Fahrzeuge); fehlt = an. */
  anim3d?: boolean;
  /** Kleine Bildschirme: Schrift vergrößern (ändert die Proportionen gegenüber 4K; Standard aus). */
  fontLift?: boolean;
  /** Textmodus: Lesetempo des Tickers. */
  matchTextSpeed?: 'langsam' | 'normal' | 'schnell' | 'rasant';
  /** Textmodus: Spannungsmoment bei Großchancen (Text löst sich erst spät auf). */
  matchSuspense?: boolean;
  /** Textmodus: zur Halbzeit anhalten (Wechsel-Bildschirm mit Halbzeitansprache). */
  matchHalftimeTalk?: boolean;
  /** Textmodus: Co-Trainer wechselt Verletzte/Erschöpfte selbst (engine/match/sideline.ts). */
  matchAutoSubs?: boolean;
  /** Textmodus: anhalten, wenn bei dir ein Wechsel ansteht (Verletzung, Platzverweis, Erschöpfung, Co-Trainer). */
  matchStopSubs?: boolean;
  /** Textmodus: zur Schlussphase (75.) anhalten. */
  matchStopLate?: boolean;
  /** Textmodus: anhalten, wenn deine Elf in Rückstand gerät. */
  matchStopBehind?: boolean;
  /** Häufigkeit der Zufalls- und Vereinsereignisse. */
  eventFrequency?: 'wenige' | 'normal' | 'viele';
  /** Saison-Briefing zu Spielbeginn und Saisonwechsel automatisch öffnen (Standard an). */
  briefingAuto?: boolean;
  /** Auftakt-Animation vor dem Saison-Briefing (views/office/briefing/SeasonIntro.tsx). */
  briefingIntro?: boolean;
  /** Pokalauslosung als Show: immer, nur mit eigenem Verein (Standard) oder nur Nachricht. */
  drawShow?: 'immer' | 'eigener' | 'aus';
  /** Markierung: Standard der Auslosungs-Show auf „immer“ umgestellt (Wunsch Pascal). */
  drawShowV?: number;
  /** Version des Spieltempos (1 = 800 ms je Tag, Wunsch Pascal). */
  speedV?: number;
  /** Lautstärke des Klickgeräuschs 0–100 (Ton an/aus = soundEnabled). */
  clickVolume?: number;
  /** Markierung: Klickgeräusch einmalig eingeschaltet (vorher war Ton ein Platzhalter, Standard aus). */
  soundV?: number;
  /** Tempo der Ziehungs-Show. */
  drawSpeed?: 'langsam' | 'normal' | 'schnell';
  /** Bewertungsrunde als Show (screens/rating/) oder kompakte Liste. */
  ratingShow?: 'an' | 'aus';
  /** Hallenturniere deines Vereins als Show spielen (screens/indoor/) oder im Hintergrund (Standard an). */
  indoorShow?: 'an' | 'aus';
  /** Tempo des Hallen-Textmodus. */
  indoorSpeed?: 'langsam' | 'normal' | 'schnell';
  /** Masters-Qualifikation: Ø Punkte je Spiel (historisch, Standard) oder Platzierungspunkte je Turnier (game/indoorMasters.ts). */
  indoorScoring?: 'schnitt' | 'platz';
  /** Ehrungen (Die Besten der Saison, Gala Kristallstern) als Fenster zeigen oder nur Nachricht. */
  awardsShow?: 'an' | 'aus';
  /** Tempo der Bewertungs-Show. */
  ratingSpeed?: 'langsam' | 'normal' | 'schnell' | 'rasant';
  /** Bewertungsrunde: nach jedem Spieler auf „Spieler vor“ warten. */
  ratingStepwise?: boolean;
  /** Gehälter landesüblich je Sprache (Standard 'auto'), pro Jahr, pro Monat oder pro Woche anzeigen und eingeben (ui/format.ts `fmtWage`). */
  wagePeriod?: 'auto' | 'jahr' | 'monat' | 'woche';
  /** Version der Gehaltsanzeige-Einstellung (1 = „landesüblich“ eingeführt). */
  wagePeriodV?: number;
  /** Top-Transfers + Transferbilanz nach jedem Fensterschluss zeigen (views/transfers/window/, Standard an). */
  transferWindowShow?: boolean;
  /** Vorschau „Nächstes Spiel“ vor jedem eigenen Spiel (screens/prematch/; Standard an). */
  prematchScreen?: boolean;
  /** Gegnerbericht vor jedem eigenen Pflichtspiel, danach zur Aufstellung (screens/prematch/OppReportWindow.tsx; Standard an). */
  oppReportFirst?: boolean;
  /**
   * Häufigkeit der Pressekonferenzen/Interviews – nur die Vorgabe für neue Spiele (Startbildschirm).
   * Im Spiel gilt der Wert je Manager (`game.humans[id].pressFreq`, game/pressConf/freq.ts).
   * Alte Werte 'normal'/'gross'/'aus' liest `pressFreqOf` mit.
   */
  pressConf?: 'off' | 'occasional' | 'frequent' | 'normal' | 'gross' | 'aus';
  /**
   * Begleitete erste Saison (game/coachGuide.ts) – nur die Vorgabe für neue Spiele (Standard an).
   * Im Spiel gilt der Wert je Manager (`game.humans[id].guide`).
   */
  coachGuide?: boolean;
  /** Spielbericht nach „Simulieren“: immer (Standard), nur Pokal/Europapokal oder nie (Ergebnis dann nur im Newscenter). */
  matchReport?: 'immer' | 'pokal' | 'nie';
  /** Zuletzt gewählte Spielart (Hauptknopf der Vorschau). */
  lastMatchMode?: 'sim' | 'text';
  /** Sprache der Oberfläche ('de' | 'en' | 'es' | 'fr' | 'pt' | 'it'); fehlt sie, gilt die Systemsprache (src/i18n, Wahl Pascal 11.12.2026). */
  language?: string;
  /** Früher: gewählter Style. Wird ignoriert (einziger Look „Ruhig Flutlicht“, styles/30-theme.css). */
  theme?: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  speedMs: 800,
  autosave: true,
  soundEnabled: true,
  soundV: 1,
  clickVolume: 60,
  resolution: 'auto',
  displayMode: 'window',
  uiScale: 100,
  matchTextSpeed: 'normal',
  matchSuspense: true,
  matchHalftimeTalk: true,
  matchAutoSubs: false,
  matchStopSubs: true,
  matchStopLate: false,
  matchStopBehind: false,
  eventFrequency: 'normal',
  briefingAuto: true,
  briefingIntro: true,
  drawShow: 'immer',
  drawSpeed: 'normal',
  ratingShow: 'an',
  ratingSpeed: 'normal',
  wagePeriod: 'auto',
};

export function loadSettings(): AppSettings {
  if (!storageAvailable()) return { ...DEFAULT_SETTINGS };
  const s: AppSettings = { ...DEFAULT_SETTINGS, ...(safeParse<Partial<AppSettings>>(localStorage.getItem(SETTINGS_KEY)) ?? {}) };
  // Auslosungen großer Pokale immer zeigen (Wunsch Pascal): alter Standard „eigener“ einmalig auf „immer“.
  if ((s.drawShowV ?? 0) < 2) { if (s.drawShow === 'eigener') s.drawShow = 'immer'; s.drawShowV = 2; }
  // Klickgeräusch (Wunsch Pascal): der alte Platzhalter „Ton“ stand auf aus – einmalig einschalten.
  if ((s.soundV ?? 0) < 1) { s.soundEnabled = true; s.soundV = 1; }
  // Spieltempo (Wunsch Pascal): jeder Tag dauert 0,8 Sekunden – einmalig auf 800 ms setzen.
  if ((s.speedV ?? 0) < 1) { s.speedMs = 800; s.speedV = 1; }
  // Gehaltsanzeige (Wunsch Pascal 13.12.2026): alter Standard „pro Jahr“ einmalig auf „landesüblich“.
  if ((s.wagePeriodV ?? 0) < 1) { if (s.wagePeriod === 'jahr') s.wagePeriod = 'auto'; s.wagePeriodV = 1; }
  return s;
}

export function saveSettings(s: AppSettings): void {
  if (!storageAvailable()) return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
  settingsListeners.forEach((f) => f(s));
}

const settingsListeners = new Set<(s: AppSettings) => void>();
/** Rückruf bei jedem Speichern der Einstellungen (z. B. Klickgeräusch). */
export function onSettingsSaved(f: (s: AppSettings) => void): () => void {
  settingsListeners.add(f);
  return () => { settingsListeners.delete(f); };
}

// -----------------------------------------------------------------------------
// Vorlagen: mitgelieferte Spielstände (public/saves/index.json + Dateien im
// Speicherformat „LZ1:…“), für alle Spieler ladbar. Erzeugt mit
// `node scripts/make-test-saves.mjs` (nur zum Testen). Beim Laden wird die Vorlage in einen
// eigenen Slot kopiert und dann wie ein normaler Spielstand geöffnet.
// -----------------------------------------------------------------------------
export interface BuiltinSave {
  file: string; name: string; clubName: string; season: string; gameDate: string; note?: string;
  /** Dieselbe Datei in Stücken (Pfade unter saves/), vom Build erzeugt: live fehlt die ganze Datei (25-MiB-Grenze). */
  parts?: string[];
  /** Dieselbe Vorlage als gzip-JSON (vom Build erzeugt, Pfad unter saves/): lädt viel schneller als lz-string. */
  gz?: string;
  /** Erzeugungstag der Vorlage (YYYY-MM-DD); ältere Kopien im Speicher gelten als veraltet. */
  generated?: string;
  /** Karte im Fenster „Spiel laden“ (scripts/test-saves-cards.ts schreibt sie aus der Vorlage). */
  card?: import('../game/saveCard').SaveCard;
  managerName?: string;
  /** Zeitpunkt für die Reihenfolge (neuester links); fehlt = `generated`. */
  savedAt?: string;
}

/** Slot-Präfix der Vorlagen-Kopien – keine eigenen Spielstände des Spielers. */
export const BUILTIN_SLOT_PREFIX = 'vorlage-';
export const isBuiltinSlot = (slot: string) => slot.startsWith(BUILTIN_SLOT_PREFIX);
export const builtinSlotOf = (b: BuiltinSave) => `${BUILTIN_SLOT_PREFIX}${b.file.replace(/\.[a-z]+$/i, '')}`;
const generatedOf = (b: BuiltinSave) => b.generated ?? /\d{4}-\d{2}-\d{2}/.exec(b.note ?? '')?.[0];

/** Vorlagen-Liste; `null`, wenn sie nicht abrufbar war (offline oder 404) – dann nichts aufräumen, eigene
 *  Kopien bleiben. Live (Cloudflare) liegen die großen Dateien nur in Stücken vor (`parts`, public/.assetsignore,
 *  scripts/build.mjs `splitTestSaves`). Die
 *  Desktop-Fassung liefert die Test-Vorlagen nicht mit (desktop/package.json filtert `saves/`) – dort
 *  gar nicht erst fragen, sonst meldet die Konsole einen 404 (bricht `npm run test:desktop` ab). */
async function fetchBuiltinIndex(): Promise<BuiltinSave[] | null> {
  if (desktopApi()) return [];
  try {
    const r = await fetch('saves/index.json', { cache: 'no-cache' });
    if (!r.ok) return null;
    const list = await r.json();
    return Array.isArray(list) ? list as BuiltinSave[] : null;
  } catch { return null; }
}

/** Liste der Vorlagen (leer, wenn nicht vorhanden oder offline). */
export async function fetchBuiltinSaves(): Promise<BuiltinSave[]> {
  return (await fetchBuiltinIndex()) ?? [];
}

/** Vorlagen samt Grund, falls keine da sind (Hinweis im Fenster „Spiel laden“ statt stiller Leere). */
export async function fetchBuiltinSavesStatus(): Promise<{ list: BuiltinSave[]; missing: 'desktop' | 'unreachable' | null }> {
  if (desktopApi()) return { list: [], missing: 'desktop' };
  const list = await fetchBuiltinIndex();
  return list ? { list, missing: null } : { list: [], missing: 'unreachable' };
}

/**
 * JSON einer Vorlage aus der gzip-Fassung (Leistung 12/2026: lz-string auszupacken kostete 3–4 s).
 * null = keine gzip-Fassung oder der Browser kann sie nicht auspacken → Rückfall auf die .txt.
 * Hat ein Zwischenserver die Datei schon ausgepackt geliefert, ist sie bereits JSON.
 */
async function fetchBuiltinGzip(b: BuiltinSave): Promise<string | null> {
  if (!b.gz) return null;
  try {
    const r = await fetch(`saves/${b.gz}`, { cache: 'no-cache' });
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf[0] !== 0x1f || buf[1] !== 0x8b) return new TextDecoder().decode(buf);
    if (typeof DecompressionStream === 'undefined') return null;
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).text();
  } catch { return null; }
}

/** Text einer Vorlage: erst die ganze Datei (lokal), bei 404 die Stücke (live, 25-MiB-Grenze je Datei). */
async function fetchBuiltinText(b: BuiltinSave): Promise<string> {
  const gz = await fetchBuiltinGzip(b);
  if (gz) return gz;
  const r = await fetch(`saves/${b.file}`, { cache: 'no-cache' });
  if (r.ok) return r.text();
  if (!b.parts?.length) throw new Error(`Vorlage ${b.file} nicht gefunden`);
  const parts = await Promise.all(b.parts.map(async (p) => {
    const rp = await fetch(`saves/${p}`, { cache: 'no-cache' });
    if (!rp.ok) throw new Error(`Vorlage ${b.file}: Teil ${p} nicht gefunden`);
    return rp.text();
  }));
  return parts.join('');
}

/**
 * Entfernt veraltete Vorlagen-Kopien aus dem Speicher (Wunsch Pascal 12/2026: nur die drei aktuellen
 * Test-Vorlagen, keine alten wie „Test 20/30/40 Jahre“): Kopien, deren Vorlage es nicht mehr gibt
 * (Desktop: alle, dort gibt es keine Vorlagen), und Kopien, die vor der aktuellen Erzeugung der
 * Vorlage entstanden sind. Läuft nach `initSaveStore`; liefert die entfernten Slots.
 */
export async function pruneBuiltinSlots(): Promise<string[]> {
  const list = await fetchBuiltinIndex();
  if (!list) return [];
  const bySlot = new Map(list.map((b) => [builtinSlotOf(b), b]));
  const gone: string[] = [];
  for (const m of [...cache().values()]) {
    if (!isBuiltinSlot(m.slot)) continue;
    const b = bySlot.get(m.slot);
    const gen = b && generatedOf(b);
    if (!b || (gen && (m.savedAt ?? '').slice(0, 10) < gen)) { deleteSave(m.slot); gone.push(m.slot); }
  }
  return gone;
}

/** Zuletzt kopierte Vorlage (ein Mal von `loadGame` übernommen, sonst verworfen). */
let justImported: { slot: string; payload: SaveSlot<unknown> } | null = null;

/** Kopiert eine Vorlage in einen Slot („vorlage-…“) und liefert den Slot-Schlüssel. */
export async function importBuiltinSave(b: BuiltinSave): Promise<string> {
  const raw = await fetchBuiltinText(b);
  const json = raw.startsWith(LZ_MARKER) ? decompressFromUTF16(raw.slice(LZ_MARKER.length)) : raw;
  const payload = safeParse<SaveSlot<unknown>>(json);
  if (!payload?.game) throw new Error('Vorlage ist beschädigt');
  const slot = builtinSlotOf(b);
  payload.meta = { ...payload.meta, slot, name: b.name, clubName: b.clubName, season: b.season, gameDate: b.gameDate, ...(b.card ? { card: b.card } : {}), savedAt: new Date().toISOString(), version: payload.meta?.version ?? SAVE_VERSION };
  if (backend) await backend.put(slot, payload.meta, JSON.stringify(payload));
  else {
    writeSlot(slot, payload);
    const idx = readIndex();
    if (!idx.includes(slot)) writeIndex([...idx, slot]);
  }
  cache().set(slot, payload.meta);
  justImported = { slot, payload };
  return slot;
}
