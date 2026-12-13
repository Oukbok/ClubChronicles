// Echte Kader ab 2022 (Wunsch Pascal 12/2026) – Register der Kaderspieler je Land und der Ergänzungen
// bestehender Starspieler. Format: format.ts. Neue Datei = eine Zeile hier.
import { parseCareer } from '../career';
import { parseRatings, squadDef } from './format';
import { SQUAD_HIST_LINES } from './hist';
import { SQUAD_HIST_PATCH_LINES } from './histPatch';
import { SQUAD_EUROPE_LINES } from './europe';
import { SQUAD_EU_PATCH_LINES } from './europePatch';
import type { LegendDef } from '../types';
import { SQUAD_PATCH_LINES } from './patch';
import { SQUAD_GERMANY_1 } from './germany-1';
import { SQUAD_GERMANY_2 } from './germany-2';
import { SQUAD_SPAIN_1 } from './spain-1';
import { SQUAD_SPAIN_2 } from './spain-2';
import { SQUAD_SPAIN_3 } from './spain-3';
import { SQUAD_ITALY_1 } from './italy-1';
import { SQUAD_ITALY_2 } from './italy-2';
import { SQUAD_FRANCE_1 } from './france-1';
import { SQUAD_FRANCE_2 } from './france-2';
import { SQUAD_ENGLAND_1 } from './england-1';
import { SQUAD_ENGLAND_2 } from './england-2';
import { SQUAD_NETHERLANDS } from './netherlands';
import { SQUAD_PORTUGAL } from './portugal';
import { SQUAD_BELGIUM } from './belgium';
import { SQUAD_TURKEY } from './turkey';
import { SQUAD_SCOTLAND } from './scotland';
import { SQUAD_AUSTRIA } from './austria';
import { SQUAD_SWITZERLAND } from './switzerland';
import { SQUAD_GREECE } from './greece';
import { SQUAD_DENMARK } from './denmark';
import { SQUAD_SWEDEN } from './sweden';
import { SQUAD_NORWAY } from './norway';
import { SQUAD_POLAND } from './poland';
import { SQUAD_CZECHIA } from './czechia';
import { SQUAD_CROATIA } from './croatia';
import { SQUAD_SERBIA } from './serbia';
import { SQUAD_UKRAINE } from './ukraine';
import { SQUAD_ROMANIA } from './romania';
import { SQUAD_HUNGARY } from './hungary';
import { SQUAD_RUSSIA } from './russia';
import { SQUAD_BRAZIL_1 } from './brazil-1';
import { SQUAD_BRAZIL_2 } from './brazil-2';
import { SQUAD_ARGENTINA_1 } from './argentina-1';
import { SQUAD_ARGENTINA_2 } from './argentina-2';
import { SQUAD_USA } from './usa';
import { SQUAD_SAUDI_ARABIA } from './saudi-arabia';
import { SQUAD_WORLD_1 } from './world-1';
import { SQUAD_WORLD_2 } from './world-2';
import { SQUAD_WORLD_3 } from './world-3';
import { SQUAD_WORLD_4 } from './world-4';
import { SQUAD_WORLD_5 } from './world-5';
import { SQUAD_WORLD_6 } from './world-6';
import { SQUAD_WORLD_7 } from './world-7';

const FILES: string[][] = [SQUAD_GERMANY_1, SQUAD_GERMANY_2, SQUAD_SPAIN_1, SQUAD_SPAIN_2, SQUAD_SPAIN_3, SQUAD_ITALY_1, SQUAD_ITALY_2, SQUAD_FRANCE_1, SQUAD_FRANCE_2, SQUAD_ENGLAND_1, SQUAD_ENGLAND_2, SQUAD_NETHERLANDS, SQUAD_PORTUGAL, SQUAD_BELGIUM, SQUAD_TURKEY, SQUAD_SCOTLAND, SQUAD_AUSTRIA, SQUAD_SWITZERLAND, SQUAD_GREECE, SQUAD_DENMARK, SQUAD_SWEDEN, SQUAD_NORWAY, SQUAD_POLAND, SQUAD_CZECHIA, SQUAD_CROATIA, SQUAD_SERBIA, SQUAD_UKRAINE, SQUAD_ROMANIA, SQUAD_HUNGARY, SQUAD_RUSSIA, SQUAD_BRAZIL_1, SQUAD_BRAZIL_2, SQUAD_ARGENTINA_1, SQUAD_ARGENTINA_2, SQUAD_USA, SQUAD_SAUDI_ARABIA, SQUAD_WORLD_1, SQUAD_WORLD_2, SQUAD_WORLD_3, SQUAD_WORLD_4, SQUAD_WORLD_5, SQUAD_WORLD_6, SQUAD_WORLD_7];

/** Stärke je Saison 1975–2021 für Kaderspieler, die schon ab 2022 im Datensatz stehen (echte Kader der Top-100-Vereine). */
const HIST_RATINGS: Record<string, string> = Object.fromEntries(SQUAD_HIST_PATCH_LINES.map((l) => [l.slice(0, l.indexOf(';')), l.slice(l.indexOf(';') + 1)]));
function withHistory(d: LegendDef): LegendDef {
  const r = HIST_RATINGS[d.id] ? parseRatings(HIST_RATINGS[d.id]) : undefined;
  return r ? { ...d, ratings: { ...r, ...(d.ratings ?? {}) } } : d;
}

/** Echte Kader 2022–2026 aller ersten Ligen Europas: Stärke je Saison und Laufbahn für schon vorhandene Kaderspieler (ersetzt beides). */
const EU_PATCH: Record<string, string> = Object.fromEntries(SQUAD_EU_PATCH_LINES.map((l) => [l.slice(0, l.indexOf(';')), l]));
function withEurope(d: LegendDef): LegendDef {
  const l = EU_PATCH[d.id];
  if (!l) return d;
  const [, ratings, career] = l.split(';');
  return { ...d, ratings: parseRatings(ratings) ?? d.ratings, career: career ? parseCareer(career) : d.career };
}

/** Neue Kaderspieler (Starspieler-Format mit `squad: true`): ab 2022 (inkl. aller ersten Ligen Europas) und echte Kader der Top-100-Vereine 1975–2021. */
export const SQUAD_LEGENDS: LegendDef[] = FILES.flat().map(squadDef).map(withHistory).concat(SQUAD_HIST_LINES.map(squadDef), SQUAD_EUROPE_LINES.map(squadDef)).map(withEurope);

/** Ergänzungen bestehender Starspieler: Kennung → Zeile. */
export const SQUAD_PATCH: Record<string, string> = Object.fromEntries(SQUAD_PATCH_LINES.map((l) => [l.slice(0, l.indexOf(';')), l]));
