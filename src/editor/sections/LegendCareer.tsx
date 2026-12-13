import { useState } from 'react';
import Icon from '../../components/Icon';
import type { Dataset } from '../../data/dataset/schema';
import { CAREER_ELSEWHERE, CAREER_END, checkCareer, sortedCareer, stationAt, stationDate, type LegendDef, type LegendStation } from '../../data/legends';
import Seg from '../../ui/Seg';
import { ClubLabel, ClubPicker } from '../ClubPicker';
import { Cell, type Col } from '../TableEditor';
import { clubRef, crestClub } from '../clubRef';
import ClubCrest from '../../components/ClubCrest';
import { starClubIds } from '../starIo';
import { legendFlag } from './legendBits';

import { decSep } from '../../i18n';
// =============================================================================
// Laufbahn eines Starspielers als senkrechte Zeitleiste (Wunsch Pascal 12/2026, Mockup 6;
// Daten data/legends/career.ts): je Station Verein (Auswahl mit Wappen), Datum, Vertrag bis,
// Ablöse (Euro wie bei Transfermarkt), Art (Wechsel/Leihe/Rückkehr), Jugend. Der Punkt in
// Akzentfarbe markiert die Station beim Spielstart – dort steht er im Kader. Gilt nur bis
// zum Spielstart, danach schreibt das Spiel weiter. Rechts Überblick und Hinweise.
// Für Tests: `[data-act=legend-career]`, Stationen `.ed-career-st`, Name `.ed-career-name`,
// Verein `[data-act=career-club]`, Felder `label:has-text(…) input`, `[data-act=career-add]`.
// =============================================================================
const col = (key: string, label: string, extra: Partial<Col> = {}): Col => ({ key, label, ...extra });
type Kind = 'move' | 'loan' | 'back';

export function fmtFee(fee: number): string {
  if (fee >= 1e6) return `${String(Math.round(fee / 1e5) / 10).replace('.', decSep())} Mio. €`;
  if (fee >= 1e3) return `${Math.round(fee / 1e3)} Tsd. €`;
  return `${fee} €`;
}
const dateText = (d: string) => { const x = stationDate(d); return /^\d{4}-\d{2}-\d{2}$/.test(x) ? `${x.slice(8)}.${x.slice(5, 7)}.${x.slice(0, 4)}` : d; };
const days = (a: string, b: string) => (Date.parse(stationDate(b)) - Date.parse(stationDate(a))) / 864e5;

export function LegendCareer({ ds, l, startYear, onChange }: { ds: Dataset; l: LegendDef; startYear: number; onChange: () => void }) {
  const list = (l.career ??= []);
  const [open, setOpen] = useState<number | null>(null);
  const now = stationAt(list, `${startYear}-07-01`);
  const nowIdx = now ? list.indexOf(now) : -1;
  const ordered = sortedCareer(list).every((s, i) => s === list[i]);
  const ids = starClubIds(ds);
  const hints = checkCareer(list, l.birth, (id) => ids.has(id) || !!clubRef(ds, id));

  const make = (after: number | null): LegendStation => {
    const prev = after != null ? list[after] : list[list.length - 1];
    const y = prev ? Number(stationDate(prev.from).slice(0, 4)) + 2 : Number(l.birth.slice(0, 4)) + 18;
    return { from: `${y}-07-01`, club: '' };
  };
  const add = () => { list.push(make(null)); setOpen(list.length - 1); onChange(); };
  const insert = (i: number) => { list.splice(i + 1, 0, make(i)); setOpen(i + 1); onChange(); };
  const del = (i: number) => { list.splice(i, 1); setOpen(null); onChange(); }; // leere Liste bleibt = „keine Laufbahn“
  const sort = () => { l.career = sortedCareer(list); setOpen(null); onChange(); };

  const fees = list.reduce((a, s) => a + (s.fee ?? 0), 0);
  const end = list.find((s) => s.club === CAREER_END);
  return (
    <div className="ed-tl-wrap" data-act="legend-career">
      <div className="ed-tl">
        {!list.length && <div className="ed-empty">Keine Laufbahn eingetragen – er erscheint nach den Regeln seines Heimatlandes. Mit „Station hinzufügen“ legst du seine Vereine an.</div>}
        {list.map((s, i) => {
          const next = list[i + 1];
          const gap = next && s.to && s.club !== CAREER_END && days(s.to, next.from) > 75 ? Math.round(days(s.to, next.from) / 30) : 0;
          const back = s.kind === 'loan' && next && next.kind !== 'back' && next.club !== CAREER_END && !s.to;
          return (
            <div key={i}>
              <Station ds={ds} l={l} s={s} i={i} open={open === i} now={i === nowIdx} startYear={startYear}
                onToggle={() => setOpen(open === i ? null : i)} onDelete={() => del(i)} onChange={onChange} />
              {gap > 0 && <div className="ed-tl-warn"><Icon name="warn" size={14} /> Lücke von etwa {gap} Monaten ohne Verein</div>}
              {back && <div className="ed-tl-warn"><Icon name="warn" size={14} /> Leihe ohne Vertragsende und ohne Rückkehr danach</div>}
              {i < list.length - 1 && <button type="button" className="ed-tl-add" onClick={() => insert(i)}><Icon name="plus" size={13} /> Station einfügen</button>}
            </div>
          );
        })}
      </div>
      <aside className="ed-tl-side">
        <div className="ed-sec">Überblick</div>
        <dl className="ed-kv">
          <dt>Stationen</dt><dd>{list.filter((s) => s.club && s.club !== CAREER_END).length}</dd>
          <dt className="full">Verein beim Spielstart {startYear}</dt><dd className="full">{l.club ? <ClubLabel ds={ds} id={l.club} size={18} sub={false} /> : now && now.club !== CAREER_END ? <ClubLabel ds={ds} id={now.club} size={18} sub={false} /> : <span className="ed-dim">{now ? 'Karriere beendet' : 'noch nicht dabei'}</span>}</dd>
          <dt>Vertrag bis</dt><dd>{now?.to ? dateText(now.to) : <span className="ed-dim">automatisch</span>}</dd>
          <dt>Ablösen gesamt</dt><dd>{fees ? fmtFee(fees) : <span className="ed-dim">–</span>}</dd>
          <dt>Karriereende</dt><dd>{end ? dateText(end.from) : <span className="ed-dim">offen</span>}</dd>
        </dl>
        {l.club && <div className="ed-hint">Fester Startverein gesetzt (Reiter Person): er gilt statt der Laufbahn.</div>}
        <div className="ed-sec">Hinweise</div>
        {hints.length || !ordered
          ? <ul className="ed-tl-hints">{!ordered && <li>Stationen nicht nach Datum geordnet</li>}{hints.map((h) => <li key={h}>{h}</li>)}</ul>
          : <div className="ed-hint ed-ok">Keine Hinweise.</div>}
        <div className="ed-tl-acts">
          <button type="button" className="b3 b3-s" data-act="career-add" onClick={add}><Icon name="plus" size={15} /> Station hinzufügen</button>
          {!ordered && <button type="button" className="b3 b3-s" data-act="career-sort" onClick={sort}>Nach Datum sortieren</button>}
        </div>
        <div className="ed-hint">Beim Spielstart steht er beim Verein seiner Station an diesem Tag – auch bei deinem Verein. Spätere Stationen gelten nicht: ab Spielstart schreibt das Spiel die Geschichte.</div>
      </aside>
    </div>
  );
}

function Station({ ds, l, s, i, open, now, startYear, onToggle, onDelete, onChange }: {
  ds: Dataset; l: LegendDef; s: LegendStation; i: number; open: boolean; now: boolean; startYear: number;
  onToggle: () => void; onDelete: () => void; onChange: () => void;
}) {
  const row = s as unknown as Record<string, unknown>;
  const isEnd = s.club === CAREER_END;
  const kind: Kind = s.kind ?? 'move';
  const r = clubRef(ds, s.club);
  const name = isEnd ? 'Karriereende' : s.club === CAREER_ELSEWHERE ? 'Verein außerhalb der Spielwelt' : !s.club ? 'Verein fehlt' : r?.name ?? `Unbekannte Vereins-ID „${s.club}“`;
  return (
    <div className={`ed-career-st ${s.kind === 'loan' ? 'loan' : ''} ${now ? 'now' : ''} ${isEnd ? 'end' : ''} ${open ? 'open' : ''}`} data-rowid={`st${i}`}>
      <span className="ed-tl-dot" />
      {now && <div className="ed-tl-flag">Spielstart {startYear} – hier steht er im Kader</div>}
      <div className="ed-tl-card">
        <div className="ed-tl-head" onClick={onToggle}>
          {r && !isEnd ? <ClubCrest club={crestClub(ds, r)} size={30} /> : <span className="ed-tl-nocrest" />}
          <span className="ed-tl-t">
            <span className={`ed-career-name ${!isEnd && !r ? 'bad' : ''}`}>{name}</span>
            <span className="ed-tl-d">{isEnd ? `ab ${dateText(s.from)}` : `${dateText(s.from)}${s.to ? ` – ${dateText(s.to)}` : ''}${r ? ` · ${r.country}` : ''}`}</span>
          </span>
          <span className="ed-tl-tags">
            {s.youth && <span className="ed-tag">Jugend</span>}
            {s.kind === 'loan' && <span className="ed-tag">Leihe</span>}
            {s.kind === 'back' && <span className="ed-tag">Rückkehr</span>}
            {s.fee != null && s.fee > 0 && <span className="ed-tag">{fmtFee(s.fee)}</span>}
            {s.wage != null && s.wage > 0 && <span className="ed-tag" title="Gehalt je Jahr">{fmtFee(s.wage)}/J.</span>}
          </span>
          <button type="button" className="ed-ib danger" title="Station entfernen" aria-label="Station entfernen" onClick={(e) => { e.stopPropagation(); onDelete(); }}><Icon name="trash" size={16} /></button>
        </div>
        {open && (
          <div className="ed-tl-body">
            <div className="ed-tl-grid">
              <div className="ed-field wide"><span className="ed-label">Verein</span>
                <ClubPicker ds={ds} value={s.club || undefined} home={r?.country ?? legendFlag(l.country)} end act="career-club"
                  onPick={(id) => { s.club = id ?? ''; onChange(); }} />
              </div>
              <label className="ed-field"><span className="ed-label">Ab</span><Cell row={row} col={col('from', 'Ab')} onChange={onChange} /></label>
              {!isEnd && <label className="ed-field"><span className="ed-label">Vertrag bis</span><Cell row={row} col={col('to', 'Vertrag bis', { optional: true })} onChange={onChange} /></label>}
              {!isEnd && <label className="ed-field"><span className="ed-label">Ablöse €</span><Cell row={row} col={col('fee', 'Ablöse', { type: 'number', optional: true })} onChange={onChange} /></label>}
              {!isEnd && <label className="ed-field"><span className="ed-label">Gehalt €/Jahr</span><Cell row={row} col={col('wage', 'Gehalt', { type: 'number', optional: true })} onChange={onChange} /></label>}
            </div>
            {!isEnd && (
              <div className="ed-tl-opts">
                <Seg<Kind> size="s" value={kind} onChange={(k) => { if (k === 'move') delete s.kind; else s.kind = k; onChange(); }}
                  options={[{ v: 'move', label: 'Wechsel' }, { v: 'loan', label: 'Leihe' }, { v: 'back', label: 'Rückkehr von Leihe' }]} />
                <button type="button" className={`chk b3-s ${s.youth ? 'on' : ''}`} data-act="career-youth" onClick={() => { if (s.youth) delete s.youth; else s.youth = true; onChange(); }}>Jugendspieler</button>
              </div>
            )}
            <div className="ed-hint">Datum als JJJJ-MM-TT (JJJJ allein = 1. Juli). Ablöse in Euro, leer = ablösefrei bzw. unbekannt. Gehalt in Euro brutto je Jahr, leer = aus der Stärke berechnet.</div>
          </div>
        )}
      </div>
    </div>
  );
}
