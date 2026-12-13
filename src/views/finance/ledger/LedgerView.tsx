// =============================================================================
// Finanzen › Bilanz im Foto-Stil (Wahl Pascal 12.12.2026, Mockup foto/01-bilanz Variante 1
// „Bühne mit Fotokarten“): oben die gewählte Saison als Fotobühne mit Ergebnis, Kontostand,
// Krediten und Gehaltsquote, rechts das Ergebnis je Saison (Klick wählt die Saison),
// unten die Einnahmen als Fotokarten und die Ausgaben als Balken mit dem Zehn-Jahres-Blick.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Game } from '../../../game/state';
import { DashBox, DashPage, KV } from '../../../ui/DashPage';
import { fmtCompactDM } from '../../../ui/format';
import { WAGE_CAP } from '../../../engine/clubEconomy';
import { merchImageName } from '../merch/parts';
import { PhotoCard, PhotoFigure, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import type { PressMotif } from '../../../data/pressPhotos';
import type { NewsKind } from '../../../data/newsPhotos';
import { ledgerSeasons, type LedgerPart, type LedgerSeason } from './ledgerModel';

/** Kurze Namen der Bereiche für Karten und Balken. */
const SHORT: Record<string, string> = {
  spieltag: 'Spieltag', tv: 'TV & Medien', sponsor: 'Sponsoring', merch: 'Fanartikel', mitglieder: 'Mitglieder',
  praemien: 'Prämien', transfer: 'Transfers', sonst: 'Sonstiges', gehalt: 'Spielergehälter', stab: 'Betreuerstab',
  stadion: 'Stadion & Gebäude', jugend: 'Nachwuchs', betrieb: 'Betrieb', zins: 'Zinsen', steuer: 'Steuern',
};
const PHOTO: Record<string, { press?: PressMotif[]; news?: NewsKind[]; merch?: string }> = {
  spieltag: { press: ['stadion'] }, tv: { press: ['pressekonferenz'] }, sponsor: { news: ['marketing'] },
  merch: { merch: 'bekleidung' }, mitglieder: { press: ['fans'] }, praemien: { press: ['pokal'] },
  transfer: { press: ['vertrag'] }, sonst: { news: ['office'] },
};
const label = (p: LedgerPart) => SHORT[p.cat.key] ?? p.cat.label;
const startYear = (s: string) => Number(s.slice(0, 4)) || 1975;
const signed = (v: number) => (v >= 0 ? '+' : '−') + fmtCompactDM(Math.abs(v));
/** „12,5 Mio. DM“ → Zahl groß, Einheit klein. */
function split(text: string) { const i = text.indexOf(' '); return i < 0 ? { num: text, unit: '' } : { num: text.slice(0, i), unit: text.slice(i + 1) }; }
const VISIBLE = 12;

function SeasonStage({ s }: { s: LedgerSeason }) {
  const y = startYear(s.season);
  const res = split(signed(s.result));
  const bal = split((s.balanceEnd < 0 ? '−' : '') + fmtCompactDM(Math.abs(s.balanceEnd)));
  const debt = split(s.debtEnd > 0 ? fmtCompactDM(s.debtEnd) : 'keine');
  return (
    <PhotoStage src={photoFor(y, { press: ['vorstand'], news: ['board-room'] }, `bilanz|${s.season}`)}
      cap={`Saison ${s.season} · ${s.live ? 'läuft' : 'abgeschlossen'}`} title="Bilanz der Saison">
      <div className="pk-figs">
        <PhotoFigure label="Ergebnis" value={res.num} sub={res.unit} />
        <PhotoFigure label={s.live ? 'Kontostand heute' : 'Kontostand'} value={bal.num} sub={bal.unit} />
        <PhotoFigure label="Kredite offen" value={debt.num} sub={debt.unit} />
        <PhotoFigure label="Gehaltsquote" value={`${Math.round(s.wageRatio * 100)} %`} sub={`Grenze ${Math.round(WAGE_CAP * 100)} %`} />
      </div>
    </PhotoStage>
  );
}

function ResultChart({ list, sel, onSel }: { list: LedgerSeason[]; sel: string; onSel: (s: string) => void }) {
  const mx = Math.max(1, ...list.map((s) => Math.abs(s.result)));
  return (
    <div className="bil2-chart">
      {list.map((s) => (
        <button key={s.season} className={`bil2-col ${s.season === sel ? 'on' : ''}`} onClick={() => onSel(s.season)}
          title={`${s.season}: ${signed(s.result)}`}>
          <span className="bil2-up">{s.result > 0 && <i className="p" style={{ height: `${(s.result / mx) * 100}%` }} />}</span>
          <span className="bil2-dn">{s.result < 0 && <i className="n" style={{ height: `${(-s.result / mx) * 100}%` }} />}</span>
          <span className="bil2-x">{s.season.length > 5 ? s.season.slice(2) : s.season}</span>
        </button>
      ))}
    </div>
  );
}

function IncomeCards({ s }: { s: LedgerSeason }) {
  const parts = s.income.filter((p) => !p.cat.fin && p.value > 0).sort((a, b) => b.value - a.value).slice(0, 5);
  const total = s.income.filter((p) => !p.cat.fin).reduce((a, p) => a + p.value, 0);
  const y = startYear(s.season);
  if (!parts.length) return <div className="dnote">In dieser Saison sind noch keine Einnahmen gebucht.</div>;
  return (
    <div className="pk-cards" style={{ gridTemplateColumns: `repeat(${parts.length}, 1fr)` }}>
      {parts.map((p) => {
        const ph = PHOTO[p.cat.key] ?? { news: ['office'] as NewsKind[] };
        const src = ph.merch ? `assets/merch/${merchImageName(ph.merch, y)}.webp` : photoFor(y, ph, `bilanz-in|${p.cat.key}`);
        const v = split(fmtCompactDM(p.value));
        return <PhotoCard key={p.cat.key} src={src} title={label(p)} big={v.num}
          lines={[`${v.unit} · ${Math.round((p.value / Math.max(1, total)) * 100)} % der Einnahmen`]} />;
      })}
    </div>
  );
}

function Expenses({ s, list }: { s: LedgerSeason; list: LedgerSeason[] }) {
  const parts = s.expense.filter((p) => !p.cat.fin && p.value > 0).sort((a, b) => b.value - a.value);
  const mx = Math.max(1, ...parts.map((p) => p.value));
  const credit = s.income.find((p) => p.cat.fin)?.value ?? 0;
  const repaid = s.expense.find((p) => p.cat.fin)?.value ?? 0;
  const done = list.filter((x) => !x.live).slice(-10);
  const sum = done.reduce((a, x) => a + x.result, 0);
  return (
    <>
      {parts.map((p) => (
        <div key={p.cat.key} className="bil2-bar">
          <span className="bil2-bl">{label(p)}</span>
          <span className="bil2-track"><i style={{ width: `${(p.value / mx) * 100}%` }} /></span>
          <span className="bil2-bv">{fmtCompactDM(p.value)}</span>
        </div>
      ))}
      {(credit > 0 || repaid > 0) && <KV k="Kredite aufgenommen / getilgt" v={`${fmtCompactDM(credit)} / ${fmtCompactDM(repaid)}`} />}
      {done.length > 1 && (
        <>
          <div className="dsec">{done.length >= 10 ? 'Zehn Jahre' : `${done.length} Saisons`} · {done[0].season} – {done[done.length - 1].season}</div>
          <KV k="Summe der Ergebnisse" v={signed(sum)} color={sum >= 0 ? 'var(--green)' : 'var(--red)'} strong />
          <KV k="Beste Saison" v={(() => { const b = done.reduce((a, x) => (x.result > a.result ? x : a)); return `${b.season} · ${signed(b.result)}`; })()} />
          <KV k="Schwächste Saison" v={(() => { const w = done.reduce((a, x) => (x.result < a.result ? x : a)); return `${w.season} · ${signed(w.result)}`; })()} />
        </>
      )}
    </>
  );
}

export function LedgerView({ g }: { g: Game }) {
  const fin = g.clubs[g.managedClubId].finances;
  const loans = g.clubs[g.managedClubId].loans;
  const list = useMemo(() => ledgerSeasons(fin, g.season, loans), [fin, loans, g.season, g.calendar.currentDate]);
  const [sel, setSel] = useState(g.season);
  const [end, setEnd] = useState(list.length);
  const cur = list.find((s) => s.season === sel) ?? list[list.length - 1];
  const to = Math.min(list.length, Math.max(VISIBLE, end));
  const win = list.slice(Math.max(0, to - VISIBLE), to);
  const nav = list.length > VISIBLE ? (
    <span className="bil2-nav">
      <button disabled={to <= VISIBLE} onClick={() => setEnd(Math.max(VISIBLE, to - VISIBLE))} aria-label="Ältere Saisons">‹</button>
      <button disabled={to >= list.length} onClick={() => setEnd(Math.min(list.length, to + VISIBLE))} aria-label="Neuere Saisons">›</button>
    </span>
  ) : undefined;
  const totalIn = cur.income.filter((p) => !p.cat.fin).reduce((a, p) => a + p.value, 0);
  const totalOut = cur.expense.filter((p) => !p.cat.fin).reduce((a, p) => a + p.value, 0);
  return (
    <DashPage className="bil2-page">
      <DashBox title="Bilanz der Saison" bare span={2} className="pk-box"><SeasonStage s={cur} /></DashBox>
      <DashBox title="Ergebnis je Saison" info="bilanz" right={nav} className="bil2-res">
        <ResultChart list={win} sel={cur.season} onSel={setSel} />
        <div className="dnote">Klick auf eine Saison zeigt sie auf der ganzen Seite. Ohne Kreditauszahlung und Tilgung.</div>
      </DashBox>
      <DashBox title="Woher das Geld kommt" info="bilanzSaison" span={2} right={fmtCompactDM(totalIn)} className="bil2-in"><IncomeCards s={cur} /></DashBox>
      <DashBox title="Wohin es geht" info="bilanzJahre" right={fmtCompactDM(totalOut)}><Expenses s={cur} list={list} /></DashBox>
    </DashPage>
  );
}
