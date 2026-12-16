// =============================================================================
// Club Chronicles · Benutzerordner (Spielstände saves/, localStorage, IndexedDB)
// -----------------------------------------------------------------------------
// Der Ordner heißt wie das Spiel: seit 16.12.2026 „Club Chronicles“ (vorher „Pitchside Legacy“, kurz „Pitchside“, davor „Legacy FC“,
// davor „1975 A Football Manager“).
// Beim ersten Start mit neuem Namen wird der jüngste vorhandene alte Ordner vollständig KOPIERT (nie
// verschoben/gelöscht): erst in „Club Chronicles.umzug“, dann in einem Schritt umbenannt – bricht die Kopie ab, bleibt kein halber
// neuer Ordner liegen und der nächste Start versucht es erneut. Der alte Ordner bleibt als Sicherung.
// Muss vor app.ready laufen (Chromium hält danach Dateien im Benutzerordner offen).
// Test ohne Electron: node tests/desktop-userdir-test.mjs
// =============================================================================
const fs = require('node:fs');
const path = require('node:path');

const USER_DIR = 'Club Chronicles';
// Neuester zuerst: wer schon „Pitchside Legacy“, „Pitchside“ oder „Legacy FC“ hat, zieht von dort um, nicht vom noch älteren Ordner.
const OLD_USER_DIRS = ['Pitchside Legacy', 'Pitchside', 'Legacy FC', '1975 A Football Manager'];
const MARKER = 'umgezogen-von.txt';
// Reine Zwischenspeicher von Chromium – werden neu angelegt, müssen nicht mit umziehen.
const SKIP = new Set(['Cache', 'Code Cache', 'GPUCache', 'DawnCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'ShaderCache', 'GrShaderCache', 'Crashpad']);
// Sperrdateien der Chromium-Datenbanken (LevelDB/SQLite) nicht mitnehmen.
const SKIP_FILE = /^(LOCK|lockfile|SingletonLock|SingletonCookie|SingletonSocket)$/;

/**
 * Liefert den Benutzerordner unter appData und zieht bei Bedarf den alten Ordner um.
 * @returns {{ dir: string, migratedFrom: string | null, error: string | null }}
 */
function prepareUserDir(appData, log = () => {}) {
  const dir = path.join(appData, USER_DIR);
  if (fs.existsSync(dir)) return { dir, migratedFrom: null, error: null };
  const old = OLD_USER_DIRS.map((n) => path.join(appData, n)).find((p) => fs.existsSync(p));
  if (!old) return { dir, migratedFrom: null, error: null };
  const tmp = `${dir}.umzug`;
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.cpSync(old, tmp, {
      recursive: true,
      errorOnExist: false,
      filter: (src) => {
        if (src === old) return true;
        const rel = path.relative(old, src).split(path.sep);
        return !(rel.length === 1 && SKIP.has(rel[0])) && !SKIP_FILE.test(path.basename(src));
      },
    });
    fs.writeFileSync(path.join(tmp, MARKER),
      `Kopiert aus „${old}“ am ${new Date().toISOString()}.\nDer alte Ordner bleibt unverändert als Sicherung und kann gelöscht werden.\n`);
    fs.renameSync(tmp, dir);
    log(`Benutzerordner umgezogen: ${old} → ${dir}`);
    return { dir, migratedFrom: old, error: null };
  } catch (e) {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* egal */ }
    // Notfall: alten Ordner weiterbenutzen, damit keine Spielstände „fehlen“.
    log(`Umzug des Benutzerordners fehlgeschlagen, nutze alten Ordner: ${e && e.message}`);
    return { dir: old, migratedFrom: null, error: String(e && e.message) };
  }
}

module.exports = { prepareUserDir, USER_DIR, OLD_USER_DIRS, MARKER };
