// =============================================================================
// STADION IN FOTOQUALITÄT – OBERFLÄCHEN IM SPIEL (Wunsch Pascal 16.12.2026: alle
// Stadien in der Qualität der Probe-Tribüne). Legt die gerechneten Karten aus
// pbr.ts (Farbe, Rauheit, Normalen) auf die Materialien eines Stadions der
// hohen Grafikstufe: Sichtbeton der Stufen, Decks und Wände, verzinkter Stahl,
// Fertigteil-Fassaden und Blech bekommen Rauheit und Relief, die Sitze glatte
// Schalen aus Kunststoff. Die Farben bleiben in palette.ts (Karten sind hell
// und werden mit der Materialfarbe multipliziert). Die Karten werden einmal je
// Ansicht gerechnet und für jedes neu gebaute Modell wiederverwendet; viewer.ts
// ruft `apply` direkt nach dem Aufbau, also vor dem Vorübersetzen der Shader.
// =============================================================================
import { Vector2, type MeshStandardMaterial } from 'three';
import type { Mat } from '../palette';
import { concrete, galvanized, meadow, plastic, setRepeat, type Maps } from './pbr';

/** Sichtbeton: Kachelgröße in Metern und Stärke des Reliefs. */
const CONCRETE: Partial<Record<Mat, { m: number; n: number }>> = {
  concrete: { m: 4, n: 0.8 }, terrace: { m: 4, n: 0.7 }, deck: { m: 4, n: 0.6 }, soffit: { m: 4, n: 0.6 }, wall: { m: 5, n: 0.6 },
};
/** Flächen, die ihr Kachelbild (Fugen, Ziegel, Rippen) behalten und nur Rauheit und Relief dazubekommen. */
const RELIEF: Partial<Record<Mat, 'con' | 'gal'>> = { facade: 'con', fascia: 'con', plaster: 'con', brick: 'con', shell: 'con', clad: 'gal', cladClub: 'gal', cladDark: 'gal', roof: 'gal', roofDark: 'gal' };
const METAL: Mat[] = ['steel', 'scaffold', 'crane'];
const SEATS: Mat[] = ['seat', 'seatComfort', 'seatBusiness', 'seatMain', 'seatOpp', 'seatNorth', 'seatSouth', 'seatCurve', 'seatTextMain', 'seatTextOpp', 'seatVip'];

/** Karten einmal je Sitzung rechnen und über alle Ansichten wiederverwenden (Messung 16.12.2026: 1024er Beton kostete 360 ms in set()). */
let cache: { con: Maps; gal: Maps; pla: Maps; mea: Maps } | null = null;
export class HifiSurfaces {
  private con?: Maps; private gal?: Maps; private pla?: Maps; private mea?: Maps;
  constructor(private aniso: number) {}
  private maps() {
    if (!this.con && cache) ({ con: this.con, gal: this.gal, pla: this.pla, mea: this.mea } = cache);
    if (!this.con) {
      // Ton 1,12: Mittel der Karte ≈ 0,96, damit die Palettenfarbe kaum dunkler wird
      this.con = concrete(512, 11, 1.12); setRepeat(this.con, 4);
      this.gal = galvanized(512, 31); setRepeat(this.gal, 2);
      this.pla = plastic(256, 43); setRepeat(this.pla, 0.5);
      this.mea = meadow(1024, 53); setRepeat(this.mea, 12);
      for (const m of [this.con, this.gal, this.pla, this.mea]) for (const t of [m.color, m.rough, m.normal]) t.anisotropy = this.aniso;
      cache = { con: this.con, gal: this.gal, pla: this.pla, mea: this.mea };
    }
    return { con: this.con, gal: this.gal!, pla: this.pla!, mea: this.mea! };
  }
  apply(mats: Record<Mat, MeshStandardMaterial>) {
    const { con, gal, pla, mea } = this.maps();
    // Gründächer: Wiese statt glatter grüner Fläche (Farbe kommt aus der Karte)
    const green = mats.roofGreen;
    if (green) { green.map = mea.color; green.roughnessMap = mea.rough; green.normalMap = mea.normal; green.normalScale = new Vector2(1, 1); green.color.set('#ffffff'); green.roughness = 1; green.metalness = 0; }
    for (const [m, c] of Object.entries(CONCRETE) as [Mat, { m: number; n: number }][]) {
      const mat = mats[m]; if (!mat) continue;
      mat.map = con.color; mat.roughnessMap = con.rough; mat.normalMap = con.normal; mat.normalScale = new Vector2(c.n, c.n);
      mat.bumpMap = null; mat.roughness = 1; mat.metalness = 0;
    }
    for (const [m, k] of Object.entries(RELIEF) as [Mat, 'con' | 'gal'][]) {
      const mat = mats[m]; if (!mat) continue;
      const src = k === 'con' ? con : gal;
      mat.roughnessMap = src.rough; mat.normalMap = src.normal; mat.normalScale = new Vector2(0.45, 0.45);
      // Blech: Karte ≈ 0,42 → leicht matt (sonst spiegelt die Sonne als weißer Fleck)
      mat.roughness = k === 'con' ? 1 : 1.35;
    }
    for (const m of METAL) {
      const mat = mats[m]; if (!mat) continue;
      mat.map = gal.color; mat.roughnessMap = gal.rough; mat.normalMap = gal.normal; mat.normalScale = new Vector2(0.3, 0.3);
      mat.roughness = 1; mat.metalness = Math.max(0.5, mat.metalness);
      // verzinkt hell wie in der Probe (statt Anthrazit)
      if (m === 'steel') mat.color.set('#b7bdc3');
    }
    // Sitzschalen sind gerundet: glatte Normalen statt Facetten, Kunststoff mit leichten Rauheitswolken
    for (const m of SEATS) {
      const mat = mats[m]; if (!mat) continue;
      mat.flatShading = false; mat.map = null; mat.roughnessMap = pla.rough; mat.normalMap = pla.normal; mat.normalScale = new Vector2(0.3, 0.3);
      mat.roughness = 1.1;
    }
  }
  /** Die Karten bleiben im Zwischenspeicher (nächstes Öffnen ohne Rechnen); three lädt sie bei Bedarf neu hoch. */
  dispose() { this.con = this.gal = this.pla = this.mea = undefined; }
}
