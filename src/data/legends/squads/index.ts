// Echte Kader ab 2022 (Wunsch Pascal 12/2026) – Register der Kaderspieler je Land und der Ergänzungen
// bestehender Starspieler. Format: format.ts. Neue Datei = eine Zeile in raw.ts (Register der Rohzeilen).
import { parseCareer, sortedCareer, stationDate } from '../career';
import { parseRatings, squadDef } from './format';
import { takeSquadRaw } from './squadRaw';
import type { SquadRaw } from './squadRawType';
import { fitPotentialToStars, legendGamePot, type LegendDef } from '../types';

// Rohzeilen (raw.ts; im Browser aus data/squads-<hash>.json, squadRaw.browser.ts). Nur beim Aufbau gebraucht:
// danach hält das Modul nur noch die Einträge und die kleinen Ergänzungslisten (Leistung Runde 3).
function buildSquads(raw: SquadRaw): { legends: LegendDef[]; patch: Record<string, string>; bl: Record<string, string>; histCareer: Record<string, string> } {
  // Stärke je Saison 1975–2021 und Laufbahn davor für Kaderspieler, die schon ab 2022 im Datensatz stehen (echte Kader der Top-100-Vereine).
  const HIST_PATCH: Record<string, string[]> = Object.fromEntries(raw.histPatch.map((l) => { const f = l.split(';'); return [f[0], f.slice(1)]; }));
  const withHistory = (d: LegendDef): LegendDef => {
    const r = HIST_PATCH[d.id] ? parseRatings(HIST_PATCH[d.id][0]) : undefined;
    return r ? { ...d, ratings: { ...r, ...(d.ratings ?? {}) } } : d;
  };
  // Nur die Laufbahn-Felder bleiben für withHistoryCareer (gilt zuletzt, in legends/index.ts).
  const histCareer: Record<string, string> = {};
  for (const id in HIST_PATCH) { const c = HIST_PATCH[id][1]; if (c) histCareer[id] = c; }
  // Echte Kader 2022–2026 aller ersten Ligen Europas: Stärke je Saison und Laufbahn für schon vorhandene Kaderspieler (ersetzt beides).
  const EU_PATCH: Record<string, string> = Object.fromEntries(raw.euPatch.map((l) => [l.slice(0, l.indexOf(';')), l]));
  const withEurope = (d: LegendDef): LegendDef => {
    const l = EU_PATCH[d.id];
    if (!l) return d;
    const [, ratings, career] = l.split(';');
    return { ...d, ratings: parseRatings(ratings) ?? d.ratings, career: career ? parseCareer(career) : d.career };
  };
  return {
    legends: raw.files.flat().map(squadDef).map(withHistory).concat(raw.hist.map(squadDef), raw.europe.map(squadDef)).map(withEurope),
    patch: Object.fromEntries(raw.patch.map((l) => [l.slice(0, l.indexOf(';')), l])),
    bl: Object.fromEntries(raw.blPatch.map((l) => [l.slice(0, l.indexOf(';')), l])),
    histCareer,
  };
}
const BUILT = buildSquads(takeSquadRaw());
const HIST_CAREER: Record<string, string> = BUILT.histCareer;

/**
 * Laufbahn 1975–2021 aus den echten Kadern vor die vorhandene Laufbahn setzen (Wunsch Pascal 13.12.2026: Kaderspieler
 * ab 2022 begannen erst 2016 – in den echten Kadern 2010–2015 fehlten sie). Nur Stationen vor der ersten vorhandenen;
 * gleicher Verein an der Nahtstelle = eine Station mit dem früheren Datum. Gilt zuletzt (nach allen Laufbahn-Ersetzungen).
 */
export function withHistoryCareer(d: LegendDef): LegendDef {
  const src = HIST_CAREER[d.id];
  if (!src) return d;
  const cur = sortedCareer(d.career);
  const first = cur[0] ? stationDate(cur[0].from) : '9999';
  const pre = parseCareer(src).filter((s) => stationDate(s.from) < first);
  if (!pre.length) return d;
  const last = pre[pre.length - 1];
  if (cur[0] && last.club === cur[0].club && !last.youth === !cur[0].youth) { pre.pop(); cur[0] = { ...cur[0], from: last.from }; }
  return { ...d, career: [...pre, ...cur] };
}

/** Neue Kaderspieler (Starspieler-Format mit `squad: true`): ab 2022 (inkl. aller ersten Ligen Europas) und echte Kader der Top-100-Vereine 1975–2021. */
export const SQUAD_LEGENDS: LegendDef[] = BUILT.legends;

/** Ergänzungen bestehender Starspieler: Kennung → Zeile. */
export const SQUAD_PATCH: Record<string, string> = BUILT.patch;

/**
 * Bundesliga 2025/26 und 2026/27 (Wunsch Pascal 12/2026): Abgleich mit den echten Kadern, gilt zuletzt für alle Spieler –
 * Stärke der geänderten Jahre, Laufbahn mit Vertragsende und Gehalt, Stärken und Schwächen, bei jungen Spielern Sterne (bundesligaPatch.ts).
 */
const BL_PATCH: Record<string, string> = BUILT.bl;
export function withBundesliga(d: LegendDef): LegendDef {
  const l = BL_PATCH[d.id];
  if (!l) return d;
  const [, ratings, career, strong, weak, stars] = l.split(';');
  const r = parseRatings(ratings);
  const w = (s: string | undefined) => (s ?? '').split(/\s+/).filter(Boolean);
  const out: LegendDef = { ...d };
  if (r) out.ratings = { ...(d.ratings ?? {}), ...r };
  if (career?.trim()) out.career = parseCareer(career);
  if (w(strong).length || w(weak).length) { out.strengths = w(strong); out.weaknesses = w(weak); }
  // Junge Spieler (Feld „Sterne:Ziel“): Luft nach oben, Potenzial nie unter das Ziel der Spielskala.
  const [st, goal] = (stars ?? '').split(':').map(Number);
  if (st > 0) { out.stars = Math.max(st, d.stars ?? 0); fitPotentialToStars(out); }
  if (goal > 0) out.gamePot = Math.max(legendGamePot(out), goal);
  return out;
}
