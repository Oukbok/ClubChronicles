// Finaltag (engine/finalCeremony.ts): Lage je Epoche, Einlaufen am Podest vorbei, Siegerehrung mit Übergabe und Recken.
//   npm run test:ceremony
import { awardScript, ceremonyLayout, stageSlots, walkoutScript } from '../src/engine/finalCeremony';

let failed = 0;
const ok = (cond: boolean, text: string) => { if (!cond) { failed++; console.log('FEHLER: ' + text); } };

// 1) Epochen
ok(ceremonyLayout(1978).era === 'classic' && !ceremonyLayout(1978).kids && ceremonyLayout(1978).confetti === 0, '1978: schlicht, keine Einlaufkinder, kein Konfetti');
ok(ceremonyLayout(1999).era === 'tv' && ceremonyLayout(1999).kids && ceremonyLayout(1999).confetti > 0, '1999: Fernsehbühne, Einlaufkinder, Konfetti');
ok(ceremonyLayout(2015).sparks && ceremonyLayout(2015).stage.w > ceremonyLayout(1978).stage.w, '2015: große Bühne mit Funken');
for (const fy of [41, 48]) { const L = ceremonyLayout(2000, fy); ok(L.podium.y > 34 && L.podium.y < fy, `Podest zwischen Seitenlinie und Tunnel (Vorderkante ${fy})`); }

for (const year of [1978, 1999, 2015]) for (const fy of [41, 48]) {
  const L = ceremonyLayout(year, fy);
  // 2) Einlaufen: alle Spieler laufen dicht am Podest vorbei, keiner durch das Podest; am Ende stehen alle in einer Reihe
  const w = walkoutScript(L);
  const players = w.cast.map((c, i) => [c, i] as const).filter(([c]) => c.role === 'player' || c.role === 'keeper').map(([, i]) => i);
  ok(players.length === 22, `${year}: 22 Spieler laufen ein`);
  const near = new Map<number, number>();
  for (let t = 0; t < w.duration; t += 0.1) {
    const f = w.at(t);
    f.actors.forEach((a, i) => {
      if (!a.visible) return;
      const d = Math.hypot(a.x - L.podium.x, a.y - L.podium.y);
      near.set(i, Math.min(near.get(i) ?? 99, d));
    });
  }
  ok(players.every((i) => (near.get(i) ?? 99) < 2.2), `${year}/${fy}: jeder Spieler läuft am Podest vorbei (Abstand < 2,2 m)`);
  ok([...near.values()].every((d) => d > 0.7), `${year}/${fy}: niemand läuft durch das Podest`);
  // unter dem Vordach (Pfosten bei ±2,2 m, Tunnelmund ±1,9 m): niemand an den Wänden, niemand ineinander
  let wall = 0, clash = 0;
  for (let t = 0; t < w.duration; t += 0.1) {
    const f = w.at(t).actors.filter((a) => a.visible && a.y > 35);
    for (const a of f) if (Math.abs(a.x) > 1.9 - 0.2) wall++;
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y) < 0.42) clash++;
  }
  ok(wall === 0, `${year}/${fy}: niemand läuft durch Tunnelwand oder Pfosten (${wall})`);
  ok(clash === 0, `${year}/${fy}: im Tunnel läuft niemand durch einen anderen (${clash})`);
  const end = w.at(w.duration + 5).actors;
  ok(players.every((i) => Math.abs(end[i].y - 10.6) < 0.01 && end[i].moving === 0 && Math.abs(end[i].heading) < 0.01), `${year}: Aufstellung vor der Haupttribüne, Blick zur Tribüne`);
  const xs = players.map((i) => end[i].x).sort((a, b) => a - b);
  ok(xs.every((x, k) => k === 0 || x - xs[k - 1] > 0.8), `${year}: in der Reihe stehen alle mit Abstand`);
  ok(w.at(0).actors.filter((a) => a.visible).length <= 3, `${year}: am Anfang sind nur die Schiedsrichter unterwegs`);

  // 3) Siegerehrung: alle Sieger stehen auf der Bühne, der Kapitän hält den Pokal hoch, Konfetti erst beim Recken
  const s = awardScript(L), S = L.stage;
  const winners = s.cast.map((c, i) => [c, i] as const).filter(([c]) => c.team === 0).map(([, i]) => i);
  const up = s.at(s.liftAt + 1).actors;
  ok(winners.every((i) => Math.abs(up[i].x) <= S.w / 2 && Math.abs(up[i].y - S.y) <= S.d / 2 && up[i].z >= S.h - 0.01), `${year}: alle Sieger auf der Bühne`);
  const slots = stageSlots(L, winners.length);
  ok(slots.every((p, k) => slots.every((q, j) => j === k || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.6)), `${year}: Plätze auf der Bühne überschneiden sich nicht`);
  const cap = s.cast.findIndex((c) => c.captain);
  const f = s.at(s.liftAt + 1.5);
  ok(f.trophy.carrier === cap && f.trophy.z > f.actors[cap].z + 1.8, `${year}: Kapitän reckt den Pokal über den Kopf`);
  ok(f.burst > 0 && s.at(s.liftAt - 1).burst < 0, `${year}: Jubel beginnt mit dem Recken`);
  const before = s.at(s.liftAt - 6);
  ok(before.trophy.carrier !== cap, `${year}: vor der Übergabe hält der Präsident den Pokal`);
  ok(s.at(s.liftAt + 1).actors.filter((a, i) => s.cast[i].team === 0 && i !== cap).every((a) => a.pose === 'jump'), `${year}: alle anderen springen beim Recken`);
  // Treppe: niemand schwebt neben der Bühne
  let floating = 0;
  const onDeck = (x: number, y: number) => Math.abs(x) <= S.w / 2 + 0.1 && Math.abs(y - S.y) <= S.d / 2 + 0.1;
  // auf einer Treppe: im Streifen zwischen Fuß und oberem Ende (1,2 m zu jeder Seite)
  const onStair = (x: number, y: number) => S.stairs.some(({ foot, top }) => {
    const dx = top[0] - foot[0], dy = top[1] - foot[1], len = Math.hypot(dx, dy), u = ((x - foot[0]) * dx + (y - foot[1]) * dy) / len;
    return u >= -0.2 && u <= len + 0.2 && Math.abs(((x - foot[0]) * dy - (y - foot[1]) * dx) / len) <= 1.2;
  });
  for (let t = 0; t < s.liftAt; t += 0.2) s.at(t).actors.forEach((a) => { if (a.z > 0.05 && !onDeck(a.x, a.y) && !onStair(a.x, a.y)) floating++; });
  ok(floating === 0, `${year}: niemand schwebt neben der Bühne (${floating})`);
}

if (failed) { console.log(`${failed} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log('Finaltag: alle Prüfungen bestanden');
