// =============================================================================
// Tagesablauf: verarbeitet genau EINEN Kalendertag (Spiele, Training, Finanzen,
// Jugend, Entwicklung …). Ohne Oberfläche – die Shell reagiert über `ui`.
// Rückgabe: true = Vorlauf darf weiterlaufen, false = anhalten (Aktion nötig).
// =============================================================================
import { worldPoolBusy } from './worldPool';
import { mgrWeekly } from './managerSkills/apply';
import { meetingHintDaily } from './teamMeeting';
import { bindAiJudgement } from './aiJudgement';
import { migrateTacticsRefs } from './tacticsRefsMigration';
import { bindMarketing, marketingMonthly } from './marketingGame';
import { privateDaily } from './private/privateGame';
import { fixtureWatchDaily } from './fixtureWatch';
import { weekdayIdx } from '../engine/trainingPlan';
import { setEraYear } from '../engine/positions';
import { monthlyEnvironmentUpdate } from './environmentGame';
import { fansDaily } from './rivalryGame';
import { kitLaunchDaily } from './kitLaunch';
import { autoResolveEvents, chooseEventOption, monthlyEvents } from './eventsGame';
import { purgeClubMessages } from './national/nationalOnly';
import { setInjuryRiskHook } from '../engine/injuryRisk';
import { healInjury } from '../engine/injuries';
import { injuryDaily } from './injuryDaily';
import { focusEffect } from '../engine/staffPeople';
import { aiInjuryReductions, applyFocusLoad, currentFocus, devContextFor, monthlyTrainingReport, staffEffectsOf } from './staffGame';
import { aiStaffVacancies } from './staffAi';
import { aiStaffOffers } from './staffPoach';
import { CalendarEngine } from '../engine/calendar';
import { weeklyDevelopment, updateAges } from '../engine/development';
import { setCurrencyDate, yearOf } from '../engine/economy';
import { dataScoutingBonus, medicalRecoveryBonus, medicalRehabBonus, rehaRecoveryBonus, rehaRehabBonus } from '../engine/infrastructure';
import { dailyRecovery } from '../engine/training';
import { setTransferDate } from '../engine/transfers';
import { aiClubsDaily } from './aiClubs';
import { aiContractsDaily } from './aiContracts';
import { careerDaily } from './careerGame';
import { relegationDaily } from './relegationGame';
import { relegationHomeDaily } from './relegationHome';
import { aiLoansDaily } from './aiLoans';
import { loanLifeDaily } from './loanLife';
import { loanMarketDaily } from './loanMarket';
import { loanTalksDaily } from './loanTalks';
import { bindTransferLog, transferWindowDue } from './transferLog';
import { youthCompsDaily } from './youthComps/daily';
import { ownTrainingDay } from './trainingWeek';
import { legendsDaily } from './legendsGame';
import { worldBuysFromLeague } from './starMarket';
import { starFlightDaily } from './starFlight';
import { developYouthWeekly } from '../engine/youth';
import { advanceDivisionsTo } from './season';
import { inWinterBreak, winterBreakDaily } from './winterShared';
import { findOwnMatchDue, isPrepared } from './ownMatch';
import { Game, homeCountryOf } from './state';
import { contractReminders, transferPlayer } from './contracts';
import { delegationDaily } from './delegationWork';
import { monthlySquadHarmony, rollAiOffers } from './aiOffers';
import { checkPromises } from './promises';
import { rolesDaily } from './squadRolesGame';
import { seasonPromisesDaily, seasonPromisesFitness } from './seasonPromisesGame';
import { transferTalkDaily } from './transferTalks';
import { agentOffersDaily } from './agentOffers';
import { scoutingDaily } from './scoutingGame';
import { knowledgeOf } from './knowledge';
import { youthFollowUpDaily } from './youthFollowUp';
import { softwareMonthly } from './scoutSoftware';
import { abroadDaily } from './scoutAbroad';
import { youthScoutDaily } from './youthScouting';
import { youthCampsDaily } from './youthCamps';
import { ensureWorldPool, worldPoolWinter } from './worldPool';
import { nationDaily } from './nationSync';
import { worldLiveDaily } from './worldLeagues';
import { cohesionDaily } from './cohesionGame';
import { harmonyDaily } from './harmonyGame';
import { buyBackDaily, contractClausesDaily } from './playerWishesGame';
import { contractBonusesDaily, contractSeasonEndDaily } from './contractClausesGame';
import { assignShirtNumbers, fixDuplicateShirts, repairSquadLists } from './squads';
import { shirtSeasonOf } from '../engine/shirtNumbers';
import { applyEuphoria, monthlyClubEvents } from './clubEventsGame';
import { announceUpcomingRules } from './ruleNotice';
import { monthlyYouthRecruit } from './youthRecruit';
import { planRemindersMonthly, retireAnnounceMonthly } from './calendarPlans';
import { monthlyYouthInvest, withReserve } from './youthInvest';
import { stadiumDaily } from './stadiumGame';
import { ticketsDaily } from './ticketsGame';
import { ensureYouthTeams } from './youthTeams';
import { applyLeagueBalance } from './leagueBalance';
import { monthlyClubBusiness } from './clubBusiness';
import { majorityOwnerDaily } from './majorityOwner';
import { indoorDaily } from './indoorGame';
import { campDaily } from './trainingCampGame';
import { groundsDaily } from './groundsGame';
import { merchDaily } from './merchGame';
import { cupDrawsDaily } from './cupDraw';
import { monthlySponsoring } from './sponsorGame';
import { monthlyPositions, ownPositionTraining } from './positionsGame';
import { monthlyCharacter } from './mentorGame';
import { applyScheduledTemplate } from './trainingSeason';
import { aiDressingRoomsWeekly, dressingRoomDaily } from './dressingRoomGame';
import { dressingRoomIncidents } from './dressingRoomEvents';
import { setDisplayYear } from '../ui/format';
import { awardsDaily } from './seasonAwardsGame';
import { goldenBallDaily } from './goldenBallGame';
import { recordProfileWeek } from './profileWeeks';
import { languagesWeekly } from './languages';
import { recordMonthlyOv } from './ovHistory';
import { standNamesMonthly } from './standNames';
import { bindRegistration, registrationDaily } from './registrationGame';
import { reserveDaily } from './reserveTeam';
import { amateurLeaguesDaily } from './amateurLeagues';
import { nationalDaily } from './national/nationalGame';
import { bindHonours } from './clubHonours';
import { bindGameIds } from './resetModuleState';
import { bindStaffFactor } from './staffGame';
import { bindCoaching } from './coachingGame';
import { refreshOwnEstimates } from './potentialKnowledge';
import type { DayUi } from './dayUi';
import { processDayEvents, ratingPreview, wmRatingRoundDue } from './dayEvents';
import { youthIntakeDaily } from './dayYouthIntake';
import { youthCallDaily, youthCallWeekly } from './youthCall';
import { albumWeekly } from './legacy/album';
import { ownProTrainingBonus, proTrainingDaily } from './youthProTraining';
import { aiProTrainingWeekly } from './youthProTrainingAi';
import { finishActivities, monthlyFinanceClose } from './dayFinance';
import { setCompetitionDate } from '../data/competitions/overrides';
import { clubMgmt } from './clubMgmt';
import { forEachHuman } from './humanData';
import { humanDueToAct } from './hotseat';
import { personOf } from './person';

export type { DayUi } from './dayUi';
export { HEADLESS_UI } from './dayUi';

/** Ein Spieltag (Weltpool-Abgleich bei jeder Abfrage wie bisher, game/worldPool.ts `worldPoolBusy`). */
export function processDay(g: Game, ui: DayUi): boolean { return worldPoolBusy(() => processDayInner(g, ui)); }
function processDayInner(g: Game, ui: DayUi): boolean {
  bindGameIds(g); // IDs aus diesem Spielstand (engine/idSeq.ts)
  bindHonours(g); // Wirkungen der Vereinsauszeichnungen (nur bei neuem Spielstand neu)
  bindMarketing(g); // Werbewirkung des eigenen Vereins (game/marketingGame.ts)
  bindAiJudgement(g); // Urteilsvermögen der KI-Vereine aus ihren Stäben (game/aiJudgement.ts)
  bindStaffFactor(g); // Stab → Spielstärke des eigenen Vereins (game/staffGame.ts)
  bindCoaching(g); // Niveau der Trainerteams → Entwicklung (game/coachingGame.ts)
  migrateTacticsRefs(g); // Abgänge aus Startelf/Bank/Kapitän/Standards entfernen – wie beim Laden (game/tacticsRefsMigration.ts)
  const myClub = g.clubs[g.managedClubId];

  const cal = g.calendar;
  // Wurde der Vorlauf zuletzt für eine Aktion angehalten (z.B. AM Spieltag),
  // blieb das Datum stehen. Der fällige Tageswechsel wird jetzt – beim
  // Fortsetzen – nachgeholt, BEVOR der neue Tag verarbeitet wird. So bleibt
  // jeder Tag genau einmal dran und die Pause landet auf dem richtigen Tag.
  if (cal.pendingAdvance) {
    cal.pendingAdvance = false;
    cal.currentDate = CalendarEngine.nextDay(cal.currentDate);
    // Diesen Tick hier beenden: der nachgeholte Tag wird jetzt nur angezeigt
    // und erst im naechsten Tick verarbeitet. So schaltet der Kalender beim
    // Fortsetzen genau EINEN Tag weiter (kein Doppelsprung) und kein Tag wird
    // doppelt verarbeitet.
    if (CalendarEngine.isSeasonOver(cal)) { return false; }
    return true;
  }
  if (CalendarEngine.isSeasonOver(cal) || g.over) { return false; }

  const today = cal.currentDate;
  bindTransferLog(g); // Transferprotokoll: jeder Wechsel des Tages landet im Fenster
  // Verletzungsrisiko im Spiel: medizinisches Personal und Trainingsphilosophie (nur eigener Verein).
  {
    // Je Menschenverein (Hot Seat): eigenes Personal + eigene Trainingsphilosophie.
    const own = new Map<string, { red: number; focus: ReturnType<typeof currentFocus> }>();
    forEachHuman(g, () => { own.set(g.managedClubId, { red: staffEffectsOf(g).injuryReduction, focus: currentFocus(g, today) }); });
    // KI-Vereine: ihr medizinisches Personal wirkt genauso (game/staffGame.ts aiInjuryReductions).
    const aiRed = aiInjuryReductions(g);
    setInjuryRiskHook((p) => { const o = own.get(p.clubId); return o ? (1 - o.red) * focusEffect(o.focus, p).injury : 1 - (aiRed.get(p.clubId) ?? 0); });
    applyLeagueBalance(g);
    ensureYouthTeams(g, today);
    stadiumDaily(g, today);
    ticketsDaily(g); // Kartenverkauf: Prognose-Schärfe, Topzuschlag-Gegner
    applyEuphoria(g);
  }
  setDisplayYear(yearOf(today));
  setCompetitionDate(today); // Namen der Wettbewerbe (Datensatz) zur laufenden Saison
  setCurrencyDate(today); // Währungsumstellung taggenau (engine/economy.ts currencyAt)
  setEraYear(yearOf(today));
  // Terminwart: Platzbegehung für morgen, Wochenend-Verlegungen (game/fixtureWatch.ts).
  fixtureWatchDaily(g, today);
  youthCallDaily(g, today); // Jugendspieler bei den Profis: Ablauf vor dem nächsten Spiel (game/youthCall.ts)
  proTrainingDaily(g, today); // Mittraining ohne Spielberechtigung: Ende/Aufräumen (game/youthProTraining.ts)
  if (ui.onOwnMatchDue) {
    const due = findOwnMatchDue(g);
    if (due && !isPrepared(due)) { ui.onOwnMatchDue(due); return false; }
  }
  if (ui.onHumanDue) {
    const other = humanDueToAct(g); // Hot Seat: Halt für alle, wenn ein anderer Mensch dran ist (game/hotseat.ts)
    if (other) { ui.onHumanDue(other.id, other.reason); return false; }
  }
  setTransferDate(today);
  seasonPromisesFitness(g, today); // „Wer nicht fit ist, spielt nicht“: Frische der Startelf vor dem Anpfiff
  const todaysEvents = CalendarEngine.eventsOn(cal, today).filter((e) => !e.processed);
  const decisionsBefore = new Set(personOf(g).messages.filter((m) => m.choices?.length).map((m) => m.id));

  // Kalender-Ereignisse des Tages (game/dayEvents.ts).
  let stopForAction = processDayEvents(g, ui, todaysEvents, today, myClub);
  if (wmRatingRoundDue(g, ui, today, myClub)) stopForAction = true; // WM-Runde nur für Teilnehmer

  // -------------------------------------------------------------------------
  // VORSCHAU: eine Woche vor jeder Bewertungsrunde nennt der Trainerstab Tendenzen.
  // -------------------------------------------------------------------------
  ratingPreview(g, today, myClub);

  // -------------------------------------------------------------------------
  // TRAINING & REGENERATION
  // -------------------------------------------------------------------------
  // Je Mensch (Hot Seat, game/humanData.ts forEachHuman): Training am spielfreien Tag,
  // sonst nur Versprechen-Prüfung. Trainierte Kader regenerieren über das Training.
  const utcDay = new Date(today + 'T00:00:00Z').getUTCDay(); // 0=So … 6=Sa
  const trainedIds = new Set<string>();
  const todaysMatches = todaysEvents.flatMap((ev) => {
    if (ev.type !== 'matchday') return [];
    const m = g.fixtures.find((x) => x.id === ev.matchId);
    return m ? [m] : [];
  });
  forEachHuman(g, () => {
    const club = g.clubs[g.managedClubId];
    if (!club) return;
    const mid = g.managedClubId;
    // War heute ein Pflichtspiel dieses Vereins? Dann kein Training.
    const isMatchDay = todaysMatches.some((m) => m.homeClubId === mid || m.awayClubId === mid);
    if (isMatchDay) { seasonPromisesDaily(g, today, false); return; }
    // Manager-Verein trainiert gemäß Wochenplan (füllt den Entwicklungs-Akku).
    // Winterpause: Training baut Fitness auf, aber keine Spielform (kein Form-Plus).
    const breakForm = inWinterBreak(g, today) ? new Map(club.playerIds.map((id) => [id, g.players[id]?.form ?? 0])) : null;
    // Trainingsplan mit Spiel-Sperren, Trainerteam und Belastungsverletzungen (game/trainingWeek.ts).
    // Vorgemerkte Wochenvorlage (Training › Langfristig) ab ihrem Montag laden.
    applyScheduledTemplate(g, today);
    ownTrainingDay(g, club, today);
    const d = clubMgmt(g).trainingPlan.days[weekdayIdx(today)];
    // Positionstraining (eine Zielposition je Spieler, game/positionsGame.ts)
    if (d?.slot1 || d?.slot2) ownPositionTraining(g, today, 0.8 + 0.4 * ((club.trainingSchedule?.facilitiesQuality ?? 70) / 100));
    // Erstes Training der Saison: Versprechen-Popup (game/seasonPromisesGame.ts).
    { const d2 = clubMgmt(g).trainingPlan.days[weekdayIdx(today)]; if (seasonPromisesDaily(g, today, !!(d2?.slot1 || d2?.slot2))) stopForAction = true; }
    if (breakForm) for (const [id, f] of breakForm) { const p = g.players[id]; if (p && p.form > f) p.form = f; }
    applyFocusLoad(g, club, today, staffEffectsOf(g).injuryReduction);
    for (const id of club.playerIds) trainedIds.add(id);
  });
  // Übrige Liga regeneriert normal; trainierte Menschenvereine sind über das Training abgedeckt.
  // An Spieltagen regenerieren alle normal (Startelf hat Match-Ermüdung).
  dailyRecovery(g.players, trainedIds.size ? trainedIds : undefined, today);
  // Trainingsverletzungen der KI-Vereine, Rückfälle, Meldungen des Mannschaftsarztes (game/injuryDaily.ts).
  injuryDaily(g, today);
  updateAges(g.players, today);

  // -------------------------------------------------------------------------
  // MEDIZINISCHE ABTEILUNG: zusätzliche Regeneration + schnellere Reha für den
  // Manager-Verein (Effekt der Infrastruktur, real & beobachtbar).
  // -------------------------------------------------------------------------
  forEachHuman(g, () => {
    const myClub = g.clubs[g.managedClubId];
    if (!myClub) return;
    const medLvl = myClub.infrastructure?.medical ?? 1;
    const rehaLvl = myClub.infrastructure?.rehaCenter ?? 1;
    // Mitarbeiter-Effekte (Block p11): Reha-Verkürzung (Anteil) + Regeneration (Punkte).
    const staffFx = staffEffectsOf(g);
    // Tägliche Regeneration: Medizin + Reha-Zentrum + medizinisches Personal.
    const recoverBonus = medicalRecoveryBonus(medLvl) + rehaRecoveryBonus(rehaLvl) + (staffFx.recovery ?? 0);
    // Reha-Tage pro Tag: Gebäude (ganze Tage) + Personal-Anteil (auf Reha-Downtime).
    const rehabBonus = medicalRehabBonus(medLvl) + rehaRehabBonus(rehaLvl)
      + (staffFx.rehabReduction > 0 ? 1 : 0);
    if (recoverBonus > 0 || rehabBonus > 0) {
      for (const pid of myClub.playerIds) {
        const p = g.players[pid];
        if (!p) continue;
        if (recoverBonus > 0 && p.attributes.fitness < 100) {
          p.attributes.fitness = Math.min(100, p.attributes.fitness + recoverBonus);
        }
        if (rehabBonus > 0 && p.injury && p.injury.daysRemaining > 0) {
          p.injury.daysRemaining = Math.max(0, p.injury.daysRemaining - rehabBonus);
          if (p.injury.daysRemaining <= 0) healInjury(p, today);
        }
      }
    }
  });

  // -------------------------------------------------------------------------
  // JÄHRLICHER NACHWUCHS-JAHRGANG: zum 1. Juli neue Talente in allen Akademien.
  // -------------------------------------------------------------------------
  youthIntakeDaily(g, today); // game/dayYouthIntake.ts
  youthFollowUpDaily(g, today); // Folgeverträge der A-Jugend (game/youthFollowUp.ts)

  youthCampsDaily(g, today); // Jugendcamps im Ausland: Bau, Betrieb, Talente am 1.7., KI-Talente (game/youthCamps.ts)

  legendsDaily(g, today); // 1. Juli: Starspieler (still, game/legendsGame.ts)
  worldBuysFromLeague(g, today); // 20. Juli: Topvereine im Ausland kaufen Leistungsträger der KI (game/starMarket.ts)
  starFlightDaily(g, today); // selten: Flucht aus dem Ostblock vor der Öffnung (game/starFlight.ts)

  // -------------------------------------------------------------------------
  // MONATSABSCHLUSS: am 1. eines Monats Gehälter, Fixkosten, Sponsoring buchen.
  // -------------------------------------------------------------------------
  const utcDom = new Date(today + 'T00:00:00Z').getUTCDate();
  const curMonth = today.slice(0, 7);
  autoResolveEvents(g, today);
  delegationDaily(g, today); // Aufgaben, die der Stab übernimmt (game/delegationWork.ts)
  contractReminders(g, today);
  announceUpcomingRules(g, today);
  aiClubsDaily(g, today);
  relegationHomeDaily(g, today); // Relegation/Play-offs: Paarungen nach dem letzten Spieltag (game/relegationHome.ts)
  relegationDaily(g, today); // Abstieg aus der untersten Liga = Ende der Amtszeit (game/relegationGame.ts)
  careerDaily(g, today); // Managerkarriere: Trainer-Historie, Vorstandsdruck gegen den Trainer (game/careerGame.ts)
  // Jugendwettbewerbe gibt es nur in Deutschland (Heimatland, Weltdaten).
  const germanHome = homeCountryOf(g) === 'ger';
  if (germanHome) youthCompsDaily(g, today);
  rollAiOffers(g, today);
  aiStaffOffers(g, today); // KI wirbt deine Mitarbeiter ab (Nachricht mit Wahl, game/staffPoach.ts)
  aiContractsDaily(g, today); // KI: vorzeitige Verlängerungen, Altstars, Bosman-Verkäufe, Vorverträge (game/aiContracts.ts)
  loanLifeDaily(g, today); // Leihen: Gehaltsanteile, Rückkehr, Rückruf, Strafzahlung/Kaufpflicht am 29.6. (game/loanLife.ts)
  aiLoansDaily(g, today); // KI-Leihen, Rückkehr/Kaufoption am 30.6. (game/aiLoans.ts)
  loanMarketDaily(g, today); // Leihangebote für deine Spieler (game/loanMarket.ts)
  loanTalksDaily(g, today); // deine Leihgespräche: Vollzug im Fenster (game/loanTalks.ts)
  checkPromises(g, today);
  rolesDaily(g, today); // Rollen im Kader: Spielzeit gegen Erwartung, Zufriedenheit, Saisonbilanz 29.6. (game/squadRolesGame.ts)
  contractClausesDaily(g, today); // Treueprämie, Erfolgsklausel, Leihe mit Kaufoption (game/playerWishesGame.ts)
  contractBonusesDaily(g, today); // Vertrag 2.0: Einsatz-/Tor-/Zu-null-Prämien (game/contractClausesGame.ts)
  contractSeasonEndDaily(g, today); // Vertrag 2.0: Titelprämie, Klassenerhalt vormerken (29.6.)
  forEachHuman(g, () => { const mc = g.clubs[g.managedClubId]; if (mc) assignShirtNumbers(mc, g.players, shirtSeasonOf(today)); });
  fixDuplicateShirts(g, shirtSeasonOf(today)); // KI-Kader: Neuzugänge mit schon vergebener Nummer (game/squads.ts)
  buyBackDaily(g, today, (p, from, to, fee) => { transferPlayer(g, p, from, to, fee, today); repairSquadLists(g); });
  transferTalkDaily(g, today);
  agentOffersDaily(g, today); // Berater bieten Klienten an, Verhältnisse heilen (game/agentOffers.ts)
  scoutingDaily(g, today, (id) => knowledgeOf(g, id)); // Einzel-Scouting (Transfermarkt › Scouting)
  abroadDaily(g, today); // Scouts im Ausland: Rückkehr, Länderwissen, Funde (game/scoutAbroad.ts)
  youthScoutDaily(g, today); // Jugend-Sichtung bei einem Verein: Rückkehr, Berichte über alle Jugendspieler (game/youthScouting.ts)
  softwareMonthly(g, today); // Scouting-Abos am 1. abbuchen, Kündigungen (game/scoutSoftware.ts)
  bindRegistration(g); registrationDaily(g, today); // Spielermeldung & Ausländerregeln (game/registrationGame.ts)
  nationalDaily(g, today); // Nationalmannschaften, Länderspiele, WM/EM (game/national/nationalGame.ts)
  privateDaily(g, today); // Privatleben: Wochenplan, Monatsabschluss, Familie, Generationen (game/private/privateGame.ts)
  worldLiveDaily(g, today); // Auslandsligen: fällige Spieltage spielen (game/worldLeagues.ts)
  nationDaily(g, today); // 1.1.: aufgelöste Staaten → Nachfolge-Nation (game/nationSync.ts)
  worldPoolWinter(g, today); // Winterfenster der Weltspieler am 5.1. (game/worldTransfers.ts)
  harmonyDaily(g, today);   // Harmonie: Abgänge austragen, seltene Ereignisse Streit/Freundschaft (game/harmonyGame.ts)
  mgrWeekly(g, today);      // Manager-Fähigkeiten: Meilensteine montags (game/managerSkills/apply.ts)
  cohesionDaily(g, today);  // Eingespieltheit: taktisches Training des eigenen Vereins, KI montags (game/cohesionGame.ts)
  if (new Date(`${today}T00:00:00Z`).getUTCDay() === 1) albumWeekly(g); // montags: Sammelalbum notiert Kader und Einsätze (game/legacy/album.ts)
  if (g.worldPool && new Date(`${today}T00:00:00Z`).getUTCDay() === 1) ensureWorldPool(g); // montags: Weltspieler mit den Vereinen abgleichen (neue/aufgestiegene Vereine)
  // Winter-Systeme: Hallenturniere/Masters (game/indoorGame.ts) und Trainingslager (game/trainingCampGame.ts).
  // Deutsche Turniere nur mit Heimatland Deutschland (setupIndoorWinter), Auslandsturniere immer (game/indoorAbroad.ts).
  const indoorShow = indoorDaily(g, today, ui.onIndoorShow ? (t) => ui.onIndoorShow!(t.id) : undefined);
  const campsEnded = campDaily(g, today);
  winterBreakDaily(g, today);   // Formdrift in der Winterpause (game/winterShared.ts)
  advanceDivisionsTo(g, today); // Sim-Ligen nach eigenem Spielplan (game/season.ts)
  groundsDaily(g, today); // Stadionumfeld: Bauvorhaben, Spiele, Monat, Saison (game/groundsGame.ts)
  kitLaunchDaily(g, today); // neue Trikots zum Saisonstart (game/kitLaunch.ts)
  fansDaily(g, today); // Rivalitäten aus Finals/Idol-Wechseln, Publikumslieblinge (game/rivalryGame.ts)
  merchDaily(g, today); // Fanartikel: Wochenabschluss, Nachverkauf, Assistent (game/merchGame.ts)
  { const room = dressingRoomDaily(g, today); if (room) { dressingRoomIncidents(g, today, room); meetingHintDaily(g, today); } } // Kabine (game/dressingRoomGame.ts, Versammlung game/teamMeeting.ts)
  majorityOwnerDaily(g, today); // Mehrheitseigner: Zufriedenheit, Forderung, Einmischung (game/majorityOwner.ts)
  if (utcDom === 1) {
    recordMonthlyOv(g, today); // Stärke-Verlauf aller Spieler (game/ovHistory.ts)
    monthlyTrainingReport(g, today);
    monthlySquadHarmony(g, today);
    monthlyEnvironmentUpdate(g, today);
    monthlyEvents(g, today);
    monthlyClubEvents(g, today);
    monthlyYouthRecruit(g, today);
    retireAnnounceMonthly(g, today); // Karriereende ankündigen (game/calendarPlans.ts)
    planRemindersMonthly(g, today); // Januar: Jugendsichtung/Sponsorentermin noch offen?
    monthlyYouthInvest(g, today);
    // Kreditraten, Stadion-Bauprojekte, Namensrechte (game/clubBusiness.ts).
    monthlyClubBusiness(g, today);
    standNamesMonthly(g, today); // Tribünennamen: Sponsorgeld, Ablauf (game/standNames.ts)
    // Sponsoring 2.0: Verlängerungen, neue Interessenten, Pflichtreisen, Image (game/sponsorGame.ts).
    monthlySponsoring(g, today);
    // Positionsvertrautheit: Abbau ungenutzter Positionen, KI-Positionstraining (game/positionsGame.ts).
    monthlyPositions(g, today);
    monthlyCharacter(g, today); // Mentor + Jugendtrainer prägen junge Spieler (game/mentorGame.ts)
    aiStaffVacancies(g, today); // offene Stellen der KI-Stäbe besetzen (game/staffAi.ts)
    monthlyFinanceClose(g, today, curMonth); // game/dayFinance.ts
    // Monatsabschluss läuft still – keine Pause.
  }

  // -------------------------------------------------------------------------
  // WOCHEN-ENTWICKLUNG: sonntags Auswertung des versteckten Entwicklungs-Akkus
  // -------------------------------------------------------------------------
  if (utcDay === 0) {
    aiDressingRoomsWeekly(g); // Kabine der KI-Vereine: Stimmung → Moral
    // Wochen-Entwicklung: der Trainingsreiz der Woche wird sofort mit den Werten
    // verrechnet (engine/attrTraining.ts); die Auf-/Abwertungsrunden zeigen nur Ereignisse.
    reserveDaily(g, today); // Spieltag der zweiten Mannschaft (game/reserveTeam.ts) – vor der Entwicklung
    amateurLeaguesDaily(g, today); // höchste Amateurligen mit den KI-Amateuren (game/amateurLeagues.ts)
    weeklyDevelopment(g.players, g.clubs, yearOf(today), withReserve(devContextFor(g, today), today, g), g.managedClubId, today);
    recordProfileWeek(g, today); // Wochenverlauf fürs Spielerprofil (nur eigener Kader)
    languagesWeekly(g, today); // gelernte Landessprache + Nachricht (game/languages.ts)
    // Jugendentwicklung aller Vereine (Talente wachsen; Scouting präzisiert sich).
    // Manager-Verein erhält Boni aus Mitarbeitern (Scouting) und Zukunfts-Bauten
    // (NLZ → Wachstum, Datenanalyse-Zentrum → Scouting) — Block p11.
    // NLZ-Wachstum steckt seit den Nachwuchs-Investitionen in academyGrowthOf (engine/youthAcademy.ts).
    const myGrowthBonus = 0;
    // KI: Aushilfen aus der Jugend + Mittrainierende (game/youthProTrainingAi.ts) – vor der Entwicklung,
    // damit jeder Jugendspieler genau einmal wächst (im Jugend-Topf hier, abgestellt in youthCallWeekly).
    const aiBonus = aiProTrainingWeekly(g, today);
    // Je Menschenverein (Hot Seat): Scouting-Bonus + eigenes Mittraining.
    const humanYouth = new Map<string, { scout: number; own: ReturnType<typeof ownProTrainingBonus> }>();
    forEachHuman(g, () => {
      const fx = staffEffectsOf(g);
      const infra = g.clubs[g.managedClubId]?.infrastructure;
      humanYouth.set(g.managedClubId, { scout: (fx.scouting ?? 0) + dataScoutingBonus(infra?.dataCenter ?? 1), own: ownProTrainingBonus(g) });
    });
    const myScoutBonus = humanYouth.get(g.managedClubId)?.scout ?? 0;
    for (const club of Object.values(g.clubs)) {
      const hy = humanYouth.get(club.id);
      if (hy) {
        developYouthWeekly(club, g.youthPlayers, { growthBonus: myGrowthBonus, scoutBonus: hy.scout, playerBonus: aiBonus.get(club.id) ?? hy.own });
      } else {
        developYouthWeekly(club, g.youthPlayers, { playerBonus: aiBonus.get(club.id) });
      }
    }
    youthCallWeekly(g, myScoutBonus); // abgestellte Jugendspieler: Jugendentwicklung + Zuschlag bei den Profis
  }

  // -------------------------------------------------------------------------
  // BLOCK p11 — Geplante Aktivitäten: Effekt anwenden, sobald das Enddatum
  // erreicht ist (Fitness/Form/Moral auf den Kader; Freundschaftsspiel-Erlös).
  // Kosten wurden bereits bei der Planung gebucht.
  // -------------------------------------------------------------------------
  if (finishActivities(g, today)) stopForAction = true; // game/dayFinance.ts (Ergebnis-Fenster: g.planResults)

  // Pokalauslosungen des Tages (nach den Spielen, wie die Ziehung am Abend).
  for (const d of cupDrawsDaily(g, today)) {
    if (ui.onCupDraw?.(d)) stopForAction = true;
  }
  // Rückkehr aus dem Trainingslager: animierte Zusammenfassung.
  for (const id of campsEnded) if (ui.onCampEnd?.(id)) stopForAction = true;
  // Hallenturnier deines Vereins als Show (game.indoor.current.live).
  if (indoorShow) stopForAction = true;
  // Tag nach dem Fensterschluss: Transferbilanz.
  const twKey = transferWindowDue(g, today);
  if (twKey && ui.onTransferWindow?.(twKey)) stopForAction = true;
  // Die Besten der Saison: am Tag nach dem letzten Ligaspieltag (Popup über game.seasonAwards.pending).
  if (awardsDaily(g, today)) stopForAction = true;
  // Kristallstern (Fußballer des Jahres) am 20. Dezember: Gala über game.goldenBall.pending.
  if (goldenBallDaily(g, today)) stopForAction = true;

  // Nur Nationaltrainer: Nachrichten des unsichtbaren Platzhalter-Vereins entfernen (offene mit Standardwahl).
  purgeClubMessages(g, (m) => { chooseEventOption(g, m, m.eventRef?.defaultChoice ?? m.choices?.[0]?.id ?? '', true); });
  // Pause nur, wenn heute eine neue Entscheidung ansteht (Ereignis mit Auswahl).
  if (personOf(g).messages.some((m) => m.choices?.length && m.eventRef && !m.eventRef.resolved && m.date === today && !decisionsBefore.has(m.id))) {
    stopForAction = true;
  }
  // Potenzial-Einschätzung des eigenen Kaders (Zugänge, Trainerteam) auf dem Stand des Tages (game/potentialKnowledge.ts).
  refreshOwnEstimates(g);
  if (stopForAction) {
    // Auf dem heutigen Datum stehen bleiben (z.B. AM Spieltag), damit die
    // Zentrale den korrekten Tag zeigt. Der Tageswechsel wird beim Fortsetzen
    // des Vorlaufs nachgeholt (siehe Anfang von processDay).
    cal.pendingAdvance = true;
    return false;
  }
  cal.currentDate = CalendarEngine.nextDay(today);
  return true;
}
