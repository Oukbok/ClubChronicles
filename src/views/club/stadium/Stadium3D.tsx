// =============================================================================
// STADION IN 3D (Vorschau). Zeigt die Blöcke des Spiels als drehbares Modell:
// linke Maustaste dreht, Mausrad zoomt. three.js und die Szene (stadium3d/)
// werden erst hier nachgeladen. Der Ausbau läuft noch über die Zeichnung;
// die Entwurfs-Box links wirkt aber schon auf dieses Modell.
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import type { StadiumBlock } from '../../../types';
import type { StadiumViewer } from '../../../stadium3d/viewer';

interface Props { blocks: StadiumBlock[]; primary: string; track?: boolean; year: number }

export function Stadium3D({ blocks, primary, track, year }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<StadiumViewer | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  // Schlüssel der sichtbaren Form: neu bauen nur, wenn sich daran etwas ändert
  const key = JSON.stringify([blocks.map((b) => [b.id, b.tiers.map((t) => [t.seat, t.rows]), b.roof, b.lounges, b.vip]), primary, !!track]);
  const input = useRef({ blocks, primary, track });
  input.current = { blocks, primary, track };

  useEffect(() => {
    let dead = false;
    let ro: ResizeObserver | null = null;
    import('../../../stadium3d/viewer').then(({ StadiumViewer }) => {
      if (dead || !canvas.current) return;
      const v = new StadiumViewer(canvas.current, { year });
      viewer.current = v;
      v.resize();
      v.set(input.current);
      ro = new ResizeObserver(() => v.resize());
      ro.observe(canvas.current);
      setState('ready');
    }).catch(() => { if (!dead) setState('error'); });
    return () => { dead = true; ro?.disconnect(); viewer.current?.dispose(); viewer.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { viewer.current?.set(input.current); }, [key]);

  return (
    <div className="s3d" onClick={(e) => e.stopPropagation()}>
      <canvas ref={canvas} className="s3d-canvas" data-state={state} />
      {state !== 'ready' && <div className="s3d-note">{state === 'loading' ? '3D-Ansicht wird geladen …' : 'Die 3D-Ansicht lässt sich auf diesem Gerät nicht starten.'}</div>}
    </div>
  );
}
