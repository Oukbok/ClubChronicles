// =============================================================================
// DATENSATZ-FORMAT („club-chronicles-dataset“, früher „pitchside-dataset“/„fm1975-dataset“) — alles, was Modder ändern können
// -----------------------------------------------------------------------------
// Ein Datensatz ist eine einzelne JSON-Datei. Er wird im externen Editor
// (/editor/) erstellt, im Spiel unter „Datensätze“ importiert und beim Start
// eines neuen Spiels gewählt. Der eingebaute Datensatz („builtin“) entspricht den
// Werten im Code; ein eigener Datensatz ersetzt ihn vollständig.
//
// Versionierung: `version` steigt bei inkompatiblen Änderungen. Fehlende Felder
// fallen beim Anwenden auf den eingebauten Datensatz zurück (abwärtskompatibel).
// =============================================================================
import type { PoolTown } from '../poolTowns';
import type { AmateurTown } from '../world/amateurTowns';
import type { ClubSeed, SecondLigaSeed } from '../generate';
import type { SimClub } from '../../engine/leagues';
import type { TierEra } from '../leagueTiers';
import type { EuroClub } from '../europe';
import type { CountrySeed, CountrySplit } from '../worldSeed';
import type { TimelineEvent } from '../timeline';
import type { LeagueReform, DivisionTarget } from '../reforms';
import type { StaffRole } from '../staff';
import type { MarketingArea } from '../marketing';
import type { Kit, FacilityKey } from '../../types';
import type { HistoryConfig } from '../history';
import type { LegendDef } from '../legends/types';
import type { RealClub, SeasonRow } from '../world/types';
import type { PhotoPose } from '../pressPhotos';
import type { CompPeriod } from '../competitions/overrides';

export const DATASET_FORMAT = 'club-chronicles-dataset';
/** Frühere Kennungen („fm1975-dataset“ bis 6.12.2026, „pitchside-dataset“ bis 16.12.2026): werden beim Lesen weiter angenommen und umgeschrieben. */
export const OLD_DATASET_FORMATS: readonly string[] = ['pitchside-dataset', 'fm1975-dataset'];
export const DATASET_VERSION = 1;

export interface DatasetMeta {
  id: string;
  name: string;
  author?: string;
  description?: string;
  created: string;
  updated?: string;
  /** Zeitpunkt des letzten Speicherns (ISO mit Uhrzeit, Editor › Datensätze). Optional. */
  savedAt?: string;
  /** Sprache der Texte in den Feldern selbst (BCP 47). Fehlt = Deutsch (`de`). */
  lang?: string;
}

/** Nur die serialisierbaren Felder einer Einrichtung (Effekte bleiben im Code). */
export interface FacilityData {
  key: FacilityKey;
  name: string;
  desc: string;
  baseCost: number;
  unlockYear?: number;
  obsoleteYear?: number;
}

export interface OriginData {
  id: string;
  nationality: string;
  face: string;
  first: string[];
  last: string[];
  /**
   * Optional: Vornamen je Geburtsjahrgang, `[abJahr, vornamen[]]` aufsteigend.
   * Fehlt das Feld (ältere Dateien), gelten die eingebauten Jahrgänge derselben
   * Herkunfts-ID; eine leere Liste schaltet sie ab (dann nur `first`).
   */
  firstByEra?: [number, string[]][];
  /** Optional: verdeckte Ethnie, Anteile der Gesichtsgruppen je Stützjahr. Fehlt = eingebaute Vorgabe bzw. immer `face`. */
  faceMix?: [number, Record<string, number>][];
}

export interface CrestEra { from: number; crest: string }

/** Ein eigenes Spielerfoto (Data-URL, WebP/JPEG/PNG) mit Anlass: allgemein oder eine Pose. */
export interface PlayerPhoto { pose: PhotoPose; img: string }

/**
 * Fotos eines Spielers bzw. einer Legende (Wunsch Pascal: Bilder in Zeitung und Newscenter).
 * Zuordnung: `legendId` (Eintrag in `legendsV2`, hält auch, wenn die Legende erst im
 * Spielverlauf entsteht) – sonst über den vollen Namen wie im Spiel, wahlweise
 * eingegrenzt per Geburtsjahr und aktuellem Verein (Spieler werden im Spiel erzeugt
 * und haben keine feste ID im Datensatz).
 */
export interface PlayerPhotoSet {
  id: string;
  legendId?: string;
  name?: string;
  born?: number;
  club?: string;
  photos: PlayerPhoto[];
  /**
   * Spielerbild (Porträt, Wunsch Pascal): ersetzt im Spiel überall das Gesicht (Profil,
   * Listen, Presse). Data-URL WebP/JPEG im Kopf-Format 512 × 600 (Editor schneidet zu).
   */
  portrait?: string;
  /**
   * Ethnie (Gesichtsgruppe, Wunsch Pascal): überschreibt im Spiel die verdeckte Ethnie
   * `Player.face` des zugeordneten Spielers (welche Gesichtsbilder er bekommt). Leer = automatisch.
   */
  face?: string;
}

export interface Dataset {
  format: typeof DATASET_FORMAT;
  version: number;
  meta: DatasetMeta;
  clubs: {
    /** 1. Liga zum Start 1975/76 (18 Vereine). */
    tier1: ClubSeed[];
    secondNord: SecondLigaSeed[];
    secondSued: SecondLigaSeed[];
    ddrOberliga: SimClub[];
    ddrLiga: SimClub[];
  };
  /** Wappen je Vereins-ID (Data-URL, PNG/SVG). */
  crests?: Record<string, string>;
  /** Spätere Wappen je Vereins-ID (Wunsch Pascal): gilt ab Saisonbeginn (1. Juli) des Jahres `from`
   *  und ersetzt das vorige; vor dem ersten Eintrag gilt `crests` bzw. das generierte Wappen. */
  crestEras?: Record<string, CrestEra[]>;
  /** Trikots je Vereins-ID. */
  kits?: Record<string, { home?: Kit; away?: Kit }>;
  europe: {
    countries: CountrySeed[];
    trends: Record<string, [number, number][]>;
    /** Niveau 1975 der Länder ohne Eintrag in `countries` (Länderschlüssel → Niveau, z. B. Deutschland 68). Fehlt = eingebaut. */
    levels?: Record<string, number>;
    splits: CountrySplit[];
    exclusions: { country: string; from: number; to: number }[];
    /** Europapokal-Starter der ersten Saison (comp = Wettbewerb). */
    clubs: EuroClub[];
    /** Deutsche Starter der ersten Saison (Vereins-IDs). */
    firstSeasonGerman: { ec: string[]; cwc: string[]; uefa: string[] };
  };
  timeline: TimelineEvent[];
  leagues: {
    base: DivisionTarget[];
    reforms: LeagueReform[];
  };
  facilities: FacilityData[];
  staff: StaffRole[];
  marketing: MarketingArea[];
  names: {
    origins: OriginData[];
    /** Herkunfts-Mischung je Stützjahr. */
    mix: [number, Record<string, number>][];
    /** Gesperrte Namenskombinationen („Vorname Nachname“). */
    blocked: string[];
  };
  /** Veraltet (Legenden entfernt): wird beim Anwenden ignoriert, bleibt nur für alte Dateien lesbar. */
  legends?: unknown[];
  /**
   * Starspieler der Fußballgeschichte (data/legends/types.ts). Fehlt das Feld,
   * gilt die eingebaute Liste; eine leere Liste schaltet sie ab.
   */
  legendsV2?: LegendDef[];
  /** Eigene Spielerfotos (Editor › Spielerfotos). Fehlt = keine. */
  playerPhotos?: PlayerPhotoSet[];
  /**
   * Aufstellungen je Epoche (Wunsch Pascal): Formations-ID → Jahrzehnte, in denen das System
   * typisch ist (1970 = 1975–79 … 2030 = ab 2030). Fehlt das Feld bzw. eine ID, gilt die
   * eingebaute Zuordnung aus data/formations.ts.
   */
  formationEras?: Record<string, number[]>;
  /**
   * Pressekonferenzen (Editor › Pressekonferenzen): eigene Fragen im Format `PressQuestionDef`
   * (game/pressConf/types.ts). Gleiche id ersetzt die eingebaute Frage; abschalten über `removed` `press:<id>`.
   * Fehlt = nur die eingebauten Fragen aus src/data/pressConf/pool/*.json.
   */
  pressQuestions?: import('../../game/pressConf/types').PressQuestionDef[];
  /**
   * Weltdaten (docs/specs/WORLD_DATA_SPEC.md): je Land (Code, z. B. 'ger', 'eng') alle Vereine
   * und je Saison (Startjahr als Schlüssel) die Ligen, Pokalsieger, Europapokal-Teilnehmer.
   * Fehlt das Feld oder ein Land, gelten die eingebauten Daten. Deutschland: gleiche IDs wie
   * `clubs`; geänderte Namen/Farben gelten auch für die Startvereine.
   */
  worldData?: Record<string, { clubs: RealClub[]; seasons: Record<string, SeasonRow> }>;
  /**
   * Wettbewerbe (Editor › Wettbewerbe, Wunsch Pascal): je Wettbewerb (`ec`, `cup`, `super:England`,
   * `league:ger:1` … – Liste in data/competitions/registry.ts) Perioden gleichen Reglements mit
   * Name, Kurzname, Trophäe, Teilnehmer-Regeln und Format. Fehlt das Feld, ein Wettbewerb, eine
   * Saison oder ein Feld der Periode, gilt das eingebaute Verhalten (data/competitions/overrides.ts).
   */
  competitions?: Record<string, CompPeriod[]>;
  /**
   * Erzeugte Vorgeschichte der übrigen Spieler beim Spielstart (game/backstory.ts, Wunsch Pascal 12/2026):
   * `off`, `moveEvery` (Jahre je Station), `freeShare`/`freeShareBosman` (Anteil ablösefreier Wechsel). Fehlt = Standard.
   */
  backstory?: import('../../game/backstoryRules').BackstoryRules;
  /**
   * Bewusst gelöschte eingebaute Einträge (Editor), damit `upgradeDataset` (upgrade.ts) sie beim
   * Ergänzen neuer Spieldaten nicht zurückholt: `legend:<id>`, `club:<land>:<id>`, `season:<land>:<jahr>`, `pool:<land>:<ort>`, `press:<frage-id>` (Pressekonferenz-Frage abgeschaltet).
   */
  removed?: string[];
  /**
   * Texte des Datensatzes in weiteren Sprachen: Sprachcode (BCP 47, z. B. `en`, `fr`, `pt-BR`) → { Grundtext: Übersetzung }.
   * Der Grundtext ist der Wert, der im Feld steht (Sprache `meta.lang`, Standard Deutsch). Das Spiel legt diese Texte über
   * seine eigenen Wörterbücher (`setContentTexts` in src/i18n). Im Editor: Sprache der Inhalte oben in der Seitenleiste.
   */
  i18n?: Record<string, Record<string, string>>;
  /**
   * Amateur-Pool je Land (Ländercode → Orte), aus denen erfundene Vereine unterhalb der echten Vereine entstehen
   * (Nachrücker, tiefere Ligen). Deutschland mit `region` (north/west/south/northeast). Fehlt ein Land = eingebaut.
   */
  amateurPools?: Record<string, AmateurTown[]>;
  /**
   * Ligastruktur bis zur 4. Ebene je Land (Ländercode → Epochen ab Saison-Startjahr, je Ebene Name, Staffeln,
   * Mannschaften je Staffel bzw. null = regional), data/leagueTiers.ts. Nur geänderte Länder; fehlt = eingebaut.
   * Wirkt auf die 3./4. Ebene im Ausland und die Anzeige des Ligensystems (Ebene 1/2 kommen aus den Weltdaten).
   */
  leagueTiers?: Record<string, TierEra[]>;
  /** Größe der 1. Liga je Zeitraum ([ab Saison, Vereine]) der Länder ohne Weltdaten. Nur geänderte Länder. */
  leagueSizes?: Record<string, [number, number][]>;
  /** Veraltet (nur Deutschland, deutsche Regionen): beim Öffnen/Anwenden in `amateurPools.ger` umgestellt. */
  poolTowns?: PoolTown[];
  economy: {
    /** Erlös-Basis der 1. Liga in EUR je Stützjahr. */
    anchors: { year: number; value: number }[];
    revenueMix: { year: number; matchday: number; tv: number; commercial: number }[];
    /** Rekordkurve der Ablösen (Spitzenablöse je Jahr in EUR, Welt und Deutschland). Optional. */
    transferRecords?: { year: number; world: number; germany: number }[];
    /** Spitzenablöse der Heimatliga im Verhältnis zu Deutschland je Land (cc → [abJahr, faktor][]). Optional, fehlt = eingebaut. */
    homeFeeFactors?: Record<string, [number, number][]>;
  };
  history: HistoryConfig;
}

export interface DatasetSummary {
  id: string;
  name: string;
  author?: string;
  description?: string;
  updated?: string;
  savedAt?: string;
  clubs: number;
  builtin: boolean;
}

/** Kurzprüfung beim Import: Format, Version, Pflichtteile. Liefert Fehlermeldungen. */
export function validateDataset(d: unknown): string[] {
  const errs: string[] = [];
  const x = d as Partial<Dataset>;
  if (!x || typeof x !== 'object') return ['Keine gültige JSON-Struktur.'];
  if (OLD_DATASET_FORMATS.includes(x.format as string)) x.format = DATASET_FORMAT; // alte Dateien/Bibliothek
  if (x.format !== DATASET_FORMAT) errs.push(`Unbekanntes Format (erwartet „${DATASET_FORMAT}“).`);
  if (typeof x.version !== 'number' || x.version > DATASET_VERSION) errs.push(`Nicht unterstützte Version (${x.version}).`);
  if (!x.meta?.id || !x.meta?.name) errs.push('Meta-Angaben (id, name) fehlen.');
  const t1 = x.clubs?.tier1;
  if (!Array.isArray(t1) || t1.length < 6) errs.push('Die 1. Liga braucht mindestens 6 Vereine.');
  else {
    if (t1.length % 2 !== 0) errs.push('Die 1. Liga braucht eine gerade Zahl an Vereinen.');
    const ids = new Set<string>();
    for (const c of t1) {
      if (!c.id || !c.name) errs.push('Ein Verein der 1. Liga hat keine ID oder keinen Namen.');
      if (ids.has(c.id)) errs.push(`Doppelte Vereins-ID: ${c.id}`);
      ids.add(c.id);
    }
  }
  for (const k of ['secondNord', 'secondSued'] as const) {
    const l = x.clubs?.[k];
    if (l && l.length % 2 !== 0) errs.push(`${k === 'secondNord' ? '2. Liga Nord' : '2. Liga Süd'} braucht eine gerade Zahl an Vereinen.`);
  }
  if (x.worldData && typeof x.worldData === 'object') {
    for (const [cc, w] of Object.entries(x.worldData)) {
      if (!w || !Array.isArray(w.clubs) || typeof w.seasons !== 'object') { errs.push(`Weltdaten ${cc}: Vereine/Saisons fehlen.`); continue; }
      for (const [y, row] of Object.entries(w.seasons)) {
        if (!Array.isArray(row?.t1)) errs.push(`Weltdaten ${cc} ${y}: 1. Liga fehlt.`);
      }
    }
  }
  return errs;
}
