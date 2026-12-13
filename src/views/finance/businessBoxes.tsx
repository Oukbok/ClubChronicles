// =============================================================================
// Boxen aus dem früheren Menüpunkt „Vorstand“ (Wunsch Pascal: Vorstand entfällt):
// Lizenz & Schulden → Finanzen › Kredite (Box Bonität), Kredite → Finanzen › Konto/Kredite,
// Rechtsform & Investor → Verein (Übersicht). Namensrechte liegen in Sponsoring ›
// Namensrechte. Dazu der Kontostand-Verlauf als LineChart (Konto).
// =============================================================================
import { useState } from 'react';
import { yearOf } from '../../engine/economy';
import { canOutsource, investorQuote, outsource, sellInvestorShare } from '../../game/clubBusiness';
import { boardSeats, buyBackShares, buybackQuote, externalShare, holders, maxExternalFor, ownershipOf, partnerOffers, reintegrate, reintegrationQuote, sellPartnerShare } from '../../game/corporateGame';
import { creditBlocked, goPublic, ipoQuote, IPO_FLOATS, quoteCredit, shareIndex } from '../../game/creditGame';
import { creditRating, GRADE_LABEL, maxTerm } from '../../engine/credit';
import Select from '../../ui/Select';
import type { Game } from '../../game/state';
import { DashBox, Empty, KV, Kpi, Meter } from '../../ui/DashPage';
import { fmtDM, fmtDateShort, fmtCompactDM, fmtFullDM, moneyAxisFactor } from '../../ui/format';
import { InfoTip } from '../../ui/InfoTip';
import { LineChart, type LinePoint } from '../../ui/LineChart';
import RangeSeg, { effectiveRange, inRange, spanYears, useChartRange, type ChartRange } from '../../ui/RangeSeg';
import { monthLogPoints } from '../../engine/monthLog';
import { seasonStartYear } from '../../data/timeline';
import { fmtAxisMoney } from '../../ui/moneyAxis';
import { balanceForecast } from './balanceForecast';
import { crossesMajority, OwnerPanel } from './OwnerPanel';
import { ownerOf } from '../../game/majorityOwner';
import type { Club } from '../../types';

/** Kontostand über die gesamte Zeit: Saisonenden (alte Spielstände vor dem Monatsverlauf),
 *  Monatsabschlüsse (`balanceLog` + gekürzte `balanceHistory`) und heute. */
export function balanceSeries(club: Club, today: string): { date: string; value: number; tip: string }[] {
  const fin = club.finances;
  const monthly = new Map<string, number>();
  for (const p of monthLogPoints(fin.balanceLog)) monthly.set(p.date, p.value);
  for (const h of fin.balanceHistory ?? []) monthly.set(h.date.slice(0, 10), h.balance);
  const months = [...monthly].sort((a, b) => a[0].localeCompare(b[0]));
  const first = months[0]?.[0] ?? today.slice(0, 10);
  const out: { date: string; value: number; tip: string }[] = [];
  for (const h of fin.seasonHistory ?? []) {
    const date = `${seasonStartYear(h.season) + 1}-06-30`;
    if (date < first) out.push({ date, value: h.balanceEnd, tip: `Saisonende ${h.season}` });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  for (const [date, value] of months) if (date < today.slice(0, 10)) out.push({ date, value, tip: `Monatsabschluss ${fmtDateShort(date).dmy}` });
  out.push({ date: today.slice(0, 10), value: Math.round(fin.balance), tip: `Heute, ${fmtDateShort(today).dmy}` });
  return out;
}

/** Zeitraum-Wahl des Kontostand-Verlaufs (gemeinsam für Übersicht und Bilanz; Standard 3 J. wie alle Finanz-Verläufe). */
export function useBalanceRange(g: Game) {
  // Schlüssel „kontostand3“: frühere gemerkte Wahl verworfen, damit überall wieder 3 J. gilt (Wunsch Pascal).
  const [range, setRange] = useChartRange('kontostand3', '3');
  const all = balanceSeries(g.clubs[g.managedClubId], g.calendar.currentDate);
  const span = spanYears(all[0]?.date, g.calendar.currentDate);
  const seg = <RangeSeg value={range} onChange={setRange} span={span} />;
  return { range: effectiveRange(range, span), seg };
}

/** Kontostand-Diagramm mit beschrifteter Y-Achse, Zeitachse und genauem Wert unter der Maus. */
export function BalanceLine({ g, range, compact, forecast }: { g: Game; range: ChartRange; compact?: boolean; forecast?: boolean }) {
  const today = g.calendar.currentDate;
  const all = balanceSeries(g.clubs[g.managedClubId], today);
  const shown = inRange(all, (p) => p.date, today, range);
  // Bleibt im Zeitraum zu wenig übrig, zeigt das Diagramm die letzten beiden Punkte.
  const toPt = (p: { date: string; tip: string; value: number }): LinePoint => ({ label: p.date.slice(2, 7), tip: p.tip, value: p.value, t: Date.parse(p.date + 'T00:00:00Z') });
  const pts: LinePoint[] = (shown.length < 2 ? all.slice(-2) : shown).map(toPt);
  // Prognose bis Saisonende (Wunsch Pascal: auch ohne Verlauf schon zu Spielbeginn ein Graph).
  const ghost = forecast ? balanceForecast(g).map(toPt) : [];
  if (pts.length + ghost.length < 2) return <div className="dnote">Der Verlauf erscheint nach dem ersten Monatsabschluss.</div>;
  return <LineChart points={pts} ghost={ghost} fmt={fmtFullDM} fmtAxis={fmtAxisMoney} compact={compact} zeroBase timeAxis axisFactor={moneyAxisFactor()} ariaLabel="Kontostand im Zeitverlauf" />;
}

export function LoansBox({ g }: { g: Game }) {
  const club = g.clubs[g.managedClubId];
  const loans = club.loans ?? [];
  const year = yearOf(g.calendar.currentDate);
  const r = creditRating(club, year);
  const tone = r.grade === 'A' || r.grade === 'B' ? 'var(--green)' : r.grade === 'C' ? 'var(--yellow)' : 'var(--red)';
  const total = loans.reduce((a, l) => a + l.remaining, 0);
  const monthly = loans.reduce((a, l) => a + l.monthlyRate, 0);
  const block = creditBlocked(g);
  // Kreditrahmen (Wunsch Pascal: Konto auch ohne Kredite gefüllt): frei verfügbar über 5 Jahre,
  // Investitionen über die längste Laufzeit der Epoche.
  const frame = (['liquidity', 'infra'] as const).map((k) => {
    const yrs = k === 'infra' ? maxTerm(year, k, r.grade) : Math.min(5, maxTerm(year, k, r.grade));
    return { k, label: `${k === 'infra' ? 'Investitionen' : 'Konto / Transferbudget'} · ${yrs} J.`, max: quoteCredit(g, k, 0, yrs, false).maxPrincipal };
  });
  return (
    <DashBox title="Kredite" info="kredite" right={loans.length ? `${loans.length}` : undefined} className="ko-loans">
      <div className="ko-tiles">
        <div className="ko-tile"><b style={{ color: tone }}>{r.grade}</b><span>Bonität · {GRADE_LABEL[r.grade]}</span></div>
        <div className="ko-tile"><b>{loans.length ? fmtCompactDM(total) : '–'}</b><span>Restschuld</span></div>
        <div className="ko-tile"><b className={monthly ? 'neg' : ''}>{monthly ? fmtCompactDM(monthly) : '–'}</b><span>Raten je Monat</span></div>
      </div>
      {loans.map((l) => (
        <div key={l.id}>
          <KV k={l.purpose} v={fmtDM(l.remaining)} strong />
          <Meter label={`${(l.annualRate * 100).toFixed(1)} % Zins`} value={l.paidMonths} max={l.months} text={`${fmtDM(l.monthlyRate)}/Monat`} />
        </div>
      ))}
      <div className="dsec">Kreditrahmen der Hausbank</div>
      {block ? <div className="dnote">{block}</div> : frame.map((f) => (
        <KV key={f.k} k={f.label} v={f.max >= 10000 ? `bis ${fmtCompactDM(f.max)}` : 'keine Zusage'} color={f.max >= 10000 ? undefined : 'var(--text-3)'} />
      ))}
      <div className="dnote mt8">Beantragen unter Finanzen › Kredite; Stadionausbauten lassen sich auch direkt unter „Stadion“ finanzieren.</div>
    </DashBox>
  );
}

/** `inline`: nur der Inhalt (Verein › Verein, Abschnitt im Vereinsausweis), sonst eigene Box. */
export function CorporateBox({ g, onChange, inline }: { g: Game; onChange: () => void; inline?: boolean }) {
  const club = g.clubs[g.managedClubId];
  const corp = club.corporate;
  const out = canOutsource(g);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const offers = partnerOffers(g);
  const partners = [...new Map(offers.map((o) => [o.deal.id, o.deal])).values()];
  const [pick, setPick] = useState('');
  const dealId = partners.some((d) => d.id === pick) ? pick : partners[0]?.id ?? '';
  const act = (key: string, fn: () => string) => {
    if (confirm !== key) { setConfirm(key); return; }
    setMsg(fn()); setConfirm(null); onChange();
  };
  const chip = (key: string, label: string, yes: string, fn: () => string, ok = true, title?: string, big = false) => (
    <button key={key} className={`${big ? 'b3 b3-xl b3-wide' : 'dchip'} ${confirm === key ? 'on' : ''}`} disabled={!ok} title={title ?? ''}
      onClick={(e) => { e.stopPropagation(); act(key, fn); }}>{confirm === key ? yes : label}</button>
  );
  const ext = externalShare(club);
  const maxExt = maxExternalFor(g);
  const rule = ownershipOf(g);
  const past = club.corporateHistory ?? [];
  const listed = corp?.listed;
  const idx = shareIndex(g);
  const body = <>
      {corp ? <>
        <KV k="Ausgegliedert seit" v={corp.since} />
        <KV k="Kapital eingenommen" v={fmtDM(corp.capitalRaised)} color="var(--green)" />
        {!!corp.dividendsPaid && <KV k="Ausschüttungen bisher" v={fmtDM(corp.dividendsPaid)} color="var(--red)" />}
        <KV k="Sitze im Aufsichtsrat" v={boardSeats(club) ? `${boardSeats(club)} extern` : 'nur Verein'} info="aufsichtsrat" />
        <div className="dsec">Anteilseigner</div>
        <KV k={rule.rule ? `Verein (${rule.rule})` : 'Verein'} v={`${100 - ext} %`} strong />
        {listed && <KV k={`Streubesitz (Börse seit ${listed.since})`} v={`${listed.float} %${idx != null ? ` · Kurs ${Math.round(idx * 100)} %` : ''}`} info="boersengang" />}
        {holders(club).map((h) => {
          const q = buybackQuote(g, h.name);
          return (
            <div key={h.name} className="corp-holder">
              <KV k={`${h.name} · ${h.kind === 'investor' ? 'Investor' : 'Sponsor'}`} v={`${h.share} %`} />
              <div className="dbtnrow">{chip(`bb-${h.name}`, `Zurückkaufen · ${fmtDM(q.price)}`, `Ja, für ${fmtDM(q.price)} zurückkaufen`, () => buyBackShares(g, h.name), q.ok, q.reason)}</div>
            </div>
          );
        })}
        <OwnerPanel club={club} />
        <div className="dsec">Anteile an den Investor (frei: {Math.max(0, maxExt - ext)} %)</div>
        <div className="dbtnrow">
          {[10, 15, 24].map((s) => {
            const q = investorQuote(g, s);
            const major = crossesMajority(club, s);
            return chip(`inv${s}`, `${s} % · ${fmtDM(q.price)}`, major ? `Ja, ${s} % – wird Mehrheitseigner` : `Ja, ${s} % für ${fmtDM(q.price)}`, () => sellInvestorShare(g, s), q.ok, q.reason ?? (major ? 'Mit diesem Verkauf hält der Investor die Mehrheit und bestimmt mit.' : undefined));
          })}
        </div>
        {maxExt > 50 && !ownerOf(club) && <div className="dnote">Über 50 % wird der Investor Mehrheitseigner: Er stellt Forderungen, mischt sich ein und kann Geld abziehen.<InfoTip k="mehrheitseigner" /></div>}
        <div className="dsec">Anteile an Sponsoren<InfoTip k="partneranteile" /></div>
        {partners.length ? <>
          <Select value={dealId} onChange={(v) => { setPick(v); setConfirm(null); }}
            options={partners.map((d) => ({ value: d.id, label: d.partner }))} />
          <div className="dbtnrow mt8">
            {offers.filter((o) => o.deal.id === dealId).map((o) => chip(`p-${o.deal.id}-${o.share}`, `${o.share} % · ${fmtDM(o.price)}`, `Ja, ${o.share} % für ${fmtDM(o.price)}`, () => sellPartnerShare(g, o.deal.id, o.share), o.ok, o.reason))}
          </div>
        </> : <div className="dnote">Kein Sponsor der großen Flächen (Brust, Ausrüster, Premium, Co-Partner) ohne Anteile im Vertrag.</div>}
        {!listed && <>
          <div className="dsec">Börsengang<InfoTip k="boersengang" /></div>
          {(() => { const q0 = ipoQuote(g, IPO_FLOATS[0]); return IPO_FLOATS.some((f) => ipoQuote(g, f).ok) ? <div className="dbtnrow">
            {IPO_FLOATS.map((f) => { const q = ipoQuote(g, f); return chip(`ipo${f}`, `${f} % · ${fmtDM(q.net)}`, `Ja, ${f} % an die Börse`, () => goPublic(g, f), q.ok, q.reason); })}
          </div> : <div className="dnote">{q0.reason}</div>; })()}
        </>}
        <div className="dsec">Zurück zum e. V.</div>
        {(() => { const q = reintegrationQuote(g); return <>
          <div className="dbtnrow">{chip('reint', `Rückführung beantragen · ${fmtDM(q.cost)}`, 'Ja, Mitgliederversammlung einberufen', () => reintegrate(g), q.ok, q.reason, true)}</div>
          <div className="dnote mt8">{q.ok ? 'Der Geschäftsbetrieb geht in den Verein zurück, die Gesellschaft wird aufgelöst. Fans und Identität profitieren, Kapital über Anteile gibt es erst nach einer neuen Ausgliederung.' : q.reason}</div>
        </>; })()}
      </> : <>
        <KV k="Rechtsform" v="eingetragener Verein" />
        <KV k="Kapital bei Ausgliederung" v={fmtDM(out.capital)} color="var(--green)" />
        {past.map((e) => <KV key={e.since} k={`Kapitalgesellschaft ${e.since}–${e.until}`} v={`${fmtDM(e.capitalRaised)} Kapital`} />)}
        <div className="dbtnrow mt8">
          {chip('out', 'Profibereich ausgliedern', 'Ja, Ausgliederung beantragen', () => outsource(g), out.ok, undefined, true)}
        </div>
        <div className="dnote mt8">{out.ok
          ? 'Bringt einmalig Kapital und öffnet den Weg für Investor und Sponsoren als Anteilseigner. Die Saisonziele werden ehrgeiziger, traditionsbewusste Fans murren.'
          : out.reason ?? `Ab ${rule.companyFrom} möglich.`}</div>
      </>}
      {msg && <div className="dnote mt8" style={{ color: 'var(--accent-fg)', fontSize: 15 }}>{msg}</div>}
  </>;
  return (
    inline ? <div className="corp-inline">{body}</div>
      : <DashBox title="Rechtsform & Anteile" info="rechtsform" right={corp ? `Kapitalgesellschaft · ${100 - ext} % Verein` : 'e. V.'}>{body}</DashBox>
  );
}
