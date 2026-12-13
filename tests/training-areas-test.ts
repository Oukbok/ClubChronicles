// Wirkung der Trainingsbausteine (Wunsch Pascal 13.12.2026): „Wirkt auf“, die Wochenwirkung und
// die Tabelle im Wiki (Artikel „Trainingsplan“) zeigen dieselbe Rechnung wie das Training selbst.
//   npm run test:trainingareas
import { TRAINING_BLOCKS } from '../src/engine/weeklyTraining';
import { blockAreas, blockAreaWeights, weekEffect, EFFECT_GROUPS } from '../src/engine/trainingPlan';
import { dayReiz } from '../src/engine/attrTraining';
import { WIKI_ARTICLES } from '../src/data/wiki';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log('FEHLER', msg); } };

// 1) Wiki-Tabelle = blockAreas
const body = WIKI_ARTICLES.find((a) => a.id === 'training-planner')?.body ?? '';
for (const b of TRAINING_BLOCKS) {
  const want = blockAreas(b).map((a) => a.label).join(' + ') || '–';
  check(body.includes(`| ${b.name} | ${want} |`), `Wiki-Zeile fehlt/veraltet: ${b.name} → ${want}`);
}

// 2) Jeder Wert eines Bausteins zählt in einem Bereich, und der Reiz der Rechnung = Summe der Bereiche.
const known = new Set(EFFECT_GROUPS.flatMap((g) => g.attrs));
for (const b of TRAINING_BLOCKS) {
  for (const k of Object.keys(b.attributes)) check(known.has(k as never), `${b.name}: ${k} gehört zu keinem Bereich`);
  const day = { slot1: b.id, slot2: null, extra: null };
  const reiz = Object.values(dayReiz(day)).reduce((s, v) => s + (v ?? 0), 0);
  const fx = weekEffect([day], [{} as never]);
  const shown = Object.values(fx.groups).reduce((s, v) => s + v, 0);
  const fitness = (b.attributes.fitness ?? 0) * ({ low: 0.7, medium: 1, high: 1.3 }[b.intensity]);
  check(Math.abs(shown - fitness - reiz) < 1e-6, `${b.name}: Anzeige ${shown.toFixed(3)} ≠ Reiz ${reiz.toFixed(3)} (+ Fitness ${fitness})`);
}

// 3) Kopfball wirkt vorn und hinten, Defensive kommt aus mehreren Bausteinen.
const kopf = TRAINING_BLOCKS.find((b) => b.id === 'kopfball')!;
check(blockAreas(kopf).map((a) => a.key).join() === 'abschluss,defensive', `Kopfballtraining wirkt auf ${blockAreas(kopf).map((a) => a.label).join(' + ')}`);
const def = TRAINING_BLOCKS.filter((b) => (blockAreaWeights(b).defensive ?? 0) >= 0.5).map((b) => b.name);
check(def.length >= 5, `nur ${def.length} Bausteine stärken die Defensive spürbar`);

console.log(fails ? `${fails} Fehler` : `OK – ${TRAINING_BLOCKS.length} Bausteine, Defensive aus: ${def.join(', ')}`);
process.exit(fails ? 1 : 0);
