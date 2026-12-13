// =============================================================================
// GRUNDSTÜCK DER NACHBARSCHAFT (Popover der Stadionseite, Plan „Ein Gelände für
// alles“ Etappe 2b): was dort steht, Größe, Preis und Zustand; Kaufen, Rodung
// beauftragen, Verkaufen. Regeln: engine/landMap.ts, Ablauf: game/landGame.ts.
// =============================================================================
import { useState } from 'react';
import { INFRA_AREA } from '../../../data/groundsCatalog';
import { LAND_KINDS, PREMIUM, SIDE_NAME, clearProgress, statusOf } from '../../../engine/landMap';
import { areaUsed } from '../../../engine/grounds';
import { ensureClubGrounds } from '../../../game/groundsGame';
import { buyLandPlot, clearLandWood, landMapFor, landOf, plotOffer, sellLandPlot } from '../../../game/landGame';
import type { Game } from '../../../game/state';
import type { FacilityKey } from '../../../types';
import { FACILITY_BY_KEY } from '../../../engine/infrastructure';
import { fmtDM } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';

const STATE_TEXT = { foreign: 'Gehört nicht dem Verein', clearing: 'Räumung läuft', wood: 'Eigener Wald, noch nicht gerodet', ready: 'Bauland, frei', built: 'Bebaut' } as const;
const dayDE = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.${iso.slice(0, 4)}`;

export function PlotPanel({ g, id, onClose, onChange, onFacility }: { g: Game; id: string; onClose: () => void; onChange: () => void; onFacility?: (k: FacilityKey) => void }) {
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today);
  if (!o) return null;
  const st = landOf(gr), state = statusOf(st, id, today), kind = LAND_KINDS[o.plot.kind];
  const act = (r: { ok: boolean; text: string }) => { setNote(r); if (r.ok) onChange(); };
  const hold = st.plots[id];
  const prog = state === 'clearing' ? Math.round(clearProgress(landMapFor(club, gr), st, id, today) * 100) : 0;
  const free = gr.area - areaUsed(club, gr);
  const here = Object.entries(st.sites).filter(([, s]) => s[id] > 0).map(([key, s]) => ({ key: key as FacilityKey, parcels: s[id], total: Object.values(s).reduce((a, n) => a + n, 0) }));
  const used = here.reduce((a, s) => a + s.parcels, 0);
  // Was auf diesem Grundstück Platz hätte (Wunsch Pascal 13.12.2026): je Einrichtung die höchste Stufe, die auf die freien Parzellen passt
  const room = o.plot.size - used;
  const fits = Object.entries(INFRA_AREA).map(([key, arr]) => {
    let lv = 0;
    arr.forEach((n, i) => { if (n > 0 && n <= room) lv = i; });
    const first = arr.findIndex((n) => n > 0);
    return { key, name: (FACILITY_BY_KEY[key as FacilityKey]?.name ?? key).split(' / ')[0], lv, max: arr.length - 1, need: lv ? arr[lv] : arr[first] };
  });
  return (
    <div className="bc">
      <header className="bc-head">
        <div className="bc-title"><b>{kind.name}</b><span>Seite {SIDE_NAME[o.plot.side]} · {o.plot.row === 1 ? 'an der Ringstraße' : 'zweite Reihe'} · {o.plot.size} Parzellen</span></div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>
      <div className="bc-scroll">
        <section className="bc-sec">
          <div className="bc-sec-h"><span>Grundstück<InfoTip k="gelaendeGrundstueck" /></span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{STATE_TEXT[state]}</b>
              <small>{state === 'foreign' ? kind.desc : state === 'clearing' ? `${o.plot.kind === 'wald' ? 'Die Bäume werden gefällt und abgefahren.' : kind.clear} Fertig am ${dayDE(hold!.clearEnd!)} (${prog} %).`
                : state === 'wood' ? 'Der Wald gehört dem Verein und bleibt stehen. Als Bauland zählt die Fläche erst nach der Rodung.'
                : state === 'ready' ? 'Geräumt und eingeebnet. Die Fläche zählt zum bebaubaren Gelände des Vereins.' : 'Hier stehen Einrichtungen des Vereins. Sie wachsen mit jeder Ausbaustufe und brauchen dann mehr Parzellen.'}</small>
            </span>
          </div>
        </section>
        {here.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Auf diesem Grundstück</span><span>{used} von {o.plot.size} Parzellen belegt</span></div>
          {here.map((s) => (
            <div key={s.key} className="bc-opt sv-ev">
              <span>
                <b>{FACILITY_BY_KEY[s.key]?.name ?? s.key}</b>
                <small>Stufe {Math.round((club.infrastructure as unknown as Record<string, number>)[s.key] ?? 1)} · {s.parcels} {s.parcels === 1 ? 'Parzelle' : 'Parzellen'} hier{s.total > s.parcels ? `, ${s.total} insgesamt` : ''}</small>
              </span>
              <button className="b3" onClick={() => onFacility?.(s.key)}>Öffnen</button>
            </div>
          ))}
        </section>}
        {state === 'foreign' && <section className="bc-sec">
          <div className="bc-sec-h"><span>Kaufen</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{fmtDM(o.price)}</b>
              <small>{o.premium ? `Steht nicht zum Verkauf. Der Eigentümer gibt es nur mit ${Math.round((PREMIUM - 1) * 100)} % Aufpreis ab${o.plot.saleYear ? `, ab ${o.plot.saleYear} zum normalen Preis` : ''}.` : 'Steht zum Verkauf.'}
                {o.plot.kind === 'wald' ? ` Die Rodung kostet später ${fmtDM(o.clearCost)} und dauert ${kind.days} Tage.` : ` Räumung ${kind.days} Tage, im Preis enthalten.`}</small>
              {!o.ok && <small className="sv-ev-num">{o.reason}</small>}
            </span>
            <button className="b3 b3-primary" disabled={!o.ok} onClick={() => act(buyLandPlot(g, id))}>Grundstück kaufen</button>
          </div>
        </section>}
        {state !== 'built' && room > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Hier könnte stehen<InfoTip k="gelaendeMoeglich" /></span><span>{room} {room === 1 ? 'Parzelle' : 'Parzellen'} frei</span></div>
          <div className="bc-opt sv-fit">
            {fits.map((x) => (
              <div key={x.key} className={x.lv ? '' : 'off'}>
                <b>{x.name}</b>
                <span>{x.lv ? (x.lv === x.max ? 'alle Stufen' : `bis Stufe ${x.lv}`) : `braucht ${x.need} Parzellen`}</span>
              </div>
            ))}
          </div>
        </section>}
        {state === 'wood' && <section className="bc-sec">
          <div className="bc-sec-h"><span>Roden</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span><b>{fmtDM(o.clearCost)}</b><small>Fällen, Abfahren und Einebnen dauern {kind.days} Tage. Danach ist das Grundstück Bauland mit {o.plot.size} Parzellen.</small></span>
            <button className="b3 b3-primary" onClick={() => act(clearLandWood(g, id))}>Rodung beauftragen</button>
          </div>
        </section>}
        {(state === 'ready' || state === 'wood') && <section className="bc-sec">
          <div className="bc-sec-h"><span>Verkaufen</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span><b>{fmtDM(o.sellPrice)}</b><small>{o.sellable ? 'Ein leeres Grundstück nimmt die Stadt zu 70 % des heutigen Preises zurück.' : 'Nicht verkäuflich: Die Fläche wird gebraucht oder ein Grundstück dahinter wäre nicht mehr erreichbar.'}</small></span>
            <button className="b3" disabled={!o.sellable} onClick={() => act(sellLandPlot(g, id))}>Verkaufen</button>
          </div>
        </section>}
        <div className={`bc-note sv-plot-note ${note && !note.ok ? 'neg' : ''}`}>{note ? note.text : `Bebaubare Fläche des Vereins: ${gr.area} Parzellen, davon ${Math.max(0, free)} frei.`}</div>
      </div>
    </div>
  );
}
