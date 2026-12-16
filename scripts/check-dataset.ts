// Checks a dataset file exactly like the editor's "Prüfen" button (plus the import check).
// For people and AI agents who build datasets outside the editor (docs/dataset-guide/).
//   node scripts/run-ts.mjs scripts/check-dataset.ts <file.chronicle|file.fm1975|file.json|file.gz>
// Exit code 1 when there are errors; warnings alone pass.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Dataset } from '../src/data/dataset/schema';
import { validateDataset } from '../src/data/dataset/schema';
import { fromFileForm } from '../src/data/dataset/english';
import { checkDataset } from '../src/editor/validate';

const file = process.argv[2];
if (!file) { console.log('Usage: node scripts/run-ts.mjs scripts/check-dataset.ts <file>'); process.exit(2); }
let buf = readFileSync(file);
if (buf[0] === 0x1f && buf[1] === 0x8b) buf = gunzipSync(buf);
let data: unknown;
try { data = JSON.parse(buf.toString('utf8').replace(/^﻿/, '')); } catch (e) { console.log(`Not valid JSON: ${(e as Error).message}`); process.exit(1); }

fromFileForm(data); // English file (version 2) → internal form; old German files stay as they are
const base = validateDataset(data);
for (const m of base) console.log(`ERROR   [Import] ${m}`);
if (base.length) { console.log(`\n${base.length} import error(s) – the game would refuse this file.`); process.exit(1); }
const issues = checkDataset(data as Dataset);
for (const i of issues) console.log(`${i.level === 'error' ? 'ERROR  ' : 'warning'} [${i.area}] ${i.text}${i.year ? ` (${i.year})` : ''}`);
const nErr = issues.filter((i) => i.level === 'error').length;
console.log(`\n${nErr} error(s), ${issues.length - nErr} warning(s).`);
process.exit(nErr ? 1 : 0);
