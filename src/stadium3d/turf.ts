// =============================================================================
// STADION IN 3D – RASEN (Wunsch Pascal 14.12.2026: realistischer Rasen). Foto-
// Textur „Grass 005“ von ambientCG (CC0, ambientcg.com/view?id=Grass005), auf
// 1024 px verkleinert: Farbe + Normalen in `assets/stadium3d/surfaces/`.
// Das gezeichnete Feldbild (Mähstreifen, Linien, Laufbahn) bleibt die Grundlage;
// das Foto legt sich als Halmstruktur in zwei Maßstäben darüber (fein je 2 m,
// grob je 23 m gegen sichtbare Wiederholung), Linien bekommen nur einen Hauch.
// Die Normalenkarte sorgt für Licht auf den Halmen. Ohne Bilder: wie bisher.
// =============================================================================
import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2, type Texture } from 'three';

let base = 'assets/stadium3d/surfaces/';
/** Anderer Ablageort (Testseite). */
export const setSurfaceBase = (b: string) => { base = b; };
let color: Texture | null = null, normal: Texture | null = null;
/** Mittlere Helligkeit des Fotos (Rec. 709, linear gemessen 0,20): Detail = Foto / Mittel. */
const MEAN = 0.2;

/** Rasen-Material: `map` = Feldbild, Größe des Feldbilds in Metern. `onLoad`: Bild ist da (neu zeichnen). */
export function turfMaterial(map: Texture, w: number, h: number, aniso: number, onLoad: () => void): MeshStandardMaterial {
  const load = (f: string, srgb: boolean) => {
    const t = new TextureLoader().load(`${base}${f}`, onLoad);
    t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = SRGBColorSpace;
    return t;
  };
  color ??= load('grass-color.jpg', true);
  normal ??= load('grass-normal.jpg', false);
  const nrm = normal.clone(); nrm.repeat.set(w / 2, h / 2); nrm.needsUpdate = true;
  const mat = new MeshStandardMaterial({ map, roughness: 0.92, transparent: true, alphaTest: 0.5, normalMap: nrm, normalScale: new Vector2(0.6, 0.6) });
  const grass = color;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrass = { value: grass };
    sh.uniforms.uSize = { value: new Vector2(w, h) };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D uGrass; uniform vec2 uSize;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 m = vMapUv * uSize;
  vec3 fine = texture2D(uGrass, m / 2.0).rgb;
  vec3 coarse = texture2D(uGrass, m / 23.0 + 0.37).rgb;
  float lf = dot(fine, vec3(0.2126, 0.7152, 0.0722)) / ${MEAN.toFixed(3)};
  float lc = dot(coarse, vec3(0.2126, 0.7152, 0.0722)) / ${MEAN.toFixed(3)};
  // Farbe des Fotos leicht mitnehmen (Halme gelblich/bläulich), Helligkeit aus beiden Maßstäben
  vec3 tint = fine / max(dot(fine, vec3(0.2126, 0.7152, 0.0722)), 0.02) * 0.35 + 0.65;
  vec3 det = tint * pow(clamp(lf, 0.3, 2.0), 1.25) * mix(1.0, clamp(lc, 0.55, 1.5), 0.6);
  float g = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 8.0, 0.0, 1.0);
  diffuseColor.rgb *= mix(vec3(1.0), det, max(g, 0.3));
}`);
  };
  mat.customProgramCacheKey = () => 'turf2';
  return mat;
}
