// =============================================================================
// Trikotwünsche der Fans (Wunsch Pascal 15.12.2026)
// Bei der Planung der Trikots der nächsten Saison (ab Januar, game/kitLaunch.ts) schreibt der
// Fanbeauftragte, was sich die Kurve wünscht. Meist Vertrautes (Vereinsfarben, Tradition, Ruhe),
// manchmal etwas Besonderes: ein auffälliges Auswärts- oder Ausweichtrikot in für den Verein
// ungewöhnlichen Farben mit besonderem Muster, oder ein Retro-Heimtrikot.
// `checkWish` erkennt an den fertigen Trikots, ob der Wunsch erfüllt ist (0 nein, 1 teilweise,
// 2 ganz) – live im Gestaltungsfenster (KitPlanModal) und bei der Vorstellung im Juli, wo er die
// Zustimmung zum betroffenen Trikot (und damit den Absatz im Fanshop) hebt oder senkt.
// Der Ausrüster erfüllt den Wunsch nur manchmal (`makerHonours`, `wishDesign`).
// =============================================================================
import type { Club, Kit, KitStyle } from '../types';
import {
  FALLBACK_DARK, FALLBACK_LIGHT, buildKit, colorDist, contrastOf, cutsFor, eraStylesFor, luma, normHex, pick, resolveKit, rnd,
} from '../data/kits';
import { decadeOf } from '../data/kitTemplates';
import { LOUD, SPECIAL_COLORS, THIRD_FROM, identityStyle, type KitSlot } from '../data/kitLaunchDesign';

export type KitWishId = 'tradition' | 'calm' | 'awayColors' | 'specialAway' | 'specialThird' | 'retro';

export interface KitWishDef {
  id: KitWishId;
  slot: KitSlot;
  /** Ab welchem Jahr der Wunsch vorkommt. */
  from: number;
  /** Gewicht bei der Auswahl. */
  w: number;
  /** Etwas Besonderes (selten, Ausrüster erfüllt es seltener). */
  special?: boolean;
  /** Kurzname (Gestaltungsfenster, Vorstellung). */
  title: string;
  /** Brief des Fanbeauftragten. */
  letter: string;
  /** Was zum Erfüllen nötig ist (Gestaltungsfenster). */
  how: string;
}

export const KIT_WISHES: KitWishDef[] = [
  {
    id: 'tradition', slot: 'home', from: 0, w: 3, title: 'Tradition auf dem Heimtrikot',
    letter: 'In der Kurve ist man sich einig: Das Heimtrikot soll aussehen wie unser Verein – in den Vereinsfarben und mit dem traditionellen Muster. Keine Experimente auf dem wichtigsten Trikot.',
    how: 'Heimtrikot in der Vereinsfarbe mit dem traditionellen Muster',
  },
  {
    id: 'calm', slot: 'home', from: 1985, w: 2, title: 'Ein schlichtes Heimtrikot',
    letter: 'Viele Fans haben genug von wilden Grafiken. Gewünscht wird ein schlichtes, ruhiges Heimtrikot in der Vereinsfarbe – etwas, das man auch in zehn Jahren noch gern trägt.',
    how: 'Heimtrikot in der Vereinsfarbe mit ruhigem Muster',
  },
  {
    id: 'awayColors', slot: 'away', from: 0, w: 2, title: 'Vereinsfarben auch auswärts',
    letter: 'Die Auswärtsfahrer wünschen sich, dass man unseren Verein auch auf fremden Plätzen erkennt: Die Vereinsfarbe soll auf dem Auswärtstrikot deutlich zu sehen sein.',
    how: 'Vereinsfarbe als Grund- oder Musterfarbe des Auswärtstrikots',
  },
  {
    id: 'specialAway', slot: 'away', from: 1980, w: 1.6, special: true, title: 'Ein besonderes Auswärtstrikot',
    letter: 'Die Kurve wünscht sich diesmal etwas Besonderes: ein Auswärtstrikot, über das man spricht – in einer Farbe, die unser Verein noch nie getragen hat, und mit einem auffälligen Muster.',
    how: 'Auswärtstrikot in einer für den Verein ungewöhnlichen Farbe mit auffälligem Muster',
  },
  {
    id: 'specialThird', slot: 'third', from: THIRD_FROM, w: 1.3, special: true, title: 'Ein Ausweichtrikot mit Mut',
    letter: 'Für das Ausweichtrikot wünschen sich die Fans etwas Mutiges: eine ungewöhnliche Farbe, ein Muster, das auffällt. Es darf ruhig ein Sammlerstück werden.',
    how: 'Ausweichtrikot in einer für den Verein ungewöhnlichen Farbe mit auffälligem Muster',
  },
  {
    id: 'retro', slot: 'home', from: 1995, w: 1.3, special: true, title: 'Ein Retro-Heimtrikot',
    letter: 'Unter den Fans geht ein Wunsch um: ein Heimtrikot im Stil früherer Jahrzehnte, als Erinnerung an die alten Zeiten. Schnitt und Muster dürfen gern von damals sein.',
    how: 'Heimtrikot mit der Vorlage eines früheren Jahrzehnts (Epoche) und klassischem Muster',
  },
];

export const wishDef = (id: KitWishId | undefined): KitWishDef | undefined => KIT_WISHES.find((w) => w.id === id);

/** Ruhige Muster (alles andere gilt als auffällig). */
const CALM: KitStyle[] = ['einfarbig', 'streifen', 'ringel', 'mittelstreifen', 'brustring', 'brustband', 'nadelstreifen', 'feinringel',
  'saum', 'seitenbahnen', 'seitenstreifen', 'schulterbahn', 'schulterjoch', 'verlaufsstreifen', 'tannen', 'fischgrat', 'waben',
  'linienraster', 'doppelstreifen'];
const CLASSIC_KEYS: KitStyle[] = ['einfarbig', 'streifen', 'ringel', 'mittelstreifen', 'brustring', 'schaerpe', 'zweigeteilt', 'nadelstreifen', 'feinringel', 'brustband'];

export const isBoldStyle = (s: KitStyle): boolean => !CALM.includes(s);

function clubPair(club: Club): [string, string] {
  return [normHex(club.colors?.primary, '#c8102e'), normHex(club.colors?.secondary, FALLBACK_LIGHT)];
}

/** Farbe, die der Verein sonst nicht trägt (weit weg von beiden Vereinsfarben, kein übliches Weiß). */
export function unusualColor(club: Club, hex: string, past: string[] = []): boolean {
  const [p, s] = clubPair(club);
  const h = normHex(hex);
  if (colorDist(h, p) < 0.3 || colorDist(h, s) < 0.3) return false;
  if (luma(h) > 0.86 && colorDist(h, '#ffffff') < 0.12) return false; // Weiß ist kein Ereignis
  return !past.some((x) => colorDist(normHex(x), h) < 0.12);
}

export interface WishCheck {
  /** 0 = nicht erfüllt, 1 = teilweise, 2 = erfüllt. */
  level: 0 | 1 | 2;
  /** Teilbedingungen mit Ergebnis (Gestaltungsfenster). */
  parts: { label: string; ok: boolean }[];
}

/** Erfüllt dieser Trikotsatz den Wunsch? `past` = Grundfarben früherer Trikots (für „noch nie getragen“). */
export function checkWish(club: Club, id: KitWishId, kits: Partial<Record<KitSlot, Kit>>, year: number, past: string[] = []): WishCheck {
  const def = wishDef(id)!;
  const kit = kits[def.slot];
  if (!kit) return { level: 0, parts: [{ label: 'Trikot fehlt', ok: false }] };
  const k = resolveKit(kit);
  const [p] = clubPair(club);
  const parts: { label: string; ok: boolean }[] = [];
  switch (id) {
    case 'tradition':
      parts.push({ label: 'Vereinsfarbe', ok: colorDist(k.primary, p) < 0.12 });
      parts.push({ label: 'Traditionelles Muster', ok: k.style === identityStyle(club) });
      break;
    case 'calm':
      parts.push({ label: 'Vereinsfarbe', ok: colorDist(k.primary, p) < 0.12 });
      parts.push({ label: 'Ruhiges Muster', ok: !isBoldStyle(k.style) && !LOUD.includes(k.style) });
      break;
    case 'awayColors': {
      const main = colorDist(k.primary, p) < 0.15;
      const second = k.style !== 'einfarbig' && colorDist(k.secondary, p) < 0.15;
      const trim = colorDist(k.collar, p) < 0.15 || colorDist(k.cuff, p) < 0.15;
      parts.push({ label: 'Vereinsfarbe deutlich zu sehen', ok: main || second });
      if (!main && !second) parts.push({ label: 'Vereinsfarbe an Kragen oder Bündchen', ok: trim });
      break;
    }
    case 'specialAway':
    case 'specialThird':
      parts.push({ label: 'Ungewöhnliche Farbe', ok: unusualColor(club, k.primary, past) });
      parts.push({ label: 'Auffälliges Muster', ok: isBoldStyle(k.style) });
      break;
    case 'retro': {
      const old = k.era > 0 && decadeOf(k.era) <= decadeOf(year) - 20;
      parts.push({ label: 'Vorlage eines früheren Jahrzehnts', ok: old });
      parts.push({ label: 'Klassisches Muster', ok: CLASSIC_KEYS.includes(k.style) });
      break;
    }
  }
  const n = parts.filter((x) => x.ok).length;
  const level: 0 | 1 | 2 = id === 'awayColors'
    ? (parts[0].ok ? 2 : parts[1]?.ok ? 1 : 0)
    : n === parts.length ? 2 : n > 0 ? 1 : 0;
  return { level, parts };
}

/** Wunsch der Fans für eine Saison (fest je Verein und Saison, nicht zweimal hintereinander gleich). */
export function pickWish(club: Club, season: string, year: number, last?: KitWishId): KitWishId {
  const pool = KIT_WISHES.filter((w) => w.from <= year && w.id !== last).map((w) => [w.id, w.w] as [KitWishId, number]);
  return pick(pool, rnd(`${club.id || club.name}|wish|${season}`));
}

/** Erfüllt der Ausrüster den Wunsch von sich aus? Vertrautes oft, Besonderes selten. */
export function makerHonours(club: Club, id: KitWishId, season: string): boolean {
  return rnd(`${club.id || club.name}|wishmaker|${season}`) < (wishDef(id)?.special ? 0.35 : 0.6);
}

/** Entwurf des Ausrüsters, der den Wunsch erfüllt (nur für das betroffene Trikot). */
export function wishDesign(club: Club, id: KitWishId, year: number, seed: string, past: string[] = []): { kit: Kit; special?: string } {
  const r = (k: string) => rnd(`${club.id || club.name}|wishkit|${year}|${seed}|${k}`);
  const [p, s] = clubPair(club);
  const cut = pick(cutsFor(year), r('cut'));
  const decade = decadeOf(year);
  switch (id) {
    case 'tradition':
      return { kit: { ...buildKit(p, s, identityStyle(club), cut, r, year), era: decade } };
    case 'calm': {
      const style = pick<KitStyle>([['einfarbig', 3], ['brustring', 1], ['nadelstreifen', 1], ['saum', 1]], r('st'));
      return { kit: { ...buildKit(p, s, style, cut, r, year), era: decade } };
    }
    case 'awayColors': {
      const base = luma(p) < 0.55 ? FALLBACK_LIGHT : FALLBACK_DARK;
      const style = pick<KitStyle>([['brustring', 2], ['schaerpe', 2], ['mittelstreifen', 1], ['brustband', 2]], r('st'));
      return { kit: { ...buildKit(base, p, style, cut, r, year), era: decade } };
    }
    case 'specialAway':
    case 'specialThird': {
      // Sonderfarben der Zeit, sonst klassische Grundfarben, die der Verein nicht trägt
      let cands: { key: string; hex: string; w: number }[] = SPECIAL_COLORS.filter((c) => c.from <= year && unusualColor(club, c.hex, past));
      if (!cands.length) cands = BASICS.filter((c) => unusualColor(club, c.hex, past));
      if (!cands.length) cands = BASICS.filter((c) => unusualColor(club, c.hex));
      const sc = cands.length ? pick(cands.map((c) => [c, c.w] as [typeof c, number]), r('sp')) : SPECIAL_COLORS[2];
      const bold = eraStylesFor(year).filter(([k]) => isBoldStyle(k));
      const style = bold.length ? pick(bold, r('bs')) : 'diagonalstreifen';
      const accent = colorDist(p, sc.hex) > 0.3 ? p : contrastOf(sc.hex);
      return { kit: { ...buildKit(sc.hex, accent, style, cut, r, year), era: decade }, special: sc.key };
    }
    case 'retro': {
      const back = Math.max(1970, decade - (r('b') < 0.5 ? 20 : 30));
      const style = identityStyle(club);
      return { kit: { ...buildKit(p, s, style, pick(cutsFor(back), r('rc')), r, back), era: back } };
    }
  }
}

const BASICS = [
  { key: 'gruen', hex: '#1f7a3a', w: 2 }, { key: 'gelb', hex: '#f2c300', w: 2 }, { key: 'himmelblau', hex: '#8ec5ea', w: 2 },
  { key: 'orange', hex: '#f07f1e', w: 1 }, { key: 'schwarz', hex: '#16181d', w: 2 }, { key: 'bordeaux', hex: '#6d1a2b', w: 1 },
  { key: 'koenigsblau', hex: '#1d3f9e', w: 2 }, { key: 'rot', hex: '#c8102e', w: 2 },
];

/** Reaktion der Fans bei der Enthüllung des betroffenen Trikots. */
const REACTION: Record<KitWishId, [string, string]> = {
  tradition: ['Die Kurve ist zufrieden: Das Heimtrikot sieht endlich wieder aus wie der Verein – genau das hatten sich die Fans gewünscht.',
    'In der Kurve ist man enttäuscht: Vom Wunsch nach Tradition auf dem Heimtrikot ist nichts zu sehen.'],
  calm: ['Erleichterung bei den Fans: schlicht, ruhig, in der Vereinsfarbe – so hatten sie es sich gewünscht.',
    'Die Fans hatten sich ein schlichtes Heimtrikot gewünscht – bekommen haben sie etwas anderes.'],
  awayColors: ['Die Auswärtsfahrer freuen sich: Die Vereinsfarbe ist auf dem Auswärtstrikot deutlich zu sehen, wie gewünscht.',
    'Die Auswärtsfahrer sind verärgert: Von der Vereinsfarbe ist auf dem Auswärtstrikot kaum etwas zu sehen.'],
  specialAway: ['Die Kurve jubelt: Genau so ein besonderes Auswärtstrikot hatten sich die Fans gewünscht – das wird ein Verkaufsschlager.',
    'Ernüchterung in der Kurve: Die Fans hatten sich ein besonderes Auswärtstrikot gewünscht, bekommen haben sie Gewöhnliches.'],
  specialThird: ['Die Fans sind begeistert: Das Ausweichtrikot ist so mutig, wie sie es sich gewünscht hatten.',
    'Die Fans hatten sich ein mutiges Ausweichtrikot gewünscht – dieses ist ihnen zu brav.'],
  retro: ['Gänsehaut bei den älteren Fans: Das Heimtrikot im Stil früherer Jahrzehnte ist genau das, was sich die Kurve gewünscht hat.',
    'Den Retro-Wunsch der Fans hat niemand gehört – das Heimtrikot sieht ganz nach heute aus.'],
};

/** Satz der Fans zu ihrem Wunsch (Enthüllung). `missing` = nicht erfüllte Teilbedingungen. */
export function wishReaction(id: KitWishId, level: 0 | 1 | 2, missing: string[] = []): string {
  if (level === 2) return REACTION[id][0];
  if (level === 0) return REACTION[id][1];
  return missing.length ? `Die Fans sehen ihren Wunsch nur zum Teil erfüllt. Ihnen fehlt: ${missing.join(', ')}.` : 'Die Fans sehen ihren Wunsch nur zum Teil erfüllt.';
}

/** Zu- oder Abschlag auf die Zustimmung zum betroffenen Trikot (mit Grund für das Fan-Urteil). */
export function wishEffect(id: KitWishId, level: 0 | 1 | 2): { pro?: [number, string]; con?: [number, string]; mood: number } {
  const def = wishDef(id)!;
  if (level === 2) return { pro: [def.special ? 16 : 12, def.special ? 'Die Fans bekommen genau das Besondere, das sie sich gewünscht haben' : 'Der Wunsch der Fans ist erfüllt'], mood: 1 };
  if (level === 1) return { pro: [4, 'Der Wunsch der Fans ist zum Teil erfüllt'], mood: 0 };
  return { con: [def.special ? 6 : 9, 'der Wunsch der Fans wurde übergangen'], mood: -1 };
}
