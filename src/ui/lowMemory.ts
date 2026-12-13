// =============================================================================
// Sparmodus für Geräte mit wenig Speicher (Leistung 12/2026, Runde 2: iPhone/iPad,
// Rechner mit ≤ 4 GB). Ändert nichts am Spiel, nur was die Oberfläche vorrechnet
// und an dekodierten Bildern hält:
//   • Spielerpool wird nicht im Leerlauf vorgerechnet (game/poolMarket.ts, ≈ 25–30 MB),
//     sondern erst beim Öffnen der Seite, und beim Verlassen wieder freigegeben.
//   • weniger gehaltene Gesichter/Fotos (ui/imagePreload.ts) und nur die Papier-
//     Texturen der Zentrale vorgeladen (die übrigen lädt die jeweilige Seite selbst).
// Erkennung: `navigator.deviceMemory` ≤ 4 (Chromium) oder WebKit auf iPhone/iPad
// (Safari beendet die Seite dort schon bei gut 1 GB). Zum Prüfen von Hand:
// localStorage `fm1975_lowMemory` = '1' (an) bzw. '0' (aus).
// =============================================================================

let cached: boolean | null = null;

export function isLowMemoryDevice(): boolean {
  if (cached != null) return cached;
  cached = detect();
  return cached;
}

function detect(): boolean {
  if (typeof navigator === 'undefined') return false;
  try {
    const o = typeof localStorage !== 'undefined' ? localStorage.getItem('fm1975_lowMemory') : null;
    if (o === '1') return true;
    if (o === '0') return false;
  } catch { /* gesperrter Speicher: automatisch */ }
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (typeof mem === 'number' && mem > 0 && mem <= 4) return true;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  // iPadOS meldet sich als Mac, hat aber einen Touchscreen.
  return /Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1;
}
