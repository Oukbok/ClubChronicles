// =============================================================================
// BAU-POPOVER EINES BLOCKS im Planungsmodus „Stadion ausbauen“ (Wunsch Pascal):
// Ränge mit Platzkategorie und Reihen, Dach, VIP-Bereich, Logen (ganze Seite: für
// alle Blöcke, Logen +1 je Block), Bauweise (Anzeigetafel: Ausstattung, PlanExtras) – jede Änderung landet sofort im Entwurf, die Szene zeigt das Ergebnis.
// Unten die Wirkung dieses Blocks (bzw. der Seite); gebaut und bezahlt wird erst
// über die Entwurfs-Box (PlanPanel.tsx) – alle geplanten Blöcke in einem Schritt.
// Bauregeln (engine/stadiumRules.ts): je Rang vier feste Größen, die Ränge gelten für die ganze Tribüne, ein weiterer
// Rang erst ab Größe 3, Ecken offen/niedrig/voll, Platzangebot eng/normal/großzügig.
// Rechnung: engine/stadiumBlocks.ts über groupPlanFor (game/stadiumGame.ts).
// =============================================================================
import { yearOf } from '../../../engine/economy';
import {
  BLOCK_NAME, BLOCK_SIDE, ROOF_NAME, SIDE_NAME, TIER_NAME, blockCapacity, loungesAvailable,
  seatAvailable, sideBlocks, tierCapacity, vipAllowed, vipAvailable,
} from '../../../engine/stadiumBlocks';
import { groupPlanFor } from '../../../game/stadiumGame';
import { CORNER_NAME, SIZE_ROWS, SPACE_NAME, UNLOCK_ROWS, cornerBlock, cornerState, spaceOf, type CornerState, type SpaceKind } from '../../../engine/stadiumRules';
import { loungeLimit } from '../../../engine/stadiumStandard';
import { EPOCH_NAME, STYLE_LINES, STYLE_TEXT, StyleLine, blockStyle, epochChoices, epochOf, epochYear, stadiumStyle } from '../../../engine/stadiumStyles';
import type { Game } from '../../../game/state';
import type { RoofType, SeatType, StadiumBlock } from '../../../types';
import { fmtDM } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';

const SEATS: SeatType[] = ['steh', 'bank', 'schale', 'komfort', 'business'];
/** Platzart → Kategorie, wie sie verkauft wird. */
const SEAT_LABEL: Record<SeatType, string> = { steh: 'Steh', bank: 'Bank', schale: 'Sitz', komfort: 'Premium', business: 'Business' };
const ROOFS: RoofType[] = ['none', 'partial', 'full'];
const sign = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('de-DE');

export function BlockConfigurator({ g, draft, setDraft, targets, whole, setWhole, onClose, onReset }: {
  g: Game;
  /** Geplanter Zustand des angeklickten Blocks (Entwurf oder Bestand). */
  draft: StadiumBlock; setDraft: (b: StadiumBlock) => void;
  /** Alle Blöcke, die diese Bearbeitung plant (Block bzw. ganze Seite). */
  targets: StadiumBlock[];
  whole: boolean; setWhole: (w: boolean) => void; onClose: () => void; onReset: () => void;
}) {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(g.calendar.currentDate);
  const blocks = club.stadium.blocks!;
  const cur = blocks.find((b) => b.id === draft.id)!;
  const { plan, cost } = groupPlanFor(g, targets, { part: true });
  const side = BLOCK_SIDE[draft.id];
  const sideN = sideBlocks(side).length;
  const upd = (patch: Partial<StadiumBlock>) => setDraft({ ...draft, ...patch });
  const setTier = (i: number, patch: Partial<StadiumBlock['tiers'][number]>) =>
    upd({ tiers: draft.tiers.map((t, k) => (k === i ? { ...t, ...patch } : t)) });
  const maxL = loungeLimit(draft.id, club.stadium.built);
  // Bauweise: wie der Bestand, wie bisher oder im aktuellen Look (engine/stadiumStandard.ts)
  const st = club.stadium;
  // Stil: Linie frei, Epoche = aktuelle oder eine ältere, von der noch Teile stehen (engine/stadiumStyles.ts)
  const syCur = blockStyle(cur, st), syAll = stadiumStyle(st), syDraft = blockStyle(draft, st), epNow = epochOf(year);
  const epochs = [...new Set([...epochChoices(st, year), ...(cur.tiers.length ? [syCur.epoch] : [])])].sort((a, b) => a - b);
  const setEpoch = (e: number) => upd({ look: cur.tiers.length && e === syCur.epoch ? cur.look : epochYear(e, st, year), style: syDraft.line });
  const setLine = (l: StyleLine) => upd({ style: l });
  const fits = syDraft.line === syAll.line && syDraft.epoch === syAll.epoch;
  const straight = side === 'main' || side === 'opposite';
  const capNow = blockCapacity(cur);
  const corner = side === 'curve';
  const seatNew: SeatType = year >= 1998 ? 'schale' : draft.tiers[draft.tiers.length - 1]?.seat ?? (straight ? (seatAvailable('bank', year) ? 'bank' : 'schale') : 'steh');
  /** Ränge setzen; ohne Rang fallen Dach, Logen und VIP-Bereich weg. */
  const setTiers = (tiers: StadiumBlock['tiers']) => upd(tiers.length ? { tiers } : { tiers, roof: 'none', lounges: 0, vip: false, scoreboard: false });
  const top = draft.tiers[draft.tiers.length - 1];
  const canAdd = draft.tiers.length < 3 && (!top || top.rows >= UNLOCK_ROWS);
  // Ecke: Zustand gegenüber den Nachbartribünen (so, wie sie nach dem Entwurf aussehen)
  const planned = (targets.some((t) => t.id === draft.id) ? blocks.map((b) => targets.find((t) => t.id === b.id) ?? b) : blocks).map((b) => (b.id === draft.id ? draft : b));
  const cState = corner ? cornerState(planned, draft.id) : null;
  const setCorner = (s: CornerState) => { const t = cornerBlock(planned, draft.id, s, seatNew); setDraft(t.tiers.length ? { ...t, roof: draft.roof, look: draft.look, style: draft.style } : t); };
  const space: SpaceKind | 'mix' = draft.tiers.length && draft.tiers.every((t) => spaceOf(t) === spaceOf(draft.tiers[0])) ? spaceOf(draft.tiers[0]) : draft.tiers.length ? 'mix' : 'normal';
  const setSpace = (k: SpaceKind) => upd({ tiers: draft.tiers.map((t) => { const { space: _s, ...rest } = t; return k === 'normal' ? rest : { ...rest, space: k }; }) });

  return (
    <div className="bc">
      <header className="bc-head">
        <div className="bc-title">
          <b>{BLOCK_NAME[draft.id]}</b>
          <span>{cur.tiers.length ? `${capNow.toLocaleString('de-DE')} Plätze · ${cur.tiers.length} ${cur.tiers.length === 1 ? 'Rang' : 'Ränge'} · ${ROOF_NAME[cur.roof]}` : corner ? 'offene Ecke' : 'keine Tribüne'}</span>
        </div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>
      {sideN > 1 && (
        <div className="bc-scope" role="radiogroup" aria-label="Umfang">
          <button className={!whole ? 'on' : ''} onClick={() => setWhole(false)}>Nur dieser Block</button>
          <button className={whole ? 'on' : ''} onClick={() => setWhole(true)}>
            {side === 'curve' ? 'Alle 4 Kurven' : `Ganze ${SIDE_NAME[side]} (${sideN})`}{side !== 'curve' && <em>−5 %</em>}
          </button>
        </div>
      )}

      <div className="bc-scroll">
        <section className="bc-sec">
          <div className="bc-sec-h">
            <span>Ränge<InfoTip k="platzarten" /></span>
            {!corner && <span className="bc-sec-acts">
              <button className="bc-mini" disabled={draft.tiers.length <= (side === 'main' ? 1 : 0)} title="Obersten Rang abreißen" onClick={() => setTiers(draft.tiers.slice(0, -1))}>− Rang</button>
              <button className="bc-mini" disabled={!canAdd} title="Rang aufstocken" onClick={() => setTiers([...draft.tiers, { seat: seatNew, rows: SIZE_ROWS[0] }])}>+ Rang</button>
            </span>}
          </div>
          {corner ? (
            <div className="bc-chips bc-corner">
              {(['open', 'low', 'full'] as CornerState[]).map((s) => (
                <button key={s} className={cState === s ? 'on' : ''} onClick={() => setCorner(s)}>{CORNER_NAME[s]}</button>
              ))}
              <small>{cState === 'own' ? 'Die Ecke hat noch ihre frühere Höhe. ' : ''}Offen: keine Plätze. Niedrig: so hoch wie die niedrigere Nachbartribüne. Voll: so hoch wie die höhere.</small>
            </div>
          ) : (
            <div className="bc-note bc-rule">Die Ränge gelten für die ganze {SIDE_NAME[side]} – alle Blöcke sind gleich hoch. Ein weiterer Rang ist erst ab Größe 3 möglich.</div>
          )}
          {!draft.tiers.length && !corner && <div className="bc-note">Hier steht keine Tribüne. Mit „+ Rang“ entsteht ein Unterrang.</div>}
          {[...draft.tiers].map((t, i) => ({ t, i })).reverse().map(({ t, i }) => (
            <div key={i} className="bc-tier">
              <div className="bc-tier-top">
                <span className="bc-tier-name">{TIER_NAME[i]}</span>
                <span className="bc-tier-cap">{tierCapacity(draft.id, t).toLocaleString('de-DE')}<small> Plätze</small></span>
              </div>
              <div className="bc-chips">
                {SEATS.filter((s) => seatAvailable(s, year) || cur.tiers[i]?.seat === s).filter((s) => s !== 'business' || straight || t.seat === s).map((s) => (
                  <button key={s} className={t.seat === s ? 'on' : ''} onClick={() => setTier(i, { seat: s })}>{SEAT_LABEL[s]}</button>
                ))}
              </div>
              {!corner && <div className="bc-chips bc-sizes">
                <span>Ausbaugröße</span>
                {SIZE_ROWS.map((r, k) => (
                  <button key={r} className={t.rows === r ? 'on' : ''} disabled={r < UNLOCK_ROWS && i < draft.tiers.length - 1}
                    title={`${r} Reihen${r < UNLOCK_ROWS && i < draft.tiers.length - 1 ? ' – unter einem weiteren Rang mindestens Größe 3' : ''}`} onClick={() => setTier(i, { rows: r })}>{k + 1}</button>
                ))}
                <b>{t.rows} Reihen</b>
              </div>}
            </div>
          ))}
        </section>

        {draft.tiers.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Platzangebot<InfoTip k="stadionPlatzangebot" /></span></div>
          <div className="bc-chips bc-space">
            {(['tight', 'normal', 'wide'] as SpaceKind[]).map((k) => (
              <button key={k} className={space === k ? 'on' : ''} onClick={() => setSpace(k)}>{SPACE_NAME[k]}</button>
            ))}
            <small>{space === 'tight' ? 'Schmale Plätze, enge Reihen: 10 % mehr Plätze, weniger Komfort.' : space === 'wide' ? 'Breite Plätze, viel Beinfreiheit: 10 % weniger Plätze, mehr Komfort.' : 'Übliche Platzbreite und Reihentiefe.'}</small>
          </div>
        </section>}

        {draft.tiers.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Dach<InfoTip k="ueberdacht" /></span></div>
          <div className="bc-roofs">
            {ROOFS.map((r) => (
              <button key={r} className={draft.roof === r ? 'on' : ''} onClick={() => upd({ roof: r })}>
                <svg viewBox="0 0 48 28" aria-hidden="true">
                  <path d="M6 26 L6 18 L42 12 L42 26 Z" className="bc-roof-stand" />
                  {r !== 'none' && <path d={r === 'full' ? 'M3 9 L45 3 L45 6 L3 12 Z' : 'M24 6 L45 3 L45 6 L24 9 Z'} className="bc-roof-top" />}
                  {r !== 'none' && <path d={r === 'full' ? 'M5 11 L5 18 M43 6 L43 12' : 'M43 6 L43 12 M26 9 L26 15'} className="bc-roof-post" />}
                </svg>
                <span>{ROOF_NAME[r]}</span>
              </button>
            ))}
          </div>
        </section>}

        {draft.tiers.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Ausstattung</span></div>
          {vipAllowed(draft.id) && (
            <label className={`bc-opt ${!vipAvailable(year) && !draft.vip ? 'off' : ''}`}>
              <span><b>VIP-Bereich</b><small>{!vipAvailable(year) ? 'ab 1980' : whole ? `auf allen ${targets.filter((t) => vipAllowed(t.id)).length} Blöcken der Seite` : 'Business-Plätze mit Bewirtung'}</small></span>
              <button className={`toggle ${draft.vip ? 'on' : ''}`} disabled={!vipAvailable(year) && !draft.vip} onClick={() => upd({ vip: !draft.vip })} aria-label="VIP-Bereich" />
            </label>
          )}
          <div className={`bc-opt ${!loungesAvailable(year) ? 'off' : ''}`}>
            <span><b>Logen{whole ? ' je Block' : ''}</b><small>{!loungesAvailable(year) ? 'ab 1985' : whole ? `jeder Klick: +1 auf allen ${targets.length} Blöcken · zusammen ${targets.reduce((a, t) => a + t.lounges, 0)}` : `höchstens ${maxL} in diesem Block`}</small></span>
            <span className="bc-step">
              <button disabled={draft.lounges <= 0} onClick={() => upd({ lounges: draft.lounges - 1 })} aria-label="Weniger Logen">−</button>
              <b>{draft.lounges}</b>
              <button disabled={!loungesAvailable(year) || draft.lounges >= maxL} onClick={() => upd({ lounges: draft.lounges + 1 })} aria-label="Mehr Logen">+</button>
            </span>
          </div>
        </section>}

        <section className="bc-sec">
          <div className="bc-sec-h"><span>Stil<InfoTip k="stadionBauweise" /></span></div>
          <div className="bc-chips bc-look">
            {STYLE_LINES.map((l) => (
              <button key={l.id} className={syDraft.line === l.id ? 'on' : ''} onClick={() => setLine(l.id)}>{l.name}</button>
            ))}
          </div>
          <div className="bc-chips bc-look">
            {epochs.map((e) => (
              <button key={e} className={syDraft.epoch === e ? 'on' : ''} onClick={() => setEpoch(e)}>
                {EPOCH_NAME[e]}{e === epNow ? ' · aktuell' : ''}
              </button>
            ))}
            <small>{STYLE_TEXT[syDraft.line][syDraft.epoch]}{fits ? '.' : ' – weicht vom übrigen Stadion ab.'}</small>
          </div>
        </section>

        {plan.changed && <>
          {plan.notes.map((n) => <div key={n} className="bc-note">{n}</div>)}
          {plan.errors.map((e) => <div key={e} className="bc-note neg">{e}</div>)}
        </>}
      </div>

      <footer className="bc-foot">
        {!plan.changed ? (
          <div className="bc-idle">Passe Ränge, Platzangebot, Dach oder Ausstattung an – die Szene zeigt sofort das Ergebnis. Gebaut und bezahlt wird erst mit „Bauen“ im Entwurf.</div>
        ) : (
          <div className="bc-cost bc-cost4">
            <div><span>{targets.length > 1 ? `${targets.length} Blöcke` : 'Kapazität'}</span><b className={plan.addCapacity > 0 ? 'pos' : plan.addCapacity < 0 ? 'neg' : ''}>{sign(plan.addCapacity)}</b></div>
            <div><span>Kosten</span><b>{fmtDM(cost)}</b></div>
            <div><span>Bauzeit</span><b>{plan.months} Mon.</b></div>
            <div><span>Fans</span><b className={plan.mood < 0 ? 'neg' : plan.mood > 0 ? 'pos' : ''}>{plan.mood ? `${plan.mood > 0 ? '+' : ''}${plan.mood}` : '±0'}</b></div>
          </div>
        )}
        <div className="bc-go">
          <button className="bc-reset" disabled={!plan.changed} onClick={onReset}>{targets.length > 1 ? 'Seite zurücksetzen' : 'Block zurücksetzen'}</button>
          <button className="b3 b3-s bc-done" onClick={onClose}>Fertig</button>
        </div>
      </footer>
    </div>
  );
}
