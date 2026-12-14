// =============================================================================
// Freie Fläche der Stadionseite zwischen Kennzahlenleiste oben (.sv-kpis) und
// Knopfleiste unten (.sv-bar), Regel Pascal 14.12.2026: nichts überlappt. Planer
// und Fenster setzen sich in diese Fläche statt fester Pixelwerte, damit sie bei
// jeder Größe, Sprache und Leistenhöhe (Bau läuft, Wetter-Wahl …) frei bleiben.
// Gemessen in Layout-Pixeln (offsetTop/offsetHeight, unabhängig von der Skalierung
// des DisplayFrame). Als CSS-Variablen --sv-free-top/--sv-free-bottom am Rahmen.
// =============================================================================
import { useEffect, useState, type RefObject } from 'react';

export interface FreeArea { top: number; bottom: number }
const GAP = 10;

export function useFreeArea(wrap: RefObject<HTMLDivElement>): FreeArea {
  const [area, setArea] = useState<FreeArea>({ top: 76, bottom: 84 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const k = el.querySelector<HTMLElement>('.sv-kpis'), b = el.querySelector<HTMLElement>('.sv-bar');
      const top = k ? k.offsetTop + k.offsetHeight + GAP : 76;
      const bottom = b ? el.clientHeight - b.offsetTop + GAP : 84;
      el.style.setProperty('--sv-free-top', `${top}px`);
      el.style.setProperty('--sv-free-bottom', `${bottom}px`);
      setArea((a) => (a.top === top && a.bottom === bottom ? a : { top, bottom }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const s of ['.sv-kpis', '.sv-bar']) { const x = el.querySelector(s); if (x) ro.observe(x); }
    // Leisten wechseln ihren Inhalt (Bau, Spieltag, Wetter): neu messen, wenn sich Kinder ändern
    const mo = new MutationObserver(() => {
      for (const s of ['.sv-kpis', '.sv-bar']) { const x = el.querySelector(s); if (x) ro.observe(x); }
      measure();
    });
    mo.observe(el, { childList: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [wrap]);
  return area;
}
