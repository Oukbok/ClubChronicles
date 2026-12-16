import Icon from '../../components/Icon';
import { Dataset } from '../../data/dataset/schema';
import { Issue } from '../validate';

// =============================================================================
// PRÜFEN & SPEICHERN (Seiten-Check Runde 3, Wahl Pascal 13.12.2026: Mockup 08/02 „drei Schritte“)
// Oben drei Schritte – Prüfen, Fehler beheben, Speichern –, der aktuelle Schritt Navy gefüllt.
// Darunter die Meldungen, je Eintrag zusammengefasst: Meldet die Prüfung denselben Verein mehrfach
// (z. B. 1. Liga und Weltdaten), steht er nur einmal da, mit der Zahl der Meldungen.
// =============================================================================

export interface IssueGroup { level: Issue['level']; first: Issue; items: Issue[] }

/** Meldungen je Eintrag (gleiche Stufe + gleiches Sprungziel, sonst gleicher Text); Fehler zuerst. */
export function groupIssues(issues: Issue[]): IssueGroup[] {
  const map = new Map<string, IssueGroup>();
  for (const i of issues) {
    const key = `${i.level}|${i.find ? `${i.cc ?? ''}|${i.find}|${i.year ?? ''}` : i.text}`;
    const g = map.get(key);
    if (g) g.items.push(i); else map.set(key, { level: i.level, first: i, items: [i] });
  }
  const list = [...map.values()];
  return [...list.filter((g) => g.level === 'error'), ...list.filter((g) => g.level === 'warn')];
}

export function CheckSection({ ds, issues, onCheck, onExport, onStore, onJump }: {
  ds: Dataset; issues: Issue[] | null; onCheck: () => void; onExport: () => void; onStore: () => void; onJump: (i: Issue) => void;
}) {
  const groups = issues ? groupIssues(issues) : [];
  const errs = groups.filter((g) => g.level === 'error');
  const warns = groups.filter((g) => g.level === 'warn');
  const checked = issues != null;
  const step = !checked ? 1 : errs.length ? 2 : 3;
  const cnt = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return (
    <div className="ed-section ed-check">
      <div className="ed-steps">
        <div className={`ed-step ${step === 1 ? 'on' : ''}`}>
          <span className="ed-step-n">1</span>
          <b>Prüfen</b>
          <p>{checked ? `Geprüft – ${cnt(errs.length, 'Fehler', 'Fehler')}, ${cnt(warns.length, 'Hinweis', 'Hinweise')}.` : 'Sucht Fehler, die das Spiel ablehnen würden, und Hinweise zum Ansehen.'}</p>
          <button type="button" className="ed-btn" data-act="check-run" onClick={onCheck}><Icon name="whistle" /> {checked ? 'Neu prüfen' : 'Jetzt prüfen'}</button>
        </div>
        <div className={`ed-step ${step === 2 ? 'on' : ''} ${checked && !errs.length ? 'done' : ''}`}>
          <span className="ed-step-n">2</span>
          <b>Fehler beheben</b>
          <p>{!checked ? 'Erst prüfen.' : errs.length ? `${errs[0].first.text} Hinweise darfst du stehen lassen.` : 'Keine Fehler. Hinweise darfst du stehen lassen.'}</p>
          <button type="button" className="ed-btn" disabled={!errs.length} onClick={() => errs[0] && onJump(errs[0].first)}>Zum Fehler</button>
        </div>
        <div className={`ed-step ${step === 3 ? 'on' : ''} ${step < 3 ? 'dim' : ''}`}>
          <span className="ed-step-n">3</span>
          <b>Speichern</b>
          <p>Legt den Datensatz in die Bibliothek, die auch das Spiel benutzt. Danach unter <b>Datensätze</b> „Im Spiel verwenden“.</p>
          <span className="ed-step-btns">
            <button type="button" className="ed-btn on" data-act="check-save" onClick={onStore}><Icon name="save" /> Speichern</button>
            <button type="button" className="ed-btn" onClick={onExport}><Icon name="save" /> Exportieren</button>
          </span>
        </div>
      </div>

      <div className="ed-box ed-check-box">
        <div className="ed-box-h"><span className="ed-box-t">Meldungen</span>
          {checked && <span className="ed-box-r">{cnt(groups.length, 'Eintrag', 'Einträge')} · {cnt(issues.length, 'Meldung', 'Meldungen')}</span>}
        </div>
        <div className="ed-box-b">
          {!checked && <div className="ed-hint">Noch nicht geprüft.</div>}
          {checked && groups.length === 0 && <div className="ed-ok">Keine Fehler, keine Hinweise. Der Datensatz ist bereit.</div>}
          {groups.length > 0 && (
            <div className="ed-issues">
              <div className="ed-issue-head"><span>Art</span><span>Bereich</span><span>Meldung</span><span /></div>
              {groups.map((g, k) => {
                const areas = [...new Set(g.items.map((i) => i.area))];
                const more = g.items.slice(1).map((i) => i.text).filter((t) => t !== g.first.text);
                return (
                  <button key={k} type="button" className={`ed-issue ${g.level}`} data-act="issue-jump" title="Zum Eintrag springen" onClick={() => onJump(g.first)}>
                    <span className="ed-issue-lvl">{g.level === 'error' ? 'Fehler' : 'Hinweis'}</span>
                    <span className="ed-issue-area">{areas.join(', ')}</span>
                    <span className="ed-issue-txt"><b>{g.first.text}</b>
                      {g.items.length > 1 && <small>{g.items.length} Meldungen{more.length ? ` · ${[...new Set(more)].join(' · ')}` : ''}</small>}
                    </span>
                    <span className="ed-issue-go">Zeigen</span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="ed-hint mt8">Fehler verhindern das Speichern, Hinweise nicht. <b>Exportieren</b> lädt <code>{ds.meta.id}.chronicle</code> herunter (alle Daten und Bilder). Spielstände mit derselben Datensatz-ID übernehmen Regel- und Tabellenänderungen beim nächsten Laden – für Experimente „Speichern unter …“ mit neuer ID.</p>
        </div>
      </div>
    </div>
  );
}
