// =============================================================================
// Ergebnis-Fenster im Look „Foto-Glas“ (Wahl Pascal 19.12.2026, Mockup 03): das Foto füllt das
// ganze Fenster, links Titel, Urteil, Text und Kennzahl-Kacheln direkt auf dem Bild, rechts die
// Spieler-Reaktionen auf einer Glasfläche. Genutzt von PlanResultModal (Teambuilding, Fanclubbesuche,
// Sommertournee, Weihnachtsfeier) und vom Ergebnis der Mannschaftsversammlung (MeetingModal).
// CSS: styles/28-result-stage.css (`.rs-*`). Feste Größe, die Glasfläche scrollt innen.
// =============================================================================
import type { ReactNode } from 'react';

export type RsTone = 'pos' | 'neg' | '';
export interface RsRow { key: string; face: ReactNode; name: string; sub: string; note?: string; delta?: ReactNode; tone?: RsTone }

/** Ton einer Kennzahl aus dem Text: „+6“ grün, „−3“ rot, „55 → 60“ nach Richtung; sonst neutral. */
export function kpiTone(v: ReactNode): RsTone {
  if (typeof v !== 'string') return '';
  const s = v.trim();
  const arrow = s.match(/^(-?[\d.,]+)\s*→\s*(-?[\d.,]+)/);
  if (arrow) { const a = parseFloat(arrow[1].replace(',', '.')), b = parseFloat(arrow[2].replace(',', '.')); return b > a ? 'pos' : b < a ? 'neg' : ''; }
  if (/^\+\s*\d/.test(s)) return 'pos';
  if (/^[−-]\s*\d/.test(s)) return 'neg';
  return '';
}
/** Lange Texte (z. B. „ausgefallen (Frische +3)“) in normaler Schrift statt als große Zahl. */
const isWord = (v: ReactNode) => typeof v === 'string' && v.length > 9 && !/^[+−-]?\d/.test(v.trim());

export function ResultStage({ photo, sub, title, grade, tone, text, kpis, listTitle, rows, children, foot, footSub, onClose, className = '' }: {
  photo: string | null; sub: string; title: string; grade?: string; tone?: RsTone; text: ReactNode;
  kpis: [string, ReactNode][]; listTitle: string; rows: RsRow[]; children?: ReactNode;
  foot: ReactNode; footSub?: ReactNode; onClose: () => void; className?: string;
}) {
  return (
    <div className={`modal modal-xl cpl-modal rs-modal ${className}`} role="dialog" aria-label={title}>
      <div className="rs-photo" style={photo ? { backgroundImage: `url('${photo}')` } : undefined} aria-hidden />
      <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
      <div className="rs-body">
        <section className="rs-left">
          <div className="rs-sub">{sub}</div>
          <h2>{title}</h2>
          {grade && <span className={`rs-grade ${tone ?? ''}`}>{grade}</span>}
          <p className="rs-text">{text}</p>
          {kpis.length > 0 && (
            <div className="rs-kpis">
              {kpis.map(([k, v]) => (
                <div key={k} className="rs-kpi"><i>{k}</i><b className={`${kpiTone(v)} ${isWord(v) ? 'word' : ''}`}>{v}</b></div>
              ))}
            </div>
          )}
        </section>
        <section className="rs-glass">
          <h4 className="rs-h">{listTitle}</h4>
          <div className="rs-list">
            {rows.map((r) => (
              <div key={r.key} className="rs-row">
                <span className="rs-face">{r.face}</span>
                <div><b>{r.name}</b><span>{r.sub}{r.note ? ` · ${r.note}` : ''}</span></div>
                {r.delta != null && <em className={r.tone ?? ''}>{r.delta}</em>}
              </div>
            ))}
          </div>
          {children}
        </section>
      </div>
      <div className="mx-foot cpl-foot rs-foot">
        <span className="cpl-sum"><b>{foot}</b>{footSub && <i>{footSub}</i>}</span>
        <button className="b3 b3-primary b3-l rs-done" onClick={onClose}>Fertig</button>
      </div>
    </div>
  );
}
