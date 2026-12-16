// Build-Skript (esbuild). Ersetzt Vite: ein einziges, schnelles Werkzeug.
//   node scripts/build.mjs          -> Produktions-Build nach dist/
//   node scripts/build.mjs --serve  -> Entwicklungsserver mit Auto-Rebuild (http://localhost:5173)
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import lz from 'lz-string';

const serve = process.argv.includes('--serve');
// DEBUG_BUILD=1: Produktions-Build ohne Verkleinerung, mit Sourcemaps (lesbare Fehlerstellen, tests/click-all.mjs).
const debugBuild = process.env.DEBUG_BUILD === '1';
const out = 'dist';

// Versionsnummer (package.json) + Build-Kennung (Git-Kurzhash · Datum) für das Hauptmenü
// (src/engine/appVersion.ts) und dist/version.json (Desktop-Build, Fehlerberichte).
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
let commit = process.env.GITHUB_SHA?.slice(0, 7) ?? '';
if (!commit) { try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* ohne Git */ } }
const buildId = [commit, new Date().toISOString().slice(0, 10)].filter(Boolean).join(' · ');

// Lesbare Schrift auf kleinen Bildschirmen: styles/34-compact-fonts.css aus allen Stylesheets erzeugen.
execFileSync(process.execPath, ['scripts/compact-fonts.mjs'], { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync('public', out, { recursive: true });
splitTestSaves();
// Anleitungen für KI-Agenten zum Datensatz-Format (Wunsch Pascal 12/2026), im Editor unter Datensätze verlinkt.
cpSync('docs/dataset-guide', `${out}/editor/guide`, { recursive: true });
// Alle Bilder liegen im Ordner images/ (Wunsch Pascal: ein Ort zum Finden und als Referenz);
// im Spiel heißen sie weiter assets/… – deshalb nach dist/assets kopieren.
// Nicht mitkopiert: Dateien, die nur Werkzeuge brauchen. Veraltete Bilder wurden gelöscht (Wunsch Pascal).
const NOT_SHIPPED = new Set([
  'images/faces-sm/manifest.json',  // nur für scripts/face-thumbs.mjs (welche Quelle hatte die Miniatur)
]);
cpSync('images', `${out}/assets`, { recursive: true, filter: (src) => !NOT_SHIPPED.has(src.replaceAll('\\', '/')) });
writeFileSync(`${out}/version.json`, JSON.stringify({ version, build: buildId }) + '\n');
// Test-Vorlagen (public/saves/test-*-jahre.txt) sind bis 26 MB groß, Cloudflare nimmt je Datei höchstens
// 25 MiB. Deshalb liegen sie in dist/saves/parts/ zusätzlich in Stücken von höchstens ~9 MB, und
// dist/saves/index.json nennt die Stücke („parts“). Die ganzen Dateien bleiben in dist/saves/ für lokale
// Werkzeuge und Tests, gehen aber nicht zu Cloudflare (public/.assetsignore: saves/*.txt). Das Spiel holt
// erst die ganze Datei und nimmt bei 404 die Stücke (engine/save.ts, importBuiltinSave).
function splitTestSaves() {
  const idxFile = `${out}/saves/index.json`;
  let list;
  try { list = JSON.parse(readFileSync(idxFile, 'utf8')); } catch { return; }
  if (!Array.isArray(list)) return;
  const PART_CHARS = 3_000_000; // compressToUTF16 → höchstens 3 Byte je Zeichen in UTF-8
  mkdirSync(`${out}/saves/parts`, { recursive: true });
  for (const b of list) {
    let text;
    try { text = readFileSync(`${out}/saves/${b.file}`, 'utf8'); } catch { continue; }
    const base = b.file.replace(/\.[a-z]+$/i, '');
    // Schnell ladbare Fassung (Leistung 12/2026): lz-string auszupacken kostete im Browser 3–4 s je Vorlage;
    // gzip packt das Spiel mit dem eingebauten DecompressionStream in Sekundenbruchteilen aus. Die .txt-Dateien
    // (Werkzeuge, Tests) bleiben unverändert; das Spiel nimmt die .gz, wenn index.json sie nennt.
    try {
      const json = text.startsWith('LZ1:') ? lz.decompressFromUTF16(text.slice(4)) : text;
      if (json && json.startsWith('{')) {
        const gz = `${base}.json.gz`;
        writeFileSync(`${out}/saves/${gz}`, gzipSync(Buffer.from(json, 'utf8'), { level: 6 }));
        b.gz = gz;
      }
    } catch { /* ohne gzip-Fassung: das Spiel nimmt die .txt bzw. die Stücke */ }
    b.parts = [];
    for (let i = 0, n = 1; i < text.length; i += PART_CHARS, n++) {
      const name = `parts/${base}.${n}.txt`;
      writeFileSync(`${out}/saves/${name}`, text.slice(i, i + PART_CHARS));
      b.parts.push(name);
    }
  }
  writeFileSync(idxFile, JSON.stringify(list, null, 2) + '\n');
}
// Bilder ohne Hash im Namen (assets/…) cacht der Browser bis zu 30 Tage (public/_headers). Wird ein Bild
// unter gleichem Namen ersetzt, zeigte er sonst das alte Bild zum neuen CSS (12/2026: alter Laptop im
// Newscenter, Holz unter dem Bildschirm). Deshalb bekommt jede Bildadresse im CSS „?v=<Inhaltshash>“.
// Electron (app://) wertet nur den Pfad aus, die Abfrage stört dort nicht.
function versionCssAssets() {
  for (const f of readdirSync(out).filter((n) => n.endsWith('.css'))) {
    const css = readFileSync(`${out}/${f}`, 'utf8');
    const next = css.replace(/url\((["']?)(assets\/[^"')?#]+)\1\)/g, (m, q, p) => {
      try { return `url(${q}${p}?v=${createHash('md5').update(readFileSync(`${out}/${p}`)).digest('hex').slice(0, 8)}${q})`; }
      catch { return m; }
    });
    if (next !== css) writeFileSync(`${out}/${f}`, next);
  }
}
// Schriften liegen im Spiel (fonts/, eingebunden über styles/00-base.css → fonts/fonts.css): esbuild
// kopiert die woff2-Dateien beim Bündeln nach dist/fonts/ (Name mit Hash) und setzt die Adressen im CSS.
// Vorgeladen werden die Grundschnitte, die jede Seite braucht (Latin; Latin-Ext/Zeitung erst bei Bedarf).
const PRELOAD_FONTS = ['archivo-latin-400-normal', 'archivo-latin-600-normal', 'archivo-latin-700-normal', 'sofia-sans-semi-condensed-latin-700-normal', 'sofia-sans-semi-condensed-latin-800-normal'];
// Favicon mit Inhalts-Prüfsumme in der Adresse: gleicher Dateiname wie früher (Wappen „Legacy FC“),
// Browser halten Favicons sonst lange im Cache. /favicon.ico (Ballmotiv des Logos) für Browser, die dort nachsehen.
const iconV = (f) => createHash('md5').update(readFileSync(`images/start/${f}`)).digest('hex').slice(0, 8);
const FAV64 = `assets/start/favicon-64.png?v=${iconV('favicon-64.png')}`;
const FAV256 = `assets/start/favicon-256.png?v=${iconV('favicon-256.png')}`;
cpSync('desktop/build/icon.ico', `${out}/favicon.ico`);
const writeIndex = (fontFiles = []) => writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Club Chronicles</title>
    <link rel="icon" type="image/png" sizes="64x64" href="${FAV64}" />
    <link rel="icon" type="image/png" sizes="256x256" href="${FAV256}" />
    <link rel="apple-touch-icon" href="${FAV256}" />
${fontFiles.map((f) => `    <link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin />\n`).join('')}    <link rel="stylesheet" href="app.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="app.js"></script>
  </body>
</html>
`);
writeIndex();

// Datensatz-Editor: eigene Seite unter /editor/. <base href="../"> sorgt dafür,
// dass relative Pfade (assets/…, editor/editor.js) wie im Spiel aufgelöst werden –
// online unter /editor/ ebenso wie später in einer lokalen Windows-Fassung.
mkdirSync(`${out}/editor`, { recursive: true });
writeFileSync(`${out}/editor/index.html`, `<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <base href="../" />
    <title>Club Chronicles – Datensatz-Editor</title>
    <link rel="icon" type="image/png" sizes="64x64" href="${FAV64}" />
    <link rel="icon" type="image/png" sizes="256x256" href="${FAV256}" />
    <link rel="stylesheet" href="editor/editor.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="editor/editor.js"></script>
  </body>
</html>
`);

// Echte Kader als Datendatei (Leistung Runde 3, 12/2026): Die Rohzeilen (src/data/legends/squads/raw.ts, ≈ 13 MB)
// gehen nicht ins JS-Bündel, sondern nach dist/data/squads-<hash>.json; squadRaw.browser.ts lädt sie beim Start
// (Top-Level-await). Als JavaScript blieben Quelltext (zweibytig ≈ 30 MB) und Konstanten (≈ 14 MB) dauerhaft im Speicher.
async function writeSquadData() {
  const tmp = 'test-output/squad-raw.mjs';
  mkdirSync('test-output', { recursive: true });
  await esbuild.build({ entryPoints: ['src/data/legends/squads/raw.ts'], bundle: true, platform: 'node', format: 'esm', outfile: tmp, logLevel: 'error' });
  const { SQUAD_RAW } = await import(`../${tmp}?t=${Date.now()}`);
  const json = JSON.stringify(SQUAD_RAW);
  const file = `squads-${createHash('md5').update(json).digest('hex').slice(0, 10)}.json`;
  mkdirSync(`${out}/data`, { recursive: true });
  writeFileSync(`${out}/data/${file}`, json);
  rmSync(tmp, { force: true });
  return file;
}
const squadFile = await writeSquadData();
/** Ersetzt squadRaw.ts (Node: direkt aus raw.ts) im Spiel durch squadRaw.browser.ts (lädt die Datendatei). */
const squadDataPlugin = {
  name: 'squad-data',
  setup(build) {
    build.onResolve({ filter: /\/squadRaw$/ }, (args) => ({ path: `${args.resolveDir}/squadRaw.browser.ts` }));
  },
};

const options = {
  entryPoints: { app: 'src/main.tsx', 'editor/editor': 'src/editor/main.tsx' },
  plugins: [squadDataPlugin],
  // Top-Level-await (squadRaw.browser.ts): alle Zielbrowser/Electron können es, esbuild soll es nicht ablehnen.
  supported: { 'top-level-await': true },
  bundle: true,
  outdir: out,
  // Code-Splitting: Seiten/Fenster, die per import() nachgeladen werden (src/shell/lazyParts.ts),
  // landen als eigene Stücke in dist/chunks/. ES-Module laufen unter http(s) (Cloudflare) und
  // im Electron-Protokoll app:// (desktop/main.cjs), nicht unter file://.
  format: 'esm',
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  target: 'es2020',
  jsx: 'automatic',
  // Bilder liegen in images/ und werden im Spiel relativ als "assets/..." referenziert.
  external: ['assets/*'],
  // Schriften (fonts/*.woff2) als Dateien nach dist/fonts/.
  loader: { '.woff2': 'file' },
  assetNames: 'fonts/[name]-[hash]',
  metafile: true,
  minify: !serve && !debugBuild,
  sourcemap: serve || debugBuild,
  define: { 'process.env.NODE_ENV': serve ? '"development"' : '"production"', __APP_VERSION__: JSON.stringify(version), __APP_BUILD__: JSON.stringify(buildId), __SQUAD_FILE__: JSON.stringify(squadFile) },
  logLevel: 'info',
};

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: out, port: 5173 });
  console.log(`\n  Spiel laeuft auf http://localhost:${port}\n`);
} else {
  const res = await esbuild.build(options);
  const fontOut = Object.entries(res.metafile.outputs).filter(([f]) => f.endsWith('.woff2'));
  const pick = PRELOAD_FONTS.map((n) => fontOut.find(([, o]) => Object.keys(o.inputs).some((i) => i.endsWith(`/${n}.woff2`)))?.[0]);
  if (pick.some((f) => !f)) throw new Error(`Schrift zum Vorladen fehlt: ${PRELOAD_FONTS.filter((_, i) => !pick[i]).join(', ')}`);
  writeIndex(pick.map((f) => f.slice(out.length + 1)));
  versionCssAssets();
  // Lizenztexte der Schriften (SIL OFL verlangt sie bei der Weitergabe) neben die Dateien.
  for (const f of readdirSync('fonts')) if (/^LICENSE/.test(f)) cpSync(`fonts/${f}`, `${out}/fonts/${f}`);
}
