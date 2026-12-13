// =============================================================================
// JUGEND BLEIBT BEI AUF- UND ABSTIEG (Wunsch Pascal: „Warum sollte die Jugend
// verfallen? Die Jugend soll sich bei Auf- und Abstieg nicht verändern.“)
// -----------------------------------------------------------------------------
// Wechselt ein Verein zwischen Sim-Verein (Weltjugend, game/worldYouth.ts) und
// vollem Kader (Jugendmannschaften `g.youthPlayers`), zieht seine Jugend mit –
// gleiche Namen, Gesichter, Nation, Jahrgang, Position, Stärke und Potenzial:
//  • Sim → voll (`adoptWorldYouth`, season.ts 5a nach `adoptWorldSquad`): U19/U17
//    (und unter 15-Jährige aus einem früheren vollen Kader) werden echte Jugend-
//    spieler (`<verein>_y_wy<n>`). Sie ersetzen die von `buildProClub` erzeugten
//    Jahrgänge, die sie abdecken; übrige erzeugte Jahrgänge füllen die Lücken
//    (Weltvereine führen nur U17/U19, darunter nur U19).
//  • voll → Sim (`youthToWorld`, season.ts 5b vor dem Löschen): jeder Jugendspieler
//    wird Weltjugend mit fester Identität (`f`), unter 15-Jährige ruhen in `k` und
//    rücken mit 15 in die U17. Auch DDR-Vereine ohne Weltkader behalten ihre Jugend
//    (syncWorldYouth lässt sie stehen; mit 19 gehen sie).
// Jede ID kommt genau einmal vor; Scouting-Berichte, Aufträge und Beobachtungslisten
// ziehen mit (`carryRefs`). Starspieler (`x` bzw. Legenden-IDs) bekommen einen
// Eintrag in `pm` (alte → neue ID, `promotedId`).
// Alter: Jahrgang 1. Juli – der Wechsel läuft vor dem Altern am 1. Juli; das Alter
// des vollen Spielers ist das der abgelaufenen Saison (= Saisonjahr der Weltjugend
// − Geburtsjahr), sein Geburtsjahr gleich.
// =============================================================================
import { generateYouthPlayer } from '../engine/youth';
import { academyLevelOf } from '../engine/youthAcademy';
import { baseMarketValue } from '../engine/clubEconomy';
import { originOfNat } from '../data/origins';
import { clampStars, potentialToStars, type Club, type Player } from '../types';
import type { Game } from './state';
import { WP_FIELD as W } from './worldPool';
import { addKeptYouth, carryRefs, detachClubYouth, type CarriedYouth } from './worldYouth';
import { legendIds } from './legendsGame';

const SKIP = new Set(['fitness', 'experience', 'workRate', 'leadership']);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Bezugsjahr des Alters eines vollen Jugendspielers (vor dem Altern am 1. Juli: Vorjahr). */
const refYear = (club: Club, year: number) => ((club.infrastructure.lastYouthIntakeYear ?? 0) >= year ? year : year - 1);

/** Weltjugend-Eintrag → voller Jugendspieler mit gleicher Identität und gleichen Werten. */
function fullFromWorld(g: Game, club: Club, c: CarriedYouth, ref: number, date: string): Player {
  const { e, w } = c;
  const age = clamp(ref - e.born, 7, 19);
  const p = generateYouthPlayer(club.id, `wy${e.n}`, date, Math.max(1, academyLevelOf(club)), age, { positions: [e.pos] });
  const o = originOfNat(w[W.nat]);
  p.firstName = w[W.first]; p.lastName = w[W.last]; p.fullName = `${w[W.first]} ${w[W.last]}`.trim(); delete p.birthName; // Name kommt aus dem Weltjugend-Eintrag
  p.nationality = w[W.nat]; p.face = w[W.face];
  if (o) p.origin = o.id;
  p.dateOfBirth = `${e.born}${p.dateOfBirth.slice(4)}`;
  p.age = age;
  p.preferredFoot = w[W.foot] === 1 ? 'left' : w[W.foot] === 2 ? 'both' : 'right';
  p.height = w[W.height];
  p.naturalPosition = e.pos;
  // Werte: Attribute um den Abstand verschieben, Stärke/Potenzial genau übernehmen.
  const d = e.ov - p.overall;
  const a = p.attributes as unknown as Record<string, number>;
  if (d) for (const k of Object.keys(a)) if (!SKIP.has(k) && typeof a[k] === 'number') a[k] = clamp(a[k] + d, 1, 99);
  p.overall = e.ov;
  p.positionRatings = { [e.pos]: e.ov } as Player['positionRatings'];
  const pot = Math.max(e.ov, e.pot);
  const oldStars = p.potentialStars;
  p.development.currentAbility = e.ov;
  p.development.potentialAbility = pot;
  p.development.basePotential = pot;
  p.development.abilityHistory = [{ date, ability: e.ov }];
  p.potentialStars = clampStars(potentialToStars(pot));
  const sh = p.potentialStars - oldStars;
  p.scoutedPotentialMin = Math.min(p.potentialStars, clampStars((p.scoutedPotentialMin ?? oldStars) + sh));
  p.scoutedPotentialMax = Math.max(p.potentialStars, clampStars((p.scoutedPotentialMax ?? oldStars) + sh));
  p.contract.transferValue = Math.min(p.contract.transferValue, baseMarketValue(p));
  return p;
}

/**
 * Sim → voll (season.ts 5a, nach `buildProClub`/`adoptWorldSquad`): Jugend des Weltvereins übernehmen.
 * Rückgabe: Zahl der übernommenen Spieler (0 = keine Weltjugend, erzeugte Jugend bleibt).
 */
export function adoptWorldYouth(g: Game, club: Club, year: number, country = 'Deutschland'): number {
  const list = detachClubYouth(g, club.id, country);
  if (!list.length) return 0;
  const ref = refYear(club, year);
  const date = `${year}-07-01`;
  // Erzeugte Jahrgänge ersetzen, die die Weltjugend abdeckt; Lücken (jüngere Jahrgänge, U17 unterhalb der
  // 2. Liga, Kinder ohne Nachwuchs im Sim) bleiben gefüllt – wie es auch das Laden (loadMigrations, Jahrgänge 7–16) verlangt.
  const ages = new Set(list.map((c) => clamp(ref - c.e.born, 7, 19)));
  const drop = new Set(club.youthPlayerIds.filter((id) => { const p = g.youthPlayers[id]; return !p || ages.has(p.age); }));
  for (const id of drop) delete g.youthPlayers[id];
  club.youthPlayerIds = club.youthPlayerIds.filter((id) => !drop.has(id));
  const pm = (g.worldYouth!.pm ??= {});
  for (const c of list) {
    const p = fullFromWorld(g, club, c, ref, date);
    if (g.youthPlayers[p.id]) continue; // nie doppelt
    g.youthPlayers[p.id] = p;
    club.youthPlayerIds.push(p.id);
    carryRefs(g, c.e.id, p.id);
    if (c.star) { pm[c.e.id] = p.id; if (g.worldYouth!.x) delete g.worldYouth!.x[c.e.n]; }
  }
  if (!Object.keys(pm).length) delete g.worldYouth!.pm;
  return list.length;
}

/**
 * voll → Sim (season.ts 5b, bevor Spieler und Jugend gelöscht werden): Jugendspieler werden Weltjugend.
 * Rückgabe: Zahl der übernommenen Spieler.
 */
export function youthToWorld(g: Game, club: Club): number {
  const ys = g.worldYouth;
  if (!ys || club.id.startsWith('res-') || club.id.startsWith('am')) return 0;
  const legends = g.legends2?.on ? legendIds(g) : null;
  let n = 0;
  for (const id of club.youthPlayerIds) {
    const p = g.youthPlayers[id];
    if (!p || p.clubId !== club.id || p.loan) continue;
    const born = Number(p.dateOfBirth.slice(0, 4)) || ys.year - p.age;
    const nid = addKeptYouth(g, club.id, {
      born, pos: p.naturalPosition, ov: Math.round(p.overall), pot: Math.round(Math.max(p.overall, p.development?.potentialAbility ?? p.overall)),
      first: p.firstName, last: p.lastName, nat: p.nationality || 'GER', face: p.face ?? 'mitteleuropa',
      foot: p.preferredFoot === 'left' ? 1 : p.preferredFoot === 'both' ? 2 : 0, height: p.height || 178,
    });
    if (!nid) continue;
    carryRefs(g, id, nid);
    if (legends?.has(id)) (ys.pm ??= {})[id] = nid;
    n++;
  }
  return n;
}
