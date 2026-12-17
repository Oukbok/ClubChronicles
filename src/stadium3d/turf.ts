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
const waiting: (() => void)[] = [];
/** Foto und Normalen einmal laden; jeder Wartende wird nach dem Laden einmal benachrichtigt. */
function photos(aniso: number, onLoad: () => void): [Texture, Texture] {
  const ready = (t: Texture | null) => !!(t?.image as { width?: number } | undefined)?.width;
  if (!ready(color) || !ready(normal)) waiting.push(onLoad);
  const done = () => { if (ready(color) && ready(normal)) for (const f of waiting.splice(0)) f(); };
  const load = (f: string, srgb: boolean) => {
    const t = new TextureLoader().load(`${base}${f}`, done);
    t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = SRGBColorSpace;
    return t;
  };
  color ??= load('grass-color.jpg', true);
  normal ??= load('grass-normal.jpg', false);
  return [color, normal];
}

export function turfMaterial(map: Texture, w: number, h: number, aniso: number, onLoad: () => void): MeshStandardMaterial {
  const [color, normal] = photos(aniso, onLoad);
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

/**
 * Rasen außerhalb des Spielfelds (Wunsch Pascal 15.12.2026: hochwertigere Textur überall, wo Rasen ist):
 * Wiese, Böschungen, Gärten und der Boden der Landschaft bekommen dieselbe Fotostruktur wie das Feld,
 * in Weltkoordinaten (unabhängig von den Kachel-Koordinaten der Flächen) in drei Maßstäben – Halme je 2,5 m,
 * Wuchs je 31 m, große Wolken je 170 m gegen Wiederholung –, dazu Licht auf den Halmen aus der Normalenkarte.
 * `rough` = Wiese (kräftigere Flecken), sonst gepflegter Rasen.
 */
export function grassDetail(mat: MeshStandardMaterial, aniso: number, onLoad: () => void, rough = true, stripe = 0) {
  const [grass, nrm] = photos(aniso, onLoad);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrass = { value: grass };
    sh.uniforms.uGrassN = { value: nrm };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uGrass; uniform sampler2D uGrassN; varying vec3 vGW;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 m = vGW.xz;
  vec3 fine = texture2D(uGrass, m / 2.5).rgb;
  vec3 mid = texture2D(uGrass, m / 31.0 + 0.37).rgb;
  vec3 big = texture2D(uGrass, m / 170.0 + 0.71).rgb;
  float L = 1.0 / ${MEAN.toFixed(3)};
  float lf = dot(fine, vec3(0.2126, 0.7152, 0.0722)) * L;
  float lm = dot(mid, vec3(0.2126, 0.7152, 0.0722)) * L;
  float lb = dot(big, vec3(0.2126, 0.7152, 0.0722)) * L;
  vec3 tint = fine / max(dot(fine, vec3(0.2126, 0.7152, 0.0722)), 0.02) * 0.12 + 0.88;
  vec3 det = tint * pow(clamp(lf, 0.3, 2.0), 1.15) * mix(1.0, clamp(lm, 0.6, 1.45), ${rough ? '0.55' : '0.45'}) * mix(1.0, clamp(lb, 0.7, 1.3), ${rough ? '0.6' : '0.35'});
  // nur Flächen, die nach oben zeigen (Böschungen ja, Kanten von Kästen kaum)
  vec3 cw = cross(dFdx(vGW), dFdy(vGW)); // abgesichert: 0 in streifend gesehenen Bildpunkten (safeNormals.ts)
  float up = dot(cw, cw) > 1e-30 ? smoothstep(0.35, 0.8, abs(normalize(cw).y)) : 1.0;
  diffuseColor.rgb *= mix(vec3(1.0), det, up);
  ${stripe ? `// Mähstreifen im Park: hell/dunkel im Wechsel, weicher Übergang
  float sw = smoothstep(0.22, 0.28, abs(fract(vGW.x / ${(stripe * 2).toFixed(1)}) - 0.5));
  diffuseColor.rgb *= mix(1.0, mix(0.9, 1.06, sw), up);` : ''}
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 tn = texture2D(uGrassN, vGW.xz / 2.5).xyz * 2.0 - 1.0;
  normal = normalize(normal + (viewMatrix * vec4(tn.x * 0.55, 0.0, -tn.y * 0.55, 0.0)).xyz);
}`);
  };
  mat.customProgramCacheKey = () => `grass-${rough ? 'wild' : 'kept'}-${stripe}`;
  mat.needsUpdate = true;
}
