// Heap-Schnappschuss auswerten (Runde 3, 12/2026): behaltene Größe (retained size) über den Dominatorbaum,
// größte Teilbäume mit Pfad (Kantennamen), dazu Eigengröße je Konstruktor. Liest auch Schnappschüsse über
// 512 MB (eigener Zerleger, kein JSON.parse des Ganzen).
//   node --max-old-space-size=8000 tests/heapsnap-report.mjs datei.heapsnapshot [top=60] [mindestMB=1]
//   Schnappschüsse: tests/perf-browser.mjs HEAPSNAP=pfad (Browser), tests/save-bench.ts HEAPSNAP=pfad (Node).
import { readFileSync } from 'node:fs';

const [file, topArg, minArg] = process.argv.slice(2);
const TOP = Number(topArg ?? 60); const MIN = Number(minArg ?? 1) * 1048576;
const buf = readFileSync(file);

function findKey(key, from = 0) { const i = buf.indexOf(`"${key}":`, from); if (i < 0) throw new Error(`Schlüssel ${key} fehlt`); return i + key.length + 3; }
/** Zahlenfeld ab `start` (bei '[') in ein Uint32Array/Float64Array lesen. */
function readNums(start) {
  let i = buf.indexOf(0x5b, start) + 1; // [
  const out = []; let cur = 0; let inNum = false;
  for (; i < buf.length; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) { cur = cur * 10 + (c - 48); inNum = true; }
    else { if (inNum) { out.push(cur); cur = 0; inNum = false; } if (c === 0x5d) break; }
  }
  return Float64Array.from(out);
}
/** Feld von Zeichenketten: Stück für Stück mit JSON.parse. */
function readStrings(start) {
  let i = buf.indexOf(0x5b, start) + 1; const out = [];
  while (i < buf.length) {
    while (buf[i] === 0x2c || buf[i] === 0x0a || buf[i] === 0x0d || buf[i] === 0x20) i++;
    if (buf[i] === 0x5d) break;
    // String von i bis zum schließenden, nicht maskierten Anführungszeichen
    let j = i + 1; while (true) { if (buf[j] === 0x5c) { j += 2; continue; } if (buf[j] === 0x22) break; j++; }
    const len = j - i - 1;
    out.push(len > 2000 ? buf.toString('utf8', i + 1, i + 200) + '…' : JSON.parse(buf.toString('utf8', i, j + 1)));
    i = j + 1;
  }
  return out;
}
const metaStart = findKey('snapshot');
const metaEnd = buf.indexOf('"nodes":', metaStart);
const meta = JSON.parse(buf.toString('utf8', metaStart, buf.lastIndexOf('}', metaEnd) + 1)).meta;
const nodes = readNums(findKey('nodes'));
const edges = readNums(findKey('edges'));
const strings = readStrings(findKey('strings'));
const NF = meta.node_fields.length, EF = meta.edge_fields.length;
const nT = meta.node_fields.indexOf('type'), nN = meta.node_fields.indexOf('name'), nS = meta.node_fields.indexOf('self_size'), nE = meta.node_fields.indexOf('edge_count');
const eT = meta.edge_fields.indexOf('type'), eN = meta.edge_fields.indexOf('name_or_index'), eTo = meta.edge_fields.indexOf('to_node');
const nodeTypes = meta.node_types[0], edgeTypes = meta.edge_types[0];
const N = nodes.length / NF;
const firstEdge = new Uint32Array(N + 1);
for (let n = 0, e = 0; n < N; n++) { firstEdge[n] = e; e += nodes[n * NF + nE] * EF; } firstEdge[N] = edges.length;
const weakT = edgeTypes.indexOf('weak'), shortcutT = edgeTypes.indexOf('shortcut');
const isStrong = (e) => { const t = edges[e + eT]; return t !== weakT && t !== shortcutT; };
const selfSize = (n) => nodes[n * NF + nS];
const typeOf = (n) => nodeTypes[nodes[n * NF + nT]];
const nameOf = (n) => strings[nodes[n * NF + nN]] ?? '';
let total = 0; for (let n = 0; n < N; n++) total += selfSize(n);
console.log(`Knoten ${N}, Kanten ${edges.length / EF}, gesamt ${(total / 1048576).toFixed(1)} MB`);

// --- Dominatoren (Cooper/Harvey/Kennedy, iterativ über Postorder) ---------------------------
const post = new Int32Array(N).fill(-1); const order = new Uint32Array(N); let cnt = 0;
{ const stack = new Uint32Array(N); const it = new Uint32Array(N); let sp = 0; stack[sp++] = 0; it[0] = firstEdge[0]; post[0] = -2;
  while (sp) { const n = stack[sp - 1]; let pushed = false;
    for (let e = it[n]; e < firstEdge[n + 1]; e += EF) { it[n] = e + EF; if (!isStrong(e)) continue; const to = edges[e + eTo] / NF; if (post[to] !== -1) continue; post[to] = -2; it[to] = firstEdge[to]; stack[sp++] = to; pushed = true; break; }
    if (!pushed) { sp--; post[n] = cnt; order[cnt++] = n; } } }
// Vorgänger (nur erreichbare, starke Kanten)
const predCount = new Uint32Array(N + 1);
for (let n = 0; n < N; n++) if (post[n] >= 0) for (let e = firstEdge[n]; e < firstEdge[n + 1]; e += EF) if (isStrong(e)) { const to = edges[e + eTo] / NF; if (post[to] >= 0) predCount[to + 1]++; }
for (let i = 0; i < N; i++) predCount[i + 1] += predCount[i];
const preds = new Uint32Array(predCount[N]); const fill = predCount.slice(0, N);
for (let n = 0; n < N; n++) if (post[n] >= 0) for (let e = firstEdge[n]; e < firstEdge[n + 1]; e += EF) if (isStrong(e)) { const to = edges[e + eTo] / NF; if (post[to] >= 0) preds[fill[to]++] = n; }
const idom = new Int32Array(N).fill(-1); idom[0] = 0;
const intersect = (a, b) => { while (a !== b) { while (post[a] < post[b]) a = idom[a]; while (post[b] < post[a]) b = idom[b]; } return a; };
for (let changed = true, round = 0; changed; round++) { changed = false;
  for (let k = cnt - 2; k >= 0; k--) { const n = order[k]; let nd = -1;
    for (let p = predCount[n]; p < predCount[n + 1]; p++) { const q = preds[p]; if (idom[q] === -1) continue; nd = nd === -1 ? q : intersect(q, nd); }
    if (nd !== -1 && idom[n] !== nd) { idom[n] = nd; changed = true; } } }
const retained = new Float64Array(N);
for (let k = 0; k < cnt; k++) { const n = order[k]; retained[n] += selfSize(n); if (n !== 0 && idom[n] >= 0) retained[idom[n]] += retained[n]; }
console.log(`erreichbar ${(retained[0] / 1048576).toFixed(1)} MB`);

// Kantenname vom Dominator (falls direkte Kante), sonst von irgendeinem Vorgänger
function edgeLabel(n) {
  const d = idom[n]; let fallback = '';
  for (let p = predCount[n]; p < predCount[n + 1]; p++) { const q = preds[p];
    for (let e = firstEdge[q]; e < firstEdge[q + 1]; e += EF) if (edges[e + eTo] / NF === n) {
      const t = edgeTypes[edges[e + eT]]; const nm = t === 'element' || t === 'hidden' ? `[${edges[e + eN]}]` : strings[edges[e + eN]];
      if (q === d) return nm; if (!fallback) fallback = nm; } }
  return fallback + '*';
}
const label = (n) => { const t = typeOf(n); const nm = nameOf(n); return t === 'object' || t === 'closure' ? nm.slice(0, 50) : `(${t}${t === 'string' || t === 'concatenated string' || t === 'sliced string' ? ' ' + JSON.stringify(nm.slice(0, 30)) : nm ? ' ' + nm.slice(0, 30) : ''})`; };
const pathOf = (n) => { const parts = []; let x = n; for (let i = 0; i < 14 && x !== 0; i++) { parts.unshift(edgeLabel(x)); x = idom[x]; } return parts.join('.'); };

// Größte Knoten, deren Kinder einzeln nicht mehr ≥ MIN sind bzw. die selbst ≥ 25 % ihres Dominators haben
const children = new Map();
for (let n = 1; n < N; n++) if (idom[n] >= 0 && post[n] >= 0) { const d = idom[n]; let l = children.get(d); if (!l) children.set(d, l = []); l.push(n); }
const out = [];
function visit(n, depth) {
  const kids = (children.get(n) ?? []).filter((k) => retained[k] >= MIN).sort((a, b) => retained[b] - retained[a]);
  const big = kids.filter((k) => retained[k] >= retained[n] * 0.08);
  if (depth > 0 && (big.length === 0 || depth > 40)) { out.push(n); return; }
  for (const k of kids) visit(k, depth + 1);
}
visit(0, 0);
out.sort((a, b) => retained[b] - retained[a]);
console.log(`\n--- größte Teilbäume (≥ ${(MIN / 1048576).toFixed(1)} MB), Pfad über Dominatoren`);
for (const n of out.slice(0, TOP)) console.log(`${(retained[n] / 1048576).toFixed(1).padStart(7)} MB  ${label(n).padEnd(26)} ${pathOf(n)}`);

const agg = new Map();
for (let n = 0; n < N; n++) { if (post[n] < 0) continue; const t = typeOf(n); const k = t === 'object' || t === 'closure' ? nameOf(n) : `(${t})`; const a = agg.get(k) ?? [0, 0]; a[0] += selfSize(n); a[1]++; agg.set(k, a); }
console.log('\n--- Eigengröße je Konstruktor');
for (const [k, [s, c]] of [...agg].sort((a, b) => b[1][0] - a[1][0]).slice(0, 25)) console.log(`${(s / 1048576).toFixed(1).padStart(7)} MB ${String(c).padStart(9)}  ${k.slice(0, 60)}`);

// Baum der Dominatoren bis Tiefe TREE (Standard 0 = aus), nur Teilbäume ≥ mindestMB
const TREE = Number(process.env.TREE ?? 0);
if (TREE) {
  console.log(`\n--- Baum (Tiefe ${TREE})`);
  const show = (n, depth) => {
    const kids = (children.get(n) ?? []).filter((k) => retained[k] >= MIN).sort((a, b) => retained[b] - retained[a]);
    for (const k of kids.slice(0, 25)) { console.log(`${'  '.repeat(depth)}${(retained[k] / 1048576).toFixed(1).padStart(7)} MB  ${edgeLabel(k)}  ${label(k)}`); if (depth + 1 < TREE) show(k, depth + 1); }
  };
  show(0, 0);
}

// Zeichenketten: gleiche Inhalte mehrfach (DUPES=1)
if (process.env.DUPES) {
  const byText = new Map(); let strTotal = 0;
  const strT = new Set(['string', 'concatenated string', 'sliced string']);
  for (let n = 0; n < N; n++) { if (post[n] < 0 || !strT.has(typeOf(n))) continue; const s = selfSize(n); strTotal += s; const k = nameOf(n); const a = byText.get(k); if (a) { a[0]++; a[1] += s; } else byText.set(k, [1, s]); }
  let waste = 0; for (const [, [c, s]] of byText) if (c > 1) waste += s - s / c;
  console.log(`\n--- Zeichenketten ${(strTotal / 1048576).toFixed(1)} MB, doppelt (vermeidbar) ${(waste / 1048576).toFixed(1)} MB`);
  for (const [k, [c, s]] of [...byText].filter(([, [c]]) => c > 1).sort((a, b) => (b[1][1] - b[1][1] / b[1][0]) - (a[1][1] - a[1][1] / a[1][0])).slice(0, 40)) console.log(`${((s - s / c) / 1048576).toFixed(2).padStart(7)} MB ×${String(c).padStart(7)}  ${JSON.stringify(k.slice(0, 60))}`);
  const lenB = new Map(); for (const [k, [c, s]] of byText) { const b = k.length < 8 ? '<8' : k.length < 32 ? '<32' : k.length < 128 ? '<128' : k.length < 1024 ? '<1K' : '≥1K'; lenB.set(b, (lenB.get(b) ?? 0) + s); }
  console.log('nach Länge MB', Object.fromEntries([...lenB].map(([k, v]) => [k, +(v / 1048576).toFixed(1)])));
}
