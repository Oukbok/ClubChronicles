// =============================================================================
// SPIELERPOOL: Zwischenspeicher der Marktdaten + sortierten Listen (Wunsch Pascal:
// „Spielerpool lädt sehr langsam“). `marketInfoRows` für alle ≈ 50 000 Spieler der Welt
// ist die teure Stelle; die Ergebnisse hängen nur am Spielstand des Tages und an dem,
// was die Kenntnis verändert. Deshalb:
//   • ein Speicher im Modul (NICHT im Spielstand), Schlüssel `poolSig`: Datum, eigener
//     Verein, Bestand (wie poolRows), Transfers des Protokolls, Kenntnis-Quellen
//     (Scouting-Berichte/-Aufträge, Software/Abos, Scouts im Ausland, Verhandlungen,
//     Scouting-Stab). Ändert sich etwas davon, wird neu gerechnet – sonst nie.
//   • `warmPoolMarket` rechnet im Leerlauf in kleinen Stücken vor (requestIdleCallback,
//     je Stück ≤ ~12 ms), sobald die Zeit steht – beim Öffnen der Seite liegt alles bereit.
//   • sortierte Listen je Reiter/Sortierung werden mitgemerkt (`poolSorted`).
// Ergebnisse sind identisch mit der direkten Rechnung (je Zeile unabhängig).
// Zurückgesetzt über `clearPoolMarket` in game/resetModuleState.ts.
// =============================================================================
import { marketInfoRows } from './marketView';
import { poolRows, type PoolRow } from './playerPool';
import { staffEffectsOf } from './staffGame';
import type { Game } from './state';
import { personOf } from './person';
import { PackedMarketInfo } from './packedMarketInfo';

interface Store {
  sig: string;
  all: PoolRow[];
  /** gepackt (game/packedMarketInfo.ts): ≈ 45 MB weniger als ein Objekt je Spieler */
  info: PackedMarketInfo;
  /** Fortschritt des Vorrechnens (Index in `all`); = all.length → fertig. */
  done: number;
  sorted: Map<string, PoolRow[]>;
  /** Alle Zeilen nach geschätztem Marktwert absteigend (Standard „wie bei Transfermarkt“). */
  byValue?: PoolRow[];
}
let store: Store | null = null;

export function clearPoolMarket(): void { store = null; }

/** Schlüssel: alles, was Zeilen oder Kenntnis verändert. */
export function poolSig(g: Game): string {
  const sc = personOf(g).scouting;
  const talks = (personOf(g).transferTalks ?? []).map((t) => `${t.playerId}:${t.phase}:${t.pRound ?? 0}`).join(',');
  const tl = (g.transferLog?.wins ?? []).reduce((s, w) => s + w.e.length, 0);
  const jobs = sc?.jobs?.length ?? 0;
  let rep = 0, last = '';
  for (const r of Object.values(sc?.reports ?? {})) { rep += r.k; if (r.date > last) last = r.date; }
  const scoutFx = staffEffectsOf(g).scouting ?? 0;
  return [
    g.calendar.currentDate, g.managedClubId, Object.keys(g.players).length, Object.keys(g.youthPlayers ?? {}).length,
    g.worldPool?.p.length ?? 0, g.worldPool?.next ?? 0, tl,
    sc ? Object.keys(sc.reports ?? {}).length : 0, rep.toFixed(4), last, jobs, sc?.buys?.length ?? 0, sc?.subs?.length ?? 0,
    sc?.areas ? Object.values(sc.areas).reduce((a, x) => a + x.k, 0).toFixed(4) : '', talks, scoutFx.toFixed(4),
  ].join('|');
}

function fresh(g: Game): Store {
  const sig = poolSig(g);
  if (store?.sig === sig) return store;
  store = null; // alten Stand sofort freigeben (nicht beide zugleich im Speicher)
  const { rows } = poolRows(g);
  const all = rows.filter((r) => r.clubId !== g.managedClubId);
  store = { sig, all, info: new PackedMarketInfo(all.length), done: 0, sorted: new Map() };
  return store;
}

/** Ein Stück vorrechnen; true = fertig. */
function step(g: Game, s: Store, n: number): boolean {
  if (s.done >= s.all.length) return true;
  const part = s.all.slice(s.done, s.done + n);
  for (const [k, v] of marketInfoRows(g, part)) s.info.set(k, v);
  s.done += part.length;
  return s.done >= s.all.length;
}

/** Alle Zeilen (ohne eigenen Kader) + Marktdaten; rechnet Fehlendes sofort nach. */
export function poolMarket(g: Game): { all: PoolRow[]; info: PackedMarketInfo; sig: string } {
  const s = fresh(g);
  step(g, s, Infinity);
  return { all: s.all, info: s.info, sig: s.sig };
}

/**
 * Alle Zeilen nach geschätztem Marktwert absteigend – stabil wie `sortRows(…, { k: 'value', dir: -1 })`
 * (views/transfers/MarketTable.tsx); Filtern danach ergibt dieselbe Reihenfolge wie Sortieren der Teilmenge.
 */
export function poolByValue(g: Game): PoolRow[] {
  const { all, info } = poolMarket(g);
  const s = store!;
  if (!s.byValue) {
    const v = new Float64Array(all.length);
    all.forEach((r, i) => { v[i] = info.valueSum(r.id); });
    const idx = Array.from(all, (_, i) => i).sort((a, b) => v[b] - v[a] || a - b);
    s.byValue = idx.map((i) => all[i]);
  }
  return s.byValue;
}

/** Sortierte/gefilterte Liste merken (Schlüssel = Reiter + Filter + Sortierung). */
export function poolSorted(g: Game, key: string, make: () => PoolRow[]): PoolRow[] {
  const s = fresh(g);
  let l = s.sorted.get(key);
  if (!l) {
    l = make();
    if (s.sorted.size > 24) s.sorted.clear();
    s.sorted.set(key, l);
  }
  return l;
}

/** Ist der Speicher für den heutigen Stand fertig? */
export function poolMarketReady(g: Game): boolean {
  return !!store && store.sig === poolSig(g) && store.done >= store.all.length;
}

type IdleWin = { requestIdleCallback?: (f: (d: { timeRemaining: () => number }) => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * Im Leerlauf vorrechnen (Aufruf aus der Oberfläche, wenn die Zeit steht). `after` läuft am Ende
 * (z. B. Standardliste sortieren). Rückgabe: Abbrechen.
 */
export function warmPoolMarket(g: Game, after?: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const w = window as unknown as IdleWin;
  let stop = false, id = 0;
  const sig = poolSig(g);
  const run = (d?: { timeRemaining: () => number }) => {
    if (stop) return;
    if (poolSig(g) !== sig) return; // Stand hat sich geändert: der nächste Aufruf beginnt neu
    const s = fresh(g);
    const t0 = performance.now();
    // Kleine Stücke, bis das Zeitfenster des Leerlaufs aufgebraucht ist.
    while (!step(g, s, 400)) {
      const left = d ? d.timeRemaining() : 12 - (performance.now() - t0);
      if (left < 3 || performance.now() - t0 > 12) { schedule(); return; }
    }
    poolByValue(g);
    after?.();
  };
  const schedule = () => {
    id = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 1500 }) : window.setTimeout(() => run(), 40);
  };
  schedule();
  return () => { stop = true; if (w.cancelIdleCallback) w.cancelIdleCallback(id); else clearTimeout(id); };
}
