// =============================================================================
// Einsätze: übrige Fähigkeitspunkte für einen einmaligen Vorteil (Wunsch Pascal 13.12.2026).
// Seit 14.12.2026 (Wunsch Pascal): je Aktion zwei Münzfelder. Münzen per Drag & Drop aus dem Konto
// in die Felder ziehen; die Kombination bestimmt die Stärke (useFactor: Bronze 1, Silber 2, Gold 3,
// Summe / 4). Angezeigt wird nur die Wirkung der gerade gelegten Münzen (leer = ±0), keine Vorschau
// je Münze. Mit zwei Münzen wird „Einsetzen“ frei. Ersatz ohne Maus: Münze anklicken, dann Feld.
// Eine gelegte Münze geht per Klick zurück ins Konto. Logik game/managerSkills/uses.ts; gezeigt im
// Fenster „Neue Fähigkeitspunkte“ (Konto = CoinBank im Kopf) und unter Privat › Fähigkeiten.
// Feste Größen: Felder und Karten ändern nur ihren Inhalt, nichts verschiebt sich.
// =============================================================================
import { useState, type DragEvent } from 'react';
import type { Game } from '../../game/state';
import { coinOf as rankCoin, MGR_USES, spendUse, sponsorBase, USE_COST, USE_TEXT, useBlock, useFactor, useFx, type MgrUse } from '../../game/managerSkills/uses';
import { ensureMgrSkills, type MgrSkillState } from '../../game/managerSkills/state';
import { fmtPrice } from '../../ui/format';
import { uiScale } from '../../ui/floating';
import { COIN_FROM, COIN_LABEL, COIN_PLURAL, COINS, PointCoin, type CoinRank } from './PointCoin';

const DRAG_TYPE = 'text/plain';
const DRAG_PREFIX = 'pitchside-coin:';

const T = {
  season: 'Diese Saison erledigt',
  points: 'Zu wenige Münzen',
  club: 'Nur mit eigenem Verein',
  use: 'Einsetzen',
  slot: 'Münze hierher ziehen',
  back: (c: string) => `${c} zurück ins Konto`,
  fx: 'Wirkung',
};

/** Gelegte Münzen je Aktion (nur Anzeige, das Konto ändert sich erst beim Einsetzen). */
export type CoinStage = Partial<Record<MgrUse, CoinRank[]>>;

/** Gelegte Münzen + gewählte Münze (Klick-Ersatz), geteilt zwischen Konto und Aktionen. */
export function useCoinStage() {
  const [stage, setStage] = useState<CoinStage>({});
  const [picked, setPicked] = useState<CoinRank | null>(null);
  return { stage, setStage, picked, setPicked };
}
export type CoinStageState = ReturnType<typeof useCoinStage>;

/** Münzen je Sorte auf dem Konto (Erfahrung/Start = Bronze), abzüglich der gelegten. */
export function coinCounts(st: MgrSkillState, stage?: CoinStage): Record<CoinRank, number> {
  const c: Record<CoinRank, number> = { gold: 0, silver: 0, bronze: 0 };
  for (const p of st.bank) c[rankCoin(p.rank) as CoinRank]++;
  for (const list of Object.values(stage ?? {})) for (const r of list ?? []) c[r]--;
  return c;
}

const readDrag = (e: DragEvent): CoinRank | null => {
  const d = e.dataTransfer.getData(DRAG_TYPE);
  return d.startsWith(DRAG_PREFIX) ? (d.slice(DRAG_PREFIX.length) as CoinRank) : null;
};

/** Ziehbild = eine einzelne Münze mittig am Mauszeiger statt der ganzen Kontozeile (Wunsch Pascal 16.12.2026).
 *  Die Münze hängt kurz außerhalb des Bildes an <body> (Größe wie eine gelegte Münze, mit der UI skaliert). */
function coinDragImage(e: DragEvent, c: CoinRank) {
  if (typeof e.dataTransfer.setDragImage !== 'function') return;
  const size = Math.round(34 * uiScale());
  const el = document.createElement('i');
  el.className = 'pc-coin pc-drag';
  el.dataset.r = c;
  el.style.width = el.style.height = `${size}px`;
  document.body.appendChild(el);
  e.dataTransfer.setDragImage(el, size / 2, size / 2);
  setTimeout(() => el.remove(), 0);
}

/** Konto „Verfügbare Punkte“: alle Sorten, auch mit 0 (Wunsch Pascal). Münzen lassen sich ziehen oder anklicken. */
export function CoinBank({ st, cs, compact }: { st: MgrSkillState; cs: CoinStageState; compact?: boolean }) {
  const counts = coinCounts(st, cs.stage);
  return (
    <div className={compact ? 'pcb pcb-compact' : 'pcb'}>
      {COINS.map((c) => {
        const n = counts[c];
        return (
          <button key={c} type="button" className={`pcb-row${n ? '' : ' empty'}${cs.picked === c ? ' on' : ''}`} data-coin={c}
            draggable={n > 0} disabled={!n}
            onDragStart={n ? (e) => { e.dataTransfer.setData(DRAG_TYPE, DRAG_PREFIX + c); e.dataTransfer.effectAllowed = 'move'; coinDragImage(e, c); cs.setPicked(c); } : undefined}
            onDragEnd={() => cs.setPicked(null)}
            onClick={() => cs.setPicked(cs.picked === c ? null : c)} title={COIN_FROM[c]}>
            <PointCoin r={c} size={compact ? 20 : 24} />
            <span>{COIN_PLURAL[c]}:</span>
            <b>{n}</b>
          </button>
        );
      })}
    </div>
  );
}

/** Wirkung der gelegten Münzen als Text (leer = ±0). */
function fxText(g: Game, u: MgrUse, coins: CoinRank[]): string {
  if (!coins.length) return '±0';
  if (u === 'sponsor') return `+${fmtPrice(Math.round(sponsorBase(g) * useFactor(coins)))}`;
  return `+${useFx(u, coins)}`;
}

export function SkillUses({ g, onUse, strip, cs: csIn }: {
  g: Game; onUse: () => void; strip?: boolean;
  /** Geteilter Zustand mit dem Konto im Fenster; ohne zeigt die Liste ihr eigenes Konto. */
  cs?: CoinStageState;
}) {
  const st = ensureMgrSkills(g);
  const own = useCoinStage();
  const cs = csIn ?? own;
  const [over, setOver] = useState<string | null>(null);
  const avail = coinCounts(st, cs.stage);
  const put = (u: MgrUse, c: CoinRank | null) => {
    setOver(null);
    if (!c || avail[c] <= 0) return;
    const cur = cs.stage[u] ?? [];
    if (cur.length >= USE_COST) return;
    cs.setStage({ ...cs.stage, [u]: [...cur, c] });
    cs.setPicked(null);
  };
  const takeBack = (u: MgrUse, i: number) => {
    const cur = [...(cs.stage[u] ?? [])];
    cur.splice(i, 1);
    cs.setStage({ ...cs.stage, [u]: cur });
  };
  const fire = (u: MgrUse) => {
    const coins = cs.stage[u] ?? [];
    if (coins.length !== USE_COST) return;
    if (spendUse(g, u, coins)) { const next = { ...cs.stage }; delete next[u]; cs.setStage(next); onUse(); }
  };
  return (
    <div className={strip ? 'msu-wrap msu-wrap-strip' : 'msu-wrap'}>
      {!csIn && <CoinBank st={st} cs={own} compact />}
      <div className={strip ? 'msu-list msu-strip' : 'msu-list'}>
        {MGR_USES.map((u) => {
          const coins = cs.stage[u] ?? [];
          const block = useBlock(g, st, u);
          const ok = !block;
          const full = coins.length >= USE_COST;
          return (
            <div key={u} className={`msu-row${ok ? '' : ' msu-off'}${over === u ? ' over' : ''}`} data-use={u} title={USE_TEXT[u].text}
              onDragOver={ok && !full ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== u) setOver(u); } : undefined}
              onDragLeave={() => setOver((o) => (o === u ? null : o))}
              onDrop={ok && !full ? (e) => { e.preventDefault(); put(u, readDrag(e)); } : undefined}>
              <div className="msu-txt">
                <b>{USE_TEXT[u].label}</b>
                <small>{block ? T[block] : USE_TEXT[u].fx}</small>
              </div>
              <div className="msu-slots">
                {Array.from({ length: USE_COST }, (_, i) => {
                  const c = coins[i];
                  return c ? (
                    <button key={i} type="button" className="msu-slot on" onClick={() => takeBack(u, i)} title={T.back(COIN_LABEL[c])} aria-label={T.back(COIN_LABEL[c])}>
                      <PointCoin r={c} size={28} />
                    </button>
                  ) : (
                    <button key={i} type="button" className={`msu-slot${ok && cs.picked ? ' armed' : ''}`} disabled={!ok}
                      onClick={() => put(u, cs.picked)} title={T.slot} aria-label={T.slot} />
                  );
                })}
              </div>
              <span className={`msu-fx${coins.length ? ' on' : ''}`}><small>{strip && block ? T[block] : strip ? USE_TEXT[u].fx : T.fx}</small><b>{fxText(g, u, coins)}</b></span>
              <button type="button" className="b3 msu-go" disabled={!ok || !full} onClick={() => fire(u)}>{T.use}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
