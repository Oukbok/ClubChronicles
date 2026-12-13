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
