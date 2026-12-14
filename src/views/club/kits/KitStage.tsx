// Bühne der Trikot-Seite: Trikot vorn und hinten nebeneinander, gezeichnet mit dem Trikot-Studio
// (KitImage, dieselben Vorlagen wie überall im Spiel). Darüber eine SVG-Ebene im 200er-Raster
// mit Brustsponsor, Ausrüstermarke, Rückennummer und Name im Stil der Epoche (data/kitEra.ts).
// Wunsch Pascal 14.12.2026: saubere Trikots statt der gezeichneten 3D-Puppe; ganzes Set übereinander (KitOutfit).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KitBuild } from '../../../data/kitEra';
import { nameOnBack } from '../../../data/kitEra';
import { CUT_GEOMETRY, sponsorRect } from '../../../data/kitStudio';
import { drawOutfitterMark } from '../../../kit3d/kitTexture';
import KitImage from '../../../components/kit/KitImage';
import { KitOutfit, OUTFIT } from '../../../components/kit/KitOutfit';
import { SponsorLogo } from '../../finance/sponsor/SponsorLogo';
import type { SponsorIndustry } from '../../../types/sponsor';

export interface KitPrint {
  number: number;
  name: string | null;
  crest: string | null;
  sponsor: { name: string; industry: SponsorIndustry; year: number } | null;
}

/** Ausrüstermarke als kleines Bild (gleiche Zeichnung wie auf dem 3D-Trikot). */
function markSrc(b: KitBuild): string {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 96;
  const x = c.getContext('2d');
  if (!x) return '';
  drawOutfitterMark(x, b.outfitter.mark, 48, 48, 36, b.ink);
  return c.toDataURL();
}

function useBoxSize(): [React.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setSize(Math.floor(Math.min(el.clientWidth / 2 - 48, (el.clientHeight - 44) / OUTFIT.height)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

export function KitStage({ build: b, print }: { build: KitBuild; print: KitPrint }) {
  const [ref, size] = useBoxSize();
  const mark = useMemo(() => markSrc(b), [b.outfitter.mark, b.ink]); // eslint-disable-line react-hooks/exhaustive-deps
  const geo = CUT_GEOMETRY[b.kit.cut];
  const [sx, sy, sw, sh] = sponsorRect(b.kit.cut).map((v) => v * 200);
  // Ausrüster gegenüber dem Wappen, auf Wappenhöhe
  const crestCx = geo.crest[0] + geo.crest[2] / 2;
  const mx = (2 * geo.center - crestCx) * 200, my = (geo.crest[1] + geo.crest[3] * 0.45) * 200;
  // Rücken: Rundhals-Vorlage (Kragen hinten), ohne Wappen
  const back = useMemo(() => ({ ...b.kit, cut: 'crew' as const }), [b.kit]);
  const cx = CUT_GEOMETRY.crew.center * 200;
  const st = b.era.numberStyle;
  const numFont = st === 'schmal' || st === 'modern' ? 'var(--font-display)' : 'var(--font-ui)';
  const numScaleX = st === 'breit' ? 1.18 : st === 'schmal' || st === 'modern' ? 0.86 : 1;
  const outline = st === 'kontur' || st === 'schmal';
  const showName = nameOnBack(b) && !!print.name;
  const numY = showName ? 122 : 116;

  return (
    <div ref={ref} className="kb-set">
      {size > 0 && (
        <>
        <div className="kb-pair">
          <figure className="kb-side">
            <KitOutfit b={b} size={size}>{(ss) => (
            <div className="kb-shirt" style={{ width: ss, height: ss }}>
              <KitImage kit={b.kit} crest={print.crest} size={ss} />
              <svg className="kb-over" viewBox="0 0 200 200" aria-hidden>
                {mark && <image href={mark} x={mx - 4.5} y={my - 4.5} width={9} height={9} />}
                {print.sponsor && (
                  <svg x={sx} y={sy} width={sw} height={sh} viewBox="0 0 120 50">
                    <SponsorLogo name={print.sponsor.name} industry={print.sponsor.industry} year={print.sponsor.year} variant="chest" ink={b.ink} />
                  </svg>
                )}
              </svg>
            </div>
            )}</KitOutfit>
            <figcaption>Vorn</figcaption>
          </figure>
          <figure className="kb-side">
            <KitOutfit b={b} size={size}>{(ss) => (
            <div className="kb-shirt" style={{ width: ss, height: ss }}>
              <KitImage kit={back} crest={null} size={ss} />
              <svg className="kb-over" viewBox="0 0 200 200" aria-hidden>
                {showName && (
                  <text x={cx} y={62} textAnchor="middle" fill={b.ink}
                    style={{ fontFamily: numFont }} className="kb-name" data-i18n="off">{print.name!.toUpperCase()}</text>
                )}
                <text x={cx} y={numY} textAnchor="middle" className="kb-num" fill={b.ink}
                  stroke={outline ? b.inkEdge : 'none'} strokeWidth={outline ? 1.6 : 0} paintOrder="stroke"
                  style={{ fontFamily: numFont }} transform={`translate(${cx} 0) scale(${numScaleX} 1) translate(${-cx} 0)`}>
                  {print.number}
                </text>
              </svg>
            </div>
            )}</KitOutfit>
            <figcaption>Hinten</figcaption>
          </figure>
        </div>
        </>
      )}
    </div>
  );
}
