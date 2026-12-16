// =============================================================================
// Fähigkeitspunkte als Münzen (Wunsch Pascal 14.12.2026: „überall muss stehen, was es kostet,
// Bronze-, Silber- oder Goldpunkte – graphisch schön“). Eine Münze je Rang (Erfahrung, Bronze,
// Silber, Gold; Platin entfällt seit 14.12.2026), gestrichelt = beliebiger Punkt. Kosten einer Stufe: `stepCost`.
// CSS styles/28-mgrskills.css (.pc-*), Farben --coin-* in 00-base.css.
// =============================================================================
import { FULL_KEY_LEVEL, levelCost, MGR_MAX, RANK_CAP, type MgrSkill, type PointRank } from '../../game/managerSkills/skills';
import { fittingPoints, isRefresh, nextCost, type MgrSkillState } from '../../game/managerSkills/state';

/** Münzsorten (Wunsch Pascal 14.12.2026: keine eigene Erfahrungsmünze; Erfahrung und Startpunkte zählen als Bronze). */
// Seit 14.12.2026 abends auch ohne Platin (Pascal: „Platin-Punkte sollen weg“, alte Platinpunkte = Gold).
export type CoinRank = 'bronze' | 'silver' | 'gold';
export const COINS: CoinRank[] = ['gold', 'silver', 'bronze'];
export const coinOf = (r: PointRank | CoinRank | 'any'): CoinRank | 'any' => (r === 'start' || r === 'xp' ? 'bronze' : r === 'platinum' ? 'gold' : r);

export const COIN_LABEL: Record<CoinRank | 'any', string> = {
  bronze: 'Bronzepunkt', silver: 'Silberpunkt', gold: 'Goldpunkt', any: 'beliebiger Punkt',
};
/** Mehrzahl für das Konto. */
export const COIN_PLURAL: Record<CoinRank, string> = {
  bronze: 'Bronzepunkte', silver: 'Silberpunkte', gold: 'Goldpunkte',
};
/** Woher eine Münze kommt (kurz, als Erklärung im Konto). */
export const COIN_FROM: Record<CoinRank, string> = {
  bronze: 'Aus Siegen und kleinen Erfolgen', silver: 'Aus Erfolgen', gold: 'Aus großen Erfolgen und internationalen Titeln',
};

export function PointCoin({ r, size = 22, title }: { r: PointRank | CoinRank | 'any'; size?: number; title?: string }) {
  const rank = coinOf(r);
  return <i className="pc-coin" data-r={rank} style={{ width: size, height: size }} title={title ?? COIN_LABEL[rank]} aria-label={COIN_LABEL[rank]} />;
}

/** Schlüsselpunkt für eine Stufe: der niedrigste Rang, der bis dorthin reicht (null = jeder Punkt). */
export function keyRankFor(to: number): CoinRank | null {
  if (to <= RANK_CAP.bronze) return null;
  if (to <= RANK_CAP.silver) return 'silver';
  return 'gold';
}

/** Kosten einer Stufe als Münzen: Schlüsselpunkt (ab Stufe 7) + beliebige Punkte; Auffrischen = ein beliebiger. */
export function stepCost(to: number, refresh = false): (CoinRank | 'any')[] {
  if (to > MGR_MAX) return [];
  if (refresh) return ['any'];
  const key = keyRankFor(to);
  const n = levelCost(to);
  if (key && to >= FULL_KEY_LEVEL) return Array.from({ length: n }, () => key);
  return key ? [key, ...Array.from({ length: n - 1 }, () => 'any' as const)] : Array.from({ length: n }, () => 'any' as const);
}

/** Kosten in Worten: „1 Gold-Punkt oder besser + 1 beliebiger“. */
export function stepCostText(to: number, refresh = false): string {
  if (refresh) return 'Auffrischen: 1 beliebiger Punkt';
  const key = keyRankFor(to);
  const n = levelCost(to);
  if (!key) return n === 1 ? '1 beliebiger Punkt' : `${n} beliebige Punkte`;
  if (to >= FULL_KEY_LEVEL) return `${n} ${COIN_PLURAL[key]}`;
  const k = key === 'gold' ? COIN_LABEL.gold : `${COIN_LABEL[key]} oder besser`;
  return n > 1 ? `${k} + ${n - 1} beliebiger` : k;
}

/** Münzreihe der Kosten einer Stufe (mit „+“ dazwischen). */
export function CostCoins({ to, size = 20, refresh = false }: { to: number; size?: number; refresh?: boolean }) {
  const c = stepCost(to, refresh);
  return (
    <span className="pc-cost" title={stepCostText(to, refresh)}>
      {c.map((r, i) => <span key={i} className="pc-cost-i">{i > 0 && <span className="pc-plus">+</span>}<PointCoin r={r} size={size} /></span>)}
    </span>
  );
}

/** Warum die nächste Stufe nicht geht, in Worten (null = geht). Nennt zuerst die fehlende Münzsorte.
 *  Kurz, weil es im Knopf der Kachel steht (Wunsch Pascal 16.12.2026: muss in die Box passen). */
export function lockReason(st: MgrSkillState, k: MgrSkill): string | null {
  const lv = st.lv[k];
  if (lv >= MGR_MAX) return 'Höchste Stufe erreicht';
  if (fittingPoints(st, k) > 0) return null;
  const to = lv + 1;
  const cost = nextCost(st, k);
  if (isRefresh(st, k)) return '1 Punkt fehlt';
  const key = keyRankFor(to);
  if (key) {
    const order: CoinRank[] = ['bronze', 'silver', 'gold'];
    const fits = st.bank.filter((p) => p.rank === 'start' || order.indexOf(coinOf(p.rank) as CoinRank) >= order.indexOf(key)).length;
    // Stufe 10: alle Punkte vom Rang (zwei Goldpunkte), sonst ein Schlüsselpunkt.
    const needKey = to >= FULL_KEY_LEVEL ? cost - fits : fits ? 0 : 1;
    if (needKey > 1) return `${needKey} ${COIN_PLURAL[key]} fehlen`;
    if (needKey === 1) return `1 ${COIN_LABEL[key]} fehlt`;
  }
  const miss = Math.max(1, cost - st.bank.length);
  return miss === 1 ? '1 Punkt fehlt' : `${miss} Punkte fehlen`;
}
