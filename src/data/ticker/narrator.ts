// =============================================================================
// Erzähler des Textmodus: macht aus den Ereignissen einer Spielminute eine
// Folge von Zeilen (Aufbau → Abschluss → Spannungsmoment → Auflösung → Echo).
// =============================================================================
import type { MatchSim } from '../../engine/match/sim';
import { onPitch, tacticsOf, type TeamState } from '../../engine/match/state';
import { defStyleOf, effectiveTactics, markingOf } from '../../engine/tacticEra';
import { defShapeFx } from '../../engine/defShape';
import type { Side, SimEvent } from '../../engine/match/types';
import { MENTALITY_LABEL, other, type Mentality } from '../../engine/match/types';
import type { Club } from '../../types';
import { AMBIENCE } from './ambience';
import { CHANCES } from './chances';
import { DUELS } from './duels';
import { ATTR_DUELS } from './attrDuels';
import { DUELS_MORE, withMore } from './duelsMore';
import { Speaker, type TextCtx } from './grammar';
import { LEXICON } from './lexicon';
import { SITUATIONS } from './situations';
import { ROLE_TEXT } from './roles';
import { CHANCES_MORE } from './chancesMore';
import { SITUATIONS_MORE } from './situationsMore';
import { ATTR_DUELS_MORE } from './attrDuelsMore';
import { TACTIC_TEXT } from './tactics';
import { STAGES } from './stages';
import { TICKER_VARIETY } from './variety';
import { isGerman, numLocale, t as tl, tr, tx } from '../../i18n';

/** Wort aus dem Code in der Spielsprache: Deutsch unverändert, sonst Eintrag „Wort@ctx“ (code-terms.json). */
const L = (de: string, ctx: string) => (isGerman() ? de : tx(de, ctx));

/** Alle Textbausteine des Textmodus, Zusatz-Varianten angehängt (je Szene mindestens zehn, `tests/ticker-variants-test.ts`). */
export function tickerGrammar() {
  const base = { ...LEXICON, ...CHANCES, ...SITUATIONS, ...AMBIENCE, ...withMore(DUELS, DUELS_MORE), ...ATTR_DUELS, ...ROLE_TEXT, ...STAGES, ...TACTIC_TEXT };
  return withMore(withMore(withMore(withMore(base, CHANCES_MORE), SITUATIONS_MORE), ATTR_DUELS_MORE), TICKER_VARIETY);
}

/** Anweisungen einer Mannschaft, die von „Normal“ abweichen – mit Ball bzw. gegen den Ball (Textbausteine `tac_*`). */
export function tacticKeys(T: TeamState, year: number, ball: boolean): string[] {
  const t = effectiveTactics(tacticsOf(T), year);
  if (!t) return [];
  const k: string[] = [];
  const v = (x: number | undefined) => x ?? 50;
  if (ball) {
    if (t.style === 'attacking' || t.style === 'veryAttacking') k.push('tac_style_att'); else if (t.style === 'defensive') k.push('tac_style_def'); else if (t.style === 'counter') k.push('tac_style_counter');
    if (t.buildup === 'long') k.push('tac_long'); else if (t.buildup === 'short' && v(t.tempo) <= 50) k.push('tac_short');
    if (v(t.tempo) >= 75) k.push('tac_fast'); else if (v(t.tempo) <= 25) k.push('tac_slow');
    if (v(t.widthFocus) >= 75) k.push('tac_wide'); else if (v(t.widthFocus) <= 25) k.push('tac_narrow');
    if (v(t.widthFocus) >= 50 && t.crossStyle === 'high') k.push('tac_cross_high'); else if (v(t.widthFocus) >= 50 && t.crossStyle === 'low') k.push('tac_cross_low');
    if (v(t.effort) >= 75) k.push('tac_effort_high'); else if (v(t.effort) <= 25) k.push('tac_effort_low');
  } else {
    const ds = defStyleOf(t);
    if (ds === 'attacking') k.push('tac_def_att'); else if (ds === 'defensive') k.push('tac_def_def');
    if (v(t.pressing) >= 75) k.push('tac_press_high'); else if (v(t.pressing) <= 25) k.push('tac_press_low');
    if (v(t.defensiveLine) >= 75) k.push('tac_line_high'); else if (v(t.defensiveLine) <= 25) k.push('tac_line_low');
    if (v(t.tackleHardness) >= 75) k.push('tac_hard'); else if (v(t.tackleHardness) <= 25) k.push('tac_fair');
    k.push(markingOf(t, year) === 'zone' ? 'tac_zone' : 'tac_man');
    if (t.offsideTrap) k.push('tac_trap');
    if (t.counterPress) k.push('tac_cpress');
    const sh = defShapeFx(t);
    if (sh.back > 0 || sh.front < 0) k.push('tac_shape_deep'); else if (sh.front > 0) k.push('tac_shape_high');
  }
  return k;
}

export type LineKind = 'normal' | 'chance' | 'goal' | 'card' | 'red' | 'phase' | 'you' | 'color' | 'save';

export interface Line {
  id: number;
  minute: string;
  text: string;
  kind: LineKind;
  side?: Side;
  /** Spannungsmoment: unleserlicher Text, der sich zu `word` auflöst. */
  suspense?: { word: string; good: boolean | null };
  /** Zusätzliche Wartezeit nach der Zeile (Faktor). */
  hold?: number;
  /** Diese Zeile verändert den Spielstand (Anzeige erst nach Auflösung). */
  score?: [number, number];
  /** Zwischenstand im Elfmeterschießen. */
  pens?: [number, number];
  /** Torschütze (für die Anzeigetafel). */
  scorer?: string;
  /** Laufende Nummer des Ereignisses (Spielereignisse erst zeigen, wenn erzählt). */
  seq?: number;
  /** Art des Ereignisses (Symbol/Filter in der Ereignisliste). */
  evk?: SimEvent['kind'];
  /** Torschütze als ID (Saisontore in der Ereignisliste). */
  scorerId?: string;
  /** Gefahr der Szene für das Chancen-Meter (1 Aufbau, 2 gefährlich, 3 Abschluss/Großchance). */
  danger?: 1 | 2 | 3;
  /** Szene, zu der die Zeile gehört (Ecke/Freistoß/Elfmeter samt Ausgang = ein Block); sonst `seq`. */
  scene?: number;
  /** Zeile eröffnet eine Szene (Ecke, Freistoß, Aufbau), die sichtbar enden muss. */
  open?: true;
  /** Zeile schließt die Szene ab (geklärt, verpufft, Abschluss mit Ausgang). */
  end?: true;
}

/** Folge-Ereignis einer Standardsituation (Ausgang von Ecke, Freistoß, Elfmeter). */
function setFollow(ev: SimEvent): boolean {
  if (ev.kind === 'attack_fail') return ev.build === 'ecke' || ev.build === 'freistoss';
  if (ev.kind === 'chance') return !!ev.chance?.sp || ev.build === 'ecke' || ev.build === 'freistoss' || ev.build === 'elfer';
  return false;
}

/** Namensmarkierung im Text (nur mit `markup`): \uE000id\uE001Name\uE002 – die Oberfläche färbt sie je Team. */
export const NAME_OPEN = '\uE000', NAME_MID = '\uE001', NAME_CLOSE = '\uE002';
/** Text ohne Namensmarkierung (z. B. für die Konsole). */
export const plainText = (s: string): string => s.replace(/\uE000[^\uE001]*\uE001([^\uE002]*)\uE002/g, '$1');

function colorWord(hex: string): string {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex ?? '');
  if (!m) return 'Weiß';
  const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i], 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d < 0.12) return l > 0.75 ? 'Weiß' : l < 0.25 ? 'Schwarz' : 'Grau';
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  if (h < 20 || h >= 330) return 'Rot';
  if (h < 45) return 'Orange';
  if (h < 70) return 'Gelb';
  if (h < 170) return 'Grün';
  if (h < 260) return 'Blau';
  return 'Lila';
}

/** „rot-weiße“, „schwarz-gelbe“ … aus den Vereinsfarben. */
function colorAdjective(c: Club): string | null {
  const a = colorWord(c.colors?.primary), b = colorWord(c.colors?.secondary);
  const ok = ['Rot', 'Weiß', 'Schwarz', 'Gelb', 'Grün', 'Blau'];
  if (!ok.includes(a)) return null;
  if (a === b || !ok.includes(b)) return `${a.toLowerCase()}e`;
  return `${a.toLowerCase()}-${b.toLowerCase()}e`;
}

const SUSPENSE_WORD: Record<string, string[]> = {
  goal: ['TOR!'], saved: ['GEHALTEN!', 'PARIERT!'], wide: ['DANEBEN!', 'VORBEI!'], over: ['DRÜBER!'],
  post: ['PFOSTEN!', 'LATTE!'], blocked: ['GEBLOCKT!'],
};

export interface NarratorOpts { mySide: Side | null; suspense: boolean; /** Spielernamen markieren (Textmodus färbt sie). */ markup?: boolean }

export class Narrator {
  private sp: Speaker;
  private n = 0;
  private lastStat = -20;
  private labelMem: Record<Side, number> = { home: 0, away: 0 };
  /** Minute der letzten Taktik-Zeile je Mannschaft und Anweisung (tacticLine). */
  private tacMem: Record<string, number> = {};

  /** Eigene Zufallsfolge aus dem Startwert des Spiels – gleicher Spielstand, gleicher Kommentar (nicht von der Uhrzeit abhängig). */
  private r: () => number;

  constructor(private sim: MatchSim, public opts: NarratorOpts) {
    const seed = ((sim.seed ?? 0) ^ 0x5bd1e995) >>> 0;
    this.sp = new Speaker(tickerGrammar(), mulberry(seed));
    this.r = mulberry((seed + 0x9e3779b9) >>> 0);
  }

  private rnd(): number { return this.r(); }
  private pickOne<T>(xs: T[]): T { return xs[Math.floor(this.r() * xs.length)]; }

  private dupes: Set<string> | null = null;

  /** Nachname, mit `markup` als markierter Name. */
  private name(id?: string): string {
    const n = this.plainName(id);
    return n && this.opts.markup ? `${NAME_OPEN}${id}${NAME_MID}${n}${NAME_CLOSE}` : n;
  }

  /** Nachname; bei Namensgleichheit auf dem Platz mit Initiale („M. Krüger“). */
  private plainName(id?: string): string {
    if (!id) return '';
    const p = this.sim.players[id];
    if (!p) return '';
    if (!this.dupes) {
      const seen = new Map<string, number>();
      for (const t of [this.sim.home, this.sim.away]) for (const m of t.players) seen.set(m.p.lastName, (seen.get(m.p.lastName) ?? 0) + 1);
      this.dupes = new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
    }
    return this.dupes.has(p.lastName) && p.firstName ? `${p.firstName[0]}. ${p.lastName}` : p.lastName;
  }

  /** Vereinsname (in jedem Fall grammatisch passend). */
  team(side: Side): string { return this.sim.team(side).club.name; }

  /** Abwechselnde Bezeichnung als Satzsubjekt (Nominativ, Singular). */
  subject(side: Side): string {
    const c = this.sim.team(side).club;
    const opts = [c.name, c.name, c.name];
    const adj = colorAdjective(c);
    // Andere Sprachen: Wörterbuch-Schlüssel „…@team“ (code-terms.json je Sprache).
    if (adj) opts.push(L(`die ${adj} Elf`, 'team'));
    opts.push(L(side === 'home' ? 'der Gastgeber' : 'der Gast', 'team'));
    if (c.city && !c.name.includes(c.city)) opts.push(L('die Mannschaft aus {0}', 'team').replace('{0}', c.city));
    const i = (this.labelMem[side] + 1 + Math.floor(this.rnd() * (opts.length - 1))) % opts.length;
    this.labelMem[side] = i;
    return opts[i];
  }

  private keeperName(side: Side): string {
    const k = onPitch(this.sim.team(side)).find((m) => m.group === 'GK');
    return k ? this.name(k.id) : L('der Torwart', 'team');
  }

  private ctx(ev: SimEvent | null, extra: Record<string, string | number | undefined> = {}, flags: string[] = []): TextCtx {
    const sim = this.sim;
    const f = new Set<string>(flags);
    f.add(sim.weather);
    if (sim.derby) f.add('derby');
    if (sim.knockout) f.add('pokal');
    if (sim.attendance >= (sim.home.club.stadium?.capacity ?? 1e9) * 0.97) f.add('ausverkauft');
    const side = ev?.side;
    if (side && this.opts.mySide) f.add(side === this.opts.mySide ? 'eigen' : 'gegner');
    const [h, a] = ev?.score ?? sim.score();
    return {
      year: sim.year, flags: f,
      slots: {
        score: `${h}${L(":", "score")}${a}`, home: sim.home.club.name, away: sim.away.club.name,
        stadium: sim.home.club.stadium?.name ?? tr('Stadion'), crowd: sim.attendance.toLocaleString(numLocale()),
        t: side ? this.team(side) : '', o: side ? this.team(other(side)) : '', tn: side ? this.subject(side) : '',
        p: this.name(ev?.player), a: this.name(ev?.assist), d: this.name(ev?.other),
        k: side ? this.keeperName(other(side)) : '', dist: 17 + Math.floor(this.rnd() * 14),
        ...extra,
      },
    };
  }

  private line(ev: SimEvent | null, text: string, kind: LineKind, more: Partial<Line> = {}): Line | null {
    if (!text) return null;
    const minute = !ev ? '' : ev.kind === 'halftime' ? tr('HZ') : ev.kind === 'fulltime' && ev.detail !== 'et' ? L('Ende', 'minute')
      : ev.stoppage ? `${ev.minute}+${ev.stoppage}'` : `${ev.minute}'`;
    return { id: ++this.n, minute, text, kind, side: ev?.side, seq: ev?.seq, evk: ev?.kind, ...more };
  }

  /** Alle Ereignisse einer Minute erzählen. */
  narrate(evs: SimEvent[]): Line[] {
    const out: (Line | null)[] = [];
    // Laufende Standardsituation (Wunsch Pascal 12/2026): Ecke/Freistoß/Elfmeter und ihr Ausgang stehen in
    // einem Block, und jede begonnene Szene endet sichtbar (geklärt, verpufft, Abschluss).
    let scene: { seq: number; side: Side; opened: boolean; foul: boolean } | null = null;
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      const next = evs[i + 1];
      const from = out.length;
      const follow = !!scene && ev.side === scene.side && setFollow(ev);
      const cardIn = !!scene?.foul && ev.kind === 'card';
      this.inScene = follow ? scene : null;
      switch (ev.kind) {
        case 'kickoff': {
          const c = this.ctx(ev);
          out.push(this.line(ev, this.sp.say('kickoff', c), 'phase'));
          out.push(this.line(ev, this.sp.say('kickoff_atmo', c), 'color'));
          if (this.rnd() < 0.5) out.push(this.line(ev, this.sp.say('kickoff_atmo', c), 'color'));
          break;
        }
        case 'halftime': out.push(this.line(ev, this.sp.say('halftime', this.ctx(ev)), 'phase', { hold: 1.5 })); break;
        case 'second_half': out.push(this.line(ev, this.sp.say('second_half', this.ctx(ev)), 'phase')); break;
        case 'fulltime': out.push(this.line(ev, this.sp.say(ev.detail === 'et' ? 'fulltime_et' : 'fulltime', this.ctx(ev)), 'phase', { hold: 1.5 })); break;
        case 'et_start': case 'et_half': case 'et_second': case 'et_end': case 'shootout_start':
          out.push(this.line(ev, this.sp.say(ev.kind, this.ctx(ev)), 'phase')); break;
        case 'stoppage': { const n = ev.value as number; out.push(this.line(ev, this.sp.say('stoppage', this.ctx(ev, { nmin: n === 1 ? tl('Eine Minute') : tl('{0} Minuten', n) })), 'color')); break; }
        case 'flow': out.push(...this.flow(ev)); break;
        case 'attack_fail': {
          const sp = ev.build === 'ecke' || ev.build === 'freistoss';
          // Ohne angekündigte Standardsituation ist ein kurz ausgeführter Freistoß keine Zeile wert.
          if (sp && !this.inScene && ev.fail === 'recycle') break;
          // Ausgang einer Standardsituation immer erzählen, sonst bleibt die Szene offen (Wunsch Pascal 12/2026)
          // Weniger Einzeiler (Wunsch Pascal 12/2026): Ballverluste im Mittelfeld nur selten, vorn fast immer – dann mit Ablauf.
          // Hereingaben, die der Torwart abfängt oder die im Strafraum weggeköpft werden, sind auch „vorn“.
          const hot = ev.zone === 'att' || sp || ev.fail === 'claim' || (ev.fail === 'aerial' && (ev.build === 'flanke' || ev.build === 'weit'));
          if (!sp && this.rnd() >= (hot ? 0.8 : 0.2)) break;
          // Duell-Art (Engine 2): passender Text mit Verlierer {p} und Gewinner {d}
          const c = this.ctx(ev, { d: this.name(ev.other) || this.randomDefender(other(ev.side!)), p: this.name(ev.player) || this.randomAttacker(ev.side!) });
          // Entscheidendes Attribut (engine/match/traits.ts) zuerst: „{d} ist einfach schneller als {p}“
          const t = (sp && ev.fail === 'recycle' && this.sp.say(`sp_recycle_${ev.build}`, c))
            // Abwehrhaltung (Engine P4, `defAct`): Grätsche, Schulter, Stellen – öfter erzählt, sonst wie bisher das Attribut
            || (ev.fail === 'tackle' && ev.defAct && ev.defAct.style !== 'tackle' && this.rnd() < 0.6 && this.sp.say(`fail_tackle_${ev.defAct.style}`, c))
            || (ev.fail && ev.why && this.sp.say(`fail_${ev.fail}_${ev.why}`, c)) || (ev.fail && this.sp.say(`fail_${ev.fail}`, c)) || this.sp.say('fail', c);
          // Angriffsstufen (Wunsch Pascal 12/2026): gefährliche Szenen oft mit einer Aufbau-Zeile davor;
          // ein Freistoß ohne eigene Ankündigung bekommt sie immer, eine schon eröffnete Szene nie.
          const opened = this.inScene?.opened || ev.build === 'ecke';
          if (hot && ev.build && ev.build !== 'abpraller' && !opened) {
            const b2 = this.randomAttacker(ev.side!, ev.player);
            let p2 = this.randomAttacker(ev.side!, ev.player);
            if (p2 === c.slots.p) p2 = this.randomAttacker(ev.side!, ev.player);
            // Bei Standards eröffnet der Schütze (beim Kopfballduell `assist`, beim Fangen `player`)
            const a2 = (sp && ev.fail === 'aerial' && this.name(ev.assist)) || c.slots.p;
            const ac = this.ctx(ev, { a: a2, b: b2, d: c.slots.d, p: p2 !== a2 ? p2 : b2 });
            out.push(this.line(ev, this.sp.say(`a_${ev.build}`, ac), 'normal', { danger: 1, open: true }));
            if (!sp && this.rnd() < 0.45) out.push(this.line(ev, this.sp.say('a_more', ac), 'normal', { danger: 1 }));
          }
          // Hereingabe bei Standards: wer schlägt den Ball wohin, bevor Kopfballduell oder Torwart entscheiden
          if (sp && (ev.fail === 'aerial' || ev.fail === 'claim')) {
            const bc = this.ctx(ev, { a: this.name(ev.fail === 'claim' ? ev.player : ev.assist) || this.randomAttacker(ev.side!, ev.player) });
            out.push(this.line(ev, this.sp.say(`sp_ball_${ev.build}`, bc), 'normal', { danger: 2 }));
          }
          out.push(this.line(ev, t, 'normal', { danger: hot && ev.fail !== 'recycle' ? 2 : 1, end: true }));
          break;
        }
        case 'regain': {
          const c = this.ctx(ev, { p: this.name(ev.player) || this.randomAttacker(ev.side!), d: this.name(ev.other) || this.randomDefender(other(ev.side!)) });
          out.push(this.line(ev, (ev.detail === 'press' && this.sp.say('press_win', c)) || this.sp.say('regain', c), 'normal', { danger: 1 }));
          break;
        }
        case 'offside': out.push(this.line(ev, this.sp.say('offside', this.ctx(ev)), 'normal')); break;
        case 'corner': {
          if (next?.kind === 'chance' && next.build === 'ecke') break;
          const c = this.ctx(ev, { a: this.name(ev.player) || this.randomAttacker(ev.side!) });
          out.push(this.line(ev, this.sp.say('corner_plain', c), 'normal', { danger: 1, open: true }));
          // Folgt der Ausgang (Kopfballduell, Torwart fängt, zu kurz), erzählt ihn die nächste Zeile im selben Block;
          // sonst schließt eine eigene Zeile die Ecke ab – nie bleibt sie offen stehen.
          if (!(next && next.side === ev.side && setFollow(next))) out.push(this.line(ev, this.sp.say('corner_cleared', c), 'normal', { end: true }));
          break;
        }
        case 'foul': {
          const card = next?.kind === 'card' && next.player === ev.player ? next : null;
          const after = card ? evs[i + 2] : next;
          const pen = after?.kind === 'chance' && after.build === 'elfer';
          const fk = after?.kind === 'chance' && after.build === 'freistoss';
          const c = this.ctx(ev);
          if (pen) out.push(this.line(ev, this.sp.say('penalty_call', c), 'chance', { hold: 1.2, open: true }));
          else if (ev.detail === 'tackle') out.push(this.line(ev, this.sp.say('foul_tackle', c), 'normal'));
          else if (fk || ev.zone === 'att') out.push(this.line(ev, this.sp.say('foul_danger', c), 'normal', { open: true }));
          // Jedes gezählte Foul steht im Ticker (Wunsch Pascal 12/2026: Statistik = erzählte Szenen).
          else out.push(this.line(ev, this.sp.say('foul', c), 'normal'));
          break;
        }
        case 'card': {
          const c = this.ctx(ev);
          const sym = ev.card === 'red' ? 'red' : ev.card === 'yellowRed' ? 'yellowRed' : 'yellow';
          out.push(this.line(ev, this.sp.say(sym, c), ev.card === 'yellow' ? 'card' : 'red'));
          if (ev.card !== 'yellow') out.push(this.line(ev, this.sp.say('red_after', c), 'normal'));
          else if (ev.detail === 'zeitstrafe') out.push(this.line(ev, this.pickOne([tl('Blaue Karte: {0} muss für zehn Minuten raus.', c.slots.p), tl('Zeitstrafe für {0} – zehn Minuten Unterzahl.', c.slots.p)]), 'card'));
          break;
        }
        case 'injury': {
          const c = this.ctx(ev);
          out.push(this.line(ev, this.sp.say('injury', c), 'normal'));
          if (ev.detail === 'wartet') { out.push(this.line(ev, this.pickOne([tl('{0} humpelt weiter – die Bank wartet auf dein Zeichen.', c.slots.p), tl('{0} beißt auf die Zähne. Du musst entscheiden, ob er raus soll.', c.slots.p)]), 'you')); break; }
          const m = this.sim.team(ev.side!).players.find((x) => x.id === ev.player);
          out.push(this.line(ev, this.sp.say(m?.onPitch ? 'injury_on' : 'injury_off', c), 'normal'));
          break;
        }
        case 'sub': {
          const mine = ev.side === this.opts.mySide;
          const c = this.ctx(ev);
          out.push(this.line(ev, this.sp.say('sub', c), mine ? 'you' : 'normal'));
          if (ev.detail && this.rnd() < 0.6) out.push(this.line(ev, this.sp.say(`sub_reason_${ev.detail}`, c), 'normal'));
          break;
        }
        case 'mentality': {
          const v = ev.value as Mentality;
          if (ev.side === this.opts.mySide) out.push(this.line(ev, tl('Neue Ausrichtung: {0}.', tr(MENTALITY_LABEL[v])), 'you'));
          else out.push(this.line(ev, this.sp.say(v > 0 ? 'ment_up' : v < 0 ? 'ment_down' : 'ment_zero', this.ctx(ev)), 'normal'));
          break;
        }
        case 'shout': {
          const c = this.ctx(ev);
          out.push(this.line(ev, this.sp.say(`shout_${ev.value}`, c), 'you'));
          out.push(this.line(ev, this.sp.say(`shout_${ev.detail ?? 'normal'}`, c), 'normal'));
          break;
        }
        case 'reshape': {
          if (ev.side === this.opts.mySide) out.push(this.line(ev, ev.detail === 'formation' ? tl('Umstellung: Deine Elf spielt jetzt im {0}.', ev.value) : tl('Du stellst um – einige Spieler tauschen die Positionen.'), 'you'));
          else out.push(this.line(ev, tl('{0} stellt um, jetzt im {1}.', this.team(ev.side!), ev.value), 'normal'));
          break;
        }
        // Aufwärmen hat keine Wirkung und ist für niemanden bedienbar (seit 6.12.2026) – also auch für keine Seite
        // eine eigene Tickerzeile (Wunsch Pascal 7.12.2026: gleiche Regeln für beide Mannschaften).
        case 'warmup': break;
        case 'ptalk': {
          const p = this.name(ev.player);
          const say = ev.value === 'loben' ? tl('Daumen hoch für {0} von der Bank.', p) : ev.value === 'fordern' ? tl('Du winkst {0} an die Seitenlinie: Da muss mehr kommen!', p) : ev.value === 'mut' ? tl('Du machst {0} Mut: Kopf hoch, weiter!', p) : tl('Ein paar ruhige Worte an {0}.', p);
          const echo = ev.detail === 'gut' ? tl('{0} nickt entschlossen.', p) : ev.detail === 'schlecht' ? tl('{0} wirkt eher verstimmt.', p) : tl('{0} nimmt es zur Kenntnis.', p);
          out.push(this.line(ev, `${say} ${echo}`, 'you'));
          break;
        }
        case 'talk': {
          // Ansprache an einen Mannschaftsteil (value „unit:<teil>:<art>“), sonst an alle
          const u = typeof ev.value === 'string' && ev.value.startsWith('unit:') ? ev.value.split(':') : null;
          if (u) {
            const who = L(u[1] === 'def' ? 'die Abwehr' : u[1] === 'mid' ? 'das Mittelfeld' : 'den Angriff', 'talk');
            const say = u[2] === 'loben' ? tl('Lob für {0}.', who) : u[2] === 'fordern' ? tl('Du nimmst dir {0} vor: Da muss mehr kommen.', who) : u[2] === 'mut' ? tl('Du machst {0} Mut.', who) : tl('Ruhige Worte an {0}.', who);
            const echo = ev.detail === 'gut' ? tl('Die Jungs nicken entschlossen.') : ev.detail === 'schlecht' ? tl('Nicht alle wirken überzeugt.') : tl('Sie hören zu.');
            out.push(this.line(ev, `${say} ${echo}`, 'you'));
          } else out.push(this.line(ev, this.sp.say(`talk_${ev.detail ?? 'neutral'}`, this.ctx(ev)), 'you'));
          break;
        }
        case 'chance': out.push(...this.chance(ev, next)); break;
        case 'shootout_kick': out.push(...this.kick(ev)); break;
        case 'shootout_end': {
          const s = ev.shootout!;
          out.push(this.line(ev, this.sp.say('shootout_end', this.ctx(ev, { sh: s.home, sa: s.away })), 'goal', { hold: 1.5 }));
          break;
        }
        default: break;
      }
      this.inScene = null;
      if (scene && (follow || cardIn)) {
        for (let j = from; j < out.length; j++) { const l = out[j]; if (l) { l.scene = scene.seq; if (l.open) scene.opened = true; } }
        if (follow) scene.foul = false;
      }
      if (ev.kind === 'corner') scene = { seq: ev.seq, side: ev.side!, opened: out.slice(from).some((l) => l?.open), foul: false };
      else if (ev.kind === 'foul' && ev.side && this.setPieceAfter(evs, i)) scene = { seq: ev.seq, side: other(ev.side), opened: false, foul: true };
      else if (!follow && !cardIn) scene = null;
    }
    return out.filter((l): l is Line => !!l);
  }

  /** Laufende Szene beim Erzählen des aktuellen Ereignisses (nur in `narrate`). */
  private inScene: { opened: boolean } | null = null;

  /** Folgt auf das Foul (ggf. nach der Karte) eine Standardsituation des Gegners? */
  private setPieceAfter(evs: SimEvent[], i: number): boolean {
    const side = evs[i].side;
    let j = i + 1;
    while (evs[j]?.kind === 'card' && evs[j].side === side) j++;
    const n = evs[j];
    return !!n && !!side && n.side === other(side) && setFollow(n);
  }

  private flow(ev: SimEvent): (Line | null)[] {
    const r = this.rnd();
    const side = ev.side!;
    const t = this.sim.team(side), o = this.sim.team(other(side));
    const pick = (arr: { id: string }[]) => this.name(arr[Math.floor(this.rnd() * arr.length)]?.id);
    const pt = onPitch(t).filter((m) => m.group !== 'GK'), po = onPitch(o).filter((m) => m.group !== 'GK');
    const st = (x: typeof t) => x.stats;
    const possTot = st(this.sim.home).possession + st(this.sim.away).possession || 1;
    const c = this.ctx(ev, {
      p: pick(pt), d: pick(po), k_t: this.keeperName(side),
      poss: Math.round((st(t).possession / possTot) * 100), shots: st(t).shots, shotsn: st(t).shots === 1 ? tl('1 Torschuss') : tl('{0} Torschüsse', st(t).shots),
      duels: Math.round((st(t).duelsWon / Math.max(1, st(t).duels)) * 100), passes: Math.round(st(t).passes),
      xg_h: st(this.sim.home).xg.toFixed(2), xg_a: st(this.sim.away).xg.toFixed(2),
      corners: `${st(this.sim.home).corners}:${st(this.sim.away).corners}`,
    });
    if (r < 0.004) return [this.line(ev, this.sp.say('anecdote', c), 'color')];
    if (r < 0.1 && ev.minute - this.lastStat > 12 && ev.minute > 10 && st(t).shots > 0) {
      this.lastStat = ev.minute;
      return [this.line(ev, this.sp.say('stat_line', c), 'color')];
    }
    if (r < 0.22) return [this.line(ev, this.sp.say('color', c), 'color')];
    if (r < 0.3) { const rl = this.roleLine(ev); if (rl) return [rl]; }
    if (r < 0.4) { const tln = this.tacticLine(ev); if (tln) return [tln]; }
    // Ruhige Phasen seltener als Einzeiler (Wunsch Pascal 12/2026: lieber ausführliche Chancen)
    if (r < 0.48) return [this.line(ev, this.sp.say(`flow_${ev.zone ?? 'mid'}`, c), 'normal')];
    return [];
  }

  /**
   * Ruhige Phase: eine Mannschafts-Anweisung wird sichtbar (Wunsch Pascal 12/2026, data/ticker/tactics.ts).
   * Mannschaft am Ball erzählt Anweisungen mit Ball, der Gegner die gegen den Ball. Nur Einstellungen abseits
   * von „Normal“; dieselbe Anweisung frühestens nach 15 Minuten wieder.
   */
  private tacticLine(ev: SimEvent): Line | null {
    const side = ev.side!;
    const pick: { side: Side; key: string }[] = [];
    for (const [s, ball] of [[side, true], [other(side), false]] as [Side, boolean][]) {
      for (const key of tacticKeys(this.sim.team(s), this.sim.year, ball)) {
        if (ev.minute - (this.tacMem[`${s}${key}`] ?? -99) >= 15) pick.push({ side: s, key });
      }
    }
    if (!pick.length) return null;
    const k = this.pickOne(pick);
    this.tacMem[`${k.side}${k.key}`] = ev.minute;
    const own = onPitch(this.sim.team(k.side)).filter((m) => m.group !== 'GK');
    const opp = onPitch(this.sim.team(other(k.side))).filter((m) => m.group !== 'GK');
    const rev: SimEvent = { ...ev, side: k.side };
    const c = this.ctx(rev, { p: this.name(own[Math.floor(this.rnd() * own.length)]?.id), d: this.name(opp[Math.floor(this.rnd() * opp.length)]?.id), k_t: this.keeperName(k.side) });
    return this.line(rev, this.sp.say(k.key, c), 'normal');
  }

  /** Ruhige Phase: ein Spieler mit Spezialrolle zeigt seinen Stil (data/ticker/roles.ts). */
  private roleLine(ev: SimEvent): Line | null {
    const cands: { id: string; side: Side; role: string }[] = [];
    for (const side of ['home', 'away'] as Side[]) {
      for (const m of onPitch(this.sim.team(side))) if (m.role && ROLE_TEXT[`role_${m.role}`]) cands.push({ id: m.id, side, role: m.role });
    }
    if (!cands.length) return null;
    const pick = this.pickOne(cands);
    const opp = onPitch(this.sim.team(other(pick.side))).filter((m) => m.group !== 'GK');
    const rev: SimEvent = { ...ev, side: pick.side, player: pick.id };
    const c = this.ctx(rev, { p: this.name(pick.id), d: this.name(opp[Math.floor(this.rnd() * opp.length)]?.id), k_t: this.keeperName(pick.side) });
    return this.line(rev, this.sp.say(`role_${pick.role}`, c), 'normal');
  }

  private chance(ev: SimEvent, next?: SimEvent): (Line | null)[] {
    const ch = ev.chance!;
    const side = ev.side!;
    const out: (Line | null)[] = [];
    const [h, a] = ev.score;
    const scored = ch.outcome === 'goal' && !ch.disallowed;
    const prev: [number, number] = scored ? (side === 'home' ? [h - 1, a] : [h, a - 1]) : [h, a];
    const flags: string[] = [];
    // Abgefälscht/um den Pfosten gelenkt nur, wenn wirklich eine Ecke folgt (die Statistik zählt sie).
    if (next?.kind === 'corner' && next.side === side) flags.push('ecke');
    if (scored) {
      const mine = side === 'home' ? h : a, theirs = side === 'home' ? a : h;
      if (mine === theirs) flags.push('ausgleich');
      else if (mine === theirs + 1) flags.push('fuehrung');
      else if (mine > theirs + 1) flags.push('ausbau');
      else if (mine === theirs - 1) flags.push('anschluss');
      if (ev.minute >= 80) flags.push('spaet');
      if (ev.minute <= 8 && ev.period === 1) flags.push('frueh');
      const m = this.sim.team(side).players.find((x) => x.id === ev.player);
      if (m && !ch.ownGoal) { if (m.goals === 2) flags.push('doppel'); if (m.goals === 3) flags.push('dreier'); }
    }
    // Torwart aus Sicht der Angreifer; bei Eigentor ist {p} der Unglücksrabe.
    // {a} und {b} sind zwei verschiedene Spieler („{b} spielt auf {a}“), auch ohne Vorlagengeber.
    const aName = this.name(ev.assist) || this.randomAttacker(side, ev.player);
    let bName = this.randomAttacker(side, ev.player, ev.assist);
    for (let i = 0; i < 3 && bName === aName; i++) bName = this.randomAttacker(side, ev.player, ev.assist);
    const c = this.ctx(ev, {
      k: this.name(ev.keeper) || this.keeperName(other(side)),
      d: this.name(ev.other) || this.randomDefender(other(side)),
      a: aName,
      b: bName,
      score: `${h}${L(":", "score")}${a}`, xgp: Math.round(ch.xg * 100),
    }, flags);
    const build = ev.build ?? 'kurzpass';

    // Aufbau (bei Elfmeter kam der Pfiff schon mit dem Foul)
    if (ch.type !== 'penalty' && !ch.ownGoal) {
      // Aufbau passend zum Duell: flache Hereingabe, Freistoß-Flanke, gewonnenes Laufduell
      const sym = build === 'flanke' && ch.low ? 'b_flanke_flach' : build === 'flanke' && ch.sp === 'freekick' ? 'b_fk_flanke'
        : build === 'steilpass' && ev.other && this.rnd() < 0.6 ? 'b_steil_lauf' : build === 'konter' && ev.other && this.rnd() < 0.5 ? 'b_konter_lauf' : `b_${build}`;
      // Hat ein Attribut das Duell davor entschieden (ev.why), erzählt es der Aufbau (data/ticker/attrDuels.ts)
      // Stufe Aufbau (Wunsch Pascal 12/2026: je Stufe 1–3 kurze Zeilen): Eröffnung, selten eine zweite Zeile
      // Standards eröffnen mit ihrer eigenen Zeile, auch wenn danach geflankt wird
      const ab = ch.sp === 'freekick' ? 'freistoss' : ch.sp === 'corner' ? 'ecke' : build;
      const set = ab === 'ecke' || ab === 'freistoss';
      // In einer schon eröffneten Standardsituation (Ecke angesagt, zweiter Ball) keine zweite Eröffnung
      // Ausführlicher (Wunsch Pascal 12/2026): jede Chance mit Eröffnung, oft mit einem zweiten Schritt im Aufbau
      const open = ab !== 'abpraller' && !this.inScene?.opened ? this.sp.say(`a_${ab}`, c) : null;
      if (open) {
        out.push(this.line(ev, open, 'normal', { danger: 1, open: true }));
        if (!set && this.rnd() < (ch.big ? 0.7 : 0.5)) out.push(this.line(ev, this.sp.say('a_more', c), 'normal', { danger: 1 }));
      }
      // Stufe Gefahr: der entscheidende Pass/das gewonnene Duell, bei Großchancen oft eine Spannungszeile
      // Ausgespielter bzw. nur stellender Verteidiger (Engine P4, `defAct`) erzählt manchmal das Duell
      const da = ev.defAct && !ev.defAct.success && this.rnd() < 0.35 ? this.sp.say(ev.defAct.style === 'jockey' ? 'b_beat_jockey' : 'b_beat_engage', c) : null;
      const t = da || (ev.why && this.sp.say(`b_${build}_${ev.why}`, c)) || this.sp.say(sym, c) || this.sp.say('b_kurzpass', c);
      out.push(this.line(ev, t, ch.big ? 'chance' : 'normal', { danger: 2 }));
      if (ch.big && this.rnd() < 0.6) out.push(this.line(ev, this.sp.say('b_spannung', c), 'chance', { danger: 2 }));
      else if (!ch.big && !set && this.rnd() < 0.45) out.push(this.line(ev, this.sp.say('g_more', c), 'normal', { danger: 2 }));
    }
    // Abschluss
    if (ch.ownGoal) {
      out.push(this.line(ev, this.sp.say('b_flanke', this.ctx(ev, { a: this.randomAttacker(side) })), 'normal', { danger: 2 }));
    } else {
      const sym = ch.type === 'penalty' ? 's_penalty' : ch.type === 'freekick' ? 's_freekick' : ch.type === 'header' ? 's_header'
        : ch.type === 'long' ? 's_long' : ch.type === 'counter' ? 's_counter' : ch.type === 'solo' ? 's_solo' : ch.type === 'big' ? 's_big' : 's_normal';
      // Jeder Abschluss ist Stufe „Chance“
      out.push(this.line(ev, this.sp.say(sym, c), ch.big ? 'chance' : 'normal', { score: prev, danger: 3 }));
    }
    // Spannungsmoment
    const tense = this.opts.suspense && (ch.big || ch.type === 'penalty' || ch.type === 'freekick' || ch.xg >= 0.2);
    const mine = this.opts.mySide ? side === this.opts.mySide : null;
    let word = '';
    if (!ch.ownGoal) {
      const words = SUSPENSE_WORD[ch.outcome] ?? ['…'];
      word = words[Math.floor(this.rnd() * words.length)];
      if (tense) {
        const good = mine == null ? null : ch.outcome === 'goal' ? mine : !mine;
        out.push(this.line(ev, tr(word), scored ? 'goal' : 'chance', { suspense: { word: tr(word), good }, score: scored ? [h, a] : prev, danger: 3 }));
      }
    }
    // Ausgang
    let osym: string;
    if (ch.outcome === 'goal') {
      osym = ch.ownGoal ? 'o_goal_own' : ch.type === 'penalty' ? 'o_goal_penalty' : ch.type === 'header' ? 'o_goal_header'
        : ch.type === 'long' ? 'o_goal_long' : ch.type === 'freekick' ? 'o_goal_freekick' : 'o_goal';
    } else if (ch.type === 'penalty') osym = ch.outcome === 'saved' ? 'o_saved_penalty' : 'o_missed_penalty';
    else if (ch.outcome === 'post') osym = 'o_post';
    else osym = `o_${ch.outcome}`;
    let otext = (ev.fin && !ch.ownGoal && ch.type !== 'penalty' && this.sp.say(`o_${ch.outcome}_${ev.fin}`, c)) || this.sp.say(osym, c);
    if (ch.outcome === 'post' && word) {
      const [post, bar] = [L('Pfosten!', 'ticker'), L('Latte!', 'ticker')];
      otext = otext.replace(word === 'LATTE!' ? post : bar, word === 'LATTE!' ? bar : post);
    }
    const scorer = scored ? `${this.plainName(ev.player)}${ch.type === 'penalty' ? ` (${L('E', 'goal')})` : ch.ownGoal ? ` (${L('ET', 'goal')})` : ''}` : undefined;
    out.push(this.line(ev, otext, scored ? 'goal' : ch.outcome === 'saved' ? 'save' : ch.big ? 'chance' : 'normal', { score: scored ? [h, a] : undefined, hold: scored ? 1.4 : ch.big ? 1.1 : 1, scorer, scorerId: scored && !ch.ownGoal ? ev.player : undefined, end: true }));

    if (ch.disallowed) {
      const v = next?.kind === 'var' ? next : null;
      if (this.sim.era.var) {
        out.push(this.line(ev, this.sp.say('var_check', c), 'chance', { hold: 1.3 }));
        const s = this.opts.suspense ? { word: tr('KEIN TOR!'), good: mine == null ? null : !mine } : undefined;
        if (s) out.push(this.line(ev, tr('KEIN TOR!'), 'chance', { suspense: s }));
        out.push(this.line(ev, this.sp.say(v?.detail === 'foul' ? 'var_foul' : 'var_abseits', c), 'chance', { score: prev }));
      } else out.push(this.line(ev, this.sp.say('disallowed', c), 'chance', { score: prev }));
      return out;
    }
    if (scored) {
      out.push(this.line(ev, this.sp.say(`after_${ch.ownGoal ? 'owngoal' : 'goal'}_${side}`, c), 'color'));
      if (this.rnd() < 0.7) out.push(this.line(ev, this.sp.say('after_goal_ctx', c), 'color'));
    } else if (ch.big && ch.outcome === 'saved' && this.rnd() < 0.45) out.push(this.line(ev, this.sp.say('after_save', c), 'color'));
    else if (ch.big && this.rnd() < 0.55) out.push(this.line(ev, this.sp.say('after_miss', c), 'color'));
    return out;
  }

  private kick(ev: SimEvent): (Line | null)[] {
    const s = ev.shootout!;
    const c = this.ctx(ev, { k: this.name(ev.keeper), sh: s.home, sa: s.away });
    const mine = this.opts.mySide ? ev.side === this.opts.mySide : null;
    const out: (Line | null)[] = [this.line(ev, this.sp.say('so_kick', c), 'chance', { minute: tr('Elf.') } as Partial<Line>)];
    const word = tr(s.scored ? 'TOR!' : s.saved ? 'GEHALTEN!' : 'VERSCHOSSEN!');
    if (this.opts.suspense) out.push(this.line(ev, word, s.scored ? 'goal' : 'chance', { suspense: { word, good: mine == null ? null : s.scored ? mine : !mine } }));
    out.push(this.line(ev, this.sp.say(s.scored ? 'so_goal' : s.saved ? 'so_saved' : 'so_miss', c), s.scored ? 'goal' : 'save'));
    for (const l of out) if (l) l.minute = tr('i. E.');
    const last = out[out.length - 1];
    if (last) last.pens = [s.home, s.away];
    return out;
  }

  private randomDefender(side: Side): string {
    const ds = onPitch(this.sim.team(side)).filter((m) => m.group === 'DEF');
    return this.name(ds[Math.floor(this.rnd() * ds.length)]?.id);
  }
  private randomAttacker(side: Side, not?: string, not2?: string): string {
    const ds = onPitch(this.sim.team(side)).filter((m) => m.group !== 'GK' && m.group !== 'DEF' && m.id !== not && m.id !== not2);
    return this.name(ds[Math.floor(this.rnd() * ds.length)]?.id);
  }
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

