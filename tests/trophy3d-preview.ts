// Vorschau aller 3D-Pokale (tests/trophy3d-shots.mjs): je Form ein Standbild je Epoche.
import { TROPHY_DESIGNS, trophyDesignLabel } from '../src/trophy3d/designs';
import { trophyStill } from '../src/trophy3d/viewer';

const YEARS = [1980, 1998, 2015];
(async () => {
  const root = document.getElementById('root')!;
  const only = new URLSearchParams(location.search).get('years');
  const years = only ? only.split(',').map(Number) : YEARS;
  for (const id of TROPHY_DESIGNS) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.innerHTML = `<b>${trophyDesignLabel(id)}</b><small>${id}</small>`;
    const row = document.createElement('div');
    for (const y of years) { const img = document.createElement('img'); img.src = await trophyStill(id, y, 200, 260); row.appendChild(img); }
    cell.appendChild(row);
    root.appendChild(cell);
  }
  document.body.dataset.done = '1';
})();
