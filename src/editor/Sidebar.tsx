// =============================================================================
// Seitenleiste des Editors (Umbau 12/2026, Mockup 2 „Seitenleiste“): Logo „Club Chronicles“
// (ein Bild), Datensatz mit Zustand, sieben Hauptmenüs (das des aktiven Bereichs ist
// aufgeklappt) und unten Speichern/Prüfen/Exportieren.
// Für Tests: Menükopf `.ed-nav-grp[data-secs~=<bereich>]`, Eintrag `.ed-nav-item[data-sec]`,
// Werkzeuge `.ed-tools` (Prüfen, Exportieren, `[data-act=save]`), `[data-state=dirty]`.
// =============================================================================
import Icon from '../components/Icon';
import { ContentLangPick } from './ContentLangPick';
import { groupOf, NAV_GROUPS, SECTIONS, type Sec } from './nav';

interface Props {
  sec: Sec;
  onPick: (s: Sec) => void;
  dsName: string;
  dsId: string;
  dirty: boolean;
  saved: 'ok' | 'pending' | 'fail';
  nErr: number | null;
  nWarn: number | null;
  onSave: () => void;
  onCheck: () => void;
  onExport: () => void;
}

/** Im Spiel geöffnet (Hauptmenü › Datensatz-Editor, `screens/EditorFrame.tsx`): Editor läuft in einem Rahmen. */
const EMBEDDED = typeof window !== 'undefined' && window.parent !== window;
const closeEditor = () => window.parent.postMessage({ type: 'club-chronicles-editor-close' }, window.location.origin);

export function Sidebar({ sec, onPick, dsName, dsId, dirty, saved, nErr, nWarn, onSave, onCheck, onExport }: Props) {
  const open = groupOf(sec);
  return (
    <aside className="ed-sidebar">
      {EMBEDDED && <button type="button" className="ed-back" data-act="editor-close" title="Editor schließen – die Arbeitskopie bleibt gesichert" onClick={closeEditor}><Icon name="navPrev" size={15} /> Zurück zum Spiel</button>}
      <div className="ed-brand">
        <img className="ed-brand-img" src="assets/start/club-chronicles-logo.webp" alt="Club Chronicles" draggable={false} />
        <span className="ed-brand-name" translate="no">Club Chronicles</span>
        <span className="ed-brand-tool">Datensatz-Editor</span>
      </div>
      <button type="button" className="ed-dsbox" data-act="datasets" title="Datensätze: laden, speichern, exportieren" onClick={() => onPick('home')}>
        <span className="ed-dsbox-l">Datensatz</span>
        <span className="ed-dsbox-n">{dsName}</span>
        <span className="ed-dsbox-s">
          {dirty
            ? <span className="ed-state dirty" data-state="dirty" title="Die Arbeitskopie ist gesichert, aber noch nicht in der Bibliothek gespeichert.">Ungespeicherte Änderungen</span>
            : <span className="ed-state ok">Gespeichert</span>}
          <span className="ed-dsbox-id">{dsId}</span>
        </span>
      </button>
      <ContentLangPick />
      <nav className="ed-nav">
        {NAV_GROUPS.map((g) => {
          const items = SECTIONS.filter((s) => s.group === g);
          const on = g === open;
          return (
            <div key={g} className={`ed-nav-group ${on ? 'open' : ''}`}>
              <button type="button" className="ed-nav-grp" data-secs={items.map((s) => s.key).join(' ')} aria-expanded={on}
                onClick={() => { if (!on) onPick(items[0].key); }}>
                <span>{g}</span><Icon name={on ? 'navDown' : 'navNext'} size={13} />
              </button>
              <div className="ed-nav-items">
                {items.map((s) => (
                  <button type="button" key={s.key} className={`ed-nav-item ${sec === s.key ? 'on' : ''}`} onClick={() => onPick(s.key)} data-sec={s.key} tabIndex={on ? 0 : -1}>
                    <span>{s.label}</span>
                    {s.key === 'check' && nErr != null && <span className={`ed-badge ${nErr ? 'bad' : 'good'}`}>{nErr || 'OK'}</span>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="ed-tools">
        <button type="button" className="ed-save" data-act="save" title="In die Bibliothek speichern (Strg+S)" onClick={onSave}><Icon name="save" size={18} /> Speichern</button>
        <div className="ed-tools-row">
          <button type="button" className="ed-tool" data-act="check" onClick={onCheck}><Icon name="check" size={15} /> Prüfen</button>
          <button type="button" className="ed-tool" data-act="export" onClick={onExport}><Icon name="download" size={15} /> Exportieren</button>
        </div>
        <div className="ed-tools-st">
          <span className={`ed-dot ${saved}`} />
          {saved === 'ok' ? 'Arbeitskopie gesichert' : saved === 'pending' ? 'Sichert …' : 'Sichern nicht möglich'}
          {nErr != null && <span className="ed-tools-chk">{nErr} Fehler · {nWarn ?? 0} Hinweise</span>}
        </div>
      </div>
    </aside>
  );
}
