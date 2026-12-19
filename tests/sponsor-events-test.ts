// Sponsor-Ereignisse ohne Oberfläche (game/sponsorEvents.ts, sponsorDuel.ts, sponsorMood.ts):
//   node scripts/run-ts.mjs tests/sponsor-events-test.ts [stand.txt] [ausgabe-stand.txt]
// Prüft: Stimmung je Vertrag (0–100, Gründe), Ereignisse über eine Saison, vorzeitige Verlängerung auf Anfrage,
// Abwerbeangebot annehmen (Herausforderer übernimmt sofort), Verhandlungstisch mit beiden (Runden, Überbieten, Annahme),
// Verlängerung am Tisch (alle Vertragspunkte),
// Schieflage annehmen/Frist, Speichern/Laden. Mit Ausgabe: Stand mit offenem Abwerbeangebot (Screenshots).
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { migratePositions2 } from '../src/game/positions2Migration';
import { makeOffers } from '../src/engine/sponsorship';
import { askEarlyRenewal, decideSponsorEvent, openSponsorEvents, sponsorEventState, sponsorEvents, sponsorEventsMonthly, type SponsorEvent } from '../src/game/sponsorEvents';
import { SPONSOR_MAX_ROUNDS, acceptDuel, duelModeOpen, duelStart, duelStartFor, openDuel, sendDuelDemand, setDuelMode } from '../src/game/sponsorDuel';
import { moodWord } from '../src/game/sponsorMood';
import { clubTierNow } from '../src/game/sponsorGame';
import { yearOf } from '../src/engine/economy';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } else console.log('ok', msg); };
const inp = process.argv[2] || 'public/saves/test-2020.txt';
const out = process.argv[3];

const raw = readFileSync(inp, 'utf8');
const data: any = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
migratePositions2(g);
delete g.simAutoManage;
const c = g.clubs[g.managedClubId];

// 1) Eine Saison laufen lassen: Stimmungen und Ereignisse entstehen.
for (let i = 0; i < 330; i++) processDay(g, HEADLESS_UI);
const deals = c.commerce?.deals ?? [];
ok(deals.length > 0, `Verträge vorhanden (${deals.length})`);
ok(deals.every((d: any) => typeof d.mood === 'number' && d.mood >= 0 && d.mood <= 100), 'Stimmung je Vertrag 0–100');
ok(deals.some((d: any) => (d.moodWhy ?? []).length > 0), 'Gründe der Stimmung vorhanden');
console.log('  Stimmungen:', deals.slice(0, 6).map((d: any) => `${d.partner}: ${moodWord(d.mood)}`).join(' | '));
const evs = sponsorEvents(g);
console.log('  Ereignisse in ~11 Monaten:', evs.map((e) => `${e.kind}/${e.status}`).join(', ') || 'keine');
ok(Array.isArray(evs), 'Ereignisliste je Manager (humans[…].sponsorEvents)');

const today = () => g.calendar.currentDate;
const fresh = () => (c.commerce.deals as any[]).filter((d) => !openSponsorEvents(g).some((e) => e.dealId === d.id));

// 2) Vorzeitige Verlängerung auf Anfrage (begeisterter Partner).
const dx = fresh().find((d) => d.yearsLeft >= 2) ?? fresh()[0];
if (dx.yearsLeft < 2) { dx.yearsLeft = 3; dx.yearsTotal = Math.max(dx.yearsTotal, 3); }
dx.mood = 92;
const before = { left: dx.yearsLeft, value: dx.annualValue };
const ask = askEarlyRenewal(g, dx.id);
ok(!!ask.event, `Anfrage bringt Angebot (${ask.text})`);
if (ask.event) {
  const r = decideSponsorEvent(g, ask.event.id, 'accept');
  ok(r.ok && dx.yearsLeft > before.left && !!dx.next, `Verlängert: ${before.left} → ${dx.yearsLeft} Jahre, ab nächster Saison ${dx.next?.annualValue}`);
}
ok(!askEarlyRenewal(g, dx.id).event, 'Zweite Anfrage in derselben Saison geht nicht');

// Hilfsfunktion: Ereignis direkt anlegen.
const st = sponsorEventState(g);
function add(kind: SponsorEvent['kind'], d: any, extra: Partial<SponsorEvent> = {}): SponsorEvent {
  const e: SponsorEvent = { id: `spe${++st.seq}`, kind, clubId: c.id, date: today(), until: today(), dealId: d.id, slot: d.slot, partner: d.partner, industry: d.industry, country: d.country, status: 'open', ...extra };
  e.until = '2099-01-01';
  st.list.unshift(e);
  return e;
}
const challenger = (d: any, pct: number) => {
  const o = makeOffers({ club: c, year: yearOf(today()), season: g.season, tier: clubTierNow(g, c), deals: c.commerce.deals, until: '2099-01-01' }, d.slot, 2, `t${st.seq}`)[0];
  return { ...o, annualValue: Math.round(d.annualValue * (1 + pct)), years: 4 };
};

// 3) Abwerbeangebot annehmen.
const dp = fresh().find((d) => d.slot === 'brust') ?? fresh()[0];
const ch = challenger(dp, 0.3);
const ep = add('poach', dp, { pct: 0.3, offer: ch, popup: true });
const bal = c.finances.balance;
const rp = decideSponsorEvent(g, ep.id, 'accept');
const nowDeal = c.commerce.deals.find((d: any) => d.slot === dp.slot && d.partner === ch.partner);
ok(rp.ok && !!nowDeal && !c.commerce.deals.includes(dp), `Herausforderer übernimmt sofort (${rp.text})`);
ok(c.finances.balance === bal, 'Keine Ablöse für den Verein');

// 4) Verhandlungstisch mit beiden: Forderung an beide, Überbieten, dann bisherigen Partner nehmen.
const db = fresh().find((d) => ['brust', 'ausruester', 'premium', 'banden', 'aermel', 'copartner'].includes(d.slot) && d !== nowDeal) ?? fresh()[0];
db.mood = 80;
const eb = add('poach', db, { pct: 0.25, offer: challenger(db, 0.25), popup: true });
const duel = openDuel(g, eb.id);
ok(!!duel && duel.firms.length === 2 && duel.firms[0].side === 'old', 'Verhandlungstisch mit beiden eröffnet');
const dem = duelStart(duel!);
ok(dem.value > Math.max(...duel!.firms.map((f) => f.ask.value)), 'Erste Forderung liegt über dem besten Angebot');
// Mehr als die Meisterprämie: alle Prämien, Option, Klausel streichen.
dem.bonuses = { ...dem.bonuses, cup: 20000, euro: 15000 }; dem.option = true;
const kinds = duel!.firms.flatMap((f) => f.base.clauses.map((k) => k.kind));
if (kinds.length) dem.dropKinds = [kinds[0]];
for (let r = 0; r < SPONSOR_MAX_ROUNDS && eb.status === 'open' && duel!.status === 'open'; r++) {
  const before = duel!.firms.map((f) => f.ask.value).join('/');
  sendDuelDemand(g, eb.id, { ...dem, value: Math.round(Math.max(...duel!.firms.map((f) => f.ask.value)) * 1.05) });
  console.log(`  Runde ${duel!.round}: ${before} → ${duel!.firms.map((f) => `${f.side} ${f.ask.value}${f.agreed ? ' (ja)' : ''}${f.out ? ' (raus)' : ''}`).join(' / ')}`);
}
ok(duel!.round >= 1, 'Mindestens eine Runde gespielt');
ok(sendDuelDemand(g, eb.id, dem).text !== '' || duel!.round <= SPONSOR_MAX_ROUNDS, 'Nicht mehr als die erlaubten Runden');
const oldF = duel!.firms.find((f) => f.side === 'old')!;
if (eb.status === 'open' && !oldF.out) {
  const t = oldF.ask;
  const r = acceptDuel(g, eb.id, 'old');
  ok(r.done && db.annualValue === t.value && db.yearsLeft === t.years && eb.status === 'done', `Bisheriger Partner bleibt zu ${t.value} (${r.text})`);
  ok(JSON.stringify(db.bonuses) === JSON.stringify(t.bonuses), 'Prämien aus der Verhandlung übernommen');
} else console.log('  (bisheriger Partner ausgestiegen oder schon abgeschlossen – Annahme übersprungen)');

// 4a) Getrennte Angebote (Wunsch Pascal 19.12.2026): je Firma eigene Forderung und Runden, niemand legt nach.
{
  const ds = fresh().find((d) => d !== db && d !== nowDeal && !openSponsorEvents(g).some((x) => x.dealId === d.id)) ?? fresh()[0];
  ds.mood = 80;
  const es = add('poach', ds, { pct: 0.25, offer: challenger(ds, 0.25), popup: true });
  const sd = openDuel(g, es.id)!;
  ok(duelModeOpen(sd) && setDuelMode(g, es.id, 'separate') && sd.mode === 'separate', 'Getrennte Angebote gewählt');
  const newF = sd.firms.find((f) => f.side === 'new')!, oldS = sd.firms.find((f) => f.side === 'old')!;
  const oldAsk = oldS.ask.value;
  sendDuelDemand(g, es.id, { ...duelStartFor(newF), value: Math.round(newF.ask.value * 1.4) }, 'new');
  ok(newF.rounds === 1 && !oldS.rounds && oldS.ask.value === oldAsk, 'Nur der Herausforderer antwortet, der bisherige Partner legt nicht nach');
  ok(!duelModeOpen(sd) && !setDuelMode(g, es.id, 'joint'), 'Art nach der ersten Forderung fest');
  ok(sendDuelDemand(g, es.id, duelStartFor(oldS)).text !== '' && !oldS.rounds, 'Ohne Firma keine Forderung');
}
// 4c) Gemeinsam: Forderung gegen die Vorlieben kostet mehr Geduld als dieselbe Forderung getrennt.
{
  const cost = (mode: 'joint' | 'separate') => {
    const dj = fresh().find((d) => d !== db && d !== nowDeal && !openSponsorEvents(g).some((x) => x.dealId === d.id)) ?? fresh()[0];
    dj.mood = 80;
    const ej = add('poach', dj, { pct: 0.25, offer: challenger(dj, 0.25), popup: true });
    const sj = openDuel(g, ej.id)!;
    setDuelMode(g, ej.id, mode);
    const f = sj.firms.find((x) => x.side === 'new')!;
    const p0 = f.patience;
    const kinds = f.base.clauses.map((k) => k.kind);
    const dm = { ...duelStartFor(f), value: Math.round(f.ask.value * 1.3), years: f.base.range[1], dropKinds: kinds, bonuses: { title: 50000, cup: 50000, euro: 50000, survive: 50000 } };
    sendDuelDemand(g, ej.id, dm, mode === 'separate' ? 'new' : undefined);
    const lost = p0 - f.patience;
    ej.status = 'done';
    return lost;
  };
  const lj = cost('joint'), ls = cost('separate');
  ok(lj > ls, `Gemeinsam kostet mehr Geduld (${lj} gegenüber ${ls})`);
}

// 4b) Vorzeitige Verlängerung am Tisch: ein Partner, Zusage unterschreibt sofort.
const dy = fresh().find((d) => d !== db && d !== nowDeal && d.yearsLeft >= 1 && !openSponsorEvents(g).some((x) => x.dealId === d.id)) ?? fresh()[0];
if (dy.yearsLeft < 2) { dy.yearsLeft = 3; dy.yearsTotal = Math.max(dy.yearsTotal, 3); }
dy.mood = 90;
st.once = {};
const ex = askEarlyRenewal(g, dy.id).event;
if (ex) {
  const dl = openDuel(g, ex.id);
  ok(!!dl && dl.firms.length === 1, 'Verlängerung: ein Partner am Tisch');
  const r = sendDuelDemand(g, ex.id, { ...duelStart(dl!), value: dl!.firms[0].ask.value });
  ok(r.done && ex.status === 'done' && !!dy.next, `Verlängerung zu seinem Angebot unterschrieben (${r.text})`);
} else console.log('  (keine Verlängerung auf Anfrage möglich:', askEarlyRenewal(g, dy.id).text, ')');

// 5) Schieflage: annehmen kürzt, Frist ohne Antwort kürzt ebenfalls.
const dc = fresh()[0];
const v0 = dc.annualValue;
const ec = add('crisis', dc, { pct: 0.3, popup: true });
ok(decideSponsorEvent(g, ec.id, 'accept').ok && Math.abs(dc.annualValue - v0 * 0.7) <= 500, `Schieflage angenommen: ${v0} → ${dc.annualValue}`);
const dc2 = fresh()[0];
const v1 = dc2.annualValue;
const ec2 = add('crisis', dc2, { pct: 0.3, popup: true });
ec2.until = '2000-01-01';
sponsorEventsMonthly(g, c, today());
ok(ec2.status === 'done' && dc2.annualValue < v1, `Frist abgelaufen: Partner kürzt selbst (${ec2.outcome})`);

// 6) Speichern/Laden: Daten sind reines JSON.
const back = JSON.parse(JSON.stringify(g));
ok(back.humans?.h1?.sponsorEvents?.list?.length === sponsorEvents(g).length, 'Ereignisse überstehen Speichern/Laden');

if (out) {
  const d = fresh().find((x) => x.slot === 'brust') ?? fresh()[0];
  const e = add('poach', d, { pct: 0.32, offer: challenger(d, 0.32), popup: true, cause: 'Der Verein ist mehr wert geworden, als der laufende Vertrag zahlt.' });
  e.until = '2099-01-01';
  const d2 = fresh().find((x) => x !== d && x.yearsLeft >= 1) ?? fresh()[1];
  d2.mood = 90; if (d2.yearsLeft < 2) { d2.yearsLeft = 3; }
  st.once = {};
  askEarlyRenewal(g, d2.id);
  const d3 = fresh().find((x) => x !== d && x !== d2);
  if (d3) add('crisis', d3, { pct: 0.3, popup: true, seen: true, cause: 'Die Pandemie legt das Geschäft lahm.' });
  writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
  console.log('Stand geschrieben:', out);
}

console.log(fails ? `${fails} Fehler` : 'Alle Prüfungen bestanden.');
process.exit(fails ? 1 : 0);
