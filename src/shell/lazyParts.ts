// =============================================================================
// Nachgeladene Teile des laufenden Spiels (Code-Splitting, scripts/build.mjs mit
// `splitting`). Jede Seite außer der Zentrale und jedes große Fenster/jede Show
// liegt in einem eigenen Stück und wird erst beim ersten Öffnen geladen; kurz nach
// dem Spielstart lädt `preloadShellParts` alles im Leerlauf vor, damit später
// nichts mehr wartet. Platzhalter beim Laden: shell/LazyFallback.tsx.
// =============================================================================
import { lazyNamed } from '../ui/lazyNamed';

const loaders: (() => Promise<unknown>)[] = [];
const preloadOf = new Map<unknown, () => Promise<unknown>>();

/** Benannter Export als nachgeladene Komponente (ui/lazyNamed.ts) – behält die Props-Typen. */
function lz<M, K extends keyof M>(load: () => Promise<M>, key: K): M[K] {
  const n = lazyNamed(load, key);
  loaders.push(n.preload);
  preloadOf.set(n.component, n.preload);
  return n.component;
}

/**
 * Fenster, die gleich zu Spielbeginn bzw. am ersten Spieltag kommen (Briefing, Budget, Erstes
 * Training, Vorschau, Spielbericht, Auslosung): sofort laden – vom Hauptmenü aus (App.tsx) und
 * beim Start der Shell –, damit dort nie ein Platzhalter vor einem Pflicht-Fenster steht.
 */
export function preloadEarlyParts(): void {
  for (const c of [BriefingModal, BudgetModal, FirstTrainingModal, PrematchScreen, OppReportWindow, MatchModal, DrawShow]) preloadOf.get(c)?.().catch(() => {});
}

/** Alle Stücke im Leerlauf vorladen (nacheinander, damit der Zeitlauf nicht ruckelt). */
export function preloadShellParts(): () => void {
  let stop = false, i = 0;
  const idle = (cb: () => void) => {
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 2000 }); else setTimeout(cb, 50);
  };
  const next = () => {
    if (stop || i >= loaders.length) return;
    loaders[i++]().catch(() => {}).finally(() => idle(next));
  };
  const t = setTimeout(() => idle(next), 1200);
  return () => { stop = true; clearTimeout(t); };
}

// --- Seiten -----------------------------------------------------------------
export const LineupView = lz(() => import('../components/LineupView'), 'default');
export const TacticsView = lz(() => import('../components/TacticsView'), 'default');
export const TableView = lz(() => import('../views/stats/TableView'), 'TableView');
export const FixturesView = lz(() => import('../views/matchday/FixturesView'), 'FixturesView');
export const SquadView = lz(() => import('../views/squad/SquadView'), 'SquadView');
export const TrainingPlanView = lz(() => import('../views/training/TrainingPlanView'), 'TrainingPlanView');
export const TrainerTeamView = lz(() => import('../views/training/TrainerTeamView'), 'TrainerTeamView');
export const TrainingDashboard = lz(() => import('../views/training/TrainingDashboard'), 'TrainingDashboard');
export const TransfersView = lz(() => import('../views/transfers/TransfersView'), 'TransfersView');
export const BeobachtungView = lz(() => import('../views/transfers/watch/WatchlistView'), 'BeobachtungView');
export const PlayerPoolView = lz(() => import('../views/transfers/pool/PlayerPoolView'), 'PlayerPoolView');
export const ScoutingView = lz(() => import('../views/transfers/pool/ScoutingView'), 'ScoutingView');
export const VerhandlungenView = lz(() => import('../views/transfers/TransfersView'), 'VerhandlungenView');
export const LoansView = lz(() => import('../views/transfers/loans/LoansView'), 'LoansView');
export const FinancesView = lz(() => import('../views/finance/FinancesView'), 'FinancesView');
export const BudgetView = lz(() => import('../views/finance/BudgetView'), 'BudgetView');
export const LedgerView = lz(() => import('../views/finance/ledger/LedgerView'), 'LedgerView');
export const CreditView = lz(() => import('../views/finance/credit/CreditView'), 'CreditView');
export const MarketingView = lz(() => import('../views/finance/MarketingView'), 'MarketingView');
export const SponsoringView = lz(() => import('../views/finance/SponsoringView'), 'SponsoringView');
export const MerchView = lz(() => import('../views/finance/MerchView'), 'MerchView');
export const YouthView = lz(() => import('../views/squad/YouthView'), 'YouthView');
export const AcademyView = lz(() => import('../views/squad/AcademyView'), 'AcademyView');
export const ContractsView = lz(() => import('../views/squad/ContractsView'), 'ContractsView');
export const ReserveTeamView = lz(() => import('../views/youth/ReserveTeamView'), 'ReserveTeamView');
export const YouthCampsView = lz(() => import('../views/youth/YouthCampsView'), 'YouthCampsView');
export const NationalView = lz(() => import('../views/stats/NationalView'), 'NationalView');
export const WorldCupView = lz(() => import('../views/stats/national/NationsCupView'), 'WorldCupView');
export const EuroChampView = lz(() => import('../views/stats/national/NationsCupView'), 'EuroChampView');
export const ContinentalCupsView = lz(() => import('../views/stats/national/NationsCupView'), 'ContinentalCupsView');
export const MoreCupsView = lz(() => import('../views/stats/national/NationsCupView'), 'MoreCupsView');
export const NationalTeamView = lz(() => import('../views/national/NationalTeamView'), 'NationalTeamView');
export const FamilyView = lz(() => import('../views/private/FamilyView'), 'FamilyView');
export const SkillsView = lz(() => import('../views/private/SkillsView'), 'SkillsView');
export const LeisureView = lz(() => import('../views/private/LeisureView'), 'LeisureView');
export const WealthView = lz(() => import('../views/private/WealthView'), 'WealthView');
export const RegistrationView = lz(() => import('../views/squad/RegistrationView'), 'RegistrationView');
export const TrainingCampView = lz(() => import('../views/squad/TrainingCampView'), 'TrainingCampView');
export const DressingRoomView = lz(() => import('../views/squad/DressingRoomView'), 'DressingRoomView');
export const YouthCompetitionsView = lz(() => import('../views/youth/YouthCompetitionsView'), 'YouthCompetitionsView');
export const FacilitiesView = lz(() => import('../views/club/FacilitiesView'), 'FacilitiesView');
export const FansView = lz(() => import('../views/club/FansView'), 'FansView');
export const StadiumView = lz(() => import('../views/club/StadiumView'), 'StadiumView');
export const TicketsView = lz(() => import('../views/club/TicketsView'), 'TicketsView');
export const StaffView = lz(() => import('../views/club/StaffView'), 'StaffView');
export const AchievementsView = lz(() => import('../views/club/AchievementsView'), 'AchievementsView');
export const CupView = lz(() => import('../views/stats/CupView'), 'CupView');
export const InternationalView = lz(() => import('../views/stats/InternationalView'), 'InternationalView');
export const IndoorView = lz(() => import('../views/stats/IndoorView'), 'IndoorView');
export const AwardsView = lz(() => import('../views/stats/awards/AwardsView'), 'AwardsView');
export const WikiView = lz(() => import('../views/wiki/WikiView'), 'WikiView');
export const CalendarView = lz(() => import('../views/office/CalendarView'), 'CalendarView');
export const CareerView = lz(() => import('../views/office/CareerView'), 'CareerView');
export const BriefingView = lz(() => import('../views/office/BriefingView'), 'BriefingView');
export const SpieltagDashboard = lz(() => import('../views/categoryDashboards'), 'SpieltagDashboard');
export const OpponentView = lz(() => import('../views/matchday/OpponentView'), 'OpponentView');
export const VereinDashboard = lz(() => import('../views/club/ClubOverview'), 'VereinDashboard');

// --- Fenster & Shows ------------------------------------------------------
export const MatchScreen = lz(() => import('../screens/match/MatchScreen'), 'MatchScreen');
export const PrematchScreen = lz(() => import('../screens/prematch/PrematchScreen'), 'PrematchScreen');
export const OppReportWindow = lz(() => import('../screens/prematch/OppReportWindow'), 'OppReportWindow');
export const PressConfScreen = lz(() => import('../screens/pressConf/PressConfScreen'), 'PressConfScreen');
export const ContractScreen = lz(() => import('../screens/contract/ContractScreen'), 'ContractScreen');
export const GameOverScreen = lz(() => import('../screens/GameOverScreen'), 'GameOverScreen');
export const MatchModal = lz(() => import('../views/matchday/MatchModal'), 'MatchModal');
export const DrawShow = lz(() => import('../screens/draw/DrawShow'), 'DrawShow');
export const RatingShow = lz(() => import('../screens/rating/RatingShow'), 'RatingShow');
export const GalaShow = lz(() => import('../screens/gala/GalaShow'), 'GalaShow');
export const IndoorShow = lz(() => import('../screens/indoor/IndoorShow'), 'IndoorShow');
export const CampRecap = lz(() => import('../views/squad/camp/CampRecap'), 'CampRecap');
export const TransferWindowModal = lz(() => import('../views/transfers/window/TransferWindowModal'), 'TransferWindowModal');
export const FirstTrainingModal = lz(() => import('../views/squad/promises/FirstTrainingModal'), 'FirstTrainingModal');
export const AwardsModal = lz(() => import('../views/stats/awards/AwardsModal'), 'AwardsModal');
export const BriefingModal = lz(() => import('../views/office/BriefingModal'), 'BriefingModal');
export const BudgetModal = lz(() => import('../views/finance/budget/BudgetModal'), 'BudgetModal');
export const DevelopmentReveal = lz(() => import('../views/squad/DevelopmentReveal'), 'DevelopmentReveal');
export const RatingCeremony = lz(() => import('../views/squad/DevelopmentReveal'), 'RatingCeremony');
export const ChronicleModal = lz(() => import('../views/stats/ChronicleModal'), 'ChronicleModal');
export const CountryModal = lz(() => import('../components/country/CountryModal'), 'CountryModal');
export const ClubEditorModal = lz(() => import('../components/ClubEditorModal'), 'default');
// Suche in der Kopfleiste (shell/search/): Feld + Vorschau + „Alle Ergebnisse“, Index aus dem Spielstand.
// Spielergespräch von überall (shell/PlayerTalkHost.tsx)
export const PlayerTalkModal = lz(() => import('../views/squad/talk/PlayerTalkModal'), 'PlayerTalkModal');
export const SearchPanel = lz(() => import('./search/SearchPanel'), 'SearchPanel');
