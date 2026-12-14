// Amateurebenen für alle Top-Ligen (Wunsch Pascal 14.12.2026): 3./4. Ebene für die Länder auf Rang 1–14,
// Zugang aus dem Amateur-Pool per Los nach Stärke, geschlossene Ligen (data/amateurAccess.ts).
// Aufruf: node scripts/run-ts.mjs tests/amateur-tiers-test.ts [saisons]
import { allEuroClubs } from '../src/data/europe';
import { advanceWorldSeason, initWorld } from '../src/engine/world';
import { worldOverlay } from '../src/engine/worldData';
import { deepIdsOf, updateWorldDepths } from '../src/engine/worldDeep';
import { DEEP3_RANK, DEEP4_RANK, hasDeepData, leagueRanking } from '../src/data/world/deepStructure';
import { COUNTRY_BY_KEY, seasonLabelOf } from '../src/data/world/countries';
import { entryFor } from '../src/data/amateurAccess';
import { lotteryOrder } from '../src/engine/amateurLottery';
import { rng } from '../src/engine/worldRandom';
import { poolNote } from '../src/game/leaguePyramid';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const N = Number(process.argv[2] ?? 30);
let fails = 0;
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${msg}`); if (!cond) fails++; };

// 1) Jedes Land, das 1975–2025 je auf Rang 1–14 stand, hat Strukturdaten für Ebene 3/4.
{
  const missing = new Set<string>();
  for (let y = 1975; y <= 2025; y += 5) for (const [i, k] of leagueRanking(y).entries()) {
    if (i >= DEEP3_RANK) break;
    const cc = COUNTRY_BY_KEY[k]?.cc;
    if (cc && cc !== 'gdr' && !hasDeepData(cc)) missing.add(`${k} ${y}`);
  }
  ok(!missing.size, `Top-${DEEP3_RANK}-Länder mit Strukturdaten (Grenzen 4. Ebene bis Rang ${DEEP4_RANK})${missing.size ? `: fehlt ${[...missing].join(', ')}` : ''}`);
}

// 2) Los nach Stärke: der Stärkste gewinnt am häufigsten, aber nicht immer; Abstand 4 ≈ Faktor e.
{
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const str: Record<string, number> = { a: 60, b: 56, c: 52, d: 48, e: 44 };
  const wins: Record<string, number> = { a: 0, b: 0, c: 0, d: 0, e: 0 };
  const r = rng(12345);
  for (let i = 0; i < 20000; i++) wins[lotteryOrder(ids, (x) => str[x], r)[0]]++;
  const p = (k: string) => wins[k] / 20000;
  ok(p('a') > 0.5 && p('a') < 0.75, `Los: Stärkster gewinnt ${Math.round(p('a') * 100)} % (Soll 55–70 %)`);
  ok(p('b') > 0.15 && p('e') > 0.002, `Los: Zweiter ${Math.round(p('b') * 100)} %, Schwächster ${(p('e') * 100).toFixed(1)} % (> 0)`);
  ok(Math.abs(p('a') / p('b') - Math.E) < 0.4, `Los: Verhältnis Stärke +4 = ${(p('a') / p('b')).toFixed(2)} (Soll ≈ e)`);
}

// 3) Zugangsdaten: Schottland geschlossen bis 2014, England Wiederwahl, Spanien offen.
ok(entryFor('sco', 1985, 3) === 0 && entryFor('sco', 2000, 4) === 0 && entryFor('sco', 2015, 4) === 1, 'Schottland: Liga bis 2014 geschlossen, danach Play-off (1)');
ok(entryFor('eng', 1980, 4) === 0 && entryFor('eng', 1990, 4) === 1 && entryFor('eng', 2010, 4) === 2, 'England: Wiederwahl bis 1986, dann 1, ab 2002 2');
ok((entryFor('esp', 1990, 4) ?? 0) > 0, 'Spanien: Tercera offen für Amateure');
ok(poolNote('sco', 1985, 3).includes('kein Aufstieg') && poolNote('esp', 1990, 4).includes('Los'), 'Ligensystem: Hinweis am Amateur-Pool (geschlossen / Los)');

// 4) Hintergrund ab 1975: neue Länder bekommen ihre Ebenen, Zugang wie in den Daten, kein Verein doppelt.
{
  const euro = { ...allEuroClubs() };
  const w = initWorld(euro, 1975, { overlay: worldOverlay({ home: 'ger' }) });
  updateWorldDepths(w, euro, 1975);
  const depth0 = Object.fromEntries(Object.values(w.countries).map((c) => [c.name, c.depth ?? 2]));
  console.log('     Tiefe 1975:', Object.entries(depth0).filter(([, d]) => d > 2).map(([k, d]) => `${k} ${d}`).join(', '));
  ok(Object.values(depth0).filter((d) => d > 2).length >= 12, 'mindestens 12 Länder mit 3./4. Ebene ab 1975');
  const where = (id: string): number => {
    for (const c of Object.values(w.countries)) {
      if (c.tiers[0].includes(id)) return 1;
      if (c.tiers[1].includes(id)) return 2;
      const k = (c.deep ?? []).findIndex((d) => d.ids.includes(id));
      if (k >= 0) return k + 3;
      if (c.pool?.includes(id)) return 9;
    }
    return 0;
  };
  let scoClosedMoves = 0, espPoolIn = 0, espSeasons = 0, dup = 0;
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const y = 1975 + i;
    const sco = w.countries['Schottland'];
    const watch = sco?.deep?.length ? [...deepIdsOf(sco), ...(sco.pool ?? [])] : [];
    const tier0 = new Map(watch.map((id) => [id, where(id)]));
    const esp = w.countries['Spanien'];
    const espPool = new Set(esp?.deep?.length === 2 ? esp.pool ?? [] : []);
    advanceWorldSeason(w, euro, seasonLabelOf(y), y + 1, y >= 1995 ? 3 : 2, undefined, () => false);
    updateWorldDepths(w, euro, y + 1);
    // Schottland bis 1993/94: keine sportlichen Wechsel zwischen der 3. Ebene und den Amateuren (nur Aufstockung).
    if (y < 1993 && tier0.size) {
      const third = new Set(sco.deep[0]?.ids ?? []);
      for (const [id, t] of tier0) if (t >= 4 && third.has(id)) { scoClosedMoves++; if (process.env.DBG) console.log('     sco', y, id, euro[id]?.name, t, 'size', sco.deep[0].ids.length, 't2', sco.tiers[1].length); }
    }
    if (espPool.size && esp?.deep?.[1]) { espSeasons++; espPoolIn += esp.deep[1].ids.filter((id) => espPool.has(id)).length; }
    for (const c of Object.values(w.countries)) {
      if (!c.deep?.length) continue; // nur Länder mit tieferen Ebenen (Weltdaten-Dubletten anderer Länder sind älter)
      const all = [...c.tiers[0], ...c.tiers[1], ...deepIdsOf(c), ...(c.pool ?? [])];
      dup += all.length - new Set(all).size;
      // Erfundene Vereine einer Stadt nie mit gleichem Namen.
      const names = all.map((id) => euro[id]?.name).filter(Boolean);
      dup += names.length - new Set(names).size;
      if (process.env.DBG && names.length !== new Set(names).size) console.log('     dup', y, c.name, names.filter((n, i) => names.indexOf(n) !== i).join(','));
    }
  }
  const depthN = Object.fromEntries(Object.values(w.countries).map((c) => [c.name, c.depth ?? 2]));
  console.log(`     Tiefe ${1975 + N}:`, Object.entries(depthN).filter(([, d]) => d > 2).map(([k, d]) => `${k} ${d}`).join(', '));
  console.log(`     ${N} Saisons in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  ok(dup === 0, `kein Verein/Name doppelt im Land (${dup})`);
  // Nur Ausgleich, wenn die Weltdaten an der Grenze 2/3 ungleich viele Auf- und Absteiger haben (Ligagröße bleibt).
  ok(scoClosedMoves <= Math.ceil(N / 4), `Schottland vor 1994: Amateure kommen nur zum Größenausgleich in die 3. Ebene (${scoClosedMoves} in ${N} Saisons)`);
  if (espSeasons) ok(espPoolIn / espSeasons >= 12 && espPoolIn / espSeasons <= 20, `Spanien: Amateure in die 4. Ebene je Saison ${(espPoolIn / espSeasons).toFixed(1)} (Soll 4 × 4 Staffeln)`);
  const json = JSON.stringify({ w, euro }).length;
  console.log(`     Welt + Vereine nach ${N} Saisons: ${(json / 1024).toFixed(0)} KB JSON`);
}

console.log(fails ? `\n${fails} FEHLER` : '\nalles OK');
process.exit(fails ? 1 : 0);
