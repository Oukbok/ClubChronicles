// =============================================================================
// Einsätze: übrige Fähigkeitspunkte für einen einmaligen Vorteil (Wunsch Pascal 13.12.2026).
// Seit 14.12.2026 (Wunsch Pascal): je Aktion zwei Münzfelder. Münzen per Drag & Drop aus dem Konto
// in die Felder ziehen; die Kombination bestimmt die Stärke (useFactor: Bronze 1, Silber 2, Gold 3,
// Summe / 4). Angezeigt wird nur die Wirkung der gerade gelegten Münzen (leer = ±0), keine Vorschau
// je Münze. Mit zwei Münzen wird „Einsetzen“ frei. Ersatz ohne Maus: Münze anklicken, dann Feld.
// Eine gelegte Münze geht per Klick zurück ins Konto. Logik game/managerSkills/uses.ts; gezeigt im
// Fenster „Neue Fähigkeitspunkte“ (Konto = CoinBank im Kopf) und unter Privat › Fähigkeiten.
// Ziehen (Wahl Pascal 17.12.2026, Mockup 03): eigenes Ziehen per Pointer-Events statt Browser-Drag & Drop –
// eine einzelne, deckende Münze mit Schatten hängt am Mauszeiger, alle freien Felder leuchten.
// Feste Größen: Felder und Karten ändern nur ihren Inhalt, nichts verschiebt sich.
// =============================================================================
import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Game } from '../../game/state';
import { coinOf as rankCoin, MGR_USES, spendUse, sponsorBase, USE_COST, USE_TEXT, useBlock, useFactor, useFx, type MgrUse } from '../../game/managerSkills/uses';
import { ensureMgrSkills, type MgrSkillState } from '../../game/managerSkills/state';
import { fmtPrice } from '../../ui/format';
import { uiScale } from '../../ui/floating';
import { COIN_FROM, COIN_LABEL, COIN_PLURAL, COINS, PointCoin, type CoinRank } from './PointCoin';

const T = {
  season: 'Diese Saison erledigt',
  points: 'Zu wenige Münzen',
  club: 'Nur mit eigenem Verein',
  use: 'Einsetzen',
  slot: 'Münze hierher ziehen',
  back: (c: string) => `${c} zurück ins Konto`,
  fx: 'Wirkung',
};

/** Gelegte Münzen je Ziel (Aktion oder `sk:<Fähigkeit>`, nur Anzeige; das Konto ändert sich erst beim Einsetzen).
 *  Bei Fähigkeiten zählt die Lage im Feld, freie Felder sind null. */
export type CoinStage = Partial<Record<string, (CoinRank | null)[]>>;

/** Gelegte Münzen + gewählte Münze (Klick-Ersatz), geteilt zwischen Konto und Aktionen. */
export function useCoinStage() {
  const [stage, setStage] = useState<CoinStage>({});
  const [picked, setPicked] = useState<CoinRank | null>(null);
  /** Gerade gezogene Münze (zählt im Konto schon als weg) und Aktion unter dem Zeiger. */
  const [dragging, setDragging] = useState<CoinRank | null>(null);
  const [over, setOver] = useState<string | null>(null);
  /** Ablegen je Ziel (Aktion bzw. `sk:<Fähigkeit>`), gesetzt von Aktionsliste und Fähigkeitskacheln. */
  const drops = useRef<Record<string, (c: CoinRank) => void>>({});
  return { stage, setStage, picked, setPicked, dragging, setDragging, over, setOver, drops };
}
export type CoinStageState = ReturnType<typeof useCoinStage>;

/** Münzen je Sorte auf dem Konto (Erfahrung/Start = Bronze), abzüglich der gelegten. */
export function coinCounts(st: MgrSkillState, stage?: CoinStage): Record<CoinRank, number> {
  const c: Record<CoinRank, number> = { gold: 0, silver: 0, bronze: 0 };
  for (const p of st.bank) c[rankCoin(p.rank) as CoinRank]++;
  for (const list of Object.values(stage ?? {})) for (const r of list ?? []) if (r) c[r]--;
  return c;
}

/** Ziel unter dem Zeiger (nur freie, erlaubte Ziele tragen data-drop). */
const dropAt = (x: number, y: number): string | null => {
  const el = document.elementFromPoint(x, y)?.closest('[data-drop]') as HTMLElement | null;
  return el?.dataset.drop ?? null;
};

/** Eigenes Ziehen einer Münze: ab 4 px Bewegung hängt eine deckende Münze (Größe wie im Feld, mit der UI
 *  skaliert) mittig am Zeiger; Loslassen über einer freien Aktion legt sie ab. Ein Klick ohne Bewegung
 *  bleibt der Klick-Ersatz (Münze wählen). */
function startCoinDrag(e: RPointerEvent<HTMLButtonElement>, c: CoinRank, cs: CoinStageState, done: () => void) {
  if (e.button !== 0) return;
  const btn = e.currentTarget;
  const x0 = e.clientX, y0 = e.clientY;
  let ghost: HTMLElement | null = null;
  try { btn.setPointerCapture(e.pointerId); } catch { /* ohne Capture geht es auch */ }
  const place = (x: number, y: number) => { if (ghost) ghost.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(-8deg)`; };
  const move = (ev: PointerEvent) => {
    if (!ghost) {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      const size = Math.round(46 * uiScale());
      ghost = document.createElement('i');
      ghost.className = 'pc-coin pc-drag';
      ghost.dataset.r = c;
      ghost.style.width = ghost.style.height = `${size}px`;
      document.body.appendChild(ghost);
      cs.setDragging(c);
      cs.setPicked(c);
    }
    place(ev.clientX, ev.clientY);
    cs.setOver(dropAt(ev.clientX, ev.clientY));
  };
  const end = (ev: PointerEvent, ok: boolean) => {
    btn.removeEventListener('pointermove', move);
    btn.removeEventListener('pointerup', up);
    btn.removeEventListener('pointercancel', cancel);
    if (!ghost) return;
    ghost.remove();
    done();
    const u = ok ? dropAt(ev.clientX, ev.clientY) : null;
    cs.setDragging(null);
    cs.setOver(null);
    cs.setPicked(null);
    if (u) cs.drops.current[u]?.(c);
  };
  const up = (ev: PointerEvent) => end(ev, true);
  const cancel = (ev: PointerEvent) => end(ev, false);
  btn.addEventListener('pointermove', move);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', cancel);
}

/** Konto „Verfügbare Punkte“: alle Sorten, auch mit 0 (Wunsch Pascal). Münzen lassen sich ziehen oder anklicken. */
export function CoinBank({ st, cs, compact }: { st: MgrSkillState; cs: CoinStageState; compact?: boolean }) {
  const counts = coinCounts(st, cs.stage);
  // Nach einem Ziehen den folgenden Klick schlucken (sonst wäre die Münze danach gewählt).
  const dragged = useRef(false);
  return (
    <div className={compact ? 'pcb pcb-compact' : 'pcb'}>
      {COINS.map((c) => {
        const n = counts[c];
        const shown = n - (cs.dragging === c ? 1 : 0);
        return (
          <button key={c} type="button" className={`pcb-row${n ? '' : ' empty'}${cs.picked === c ? ' on' : ''}`} data-coin={c}
            disabled={!n}
            onPointerDown={n ? (e) => startCoinDrag(e, c, cs, () => { dragged.current = true; }) : undefined}
            onClick={() => { if (dragged.current) { dragged.current = false; return; } cs.setPicked(cs.picked === c ? null : c); }} title={COIN_FROM[c]}>
            <PointCoin r={c} size={compact ? 20 : 24} />
            <span>{COIN_PLURAL[c]}:</span>
            <b>{shown}</b>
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

export function SkillUses({ g, onUse, strip, cs: csIn, bank }: {
  g: Game; onUse: () => void; strip?: boolean;
  /** Konto auch bei geteiltem Zustand zeigen (Privat › Fähigkeiten). */
  bank?: boolean;
  /** Geteilter Zustand mit dem Konto im Fenster; ohne zeigt die Liste ihr eigenes Konto. */
  cs?: CoinStageState;
}) {
  const st = ensureMgrSkills(g);
  const own = useCoinStage();
  const cs = csIn ?? own;
  const avail = coinCounts(st, cs.stage);
  const put = (u: MgrUse, c: CoinRank | null) => {
    if (!c || avail[c] <= 0 || useBlock(g, st, u)) return;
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
  for (const u of MGR_USES) cs.drops.current[u] = (c) => put(u, c);
  const fire = (u: MgrUse) => {
    const coins = (cs.stage[u] ?? []).filter((c): c is CoinRank => !!c);
    if (coins.length !== USE_COST) return;
    if (spendUse(g, u, coins)) { const next = { ...cs.stage }; delete next[u]; cs.setStage(next); onUse(); }
  };
  return (
    <div className={strip ? 'msu-wrap msu-wrap-strip' : 'msu-wrap'}>
      {(!csIn || bank) && <CoinBank st={st} cs={cs} compact />}
      <div className={strip ? 'msu-list msu-strip' : 'msu-list'}>
        {MGR_USES.map((u) => {
          const coins = (cs.stage[u] ?? []).filter((c): c is CoinRank => !!c);
          const block = useBlock(g, st, u);
          const ok = !block;
          const full = coins.length >= USE_COST;
          return (
            <div key={u} className={`msu-row${ok ? '' : ' msu-off'}${cs.over === u ? ' over' : ''}`} data-use={u} data-drop={ok && !full ? u : undefined} title={USE_TEXT[u].text}>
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
                    <button key={i} type="button" className={`msu-slot${ok && cs.picked ? ' armed' : ''}${ok && cs.dragging ? ' glow' : ''}`} disabled={!ok}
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
