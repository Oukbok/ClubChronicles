// Schriften mit dem Spiel ausliefern (Steam/offline, Wunsch Pascal): holt die Schriftdateien aus den
// Fontsource-Paketen der npm-Registry (dieselben Dateien wie Google Fonts, SIL Open Font License) und
// schreibt sie nach fonts/ – Dateien *.woff2, fonts/fonts.css (@font-face, eingebunden über
// src/styles/00-base.css), Lizenztexte LICENSE-*.txt und fonts/LICENSES.md.
// Nur nötig, wenn sich Familien/Schnitte ändern; das Ergebnis ist eingecheckt (kein Netz beim Bauen).
//   node scripts/fonts-vendor.mjs
// Neue Schnitte: FONTS unten ändern, Skript laufen lassen, Ergebnis prüfen (Größe!) und einchecken.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = 'fonts';
// Nur lateinische Zeichensätze (Latin + Latin-Ext für Namen wie „Ð Ł Ő Ș ğ“), mit unicode-range:
// der Browser lädt Latin-Ext erst, wenn ein solches Zeichen auf der Seite steht.
const SUBSETS = /-(latin|latin-ext)-/;
const FONTS = [
  // Titel, Menüs, Knöpfe, große Kennzahlen (--font-display)
  // (Wunsch Pascal 12/2026 statt Antonio). Je einen Schnitt kräftiger als angefordert (shift −100: 600→500,
  // 700→600, 800→700), damit Titel/Kennzahlen so kräftig wirken wie zuvor die schmale Antonio.
  { pkg: '@fontsource/sofia-sans-semi-condensed', ver: '5.3.0', css: ['600.css', '700.css', '800.css'], name: 'Sofia Sans Semi Condensed', shift: -100 },
  // Text, Tabellen, Zahlen (--font-ui); 900 im CSS wird wie bisher aus 800 angenähert
  { pkg: '@fontsource/archivo', ver: '5.3.0', css: ['400.css', '500.css', '600.css', '700.css', '800.css'], name: 'Archivo' },
  // Zeitung (--np-serif): variabel mit allen Achsen – font-stretch: 70 % und optische Größe brauchen wdth/opsz
  { pkg: '@fontsource-variable/roboto-serif', ver: '5.3.0', css: ['full.css', 'full-italic.css'], name: 'Roboto Serif', family: 'Roboto Serif' },
];

const tmp = mkdtempSync(join(tmpdir(), 'club-chronicles-fonts-'));
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const rules = [];
const licenses = [];
let bytes = 0;
for (const f of FONTS) {
  const dir = join(tmp, f.pkg.replace(/[@/]/g, '_'));
  mkdirSync(dir);
  const tgz = execFileSync('npm', ['pack', `${f.pkg}@${f.ver}`, '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim().split('\n').pop();
  execFileSync('tar', ['xzf', join(dir, tgz), '-C', dir]);
  const pkg = join(dir, 'package');
  const lic = `LICENSE-${f.pkg.split('/').pop()}.txt`;
  copyFileSync(join(pkg, 'LICENSE'), join(OUT, lic));
  licenses.push({ ...f, lic, first: readFileSync(join(pkg, 'LICENSE'), 'utf8').split('\n')[0].trim() });
  for (const css of f.css) {
    const text = readFileSync(join(pkg, css), 'utf8');
    for (const m of text.matchAll(/\/\*\s*([^*]+?)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)) {
      if (!SUBSETS.test(m[1])) continue;
      if (!/unicode-range/.test(m[2])) throw new Error(`unicode-range fehlt: ${f.pkg}/${css} (${m[1]})`);
      const src = /url\(\.\/files\/([^)]+\.woff2)\)\s*format\('([^']+)'\)/.exec(m[2]);
      if (!src) throw new Error(`keine woff2-Datei: ${f.pkg}/${css} (${m[1]})`);
      copyFileSync(join(pkg, 'files', src[1]), join(OUT, src[1]));
      bytes += statSync(join(OUT, src[1])).size;
      let body = m[2].replace(/src:[^;]+;/, `src: url(./${src[1]}) format('${src[2]}');`);
      if (f.family) body = body.replace(/font-family:[^;]+;/, `font-family: '${f.family}';`);
      if (f.shift) body = body.replace(/font-weight:\s*(\d+);/, (_, w) => `font-weight: ${Number(w) + f.shift};`);
      rules.push(`/* ${m[1]} */\n@font-face {${body.replace(/\n\s*/g, '\n  ').replace(/\s+$/, '')}\n}`);
    }
  }
}
rmSync(tmp, { recursive: true, force: true });

writeFileSync(join(OUT, 'fonts.css'), `/* ERZEUGT von scripts/fonts-vendor.mjs – nicht von Hand ändern.
   Schriften des Spiels, lokal ausgeliefert (kein Google Fonts, läuft offline/unter Steam).
   Lizenzen: fonts/LICENSES.md (SIL Open Font License 1.1). */
${rules.join('\n\n')}
`);

writeFileSync(join(OUT, 'LICENSES.md'), `# Schriften im Spiel

Alle Schriften stehen unter der **SIL Open Font License 1.1** (OFL). Sie dürfen mit dem Spiel – auch einem
verkauften Spiel, etwa auf Steam – ausgeliefert werden, solange der Lizenztext beiliegt und die Schriftdateien
nicht allein verkauft werden.

Quelle der Dateien: Fontsource-Pakete der npm-Registry (identisch mit Google Fonts), übernommen mit
\`node scripts/fonts-vendor.mjs\`. Nur die Zeichensätze Latin und Latin-Ext (unicode-range).

| Schrift | Verwendung | Schnitte | Paket | Lizenztext |
|---|---|---|---|---|
${licenses.map((l) => `| ${l.name} | ${{ 'Sofia Sans Semi Condensed': 'Titel, Menüs, Knöpfe, große Kennzahlen (`--font-display`)', Archivo: 'Text, Tabellen, Zahlen (`--font-ui`)', 'Roboto Serif': 'Zeitungen: Briefing, Top-Transfers, Presse (`--np-serif`)' }[l.name]} | ${l.css.map((c) => c.replace('.css', '')).join(', ')}${l.shift ? ' (im CSS als ' + l.css.map((c) => Number(c.replace('.css', '')) + l.shift).join(', ') + ')' : ''} | \`${l.pkg}@${l.ver}\` | [${l.lic}](${l.lic}) |`).join('\n')}

${licenses.map((l) => `- ${l.name}: ${l.first}`).join('\n')}
`);
console.log(`Schriften: ${rules.length} @font-face, ${readdirSync(OUT).filter((x) => x.endsWith('.woff2')).length} Dateien, ${Math.round(bytes / 1024)} kB → ${OUT}/`);
