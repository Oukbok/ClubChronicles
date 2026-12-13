// =============================================================================
// Finanzen › Kredite, Box „Kredit beantragen“ (Wunsch Pascal 11/2026: EIN Antrag statt
// Teilung nach Zweck – Betrag, Laufzeit exakt in Jahren per Regler, Raten/Endfällig und
// die Gutschrift Konto/Transferbudget/Investitionen). Der Zins hängt von Laufzeit und
// Bonität ab; lange Laufzeiten (bis 20/25/30 Jahre je Epoche) gibt es nur für Investitionen
// mit Gegenwert (engine/credit.ts `maxTerm`). Rechnung/Buchung: game/creditGame.ts.
// =============================================================================
import { useState } from 'react';
import { BULLET_MAX_YEARS, CREDIT_USES, maxTerm, USE_INFO, USE_KIND, type CreditUse } from '../../../engine/credit';
import { yearOf } from '../../../engine/economy';
import { creditBlocked, quoteCredit, takeCredit } from '../../../game/creditGame';
import type { Game } from '../../../game/state';
import { DashBox } from '../../../ui/DashPage';
import { fmtCompactDM, fmtFullDM } from '../../../ui/format';
import Seg from '../../../ui/Seg';
import { RepayPlan } from './RepayPlan';

import { decSep } from '../../../i18n';
const pct = (r: number) => `${(r * 100).toFixed(2).replace('.', decSep())} %`;
const QUICK = [25, 50, 75, 100];
const jahre = (n: number) => `${n} ${n === 1 ? 'Jahr' : 'Jahre'}`;

export function ApplyBox({ g, onChange }: { g: Game; onChange: () => void }) {
  const [use, setUse] = useState<CreditUse>('konto');
  const kind = USE_KIND[use];
  const year = yearOf(g.calendar.currentDate);
  const [yearsPick, setYears] = useState(5);
  const [bulletPick, setBullet] = useState(false);
  const [share, setShare] = useState(50);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const block = creditBlocked(g);
  const grade = quoteCredit(g, kind, 0, 1, false).rating.grade;
  const top = maxTerm(year, kind, grade);
  const years = Math.max(1, Math.min(top, yearsPick));
  const bullet = bulletPick && years <= BULLET_MAX_YEARS;
  const max = quoteCredit(g, kind, 0, years, bullet).maxPrincipal;
  const amount = Math.max(0, Math.round((max * share) / 100 / 10000) * 10000);
  const o = quoteCredit(g, kind, amount, years, bullet);
  const reset = () => { setConfirm(false); setMsg(null); };
  const off = max < 10000 || !!block;
  const warn = block ?? (!o.ok ? o.reason : null);
  const longOnlyInfra = maxTerm(year, 'infra', grade) > maxTerm(year, 'liquidity', grade);
  return (
    <DashBox title="Kredit beantragen" info="kreditAntrag" rows={2} className="kr-apply">
      <div className="kra">
        <div className="kra-amount">
          <div className="kra-amount-top">
            <span className="kra-lbl">Betrag</span>
            <b className="kra-amt">{fmtCompactDM(amount)}</b>
            <span className="kra-max">Höchstsumme der Bank<b>{fmtCompactDM(max)}</b></span>
          </div>
          <input type="range" className="kr-range" min={0} max={100} step={5} value={share} disabled={off}
            onChange={(e) => { setShare(Number(e.target.value)); reset(); }} aria-label="Betrag" />
          <div className="kra-quick">
            {QUICK.map((q) => (
              <button key={q} type="button" className={`rad b3-s${share === q ? ' on' : ''}`} disabled={off} onClick={() => { setShare(q); reset(); }}>{q === 100 ? 'Höchstsumme' : `${q} %`}</button>
            ))}
          </div>
        </div>

        <div className="kra-amount kra-term">
          <div className="kra-amount-top">
            <span className="kra-lbl">Laufzeit</span>
            <b className="kra-amt">{jahre(years)}</b>
            <span className="kra-max">{use === 'infra' || !longOnlyInfra ? 'längste Laufzeit' : 'länger nur für Investitionen'}<b>{jahre(top)}</b></span>
          </div>
          <input type="range" className="kr-range" min={1} max={Math.max(2, top)} step={1} value={years} disabled={!!block || top <= 1}
            onChange={(e) => { setYears(Number(e.target.value)); reset(); }} aria-label="Laufzeit in Jahren" />
        </div>

        <div className="kra-opts">
          <div className="kra-opt">
            <span className="kra-lbl">Tilgung</span>
            <Seg size="s" value={bullet ? 'b' : 'a'} onChange={(v) => { setBullet(v === 'b'); reset(); }} aria-label="Tilgung"
              options={[{ v: 'a', label: 'Raten' }, { v: 'b', label: 'Endfällig', disabled: years > BULLET_MAX_YEARS, title: years > BULLET_MAX_YEARS ? `Endfällig höchstens ${BULLET_MAX_YEARS} Jahre` : 'Nur Zinsen, Rückzahlung am Ende – nur bei guter Bonität' }]} />
          </div>
          <div className="kra-opt">
            <span className="kra-lbl">Gutschrift</span>
            <Seg size="s" value={use} onChange={(v) => { setUse(v); reset(); }} aria-label="Gutschrift"
              options={CREDIT_USES.map((u) => ({ v: u, label: USE_INFO[u].label }))} />
          </div>
        </div>
        <div className="kra-note kra-use">{USE_INFO[use].note}</div>

        <div className="kra-tiles">
          <div className="kra-tile"><b>{pct(o.annualRate)}</b><span>Zins p. a.</span></div>
          <div className="kra-tile"><b>{fmtCompactDM(o.monthly)}</b><span>{o.bullet ? 'Zinsen/Monat' : 'Rate/Monat'}</span></div>
          <div className="kra-tile neg"><b>{fmtCompactDM(o.interestTotal)}</b><span>Zinskosten</span></div>
          <div className="kra-tile"><b>{fmtCompactDM(o.principal + o.interestTotal)}</b><span>Rückzahlung</span></div>
        </div>
        {bulletPick && !o.bullet && <div className="kra-note">Endfällig gibt die Bank nur bei guter Bonität und höchstens {BULLET_MAX_YEARS} Jahre – gerechnet wird mit Raten.</div>}

        <div className="kra-plan">
          <div className="kra-plan-h"><span>Zahlungsplan je Jahr</span><span className="kra-plan-key"><i className="t" />Tilgung<i className="z" />Zinsen<i className="r" />Restschuld</span></div>
          <RepayPlan principal={o.principal} monthly={o.monthly} rate={o.annualRate} years={o.years} bullet={o.bullet} />
        </div>

        <div className="kra-go">
          {confirm ? <>
            <button type="button" className="b3 b3-xl b3-primary kra-main" onClick={() => { setMsg(takeCredit(g, kind, amount, years, bullet).text); setConfirm(false); onChange(); }}>
              Ja, {fmtCompactDM(amount)} aufnehmen
            </button>
            <button type="button" className="b3 b3-xl" onClick={() => setConfirm(false)}>Abbrechen</button>
          </> : (
            <button type="button" className="b3 b3-xl b3-primary kra-main" disabled={!!block || !o.ok} title={warn ?? ''} onClick={() => setConfirm(true)}>
              Kredit über {fmtCompactDM(amount)} beantragen
            </button>
          )}
        </div>
        {warn && <div className="kra-note kr-warn">{warn}</div>}
        {msg && <div className="kra-note kr-msg">{msg}</div>}
        {!msg && !warn && <div className="kra-note dim">Monatliche Belastung genau: {fmtFullDM(o.monthly)}{o.bullet ? `, am Ende ${fmtFullDM(o.principal)} auf einmal` : ''}.</div>}
      </div>
    </DashBox>
  );
}
