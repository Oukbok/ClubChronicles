// =============================================================================
// STADION IN 3D – BEWEGUNG DER FANS IM SHADER. Zehntausende Figuren, Schals und
// Fahnen bewegen sich ohne Rechenarbeit auf dem Prozessor: Jede Instanz trägt
// eine kleine Zahl `aFan` (0 = Zuschauer, 1 = Heimkurve, 2 = Gästeblock), die
// Grafikkarte rechnet daraus Hüpfen, Wippen, Wehen und Schwenken. Gesteuert
// wird alles über wenige gemeinsame Werte (`FanUniforms`), die stadium3d/fans.ts
// je Bild setzt (Zeit, Torjubel der Heim- oder Gästefans, Gesang).
// =============================================================================
import { InstancedBufferAttribute, InstancedMesh, Material } from 'three';

export interface FanUniforms {
  uTime: { value: number };
  /** Torjubel 0–1 der Heimkurve (1) und des Gästeblocks (2); klingt von selbst ab. */
  uJumpHome: { value: number }; uJumpAway: { value: number };
  /** Gesang/Wippen in der Kurve (0–1), auch ohne Tor. */
  uSing: { value: number };
}
export const fanUniforms = (): FanUniforms => ({ uTime: { value: 0 }, uJumpHome: { value: 0 }, uJumpAway: { value: 0 }, uSing: { value: 0.5 } });

/** Je Instanz: zu welchem Block gehört sie (0/1/2). */
export function setFanSide(m: InstancedMesh, sides: ArrayLike<number>) {
  m.geometry.setAttribute('aFan', new InstancedBufferAttribute(new Float32Array(sides), 1));
}

const HEAD = /* glsl */ `
uniform float uTime; uniform float uJumpHome; uniform float uJumpAway; uniform float uSing;
attribute float aFan;
float fanPhase() { return fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831; }
float fanLift() {
  float ph = fanPhase();
  float j = aFan > 1.5 ? uJumpAway : aFan > 0.5 ? uJumpHome : max(uJumpHome, uJumpAway) * 0.25;
  float hop = max(0.0, sin(uTime * 8.5 + ph)) * 0.38 * j;
  float sing = aFan > 0.5 ? (0.5 + 0.5 * sin(uTime * 4.2 + ph * 0.15)) * 0.07 * uSing : 0.0;
  return hop + sing;
}
`;

/**
 * Hängt das Hüpfen an ein Material. `kind`:
 *  - `body` – ganze Figur hebt sich (Rumpf, Kopf, Arme, Schal, Tafel),
 *  - `cloth` – Fahnentuch weht (Ausschlag wächst mit dem Abstand zur Stange, lokales x),
 *  - `swing` – wie `cloth`, dazu schwenkt die ganze Fahne um den Fuß der Stange (Torjubel stärker).
 * Die Verschiebung wird durch die Skalierung der Instanz geteilt, damit sie in Metern bleibt.
 */
export function fanMaterial<T extends Material>(mat: T, u: FanUniforms, kind: 'body' | 'cloth' | 'swing' = 'body'): T {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let body = '';
    if (kind !== 'body') body += `
      float ph2 = fanPhase();
      float far = max(0.0, transformed.x);
      transformed.z += sin(transformed.x * 2.6 - uTime * 6.0 + ph2) * 0.16 * far + sin(transformed.y * 3.1 - uTime * 4.3) * 0.05 * far;`;
    if (kind === 'swing') body += `
      float jm = aFan > 1.5 ? uJumpAway : uJumpHome;
      float ang = sin(uTime * (1.6 + jm * 1.4) + ph2) * (0.55 + jm * 0.5) * (0.4 + uSing * 0.6);
      float c = cos(ang), s = sin(ang);
      transformed.xy = vec2(c * transformed.x - s * transformed.y, s * transformed.x + c * transformed.y);`;
    body += `
      float sy = max(0.001, length(instanceMatrix[1].xyz));
      transformed.y += fanLift() / sy;`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
  };
  // eigener Schlüssel je Art, damit three die Programme nicht verwechselt
  mat.customProgramCacheKey = () => `fan-${kind}`;
  return mat;
}
