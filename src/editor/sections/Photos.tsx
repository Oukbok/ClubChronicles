import { useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import FaceThumb from '../../components/FaceThumb';
import { Dataset, PlayerPhotoSet } from '../../data/dataset/schema';
import { BUILTIN_LEGENDS } from '../../data/legends';
import { type Col, FieldForm } from '../TableEditor';
import { ClubLabel, ClubPicker } from '../ClubPicker';
import { applyCsv, downloadText, toCsv } from '../csv';
import { CardSec } from './LegendCard';
import { LegendFace, LegendFlag, legendCountry, shownNick } from './legendBits';
import type { LegendDef } from '../../data/legends';
import { useNavTarget } from '../nav';
import { PhotoGallery, PhotoRightsNote } from '../PhotoGallery';
import { PortraitEditor } from '../PortraitEditor';
import { FACE_OPTIONS } from '../../data/faceGroups';
import { FACE } from '../../data/dataset/english';

// =============================================================================
// SPIELERFOTOS (Datensatz-Feld `playerPhotos`, Wunsch Pascal): eigene Bilder zu
// Spielern und Legenden – je Eintrag ein Spielerbild (Porträt, ersetzt im Spiel
// überall das Gesicht) und beliebig viele Fotos für Zeitung und Newscenter.
// Umbau 12/2026 (Konzept „Editor: alles einfach ändern“): Liste links, Karteikarte rechts
// (Kopf mit Spielerbild, Abschnitte Zuordnung / Spielerbild / Fotos) wie Starspieler und Vereine.
// Für Tests: Zeilen `tr[data-rowid]`, Karte `.ed-photo-side`, `[data-act=photo-new|photo-delete]`.
// Spieler entstehen im Spiel – deshalb Zuordnung über Namen (+ Geburtsjahr/Verein),
// Legenden über ihre ID (Bereich Starspieler).
// =============================================================================
type P = { ds: Dataset; onChange: () => void };
export const LEGEND_IDS_LIST = 'ed-legend-ids';

/** Eintrag einer Legende holen bzw. anlegen (ein Eintrag je Legende – Porträt und Fotos zusammen). */
export function legendPhotoSet(ds: Dataset, legendId: string): PlayerPhotoSet {
  ds.playerPhotos ??= [];
  let set = ds.playerPhotos.find((x) => x.legendId === legendId);
  if (!set) { set = { id: nextPhotoId(ds.playerPhotos), legendId, photos: [] }; ds.playerPhotos.push(set); }
  return set;
}

/** Neue freie ID „foto1“, „foto2“ … */
export function nextPhotoId(list: PlayerPhotoSet[]): string {
  const used = new Set(list.map((x) => x.id));
  let n = list.length + 1;
  while (used.has(`foto${n}`)) n++;
  return `foto${n}`;
}

let memo = { q: '' };

/** Spielerbild klein in voller Kopfform (nie abgeschnitten); ohne eigenes Bild das Gesicht des Spiels bzw. ein leerer Rahmen. */
function SetFace({ set, legend, ds, size }: { set: PlayerPhotoSet; legend?: LegendDef; ds: Dataset; size: number }) {
  if (set.portrait) return <span className="fthumb ed-face-own" style={{ width: size, height: Math.round(size * 600 / 512) }} aria-hidden="true"><img src={set.portrait} alt="" /></span>;
  if (legend) return <LegendFace ds={ds} l={legend} size={size} />;
  if (set.face) return <FaceThumb p={{ id: `ed-${set.id}`, face: set.face, age: 27, fullName: set.name ?? '' } as never} size={size} />;
  return <span className="fthumb ed-face-none" style={{ width: size, height: Math.round(size * 600 / 512) }} aria-hidden="true" />;
}

const poseCount = (x: PlayerPhotoSet) => x.photos?.length ?? 0;

export function PhotosSection({ ds, onChange }: P) {
  if (!Array.isArray(ds.playerPhotos)) ds.playerPhotos = [];
  const rows = ds.playerPhotos;
  const legends = Array.isArray(ds.legendsV2) ? ds.legendsV2 : BUILTIN_LEGENDS;
  const legendOf = (id?: string) => (id ? legends.find((x) => x.id === id) : undefined);
  const target = useNavTarget();
  const [selId, setSelId] = useState<string | undefined>(() => (target?.id && rows.some((r) => r.id === target.id) ? target.id : rows[0]?.id));
  const [q, setQRaw] = useState(memo.q);
  const setQ = (v: string) => { memo = { q: v }; setQRaw(v); };
  const cur = rows.find((r) => r.id === selId) ?? rows[0];
  const title = (x: PlayerPhotoSet) => { const l = legendOf(x.legendId); return l ? shownNick(l) || `${l.firstName} ${l.lastName}` : x.legendId ? `Starspieler ${x.legendId}` : x.name || 'Ohne Namen'; };
  const ql = q.trim().toLowerCase();
  const shown = rows.filter((x) => !ql || [title(x), x.id, x.name, x.legendId, x.club].some((v) => v && v.toLowerCase().includes(ql)));

  const add = () => { const n: PlayerPhotoSet = { id: nextPhotoId(rows), name: '', photos: [] }; rows.push(n); setQ(''); setSelId(n.id); onChange(); };
  const del = (x: PlayerPhotoSet) => { const i = rows.indexOf(x); if (i < 0) return; rows.splice(i, 1); setSelId(rows[Math.min(i, rows.length - 1)]?.id); onChange(); };

  // CSV wie bisher (englische Spalten im Datensatz): Zuordnung ohne Bilder.
  const cols: Col[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Spieler (voller Name)', optional: true },
    { key: 'legendId', label: 'Legenden-ID', optional: true },
    { key: 'born', label: 'Geburtsjahr', type: 'number', optional: true },
    { key: 'club', label: 'Verein', ref: 'club', optional: true },
    { key: 'face', label: 'Ethnie', type: 'select', options: FACE_OPTIONS, optional: true, emptyLabel: 'automatisch', csv: FACE },
  ];
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const importCsv = async (f?: File) => {
    if (!f) return;
    const r = applyCsv(rows, cols, await f.text(), (): PlayerPhotoSet => ({ id: nextPhotoId(rows), photos: [] }));
    setNote(`CSV: ${r.updated} geändert, ${r.added} neu${r.bad.length ? ` – ${r.bad.join(' · ')}` : ''}`);
    onChange();
  };
  const curLegend = cur ? legendOf(cur.legendId) : undefined;
  // Vorschläge nur passend zur Eingabe und höchstens 200: alle Starspieler (zehntausende <option>) machten die Seite
  // schwer, jeder Klick zeichnete sie neu, der Speicher lief voll (Klicktest 14.12.2026: Editor stürzte ab).
  const lq = (cur?.legendId ?? '').trim().toLowerCase();
  const legendOpts = useMemo(() => {
    const out: typeof legends = [];
    for (const l of legends) {
      if (!lq || l.id.toLowerCase().includes(lq) || `${l.firstName} ${l.lastName}`.toLowerCase().includes(lq)) out.push(l);
      if (out.length >= 200) break;
    }
    return out;
  }, [legends, lq]);

  return (
    <div className="ed-rec ed-photos">
      <datalist id={LEGEND_IDS_LIST}>{legendOpts.map((l) => <option key={l.id} value={l.id}>{l.firstName} {l.lastName}</option>)}</datalist>
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Spielerbilder & Fotos</span></div>
        <div className="ed-box-b">
          <div className="ed-fbar">
            <label className="ed-fsearch"><Icon name="search" size={15} />
              <input value={q} placeholder="Name, Starspieler, Verein" data-act="photo-search" onChange={(e) => setQ(e.target.value)} /></label>
            <button type="button" className="b3 b3-s" data-act="csv-export" title="Zuordnungen als CSV (Semikolon, ohne Bilder)" onClick={() => downloadText('spielerfotos.csv', toCsv(rows, cols))}>CSV-Export</button>
            <button type="button" className="b3 b3-s" data-act="csv-import" title="CSV einlesen: bekannte IDs werden geändert, neue angehängt" onClick={() => fileRef.current?.click()}>CSV-Import</button>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void importCsv(f); }} />
          </div>
          <div className="ed-fcount"><b>{shown.length}</b> {shown.length === 1 ? 'Eintrag' : 'Einträge'}<span className="ed-hint">· je Spieler ein Spielerbild und beliebig viele Fotos</span></div>
          {note && <div className="ed-note">{note}</div>}
          <div className="ed-tscroll">
            <table className="ed-table ed-rows ed-ph-list">
              <colgroup><col className="c-face" /><col /><col className="c-ref" /><col className="c-n" /></colgroup>
              <thead><tr><th /><th>Spieler</th><th>Bezug</th><th className="num">Fotos</th></tr></thead>
              <tbody>
                {shown.map((x) => {
                  const l = legendOf(x.legendId);
                  return (
                    <tr key={x.id} data-rowid={x.id} className={x === cur ? 'sel' : ''} onClick={() => setSelId(x.id)}>
                      <td className="ed-face-td"><SetFace set={x} legend={l} ds={ds} size={30} /></td>
                      <td><span className="ed-nm-t">{title(x)}</span>{x.portrait && <span className="ed-tag">Spielerbild</span>}</td>
                      <td className="ed-dim">{l ? <span className="ed-land"><LegendFlag code={l.country} /> Starspieler</span> : x.legendId ? 'Starspieler (unbekannt)' : x.club ? <ClubLabel ds={ds} id={x.club} size={18} sub={false} /> : x.born ? `Jg. ${x.born}` : 'nach Name'}</td>
                      <td className="num">{poseCount(x)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!shown.length && <div className="ed-empty">{rows.length ? 'Kein Eintrag passt zur Suche.' : 'Noch keine eigenen Bilder. Lege einen Eintrag an oder lade Bilder direkt bei einem Starspieler hoch (Karteikarte › Bilder).'}</div>}
          </div>
          <div className="ed-lfoot">
            <button type="button" className="b3 b3-s" data-act="photo-new" onClick={add}><Icon name="plus" size={15} /> Neuer Eintrag</button>
            <span className="ed-hint">Klick auf eine Zeile öffnet die Karteikarte.</span>
          </div>
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        {!cur ? (
          <div className="ed-card2 ed-ph-empty">
            <div className="ed-cbody">
              <CardSec title="So funktioniert es">
                <div className="ed-explain">Das <b>Spielerbild</b> ersetzt im Spiel überall das Gesicht des Spielers. <b>Fotos</b> sind Pressebilder: Erwähnt eine Nachricht im Newscenter oder ein Zeitungsartikel den Spieler, erscheint sein Foto statt des üblichen Pressefotos, bei passender <b>Pose</b> (Torjubel, Verletzung, Vertrag …) zuerst.</div>
                <PhotoRightsNote />
              </CardSec>
            </div>
          </div>
        ) : (
          <div className="ed-card2 ed-photo-side" key={cur.id}>
            <div className="ed-chead">
              <SetFace set={cur} legend={curLegend} ds={ds} size={78} />
              <div className="ed-chead-t">
                <div className="ed-chead-n">{title(cur)}</div>
                <div className="ed-chead-s">
                  {curLegend ? <span className="ed-land"><LegendFlag code={curLegend.country} h={13} /> {legendCountry(curLegend.country)} · Starspieler</span> : <span>Spieler aus dem Spiel, Zuordnung über den Namen</span>}
                  {cur.born && <span>Jg. {cur.born}</span>}
                </div>
                <div className="ed-chead-c">
                  <span className={`ed-tag ${cur.portrait ? '' : 'ed-dim'}`}>{cur.portrait ? 'eigenes Spielerbild' : 'Gesicht des Spiels'}</span>
                  <span className="ed-dim">{poseCount(cur)} {poseCount(cur) === 1 ? 'Foto' : 'Fotos'}</span>
                </div>
              </div>
              <div className="ed-chead-a">
                <button type="button" className="ed-ib danger" title="Eintrag samt Bildern löschen (Rückgängig mit Strg+Z)" aria-label="Löschen" data-act="photo-delete" onClick={() => del(cur)}><Icon name="trash" size={18} /></button>
              </div>
            </div>
            <div className="ed-cbody">
              <CardSec title="Zuordnung">
                <div className="ed-explain">Spieler entstehen erst im Spiel und haben keine feste ID: trag den vollen Namen ein, wie er im Spiel steht; bei Gleichnamigen grenzt du per Geburtsjahr oder Verein ein. Für Starspieler genügt die Legenden-ID – das gilt auch, wenn er erst Jahre später im Spiel erscheint.</div>
                <FieldForm obj={cur as unknown as Record<string, unknown>} onChange={onChange} cols={[
                  { key: 'name', label: 'Spieler (voller Name)', optional: true, hint: 'genau wie im Spiel, z. B. „Klaus Berger“; leer bei Starspielern' },
                  { key: 'born', label: 'Geburtsjahr', type: 'number', optional: true, hint: 'optional, für Gleichnamige' },
                  { key: 'face', label: 'Ethnie (verdeckt)', type: 'select', options: FACE_OPTIONS, optional: true, emptyLabel: 'automatisch', hint: 'bestimmt, welche Gesichtsbilder der Spieler ohne eigenes Spielerbild bekommt' },
                ]} />
                <div className="ed-form">
                  <label className="ed-field">
                    <span className="ed-label">Starspieler (Legenden-ID)</span>
                    <input className={`ed-in ${cur.legendId && !curLegend ? 'bad' : ''}`} list={LEGEND_IDS_LIST} value={cur.legendId ?? ''} data-act="photo-legend"
                      onChange={(e) => { cur.legendId = e.target.value.trim() || undefined; onChange(); }} />
                    <span className="ed-hint">{cur.legendId ? (curLegend ? `${curLegend.firstName} ${curLegend.lastName}` : 'unbekannte Legenden-ID') : 'hat Vorrang vor dem Namen'}</span>
                  </label>
                  <div className="ed-field">
                    <span className="ed-label">Verein (aktuell)</span>
                    <ClubPicker ds={ds} value={cur.club} act="photo-club" empty="Kein Verein – nur über den Namen" onPick={(id) => { if (id) cur.club = id; else delete cur.club; onChange(); }} />
                    <span className="ed-hint">optional: gilt nur, solange er dort spielt</span>
                  </div>
                </div>
              </CardSec>
              <CardSec title="Spielerbild (Porträt)">
                <PhotoRightsNote />
                <PortraitEditor set={cur} ensure={() => cur} onChange={onChange} />
              </CardSec>
              <CardSec title="Fotos für Zeitung und Newscenter">
                <div className="ed-explain">„Allgemein“ passt zu jeder Nachricht, eine Pose nur zum passenden Anlass – zuerst die passende Pose, sonst ein allgemeines Foto, sonst das übliche Pressefoto.</div>
                <PhotoGallery set={cur} ensure={() => cur} onChange={onChange} />
              </CardSec>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
