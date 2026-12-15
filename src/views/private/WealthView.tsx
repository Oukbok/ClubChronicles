// =============================================================================
// PRIVAT › VERMÖGEN (Wunsch Pascal #47; Look Wahl Pascal 15.12.2026, Mockup 05-vermoegen-runde2/02
// „Betrag je Topf“): oben drei Fotobühnen Konto / Sparbuch / Aktienfonds, je Topf ein eigenes
// Betragsfeld (frei eintippen oder −/+) und die großen Knöpfe auf einer Linie; unten Wohnen, Auto und
// Monat & Verein. Beträge nominal wie die Vereinskonten (Anzeige fmtDM), Logik game/private/privateGame.ts.
// CSS 28-private-wealth.css (`.pvw-*`).
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../game/state';
import { ensurePrivate } from '../../game/private/privateState';
import { buyCar, buyHome, carDeal, carPrice, donateToClub, homeDeal, homePrice, monthlyCosts, moveMoney } from '../../game/private/privateGame';
import { carsFor, cpi, HOMES, savingsRate, stockYear } from '../../data/privateLife';
import { currencyAt, yearOf } from '../../engine/economy';
import { DashBox, DashPage } from '../../ui/DashPage';
import { PhotoStage, photoFor } from '../../ui/photo/PhotoKit';
import { fmtDM } from '../../ui/format';
import { decSep } from '../../i18n';
import { Feedback, useFeedback } from './parts';
import { MoneyStepper } from './MoneyStepper';

/** Beträge je Zeit (Verbraucherpreise), auf runde Werte. */
const niceRound = (v: number) => { const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.round(v / p) * p; };
// Runde Beträge in der angezeigten Währung (DM bzw. Euro), intern in DM-Werten.
const stepsFor = (year: number) => { const per = currencyAt(year).perDM; return [5000, 25000, 100000].map((v) => niceRound(v * cpi(year) * per) / per); };
const pctTxt = (v: number) => `${(v * 100).toFixed(1).replace('.', decSep())} %`;
const signed = (v: number) => `${v >= 0 ? '+' : '−'}${fmtDM(Math.abs(v))}`;

export function WealthView({ g, onChange }: { g: Game; onChange: () => void }) {
  const st = ensurePrivate(g);
  const [fb, setFb] = useFeedback();
  const year = yearOf(g.calendar.currentDate);
  const [step, mid, big] = stepsFor(year);
  const [sAmt, setSAmt] = useState(big);
  const [fAmt, setFAmt] = useState(big);
  const act = (t: string) => { setFb(t || 'Nicht genug Geld.'); onChange(); };
  const c = monthlyCosts(g, st);
  const L = st.ledger;
  const cars = carsFor(year);
  const out = c.living + c.home + c.car + c.hobby + c.kids;
  const left = c.income - out;
  const sy = stockYear(year - 1);
  const pic = (kind: 'office' | 'private' | 'board-room', seed: string) => photoFor(year, { news: [kind] }, `wealth|${seed}`, null);

  return (
    <DashPage className="pv-page pvw-page">
      <DashBox title="Konto" bare className="pk-box">
        <PhotoStage src={pic('office', 'konto')} cap="Konto" title={<span className={st.money < 0 ? 'pvw-neg' : ''}>{fmtDM(st.money)}</span>}
          sub={<span className="pvw-sub">{`Hier landet dein Gehalt: ${signed(c.income)} im Monat. Auf dem Konto bringt das Geld nichts.`}</span>}>
          <div className="pvw-row one">
            <div className="pvw-info"><b>Gehalt geht aufs Konto</b><span>{`monatlich ${signed(c.income)}`}</span></div>
          </div>
        </PhotoStage>
      </DashBox>

      <DashBox title="Sparbuch" bare className="pk-box">
        <PhotoStage src={pic('private', 'spar')} cap={`Sparbuch · ${pctTxt(savingsRate(year))} Zins`} title={fmtDM(st.savings)}
          sub={<span className="pvw-sub">Sicher: Das Geld wächst langsam und verliert nie.</span>}>
          <div className="pvw-row">
            <MoneyStepper value={sAmt} step={step} year={year} onChange={setSAmt} label="Betrag Sparbuch" />
            <button type="button" className="pvw-btn" disabled={sAmt <= 0 || st.money <= 0} onClick={() => act(moveMoney(g, 'money', 'savings', sAmt))}>Einzahlen</button>
            <button type="button" className="pvw-btn" disabled={sAmt <= 0 || st.savings <= 0} onClick={() => act(moveMoney(g, 'savings', 'money', sAmt))}>Auszahlen</button>
          </div>
        </PhotoStage>
      </DashBox>

      <DashBox title="Aktienfonds" bare className="pk-box">
        <PhotoStage src={pic('board-room', 'fonds')} cap={`Aktienfonds · Vorjahr ${sy >= 0 ? '+' : ''}${pctTxt(sy)}`} title={fmtDM(st.stocks)}
          sub={<span className="pvw-sub">Riskant: folgt den großen Börsen, mit Boom und Crash.</span>}>
          <div className="pvw-row">
            <MoneyStepper value={fAmt} step={step} year={year} onChange={setFAmt} label="Betrag Aktienfonds" />
            <button type="button" className="pvw-btn" disabled={fAmt <= 0 || st.money <= 0} onClick={() => act(moveMoney(g, 'money', 'stocks', fAmt))}>Anlegen</button>
            <button type="button" className="pvw-btn" disabled={fAmt <= 0 || st.stocks <= 0} onClick={() => act(moveMoney(g, 'stocks', 'money', fAmt))}>Verkaufen</button>
          </div>
        </PhotoStage>
      </DashBox>

      <DashBox title="Wohnen" right={HOMES.find((h) => h.lvl === st.home)?.label} flush>
        <table className="dtable rl-sm pv-shop pvw-shop">
          <thead><tr><th>Zuhause</th><th className="rl-num">Preis</th><th className="rl-num">Monatlich</th><th /></tr></thead>
          <tbody>
            {HOMES.map((h) => {
              const { cost } = homeDeal(g, st, h.lvl);
              const cur = st.home === h.lvl;
              return (
                <tr key={h.lvl} className={cur ? 'pv-cur' : ''}>
                  <td className="rl-main">{h.label}<div className="pv-sub">{h.text}</div></td>
                  <td className="rl-num">{h.price ? fmtDM(homePrice(h.lvl, year)) : 'Miete'}</td>
                  <td className="rl-num">{fmtDM(Math.round(h.monthly * cpi(year)))}</td>
                  <td className="pv-acts">{cur ? <span className="pvw-here">Dein Zuhause</span>
                    : <button type="button" className="b3 pvw-rowbtn" disabled={cost > st.money} onClick={() => act(buyHome(g, h.lvl))}>{h.lvl === 0 ? 'Zur Miete ziehen' : cost > 0 ? `Kaufen · ${fmtDM(cost)}` : 'Umziehen'}</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DashBox>

      <DashBox title="Auto" right={cars.find((x) => x.lvl === st.car)?.label} flush>
        <table className="dtable rl-sm pv-shop pvw-shop">
          <thead><tr><th>Auto</th><th className="rl-num">Monatlich</th><th /></tr></thead>
          <tbody>
            {cars.map((car) => {
              const { cost } = carDeal(g, st, car.lvl);
              const cur = st.car === car.lvl;
              return (
                <tr key={car.lvl} className={cur ? 'pv-cur' : ''}>
                  <td className="rl-main">{car.label}<div className="pv-sub">{car.price ? fmtDM(carPrice(car.lvl, year)) : 'Bus und Bahn'}</div></td>
                  <td className="rl-num">{fmtDM(Math.round(car.monthly * cpi(year)))}</td>
                  <td className="pv-acts">{cur ? <span className="pvw-here">Fährst du</span>
                    : <button type="button" className="b3 pvw-rowbtn" disabled={cost > st.money} onClick={() => act(buyCar(g, car.lvl))}>{cost > 0 ? `Wechseln · ${fmtDM(cost)}` : 'Wechseln'}</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DashBox>

      <DashBox title="Monat & Verein" right={L ? L.d.slice(5, 7) + '/' + L.d.slice(0, 4) : undefined} info="privatvermoegen">
        <div className="pvw-mon">
          <div><span>Gehalt</span><b>{signed(c.income)}</b></div>
          <div><span>Lebenshaltung</span><b>−{fmtDM(c.living)}</b></div>
          <div><span>Wohnen</span><b>−{fmtDM(c.home)}</b></div>
          <div><span>Auto</span><b>−{fmtDM(c.car)}</b></div>
          {c.hobby > 0 && <div><span>Hobby</span><b>−{fmtDM(c.hobby)}</b></div>}
          {c.kids > 0 && <div><span>Kinder</span><b>−{fmtDM(c.kids)}</b></div>}
          {L && <div><span>Zinsen / Fonds</span><b>{signed(L.interest)} / {signed(L.stocks)}</b></div>}
          <div className="sum"><span>Bleibt im Monat</span><b>{signed(left)}</b></div>
        </div>
        <div className="pvw-donate">
          <button type="button" className="b3 pvw-give" disabled={st.money < mid} onClick={() => act(donateToClub(g, mid))}>{`${fmtDM(mid)} an den Verein`}</button>
          <span>{st.donated ? `Vertrauen beim Vorstand bis +8 · bisher ${fmtDM(st.donated)}` : 'Vertrauen beim Vorstand bis +8'}</span>
        </div>
        <Feedback text={fb} />
      </DashBox>
    </DashPage>
  );
}
