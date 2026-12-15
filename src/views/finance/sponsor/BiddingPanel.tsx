// =============================================================================
// 07 Verhandlung mit beiden Sponsoren (Wahl Pascal 15.12.2026): links der bisherige
// Partner, rechts der Herausforderer, in der Mitte die Forderung an beide mit großen
// ‹ ›-Knöpfen (pro Jahr, Laufzeit, Prämie Meister, Pflichtreise) und die Runden.
// Höchstens drei Runden; Geduld je Firma als lila Segmente. Bei der vorzeitigen
// Verlängerung sitzt nur der bisherige Partner am Tisch. Logik: game/sponsorBidding.ts.
// =============================================================================
import { useState } from 'react';
import { SLOT_BY_ID } from '../../../data/sponsorCatalog';
import { economyScale, yearOf } from '../../../engine/economy';
import { BID_ROUNDS, acceptBid, cancelBid, sendDemand, type BidDemand, type BidFirm } from '../../../game/sponsorBidding';
import type { SponsorEvent } from '../../../game/sponsorEvents';
import type { Game } from '../../../game/state';
import { fmtDM } from '../../../ui/format';
import { PatienceMeter, dayText } from './eventParts';
import { untilSeason } from './model';
import { SponsorLogo } from './SponsorLogo';

export function BiddingPanel({ g, e, onChange, onLater, onClose }: { g: Game; e: SponsorEvent; onChange: () => void; onLater: () => void; onClose: () => void }) {
  const b = e.bid!;
  const year = yearOf(g.calendar.currentDate);
  const s = economyScale(year);
  const money = (v: number) => fmtDM(Math.round(v * s));
  const live = b.firms.filter((f) => !f.out);
  const top = Math.max(...b.firms.map((f) => f.value));
  const step = Math.max(500, Math.round(top * 0.025 / 500) * 500);
  const [dem, setDem] = useState<BidDemand>(() => ({
    value: Math.round(top * 1.08 / 500) * 500, years: Math.max(...b.firms.map((f) => f.years)),
    title: Math.max(...b.firms.map((f) => f.title)), camp: b.firms.some((f) => f.camp),
  }));
  const [err, setErr] = useState<string | null>(null);
  const titleStep = Math.max(500, Math.round(Math.max(dem.title, top * 0.2) * 0.1 / 500) * 500);
  const def = SLOT_BY_ID[e.slot];
  const done = b.round >= BID_ROUNDS;
  const send = () => { setErr(sendDemand(g, e.id, dem)); onChange(); };
  const take = (side: BidFirm['side']) => { setErr(acceptBid(g, e.id, side)); onChange(); };
  const cancel = () => { cancelBid(g, e.id); onChange(); onClose(); };
  const two = b.firms.length > 1;
  const best = Math.max(...live.map((f) => f.value), 0);
  const Side = ({ f }: { f: BidFirm }) => (
    <div className={`spe-side ${f.side === 'new' ? 'new' : ''} ${f.out ? 'out' : ''}`}>
      <div className="spe-kick">{f.side === 'old' ? 'Bisher' : 'Herausforderer'}</div>
      <div className="spe-side-hd"><SponsorLogo name={f.partner} industry={f.industry} year={year} variant="mark" className="spe-logo mid" /><div><b>{f.partner}</b><span className="spe-quote">{f.out ? 'ausgestiegen' : `„${f.reply}“`}</span></div></div>
      <div className="spe-kv"><span>Pro Jahr</span><b className={!f.out && f.value === best && two ? 'up' : ''}>{money(f.value)}</b></div>
      <div className="spe-kv"><span>Laufzeit</span><b>{e.kind === 'extend' ? `${f.years} Jahre mehr` : `bis ${untilSeason(g.season, f.years)}`}</b></div>
      <div className="spe-kv"><span>Prämie Meister</span><b>{f.title ? money(f.title) : '–'}</b></div>
      <div className="spe-kv"><span>Pflichtreise</span><b>{f.camp ? 'ja' : 'keine'}</b></div>
      <div className="spe-kv"><span>Geduld</span><PatienceMeter value={f.patience} /></div>
      <button className="b3 b3-xl spe-take" disabled={f.out} onClick={() => take(f.side)}>{f.partner} annehmen</button>
    </div>
  );
  const Step = ({ label, value, onDown, onUp }: { label: string; value: string; onDown: () => void; onUp: () => void }) => (
    <div className="spe-step"><span>{label}</span><button className="b3" onClick={onDown} disabled={done}>‹</button><b>{value}</b><button className="b3" onClick={onUp} disabled={done}>›</button></div>
  );
  const oldF = b.firms.find((f) => f.side === 'old');
  const newF = b.firms.find((f) => f.side === 'new');
  return (
    <>
      <div className="spe-head">
        <div className="spe-head-t">
          <div className="spe-kick">Verhandlung um „{def.short}“ · Runde {Math.min(b.round + 1, BID_ROUNDS)} von {BID_ROUNDS} · Frist {dayText(e.until)}{e.until.slice(0, 4)}</div>
          <h2>{two ? `${oldF?.partner} gegen ${newF?.partner}` : `Verhandlung mit ${oldF?.partner}`}</h2>
        </div>
        <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
      </div>
      <div className="spe-body sb-keep">
        <div className={`spe-bid ${two ? '' : 'one'}`}>
          {oldF && <Side f={oldF} />}
          <div className="spe-side demand">
            <div className="spe-kick">{two ? 'Deine Forderung an beide' : 'Deine Forderung'}</div>
            <Step label="Pro Jahr" value={money(dem.value)} onDown={() => setDem({ ...dem, value: Math.max(step, dem.value - step) })} onUp={() => setDem({ ...dem, value: dem.value + step })} />
            <Step label="Laufzeit" value={`${dem.years} Jahre`} onDown={() => setDem({ ...dem, years: Math.max(def.years[0], dem.years - 1) })} onUp={() => setDem({ ...dem, years: Math.min(Math.max(def.years[1], 6), dem.years + 1) })} />
            <Step label="Prämie Meister" value={dem.title ? money(dem.title) : 'keine'} onDown={() => setDem({ ...dem, title: Math.max(0, dem.title - titleStep) })} onUp={() => setDem({ ...dem, title: dem.title + titleStep })} />
            <Step label="Pflichtreise" value={dem.camp ? 'erlaubt' : 'keine'} onDown={() => setDem({ ...dem, camp: !dem.camp })} onUp={() => setDem({ ...dem, camp: !dem.camp })} />
            <div className="dsec">Bisherige Runden</div>
            <table className="spe-hist">
              <thead><tr><th>Runde</th>{b.firms.map((f) => <th key={f.side}>{f.partner}</th>)}</tr></thead>
              <tbody>{b.hist.map((r, i) => {
                const mx = Math.max(...r.map((v) => v ?? 0));
                return <tr key={i}><td>{i === 0 ? 'Start' : i}</td>{r.map((v, j) => <td key={j} className={two && v === mx ? 'best' : ''}>{v == null ? 'raus' : money(v)}</td>)}</tr>;
              })}</tbody>
            </table>
            <div className="spe-note">{two ? 'Wer überboten wird, darf nachlegen. ' : ''}Zu hohe Forderungen kosten Geduld, bei leerer Leiste steigt die Firma aus.</div>
          </div>
          {newF && <Side f={newF} />}
        </div>
      </div>
      <div className="spe-foot three">
        {err && <div className="spe-warn">{err}</div>}
        <div className="spe-opt"><button className="b3 b3-xl b3-primary" disabled={done || !live.length} onClick={send}>{two ? 'Forderung an beide senden' : 'Forderung senden'}</button>
          <span>{done ? 'Alle Runden sind gespielt. Nimm ein Gebot an oder brich ab.' : `Antwort sofort. Danach ${BID_ROUNDS - b.round - 1 === 1 ? 'bleibt noch eine Runde' : `bleiben noch ${BID_ROUNDS - b.round - 1} Runden`}.`}</span></div>
        <div className="spe-opt"><button className="b3 b3-xl" onClick={onLater}>Später entscheiden</button><span>Die Gebote bleiben bis zur Frist liegen.</span></div>
        <div className="spe-opt"><button className="b3 b3-xl" onClick={cancel}>Abbrechen</button><span>Alles bleibt, wie es ist{e.kind === 'poach' ? `. ${oldF?.partner} bleibt wie bisher` : ''}.</span></div>
      </div>
    </>
  );
}
