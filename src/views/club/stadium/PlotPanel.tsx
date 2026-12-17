// =============================================================================
// GRUNDSTÜCK DER NACHBARSCHAFT (Popover der Stadionseite, Plan „Ein Gelände für
// alles“ Etappe 2b): was dort steht, Größe, Preis und Zustand; Kaufen, Rodung
// beauftragen, Verkaufen. Regeln: engine/landMap.ts, Ablauf: game/landGame.ts.
// =============================================================================
import { useState } from 'react';
import { GROUNDS_MODULES, INFRA_AREA } from '../../../data/groundsCatalog';
import { buildingName, landSummary, lotName, roomFor } from '../../../engine/landSites';
import { buildCost } from '../../../engine/grounds';
import { canUpgrade } from '../../../engine/infrastructure';
import { economyScale, yearOf } from '../../../engine/economy';
import type { GroundsModuleKey } from '../../../types/grounds';
import { siteParcels } from '../../../engine/landMap';
import { LAND_KINDS, PREMIUM, SIDE_NAME, clearProgress, statusOf } from '../../../engine/landMap';
import { ensureClubGrounds } from '../../../game/groundsGame';
import { buildRentalPlot, buyLandPlot, buyRentalPlot, clearLandWood, clearRentalPlot, landMapFor, landOf, plotOffer, sellLandPlot } from '../../../game/landGame';
import { cityDates } from '../../../engine/landCity';
import { buildProgress } from '../../../engine/landRent';
import type { Game } from '../../../game/state';
import type { FacilityKey } from '../../../types';
import { FACILITY_BY_KEY } from '../../../engine/infrastructure';
import { fmtDM } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import Icon from '../../../components/Icon';
import { BONUS_NAMES, activeBonuses, bonusesAt, type ActiveBonus } from '../../../engine/landBonus';

/** Vorschau im 3D-Modell: Gebäude, Stufe und Parzellen auf diesem Grundstück, dazu die Grundstücke der Partner. */
export interface PlotPreview { key: string; level: number; parcels: number; partners: string[];
  /** Beim Ziehen: Grundstück unter dem Zeiger (sonst das gewählte); `kind` für den Bau nach dem Abwurf. */
  plot?: string; kind?: 'facility' | 'module'; drag?: boolean }

const CAMPUS_KEYS = new Set(['trainingCenter', 'youthAcademy', 'nlz', 'performanceCenter', 'medical', 'rehaCenter']);
const STATE_TEXT = { foreign: 'Gehört nicht dem Verein', clearing: 'Räumung läuft', wood: 'Eigener Wald, noch nicht gerodet', ready: 'Bauland, frei', built: 'Bebaut', building: 'Mietobjekt im Bau', rental: 'Vermietet' } as const;
const CITY_NEW: Record<string, string> = { brache: 'Brachland (der Betrieb schließt)', haeuser: 'ein Wohngebiet', gewerbe: 'ein Gewerbehof', wohnblock: 'ein Wohnblock', garten: 'Kleingärten', wald: 'Wald' };
/** Wirkung eines Bonus in Worten. */
const effText = (b: ActiveBonus) => b.def.monthly ? `${Math.round(b.def.monthly * 100)} % mehr Einnahmen für ${b.def.a === 'solar' ? 'den Solarpark' : BONUS_NAMES[b.def.a]}.` : b.def.mood ? 'Die Fans sind etwas zufriedener.' : b.def.att ? 'Etwas mehr Zuschauer kommen.' : '';
const years = (n: number) => `${n} ${n === 1 ? 'Jahr' : 'Jahren'}`;
const dayDE = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.${iso.slice(0, 4)}`;

/** Was sich auf dem Grundstück bauen oder ausbauen lässt. */
interface BuildRow { key: string; kind: 'facility' | 'module'; title: string; sub: string; ok: boolean; level: number; parcels: number; bonus: ActiveBonus[]; plot?: boolean; cost: number; star?: boolean }

export function PlotPanel({ g, id, onClose, onChange, onFacility, onBuild, onPreview, onDragDone }: { g: Game; id: string; onClose: () => void; onChange: () => void; onFacility?: (k: FacilityKey) => void;
  /** Gebäude halb durchsichtig im 3D-Modell zeigen (null = Vorschau aus). */
  onPreview?: (p: PlotPreview | null) => void;
  /** Ziehen beendet (abgeworfen oder abgebrochen). */
  onDragDone?: () => void;
  /** Gebäude öffnen, um es auf diesem Grundstück zu bauen oder auszubauen. */
  onBuild?: (kind: 'facility' | 'module', key: string) => void }) {
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const gr = ensureClubGrounds(club, today);
  const o = plotOffer(club, gr, id, today);
  if (!o) return null;
  const st = landOf(gr), state = statusOf(st, id, today), kind = LAND_KINDS[o.plot.kind];
  const act = (r: { ok: boolean; text: string }) => { setNote(r); if (r.ok) onChange(); };
  const hold = st.plots[id];
  const prog = state === 'clearing' ? Math.round(clearProgress(landMapFor(club, gr, today), st, id, today) * 100) : state === 'building' && hold ? Math.round(buildProgress(hold, o.plot.kind, today) * 100) : 0;
  const plan = o.plot.plan ?? o.plot.works, planDone = plan ? cityDates(plan.year).done : '';
  const sum = landSummary(club, gr), year = yearOf(today);
  const here = Object.entries(st.sites).filter(([, s]) => s[id] > 0).map(([key, s]) => ({ key, module: GROUNDS_MODULES.some((m) => m.key === key), parcels: s[id], total: Object.values(s).reduce((a, n) => a + n, 0) }));
  const used = here.reduce((a, s) => a + s.parcels, 0);
  const pv = (r: BuildRow): PlotPreview => ({ key: r.key, level: r.level, parcels: Math.max(1, Math.min(r.parcels, (st.sites[r.key]?.[id] ?? 0) + room)), partners: [...new Set(r.bonus.flatMap((b) => b.plots))], kind: r.kind });
  const hereBonus = activeBonuses(gr).filter((b) => (st.sites[b.def.a]?.[id] ?? 0) > 0 || b.plots.includes(id));
  // Was auf diesem Grundstück Platz hätte (Wunsch Pascal 13.12.2026): je Einrichtung die höchste Stufe, die auf die freien Parzellen passt
  const room = o.plot.size - used;
  const fits = Object.entries(INFRA_AREA).map(([key, arr]) => {
    let lv = 0;
    arr.forEach((n, i) => { if (n > 0 && n <= room) lv = i; });
    const first = arr.findIndex((n) => n > 0);
    return { key, name: (FACILITY_BY_KEY[key as FacilityKey]?.name ?? key).split(' / ')[0], lv, max: arr.length - 1, need: lv ? arr[lv] : arr[first] };
  });
  // Hier bauen: neue Gebäude (auch Umzug vom Vorplatz) und der Ausbau dessen, was schon hier steht
  const rows: BuildRow[] = [];
  if ((state === 'ready' || state === 'built') && room > 0) {
    const parc = (n: number) => `${n} ${n === 1 ? 'Parzelle' : 'Parzellen'}`;
    for (const m of GROUNDS_MODULES) {
      const lv = gr.modules[m.key]?.level ?? 0, next = m.levels[lv];
      if (!next || next.area <= 0 || year < next.unlock || gr.projects.some((p) => p.module === m.key)) continue;
      const have = siteParcels(st, m.key);
      if (have > 0 && !st.sites[m.key][id]) continue;
      const r = roomFor(club, gr, m.key, next.area, have ? null : id), cost = buildCost(m.key, lv + 1, year);
      rows.push({ key: m.key, kind: 'module', title: next.name, ok: r.ok, level: lv + 1, parcels: next.area, bonus: bonusesAt(gr, m.key, id), plot: !!m.plot, cost,
        sub: `${m.name} Stufe ${lv + 1} · ${parc(next.area)} · ${fmtDM(cost)}${lv > 0 && !have ? ' · zieht vom Vorplatz hierher' : ''}${r.ok ? '' : ' · passt hier nicht'}` });
    }
    for (const [key, arr] of Object.entries(INFRA_AREA)) {
      if (key === 'youthAcademy' || key === 'nlz') continue;
      const lv = Math.round((club.infrastructure as unknown as Record<string, number>)[key] ?? 1), need = arr[lv + 1] ?? 0;
      if (lv >= 5 || need <= 0) continue;
      const have = siteParcels(st, key);
      if (have > 0 && !st.sites[key][id]) continue;
      if (!have && need <= (arr[lv] ?? 0) && (arr[lv] ?? 0) > 0 && !CAMPUS_KEYS.has(key)) continue;
      const r = roomFor(club, gr, key, need, have ? null : id), cost = canUpgrade(club, key as FacilityKey, economyScale(year)).cost;
      rows.push({ key, kind: 'facility', title: `${(FACILITY_BY_KEY[key as FacilityKey]?.name ?? key).split(' / ')[0]} Stufe ${lv + 1}`, ok: r.ok, level: lv + 1, parcels: need, bonus: bonusesAt(gr, key, id), cost,
        sub: `${parc(need)} · ${fmtDM(cost)}${r.ok ? '' : ' · passt hier nicht'}` });
    }
    // Vorschläge mit Stern (Konzept „Vereinsviertel“): passt, bringt Nachbar-Boni, Gebäude des Viertels vor Ausbauten, günstig vor teuer
    const score = (r: BuildRow) => (r.ok ? 1000 : 0) + r.bonus.length * 100 + (r.plot ? 10 : 0) - Math.log10(1 + r.cost);
    rows.sort((a, b) => score(b) - score(a));
    rows.filter((r) => r.ok).slice(0, 3).forEach((r) => { r.star = true; });
  }
  return (
    <div className="bc">
      <header className="bc-head">
        <div className="bc-title"><b>{lotName(gr, id, kind.name, state)}</b><span>{state !== 'foreign' && state !== 'rental' && state !== 'building' ? `früher ${kind.name} · ` : ''}Seite {SIDE_NAME[o.plot.side]} · {o.plot.row === 1 ? 'an der Ringstraße' : 'zweite Reihe'} · {o.plot.size} Parzellen</span></div>
        <button className="bc-x" onClick={onClose} aria-label="Schließen">×</button>
      </header>
      <div className="bc-scroll">
        <section className="bc-sec">
          <div className="bc-sec-h"><span>Grundstück<InfoTip k="gelaendeGrundstueck" /></span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{STATE_TEXT[state]}</b>
              <small>{state === 'foreign' ? kind.desc : state === 'building' ? `Der Verein baut hier ${kind.name === 'Wohnblock' ? 'ein Mietshaus' : kind.name === 'Gewerbe' ? 'einen Gewerbehof' : 'Wohnhäuser'} zum Vermieten. Fertig am ${dayDE(hold!.buildEnd!)} (${prog} %).`
                : state === 'rental' ? 'Das Gebäude gehört dem Verein und ist vermietet. Die Miete kommt jeden Monat und steigt mit den Preisen.'
                : state === 'clearing' ? `${o.plot.kind === 'wald' ? 'Die Bäume werden gefällt und abgefahren.' : kind.clear} Fertig am ${dayDE(hold!.clearEnd!)} (${prog} %).`
                : state === 'wood' ? 'Der Wald gehört dem Verein und bleibt stehen. Als Bauland zählt die Fläche erst nach der Rodung.'
                : state === 'ready' ? 'Geräumt und eingeebnet. Unter „Hier bauen“ wählst du, was hier entstehen soll.' : 'Hier stehen Gebäude des Vereins. Sie wachsen mit jeder Ausbaustufe und brauchen dann mehr Parzellen, hier oder auf einem angrenzenden eigenen Grundstück.'}</small>
            </span>
          </div>
        </section>
        {state === 'foreign' && plan && <section className="bc-sec">
          <div className="bc-sec-h"><span>Stadtplanung</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{o.plot.works ? 'Die Stadt baut hier' : 'Angekündigt'}</b>
              <small>{o.plot.works ? `Hier entsteht ${CITY_NEW[plan.to]}, fertig am ${dayDE(planDone)} (${Math.round((o.plot.works.progress) * 100)} %). Bis dahin ist das Grundstück nicht zu haben.`
                : `Ab ${dayDE(cityDates(plan.year).start)} entsteht hier ${CITY_NEW[plan.to]}, fertig am ${dayDE(planDone)}. Wer vorher kauft, behält das Grundstück, wie es ist.`}</small>
            </span>
          </div>
        </section>}
        {state === 'rental' && o.rental && <section className="bc-sec">
          <div className="bc-sec-h"><span>Miete<InfoTip k="gelaendeMiete" /></span><span>seit {years(o.rental.years)}</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{fmtDM(o.rental.annual)} im Jahr</b>
              <small>Bisher eingenommen {fmtDM(o.rental.earned)} von {fmtDM(o.rental.cost)} Einsatz. {o.rental.payback === 0 ? 'Die Immobilie hat sich bezahlt gemacht; jede Miete ist jetzt Gewinn.' : `Noch etwa ${years(o.rental.payback)}, bis die Miete den Einsatz eingespielt hat.`}</small>
            </span>
          </div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span><b>Räumen: {fmtDM(o.rental.clearCost)}</b><small>Die Mieter bekommen eine Entschädigung, das Gebäude wird abgerissen. Nach {kind.days} Tagen ist das Grundstück Bauland für den Verein, die Miete fällt weg.</small></span>
            <button className="b3" onClick={() => act(clearRentalPlot(g, id))}>Räumen lassen</button>
          </div>
        </section>}
        {hereBonus.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Nachbarn helfen sich<InfoTip k="gelaendeNachbarn" /></span></div>
          {hereBonus.map((b) => (
            <div key={b.def.id} className="bc-opt sv-ev sv-ev-col">
              <span><b>+ {b.def.title}</b><small>{BONUS_NAMES[b.def.a]} mit {BONUS_NAMES[b.partner]}: {b.def.text} {effText(b)}</small></span>
            </div>
          ))}
        </section>}
        {here.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Auf diesem Grundstück</span><span>{used} von {o.plot.size} Parzellen belegt</span></div>
          {here.map((s) => (
            <div key={s.key} className="bc-opt sv-ev">
              <span>
                <b>{buildingName(gr, s.key)}</b>
                <small>Stufe {s.module ? gr.modules[s.key as GroundsModuleKey]?.level ?? 0 : Math.round((club.infrastructure as unknown as Record<string, number>)[s.key] ?? 1)} · {s.parcels} {s.parcels === 1 ? 'Parzelle' : 'Parzellen'} hier{s.total > s.parcels ? `, ${s.total} insgesamt` : ''}</small>
              </span>
              <button className="b3" onClick={() => (onBuild ? onBuild(s.module ? 'module' : 'facility', s.key) : onFacility?.(s.key as FacilityKey))}>Öffnen</button>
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
            <button className="b3 b3-primary" disabled={!o.ok} onClick={() => act(buyLandPlot(g, id))}>{o.rent ? 'Kaufen und räumen' : 'Grundstück kaufen'}</button>
          </div>
          {o.rent && <div className="bc-opt sv-ev sv-ev-col">
            <span>
              <b>{fmtDM(o.rent.price)}</b>
              <small>Kaufen und vermieten: Das Gebäude bleibt stehen, die Mieter bleiben. Miete im ersten Jahr etwa {fmtDM(o.rent.annual)}, danach steigend mit den Preisen. Nach etwa {years(o.rent.payback)} hat sie den Kauf eingespielt. Räumen lässt es sich später immer noch.</small>
            </span>
            <button className="b3" disabled={!o.ok} onClick={() => act(buyRentalPlot(g, id))}>Kaufen und vermieten</button>
          </div>}
        </section>}
        {o.builds.length > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Mietobjekt bauen<InfoTip k="gelaendeMietbau" /></span><span>ganzes Grundstück</span></div>
          {o.builds.map((b) => (
            <div key={b.kind} className={`bc-opt sv-ev ${b.ok ? '' : 'sv-ev-off'}`}>
              <span><b>{b.name}</b><small>{fmtDM(b.cost)} · {b.days} Tage Bauzeit · Miete etwa {fmtDM(b.annual)} im Jahr · eingespielt nach etwa {years(b.payback)}{b.ok ? '' : ' · Grundstück zu klein'}</small></span>
              <button className="b3" disabled={!b.ok} onClick={() => act(buildRentalPlot(g, id, b.kind))}>Bauen</button>
            </div>
          ))}
        </section>}
        {(state === 'ready' || state === 'built') && room > 0 && <section className="bc-sec">
          <div className="bc-sec-h"><span>Hier bauen<InfoTip k="gelaendeBauen" /></span><span>{room} {room === 1 ? 'Parzelle' : 'Parzellen'} frei</span></div>
          {rows.length === 0 && <div className="bc-opt sv-ev sv-ev-col"><span><small>Im Augenblick gibt es nichts, was hier gebaut werden könnte.</small></span></div>}
          {rows.map((r) => (
            <div key={r.key} className={`bc-opt sv-ev ${r.ok ? '' : 'sv-ev-off'} ${r.star ? 'sv-star' : ''}`}
              onMouseEnter={() => onPreview?.(pv(r))} onMouseLeave={() => onPreview?.(null)}
              draggable={r.ok} onDragStart={(e) => { e.dataTransfer.setData('application/x-cc-building', r.key); e.dataTransfer.effectAllowed = 'move'; onPreview?.({ ...pv(r), drag: true, kind: r.kind }); }} onDragEnd={() => onDragDone?.()}>
              <span>
                <b>{r.star && <Icon name="star" size={15} />}{r.title}</b>
                <small>{r.sub}</small>
                {r.bonus.map((b) => <small key={b.def.id} className="sv-bonus">+ {b.def.title} (mit {BONUS_NAMES[b.def.a === r.key ? b.partner : b.def.a]}){effText(b) ? `: ${effText(b)}` : ''}</small>)}
              </span>
              <button className={`b3 ${r.ok ? 'b3-primary' : ''}`} onClick={() => onBuild?.(r.kind, r.key)}>{r.ok ? 'Planen' : 'Ansehen'}</button>
            </div>
          ))}
        </section>}
        {(state === 'foreign' || state === 'clearing' || state === 'wood') && room > 0 && <section className="bc-sec">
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
        {(state === 'ready' || state === 'wood' || state === 'rental') && <section className="bc-sec">
          <div className="bc-sec-h"><span>Verkaufen</span></div>
          <div className="bc-opt sv-ev sv-ev-col">
            <span><b>{fmtDM(o.sellPrice)}</b><small>{o.sellable ? (state === 'rental' ? 'Ein Käufer übernimmt das Gebäude mit den Mietern, abzüglich Makler und Steuern bleiben 90 % des heutigen Werts.' : 'Ein leeres Grundstück nimmt die Stadt zu 70 % des heutigen Preises zurück.') : 'Nicht verkäuflich: Die Fläche wird gebraucht oder ein Grundstück dahinter wäre nicht mehr erreichbar.'}</small></span>
            <button className="b3" disabled={!o.sellable} onClick={() => act(sellLandPlot(g, id))}>Verkaufen</button>
          </div>
        </section>}
        <div className={`bc-note sv-plot-note ${note && !note.ok ? 'neg' : ''}`}>{note ? note.text : `Vorplatz des Stadions: ${sum.homeUsed} von ${sum.home} Parzellen belegt. Eigene Grundstücke: ${sum.lotsUsed} von ${sum.lots} Parzellen belegt.${sum.waiting ? ` ${sum.waiting} Parzellen Bedarf warten auf Land.` : ''}`}</div>
      </div>
    </div>
  );
}
