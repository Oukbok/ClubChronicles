import { useMemo, useState } from 'react';
import { Dataset } from '../../data/dataset/schema';
import { builtinDataset } from '../../data/dataset/builtin';
import { diffDataset, shortValue, type Change } from '../diff';
import { pathLabel, targetFor } from '../search';
import { Sec, SECTIONS, secLabel, useGoto, useNavTarget, type Target } from '../nav';
import { mirrorStart } from '../clubMirror';

// =============================================================================
// ÄNDERUNGEN (Wahl Pascal 13.12.2026, Mockup runde3/runde2 Editor 02 „Baum und Vergleich“):
// skaliert auf Tausende Änderungen (ganze Ligen mit Fotos, Namen, Werten). Links der Baum
// „Wo wurde geändert?“ (Bereich › Land › Liga › Verein › Eintrag, je mit Zahl der Felder),
// rechts der gewählte Knoten: Kopf mit Zahlen und Knöpfen, darunter der Vergleich
// Feld / Original / Dein Datensatz. Gespiegelte Startvereine (1. Liga ↔ Weltdaten, clubMirror.ts)
// zählen nur einmal. CSS: styles/changes.css
// =============================================================================
const KIND: Record<Change['kind'], string> = { changed: 'geändert', added: 'neu', removed: 'entfernt' };
const ROWS = 300;

interface Row { c: Change; sec: Sec; target: Target; parts: string[] }
interface Node { key: string; label: string; depth: number; kids: Map<string, Node>; rows: Row[]; n: number; parent?: Node }

const newNode = (key: string, label: string, depth: number, parent?: Node): Node => ({ key, label, depth, kids: new Map(), rows: [], n: 0, parent });
const allRows = (n: Node): Row[] => [...n.rows, ...[...n.kids.values()].flatMap(allRows)];

/** Baum: Bereich › Teile des Pfads ohne das letzte (= Feld). */
function buildTree(rows: Row[]): Node {
  const root = newNode('', '', -1);
  for (const r of rows) {
    let cur = root.kids.get(r.sec) ?? (root.kids.set(r.sec, newNode(r.sec, secLabel(r.sec), 0, root)), root.kids.get(r.sec)!);
    cur.n++;
    if (r.parts.length > 1 && r.parts[0] === cur.label) r.parts = r.parts.slice(1); // „Wettbewerbe › Wettbewerbe“ nicht doppelt
    const groups = r.parts.length > 1 ? r.parts.slice(0, -1) : [];
    for (const p of groups) {
      const k = `${cur.key}›${p}`;
      cur = cur.kids.get(k) ?? (cur.kids.set(k, newNode(k, p, cur.depth + 1, cur)), cur.kids.get(k)!);
      cur.n++;
    }
    cur.rows.push(r);
  }
  // Ketten mit nur einem Kind und ohne eigene Zeilen zusammenfassen (z. B. „Weltdaten › Deutschland“).
  const squash = (n: Node) => {
    for (const k of [...n.kids.values()]) {
      squash(k);
      if (k.depth > 0 && !k.rows.length && k.kids.size === 1) {
        const only = [...k.kids.values()][0];
        only.label = `${k.label} › ${only.label}`;
        only.parent = n;
        n.kids.set(k.key, only);
      }
    }
  };
  squash(root);
  const depth = (n: Node, d: number) => { n.depth = d; for (const k of n.kids.values()) depth(k, d + 1); };
  for (const k of root.kids.values()) depth(k, 0);
  return root;
}

export function ChangesSection({ ds, onChange }: { ds: Dataset; onChange: () => void }) {
  const std = useMemo(() => builtinDataset(), []);
  const [ver, setVer] = useState(0);
  const t = useNavTarget();
  const goto = useGoto();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { changes, more } = useMemo(() => diffDataset(std, ds), [std, ds, ver]);
  const rows = useMemo(() => {
    const out: Row[] = changes.map((c) => {
      const tg = targetFor(ds, c.path, typeof c.after === 'string' ? c.after : undefined);
      const parts = pathLabel(ds, c.path).split(' › ').map((p) => p.trim() || '(ohne Namen)');
      return { c, sec: tg.sec, target: tg.target, parts };
    });
    // Startvereine stehen in „Vereine“ und in den Weltdaten: Spiegel in den Weltdaten nicht doppelt zeigen.
    const own = new Set(out.filter((r) => r.c.path[0] === 'clubs').map((r) => `${r.target.id}|${String(r.c.path[r.c.path.length - 1])}|${JSON.stringify(r.c.after)}`));
    return out.filter((r) => !(r.c.path[0] === 'worldData' && own.has(`${r.target.id}|${String(r.c.path[r.c.path.length - 1])}|${JSON.stringify(r.c.after)}`)));
  }, [changes, ds]);
  const tree = useMemo(() => buildTree(rows), [rows]);
  const initSec = SECTIONS.some((x) => x.key === t?.tab) ? (t!.tab as Sec) : null;
  const [sel, setSel] = useState<string>(() => initSec ?? '');
  const [open, setOpen] = useState<Set<string>>(() => new Set(initSec ? [initSec] : []));

  // Gewählter Knoten (fehlt er nach dem Zurücksetzen: erster Bereich).
  const find = (n: Node, k: string): Node | null => { if (n.key === k) return n; for (const x of n.kids.values()) { const f = find(x, k); if (f) return f; } return null; };
  const first = [...tree.kids.values()][0];
  const node = (sel && find(tree, sel)) || first || null;
  const nodeRows = node ? allRows(node) : [];
  const group = node?.parent && node.parent.depth >= 0 ? node.parent : null;

  const revert = (cs: Change[]) => { for (const c of [...cs].reverse()) c.revert(); mirrorStart(ds); setVer((v) => v + 1); onChange(); };
  const toggle = (k: string) => setOpen((s) => { const x = new Set(s); if (x.has(k)) x.delete(k); else x.add(k); return x; });
  const inSel = (n: Node) => { for (let x: Node | null | undefined = node; x; x = x.parent) if (x === n) return true; return false; };

  const renderNode = (n: Node): JSX.Element[] => {
    const isOpen = open.has(n.key) || (inSel(n) && n !== node);
    const has = n.kids.size > 0;
    const out = [
      <button key={n.key} type="button" className={`ed-tree-row ${node === n ? 'sel' : ''} ${n.depth === 0 && inSel(n) ? 'on' : ''}`}
        style={{ paddingLeft: 12 + n.depth * 20 }} data-chg={n.depth === 0 ? n.key : undefined}
        onClick={() => { setSel(n.key); if (has) toggle(n.key); }}>
        <span className="ed-tree-arrow">{has ? (isOpen ? '▾' : '▸') : ''}</span>
        <span className={`ed-tree-l ${n.depth === 0 ? 'top' : ''}`}>{n.label}</span>
        <b>{n.n.toLocaleString('de-DE')}</b>
      </button>,
    ];
    if (isOpen) for (const k of n.kids.values()) out.push(...renderNode(k));
    return out;
  };

  // Feldname relativ zum gewählten Knoten.
  const rel = (r: Row) => r.parts.slice(Math.min(node ? depthParts(node) : 0, r.parts.length - 1)).join(' › ');
  const depthParts = (n: Node): number => (n.depth <= 0 ? 0 : n.label.split(' › ').length + (n.parent ? depthParts(n.parent) : 0));

  return (
    <div className="ed-section ed-chg">
      <div className="ed-box ed-chg-tree">
        <div className="ed-box-h"><span className="ed-box-t">Wo wurde geändert?</span><span className="ed-box-r">{rows.length.toLocaleString('de-DE')}{more ? '+' : ''} Felder</span></div>
        <div className="ed-box-b">
          {rows.length ? [...tree.kids.values()].flatMap(renderNode)
            : <div className="ed-ok">Keine Änderungen – die Arbeitskopie entspricht dem Standard.</div>}
        </div>
      </div>
      <div className="ed-chg-main">
        {node && <div className="ed-box ed-chg-head">
          <div className="ed-box-h"><span className="ed-box-t">{node.label}</span><span className="ed-box-r">{node.parent && node.parent.depth >= 0 ? pathOf(node.parent) : 'Bereich'}</span></div>
          <div className="ed-box-b ed-chg-figs">
            <div><span>Geänderte Felder</span><b>{node.n.toLocaleString('de-DE')}</b></div>
            {group && <div><span>Gruppe</span><b>{group.label.split(' › ').pop()}</b><small>{group.n.toLocaleString('de-DE')} Felder</small></div>}
            <div className="ed-chg-btns">
              {nodeRows.some((r) => r.c.kind !== 'removed') && <button className="ed-btn" data-act="chg-open" onClick={() => { const r = nodeRows.find((x) => x.c.kind !== 'removed')!; goto(r.sec, r.target); }}>Im Editor öffnen</button>}
              <button className="ed-btn" data-act="chg-revert-node" onClick={() => revert(nodeRows.map((r) => r.c))}>{node.depth === 0 ? `Ganzen Bereich zurücksetzen` : 'Eintrag zurücksetzen'}</button>
              {group && <button className="ed-btn" data-act="chg-revert-group" onClick={() => revert(allRows(group).map((r) => r.c))}>Ganze Gruppe zurücksetzen</button>}
            </div>
          </div>
        </div>}
        <div className="ed-box ed-chg-cmp">
          <div className="ed-box-h"><span className="ed-box-t">Vergleich</span><span className="ed-box-r">Original / dein Datensatz</span></div>
          <div className="ed-box-b">
            {nodeRows.length > 0 && <table className="ed-table ed-changes">
              <thead><tr><th>Feld</th><th>Original</th><th>Dein Datensatz</th><th style={{ width: 130 }} /></tr></thead>
              <tbody>
                {nodeRows.slice(0, ROWS).map((r, i) => (
                  <tr key={i} className={`chg-${r.c.kind}`}>
                    <td className="ed-chg-path">{rel(r)}{r.c.kind !== 'changed' && <span className={`ed-badge chg-${r.c.kind}`}>{KIND[r.c.kind]}</span>}</td>
                    <td className="ed-chg-old">{r.c.kind === 'added' ? '–' : shortValue(r.c.before)}</td>
                    <td className="ed-chg-new">{r.c.kind === 'removed' ? '–' : shortValue(r.c.after)}</td>
                    <td className="ed-chg-act"><button className="ed-btn" data-act="chg-revert" title="Standardwert zurückholen (Strg+Z macht es rückgängig)" onClick={() => revert([r.c])}>Zurücksetzen</button></td>
                  </tr>
                ))}
              </tbody>
            </table>}
            {nodeRows.length > ROWS && <div className="ed-hint mt8">Die ersten {ROWS} von {nodeRows.length.toLocaleString('de-DE')} Feldern – wähle links eine kleinere Gruppe.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function pathOf(n: Node): string {
  const out: string[] = [];
  for (let x: Node | undefined = n; x && x.depth >= 0; x = x.parent) out.unshift(x.label);
  return out.join(' › ');
}
