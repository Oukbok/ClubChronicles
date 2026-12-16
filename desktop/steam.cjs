// =============================================================================
// Steam-Anbindung der Desktop-Fassung (Erfolge + Workshop für Datensätze)
// -----------------------------------------------------------------------------
// Nur im Hauptprozess. Ohne App-ID, ohne Steam-Client oder ohne das Paket
// `steamworks.js` bleibt Steam einfach aus: `status().available === false`,
// alle Aufrufe tun nichts und das Spiel läuft wie bisher.
//
// App-ID (erste gefundene gilt):
//   1. Umgebungsvariable CLUB_CHRONICLES_STEAM_APPID (Tests, eigene Builds)
//   2. SteamAppId (setzt der Steam-Client beim Start über Steam)
//   3. steam.json neben main.cjs, Feld "appId" (0 = noch keine App-ID)
//   4. steam_appid.txt im Arbeitsordner bzw. neben der .exe (nur zum Testen außerhalb von Steam)
//
// Testbetrieb ohne Steam: CLUB_CHRONICLES_STEAM_FAKE=<ordner> ersetzt Steam durch
// Dateien (Erfolge in achievements.json, Workshop-Gegenstände in workshop/<id>/).
// Test: npm run test:steam (tests/steam-test.mjs). Anleitung: docs/steam.md.
// =============================================================================
const fs = require('node:fs');
const path = require('node:path');

/** Dateiendungen, die als Datensatz aus einem Workshop-Gegenstand gelesen werden. */
const DATASET_EXTS = ['.chronicle', '.pitchside', '.fm1975', '.json'];
/** Obergrenze je Datensatz-Datei (wie DATASET_MAX_BYTES im Spiel). */
const MAX_BYTES = 400 * 1024 * 1024;
/** Steam-Schlüssel der Erfolge: Großbuchstaben, Ziffern, Unterstrich. */
const API_NAME = /^[A-Z0-9_]{1,64}$/;

function readAppId(baseDir, exeDir, cwd) {
  const num = (v) => { const n = Number(String(v ?? '').trim()); return Number.isInteger(n) && n > 0 ? n : 0; };
  const env = num(process.env.CLUB_CHRONICLES_STEAM_APPID) || num(process.env.SteamAppId);
  if (env) return env;
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(baseDir, 'steam.json'), 'utf8'));
    if (num(cfg.appId)) return num(cfg.appId);
  } catch { /* keine Datei */ }
  for (const dir of [cwd, exeDir]) {
    try { const n = num(fs.readFileSync(path.join(dir, 'steam_appid.txt'), 'utf8')); if (n) return n; } catch { /* keine Datei */ }
  }
  return 0;
}

/** Ersatz für Steam in Tests: gleiche Schnittstelle wie steamworks.js (nur die genutzten Teile). */
function fakeClient(dir) {
  fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  const achFile = path.join(dir, 'achievements.json');
  const readAch = () => { try { return JSON.parse(fs.readFileSync(achFile, 'utf8')); } catch { return {}; } };
  const itemDir = (id) => path.join(dir, 'workshop', String(id));
  const metaOf = (id) => { try { return JSON.parse(fs.readFileSync(path.join(itemDir(id), '..', `${id}.json`), 'utf8')); } catch { return null; } };
  return {
    localplayer: { getName: () => 'Testspieler' },
    achievement: {
      activate: (k) => { const a = readAch(); a[k] = true; fs.writeFileSync(achFile, JSON.stringify(a)); return true; },
      isActivated: (k) => !!readAch()[k],
    },
    stats: { store: () => true },
    workshop: {
      createItem: async () => {
        const ids = fs.readdirSync(path.join(dir, 'workshop')).map((f) => parseInt(f, 10)).filter((n) => n > 0);
        const id = BigInt(Math.max(1000, ...ids) + 1);
        fs.mkdirSync(itemDir(id), { recursive: true });
        return { itemId: id, needsToAcceptAgreement: false };
      },
      updateItem: async (id, up) => {
        if (!fs.existsSync(itemDir(id))) throw new Error('Unbekannter Gegenstand');
        if (up.contentPath) {
          for (const f of fs.readdirSync(itemDir(id))) fs.rmSync(path.join(itemDir(id), f), { force: true });
          for (const f of fs.readdirSync(up.contentPath)) fs.copyFileSync(path.join(up.contentPath, f), path.join(itemDir(id), f));
        }
        const old = metaOf(id) ?? {};
        const { contentPath: _c, previewPath, ...rest } = up;
        fs.writeFileSync(path.join(dir, 'workshop', `${id}.json`), JSON.stringify({ ...old, ...rest, preview: !!previewPath || !!old.preview, timestamp: Math.floor(Date.now() / 1000) }));
        return { itemId: id, needsToAcceptAgreement: false };
      },
      getSubscribedItems: () => fs.readdirSync(path.join(dir, 'workshop')).filter((f) => /^\d+$/.test(f)).map((f) => BigInt(f)),
      installInfo: (id) => fs.existsSync(itemDir(id)) ? { folder: itemDir(id), sizeOnDisk: 0n, timestamp: metaOf(id)?.timestamp ?? 0 } : null,
      download: () => true,
    },
  };
}

/**
 * Steam starten (vor app.whenReady aufrufen, wegen des Overlays).
 * @param {{ baseDir: string, exeDir: string, packaged: boolean, log?: (m: string) => void }} o
 */
function createSteam(o) {
  const log = o.log ?? (() => {});
  const fakeDir = process.env.CLUB_CHRONICLES_STEAM_FAKE;
  let client = null;
  let appId = 0;
  let reason = '';
  if (fakeDir) {
    client = fakeClient(path.resolve(fakeDir));
    appId = 480; // Steam-Testspiel „Spacewar“ – nur als Zahl
  } else {
    appId = readAppId(o.baseDir, o.exeDir, process.cwd());
    if (!appId) reason = 'no-app-id';
    else {
      let sw = null;
      try { sw = require('steamworks.js'); } catch (e) { reason = 'no-module'; log(`Steam: steamworks.js fehlt (${e.message})`); }
      if (sw) {
        try {
          // Außerhalb von Steam gestartet (ohne steam_appid.txt)? Dann startet Steam das Spiel neu.
          if (o.packaged && sw.restartAppIfNecessary(appId)) return { restart: true, status: () => ({ available: false, reason: 'restart' }) };
          client = sw.init(appId);
          try { sw.electronEnableSteamOverlay(); } catch (e) { log(`Steam-Overlay: ${e.message}`); }
        } catch (e) { reason = 'not-running'; client = null; log(`Steam nicht erreichbar: ${e.message}`); }
      }
    }
  }
  if (client) log(`Steam aktiv (App ${appId}${fakeDir ? ', Testbetrieb' : ''})`);

  const status = () => client
    ? { available: true, appId, fake: !!fakeDir, user: safe(() => client.localplayer.getName(), '') }
    : { available: false, reason: reason || 'off' };

  /** Erfolg freischalten (idempotent). */
  const unlock = (apiName) => {
    if (!client || typeof apiName !== 'string' || !API_NAME.test(apiName)) return false;
    try {
      if (client.achievement.isActivated(apiName)) return true;
      const ok = client.achievement.activate(apiName);
      safe(() => client.stats.store(), false);
      return !!ok;
    } catch (e) { log(`Erfolg ${apiName}: ${e.message}`); return false; }
  };

  /**
   * Datensatz im Workshop veröffentlichen bzw. aktualisieren.
   * @param {string} tmpRoot Arbeitsordner (wird danach gelöscht)
   * @param {{ itemId?: string, title: string, description?: string, changeNote?: string, fileName: string, content: string, preview?: Uint8Array, previewExt?: string, tags?: string[], visibility?: number }} p
   */
  const publish = async (tmpRoot, p) => {
    if (!client) throw new Error('Steam ist nicht verfügbar.');
    if (!p || typeof p.content !== 'string' || !p.content.length) throw new Error('Kein Inhalt.');
    if (Buffer.byteLength(p.content) > MAX_BYTES) throw new Error('Datensatz zu groß.');
    const fileName = String(p.fileName || 'dataset.chronicle').replace(/[^\w.-]+/g, '-').slice(0, 80);
    if (!DATASET_EXTS.some((x) => fileName.endsWith(x))) throw new Error('Dateiname muss auf .chronicle enden.');
    const work = fs.mkdtempSync(path.join(tmpRoot, 'upload-'));
    try {
      const content = path.join(work, 'content');
      fs.mkdirSync(content);
      fs.writeFileSync(path.join(content, fileName), p.content, 'utf8');
      let previewPath;
      if (p.preview && p.preview.byteLength && p.preview.byteLength < 1024 * 1024) {
        const ext = ['png', 'jpg', 'webp'].includes(p.previewExt) ? p.previewExt : 'png';
        previewPath = path.join(work, `preview.${ext}`);
        fs.writeFileSync(previewPath, Buffer.from(p.preview));
      }
      let itemId = p.itemId && /^\d+$/.test(p.itemId) ? BigInt(p.itemId) : null;
      let agreement = false;
      if (!itemId) {
        const r = await client.workshop.createItem(appId);
        itemId = r.itemId;
        agreement = !!r.needsToAcceptAgreement;
      }
      const vis = [0, 1, 2, 3].includes(p.visibility) ? p.visibility : 0;
      const up = {
        title: String(p.title || fileName).slice(0, 128),
        description: String(p.description ?? '').slice(0, 7900),
        changeNote: String(p.changeNote ?? '').slice(0, 7900),
        contentPath: content,
        tags: (Array.isArray(p.tags) ? p.tags : []).map(String).slice(0, 20),
        visibility: vis,
        ...(previewPath ? { previewPath } : {}),
      };
      const r2 = await client.workshop.updateItem(itemId, up, appId);
      return { itemId: String(itemId), needsAgreement: agreement || !!r2.needsToAcceptAgreement };
    } finally {
      fs.rmSync(work, { recursive: true, force: true });
    }
  };

  /** Abonnierte Gegenstände mit ihren Datensatz-Dateien (noch nicht geladene werden angestoßen). */
  const subscribed = () => {
    if (!client) return [];
    const out = [];
    let ids = [];
    try { ids = client.workshop.getSubscribedItems(); } catch (e) { log(`Workshop: ${e.message}`); return []; }
    for (const id of ids) {
      const info = safe(() => client.workshop.installInfo(id), null);
      if (!info?.folder) { safe(() => client.workshop.download(id, false), false); out.push({ itemId: String(id), pending: true, files: [] }); continue; }
      const files = [];
      let names = [];
      try { names = fs.readdirSync(info.folder); } catch { names = []; }
      for (const n of names) {
        if (!DATASET_EXTS.some((x) => n.toLowerCase().endsWith(x))) continue;
        const f = path.join(info.folder, n);
        try {
          const st = fs.statSync(f);
          if (!st.isFile() || st.size > MAX_BYTES) continue;
          files.push({ name: n, data: new Uint8Array(fs.readFileSync(f)) });
        } catch { /* übersprungen */ }
      }
      out.push({ itemId: String(id), timestamp: Number(info.timestamp) || 0, files });
    }
    return out;
  };

  return { restart: false, status, unlock, publish, subscribed, itemUrl: (id) => `steam://url/CommunityFilePage/${String(id).replace(/\D/g, '')}` };
}

function safe(fn, fallback) { try { return fn(); } catch { return fallback; } }

module.exports = { createSteam, readAppId };
