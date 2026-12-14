// Helfer für Oberflächentests der Stadionseite (3D-Modell, views/club/stadium/Stadium3D.tsx):
// Das Canvas trägt den Betrachter als `canvas.stadium`; `screenOf` liefert einen sichtbaren Punkt eines
// Blocks oder Platzes, den die Maus dann wirklich anklickt.
export async function waitStadium(page, timeout = 30000) {
  await page.waitForSelector('.s3d-canvas[data-state="ready"][data-frames]', { timeout });
}
/** Klickt einen Block ({ block: 'main_m' }) oder Platz ({ venue: 'catering' }) an. Gibt false zurück, wenn er nicht sichtbar oder gesperrt ist. */
export async function clickStadium(page, target) {
  await waitStadium(page);
  const p = await page.evaluate((t) => document.querySelector('.s3d-canvas').stadium.screenOf(t), target);
  if (!p) return false;
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(150);
  return true;
}
/** Die 14 Blöcke in der Reihenfolge der Seiten. */
export const BLOCKS = ['main_n', 'main_m', 'main_s', 'opp_n', 'opp_m', 'opp_s', 'north_w', 'north_e', 'south_w', 'south_e', 'curve_nw', 'curve_ne', 'curve_sw', 'curve_se'];

/** Stadion-Planer: in der Wert-Kachel `label` (PlanTiles.tsx) mit ‹ › bis zum Wert `text` blättern (Groß-/Kleinschreibung egal). */
export async function pickTile(scope, label, text) {
  const tile = scope.locator(`.pt-tile[data-label="${label}"]`).first();
  await tile.waitFor({ timeout: 1500 });
  const want = text.toLowerCase();
  for (let dir of ['next', 'prev']) {
    for (let k = 0; k < 8; k++) {
      if ((await tile.locator('.pt-val').innerText()).trim().toLowerCase() === want) return;
      const b = tile.locator('.pt-arrow').nth(dir === 'next' ? 1 : 0);
      if (!(await b.isEnabled())) break;
      await b.click(); await scope.page().waitForTimeout(120);
    }
  }
  if ((await tile.locator('.pt-val').innerText()).trim().toLowerCase() !== want) throw new Error(`${label}: Wert „${text}“ nicht gefunden`);
}
