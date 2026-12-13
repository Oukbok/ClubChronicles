// Rohzeilen der echten Kader (Format: format.ts) – Register aller Dateien. Neue Datei = eine Zeile hier.
// Leistung (Runde 3, 12/2026): Das Spiel im Browser/Electron lädt diese Zeilen nicht als JavaScript (≈ 13 MB
// Quelltext blieben samt Konstanten dauerhaft im Speicher), sondern als Datendatei `data/squads-<hash>.json`,
// die scripts/build.mjs aus genau diesem Modul schreibt (squadRaw.browser.ts). Node (Tests, Skripte) liest sie direkt.
import type { SquadRaw } from './squadRawType';
import { SQUAD_HIST_LINES } from './hist';
import { SQUAD_HIST_PATCH_LINES } from './histPatch';
import { SQUAD_EUROPE_LINES } from './europe';
import { SQUAD_EU_PATCH_LINES } from './europePatch';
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
import { SQUAD_BUNDESLIGA } from './bundesliga';
import { SQUAD_BL_PATCH_LINES } from './bundesligaPatch';

const FILES: string[][] = [SQUAD_GERMANY_1, SQUAD_GERMANY_2, SQUAD_SPAIN_1, SQUAD_SPAIN_2, SQUAD_SPAIN_3, SQUAD_ITALY_1, SQUAD_ITALY_2, SQUAD_FRANCE_1, SQUAD_FRANCE_2, SQUAD_ENGLAND_1, SQUAD_ENGLAND_2, SQUAD_NETHERLANDS, SQUAD_PORTUGAL, SQUAD_BELGIUM, SQUAD_TURKEY, SQUAD_SCOTLAND, SQUAD_AUSTRIA, SQUAD_SWITZERLAND, SQUAD_GREECE, SQUAD_DENMARK, SQUAD_SWEDEN, SQUAD_NORWAY, SQUAD_POLAND, SQUAD_CZECHIA, SQUAD_CROATIA, SQUAD_SERBIA, SQUAD_UKRAINE, SQUAD_ROMANIA, SQUAD_HUNGARY, SQUAD_RUSSIA, SQUAD_BRAZIL_1, SQUAD_BRAZIL_2, SQUAD_ARGENTINA_1, SQUAD_ARGENTINA_2, SQUAD_USA, SQUAD_SAUDI_ARABIA, SQUAD_WORLD_1, SQUAD_WORLD_2, SQUAD_WORLD_3, SQUAD_WORLD_4, SQUAD_WORLD_5, SQUAD_WORLD_6, SQUAD_WORLD_7, SQUAD_BUNDESLIGA];

export const SQUAD_RAW: SquadRaw = {
  files: FILES,
  hist: SQUAD_HIST_LINES,
  histPatch: SQUAD_HIST_PATCH_LINES,
  europe: SQUAD_EUROPE_LINES,
  euPatch: SQUAD_EU_PATCH_LINES,
  patch: SQUAD_PATCH_LINES,
  blPatch: SQUAD_BL_PATCH_LINES,
};
