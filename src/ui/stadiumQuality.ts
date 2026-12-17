// =============================================================================
// GRAFIKSTUFE DER 3D-ANSICHTEN (Stadion & Gelände, Wunsch Pascal 17.12.2026:
// automatisch nach Rechner, in den Einstellungen änderbar). Einstellung
// Anzeige › 3D-Grafik: Automatisch, Hoch, Mittel, Niedrig.
//  - Hoch: alles (weiche Schatten in Ecken und Fugen, Lichtschein, große Schattenkarte).
//  - Mittel: ohne Umgebungsverdeckung, kleinere Schattenkarte, höchstens einfache Pixeldichte.
//  - Niedrig: einfache Formen ohne Feinteile (Rückfall ohne Grafikkarte).
// Automatisch: beim ersten Vorladen misst der Betrachter einige volle Bilder
// (viewer.ts `bench`) und stuft herunter, wenn ein Bild länger als 30 ms braucht;
// das Ergebnis gilt je Grafikkarte (localStorage `fm_stadium_auto`).
// localStorage `fm_stadium_quality` hält die Einstellung (auch für Tests: high | low).
// =============================================================================
export type QualityTier = 'high' | 'medium' | 'low';
export type QualitySetting = 'auto' | QualityTier;

const KEY = 'fm_stadium_quality', AUTO = 'fm_stadium_auto';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ohne Speicher */ } };

export function qualitySetting(): QualitySetting {
  const q = get(KEY);
  return q === 'high' || q === 'medium' || q === 'low' ? q : 'auto';
}
/** Einstellung übernehmen (App.tsx aus den Einstellungen); ein schon geladenes Stadion wird beim nächsten Öffnen neu aufgebaut. */
export function setQualitySetting(q: QualitySetting | undefined) {
  if (q === undefined) return; // nie gewählt: Schalter für Tests (localStorage) bleibt
  const next = q && q !== 'auto' ? q : null;
  if (get(KEY) === next) return;
  put(KEY, next);
  window.dispatchEvent(new Event('fm-stadium-quality'));
}
/** Gemessene Stufe dieser Grafikkarte (automatisch). */
function autoTier(gpu: string): QualityTier | null {
  const v = get(AUTO);
  if (!v) return null;
  const [t, g] = v.split('|');
  return g === gpu && (t === 'high' || t === 'medium' || t === 'low') ? t : null;
}
/** Stufe für den nächsten Betrachter; `gpu` = Name der Grafikkarte (fehlt: nur die Einstellung). */
export function stadiumQuality(gpu = ''): QualityTier {
  const s = qualitySetting();
  if (s !== 'auto') return s;
  return autoTier(gpu) ?? 'high';
}
/** Automatik noch nicht gemessen (oder andere Grafikkarte)? */
export function needsBench(gpu: string) { return qualitySetting() === 'auto' && (!autoTier(gpu) || (get(AUTO) ?? '').endsWith('|?')); }
/** Messung einer Stufe: Mittel eines vollen Bildes in ms. Gibt die neue Stufe zurück, wenn heruntergestuft wird. */
export function rateBench(gpu: string, tier: QualityTier, ms: number): QualityTier | null {
  const down: QualityTier | null = ms > 30 ? (tier === 'high' ? 'medium' : tier === 'medium' ? 'low' : null) : null;
  // heruntergestuft: die neue Stufe wird beim nächsten Aufbau ebenfalls gemessen (|?)
  put(AUTO, down ? `${down}|${gpu}|?` : `${tier}|${gpu}`);
  return down;
}

let soft: boolean | null = null;
/** Nur Software-Grafik (Tests, Rechner ohne Grafikkarte)? Dann lädt das Spiel das Stadion nicht vor. */
export function softwareGpu(): boolean {
  if (soft != null) return soft;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl ? (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : 'none');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    soft = !gl || /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch { soft = true; }
  return soft;
}

/** Lichtkegel des Flutlichts (Einstellungen › Anzeige › 3D-Grafik): aus, dezent (nur bei Nebel, Regen, Schnee), kräftig (immer). */
export type ConeSetting = 'aus' | 'dezent' | 'kraeftig';
/** Lichtkegel und kleine Animationen übernehmen (App.tsx); nie gewählt = Schalter in localStorage bleiben (Tests). */
export function setStadiumExtras(cones: ConeSetting | undefined, anim: boolean | undefined) {
  const before = `${get('fm_stadium_cones')}|${get('fm_stadium_anim')}`;
  if (cones !== undefined) put('fm_stadium_cones', cones === 'dezent' ? null : cones);
  if (anim !== undefined) put('fm_stadium_anim', anim ? null : '0');
  // ein vorgehaltenes Stadion wird beim nächsten Öffnen neu aufgebaut (wie bei der Grafikstufe)
  if (`${get('fm_stadium_cones')}|${get('fm_stadium_anim')}` !== before) window.dispatchEvent(new Event('fm-stadium-quality'));
}
