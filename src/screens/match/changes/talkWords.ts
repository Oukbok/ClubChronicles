// =============================================================================
// Halbzeitansprache, Schritt „So kommt es an“: Körpersprache je Spieler, Stimmung
// in der Kabine und ein Satz zum Kapitän. Nur Worte, keine Zahlen (Wunsch Pascal).
// Die Wirkung selbst rechnet die Engine (sim.teamTalk, sideline playerTalk/unitTalk);
// hier wird nur beschrieben, wie sie ankam.
// =============================================================================
import type { MatchSim } from '../../../engine/match/sim';
import { onPitch } from '../../../engine/match/state';
import type { MPlayer, PlayerTalk, Side, TalkUnit, TeamTalk } from '../../../engine/match/types';
import type { TalkOutcome, TalkRes } from './draft';

export const TEAM_TALKS: [TeamTalk, string, string][] = [
  ['mut', 'Mut machen', 'Richtet eine Elf im Rückstand auf, bei Führung eher überflüssig.'],
  ['analyse', 'Ruhig analysieren', 'Sachlich, kleine Wirkung, kaum Risiko.'],
  ['predigt', 'Kabinenpredigt', 'Weckt bei Rückstand auf, verunsichert bei Führung. Gibt etwas Kraft zurück.'],
  ['loben', 'Loben', 'Bestärkt bei Führung, bei Rückstand gewagt.'],
  ['druck', 'Druck rausnehmen', 'Ohne Angst spielen, hilft in engen Spielen.'],
];
export const PLAYER_TALKS: [PlayerTalk, string, string][] = [
  ['loben', 'Loben', 'Hilft denen, die gut spielen.'],
  ['fordern', 'Mehr fordern', 'Weckt schwache, kränkt starke.'],
  ['beruhigen', 'Beruhigen', 'Für Verwarnte und Nervöse.'],
  ['mut', 'Mut machen', 'Für Verunsicherte nach Fehlern.'],
];
export const TEAM_LABEL = Object.fromEntries(TEAM_TALKS.map(([k, l]) => [k, l])) as Record<TeamTalk, string>;
export const TALK_LABEL = Object.fromEntries(PLAYER_TALKS.map(([k, l]) => [k, l])) as Record<PlayerTalk, string>;
export const UNIT_LABEL: Record<TalkUnit, string> = { def: 'Abwehr', mid: 'Mittelfeld', att: 'Angriff' };
export const UNIT_DAT: Record<TalkUnit, string> = { def: 'die Abwehr', mid: 'das Mittelfeld', att: 'den Angriff' };

type Tone = 'pos' | '' | 'neg';
const BODY: Record<Tone, string[]> = {
  pos: ['nickt entschlossen', 'klatscht in die Hände', 'ballt die Faust', 'steht als Erster auf', 'redet auf die anderen ein', 'schnürt sich die Schuhe fester', 'brennt auf die zweite Hälfte'],
  '': ['hört aufmerksam zu', 'schaut nach vorn', 'nickt kurz', 'trinkt, sagt nichts', 'wirkt nachdenklich', 'lässt sich behandeln, hört mit', 'starrt auf die Taktiktafel'],
  neg: ['schaut zu Boden', 'wirkt gekränkt', 'schüttelt den Kopf', 'wirkt abwesend', 'verschränkt die Arme', 'murmelt etwas vor sich hin'],
};
const TONE: Record<TalkRes, Tone> = { gut: 'pos', neutral: '', schlecht: 'neg' };

/** Kleine, feste Streuung je Spieler (gleiches Spiel → gleiche Körpersprache). */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

export interface ReactionRow { m: MPlayer; heard: string; tone: Tone; text: string }

export function talkReactions(sim: MatchSim, side: Side, o: TalkOutcome): ReactionRow[] {
  const seed = `${sim.home.club.id}-${sim.away.club.id}-${sim.minute}`;
  return onPitch(sim.team(side)).map((m) => {
    const own = o.players[m.id];
    let heard = '–';
    let tone: Tone = '';
    const r = hash(seed + m.id);
    if (own) {
      heard = own.unit ? `${UNIT_LABEL[own.unit]}: ${TALK_LABEL[own.kind]}` : TALK_LABEL[own.kind];
      tone = TONE[own.res];
    } else if (o.team) {
      heard = `An alle: ${TEAM_LABEL[o.team.kind]}`;
      tone = TONE[o.team.res];
      // Wer wenig Profi ist, nimmt ein Wort an alle nicht ganz so auf
      const pro = m.p.development?.professionalism ?? 50;
      if (tone === 'pos' && pro < 45 && r < 0.5) tone = '';
      if (tone === 'neg' && pro > 70 && r < 0.5) tone = '';
    } else {
      heard = 'nichts gesagt';
      tone = '';
    }
    const pool = BODY[tone];
    return { m, heard, tone, text: pool[Math.floor(r * pool.length)] };
  });
}

/** Stimmung in der Kabine (wie bei der Mannschaftsversammlung: Aufbruch, Zustimmung, Gemischt, Unruhe). */
export function talkMood(rows: ReactionRow[], said: boolean): { word: string; up: boolean | null; text: string } {
  const pos = rows.filter((r) => r.tone === 'pos').length, neg = rows.filter((r) => r.tone === 'neg').length;
  const sore = rows.find((r) => r.tone === 'neg');
  const soreName = sore ? `${sore.m.p.firstName ? `${sore.m.p.firstName[0]}. ` : ''}${sore.m.p.lastName}` : '';
  if (!said) return { word: 'Stille', up: null, text: 'Du hast nichts gesagt. Die Spieler sitzen still da und gehen wieder raus.' };
  if (neg >= 4 && neg > pos) return { word: 'Unruhe', up: false, text: 'Die Worte kommen schlecht an. In der Kabine wird gemurrt, das kann in der zweiten Hälfte kippen.' };
  if (pos >= 6 && neg <= 1) return { word: 'Aufbruch', up: true, text: `Die meisten ziehen mit.${sore ? ` ${soreName} fühlt sich vorgeführt, das kann in der zweiten Hälfte kippen.` : ' Die Mannschaft brennt auf die zweite Hälfte.'}` };
  if (pos > neg) return { word: 'Zustimmung', up: true, text: `Die Mannschaft nimmt die Worte an.${sore ? ` Nur ${soreName} wirkt nicht überzeugt.` : ''}` };
  if (!pos && !neg) return { word: 'Abwartend', up: null, text: 'Die Spieler hören zu, mehr nicht. Ob es hilft, zeigt erst der Platz.' };
  return { word: 'Gemischt', up: null, text: 'Manche nicken, andere schauen weg. Ob es hilft, zeigt erst der Platz.' };
}

/** Ein Satz zum Kapitän, bevor es wieder rausgeht. */
export function captainLine(sim: MatchSim, side: Side, rows: ReactionRow[], o: TalkOutcome): string {
  const t = sim.team(side);
  // Steht der Kapitän nicht auf dem Platz, übernimmt der Spieler mit den meisten Führungsqualitäten.
  const row = rows.find((r) => r.m.id === t.captainId)
    ?? [...rows].sort((a, b) => (b.m.p.attributes.leadership ?? 0) - (a.m.p.attributes.leadership ?? 0))[0];
  if (!row) return 'Jeder geht für sich wieder raus.';
  const name = row.m.p.lastName;
  const unit = (Object.values(o.players).find((x) => x.unit)?.unit) as TalkUnit | undefined;
  if (row.tone === 'neg') return `${name} sagt kein Wort und geht als Letzter raus.`;
  if (row.tone === 'pos') return unit ? `${name} redet noch auf ${UNIT_DAT[unit]} ein, bevor ihr rausgeht.` : `${name} ruft die Mannschaft im Kreis zusammen, bevor ihr rausgeht.`;
  return `${name} nickt dir zu und geht voran.`;
}
