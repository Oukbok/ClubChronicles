// =============================================================================
// STEAM-WORKSHOP FÜR DATENSÄTZE (nur Desktop-Fassung mit Steam)
// -----------------------------------------------------------------------------
// Veröffentlichen: Editor › Datensätze › „Im Workshop veröffentlichen“ schickt
// die Datei (gleiches Format wie „Exportieren“, englisch, .chronicle) mit
// Vorschaubild an Steam (engine/steamBridge.ts → desktop/steam.cjs). Die Nummer
// des Workshop-Gegenstands merkt sich das Spiel je Datensatz (localStorage
// `fm1975_workshop_items`), damit ein zweites Veröffentlichen aktualisiert.
// Abonnieren: `pullWorkshop()` (App-Start und Editor) liest abonnierte
// Gegenstände und legt ihre Datensätze in die Bibliothek; Herkunft und Stand je
// Gegenstand in `fm1975_workshop_subs`. Eigene Gegenstände werden nicht
// doppelt eingelesen. Ohne Steam tut alles nichts.
// =============================================================================
import { steamApi, steamStatus } from '../../engine/steamBridge';
import type { Dataset } from './schema';
import { datasetBlob, datasetFileName, freeDatasetId, loadAllDatasets, readDatasetFile, storeDataset } from './storage';

const ITEMS = 'fm1975_workshop_items';
const SUBS = 'fm1975_workshop_subs';

type Subs = Record<string, { id: string; ts: number; name?: string }>;

function readMap<T>(key: string): Record<string, T> {
  try { const x = JSON.parse(localStorage.getItem(key) ?? '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; }
}
function writeMap(key: string, v: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* gesperrt */ }
}

/** Workshop-Nummer eines eigenen, schon veröffentlichten Datensatzes. */
export function workshopItemOf(datasetId: string): string | null {
  return readMap<string>(ITEMS)[datasetId] ?? null;
}

/** Datensatz stammt aus einem abonnierten Workshop-Gegenstand? → Nummer. */
export function workshopSourceOf(datasetId: string): string | null {
  const subs = readMap<Subs[string]>(SUBS);
  for (const [item, s] of Object.entries(subs)) if (s.id === datasetId) return item;
  return null;
}

export type WorkshopVisibility = 0 | 1 | 2 | 3;
export const VISIBILITY_OPTIONS: { v: WorkshopVisibility; label: string }[] = [
  { v: 0, label: 'Öffentlich' }, { v: 1, label: 'Nur Freunde' }, { v: 3, label: 'Nicht gelistet' }, { v: 2, label: 'Privat' },
];

/** Schlagwort im Workshop (englisch wie die Datei; ein Datensatz enthält immer alle Bereiche). */
export const WORKSHOP_TAGS = ['Dataset'];

export interface PublishInput {
  title: string;
  description: string;
  changeNote: string;
  visibility: WorkshopVisibility;
  preview?: Uint8Array;
}

/** Datensatz veröffentlichen oder aktualisieren. Liefert die Nummer und ob Steam noch die Zustimmung zur Workshop-Vereinbarung braucht. */
export async function publishDataset(d: Dataset, p: PublishInput): Promise<{ itemId: string; needsAgreement: boolean; updated: boolean }> {
  const api = steamApi();
  if (!api || !(await steamStatus()).available) throw new Error('Steam ist nicht verfügbar.');
  const items = readMap<string>(ITEMS);
  const old = items[d.meta.id];
  const r = await api.publish({
    itemId: old, title: p.title.trim() || d.meta.name, description: p.description, changeNote: p.changeNote,
    fileName: datasetFileName(d), content: await datasetBlob(d).text(),
    preview: p.preview, previewExt: 'png', tags: WORKSHOP_TAGS, visibility: p.visibility,
  });
  items[d.meta.id] = r.itemId;
  writeMap(ITEMS, items);
  return { ...r, updated: !!old };
}

/** Workshop-Seite des Gegenstands im Steam-Client öffnen (z. B. für die Vereinbarung). */
export function openWorkshopItem(itemId: string): void {
  void steamApi()?.openItem(itemId);
}

export interface PullResult { added: string[]; updated: string[]; pending: number; errors: string[] }

/** Abonnierte Datensätze in die Bibliothek holen (neue und geänderte). */
export async function pullWorkshop(): Promise<PullResult> {
  const out: PullResult = { added: [], updated: [], pending: 0, errors: [] };
  const api = steamApi();
  if (!api || !(await steamStatus()).available) return out;
  let list;
  try { list = await api.subscribed(); } catch (e) { out.errors.push((e as Error).message); return out; }
  if (!list.length) return out;
  const subs = readMap<Subs[string]>(SUBS);
  const own = new Set(Object.values(readMap<string>(ITEMS)));
  const lib = await loadAllDatasets();
  const taken = new Set(lib.map((d) => d.meta.id));
  let changed = false;
  for (const it of list) {
    if (it.pending) { out.pending++; continue; }
    if (own.has(it.itemId)) continue; // eigener Gegenstand: liegt schon in der Bibliothek
    const f = it.files[0];
    if (!f) continue;
    const known = subs[it.itemId];
    if (known && known.ts >= (it.timestamp ?? 0) && taken.has(known.id)) continue;
    const r = await readDatasetFile(new File([f.data as BlobPart], f.name));
    if (!r.data) { out.errors.push(...r.errors); continue; }
    const d = r.data;
    // Gleiche ID wie ein anderer Datensatz der Bibliothek → eigene ID, damit nichts überschrieben wird.
    const target = known?.id ?? (taken.has(d.meta.id) ? freeDatasetId(d.meta.id, taken) : d.meta.id);
    d.meta = { ...d.meta, id: target };
    const errs = await storeDataset(d);
    if (errs.length) { out.errors.push(...errs); continue; }
    taken.add(target);
    (known ? out.updated : out.added).push(d.meta.name);
    subs[it.itemId] = { id: target, ts: it.timestamp ?? 0, name: d.meta.name };
    changed = true;
  }
  if (changed) writeMap(SUBS, subs);
  return out;
}

/** Text für eine Rückmeldung nach dem Holen. */
export function pullSummary(r: PullResult): string {
  const parts: string[] = [];
  if (r.added.length) parts.push(`${r.added.length} neu: ${r.added.join(', ')}`);
  if (r.updated.length) parts.push(`${r.updated.length} aktualisiert: ${r.updated.join(', ')}`);
  if (r.pending) parts.push(`${r.pending} lädt Steam noch herunter`);
  if (r.errors.length) parts.push(`Fehler: ${r.errors.slice(0, 2).join(' ')}`);
  return parts.length ? parts.join(' · ') : 'Keine neuen Datensätze aus dem Workshop.';
}
