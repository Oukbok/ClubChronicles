import { useEffect, useState } from 'react';
import { AppSettings, DEFAULT_SETTINGS } from '../engine/save';
import Icon from '../components/Icon';
import { getLang, resolveLang, setLanguage } from '../i18n';
import { SETTINGS_TABS, SettingsTab, SettingsTabBody } from './settings/settingsTabs';

// -----------------------------------------------------------------------------
// EINSTELLUNGEN – Papierfenster mit Reitern (Wunsch Pascal 12/2026, Look wie
// Briefing und Vorschau „Nächstes Spiel“). Startbildschirm und im Spiel dasselbe
// Fenster; feste Größe, der Reiterinhalt scrollt intern. CSS 31-settings.css.
// -----------------------------------------------------------------------------

/** Zuletzt geöffneter Reiter (nur im Speicher, wie useSubTab). */
let lastTab: SettingsTab = 'spiel';

/** Standardwerte – Markierungen (…V, lastMatchMode) bleiben unberührt. */
function defaultsFor(s: AppSettings): AppSettings {
  return {
    ...s, ...DEFAULT_SETTINGS,
    desk: undefined, fontLift: false, prematchScreen: true, oppReportFirst: true, transferWindowShow: true, matchReport: 'immer', pressConf: 'occasional',
    awardsShow: 'an', indoorShow: 'an', indoorSpeed: 'normal', indoorScoring: 'schnitt', ratingStepwise: false,
    drawShowV: s.drawShowV, soundV: s.soundV, speedV: s.speedV, lastMatchMode: s.lastMatchMode,
  };
}

export function SettingsScreen({ settings, onBack, onSave, inGame }: {
  settings: AppSettings; onBack: () => void; onSave: (s: AppSettings) => void;
  /** Im Spiel geöffnet: Werte je Manager (Interviews) gelten für den Spielstand. */
  inGame?: boolean;
}) {
  const [s, setS] = useState<AppSettings>(settings);
  const [tab, setTabRaw] = useState<SettingsTab>(lastTab);
  const setTab = (t: SettingsTab) => { lastTab = t; setTabRaw(t); };
  const set = (patch: Partial<AppSettings>) => setS((cur) => ({ ...cur, ...patch }));
  const dirty = JSON.stringify(s) !== JSON.stringify(settings);
  // Auch die Sprache wechselt erst mit „Speichern“ (Wunsch Pascal 13.12.2026).
  const save = () => {
    const lang = resolveLang(s.language);
    onSave(s); onBack();
    if (lang !== getLang()) void setLanguage(lang);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onBack(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  const tabs = (
    <nav className="stw-tabs" role="tablist">
      {SETTINGS_TABS.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`stw-tab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
          {t.label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="stw" role="dialog" aria-label="Einstellungen" onClick={(e) => e.stopPropagation()}>
      <header className="stw-head">
        <h2 className="stw-title">Einstellungen</h2>
        <button type="button" className="stw-close" onClick={onBack} aria-label="Schließen" title="Esc"><Icon name="close" size={22} /></button>
      </header>
      <div className="stw-body">
        {tabs}
        <div className="stw-page sb-out" key={tab}>
          <SettingsTabBody tab={tab} s={s} set={set} inGame={inGame} />
        </div>
      </div>
      <footer className="stw-foot">
        <button type="button" className="b3" onClick={() => setS(defaultsFor(s))}>Standardwerte</button>
        <span className="stw-dirty">{dirty ? 'Ungespeicherte Änderungen' : ''}</span>
        <button type="button" className="b3 b3-l" onClick={onBack}>Abbrechen</button>
        <button type="button" className="b3 b3-l b3-primary" onClick={save} disabled={!dirty}>Speichern</button>
      </footer>
    </div>
  );
}
