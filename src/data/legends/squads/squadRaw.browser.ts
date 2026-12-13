// Rohzeilen der echten Kader im Browser/Electron (Leistung Runde 3, 12/2026): als Datendatei statt als JavaScript.
// scripts/build.mjs schreibt `data/<__SQUAD_FILE__>` aus raw.ts und setzt dieses Modul für squadRaw.ts ein. Gegenüber
// ≈ 13 MB Quelltext im Bündel bleiben nach dem Lesen nur die Zeilen bzw. die daraus gebauten Einträge im Speicher –
// der Quelltext (zweibytig ≈ 30 MB) und die Konstanten des Moduls (≈ 14 MB) fallen weg.
import type { SquadRaw } from './squadRawType';

declare const __SQUAD_FILE__: string;

async function load(): Promise<SquadRaw> {
  // Relativ zur Seite (index.html bzw. editor/ mit <base href="../">), online wie unter app:// (Electron).
  const url = new URL(`data/${__SQUAD_FILE__}`, document.baseURI).toString();
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return (await r.json()) as SquadRaw;
    } catch (e) { last = e; await new Promise((res) => setTimeout(res, 300 * (i + 1))); }
  }
  throw new Error(`Kaderdaten nicht geladen (${url}): ${String(last)}`);
}

// Nicht `data = await load()`: der erwartete Wert bliebe im Register des Modulkörpers (Generator) dauerhaft erreichbar.
let data: SquadRaw | null = null;
await load().then((d) => { data = d; });
/** Rohzeilen für den einmaligen Aufbau (index.ts); danach freigegeben, damit sie nicht im Speicher bleiben. */
export function takeSquadRaw(): SquadRaw {
  const d = data;
  if (!d) throw new Error('Kaderdaten wurden schon verarbeitet');
  data = null;
  return d;
}
