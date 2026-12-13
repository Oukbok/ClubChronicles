// =============================================================================
// Finanzen › Kredite (Wunsch Pascal): Bonität mit Lizenz & Schulden, Kredit beantragen (Betrag,
// Laufzeit in Jahren, Tilgung, Gutschrift), laufende Kredite mit Ablösung, Fans um Geld bitten
// (Spendenaufruf, Fan-Anleihe) und Anteile/Börse. Logik: game/creditGame.ts.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../../game/state';
import { GRADE_LABEL, kindOf } from '../../../engine/credit';
import { appealView, askFans, fanBondView, issueFanBond, payoffLoan, payoffQuote } from '../../../game/creditGame';
import { creditRating } from '../../../engine/credit';
import { yearOf } from '../../../engine/economy';
import { DashBox, DashPage, Empty, KV, Meter } from '../../../ui/DashPage';
import { fmtCompactDM, fmtFullDM, fmtRep } from '../../../ui/format';
import { debtSummary } from '../../../game/clubBusiness';
import { ApplyBox } from './ApplyBox';

import { decSep } from '../../../i18n';
const pct = (r: number) => `${(r * 100).toFixed(2).replace('.', decSep())} %`;

function RatingBox({ g }: { g: Game }) {
  const club = g.clubs[g.managedClubId];
  const r = creditRating(club, yearOf(g.calendar.currentDate));
  // Lizenz & Schulden (früher eigene Box der Finanz-Übersicht, Wunsch Pascal: Seite entfällt).
  const debt = debtSummary(club, yearOf(g.calendar.currentDate));
  const ffp = club.finances.ffp;
  const tone = r.grade === 'A' || r.grade === 'B' ? 'var(--green)' : r.grade === 'C' ? 'var(--yellow)' : 'var(--red)';
  return (
    <DashBox title="Bonität" info="bonitaet" right={`${r.score} / 100`}>
      <div className="kr-grade">
        <span className="kr-grade-tile" style={{ borderColor: tone, color: tone }}>{r.grade}</span>
        <div><div className="kr-grade-l">{GRADE_LABEL[r.grade]}</div><div className="dnote">So schätzt die Hausbank den Verein ein. Davon hängen Zins und Höchstsumme ab.</div></div>
      </div>
      <Meter label="Bewertung" value={r.score} color={tone} text={String(r.score)} />
      <div className="dsec">Was zählt</div>
      {r.factors.length ? r.factors.slice(0, 3).map((f) => (
        <KV key={f.label} k={f.label} v={`${f.delta > 0 ? '+' : '−'}${Math.abs(f.delta).toLocaleString('de-DE')}`} color={f.delta > 0 ? 'var(--green)' : 'var(--red)'} />
      )) : <div className="dnote">Keine Auffälligkeiten.</div>}
      <KV k="Lizenz: Schulden / Umsatz" info="lizenz" v={`${Math.round(debt.ratio * 100)} %${debt.ratio >= 0.6 ? ' – Punktabzug droht' : ''}`} strong
        color={debt.ratio >= 0.6 ? 'var(--red)' : debt.ratio > 0.3 ? 'var(--yellow)' : 'var(--green)'} />
      {ffp?.banSeason && <KV k="Lizenzauflage" v={ffp.note ?? 'Transfersperre'} color="var(--red)" />}
      {debt.deduction ? <KV k="Punktabzug" v={`${debt.deduction} Punkte (${club.pointDeduction?.season})`} color="var(--red)" /> : null}
      {ffp?.forcedRelegation && <KV k="Zwangsabstieg" v={`zum Ende ${ffp.forcedRelegation}`} color="var(--red)" strong />}
    </DashBox>
  );
}

function LoansListBox({ g, onChange }: { g: Game; onChange: () => void }) {
  const loans = g.clubs[g.managedClubId].loans ?? [];
  const [confirm, setConfirm] = useState<string | null>(null);
  const total = loans.reduce((a, l) => a + l.remaining, 0);
  const monthly = loans.reduce((a, l) => a + l.monthlyRate, 0);
  return (
    // Zwei Reihen hoch (Paket 3): „Rechtsform & Anteile“ steht nur noch unter Verein › Verein.
    <DashBox title="Laufende Kredite" info="kredite" rows={2} right={loans.length ? `${loans.length}` : undefined}>
      <KV k="Kontostand" v={fmtFullDM(g.clubs[g.managedClubId].finances.balance)} />
      <KV k="Restschuld gesamt" v={fmtFullDM(total)} strong />
      <KV k="Zahlungen je Monat" v={fmtFullDM(monthly)} color={monthly ? 'var(--red)' : undefined} />
      {loans.length ? <>
        {loans.map((l) => {
          const q = payoffQuote(g, l.id);
          const left = Math.max(0, l.months - l.paidMonths);
          return (
            <div key={l.id} className="kr-loan">
              <div className="kr-loan-h"><b>{l.purpose}</b><span>{l.lender ?? 'Hausbank'}</span></div>
              <KV k="Restschuld" v={fmtFullDM(l.remaining)} />
              <KV k="Zins · Rate" v={`${pct(l.annualRate)} · ${fmtCompactDM(l.monthlyRate)}/Monat${l.bullet ? ' (nur Zinsen)' : ''}`} />
              <Meter label={`noch ${Math.floor(left / 12)} J. ${left % 12} M.`} value={l.paidMonths} max={l.months} text={`${Math.round((l.paidMonths / Math.max(1, l.months)) * 100)} %`} />
              {kindOf(l) !== 'fanbond' && (
                <div className="dbtnrow">
                  <button className={`b3 b3-xl b3-wide${confirm === l.id ? ' on' : ''}`} disabled={!q.ok} title={q.reason ?? ''}
                    onClick={() => { if (confirm !== l.id) { setConfirm(l.id); return; } payoffLoan(g, l.id); setConfirm(null); onChange(); }}>
                    {confirm === l.id ? `Ja, für ${fmtCompactDM(q.total)} ablösen` : `Ablösen${q.fee ? ` (+${fmtCompactDM(q.fee)} Gebühr)` : ''}`}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </> : <Empty icon="finances" action={{ label: 'Zum Stadion', screen: 'stadium' }}>Keine Kredite. Neue Kredite beantragst du in der Mitte, Stadionausbauten lassen sich auch direkt unter „Stadion“ finanzieren.</Empty>}
    </DashBox>
  );
}

function FansBox({ g, onChange }: { g: Game; onChange: () => void }) {
  const a = appealView(g);
  const b = fanBondView(g);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const year = yearOf(g.calendar.currentDate);
  const act = (key: string, fn: () => string) => { if (confirm !== key) { setConfirm(key); return; } setMsg(fn()); setConfirm(null); onChange(); };
  const chance = a.chance >= 0.6 ? 'gut' : a.chance >= 0.3 ? 'mäßig' : 'gering';
  return (
    <DashBox title="Fans um Geld bitten" info="spendenaufruf">
      <div className="dsec">Spendenaufruf</div>
      <KV k="Lage" v={a.crisis ? 'Konto im Minus – die Fans verstehen die Not' : 'keine Not – ein Aufruf wirkt befremdlich'} color={a.crisis ? 'var(--orange)' : undefined} />
      <KV k="Aussicht" v={`${chance} · bis etwa ${fmtCompactDM(a.amount)}`} />
      <KV k="Kostet Ansehen" v={`−${fmtRep(a.repCostOk)} bei Erfolg, −${fmtRep(a.repCostFail)} sonst`} color="var(--red)" />
      <div className="dbtnrow mt8">
        <button className={`b3 b3-xl b3-wide${confirm === 'sp' ? ' on' : ''}`} disabled={!!a.block} title={a.block ?? ''} onClick={() => act('sp', () => askFans(g))}>
          {confirm === 'sp' ? 'Ja, Aufruf starten' : 'Spendenaufruf starten'}
        </button>
      </div>
      {a.done && <div className="dnote mt8">{a.done.ok ? `Diese Saison: ${fmtCompactDM(a.done.amount)} gespendet.` : 'Der Aufruf dieser Saison blieb ohne Erfolg.'}</div>}
      <div className="dsec">Fan-Anleihe{year < 2011 ? ' (ab 2011)' : ''}</div>
      {year >= 2011 ? <>
        <KV k="Volumen · Zins" v={`${fmtCompactDM(b.volume)} · ${pct(b.rate)}`} />
        <KV k="Laufzeit" v={`${b.years} Jahre, Rückzahlung am Ende`} />
        <div className="dbtnrow mt8">
          <button className={`b3 b3-xl b3-wide${confirm === 'fb' ? ' on' : ''}`} disabled={!b.ok} title={b.reason ?? ''} onClick={() => act('fb', () => issueFanBond(g))}>
            {confirm === 'fb' ? `Ja, ${fmtCompactDM(b.volume)} ausgeben` : 'Fan-Anleihe ausgeben'}
          </button>
        </div>
        {!b.ok && b.reason && <div className="dnote mt8">{b.reason}</div>}
      </> : <div className="dnote">Anleihen für Fans kamen erst in den 2010er-Jahren auf.</div>}
      {msg && <div className="dnote mt8 kr-msg">{msg}</div>}
    </DashBox>
  );
}

export function CreditView({ g, onChange }: { g: Game; onChange: () => void }) {
  return (
    <DashPage className="kr-page">
      <RatingBox g={g} />
      <ApplyBox g={g} onChange={onChange} />
      <LoansListBox g={g} onChange={onChange} />
      <FansBox g={g} onChange={onChange} />
    </DashPage>
  );
}
