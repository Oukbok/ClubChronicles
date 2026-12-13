// Rohzeilen der echten Kader – Node (Tests, Skripte, Simulation): direkt aus den Datendateien.
// Im Browser/Electron ersetzt scripts/build.mjs dieses Modul durch squadRaw.browser.ts (lädt data/squads-<hash>.json).
import { SQUAD_RAW } from './raw';
import type { SquadRaw } from './squadRawType';

/** Rohzeilen für den einmaligen Aufbau (index.ts). */
export function takeSquadRaw(): SquadRaw { return SQUAD_RAW; }
