// =============================================================================
// VERHANDLUNGSTISCH SPONSOR-EREIGNIS — Bausteine (screens/negotiation/SponsorDuelTalk.tsx):
// Chance auf Zusage je Firma (eine Zeile je Firma: Wort, fünf lila Segmente, Rat des
// Marketings in Worten; Pascal 19.12.2026: keine Knöpfe, die Werte setzen – alles von Hand) und die Geduld je Firma in der Stimmungs-Box.
// Gleiche Rechnung wie die Leiste am Sponsortisch (PositionBar/chanceLevel).
// =============================================================================
import type { ReactNode } from 'react';
import type { DuelDemand, DuelFirmView } from '../../game/sponsorDuel';
import { moodWord } from './NegParts';
import { chanceLevel, fitAmount } from './PositionBar';

const WORD = ['unklar', 'kaum', 'gering', 'offen', 'gut', 'sicher'];
const r500 = (x: number) => Math.max(500, Math.round(x / 500) * 500);

export const shortName = (n: string) => n.split(' ')[0];

/** Chance je Firma: in Worten, als Segmente, mit Rat und Knopf für den Jahresbetrag. */
export function DuelChance({ views, dem, money, lo, hi, ended }: {
  views: DuelFirmView[]; dem: DuelDemand; money: (v: number) => string; lo: number; hi: number; ended: boolean;
}) {
  return (
    <div className={`vt-duelch n${views.length}`}>
      {views.map((v) => {
        const f = v.f;
        const p = { reverse: true, offer: v.worth(dem), ask: v.askWorth, open: 1, zone: v.zone, hist: [], fmt: String };
        const lvl = f.out || ended ? 0 : chanceLevel(p);
        const word = f.out ? 'ausgestiegen' : ended ? 'vorbei' : f.agreed && lvl === 5 ? 'sagt zu' : WORD[lvl];
        const fit = !f.out && !ended && lvl < 4 ? fitAmount((value) => v.worth({ ...dem, value }), lo, hi, r500(lo / 70), v.zone[0], true) : null;
        const tip = f.out ? `${shortName(f.partner)} ist aus den Gesprächen ausgestiegen.`
          : lvl === 5 ? 'Das Angebot deckt deine Forderung – so sagt die Firma zu.'
            : lvl === 4 ? 'Dein Marketing: So sollte es reichen.'
              : fit != null ? <>Dein Marketing: Jahresbetrag höchstens <b>{money(fit)}</b> für eine gute Chance.</>
                : 'Dein Marketing: Fordere insgesamt weniger – mit dem Jahresbetrag allein reicht es nicht.';
        return (
          <div key={f.side} className={`vt-duelch-row lvl-${lvl}${f.out ? ' out' : ''}`}>
            <span className="vt-duelch-name">{shortName(f.partner)}<small>{f.side === 'old' ? 'bisher' : 'neu'}</small></span>
            <span className="vt-duelch-word">{word}</span>
            <span className="vt-chance-segs" role="img" aria-label={`Chance auf Zusage ${shortName(f.partner)}: ${word}`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= lvl ? 'on' : ''} />)}</span>
            <span className="vt-duelch-tip">{tip}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Geduld je Firma (zehn Segmente, Farbe nach Stand). */
export function DuelMood({ views, round, maxRounds }: { views: DuelFirmView[]; round: number; maxRounds: number }) {
  return (
    <div className="vt-duelmood">
      {views.map(({ f }) => {
        const ratio = f.out ? 0 : Math.max(0, f.patience) / Math.max(1, f.start);
        const m = moodWord(ratio);
        const on = f.out ? 0 : Math.max(1, Math.round(ratio * 10));
        return (
          <div key={f.side} className="vt-mood-row">
            <span className="vt-mood-l">{views.length > 1 ? (f.side === 'old' ? 'Bisher' : 'Neu') : 'Geduld'}</span>
            <span className={`vt-segs ${f.out ? 'bad' : m.cls}`}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</span>
            <span className={`vt-duelmood-w ${f.out ? 'bad' : m.cls}`}>{f.out ? 'ausgestiegen' : m.word}</span>
          </div>
        );
      })}
      <div className="vt-mood-row">
        <span className="vt-mood-l">Runde</span>
        <span className="vt-rounds">{Array.from({ length: maxRounds }, (_, i) => <i key={i} className={i < round ? 'on' : ''} />)}</span>
        <span className="vt-mood-n">{round} / {maxRounds}</span>
      </div>
    </div>
  );
}

const BONUS_SHORT: Record<string, string> = { title: 'Meister', cup: 'Pokal', euro: 'Europa', survive: 'Klassenerhalt' };

/**
 * Abwerbeangebot (Wunsch Pascal 19.12.2026): oben beide Angebote nebeneinander – Grundsumme pro Jahr,
 * Prämien, Laufzeit und Chance. Ein Klick wählt die Firma, deren Angebot der Tisch darunter zeigt;
 * die gewählte (aktive) Verhandlung ist lila hervorgehoben.
 */
export function DuelOverview({ views, dem, money, lo, hi, active, onPick, logo }: {
  views: DuelFirmView[]; dem: DuelDemand; money: (v: number) => string; lo: number; hi: number;
  active: 'old' | 'new'; onPick: (side: 'old' | 'new') => void; logo: (f: DuelFirmView['f']) => ReactNode;
}) {
  return (
    <div className="vt-duelov">
      {views.map((v) => {
        const f = v.f;
        const p = { reverse: true, offer: v.worth(dem), ask: v.askWorth, open: 1, zone: v.zone, hist: [], fmt: String };
        const lvl = f.out ? 0 : chanceLevel(p);
        const word = f.out ? 'ausgestiegen' : f.agreed && lvl === 5 ? 'sagt zu' : WORD[lvl];
        const fit = !f.out && lvl < 4 ? fitAmount((value) => v.worth({ ...dem, value }), lo, hi, r500(lo / 70), v.zone[0], true) : null;
        const keys = (['title', 'cup', 'euro', 'survive'] as const).filter((k) => (f.ask.bonuses[k] ?? 0) > 0);
        const sum = keys.reduce((a, k) => a + (f.ask.bonuses[k] ?? 0), 0);
        const on = active === f.side;
        return (
          <div key={f.side} className={`vt-duelov-card${on ? ' on' : ''}${f.out ? ' out' : ''}`} role="button" tabIndex={0} aria-pressed={on}
            onClick={() => onPick(f.side)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(f.side); } }}>
            <div className="vt-duelov-hd">
              {logo(f)}
              <span className="vt-duelov-name">{shortName(f.partner)}<small>{f.side === 'old' ? 'bisheriger Partner' : 'Herausforderer'}</small></span>
              <span className="vt-duelov-tag">{on ? 'im Blick' : 'ansehen'}</span>
            </div>
            <div className="vt-duelov-kv"><span>Grundsumme pro Jahr</span><b className="big">{f.out ? '–' : money(f.ask.value)}</b></div>
            <div className="vt-duelov-kv"><span>Prämien zusammen</span><b>{f.out ? '–' : keys.length ? `bis ${money(sum)}` : 'keine'}</b></div>
            <div className="vt-duelov-bon">{f.out || !keys.length ? '' : keys.map((k) => `${BONUS_SHORT[k]} ${money(f.ask.bonuses[k]!)}`).join(' · ')}</div>
            <div className="vt-duelov-kv"><span>Laufzeit</span><b>{f.out ? '–' : `${f.ask.years} ${f.ask.years === 1 ? 'Jahr' : 'Jahre'}`}</b></div>
            <div className="vt-duelov-ch">
              <span className="vt-duelov-word">{word}</span>
              <span className="vt-chance-segs" role="img" aria-label={`Chance auf Zusage ${shortName(f.partner)}: ${word}`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= lvl ? 'on' : ''} />)}</span>
            </div>
            <div className="vt-duelov-tip">{f.out ? `${shortName(f.partner)} ist aus den Gesprächen ausgestiegen.` : lvl === 5 ? 'Das Angebot deckt deine Forderung – so sagt die Firma zu.' : lvl === 4 ? 'Dein Marketing: So sollte es reichen.'
              : fit != null ? <>Dein Marketing: Jahresbetrag höchstens <b>{money(fit)}</b> für eine gute Chance.</> : 'Dein Marketing: Fordere insgesamt weniger – mit dem Jahresbetrag allein reicht es nicht.'}</div>
          </div>
        );
      })}
    </div>
  );
}
