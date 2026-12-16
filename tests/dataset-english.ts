// Datensatz-Dateien englisch (Wunsch Pascal 6.12.2026, data/dataset/english.ts): Export schreibt
// englische Schlüssel/Werte (Version 2), Import liest sie verlustfrei zurück; alte deutsche Dateien
// (Version 1) werden weiter angenommen. Auch die Starspieler-Datei.
//   node scripts/run-ts.mjs tests/dataset-english.ts
import { applyDataset } from '../src/data/dataset/apply';
import { builtinDataset } from '../src/data/dataset/builtin';
import { datasetBlob, readDatasetFile } from '../src/data/dataset/storage';
import { exportStars, importStars } from '../src/editor/starIo';
void applyDataset;

const errs: string[] = [];
const check = (name: string, ok: boolean, got?: unknown) => { if (!ok) errs.push(`${name}${got !== undefined ? ` (${JSON.stringify(got).slice(0, 200)})` : ''}`); };

const ds = builtinDataset();
ds.meta = { ...ds.meta, id: 'english-test', name: 'English' };
ds.kits = { 'frankfurt-rot': { home: { primary: '#ff0000', secondary: '#ffffff', pattern: 'mittelstreifen' } as never } };
ds.competitions = { 'super:England': [{ from: 1975, to: 9999, name: 'Testcup' }] } as never;
const text = await datasetBlob(ds).text();
const file = JSON.parse(text);

// Datei ist englisch
check('Version 2', file.version === 2, file.version);
check('Listen der Startvereine englisch', !!file.clubs.secondNorth && !!file.clubs.secondSouth && !!file.clubs.gdrTier1 && !!file.clubs.gdrTier2 && !file.clubs.secondNord, Object.keys(file.clubs));
const leg = file.legendsV2.find((l: { pos: string }) => l.pos === 'GK');
check('Positionen englisch', !!leg && !file.legendsV2.some((l: { pos: string }) => ['TW', 'IV', 'MS', 'ZM'].includes(l.pos)));
check('Spielertypen englisch', !file.legendsV2.some((l: { type: string }) => ['torjaeger', 'kuenstler', 'abraeumer'].includes(l.type)));
check('Persönlichkeit englisch', file.legendsV2.some((l: { persona?: Record<string, number> }) => l.persona && 'loyalty' in l.persona && !('loyalitaet' in l.persona)));
check('Ethnien englisch', file.names.origins.every((o: { face: string }) => !['mitteleuropa', 'tuerkei', 'westafrika'].includes(o.face)));
check('Staffeln englisch', !JSON.stringify(file.leagues).match(/"group":"(nord|sued|bayern|westfalen)"/));
check('Mitarbeiter-Bereich englisch', !file.staff.some((s: { group: string }) => s.group === 'trainer'));
check('Länder als Code', file.europe.countries.some((c: { name: string }) => c.name === 'eng') && 'eng' in file.europe.trends);
check('Gipfelpokal je Land als Code', 'super:eng' in file.competitions, Object.keys(file.competitions));
check('Trikotmuster englisch', file.kits['frankfurt-rot'].home.pattern === 'centre_stripe');
check('Keine deutschen Schlüssel', !/"(secondNord|ddrOberliga|loyalitaet|rampenlicht|abenteuer)"/.test(text));

// Zurücklesen: identisch zur inneren Form
const back = await readDatasetFile(new File([text], 'english-test.fm1975'));
check('Englische Datei lesbar', !back.errors.length, back.errors);
const norm = (d: unknown) => JSON.stringify(d);
{
  const a = norm(back.data), b = norm({ ...ds, version: 1 });
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  check('Verlustfrei zurück', a === b, [a.slice(i - 80, i + 60), b.slice(i - 80, i + 60)]);
}

// Alte deutsche Datei (Version 1) bleibt lesbar
const old = await readDatasetFile(new File([JSON.stringify(ds)], 'alt.fm1975'));
check('Alte deutsche Datei lesbar', !old.errors.length && norm(old.data) === norm(ds), old.errors);

// Datei mit alter Kennung „fm1975-dataset“ (bis 12/2026) bleibt lesbar und bekommt die neue
const oldFmt = await readDatasetFile(new File([text.replace('"club-chronicles-dataset"', '"fm1975-dataset"')], 'alt-kennung.fm1975'));
check('Alte Kennung fm1975-dataset lesbar', !oldFmt.errors.length && oldFmt.data?.format === 'club-chronicles-dataset' && text.includes('"club-chronicles-dataset"'), oldFmt.errors);
const psFmt = await readDatasetFile(new File([text.replace('"club-chronicles-dataset"', '"pitchside-dataset"')], 'alt-kennung.pitchside'));
check('Alte Kennung pitchside-dataset lesbar', !psFmt.errors.length && psFmt.data?.format === 'club-chronicles-dataset', psFmt.errors);

// Starspieler-Datei
const sf = exportStars(ds, false, '2026-12-06');
check('Starspieler-Datei englisch', sf.format === 'club-chronicles-stars' && sf.version === 2 && !sf.legends.some((l) => (l.pos as string) === 'TW'));
const ds2 = builtinDataset(); ds2.legendsV2 = [];
const r = importStars(ds2, JSON.stringify(sf), true);
check('Starspieler-Datei zurück', r.ok && norm(ds2.legendsV2) === norm(ds.legendsV2), r);
const ds2b = builtinDataset(); ds2b.legendsV2 = [];
const rOld = importStars(ds2b, JSON.stringify({ ...sf, format: 'pitchside-stars' }), true);
check('Alte Starspieler-Kennung pitchside-stars lesbar', rOld.ok && norm(ds2b.legendsV2) === norm(ds.legendsV2), rOld);
const ds3 = builtinDataset(); ds3.legendsV2 = [];
const r3 = importStars(ds3, JSON.stringify({ format: 'fm1975-starspieler', version: 1, legends: ds.legendsV2!.slice(0, 5) }), true);
check('Alte Starspieler-Datei', r3.added === 5 && ds3.legendsV2![0].pos === ds.legendsV2![0].pos, r3);
const ds5 = builtinDataset(); ds5.legendsV2 = [];
const r5 = importStars(ds5, JSON.stringify({ ...sf, format: 'fm1975-stars' }), true);
check('Starspieler-Datei alte Kennung fm1975-stars', r5.ok && norm(ds5.legendsV2) === norm(ds.legendsV2), r5);
const ds4 = builtinDataset(); ds4.legendsV2 = [];
importStars(ds4, JSON.stringify(sf.legends.slice(0, 3)), true);
check('Nackte englische Liste', ds4.legendsV2!.length === 3 && ds4.legendsV2![0].pos === ds.legendsV2![0].pos, ds4.legendsV2![0]?.pos);

if (errs.length) { console.error('FEHLER:\n' + errs.join('\n')); process.exit(1); }
console.log('Englisches Dateiformat geprüft (Datensatz, Starspieler-Datei, alte Dateien).');
