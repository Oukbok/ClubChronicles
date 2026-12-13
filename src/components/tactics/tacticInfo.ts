// =============================================================================
// Texte und Einschätzungen für Taktikerstellung und Taktik-Seite (Runde 4, Wunsch Pascal 12/2026):
//   • Energieverlust in Worten (Gering / Mittel / Hoch / Sehr hoch) statt Zahl
//   • Kurzpunkte je Grundidee, Intensität/Anspruch, prägende Symbole
//   • Profil der Elf (Ø Werte) und Co-Trainer-Einschätzung (+/−) zu Grundidee und Anweisung
//   • Wirkung je Wahl als Skala −2 … +2 (wie die Engine rechnet, nur grob)
//   • Übersicht nach Dritteln
// Reine Funktionen, keine Wirkung auf das Spiel.
// =============================================================================
import type { Player, Position, Tactics } from '../../types';
import { effectiveTactics } from '../../engine/tacticEra';
import { INSTRUCTIONS, INSTR_BY_KEY, PRESETS, instructionState, type InstrKey, type InstrPatch } from './instructions';
import { squadHints, type XiP } from './squadHints';

// --- Energieverlust -----------------------------------------------------------------
/** Energieverlust der Elf in 90 Minuten (Punkte, engine/lineupFacts.ts) in Worten. Grenzen gemessen mit den Grundideen. */
export function energyWord(loss: number): 'Gering' | 'Mittel' | 'Hoch' | 'Sehr hoch' {
  return loss < 43 ? 'Gering' : loss < 50 ? 'Mittel' : loss < 55 ? 'Hoch' : 'Sehr hoch';
}

// --- Grundideen ---------------------------------------------------------------------
export const IDEA_POINTS: Record<string, [string, string]> = {
  neutral: ['Alles auf normal', 'Guter Ausgangspunkt für eigene Ideen'],
  riegel: ['Tiefe Abwehr, harte Zweikämpfe', 'Lange Bälle nach vorn'],
  konter: ['Tief stehen, schnell umschalten', 'Steilpässe in die Spitze'],
  fluegel: ['Breit über die Außen', 'Viele Flanken in den Strafraum'],
  rush: ['Schnell und lang nach vorn', 'Zweite Bälle erobern'],
  offensiv: ['Viele Spieler vor dem Ball', 'Geduldig, aber mit Risiko'],
  falle: ['Hohe Linie mit Abseitsfalle', 'Raumdeckung, ruhiger Aufbau'],
  pressing: ['Angriffspressing, hohe Linie', 'Raumdeckung, schnelles Spiel'],
  ballbesitz: ['Kurze Pässe, ruhiges Tempo', 'Den Ball laufen lassen'],
  gegenpress: ['Nach Ballverlust sofort jagen', 'Hohes Tempo, hohe Linie'],
};
export const OWN_POINTS: [string, string] = ['Deine jetzige Taktik als Ausgangspunkt', 'Spielraum gilt trotzdem'];

const NEUTRAL = PRESETS[0].patch;
const stepIdx = (t: Tactics, year: number) => instructionState(t, year);

/** Drei Anweisungen, die die Idee am meisten prägen (Abstand zu „Ausgewogen“), mit ihrer Stufe. */
export function ideaSymbols(patch: InstrPatch, base: Tactics, year: number): { k: InstrKey; lv: number }[] {
  const a = stepIdx({ ...base, ...patch } as Tactics, year), n = stepIdx({ ...base, ...NEUTRAL } as Tactics, year);
  return INSTRUCTIONS.map((d, order) => ({ k: d.key, lv: a[d.key].i, gap: Math.abs(a[d.key].i - n[d.key].i) / Math.max(1, d.opts.length - 1), order }))
    .sort((x, y) => y.gap - x.gap || x.order - y.order).slice(0, 3).map(({ k, lv }) => ({ k, lv }));
}

/** Intensität (Kraft) und Anspruch (wie viel anders als normal) als Stufen 1–5. */
export function ideaLevels(patch: InstrPatch, base: Tactics, year: number): { intensity: number; demand: number } {
  const a = stepIdx({ ...base, ...patch } as Tactics, year), n = stepIdx({ ...base, ...NEUTRAL } as Tactics, year);
  const intensity = Math.round(((a.effort.i / 4) * 2 + (a.pressing.i / 4) * 2 + a.cpress.i) / 5 * 4) + 1;
  const diff = INSTRUCTIONS.filter((d) => a[d.key].i !== n[d.key].i).length + (a.marking.i ? 1 : 0);
  return { intensity: Math.min(5, intensity), demand: Math.min(5, Math.max(1, Math.round(diff / 2))) };
}

// --- Profil der Elf -------------------------------------------------------------------
export interface SquadProfile { n: number; stamina: number; pace: number; passing: number; technique: number; tackling: number; heading: number; crossing: number; workRate: number; defPace: number; strikerHeading: number; positioning: number }
/** Profil plus die Elf selbst (für Sätze mit Namen). */
export type SquadProfileXi = SquadProfile & { xi?: XiP[] };
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const DEF: Position[] = ['LIB', 'IV', 'LV', 'RV'];
const FRONT: Position[] = ['MS', 'HS'];

/** Ø Werte der aufgestellten Elf (Feldspieler); `xi` = Spieler mit gespielter Position. */
export function squadProfile(xi: readonly { p: Player; pos: Position }[]): SquadProfileXi {
  const f = xi.filter((x) => x.pos !== 'TW');
  const a = (k: keyof Player['attributes'], list = f) => Math.round(avg(list.map((x) => x.p.attributes[k] as number)));
  const d = f.filter((x) => DEF.includes(x.pos)), s = f.filter((x) => FRONT.includes(x.pos));
  return {
    n: f.length, stamina: a('stamina'), pace: Math.round(avg(f.map((x) => x.p.attributes.speed * 0.55 + x.p.attributes.acceleration * 0.45))),
    passing: a('passing'), technique: a('technique'), tackling: a('tackling'), heading: a('heading'), crossing: a('crossing'), workRate: a('workRate'),
    defPace: d.length ? Math.round(avg(d.map((x) => x.p.attributes.speed * 0.55 + x.p.attributes.acceleration * 0.45))) : 0,
    strikerHeading: s.length ? a('heading', s) : 0, positioning: d.length ? a('positioning', d) : 0, xi: [...xi],
  };
}
/** Zeilen für „Dein Kader“ im Assistenten. */
export const PROFILE_ROWS: [Exclude<keyof SquadProfile, 'xi'>, string][] = [['stamina', 'Ausdauer'], ['pace', 'Schnelligkeit'], ['passing', 'Passspiel'], ['technique', 'Technik'], ['tackling', 'Zweikampf'], ['heading', 'Kopfball'], ['crossing', 'Flanken']];

type Need = { attr: keyof SquadProfile; pro: string; con: string };
/** Was eine Wahl vom Kader verlangt (Anweisung → Stufen ab `from`). */
const NEEDS: Partial<Record<InstrKey, { from: number; upTo?: number; needs: Need[] }[]>> = {
  pressing: [{ from: 3, needs: [{ attr: 'stamina', pro: 'Die Elf hat die Ausdauer für frühes Anlaufen', con: 'Wenig Ausdauer: das Pressing hält keine 90 Minuten' }, { attr: 'workRate', pro: 'Laufbereite Spieler jagen jeden Ball', con: 'Nicht jeder in der Elf läuft gern nach hinten' }] }],
  line: [{ from: 3, needs: [{ attr: 'defPace', pro: 'Schnelle Abwehr sichert den Raum hinter der Linie', con: 'Langsame Abwehr: Steilpässe in den Rücken werden gefährlich' }] },
    { from: 0, upTo: 1, needs: [{ attr: 'heading', pro: 'Kopfballstark gegen hohe Bälle in den Strafraum', con: 'Tief und wenig Kopfball: Flanken werden zur Gefahr' }] }],
  buildup: [{ from: 0, upTo: 0, needs: [{ attr: 'passing', pro: 'Gute Passspieler tragen den kurzen Aufbau', con: 'Für den kurzen Aufbau fehlt etwas Passspiel' }] },
    { from: 2, needs: [{ attr: 'strikerHeading', pro: 'Die Spitzen behaupten lange Bälle', con: 'Die Spitzen gewinnen kaum lange Bälle' }] }],
  tempo: [{ from: 3, needs: [{ attr: 'technique', pro: 'Technik genug für schnelle Kombinationen', con: 'Hohes Tempo bringt dieser Elf viele Fehlpässe' }] }],
  width: [{ from: 3, needs: [{ attr: 'crossing', pro: 'Gute Flankengeber für das Spiel über außen', con: 'Wenig Flankenqualität für so viel Flügelspiel' }] }],
  cross: [{ from: 2, needs: [{ attr: 'strikerHeading', pro: 'Kopfballstarke Spitzen für hohe Flanken', con: 'Die Spitzen sind keine Kopfballspieler' }] }],
  hard: [{ from: 3, needs: [{ attr: 'tackling', pro: 'Zweikampfstarke Elf', con: 'Härte ohne gute Zweikämpfer bringt vor allem Fouls' }] }],
  trap: [{ from: 1, needs: [{ attr: 'positioning', pro: 'Die Kette steht gut und rückt gemeinsam heraus', con: 'Stellungsfehler in der Kette kosten bei der Falle Tore' }] }],
  cpress: [{ from: 1, needs: [{ attr: 'stamina', pro: 'Ausdauer genug für das sofortige Nachsetzen', con: 'Gegenpressing kostet diese Elf viel Kraft' }] }],
  effort: [{ from: 3, needs: [{ attr: 'stamina', pro: 'Die Elf hält hohen Einsatz durch', con: 'Hoher Einsatz: ab der 70. Minute wird es eng' }] }],
};
/** Feste Kosten einer Wahl (Co-Trainer „−“ ohne Kaderbezug). */
const COSTS: Partial<Record<InstrKey, Record<number, string>>> = {
  pressing: { 3: 'Hinter der Mannschaft entsteht Raum', 4: 'Kostet sehr viel Kraft, hinten wird es luftig' },
  line: { 4: 'Ein Stellungsfehler und der Gegner ist frei durch' },
  style: { 0: 'Wenig Ballbesitz, gegen tiefe Gegner fehlen die Räume', 3: 'Offen für Konter des Gegners', 4: 'Hinten offen und kraftraubend: ein Konter, und der Gegner ist frei durch' },
  dstyle: { 2: 'Nach vorn verteidigen öffnet Räume für Konter' },
  marking: { 1: 'Greift erst, wenn die Mannschaft eingespielt ist' },
  hard: { 4: 'Karten, Elfmeter und Platzverweise drohen' },
  effort: { 4: 'Auf Dauer teuer: müde Beine, Karten, Verletzungen' },
  tempo: { 4: 'Viele Ballverluste und hoher Kraftverbrauch' },
};

/** Einschätzung relativ zum eigenen Profil: Stärke (+), Schwäche (−) oder nichts. */
function judge(pr: SquadProfile, attr: keyof SquadProfile): 1 | -1 | 0 {
  const v = pr[attr];
  if (!v || !pr.n) return 0;
  const mean = avg(PROFILE_ROWS.map(([k]) => pr[k] as number));
  return v >= mean + 2 ? 1 : v <= mean - 3 ? -1 : 0;
}

export interface Advice { pro: string[]; con: string[] }
/** Co-Trainer zu einer Wahl einer Anweisung. */
export function instrAdvice(k: InstrKey, i: number, pr: SquadProfile): Advice {
  const out: Advice = { pro: [], con: [] };
  for (const r of NEEDS[k] ?? []) {
    if (i < r.from || (r.upTo != null && i > r.upTo)) continue;
    for (const n of r.needs) { const j = judge(pr, n.attr); if (j > 0) out.pro.push(n.pro); else if (j < 0) out.con.push(n.con); }
  }
  const c = COSTS[k]?.[i];
  if (c) out.con.push(c);
  return out;
}
/** Co-Trainer zu einer Grundidee: höchstens zwei Plus und zwei Minus, mit Namen aus der Elf (`squadHints.ts`). */
export function ideaAdvice(patch: InstrPatch, base: Tactics, year: number, pr: SquadProfileXi): Advice {
  const h = squadHints(patch, base, year, pr.xi ?? []);
  if (!h.pro.length && !h.con.length) {
    // Ohne Abweichung: auf die größte Stärke der Elf zeigen und die Idee nennen, die sie nutzt.
    const IDEA_FOR: Partial<Record<keyof SquadProfile, [string, string]>> = {
      stamina: ['Ausdauer', 'Pressingmaschine'], pace: ['Schnelligkeit', 'Konterfußball'], passing: ['Passspiel', 'Ballbesitz'],
      technique: ['Technik', 'Ballbesitz'], tackling: ['Zweikampf', 'Abwehrriegel'], heading: ['Kopfball', 'Lang und hoch'], crossing: ['Flanken', 'Flügelspiel'],
    };
    const mean = avg(PROFILE_ROWS.map(([k]) => pr[k] as number));
    const top = [...PROFILE_ROWS].sort((a, b) => (pr[b[0]] as number) - (pr[a[0]] as number))[0];
    const m = top && IDEA_FOR[top[0]];
    if (pr.n && m && (pr[top[0]] as number) >= mean + 2) return { pro: [], con: [`Die Stärke der Elf ist ${m[0]}. Ausgewogen lässt sie liegen, ${m[1]} würde sie nutzen`] };
    return { pro: [], con: [] };
  }
  return h;
}

// --- Wirkung je Wahl ------------------------------------------------------------------
/** Wirkung je Wahl: Beschriftung, Ausprägung −2 … +2 je Stufe, `bad` = mehr davon schadet dir. */
export interface Effect { label: string; v: number[]; bad?: boolean }
export const EFFECTS: Record<InstrKey, Effect[]> = {
  style: [{ label: 'Eigene Angriffe', v: [0, -1, 0, 1, 2] }, { label: 'Eigene Konter', v: [2, 0, 0, 0, -1] }, { label: 'Konter des Gegners', v: [-1, -2, 0, 1, 2], bad: true }],
  effort: [{ label: 'Gewonnene Zweikämpfe', v: [-2, -1, 0, 1, 2] }, { label: 'Kraftverbrauch', v: [-2, -1, 0, 1, 2], bad: true }, { label: 'Karten und Verletzungen', v: [-1, -1, 0, 1, 2], bad: true }],
  buildup: [{ label: 'Ballsicherheit', v: [2, 0, -1] }, { label: 'Schnell vor dem Tor', v: [-1, 0, 2] }, { label: 'Ballverluste im Aufbau', v: [-1, 0, 2], bad: true }],
  tempo: [{ label: 'Angriffe', v: [-2, -1, 0, 1, 2] }, { label: 'Fehlpässe', v: [-2, -1, 0, 1, 2], bad: true }, { label: 'Kraftverbrauch', v: [-1, 0, 0, 1, 2], bad: true }],
  width: [{ label: 'Flanken', v: [-2, -1, 0, 1, 2] }, { label: 'Kombinationen durch die Mitte', v: [2, 1, 0, -1, -2] }],
  cross: [{ label: 'Kopfballchancen', v: [-1, 0, 2] }, { label: 'Abschlüsse aus dem Rückraum', v: [2, 0, -1] }],
  dstyle: [{ label: 'Ballgewinne vorn', v: [-1, 0, 2] }, { label: 'Stabilität hinten', v: [2, 0, -1] }, { label: 'Konter des Gegners', v: [-2, 0, 2], bad: true }],
  marking: [{ label: 'Zweikampf am Mann', v: [2, 0] }, { label: 'Abgefangene Pässe', v: [0, 2] }, { label: 'Braucht Eingespieltheit', v: [0, 2], bad: true }],
  pressing: [{ label: 'Ballgewinne in der gegnerischen Hälfte', v: [-2, -1, 0, 1, 2] }, { label: 'Fehler im Aufbau des Gegners', v: [-1, -1, 0, 1, 2] }, { label: 'Kraftverbrauch', v: [-2, -1, 0, 1, 2], bad: true }, { label: 'Raum hinter der Abwehr', v: [-1, -1, 0, 1, 2], bad: true }],
  line: [{ label: 'Gegner im Abseits', v: [-2, -1, 0, 1, 2] }, { label: 'Raum hinter der Abwehr', v: [-2, -1, 0, 1, 2], bad: true }, { label: 'Distanzschüsse des Gegners', v: [2, 1, 0, -1, -2], bad: true }],
  hard: [{ label: 'Gewonnene Zweikämpfe', v: [-2, -1, 0, 1, 2] }, { label: 'Fouls und Karten', v: [-2, -1, 0, 1, 2], bad: true }],
  trap: [{ label: 'Gegner im Abseits', v: [0, 2] }, { label: 'Frei durch, wenn einer zu spät kommt', v: [0, 2], bad: true }],
  cpress: [{ label: 'Ballgewinne direkt nach Verlust', v: [0, 2] }, { label: 'Konter des Gegners', v: [0, -2], bad: true }, { label: 'Kraftverbrauch', v: [0, 1], bad: true }],
};
/** Wert für SignBoxes (grün = gut für dich). */
export const effectGood = (e: Effect, i: number): number => (e.bad ? -1 : 1) * (e.v[i] ?? 0);

/** Anweisungen, die mit `k` zusammenwirken (Fenster je Anweisung). */
export const WORKS_WITH: Record<InstrKey, InstrKey[]> = {
  style: ['dstyle', 'tempo', 'effort'], effort: ['pressing', 'tempo', 'cpress'], buildup: ['tempo', 'width', 'cross'], tempo: ['buildup', 'effort', 'style'],
  width: ['cross', 'buildup'], cross: ['width', 'buildup'], dstyle: ['pressing', 'line', 'style'], marking: ['line', 'trap', 'pressing'],
  pressing: ['line', 'effort', 'cpress'], line: ['pressing', 'trap', 'marking'], hard: ['effort', 'dstyle'], trap: ['line', 'marking'], cpress: ['pressing', 'effort', 'style'],
};

// --- Übersicht nach Dritteln ------------------------------------------------------------
const THIRD: Record<'att' | 'mid' | 'def', [InstrKey, (string | null)[]][]> = {
  att: [
    ['pressing', [null, null, null, 'Hohes Pressing: der Gegner wird früh gestört', 'Angriffspressing: die Abwehr des Gegners wird früh gestört']],
    ['width', ['Angriffe durch das Zentrum', 'Vorwiegend durch die Mitte', null, 'Öfter über die Flügel', 'Konsequent über die Flügel']],
    ['cross', ['Flanken flach in den Rückraum', 'Flanken gemischt', 'Flanken hoch auf den Kopf']],
    ['style', ['Vorn auf den schnellen Ball warten', 'Vorn mit wenigen Leuten', null, 'Viele Spieler gehen mit nach vorn', 'Fast alle gehen mit nach vorn']],
  ],
  mid: [
    ['tempo', ['Sehr ruhiges Tempo, Ball laufen lassen', 'Ruhiges Tempo', 'Normales Tempo', 'Schnelles Tempo, kurze Wege', 'Mit jedem Ball nach vorn']],
    ['cpress', ['Nach Ballverlust: ordnen', 'Nach Ballverlust: sofort nachsetzen']],
    ['dstyle', ['Gegen den Ball zurückziehen', null, 'Gegen den Ball nach vorn verteidigen']],
    ['effort', ['Kräfte sparen', 'Etwas zurückgenommen', null, 'Hoher Einsatz', 'Volle Kraft']],
  ],
  def: [
    ['buildup', ['Kurzer Aufbau von hinten', 'Aufbau gemischt', 'Lange Bälle aus der Abwehr']],
    ['line', ['Sehr tiefe Abwehrlinie', 'Tiefe Abwehrlinie', 'Abwehrlinie normal hoch', 'Hohe Abwehrlinie', 'Sehr hohe Abwehrlinie']],
    ['trap', [null, 'Abseitsfalle an']],
    ['marking', ['Manndeckung', 'Raumdeckung']],
    ['hard', ['Sehr faire Zweikämpfe', 'Faire Zweikämpfe', null, 'Harte Zweikämpfe', 'Kompromisslos in den Zweikämpfen']],
  ],
};
export const THIRD_LABEL = { att: 'Angriffsdrittel', mid: 'Mittleres Drittel', def: 'Aufbaudrittel' } as const;
/** Stichpunkte je Drittel (höchstens drei). */
export function thirdsOf(t: Tactics, year: number, show: (k: InstrKey) => boolean): Record<'att' | 'mid' | 'def', string[]> {
  const st = instructionState(effectiveTactics(t, year)!, year);
  const out = { att: [] as string[], mid: [] as string[], def: [] as string[] };
  for (const z of ['att', 'mid', 'def'] as const) {
    for (const [k, txt] of THIRD[z]) { if (!show(k)) continue; const s = txt[st[k].i]; if (s && out[z].length < 3) out[z].push(s); }
  }
  return out;
}

/** Eine Wirkung in der Übersicht: −2 … +2 aus deiner Sicht (grün = hilft dir), mit den Wahlen, die sie auslösen. */
export interface ThirdEffect { label: string; v: number; why: string[] }
/**
 * Wirkung je Drittel (Box „Übersicht“, Wahl Pascal 13.12.2026: Mockup 05): die Wirkungen der Anweisungen
 * des Drittels wie im Fenster je Anweisung (EFFECTS), gleiche Wirkungen zusammengezählt (gedeckelt auf ±2),
 * die stärksten zuerst. Kraftverbrauch steht nicht hier, sondern bei Energieverlust/Müde ab.
 */
export function thirdEffects(t: Tactics, year: number, show: (k: InstrKey) => boolean, max = 3): Record<'att' | 'mid' | 'def', ThirdEffect[]> {
  const st = instructionState(effectiveTactics(t, year)!, year);
  const out = { att: [] as ThirdEffect[], mid: [] as ThirdEffect[], def: [] as ThirdEffect[] };
  // Gleiche Wirkung aus zwei Dritteln (z. B. „Konter des Gegners“ aus beiden Mentalitäten) nur einmal, im ersten Drittel.
  const seen = new Map<string, { v: number; why: string[]; order: number }>();
  const maps = { att: new Map(), mid: new Map(), def: new Map() } as Record<'att' | 'mid' | 'def', Map<string, { v: number; why: string[]; order: number }>>;
  for (const z of ['att', 'mid', 'def'] as const) {
    const by = maps[z];
    THIRD[z].forEach(([k], order) => {
      if (!show(k)) return;
      const d = INSTR_BY_KEY[k], i = st[k].i;
      for (const e of EFFECTS[k]) {
        if (e.label === 'Kraftverbrauch') continue;
        const v = effectGood(e, i);
        if (!v) continue;
        const why = `${d.section === 'gegen' && d.label === 'Mentalität' ? 'Gegen den Ball' : d.label}: ${d.opts[i]?.label ?? ''}`;
        const cur = seen.get(e.label);
        if (cur) { cur.v += v; if (!cur.why.includes(why)) cur.why.push(why); }
        else { const x = { v, why: [why], order }; seen.set(e.label, x); by.set(e.label, x); }
      }
    });
  }
  for (const z of ['att', 'mid', 'def'] as const) {
    const by = maps[z];
    out[z] = [...by.entries()].map(([label, x]) => ({ label, v: Math.max(-2, Math.min(2, x.v)), why: x.why, order: x.order }))
      .filter((x) => x.v !== 0)
      .sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || a.order - b.order)
      .slice(0, max).map(({ label, v, why }) => ({ label, v, why }));
  }
  return out;
}

/** Kurztitel „Mentalität mit/gegen den Ball“ für Kacheln. */
export const tileLabel = (k: InstrKey): string => INSTR_BY_KEY[k].label;
