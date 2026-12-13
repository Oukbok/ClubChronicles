// Erzeugt src/data/photoIndex.ts aus den vorhandenen Fotos (Wunsch Pascal: viele Bilder je Jahrzehnt).
// Aufruf nach dem Ablegen neuer Bilder: `node scripts/photo-index.mjs`
//   images/press/<epoche>/<datei>[_NN].webp      Pressefotos (Zeitung, Zentrale)
//   images/news/<epoche>/<kategorie>[_NN].webp   Nachrichtenbilder je Absender (Zentrale)
//   images/briefing/topics/<epoche>/<thema>[_NN].webp  Briefing-Themenbilder
//   images/briefing/<jahr>-<titel>.webp, images/briefing/new/<art>.webp,
//   images/briefing/diff/<titel>.webp (Anders als heute), images/briefing/tips/<titel>.webp (Epochen-Tipps)
//   images/prematch/stadium/<epoche>-<typ>.webp (Bühne „Nächstes Spiel“), images/prematch/maps/<land>.webp (Länderkarten),
//   images/prematch/cities/<stadt-slug>.webp (Stadtbild „Über die Stadt“), images/prematch/regions/<region>-NN.webp (Regionsbilder für Städte ohne eigenes Bild)
//   images/club/<epoche>/<farbpaar>/<motiv>.webp (Vereinsfarben-Fotos, data/clubPhotos.ts)
// Nur Eingetragenes wird geladen (keine 404-Anfragen).
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const img = (...p) => path.join(ROOT, 'images', ...p);
const webps = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.webp')).sort() : []);

/** { epoche: { datei: [vorhandene Fassungen, 0 = ohne Nummer] } } */
function variants(base) {
  const out = {};
  if (!fs.existsSync(base)) return out;
  for (const era of fs.readdirSync(base).filter((d) => /^\d{4}$/.test(d)).sort()) {
    const m = {};
    for (const f of webps(path.join(base, era))) {
      const x = f.match(/^([a-z-]+?)(?:_(\d{2}))?\.webp$/);
      if (!x) continue;
      (m[x[1]] ??= []).push(x[2] ? +x[2] : 0);
    }
    for (const k of Object.keys(m)) m[k].sort((a, b) => a - b);
    if (Object.keys(m).length) out[era] = m;
  }
  return out;
}

const index = {
  press: variants(img('press')),
  news: variants(img('news')),
  topics: variants(img('briefing', 'topics')),
  briefing: webps(img('briefing')).map((f) => f.slice(0, -5)),
  briefingNew: webps(img('briefing', 'new')).map((f) => f.slice(0, -5)),
  briefingDiff: webps(img('briefing', 'diff')).map((f) => f.slice(0, -5)),
  briefingTips: webps(img('briefing', 'tips')).map((f) => f.slice(0, -5)),
  prematchStadium: webps(img('prematch', 'stadium')).map((f) => f.slice(0, -5)),
  prematchMaps: webps(img('prematch', 'maps')).map((f) => f.slice(0, -5)),
  prematchCities: webps(img('prematch', 'cities')).map((f) => f.slice(0, -5)),
  prematchRegions: webps(img('prematch', 'regions')).map((f) => f.slice(0, -5)),
  worldMap: webps(img('world-map')).map((f) => f.slice(0, -5)),
  club: clubIndex(),
};

/** Vereinsfarben-Fotos: { epoche: { farbpaar: [motive] } } aus images/club/<epoche>/<farbpaar>/<motiv>.webp */
function clubIndex() {
  const base = img('club'), out = {};
  if (!fs.existsSync(base)) return out;
  for (const era of fs.readdirSync(base).filter((d) => /^\d{4}$/.test(d)).sort()) {
    const m = {};
    for (const pair of fs.readdirSync(path.join(base, era)).sort()) {
      const fs_ = webps(path.join(base, era, pair)).map((f) => f.slice(0, -5));
      if (fs_.length) m[pair] = fs_;
    }
    if (Object.keys(m).length) out[era] = m;
  }
  return out;
}

function worldMapVersion() {
  const h = crypto.createHash('sha1');
  for (const f of webps(img('world-map'))) h.update(f).update(fs.readFileSync(img('world-map', f)));
  return h.digest('hex').slice(0, 10);
}

const ts = `// =============================================================================
// ERZEUGT von scripts/photo-index.mjs – nicht von Hand ändern.
// Vorhandene Fotos je Epoche und Motiv (Zahlen = Fassungen, 0 = Datei ohne Nummer).
// =============================================================================
/* eslint-disable */
export type VariantIndex = Record<string, Record<string, number[]>>;

export const PHOTO_INDEX: {
  press: VariantIndex; news: VariantIndex; topics: VariantIndex; briefing: string[]; briefingNew: string[]; briefingDiff: string[]; briefingTips: string[];
  prematchStadium: string[]; prematchMaps: string[]; prematchCities: string[]; prematchRegions: string[]; worldMap: string[];
  club: Record<string, Record<string, string[]>>;
} = ${JSON.stringify(index)};

/** Inhaltsstand der Weltkarten-Bilder: hängt als ?v= an den Adressen, damit ersetzte Kacheln (gleicher Name)
 *  nicht aus dem Browser-Cache kommen (/assets/* ist bis 30 Tage zwischengespeichert, public/_headers). */
export const WORLD_MAP_VERSION = '${worldMapVersion()}';
`;
fs.writeFileSync(path.join(ROOT, 'src', 'data', 'photoIndex.ts'), ts);
const n = (v) => Object.values(v).reduce((s, e) => s + Object.values(e).reduce((t, a) => t + a.length, 0), 0);
console.log(`photoIndex: press ${n(index.press)}, news ${n(index.news)}, topics ${n(index.topics)}, briefing ${index.briefing.length}, new ${index.briefingNew.length}, diff ${index.briefingDiff.length}, tips ${index.briefingTips.length}, club ${Object.values(index.club).reduce((t, e) => t + Object.values(e).reduce((u, a) => u + a.length, 0), 0)}, prematch ${index.prematchStadium.length}/${index.prematchMaps.length}/${index.prematchCities.length}`);
