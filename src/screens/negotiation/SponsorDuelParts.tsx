// =============================================================================
// VERHANDLUNGSTISCH SPONSOR-EREIGNIS — Bausteine (screens/negotiation/SponsorDuelTalk.tsx):
// Chance auf Zusage je Firma (eine Zeile je Firma: Wort, fünf lila Segmente, Rat des
// Marketings, Knopf „Jahresbetrag auf X“) und die Geduld je Firma in der Stimmungs-Box.
// Gleiche Rechnung wie die Leiste am Sponsortisch (PositionBar/chanceLevel).
// =============================================================================
import type { DuelDemand, DuelFirmView } from '../../game/sponsorDuel';
import { moodWord } from './NegParts';
import { chanceLevel, fitAmount } from './PositionBar';

const WORD = ['unklar', 'kaum', 'gering', 'offen', 'gut', 'sicher'];
const r500 = (x: number) => Math.max(500, Math.round(x / 500) * 500);

export const shortName = (n: string) => n.split(' ')[0];

/** Chance je Firma: in Worten, als Segmente, mit Rat und Knopf für den Jahresbetrag. */
export function DuelChance({ views, dem, money, lo, hi, onValue, ended }: {
  views: DuelFirmView[]; dem: DuelDemand; money: (v: number) => string; lo: number; hi: number; onValue: (v: number) => void; ended: boolean;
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
            <span className="vt-duelch-act">
              {fit != null && <button type="button" className="b3 b3-xl vt-chance-btn" onClick={() => onValue(fit)}>Auf {money(fit)} setzen</button>}
            </span>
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
