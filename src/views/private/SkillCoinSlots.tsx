// =============================================================================
// Kostenfelder einer Fähigkeitsstufe (Wunsch Pascal 17.12.2026): „zeige die vergraute Vorschau der
// Münzen. man muss sie immer selbst reinziehen um aufzuleveln“. Je Feld eine graue Münze der
// verlangten Sorte (gestrichelt = jede Münze); Münzen aus dem Konto hineinziehen (Ziel = ganze Kachel,
// `data-drop="sk:<Fähigkeit>"`) oder anklicken und Feld anklicken. Erst wenn alle Felder belegt sind,
// wird der Knopf „Level N“ frei (spendSkillCoins in game/managerSkills/uses.ts). Gelegte Münze per
// Klick zurück ins Konto. Feste Größe: die Felder ändern nur ihren Inhalt.
// Passt eine Münze nicht (Bronze auf ein Goldfeld, Wunsch Pascal 19.12.2026), erscheint unter den Feldern
// kurz ein dezenter Hinweis „Hier muss ein Goldpunkt rein“ (showSlotHint, schwebt über der Seite, verschiebt nichts).
// CSS styles/28-mgrskills.css (.scs-*).
// =============================================================================
import type { MgrSkill } from '../../game/managerSkills/skills';
import { isRefresh, type MgrSkillState } from '../../game/managerSkills/state';
import { skillCoinFits, skillSlots, spendSkillCoins, startPoints, type SkillSlot } from '../../game/managerSkills/uses';
import type { Game } from '../../game/state';
import { COIN_LABEL, PointCoin, type CoinRank } from './PointCoin';
import { coinCounts, type CoinStageState } from './SkillUses';

const T = {
  slot: (c: string) => `${c} hierher ziehen`,
  back: (c: string) => `${c} zurück ins Konto`,
};

/** Hinweis je verlangter Sorte (ganze Sätze, damit die Sprachschicht sie als Ganzes übersetzt). */
const NEED_HINT: Record<'silver' | 'gold', string> = {
  gold: 'Hier muss ein Goldpunkt rein',
  silver: 'Hier muss ein Silber- oder Goldpunkt rein',
};

let hintEl: HTMLElement | null = null;
let hintTimer = 0;
/** Dezenter Hinweis unter den Feldern einer Kachel (`data-scs`), blendet nach gut 2 s aus. Hängt am body
 *  (Kacheln schneiden ab), verschiebt also nichts. */
function showSlotHint(key: string, text: string) {
  const all = document.querySelectorAll<HTMLElement>(`[data-scs="${key}"]`);
  const a = all[all.length - 1];
  if (!a) return;
  window.clearTimeout(hintTimer);
  hintEl?.remove();
  const el = document.createElement('div');
  el.className = 'scs-hint';
  el.setAttribute('role', 'status');
  const r = a.getBoundingClientRect();
  // Schrift nach der gezeigten Feldgröße (Fenster und Seite sind unterschiedlich skaliert), mindestens 12 px.
  el.style.fontSize = `${Math.max(12, Math.round(r.height * 0.52))}px`;
  el.textContent = text;
  document.body.appendChild(el);
  hintEl = el;
  const w = el.offsetWidth;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w));
  el.style.left = `${left}px`;
  el.style.top = `${r.bottom + 8}px`;
  el.style.setProperty('--scs-hint-x', `${Math.round(r.left + r.width / 2 - left)}px`);
  hintTimer = window.setTimeout(() => {
    el.classList.add('out');
    hintTimer = window.setTimeout(() => { el.remove(); if (hintEl === el) hintEl = null; }, 250);
  }, 2400);
}

export const skillKey = (k: MgrSkill) => `sk:${k}`;

/** Startpunkte, die noch nicht als Bronze in einem Schlüsselfeld liegen (dürfen dort Silber/Gold ersetzen). */
function startFree(st: MgrSkillState, cs: CoinStageState): number {
  let used = 0;
  for (const [key, list] of Object.entries(cs.stage)) {
    if (!key.startsWith('sk:') || !list) continue;
    const k = key.slice(3) as MgrSkill;
    const slots = skillSlots(st.lv[k] + 1, isRefresh(st, k));
    list.forEach((c, i) => { if (c === 'bronze' && slots[i] && slots[i] !== 'any') used++; });
  }
  return startPoints(st) - used;
}

/** Zustand einer Kachel: Felder, gelegte Münzen, voll?, Ablegen/Zurücknehmen/Einsetzen. */
export function useSkillSlots(g: Game, st: MgrSkillState, k: MgrSkill, cs: CoinStageState, onDone: () => void) {
  const key = skillKey(k);
  const slots: SkillSlot[] = skillSlots(st.lv[k] + 1, isRefresh(st, k));
  const placed = slots.map((_, i) => cs.stage[key]?.[i] ?? null);
  const full = slots.length > 0 && placed.every(Boolean);
  const fits = (c: CoinRank, i: number) => skillCoinFits(c, slots[i], startFree(st, cs));
  /** Hinweis, welche Münze in Feld `i` gehört (nur Schlüsselfelder Silber/Gold). */
  const hint = (i: number) => {
    const need = slots[i];
    if (need === 'silver' || need === 'gold') showSlotHint(key, NEED_HINT[need]);
  };
  const put = (c: CoinRank | null, at?: number) => {
    if (!c || coinCounts(st, cs.stage)[c] <= 0) return;
    const i = at ?? placed.findIndex((p, ix) => !p && fits(c, ix));
    if (i >= 0 && !placed[i] && !fits(c, i)) { hint(i); return; }
    if (i < 0) { hint(placed.findIndex((p, ix) => !p && !fits(c, ix))); return; }
    if (placed[i]) return;
    const next = [...placed];
    next[i] = c;
    cs.setStage({ ...cs.stage, [key]: next });
    cs.setPicked(null);
  };
  const takeBack = (i: number) => {
    const next = [...placed];
    next[i] = null;
    cs.setStage({ ...cs.stage, [key]: next });
  };
  const fire = () => {
    if (!full) return;
    if (spendSkillCoins(g, k, placed as CoinRank[])) {
      const next = { ...cs.stage };
      delete next[key];
      cs.setStage(next);
      onDone();
    }
  };
  if (slots.length) cs.drops.current[key] = (c) => put(c);
  else delete cs.drops.current[key];
  return { key, slots, placed, full, fits, put, takeBack, fire };
}
export type SkillSlotsState = ReturnType<typeof useSkillSlots>;

/** Die Felder: graue Vorschau der verlangten Münze, gelegte Münze in Farbe; beim Ziehen leuchten passende Felder. */
export function SkillCoinSlots({ s, cs, size = 24 }: { s: SkillSlotsState; cs: CoinStageState; size?: number }) {
  return (
    <span className="scs" data-scs={s.key} style={{ ['--scs-size' as string]: `${size + 4}px` }}>
      {s.slots.map((need, i) => {
        const c = s.placed[i];
        const label = COIN_LABEL[need];
        return (
          <span key={i} className="scs-i">
            {i > 0 && <span className="pc-plus">+</span>}
            {c ? (
              <button type="button" className="scs-slot on" onClick={() => s.takeBack(i)} title={T.back(COIN_LABEL[c])} aria-label={T.back(COIN_LABEL[c])}>
                <PointCoin r={c} size={size} />
              </button>
            ) : (
              <button type="button" className={`scs-slot${cs.picked && s.fits(cs.picked, i) ? ' armed' : ''}${cs.dragging && s.fits(cs.dragging, i) ? ' glow' : ''}`}
                onClick={() => s.put(cs.picked, i)} title={T.slot(label)} aria-label={T.slot(label)}>
                <span className="scs-ghost"><PointCoin r={need} size={size} title={label} /></span>
              </button>
            )}
          </span>
        );
      })}
    </span>
  );
}
