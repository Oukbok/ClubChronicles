// =============================================================================
// SAISON-BRIEFING
//   1) Auftakt-Animation (briefing/SeasonIntro.tsx), überspringbar
//   2) Papierfenster wie der Spielbericht (Variante 6 „Seitenreiter“, Wunsch Pascal
//      6.12.2026): links dunkelblaue Leiste mit Wappen, Saison und senkrechten Reitern
//      Überblick · Aufgaben & Tipps · Fußball · Gesellschaft · Damals & heute · Neu im Spiel;
//      ohne Schlagzeile der Saison (Wunsch Pascal). CSS 28-briefing-window.css (.bfw).
// Öffnet automatisch zu Spielbeginn und am Saisonwechsel (GameShell, Einstellungen
// „Saison-Briefing automatisch anzeigen“ + „Auftakt-Animation zeigen“) sowie aus
// dem Archiv Zentrale › Briefing (dort ohne Animation).
// Inhalt: game/seasonBriefing.ts, Aufgaben game/seasonTasks.ts, Tipps data/briefings/eraTips.ts.
// =============================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import Icon from '../../components/Icon';
import { eraFor } from '../../data/briefings/eraTips';
import { localEraTips } from '../../game/seasonBriefing';
import type { SeasonBriefing } from '../../game/seasonBriefing';
import { seasonTasks } from '../../game/seasonTasks';
import type { Game } from '../../game/state';
import type { Screen } from '../../shell/navigation';
import { formatMoneyShort } from '../../engine/economy';
import { ChangesTab, DiffTab, HighlightRows, ItemGrid } from './briefing/BriefingParts';
import { SeasonIntro } from './briefing/SeasonIntro';
import { EraRows, TaskList, TasksTab, screenOfWhere, taskSummary } from './briefing/TasksPanel';

import { decSep } from '../../i18n';
export type BriefingTab = 'overview' | 'tasks' | 'football' | 'society' | 'diff' | 'ingame';

export function briefingTabs(b: SeasonBriefing, taskCount?: number): { key: BriefingTab; label: string; icon: string; count?: number }[] {
  const diffCount = b.first ? b.differences.reduce((a, g) => a + g.items.length, 0) : b.ended.length + b.started.length + b.lastSeason.length;
  return [
    { key: 'overview', label: 'Überblick', icon: 'briefing' },
    { key: 'tasks', label: 'Aufgaben & Tipps', icon: 'tactics', count: taskCount },
    { key: 'football', label: 'Fußball', icon: 'matchball', count: b.football.length },
    { key: 'society', label: 'Gesellschaft', icon: 'politics', count: b.society.length },
    { key: 'diff', label: 'Damals & heute', icon: 'hourglass', count: diffCount },
    { key: 'ingame', label: 'Neu im Spiel', icon: 'unlock', count: b.inGame.length },
  ];
}

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
type Phase = 'intro' | 'outro' | 'content';

export function BriefingModal({ b, g, onClose, onGoto, initialTab = 'overview', auto = false, intro = false }: {
  b: SeasonBriefing;
  g?: Game;
  onClose: () => void;
  /** Direktsprung aus Aufgaben/Tipps (schließt das Fenster). */
  onGoto?: (s: Screen) => void;
  initialTab?: BriefingTab;
  /** Automatisch geöffnet (Spielbeginn/Saisonwechsel) statt aus dem Archiv. */
  auto?: boolean;
  /** Auftakt-Animation zeigen. */
  intro?: boolean;
}) {
  const [tab, setTab] = useState<BriefingTab>(initialTab);
  const [phase, setPhase] = useState<Phase>(intro && !reducedMotion() ? 'intro' : 'content');
  useEffect(() => { setTab(initialTab); }, [b.season, initialTab]);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const skip = useCallback(() => {
    if (phaseRef.current !== 'intro') return;
    setPhase('outro');
    setTimeout(() => setPhase('content'), 480);
  }, []);

  // Tasten im Capture-Modus abfangen, damit die Leertaste nicht die Zeit startet.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key;
      // Auftakt (Wunsch Pascal): bleibt stehen, bis „Los geht’s“ geklickt wird – Tasten nur abfangen.
      if (phaseRef.current !== 'content') {
        if (k === ' ' || k === 'Enter' || k === 'Escape') { e.preventDefault(); e.stopPropagation(); }
        return;
      }
      if (k === 'Escape') { e.stopPropagation(); onClose(); }
      else if (k === ' ') { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, skip]);

  const club = g?.clubs[g.managedClubId];
  const era = eraFor(b.startYear);
  const tips = useMemo(() => localEraTips(b.startYear), [b.startYear]);
  // Aufgaben nur für die laufende Saison (aus dem aktuellen Spielstand).
  const tasks = useMemo(() => (g && g.season === b.season ? seasonTasks(g, b.situation, b.inGame) : null), [g, b]);
  const navigate = onGoto ? (where: string) => { const s = screenOfWhere(where); if (s) { onClose(); onGoto(s); } } : undefined;

  const tabs = briefingTabs(b, tasks?.length);
  const idx = tabs.findIndex((t) => t.key === tab);
  const next = tabs.slice(idx + 1).find((t) => t.count == null || t.count > 0);

  const sit = b.situation;
  const facts: [string, string, string?, boolean?][] = sit ? [
    ['Saisonziel', sit.goal, sit.league, true],
    ['Kaderstärke', `Rang ${sit.rank} / ${sit.of}`, `Ø Stärke ${sit.avgOvr} · ${sit.squad} Spieler`],
    ['Vertrauen Vorstand', `${sit.confidence} / 100`, `Ø Alter ${String(sit.avgAge).replace('.', decSep())} Jahre${sit.foreigners ? ` · ${sit.foreigners} Ausländer` : ''}`],
    ['Transferbudget', formatMoneyShort(sit.transferBudget, b.startYear), `Kontostand ${formatMoneyShort(sit.balance, b.startYear)}`],
    ['Bester Spieler', sit.best ? sit.best.name : '–', sit.best ? `Stärke ${sit.best.ovr}` : undefined],
  ] : [];

  return (
    <div className={`si-root si-motif-${era.motif} ${phase === 'content' ? 'is-window' : ''}`} role="dialog" aria-label={`Saison-Briefing ${b.season}`}>
      {phase !== 'content' && <SeasonIntro b={b} club={club} era={era} leaving={phase === 'outro'} />}
      {phase === 'intro' && <div className="si-next"><button type="button" className="b3 b3-primary bf-continue" onClick={skip}>Los geht’s</button></div>}
      {phase !== 'intro' && (
        <div className={`bfw ${intro ? 'from-intro' : ''}`}>
          <aside className="bfw-side">
            <span className="bfw-crest">{club ? <ClubCrest club={club} size={56} /> : <Icon name="briefing" size={46} />}</span>
            <div className="bfw-season">{b.season}</div>
            <div className="bfw-club">{club ? club.name : 'Saison-Briefing'}</div>
            <nav className="bfw-tabs">
              {tabs.map((t) => (
                <button key={t.key} type="button" className={`bfw-tab ${tab === t.key ? 'on' : ''}`} onClick={() => setTab(t.key)}>
                  <span>{t.label}</span>{t.count != null && <em>{t.count}</em>}
                </button>
              ))}
            </nav>
            <div className="bfw-era"><b>Epoche</b>{era.label} · {era.from}{era.to < 2099 ? `–${era.to}` : ' und später'}</div>
          </aside>
          <div className="bfw-main">
            <header className="bfw-head">
              <span className="bfw-t">Saison-Briefing</span>
              <span className="bfw-c">{b.first ? 'Spielbeginn' : 'Saisonwechsel'}{club ? ` · ${club.name}` : ''}</span>
              <button type="button" className="bfw-close" onClick={onClose} aria-label="Schließen"><Icon name="close" size={17} /></button>
            </header>
            <div className={`bfw-body tab-${tab}`}>
              {tab === 'overview' && (
                <div className={`bfw-ov ${facts.length ? '' : 'no-facts'}`}>
                  {facts.length > 0 && (
                    <div className="bfw-facts">
                      {facts.map(([k, v, sub, goal]) => (
                        <div key={k} className={`bfw-fact ${goal ? 'goal' : ''}`}><small>{k}</small><b>{v}</b>{sub && <span>{sub}</span>}</div>
                      ))}
                    </div>
                  )}
                  <section className="bfw-box">
                    <h4 className="bfw-boxh">{b.first ? 'So anders ist der Fußball' : 'Das ist neu'} {b.season}</h4>
                    <div className="bfw-boxb sb-keep"><HighlightRows b={b} /></div>
                  </section>
                  <section className="bfw-box">
                    <h4 className="bfw-boxh">Deine Aufgaben{tasks?.length ? <span className="r">{taskSummary(tasks)}</span> : null}</h4>
                    <div className="bfw-boxb sb-keep">
                      {tasks && <TaskList tasks={tasks} onNavigate={navigate} />}
                      <EraRows era={era} tips={tips} onNavigate={navigate} />
                    </div>
                  </section>
                </div>
              )}
              {tab === 'tasks' && <TasksTab tasks={tasks} era={era} tips={tips} onNavigate={navigate} />}
              {tab === 'football' && <ItemGrid year={b.startYear} items={b.football} empty="Für diese Saison liegen noch keine Fußball-Texte vor." />}
              {tab === 'society' && <ItemGrid year={b.startYear} items={b.society} empty="Für diese Saison liegen noch keine Texte zur Gesellschaft vor." />}
              {tab === 'diff' && <DiffTab b={b} />}
              {tab === 'ingame' && <ChangesTab list={b.inGame} first={b.first} />}
            </div>
            <footer className="bfw-foot">
              <span className="bf-foot-hint">Die Zeit steht, solange dieses Fenster offen ist. Alle Briefings: Zentrale › Briefing.</span>
              {next && <button type="button" className="b3" onClick={() => setTab(next.key)}>{next.label}<Icon name="navNext" size={16} /></button>}
              <button type="button" className="b3 b3-primary bf-continue" onClick={onClose}>{auto ? (b.first ? 'Los geht’s' : 'Saison starten') : 'Schließen'}</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
