// Vereinsfarben-Fotos (data/clubPhotos.ts):  npm run test:clubphotos
// 1. Verzeichnis: alle 16 Farbpaare × 6 Epochen × 8 Motive eingetragen und als Datei vorhanden.
// 2. Farbfamilien: typische Vereinsfarben landen im richtigen Paar.
// 3. Neues Spiel 2025: Verteilung aller Vereine auf die Paare (keine Familie geht leer aus).
import { existsSync } from 'node:fs';
import { PHOTO_INDEX } from '../src/data/photoIndex';
import { CLUB_PAIRS, clubPair, clubPhoto, colorFamily } from '../src/data/clubPhotos';
import { createNewGame } from '../src/game/newGame';

const errors: string[] = [];
const MOTIFS = ['fans', 'celebration', 'duel', 'training', 'youth', 'shop', 'stand', 'press'];
const ERAS = ['1975', '1980', '1990', '2000', '2010', '2020'];
let files = 0;
for (const era of ERAS) for (const pair of CLUB_PAIRS) for (const m of MOTIFS) {
  if (!PHOTO_INDEX.club[era]?.[pair]?.includes(m)) errors.push(`nicht im Verzeichnis: ${era}/${pair}/${m}`);
  else if (!existsSync(`images/club/${era}/${pair}/${m}.webp`)) errors.push(`Datei fehlt: ${era}/${pair}/${m}`);
  else files++;
}

const cases: [string, string, string][] = [
  ['#1f4fa8', '#ffffff', 'blue-white'], ['#1b2a44', '#ffffff', 'blue-white'], ['#c8102e', '#ffffff', 'red-white'],
  ['#e30613', '#000000', 'red-black'], ['#000000', '#ffffff', 'black-white'], ['#ffffff', '#000000', 'white-black'],
  ['#ffffff', '#d00000', 'white-black'], ['#fdd900', '#000000', 'yellow-black'], ['#ffd200', '#003c8f', 'yellow-blue'],
  ['#7a1f3d', '#ffffff', 'claret-white'], ['#6cabdd', '#ffffff', 'skyblue-white'], ['#1f4fa8', '#f2c500', 'blue-yellow'],
  ['#c8102e', '#f2c500', 'red-yellow'], ['#5b2a86', '#ffffff', 'purple-white'], ['#f07800', '#000000', 'orange-black'],
  ['#1b7a3a', '#000000', 'green-black'], ['#1b7a3a', '#ffffff', 'green-white'], ['#c8102e', '#1f3f9a', 'red-blue'],
  ['#006633', '#ffd700', 'green-white'],
];
for (const [p, s, want] of cases) {
  const got = clubPair({ primary: p, secondary: s });
  if (got !== want) errors.push(`${p}/${s}: ${got} statt ${want} (${colorFamily(p)}/${colorFamily(s)})`);
}
if (clubPhoto(1978, { primary: '#c8102e', secondary: '#ffffff' }, 'fans') !== 'assets/club/1975/red-white/fans.webp') errors.push('Epoche 1978 → 1975 falsch');
if (clubPhoto(2034, { primary: '#c8102e', secondary: '#ffffff' }, 'stand') !== 'assets/club/2020/red-white/stand.webp') errors.push('Epoche 2034 → 2020 falsch');
if (clubPhoto(1990, null, 'fans') !== null) errors.push('ohne Farben muss null kommen');

let seed = 2025;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g: any = createNewGame({ managedClubId: 'fra', manager: { name: 'X', nationality: 'GER', birthYear: 1970, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: 2025 } as any);
const all = [...Object.values<any>(g.clubs ?? {}), ...Object.values<any>(g.simClubs ?? {}), ...Object.values<any>(g.euroClubs ?? {})].filter((c) => c?.colors);
const per = new Map<string, number>(); let exact = 0;
for (const c of all) {
  const pr = clubPair(c.colors); per.set(pr, (per.get(pr) ?? 0) + 1);
  if (`${colorFamily(c.colors.primary)}-${colorFamily(c.colors.secondary)}` === pr) exact++;
}
console.log(`${all.length} Vereine, ${Math.round((exact / all.length) * 100)} % mit genauem Farbpaar, Rest über die Hauptfarbe`);
console.log('  ' + [...per].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
for (const pr of CLUB_PAIRS) if (!per.get(pr)) errors.push(`kein Verein bekommt ${pr}`);

console.log(`${files} Vereinsfarben-Fotos`);
if (errors.length) { console.error(errors.join('\n')); console.error(`${errors.length} Fehler`); process.exit(1); }
console.log('OK');
