// =============================================================================
// GRAFIKPAKETE (Wunsch Pascal): Wappen massenhaft importieren und exportieren
// -----------------------------------------------------------------------------
// • Export: Liste aller Vereins-IDs (CSV) + Vorlage-Paket (ZIP mit Anleitung und
//   Liste) + die Wappen dieses Datensatzes als Grafikpaket.
// • Import: ZIP, einzelne Bilder oder ganzer Ordner. Dateiname = Vereins-ID
//   („eng-liverpool-rot.png“), optional mit Jahr für spätere Wappen
//   („eng-liverpool-rot@1999.png“). Ohne passende ID wird nach Name/Stadt
//   gesucht; eine Datei `zuordnung.csv` (Datei;ID) im Paket hat Vorrang.
//   Vor dem Übernehmen zeigt eine Tabelle jede Datei mit Vorschau und Ziel.
// • Vereinsnamen in Landessprache (data/clubNames): Liste und Namenssuche nutzen den
//   Heimatnamen („Liverpool Albion“), der deutsche Stammname der ID zählt weiter mit.
//   KI-Wappen aus `bilder/wappen/` heißen `<land>/<name>.png` (z. B. eng/liverpool-albion.png);
//   der Ordner grenzt das Land ein, deren `vereine.csv` (Spalten datei;…;ids) wirkt wie zuordnung.csv.
// =============================================================================
import { poolOf } from './pool/model';
import { useMemo, useRef, useState } from 'react';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { Dataset } from '../../data/dataset/schema';
import { WORLD_COUNTRIES } from '../../data/world/countries';
import { realClubName } from '../../data/world/index';
import { imageToDataUrl } from '../store';
import { SortTh, useSort } from '../TableEditor';

export interface ClubRef { id: string; name: string; short: string; city: string; country: string; league: string; /** Landeskürzel. */ cc?: string; /** Deutscher Stammname, falls der Name in Landessprache abweicht. */ nameDe?: string }

const IMG = /\.(png|jpe?g|webp|gif|svg)$/i;
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
const slug = (s: string) => s.toLowerCase().replace(/[^a-zäöüß]/g, '');

/** Alle Vereine des Datensatzes: Startvereine, Weltdaten aller Länder, Amateur-Pool. */
export function allClubs(ds: Dataset): ClubRef[] {
  const out = new Map<string, ClubRef>();
  const put = (c: ClubRef) => { if (!out.has(c.id)) out.set(c.id, c); };
  const start: [string, string, { id: string; name: string; shortName: string; city: string }[]][] = [
    ['Deutschland', '1. Liga 1975/76', ds.clubs.tier1], ['Deutschland', '2. Liga Nord 1975/76', ds.clubs.secondNord], ['Deutschland', '2. Liga Süd 1975/76', ds.clubs.secondSued],
    ['DDR', 'DDR-Oberliga 1975/76', ds.clubs.ddrOberliga], ['DDR', 'DDR-Liga 1975/76', ds.clubs.ddrLiga],
  ];
  for (const [country, league, list] of start) for (const c of list) put({ id: c.id, name: c.name, short: c.shortName, city: c.city, country, league, cc: country === 'DDR' ? 'gdr' : 'ger' });
  for (const def of WORLD_COUNTRIES) {
    const w = ds.worldData?.[def.cc];
    if (!w) continue;
    const years = Object.keys(w.seasons).map(Number).sort((a, b) => b - a);
    const leagueOf = (id: string) => {
      for (const y of years) {
        const r = w.seasons[y];
        if (r.t1.includes(id)) return `1. Liga ${y}/${String(y + 1).slice(2)}`;
        if (r.t2?.includes(id) || r.t2b?.includes(id)) return `2. Liga ${y}/${String(y + 1).slice(2)}`;
      }
      return '–';
    };
    for (const c of w.clubs) {
      const name = realClubName({ ...c, rename: undefined }, 0, def.cc); // Heimatname (nur eingebaute Namen)
      put({ id: c.id, name, short: c.short, city: c.city, country: def.name, league: leagueOf(c.id), cc: def.cc, ...(name !== c.name ? { nameDe: c.name } : {}) });
    }
  }
  for (const t of poolOf(ds, 'ger')) put({ id: `pool-${slug(t.town)}`, name: t.town, short: t.town.slice(0, 3).toUpperCase(), city: t.town, country: 'Deutschland', league: 'Amateur-Pool (wenn nachgerückt)', cc: 'ger' });
  return [...out.values()];
}

function download(name: string, data: Uint8Array | string, type: string) {
  const blob = new Blob([data as BlobPart], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const csvCell = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
function clubsCsv(list: ClubRef[]): string {
  // BOM, damit Tabellenprogramme Umlaute richtig lesen.
  return '﻿' + ['id;name;name_deutsch;kuerzel;stadt;land;liga', ...list.map((c) => [c.id, c.name, c.nameDe ?? c.name, c.short, c.city, c.country, c.league].map(csvCell).join(';'))].join('\r\n');
}

const README = `Club Chronicles – Grafikpaket
==============================

Wappen benennen
- Am einfachsten: Dateiname = Vereinsname, wie er im Spiel steht, z. B.
  liverpool-albion.png oder milano-rossa.png. Liegt das Bild in einem Ordner mit
  dem Landeskürzel (eng/liverpool-albion.png), sucht der Editor nur in diesem Land.
- Ganz sicher: Dateiname = Vereins-ID aus vereine.csv, z. B.  eng-liverpool-rot.png
  (die IDs bleiben deutsch, auch wenn der Verein im Spiel „Liverpool Albion“ heißt).
- Späteres Wappen ab Saisonbeginn eines Jahres:  liverpool-albion@1999.png
- Formate: PNG, JPG, WEBP, GIF, SVG. Bilder werden beim Import auf 256 px verkleinert.

Eigene Dateinamen
- Lege eine Datei zuordnung.csv ins Paket:  datei;id
  z. B.  liverpool_fc_logo.png;eng-liverpool-rot
- Die vereine.csv der KI-Wappen (bilder/wappen/, Spalten datei;…;ids) kann direkt
  als zuordnung.csv ins Paket.
- Ohne ID im Namen sucht der Editor nach Vereinsname (Landessprache oder deutsch)
  und zeigt jede Zuordnung vor dem Übernehmen zur Kontrolle.

Import
- Datensatz-Editor › Datensatz › Grafikpakete › Grafikpaket importieren
  (ZIP, einzelne Bilder oder ganzen Ordner wählen).
`;

interface Row { key: string; file: string; url: string; blob: Blob; target: string; year?: number; how: string; use: boolean }

/** Schlüssel einer Datei: Landesordner + Name („eng/liverpool-albion.png“) bzw. nur der Name. */
const fileKeys = (path: string): string[] => {
  const parts = path.toLowerCase().split('/');
  const base = parts[parts.length - 1];
  return parts.length > 1 ? [`${parts[parts.length - 2]}/${base}`, base] : [base];
};

/** zuordnung.csv (datei;id) oder vereine.csv der KI-Wappen (datei;…;ids – erste ID zählt). */
export function parseMapping(text: string): Map<string, string> {
  const m = new Map<string, string>();
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  const cells = (l: string) => l.split(/[;\t]/).map((x) => x.trim().replace(/^"|"$/g, ''));
  const head = lines.length ? cells(lines[0]).map((h) => h.toLowerCase()) : [];
  const hasHead = head[0] === 'datei';
  const idCol = hasHead ? Math.max(head.indexOf('id'), head.indexOf('ids')) : 1;
  if (idCol < 0) return m;
  for (const line of hasHead ? lines.slice(1) : lines) {
    const c = cells(line);
    const f = c[0], id = c[idCol]?.split(',')[0]?.trim();
    if (f && id) for (const k of fileKeys(f)) if (!m.has(k) || k.includes('/')) m.set(k, id);
  }
  return m;
}

export function matchFile(name: string, clubs: ClubRef[], byId: Map<string, ClubRef>, byNorm: Map<string, ClubRef[]>, mapping: Map<string, string>): { target: string; year?: number; how: string } {
  const base = name.split('/').pop()!;
  const mapped = fileKeys(name).map((k) => mapping.get(k)).find(Boolean);
  // Landesordner („eng/…“) grenzt die Namenssuche auf das Land ein.
  const folder = name.toLowerCase().split('/').slice(-2, -1)[0] ?? '';
  const inLand = (l: ClubRef[]) => (/^[a-z]{3}$/.test(folder) && l.some((c) => c.cc === folder) ? l.filter((c) => c.cc === folder) : l);
  let stem = base.replace(IMG, '');
  let year: number | undefined;
  const ym = stem.match(/^(.*?)[@_ -]((?:19|20|21)\d\d)$/);
  if (ym) { stem = ym[1]; year = Number(ym[2]); }
  if (mapped) return { target: byId.has(mapped) ? mapped : '', year, how: byId.has(mapped) ? 'zuordnung.csv' : `zuordnung.csv: unbekannte ID ${mapped}` };
  const id = stem.toLowerCase().replace(/^w_/, '');
  if (byId.has(id)) return { target: id, year, how: 'ID' };
  const n = norm(stem);
  const hits = inLand(byNorm.get(n) ?? []);
  if (hits.length === 1) return { target: hits[0].id, year, how: 'Name' };
  if (hits.length > 1) return { target: '', year, how: `mehrdeutig (${hits.length} Vereine)` };
  // Teiltreffer: Dateiname enthält genau einen Vereinsnamen (mind. 5 Zeichen).
  const part = inLand(clubs.filter((c) => [c.name, c.nameDe ?? ''].some((x) => { const cn = norm(x); return cn.length >= 5 && n.includes(cn); })));
  if (part.length === 1) return { target: part[0].id, year, how: 'Name (Teil)' };
  return { target: '', year, how: 'nicht erkannt' };
}

export function GraphicsSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const clubs = useMemo(() => allClubs(ds), [ds]);
  const byId = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const byNorm = useMemo(() => {
    const m = new Map<string, ClubRef[]>();
    const add = (k: string, c: ClubRef) => { if (!k) return; const l = m.get(k) ?? []; if (!l.includes(c)) l.push(c); m.set(k, l); };
    for (const c of clubs) { add(norm(c.name), c); if (c.nameDe) add(norm(c.nameDe), c); add(norm(c.id), c); add(norm(c.id.replace(/^[a-z]{3}-/, '')), c); }
    return m;
  }, [clubs]);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [overwrite, setOverwrite] = useState(true);
  const [filter, setFilter] = useState<'all' | 'ok' | 'open'>('all');
  const fileRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);
  const st = useSort();
  const nCrests = Object.keys(ds.crests ?? {}).length + Object.values(ds.crestEras ?? {}).reduce((a, l) => a + l.length, 0);

  const exportCsv = () => download('club-chronicles-vereine.csv', clubsCsv(clubs), 'text/csv;charset=utf-8');
  const exportTemplate = () => {
    const zip = zipSync({ 'LIESMICH.txt': strToU8(README), 'vereine.csv': strToU8(clubsCsv(clubs)), 'zuordnung.csv': strToU8('datei;id\r\n'), 'crests/': new Uint8Array(0) });
    download('club-chronicles-grafikpaket-vorlage.zip', zip, 'application/zip');
  };
  const exportPack = () => {
    const files: Record<string, Uint8Array> = { 'LIESMICH.txt': strToU8(README), 'vereine.csv': strToU8(clubsCsv(clubs)) };
    const put = (name: string, url: string) => {
      const m = url.match(/^data:image\/([a-z+]+);base64,(.*)$/);
      if (!m) return;
      const ext = m[1] === 'svg+xml' ? 'svg' : m[1] === 'jpeg' ? 'jpg' : m[1];
      const bin = atob(m[2]);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      files[`crests/${name}.${ext}`] = u8;
    };
    for (const [id, url] of Object.entries(ds.crests ?? {})) put(id, url);
    for (const [id, list] of Object.entries(ds.crestEras ?? {})) for (const e of list) put(`${id}@${e.from}`, e.crest);
    download(`${ds.meta.id}-wappen.zip`, zipSync(files), 'application/zip');
  };

  const read = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy('Lese Dateien …'); setMsg(null);
    const entries: { name: string; blob: Blob }[] = [];
    let mapping = new Map<string, string>();
    for (const f of [...list]) {
      const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      if (/\.zip$/i.test(f.name)) {
        const files = unzipSync(new Uint8Array(await f.arrayBuffer()));
        for (const [name, data] of Object.entries(files)) {
          if (name.startsWith('__MACOSX/') || name.endsWith('/')) continue;
          if (/(^|\/)(zuordnung|vereine)\.csv$/i.test(name)) { mapping = new Map([...mapping, ...parseMapping(new TextDecoder().decode(data))]); continue; }
          if (!IMG.test(name)) continue;
          const ext = name.split('.').pop()!.toLowerCase();
          entries.push({ name, blob: new Blob([data as BlobPart], { type: MIME[ext] ?? 'image/png' }) });
        }
      } else if (/(^|\/)(zuordnung|vereine)\.csv$/i.test(path)) mapping = new Map([...mapping, ...parseMapping(await f.text())]);
      else if (IMG.test(f.name)) entries.push({ name: path, blob: f });
    }
    const next: Row[] = entries.map((e, i) => {
      const m = matchFile(e.name, clubs, byId, byNorm, mapping);
      return { key: `${i}-${e.name}`, file: e.name, url: URL.createObjectURL(e.blob), blob: e.blob, target: m.target, year: m.year, how: m.how, use: !!m.target };
    });
    for (const r of rows) URL.revokeObjectURL(r.url);
    setRows(next);
    setBusy(null);
    setMsg(entries.length ? `${entries.length} Bilder gelesen, ${next.filter((r) => r.target).length} zugeordnet.` : 'Keine Bilder gefunden (PNG, JPG, WEBP, GIF, SVG).');
  };

  const setTarget = (r: Row, v: string) => {
    const id = v.split(' — ')[0].trim();
    setRows(rows.map((x) => (x === r ? { ...x, target: byId.has(id) ? id : '', how: byId.has(id) ? 'von Hand' : 'nicht erkannt', use: byId.has(id) } : x)));
  };
  const exists = (r: Row) => !!r.target && (r.year ? !!ds.crestEras?.[r.target]?.some((e) => e.from === r.year) : !!ds.crests?.[r.target]);

  const apply = async () => {
    const todo = rows.filter((r) => r.use && r.target && (overwrite || !exists(r)));
    if (!todo.length) return;
    setBusy(`Übernehme 0 / ${todo.length} …`);
    let done = 0;
    const failed: string[] = [];
    for (const r of todo) {
      try {
        const file = new File([r.blob], r.file.split('/').pop()!, { type: r.blob.type });
        const url = await imageToDataUrl(file);
        if (r.year) {
          ds.crestEras ??= {};
          const list = (ds.crestEras[r.target] ??= []).filter((e) => e.from !== r.year);
          list.push({ from: r.year, crest: url });
          ds.crestEras[r.target] = list.sort((a, b) => a.from - b.from);
        } else { ds.crests ??= {}; ds.crests[r.target] = url; }
        done++;
      } catch { failed.push(r.file); }
      if (done % 20 === 0) setBusy(`Übernehme ${done} / ${todo.length} …`);
    }
    onChange();
    setBusy(null);
    setRows(rows.filter((r) => !todo.includes(r) || failed.includes(r.file)));
    setMsg(`${done} Wappen übernommen${failed.length ? `, ${failed.length} Bilder nicht lesbar` : ''}.`);
  };

  const shown = st.sorted(rows.filter((r) => filter === 'all' || (filter === 'ok' ? !!r.target : !r.target)), (r, k) =>
    k === 'file' ? r.file : k === 'target' ? byId.get(r.target)?.name ?? '' : k === 'year' ? r.year ?? 0 : k === 'how' ? r.how : exists(r) ? 1 : 0);
  const nUse = rows.filter((r) => r.use && r.target && (overwrite || !exists(r))).length;

  return (
    <div className="ed-gfx-page">
      <div className="ed-box ed-gfx-pack">
        <div className="ed-box-h"><span className="ed-box-t">Wappen-Paket</span><span className="ed-box-r ed-box-l">{nCrests} Wappen · {clubs.length} Vereine</span></div>
        <div className="ed-box-b ed-gfx-b">
          <div className="ed-explain">Wappen für viele Vereine auf einmal: Benenne die Bilder nach dem <b>Vereinsnamen</b>, wie er im Spiel steht (<code>eng/liverpool-albion.png</code> – der Ordner mit dem Landeskürzel grenzt das Land ein; spätere Wappen mit Jahr: <code>eng/liverpool-albion@1999.png</code>), und importiere das Paket als ZIP, Ordner oder einzelne Bilder. Die KI-Wappen aus <code>bilder/wappen/</code> heißen schon so. Ganz sicher geht es mit der <b>Vereins-ID</b> (<code>eng-liverpool-rot.png</code> – IDs bleiben deutsch) oder mit einer <code>zuordnung.csv</code> (<code>datei;id</code>) im Paket; die <code>vereine.csv</code> der KI-Wappen gilt auch als Zuordnung. Vor dem Übernehmen siehst du jede Datei mit Vorschau und Ziel.</div>
          <div className="ed-sec">Grafikpaket importieren</div>
          <div className="ed-gfx-acts">
            <button type="button" className="b3 b3-s b3-primary" onClick={() => fileRef.current?.click()}>ZIP oder Bilder wählen</button>
            <button type="button" className="b3 b3-s" onClick={() => dirRef.current?.click()}>Ordner wählen</button>
            <button type="button" className={`chk ${overwrite ? 'on' : ''}`} aria-pressed={overwrite} data-act="gfx-overwrite" onClick={() => setOverwrite(!overwrite)}>Vorhandene Wappen ersetzen</button>
            <input ref={fileRef} type="file" multiple accept=".zip,image/*,.svg,.csv" style={{ display: 'none' }} data-act="gfx-files"
              onChange={(e) => { const f = e.target.files; read(f).finally(() => { e.target.value = ''; }); }} />
            <input ref={dirRef} type="file" multiple style={{ display: 'none' }} {...{ webkitdirectory: '', directory: '' } as Record<string, string>}
              onChange={(e) => { const f = e.target.files; read(f).finally(() => { e.target.value = ''; }); }} />
          </div>
          {(busy || msg) && <div className="ed-note">{busy ?? msg}</div>}
          <div className="ed-sec">Exportieren</div>
          <div className="ed-gfx-acts">
            <button type="button" className="b3 b3-s" data-act="gfx-csv" onClick={exportCsv}>Vereins-IDs als CSV</button>
            <button type="button" className="b3 b3-s" data-act="gfx-template" onClick={exportTemplate}>Vorlage-Paket (ZIP mit Anleitung)</button>
            <button type="button" className="b3 b3-s" data-act="gfx-pack" disabled={!nCrests} onClick={exportPack}>Wappen dieses Datensatzes als Grafikpaket</button>
          </div>
        </div>
      </div>
      <div className="ed-box ed-gfx-prev">
        <div className="ed-box-h"><span className="ed-box-t">Vorschau & Zuordnung</span>
          {rows.length > 0 && (
            <div className="ed-box-r">
              {([['all', `Alle ${rows.length}`], ['ok', `Zugeordnet ${rows.filter((r) => r.target).length}`], ['open', `Offen ${rows.filter((r) => !r.target).length}`]] as const).map(([k, l]) => (
                <button type="button" key={k} className={`ed-hbtn ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l}</button>
              ))}
            </div>
          )}
        </div>
        <div className="ed-box-b">
          {!rows.length && <div className="ed-empty">Noch kein Paket gewählt. Links ein ZIP, einen Ordner oder einzelne Bilder wählen – hier erscheint jede Datei mit Vorschau und dem erkannten Verein.</div>}
      {rows.length > 0 && <>
        <datalist id="ed-club-ids">{clubs.map((c) => <option key={c.id} value={`${c.id} — ${c.name} (${c.country})`} />)}</datalist>
        <div className="ed-tscroll">
          <table className="ed-table ed-rows ed-gfx">
            <thead><tr>
              <th style={{ width: 44 }} />
              <th style={{ width: 64 }}>Bild</th>
              <SortTh k="file" label="Datei" sort={st.sort} onSort={st.toggle} />
              <SortTh k="target" label="Verein" sort={st.sort} onSort={st.toggle} style={{ width: '30%' }} />
              <SortTh k="year" label="Ab Jahr" sort={st.sort} onSort={st.toggle} style={{ width: 90 }} />
              <SortTh k="how" label="Erkannt über" sort={st.sort} onSort={st.toggle} style={{ width: 120 }} />
              <SortTh k="exists" label="Status" sort={st.sort} onSort={st.toggle} style={{ width: 90 }} />
            </tr></thead>
            <tbody>
              {shown.map((r) => {
                const c = byId.get(r.target);
                return (
                  <tr key={r.key} className={r.target ? '' : 'ed-gfx-open'}>
                    <td><button type="button" className={`chk ${r.use ? 'on' : ''}`} aria-pressed={r.use} aria-label="übernehmen" disabled={!r.target} onClick={() => setRows(rows.map((x) => (x === r ? { ...x, use: !x.use } : x)))} /></td>
                    <td><img className="ed-gfx-img" src={r.url} alt="" /></td>
                    <td className="ed-gfx-file">{r.file}</td>
                    <td>
                      <input className="ed-in" list="ed-club-ids" key={`${r.key}-${r.target}`} defaultValue={c ? `${c.id} — ${c.name} (${c.country})` : ''}
                        placeholder="ID oder Name eingeben …" onBlur={(e) => setTarget(r, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
                    </td>
                    <td><input className="ed-in num" type="number" value={r.year ?? ''} placeholder="Start"
                      onChange={(e) => setRows(rows.map((x) => (x === r ? { ...x, year: e.target.value ? Number(e.target.value) : undefined } : x)))} /></td>
                    <td className="ed-hint">{r.how}</td>
                    <td className="ed-hint">{!r.target ? '–' : exists(r) ? (overwrite ? 'ersetzt' : 'vorhanden') : 'neu'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="ed-lfoot">
          <button type="button" className="b3 b3-s b3-primary" data-act="gfx-apply" disabled={!nUse || !!busy} onClick={apply}>{nUse} Wappen übernehmen</button>
          <button type="button" className="b3 b3-s" onClick={() => { for (const r of rows) URL.revokeObjectURL(r.url); setRows([]); setMsg(null); }}>Verwerfen</button>
        </div>
      </>}
        </div>
      </div>
    </div>
  );
}
