// Bühne der Trikot-Vorschau: lädt three.js und die Puppe (src/kit3d/preview.ts) erst hier nach.
import { useEffect, useRef, useState } from 'react';
import type { KitBuild } from '../../../data/kitEra';
import type { ShirtPrint } from '../../../kit3d/kitTexture';
import type { KitPreview } from '../../../kit3d/preview';
import KitImage from '../../../components/kit/KitImage';

export function KitStage({ build, print, side }: { build: KitBuild; print: ShirtPrint; side: 'front' | 'back' }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<KitPreview | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    import('../../../kit3d/preview').then(({ KitPreview }) => {
      if (!alive || !host.current) return;
      try { view.current = new KitPreview(host.current); setReady(true); } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { alive = false; view.current?.dispose(); view.current = null; };
  }, []);

  const printKey = `${print.number}|${print.name}|${print.crest}|${print.sponsor}`;
  useEffect(() => { if (ready) view.current?.show(build, print).catch(() => undefined); }, [ready, build, printKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) view.current?.face(side === 'back'); }, [ready, side]);

  if (failed) return <div className="kb-host kb-flat"><KitImage kit={build.kit} crest={print.crest ?? null} size={320} /></div>;
  return <div ref={host} className="kb-host" data-ready={ready ? '1' : '0'} />;
}
