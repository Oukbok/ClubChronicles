// =============================================================================
// Bausteine des Bereichs Training im Foto-Stil (Wahl Pascal 13.12.2026, Mockups
// training-mockups/: Übersicht 01, Mannschaftstraining 03, Spieler 01, Jugend 03).
// - TrRows: ruhige Liste (Variante 7: feine Linie, leichter Zebrastreifen, gewählte Zeile Navy).
// - WeekChips: die sieben Tage als Kärtchen auf einer Fotobühne.
// - PhasePicks: die vier Saisonphasen als Auswahl-Boxen (gewählt = Navy gefüllt).
// - Steps: abgestufter Wert als Kästchen in Navy (monochrom, ohne Wertung).
// CSS: styles/28-training4.css.
// =============================================================================
import type { CSSProperties, ReactNode } from 'react';
import Icon from '../../components/Icon';
import ClubCrest from '../../components/ClubCrest';
import { FOCUS_LABEL, type SeasonPhase } from '../../engine/staffPeople';
import { DAY_SHORT, SLOT_KEYS } from '../../engine/trainingPlan';
import { BLOCKS_BY_ID } from '../../engine/weeklyTraining';
import type { Game } from '../../game/state';
import type { DaySlots } from '../../types';
import { fmtDateShort } from '../../ui/format';
import { BLOCK_SHORT } from './planParts';

export interface TrRow { key: string; cells: ReactNode[]; on?: boolean; onClick?: () => void; title?: string }

/** Liste mit festen Spalten (`cols` = grid-template-columns), optional Spaltenköpfe. */
export function TrRows({ cols, rows, head, className = '' }: { cols: string; rows: TrRow[]; head?: ReactNode[]; className?: string }) {
  const st: CSSProperties = { gridTemplateColumns: cols };
  return (
    <div className={`tr4-rows ${className}`}>
      {head && <div className="tr4-row tr4-head" style={st}>{head.map((h, i) => <span key={i}>{h}</span>)}</div>}
      {rows.map((r) => (
        <div key={r.key} className={`tr4-row ${r.on ? 'on' : ''} ${r.onClick ? 'click' : ''}`} style={st} onClick={r.onClick} title={r.title}>
          {r.cells.map((c, i) => <span key={i} className="tr4-cell">{c}</span>)}
        </div>
      ))}
    </div>
  );
}

/** n von `of` Kästchen gefüllt (Navy, monochrom). */
export function Steps({ n, of, className = '', title }: { n: number; of: number; className?: string; title?: string }) {
  const k = Math.max(0, Math.min(of, Math.round(n)));
  return (
    <span className={`tr4-steps ${className}`} role="img" aria-label={title ?? `${k} von ${of}`} title={title}>
      {Array.from({ length: of }, (_, i) => <i key={i} className={i < k ? 'on' : undefined} />)}
    </span>
  );
}

/** Wochen-Infos wie `effectiveWeek` sie liefert (nur die benötigten Felder). */
interface DayInfo { date: string; fixture?: { comp: string; oppId: string; home: boolean } | null }

/** Name des Gegners (auch Sim-Vereine). */
export function oppName(g: Game, id: string): string {
  return g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? '?';
}

/** Bausteine eines Tages (ohne leere Felder). */
export function dayBlocks(d: DaySlots) {
  return SLOT_KEYS.map((k) => (d[k] ? BLOCKS_BY_ID[d[k] as string] : null)).filter((b): b is NonNullable<typeof b> => !!b);
}

/** Die sieben Tage als Kärtchen auf einer Fotobühne. */
export function WeekChips({ g, infos, days, onDay }: { g: Game; infos: DayInfo[]; days: DaySlots[]; onDay?: (i: number) => void }) {
  const today = g.calendar.currentDate;
  return (
    <div className="tr4-days">
      {infos.map((inf, i) => {
        const f = inf.fixture;
        const bl = dayBlocks(days[i]);
        const opp = f ? g.clubs[f.oppId] : undefined;
        return (
          <button type="button" key={i} className={`tr4-day ${f ? 'match' : ''} ${inf.date === today ? 'today' : ''}`} onClick={onDay ? () => onDay(i) : undefined}>
            <b>{DAY_SHORT[i]} <small>{fmtDateShort(inf.date).dmy.slice(0, 6)}</small></b>
            {f ? (
              <span className="tr4-day-m">{opp ? <ClubCrest club={opp} size={34} /> : null}<span>{f.comp} · {f.home ? 'Heim' : 'Auswärts'}</span></span>
            ) : bl.length ? (
              <>
                <span className="tr4-day-ico">{bl.map((b, j) => <Icon key={j} name={b.icon} size={24} />)}</span>
                <span className="tr4-day-t">{bl.map((b) => BLOCK_SHORT[b.id] ?? b.name).join(' · ')}</span>
              </>
            ) : <span className="tr4-day-t">frei</span>}
          </button>
        );
      })}
    </div>
  );
}

export const PHASES: SeasonPhase[] = ['vorbereitung', 'hinrunde', 'winter', 'rueckrunde'];
export const PHASE_NAME: Record<SeasonPhase, string> = { vorbereitung: 'Vorbereitung', hinrunde: 'Hinrunde', winter: 'Winter', rueckrunde: 'Rückrunde' };
export const PHASE_MONTHS: Record<SeasonPhase, string> = { vorbereitung: 'Jul–Aug', hinrunde: 'Sep–Nov', winter: 'Dez–Jan', rueckrunde: 'Feb–Jun' };

/** Die vier Saisonphasen als Auswahl-Boxen; `on` = aktuelle/gewählte Phase. */
export function PhasePicks({ focus, on, cols = 2, onPick }: {
  focus: Partial<Record<SeasonPhase, keyof typeof FOCUS_LABEL>>; on: SeasonPhase; cols?: number; onPick?: (ph: SeasonPhase) => void;
}) {
  return (
    <div className="tr4-picks" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {PHASES.map((ph) => (
        <button type="button" key={ph} className={`tr4-pick ${ph === on ? 'on' : ''}`} onClick={onPick ? () => onPick(ph) : undefined}>
          <span>{PHASE_MONTHS[ph]}</span>
          <b>{PHASE_NAME[ph]}</b>
          <span>{FOCUS_LABEL[focus[ph] ?? 'balance']}</span>
        </button>
      ))}
    </div>
  );
}

/** Abschnittstitel klein in Großbuchstaben. */
export const TrSec = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div className="tr4-sec" style={style}>{children}</div>;
