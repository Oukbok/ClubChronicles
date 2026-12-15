// =============================================================================
// Sponsoring — Heimtrikot in Vereinsfarben mit den Logos der Trikot-Partner:
// Brust (Druck in Kontrastfarbe), Ausrüster (klein auf der linken Brust),
// Ärmel (ab 2017/18, linker Ärmel = rechts im Bild, Lage und Drehung je Vorlage aus der Maske,
// `data/kitSleeveGeometry.ts`). Gedruckt wird nur das Logo, ohne Hintergrundfläche (Wunsch Pascal 15.12.2026).
// Freie Flächen gestrichelt. Die Logos liegen als eigene
// Ebene über dem Studio-Trikot <KitImage> (Raster 200×200 = quadratische Vorlage), damit auch ein
// hochgeladenes Trikotbild bedruckt wird. Lage der Flächen aus dem Schnitt (`CUT_GEOMETRY`/`sponsorRect`).
// =============================================================================
import KitImage from '../../../components/kit/KitImage';
import { getClubKitDisplay } from '../../../data/kits';
import { kitGeometry, kitTemplate, sponsorRectOf } from '../../../data/kitTemplates';
import { SLEEVE_GEOMETRY } from '../../../data/kitSleeveGeometry';
import type { Club } from '../../../types';
import type { SponsorDeal, SponsorDealOffer, SponsorIndustry } from '../../../types/sponsor';
import { SponsorLogo } from './SponsorLogo';
import type { SpTarget } from './model';
import type { SponsorUi } from './useSponsorUi';

/** Helligkeit 0–1 einer #rrggbb-Farbe. */
function luma(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0.5;
  const n = parseInt(m[1], 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

export function SponsorJersey({ club, brust, ausruester, aermel, year, ui, aermelOpen, size = 360, preview }: {
  club: Club; brust?: SponsorDeal; ausruester?: SponsorDeal; aermel?: SponsorDeal; year: number; ui: SponsorUi;
  /** Ärmelfläche vermarktbar (sonst Liga-Partner bzw. leer). */
  aermelOpen: boolean;
  size?: number;
  /** Vorschau eines Angebots: Logo auf seiner Fläche (statt des laufenden Partners). */
  preview?: SponsorDealOffer | null;
}) {
  const { kit, image } = getClubKitDisplay(club, 'home');
  const ink = luma(kit.primary) > 0.55 ? '#16181c' : '#f6f7f9';
  // Flächen im 200er-Raster: Brust unter dem Wappen, Ausrüster gegenüber dem Wappen, Ärmel rechts
  const geo = kitGeometry(kit);
  const [sx, sy, sw, sh] = sponsorRectOf(geo).map((v) => v * 200);
  const crestCx = geo.crest[0] + geo.crest[2] / 2;
  // Ausrüster gegenüber dem Wappen, breites Feld (Logos sind quer)
  const AW = 20, AH = 9;
  const ax = (2 * geo.center - crestCx) * 200 - AW / 2, ay = (geo.crest[1] + geo.crest[3] * 0.35) * 200 - AH / 2;
  // Ärmel: Mitte des Oberarms, entlang des Arms gedreht; ohne Maske (eigenes Trikotbild) feste Lage
  const key = kitTemplate(kit);
  const sl = SLEEVE_GEOMETRY[key] ?? SLEEVE_GEOMETRY[key.match(/^(crew|vneck|polo)/)?.[1] ?? 'crew'] ?? [0.82, 0.3, -6, 0.12];
  const RW = Math.min(30, sl[3] * 200 * 0.95), RH = RW * 0.6;
  const rx = (image ? 0.82 : sl[0]) * 200 - RW / 2, ry = (image ? 0.3 : sl[1]) * 200 - RH / 2, rrot = image ? -6 : sl[2];
  const zone = (t: SpTarget, label: string, x: number, y: number, w: number, h: number, children: JSX.Element | null, rot = 0) => (
    <g className={`sp3-zone ${ui.isOpen(t) ? 'on' : ''}`} {...ui.bind(t, label)} transform={rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined}>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx="4" className={children ? 'sp3-zone-hit' : 'sp3-zone-free'} />
      {children}
    </g>
  );
  // Logo je Fläche: Vorschau des Angebots hat Vorrang vor dem laufenden Vertrag.
  const logo = (slot: 'brust' | 'ausruester' | 'aermel', d?: SponsorDeal): { name: string; industry: SponsorIndustry; year: number } | null =>
    preview && preview.slot === slot ? { name: preview.partner, industry: preview.industry, year }
      : d ? { name: d.partner, industry: d.industry, year: Number(d.since.slice(0, 4)) } : null;
  const lb = logo('brust', brust), la = logo('ausruester', ausruester), lr = logo('aermel', aermel);
  const pv = (slot: string) => (preview?.slot === slot ? ' preview' : '');
  return (
    <div className="sp3-jersey">
      <KitImage club={club} which="home" size={size} />
      <svg className="sp3-jersey-over" viewBox="0 0 200 200" aria-hidden={false}>
        {zone(brust ? { kind: 'deal', id: brust.id } : { kind: 'free', slot: 'brust' }, 'Brustsponsor', sx, sy, sw, sh,
          lb ? <svg className={`sp3-logo-on${pv('brust')}`} x={sx} y={sy} width={sw} height={sh} viewBox="0 0 120 50"><SponsorLogo key={lb.name} name={lb.name} industry={lb.industry} year={lb.year} variant="chest" ink={ink} /></svg>
            : <text x={sx + sw / 2} y={sy + sh / 2 + 3} textAnchor="middle" className="sp3-zone-txt">Brust frei</text>)}
        {zone(ausruester ? { kind: 'deal', id: ausruester.id } : { kind: 'free', slot: 'ausruester' }, 'Ausrüster', ax, ay, AW, AH,
          la ? <svg className={`sp3-logo-on${pv('ausruester')}`} x={ax} y={ay} width={AW} height={AH} viewBox="0 0 120 50"><SponsorLogo key={la.name} name={la.name} industry={la.industry} year={la.year} variant="chest" ink={ink} /></svg> : null)}
        {(aermel || aermelOpen) && zone(aermel ? { kind: 'deal', id: aermel.id } : { kind: 'free', slot: 'aermel' }, 'Ärmelsponsor', rx, ry, RW, RH,
          lr ? <svg className={`sp3-logo-on${pv('aermel')}`} x={rx} y={ry} width={RW} height={RH} viewBox="0 0 120 50"><SponsorLogo key={lr.name} name={lr.name} industry={lr.industry} year={lr.year} variant="chest" ink={ink} /></svg> : null, rrot)}
      </svg>
    </div>
  );
}
