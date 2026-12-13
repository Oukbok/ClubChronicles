// =============================================================================
// SPIELERFAMILIEN (Wunsch Pascal 12/2026): Hört eine Vereinslegende auf, kann ihr
// Sohn Jahre später in der eigenen Jugend auftauchen – mit dem Namen des Vaters,
// ähnlicher Position, Größe, Fuß, Charakter und etwas vom Talent.
// -----------------------------------------------------------------------------
// • Legende = beim Karriereende mind. LEGEND_APPS Pflichtspiele für den eigenen
//   Verein (oder LEGEND_APPS_STAR bei Spitzenstärke ≥ 80), Stationen-Zählung.
// • Am Karriereende wird festgelegt, ob ein fußballverrückter Sohn existiert
//   (fest aus der Spieler-ID, kein Spielzufall), mit Vorname und Geburtsjahr.
// • Zum 1. Juli tritt er mit 7 Jahren (spätestens 15) der Jugend des Vereins bei
//   (`familiesYearly` aus dayYouthIntake.ts). Mit 15 meldet sich der Jugendleiter.
// • Spielerfeld `Player.father` (optional) → Zeichen im Profil (ProfileMarks).
// Optionales `game.families` (Liste offener und erledigter Söhne). Alte Spielstände
// brauchen keine Migration.
// =============================================================================
import type { Player, Position } from '../types';
import { YOUTH_ENTRY_AGE } from '../types';
import type { Game } from './state';
import { hashSeed } from './state';
import { mulberry32 } from '../engine/leagues';
import { generateYouthPlayer } from '../engine/youth';
import { makeName, ORIGINS } from '../data/origins';
import { makeMessage, pushMessage } from '../engine/messages';
import { personaOf } from '../engine/persona';
import { LEGEND_APPS, LEGEND_APPS_STAR } from '../data/legacyRules';
import { addLegendShirt } from './legacy/museum';
import { personOf } from './person';
import { civilLast } from '../engine/nickname';

/** Letztes Alter, in dem der Sohn noch in die Jugend kommt. */
const LATEST_JOIN = 15;

/** Vater-Verweis am Spieler (Profil-Zeichen, Chronik). */
export interface FatherRef {
  /** Spieler-ID des Vaters (Profil eingefroren, game/formerPlayers.ts). */
  id: string;
  name: string;
  /** Pflichtspiele des Vaters für den Verein. */
  apps: number;
  clubId: string;
}

/** Ein Sohn einer Legende, der (noch) nicht in der Jugend ist. */
export interface FamilyKid {
  /** Vater-ID, Name, Pflichtspiele, Spitzenstärke */
  f: string; fn: string; a: number; pk: number;
  /** Verein, in dessen Jugend er kommt */
  c: string;
  /** Vorname, Nachname, Geburtsjahr */
  first: string; last: string; b: number;
  /** Erbe: Position, Nationalität, Herkunft, Gesicht, Größe, Fuß */
  pos: Position; nat: string; o?: string; face?: string; h: number; foot: Player['preferredFoot'];
  /** Charakter des Vaters: Ehrgeiz, Loyalität, Geld, Heimat, Rampenlicht, Familie, Professionalität, Ehrgeiz (Entwicklung) */
  ch?: number[];
  /** Jugendspieler-ID nach dem Eintritt; fehlt = wartet noch. */
  id?: string;
  /** Hinweis mit 15 gesendet */
  t15?: 1;
}

export interface FamiliesState { v: 1; kids: FamilyKid[] }

type G = Game & { families?: FamiliesState };

export function familiesOf(g: Game): FamiliesState {
  const gg = g as G;
  return (gg.families ??= { v: 1, kids: [] });
}

/** Pflichtspiele eines Spielers für einen Verein (aus den Stationen). */
export function appsFor(p: Player, clubId: string): number {
  let n = 0;
  for (const s of p.history?.stations ?? []) if (s.clubId === clubId) n += s.appearances ?? 0;
  // Laufende Saison steht erst nach `closeSeason` (engine/history.ts) in den Stationen – danach ist seasonStats leer.
  if (p.clubId === clubId) n += p.seasonStats?.appearances ?? 0;
  return n;
}

/** Benachbarte Positionen für den Sohn, der nicht ganz wie der Vater spielt. */
const NEAR: Partial<Record<Position, Position[]>> = {
  TW: ['TW'], IV: ['IV', 'LV', 'RV'], LIB: ['IV'], LV: ['LV', 'LM', 'IV'], RV: ['RV', 'RM', 'IV'],
  DM: ['DM', 'ZM', 'IV'], ZM: ['ZM', 'OM', 'DM'], OM: ['OM', 'ZM', 'HS'], LM: ['LM', 'LA', 'LV'], RM: ['RM', 'RA', 'RV'],
  LA: ['LA', 'LM', 'MS'], RA: ['RA', 'RM', 'MS'], HS: ['HS', 'MS', 'OM'], MS: ['MS', 'HS'],
};

/**
 * Am Karriereende (game/archive.ts `archiveRetired`): Ist der Spieler eine Legende
 * des eigenen Vereins, wird festgelegt, ob ein Sohn nachkommt.
 */
export function noteLegendRetired(g: Game, p: Player, date: string, notify = true): void {
  const clubId = g.managedClubId;
  if (!clubId || p.isYouth) return;
  const apps = appsFor(p, clubId);
  const peak = Math.max(p.overall, ...(p.development?.abilityHistory ?? []).map((h) => h.ability));
  if (apps < LEGEND_APPS && !(apps >= LEGEND_APPS_STAR && peak >= 80)) return;
  // Sein letztes Trikot kommt ins Vereinsmuseum (game/legacy/museum.ts).
  addLegendShirt(g, clubId, p, apps, peak, date, g.season, notify);
  const st = familiesOf(g);
  if (st.kids.some((k) => k.f === p.id)) return;
  const r = mulberry32(hashSeed(`familie|${p.id}`));
  const chance = 0.4 + (apps >= 300 ? 0.15 : 0) + (peak >= 85 ? 0.1 : 0);
  const year = Number(date.slice(0, 4));
  const fatherBorn = Number((p.dateOfBirth ?? `${year - 33}`).slice(0, 4));
  const yes = r() < chance;
  // Geburt: Vater 26–40 Jahre alt, nicht in der Zukunft über 3 Jahre hinaus.
  const born = Math.min(year + 3, fatherBorn + 26 + Math.floor(r() * 15));
  if (!yes || year - born > LATEST_JOIN) {
    if (notify) pushLegendMessage(g, p, apps, date, null);
    return;
  }
  const origin = ORIGINS[p.origin ?? ''] ?? ORIGINS.de ?? Object.values(ORIGINS)[0];
  const first = makeName(origin, r, born).firstName;
  const near = NEAR[p.naturalPosition] ?? [p.naturalPosition];
  const pos = r() < 0.6 ? p.naturalPosition : near[Math.floor(r() * near.length)];
  const kid: FamilyKid = {
    f: p.id, fn: p.fullName, a: apps, pk: peak, c: clubId,
    first, last: civilLast(p), b: born, pos, nat: p.nationality, o: p.origin, face: p.face,
    h: Math.round(p.height + (r() - 0.5) * 10), foot: p.preferredFoot,
    ch: fatherCharacter(p),
  };
  st.kids.push(kid);
  if (notify) pushLegendMessage(g, p, apps, date, kid);
}

function fatherCharacter(p: Player): number[] {
  const fp = personaOf(p);
  const d = p.development as unknown as Record<string, number | undefined>;
  return [fp.ehrgeiz, fp.loyalitaet, fp.geld, fp.heimat, fp.rampenlicht, fp.familie, d.professionalism ?? 50, d.ambition ?? 50].map((x) => Math.round(x));
}

function pushLegendMessage(g: Game, p: Player, apps: number, date: string, kid: FamilyKid | null): void {
  const club = g.clubs[g.managedClubId];
  const year = Number(date.slice(0, 4));
  const kidLine = !kid ? ''
    : kid.b > year ? `\n\nAuf dem Abschiedsfoto steht seine Frau mit rundem Bauch neben ihm. „Wenn es ein Junge wird, kriegt er die ersten Schuhe von mir“, sagt er.`
      : `\n\nAuf dem Rasen läuft sein Sohn ${kid.first} (${year - kid.b === 0 ? 'wenige Monate' : `${year - kid.b} ${year - kid.b === 1 ? 'Jahr' : 'Jahre'}`}) mit einem viel zu großen Trikot hinter ihm her. Vielleicht sieht man den Namen ${kid.last} irgendwann wieder auf dem Spielberichtsbogen.`;
  pushMessage(personOf(g).messages, makeMessage({
    date, category: 'milestone', from: 'Vereinschronist',
    subject: `Abschied einer Legende: ${p.fullName}`,
    shortText: `${apps} Pflichtspiele für ${club?.name ?? 'den Verein'}.`,
    bodyText: `${p.fullName} beendet seine Laufbahn. ${apps} Pflichtspiele für ${club?.name ?? 'uns'} – er gehört zu den Großen des Vereins.${kidLine}`,
  }));
}

/** Zum 1. Juli: Söhne mit 7 (spätestens 15) treten der Jugend bei; mit 15 ein Bericht. */
export function familiesYearly(g: Game, today: string): void {
  const st = (g as G).families;
  if (!st?.kids.length) return;
  const year = Number(today.slice(0, 4));
  for (const k of st.kids) {
    const age = year - k.b;
    if (!k.id) {
      if (age < YOUTH_ENTRY_AGE || age > LATEST_JOIN + 2) continue;
      const club = g.clubs[k.c];
      if (!club) continue;
      joinKid(g, k, today, age);
      continue;
    }
    const p = g.youthPlayers[k.id] ?? g.players[k.id];
    if (!p || k.t15 || age < 15 || k.c !== g.managedClubId || p.clubId !== k.c) continue;
    k.t15 = 1;
    const lo = p.scoutedPotentialMin ?? p.potentialStars, hi = p.scoutedPotentialMax ?? p.potentialStars;
    const good = hi >= 3.5;
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'training', from: 'Leiter Jugendakademie',
      subject: `${p.fullName} – der Sohn von ${k.fn}`,
      shortText: good ? 'Die Trainer sehen den Vater in ihm.' : 'Noch steht er im Schatten des Vaters.',
      bodyText: `${p.fullName} ist jetzt ${age}. ${good
        ? `Wer ${k.fn} noch spielen sah, erkennt die Bewegungen wieder. Unsere Scouts schätzen sein Potenzial auf ${lo.toFixed(1)} bis ${hi.toFixed(1)} Sterne.`
        : `Der Name ist groß, die Beine sind es noch nicht. Unsere Scouts sehen ihn bei ${lo.toFixed(1)} bis ${hi.toFixed(1)} Sternen – aber Spätstarter gab es immer.`}`,
    }));
  }
  // Erledigte und verfallene Einträge nach 30 Jahren aufräumen (Profil trägt Player.father).
  st.kids = st.kids.filter((k) => year - k.b <= 30);
}

function joinKid(g: Game, k: FamilyKid, today: string, age: number): void {
  const club = g.clubs[k.c];
  const level = Math.max(1, club.infrastructure.youthAcademy ?? 1);
  // Talent: Spitzenstärke des Vaters schiebt das Potenzial leicht (Gene sind kein Versprechen).
  const potBias = k.pk >= 88 ? 0.6 : k.pk >= 84 ? 0.4 : k.pk >= 80 ? 0.25 : 0.1;
  const p = generateYouthPlayer(club.id, `fam_${k.f}`, today, level, Math.max(YOUTH_ENTRY_AGE, age), { positions: [k.pos], potBias, pool: 'talent' });
  p.firstName = k.first; p.lastName = k.last; p.fullName = `${k.first} ${k.last}`.trim(); delete p.birthName;
  p.dateOfBirth = `${k.b}${p.dateOfBirth.slice(4)}`;
  p.nationality = k.nat; if (k.o) p.origin = k.o; if (k.face) p.face = k.face;
  p.height = Math.max(160, Math.min(200, k.h)); p.preferredFoot = k.foot;
  p.clubId = club.id;
  // Charakter: Antriebe des Vaters, leicht verschoben.
  if (k.ch?.length === 8) {
    const c = k.ch;
    const r = mulberry32(hashSeed(`fam-pers|${k.f}`));
    const near = (v: number) => Math.round(Math.max(3, Math.min(97, v + (r() - 0.5) * 24)));
    // Heimat und Loyalität wachsen im Verein des Vaters eher noch.
    p.persona = { ...personaOf(p), ehrgeiz: near(c[0]), loyalitaet: near(c[1] + 8), geld: near(c[2]), heimat: near(c[3] + 8), rampenlicht: near(c[4]), familie: near(c[5]) };
    const d = p.development as unknown as Record<string, number>;
    d.professionalism = near(c[6]); d.ambition = near(c[7]);
  }
  p.father = { id: k.f, name: k.fn, apps: k.a, clubId: k.c };
  g.youthPlayers[p.id] = p;
  if (!club.youthPlayerIds.includes(p.id)) club.youthPlayerIds.push(p.id);
  k.id = p.id;
  if (k.c !== g.managedClubId) return;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'training', from: 'Leiter Jugendakademie',
    subject: `Ein bekannter Name in der Jugend: ${p.fullName}`,
    shortText: `Der Sohn von ${k.fn} spielt jetzt bei uns.`,
    bodyText: `${p.fullName} (${age}) trägt ab heute unser Trikot – wie sein Vater ${k.fn}, der ${k.a} Pflichtspiele für ${club.name} bestritt. Er spielt ${p.naturalPosition} und hat den Fuß des Vaters.\n\nÜber das Talent sagt der Name nichts: Die Scouts sehen ihn vorerst bei ${(p.scoutedPotentialMin ?? 1).toFixed(1)} bis ${(p.scoutedPotentialMax ?? 5).toFixed(1)} Sternen. Schau im Bereich „Jugend“ vorbei.`,
    relatedId: p.id,
  }));
}

/**
 * Ältere Spielstände (game/loadMigrations.ts): Legenden, die schon aufgehört haben
 * (eingefrorene Profile, game/formerPlayers.ts), bekommen still ihre Familie und ihr
 * Trikot im Museum. Idempotent: Entscheidung fest aus der ID, Doppelte werden erkannt.
 */
export function migrateFamilies(g: Game): void {
  if ((g as G).families || !g.managedClubId || (g as { simAutoManage?: boolean }).simAutoManage) return;
  const former = Object.values((g as { former?: { p?: Record<string, Player & { retiredOn?: string; leftAbroad?: boolean }> } }).former?.p ?? {});
  familiesOf(g);
  for (const p of former) {
    if (!p.retiredOn || p.leftAbroad) continue;
    noteLegendRetired(g, p, p.retiredOn, false);
  }
}

/** Vater eines Spielers (Profil). */
export function fatherOf(p: Player): FatherRef | undefined {
  return p.father;
}

/** Wartende Söhne für Anzeigen (Jugend, Chronik). */
export function waitingSons(g: Game): FamilyKid[] {
  return ((g as G).families?.kids ?? []).filter((k) => !k.id && k.c === g.managedClubId);
}
