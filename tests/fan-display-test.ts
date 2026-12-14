// Fans und Choreos im 3D-Stadion: Regeln je Epoche/Land (engine/fanDisplay.ts) und Bau ohne Browser (stadium3d/fans.ts).
//   npm run test:fandisplay
import type { BlockId, StadiumBlock } from '../src/types';
import { BLOCK_IDS } from '../src/engine/stadiumBlocks';
import { fanDisplay } from '../src/engine/fanDisplay';
import { buildStadium } from '../src/stadium3d/build';

let failed = 0;
const ok = (cond: boolean, text: string) => { if (!cond) { failed++; console.log('FEHLER: ' + text); } };
const many = (year: number, cc: string, heat = 0) => Array.from({ length: 200 }, (_, i) => fanDisplay({ year, cc, rivalHeat: heat, rate: 0.9, seed: `s${i}` }));
const share = (xs: ReturnType<typeof many>, f: (d: ReturnType<typeof fanDisplay>) => boolean) => xs.filter(f).length / xs.length;

// 1) Epochen: 70er lange Fahnenstangen, Strickschals, keine Doppelhalter, keine Blockfahnen
const ger78 = many(1978, 'ger');
ok(ger78.every((d) => d.poleLength > 3 && d.scarfKind === 'knit' && d.doubles === 0), '1978: lange Stangen, Strickschals, keine Doppelhalter');
ok(ger78.every((d) => d.tifo !== 'sheet' && d.tifo !== 'mosaic'), '1978 Deutschland: keine Blockfahne und kein Mosaik');
ok(ger78.every((d) => d.paper > 0.2), '1978: Papierschnipsel gehören dazu');
// 2) Ultras: Doppelhalter und Choreos erst mit der Szene; Derby macht Choreos häufiger
const ger08 = many(2008, 'ger'), ger08d = many(2008, 'ger', 80);
ok(ger08.every((d) => d.doubles > 0 && d.scarfKind === 'printed'), '2008: Doppelhalter und bedruckte Schals');
ok(share(ger08d, (d) => !!d.tifo) > share(ger08, (d) => !!d.tifo) + 0.15, 'Derby bringt deutlich mehr Choreos');
// 3) Italien: Curva früh mit Pyro und Vorsänger; England nach 1990 ohne Pyro, ohne Trommel, kaum Fahnen
const ita85 = many(1985, 'ita', 80), eng10 = many(2010, 'eng', 80);
ok(share(ita85, (d) => d.flares > 0) > 0.4 && ita85.every((d) => d.capo), 'Italien 1985 im Derby: oft Bengalos, Vorsänger');
ok(eng10.every((d) => d.flares === 0 && d.drums === 0 && d.swingFlags <= 2 && !d.capo), 'England 2010: keine Pyro, keine Trommel, kaum Fahnen');
ok(share(many(2020, 'ger', 80), (d) => d.flares > 0) < share(ita85, (d) => d.flares > 0), 'Pyro in Deutschland 2020 seltener als in Italien 1985');
// 3b) Trikots und Vermummte im Fanblock (Wunsch Pascal 14.12.2026): Trikots nehmen zu, Vermummte nur mit Ultraszene; mehr Fahnen als Doppelhalter
const avg = (xs: ReturnType<typeof many>, f: (d: ReturnType<typeof fanDisplay>) => number) => xs.reduce((a, d) => a + f(d), 0) / xs.length;
ok(avg(many(2024, 'ger'), (d) => d.jerseys) > avg(ger78, (d) => d.jerseys) + 0.25, 'Trikotanteil 2024 nicht deutlich höher als 1978');
ok(ger78.every((d) => d.masked === 0), '1978: keine Vermummten');
ok(avg(many(2015, 'ita', 80), (d) => d.masked) > 0.05, 'Italien 2015 im Derby: Vermummte fehlen');
ok(eng10.every((d) => d.masked < 0.05), 'England 2010: kaum Vermummte');
ok(ger08.every((d) => d.swingFlags > d.doubles * 1.5), '2008: Doppelhalter überwiegen die Schwenkfahnen');
// 4) gleiche Eingabe = gleiches Bild
ok(JSON.stringify(fanDisplay({ year: 1999, cc: 'ger', rate: 1, seed: 'x' })) === JSON.stringify(fanDisplay({ year: 1999, cc: 'ger', rate: 1, seed: 'x' })), 'Gleiche Eingabe, anderes Ergebnis');

// 5) Bau ohne Browser: Kurve Nord, Gäste Südost
const blocks: StadiumBlock[] = BLOCK_IDS.map((id) => ({ id, tiers: [{ seat: id.startsWith('north') ? 'steh' : 'schale', rows: 26 }], roof: 'none', vip: false, lounges: 0 }));
const crowd = { rate: 0.95, home: '#c0392b', alt: '#ffffff', away: '#2f6fb5', fanBlocks: ['north_w', 'north_e'] as BlockId[], awayBlocks: ['curve_se'] as BlockId[] };
const plain = buildStadium({ blocks, crowd });
for (const [name, d] of [['1978', fanDisplay({ year: 1978, cc: 'ger', rate: 0.95, seed: 'a' })], ['Mosaik', { ...fanDisplay({ year: 2005, cc: 'ger', rate: 0.95 }), tifo: 'mosaic' as const }], ['Blockfahne', { ...fanDisplay({ year: 2010, cc: 'ger', rate: 0.95 }), tifo: 'sheet' as const }], ['Pyro', { ...fanDisplay({ year: 1990, cc: 'ita', rate: 0.95 }), flares: 12, smoke: 0.6 }]] as const) {
  for (const detail of ['low', 'high'] as const) {
    const m = buildStadium({ blocks, crowd, fans: { display: d }, detail });
    const c = m.fans?.counts;
    ok(!!c && c.banners > 0, `${name}/${detail}: keine Zaunfahnen`);
    if (name === '1978') ok(!!c && c.scarves > 100 && c.swing > 0, `${name}/${detail}: Schals und Schwenkfahnen fehlen`);
    if (name === 'Mosaik') ok(!!c && c.cards > 500 && c.flags === 0, `${name}/${detail}: Tafeln fehlen oder Fahnen trotz Choreo`);
    if (name === 'Blockfahne') ok(!!c && c.sheets === 2, `${name}/${detail}: Blockfahne fehlt`);
    if (name === 'Pyro') ok(!!c && c.flares === 12, `${name}/${detail}: Bengalos fehlen`);
    ok(m.crowd === (detail === 'low' ? plain.crowd : m.crowd), 'Fans ändern die Zahl der Zuschauer');
    ok(m.triangles - (detail === 'low' ? plain.triangles : 0) < 400_000 || detail === 'high', `${name}: Fans zu teuer (${m.triangles - plain.triangles} Dreiecke)`);
    m.fans?.tick(1); m.fans?.celebrate(1, 1); m.fans?.tick(2);
    ok((m.fans?.uniforms.uJumpHome.value ?? 0) > 0.9, `${name}/${detail}: Torjubel springt nicht an`);
    m.fans?.tick(30);
    ok((m.fans?.uniforms.uJumpHome.value ?? 1) === 0, `${name}/${detail}: Torjubel klingt nicht ab`);
    m.dispose();
  }
}
plain.dispose();

console.log(failed ? `${failed} Fehler` : 'Alle Fan-Tests bestanden');
process.exit(failed ? 1 : 0);
