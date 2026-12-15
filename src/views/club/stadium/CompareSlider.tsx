// =============================================================================
// VORHER/NACHHER-REGLER im Stadion-Planer (Wahl Pascal 14.12.2026: Querschnitt 01
// plus Regler, einzuschalten unten in der Leiste). Die Kamera springt auf eine
// Ansicht des ganzen Stadions; links vom Schieber der Entwurf (lebendes Modell),
// rechts ein Standbild des Stadions heute aus derselben Kamera. Solange der Regler
// an ist, bleibt die Kamera stehen (die Fläche fängt die Maus ab).
// Standbild: Stadium3D.tsx (`compare`), CSS: styles/28-plan-tiles.css.
// =============================================================================
import { useEffect, useRef, useState } from 'react';

/** Linker Rand der freien Fläche (rechts neben dem Planer), als Anteil der Breite. */
function freeLeft(el: HTMLElement): number {
  const w = el.getBoundingClientRect(), p = el.closest('.sv-wrap')?.querySelector('.spl')?.getBoundingClientRect();
  return p && w.width ? Math.max(0, (p.right - w.left) / w.width) : 0;
}

export function CompareSlider({ shot }: { shot: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<number | null>(null);
  const [min, setMin] = useState(0);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const m = freeLeft(el) + 0.04;
    setMin(m); setPos((x) => x ?? (m + 1) / 2);
  }, []);
  const p = Math.max(min, Math.min(0.96, pos ?? 0.6));
  const move = (e: React.PointerEvent) => {
    if (!(e.buttons & 1) && e.type !== 'pointerdown') return;
    const r = box.current!.getBoundingClientRect();
    setPos((e.clientX - r.left) / r.width);
  };
  return (
    <div className="s3d-compare" ref={box} onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e); }} onPointerMove={move} onClick={(e) => e.stopPropagation()}>
      <img src={shot} alt="" style={{ clipPath: `inset(0 0 0 ${p * 100}%)` }} draggable={false} />
      <div className="s3d-cmp-line" style={{ left: `${p * 100}%` }}>
        <span className="s3d-cmp-tag l">Entwurf</span>
        <span className="s3d-cmp-knob" aria-hidden="true">‹ ›</span>
        <span className="s3d-cmp-tag r">Heute</span>
      </div>
    </div>
  );
}
