// Feste Fenstergrößen (Wunsch Pascal): öffnet jedes erreichbare Fenster, misst den Rahmen
// (getBoundingClientRect), bedient Reiter/Auswahl/Häkchen/Regler/Hover und meldet jede
// Größen- oder Lageänderung > 1 px. Dazu Seiten-Boxen (DashBox) beim Bedienen.
//   npm run build && node tests/popup-size.mjs [ordner]      (npm run test:popups)
//   Spielstand: Vorlage „Test 1990“, anderer mit SAVE=…; nur eine Größe mit VIEW=1366x768
//   Nur einzelne Fenster: ONLY=profil,verein,…
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { serveDist, loadSave, probeWindow, closeAll, rectOf, openSkillPop } from './popup-probe.mjs';
import { BLOCKS, clickStadium, pickTile } from './stadium3d-click.mjs';

const outDir = process.argv[2] || 'test-output/popups';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const SAVE = process.env.SAVE || 'public/saves/test-1990.txt';
const VIEWS = process.env.VIEW ? [process.env.VIEW] : ['1920x1080', '1366x768'];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch();
const results = [];
const report = (r) => {
  const b = r.base && typeof r.base === 'object' ? `${r.base.w}×${r.base.h}` : r.base ?? '-';
  const st = !r.issues.length ? 'fest' : r.issues[0].startsWith('nicht') ? r.issues[0] : 'WÄCHST';
  console.log(`${r.view} ${r.name.padEnd(30)} ${String(b).padEnd(12)} ${st}${r.acted != null ? ` (${r.acted} Bedienschritte)` : ''}`);
  if (st === 'WÄCHST') for (const i of r.issues.slice(0, 6)) console.log('    ' + i);
};
const errors = [];
// Spielstand mit offenem Sponsorangebot (einmal je Lauf, nur bei Bedarf erzeugt).
let skillFile = null;
function skillSave() {
  if (skillFile) return skillFile;
  const out = `${outDir}/faehigkeitspunkt.txt`;
  execFileSync(process.execPath, ['scripts/run-ts.mjs', 'tests/skill-popup-prep.ts', SAVE, out], { stdio: 'inherit' });
  return (skillFile = out);
}
let sponsorFile = null;
async function sponsorSave() {
  if (sponsorFile) return sponsorFile;
  const out = `${outDir}/sponsor-angebot.txt`;
  execFileSync(process.execPath, ['scripts/run-ts.mjs', 'tests/sponsor-offer-prep.ts', SAVE, out], { stdio: 'inherit' });
  return (sponsorFile = out);
}

for (const view of VIEWS) {
  const [W, H] = view.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => errors.push(`${view} JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await loadSave(page, url(), SAVE);
  await closeAll(page);

  const nav = async (main, sub) => {
    await closeAll(page);
    await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
    await page.waitForTimeout(250);
    if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(400); }
  };
  const click = (sel, o) => page.locator(sel).first().click({ timeout: 3000, ...o });
  /** Klick nur, wenn es das Ziel (noch) gibt und es bedienbar ist. */
  const soft = async (sel) => { const l = page.locator(sel).first(); if (await l.count() && await l.isEnabled().catch(() => false)) await l.click({ timeout: 20000 }); };

  let switched = false; // Fall hat einen anderen Spielstand geladen → danach SAVE neu laden
  /** [kürzel, Rahmen, Öffnen, Optionen] */
  const CASES = [
    ['profil', '.pp2', async () => { await nav('Kader', 'Kader'); await page.locator('.app-main tbody tr[data-pid]').nth(3).click(); await page.waitForSelector('.pp2', { timeout: 5000 }); }],
    // Transfermarkt: Einfachklick wählt die Zeile (Infobox), Doppelklick öffnet das Profil.
    ['profil-fremd', '.pp2', async () => { await nav('Transfermarkt', 'Transfermarkt'); await page.locator('.app-main tr[data-pid], .app-main .rl-row[data-pid]').nth(2).dblclick(); }],
    ['kontextmenue', '.pcm', async () => { await nav('Kader', 'Kader'); await page.locator('.app-main tbody tr[data-pid]').nth(3).click({ button: 'right' }); }, { max: 0 }],
    ['verein', '.cmx-modal', async () => { await nav('Wettbewerbe', 'Liga'); await page.locator('.app-main .club-link').nth(2).click(); }],
    // Länderprofil (components/country/): Ländername in der Weltrangliste der Nationalteams.
    ['land', '.cnx-modal', async () => {
      await nav('Wettbewerbe', 'Nationalteams');
      await click('.app-main .tab:has-text("Weltrangliste")');
      await page.locator('.app-main .country-link').nth(4).click({ timeout: 3000 });
    }],
    ['gespraech', '.ptk-book', async () => { await nav('Kader', 'Kader'); await page.locator('.app-main tbody tr[data-pid]').nth(2).click(); await page.locator('.pp3-act2:has-text("Spielergespräch")').click(); }],
    // Verhandlungstisch (screens/negotiation/): Transfer – Vereinsgespräch; Regler/Umschalter + eine Runde.
    ['verhandlung', '.vt-root', async () => {
      await nav('Transfermarkt', 'Transfermarkt');
      await page.locator('.app-main tr[data-pid], .app-main .rl-row[data-pid]').nth(2).click({ button: 'right' });
      await page.locator('.pcm-item:has-text("Verhandl"), .pcm-item:has-text("Transfer")').first().click();
      await page.waitForSelector('.vt-root', { timeout: 4000 });
    }, { steps: [
      ['Raten', () => soft('.vt-root .vt-row[data-key="rates"] .seg3 button:nth-child(2)')],
      ['Angebot abgeben', () => soft('.vt-root .vt-send')],
      ['Ablöse fest', () => soft('.vt-root .vt-row[data-key="fee"] .vt-lockbtn')],
      ['Angebot abgeben 2', () => soft('.vt-root .vt-send')],
    ] }],
    // Leihe am Verhandlungstisch (screens/negotiation/LoanTalk.tsx): Transfers › Leihen › „Leihe anfragen“ bei einem Kandidaten,
    // sonst Rechtsklick im Transfermarkt. Umschalter (zusätzliche Zeilen) + eine Runde.
    ['leihtisch', '.vt-root', async () => {
      await nav('Transfermarkt', 'Leihen');
      const btn = page.locator('.app-main button:has-text("Leihe"):has-text("anfragen"):not([disabled])');
      if (await btn.count()) await btn.first().click();
      else {
        await nav('Transfermarkt', 'Transfermarkt');
        await page.locator('.app-main tr[data-pid], .app-main .rl-row[data-pid]').nth(14).click({ button: 'right' });
        await click('.pcm-item:has-text("Leihe anfragen")');
      }
      await page.waitForSelector('.vt-root', { timeout: 4000 });
    }, { steps: [
      ['Gehalt 100 %', () => soft('.vt-root .vt-row[data-key="share"] .seg3 button:nth-child(4)')],
      ['Einsatzgarantie', () => soft('.vt-root .vt-row[data-key="minApps"] .seg3 button:nth-child(3)')],
      ['Angebot abgeben', () => soft('.vt-root .vt-send')],
      ['Gegenvorschlag', () => soft('.vt-root button:has-text("Gegenvorschlag übernehmen")')],
      ['Angebot abgeben 2', () => soft('.vt-root .vt-send')],
    ] }],
    // Vertragsverlängerung: Rechtsklick › „Vertrag verlängern“.
    ['verhandlungstisch', '.vt-root', async () => {
      await nav('Kader', 'Kader');
      await page.locator('.app-main tbody tr[data-pid]').nth(4).click({ button: 'right' });
      await click('.pcm-item:has-text("Vertrag verlängern")');
      await page.waitForSelector('.vt-root', { timeout: 4000 });
    }, { steps: [
      // Je nach Spieler ist nach dem ersten Angebot schon Schluss (angenommen): fehlende Knöpfe sind dann kein Fehler.
      ['Zusage', () => soft('.vt-root .vt-chip')],
      ['Angebot machen', () => soft('.vt-root .vt-send')],
      ['Forderung übernehmen', () => soft('.vt-root button:has-text("Forderung übernehmen")')],
      ['Angebot machen 2', () => soft('.vt-root .vt-send')],
    ] }],
    ['spielersuche', '.ps-panel', async () => { await nav('Transfermarkt', 'Transfermarkt'); await click('.dchip:has-text("Spieler suchen")'); }],
    ['transferbilanz', '.tw-panel', async () => { await nav('Transfermarkt', 'Transfermarkt'); await click('.dchip:has-text("Transferbilanz")'); }],
    ['budget', '.bud-modal', async () => { await nav('Finanzen', 'Budget'); await click('button:has-text("Budget anpassen")'); }],
    ['briefing', '.bfw', async () => { await nav('Zentrale', 'Briefing'); await click('.bf2-link:has-text("Ganzes Briefing")'); }],
    ['chronik', '.chm-modal', async () => { await nav('Wettbewerbe', 'Liga'); await click('.tn-sub-item:has-text("Fußball-Chronik")'); }],
    ['gala', '.gb-root', async () => { await nav('Wettbewerbe', 'Auszeichnungen'); await page.locator('.app-main button.rl-row[title*="Gala"] .rl-rank').first().click(); }, { max: 0 }],
    ['auslosung', '.dr-root', async () => { await nav('Wettbewerbe', 'Pokal'); await click('.app-main .cmp-chips button:has-text("Runden")').catch(() => {}); await page.waitForTimeout(300); await click('.app-main .dchip:has-text("Auslosung")'); await page.waitForTimeout(600); }],
    ['trainingslager', '.cp-modal', async () => { await nav('Training', 'Trainingslager'); await click('.cp-plan-btn'); }],
    // Neuer Fähigkeitspunkt (views/private/SkillPointModal.tsx): Stand mit Vormerkung, Fenster nur mit window.__FM_SKILLPOP__.
    ['faehigkeitspunkt', '.skp-modal', async () => {
      await page.addInitScript(() => { window.__FM_SKILLPOP__ = true; });
      await loadSave(page, url(), skillSave()); switched = true;
      await openSkillPop(page);
      await page.waitForSelector('.skp-modal', { timeout: 5000 });
    }, { steps: [
      ['Münze für Stufe wählen', () => soft('.skp-modal .pcb-row:not([disabled])')],
      ['Münze ins Stufenfeld', () => soft('.skp-modal .scs-slot.armed')],
      ['Level setzen', () => soft('.skp-modal .msk-plus:not([disabled])')],
      ['Münze wählen', () => soft('.skp-modal .pcb-row:not([disabled])')],
      ['Münze einsetzen', () => soft('.skp-modal .msu-row.armed')],
    ] }],
    ['sponsor-karte', '.sp3-card', async () => { await nav('Finanzen', 'Sponsoring'); await page.locator('.app-main [data-sp^="deal:"], .app-main [data-sp^="offer:"], .app-main [data-sp^="st:"]').first().click(); }],
    // Sponsor am Verhandlungstisch (screens/negotiation/SponsorTalk.tsx): Knopf „Verhandeln“ an einem Angebot.
    // Liegt keins vor (Vorlage 1978: alle Flächen vergeben), wird ein lokaler Vertrag aufgelöst – dann melden sich Interessenten.
    ['sponsor-verhandlung', '.vt-root', async () => {
      await nav('Finanzen', 'Sponsoring');
      const talkBtn = '.app-main .sp3-oact button:has-text("Verhandeln")';
      for (const t of ['Hauptsponsor', 'Pyramide', 'Banden']) {
        await page.locator(`.sp3-tabs .tab:has-text("${t}")`).first().click().catch(() => {});
        await page.waitForTimeout(200);
        if (await page.locator(talkBtn).count()) break;
      }
      if (!(await page.locator(talkBtn).count())) {
        await page.locator('.sp3-tabs .tab:has-text("Pyramide")').first().click();
        await page.locator('.app-main [data-sp^="deal:"]').first().click();
        await click('.sp3-card button:has-text("Vertrag auflösen")');
        await click('.sp3-card button:has-text("Ja, auflösen")');
        await page.waitForTimeout(300);
      }
      await page.locator(talkBtn).first().click();
      await page.waitForSelector('.vt-root[data-kind="sponsor"]', { timeout: 4000 });
    }, { steps: [
      ['Laufzeit', () => soft('.vt-root .vt-row[data-key="years"] .seg3 button:nth-child(2)')],
      ['Forderung stellen', () => soft('.vt-root .vt-send')],
      ['Angebot übernehmen', () => soft('.vt-root button:has-text("Angebot übernehmen")')],
      ['Forderung stellen 2', () => soft('.vt-root .vt-send')],
    ] }],
    ['spielbericht', '.mrs', async () => { await nav('Aufstellung', 'Spielplan'); await click('.app-main :is(.fxp-rep, .dchip):has-text("Bericht")'); }],

    ['einstellungen', '.stw', async () => { await closeAll(page); await click('.hd-gear'); await click('.menu-dd-item:has-text("Einstellungen")'); }],
    ['erfolge', '.stw.ach', async () => { await closeAll(page); await click('.hd-gear'); await click('.menu-dd-item:has-text("Erfolge")'); }, { steps: [
      ['Gruppe Titel', () => soft('.ach-tab[data-grp="titles"]')],
      ['Gruppe Zeitreise', () => soft('.ach-tab[data-grp="history"]')],
    ] }],
    ['speichern', '.svb', async () => { await closeAll(page); await click('.hd-gear'); await click('.menu-dd-item:has-text("Speichern")'); }],
    ['vereinseditor', '.ce-modal', async () => { await nav('Verein', 'Verein'); await click('.vd-kits-btn'); }],
    ['trainerteam', '.vt-root', async () => { await nav('Training', 'Trainerteam'); await page.locator('.sf-table tbody tr button:has-text("Verhandeln")').first().click({ timeout: 3000 }); await page.waitForSelector('.vt-root', { timeout: 4000 }); }, { steps: [
      ['Laufzeit', () => soft('.vt-root .vt-row[data-key="years"] .seg3 button:nth-child(3)')],
      ['Angebot machen', () => soft('.vt-root .vt-send')],
      ['Forderung übernehmen', () => soft('.vt-root button:has-text("Forderung übernehmen")')],
      ['Angebot machen 2', () => soft('.vt-root .vt-send')],
    ] }],
    ['stadion-planer', '.spl.pln', async () => {
      await nav('Verein', 'Stadion');
      await page.locator('.sv-bar .sv-plan-btn').click({ timeout: 60000 });
    }, { steps: [
      ['Schritt Tribünen', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['Gegengerade öffnen', () => page.locator('.spl.pln .spk-st[data-stand=\"opposite\"]').first().click({ timeout: 20000 })],
      ['größer', () => soft('.spl.pln .pln-stand.open button[aria-label="Tribüne größer"]')],
      ['volles Dach', () => pickTile(page.locator('.spl.pln .pln-stand.open'), 'Dach', 'Volles Dach')],
      ['Tribüne im Modell', () => clickStadium(page, { block: 'north_w' })],
      ['größer 2', () => soft('.spl.pln .pln-stand.open button[aria-label="Tribüne größer"]')],
      ['Ecken', async () => { await page.locator('.spl.pln .spk-st[data-stand=\"corners\"]').first().click({ timeout: 20000 }); await pickTile(page.locator('.spl.pln .pln-stand.open'), 'Alle vier Kurven', 'Voll'); }],
      ['Schritt Ausstattung', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['Schritt Gestaltung', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['Schritt Bauablauf', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['Ausweichstadion', () => page.locator('.spl.pln .spl-modes button').nth(1).click({ timeout: 20000 })],
      ['Schritt Prüfen', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['Kredit', () => page.locator('.spl.pln .bc-fin button').nth(2).click({ timeout: 20000 })],
      ['zurück zum Anfang', () => page.locator('.spl.pln .pln-steps button').first().click({ timeout: 20000 })],
      ['verwerfen', () => soft('.spl.pln .bc-reset')],
    ] }],
    ['stadion-neubau', '.spl.pln', async () => {
      await nav('Verein', 'Stadion');
      await page.locator('.sv-bar .sv-plan-btn').click({ timeout: 60000 });
    }, { steps: [
      ['Neubau', () => soft('.spl.pln .pln-kinds button[data-kind="new"]')],
      ['Volles Dach', () => pickTile(page.locator('.spl.pln [data-sec="spec"]'), 'Dach', 'Volles Dach').catch(() => {})],
      ['Schritt Tribünen', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['Haupttribüne', () => page.locator('.spl.pln .spk-st[data-stand=\"main\"]').first().click({ timeout: 20000 })],
      ['größer', () => soft('.spl.pln .pln-stand.open button[aria-label="Tribüne größer"]')],
      ['Schritt Prüfen', () => page.locator('.spl.pln .pln-next').click({ timeout: 20000 })],
      ['zurück zum Anfang', () => page.locator('.spl.pln .pln-steps button').first().click({ timeout: 20000 })],
      ['verwerfen', () => soft('.spl.pln .bc-reset')],
    ] }],
    ['stadion-bausubstanz', '.sv-pop', async () => {
      await nav('Verein', 'Stadion');
      await page.locator('.sv-kpi-comfort').click({ timeout: 3000 });
    }, { steps: [] }],
    ['standards-reihenfolge', '.lu-takpop', async () => {
      await nav('Aufstellung', 'Aufstellung');
      await page.locator('button.lu-taker[data-taker="cornerL"]').click({ timeout: 3000 });
    }, { steps: [
      ['Leeren', () => page.locator('.lu-takpop button:has-text("Leeren")').click({ timeout: 1500 })],
      ['Drei Beste', () => page.locator('.lu-takpop button:has-text("Die drei Besten")').click({ timeout: 1500 })],
      ['Nach unten', () => page.locator('.lu-takpop .lu-takpop-mv button').nth(1).click({ timeout: 1500 })],
    ] }],
    ['taktik-speichern', '.tax-pop', async () => {
      await nav('Aufstellung', 'Taktik');
      await page.locator('[data-act="tactic-save"]').click({ timeout: 3000 });
    }, { steps: [
      ['Name', () => page.locator('.tax-pop-new input').fill('Test', { timeout: 1500 })],
      ['Speichern', () => page.locator('.tax-pop-new button').click({ timeout: 1500 })],
      ['Wieder öffnen', () => page.locator('[data-act="tactic-save"]').click({ timeout: 1500 })],
      ['Löschen', () => page.locator('.tax-pop-del').first().click({ timeout: 1500 })],
    ] }],
    ['taktik-laden', '.tax-pop', async () => {
      await nav('Aufstellung', 'Taktik');
      await page.locator('[data-act="tactic-load"]').click({ timeout: 3000 });
    }, { steps: [
      ['Liste scrollen', () => page.locator('.tax-pop-list').evaluate((e) => { e.scrollTop = 9999; })],
    ] }],
    ['taktik-erstellen', '.twz-modal', async () => {
      await nav('Aufstellung', 'Taktik');
      await page.locator('[data-act="tactic-wizard"]').click({ timeout: 3000 });
    }, { steps: [
      ['Grundidee', () => page.locator('.twz-idea:not([disabled])').nth(2).click({ timeout: 1500 })],
      ['Nur Empfohlene', () => page.locator('.twz-mid .seg3 button, .twz-mid [role="radio"]').nth(1).click({ timeout: 1500 })],
      ['Offensiv', () => page.locator('[data-act="wizard-next"]').click({ timeout: 1500 })],
      ['Formation wählen', () => page.locator('.twz-shape').nth(3).click({ timeout: 1500 })],
      ['Liste scrollen', () => page.locator('.twz-shapes').evaluate((e) => { e.scrollTop = 9999; })],
      ['Defensiv', () => page.locator('[data-act="wizard-next"]').click({ timeout: 1500 })],
      ['Form gegen den Ball', () => page.locator('.twz-shape').nth(2).click({ timeout: 1500 })],
    ] }],
    ['taktik-anweisung', '.tip-modal', async () => {
      await nav('Aufstellung', 'Taktik');
      await page.locator('.tix[data-instr="pressing"] .tix-open').click({ timeout: 3000 });
    }, { steps: [
      ['Stufe wählen', () => page.locator('.tip-opt:not(.locked)').first().click({ timeout: 1500 })],
      ['Andere Anweisung', () => page.locator('.tip-g').last().click({ timeout: 1500 })],
    ] }],
    ['taktik-spieler', '.tpp-modal', async () => {
      await nav('Aufstellung', 'Taktik');
      await page.locator('.tsp-pitch .shp-dot').nth(4).click({ timeout: 3000 });
    }, { steps: [
      ['Gegen den Ball', () => page.locator('.tpp-modal .tpp-phase-b[data-phase="gegen"]').click({ timeout: 1500 })],
      ['Anderer Spieler', () => page.locator('.tpp-modal .tax-slot').nth(2).click({ timeout: 1500 })],
    ] }],
    ['stadion-umfeld', '.sv-pop', async () => {
      await nav('Verein', 'Stadion');
      // Kassenhäuschen springt zum Kartenverkauf, ausgegraute Gebäude (andere Ansicht) sind nicht klickbar.
      await clickStadium(page, { venue: 'catering' });
    }],
    // Mitarbeitermarkt (views/training/staff/StaffMarketModal.tsx): Filter umschalten, Zeile wählen.
    ['mitarbeitermarkt', '.ts-market', async () => {
      await nav('Training', 'Trainerteam'); await page.locator('.ts-marketbtn').click();
      await page.waitForSelector('.ts-market', { timeout: 5000 });
      await page.locator('.ts-market .tr4-tab:has-text("Nur vereinslos")').click(); await page.waitForTimeout(300);
      await page.locator('.ts-market .ts-mtable .tr4-row.click').nth(3).click(); await page.waitForTimeout(300);
    }],
    ['vorschau', '.pm-root', async () => {
      await closeAll(page);
      for (let k = 0; k < 60 && !(await page.locator('.pm-root').count()); k++) {
        if (await page.locator('.hd-continue.pm-next').count()) { await click('.hd-continue.pm-next'); break; }
        if (await page.locator('.modal-overlay, .rv-overlay, .gb-root, .tw-panel, .dr-root, .cr-root').count()) { await closeAll(page); continue; }
        if (!(await page.locator('.hd-continue.running').count())) await page.locator('.hd-continue').first().click({ timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(2000);
      }
    }, { max: 12 }],
    ['textmodus-wechsel', '.tm-cs', async () => {
      if (!(await page.locator('.tm-cs').count())) {
        if (!(await page.locator('.tm-root, .ms-root').count())) {
          if (!(await page.locator('.pm-root').count()) && await page.locator('.hd-continue.pm-next').count()) await click('.hd-continue.pm-next');
          await click('.pm-root button:has-text("Textmodus")'); await page.waitForTimeout(1500);
        }
        await page.locator('.tm-rpanel .tm-tabs >> text=Team').first().click({ timeout: 3000 }).catch(() => {});
        await click('.tm-change-btn');
      }
    }, { max: 30, steps: [1, 0].map((i) => [`Reiter ${i + 1}`, () => page.locator('.tm-cs-tabs > button').nth(i).click({ timeout: 1500 })]) }],
  ];

  // Seiten-Boxen: Chips/Reiter in DashBoxen dürfen die Box nicht wachsen lassen.
  const PAGES = [['Kader', 'Kader'], ['Kader', 'Kabine'], ['Finanzen', 'Budget'], ['Finanzen', 'Sponsoring'], ['Wettbewerbe', 'Liga'], ['Wettbewerbe', 'Pokal'],
    ['Transfermarkt', 'Transfermarkt'], ['Training', 'Trainingsplan'], ['Jugend', 'Jugendwettbewerbe'], ['Verein', 'Kartenverkauf'], ['Finanzen', 'Fanartikel'], ['Verein', 'Erfolge'], ['Training', 'Trainerteam'], ['Verein', 'Mitarbeiter'], ['Aufstellung', 'Taktik']];
  if (!ONLY || ONLY.includes('seiten')) for (const [m, s] of PAGES) {
    const issues = [];
    try {
      await nav(m, s);
      const boxes = () => page.evaluate(() => [...document.querySelectorAll('.app-main .dbox')].map((b) => { const r = b.getBoundingClientRect(); return `${Math.round(r.width)}×${Math.round(r.height)}`; }).join(' '));
      const base = await boxes();
      const chips = page.locator('.app-main .dbox .dchip, .app-main .dbox .tab, .app-main .dbox .seg-btn, .app-main .dbox .seg3 > button, .app-main .dbox input[type=checkbox]');
      const n = Math.min(await chips.count(), 14);
      for (let i = 0; i < n; i++) {
        const c = chips.nth(i);
        const txt = (await c.innerText().catch(() => '')).trim().slice(0, 24);
        if (/anpassen|suchen|bilanz|planen|auslosung|öffnen/i.test(txt)) continue;
        await c.click({ timeout: 1200 }).catch(() => {});
        await page.waitForTimeout(150);
        if (await page.locator('.modal-overlay, .pcm-layer, .dr-root').count()) { await closeAll(page); continue; }
        const now = await boxes();
        // andere Boxenzahl = anderer Reiter/andere Ansicht (eigenes Raster), kein Wachsen
        if (now !== base && now.split(' ').length === base.split(' ').length) issues.push(`„${txt}“: Boxen ${base} → ${now}`);
      }
    } catch (e) { issues.push('nicht erreichbar: ' + e.message.split('\n')[0]); }
    results.push({ view, name: `seite ${m} › ${s}`, base: 'Boxen', issues });
    report(results[results.length - 1]);
  }
  for (const [name, frame, open, opts] of CASES) {
    if (ONLY && !ONLY.includes(name)) continue;
    let res;
    try {
      res = await probeWindow(page, name, frame, open, opts ?? {});
      if (res.base) await page.screenshot({ path: `${outDir}/${view}_${name}.png` });
    } catch (e) { if (process.env.DEBUG) console.log(e.message); res = { name, base: null, issues: ['nicht geöffnet: ' + e.message.split('\n')[0]] }; }
    results.push({ view, ...res });
    report({ view, ...res });
    await closeAll(page);
    if (switched) { switched = false; await loadSave(page, url(), SAVE); await closeAll(page); }
  }

  await page.close();
}

let bad = 0;
for (const r of results) if (r.issues.length && !r.issues[0].startsWith('nicht')) bad++;
console.log('\nNicht geöffnet: ' + (results.filter((r) => r.issues[0]?.startsWith('nicht')).map((r) => r.view + ' ' + r.name).join(', ') || 'keine'));
for (const e of errors.slice(0, 10)) console.log(e);
console.log(`\n${bad} Fenster/Seiten mit Größenänderung, ${errors.length} JS-Fehler. Screenshots: ${outDir}/`);
await browser.close();
server.close();
process.exit(bad || errors.length ? 1 : 0);
