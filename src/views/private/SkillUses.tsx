// =============================================================================
// Einsätze: übrige Fähigkeitspunkte für einen einmaligen Vorteil (Wunsch Pascal 13.12.2026).
// Seit 14.12.2026 (Wunsch Pascal): eine Münze per Drag & Drop aus dem Konto auf eine Aktion ziehen,
// je stärker die Münze, desto größer die Wirkung (USE_BOOST). Ersatz ohne Maus: Münze anklicken
// (lila Ring), dann die Aktion anklicken. Logik game/managerSkills/uses.ts; gezeigt im Fenster
// „Neue Fähigkeitspunkte“ (Konto = CoinBank im Kopf) und unter Privat › Fähigkeiten.
// Feste Größen: Karten ändern nur ihren Text, nichts verschiebt sich.
// =============================================================================
import { useState, type DragEvent } from 'react';
import type { Game } from '../../game/state';
import { coinOf as rankCoin, MGR_USES, spendUse, sponsorBase, USE_BOOST, USE_TEXT, useBlock, useFx, type MgrUse } from '../../game/managerSkills/uses';
import { ensureMgrSkills, type MgrSkillState } from '../../game/managerSkills/state';
import { fmtPrice } from '../../ui/format';
import { COIN_FROM, COIN_PLURAL, COINS, PointCoin, type CoinRank } from './PointCoin';

const DRAG_TYPE = 'text/plain';
const DRAG_PREFIX = 'pitchside-coin:';

const T = {
  season: 'Diese Saison erledigt',
  points: 'Keine Münze im Konto',
  club: 'Nur mit eigenem Verein',
  drop: 'Münze hierher ziehen',
  dropPicked: 'Hier einsetzen',
  sponsor: (v: string) => `Einnahme mit Silber etwa ${v}`,
  bank: 'Verfügbare Punkte',
};

/** Münzen je Sorte auf dem Konto (Erfahrung/Start = Bronze). */
export function coinCounts(st: MgrSkillState): Record<CoinRank, number> {
  const c: Record<CoinRank, number> = { platinum: 0, gold: 0, silver: 0, bronze: 0 };
  for (const p of st.bank) c[rankCoin(p.rank)]++;
  return c;
}

/** Konto „Verfügbare Punkte“: alle Sorten, auch mit 0 (Wunsch Pascal). Münzen lassen sich ziehen oder anklicken. */
export function CoinBank({ st, picked, onPick, compact }: { st: MgrSkillState; picked: CoinRank | null; onPick: (c: CoinRank | null) => void; compact?: boolean }) {
  const counts = coinCounts(st);
  const start = (c: CoinRank) => (e: DragEvent) => {
    e.dataTransfer.setData(DRAG_TYPE, DRAG_PREFIX + c);
    e.dataTransfer.effectAllowed = 'move';
    onPick(c);
  };
  return (
    <div className={compact ? 'pcb pcb-compact' : 'pcb'}>
      {COINS.map((c) => {
        const n = counts[c];
        return (
          <button key={c} type="button" className={`pcb-row${n ? '' : ' empty'}${picked === c ? ' on' : ''}`} data-coin={c}
            draggable={n > 0} disabled={!n} onDragStart={n ? start(c) : undefined} onDragEnd={() => onPick(null)}
            onClick={() => onPick(picked === c ? null : c)} title={COIN_FROM[c]}>
            <PointCoin r={c} size={compact ? 20 : 24} />
            <span>{COIN_PLURAL[c]}:</span>
            <b>{n}</b>
          </button>
        );
      })}
    </div>
  );
}

/** Wirkung je Münze als kleine Reihe: [Bronze] +3 [Silber] +5 … (Sponsorenabend als Faktor). */
function BoostRow({ u }: { u: MgrUse }) {
  return (
    <span className="msu-boost">
      {(['bronze', 'silver', 'gold', 'platinum'] as const).map((c) => (
        <span key={c} className="msu-boost-i"><PointCoin r={c} size={15} />{u === 'sponsor' ? `×${USE_BOOST[c].toLocaleString('de-DE')}` : `+${useFx(u, c)}`}</span>
      ))}
    </span>
  );
}

export function SkillUses({ g, onUse, strip, picked: pickedIn, onPick: onPickIn }: {
  g: Game; onUse: () => void; strip?: boolean;
  /** Gewählte Münze (Klick-Ersatz für Drag & Drop); ohne diese Angaben zeigt die Liste ihr eigenes Konto. */
  picked?: CoinRank | null; onPick?: (c: CoinRank | null) => void;
}) {
  const st = ensureMgrSkills(g);
  const [own, setOwn] = useState<CoinRank | null>(null);
  const [over, setOver] = useState<MgrUse | null>(null);
  const picked = onPickIn ? pickedIn ?? null : own;
  const pick = onPickIn ?? setOwn;
  const use = (u: MgrUse, c: CoinRank | null) => {
    setOver(null);
    if (!c || coinCounts(st)[c] <= 0) return;
    if (spendUse(g, u, c)) { pick(null); onUse(); }
  };
  return (
    <div className={strip ? 'msu-wrap msu-wrap-strip' : 'msu-wrap'}>
      {!onPickIn && <CoinBank st={st} picked={own} onPick={setOwn} compact />}
      <div className={strip ? 'msu-list msu-strip' : 'msu-list'}>
        {MGR_USES.map((u) => {
          const block = useBlock(g, st, u);
          const ok = !block;
          return (
            <div key={u} className={`msu-row${ok ? ' msu-drop' : ' msu-off'}${over === u ? ' over' : ''}${ok && picked ? ' armed' : ''}`} data-use={u}
              title={USE_TEXT[u].text}
              onDragOver={ok ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== u) setOver(u); } : undefined}
              onDragLeave={() => setOver((o) => (o === u ? null : o))}
              onDrop={ok ? (e) => {
                e.preventDefault();
                const d = e.dataTransfer.getData(DRAG_TYPE);
                use(u, d.startsWith(DRAG_PREFIX) ? (d.slice(DRAG_PREFIX.length) as CoinRank) : picked);
              } : undefined}
              onClick={ok && picked ? () => use(u, picked) : undefined}>
              <div className="msu-txt">
                <b>{USE_TEXT[u].label}</b>
                <small>{u === 'sponsor' ? T.sponsor(fmtPrice(sponsorBase(g))) : USE_TEXT[u].fx}</small>
              </div>
              <BoostRow u={u} />
              <span className="msu-state">{block ? T[block] : picked ? T.dropPicked : T.drop}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
