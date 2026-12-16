// =============================================================================
// Starspieler › Datei & Vorgeschichte: Export/Import der ganzen Liste (Community-Datenbanken)
// und Regler der erzeugten Vorgeschichte aller übrigen Spieler (Datensatz-Feld `backstory`).
// =============================================================================
import { useRef, useState } from 'react';
import type { Dataset } from '../../data/dataset/schema';
import { downloadText } from '../csv';
import { exportStars, importStars } from '../starIo';
import { FieldForm } from '../TableEditor';

type P = { ds: Dataset; onChange: () => void };

/** Export/Import der ganzen Starspieler-Liste als Datei (Community-Datenbanken). */
export function StarFileBar({ ds, onChange }: P) {
  const [photos, setPhotos] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const mode = useRef<'merge' | 'replace'>('merge');
  const doExport = () => {
    const f = exportStars(ds, photos, new Date().toISOString().slice(0, 10));
    downloadText('star-players.json', JSON.stringify(f, null, 1), 'application/json;charset=utf-8');
    setNote(`${f.legends.length} Starspieler exportiert${f.photos?.length ? `, ${f.photos.length} mit Bildern` : ''}.`);
  };
  const doImport = async (file?: File) => {
    if (!file) return;
    const r = importStars(ds, await file.text(), mode.current === 'replace');
    setNote(r.ok ? `Import: ${r.added} neu, ${r.replaced} ersetzt${r.skipped ? `, ${r.skipped} unvollständig übersprungen` : ''}${r.photos ? `, ${r.photos} mit Bildern` : ''}.` : r.error ?? 'Import fehlgeschlagen.');
    if (r.ok) onChange();
  };
  const open = (m: 'merge' | 'replace') => { mode.current = m; ref.current?.click(); };
  return (
    <div className="ed-table-bar ed-starfile" data-act="star-file">
      <b>Starspieler-Datenbank</b>
      <button className="ed-btn" data-act="star-export" onClick={doExport} title="Ganze Liste als Datei (Format club-chronicles-stars)">Exportieren</button>
      <label className="ed-check"><input type="checkbox" checked={photos} onChange={(e) => setPhotos(e.target.checked)} /> mit Spielerbildern</label>
      <button className="ed-btn" data-act="star-import" onClick={() => open('merge')} title="Gleiche ID wird ersetzt, neue Einträge angehängt">Importieren (ergänzen)</button>
      <button className="ed-btn" data-act="star-replace" onClick={() => open('replace')} title="Die ganze Liste durch die Datei ersetzen">Importieren (ersetzen)</button>
      <input ref={ref} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void doImport(f); }} />
      {note && <span className="ed-count">{note}</span>}
    </div>
  );
}

/** Regler der erzeugten Vorgeschichte aller übrigen Spieler (Datensatz-Feld `backstory`, game/backstory.ts). */
export function BackstoryBar({ ds, onChange }: P) {
  const obj = (ds.backstory ??= {}) as unknown as Record<string, unknown>;
  return (
    <details className="ed-backstory" data-act="backstory">
      <summary>Vorgeschichte der übrigen Spieler</summary>
      <div className="ed-hint">Spieler ohne eingetragene Laufbahn bekommen beim Spielstart frühere Vereine, Wechsel und Ablösen passend zu Alter, Stärke und Herkunft (Eigengewächse nicht). Leer = Standard.</div>
      <FieldForm obj={obj} onChange={onChange} cols={[
        { key: 'off', label: 'keine Vorgeschichte erzeugen', type: 'bool' },
        { key: 'moveEvery', label: 'Jahre je Station', type: 'number', optional: true, step: 0.5, hint: 'Schnitt, Standard 4 (1,5–12)' },
        { key: 'freeShare', label: 'ablösefrei vor 1995', type: 'number', optional: true, step: 0.05, hint: 'Anteil 0–1, Standard 0,25' },
        { key: 'freeShareBosman', label: 'ablösefrei ab 1995', type: 'number', optional: true, step: 0.05, hint: 'Anteil 0–1, Standard 0,4 (Bosman-Urteil)' },
      ]} />
    </details>
  );
}
