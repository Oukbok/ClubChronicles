// =============================================================================
// 3D-GRAFIK – Einstellungen › Anzeige & Ton › 3D-Grafik. Die 3D-Ansichten lesen
// ihre Stufe beim Start aus localStorage (stadium3d/viewer.ts): `fm_stadium_quality`
// (high | mid | low, fehlt = nach Grafikkarte), `fm_stadium_anim` (0 = keine
// kleinen Animationen) und `fm_stadium_cones` (aus | dezent | kraeftig, Lichtkegel
// des Flutlichts). Hier werden die Einstellungen dorthin gespiegelt.
// =============================================================================
import type { AppSettings } from '../engine/save';

export type Gfx3d = 'auto' | 'hoch' | 'mittel' | 'niedrig';
export type Cones3d = 'aus' | 'dezent' | 'kraeftig';
const Q: Record<Gfx3d, string | null> = { auto: null, hoch: 'high', mittel: 'mid', niedrig: 'low' };

/** Einstellungen an die 3D-Ansichten weitergeben; true = Grafikstufe hat sich geändert (Ansicht neu aufbauen). */
export function applyGfx3d(s: Pick<AppSettings, 'gfx3d' | 'cones3d' | 'anim3d'>): boolean {
  try {
    const before = localStorage.getItem('fm_stadium_quality');
    // nur gewählte Werte schreiben: ohne Wahl gilt, was schon dasteht (Tests setzen die Schlüssel selbst)
    if (s.gfx3d) { const q = Q[s.gfx3d]; if (q) localStorage.setItem('fm_stadium_quality', q); else localStorage.removeItem('fm_stadium_quality'); }
    if (s.anim3d != null) localStorage.setItem('fm_stadium_anim', s.anim3d ? '1' : '0');
    if (s.cones3d) localStorage.setItem('fm_stadium_cones', s.cones3d);
    return before !== localStorage.getItem('fm_stadium_quality');
  } catch { return false; }
}
