// =============================================================================
// ROLLEN IM KADER — reine Rechnung (ohne Spielstand)
// -----------------------------------------------------------------------------
// Wunsch Pascal: „Integriere Forderungen über Versprechen in die Vertrags-
// verhandlungen, z. B. Stammspieler, Starspieler, Auswechselspieler, Backup …
// Wenn andere gute Spieler im Verein sind, die besser sind, akzeptiert der
// Spieler, wenn er weniger spielt. Auch die Performance soll berücksichtigt
// werden. Aber Spieler möchten dennoch Chancen bekommen.“
//
// Sechs Rollen-Stufen mit messbarer Erwartung (Anteil der möglichen Einsatz-
// minuten, verletzt/gesperrt verpasste Spiele zählen nicht):
//   Starspieler 80 % · Stammspieler 62 % · Rotationsspieler 40 % ·
//   Einwechselspieler 20 % · Perspektivspieler 10 % · Ersatzspieler 3 %
//   (Bankrollen nach Auswechselregel der Zeit: bis 1994/95 × 0,6, Rotation 30 %;
//   Ersatzspieler ab 2020/21 × 1,15 – `roleNeed`). Kalibrierung 11/2026 mit Quellen
//   (Minutenanteile der Stammelf, Einwechslungen je Spiel): docs/research/player-development.md.
// Hier stehen:
//   • `deriveRole` – welche Rolle die Lage im Kader hergibt (Rang in der
//     Positionsgruppe, Abstand zur ersten Elf),
//   • `roleDemand` – was er in der Verhandlung fordert und was er gerade noch
//     hinnimmt, mit Gründen in Worten (Konkurrenz, Leistung, Charakter, Alter),
//   • `rolePoints` – Wert einer angebotenen Rolle in % des fairen Gehalts
//     (höhere Rolle = weniger Gehalt nötig, zu kleine Rolle kostet Aufschlag),
//   • `roleSatTarget` – Zufriedenheit mit der Rolle aus Spielzeit gegen
//     Erwartung, Leistung, Konkurrenz und Charakter,
//   • `roleVerdict` – Saisonbilanz: gehalten / verfehlt / entschuldigt.
// Spielablauf: game/squadRolesGame.ts. Alles deterministisch.
// =============================================================================
import type { Player, Position } from '../types';
import { GROUP_OF, type PosGroup } from './aiManager';

import { decSep } from '../i18n';
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type RoleKey = 'star' | 'key' | 'rotation' | 'sub' | 'prospect' | 'backup';
/** Aufsteigend nach Spielzeit. */
export const ROLE_ORDER: RoleKey[] = ['backup', 'prospect', 'sub', 'rotation', 'key', 'star'];
/** Anzeige-Reihenfolge (größte Rolle zuerst). */
export const ROLE_SHOW: RoleKey[] = ['star', 'key', 'rotation', 'sub', 'prospect', 'backup'];

export interface RoleDef {
  key: RoleKey;
  label: string;
  /** Kurzform für enge Spalten. */
  short: string;
  desc: string;
  /** Erwarteter Anteil der möglichen Einsatzminuten. */
  need: number;
  /** Erwarteter Anteil an Startelf-Einsätzen (Anzeige). */
  starts: number;
}
export const ROLE_DEF: Record<RoleKey, RoleDef> = {
  star: { key: 'star', label: 'Starspieler', short: 'Star', desc: 'Gesicht der Mannschaft – spielt immer, wenn er fit ist.', need: 0.8, starts: 0.85 },
  key: { key: 'key', label: 'Stammspieler', short: 'Stamm', desc: 'Gehört zur ersten Elf, fehlt nur bei Schonung.', need: 0.62, starts: 0.65 },
  rotation: { key: 'rotation', label: 'Rotationsspieler', short: 'Rotation', desc: 'Spielt regelmäßig im Wechsel mit anderen.', need: 0.4, starts: 0.4 },
  sub: { key: 'sub', label: 'Einwechselspieler', short: 'Joker', desc: 'Kommt oft von der Bank, ab und zu von Anfang an.', need: 0.2, starts: 0.15 },
  prospect: { key: 'prospect', label: 'Perspektivspieler', short: 'Talent', desc: 'Junges Talent: bekommt Einsätze zum Lernen, keine Garantie.', need: 0.1, starts: 0.05 },
  backup: { key: 'backup', label: 'Ersatzspieler', short: 'Ersatz', desc: 'Meist außerhalb des Spieltagskaders – spielt, wenn andere ausfallen, und erwartet wenig.', need: 0.03, starts: 0.02 },
};
export const roleIdx = (r: RoleKey): number => ROLE_ORDER.indexOf(r);

/**
 * Erwarteter Minutenanteil einer Rolle in der Saison `year`: Bankrollen hängen an der Zahl
 * der Auswechslungen (bis 1994/95 zwei, ab 1995/96 drei, ab 2020/21 fünf).
 */
export function roleNeed(r: RoleKey, year: number, gk = false): number {
  // Ersatztorwart (Wunsch Pascal: nur wer zugesagte Minuten nicht bekommt, wird unzufrieden): Torhüter
  // werden kaum ausgewechselt – die Nummer zwei weiß, dass er nur bei einem Ausfall spielt.
  if (gk && (r === 'backup' || r === 'prospect' || r === 'sub')) return 0;
  const n = ROLE_DEF[r].need;
  if (r === 'rotation') return year < 1995 ? 0.3 : n; // vor drei Auswechslungen wurde wenig rotiert
  if (r !== 'sub' && r !== 'prospect' && r !== 'backup') return n;
  // Je Einwechselspieler bleibt die Zeit mit fünf Wechseln etwa gleich (mehr Wechsel, aber auf mehr
  // Joker verteilt: 2,87 × ≈ 24 Min. ÷ 3 ≈ 4,26 × ≈ 24 Min. ÷ 5); nur Ersatzspieler kommen öfter dran.
  const f = year < 1995 ? 0.6 : year < 2020 || r !== 'backup' ? 1 : 1.15;
  return Math.round(n * f * 1000) / 1000;
}
export const roleAt = (i: number): RoleKey => ROLE_ORDER[clamp(Math.round(i), 0, ROLE_ORDER.length - 1)];
export const roleLabel = (r: RoleKey | undefined): string => (r ? ROLE_DEF[r].label : '—');
/** Bis zu welchem Alter die Rolle „Perspektivspieler“ passt. */
export const PROSPECT_MAX_AGE = 21;
/** Anteil der Erwartung, ab dem eine Rolle als erfüllt gilt (Toleranz für Formkrisen, Schonung). */
export const ROLE_TOLERANCE = 0.85;
/** Unter so vielen möglichen Spielen zählt die Saison nicht (lange verletzt, spät gekommen). */
export const ROLE_MIN_GAMES = 8;

/** Gespeicherte Rolle eines eigenen Spielers (optional am Spieler, game/squadRolesGame.ts). */
export interface PlayerRole {
  r: RoleKey;
  /** Herkunft: neg = Verhandlung (Zusage), talk = Gespräch (Zusage), set = im Gespräch festgelegt (kleiner, keine
   *  Zusage, bleibt bis zur nächsten Änderung), auto = vom Trainer zugeteilt (folgt monatlich seinem Plan). */
  src: 'neg' | 'talk' | 'set' | 'auto';
  /** Seit (ISO). */
  on: string;
  /** Saison der laufenden Messung. */
  season: string;
  /** Messung: [Spiele des Vereins, davon entschuldigt (verletzt/gesperrt/abgestellt), Startelf, Minuten, Einsätze]. */
  c: [number, number, number, number, number];
  /** Letzter gesehener Stand der Saisonstatistik [Einsätze, Startelf, Minuten]. */
  l: [number, number, number];
  /** Zufriedenheit mit der Rolle 0–100. */
  sat: number;
  /** Wochenverlauf der Zufriedenheit (höchstens 26 Werte). */
  w?: number[];
  /** Saisonbilanzen: [Startjahr, Rollen-Index, Minuten-%, Startelf-%, Zufriedenheit, Ergebnis 0 entschuldigt/1 erfüllt/2 Zusage verfehlt/3 verfehlt ohne Zusage]. */
  h?: [number, number, number, number, number, number][];
  /** Wechselwunsch wegen der Rolle gemeldet (Saison). */
  out?: string;
  /** Letztes Rollengespräch (ISO). */
  tk?: string;
  /** Mahnung in dieser Saison verschickt (Saison). */
  mid?: string;
}

/** Ist die Rolle eine Zusage (Vertrag oder Gespräch)? Nur Zusagen werden am Saisonende geprüft. */
export const isRolePromise = (src: PlayerRole['src'] | undefined): boolean => src === 'neg' || src === 'talk';

// -----------------------------------------------------------------------------
// Lage im Kader
// -----------------------------------------------------------------------------
/** Stammkräfte je Positionsgruppe in einer üblichen Elf. */
export const STARTERS: Record<PosGroup, number> = { TW: 1, IV: 2, RV: 1, LV: 1, ZM: 3, RF: 1, LF: 1, ST: 2 };

export interface SquadSpot {
  grp: PosGroup;
  /** Stammplätze der Gruppe. */
  n: number;
  /** Stärkere Spieler der Gruppe (Abstand > 1), stärkster zuerst. */
  better: { name: string; ov: number }[];
  /** Gleichwertige Spieler der Gruppe (Abstand ≤ 1). */
  close: { name: string; ov: number }[];
  /** Spieler der Gruppe vor ihm in der Rangfolge (stärker; bei Gleichstand fest nach ID). */
  ahead: number;
  /** Schnitt der besten Elf (ohne ihn). */
  xiAvg: number;
  /** Rang nach Stärke im ganzen Kader (1 = bester). */
  rank: number;
}

/** Lage eines Spielers in einem Kader (Kader ohne ihn oder mit ihm – er wird übersprungen). */
export function squadSpot(p: Pick<Player, 'id' | 'overall' | 'naturalPosition'>, squad: Pick<Player, 'id' | 'overall' | 'naturalPosition' | 'lastName'>[], starters?: Partial<Record<PosGroup, number>>): SquadSpot {
  const grp = GROUP_OF[p.naturalPosition as Position] ?? 'ZM';
  const others = squad.filter((x) => x.id !== p.id);
  const same = others.filter((x) => (GROUP_OF[x.naturalPosition as Position] ?? 'ZM') === grp).sort((a, b) => b.overall - a.overall);
  const better = same.filter((x) => x.overall > p.overall + 1).map((x) => ({ name: x.lastName, ov: x.overall }));
  const close = same.filter((x) => Math.abs(x.overall - p.overall) <= 1).map((x) => ({ name: x.lastName, ov: x.overall }));
  const ahead = same.filter((x) => x.overall > p.overall || (x.overall === p.overall && x.id < p.id)).length;
  const top = others.map((x) => x.overall).sort((a, b) => b - a).slice(0, 11);
  const xiAvg = top.length ? top.reduce((a, b) => a + b, 0) / top.length : p.overall;
  const rank = others.filter((x) => x.overall > p.overall).length + 1;
  return { grp, n: starters?.[grp] ?? STARTERS[grp] ?? 1, better, close, ahead, xiAvg, rank };
}

/** Rolle, die die Lage im Kader hergibt. */
export function deriveRole(p: Pick<Player, 'age' | 'overall'> & { pot?: number }, s: SquadSpot): RoleKey {
  const b = s.ahead;
  const gap = p.overall - s.xiAvg;
  let r: RoleKey;
  if (s.grp === 'TW') r = b === 0 ? (gap >= 5 && s.rank <= 2 ? 'star' : 'key') : 'backup';
  else if (b === 0 && (gap >= 5 || (s.rank === 1 && gap >= 3))) r = 'star';
  else if (b < s.n) r = 'key';
  else if (b < s.n + (s.grp === 'ZM' || s.grp === 'IV' ? 2 : 1)) r = 'rotation';
  else if (b < s.n + (s.grp === 'ZM' || s.grp === 'IV' ? 4 : 2)) r = 'sub';
  else r = 'backup';
  // Dünn besetzte Gruppe, aber klar schwächer als die erste Elf: höchstens Joker bzw. Ersatz.
  if (gap <= -14) r = 'backup';
  else if (gap <= -8 && roleIdx(r) > roleIdx('sub')) r = 'sub';
  // Junge Spieler mit Luft nach oben: Perspektive statt Bank.
  if (p.age <= PROSPECT_MAX_AGE && roleIdx(r) <= roleIdx('sub') && (p.pot ?? p.overall) >= p.overall + 5) r = 'prospect';
  return r;
}

// -----------------------------------------------------------------------------
// Forderung in der Verhandlung
// -----------------------------------------------------------------------------
export interface RolePerf {
  /** Mögliche Spiele (Vereinsspiele, ohne verletzt/gesperrt). */
  games: number;
  apps: number;
  /** Anteil der möglichen Minuten (0..1). */
  minShare: number;
  /** Durchschnittsnote (0–10, höher = besser), 0 = keine. */
  rating: number;
  /** Bezeichnung der Saison/des Vereins für den Text, z. B. „letzte Saison“. */
  when: string;
}
export interface RoleDemandIn {
  age: number;
  overall: number;
  pot: number;
  spot: SquadSpot;
  pe: { ehrgeiz: number; loyalitaet: number; geld: number; rampenlicht: number };
  perf?: RolePerf;
  /** Bisherige Rolle (Verlängerung) bzw. vereinbarte Rolle beim alten Verein. */
  current?: RoleKey;
  /** Gewicht der alten Zusage „Stammplatz“ aus den Wünschen (0..12). */
  stammW?: number;
  /** Saisonjahr (Bankrollen nach Zahl der Auswechslungen). */
  year?: number;
}
export interface RoleDemand {
  /** Rolle, die die Lage im Kader hergibt. */
  base: RoleKey;
  /** Seine Forderung. */
  want: RoleKey;
  /** Was er gerade noch hinnimmt (darunter wird es teuer). */
  min: RoleKey;
  /** Wichtigkeit 0–3. */
  w: number;
  /** Gründe in Worten, wichtigster zuerst. */
  reasons: string[];
  /** Kurzfassung der Konkurrenz (für die Hebel-Liste). */
  tag: string;
}

const names = (xs: { name: string }[]) => (xs.length === 1 ? xs[0].name : xs.length === 2 ? `${xs[0].name} und ${xs[1].name}` : `${xs[0].name}, ${xs[1].name} und weitere`);
const grade = (x: number) => x.toFixed(1).replace('.', decSep());

export function roleDemand(x: RoleDemandIn): RoleDemand {
  const s = x.spot;
  const base = deriveRole({ age: x.age, overall: x.overall, pot: x.pot }, s);
  const reasons: string[] = [];
  let want = roleIdx(base);
  // Konkurrenz auf der Position.
  const comp = s.better.slice(0, 2);
  if (s.better.length >= s.n) reasons.push(`${names(comp)} ${comp.length > 1 ? 'sind' : 'ist'} auf seiner Position stärker – er akzeptiert, dass er weniger spielt (${roleLabel(base)}).`);
  else if (s.better.length) reasons.push(`Nur ${names(comp)} ${comp.length > 1 ? 'sind' : 'ist'} auf seiner Position stärker – für die erste Elf reicht es (${roleLabel(base)}).`);
  else if (base === 'star') reasons.push(`Deutlich stärker als der Kader (${x.overall - Math.round(s.xiAvg) >= 0 ? '+' : ''}${Math.round(x.overall - s.xiAvg)} zur ersten Elf) – er erwartet, Starspieler zu sein.`);
  else reasons.push('Auf seiner Position ist niemand stärker – er sieht sich in der ersten Elf.');
  if (s.close.length && base !== 'star') reasons.push(`${names(s.close.slice(0, 2))} ${s.close.length > 1 ? 'sind' : 'ist'} gleichwertig – das wird ein Zweikampf.`);
  // Leistung der letzten bzw. laufenden Saison.
  const pf = x.perf;
  if (pf && pf.games >= 8) {
    if (pf.minShare >= 0.6 && pf.rating > 0 && pf.rating >= 6.0) {
      if (want < roleIdx('star') && s.better.length <= s.n) { want++; reasons.push(`${pf.when}: ${pf.apps} Einsätze, Note ${grade(pf.rating)} – mit diesem Selbstvertrauen will er mehr.`); }
      else reasons.push(`${pf.when}: ${pf.apps} Einsätze, Note ${grade(pf.rating)} – er weiß, was er kann.`);
    } else if ((pf.rating > 0 && pf.rating <= 4.4) || pf.minShare < 0.15) {
      reasons.push(`${pf.when}: ${pf.apps} Einsätze${pf.rating ? `, Note ${grade(pf.rating)}` : ''} – er weiß, dass er sich beweisen muss.`);
    }
  }
  // Bisherige Rolle: wer mehr gespielt hat als vereinbart, will die nächste Stufe.
  if (x.current && pf && pf.games >= 8) {
    const next = roleIdx(x.current) + 1;
    if (next < ROLE_ORDER.length && pf.minShare >= roleNeed(roleAt(next), x.year ?? 2000) && want < next) { want = next; reasons.push(`Spielte mehr als vereinbart (${roleLabel(x.current)}) – jetzt will er ${roleLabel(roleAt(next))} sein.`); }
  }
  // Charakter.
  const pe = x.pe;
  const amb = pe.ehrgeiz >= 70 || pe.rampenlicht >= 75;
  if (amb && want < roleIdx('star') && s.better.length <= s.n && x.age <= 31) { want++; reasons.push('Ehrgeizig – will mehr spielen, als seine Lage hergibt.'); }
  if ((x.stammW ?? 0) >= 8 && want < roleIdx('key')) { want = roleIdx('key'); reasons.push('Ein Stammplatz ist ihm besonders wichtig.'); }
  // Realismus: Starspieler nur, wer zur Spitze des Kaders gehört.
  if (want === roleIdx('star') && (x.overall < s.xiAvg + 2 || s.better.length > 0)) want = roleIdx('key');
  if (want === roleIdx('prospect') && x.age > PROSPECT_MAX_AGE) want = roleIdx('sub');
  // Was er hinnimmt.
  let min = want - 1;
  if (pe.ehrgeiz >= 75 && x.age >= 22 && x.age <= 30) { min = want; reasons.push('Besteht auf seinem Kaderstatus – darunter unterschreibt er nur für viel Geld.'); }
  if (pe.geld >= 72) { min = want - 2; reasons.push('Geld ist ihm wichtiger als der Kaderstatus.'); }
  if (x.age >= 32) { min--; reasons.push('Im Herbst der Karriere – nimmt einen niedrigeren Kaderstatus hin.'); }
  if (x.age <= 19) { min = Math.min(min, roleIdx('prospect')); reasons.push('Junges Talent – will Chancen, keine Garantie.'); }
  min = clamp(min, 0, want);
  let minR = roleAt(min);
  if (minR === 'prospect' && x.age > PROSPECT_MAX_AGE) minR = 'backup';
  const wantR = roleAt(want);
  // Wichtigkeit: beste Jahre, Ehrgeiz, große Rolle.
  const w = clamp(Math.round((pe.ehrgeiz - 35) / 22 + (x.age >= 22 && x.age <= 30 ? 0.6 : 0) + (want >= roleIdx('key') ? 0.6 : 0) - (pe.geld >= 72 ? 0.8 : 0)), 0, 3);
  const tag = s.better.length ? `${names(comp)} ${comp.length > 1 ? 'sind' : 'ist'} stärker` : base === 'star' ? 'klar der Beste' : 'niemand auf seiner Position stärker';
  return { base, want: wantR, min: minR, w, reasons, tag };
}

/**
 * Wert einer angebotenen Rolle in % des fairen Gehalts (0 = seine Forderung).
 * Mehr als gefordert hilft wenig – erst recht, wenn die Rolle über dem liegt,
 * was die Lage im Kader hergibt (er glaubt es dann nur bei hoher Glaubwürdigkeit).
 */
export function rolePoints(offer: RoleKey, d: RoleDemand, trust: number): number {
  const diff = roleIdx(offer) - roleIdx(d.want);
  let pts = 0;
  if (diff > 0) {
    const real = roleIdx(offer) <= roleIdx(d.base) + 1;
    pts += Math.min(diff, 2) * (1.2 + d.w * 0.6) * (real ? 1 : clamp(trust / 100, 0.2, 0.9));
  } else if (diff < 0) {
    pts -= Math.min(-diff, 3) * (3 + 2.5 * d.w);
    if (roleIdx(offer) < roleIdx(d.min)) pts -= 8 + 4 * d.w;
  }
  return pts;
}

// -----------------------------------------------------------------------------
// Messung, Zufriedenheit, Saisonbilanz
// -----------------------------------------------------------------------------
export interface RoleShare { avail: number; games: number; minShare: number; startShare: number; apps: number }
export function roleShare(c: PlayerRole['c']): RoleShare {
  const avail = Math.max(0, c[0] - c[1]);
  return { avail, games: c[0], minShare: avail ? clamp(c[3] / (avail * 90), 0, 1) : 0, startShare: avail ? clamp(c[2] / avail, 0, 1) : 0, apps: c[4] };
}

export interface RoleFactor { label: string; value: number }
export interface RoleSatIn {
  role: RoleKey;
  share: RoleShare;
  /** Durchschnittsnote der Saison (0 = keine). */
  rating: number;
  rated: number;
  /** Rolle, die die Lage im Kader gerade hergibt. */
  base: RoleKey;
  /** Ist die Rolle eine Zusage (Verhandlung/Gespräch)? */
  promised: boolean;
  pe: { ehrgeiz: number; loyalitaet: number };
  age: number;
  /** Saisonjahr. */
  year?: number;
  /** Torhüter (Ersatztorwart ohne Minuten-Erwartung, `roleNeed`). */
  gk?: boolean;
  /** Gehalt im Vergleich (Wunsch Pascal 12/2026): 0 = fair … 1 = mehrere Schwächere verdienen klar mehr. */
  wageEnvy?: number;
  /** Geldgier 0–100 (Persona), verstärkt den Gehaltsneid. */
  geld?: number;
}

/** Zielwert der Zufriedenheit mit der Rolle (0–100) mit Gründen. */
export function roleSatTarget(x: RoleSatIn): { value: number; why: RoleFactor[]; ratio: number } {
  const why: RoleFactor[] = [];
  const need = roleNeed(x.role, x.year ?? 2000, x.gk);
  if (x.share.avail < 4) return { value: 62, why: [{ label: 'Saison läuft erst an – noch zu wenige Spiele', value: 0 }], ratio: 1 };
  if (need <= 0) return { value: 66, why: [{ label: 'Ersatztorwart: spielt, wenn die Nummer eins ausfällt', value: 4 }], ratio: 1 };
  const ratio = clamp(x.share.minShare / need, 0, 2.5);
  // Wunsch Pascal: unzufrieden nur, wer seine zugesagten Minuten nicht bekommt. Bis zur Toleranz
  // (85 % der Erwartung) bleibt er zufrieden (≥ 62); erst klar darunter kippt die Stimmung.
  let v: number;
  if (ratio >= 1) v = 68 + Math.min(16, (ratio - 1) * 25);
  else if (ratio >= ROLE_TOLERANCE) v = 62 + ((ratio - ROLE_TOLERANCE) / (1 - ROLE_TOLERANCE)) * 6;
  else if (ratio >= 0.55) v = 44 + ((ratio - 0.55) / (ROLE_TOLERANCE - 0.55)) * 18;
  else v = 14 + ratio * 55;
  // Bankrollen wissen um ihren Platz: Enttäuschung fällt kleiner aus (Junge bis 20 sind geduldiger), ganz ohne Chance bleibt sie spürbar.
  // Ersatzspieler (meist außerhalb des Spieltagskaders) erwarten wenig: ohne Einsatz „geht so“, unzufrieden erst mit Ehrgeiz.
  if (v < 62 && roleIdx(x.role) <= roleIdx('sub')) v = 62 - (62 - v) * (x.role === 'sub' ? 0.8 : x.role === 'prospect' ? (x.age <= 20 ? 0.45 : 0.65) : x.age <= 20 ? 0.28 : 0.36);
  const playLabel = ratio >= 1.5 && roleIdx(x.role) <= roleIdx('rotation') ? 'Spielt deutlich mehr als vereinbart'
    : ratio >= 1 ? 'Spielzeit wie vereinbart' : ratio >= ROLE_TOLERANCE ? 'Knapp unter der Erwartung, im Rahmen' : ratio >= 0.5 ? 'Spielt zu selten für seinen Kaderstatus' : x.share.apps ? 'Kaum Einsätze' : 'Noch kein Einsatz';
  why.push({ label: playLabel, value: Math.round(v - 62) });
  const amb = 0.7 + x.pe.ehrgeiz / 170;
  let adj = 0;
  if (v < 62) {
    const deficit = (62 - v) * (amb - 1);
    if (Math.abs(deficit) >= 0.5) why.push({ label: x.pe.ehrgeiz >= 50 ? 'Ehrgeizig – nimmt es sich zu Herzen' : 'Gelassen – nimmt es hin', value: Math.round(-deficit) });
    adj -= deficit;
    // Leistung: Wer schwach spielt, sieht es eher ein; wer gut spielt, versteht es nicht.
    if (x.rated >= 4 && x.rating > 0 && x.rating <= 4.5) { const d = Math.min(8, (4.85 - x.rating) * 6.25); adj += d; why.push({ label: `Spielt selbst schwach (Note ${grade(x.rating)}) – sieht es ein`, value: Math.round(d) }); }
    else if (x.rated >= 4 && x.rating >= 6.1) { const d = Math.min(8, (x.rating - 5.8) * 7.5); adj -= d; why.push({ label: `Gute Noten (${grade(x.rating)}) – versteht nicht, warum er nicht mehr spielt`, value: -Math.round(d) }); }
    // Konkurrenz: Wer sieht, dass andere besser sind, murrt weniger – bei einer Zusage nur wenig.
    if (roleIdx(x.base) < roleIdx(x.role)) { const d = (62 - v - adj) * (x.promised ? 0.1 : 0.3); adj += d; if (d >= 0.5) why.push({ label: x.promised ? 'Weiß um die Konkurrenz, pocht aber auf die Zusage' : 'Sieht, dass andere auf seiner Position stärker sind', value: Math.round(d) }); }
    const loy = (x.pe.loyalitaet - 50) * 0.08;
    if (Math.abs(loy) >= 0.5) { adj += loy; why.push({ label: loy > 0 ? 'Loyal zum Verein' : 'Wenig Bindung an den Verein', value: Math.round(loy) }); }
  } else if (x.promised && ratio >= 1) { adj += 3; why.push({ label: 'Zusage wird eingehalten', value: 3 }); }
  // Weitere Ursachen (Wunsch Pascal 12/2026: etwas häufiger unzufrieden, aber realistisch):
  // • Rolle unter seiner Lage im Kader – wer sich für stärker hält als seine Rolle, murrt auch bei
  //   ordentlicher Spielzeit, je ehrgeiziger, desto mehr (nur Feldrollen bis Stammspieler).
  //   Gemessen an der Spielzeit, die seine vermeintliche Rolle bringen würde: Wer sie trotzdem bekommt, schweigt.
  const under = roleIdx(x.base) - roleIdx(x.role);
  const baseNeed = roleNeed(x.base, x.year ?? 2000, x.gk);
  const short = baseNeed > 0 ? clamp((0.9 - x.share.minShare / baseNeed) / 0.5, 0, 1) : 0;
  if (under > 0 && short > 0 && !x.gk && x.role !== 'prospect') {
    // „Mehr als vereinbart“ beeindruckt ihn dann nicht – er misst sich an der größeren Rolle.
    if (v > 66) { const cut = (v - 66) * short; v -= cut; why[0].value = Math.round(v - 62); }
    const d = Math.min(22, under * (5 + Math.max(0, x.pe.ehrgeiz - 35) / 5)) * short;
    if (d >= 0.5) { adj -= d; why.push({ label: `Hält sich für mehr als ${ROLE_DEF[x.role].label}`, value: -Math.round(d) }); }
  }
  // • Gehalt im Vergleich: Schwächere Mitspieler verdienen klar mehr – Geldgierige zählen nach.
  if ((x.wageEnvy ?? 0) > 0.05) {
    const d = Math.min(16, x.wageEnvy! * (5 + (x.geld ?? 50) / 9));
    if (d >= 0.5) { adj -= d; why.push({ label: 'Schwächere Mitspieler verdienen mehr als er', value: -Math.round(d) }); }
  }
  why.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { value: Math.round(clamp(v + adj, 5, 95)), why, ratio };
}

export type RoleVerdict = 'excused' | 'kept' | 'missed';
/** Saisonbilanz einer Rolle. */
export function roleVerdict(role: RoleKey, s: RoleShare, year = 2000, gk = false): RoleVerdict {
  if (s.avail < ROLE_MIN_GAMES) return 'excused';
  const ok = s.minShare >= roleNeed(role, year, gk) * ROLE_TOLERANCE && (role !== 'star' || s.startShare >= 0.7);
  return ok ? 'kept' : 'missed';
}

/**
 * Wie dringend braucht ein Spieler Minuten für seine Rolle? 0 = im Soll … 1 = gar keine (nur
 * eigener Kader mit gespeicherter Rolle, ab vier möglichen Spielen). Für den Trainer im Spiel
 * (engine/match/sim.ts): bei gleich guten Einwechselspielern bekommt der Hungrige den Vorzug,
 * in entschiedenen Spielen auch einmal mehr.
 */
export function minutesHunger(p: Pick<Player, 'role' | 'naturalPosition'>, year: number): number {
  const r = p.role;
  if (!r) return 0;
  const s = roleShare(r.c);
  if (s.avail < 4) return 0;
  const need = roleNeed(r.r, year, p.naturalPosition === 'TW');
  if (need <= 0) return 0;
  return clamp(1 - s.minShare / need, 0, 1);
}

/** Zufriedenheit in Worten. */
/** Anteil als Bereich statt fester Zahl (Wunsch Pascal 12/2026), z. B. 0,8 → „70–90 %“. */
export function shareRange(x: number): string {
  const c = Math.round(Math.max(0, Math.min(1, x)) * 20) * 5;
  return `${Math.max(0, c - 10)}–${Math.min(100, c + 10)} %`;
}

export function satWord(v: number): string {
  return v >= 75 ? 'sehr zufrieden' : v >= 60 ? 'zufrieden' : v >= 45 ? 'geht so' : v >= 30 ? 'unzufrieden' : 'verärgert';
}
export function satTone(v: number): 'good' | 'ok' | 'warn' | 'bad' {
  return v >= 60 ? 'good' : v >= 45 ? 'ok' : v >= 30 ? 'warn' : 'bad';
}
