// =============================================================================
// Prüfung aller Einflüsse auf das Ligaansehen im Langlauf (Wunsch Pascal 14.12.2026: „Liste alle Faktoren
// auf, die Einfluss auf das Ansehen haben, und prüfe, ob sie richtig funktionieren im nächsten 50-Jahre-Test“).
// Läuft in tests/sim.ts automatisch, sobald der Spielstand „Entwicklung der Ligen“ hat (REALISM=… oder
// LEAGUEREP=…), also auch in scripts/make-test-saves.mjs. Liste der Einflüsse: docs/research/league-rep-factors.md.
// Bericht am Ende: je Einfluss OK / AUFFÄLLIG mit Zahlen, zusätzlich test-output/league-rep-check.md.
// =============================================================================
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Game } from '../src/game/state';
import { homeCountryKey } from '../src/game/state';
import { coefSum, countryLevel } from '../src/engine/world';
import { repTargetAt } from '../src/data/leagueReputation';
import { dominanceBonus, HOME_TITLE_KEY } from '../src/engine/leagueRepTitles';
import { STD_MAX_STEP, STRUCT_PULL } from '../src/engine/leagueRep';
import { seasonStartYear } from '../src/data/timeline';
import { homeLeagueRep } from '../src/game/leagueRepGame';
import { leaguePower, leagueProgram } from '../src/game/worldInvestors';
import { leagueRepRows } from '../src/game/leagueRepTable';
import { leagueRepInfo2 } from '../src/game/leagueRepInfo';

interface CRow { y: number; key: string; rep: number; prev: number | null; target: number; start: number; why: number[] | null; coefRank: number; repRank: number; level: number; prevLevel: number | null; titles: number }
const rows: CRow[] = [];
const prevRep: Record<string, number> = {};
const prevLevel: Record<string, number> = {};
const home: { y: number; rep: number; curve: number; dom: number }[] = [];
const ovs: { y: number; key: string; prog: number; power: number }[] = [];
const tierFails: string[] = [];
const statusSeen: Record<string, string> = {};
const powerOut: string[] = [];
const displayFails: string[] = [];
let tierChecks = 0;

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Nach startNextSeason aufrufen (nur mit „Entwicklung der Ligen“). */
export function repCheckTrack(g: Game): void {
  const w = g.world;
  if (!w || !g.leagueRepMode) return;
  const y = seasonStartYear(g.season);
  const homeKey = homeCountryKey(g);
  const act = Object.values(w.countries).filter((c) => c.active && c.rep != null && !c.ovs);
  const coefList = [...act.map((c) => ({ k: c.name, v: coefSum(c.coef), r: c.rep! })), { k: '__home', v: coefSum(w.germanCoef), r: homeLeagueRep(g, y) }]
    .sort((a, b) => b.v - a.v || b.r - a.r);
  const repList = [...coefList].sort((a, b) => b.r - a.r);
  const titlesOf = (k: string) => (w.repTitles ?? []).reduce((a, t) => a + (t.s[k] ?? 0), 0);
  for (const c of act) {
    const last = c.repWhy?.[c.repWhy.length - 1];
    const level = countryLevel(c, y);
    rows.push({
      y, key: c.name, rep: c.rep!, prev: prevRep[c.name] ?? null, target: repTargetAt(c.name, y), start: c.repStart ?? c.rep!,
      why: last && last[0] === y ? last.slice(1) : null,
      coefRank: coefList.findIndex((x) => x.k === c.name) + 1, repRank: repList.findIndex((x) => x.k === c.name) + 1,
      level, prevLevel: prevLevel[c.name] ?? null, titles: titlesOf(c.name),
    });
    prevRep[c.name] = c.rep!;
    prevLevel[c.name] = level;
  }
  home.push({ y, rep: homeLeagueRep(g, y), curve: repTargetAt(homeKey, y), dom: dominanceBonus(w, HOME_TITLE_KEY) });
  for (const c of Object.values(w.countries).filter((x) => x.active && x.ovs)) ovs.push({ y, key: c.name, prog: leagueProgram(g, c.name, y).rep, power: leaguePower(g, c.name, y) });
  for (const c of Object.values(w.countries).filter((x) => x.active)) {
    const p = leaguePower(g, c.name, y);
    if (!(p >= 0.05 && p <= 4)) powerOut.push(`${c.name} ${y}: ${p.toFixed(2)}`);
  }
  // Untere Ligen und Anzeige: alle fünf Jahre (teuer)
  if (y % 5 === 0) {
    const lr = leagueRepRows(g);
    const byC = new Map<string, number[]>();
    for (const x of lr) { const a = byC.get(x.country) ?? []; a[x.tier] = x.rep; byC.set(x.country, a); statusSeen[`${x.country}#${x.tier}@${y}`] = x.status; }
    for (const [k, a] of byC) a.forEach((v, t) => { tierChecks++; if (t > 1 && !(v < a[t - 1])) tierFails.push(`${k} ${y}: Ebene ${t} (${v}) nicht unter Ebene ${t - 1} (${a[t - 1]})`); });
    for (const x of lr.filter((r) => r.tier === 1 && !r.home && !r.overseas).slice(0, 8)) {
      const c = w.countries[x.country];
      const h = c?.repHist ?? [];
      if (!c?.repWhy || h.length < 6) continue;
      const info = leagueRepInfo2(g, x);
      const sum = info.drivers.reduce((a, d) => a + d.total, 0);
      const real = h[h.length - 1] - h[h.length - 6];
      if (Math.abs(sum - real) > 0.8) displayFails.push(`${x.country} ${y}: Anzeige ${sum.toFixed(1)} statt ${real.toFixed(1)}`);
    }
  }
}

const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
function corr(a: number[], b: number[]): number {
  const ma = mean(a), mb = mean(b);
  let n = 0, da = 0, db = 0;
  a.forEach((x, i) => { n += (x - ma) * (b[i] - mb); da += (x - ma) ** 2; db += (b[i] - mb) ** 2; });
  return da && db ? n / Math.sqrt(da * db) : 0;
}

/** Am Ende des Laufs: Bericht je Einfluss. */
export function repCheckReport(g: Game): void {
  if (!g.leagueRepMode || !rows.length) return;
  const mode = g.leagueRepMode;
  const out: string[] = [];
  let bad = 0;
  const line = (ok: boolean, name: string, text: string) => { if (!ok) bad++; out.push(`- ${ok ? 'OK' : '**AUFFÄLLIG**'} ${name}: ${text}`); };
  const W = rows.filter((r) => r.why);
  const top = W.filter((r) => r.target >= 60); // Länder, deren Ligen zählen
  const years = [...new Set(rows.map((r) => r.y))];
  out.push(`# Prüfung Ligaansehen – ${years[0]}–${years[years.length - 1]} (${years.length} Saisons), Modus ${mode}`, '');
  out.push(`Erzeugt von tests/simLeagueRepCheck.ts. Liste der Einflüsse: docs/research/league-rep-factors.md.`, '');

  // 1 Europapokal (verdienter Ruf aus der Fünfjahreswertung)
  const eu = top.map((r) => r.why![0]);
  const gap = top.map((r) => r.repRank - r.coefRank);
  const cEu = corr(gap, eu);
  const fresh = top.filter((r) => r.coefRank <= 5), tail = top.filter((r) => r.coefRank >= 15);
  line(cEu > 0.3 && mean(fresh.map((r) => r.why![0])) > mean(tail.map((r) => r.why![0])), '1 Europapokal',
    `Zusammenhang „besser in der Fünfjahreswertung als im Ansehen“ ↔ Punkte ${cEu.toFixed(2)}; Top 5 der Wertung Ø ${mean(fresh.map((r) => r.why![0])).toFixed(2)} je Saison, ab Platz 15 Ø ${mean(tail.map((r) => r.why![0])).toFixed(2)}`);

  // 2 Titelserie
  const dom = W.filter((r) => Math.abs(r.why![1]) >= 0.05);
  const domOk = dom.every((r) => r.titles >= 1.4); // Zuschlag nur mit Titelanteil ≥ 0,3 je Saison im Schnitt (5 × 0,3 = 1,5, gerundet)
  const domList = [...new Set(dom.map((r) => `${r.key} ${r.y}`))].slice(0, 8).join(', ');
  line(domOk, '2 Titelserie', `${dom.length} Länder-Saisons mit Zuschlag${dom.length ? ` (${domList}${dom.length > 8 ? ' …' : ''})` : ' – keine Liga hat lange genug fast alles gewonnen'}; ${domOk ? 'jeweils mit Titelserie' : 'ZUSCHLAG OHNE TITELSERIE'}`);

  // 3 Geschichte
  const late = rows.filter((r) => r.target >= 70);
  const dev = mean(late.map((r) => Math.abs(r.rep - r.target)));
  const maxStep = Math.max(0, ...W.map((r) => Math.abs(r.why![2])));
  if (mode === 'free') line(maxStep < 0.05, '3 Geschichte', `Modus Frei: keine Lenkung (größter Schritt ${maxStep.toFixed(2)})`);
  else line(dev < (mode === 'historic' ? 5 : 8) && (mode !== 'standard' || maxStep <= STD_MAX_STEP + 0.15), '3 Geschichte',
    `Ø Abstand der starken Ligen zur echten Kurve ${dev.toFixed(1)} Punkte; größter Lenkungsschritt ${maxStep.toFixed(2)}${mode === 'standard' ? ` (erlaubt ${STD_MAX_STEP})` : ''}`);

  // 4 Größe des Landes
  const base = W.filter((r) => r.prev != null && Math.abs(r.why![3]) >= 0.05);
  const baseOk = base.every((r) => Math.sign(r.why![3]) === Math.sign(r.start - r.prev!) && Math.abs(r.why![3]) <= STRUCT_PULL * Math.abs(r.start - r.prev!) + 0.06);
  line(baseOk, '4 Größe des Landes', `${base.length} Länder-Saisons mit Zug zurück zur Startgröße, ${baseOk ? 'immer in die richtige Richtung und höchstens 2 % des Abstands' : 'FALSCHE RICHTUNG ODER ZU STARK'}`);

  // 5 Zufall
  const luck = (mode === 'free' ? W : W).map((r) => r.why![4] - (mode === 'free' ? r.why![2] : 0));
  line(Math.abs(mean(luck)) < 0.15 && sd(luck) > 0.6 && sd(luck) < 1.4, '5 Wirtschaft und Generationen (Zufall)', `Mittel ${mean(luck).toFixed(2)}, Streuung ${sd(luck).toFixed(2)} (Soll 0 und ≈ 1)`);

  // 6 Summe der Ursachen = Veränderung
  const sumBad = W.filter((r) => r.prev != null && Math.abs(r.why!.reduce((a, b) => a + b, 0) - (r.rep - r.prev!)) > 0.35);
  line(sumBad.length === 0, '6 Ursachen ergeben die Veränderung', sumBad.length ? `${sumBad.length} Abweichungen, z. B. ${sumBad.slice(0, 3).map((r) => `${r.key} ${r.y}`).join(', ')}` : `${W.length} Länder-Saisons, alle stimmen (±0,3 Rundung)`);

  // 7 Wirkung auf das Landesniveau
  const lv = rows.filter((r) => r.prev != null && r.prevLevel != null);
  const cLv = corr(lv.map((r) => r.rep - r.prev!), lv.map((r) => r.level - r.prevLevel!));
  line(cLv > 0.6, '7 Wirkung auf die Stärke im Land', `Zusammenhang Veränderung Ansehen ↔ Landesniveau ${cLv.toFixed(2)}`);

  // 8 Heimatland
  const hBad = home.filter((h) => h.rep < 0 || h.rep > 100 || Math.abs(h.rep - Math.min(100, h.curve + h.dom)) > 0.01);
  const hDom = home.filter((h) => h.dom > 0);
  line(hBad.length === 0, '8 Heimatland (Kurve + Titelserie)', `${home.length} Saisons, ${hDom.length} mit Titelserien-Zuschlag${hDom.length ? ` (bis +${Math.max(...hDom.map((h) => h.dom)).toFixed(1)})` : ''}; ab 2025 bewegt es sich nur noch über Titelserien (Kurve endet)`);

  // 9 Übersee (Ligaprogramm)
  const prog = (k: string, a: number, b: number) => ovs.filter((o) => o.key === k && o.y >= a && o.y <= b);
  const chn = prog('China', 2016, 2019), ksa = prog('Saudi-Arabien', 2024, 2100), chnOff = prog('China', 2023, 2100);
  const progOk = (!chn.length || chn.some((o) => o.prog > 0)) && (!ksa.length || ksa.some((o) => o.prog > 0)) && chnOff.every((o) => o.prog === 0);
  line(progOk, '9 Übersee: Ligaprogramm', `China 2016–19 bis +${Math.max(0, ...chn.map((o) => o.prog)).toFixed(1)}, ab 2023 ${Math.max(0, ...chnOff.map((o) => o.prog)).toFixed(1)}; Saudi-Arabien ab 2024 bis +${Math.max(0, ...ksa.map((o) => o.prog)).toFixed(1)}`);

  // 10 Untere Ligen
  const g3 = Object.entries(statusSeen).filter(([k]) => k.startsWith('Deutschland#3@') || k.startsWith(`${homeCountryKey(g)}#3@`));
  line(tierFails.length === 0, '10 Untere Ligen (Anteil der Liga darüber)', tierFails.length ? `${tierFails.length} Fehler, z. B. ${tierFails.slice(0, 3).join('; ')}` : `${tierChecks} Prüfungen, jede Ebene unter der darüber${g3.length ? `; Status 3. Ebene Heimat: ${g3.map(([k, v]) => `${k.split('@')[1]} ${v}`).join(', ')}` : ''}`);

  // 11 Kaufkraft
  line(powerOut.length === 0, '11 Kaufkraft', powerOut.length ? `außerhalb 0,05–4: ${powerOut.slice(0, 4).join(', ')}` : 'alle Länder in jedem Jahr im erwarteten Bereich');

  // 12 Anzeige
  line(displayFails.length === 0, '12 Anzeige „Was das Ansehen bewegt“', displayFails.length ? `${displayFails.length} Abweichungen, z. B. ${displayFails.slice(0, 3).join('; ')}` : 'Summe der fünf Saisons stimmt bei den acht stärksten Ligen mit der echten Veränderung überein');

  // Verlauf: Top 5 je Jahrzehnt
  out.push('', '## Top 5 nach Ansehen je Jahrzehnt (Ist / Soll)');
  for (const y of years.filter((x) => x % 10 === 0)) {
    const ys = rows.filter((r) => r.y === y).sort((a, b) => b.rep - a.rep).slice(0, 5);
    const ss = rows.filter((r) => r.y === y).sort((a, b) => b.target - a.target).slice(0, 5);
    out.push(`- ${y}: ${ys.map((r) => `${r.key} ${r1(r.rep)}`).join(' · ')} / ${ss.map((r) => `${r.key} ${r1(r.target)}`).join(' · ')}`);
  }
  out.splice(3, 0, bad ? `**${bad} Einfluss/Einflüsse auffällig.**` : '**Alle Einflüsse arbeiten wie vorgesehen.**', '');
  console.log('\n=== PRÜFUNG LIGAANSEHEN ===\n' + out.join('\n'));
  mkdirSync('test-output', { recursive: true });
  writeFileSync('test-output/league-rep-check.md', out.join('\n') + '\n');
}
