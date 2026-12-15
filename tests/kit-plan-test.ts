// Trikots der nächsten Saison: Frage zu Beginn der Rückrunde (game/kitLaunch.ts) ohne Oberfläche:
//   node scripts/run-ts.mjs tests/kit-plan-test.ts [stand.txt]
// Prüft: Nachricht mit zwei Wahlen kommt einmal je Saison in der Rückrunde; „Dem Ausrüster überlassen“
// bucht die Gebühr; „Selbst gestalten“ + eigener Entwurf → Vorstellung im Juli mit dem eigenen Heimtrikot;
// Fan-Urteil setzt die Zugkraft der Trikots im Fanshop.
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { migratePositions2 } from '../src/game/positions2Migration';
import { KIT_PLAN_TYPE, kitAppealOf, kitDesignFee, kitPlanOf, pendingKitLaunch, setOwnKit } from '../src/game/kitLaunch';
import { chooseEventOption } from '../src/game/eventsGame';
import { personOf } from '../src/game/person';
import { ensureMerchShop } from '../src/game/merchGame';
import type { InboxMessage } from '../src/types';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } };
const inp = process.argv[2] || 'public/saves/test-1990.txt';
const out = process.argv[3]; // optional: Stand mit offener Frage (Screenshots)

let data: any;
function load() {
  const raw = readFileSync(inp, 'utf8');
  data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = data.game;
  migratePositions2(g);
  return g;
}
const planMsgs = (g: any): InboxMessage[] => (personOf(g).messages ?? []).filter((m: InboxMessage) => m.eventRef?.type === KIT_PLAN_TYPE);

function untilQuestion(g: any): InboxMessage | undefined {
  let guard = 0;
  while (!planMsgs(g).length && !CalendarEngine.isSeasonOver(g.calendar) && guard++ < 300) processDay(g, HEADLESS_UI);
  return planMsgs(g)[0];
}

// 1) Ausrüster: Gebühr
{
  const g = load();
  const m = untilQuestion(g);
  ok(m, 'keine Frage in der Rückrunde');
  if (m) {
    const me = g.table.rows.find((r: any) => r.clubId === g.managedClubId);
    console.log(`Frage am ${m.date} (${me.played} Spiele) · ${m.subject}`);
    ok(m.choices?.length === 2, 'zwei Wahlen erwartet');
    const fee = kitDesignFee(Number(m.date.slice(0, 4)));
    const club = g.clubs[g.managedClubId];
    const bal = club.finances.balance;
    chooseEventOption(g, m, 'ausruester');
    ok(Math.round(bal - club.finances.balance) === fee, `Gebühr nicht gebucht (${bal - club.finances.balance} statt ${fee})`);
    ok(kitPlanOf(g)?.mode === 'maker', 'Plan nicht „Ausrüster“');
    for (let i = 0; i < 40; i++) processDay(g, HEADLESS_UI);
    ok(planMsgs(g).length === 1, 'Frage mehrfach gestellt');
  }
}

// 2) Selbst gestalten
{
  const g = load();
  const m = untilQuestion(g);
  if (m && out) {
    data.meta.gameDate = g.calendar.currentDate; data.meta.season = g.season;
    writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
    console.log('Stand mit offener Frage →', out);
  }
  if (m) {
    chooseEventOption(g, m, 'selbst');
    ok(kitPlanOf(g)?.mode === 'own', 'Plan nicht „selbst“');
    const mine = { primary: '#12a3c4', secondary: '#f2f2f2', pattern: 'solid' as const, style: 'streifen' as const, count: 5, cut: 'crew' as const };
    setOwnKit(g, 'home', mine);
    let guard = 0;
    while (!CalendarEngine.isSeasonOver(g.calendar) && guard++ < 400) processDay(g, HEADLESS_UI);
    startNextSeason(g);
    if (g.briefing) g.briefing.pending = undefined;
    guard = 0;
    while (!pendingKitLaunch(g) && guard++ < 90) processDay(g, HEADLESS_UI);
    const rec = pendingKitLaunch(g);
    ok(rec, 'keine Vorstellung');
    if (rec) {
      const club = g.clubs[g.managedClubId];
      console.log(`Vorstellung ${g.calendar.currentDate} · eigen ${rec.own} · Heim ${rec.kits[0].score} % – ${rec.kits[0].text}`);
      ok(rec.own === true, 'nicht als eigener Entwurf markiert');
      ok(club.kits?.home?.primary === mine.primary, 'eigenes Heimtrikot nicht übernommen');
      const shop = ensureMerchShop(g);
      ok(shop?.kitAppeal !== undefined && Math.abs(shop!.kitAppeal! - kitAppealOf(rec.kits[0].score, rec.kits.reduce((a: number, k: any) => a + k.score, 0) / rec.kits.length)) < 1e-9, 'Zugkraft im Fanshop nicht gesetzt');
      ok(!kitPlanOf(g), 'Plan nach der Vorstellung nicht geleert');
    }
  }
}
ok(kitAppealOf(90, 90) > kitAppealOf(50, 50) && kitAppealOf(50, 50) > kitAppealOf(20, 20), 'Zugkraft nicht steigend');
console.log(fails ? `Trikotplan: ${fails} Fehler` : 'Trikotplan: alles in Ordnung');
process.exit(fails ? 1 : 0);
