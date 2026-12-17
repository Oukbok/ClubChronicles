// =============================================================================
// Sponsoring › Partner & Ereignisse (Wahl Pascal 15.12.2026, Mockup 02):
//   links (2 Spalten, 2 Reihen)  alle Partner: Fläche, Wert, Stimmung, Laufzeit als
//                                Balken (Navy = Vertrag, lila gestreift = angebotene
//                                Verlängerung), Lage
//   rechts oben                  Ereignisse (offen zuerst, dann erledigt)
//   rechts unten                 Stimmung des gewählten Partners: was sie bewegt,
//                                „Vorzeitig verlängern anfragen“
// Logik: game/sponsorMood.ts, game/sponsorEvents.ts.
// =============================================================================
import { useState } from 'react';
import { SLOT_BY_ID } from '../../../data/sponsorCatalog';
import { askEarlyRenewal, canAskRenewal, sponsorEvents, type SponsorEvent } from '../../../game/sponsorEvents';
import { moodOf } from '../../../game/sponsorMood';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import { EvTag, MoodMeter, Tag, dayText, eventTitle } from './eventParts';
import { dealValue, untilSeason, type SpCtx } from './model';
import { partnerMeta } from './parts';
import { SponsorLogo } from './SponsorLogo';

const COLS = 6;

export function PartnersTab({ ctx, onOpen }: { ctx: SpCtx; onOpen: (id: string) => void }) {
  const { g, club, year, deals } = ctx;
  const evs = sponsorEvents(g);
  const open = evs.filter((e) => e.status === 'open');
  const sorted = [...deals].sort((a, b) => dealValue(ctx, b) - dealValue(ctx, a));
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const cur = sorted.find((d) => d.id === sel) ?? sorted[0];
  const start = Number(g.season.slice(0, 4));
  const evOf = (id: string) => open.find((e) => e.dealId === id);
  const lage = (id: string, left: number) => {
    const e = evOf(id);
    if (e) return <EvTag e={e} />;
    if (left <= 1) return <Tag>Endet {start + 1}</Tag>;
    return <Tag>ruhig</Tag>;
  };
  const ask = () => {
    if (!cur) return;
    const r = askEarlyRenewal(g, cur.id);
    setNote(r.text);
    if (r.event) onOpen(r.event.id);
  };
  const m = cur ? moodOf(g, club, cur) : null;
  return (
    <DashPage className="sp3-dpage spe-partners">
      <DashBox title="Alle Partner" info="sponsorStimmung" span={2} rows={2} flush
        right={<span className="sp3-hint">Klick: Stimmung rechts · Lage: offenes Ereignis öffnen</span>}>
        <div className="spe-tbl-wrap sb-keep">
          {sorted.length ? (
            <table className="spe-tbl">
              <thead><tr><th>Partner</th><th>Fläche</th><th className="r">Pro Jahr</th><th>Stimmung</th>
                <th><div className="spe-th-time">{Array.from({ length: COLS }, (_, i) => <span key={i}>{start + i}/{String(start + i + 1).slice(2)}</span>)}</div></th><th>Lage</th></tr></thead>
              <tbody>
                {sorted.map((d) => {
                  const e = evOf(d.id);
                  const ext = e?.kind === 'extend' && e.offer ? e.offer.years : 0;
                  const left = Math.min(COLS, d.yearsLeft);
                  return (
                    <tr key={d.id} className={cur?.id === d.id ? 'sel' : ''} onClick={() => { setSel(d.id); setNote(null); }}>
                      <td><span className="spe-name"><SponsorLogo name={d.partner} industry={d.industry} year={year} variant="mark" className="spe-logo" /><span><b>{d.partner}</b><span>{partnerMeta(d)}</span></span></span></td>
                      <td>{SLOT_BY_ID[d.slot].short}</td>
                      <td className="r"><b>{fmtDM(dealValue(ctx, d))}</b></td>
                      <td><MoodMeter value={moodOf(g, club, d).mood} /></td>
                      <td><div className="spe-time"><div className="grid">{Array.from({ length: COLS }, (_, i) => <s key={i} />)}</div>
                        <div className="bar" style={{ left: 0, width: `${(left / COLS) * 100}%` }} />
                        {ext > 0 && <div className="ext" style={{ left: `${(left / COLS) * 100}%`, width: `${(Math.min(COLS - left, ext) / COLS) * 100}%` }} />}
                      </div></td>
                      <td>{e ? <button className="spe-lage" onClick={(ev) => { ev.stopPropagation(); onOpen(e.id); }}>{lage(d.id, d.yearsLeft)}</button> : lage(d.id, d.yearsLeft)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <Empty icon="sponsoring">Noch keine Partner unter Vertrag.</Empty>}
          <div className="dnote spe-legend">Navy = laufender Vertrag · Lila gestreift = angebotene vorzeitige Verlängerung</div>
        </div>
      </DashBox>

      <DashBox title="Ereignisse" info="sponsorEreignisse" right={<span className="sp3-hint">{open.length ? `${open.length} offen` : 'nichts offen'}</span>}>
        <div className="spe-evlist sb-keep">
          {evs.length ? evs.slice(0, 14).map((e) => <EventRow key={e.id} ctx={ctx} e={e} onOpen={onOpen} />)
            : <Empty icon="sponsoring" compact>Noch keine Ereignisse. Partner melden sich, wenn sich etwas bewegt: Verlängerungen, Konkurrenten, Krisen.</Empty>}
        </div>
      </DashBox>

      <DashBox title={cur ? `${cur.partner}: Stimmung` : 'Stimmung'} info="sponsorStimmung">
        {cur && m ? (
          <div className="spe-moodbox">
            <div className="spe-moodtop"><MoodMeter value={m.mood} /><span className="dnote">{untilSeason(g.season, cur.yearsLeft)}</span></div>
            <div className="dsec">Was die Stimmung bewegt</div>
            <div className="spe-why">
              {m.why.length ? m.why.map((w, i) => <div key={i} className={w.v > 0 ? 'p' : w.v < 0 ? 'n' : ''}><span>{w.t}</span><em>{w.v > 0 ? ['', 'etwas', 'gut', 'stark'][w.v] : ['', 'etwas', 'spürbar', 'stark'][-w.v]}</em></div>)
                : <div><span>Noch nichts Besonderes</span><em>ruhig</em></div>}
            </div>
            <button className="b3 b3-xl spe-ask" disabled={cur.yearsLeft < 2 || !canAskRenewal(g, cur) || !!evOf(cur.id)} onClick={ask}>Vorzeitig verlängern anfragen</button>
            <div className="dnote">{note ?? 'Einmal je Saison und Partner. Begeisterte Partner bieten von sich aus an und ziehen bei Abwerbeangeboten eher nach.'}</div>
          </div>
        ) : <Empty icon="sponsoring" compact>Kein Partner gewählt.</Empty>}
      </DashBox>
    </DashPage>
  );
}

function EventRow({ ctx, e, onOpen }: { ctx: SpCtx; e: SponsorEvent; onOpen: (id: string) => void }) {
  const { g, year } = ctx;
  return (
    <div className={`spe-ev ${e.status !== 'open' ? 'done' : ''}`}>
      <SponsorLogo name={e.kind === 'poach' && e.offer ? e.offer.partner : e.partner} industry={e.kind === 'poach' && e.offer ? e.offer.industry : e.industry} year={year} variant="mark" className="spe-logo" />
      <div className="t"><EvTag e={e} /><b>{eventTitle(g, e)}</b><span>{e.status === 'open' ? e.cause : e.outcome}</span></div>
      <div className="r">
        {e.status === 'open' ? <button className="b3 b3-xl b3-primary" onClick={() => onOpen(e.id)}>{e.kind === 'poach' ? 'Vergleichen' : e.kind === 'extend' ? 'Ansehen' : 'Entscheiden'}</button>
          : <button className="b3 b3-xl" onClick={() => onOpen(e.id)}>Ansehen</button>}
        <small>{e.status === 'open' ? `bis ${dayText(e.until)}` : dayText(e.date)}</small>
      </div>
    </div>
  );
}
