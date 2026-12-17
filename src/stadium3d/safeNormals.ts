// =============================================================================
// STADION IN 3D – SICHERE FLÄCHENNORMALEN. Die Bau-Materialien rechnen flach
// (flatShading): die Normale entsteht im Bildpunkt aus cross(dFdx, dFdy) der
// Position. Bei weit entfernten oder streifend gesehenen Flächen ist das Kreuz-
// produkt in manchen Bildpunkten 0 → normalize(0) = NaN. Das Himmelslicht
// (HemisphereLight) reicht den NaN-Wert weiter, und am Abend verteilt der
// Lichtschein (Bloom) ihn als großen weißen Fleck übers Bild (gefunden
// 17.12.2026 bei der Fehlersuche nach den Fahrzeuglichtern). Hier wird die
// Normale abgesichert, und als letzte Sicherung wird ein Bildpunkt, dessen Licht
// trotzdem NaN ist (seltene Einzelpunkte an Bäumen und Wegen), schwarz statt NaN
// geschrieben. Einmal beim Laden des Betrachters, gilt für alle Standard-Materialien.
// =============================================================================
import { ShaderChunk } from 'three';

const FLAT = 'vec3 normal = normalize( cross( fdx, fdy ) );';
const SAFE = 'vec3 fnc = cross( fdx, fdy ); float fnl = dot( fnc, fnc );\n\tvec3 normal = fnl > 1e-30 && fnl < 1e30 ? fnc * inversesqrt( fnl ) : vec3( 0.0, 0.0, 1.0 );\n\tif ( any( isnan( normal ) ) || any( isinf( normal ) ) ) normal = vec3( 0.0, 0.0, 1.0 );';

// Normalen aus den Ecken (Bäume, Wege): zwischen fast gegenläufigen Ecknormalen wird die Mischung im Bildpunkt ~0
const SMOOTH = 'vec3 normal = normalize( vNormal );';
const SMOOTH_SAFE = 'vec3 normal = dot( vNormal, vNormal ) > 1e-30 ? normalize( vNormal ) : vec3( 0.0, 0.0, 1.0 );\n\tif ( any( isnan( normal ) ) ) normal = vec3( 0.0, 0.0, 1.0 );';
// Normalenkarten ohne Tangenten (Bäume, Wege): bei winzigem det läuft inversesqrt über → inf · 0 = NaN
const TBN = 'float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );';
const TBN_SAFE = 'float scale = ( det < 1e-30 ) ? 0.0 : inversesqrt( det );';

/** Ersetzt in den Shader-Bausteinen die ungesicherten Normalen (idempotent). */
export function patchFlatNormals() {
  const c = ShaderChunk as unknown as Record<string, string>;
  if (c.normal_fragment_begin.includes(FLAT)) c.normal_fragment_begin = c.normal_fragment_begin.replace(FLAT, SAFE);
  if (c.normal_fragment_begin.includes(SMOOTH)) c.normal_fragment_begin = c.normal_fragment_begin.replace(SMOOTH, SMOOTH_SAFE);
  if (!c.opaque_fragment.includes('NANGUARD')) c.opaque_fragment = c.opaque_fragment.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );\n// NANGUARD\nif ( isnan( outgoingLight.r + outgoingLight.g + outgoingLight.b ) ) gl_FragColor = vec4( 0.0, 0.0, 0.0, diffuseColor.a );');
  if (c.normalmap_pars_fragment.includes(TBN)) c.normalmap_pars_fragment = c.normalmap_pars_fragment.replace(TBN, TBN_SAFE);
}
patchFlatNormals();
