// Alle Fenster über der Spiel-Shell, in fester DOM-Reihenfolge (= Stapelung):
// Menü-Fenster (Chronik, Einstellungen, Speichern/Laden, Editor), Kalender-Overlay,
// dann die Fensterkette aus shell/usePopupQueue.ts. Große Fenster werden nachgeladen.
import type { AppSettings } from '../engine/save';
import { completeOwnMatch, OwnMatchInfo } from '../game/ownMatch';
import { compCup } from '../game/cupDraw';
import type { Game } from '../game/state';
import { SaveLoadModal, SettingsModal } from '../views/modals/SaveLoadModal';
import { CalendarOverlay } from './CalendarOverlay';
import { PlanResultModal } from '../views/office/calendar/PlanResultModal';
import { KitLaunchModal } from '../views/club/kits/KitLaunchModal';
import { SponsorEventModal } from '../views/finance/sponsor/SponsorEventModal';
import { SkillPointModal } from '../views/private/SkillPointModal';
import { LazyWin } from './LazyFallback';
import * as P from './lazyParts';
import type { Screen } from './navigation';
import { ChainFlags, markShownRead, PopupQueue } from './usePopupQueue';
import type { ContractOpenReq } from '../screens/contract/contractOpen';
import type { PressConference } from '../game/pressConf';
import { markReport } from '../game/oppReport';

export interface MenuWindows {
  chronicleOpen: boolean; closeChronicle: () => void;
  showSettings: boolean; closeSettings: () => void;
  saveLoadMode: 'save' | 'load' | null; closeSaveLoad: () => void;
  clubEditorOpen: boolean; closeClubEditor: () => void;
  currentSlot: string | null;
  doSave: (slot?: string, name?: string) => void;
  onLoad: (slot: string) => unknown;
  /** Verhandlungstisch (screens/contract/), liegt über allem. */
  contractReq: (ContractOpenReq & { n: number }) | null;
  closeContract: () => void;
}

export function PopupLayer({ g, settings, onSettings, rerender, q, f, due, calLive, setRunning, quickSim, startText, finishText, setScreen, w, canContinue }: {
  g: Game; settings: AppSettings; onSettings: (s: AppSettings) => void; rerender: () => void;
  q: PopupQueue; f: ChainFlags & { showOppReport?: boolean; pcConf?: PressConference | null; closePc?: () => void }; due: OwnMatchInfo | null; calLive: boolean; setRunning: (r: boolean) => void;
  quickSim: () => void; startText: () => void; finishText: () => void; setScreen: (s: Screen) => void; w: MenuWindows;
  /** Weiter-Knopf im Spielbericht: nur wenn die Kopfleiste „Weiter“ zeigt (keine offene Entscheidung, Saison läuft). */
  canContinue?: boolean;
}) {
  const myClub = g.clubs[g.managedClubId];
  const draw = q.drawQueue[0];
  return (
    <>
      {w.chronicleOpen && <LazyWin><P.ChronicleModal g={g} onClose={w.closeChronicle} /></LazyWin>}
      <CalendarOverlay g={g} show={calLive} speedMs={g.calendar.speedMs} delayMs={150} onPause={() => setRunning(false)} />
      {w.showSettings && <SettingsModal g={g} settings={settings} onClose={w.closeSettings} onSave={onSettings} />}
      {w.saveLoadMode && (
        <SaveLoadModal mode={w.saveLoadMode} currentSlot={w.currentSlot} onClose={w.closeSaveLoad}
          onSave={(slot, name) => { w.doSave(slot, name); w.closeSaveLoad(); }}
          onLoad={async (slot) => { await w.onLoad(slot); w.closeSaveLoad(); }} />
      )}
      {w.clubEditorOpen && (
        <LazyWin>
          <P.ClubEditorModal club={myClub} clubs={Object.values(g.clubs)} onClose={w.closeClubEditor}
            onSaved={(clubId, patch) => { if (clubId === g.managedClubId) Object.assign(myClub, patch); rerender(); w.doSave(); }} />
        </LazyWin>
      )}

      {/* Pressekonferenz (game/pressConf/): vor der Vorschau bzw. nach dem Spielbericht. */}
      {f.pcConf && (
        <LazyWin><P.PressConfScreen key={f.pcConf.id} g={g} c={f.pcConf} onClose={() => { f.closePc?.(); rerender(); }} /></LazyWin>
      )}

      {/* Gegnerbericht vor dem Spiel: danach zur Aufstellung (gelesen) bzw. zur Vorschau (übersprungen). */}
      {f.showOppReport && due && (
        <LazyWin>
          <P.OppReportWindow g={g} info={due}
            onLineup={() => { markReport(g, due.matchId, true); q.setPrematchClosed(due.matchId); setScreen('lineup'); rerender(); }}
            onSkip={() => { markReport(g, due.matchId, false); rerender(); }} />
        </LazyWin>
      )}

      {f.showPrematch && due && (
        <LazyWin>
          <P.PrematchScreen g={g} info={due} settings={settings} onSettings={onSettings}
            onStart={(mode) => { q.setPrematchClosed(due.matchId); if (mode === 'sim') quickSim(); else startText(); }}
            onLineup={() => { q.setPrematchClosed(due.matchId); setScreen('lineup'); }}
            onClose={() => q.setPrematchClosed(due.matchId)} />
        </LazyWin>
      )}

      {q.textMatch && (
        <LazyWin>
          <P.MatchScreen g={g} sim={q.textMatch.sim} info={q.textMatch.info} settings={settings} onSettings={onSettings}
            onComplete={(lines) => completeOwnMatch(g, q.textMatch!.info, q.textMatch!.sim, true, lines)}
            onFinish={finishText} />
        </LazyWin>
      )}

      {/* Ziehungs-Show: erst wenn Spielbericht/Textmodus/Zeremonie/Briefing zu sind. */}
      {draw && f.drawOn && (() => {
        const rec = compCup(g, draw.comp)?.rounds[draw.roundIndex]?.draw;
        if (!rec) { setTimeout(() => q.setDrawQueue((x) => x.slice(1)), 0); return null; }
        return (
          <LazyWin>
            <P.DrawShow key={draw.n} g={g} rec={rec} replay={draw.replay} settings={settings} onSettings={onSettings}
              onClose={() => { if (!draw.replay) markShownRead(g, `Auslosung ${rec.roundName}`); q.setDrawQueue((x) => x.slice(1)); rerender(); }} />
          </LazyWin>
        );
      })()}

      {/* Bilanz des Trainingslagers: nach Spielbericht/Zeremonie/Briefing/Auslosung. */}
      {f.campOn && q.campQueue[0] && (
        <LazyWin><P.CampRecap key={q.campQueue[0]} g={g} bookingId={q.campQueue[0]} onClose={() => { q.setCampQueue((x) => x.slice(1)); rerender(); }} /></LazyWin>
      )}

      {/* Hallenturnier als Show: nach Spielbericht/Zeremonie/Briefing/Auslosung/Trainingslager. */}
      {f.indoorShowOn && q.indoorDue && (
        <LazyWin><P.IndoorShow key={q.indoorDue.id} g={g} t={q.indoorDue} settings={settings} onSettings={onSettings} onClose={rerender} /></LazyWin>
      )}

      {/* Top-Transfers + Transferbilanz nach dem Fensterschluss: nach allen anderen Pausen-Fenstern. */}
      {f.twOn && q.twKey && (
        <LazyWin>
          <P.TransferWindowModal key={q.twKey} g={g} initialKey={q.twKey} auto settings={settings} onSettings={onSettings}
            onClose={() => { q.setTwKey(null); rerender(); }} />
        </LazyWin>
      )}
      {f.promisesOn && <LazyWin><P.FirstTrainingModal g={g} onClose={rerender} /></LazyWin>}
      {/* Kristallstern, danach Die Besten der Saison. */}
      {f.galaOn && q.galaDue && <LazyWin><P.GalaShow g={g} y={q.galaDue} onClose={q.closeGala} /></LazyWin>}
      {f.awardsOn && q.awardsDue && (
        <LazyWin><P.AwardsModal g={g} s={q.awardsDue} onClose={q.closeAwards} onArchive={() => { q.closeAwards(); setScreen('auszeichnungen'); }} /></LazyWin>
      )}
      {f.planOn && q.planDue && <PlanResultModal key={q.planDue.id} g={g} r={q.planDue} onClose={q.closePlan} />}
      {f.kitOn && q.kitDue && <KitLaunchModal key={q.kitDue.season} g={g} rec={q.kitDue} onClose={q.closeKits} />}
      {f.skillsOn && q.skillNews && <SkillPointModal g={g} news={q.skillNews} onClose={q.closeSkills} />}
      {f.sponsorOn && q.sponsorDue && <SponsorEventModal key={q.sponsorDue.id} g={g} id={q.sponsorDue.id} onClose={q.closeSponsor} onChange={rerender} />}

      {q.liveMatchId && <LazyWin><P.MatchModal g={g} matchId={q.liveMatchId} onClose={() => { q.setLiveMatchId(null); rerender(); }}
        onContinue={canContinue ? () => setRunning(true) : undefined} /></LazyWin>}

      {q.devReveal && <LazyWin><P.DevelopmentReveal g={g} reveals={q.devReveal} onClose={() => { q.setDevReveal(null); rerender(); }} /></LazyWin>}

      {q.pendingBriefing && (
        <LazyWin>
          <P.BriefingModal b={q.pendingBriefing} g={g} auto intro={settings.briefingIntro !== false} onClose={q.closeBriefing} onGoto={setScreen} />
        </LazyWin>
      )}

      {q.budgetDue && !q.textMatch && !q.liveMatchId && <LazyWin><P.BudgetModal g={g} auto onClose={rerender} /></LazyWin>}

      {q.ratingCeremony && (settings.ratingShow ?? 'an') !== 'aus' && (
        <LazyWin>
          <P.RatingShow g={g} results={q.ratingCeremony.results} anlass={q.ratingCeremony.anlass} settings={settings} onSettings={onSettings}
            onClose={() => { markShownRead(g, `${q.ratingCeremony!.anlass}: `, 'Aufwertungen'); q.setRatingCeremony(null); rerender(); }} />
        </LazyWin>
      )}
      {q.ratingCeremony && settings.ratingShow === 'aus' && (
        <LazyWin>
          <P.RatingCeremony results={q.ratingCeremony.results} type={q.ratingCeremony.type} anlass={q.ratingCeremony.anlass}
            onClose={() => { q.setRatingCeremony(null); rerender(); }} />
        </LazyWin>
      )}

      {/* Verhandlungstisch: aus Profil/Rechtsklick/Nachrichten/Transferverhandlung geöffnet, über allen Fenstern. */}
      {w.contractReq && (
        <LazyWin><P.ContractScreen key={w.contractReq.n} g={g} req={w.contractReq} onClose={w.closeContract} onChange={rerender} /></LazyWin>
      )}
    </>
  );
}
