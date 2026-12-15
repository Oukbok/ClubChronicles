// Bäume, Sträucher und Hecken des 3D-Stadions. Seit 15.12.2026 (Wunsch Pascal: „passende Vegetation, qualitativ
// hochwertig“) werden Pflanzen hier nur gemerkt (acc.plants) und in flora/instances.ts je Art als weiche, belaubte
// Modelle gezeichnet: Baumart nach Klima der Stadt und Ort (Park, Garten, Allee), Jahreszeit, Wind.
// Formen und Grüntöne hängen fest am Standort – das Bild bleibt bei jedem Öffnen gleich.
import { Acc, V } from './acc';
import type { Mat } from './palette';
import { floraContext } from './flora/instances';
import { pickTree, SPECIES, type Place, type TreeId } from './flora/species';

export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Zwanzigflächner: 12 Ecken, 20 Flächen
const T = (1 + Math.sqrt(5)) / 2, L = Math.hypot(1, T);
const ICO_V: V[] = ([[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]] as V[]).map((v) => [v[0] / L, v[1] / L, v[2] / L]);
const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

/** Materialien, die als belaubter Strauch gezeichnet werden (alles andere bleibt ein kantiger Haufen: Erde, Schutt). */
const LEAFY = new Set<Mat>(['tree', 'treeDark', 'treeLight', 'hedge', 'flowerRed', 'flowerYellow', 'flowerWhite', 'flowerPink', 'flowerViolet']);

/** Ballen um `c` (Spiel-Koordinaten, z oben): Radius `r` waagerecht, `rz` senkrecht. Laub wird ein weicher Strauch. */
export function blob(acc: Acc, m: Mat, c: V, r: number, rz: number, seed: number) {
  if (LEAFY.has(m)) { acc.plants.push({ kind: 'bush', x: c[0], y: c[1], z: c[2], r, rz, rot: hash(seed) * 6.283, v: Math.floor(hash(seed + 1) * 3), color: m }); return; }
  const p = ICO_V.map((v, i): V => { const k = 0.82 + hash(seed + i * 3.7) * 0.36; return [c[0] + v[0] * r * k, c[1] + v[1] * r * k, c[2] + v[2] * rz * k]; });
  for (const [i, j, k] of ICO_F) acc.tri(m, p[i], p[j], p[k]);
}
/** Kegel mit `n` Seiten, Spitze oben. */
export function cone(acc: Acc, m: Mat, c: V, r: number, h: number, n = 7, turn = 0) {
  const top: V = [c[0], c[1], c[2] + h];
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2, b = turn + ((i + 1) / n) * Math.PI * 2;
    acc.tri(m, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]], [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r, c[2]], top);
  }
}

export interface TreeOpts { /** feste Art (Allee) */ id?: TreeId; /** Ort: Park/Landschaft oder Garten; fehlt = aus der Größe (klein = Garten) */ place?: Place; /** Fußhöhe (Pflanzkübel) */ z?: number }
/**
 * Baum bei (x, y) mit Größe `s` (1 ≈ 9 m hoch bei einer mittelgroßen Art). Die Art kommt aus dem Klima der Stadt
 * (flora/species.ts): in Mitteleuropa Linde, Eiche, Ahorn, Birke, Fichte …, am Mittelmeer Pinie, Zypresse, Olive,
 * Platane, in den Tropen Palmen und Feigen.
 */
export function tree(acc: Acc, x: number, y: number, s: number, o: TreeOpts = {}) {
  const k = x * 0.731 + y * 1.913;
  const id = o.id ?? pickTree(floraContext().climate, o.place ?? (s < 0.6 ? 'garden' : 'park'), hash(k + 5));
  const h = 9 * s * (SPECIES[id].height / 13) * (0.9 + hash(k + 1) * 0.2);
  acc.plants.push({ kind: 'tree', id, x, y, z: o.z ?? 0, h, rot: hash(k + 2) * 6.283, v: Math.floor(hash(k + 3) * 3), tint: hash(k + 4) });
}
