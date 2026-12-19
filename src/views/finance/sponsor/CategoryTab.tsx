// =============================================================================
// Sponsoring › Kategorie-Reiter Trikot / Premium / Nebensponsoren / Lokal / Banden / Stadion
// (Wahl Pascal 17.12.2026, Mockups sponsor-overview-mockups/runde2 02–04):
//   links (2 Spalten, 2 Reihen)  Verträge der Kategorie: Partner, Fläche, Stimmung,
//                                Laufzeit, pro Jahr, Lage; freie Plätze als hellrote
//                                Zeile mit rotem Punkt, gesperrte Flächen gedimmt.
//                                Stadion (ohne Flächen): nur Stadionname und Tribünennamen,
//                                darunter die gewählte Kachel (StadiumDetail) statt der Partner-Box.
//   rechts oben                  Angebote für diese Kategorie (Unterschreiben / Verhandeln)
//   rechts unten                 Ereignisse dieser Kategorie (offen zuerst)
// Linksklick auf eine Zeile = Karteikarte, Rechtsklick = Aktionen (useSponsorUi).
// =============================================================================
import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { CategoryDetail, type DetailSel } from './CategoryDetail';
import { SLOT_BY_ID } from '../../../data/sponsorCatalog';
import { signSponsorOffer } from '../../../game/sponsorGame';
import { sponsorEvents, type SponsorEvent } from '../../../game/sponsorEvents';
import { moodOf } from '../../../game/sponsorMood';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import { fmtDM } from '../../../ui/format';
import { EvTag, KIND_LABEL, MoodMeter, dayText, eventTitle } from './eventParts';
import { CATS, dealValue, sumDeals, tilesFor, untilSeason, yearsText, type SpCat, type SpCtx } from './model';
import { bonusMax, partnerMeta, yearly } from './parts';
import { SponsorLogo } from './SponsorLogo';
import type { SponsorUi } from './useSponsorUi';

const stop = (f: () => void) => (e: MouseEvent) => { e.stopPropagation(); f(); };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export interface CatExtra {
  /** Zusätzlicher Kopf über der Tabelle (Stadion: Name, Tribünen). */
  head?: ReactNode;
  /** Weitere Angebote oben in der Angebotsliste (Stadion: Stadionname). */
  offers?: ReactNode;
  offerCount?: number;
  /** Weitere freie Plätze außerhalb der Tabelle (Stadionname). */
  free?: number;
  /** Eigener Hinweis im Box-Kopf (Stadion: Namensrechte statt Partnerzahl). */
  hint?: string;
  /** Box unter der Tabelle statt der Partner-Detailbox (Stadion: gewählte Kachel). */
  detail?: ReactNode;
  /** Text, wenn keine Angebote vorliegen (Stadion: eigene Erklärung). */
  emptyNote?: string;
}

export function CategoryTab({ ctx, ui, cat, onOpenEvent, extra = {} }: {
  ctx: SpCtx; ui: SponsorUi; cat: SpCat; onOpenEvent: (id: string) => void; extra?: CatExtra;
}) {
  const { g, club, year, offers } = ctx;
  const def = CATS.find((c) => c.id === cat)!;
  const tiles = tilesFor(ctx, def.slots);
  const deals = tiles.flatMap((t) => (t.kind === 'deal' ? [t.deal] : [])).sort((a, b) => dealValue(ctx, b) - dealValue(ctx, a));
  const free = tiles.filter((t) => t.kind === 'free');
  const locked = tiles.filter((t) => t.kind === 'locked');
  const catOffers = offers.filter((o) => def.slots.includes(o.slot));
  const evs = sponsorEvents(g).filter((e) => def.slots.includes(e.slot));
  const open = evs.filter((e) => e.status === 'open');
  const shownEvs = [...open, ...evs.filter((e) => e.status !== 'open').slice(0, 6)];
  const evOf = (id: string) => open.find((e) => e.dealId === id);
  const nextYear = Number(g.season.slice(0, 4)) + 1;
  const freeAll = free.length + (extra.free ?? 0);
  const nOffers = catOffers.length + (extra.offerCount ?? 0);
  // Gewählte Zeile für die Box darunter (Klick wählt, Rechtsklick › Details öffnet die Karteikarte).
  const noSlots = !def.slots.length;
  const [selKey, setSelKey] = useState<string | null>(null);
  const selDeal = deals.find((d) => d.id === selKey);
  const selFree = free.find((f) => f.key === selKey);
  const sel: DetailSel = selDeal ? { kind: 'deal', deal: selDeal } : selFree ? { kind: 'free', slot: selFree.slot }
    : deals[0] ? { kind: 'deal', deal: deals[0] } : free[0] ? { kind: 'free', slot: free[0].slot } : null;
  const curKey = sel?.kind === 'deal' ? sel.deal.id : sel ? free.find((f) => f.slot === sel.slot)?.key : null;
  const pick = (key: string, b: ReturnType<SponsorUi['bind']>) => ({ ...b,
    onClick: (e: MouseEvent) => { e.stopPropagation(); setSelKey(key); },
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelKey(key); } else b.onKeyDown(e); } });

  return (
    <DashPage className="sp3-dpage spc-page">
      <DashBox title={def.name} info={cat === 'stadion' ? 'namensrechte' : 'partnerPyramide'} span={2} flush
        right={<span className="sp3-hint">{extra.hint ?? <>{plural(deals.length, 'Partner', 'Partner')} · {fmtDM(sumDeals(ctx, def.slots))} pro Jahr{freeAll ? ` · ${plural(freeAll, 'Platz', 'Plätze')} frei` : ''}</>}</span>}>
        <div className={`spc-left sb-keep ${noSlots ? 'spc-stadium' : ''}`}>
          {extra.head}
          {!noSlots && <table className="spc-tbl">
            <colgroup><col className="c-p" /><col className="c-f" /><col className="c-m" /><col className="c-t" /><col className="c-v" /><col className="c-b" /><col className="c-l" /></colgroup>
            <thead><tr><th>Partner</th><th>Fläche</th><th>Stimmung</th><th>Laufzeit</th><th className="r">Pro Jahr</th><th className="r" title="Höchstmögliche Erfolgsprämien einer Saison: Meisterschaft, Pokal, Europapokal-Sieg und Klassenerhalt">Prämien max.</th><th>Lage</th></tr></thead>
            <tbody>
              {deals.map((d) => {
                const t = { kind: 'deal' as const, id: d.id };
                const e = evOf(d.id);
                const m = moodOf(g, club, d);
                const renew = offers.find((o) => o.renewal && o.partner === d.partner);
                return (
                  <tr key={d.id} className={curKey === d.id ? 'on' : ''} {...pick(d.id, ui.bind(t, d.partner))}>
                    <td><span className="spe-name"><SponsorLogo name={d.partner} industry={d.industry} year={Number(d.since.slice(0, 4))} variant="mark" className="spc-logo" /><span><b>{d.partner}</b><span>{partnerMeta(d)}</span></span></span></td>
                    <td>{SLOT_BY_ID[d.slot].short}</td>
                    <td title={m.why.map((w) => w.t).join(' · ') || undefined}><MoodMeter value={m.mood} /></td>
                    <td>bis {untilSeason(g.season, d.yearsLeft)}</td>
                    <td className="r"><b>{fmtDM(dealValue(ctx, d))}</b></td>
                    <td className="r">{bonusMax(d.bonuses, year) ? fmtDM(bonusMax(d.bonuses, year)) : '–'}</td>
                    <td>{e ? <button type="button" className="spc-lage ev" onClick={stop(() => onOpenEvent(e.id))}>{KIND_LABEL[e.kind]}</button>
                      : renew ? <span className="spc-lage">{renew.reopen ? 'Neu verhandelbar' : 'Verlängerung'}</span>
                        : d.yearsLeft <= 1 ? <span className="spc-lage">Endet {nextYear}</span> : null}</td>
                  </tr>
                );
              })}
              {free.map((f) => {
                const t = { kind: 'free' as const, slot: f.slot };
                const n = f.kind === 'free' ? f.offers : 0;
                return (
                  <tr key={f.key} className={`spc-free ${curKey === f.key ? 'on' : ''}`} {...pick(f.key, ui.bind(t, `${SLOT_BY_ID[f.slot].short}: frei`))}>
                    <td colSpan={4}><span className="spc-freelbl"><i className="sub3-dot" />{SLOT_BY_ID[f.slot].short} – Platz frei</span></td>
                    <td className="r">–</td><td className="r">–</td>
                    <td><span className="spc-lage">{n ? plural(n, 'Angebot', 'Angebote') : 'kein Angebot'}</span></td>
                  </tr>
                );
              })}
              {locked.map((l) => (
                <tr key={l.key} className="spc-locked" {...ui.bind({ kind: 'locked', slot: l.slot }, SLOT_BY_ID[l.slot].short)}>
                  <td colSpan={4}>{SLOT_BY_ID[l.slot].short} – noch nicht vermarktbar</td>
                  <td className="r">–</td><td className="r">–</td>
                  <td><span className="spc-lage off">{l.kind === 'locked' ? l.why : ''}</span></td>
                </tr>
              ))}
            </tbody>
          </table>}
          {!noSlots && !deals.length && !free.length && !locked.length && <Empty icon="sponsoring">In deiner Liga gibt es in dieser Kategorie noch keine Partner.</Empty>}
        </div>
      </DashBox>

      <DashBox title={freeAll ? 'Freier Platz · Angebote' : 'Angebote'} info="sponsorKlauseln"
        right={<span className="sp3-hint">{nOffers ? plural(nOffers, 'Angebot', 'Angebote') : 'nichts offen'}</span>}>
        <div className="spc-list sb-keep">
          {ui.note && <div className="sp-warn spc-note">{ui.note}</div>}
          {extra.offers}
          {catOffers.map((o) => {
            const b = ui.bind({ kind: 'offer', id: o.id }, o.partner);
            const per = yearly(o.annualValue, year);
            return (
              <div key={o.id} className={`spc-offer ${ui.isOpen({ kind: 'offer', id: o.id }) ? 'on' : ''}`} {...b}>
                <SponsorLogo name={o.partner} industry={o.industry} year={year} variant="mark" className="spc-logo" />
                <span className="spc-on"><b>{o.partner}</b><span>{SLOT_BY_ID[o.slot].short}{o.reopen ? ' · Neuverhandlung' : o.renewal ? ' · Verlängerung' : ''} · {yearsText(o.years)}</span></span>
                <b className="spc-val">{fmtDM(per)}<small>pro Jahr</small></b>
                <span className="spc-acts" onContextMenu={(e) => e.stopPropagation()}>
                  <button type="button" className="b3 b3-xl b3-primary" onClick={stop(() => ui.act(signSponsorOffer(g, o.id)))}>{o.reopen ? 'Annehmen' : o.renewal ? 'Verlängern' : 'Unterschreiben'}</button>
                  <button type="button" className="b3 b3-xl" onClick={stop(() => ui.talk(o.id))}>Verhandeln</button>
                </span>
              </div>
            );
          })}
          {!nOffers && <div className="dnote spc-empty">{extra.emptyNote ?? (freeAll
            ? 'Für den freien Platz hat sich noch niemand gemeldet. Interessenten kommen zum Saisonwechsel und im Lauf der Saison.'
            : 'Alle Plätze dieser Kategorie sind belegt. Verlängerungsangebote kommen im Januar.')}</div>}
        </div>
      </DashBox>

      {extra.detail ?? <CategoryDetail ctx={ctx} ui={ui} sel={sel} onOpenEvent={onOpenEvent}
        emptyText={locked[0]?.kind === 'locked' ? `In dieser Kategorie gibt es noch keine Partner. ${SLOT_BY_ID[locked[0].slot].short}: ${locked[0].why}.` : undefined} />}

      <DashBox title="Ereignisse" info="sponsorEreignisse" right={<span className="sp3-hint">{open.length ? `${open.length} offen` : 'nichts offen'}</span>}>
        <div className="spc-list sb-keep">
          {shownEvs.length ? shownEvs.map((e) => <EventRow key={e.id} ctx={ctx} e={e} onOpen={onOpenEvent} />)
            : <div className="dnote spc-empty">Keine Ereignisse in dieser Kategorie. Partner melden sich, wenn sich etwas bewegt: Verlängerungen, Konkurrenten, Krisen.</div>}
        </div>
      </DashBox>
    </DashPage>
  );
}

function EventRow({ ctx, e, onOpen }: { ctx: SpCtx; e: SponsorEvent; onOpen: (id: string) => void }) {
  const { g, year } = ctx;
  const who = e.kind === 'poach' && e.offer ? e.offer : e;
  const isOpen = e.status === 'open';
  return (
    <div className={`spc-ev ${isOpen ? '' : 'done'}`}>
      <SponsorLogo name={who.partner} industry={who.industry} year={year} variant="mark" className="spc-logo" />
      <span className="spc-on"><EvTag e={e} /><b>{eventTitle(g, e)}</b><span>{isOpen ? `Antwort bis ${dayText(e.until)}` : `${dayText(e.date)} · ${e.outcome ?? ''}`}</span></span>
      <button type="button" className={`b3 b3-xl ${isOpen ? 'b3-primary' : ''}`} onClick={() => onOpen(e.id)}>
        {!isOpen ? 'Ansehen' : e.kind === 'poach' ? 'Vergleichen' : e.kind === 'extend' ? 'Ansehen' : 'Entscheiden'}
      </button>
    </div>
  );
}
