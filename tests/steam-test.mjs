// Steam-Anbindung der Desktop-Fassung (desktop/steam.cjs) ohne Electron und ohne Steam:
//   npm run test:steam
// 1) Ohne App-ID: Steam aus, alle Aufrufe tun nichts
// 2) App-ID aus Umgebung / steam.json / steam_appid.txt
// 3) Testbetrieb (CLUB_CHRONICLES_STEAM_FAKE): Erfolge freischalten (nur gültige Schlüssel), Workshop veröffentlichen,
//    aktualisieren (gleiche Nummer), abonnierte Datensätze lesen, Arbeitsordner aufgeräumt
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { createSteam, readAppId } = require('../desktop/steam.cjs');
let fails = 0;
const ok = (c, l) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${l}`); if (!c) fails++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'steam-test-'));
for (const k of ['CLUB_CHRONICLES_STEAM_APPID', 'SteamAppId', 'CLUB_CHRONICLES_STEAM_FAKE']) delete process.env[k];

// 1) ohne App-ID (steam.json im Repo hat appId 0)
const off = createSteam({ baseDir: path.resolve('desktop'), exeDir: tmp, packaged: false });
ok(off.status().available === false && off.status().reason === 'no-app-id', `ohne App-ID aus (${off.status().reason})`);
ok(off.unlock('ACH_FIRST_WIN') === false && off.subscribed().length === 0, 'ohne Steam: Erfolg/Abos tun nichts');
let threw = false;
try { await off.publish(tmp, { title: 'x', fileName: 'x.chronicle', content: '{}' }); } catch { threw = true; }
ok(threw, 'ohne Steam: Veröffentlichen meldet einen Fehler');

// 2) App-ID-Quellen
const cfg = path.join(tmp, 'cfg'); fs.mkdirSync(cfg);
ok(readAppId(cfg, tmp, tmp) === 0, 'keine Quelle → 0');
fs.writeFileSync(path.join(cfg, 'steam.json'), '{ "appId": 1234567 }');
ok(readAppId(cfg, tmp, tmp) === 1234567, 'steam.json');
fs.rmSync(path.join(cfg, 'steam.json'));
fs.writeFileSync(path.join(tmp, 'steam_appid.txt'), '7654321\n');
ok(readAppId(cfg, tmp, path.join(tmp, 'cfg')) === 7654321, 'steam_appid.txt neben der .exe');
process.env.CLUB_CHRONICLES_STEAM_APPID = '42';
ok(readAppId(cfg, tmp, tmp) === 42, 'Umgebungsvariable geht vor');
delete process.env.CLUB_CHRONICLES_STEAM_APPID;
// App-ID gesetzt, aber kein Steam-Client/Paket: sauber aus statt Absturz
process.env.CLUB_CHRONICLES_STEAM_APPID = '480';
const noClient = createSteam({ baseDir: cfg, exeDir: tmp, packaged: false });
ok(noClient.status().available === false, `App-ID ohne Steam-Client: aus (${noClient.status().reason})`);
delete process.env.CLUB_CHRONICLES_STEAM_APPID;

// 3) Testbetrieb
const fake = path.join(tmp, 'fake');
process.env.CLUB_CHRONICLES_STEAM_FAKE = fake;
const s = createSteam({ baseDir: cfg, exeDir: tmp, packaged: false });
ok(s.status().available === true && s.status().fake === true, 'Testbetrieb aktiv');
ok(s.unlock('ACH_FIRST_WIN') === true && s.unlock('ACH_FIRST_WIN') === true, 'Erfolg freigeschaltet (zweimal unschädlich)');
ok(s.unlock('ach bad!') === false && s.unlock('') === false && s.unlock(null) === false, 'ungültige Schlüssel abgelehnt');
const ach = JSON.parse(fs.readFileSync(path.join(fake, 'achievements.json'), 'utf8'));
ok(ach.ACH_FIRST_WIN === true && Object.keys(ach).length === 1, 'nur der gültige Erfolg gespeichert');

const work = path.join(tmp, 'work'); fs.mkdirSync(work);
const content = JSON.stringify({ format: 'club-chronicles-dataset', version: 2, meta: { id: 'meine-liga', name: 'Meine Liga' } });
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const r1 = await s.publish(work, { title: 'Meine Liga', description: 'Test', fileName: 'meine-liga.chronicle', content, preview: png, previewExt: 'png', tags: ['Dataset'], visibility: 0 });
ok(/^\d+$/.test(r1.itemId) && r1.needsAgreement === false, `veröffentlicht als Nr. ${r1.itemId}`);
const r2 = await s.publish(work, { itemId: r1.itemId, title: 'Meine Liga 2', changeNote: 'neu', fileName: 'meine-liga.chronicle', content: content.replace('Meine Liga', 'Meine Liga 2'), visibility: 3 });
ok(r2.itemId === r1.itemId, 'Aktualisieren behält die Nummer');
const meta = JSON.parse(fs.readFileSync(path.join(fake, 'workshop', `${r1.itemId}.json`), 'utf8'));
ok(meta.title === 'Meine Liga 2' && meta.visibility === 3 && meta.preview === true && meta.changeNote === 'neu', 'Titel/Sichtbarkeit/Vorschau/Hinweis übernommen');
ok(fs.readdirSync(work).length === 0, 'Arbeitsordner aufgeräumt');
let bad = false;
try { await s.publish(work, { title: 'x', fileName: 'boese.exe', content: '{}' }); } catch { bad = true; }
ok(bad, 'fremde Dateiendung abgelehnt');
const subs = s.subscribed();
const it = subs.find((x) => x.itemId === r1.itemId);
ok(it && it.files.length === 1 && it.files[0].name === 'meine-liga.chronicle', 'abonnierter Gegenstand liefert die Datensatz-Datei');
ok(it && Buffer.from(it.files[0].data).toString('utf8').includes('Meine Liga 2'), 'Inhalt ist der aktualisierte Stand');
ok(s.itemUrl('123abc') === 'steam://url/CommunityFilePage/123', 'Workshop-Adresse nur mit Ziffern');

fs.rmSync(tmp, { recursive: true, force: true });
if (fails) { console.error(`${fails} Prüfung(en) fehlgeschlagen`); process.exit(1); }
console.log('Steam-Anbindung: alles in Ordnung');
