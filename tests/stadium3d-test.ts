// Stadion in 3D – Körper aus den Blöcken des Spiels (src/stadium3d/build.ts), ohne Browser.
//   npm run test:stadium3d
import { Vector3, type Mesh } from 'three';
import type { BlockId, StadiumBlock } from '../src/types';
import { BLOCK_IDS } from '../src/engine/stadiumBlocks';
import { SIZE_ROWS } from '../src/engine/stadiumRules';
import { buildStadium } from '../src/stadium3d/build';
import { emptyLand, grantLand, landMapOf } from '../src/engine/landMap';
import { INFRA_AREA } from '../src/data/groundsCatalog';
import { STYLE_LINES, STYLE_TEXT, styleLinesFor } from '../src/engine/stadiumStyles';
import { STYLE_SPECS } from '../src/stadium3d/styleParts';
import { plotViews } from '../src/views/club/stadium/plotViews';
import { MAX_DEPTH, dimOf, frameOf, profileOf } from '../src/stadium3d/layout';
import { loungeSlots } from '../src/stadium3d/lounges';
import { textMask } from '../src/stadium3d/seatLook';
import { cleanText } from '../src/engine/seatFont';
import { oneWay, routeOf } from '../src/stadium3d/actors';
import { pointAt } from '../src/stadium3d/traffic';
import type { Actor, P } from '../src/stadium3d/acc';

let failed = 0;
const ok = (cond: boolean, text: string) => { if (!cond) { failed++; console.log('FEHLER: ' + text); } };
const blk = (id: BlockId, rows: number[], o: Partial<StadiumBlock> = {}): StadiumBlock => ({ id, tiers: rows.map((r) => ({ seat: 'schale', rows: r })), roof: 'none', vip: false, lounges: 0, ...o });
const all = (rows: number[], o: Partial<StadiumBlock> = {}) => BLOCK_IDS.map((id) => blk(id, rows, o));
const bounds = (m: ReturnType<typeof buildStadium>) => {
  let lo = Infinity, hi = -Infinity, n = 0, bad = 0;
  // Weltlage: Bauteile mit eigener Lage (Tore, Banden, Tafeln) liegen erst über die Matrix richtig; Punkte je Dreieck (Index zählt)
  m.group.updateMatrixWorld(true);
  const v = new Vector3();
  m.group.traverse((x) => {
    // Pflanzen sind Instanzen (flora/instances.ts): die Grundform liegt im Ursprung, die echte Lage steckt in den Instanzmatrizen
    const g = (x as Mesh).geometry; if (!g || x.userData.flora) return;
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(x.matrixWorld); const y = v.y; if (!Number.isFinite(y) || !Number.isFinite(v.x) || !Number.isFinite(v.z)) bad++; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    n += g.index ? g.index.count : p.count;
  });
  return { lo, hi, n, bad };
};

// 1) Vorderkante: Blöcke schließen lückenlos aneinander (Ende des einen = Anfang des nächsten)
for (const track of [false, true]) {
  const d = dimOf(track);
  const ring: [BlockId, number, BlockId, number][] = [
    ['main_n', 1, 'main_m', 0], ['main_m', 1, 'main_s', 0], ['main_s', 1, 'curve_sw', 1], ['curve_sw', 0, 'south_w', 1], ['south_w', 0, 'south_e', 1],
    ['south_e', 0, 'curve_se', 0], ['curve_se', 1, 'opp_s', 1], ['opp_s', 0, 'opp_m', 1], ['opp_m', 0, 'opp_n', 1], ['opp_n', 0, 'curve_ne', 1],
    ['curve_ne', 0, 'north_e', 0], ['north_e', 1, 'north_w', 0], ['north_w', 1, 'curve_nw', 0], ['curve_nw', 1, 'main_n', 0],
  ];
  for (const [a, ta, b, tb] of ring) {
    const fa = frameOf(d, a, ta), fb = frameOf(d, b, tb);
    ok(Math.hypot(fa.x - fb.x, fa.y - fb.y) < 1e-6 && Math.hypot(fa.nx - fb.nx, fa.ny - fb.ny) < 1e-6, `Vorderkante${track ? ' (Laufbahn)' : ''}: ${a} und ${b} schließen nicht an`);
  }
}

// 2) Querschnitt: größere Ränge sind tiefer und höher, ein weiterer Rang ragt über den unteren
{
  let prev = { depth: 0, height: 0 };
  for (const r of SIZE_ROWS) { const p = profileOf(blk('main_m', [r]), false); ok(p.depth > prev.depth && p.height > prev.height, `Größe ${r}: Rang wächst nicht`); prev = p; }
  const two = profileOf(blk('main_m', [26, 16]), false), lg = profileOf(blk('main_m', [26, 16]), true);
  ok(two.tiers[1].d0 < two.tiers[0].d1, 'Mittelrang ragt nicht über den Unterrang');
  ok(two.tiers[1].z0 > two.tiers[0].z1 + 2, 'Mittelrang lässt keine Kopfhöhe über dem Unterrang');
  ok(lg.height > two.height && lg.tiers[1].lounge, 'Logenband hebt den Mittelrang nicht an');
  ok(profileOf(blk('opp_m', []), false).height === 0, 'Block ohne Rang hat Höhe');
}

// 3) Körper: endlich, auf dem Boden, Größe und Dreiecke im Rahmen
{
  const small = buildStadium({ blocks: BLOCK_IDS.map((id) => blk(id, id.startsWith('main') ? [8] : [])) });
  const mid = buildStadium({ blocks: all([26]) });
  const big = buildStadium({ blocks: all([36, 36, 36], { roof: 'full', lounges: 4 }), track: true });
  for (const [n, m] of [['klein', small], ['mittel', mid], ['groß', big]] as const) {
    const b = bounds(m);
    ok(b.bad === 0, `${n}: ${b.bad} Punkte sind keine Zahlen`);
    ok(b.lo > -0.1, `${n}: Körper reicht unter den Boden (${b.lo.toFixed(2)})`);
    ok(b.n === m.triangles * 3, `${n}: Dreiecke und Punkte passen nicht zusammen`);
    console.log(`${n}: ${m.triangles.toLocaleString('de-DE')} Dreiecke, Höhe ${b.hi.toFixed(1)} m, Radius ${m.radius.toFixed(0)} m`);
  }
  ok(small.group.children.filter((c) => c.userData.blockId).length === 14, 'Nicht jeder Block hat seine Gruppe');
  // Blöcke ohne Rang sind nur ein flacher Bauplatz (anklickbar), ohne Schatten
  const empty = small.group.children.filter((c) => c.userData.blockId && c.children.every((m) => m.userData.mat === 'pad'));
  ok(empty.length === 11 && empty.every((c) => c.children.length === 1), 'Blöcke ohne Rang sollen nur ein Bauplatz sein');
  const withVenues = buildStadium({ blocks: all([26]), venues: [{ key: 'catering', level: 2, max: 5 }, { key: 'museum', level: 0, max: 2 }] });
  ok(withVenues.group.children.filter((c) => c.userData.venueKey).length === 2 && !!withVenues.anchors['venue:catering'] && !!withVenues.anchors.main_m, 'Plätze im Umfeld oder Beschriftungspunkte fehlen');
  // Nichts verschiebt sich beim Ausbau: Plätze und Kamera hängen nicht an der Tribünentiefe
  const grown = buildStadium({ blocks: all([36, 36]), venues: [{ key: 'catering', level: 2, max: 5 }] });
  ok(grown.anchors['venue:catering'].join() === withVenues.anchors['venue:catering'].join() && grown.radius === withVenues.radius && grown.plaza === withVenues.plaza, 'Umfeld verschiebt sich beim Ausbau');
  withVenues.dispose(); grown.dispose();
  // Leute auf dem Vorplatz gehen über den Rundweg: kein Wegstück führt durch das Stadion oder die Buden davor
  {
    const m = buildStadium({ blocks: all([26]), land: 0, venues: ['merchandising', 'megastore', 'catering', 'museum', 'vereinsheim', 'fanZone'].map((key) => ({ key, level: 3, max: 5 })) });
    const walkers = m.actors.filter((a) => a.kind === 'person' && a.via);
    // innen = näher als 27 m hinter der größtmöglichen Tribüne (gerundetes Rechteck wie der Vorplatz)
    const sx = m.dim.fx - m.dim.r, sy = m.dim.fy - m.dim.r, lim = m.dim.r + MAX_DEPTH + 27;
    let inside = 0;
    for (const a of walkers) { const pts = [a.a, ...a.via!, a.b]; for (let i = 1; i < pts.length; i++) for (let s = 0; s <= 20; s++) { const x = pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * s) / 20, y = pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * s) / 20; if (Math.hypot(Math.max(0, Math.abs(x) - sx), Math.max(0, Math.abs(y) - sy)) < lim) inside++; } }
    ok(walkers.length >= 18 && inside === 0, `Leute laufen durch Stadion oder Buden (${walkers.length} Figuren, ${inside} Punkte innen)`);
    m.dispose();
  }
  // Stillinien: fünf bis 2021, acht ab 2022; jede Linie hat für jede Epoche Text und Bauweise
  ok(styleLinesFor(2).length === 5 && styleLinesFor(3).length === 8 && styleLinesFor(1, 'G').includes('G'), 'Stillinien je Epoche stimmen nicht');
  for (const l of STYLE_LINES) ok(STYLE_TEXT[l.id].length === 5 && STYLE_SPECS[l.id]?.length === 5 && STYLE_SPECS[l.id].every(Boolean), `Stillinie ${l.id} unvollständig`);
  // Spieler im Training tragen das Kennzeichen für die fertigen Spielermodelle (trainingSquad.ts), auch die Passpaare am Ball
  {
    const map = landMapOf('probe', 'stadtrand');
    const st = grantLand(map, [{ key: 'trainingCenter', parcels: INFRA_AREA.trainingCenter[5], prefer: 'west' }], '1990-01-01');
    const m = buildStadium({ blocks: all([26]), land: 0, plots: plotViews(map, st, '1990-07-01', { trainingCenter: 5 }) });
    const squad = m.actors.filter((a) => a.kind === 'person' && a.player != null);
    ok(squad.length >= 10, `Training: zu wenige Spieler mit Spielermodell (${squad.length})`);
    ok(squad.some((a) => a.player === 0) && squad.some((a) => a.player === 1), 'Training: Vereinstrikot und Leibchen fehlen');
    ok(squad.every((a) => a.speed <= 2.3), 'Training: Spieler laufen schneller, als die Geh-Aufnahme hergibt');
    m.dispose();
  }
  // Rechtsverkehr: von zwei entgegenkommenden Bussen oder Bahnen fährt jeder rechts vom anderen.
  // Von oben gesehen (x nach rechts, y nach unten) liegt rechts von der Fahrtrichtung (dx, dy) die Richtung (−dy, dx).
  {
    // Busse nur auf Stufe 1, ab Stufe 2 fahren Straßenbahnen die Schleife (transit.ts); Wege über Zwischenpunkte: jeder Abschnitt zählt
    for (const [kind, level] of [['bus', 1], ['tram', 3]] as const) {
      const m = buildStadium({ blocks: all([26]), land: 0, venues: [{ key: 'transit', level, max: 4 }], plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') });
      const v = m.actors.filter((x) => x.kind === kind);
      let pairs = 0, wrong = 0;
      for (const p of v) for (const q of v) {
        const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1];
        if (dx * ex + dy * ey >= 0) continue; // nur Gegenverkehr
        pairs++; if ((p.a[0] - q.b[0]) * -dy + (p.a[1] - q.b[1]) * dx <= 0) wrong++;
      }
      ok(pairs > 0 && wrong === 0, `${kind}: kein Rechtsverkehr (${wrong} von ${pairs} Paaren links)`);
      m.dispose();
    }
  }
  // Autos auf der Ringstraße (traffic.ts): fahren in beiden Spuren und nie durch Bahn, Bus oder Fußgänger auf der Fahrbahn
  for (const level of [0, 1, 4]) {
    const m = buildStadium({ blocks: all([26]), land: 0, venues: [{ key: 'transit', level, max: 4 }], plots: plotViews(landMapOf('probe', 'stadtteil'), emptyLand(), '1990-07-01') });
    const cars = m.actors.filter((a) => a.kind === 'car'), others = m.actors.filter((a) => (a.kind === 'tram' || a.kind === 'bus') && a.oneWay);
    const peds = m.actors.filter((a) => a.kind === 'person' && a.ride).map((a) => ({ a, r: routeOf(a) }));
    const LEN: Record<string, number> = { tram: 28.4, bus: 12.2, car: 4.6 };
    const pts = (a: Actor, t: number) => { const r = routeOf(a), d = oneWay((t * a.speed) / r.len + a.phase, a.stop, a.pause ?? 0.1) * r.len, L = LEN[a.kind], o: P[] = []; for (let s = -L / 2; s <= L / 2; s += 1.5) o.push(pointAt(r, d + s)); return o; };
    let hit = 0;
    for (let t = 0; t < 1200; t += 0.5) for (const c of cars) {
      const cp = pts(c, t);
      for (const v of others) { const vp = pts(v, t); if (cp.some((p) => vp.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.2))) hit++; }
      for (const { a, r } of peds) { const rd = a.ride!, x = t * rd.rate + rd.phase, w = (x - Math.floor(x) - rd.from) / (rd.to - rd.from); if (w <= 0 || w >= 1) continue; const q = pointAt(r, w * r.len); if (cp.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.3)) hit++; }
    }
    ok(cars.length >= 4 && hit === 0, `Ringstraße Stufe ${level}: ${cars.length} Autos, ${hit} Zusammenstöße`);
    m.dispose();
  }
  // Stile: alle 25 Ausprägungen bauen sich mit jedem Dach, bleiben über dem Boden und unterscheiden sich
  const seen = new Set<number>();
  for (const line of 'ABCDE') for (let ep = 0; ep < 5; ep++) {
    for (const roof of ['none', 'partial', 'full'] as const) {
      const bl = all([26, 16]).map((b) => ({ ...b, roof }));
      const m = buildStadium({ blocks: bl, styles: Object.fromEntries(bl.map((b) => [b.id, line + ep])) });
      const bb = bounds(m);
      ok(m.triangles > 0 && bb.lo > -0.1 && Number.isFinite(bb.hi) && bb.hi < 120, `Stil ${line}${ep} mit Dach ${roof}: Geometrie fehlerhaft (${bb.lo} … ${bb.hi})`);
      if (roof === 'full') seen.add(m.triangles);
      m.dispose();
    }
  }
  ok(seen.size >= 20, `Stile unterscheiden sich kaum (${seen.size} verschiedene Netze)`);
  // Grundstück: Zaun an der Grenze, jedes zugekaufte Grundstück kommt dazu (höchstens zwölf)
  {
    const bl = all([26]);
    const tri = (land?: number) => { const m = buildStadium({ blocks: bl, land }); const n = m.triangles; m.dispose(); return n; };
    ok(tri(0) > tri(undefined) && tri(3) > tri(0) && tri(12) > tri(3) && tri(40) === tri(12), 'Grundstücksgrenze oder Grundstücke fehlen');
  }
  // Spieltag: Zuschauer folgen der Auslastung, sitzen über den Stufen und werden bei sehr großen Stadien gedeckelt
  {
    const bl = all([26, 26]);
    const cr = (rate: number) => { const m = buildStadium({ blocks: bl, crowd: { rate, home: '#c0392b' } }); const r = { n: m.crowd, lo: bounds(m).lo }; m.dispose(); return r; };
    const half = cr(0.5), full = cr(1);
    ok(cr(0).n === 0 && half.n > 2000 && full.n > half.n * 1.7 && full.n < half.n * 2.3, `Zuschauer folgen der Auslastung nicht (${half.n} / ${full.n})`);
    const big = buildStadium({ blocks: all([36, 36, 36]), crowd: { rate: 1, home: '#c0392b' } });
    ok(big.crowd > 0 && big.crowd <= 70000, `Deckel für Zuschauer greift nicht (${big.crowd})`);
    big.dispose();
    const st = buildStadium({ blocks: bl, crowd: { rate: 1, home: '#c0392b' }, sites: { main_m: { kind: 'scaffold', progress: 0.5, target: bl.find((b) => b.id === 'main_m')! } } });
    ok(st.crowd < full.n, 'auf der Baustelle sitzt niemand');
    st.dispose();
  }
  // Baustellen: Gerüst und Kran kommen dazu; ein abgeräumter Block wächst mit dem Fortschritt
  {
    const bl = all([26, 26]);
    const base = buildStadium({ blocks: bl }); const n0 = base.triangles; base.dispose();
    const sc = buildStadium({ blocks: bl, sites: { main_m: { kind: 'scaffold', progress: 0.5, target: bl.find((b) => b.id === 'main_m')! } } });
    ok(sc.triangles > n0 + 200 && bounds(sc).hi > 30, 'Gerüst oder Kran fehlen');
    sc.dispose();
    const rise = (p: number) => { const m = buildStadium({ blocks: bl, sites: Object.fromEntries(bl.map((b) => [b.id, { kind: 'rising', progress: p, target: b }])) }); const r = { n: m.triangles, lo: bounds(m).lo }; m.dispose(); return r; };
    ok(rise(0.05).n < rise(0.5).n && rise(0.5).n < rise(0.95).n && rise(0.05).lo > -0.1, 'Rohbau wächst nicht mit dem Fortschritt');
  }
  // Ausstattung: Banden, Tafeln, Flutlicht kommen dazu; Würfel nur unter vollem Dach; Masten nur ohne Dach über den Geraden
  const count = (eq: object, blocks = all([26])) => { const m = buildStadium({ blocks, equipment: eq }); const n = m.triangles; m.dispose(); return n; };
  const bare = count({});
  ok(count({ ads: 'holz' }) > bare, 'Banden fehlen');
  ok(count({ board: 'elektro', spots: ['north', 'sw'] }) > count({ board: 'elektro', spots: ['north'] }), 'Zweite Anzeigetafel fehlt');
  ok(count({ board: 'cube', spots: ['center'] }) === bare, 'Videowürfel ohne Dach darf nicht hängen');
  const fullRoof = all([26]).map((b) => ({ ...b, roof: 'full' as const }));
  ok(count({ board: 'cube', spots: ['center'] }, fullRoof) > count({}, fullRoof), 'Videowürfel unter dem Dach fehlt');
  ok(count({ board: 'ledcube', spots: ['center'] }, fullRoof) > count({ board: 'cube', spots: ['center'] }, fullRoof), 'Videowände plus Würfel: die Wände fehlen');
  ok(count({ board: 'modcube', spots: ['center'] }, fullRoof) > count({ board: 'cube', spots: ['center'] }, fullRoof), 'Großer Videowürfel: das Laufband fehlt');
  ok(count({ boards: [{ kind: 'elektro', spots: ['nw'] }, { kind: 'led', spots: ['north'] }, { kind: 'cube', spots: ['center'] }] }, fullRoof) > count({ board: 'cube', spots: ['center'] }, fullRoof), 'Kombinierte Anzeigen fehlen');
  ok(count({ boards: [{ kind: 'ring', spots: [] }] }) > bare && count({ boards: [{ kind: 'halo', spots: [] }] }) === bare && count({ boards: [{ kind: 'halo', spots: [] }] }, fullRoof) > count({}, fullRoof), 'Videoring ums Stadion, Videoring am Dach nur unter vollem Dach');
  ok(count({ floodlight: 2 }) > bare && count({ floodlight: 2 }, fullRoof) < count({ floodlight: 2 }) - bare + count({}, fullRoof), 'Flutlicht: Masten ohne Dach, Lichtband unter dem Dach');
  ok(bounds(mid).hi < bounds(big).hi && mid.depth < big.depth, 'Großes Stadion ist nicht größer als das mittlere');
  ok(bounds(big).hi < 80, 'Größtes Stadion ist unglaubwürdig hoch');
  ok(big.triangles < 600_000, `Größtes Stadion hat zu viele Dreiecke (${big.triangles})`);
  const roofed = buildStadium({ blocks: all([26], { roof: 'partial' }) });
  ok(roofed.triangles > mid.triangles && bounds(roofed).hi > bounds(mid).hi, 'Dach fehlt im Körper');
  for (const m of [small, mid, big, roofed]) m.dispose();
}

// Logen, VIP-Bereich, Sitzfarben und Schriftzüge (Wunsch Pascal 17.12.2026)
{
  const dim = dimOf(false);
  const blk = (id: BlockId, seat: 'schale' | 'steh', tiers: number, lounges = 0, vip = false): StadiumBlock => ({ id, tiers: [26, 16].slice(0, tiers).map((rows) => ({ seat, rows })), roof: 'full', lounges, vip });
  const one = profileOf(blk('main_m', 'schale', 1, 4), true);
  ok(!!one.box && one.depth > profileOf(blk('main_m', 'schale', 1), false).depth, 'Ein Rang mit Logen: Logenreihe fehlt');
  const two = profileOf(blk('main_m', 'schale', 2, 6, true), true);
  const slots = loungeSlots(dim, blk('main_m', 'schale', 2, 6, true), two);
  // Logenebene wie in Frankfurt: Balkon mit zwei Reihen hinter dem vollen Unterrang, Mittelrang über der Logendecke
  const B = two.balcony, plain = profileOf(blk('main_m', 'schale', 2), false);
  ok(!!B && B.rows === 2 && B.d0 >= two.tiers[0].d1 - 0.01 && B.z0 > two.tiers[0].z1, 'Logenbalkon fehlt oder liegt im Unterrang');
  ok(!!B && two.tiers[1].z0 > B.zc && two.height > plain.height + 3, 'Logenebene hebt den Mittelrang nicht an');
  ok(two.tiers[0].rows === 26 && two.tiers[0].d1 === plain.tiers[0].d1, 'Unterrang mit Logen ist nicht vollständig');
  ok(slots.filter((x) => !x.vip).length === 6 && slots.filter((x) => x.vip).length === 1, `Logen: ${slots.length} Abschnitte statt 6 Logen + Business-Club`);
  ok(slots.every((x) => x.t0 >= 0 && x.t1 <= 1 && x.t1 > x.t0), 'Logen liegen außerhalb des Blocks');
  const side = (seat: 'schale' | 'steh') => (['main_n', 'main_m', 'main_s'] as BlockId[]).map((id) => blk(id, seat, 2));
  ok(!!textMask(dim, side('schale'), {}, 'main', 'Frankfurt Rot'), 'Schriftzug auf Sitzplätzen fehlt');
  ok(!textMask(dim, side('steh'), {}, 'main', 'Frankfurt Rot'), 'Schriftzug auf Stehplätzen darf es nicht geben');
  ok(cleanText('Fußball-Club Ünterhaching 1904 é') === 'FUSSBALL-CLUB ÜNTE', `Text bereinigen: ${cleanText('Fußball-Club Ünterhaching 1904 é')}`);
  const look = buildStadium({ blocks: side('schale'), seatLook: { sides: { main: '#1d3d7a' }, text: { main: { text: 'ABC', color: '#ffffff' } } } });
  ok(look.mats.seatMain.color.getHexString() === '1d3d7a' && look.mats.seatTextMain.color.getHexString() === 'ffffff', 'Sitzfarbe/Schriftfarbe nicht im Material');
  look.dispose();
}

console.log(failed ? `${failed} Fehler` : 'Alle 3D-Stadion-Tests bestanden');
process.exit(failed ? 1 : 0);
