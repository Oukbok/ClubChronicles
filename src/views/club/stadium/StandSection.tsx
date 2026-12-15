// =============================================================================
// QUERSCHNITT einer Tribüne im Planer (Wahl Pascal 14.12.2026, Mockup 01): Linien-
// zeichnung im Stil des Spiels – Ränge als Stufen (Größe nach Reihen, Wahl Pascal
// 15.12.2026 „01 Ring + Stufen“), Logenreihe
// unter dem zweiten Rang, Dach, darunter je Rang Name und Platzart. Ein Klick auf
// einen Rang (Keil oder Beschriftung) wählt ihn; die Kachel dieses Rangs wird
// markiert. Feste Höhe: nichts verschiebt sich. CSS: styles/28-plan-tiles.css.
// =============================================================================
import { TIER_NAME } from '../../../engine/stadiumBlocks';
import type { RoofType, SeatType } from '../../../types';

const SEAT: Record<SeatType, string> = { steh: 'Stehplätze', bank: 'Bänke', schale: 'Schalensitze', komfort: 'Komfortsitze', business: 'Business' };
const ROOF: Record<RoofType, string> = { none: 'Ohne Dach', partial: 'Teildach', full: 'Volles Dach' };
export const tierLabel = (i: number, n: number) => (n === 1 ? 'Plätze' : n === 2 ? (i === 0 ? 'Unterrang' : 'Oberrang') : TIER_NAME[i]);

export function StandSection({ title, rows, seats, roof, lounges, pick, onPick }: {
  title: string; rows: number[]; seats: (SeatType | null)[]; roof: RoofType | null; lounges: number;
  pick: number | null; onPick: (i: number) => void;
}) {
  const W = 520, base = 150, x0 = 84, gap = 6, lift = 12;
  // Maßstab: alle Ränge passen in die Zeichenfläche
  const tw = rows.reduce((a, r) => a + r * 4.2 + gap, 0), th = rows.reduce((a, r) => a + r * 1.15 + lift, 0);
  const k = Math.min(1, 370 / Math.max(1, tw), 100 / Math.max(1, th));
  let x = x0, y = base;
  const wedges = rows.map((r, i) => {
    const w = r * 4.2 * k, h = r * 1.15 * k;
    if (i > 0) { x += gap; y -= lift * k + 4; }
    const p = { x, y, w, h };
    x += w; y -= h;
    return p;
  });
  const back = x + 4, top = y;
  const cols = rows.length;
  // Stufen je Rang: eine Stufe ≈ drei Reihen (4–12 Stufen), damit die Zeichnung ruhig bleibt
  const stairs = (p: { x: number; y: number; w: number; h: number }, r: number) => {
    const n = Math.max(4, Math.min(12, Math.round(r / 3))), sw = p.w / n, sh = p.h / n;
    let d = `M${p.x} ${p.y}`;
    for (let s = 0; s < n; s++) d += ` h${sw.toFixed(1)} v${(-sh).toFixed(1)}`;
    return `${d} V${p.y} Z`;
  };
  const roofFrom = roof === 'full' ? x0 + 20 : roof === 'partial' ? x0 + (back - x0) * 0.5 : back;
  return (
    <div className="pt-xs" data-label="Querschnitt">
      <span className="pt-lab">Querschnitt · {title}</span>
      <svg viewBox={`0 0 ${W} 166`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" role="group" aria-label={`Querschnitt ${title}`}>
        <path d={`M14 ${base} H${x0}`} strokeWidth="2" opacity=".45" />
        <text x="16" y={base + 16} className="pt-xs-note">Spielfeld</text>
        {wedges.map((p, i) => i > 0 && <rect key={`b${i}`} x={p.x - gap} y={p.y} width={back - p.x + gap} height={base - p.y} strokeWidth="1.2" opacity=".4" />)}
        {wedges.map((p, i) => (
          <path key={i} className={`pt-xs-tier ${pick === i ? 'on' : ''}`} d={stairs(p, rows[i])} strokeWidth="1.8" onClick={() => onPick(i)}>
            <title>{tierLabel(i, cols)}</title>
          </path>
        ))}
        {lounges > 0 && wedges[1] && <>
          {[0, 1, 2, 3].map((j) => <rect key={j} x={wedges[1].x + 4 + j * 17} y={wedges[1].y + 6} width="12" height="9" rx="1.5" strokeWidth="1.2" />)}
          <text x={wedges[1].x + 4} y={wedges[1].y + 30} className="pt-xs-note">Logen {lounges}</text>
        </>}
        {lounges > 0 && !wedges[1] && <text x={x0 + 8} y={top - 8} className="pt-xs-note">Logen {lounges}</text>}
        {roof && roof !== 'none' && <>
          <path d={`M${roofFrom} ${top - 18} L${back} ${top - 24} V${base}`} strokeWidth="2.6" />
          <text x={roofFrom} y={top - 28} className="pt-xs-note">{ROOF[roof]}</text>
        </>}
        <path d={`M14 ${base} H${back}`} strokeWidth="1" opacity=".3" />
      </svg>
      {/* Beschriftung je Rang als Text (bricht in jeder Sprache sauber um, anklickbar) */}
      <div className="pt-xs-legend" style={{ gridTemplateColumns: `repeat(${Math.max(1, cols)}, minmax(0, 1fr))` }}>
        {rows.map((_, i) => (
          <button key={i} type="button" className={pick === i ? 'on' : ''} onClick={() => onPick(i)}>
            <b>{tierLabel(i, cols)}</b><span>{seats[i] ? SEAT[seats[i]!] : 'unterschiedlich'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
