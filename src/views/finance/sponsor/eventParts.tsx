// =============================================================================
// Bausteine der Sponsor-Ereignisse (Wahl Pascal 15.12.2026, Mockups 02–07):
// Stimmung in Worten mit fünf lila Segmenten, Etikett je Ereignisart, Titel und
// Kennzahl je Ereignis. Logik: game/sponsorEvents.ts, game/sponsorMood.ts.
// =============================================================================
import type { ReactNode } from 'react';
import { moodLevel, moodWord } from '../../../game/sponsorMood';
import type { SponsorEvent, SpEvKind } from '../../../game/sponsorEvents';
import { dealOf } from '../../../game/sponsorEvents';
import type { Game } from '../../../game/state';
import { untilSeason } from './model';

/** Fünf Segmente + Wort. `word` ersetzt das Stimmungswort (z. B. Geduld „viel/wenig“). */
export function MoodMeter({ value, word, className = '' }: { value: number; word?: string; className?: string }) {
  const n = moodLevel(value);
  return (
    <span className={`spe-mood ${className}`}>
      <i>{[1, 2, 3, 4, 5].map((i) => <u key={i} className={i <= n ? 'f' : ''} />)}</i>
      <b>{word ?? moodWord(value)}</b>
    </span>
  );
}

/** Geduld 0–1 als Segmente. */
export function PatienceMeter({ value }: { value: number }) {
  const w = value <= 0 ? 'keine' : value < 0.25 ? 'kaum' : value < 0.5 ? 'wenig' : value < 0.75 ? 'mittel' : 'viel';
  return <MoodMeter value={value <= 0 ? 0 : Math.max(5, value * 100)} word={w} />;
}

export const KIND_LABEL: Record<SpEvKind, string> = {
  extend: 'Vorzeitig verlängern', poach: 'Abwerbeangebot', crisis: 'Schieflage', downward: 'Will weniger zahlen',
  topup: 'Aufstockung', scandal: 'Skandal', bonus: 'Sonderprämie', sales: 'Verkauf über Plan', protest: 'Fan-Protest', takeover: 'Übernahme',
};
const TONE: Record<SpEvKind, '' | 'hl' | 'pos' | 'neg'> = {
  extend: 'hl', poach: 'neg', crisis: 'neg', downward: 'neg', topup: 'pos', scandal: 'neg', bonus: 'pos', sales: 'pos', protest: 'neg', takeover: '',
};

export function Tag({ tone = '', children }: { tone?: '' | 'hl' | 'pos' | 'neg'; children: ReactNode }) {
  return <span className={`spe-tag ${tone}`}>{children}</span>;
}
export function EvTag({ e }: { e: SponsorEvent }) {
  if (e.status !== 'open' && e.kind !== 'bonus' && e.kind !== 'sales' && e.kind !== 'protest' && e.kind !== 'takeover') {
    return <Tag tone={e.status === 'done' ? 'pos' : ''}>{e.status === 'done' ? 'Erledigt' : 'Verfallen'}</Tag>;
  }
  return <Tag tone={TONE[e.kind]}>{KIND_LABEL[e.kind]}</Tag>;
}

const pct = (p?: number) => `${Math.round((p ?? 0) * 100)} %`;

export function eventTitle(g: Game, e: SponsorEvent): string {
  const d = dealOf(g, e);
  switch (e.kind) {
    case 'extend': return `${e.partner} will bis ${d ? untilSeason(g.season, d.yearsLeft + (e.offer?.years ?? 0)) : 'länger'} bleiben`;
    case 'poach': return `${e.offer?.partner ?? 'Ein Konkurrent'} will ${e.partner} ablösen`;
    case 'crisis': return `${e.partner} bittet um ${pct(e.pct)} weniger`;
    case 'downward': return `${e.partner} will ${pct(e.pct)} weniger zahlen`;
    case 'topup': return `${e.partner} will aufstocken`;
    case 'scandal': return `Skandal bei ${e.partner}`;
    case 'bonus': return `${e.partner} zahlt eine Sonderprämie`;
    case 'sales': return `${e.partner}: Trikot über Plan verkauft`;
    case 'protest': return `Fans protestieren gegen ${e.partner}`;
    case 'takeover': return `${e.partner} wurde übernommen`;
  }
}

/** Große Kennzahl der Ereigniskarte. */
export function eventFigure(e: SponsorEvent, money: (v: number) => string): string | null {
  switch (e.kind) {
    case 'extend': case 'poach': case 'topup': return `${(e.pct ?? 0) >= 0 ? '+' : '−'}${pct(Math.abs(e.pct ?? 0))}`;
    case 'crisis': case 'downward': return `−${pct(e.pct)}`;
    case 'bonus': case 'sales': return e.amount ? `+${money(e.amount)}` : null;
    default: return null;
  }
}

export const dayText = (iso: string) => iso.split('-').reverse().slice(0, 2).join('.') + '.';
