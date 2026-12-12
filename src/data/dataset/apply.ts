import { setContentTexts } from '../../i18n';
import { upgradeDataset } from './upgrade';
// =============================================================================
// Datensatz anwenden: ersetzt die Tabellen im Speicher (in place), damit alle
// Module, die sie importieren, automatisch die neuen Werte sehen.
// Wird VOR dem Start eines neuen Spiels bzw. VOR dem Laden eines Spielstands
// aufgerufen. Fehlende Teile fallen auf den eingebauten Datensatz zurück.
// =============================================================================
import { LEAGUE_DEFS } from '../world/leagues';
import { registerLeagueOrigins } from '../world/leagues/origins';
import { applyLeagueSizes } from '../world/leagues/sizeOverrides';
import { setLeagueTierOverrides } from '../leagueTiers';
import { CLUB_SEEDS, SECOND_LIGA_NORD_SEEDS, SECOND_LIGA_SUED_SEEDS } from '../generate';
import { DDR_LIGA_SEEDS, DDR_OBERLIGA_SEEDS } from '../ddr';
import { CWC_CLUBS, EC_CLUBS, EURO_FIRST_SEASON_GERMAN, UEFA_CLUBS, EURO_FOREIGN_COUNT } from '../europe';
import { COUNTRY_LEVELS, COUNTRY_SEEDS, COUNTRY_SPLITS, COUNTRY_TRENDS, EURO_EXCLUSIONS } from '../worldSeed';
import { TIMELINE, seasonStartYear } from '../timeline';
import { BASE_STRUCTURE, LEAGUE_REFORMS } from '../reforms';
import { FACILITIES, FACILITY_BY_KEY } from '../../engine/infrastructure';
import { STAFF_BY_ID, STAFF_ROLES } from '../staff';
import { MARKETING_AREAS, MARKETING_BY_ID } from '../marketing';
import { MIX, ORIGINS, Origin } from '../origins';
import { isFaceGroup } from '../faceGroups';
import { BLOCKED_NAMES } from '../namePools';
import { ANCHORS, REVENUE_MIX, resetEconomyCache } from '../../engine/economy';
import { HISTORY } from '../history';
import { setHomeFeeFactors, TRANSFER_RECORD_ANCHORS } from '../transferRecords';
import { BUILTIN_LEGENDS, LEGENDS, completeLegends, fitPotentialToStars, type LegendDef } from '../legends';
import { applyFormationEras } from '../formations';
import { setPressOverride } from '../pressConf/pool';
import { setWorldOverride } from '../world/index';
import { applyAmateurPools, legacyGermanPool } from './amateurPools';
import { setBackstoryRules } from '../../game/backstoryRules';
import { Dataset, PlayerPhotoSet } from './schema';
import { isPhotoPose } from '../pressPhotos';
import { BUILTIN_ID, builtinDataset } from './builtin';
import { setCompetitionOverrides } from '../competitions/overrides';
import { setFlagDate } from '../countryFlags'; // Flaggen je Zeitraum folgen demselben Datum

let activeId = BUILTIN_ID;
let activeCosmetics: Pick<Dataset, 'crests' | 'crestEras' | 'kits'> = {};
/** Spieldatum für Wappenwechsel (GameShell bzw. Assistent setzen es; null = Grundwappen). */
let crestDate: string | null = null;

export function activeDatasetId(): string { return activeId; }

/** Wappen/Trikots des aktiven Datensatzes für einen Verein (falls vorhanden). */
/** Weltvereine laufen im Spiel als `w_<id>`; Wappen/Trikots hängen im Datensatz an der Welt-ID ohne Präfix. */
const dsId = (clubId: string) => (clubId.startsWith('w_') ? clubId.slice(2) : clubId);
export function datasetCrest(clubId: string): string | undefined { return activeCosmetics.crests?.[clubId] ?? activeCosmetics.crests?.[dsId(clubId)]; }
/** Datum, nach dem sich spätere Wappen richten (ISO, UTC). */
export function setCrestDate(iso: string | null): void { crestDate = iso; setFlagDate(iso); }
/** Saisonjahr für automatisch erzeugte Trikots (data/kits.ts): Saison beginnt am 1. Juli; ohne Datum 1975. */
export function kitYear(): number {
  if (!crestDate) return 1975;
  const y = Number(crestDate.slice(0, 4)), m = Number(crestDate.slice(5, 7));
  return Number.isFinite(y) ? (m >= 7 ? y : y - 1) : 1975;
}
/** Späteres Wappen des Datensatzes, das am Datum gilt (ab 1. Juli des Jahres `from`), sonst undefined. */
export function datasetCrestAt(clubId: string, iso: string | null = crestDate): string | undefined {
  const eras = activeCosmetics.crestEras?.[clubId] ?? activeCosmetics.crestEras?.[dsId(clubId)];
  if (!eras?.length || !iso) return undefined;
  let best: { from: number; crest: string } | undefined;
  for (const e of eras) if (e.crest && iso >= `${e.from}-07-01` && (!best || e.from > best.from)) best = e;
  return best?.crest;
}
/** Eigene Spielerfotos des aktiven Datensatzes (geprüft; leer = keine). */
let activePhotos: PlayerPhotoSet[] = [];
export function datasetPlayerPhotos(): PlayerPhotoSet[] { return activePhotos; }
const PHOTO_URL = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
/** Nur gültige Einträge: Bezug (Legende oder Name), Bilder/Spielerbild als Data-URL, unbekannte Pose = allgemein. */
export function cleanPlayerPhotos(list: unknown): PlayerPhotoSet[] {
  if (!Array.isArray(list)) return [];
  const out: PlayerPhotoSet[] = [];
  for (const x of list as PlayerPhotoSet[]) {
    if (!x || typeof x !== 'object') continue;
    const legendId = typeof x.legendId === 'string' && x.legendId.trim() ? x.legendId.trim() : undefined;
    const name = typeof x.name === 'string' && x.name.trim() ? x.name.trim().replace(/\s+/g, ' ') : undefined;
    if (!legendId && !name) continue;
    const photos = (Array.isArray(x.photos) ? x.photos : []).filter((p) => p && typeof p.img === 'string' && PHOTO_URL.test(p.img))
      .map((p) => ({ pose: isPhotoPose(p.pose) ? p.pose : 'general' as const, img: p.img }));
    const portrait = typeof x.portrait === 'string' && PHOTO_URL.test(x.portrait) ? x.portrait : undefined;
    const face = isFaceGroup(x.face) ? x.face : undefined;
    if (!photos.length && !portrait && !face) continue;
    out.push({ id: String(x.id ?? ''), legendId, name, born: Number.isFinite(x.born) ? Number(x.born) : undefined, club: typeof x.club === 'string' && x.club.trim() ? x.club.trim() : undefined, photos, ...(portrait ? { portrait } : {}), ...(face ? { face } : {}) });
  }
  return out;
}
export function datasetKits(clubId: string) { return activeCosmetics.kits?.[clubId] ?? activeCosmetics.kits?.[dsId(clubId)]; }

function replaceArray<T>(target: T[], src: T[] | undefined, fallback: T[]): void {
  const next = JSON.parse(JSON.stringify(src && src.length ? src : fallback)) as T[];
  target.splice(0, target.length, ...next);
}
function replaceRecord<T>(target: Record<string, T>, src: Record<string, T> | undefined, fallback: Record<string, T>): void {
  for (const k of Object.keys(target)) delete target[k];
  Object.assign(target, JSON.parse(JSON.stringify(src ?? fallback)));
}

/**
 * Eingebaute Starspieler für die aktive Liste: Einträge, an denen Ergänzen/Anpassen (unten) nichts ändert,
 * bleiben die eingebauten Objekte selbst (nur gelesen); nur die übrigen werden wie bisher kopiert.
 */
let builtinSet: Set<LegendDef> | null = null;
const BUILTIN_SET = (): Set<LegendDef> => (builtinSet ??= new Set(BUILTIN_LEGENDS));
function builtinLegendCopies(list: LegendDef[]): LegendDef[] {
  const b = BUILTIN_SET();
  const probes = list.map((l) => (b.has(l) ? { ...l } : null));
  completeLegends(probes.filter((x): x is LegendDef => x != null));
  return list.map((l, i) => {
    const probe = probes[i];
    if (!probe) return l; // schon eine Kopie
    if (Number.isFinite(probe.stars)) fitPotentialToStars(probe); else delete probe.stars;
    const same = probe.stars === l.stars && Object.is(probe.potential, l.potential) && probe.career === l.career && ('stars' in probe) === ('stars' in l);
    return same ? l : JSON.parse(JSON.stringify(l)) as LegendDef;
  });
}

/** Wendet einen Datensatz an (oder den eingebauten, wenn `ds` fehlt). */
export function applyDataset(ds: Dataset | null): void {
  // Eingebauter Datensatz: Starspieler als geteilte Einträge der eingebauten Liste (Leistung 12/2026, Speicher:
  // sonst ≈ 40 MB als zweite Kopie); `builtinLegendCopies` kopiert nur, was sich beim Anwenden ändern würde.
  const base = builtinDataset(!ds); // sichert zuerst den unveränderten Code-Stand
  // Alte Datensätze um neue eingebaute Einträge ergänzen (upgrade.ts; bewusst gelöschte bleiben weg).
  if (ds) upgradeDataset(ds, base);
  const d = ds ?? base;
  activeId = d.meta?.id ?? BUILTIN_ID;
  activeCosmetics = { crests: d.crests ?? {}, crestEras: d.crestEras ?? {}, kits: d.kits ?? {} };
  activePhotos = cleanPlayerPhotos(d.playerPhotos);
  // Wettbewerbe: Perioden mit geänderten Namen/Regeln (fehlt = eingebautes Verhalten).
  setCompetitionOverrides(d.competitions);
  // Texte des Datensatzes in weiteren Sprachen (liegen über den Wörterbüchern des Spiels).
  setContentTexts(d.i18n);

  replaceArray(CLUB_SEEDS, d.clubs?.tier1, base.clubs.tier1);
  replaceArray(SECOND_LIGA_NORD_SEEDS, d.clubs?.secondNord, base.clubs.secondNord);
  replaceArray(SECOND_LIGA_SUED_SEEDS, d.clubs?.secondSued, base.clubs.secondSued);
  replaceArray(DDR_OBERLIGA_SEEDS, d.clubs?.ddrOberliga, base.clubs.ddrOberliga);
  replaceArray(DDR_LIGA_SEEDS, d.clubs?.ddrLiga, base.clubs.ddrLiga);

  // Europa: Länder, Trends, Teilungen, Sperren; Starter der ersten Saison je Wettbewerb.
  replaceArray(COUNTRY_SEEDS, d.europe?.countries, base.europe.countries);
  replaceRecord(COUNTRY_TRENDS, d.europe?.trends, base.europe.trends);
  replaceRecord(COUNTRY_LEVELS, { ...(base.europe.levels ?? {}), ...(d.europe?.levels ?? {}) }, {});
  replaceArray(COUNTRY_SPLITS, d.europe?.splits, base.europe.splits);
  replaceArray(EURO_EXCLUSIONS, d.europe?.exclusions, base.europe.exclusions);
  const euro = d.europe?.clubs?.length ? d.europe.clubs : base.europe.clubs;
  replaceArray(EC_CLUBS, euro.filter((c) => c.comp === 'ec'), []);
  replaceArray(CWC_CLUBS, euro.filter((c) => c.comp === 'cwc'), []);
  replaceArray(UEFA_CLUBS, euro.filter((c) => c.comp === 'uefa'), []);
  EURO_FOREIGN_COUNT.ec = EC_CLUBS.length;
  EURO_FOREIGN_COUNT.cwc = CWC_CLUBS.length;
  EURO_FOREIGN_COUNT.uefa = UEFA_CLUBS.length;
  const fsg = d.europe?.firstSeasonGerman ?? base.europe.firstSeasonGerman;
  EURO_FIRST_SEASON_GERMAN.ec = [...fsg.ec];
  EURO_FIRST_SEASON_GERMAN.cwc = [...fsg.cwc];
  EURO_FIRST_SEASON_GERMAN.uefa = [...fsg.uefa];

  replaceArray(TIMELINE, d.timeline, base.timeline);
  TIMELINE.sort((a, b) => seasonStartYear(a.season) - seasonStartYear(b.season) || a.year - b.year);
  replaceArray(BASE_STRUCTURE, d.leagues?.base, base.leagues.base);
  replaceArray(LEAGUE_REFORMS, d.leagues?.reforms, base.leagues.reforms);

  // Einrichtungen: nur Daten-Felder übernehmen, die Effekte bleiben im Code.
  const facs = d.facilities?.length ? d.facilities : base.facilities;
  for (const f of FACILITIES) {
    const src = facs.find((x) => x.key === f.key) ?? base.facilities.find((x) => x.key === f.key);
    if (!src) continue;
    f.name = src.name; f.desc = src.desc; f.baseCost = src.baseCost;
    f.unlockYear = src.unlockYear; f.obsoleteYear = src.obsoleteYear;
    FACILITY_BY_KEY[f.key] = f;
  }

  replaceArray(STAFF_ROLES, d.staff, base.staff);
  for (const k of Object.keys(STAFF_BY_ID)) delete STAFF_BY_ID[k];
  for (const r of STAFF_ROLES) STAFF_BY_ID[r.id] = r;
  replaceArray(MARKETING_AREAS, d.marketing, base.marketing);
  for (const k of Object.keys(MARKETING_BY_ID)) delete MARKETING_BY_ID[k];
  for (const a of MARKETING_AREAS) MARKETING_BY_ID[a.id] = a;

  // Namen
  const origins = d.names?.origins?.length ? d.names.origins : base.names.origins;
  for (const k of Object.keys(ORIGINS)) delete ORIGINS[k];
  for (const o of origins) {
    const copy = JSON.parse(JSON.stringify(o)) as Origin;
    // Ältere Dateien kennen keine Jahrgänge: eingebaute Liste derselben Herkunft übernehmen.
    if (copy.firstByEra === undefined) {
      const b = base.names.origins.find((x) => x.id === o.id)?.firstByEra;
      if (b) copy.firstByEra = JSON.parse(JSON.stringify(b));
    }
    if (copy.faceMix === undefined) {
      const b = base.names.origins.find((x) => x.id === o.id)?.faceMix;
      if (b) copy.faceMix = JSON.parse(JSON.stringify(b));
    }
    ORIGINS[o.id] = copy;
  }
  setLeagueTierOverrides(d.leagueTiers);
  applyLeagueSizes(d.leagueSizes);
  registerLeagueOrigins(LEAGUE_DEFS); // Spieler der ersten Ligen aller Länder (data/world/leagues/origins.ts)
  replaceArray(MIX, d.names?.mix, base.names.mix);
  BLOCKED_NAMES.clear();
  for (const n of d.names?.blocked ?? base.names.blocked) BLOCKED_NAMES.add(n);

  replaceArray(ANCHORS, d.economy?.anchors, base.economy.anchors);
  ANCHORS.sort((a, b) => a.year - b.year);
  replaceArray(REVENUE_MIX, d.economy?.revenueMix, base.economy.revenueMix);
  REVENUE_MIX.sort((a, b) => a.year - b.year);
  replaceArray(TRANSFER_RECORD_ANCHORS, d.economy?.transferRecords, base.economy.transferRecords ?? []);
  TRANSFER_RECORD_ANCHORS.sort((a, b) => a.year - b.year);
  setHomeFeeFactors(d.economy?.homeFeeFactors);
  resetEconomyCache();

  // Starspieler: fehlt das Feld → eingebaute Liste; leere Liste = keine.
  // Unvollständige Einträge (fremde Dateien) werden übergangen statt das Spiel zu stören.
  // Sterne (Wunsch Pascal 11/2026) genügen statt eines Potenzials; das Potenzial wird in ihre Spanne gelegt.
  const legends = (Array.isArray(d.legendsV2) ? d.legendsV2 : base.legendsV2 ?? []).filter((l) => l && typeof l.id === 'string'
    && typeof l.firstName === 'string' && typeof l.lastName === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.birth ?? '')
    && typeof l.pos === 'string' && (Number.isFinite(l.potential) || Number.isFinite(l.stars)) && l.hidden && typeof l.hidden === 'object');
  // Eingebauter Datensatz: `base` ist schon eine frische Kopie (builtinDataset) – nicht noch einmal kopieren.
  const copies: LegendDef[] = d === base && !ds ? builtinLegendCopies(legends) : JSON.parse(JSON.stringify(legends));
  // Geteilte eingebaute Einträge sind schon fertig (builtinLegendCopies) und werden nicht beschrieben.
  const ownLegends = d === base && !ds ? copies.filter((l) => !BUILTIN_SET().has(l)) : copies;
  completeLegends(ownLegends); // ältere Datensätze: Sterne/Laufbahnen der eingebauten Liste ergänzen
  for (const l of ownLegends) { if (Number.isFinite(l.stars)) fitPotentialToStars(l); else delete l.stars; }
  LEGENDS.splice(0, LEGENDS.length, ...copies);

  // Aufstellungen je Epoche (Editor „Aufstellungen“): fehlt = eingebaut.
  applyFormationEras(d.formationEras && typeof d.formationEras === 'object' ? d.formationEras : base.formationEras);

  // Pressekonferenzen: eigene/geänderte Fragen und abgeschaltete eingebaute (Editor „Pressekonferenzen“).
  setPressOverride(Array.isArray(d.pressQuestions) ? d.pressQuestions : undefined, d.removed);

  // Weltdaten: nur ein eigener Datensatz überschreibt (eingebaut = Länderdateien im Code).
  // Deutschland: geänderte Namen/Kürzel/Städte/Farben gelten auch für die Startvereine.
  const wd = ds && ds !== base && d.meta?.id !== BUILTIN_ID ? d.worldData : undefined;
  const bw = base.worldData ?? {};
  const own: Record<string, NonNullable<Dataset['worldData']>[string]> = {};
  for (const [cc, w] of Object.entries(wd ?? {})) if (JSON.stringify(w) !== JSON.stringify(bw[cc])) own[cc] = w;
  setWorldOverride(Object.keys(own).length ? own as never : null);
  for (const rc of own.ger?.clubs ?? []) {
    const t1 = CLUB_SEEDS.find((c) => c.id === rc.id);
    if (t1) Object.assign(t1, { name: rc.name, shortName: rc.short, city: rc.city, primary: rc.colors.primary, secondary: rc.colors.secondary },
      rc.founded ? { founded: rc.founded } : {}, rc.stadium ? { stadium: rc.stadium } : {}, rc.capacity ? { capacity: rc.capacity } : {});
    const t2 = [...SECOND_LIGA_NORD_SEEDS, ...SECOND_LIGA_SUED_SEEDS].find((c) => c.id === rc.id);
    if (t2) Object.assign(t2, { name: rc.name, shortName: rc.short, city: rc.city, primary: rc.colors.primary, secondary: rc.colors.secondary });
    const dd = [...DDR_OBERLIGA_SEEDS, ...DDR_LIGA_SEEDS].find((c) => c.id === rc.id);
    if (dd) Object.assign(dd, { name: rc.name, shortName: rc.short, city: rc.city, colors: { ...rc.colors } });
  }

  // Amateur-Pool je Land (alte Datensätze: `poolTowns` = nur Deutschland).
  applyAmateurPools(d.amateurPools ?? (Array.isArray(d.poolTowns) ? { ger: legacyGermanPool(d.poolTowns) } : undefined), base.amateurPools);
  setBackstoryRules(d.backstory); // Vorgeschichte der übrigen Spieler (game/backstory.ts)

  const h = d.history ?? base.history;
  HISTORY.cupWinnersCupLastSeason = h.cupWinnersCupLastSeason ?? base.history.cupWinnersCupLastSeason;
  HISTORY.attendanceRestrictions = JSON.parse(JSON.stringify(h.attendanceRestrictions ?? base.history.attendanceRestrictions));
  HISTORY.tvMarket = JSON.parse(JSON.stringify(h.tvMarket ?? base.history.tvMarket));
  HISTORY.bosmanFromYear = h.bosmanFromYear ?? base.history.bosmanFromYear;
}
