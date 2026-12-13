import { MANAGER_FACE_SET } from '../components/faces/managerFaces';
import { NEUTRAL_NAMES_V } from './neutralNamesMigration';
import { worldPoolBusy } from './worldPool';
import { settleWorldStart } from './worldStartSettle';
import { bookEuroStartFees } from './seasonFinance';
import { cateringSeasonStart } from './cateringGame';
import { landNation } from '../data/nationEras';
import { NAT_VERSION, syncNationalities } from './nationSync';
import { cupField } from '../engine/worldReserves';
import { bindMarketing } from './marketingGame';
import { recordSeasonBriefing } from './seasonBriefing';
import { ensureRoles } from './squadRolesGame';
import { relegationStartNotice } from './relegationGame';
import { setupHomeRelegation } from './relegationHome';
import { startPrivateLife } from './private/privateStart';
import { recordBudgetPlan } from './budgetPlan';
import { migratePositionSkills } from './positionsGame';
import { ensureStadiumBlocks } from './stadiumGame';
import { migrateSeating } from './seatingGame';
import { ensureYouthTeams } from './youthTeams';
// Erzeugt ein neues Spiel (Welt, Spielplan, Pokale, Ligen) – ohne Oberfläche, auch für Simulationen.
import { setEraYear } from '../engine/positions';
import { updateScoutEstimate } from '../engine/scouting';
import { snapshotAttributes } from '../engine/history';
import { EuroCompId, allEuroClubs } from '../data/europe';
import { generateCupAmateurs, generateWorld } from '../data/generate';
import { LEAGUE_REFORMS } from '../data/reforms';
import { seasonStartYear, timelineEventsUpTo } from '../data/timeline';
import { generateSeasonCalendar } from '../engine/calendar';
import { createCup } from '../engine/cup';
import { rebuildHomeCup } from './homeCup';
import { setCurrencyDate, yearOf } from '../engine/economy';
import { setTransferDate } from '../engine/transfers';
import { bindIdCounter } from '../engine/idSeq';
import { resetModuleState } from './resetModuleState';
import { computeGermanEuroQualifiers } from '../engine/euro';
import { applyFacilityEffects, makeInfrastructure } from '../engine/infrastructure';
import { calculateTable, generateFixtures } from '../engine/league';
import { advanceDivision } from '../engine/leagues';
import { autoFillLineup } from '../engine/lineupAI';
import { makeMessage, pushMessage } from '../engine/messages';
import { AppSettings, loadGame, loadSettings, saveSettings } from '../engine/save';
import { createDefaultWeeklyPlan } from '../engine/weeklyTraining';
import { ensureStaffWorld } from './staffWorld';
import { academyStartingCohort, generateYouthPlayer, setYouthSalt } from '../engine/youth';
import { initWorld } from '../engine/world';
import { updateWorldDepths } from '../engine/worldDeep';
import { startLeagueRep } from './leagueRepGame';
import { startingStaff } from './trainerTeam';
import { allocateTv, commercialAnnualFor, isLeagueClub, refreshMarketValues, seedStartBrand } from '../engine/clubEconomy';
import { addCupCalendarEvents, buildEuroCupsForSeason, cupDateSet, euroDrawMessage, leagueDateSet } from './competitions';
import { euroFrameDates } from './euroSetup';
import { harmonizeSeason } from './fixtureWatch';
import { scheduleDraws } from './cupDraw';
import { buildDivision, DivisionMeta, simClubFromClub } from '../engine/leagues';
import { buildProClub } from '../data/generate';
import { seasonExpectation } from '../engine/environment';
import { buildDdrDivisions, buildSecondLigaSimClubs, historicPointSystem } from './leagueSetup';
import { COUNTRY_BY_CC, countryOrigin, countryPointSystem, seasonLabelOf } from '../data/world/countries';
import { ORIGINS } from '../data/origins';
import { setRegHome } from '../engine/registration';
import { composeHome, ddrSeedsFor, secondSimClubs } from './worldCompose';
import { applyHomeModules, ddrAmateurTowns, ddrLeagueOf, ddrStartSeeds, DDR_LAST_START, levelOfTier, mergeQualifiers } from './ddrHome';
import { DDR_LIGA_ID, DDR_OBERLIGA_ID } from '../data/ddr';
import { lowerStartDivision, materializeLowerStart } from './lowerTierStart';
import { fillHomeDeep } from './homeDeep';
import { amateurTownsFor, clampStartYear, fillLowerTiers, padSecondTier, reformsAppliedAt, seedPreStartHistory, seedStartPool, startEuroQualifiers } from './startYear';
import { needsOverlay, worldOverlay } from '../engine/worldData';
import { leagueLabel } from '../data/leagueNames';
import { setHomeLabel, type LeagueDivision, type LeagueGroup } from '../engine/leagues';
import { applyTimelineEffect, fireTimelineForSeason } from './season';
import { FlatGame, Game, hashSeed, migrateCommerce } from './state';
import { bundleClubMgmt, clubMgmt } from './clubMgmt';
import { bundlePerson, personOf } from './person';
import { registerHumans, startHumans } from './hotseat';
import { nationalWelcome, startNationalOnly } from './national/nationalOnly';
import { initSponsorship } from './sponsorGame';
import { InboxMessage, NewGameOptions, YOUTH_ENTRY_AGE } from '../types';
import { setDisplayYear } from '../ui/format';
import { ensureCoaches } from './coachCarousel';
import { ensureWorldHeads } from './worldCoaches';
import { migrateYouthInvest } from './youthInvest';
import { migrateYouthComps } from './youthComps/daily';
import { FINANCE_LEVEL } from './financeMigration';
import { migrateLeaguePool, refillPool } from './clubPool';
import { seedReserveTeams } from './reservePyramid';
import { initLegends } from './legendsGame';
import { trimStartSquads } from './squadSizeGame';
import { initIndoorMode } from './indoorMode';
import { initIronman } from './ironman';
import { seedBackstories } from './backstory';
import { startNationalJob } from './national/nationalJob';
import { migrateContracts2 } from './contractClausesGame';
import { bindHonours } from './clubHonours';
import { bindLegacy, bindReachRef } from './clubLegacyGame';
import { applyStartDebts } from './startDebtsGame';
import { ensureWorldPool } from './worldPool';
import { fitStartSquads } from './aiForeign';
import { ensureContinents } from './continents';
import { ensureOverseas } from './overseasLeagues';
import { investorSeason } from './worldInvestors';
import { ensureRanking } from './national/ranking';
import { startQualifications } from './national/nationalGame';
import { startWorldPlaces } from './worldPlacesSeed';
import { startShirtNumbers } from './shirtMigration';
import { FACE_NAME_VERSION } from './faceNameMigration';
import { migrateCohesion } from './cohesionGame';
import { migrateHarmony } from './harmonyGame';
import { markKnown, refreshOwnEstimates } from './potentialKnowledge';
import { bindTransferLog } from './transferLog';
import { ensureCountryPools } from '../engine/world';
import { setCompetitionDate } from '../data/competitions/overrides';
import { GRADE_SCALE } from './gradesMigration';
import { STAFF_SCALE } from './staffScaleMigration';

/** Neues Spiel (Weltpool-Abgleich bei jeder Abfrage wie bisher, game/worldPool.ts `worldPoolBusy`). */
export function createNewGame(opts: NewGameOptions): Game { return worldPoolBusy(() => createNewGameInner(opts)); }
function createNewGameInner(opts: NewGameOptions): Game {
  // Modul-Zustand des vorigen Spiels verwerfen: ein zweites neues Spiel startet wie nach dem Neuladen.
  resetModuleState();
  // IDs aus dem Spielstand (engine/idSeq.ts): Zähler gleich binden, er kommt unten in den Spielstand.
  const ids = { n: 0 };
  bindIdCounter(ids);
  // Startjahr/Heimatland (Wunsch Pascal, Weltdaten): Standard 1. Juli 1975 in Deutschland.
  const year = clampStartYear(opts.startYear);
  // DDR (game/ddrHome.ts): technisch ein deutsches Spiel, Spielerliga = DDR-Oberliga/DDR-Liga.
  const ddrStart = opts.country === 'gdr' && year <= DDR_LAST_START;
  const home = opts.country && COUNTRY_BY_CC[opts.country] && opts.country !== 'gdr' ? opts.country : 'ger';
  const isGer = home === 'ger';
  const season = seasonLabelOf(year);
  const startISO = `${year}-07-01`;
  const fxStart = `${year}-08-15`;
  setTransferDate(startISO);
  setDisplayYear(year);
  setCurrencyDate(startISO);
  setCompetitionDate(startISO);
  setRegHome(isGer ? 'GER' : (landNation(COUNTRY_BY_CC[home]?.key, year, ORIGINS[countryOrigin(home)]?.nationality) ?? ORIGINS[countryOrigin(home)]?.nationality ?? 'GER'), home);
  // Anzeige in der Heimatwährung (data/currencies.ts) + Herkunft der Einheimischen; DDR: Mark der DDR, ostdeutsche Namen.
  applyHomeModules(ddrStart ? { ddrHome: true, futureRules: opts.futureRules } : { homeCountry: isGer ? undefined : home, futureRules: opts.futureRules });
  setHomeLabel(COUNTRY_BY_CC[home].name, home);
  setEraYear(year);
  // Punktesystem historisch fest ableiten (Deutschland: 3 Punkte ab 1995/96 über den Meilenstein;
  // andere Länder nach ihrem Einführungsjahr, data/world/countries.ts).
  const pointSystem = isGer ? historicPointSystem(season) : countryPointSystem(home, year);
  // Eigenes Salz je Spiel: Talente entstehen in jedem Spiel anders (engine/youth.ts).
  const youthSalt = `|${Math.floor(Math.random() * 2 ** 31).toString(36)}`;
  setYouthSalt(youthSalt);
  // Zusammensetzung der Ligen (game/worldCompose.ts); null = Deutschland 1975 wie bisher.
  const comp = composeHome(home, year);
  if (!isGer && !comp) throw new Error(`Keine Ligadaten für ${home} ${season}.`);
  const world = generateWorld(opts.managedClubId, comp ? { seeds: comp.tier1, date: startISO } : undefined);
  // --- Start in der 2. Liga? Dann wird deren Staffel zur Spielerliga (volle Kader),
  //     die 1. Liga läuft simuliert. Jeder Verein ist wählbar. ---
  const seconds: { group: LeagueGroup; name: string }[] = comp
    ? comp.second.map((x) => ({ group: x.group, name: x.name }))
    : [{ group: 'nord', name: '2. Liga Nord' }, { group: 'sued', name: '2. Liga Süd' }];
  const simClubs = comp ? secondSimClubs(comp) : buildSecondLigaSimClubs();
  const secondId = (gr: LeagueGroup) => (gr ? `tier2-${gr}` : 'tier2');
  const startSim = ddrStart ? undefined : simClubs[opts.managedClubId];
  // DDR-Start: Ligen der DDR zum Startjahr, die Liga des Vereins wird Spielerliga.
  const ddrSeeds = ddrStart ? ddrStartSeeds(year) : null;
  const ddrOwn = ddrStart ? ddrLeagueOf(year, opts.managedClubId) ?? DDR_OBERLIGA_ID : null;
  // Start in einer unteren Liga (3. Liga/Regionalliga/NOFV-Oberliga, game/lowerTierStart.ts):
  // diese Liga wird Spielerliga mit vollen Kadern, 1. und 2. Liga laufen simuliert.
  const lowerStart = !startSim && !ddrStart && (comp || isGer) && !world.clubs[opts.managedClubId] ? lowerStartDivision(home, year, opts.managedClubId) : null;
  let playerDivMeta: DivisionMeta = { id: 'tier1', name: leagueLabel(home, 1), tier: 1, group: null };
  let tier1SimIds: string[] = [];
  if (startSim || lowerStart || ddrStart) {
    tier1SimIds = Object.keys(world.clubs);
    for (const id of tier1SimIds) {
      const c = world.clubs[id];
      simClubs[id] = simClubFromClub(c, world.players, 1, null);
      for (const pid of c.playerIds) delete world.players[pid];
      for (const yid of c.youthPlayerIds ?? []) delete world.youthPlayers[yid];
      delete world.clubs[id];
    }
  }
  if (startSim) {
    const group = startSim.group;
    for (const sc of Object.values(simClubs).filter((x) => x.tier === 2 && x.group === group)) {
      world.clubs[sc.id] = buildProClub(sc, opts.managedClubId, startISO, world.players, world.youthPlayers);
      delete simClubs[sc.id];
    }
    playerDivMeta = { id: secondId(group), name: seconds.find((x) => x.group === group)?.name ?? leagueLabel(home, 2), tier: 2, group };
  } else if (lowerStart) {
    materializeLowerStart(lowerStart, opts.managedClubId, startISO, world.clubs, world.players, world.youthPlayers);
    playerDivMeta = lowerStart.meta;
  } else if (ddrSeeds && ddrOwn) {
    const ober = ddrOwn === DDR_OBERLIGA_ID;
    for (const sc of ober ? ddrSeeds.ober : ddrSeeds.liga) {
      world.clubs[sc.id] = buildProClub(sc, opts.managedClubId, startISO, world.players, world.youthPlayers, ober ? 1 : 2);
    }
    playerDivMeta = { id: ddrOwn, name: ober ? 'DDR-Oberliga' : 'DDR-Liga', tier: ober ? 101 : 102, group: 'nordost' };
  }
  const clubList = Object.values(world.clubs);
  const fixtures = generateFixtures(clubList, fxStart, { tier: levelOfTier(playerDivMeta.tier), spread: true, ...(ddrStart ? { kind: 'ddr' as const } : {}) });
  for (const m of fixtures) {
    m.involvesPlayerClub = m.homeClubId === opts.managedClubId || m.awayClubId === opts.managedClubId;
  }
  const table = calculateTable(clubList, fixtures, pointSystem);
  const calendar = generateSeasonCalendar(fixtures, startISO, `${year + 1}-06-30`);
  calendar.speedMs = opts.speedMs;
  const club = world.clubs[opts.managedClubId];
  if ((startSim || lowerStart || ddrStart) && club) {
    // Saisonziel in der 2. Liga bzw. unteren Liga aus der Kaderstärke ableiten.
    const str = (c: typeof club) => {
      const o = c.playerIds.map((id) => world.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
      return o.reduce((a, b) => a + b, 0) / Math.max(1, o.length);
    };
    const ranked = [...clubList].sort((a, b) => str(b) - str(a));
    club.boardExpectation = seasonExpectation(ranked.findIndex((c) => c.id === club.id) + 1, ranked.length, levelOfTier(playerDivMeta.tier));
  }

  // --- Landespokal aufsetzen: Amateurvereine ergänzen (→ 32er-Feld) ---
  const legacy = isGer && !comp;
  // B-Teams nur, wenn das Heimatland sie im Pokal zulässt (engine/worldReserves.ts).
  const blClubIds = cupField(COUNTRY_BY_CC[home]?.key ?? '', year, clubList.map((c) => c.id));
  const amateurs = generateCupAmateurs(Math.max(0, 32 - blClubIds.length), legacy ? undefined : {
    date: startISO, towns: ddrStart ? ddrAmateurTowns(new Set(clubList.map((c) => c.city))) : amateurTownsFor(home, new Set(clubList.map((c) => c.city))), foreignStyle: !isGer,
  });
  Object.assign(world.clubs, amateurs.clubs);
  Object.assign(world.players, amateurs.players);
  // Rahmenterminkalender: Pokalrunden meiden Liga-Hauptspieltage und Europapokal-Wochen.
  const cupAvoid = leagueDateSet(fixtures);
  const euroWeeks = euroFrameDates(year);
  const cup = createCup(
    blClubIds,
    Object.keys(amateurs.clubs).slice(0, Math.max(0, 32 - blClubIds.length)),
    cupAvoid,
    hashSeed(opts.managedClubId + (legacy ? ':1980' : `:${year + 5}`)),
    calendar.seasonStartDate,
    opts.managedClubId,
    true,
    euroWeeks,
  );
  addCupCalendarEvents(calendar, cup, cupAvoid, euroWeeks);
  // Auslosung erst am historischen Termin (game/cupDraw.ts, Mitte Juli).
  scheduleDraws(cup, 'cup', calendar);
  const welcome = makeMessage({
    date: calendar.currentDate,
    category: 'board',
    from: 'Vereinsvorstand',
    subject: `Willkommen bei ${club.name}, ${opts.manager.name}!`,
    shortText: 'Der Vorstand heißt dich willkommen und nennt das Saisonziel.',
    bodyText: `Sehr geehrte(r) ${opts.manager.name},\n\nherzlich willkommen als neue(r) Manager(in) von ${club.name}! Wir freuen uns auf die Zusammenarbeit in der Saison ${season}.\n\nUnser Ziel: ${club.boardExpectation}\n\nDie Mannschaft steht bereit, der Kader ist einsatzfähig. Nutze Training, Trainerteam und Transfermarkt klug – einen Cheftrainer stellst du unter Training › Trainerteam ein. Wir vertrauen auf dein Geschick.\n\nSportliche Grüße\nDer Vorstand von ${club.name}`,
    actionRequired: false,
  });
  // --- Europapokal der Startsaison ---
  // Ohne Weltdaten 1975 in Deutschland: feste historische Starter (data/europe.ts), Hintergrund-
  // Europa danach. Sonst: Europa zuerst aufbauen (engine/worldData.ts), Starter aus den Daten.
  const euroClubs = allEuroClubs();
  const overlay = needsOverlay(year, home);
  const worldState = overlay ? initWorld(euroClubs, year, { overlay: worldOverlay({ home }) }) : null;
  const euroQuals0 = legacy
    ? computeGermanEuroQualifiers(
      { clubs: world.clubs, simClubs, players: world.players, managedClubId: opts.managedClubId, pointSystem } as any,
      true,
    )
    : startEuroQualifiers({ clubs: world.clubs, simClubs }, home, year, comp);
  // DDR-Start: Starter der DDR aus den Weltdaten zusätzlich (die BRD-Starter laufen als Sim-Vereine mit).
  if (ddrSeeds) for (const s of [...ddrSeeds.ober, ...ddrSeeds.liga]) if (!world.clubs[s.id]) simClubs[s.id] = { ...s };
  const euroQuals = ddrSeeds ? mergeQualifiers(startEuroQualifiers({ clubs: world.clubs, simClubs }, 'gdr', year, null), euroQuals0) : euroQuals0;
  const euroCups = buildEuroCupsForSeason(
    euroQuals, euroClubs, leagueDateSet([...fixtures, ...generateFixtures(clubList, fxStart, { tier: 1 })]), cupDateSet(cup),
    opts.managedClubId + ':' + year, calendar.seasonStartDate, opts.managedClubId, calendar, worldState?.participants ?? null, true,
  );
  const euroDrawMsgs: InboxMessage[] = [];
  (['ec', 'cwc', 'uefa'] as EuroCompId[]).forEach((comp) => {
    const ec = euroCups[comp];
    if (ec) {
      const m = euroDrawMessage(comp, ec, world.clubs, euroClubs, opts.managedClubId, 0, calendar.currentDate);
      if (m) euroDrawMsgs.push(m);
    }
  });
  // --- Mehrstufiges Ligasystem: 1. Liga/2. Liga (aggregiert simuliert) ---
  const ligaStart = fixtures[0]?.date ?? calendar.seasonStartDate;
  const otherDivisions: LeagueDivision[] = [];
  if (startSim || lowerStart || ddrStart) otherDivisions.push(buildDivision({ id: 'tier1', name: leagueLabel(home, 1), tier: 1, group: null }, tier1SimIds, pointSystem, season, ligaStart));
  for (const sec of seconds) {
    if (startSim && sec.group === startSim.group) continue;
    otherDivisions.push(buildDivision(
      { id: secondId(sec.group), name: sec.name, tier: 2, group: sec.group },
      Object.values(simClubs).filter((x) => x.tier === 2 && x.group === sec.group).map((x) => x.id), pointSystem, season, ligaStart,
    ));
  }
  const leagues = { playerDivision: playerDivMeta, otherDivisions, season };
  // Parallele DDR-Ligapyramide (bis zur Wiedervereinigung 1991/92) ergänzen.
  if (ddrSeeds && ddrOwn) {
    // Nur die andere DDR-Liga läuft simuliert (die eigene ist Spielerliga).
    const other = ddrOwn === DDR_OBERLIGA_ID ? ddrSeeds.liga : ddrSeeds.ober;
    const ober = ddrOwn !== DDR_OBERLIGA_ID;
    leagues.otherDivisions.push(buildDivision({ id: ober ? DDR_OBERLIGA_ID : DDR_LIGA_ID, name: ober ? 'DDR-Oberliga' : 'DDR-Liga', tier: ober ? 101 : 102, group: 'nordost' }, other.map((s) => s.id), pointSystem, season, ligaStart));
  } else if (isGer && year <= 1990) leagues.otherDivisions.push(...buildDdrDivisions(simClubs, pointSystem, season, ligaStart, legacy ? undefined : ddrSeedsFor(year) ?? undefined));
  const flat: FlatGame = {
    clubs: world.clubs, players: world.players, youthPlayers: world.youthPlayers,
    fixtures, table, calendar,
    pointSystem, managedClubId: opts.managedClubId, season,
    // Neues Spiel: Gesicht immer aus der aktuellen Galerie (sonst setzt migrateManagerFaceSet es erst beim Laden).
    manager: { ...opts.manager, faceSet: opts.manager.faceSet ?? MANAGER_FACE_SET }, difficulty: opts.difficulty, injuriesEnabled: opts.injuriesEnabled,
    historyMode: isGer ? opts.historyMode ?? 'off' : 'off',
    ...(opts.leagueRepMode ? { leagueRepMode: opts.leagueRepMode } : {}),
    ...(opts.realism ? { realism: opts.realism } : {}),
    ...(opts.futureRules === false ? { futureRules: false } : {}), // Zukünftige Regeländerungen aus (data/timeline.ts)
    messages: [...euroDrawMsgs, welcome],
    trainingPlan: createDefaultWeeklyPlan(),
    cup,
    euroCups,
    euroClubs,
    world: worldState ?? initWorld(euroClubs),
    firedMilestones: [],
    unlockedFeatures: [],
    hiredStaff: [],
    marketing: {},
    activities: [],
    leagues,
    simClubs,
    appliedReforms: legacy ? [] : reformsAppliedAt(year, home),
    financeLevel: FINANCE_LEVEL,
    gradeScale: GRADE_SCALE,
    staffScale: STAFF_SCALE,
    devModel: 2,
    youthSalt,
    ids,
    ...(legacy ? {} : { startYear: year }),
    ...(isGer ? {} : { homeCountry: home }),
    ...(ddrStart ? { ddrHome: true as const } : {}),
    clubNamesLocal: true, // Vereinsnamen schon in Landessprache (game/clubNameMigration.ts)
  };
  // Felder des Vereins und der Person in ihre Bündel (Mehrspieler, game/clubMgmt.ts, game/person.ts).
  bundleClubMgmt(flat);
  bundlePerson(flat);
  const g0: Game = flat;
  registerHumans(g0, opts.extraHumans); // Hot Seat: weitere Menschen gleich eintragen (KI lässt ihre Vereine aus)
  // Nur Nationaltrainer: Platzhalter-Verein läuft über die KI (game/national/nationalOnly.ts) – vor Budget/Briefing.
  if (opts.nationalOnly && opts.nationalTeam) startNationalOnly(g0);
  applyHomeModules(g0); // jetzt mit der Stadt des eigenen Vereins (Währung des Nachfolgestaats, data/currencySuccessors.ts)
  // Vereins-Pool (Amateurligen) + Historie 1963–1975 (game/clubPool.ts).
  if (comp) seedStartPool(g0, home, year); // übrige Vereine des Landes (Weltdaten)
  if (comp && !isGer) fillHomeDeep(g0, home, year, ligaStart); // 3./4. Ebene im Heimatland (game/homeDeep.ts)
  migrateLeaguePool(g0);
  startLeagueRep(g0, year); // Ligaruf je Land (Option „Entwicklung der Ligen“, game/leagueRepGame.ts)
  // Ebenen unterhalb der 2. Liga, die es im Startjahr schon gibt (Amateurligen/Oberligen, Regionalligen, 3. Liga).
  if (isGer && !legacy) padSecondTier(g0, year, ligaStart);
  if (isGer) { fillLowerTiers(g0, year, ligaStart); refillPool(g0, season); } // Pool nach dem Füllen der 3. Ebene wieder auffüllen (sonst rüstet erst das Laden nach)
  if (!legacy) seedPreStartHistory(g0, home, year);
  // Landespokal im Modus des Heimatlandes: Feld mit 2. Liga und Amateuren, Runden, Hin/Rück (game/homeCup.ts).
  rebuildHomeCup(g0, clubList.map((c) => c.id), Object.keys(amateurs.clubs), cupAvoid, hashSeed(opts.managedClubId + (legacy ? ':1980' : `:${year + 5}`)), euroWeeks);
  // Meilensteine bis zur Startsaison sofort auslösen (Effekte); erklärt werden sie im Saison-Briefing.
  for (let y = 1975; y <= year; y++) fireTimelineForSeason(g0, seasonLabelOf(y), calendar.currentDate, true);
  if (!isGer) g0.pointSystem = pointSystem; // Chronik-Effekte sind deutsch; Punkteregel des Landes
  for (const pid of g0.clubs[g0.managedClubId]?.playerIds ?? []) {
    const p = g0.players[pid];
    if (p) snapshotAttributes(p, calendar.currentDate, 'Spielbeginn');
  }
  // Erste Scout-Einschätzung: eigener Kader genauer als fremde Spieler.
  for (const p of Object.values(g0.players)) if (!p.isYouth) updateScoutEstimate(p, p.clubId === g0.managedClubId ? 0.4 : 0.2, p.clubId === g0.managedClubId);
  for (const c of Object.values(g0.clubs)) if (isLeagueClub(c)) seedStartBrand(c, year); // Weltmarken beim späten Start (engine/clubBrand.ts)
  bookEuroStartFees(g0, calendar.currentDate); // Europapokal-Startgeld der ersten Saison (sonst erst ab dem 1. Saisonwechsel, game/seasonFinance.ts)
  bindReachRef(g0); // Reichweiten-Bezug des Sponsorings
  bindLegacy(g0); // Strahlkraft aus der Historie vor dem Start (zählt anteilig, engine/clubLegacy.ts)
  // Finanzen 2.0: zentrale TV-Verteilung der ersten Saison (Ruf als Leistungsmaß).
  const leagueClubs = Object.values(g0.clubs).filter(isLeagueClub);
  const byRep = [...leagueClubs].sort((a, b) => b.reputation - a.reputation).map((c) => c.id);
  refreshMarketValues(g0.players, year);
  g0.mvSpread = 1; // Marktwerte schon nach dem modernen Markt (loadMigrations.ts `migrateMarketSpread`)
  // Grundausstattung des Stabs: Cheftrainer, Co-Trainer nach Vereinsgröße, Masseur, Mannschaftsarzt (game/trainerTeam.ts).
  clubMgmt(g0).staff = startingStaff(g0);
  clubMgmt(g0).hiredStaff = (clubMgmt(g0).staff ?? []).map((m) => m.roleId);
  refreshOwnEstimates(g0); // eigener Kader: Trainerteam + Jahre im Verein (game/potentialKnowledge.ts)
  const startTier = levelOfTier(g0.leagues.playerDivision.tier);
  for (const c of leagueClubs) { c.finances.commercialAnnual = commercialAnnualFor(c, startTier, year); c.finances.leagueTier = startTier; }
  allocateTv(leagueClubs, startTier, year, (id) => 1 - byRep.indexOf(id) / Math.max(1, byRep.length - 1));
  applyStartDebts(g0, year, startISO); // Altschulden wie in der Wirklichkeit (data/startDebts.ts)
  applyDifficultyStart(g0); // Schwierigkeit: nur Startkasse + Vertrauen des Vorstands (Wunsch Pascal 30.11.)
  // Volle Jugendmannschaften des eigenen Vereins (game/youthTeams.ts).
  ensureYouthTeams(g0, g0.calendar.currentDate);
  // Stadion in vier Blöcken (game/stadiumGame.ts).
  ensureStadiumBlocks(g0);
  // Platzkategorien aller Vereine (game/seatingGame.ts).
  migrateSeating(g0);
  // Trainer der KI-Vereine (game/coachCarousel.ts).
  ensureCoaches(g0, calendar.currentDate);
  migrateYouthInvest(g0);
  seedReserveTeams(g0); // zweite Mannschaften in der Ligapyramide (game/reservePyramid.ts)
  // Arbeitsmarkt für Trainer und Betreuer (game/staffWorld.ts).
  ensureStaffWorld(g0);
  // Sponsoring 2.0: Werbeflächen 1975 (Brust, Ausrüster, Banden, Regionalpartner) – KI unterschreibt, du bekommst Angebote.
  initSponsorship(g0);
  // Saison-Briefing „So anders ist der Fußball 1975/76“ (game/seasonBriefing.ts).
  cateringSeasonStart(g0); // eigener Verein startet im Catering-Eigenbetrieb, Verträge wählbar bis 31.7.
  relegationStartNotice(g0); // unterste Liga: Abstieg bedeutet das Ende der Amtszeit (game/relegationGame.ts)
  recordSeasonBriefing(g0, true);
  recordBudgetPlan(g0, { pending: true }); // Saisonbudget (game/budgetPlan.ts)
  migratePositionSkills(g0); // Positionsvertrautheit aller Spieler (game/positionsGame.ts)
  migrateYouthComps(g0); // Jugendwettbewerbe der Saison (game/youthComps/)
  fitStartSquads(g0, Object.values(g0.clubs).filter(isLeagueClub)); // Startkader in der Ausländerquote der Saison (game/aiForeign.ts)
  migrateContracts2(g0); // Vertragsbausteine-Zustand von Beginn an (wie beim Laden, game/contractClausesGame.ts)
  harmonizeSeason(g0); // Rahmenterminkalender: Wochenendspiele an Pokal-/Europapokalwochen (game/fixtureWatch.ts)
  setupHomeRelegation(g0); // Relegation/Play-offs der Saison: Termine nach dem letzten Spieltag (game/relegationHome.ts)
  ensureCountryPools(g0.world, g0.euroClubs, Number(g0.season.slice(0, 4))); // Unterbau der Auslandsligen (engine/world.ts)
  if (g0.world && g0.euroClubs) updateWorldDepths(g0.world, g0.euroClubs, year); // tiefere Ebenen nach Länderrang (engine/worldDeep.ts)
  ensureOverseas(g0, year); // Übersee-Ligen (game/overseasLeagues.ts)
  investorSeason(g0, year, true); // Investoren bis zum Startjahr wie in echt (game/worldInvestors.ts)
  settleWorldStart(g0, year); // später Start: Welt im Gleichgewicht, bevor die Weltkader entstehen (game/worldStartSettle.ts)
  ensureOverseas(g0, year); // Stärke-Zuschlag der Investoren
  ensureWorldPool(g0); // Weltspieler aller Vereine ohne vollen Kader (Spielerpool)
  initLegends(g0, opts.legends !== false, opts.starAmount); // Starspieler weltweit (still, game/legendsGame.ts) – braucht Weltpool/Weltjugend
  trimStartSquads(g0); // Kadergröße der Epoche je Verein, echte Spieler bleiben (game/squadSizeGame.ts)
  ensureRoles(g0); // Rollen im Kader des eigenen Vereins (game/squadRolesGame.ts)
  initIndoorMode(g0, opts.indoorMode); // Hallenturniere: historisch / halb historisch / durchgängig (game/indoorMode.ts)
  initIronman(g0, opts.ironman); // Ironman: ein Spielstand, kein Neuladen (game/ironman.ts)
  seedBackstories(g0, calendar.currentDate); // Erzeugte Vorgeschichte der übrigen Spieler (game/backstory.ts)
  g0.natV = NAT_VERSION; // neue Spiele erzeugen die Nationalitäten bereits zum Spieldatum (data/nationEras.ts)
  syncNationalities(g0);
  ensureRanking(g0); // Weltrangliste der Nationalmannschaften aus den historischen Stützwerten (game/national/ranking.ts)
  startQualifications(g0); // laufende Qualifikationsgruppen gleich sichtbar (game/national/qualification.ts)
  ensureContinents(g0); // andere Kontinente: Meister + Kontinentalpokale im Hintergrund (game/continents.ts)
  ensureWorldHeads(g0, true); // Cheftrainer aller Vereine ohne vollen Kader (game/worldCoaches.ts)
  startWorldPlaces(g0); // Platzierungs-Historie der Auslandsvereine aus den Weltdaten vor dem Startjahr
  g0.youthFillV = 1; // Jugend-Jahrgänge vollständig – loadMigrations füllt nichts nach
  startShirtNumbers(g0); // Rückennummern aller Kader nach Position und Epoche (game/shirtMigration.ts)
  g0.faceNameV = FACE_NAME_VERSION; // neue Spieler: Name passt schon zur Ethnie (data/ethnicity.ts)
  g0.namesV = NEUTRAL_NAMES_V; // Texte tragen schon die neutralen Namen (data/neutralNames.ts)
  migrateCohesion(g0); // Eingespieltheit: jeder Verein startet eingespielt auf seine Taktik (game/cohesionGame.ts)
  migrateHarmony(g0); // Harmonie: Speicher je Verein, Stammelf aus den Vereinsjahren vorbelegt (game/harmonyGame.ts)
  bindMarketing(g0);
  bindHonours(g0, true); // Vereinsauszeichnungen: leere Wirkungstabelle für das neue Spiel
  // Privatleben: Familie, Freizeit, Vermögen; Hintergrundgeschichte nur noch in alten Spielständen (game/private/).
  if (opts.privateLife === false) personOf(g0).privateOff = true;
  else startPrivateLife(g0);
  // Zusätzlich Nationaltrainer (Option im Assistenten, game/national/nationalJob.ts).
  if (opts.nationalSackable === false) personOf(g0).nationalSackable = false;
  if (opts.nationalTeam) startNationalJob(g0, opts.nationalTeam);
  if (personOf(g0).nationalOnly && opts.nationalTeam) nationalWelcome(g0, opts.nationalTeam);
  // Kader beim Spielstart voll bekannt, als kenne man den Verein schon länger (Wunsch Pascal 12/2026).
  const own = g0.clubs[g0.managedClubId];
  if (own) { markKnown(g0, own.playerIds); refreshOwnEstimates(g0); }
  startHumans(g0, opts.extraHumans); // Hot Seat: Stab, Budget, Kader-Kenntnis, Begrüßung der weiteren Menschen
  bindTransferLog(g0); // Wechsel vor dem ersten Tag (Neuzugänge voll bekannt, Transferprotokoll)
  return g0;
}

/**
 * Schwierigkeitsgrad (Wunsch Pascal 30.11.2026): wirkt NUR auf die Startbedingungen des eigenen Vereins –
 * Leicht +25 % Startguthaben und +10 Vertrauen des Vorstands, Schwer −20 % und −10. Danach keine Wirkung mehr.
 * Normal ändert nichts (Fingerabdrücke von test:newgame-repro/test:season bleiben gleich).
 */
function applyDifficultyStart(g: Game): void {
  const c = g.clubs[g.managedClubId];
  if (!c || (g.difficulty !== 'easy' && g.difficulty !== 'hard')) return;
  const easy = g.difficulty === 'easy';
  if (c.finances.balance > 0) c.finances.balance = Math.round(c.finances.balance * (easy ? 1.25 : 0.8));
  c.boardConfidence = Math.max(5, Math.min(95, (c.boardConfidence ?? 60) + (easy ? 10 : -10)));
}
