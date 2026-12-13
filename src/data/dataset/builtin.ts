// =============================================================================
// Eingebauter Datensatz: Schnappschuss der Werte im Code (vor jeder Änderung).
// =============================================================================
import { CLUB_SEEDS, SECOND_LIGA_NORD_SEEDS, SECOND_LIGA_SUED_SEEDS } from '../generate';
import { DDR_LIGA_SEEDS, DDR_OBERLIGA_SEEDS } from '../ddr';
import { CWC_CLUBS, EC_CLUBS, EURO_FIRST_SEASON_GERMAN, UEFA_CLUBS } from '../europe';
import { COUNTRY_LEVELS, COUNTRY_SEEDS, COUNTRY_SPLITS, COUNTRY_TRENDS, EURO_EXCLUSIONS } from '../worldSeed';
import { TIMELINE } from '../timeline';
import { BASE_STRUCTURE, LEAGUE_REFORMS } from '../reforms';
import { FACILITIES } from '../../engine/infrastructure';
import { STAFF_ROLES } from '../staff';
import { MARKETING_AREAS } from '../marketing';
import { MIX, ORIGINS } from '../origins';
import { BLOCKED_NAMES } from '../namePools';
import { ANCHORS, REVENUE_MIX } from '../../engine/economy';
import { HISTORY } from '../history';
import { builtinHomeFeeFactors, TRANSFER_RECORD_ANCHORS } from '../transferRecords';
import { BUILTIN_LEGENDS, LEGENDS, legendsArePristine } from '../legends';
import { builtinWorldData } from '../world/index';
import { currentAmateurPools } from './amateurPools';
import { DATASET_FORMAT, DATASET_VERSION, Dataset } from './schema';

export const BUILTIN_ID = 'builtin';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

let pristine: Dataset | null = null;
/** Starspieler des Schnappschusses kommen aus BUILTIN_LEGENDS (nicht ein drittes Mal im Speicher). */
let pristineLegendsBuiltin = false;

/**
 * Der eingebaute Datensatz. Beim ersten Aufruf wird der unveränderte Code-Stand festgehalten.
 * `shareLegends`: Starspieler als Liste der eingebauten Einträge selbst (nur für `applyDataset`, das nichts daran ändert).
 */
export function builtinDataset(shareLegends = false): Dataset {
  if (!pristine) {
    // Leistung 12/2026: Ist die Starspieler-Liste noch die eingebaute (Normalfall), hält der Schnappschuss
    // sie nicht als eigene Kopie – sie entsteht bei jedem Aufruf wie bisher als frische Kopie.
    pristineLegendsBuiltin = legendsArePristine();
    pristine = snapshotCurrent(BUILTIN_ID, 'Standard (1975)', pristineLegendsBuiltin);
  }
  const d = clone(pristine);
  if (pristineLegendsBuiltin) d.legendsV2 = shareLegends ? BUILTIN_LEGENDS.slice() : clone(BUILTIN_LEGENDS);
  return d;
}

/** Aktueller Stand der Tabellen im Speicher als Datensatz (für den Export). */
export function snapshotCurrent(id: string, name: string, withoutLegends = false): Dataset {
  return clone({
    format: DATASET_FORMAT,
    version: DATASET_VERSION,
    meta: {
      id, name, author: 'Pitchside Legacy', created: new Date().toISOString().slice(0, 10),
      description: 'Der eingebaute Datensatz: erfundene Vereinsnamen in Landessprache, Ligen aller Länder, Starspieler und Geschichte ab 1975.',
    },
    clubs: {
      tier1: CLUB_SEEDS, secondNord: SECOND_LIGA_NORD_SEEDS, secondSued: SECOND_LIGA_SUED_SEEDS,
      ddrOberliga: DDR_OBERLIGA_SEEDS, ddrLiga: DDR_LIGA_SEEDS,
    },
    crests: {},
    kits: {},
    europe: {
      countries: COUNTRY_SEEDS, trends: COUNTRY_TRENDS, levels: COUNTRY_LEVELS, splits: COUNTRY_SPLITS, exclusions: EURO_EXCLUSIONS,
      clubs: [...EC_CLUBS, ...CWC_CLUBS, ...UEFA_CLUBS], firstSeasonGerman: EURO_FIRST_SEASON_GERMAN,
    },
    timeline: TIMELINE,
    leagues: { base: BASE_STRUCTURE, reforms: LEAGUE_REFORMS },
    facilities: FACILITIES.map((f) => ({ key: f.key, name: f.name, desc: f.desc, baseCost: f.baseCost, unlockYear: f.unlockYear, obsoleteYear: f.obsoleteYear })),
    staff: STAFF_ROLES,
    marketing: MARKETING_AREAS,
    names: {
      origins: Object.values(ORIGINS).map((o) => ({ id: o.id, nationality: o.nationality, face: o.face, first: o.first, last: o.last, firstByEra: o.firstByEra, faceMix: o.faceMix })),
      mix: MIX,
      blocked: [...BLOCKED_NAMES],
    },
    economy: { anchors: ANCHORS, revenueMix: REVENUE_MIX, transferRecords: TRANSFER_RECORD_ANCHORS, homeFeeFactors: builtinHomeFeeFactors() },
    history: HISTORY,
    legendsV2: withoutLegends ? [] : LEGENDS,
    playerPhotos: [],
    competitions: {},
    worldData: builtinWorldData(),
    amateurPools: currentAmateurPools(),
  } as Dataset);
}
