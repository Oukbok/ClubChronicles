// =============================================================================
// VERHANDLUNGSTISCH — die Punkte auf dem Tisch als Zeilen:
//   Punkt | Forderung des Gegenübers | dein Angebot | Stand | wie wichtig | fest
// „Stand“ zeigt je Punkt, ob ihr einig seid, ob noch etwas offen ist oder ob eine
// Seite den Punkt zur Bedingung gemacht hat. Ein Klick auf die Forderung übernimmt
// sie für diesen Punkt. Feste Zeilenhöhen, die Liste scrollt intern; unten ein
// fester Hinweisstreifen (Erklärung des Punkts unter dem Zeiger bzw. im Fokus).
// „Vertragspunkt hinzufügen“ (Wunsch Pascal 19.12.2026): Punkte mit `optional` liegen erst auf
// dem Tisch, wenn eine Seite sie verlangt oder du sie über den Knopf unter der Tabelle dazunimmst.
// Selbst hinzugefügte Punkte sind lila markiert und lassen sich mit × wieder entfernen.
// =============================================================================
import { type ReactNode, useState } from 'react';
import type { InfoKey } from '../../data/infoTexts';
import { InfoTip } from '../../ui/InfoTip';
import { Dots, LockButton, StatusPill, type TermStatus } from './NegParts';

export interface TermRow {
  key: string;
  label: ReactNode;
  info?: InfoKey;
  /** Forderung des Gegenübers für diesen Punkt. */
  ask: ReactNode;
  /** Forderung für diesen Punkt übernehmen (Klick auf die Forderung). */
  onAdopt?: () => void;
  /** Zweites Gegenüber am selben Tisch (Abwerbeangebot: bisheriger Partner und Herausforderer). */
  ask2?: ReactNode;
  onAdopt2?: () => void;
  /** Bedienelement für dein Angebot. */
  control: ReactNode;
  status: TermStatus;
  statusTitle?: string;
  /** Wichtigkeit für das Gegenüber 0–3. */
  weight?: number;
  known?: boolean;
  lockable?: boolean;
  locked?: boolean;
  onLock?: () => void;
  /** Erklärung im Hinweisstreifen. */
  hint?: ReactNode;
  tall?: boolean;
  /** Vom Gegenüber in der letzten Runde geändert bzw. verlangt. */
  changed?: boolean;
  /** Punkt, der nicht immer auf dem Tisch liegt (erst über „Vertragspunkt hinzufügen“). */
  optional?: OptionalPoint;
}

export interface OptionalPoint {
  /** Spalte in der Auswahl, z. B. „Prämien“. */
  group: string;
  /** Kurze Erklärung in der Auswahl. */
  desc: string;
  /** Das Gegenüber verlangt bzw. bietet den Punkt – er bleibt auf dem Tisch. */
  asked: boolean;
  /** Dein Angebot enthält den Punkt (Wert ungleich „keine“). */
  used: boolean;
  /** Punkt wieder auf „keine“ setzen (beim Entfernen). */
  onRemove: () => void;
  /** Sinnvollen Startwert setzen (beim Hinzufügen); fehlt er, bleibt der Wert, wie er ist. */
  onAdd?: () => void;
}

export function TermsTable({ rows, disabled, askHead = 'Forderung', ask2Head, mineHead = 'Dein Angebot', defaultHint, roomy = true, extra }: {
  rows: TermRow[]; disabled?: boolean; askHead?: string; mineHead?: string; defaultHint?: ReactNode;
  /** Kopf der zweiten Angebotsspalte; gesetzt = zwei Gegenüber am Tisch. */
  ask2Head?: string;
  /** Hohe Zeilen (Standard seit 19.12.2026, Wunsch Pascal: überall wie am Sponsortisch). */
  roomy?: boolean;
  /** Fester Streifen zwischen Liste und Hinweis (z. B. die Aufschlüsselung des Paketwerts). */
  extra?: ReactNode;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const onTable = (r: TermRow) => !r.optional || r.optional.asked || r.optional.used || added.includes(r.key);
  const shown = rows.filter(onTable);
  const spare = rows.filter((r) => !onTable(r));
  const groups = [...new Set(spare.map((r) => r.optional!.group))];
  const cur = rows.find((r) => r.key === (picking ? pick : hover));
  const remove = (r: TermRow) => { r.optional?.onRemove(); setAdded((a) => a.filter((k) => k !== r.key)); };
  const addKey = (k: string) => { rows.find((r) => r.key === k)?.optional?.onAdd?.(); setAdded((a) => [...a, k]); setHover(k); };
  const addPick = () => { if (pick) addKey(pick); setPicking(false); setPick(null); };
  return (
    <div className={`vt-table${disabled ? ' off' : ''}${roomy ? ' roomy' : ''}${extra ? ' with-extra' : ''}${ask2Head ? ' two' : ''}`}>
      <div className="vt-thead">
        <span>Punkt</span><span>{askHead}</span>{ask2Head && <span>{ask2Head}</span>}<span>{mineHead}</span><span className="c">Stand</span><span className="c">Wichtig</span><span className="c" title="Nicht verhandelbar">Fest</span>
      </div>
      <div className="vt-rows">
        {shown.map((r) => (
          <div key={r.key} className={`vt-row${hover === r.key ? ' hl' : ''}${r.tall ? ' tall' : ''}${r.changed ? ' changed' : ''}${r.locked ? ' locked' : ''}${r.optional && !r.optional.asked ? ' added' : ''}`} data-key={r.key}
            onMouseEnter={() => setHover(r.key)} onFocusCapture={() => setHover(r.key)}>
            <span className="vt-lab">{r.label}{r.info && <InfoTip k={r.info} />}</span>
            {r.onAdopt && !disabled
              ? <button type="button" className="vt-ask adopt" onClick={r.onAdopt} title="Forderung für diesen Punkt übernehmen">{r.ask}</button>
              : <span className="vt-ask">{r.ask}</span>}
            {ask2Head && (r.onAdopt2 && !disabled
              ? <button type="button" className="vt-ask adopt" onClick={r.onAdopt2} title="Angebot für diesen Punkt übernehmen">{r.ask2}</button>
              : <span className="vt-ask">{r.ask2 ?? '–'}</span>)}
            <span className="vt-ctl">{r.control}</span>
            <span className="vt-st"><StatusPill status={r.status} title={r.statusTitle} /></span>
            <span className="vt-w">{r.weight != null && <Dots n={r.weight} known={r.known ?? true} />}</span>
            <span className="vt-lk">{r.optional && !r.optional.asked
              ? <button type="button" className="vt-rmbtn" onClick={() => remove(r)} disabled={disabled} aria-label={`${typeof r.label === 'string' ? r.label : 'Punkt'} entfernen`}>×</button>
              : r.lockable && r.onLock && <LockButton locked={!!r.locked} onToggle={r.onLock} disabled={disabled} />}</span>
          </div>
        ))}
        {rows.some((r) => r.optional) && !picking && (
          <div className="vt-addrow">
            <button type="button" className="b3 b3-xl vt-addbtn" onClick={() => { setPicking(true); setPick(null); }} disabled={disabled || !spare.length}>
              <span className="vt-addplus" aria-hidden="true">+</span><span>Vertragspunkt hinzufügen</span>
            </button>
            <span className="vt-addnote">{spare.length ? 'Weitere Prämien, Optionen oder Klauseln' : 'Alle möglichen Punkte liegen auf dem Tisch'}</span>
          </div>
        )}
        {picking && (
          <div className="vt-addpanel" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setPicking(false); } }}>
            <div className="vt-addhead"><b>Vertragspunkt hinzufügen</b><span>Punkte rechts: wie wichtig es deinem Gegenüber ist</span></div>
            <div className="vt-addcols" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(3, groups.length))}, minmax(0, 1fr))` }}>
              {groups.map((gname) => (
                <div key={gname} className="vt-addcol">
                  <h5>{gname}</h5>
                  {spare.filter((r) => r.optional!.group === gname).map((r) => (
                    <button key={r.key} type="button" className={`vt-additem${pick === r.key ? ' on' : ''}`} onClick={() => setPick(r.key)} onDoubleClick={() => { addKey(r.key); setPick(null); setPicking(false); }}
                      aria-pressed={pick === r.key}>
                      <b>{r.label}</b>
                      {r.weight != null && <Dots n={r.weight} known={r.known ?? true} />}
                      <small>{r.optional!.desc}</small>
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="vt-addfoot">
              <button type="button" className="b3 b3-xl" onClick={() => { setPicking(false); setPick(null); }}>Abbrechen</button>
              <button type="button" className="b3 b3-xl b3-primary" onClick={addPick} disabled={!pick}>Hinzufügen</button>
            </div>
          </div>
        )}
      </div>
      {extra && <div className="vt-extra">{extra}</div>}
      <div className="vt-hint" aria-live="polite">{cur?.hint ?? defaultHint ?? ''}</div>
    </div>
  );
}
