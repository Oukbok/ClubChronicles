// =============================================================================
// STADION-PLANER (12/2026, Wunsch Pascal: Neubau und Umbau Schritt für Schritt
// statt Block-Popover und langer Liste). Ein festes Fenster links, oben die
// Schritte, unten immer Kosten, Bauzeit und Plätze sowie Zurück/Weiter:
//   1 Vorhaben      – Umbau des Bestands oder Neubau (mit Vorgabe)
//   2 Tribünen      – je Tribüne Größe, Plätze, Dach, VIP, Logen, Stil (PlannerStands)
//   3 Ausstattung   – Anzeigetafel, Banden, Laufbahn, Fankurve/Gästeblock (nur Umbau)
//   4 Bauablauf     – Etappen, Abriss mit Ausweichstadion, alles gleichzeitig (nur Umbau)
//   5 Prüfen & bauen – Plätze, Wirkung, Prüfung, Finanzierung
// Zustand: usePlanner.ts · Rechnung: planModel.ts (summarize, summarizeNew).
// =============================================================================
import { Fragment, useState } from 'react';
import { SEAT_CATS } from '../../../data/seatingCatalog';
import { economyScale, yearOf } from '../../../engine/economy';
import { REBUILD_MIN, stadiumComfort, standComfortScore, stampBuilt } from '../../../engine/stadiumStandard';
import { MAX_CAPACITY } from '../../../engine/stadiumBlocks';
import { fanCultureOf } from '../../../data/fanCulture';
import { STYLE_LINES, STYLE_TEXT, epochOf, stadiumStyle, styleLinesFor } from '../../../engine/stadiumStyles';
import { BUILD_MODES, awayVenues, startStadiumBuild } from '../../../game/stadiumBuild';
import { nominalCost, startRebuild } from '../../../game/stadiumGame';
import { homeCountryOf, type Game } from '../../../game/state';
import type { StadiumBlock } from '../../../types';
import Icon from '../../../components/Icon';
import { decSep } from '../../../i18n';
import { fmtDM } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { PlanBudgetFix } from './PlanBudgetFix';
import { PlanExtras } from './PlanExtras';
import { PlanLook } from './PlanLook';
import { PlanFans } from './PlanFans';
import { PlannerStands } from './PlannerStands';
import { CycleTile, StyleTile } from './PlanTiles';
import { GoalStandArt, RoofArt } from './PlanArt';
import { PlanFin, summarize, summarizeNew } from './planModel';
import type { PlannerState } from './usePlanner';
import { VenueStill } from './VenueStill';

const n0 = (v: number) => Math.round(v).toLocaleString('de-DE');
const sign = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(Math.round(v)).toLocaleString('de-DE');
const cls = (v: number) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
const fmtMonth = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const pct = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : 0);

export function Planner({ g, blocks, p, onClose, onBuilt, onChange }: {
  g: Game; blocks: StadiumBlock[]; p: PlannerState; onClose: () => void; onBuilt: (text: string) => void; onChange: () => void;
}) {
  const club = g.clubs[g.managedClubId];
  const st = club.stadium;
  const year = yearOf(g.calendar.currentDate);
  const isNew = p.kind === 'new';
  const [fin, setFin] = useState<PlanFin>('cash');
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [awayId, setAwayId] = useState<string | undefined>(undefined);
  const sum = (f: PlanFin) => (isNew ? summarizeNew(g, blocks, p.spec, p.design, f, p.extras) : summarize(g, blocks, p.plan, f, p.extras, p.mode, awayId));
  const s0 = sum(fin);
  const canCash = club.finances.balance >= s0.cost;
  const f: PlanFin = fin === 'cash' && !canCash ? (isNew ? 20 : 10) : fin === 30 && !isNew ? 20 : fin;
  const s = f === fin ? s0 : sum(f);
  const any = s.build.changed;
  const comfort = stadiumComfort(club, year);
  const tooYoung = st.built != null && year - st.built < 10;
  const last = p.at === p.steps.length - 1;
  const pick = (v: PlanFin) => { setFin(v); setConfirm(false); setMsg(null); };
  const build = () => {
    if (!confirm) { setConfirm(true); return; }
    const r = isNew ? startRebuild(g, p.spec, f === 'cash' ? 'cash' : 'loan', f === 'cash' ? 0 : f, p.design, p.extras)
      : startStadiumBuild(g, s.targets, p.extras, p.mode, f === 'cash' ? 'cash' : 'loan', f === 'cash' ? 0 : f, awayId);
    setConfirm(false);
    if (r.ok) onBuilt(r.text); else setMsg(r.text);
  };
  const go = (fn: () => void) => { setConfirm(false); setMsg(null); fn(); };
  const line = p.spec.style ?? stadiumStyle(st).line;
  const cats = SEAT_CATS.filter((c) => (s.capsBefore[c.key] ?? 0) > 0 || (s.capsAfter[c.key] ?? 0) > 0 || (c.key === 'gast' && (s.gameCaps.gast ?? 0) > 0));
  const topP = pct(s.topVisitors, s.avgVisitors), lowP = pct(s.lowVisitors, s.avgVisitors);
  const est = `Ein Ligaspiel gegen einen Gegner mit durchschnittlichem Ruf, trockenes Herbstwetter, deine heutigen Preise. Gegen den Topgegner der Liga kämen etwa ${topP >= 0 ? '+' : ''}${topP} % (${n0(s.topVisitors)}), gegen den schwächsten Gegner ${lowP} % (${n0(s.lowVisitors)}).`;
  const venues = !isNew && p.mode === 'away' ? awayVenues(g) : [];

  return (
    <div className="spl pln" onClick={(e) => e.stopPropagation()}>
      <header className="bc-head">
        <div className="bc-title">
          <b>Stadion planen<InfoTip k="stadionAusbau" /></b>
          <span>Entwurf · noch nichts gebaut oder bezahlt</span>
        </div>
        <button className="bc-x" onClick={onClose} aria-label="Planung schließen" title="Planung schließen – der Entwurf bleibt">×</button>
      </header>
      <nav className="pln-steps" aria-label="Schritte">
        {p.steps.map((x, i) => (
          <button key={x.id} className={`${i === p.at ? 'on' : ''} ${i < p.at ? 'done' : ''}`} aria-current={i === p.at ? 'step' : undefined} onClick={() => go(() => p.setStep(x.id))}>
            <i>{i + 1}</i><span>{x.name}</span>
          </button>
        ))}
      </nav>

      <div className="spl-scroll" key={p.step}>
        {p.step === 'start' && <>
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Was hast du vor?</span></div>
            <div className="pln-kinds" role="radiogroup" aria-label="Vorhaben">
              <button className={!isNew ? 'on' : ''} aria-pressed={!isNew} data-kind="remodel" onClick={() => go(() => p.setKind('remodel'))}>
                <b>Stadion umbauen</b>
                <small>Einzelne Tribünen vergrößern, überdachen oder neu ausstatten. Der Rest des Stadions bleibt stehen, und du wählst, wie gebaut wird.</small>
              </button>
              <button className={isNew ? 'on' : ''} aria-pressed={isNew} data-kind="new" disabled={tooYoung} onClick={() => go(() => p.setKind('new'))}>
                <b>Neues Stadion bauen</b>
                <small>{tooYoung ? `Das Stadion ist noch keine zehn Jahre alt (Baujahr ${st.built}). Ein Neubau wird erst danach genehmigt.` : 'Alles wird in einem Stil neu gebaut. Das hebt die Komfort-Obergrenze, erlaubt mehr Logen und setzt das Baujahr neu.'}</small>
              </button>
            </div>
          </section>
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Dein Stadion heute</span></div>
            <div className="spl-kv">
              <span>Plätze</span><b>{n0(s.capBefore)}</b>
              <span>Baujahr</span><b>{st.built ?? '–'}</b>
              {comfort && <><span>Komfort<InfoTip k="stadionKomfort" /></span><b className={comfort.comfort < comfort.expect - 1 ? 'neg' : ''}>{comfort.score.comfort} <small>· Anspruch der Fans {comfort.score.expect} · höchstens {comfort.score.cap} von 100</small></b></>}
            </div>
          </section>
          {isNew && <section className="bc-sec" data-sec="spec">
            <div className="bc-sec-h"><span>Vorgabe für den Neubau<InfoTip k="stadionNeubau" /></span></div>
            <div className="pln-field">
              <span className="pln-label">Plätze</span>
              <div className="bc-range"><span>{n0(REBUILD_MIN)}</span>
                <input type="range" min={REBUILD_MIN} max={MAX_CAPACITY} step={1000} value={p.spec.capacity} onChange={(e) => p.setSpec({ capacity: Number(e.target.value) })} aria-label="Plätze" />
                <b>{n0(s.capAfter)}</b>
              </div>
              <small className="pln-hint">Der Entwurf trifft die Zahl so genau, wie es die festen Tribünengrößen erlauben.</small>
            </div>
            <div className="pt-tiles">
              <CycleTile<0 | 1 | 2> label="Stehplätze hinter den Toren" value={p.spec.standing} options={[0, 1, 2]} name={(v) => ['Keine', 'Eine Seite', 'Beide Seiten'][v]} art={(v) => <GoalStandArt n={v} />}
                sub={(v) => (v === 0 ? 'nur Sitzplätze' : v === 1 ? 'eine Fankurve' : 'Stehplätze auf beiden Seiten')} onPick={(v) => p.setSpec({ standing: v })} />
              <CycleTile<'partial' | 'full'> label="Dach" value={p.spec.roof} options={['partial', 'full']} name={(v) => (v === 'full' ? 'Volles Dach' : 'Teildach')} art={(v) => <RoofArt roof={v} />}
                sub={(v) => (v === 'full' ? 'alle Plätze trocken' : 'vordere Reihen im Regen')} onPick={(v) => p.setSpec({ roof: v })} />
            </div>
            <StyleTile lines={styleLinesFor(epochOf(year), line)} value={line} name={(v) => STYLE_LINES.find((l) => l.id === v)!.name} sub={STYLE_TEXT[line][epochOf(year)]} epoch={epochOf(year)} onPick={(v) => p.setSpec({ style: v })} />
            <div className="bc-note">Im nächsten Schritt passt du jede Tribüne einzeln an: Größe, Plätze, Dach, VIP-Bereich und Logen. Eine neue Vorgabe hier setzt diese Anpassungen zurück.</div>
          </section>}
          {!isNew && <div className="bc-note">So geht es weiter: erst die Tribünen, dann Anzeigetafel, Banden und Fankurve, dann der Bauablauf. Bezahlt und gebaut wird erst im letzten Schritt.</div>}
        </>}

        {p.step === 'stands' && <PlannerStands curveName={fanCultureOf(homeCountryOf(g)).curve} comfortOf={(bl) => standComfortScore(club, bl.map((b) => stampBuilt(blocks.find((c) => c.id === b.id), b, year)), year)} design={p.design} current={blocks} stadium={st} year={year} isNew={isNew} sel={p.sel} pick={p.pickStand} selectAll={p.selectAll} clearSel={p.clearSel} setDesign={(b) => { setConfirm(false); setMsg(null); p.setDesign(b); }} />}

        {p.step === 'extras' && <>
          <PlanExtras x={p.extras ?? p.curExtras} cur={p.curExtras} year={year} blocks={p.design} fresh={isNew} onChange={(x) => p.setExtras(x)} />
          <PlanFans g={g} year={year} onChange={onChange} />
        </>}

        {p.step === 'look' && <PlanLook g={g} blocks={p.design} colors={{ primary: club.colors?.primary ?? '#b8352c', secondary: club.colors?.secondary ?? '#f2f1ec' }} onChange={onChange} />}

        {p.step === 'build' && <section className="bc-sec">
          <div className="bc-sec-h"><span>Bauablauf<InfoTip k="stadionBauablauf" /></span></div>
          <div className="spl-modes" role="radiogroup" aria-label="Bauablauf">
            {BUILD_MODES.map((m) => (
              <button key={m.id} className={p.mode === m.id ? 'on' : ''} onClick={() => go(() => p.setMode(m.id))}><b>{m.name}</b><small>{m.text}</small></button>
            ))}
          </div>
          {venues.length > 0 && <div className="spl-venues" role="radiogroup" aria-label="Ausweichstadion">
            {venues.map((v) => (
              <button key={v.id} className={(awayId ?? venues[0].id) === v.id ? 'on' : ''} onClick={() => go(() => setAwayId(v.id))}>
                <VenueStill venue={v} year={year} />
                <span><b translate="no">{v.name}</b><small>{n0(v.capacity)} Plätze · Miete {fmtDM(Math.round(v.rentBase * economyScale(year)))} je Monat</small><small>{v.text}</small></span>
              </button>
            ))}
          </div>}
          <div className="spl-kv">
            <span>{p.mode === 'away' ? 'Ausweichstadion' : p.mode === 'stages' ? 'Gesperrt je Etappe' : 'Gesperrt'}</span>
            <b>{!any ? '–' : p.mode === 'away' && s.build.away ? s.build.away.name : `bis ${n0(s.loss)} Plätze`}</b>
            <span>Plätze im Bau</span><b>{any ? `${n0(s.capWhile)} (${Math.round((s.capWhile / Math.max(1, s.capBefore)) * 100)} %)` : '–'}</b>
            {p.mode === 'stages' && s.build.stages.length > 0 && <><span>Etappen</span><b>{s.build.stages.map((x) => `${x.name} ${x.months} Mon.`).join(' → ')}</b></>}
          </div>
          {!any && <div className="bc-note">Noch ist nichts geplant. Der Bauablauf zählt erst, wenn du im Schritt „Tribünen“ oder „Ausstattung“ etwas änderst.</div>}
          {s.notes.map((t) => <div key={t} className="bc-note">{t}</div>)}
        </section>}

        {p.step === 'check' && <>
          {!isNew && <section className="bc-sec">
            <div className="bc-sec-h"><span>Geplant</span></div>
            {!s.rows.length && !s.build.ex && <div className="bc-idle">Noch ist nichts geplant. Ändere im Schritt „Tribünen“ eine Tribüne oder im Schritt „Ausstattung“ Tafel, Banden oder Laufbahn.</div>}
            {(s.rows.length > 0 || !!s.build.ex) && <div className="spl-kv pln-list">
              {s.build.stages.length > 0 && p.mode === 'stages'
                ? s.build.stages.map((x) => <Fragment key={x.name}><span>{x.name}</span><b>{x.months} Mon.</b></Fragment>)
                : <><span>Blöcke im Umbau</span><b>{s.rows.length}</b></>}
              {s.build.ex && <><span>Ausstattung</span><b>{fmtDM(nominalCost(s.build.ex.costBase, year))}</b></>}
            </div>}
          </section>}
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Plätze je Kategorie<InfoTip k="platzarten" /></span></div>
            <table className="spl-cats">
              <thead><tr><th>Kategorie</th><th>vorher</th><th>nachher</th><th>±</th><th>Ø Spiel<InfoTip title="Zuschauer bei einem Durchschnittsspiel" text={est} /></th></tr></thead>
              <tbody>
                {cats.map((c) => {
                  const a = s.capsBefore[c.key] ?? 0, b = s.capsAfter[c.key] ?? 0;
                  const cap = s.gameCaps[c.key] ?? 0, sold = s.avgSold[c.key] ?? 0;
                  return <tr key={c.key}><td>{c.name}</td><td>{c.key === 'gast' ? '–' : n0(a)}</td><td>{c.key === 'gast' ? '–' : n0(b)}</td><td className={cls(b - a)}>{b === a ? '' : sign(b - a)}</td>
                    <td className={`spl-est ${cap > 0 && sold >= cap - 1 ? 'full' : ''}`}>{n0(sold)}{c.key === 'loge' ? '' : cap > 0 ? <small> / {n0(cap)}</small> : null}</td></tr>;
                })}
                <tr className="spl-sum"><td>Plätze gesamt</td><td>{n0(s.capBefore)}</td><td>{n0(s.capAfter)}</td><td className={cls(s.capAfter - s.capBefore)}>{s.capAfter === s.capBefore ? '' : sign(s.capAfter - s.capBefore)}</td><td className="spl-est">{n0(s.avgVisitors)}</td></tr>
              </tbody>
            </table>
            <div className="spl-estline">Topspiel {topP >= 0 ? '+' : ''}{topP} % · schwacher Gegner {lowP} %</div>
          </section>
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Wirkung</span></div>
            <div className="spl-kv">
              <span>Zuschauer Ø Spiel</span><b>{n0(s.before.visitors)} → {n0(s.after.visitors)}</b>
              <span>Eintritt je Spiel</span><b>{fmtDM(s.before.rev)} → {fmtDM(s.after.rev)}</b>
              {s.insideBefore != null && s.insideAfter != null && <><span>Stadion-Komfort<InfoTip k="stadionKomfortInnen" /></span><b className={cls(Math.round(s.insideAfter) - Math.round(s.insideBefore))}>{Math.round(s.insideBefore)} → {Math.round(s.insideAfter)}{s.insideMax != null && <small> / 100</small>}</b></>}
              {!isNew && <><span>Fanstimmung</span><b className={cls(s.mood)}>{s.mood ? `${s.mood > 0 ? '+' : ''}${s.mood.toLocaleString('de-DE')}` : '±0'}</b></>}
              <span>Plätze während des Baus</span><b>{any ? n0(s.capWhile) : '–'}</b>
            </div>
            {isNew && s.notes.map((t) => <div key={t} className="bc-note">{t}</div>)}
          </section>
          <section className="bc-sec">
            <div className="bc-sec-h"><span>Prüfung</span></div>
            <div className="spl-checks">
              {s.checks.filter((c) => c.relevant).map((c) => (
                <div key={c.key} className={`spl-check ${!any ? 'idle' : c.ok ? 'ok' : 'bad'}`} data-check={c.key}>
                  <Icon name={c.ok || !any ? 'check' : 'close'} size={14} />
                  <span><b>{c.label}</b><small>{any ? c.text : '–'}</small>
                    {c.key === 'budget' && any && <PlanBudgetFix g={g} cost={s.cost} what={isNew ? 'den Stadionneubau' : 'den Stadionumbau'} onChange={onChange} />}</span>
                </div>
              ))}
            </div>
          </section>
        </>}
      </div>

      <footer className="bc-foot">
        <div className="bc-cost bc-cost4">
          <div><span>Kosten</span><b>{any ? fmtDM(s.cost) : '–'}</b></div>
          <div><span>Plätze</span><b>{n0(s.capAfter)}{any && s.capAfter !== s.capBefore && <small className={cls(s.capAfter - s.capBefore)}> {sign(s.capAfter - s.capBefore)}</small>}</b></div>
          <div><span>Bauzeit</span><b>{any ? `${s.months} Mon.` : '–'}</b></div>
          <div><span>Fertig</span><b>{any ? fmtMonth(s.finish) : '–'}</b></div>
        </div>
        {last && <div className={`bc-fin ${isNew ? 'rb-fin' : ''}`} role="radiogroup" aria-label="Finanzierung">
          <button className={f === 'cash' ? 'on' : ''} disabled={!canCash || !any} onClick={() => pick('cash')}><b>Bar</b><small>{!any || canCash ? 'aus dem Kontostand' : 'Konto reicht nicht'}</small></button>
          {((isNew ? [10, 20, 30] : [10, 20]) as (10 | 20 | 30)[]).map((y) => (
            <button key={y} className={f === y ? 'on' : ''} disabled={!any} onClick={() => pick(y)}><b>Kredit {y} J.</b><small>{any ? `${fmtDM(s.monthly(y))}/Mon.` : '–'}</small></button>
          ))}
        </div>}
        <div className="bc-go pln-go">
          {p.at > 0 ? <button className="b3 pln-back" onClick={() => go(p.back)}>Zurück</button> : <button className="bc-reset" disabled={!any && !isNew} onClick={() => go(p.discard)}>Entwurf verwerfen</button>}
          {!last && <button className="b3 b3-primary pln-next" onClick={() => go(p.next)}>Weiter: {p.steps[p.at + 1].name}</button>}
          {last && <button className={`b3 b3-primary bc-build ${confirm ? 'on' : ''}`} disabled={!!s.blocker} onClick={build}>{confirm ? (isNew ? 'Ja, Neubau beauftragen' : 'Ja, jetzt bauen') : isNew ? 'Neubau beauftragen' : 'Bauen'}</button>}
        </div>
        <div className={`bc-fine ${msg || (any && (s.errors.length || (s.blocker && last))) ? 'neg' : ''}`}>{msg ?? (!any ? 'Noch ist nichts geplant.' : s.errors.length ? s.errors[0] : s.blocker && last
          ? `Bauen nicht möglich – siehe Prüfung: ${s.checks.find((c) => c.relevant && !c.ok)?.label ?? 'Genehmigung'}.`
          : `Zins derzeit ${(s.rate * 100).toFixed(1).replace('.', decSep())} % p. a. · Zuschauer geschätzt`)}</div>
      </footer>
    </div>
  );
}
