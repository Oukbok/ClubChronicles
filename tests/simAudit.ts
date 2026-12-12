// =============================================================================
// AUDIT=1 in tests/sim.ts: Datenprüfung je Saison für lange Läufe (Wunsch Pascal 12/2026:
// Test-Vorlagen 10 Jahre weiterspielen und Auffälligkeiten finden). Meldet keine Balance,
// sondern Datenfehler: NaN, unmögliche Alter, Spieler in zwei Kadern, Kaderlisten mit
// unbekannten IDs, abgelaufene Verträge, Tabellen, die nicht aufgehen, Geld außer Rand
// und Band, wachsende Spielstände. Aufruf am Saisonende vor `startNextSeason`.
//   LOAD=public/saves/test-2000.txt MANAGER=1 AUDIT=1 node scripts/sim.mjs 10
// =============================================================================
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { economyScale } from '../src/engine/economy';
import { recordFeeEUR } from '../src/data/transferRecords';
import { seasonStartYear } from '../src/data/timeline';
import { awardsOf } from '../src/game/seasonAwardsGame';
import { personOf } from '../src/game/person';

const fin = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const totals = new Map<string, number>();
const samples = new Map<string, string>();

function note(out: string[], key: string, detail: string) {
  totals.set(key, (totals.get(key) ?? 0) + 1);
  if (!samples.has(key)) samples.set(key, detail);
  out.push(`${key}: ${detail}`);
}

/** Alle Prüfungen; gibt die Funde dieser Saison zurück (gruppiert, je Art höchstens 3 Beispiele). */
export function auditGame(g: Game): string[] {
  const raw: string[] = [];
  const today = g.calendar.currentDate;
  const year = seasonStartYear(g.season);
  const where = new Map<string, string>();
  // --- Kader ---------------------------------------------------------------
  for (const c of Object.values(g.clubs)) {
    if (c.guest) continue;
    const seen = new Set<string>();
    for (const id of c.playerIds) {
      if (seen.has(id)) note(raw, 'Spieler doppelt im selben Kader', `${id} bei ${c.name}`);
      seen.add(id);
      const p = g.players[id];
      if (!p) { note(raw, 'Kader nennt unbekannten Spieler', `${id} bei ${c.name}`); continue; }
      if (where.has(id) && where.get(id) !== c.id) note(raw, 'Spieler in zwei Kadern', `${p.fullName} bei ${where.get(id)} und ${c.id}`);
      where.set(id, c.id);
      if (p.clubId !== c.id && !p.loan) note(raw, 'clubId passt nicht zum Kader', `${p.fullName} steht bei ${c.id}, clubId ${p.clubId}`);
    }
    for (const id of c.youthPlayerIds ?? []) if (!g.youthPlayers?.[id] && !g.players[id]) note(raw, 'Jugendliste nennt unbekannten Spieler', `${id} bei ${c.name}`);
    const n = c.playerIds.length;
    if (n < 14 || n > 50) note(raw, 'Kadergröße außer Rand und Band', `${c.name} ${n} Spieler`);
    const gks = c.playerIds.map((id) => g.players[id]).filter((p) => p && p.naturalPosition === 'TW').length;
    if (n && gks === 0) note(raw, 'Verein ohne Torwart', c.name);
    // --- Geld --------------------------------------------------------------
    const f = c.finances;
    if (!fin(f.balance)) note(raw, 'Kontostand keine Zahl', `${c.name} ${f.balance}`);
    else {
      const eur = f.balance / economyScale(year);
      if (Math.abs(eur) > 3e9) note(raw, 'Kontostand extrem (1975-Basis > 3 Mrd.)', `${c.name} ${(f.balance / 1e6).toFixed(0)} Mio. nominal`);
    }
    for (const k of ['transferBudget', 'wageBudget', 'currentWageBill'] as const) if (!fin(f[k])) note(raw, `Finanzfeld ${k} keine Zahl`, `${c.name} ${f[k]}`);
    for (const t of f.transactions ?? []) if (!fin(t.amount)) { note(raw, 'Buchung ohne Betrag', `${c.name} ${t.date} ${t.description ?? ''}`); break; }
    if ((f.transactions?.length ?? 0) > 3000) note(raw, 'Buchungsliste wächst ohne Grenze', `${c.name} ${f.transactions.length}`);
  }
  // --- Spieler ---------------------------------------------------------------
  for (const p of Object.values(g.players) as Player[]) {
    const tag = `${p.fullName} (${p.id})`;
    if (!fin(p.overall) || Object.values(p.attributes ?? {}).some((v) => !fin(v))) note(raw, 'Spielerwert keine Zahl', tag);
    if (!fin(p.age) || p.age < 14 || p.age > 46) note(raw, 'Spieleralter unmöglich', `${tag} ${p.age} J, Verein ${p.clubId}`);
    else if (p.age >= 41 && g.clubs[p.clubId] && !g.clubs[p.clubId].guest) note(raw, 'Profi mit 41+ Jahren', `${tag} ${p.age} J bei ${g.clubs[p.clubId].name}`);
    if (p.dateOfBirth) {
      const a = Math.floor((Date.parse(today) - Date.parse(p.dateOfBirth)) / (365.2425 * 864e5));
      if (Math.abs(a - p.age) > 1) note(raw, 'Alter passt nicht zum Geburtsdatum', `${tag} age ${p.age}, rechnerisch ${a}`);
    }
    const c = p.contract;
    if (!c || !fin(c.weeklyWage) || c.weeklyWage < 0) note(raw, 'Gehalt keine Zahl/negativ', `${tag} ${c?.weeklyWage}`);
    if (c && !fin(c.transferValue)) note(raw, 'Marktwert keine Zahl', `${tag}`);
    if (c && g.clubs[p.clubId] && !g.clubs[p.clubId].guest && !p.loan && c.expiryDate && c.expiryDate < today) note(raw, 'Vertrag abgelaufen, Spieler noch im Kader', `${tag} bis ${c.expiryDate} bei ${p.clubId}`);
    if (!fin(p.potentialStars) || p.potentialStars < 0.5 || p.potentialStars > 5) note(raw, 'Potenzial-Sterne außerhalb 0,5–5', `${tag} ${p.potentialStars}`);
    if (p.clubId && !g.clubs[p.clubId] && !g.simClubs?.[p.clubId] && !g.euroClubs?.[p.clubId] && !/^(free|frei|retired|ruhestand|ausland|w_|eu_)/i.test(p.clubId)) {
      if (!where.has(p.id)) note(raw, 'Spieler bei unbekanntem Verein', `${tag} clubId ${p.clubId}`);
    }
    if (p.loan && g.clubs[p.clubId] && !g.clubs[p.clubId].guest && !where.has(p.id)) note(raw, 'Leihspieler in keinem Kader', `${tag} bei ${p.clubId}`);
  }
  // --- Tabelle der eigenen Liga ------------------------------------------------
  const rows = g.table?.rows ?? [];
  if (rows.length) {
    const ppw = g.table.pointSystem === '3-point' ? 3 : 2;
    let gf = 0, ga = 0, w = 0, l = 0, d = 0;
    for (const r of rows) {
      gf += r.goalsFor; ga += r.goalsAgainst; w += r.won; l += r.lost; d += r.drawn;
      if (r.played !== r.won + r.drawn + r.lost) note(raw, 'Tabelle: Spiele ≠ S+U+N', `${r.clubId}`);
      const pts = r.won * ppw + r.drawn - (r.deduction ?? 0);
      if (r.points !== pts) note(raw, 'Tabelle: Punkte gehen nicht auf', `${r.clubId} ${r.points} statt ${pts}`);
      if (r.goalDifference !== r.goalsFor - r.goalsAgainst) note(raw, 'Tabelle: Tordifferenz falsch', r.clubId);
    }
    if (gf !== ga) note(raw, 'Tabelle: Tore ≠ Gegentore', `${gf}/${ga}`);
    if (w !== l) note(raw, 'Tabelle: Siege ≠ Niederlagen', `${w}/${l}`);
    if (d % 2) note(raw, 'Tabelle: ungerade Remis-Summe', String(d));
    const pl = new Set(rows.map((r) => r.played));
    if (pl.size > 1) note(raw, 'Tabelle: Saisonende mit ungleich vielen Spielen', [...pl].join('/'));
  }
  // --- Transfers ------------------------------------------------------------------
  for (const win of g.transferLog?.wins ?? []) for (const e of win.e) {
    if (!fin(e.fee) || e.fee < 0) note(raw, 'Transfer mit ungültiger Ablöse', `${e.n} ${e.fee}`);
    if (e.f && e.f === e.t) note(raw, 'Transfer zum selben Verein', `${e.n} ${e.f} (${win.key})`);
  }
  // --- Saisonabschluss: Pokale, Europapokal, Ehrungen ---------------------------
  if (g.cup && g.cup.season === g.season && !g.cup.winnerClubId) note(raw, 'Landespokal ohne Sieger am Saisonende', g.season);
  for (const [k, cup] of Object.entries(g.euroCups ?? {})) if (cup && cup.season === g.season && !cup.winnerClubId) note(raw, 'Europapokal ohne Sieger am Saisonende', `${k} ${g.season}`);
  if (!awardsOf(g, g.season)) note(raw, 'Keine „Besten der Saison“', g.season);
  // --- Verschuldung ohne Folgen (1975-Basis) ----------------------------------------
  for (const c of Object.values(g.clubs)) {
    if (c.guest) continue;
    const debt = -c.finances.balance / economyScale(year);
    if (debt > 25e6) note(raw, 'Verein tief verschuldet (1975-Basis > 25 Mio.)', `${c.name} ${(c.finances.balance / 1e6).toFixed(0)} Mio. nominal`);
  }
  // --- Ablösen gegen den Rekord dieser Zeit -------------------------------------------
  {
    let top = 0, who = '';
    for (const win of g.transferLog?.wins ?? []) for (const e of win.e) if (e.fee > top) { top = e.fee; who = `${e.n} ${win.key}`; }
    if (top > 0 && top * economyScale(year) > 4 * recordFeeEUR(year, 'world') * (year < 2002 ? 1.95583 : 1)) note(raw, 'Ablöse über 4× Weltrekord der Zeit', `${who} ${(top * economyScale(year) / 1e6).toFixed(0)} Mio. nominal`);
  }
  // --- Wachsende Listen ------------------------------------------------------------
  const msgs = personOf(g).messages?.length ?? 0;
  if (msgs > 1500) note(raw, 'Postfach wächst ohne Grenze', `${msgs} Nachrichten`);
  if ((g.archive?.length ?? 0) > 20000) note(raw, 'Archiv ehemaliger Spieler sehr groß', String(g.archive!.length));
  if ((g.newsWire?.length ?? 0) > 1500) note(raw, 'Nachrichtenticker wächst ohne Grenze', String(g.newsWire!.length));
  for (const [id, p] of Object.entries(g.youthPlayers ?? {})) if (p.age > 20) { note(raw, 'Jugendspieler älter als 20', `${p.fullName} (${id}) ${p.age} J`); }
  // --- Größe ---------------------------------------------------------------------
  const size = JSON.stringify(g).length;
  if (size > 140e6) note(raw, 'Spielstand größer als 140 Mio. Zeichen', `${(size / 1e6).toFixed(0)} Mio.`);
  // Funde je Art bündeln (höchstens 3 Beispiele pro Art).
  const grouped = new Map<string, string[]>();
  for (const r of raw) { const i = r.indexOf(': '); const k = r.slice(0, i); const a = grouped.get(k) ?? []; a.push(r.slice(i + 2)); grouped.set(k, a); }
  return [...grouped].map(([k, a]) => `${k} ×${a.length}: ${a.slice(0, 3).join(' | ')}`);
}

/** Kennzahlen eines Spielstands für den Bericht (Liga, Geld, Alter, Größe). */
export function auditStats(g: Game): string {
  const my = g.clubs[g.managedClubId];
  const lc = Object.values(g.clubs).filter((c) => !c.guest);
  const bal = lc.map((c) => c.finances.balance).sort((a, b) => a - b);
  const ages = Object.values(g.players).map((p) => p.age);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  return `Saison ${g.season} | Spieler ${Object.keys(g.players).length} (Ø Alter ${avg(ages).toFixed(1)}) | Vereine ${lc.length} | Konto eigener ${(my.finances.balance / 1e6).toFixed(1)} Mio. | Konto Median ${(bal[bal.length >> 1] / 1e6).toFixed(1)} Mio., min ${(bal[0] / 1e6).toFixed(1)}, max ${(bal[bal.length - 1] / 1e6).toFixed(1)} | Stand ${(JSON.stringify(g).length / 1e6).toFixed(1)} Mio. Zeichen`;
}

export function auditSummary(): void {
  if (!totals.size) { console.log('AUDIT: keine Funde'); return; }
  console.log('AUDIT gesamt:');
  for (const [k, n] of [...totals].sort((a, b) => b[1] - a[1])) console.log(`  ${k}: ${n} (z. B. ${samples.get(k)})`);
}

const gkMissing = new Map<string, string>();
/** AUDIT=2: täglich prüfen, ob ein Verein ohne Torwart dasteht (Tag, Verein, letzte Torwart-Abgänge). */
export function auditDaily(g: Game): void {
  for (const c of Object.values(g.clubs)) {
    if (c.guest || !c.playerIds.length) continue;
    const gk = c.playerIds.some((id) => g.players[id]?.naturalPosition === 'TW');
    if (gk) {
      const since = gkMissing.get(c.id);
      if (since) { gkMissing.delete(c.id); console.log(`   AUDIT-TW ${g.calendar.currentDate} ${c.name} wieder mit Torwart (seit ${since})`); }
      continue;
    }
    if (gkMissing.has(c.id)) continue;
    gkMissing.set(c.id, g.calendar.currentDate);
    const gone = (g.transferLog?.wins ?? []).flatMap((w) => w.e).filter((e) => e.f === c.id && e.pos === 'TW').slice(-4).map((e) => `${e.d} ${e.n} → ${e.t} (${e.k ?? 'Wechsel'})`);
    const loans = Object.values(g.players).filter((p) => p.loan?.fromClubId === c.id && p.naturalPosition === 'TW').map((p) => `${p.fullName} verliehen an ${p.clubId}`);
    console.log(`   AUDIT-TW ${g.calendar.currentDate} ${c.name} (${c.id}) ohne Torwart, Kader ${c.playerIds.length} | Abgänge: ${gone.join('; ') || '-'} | ${loans.join('; ')}`);
  }
}
