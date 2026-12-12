// =============================================================================
// Spielerinfo-Box im Transfermarkt (Wunsch Pascal, Mockup „#8“): alle Anzeigedaten
// eines Spielers aus Sicht deines Vereins in einer reinen Funktion. Nichts wird am
// Spielstand geändert; alles hängt vom vorhandenen Kenntnisstand ab (game/playerPool.ts
// `knowledge`) – die Box verrät nie mehr, als dein Stab weiß.
//
//   marketInfoFor(g, playerId, row?, info?) → MarketInfoBox | null
//
// Bausteine: Schätzung/Empfehlung (game/marketView.ts), Charakter (game/characterView.ts)
// + drei sichtbare mentale Attribute in Stufen, Scout-Punkte (Stärken/Schwächen wie der
// Reiter „Bericht“, Interesse/Gehaltsforderung wie der Reiter „Wünsche“), Vertragslage
// (Bosman/Vorvertrag wie game/transferTalks.ts `startTalk`) und die beiden Verhandlungsknöpfe.
// =============================================================================
import { needsWorkPermit, workPermitOf } from '../engine/registration';
import type { Player } from '../types';
import { shownPlayer } from './knowledge';
import type { Game } from './state';
import { poolRowOf, type PoolRow } from './playerPool';
import { marketInfoRows, rowsFor, type MarketInfo, type Recommendation, type StarRange } from './marketView';
import { characterViewOf, ROUGH_FROM, EXACT_FROM, type CharacterAccuracy } from './characterView';
import { LEVEL_WORDS, levelOf } from '../data/characterWords';
import { ATTR_INFO } from '../data/attributeInfo';
import { hash01 } from '../engine/transferMarket';
import { interestText } from '../engine/playerWishes';
import { bosmanActive, monthsLeft } from '../engine/contractTalks';
import { HISTORY } from '../data/history';
import { talkBlocker, talkFor, sellerOf } from './transferTalks';
import { rowTalkBlocker } from './talentTransfer';
import { wishesFor } from './playerWishesGame';
import { worldPreviewPlayer, worldClubInfo } from './worldPool';
import { activeJob, queuedJob, scoutSlots, busySlots } from './scoutingGame';
import { listOf } from './watchlist';
import { ATTR_DE, strengthsWeaknesses } from '../components/player/shared';
import { MON_FULL } from '../ui/format';
import { attrLabel } from '../data/attrNames';
import { t as tt, tr, tx } from '../i18n';

export type Tone = 'good' | 'mid' | 'bad' | 'unknown';
export interface InfoTile { key: string; label: string; word: string; tone: Tone; info: string;
  /** Stufe 1–5 (bei grober Kenntnis Spanne bis `hi`) für die Kästchen-Skala; fehlt = unbekannt. */
  lv?: number; hi?: number }
export interface ScoutPoint { kind: '+' | '-' | 'o'; text: string }
/** Zeile im Preisblock: Spanne (Ablöse = 1975-Basis, Gehalt = Wochengehalt 1975-Basis) oder Text. */
export interface PriceLine { label: string; kind: 'fee' | 'wage' | 'text'; lo?: number; hi?: number; text?: string }
/** Verhandlungsknopf: `club` = Vereinsgespräch, `player` = Spielergespräch/Vorvertrag, `talk` = laufendes Gespräch öffnen. */
export interface DealButton { label: string; sub: string; look: 'primary' | 'navy' | 'off'; action: 'club' | 'player' | 'talk' | null; tip?: string }
export type DealMode = 'normal' | 'expiring' | 'oldExpiring' | 'free';
export interface ScoutState { state: 'idle' | 'running' | 'queued' | 'full'; tip: string }

export interface MarketInfoBox {
  id: string;
  row: PoolRow;
  player?: Player;
  name: string;
  age: number;
  nat: string;
  clubId: string;
  /** Statusmarken (höchstens zwei), z. B. „Transferliste“. */
  status: string[];
  k: number;
  rec: Recommendation;
  strength: { lo: number; hi: number; mid: number; exact: boolean };
  potential: StarRange;
  /** Charakter und Einstellung: fünf Charakterwerte + drei mentale Attribute. */
  tiles: InfoTile[];
  scout: ScoutPoint[];
  mode: DealMode;
  price: PriceLine[];
  club: DealButton;
  pl: DealButton;
  note: string | null;
  /** Arbeitserlaubnis (nur wenn der Spieler im Heimatland eine braucht): Kurzfassung + Aufschlüsselung. */
  permit: { ok: boolean; short: string; brief: string; lines: string[] } | null;
  talkId: string | null;
  watched: boolean;
  /** Name der Beobachtungsliste, in der er steht (game/watchlist.ts). */
  watchList: string | null;
  scouting: ScoutState;
}

const toneOf = (lo: number, hi: number): Tone => {
  const m = (lo + hi) / 2;
  return m >= 3.5 ? 'good' : m >= 2.5 ? 'mid' : 'bad';
};
/** Trennstellen für die schmalen Kacheln (weiches Trennzeichen, nur sichtbar beim Umbruch). */
const SHY: Record<string, string> = {
  Professionalität: 'Professio\u00ADnalität', Anpassungsfähigkeit: 'Anpassungs\u00ADfähigkeit', Nervenstärke: 'Nerven\u00ADstärke',
  Führungsqualitäten: 'Führungs\u00ADqualitäten', Lauffreudigkeit: 'Lauf\u00ADfreudigkeit', Aggressivität: 'Aggressi\u00ADvität',
};
export const tileLabel = (l: string) => SHY[l] ?? l;
const flip = (t: Tone): Tone => (t === 'good' ? 'bad' : t === 'bad' ? 'good' : t);

/** Mentale Attribute im Kasten (Namen wie im Spielerprofil, components/player/shared.tsx ATTR_DE). */
const MENTAL = ['leadership', 'workRate', 'aggression'] as const;

/** Ein Attribut in Stufen – gleiche Genauigkeit wie die Charakterwerte (grob = zwei Nachbarstufen). */
function attrTile(p: Player, key: typeof MENTAL[number], acc: CharacterAccuracy): InfoTile {
  const inf = ATTR_INFO[key];
  const info = tt('{0} Wirkt auf: {1}.', tr(inf.text), inf.uses.map(tr).join('; '));
  const label = attrLabel(key);
  if (acc === 'unbekannt') return { key, label, word: 'unbekannt', tone: 'unknown', info };
  const lv = levelOf(p.attributes[key] ?? 50);
  let lo: number = lv, hi: number = lv;
  if (acc === 'grob') {
    const up = lv === 1 || (lv < 5 && hash01(`${p.id}|attr|${key}`) < 0.5);
    lo = up ? lv : lv - 1; hi = lo + 1;
  }
  const word = lo === hi ? LEVEL_WORDS[lo - 1] : `${LEVEL_WORDS[lo - 1]} bis ${LEVEL_WORDS[hi - 1]}`;
  // Aggressivität: hoch heißt hitzig (Fouls, Karten) – daher umgekehrte Färbung.
  const t = toneOf(lo, hi);
  return { key, label, word, tone: key === 'aggression' ? flip(t) : t, info, lv: lo, hi: hi > lo ? hi : undefined };
}

function tilesFor(g: Game, p: Player | undefined): InfoTile[] {
  if (!p) return [];
  const cv = characterViewOf(g, p);
  const out: InfoTile[] = cv.entries.map((e) => ({
    key: e.key, label: e.label, word: e.word, info: e.info,
    tone: e.level == null ? 'unknown' : toneOf(e.level, e.levelHi ?? e.level),
    lv: e.level ?? undefined, hi: e.levelHi ?? undefined,
  }));
  for (const k of MENTAL) out.push(attrTile(p, k, cv.accuracy));
  return out;
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : tt('{0} und {1}', xs.slice(0, -1).join(', '), xs[xs.length - 1]));
/** Name einer Fähigkeit in der Spielsprache (doppeldeutige Wörter wie „Abschluss“ über den Zusammenhang attr). */
const attrName = (x: Parameters<typeof attrLabel>[0]) => tx(attrLabel(x), 'attr');
const dayText = (iso: string) => `${Number(iso.slice(8, 10))}. ${MON_FULL[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Scout-Punkte: nur, was dein Stab weiß (höchstens vier, die Oberfläche kürzt bei Bedarf). */
function scoutPoints(g: Game, r: PoolRow, full: Player | undefined, seen: Player | undefined, k: number, interest: { score: number; deal?: string } | null, months: number | null): ScoutPoint[] {
  const out: ScoutPoint[] = [];
  if (k < ROUGH_FROM) out.push({ kind: 'o', text: 'Dein Scout kennt ihn kaum – ein Scouting-Auftrag bringt Klarheit.' });
  if (interest) {
    if (interest.deal) out.push({ kind: '-', text: interest.deal });
    else {
      const lv = interestText(interest.score).level;
      out.push({ kind: lv >= 2 ? '+' : '-', text: ['Hat kein Interesse an einem Wechsel zu euch.', 'Zögert – zu euch nur mit einem guten Angebot.', 'Offen für einen Wechsel zu euch.', 'Will unbedingt zu euch.'][lv] });
    }
  }
  if (seen && k >= ROUGH_FROM) {
    // Nach der Schätzung deines Stabs (game/knowledge.ts), nie nach den wahren Attributen.
    const { strengths, weaknesses } = strengthsWeaknesses(shownPlayer(g, seen));
    const exact = k >= EXACT_FROM;
    out.push({ kind: '+', text: tt('Stärken: {0}.', list(strengths.slice(0, exact ? 3 : 2).map((x) => attrName(x)))) });
    out.push({ kind: '-', text: tt('Schwächen: {0}.', list(weaknesses.slice(0, exact ? 2 : 1).map((x) => attrName(x)))) });
  }
  const p = full;
  if (p?.transferListed) out.push({ kind: '+', text: 'Sein Verein hat ihn auf die Transferliste gesetzt.' });
  else if (p && p.contract.satisfaction < 60 && p.clubId !== g.managedClubId) out.push({ kind: '+', text: 'Ist unzufrieden und will den Verein verlassen.' });
  if (p && r.clubId && months != null) out.push({ kind: months <= 12 ? '+' : 'o', text: months <= 12 ? `Vertrag endet am ${dayText(p.contract.expiryDate)}.` : `Vertrag bis ${dayText(p.contract.expiryDate)}.` });
  if ((seen?.intl?.caps ?? 0) >= 5) out.push({ kind: 'o', text: `Nationalspieler (${seen!.intl!.caps} Länderspiele).` });
  if (!out.length) out.push({ kind: 'o', text: 'Mehr weiß dein Scout noch nicht über ihn.' });
  return out.slice(0, 4);
}

/** Kurzform eines Sperrgrunds für die Unterzeile eines Knopfs (voller Text steht darunter). */
export function shortBlock(reason: string): string {
  if (/bereits bei dir/.test(reason)) return 'spielt bei dir';
  if (/^Unter \d+ – kein Vertrag/.test(reason)) return reason.split('.')[0];
  if (/^Internationaler Wechsel erst mit/.test(reason)) return `erst mit ${/mit (\d+)/.exec(reason)?.[1] ?? 18} (Regel des Weltverbands)`;
  if (/Jugend/.test(reason)) return 'nur über Jugend-Scouting';
  if (/DDR|Mauerfall/.test(reason)) return 'DDR: Wechsel gesperrt';
  if (/Ostblock/.test(reason)) return 'Ostblock: erst ab 1989';
  if (/ausgeliehen/.test(reason)) return 'nur ausgeliehen';
  if (/Transfersperre/.test(reason)) return 'Transfersperre';
  if (/nicht erreichbar/.test(reason)) return 'Verein nicht erreichbar';
  if (/Arbeitserlaubnis/.test(reason)) return 'keine Arbeitserlaubnis';
  return 'Spielermeldung voll';
}

/** Arbeitserlaubnis für den Wechsel zu dir (null = nicht nötig oder spielt schon bei dir). */
function permitOf(g: Game, p: Player | undefined): MarketInfoBox['permit'] {
  if (!p || p.clubId === g.managedClubId) return null;
  const year = parseInt(g.season.slice(0, 4), 10);
  if (!needsWorkPermit(p, year)) return null;
  const wp = workPermitOf(p, year);
  if (wp.route === 'held') return null; // spielt schon im Land
  return { ok: wp.ok, short: wp.short, brief: wp.brief ?? '', lines: wp.lines };
}

/** Daten der Spielerinfo-Box. `row`/`info` vom Aufrufer sparen das erneute Rechnen. */
export function marketInfoFor(g: Game, id: string, row?: PoolRow, info?: MarketInfo): MarketInfoBox | null {
  const r = row ?? poolRowOf(g, id) ?? (g.players[id] ? rowsFor(g, [g.players[id]])[0] : undefined);
  if (!r) return null;
  const m = info ?? marketInfoRows(g, [r]).get(r.id);
  if (!m) return null;
  const today = g.calendar.currentDate;
  const p = r.player ?? worldPreviewPlayer(g, r.id);
  const full = r.player;
  const k = m.k;
  const own = g.clubs[g.managedClubId];
  const free = !r.clubId;
  const months = full && !free ? monthsLeft(today, full.contract.expiryDate) : null;
  const bosman = bosmanActive(today);
  const mode: DealMode = free ? 'free' : months != null && bosman && months <= 6 ? 'expiring' : months != null && !bosman && months <= 12 ? 'oldExpiring' : 'normal';

  // Interesse und Gehaltsforderung wie im Reiter „Wünsche“ (nur volle Spieler mit erreichbarem Verein).
  let demand: { ask: number; market: number; fee: number } | null = null;
  let interest: { score: number; deal?: string } | null = null;
  if (p && own && (free || g.clubs[p.clubId] || sellerOf(g, p.clubId))) {
    try {
      const w = wishesFor(g, p, own, { freeAgent: mode === 'expiring' || mode === 'free' });
      demand = { ask: w.demand.ask, market: w.demand.market, fee: w.demand.signingFee };
      if (full && k >= 0.35) interest = { score: w.appeal.score, deal: w.appeal.dealBreaker };
    } catch { demand = null; }
  }
  const base = demand ? (k >= 0.35 ? demand.ask : demand.market) : (m.wage[0] + m.wage[1]) / 2;
  const sp = k >= EXACT_FROM ? 0 : Math.max(0.06, (1 - k) * 0.3);
  const wageLine: PriceLine = { label: 'Gehaltsforderung', kind: 'wage', lo: base * (1 - sp), hi: base * (1 + sp) };
  const feeLabel = m.value[0] === m.value[1] ? 'Ablöse' : 'Geschätzte Ablöse';
  const price: PriceLine[] =
    mode === 'free' ? [{ label: 'Ablöse', kind: 'text', text: 'keine, vereinslos' },
      ...(demand?.fee ? [{ label: 'Handgeld', kind: 'fee' as const, lo: demand.fee * (1 - sp), hi: demand.fee * (1 + sp) }] : []), wageLine]
    : mode === 'expiring' ? [{ label: 'Ablöse bei Wechsel jetzt', kind: 'fee', lo: m.value[0], hi: m.value[1] }, { label: 'Ablöse ab 1. Juli', kind: 'text', text: 'keine' }, wageLine]
    : [{ label: feeLabel, kind: 'fee', lo: m.value[0], hi: m.value[1] }, wageLine];

  // Status-Marken: Vereinslos / Transferliste / Wechselwillig / Vertrag endet / Leihe.
  const status: string[] = [];
  if (free) status.push('Vereinslos');
  if (m.tags.includes('Transferliste')) status.push('Transferliste');
  else if (m.tags.includes('Wechselwillig')) status.push('Wechselwillig');
  if (m.tags.includes('Ablösefrei bald') || m.tags.includes('Vertrag endet')) status.push('Vertrag endet');
  if (m.tags.includes('Leihe')) status.push('Leihe');
  if (r.youth && !status.length) status.push('Jugend');

  // Knöpfe: nie verschwinden, nur sperren (Wunsch Pascal).
  const talk = talkFor(g, r.id);
  const block = talk ? null : rowTalkBlocker(g, r) ?? (p ? talkBlocker(g, p) : 'Spieler nicht gefunden.');
  const off = (label: string, sub: string, tip?: string): DealButton => ({ label, sub, look: 'off', action: null, tip });
  const clubL = 'Mit Verein verhandeln', plL = 'Mit Spieler verhandeln';
  let club: DealButton, pl: DealButton, note: string | null = null;
  const endDay = full ? dayText(full.contract.expiryDate) : '';
  if (block) {
    club = off(clubL, mode === 'free' ? 'vereinslos, keine Ablöse' : shortBlock(block), block); pl = off(plL, shortBlock(block), block); note = block;
  } else if (talk) {
    const fa = !!talk.freeAgent;
    if (talk.phase === 'club') {
      club = { label: clubL, sub: 'Gespräch fortsetzen', look: 'primary', action: 'talk' };
      pl = off(plL, 'nach Einigung mit dem Verein');
    } else if (talk.phase === 'player') {
      club = off(clubL, fa ? 'Vorvertrag, ohne Ablöse' : 'Ablöse vereinbart');
      pl = { label: plL, sub: 'Gespräch fortsetzen', look: fa ? 'navy' : 'primary', action: 'talk' };
    } else {
      club = off(clubL, fa ? 'Vorvertrag, ohne Ablöse' : 'Ablöse vereinbart');
      pl = { label: plL, sub: fa ? 'Einigung, Wechsel zum 1. Juli' : 'Einigung, Wechsel im Fenster', look: 'navy', action: 'talk' };
    }
  } else if (mode === 'free') {
    club = off(clubL, 'vereinslos, keine Ablöse');
    pl = { label: plL, sub: 'Wechsel sofort möglich', look: 'primary', action: 'player' };
  } else if (mode === 'expiring') {
    club = { label: clubL, sub: 'Wechsel sofort, gegen Ablöse', look: 'primary', action: 'club' };
    pl = { label: plL, sub: 'Vorvertrag, ablösefrei zum 1. Juli', look: 'navy', action: 'player' };
    note = `Vertrag endet am ${endDay}: jetzt kaufen oder im Sommer ablösefrei holen.`;
  } else {
    club = { label: clubL, sub: 'Ablöse klären', look: 'primary', action: 'club' };
    pl = off(plL, 'nach Einigung mit dem Verein');
    if (mode === 'oldExpiring') note = `Vertrag endet am ${endDay}. Bis ${(HISTORY.bosmanFromYear ?? 1996) - 1} kostet ein Wechsel trotzdem Ablöse.`;
  }

  // Scouting-Auftrag (game/scoutingGame.ts): unterwegs, vorgemerkt oder alle Plätze belegt.
  const job = activeJob(g, r.id);
  const scouting: ScoutState = job ? { state: 'running', tip: 'Ein Scout ist unterwegs (Transfermarkt › Scouting).' }
    : queuedJob(g, r.id) >= 0 ? { state: 'queued', tip: 'Vorgemerkt – der nächste freie Scout fährt los.' }
    // Alle Plätze belegt: wie im Spielerpool vormerken (Warteschlange, Wunsch Pascal) – der nächste freie Scout fährt los.
    : busySlots(g) >= scoutSlots(g) ? { state: 'full', tip: `Alle ${scoutSlots(g)} Scouts sind unterwegs – er wird vorgemerkt, der nächste freie Scout fährt los. Mehr Scouting-Mitarbeiter = mehr Aufträge gleichzeitig.` }
    : { state: 'idle', tip: 'Einen Scout zu ihm schicken: danach kennst du ihn fast genau.' };

  const e = m.est;
  return {
    id: r.id, row: r, player: p, name: r.name, age: r.age, nat: r.nat, clubId: r.clubId, status: status.slice(0, 2), k,
    rec: m.rec, strength: { lo: e.ovLo, hi: e.ovHi, mid: e.ov, exact: e.exact || e.ovLo === e.ovHi }, potential: m.potential,
    tiles: tilesFor(g, p), scout: scoutPoints(g, r, full, p, k, interest, months), mode, price, club, pl, note,
    permit: permitOf(g, p),
    talkId: talk?.id ?? null, watched: !!listOf(g, r.id), watchList: listOf(g, r.id)?.name ?? null, scouting,
  };
}

/** Name des Vereins (auch Weltvereine) – für Kopfzeile und Vorlesehilfen. */
export function clubNameOf(g: Game, clubId: string): string {
  return g.clubs[clubId]?.name ?? worldClubInfo(g, clubId)?.name ?? '';
}
