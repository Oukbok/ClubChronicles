// Trikotfarben der Pressefotos (data/pressPhotoKits.ts):  npm run test:presskits
// 1. Jeder Eintrag zeigt auf eine vorhandene Datei, nur bekannte Farbbuchstaben.
// 2. Je Verein und Epoche: Pressefotos zum eigenen Verein zeigen nie fremde Trikotfarben
//    (Wunsch Pascal 14.12.2026: Frankfurt Rot 2030 bekam beim Arztbericht lila Trikots).
// 3. Ohne Farben bleibt die Auswahl wie bisher.
import { existsSync } from 'node:fs';
import { PHOTO_INDEX } from '../src/data/photoIndex';
import { kitFits, pressKits } from '../src/data/pressPhotoKits';
import { goalPhoto, pickPhoto, pressPhoto, pressPhotoFor, PRESS_FILES, type PressMotif } from '../src/data/pressPhotos';
import { colorFamily } from '../src/data/clubPhotos';

const errors: string[] = [];
const LETTER: Record<string, string> = { white: 'w', black: 'k', red: 'r', claret: 'c', orange: 'o', yellow: 'y', green: 'g', skyblue: 's', blue: 'b', purple: 'p' };
let tagged = 0;
for (const era of Object.keys(PHOTO_INDEX.press)) for (const [file, vs] of Object.entries(PHOTO_INDEX.press[era])) for (const v of vs) {
  const k = pressKits(+era, file, v);
  if (k) tagged++;
  if (k && !/^[wkrcoygsbpx]+$/.test(k)) errors.push(`unbekannte Farbe ${era}/${file}_${v}: ${k}`);
}
if (!existsSync('images/press/2020/injury_02.webp') || pressKits(2020, 'injury', 2) !== 'p') errors.push('injury_02 (lila) nicht erfasst');

const COLORS = ['#E1000F', '#7a1f3d', '#f07800', '#fdd900', '#1b7a3a', '#6cabdd', '#1f4fa8', '#5b2a86', '#ffffff', '#000000'];
const MOTIFS = Object.keys(PRESS_FILES) as PressMotif[];
const parse = (p: string) => { const m = /assets\/press\/(\d+)\/(.+?)(?:_(\d+))?\.webp$/.exec(p); return m ? { era: +m[1], file: m[2], v: m[3] ? +m[3] : 0 } : null; };
let picks = 0, club = 0, none = 0;
for (const primary of COLORS) {
  const colors = { primary, secondary: '#ffffff' };
  for (const year of [1977, 1985, 1995, 2005, 2015, 2030]) for (const m of MOTIFS) for (let i = 0; i < 12; i++) {
    const p = pressPhoto(year, [m], `${m}|${i}`, colors);
    if (!p) { none++; continue; }
    picks++;
    const at = parse(p);
    if (!at) { club++; continue; }
    if (!kitFits(at.era, at.file, at.v, colors)) errors.push(`${primary} ${year} ${m}: ${p} (${pressKits(at.era, at.file, at.v)})`);
  }
  for (const year of [1985, 2015, 2030]) for (let i = 0; i < 8; i++) {
    const p = goalPhoto(year, ['header', 'tapin'], `g|${i}`, colors);
    const at = p ? parse(p) : null;
    if (at && !pressKits(at.era, at.file, at.v).includes(LETTER[colorFamily(primary)]) && pressKits(at.era, at.file, at.v)) errors.push(`Tor ${primary} ${year}: ${p}`);
  }
}
// Pascals Fall: Arztbericht, Frankfurt Rot (#E1000F/#000000), 2030
const fra = { primary: '#E1000F', secondary: '#000000' };
for (let i = 0; i < 60; i++) {
  const m: any = { id: `inj${i}`, date: '2030-12-09', category: 'injury', subject: 'Arztbericht: 1 kleiner Ausfall', shortText: '', from: 'Mannschaftsarzt' };
  const p = pressPhotoFor(m, { colors: fra });
  const at = p ? parse(p) : null;
  if (at && /[pbcwsgyok]/.test(pressKits(at.era, at.file, at.v).replace('r', ''))) {
    if (!pressKits(at.era, at.file, at.v).includes('r')) errors.push(`Arztbericht Frankfurt Rot: ${p}`);
  }
}
// ohne Farben unverändert
if (pressPhoto(2020, ['verletzung'], 'x') !== pickPhoto('press', 'press', 2020, ['injury'], 'x')) errors.push('ohne Farben geändert');

console.log(`${tagged} Pressefotos mit Trikotfarben erfasst; ${picks} Auswahlen geprüft (${club} Vereinsfarben-Fotos), ${none} ohne passendes Foto`);
if (errors.length) { console.error(errors.slice(0, 30).join('\n')); console.error(`${errors.length} Fehler`); process.exit(1); }
console.log('OK');
