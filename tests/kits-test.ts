// Trikots ohne UI (Trikot-Studio im Spiel, Wunsch Pascal): Modell, alte Trikots, automatische Trikots.
//   npm run test:kits
// 1) Stammdaten: 50 Muster = Shader-Nummern (0–20 wie Godot-Studio, 21–49 nur im Spiel), 3 Schnitte, 20 Vorlagen gültig
// 2) resolveKit: alte Trikots (primary/secondary/pattern) → vollständig, Muster wie früher, idempotent,
//    Grenzen der Regler, ungültige Farben; kitEquals alt ↔ neu
// 3) defaultKit: deterministisch, Muster/Schnitt passend zur Epoche (kein V-Ausschnitt vor 1980, kein
//    Abstrakt vor 1990 …), Auswärts mit Abstand zur Heim-Grundfarbe, Trikotwechsel alle paar Jahre,
//    klassisches Muster bleibt meist; alle Vereine eines Spielstands
// 4) Spielstand mit gespeicherten alten Trikots (Club.kits) wird gelesen; Datensatz-Trikots (alt/neu)
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import type { Club, Kit, KitPattern } from '../src/types';
import { CUT_GEOMETRY, KIT_CUTS, KIT_STYLES, KIT_TEMPLATES, kitStyleInfo } from '../src/data/kitStudio';
import { defaultKit, getClubKitDisplay, kitEquals, kitKey, luma, resolveKit } from '../src/data/kits';
import { KIT_FRAG } from '../src/components/kit/kitShader';
import { CLUB_SEEDS } from '../src/data/clubSeeds';
import type { Game } from '../src/game/state';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } };

// 1) Stammdaten
ok(KIT_STYLES.length === 50, `50 Muster erwartet, ${KIT_STYLES.length}`);
const godot = readFileSync('tools/trikotstudio/skripte/trikot_daten.gd', 'utf8');
const godotKeys = [...godot.matchAll(/\["([a-z]+)", "/g)].map((m) => m[1]);
ok(godotKeys.join() === KIT_STYLES.slice(0, 21).map((s) => s.key).join(), 'Reihenfolge der Muster 0–20 weicht vom Godot-Studio ab');
for (let i = 21; i < KIT_STYLES.length; i++) ok(KIT_FRAG.includes(`u_pattern == ${i})`), `Muster ${i} (${KIT_STYLES[i].key}) fehlt im Shader`);
const gShader = readFileSync('tools/trikotstudio/shader/trikot.gdshader', 'utf8');
for (let i = 1; i < 21; i++) {
  ok(gShader.includes(`pattern == ${i})`) && KIT_FRAG.includes(`u_pattern == ${i})`), `Muster ${i} fehlt im Shader`);
}
const gv = JSON.parse(readFileSync('tools/trikotstudio/vorlagen/vorlagen.json', 'utf8'));
for (const c of KIT_CUTS) {
  ok(Math.abs(gv[c.key].center - CUT_GEOMETRY[c.key].center) < 1e-6 && gv[c.key].crest.join() === CUT_GEOMETRY[c.key].crest.join(), `Maße ${c.key} weichen von vorlagen.json ab`);
}
ok(KIT_TEMPLATES.length === 20, 'Vorlagen: 20 erwartet');
const gTpl = JSON.parse(readFileSync('tools/trikotstudio/daten/trikots.json', 'utf8')) as { name: string; muster: string; farbe1: string }[];
gTpl.forEach((t, i) => ok(KIT_TEMPLATES[i]?.name === t.name && KIT_TEMPLATES[i].kit.style === t.muster && KIT_TEMPLATES[i].kit.primary === t.farbe1, `Vorlage ${t.name} weicht ab`));
for (const t of KIT_TEMPLATES) ok(kitKey(resolveKit(t.kit)) === kitKey(resolveKit(resolveKit(t.kit))), `Vorlage ${t.name} nicht stabil`);

// 2) Alte Trikots
const LEGACY: [KitPattern, string][] = [['solid', 'einfarbig'], ['stripes', 'streifen'], ['hoops', 'ringel'], ['sash', 'schaerpe'], ['mittelstreifen', 'mittelstreifen'], ['halves', 'zweigeteilt']];
for (const [p, style] of LEGACY) {
  const old: Kit = { primary: '#C8102E', secondary: '#FFFFFF', pattern: p };
  const r = resolveKit(old);
  ok(r.style === style && r.pattern === p, `alt ${p} → ${r.style}`);
  ok(r.cut === 'crew' && r.primary === '#c8102e' && r.collar === '#ffffff', `alt ${p}: Schnitt/Farben ${r.cut} ${r.primary} ${r.collar}`);
  ok(Object.values(r).every((v) => v !== undefined && v !== null && !(typeof v === 'number' && !Number.isFinite(v))), `alt ${p}: Feld fehlt`);
  ok(kitKey(resolveKit(r)) === kitKey(r), `alt ${p}: nicht idempotent`);
  ok(kitEquals(old, r), `alt ${p}: kitEquals alt ↔ aufgelöst`);
}
{
  const same = resolveKit({ primary: '#ffffff', secondary: '#ffffff', pattern: 'solid' });
  ok(luma(same.collar) < 0.3, 'gleiche Farben: Kragen braucht Kontrast');
  const wild = resolveKit({ primary: 'rot', secondary: '#12', pattern: 'stripes', count: 99, width: -3, angle: 200, offset: NaN, wave: 9 } as unknown as Kit);
  ok(wild.count === 24 && wild.width === 0 && wild.angle === 80 && wild.offset === 0 && wild.wave === 2, 'Regler-Grenzen');
  ok(/^#[0-9a-f]{6}$/.test(wild.primary) && /^#[0-9a-f]{6}$/.test(wild.secondary), 'ungültige Farben → Ersatz');
  const style = resolveKit({ primary: '#000000', secondary: '#ffffff', pattern: 'solid', style: 'nadelstreifen' });
  ok(style.pattern === 'stripes', 'Studio-Muster → einfaches Muster für den Rückfall');
}

// 3) Automatische Trikots
const fake = (id: string, p: string, s: string): Club => ({ id, name: id, shortName: id.slice(0, 3), city: id, colors: { primary: p, secondary: s } } as unknown as Club);
const clubs: Club[] = CLUB_SEEDS.map((c) => fake(c.id, c.primary, c.secondary));
const pal = ['#c8102e', '#1d4f9c', '#13284f', '#1f7a45', '#f2c010', '#151515', '#f4f4f2', '#56288a', '#e06a1a', '#ffffff', '#000000'];
for (let i = 0; i < 260; i++) clubs.push(fake(`x${i}`, pal[i % pal.length], pal[(i * 7 + 3) % pal.length]));
let changes = 0, keepIdentity = 0, total = 0, homeAway = 0;
const styleCount = new Map<string, number>();
for (const c of clubs) {
  let prev = '';
  const styles75: string[] = [];
  for (let y = 1975; y <= 2030; y++) {
    const h = resolveKit(defaultKit(c, 'home', y)), a = resolveKit(defaultKit(c, 'away', y));
    ok(kitKey(h) === kitKey(resolveKit(defaultKit(c, 'home', y))), `${c.id} ${y}: nicht deterministisch`);
    for (const k of [h, a]) {
      ok(kitStyleInfo(k.style).from <= y, `${c.id} ${y}: ${k.style} zu früh`);
      if (y < 1980) ok(k.cut !== 'vneck', `${c.id} ${y}: V-Ausschnitt vor 1980`);
    }
    ok(h.cut === a.cut, `${c.id} ${y}: Heim/Auswärts verschiedener Schnitt`);
    if (Math.abs(luma(h.primary) - luma(a.primary)) >= 0.25) homeAway++;
    total++;
    styleCount.set(h.style, (styleCount.get(h.style) ?? 0) + 1);
    const key = kitKey(h);
    if (prev && key !== prev) changes++;
    prev = key;
    styles75.push(h.style);
  }
  const counts = new Map<string, number>();
  for (const s of styles75) counts.set(s, (counts.get(s) ?? 0) + 1);
  if (Math.max(...counts.values()) >= styles75.length * 0.5) keepIdentity++;
}
const perClub = changes / clubs.length;
console.log(`Automatische Trikots: ${clubs.length} Vereine × 56 Jahre · Wechsel je Verein ${perClub.toFixed(1)} · klassisches Muster ≥ 50 % der Jahre: ${Math.round(keepIdentity / clubs.length * 100)} % · Auswärts mit Abstand: ${Math.round(homeAway / total * 100)} %`);
console.log('Heim-Muster:', [...styleCount].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round(n / total * 100)}%`).join(', '));
ok(perClub >= 10 && perClub <= 22, `Trikotwechsel je Verein in 56 Jahren: ${perClub.toFixed(1)} (erwartet etwa alle 3–4 Jahre)`);
ok(keepIdentity / clubs.length > 0.7, 'klassisches Muster bleibt zu selten');
ok(homeAway / total > 0.97, `Auswärts zu oft ohne Abstand zur Heimfarbe (${Math.round(homeAway / total * 100)} %)`);
ok((styleCount.get('einfarbig') ?? 0) / total > 0.25, 'zu wenige einfarbige Heimtrikots');

// 4) Spielstand
const raw = readFileSync('public/saves/test-2020.txt', 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
const all = Object.values(g.clubs);
let n = 0;
for (const c of all) {
  const d = getClubKitDisplay(c, 'home');
  ok(d.kit && /^#[0-9a-f]{6}$/.test(d.kit.primary), `${c.id}: kein Heimtrikot`);
  n++;
}
const me = g.clubs[g.managedClubId];
me.kits = { home: { primary: '#123456', secondary: '#abcdef', pattern: 'hoops' }, away: { primary: '#ffffff', secondary: '#123456', pattern: 'solid' } };
const mine = getClubKitDisplay(me, 'home');
ok(!mine.generated && mine.kit.style === 'ringel' && mine.kit.primary === '#123456', 'gespeichertes altes Trikot wird nicht gelesen');
me.kits.home = { ...resolveKit(KIT_TEMPLATES[0].kit) };
ok(getClubKitDisplay(me, 'home').kit.style === 'wellen', 'gespeichertes Studio-Trikot wird nicht gelesen');
const back = JSON.parse(JSON.stringify(me.kits));
ok(kitEquals(back.home, me.kits.home), 'Speichern → Laden verändert das Trikot');
console.log(`Spielstand: ${n} Vereine mit Trikot`);

if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log('Trikots: alles in Ordnung');
