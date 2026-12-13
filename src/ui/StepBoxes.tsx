// =============================================================================
// Kästchen-Skalen (Wunsch Pascal 12/2026, Vorbild „Persönlichkeit“ im Spielerprofil):
//  • LevelBoxes – n von 5 (oder 3) Kästchen gefüllt, Farbe nach Stufe.
//      tone "quality": rot → orange → gelb → hellgrün → dunkelgrün (gut/schlecht, z. B. Persönlichkeit, Bekanntheit)
//      tone "heat":    gelb → orange → rot (Wichtigkeit, Intensität – keine Wertung gut/schlecht)
//      tone "plain":   eine ruhige Farbe (Ausprägung ohne Wertung, z. B. Charakterzüge am Verhandlungstisch)
//  • SignBoxes  – Skala −2 … +2: Mitte grau (neutral), links zwei rote, rechts zwei grüne Kästchen;
//      `mirror` dreht die Seiten (grün links, rot rechts) – Verhandlungstisch: Verein links, Gegenüber rechts.
// Größen: "m" wie im Spielerprofil, "s" kleiner für Listen (Verhandlung, Wünsche).
// CSS: styles/28-stepboxes.css
// =============================================================================

type Size = 'm' | 's' | 'xs';

/** Farbstufe 1–5 (Tokens --st-1 … --st-5) für eine gefüllte Stufe. */
function toneOf(level: number, of: number, tone: 'quality' | 'heat'): number {
  if (level <= 0) return 0;
  if (tone === 'heat') return of <= 3 ? [3, 2, 1][Math.min(3, level) - 1] : Math.max(1, 6 - level);
  return of === 5 ? level : Math.round(1 + ((level - 1) * 4) / Math.max(1, of - 1));
}

export function LevelBoxes({ level, of = 5, tone = 'quality', size = 'm', label, title, className, pending }: {
  level: number | null; of?: number; tone?: 'quality' | 'heat' | 'plain'; size?: Size; label?: string; title?: string; className?: string;
  /** Im Bau bis zu dieser Stufe: Kästchen gestrichelt (Akademie, Gelände). */
  pending?: number;
}) {
  const lv = level == null ? null : Math.max(0, Math.min(of, Math.round(level)));
  // Zehnerskala (Manager-Fähigkeiten, Wunsch Pascal 13.12.2026): jedes Kästchen behält dauerhaft die Farbe
  // seiner Stufe (Kästchen 1 dunkelrot … Kästchen 10 dunkelgrün, --st10-1 … --st10-10, CSS über nth-child).
  const ten = of === 10 && tone === 'quality';
  const t = lv == null || tone === 'plain' || ten ? 0 : toneOf(lv, of, tone);
  return (
    <span className={`stepbox sb-${size}${tone === 'plain' ? ' sb-plain' : ''}${lv == null ? ' unknown' : ''}${className ? ` ${className}` : ''}`} data-tone={t || undefined} data-scale={ten ? 10 : undefined}
      role="img" aria-label={label ?? title} title={title}>
      {Array.from({ length: of }, (_, i) => <i key={i} className={lv != null && i < lv ? 'on' : pending != null && i < pending ? 'pend' : undefined} />)}
    </span>
  );
}

/** −2 … +2: Mitte immer grau gefüllt, je Stufe ein rotes (links) bzw. grünes (rechts) Kästchen dazu. */
export function SignBoxes({ value, size = 's', label, title, className, mirror }: {
  value: number; size?: Size; label?: string; title?: string; className?: string;
  /** Grün links, rot rechts (Waage am Verhandlungstisch: links du, rechts das Gegenüber). */
  mirror?: boolean;
}) {
  const v = Math.max(-2, Math.min(2, Math.round(value)));
  const cls = (i: number) => {
    // i: 0..4 → Stufe −2 … +2
    const s = i - 2;
    if (s === 0) return 'mid';
    if (s < 0 && v <= s) return 'neg';
    if (s > 0 && v >= s) return 'pos';
    return undefined;
  };
  return (
    <span className={`stepbox sb-sign sb-${size}${className ? ` ${className}` : ''}`} role="img" aria-label={label ?? title} title={title}>
      {(mirror ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4]).map((i) => <i key={i} className={cls(i)} />)}
    </span>
  );
}
