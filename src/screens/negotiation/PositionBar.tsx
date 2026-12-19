// =============================================================================
// VERHANDLUNGSPOSITION — Chance auf Zusage (Wunsch Pascal 19.12.2026, Mockup 14a)
// Flache Leiste über den Vertragspunkten: links die Chance in Worten und fünf lila
// Segmenten, in der Mitte der Rat deines Stabs (bis wohin es gut aussieht, ab wo es
// knapp wird), rechts ein großer Knopf, der den Hauptbetrag (Jahresbetrag, Gehalt,
// Ablöse …) so setzt, dass die Chance gut ist – alle übrigen Punkte bleiben, wie sie sind.
// Grundlage ist die Schätzung deines Stabs (`zone`): je besser der Stab, desto genauer.
// Die frühere Leiste mit Markern und das Diagramm „Annäherung“ sind entfallen.
// Rein darstellend – alle Werte in derselben Einheit wie `offer`.
// =============================================================================
export interface PositionData {
  /** Wert deines aktuellen Entwurfs. */
  offer: number;
  /** Wert der aktuellen Forderung (null = noch keine genannt). */
  ask: number | null;
  /** Eröffnungsforderung. */
  open: number;
  /** Einschätzung deines Stabs: Spanne, in der eine Einigung liegt. */
  zone?: [number, number] | null;
  /** Verlauf je Runde: [dein Angebot, Forderung danach]. */
  hist: [number, number][];
  fmt: (v: number) => string;
  /** Umgekehrte Rollen (Sponsor): Du forderst, das Gegenüber zahlt – Einigung, sobald dein Wert ≤ seiner Grenze ist. */
  reverse?: boolean;
  /** Wer rät: „Dein Marketing“, „Dein Stab“, „Dein Sportdirektor“. */
  adviser?: string;
  /**
   * Hauptbetrag passend zu einem Zielwert: liefert den Betrag als Text und eine Funktion,
   * die ihn ins Angebot übernimmt (null = mit dem Hauptbetrag allein nicht erreichbar).
   */
  fit?: (target: number) => { text: string; apply: () => void } | null;
  /** Name des Hauptbetrags im Knopf („Jahresbetrag“, „Gehalt“, „Ablöse“ …). */
  field?: string;
}

const WORD = ['unklar', 'kaum', 'gering', 'offen', 'gut', 'sicher'];

/** Chance 0 (unklar) bis 5 (sicher) aus deinem Wert, der Forderung und der Schätzung des Stabs. */
export function chanceLevel(p: PositionData): number {
  const rev = !!p.reverse;
  const met = p.ask != null && (rev ? p.offer <= p.ask * 1.015 : p.offer >= p.ask * 0.985);
  if (met) return 5;
  if (!p.zone) return 0;
  const [lo, hi] = p.zone;
  if (rev ? p.offer <= lo : p.offer >= hi) return 4;
  if (rev ? p.offer <= hi : p.offer >= lo) return 3;
  const edge = rev ? p.offer - hi : lo - p.offer;
  return edge / Math.max(1e-9, rev ? hi : lo) < 0.08 ? 2 : 1;
}

export function PositionBar({ p, ended }: { p: PositionData; ended?: 'agreed' | 'failed' | null }) {
  const rev = !!p.reverse;
  const lvl = ended === 'agreed' ? 5 : ended === 'failed' ? 0 : chanceLevel(p);
  const word = ended === 'failed' ? 'vorbei' : WORD[lvl];
  const who = p.adviser ?? 'Dein Stab';
  const safe = p.zone ? (rev ? p.zone[0] : p.zone[1]) : null;
  const mid = p.zone ? (p.zone[0] + p.zone[1]) / 2 : null;
  const fitSafe = safe != null && p.fit ? p.fit(safe) : null;
  const fitMid = mid != null && p.fit ? p.fit(mid) : null;
  const field = p.field ?? 'Betrag';
  let tip: JSX.Element;
  if (ended) tip = <>{ended === 'agreed' ? 'Ihr seid euch einig.' : 'Das Gespräch ist beendet.'}</>;
  else if (lvl === 5) tip = <>{rev ? 'Sein Angebot deckt deine Forderung' : 'Du erfüllst seine Forderung'} – so sagt er zu.</>;
  else if (safe == null) tip = <>{who} kann noch nicht einschätzen, wo seine Grenze liegt.</>;
  else if (lvl === 4) tip = <>{who}: So sollte es reichen. {rev ? 'Du könntest sogar etwas mehr versuchen.' : 'Weniger wäre riskant.'}</>;
  else if (fitSafe) tip = <>{who} rät: {field} {rev ? 'höchstens' : 'mindestens'} <b>{fitSafe.text}</b> für eine gute Chance{fitMid ? <>, um <b>{fitMid.text}</b> wird es knapp</> : null}. Die übrigen Punkte bleiben, wie sie sind.</>;
  else tip = <>{who} rät: {rev ? 'Fordere insgesamt weniger' : 'Biete insgesamt mehr'} – mit {field.toLowerCase().startsWith('jahres') ? 'dem Jahresbetrag' : `dem Punkt ${field}`} allein ist eine gute Chance nicht zu erreichen.</>;
  const showBtn = !ended && lvl < 4 && !!fitSafe;
  return (
    <div className={`vt-chance lvl-${lvl}`}>
      <div className="vt-chance-h"><span>Chance auf Zusage</span><b>{word}</b></div>
      <div className="vt-chance-segs" role="img" aria-label={`Chance auf Zusage: ${word}`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= lvl ? 'on' : ''} />)}</div>
      <div className="vt-chance-tip">{tip}</div>
      <div className="vt-chance-act">
        {showBtn && <button type="button" className="b3 b3-xl vt-chance-btn" onClick={fitSafe!.apply}>{field} auf {fitSafe!.text} setzen</button>}
      </div>
    </div>
  );
}

/**
 * Hauptbetrag suchen, bei dem der Paketwert den Zielwert trifft (Halbierung, Wert steigt mit dem Betrag).
 * `rev` (Sponsor): größter Betrag mit Wert ≤ Ziel, sonst kleinster Betrag mit Wert ≥ Ziel. null = nicht erreichbar.
 */
export function fitAmount(worthAt: (x: number) => number, lo: number, hi: number, step: number, target: number, rev: boolean): number | null {
  const ok = (x: number) => (rev ? worthAt(x) <= target : worthAt(x) >= target);
  if (rev ? !ok(lo) : !ok(hi)) return null;
  if (rev ? ok(hi) : ok(lo)) return rev ? hi : lo;
  let a = lo, b = hi;
  for (let i = 0; i < 40 && b - a > step / 2; i++) {
    const m = (a + b) / 2;
    if (ok(m) === rev) a = m; else b = m;
  }
  const r = rev ? Math.floor(a / step) * step : Math.ceil(b / step) * step;
  return Math.max(lo, Math.min(hi, r));
}
