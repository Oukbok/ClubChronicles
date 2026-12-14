// =============================================================================
// Trikot auf eine 3D-Figur legen (Spieler der Torszene oder Puppe der Vorschau)
// =============================================================================
// Erwartet Teile mit den Materialnamen shirt / shorts / socks (wie build_tripo.py sie anlegt) und
// auf dem Hemd die flache UV „kit“ (kit3d/kitTexture.ts). Die Materialien werden geklont, damit
// Figuren sich nichts teilen. Passform der Epoche: der Stoff wird entlang der Normalen etwas vom
// Körper abgehoben (weite 90er) oder angelegt (schmale 2020er) – im Shader, vor der Skelett-Verformung.
// =============================================================================
import { CanvasTexture, Mesh, MeshStandardMaterial, SRGBColorSpace, type Material, type Object3D, type Texture } from 'three';
import type { KitBuild } from '../data/kitEra';

export interface ApplyKitOptions {
  /** Hemd-Textur aus kitShirtCanvas. */
  shirt: HTMLCanvasElement;
  /** UV-Kanal der flachen „kit“-UV (Tripo-Figur: Kanal der vorhandenen Hemd-Textur; Puppe: 1). */
  channel?: number;
  /** Passform der Epoche anwenden (aus, wenn die Figur selbst schon das Epochen-Trikot trägt). */
  fit?: boolean;
  /** Stoff einfärben statt ersetzen: die helle Textur der Figur (Falten) bleibt als Schattierung. */
  keepShading?: boolean;
}

/** Abheben des Stoffs per Shader (Meter). */
function withInflate(mat: MeshStandardMaterial, metres: number): void {
  if (!metres) return;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.kitInflate = { value: metres };
    sh.vertexShader = 'uniform float kitInflate;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(objectNormal) * kitInflate;');
  };
  mat.customProgramCacheKey = () => 'kit-inflate-' + metres.toFixed(4);
}

/**
 * Legt eine Ausrüstung auf die Figur. Gibt eine Funktion zurück, die alles Angelegte wieder freigibt.
 * Teile ohne passenden Namen bleiben unberührt.
 */
export function applyKit(root: Object3D, b: KitBuild, o: ApplyKitOptions): () => void {
  const owned: (Material | Texture)[] = [];
  const tex = new CanvasTexture(o.shirt);
  tex.colorSpace = SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8;
  owned.push(tex);
  root.traverse((n) => {
    const m = n as Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    const src = m.material as MeshStandardMaterial;
    const name = src.name || m.name;
    if (name !== 'shirt' && name !== 'shorts' && name !== 'socks') return;
    const mat = src.clone(); owned.push(mat);
    mat.roughness = name === 'socks' ? Math.max(0.8, b.era.roughness) : b.era.roughness;
    mat.metalness = 0;
    if (name === 'shirt') {
      tex.channel = o.channel ?? src.map?.channel ?? 0;
      mat.map = tex;
      mat.color.set('#ffffff');
      if (o.fit !== false) withInflate(mat, b.era.inflate);
    } else {
      if (!o.keepShading) mat.map = null;
      mat.color.set(name === 'shorts' ? b.shorts : b.socks);
      if (name === 'shorts' && o.fit !== false) withInflate(mat, b.era.shortsInflate);
    }
    mat.needsUpdate = true;
    m.material = mat;
  });
  return () => { for (const x of owned) x.dispose(); };
}
