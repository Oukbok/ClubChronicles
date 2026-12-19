// =============================================================================
// VERHANDLUNGSTISCH — Sponsor-Ereignis (Wunsch Pascal 19.12.2026: „die Verhandlungen sollen
// normal aussehen, nicht solch ein Popup, sondern wie bei Spielern – und wir brauchen mehr
// Möglichkeiten als nur eine Meisterprämie“; Mockups 05–07).
//   • Vorzeitige Verlängerung: der bisherige Partner allein am Tisch.
//   • Abwerbeangebot: bisheriger Partner und Herausforderer zugleich. Vor der ersten Runde
//     wählbar (Wunsch Pascal 19.12.2026): mit beiden zugleich (eine Forderung an beide, wer
//     überboten wird, legt nach – aber unterschiedliche Vorlieben kosten Geduld) oder
//     getrennte Angebote (je Firma eigene Forderung und Runden, die Firma oben im Blick).
// Alle Vertragspunkte wie am Sponsortisch: Jahresbetrag, Laufzeit, alle Prämien, Klauseln
// streichen, Verlängerungsoption, Gegenleistungen (über „Vertragspunkt hinzufügen“).
// Links die Firma(en) und das Kräfteverhältnis, Mitte Chance je Firma und die Punkte,
// rechts Geduld je Firma, Gespräch und was der Vertrag bringt.
// Logik: game/sponsorDuel.ts. Geöffnet über „Verhandeln“ im Ereignisfenster.
// =============================================================================
import { useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { COUNTRY_BY_ID, SLOT_BY_ID } from '../../data/sponsorCatalog';
import { CalendarEngine } from '../../engine/calendar';
import { economyScale, yearOf } from '../../engine/economy';
import { BONUS_KEYS, clauseWeight, extraOpen, extraPremium, SPONSOR_EXTRAS, SPONSOR_MAX_ROUNDS, type SponsorTerms, sponsorTotal, termsClauses } from '../../engine/sponsorNegotiation';
import { clauseFixed, clauseLabel } from '../../engine/sponsorship';
import { acceptDuel, type DuelDemand, type DuelFirm, type DuelMode, duelMode, duelModeOpen, duelStart, duelStartFor, duelView, firmRounds, sendDuelDemand, setDuelMode, termsFor } from '../../game/sponsorDuel';
import { dealOf, sponsorEventById } from '../../game/sponsorEvents';
import { moodOf, moodWord as partnerMood } from '../../game/sponsorMood';
import { industryName } from '../../game/sponsorTalk';
import { personOf } from '../../game/person';
import type { Game } from '../../game/state';
import type { SponsorClause } from '../../types/sponsor';
import { fmtDM, nominalPerUnit } from '../../ui/format';
import Seg from '../../ui/Seg';
import { SponsorLogo } from '../../views/finance/sponsor/SponsorLogo';
import { NegCard, NegFrame } from './NegFrame';
import { Amount, Balance, type LeverItem, Row, TalkLog } from './NegParts';
import { Outcome, type OutcomeData } from './Outcome';
import { DuelChance, DuelMood, DuelOverview, shortName } from './SponsorDuelParts';
import { BONUS_DEFAULT, BONUS_DESC, BONUS_HINT, BONUS_LABEL, CLAUSE_HINT, clauseShort, EXTRA_DESC, EXTRA_LABEL } from './SponsorTalk';
import { type TermRow, TermsTable } from './TermsTable';

const pctText = (v: number) => `${Math.round(v * 100)} %`;
const yearsWord = (y: number) => `${y} ${y === 1 ? 'Jahr' : 'Jahre'}`;
const r500 = (x: number) => Math.max(500, Math.round(x / 500) * 500);
const uniq = <T,>(xs: T[]) => [...new Set(xs)];

export function SponsorDuelTalk({ g, id, onClose, onChange }: { g: Game; id: string; onClose: () => void; onChange: () => void }) {
  const [tick, setTick] = useState(0);
  const e = sponsorEventById(g, id);
  const s = e?.duel;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const views = useMemo(() => duelView(g, id), [g, id, tick, s]);
  // Forderungen: eine gemeinsame (mit beiden zugleich) und je Firma eine (getrennte Angebote).
  const [dems, setDems] = useState<Partial<Record<'joint' | DuelFirm['side'], DuelDemand>>>(() => {
    if (!s) return {};
    const r: Partial<Record<'joint' | DuelFirm['side'], DuelDemand>> = { joint: duelStart(s) };
    for (const f of s.firms) r[f.side] = duelStartFor(f);
    return r;
  });
  const [notice, setNotice] = useState<string | null>(null);
  // Abwerbeangebot: welche Firma der Tisch gerade zeigt (Wunsch Pascal 19.12.2026: oben beide, umschalten, aktive hervorgehoben).
  const [pick, setPick] = useState<DuelFirm['side']>(() => s?.firms.find((f) => !f.out)?.side ?? 'old');
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const unit = economyScale(year);
  const money = (x: number) => fmtDM(Math.round(x * unit));
  const club = g.clubs[g.managedClubId];
  const deal = e ? dealOf(g, e) : undefined;
  // Laufender Vertrag beim Öffnen (nach dem Abschluss ist der Vertrag schon neu).
  const prev = e?.duel?.prev ?? (deal ? { value: deal.annualValue, yearsLeft: deal.yearsLeft, bonuses: deal.bonuses } : null);

  const sep = !!s && s.firms.length > 1 && duelMode(s) === 'separate';
  const pickedSide = s?.firms.find((f) => f.side === pick)?.side ?? 'old';
  const demKey: 'joint' | DuelFirm['side'] = sep ? pickedSide : 'joint';
  const dem = dems[demKey] ?? dems.joint;
  const demOf = (f: DuelFirm): DuelDemand => (sep ? dems[f.side] : undefined) ?? dems.joint!;

  if (!e || !s || !dem) {
    return (
      <NegFrame kind="sponsor" context="Diese Verhandlung liegt nicht mehr vor" onClose={onClose}
        foot={<><div className="vt-notice" /><div className="vt-actions"><button type="button" className="b3 b3-l b3-primary vt-send" onClick={onClose}>Schließen</button></div></>}>
        <div className="vt-blank">Diese Verhandlung liegt nicht mehr vor.</div>
      </NegFrame>
    );
  }
  const poach = e.kind === 'poach';
  const firms = s.firms;
  const live = firms.filter((f) => !f.out);
  const open = s.status === 'open' && e.status === 'open';
  const ended = s.status === 'agreed' ? 'agreed' : s.status === 'failed' || !open ? 'failed' : null;
  const slotDef = SLOT_BY_ID[e.slot];
  const two = firms.length > 1;
  const head = (f: DuelFirm) => `${shortName(f.partner)} bietet`;
  const sel = firms.find((f) => f.side === pick) ?? firms[0];
  const set = (x: Partial<DuelDemand>) => setDems({ ...dems, [demKey]: { ...dem, ...x } });
  const mode: DuelMode = duelMode(s);
  const modeOpen = duelModeOpen(s);
  const changeMode = (m: DuelMode) => { if (setDuelMode(g, id, m)) { setNotice(null); bump(); } };
  const roundNow = two ? firmRounds(s, sel) : s.round;
  const bump = () => { setTick((t) => t + 1); onChange(); };

  const send = () => {
    if (!open) return;
    const r = sendDuelDemand(g, id, dem, sep ? sel.side : undefined);
    if (r.done) setNotice(null);
    else if (r.text) setNotice(r.text);
    else {
      const yes = firms.filter((f) => f.agreed && !f.out);
      setNotice(yes.length > 1 ? 'Beide würden so unterschreiben – nimm ein Angebot an oder fordere mehr.'
        : yes.length ? `${shortName(yes[0].partner)} würde so unterschreiben – nimm das Angebot an oder fordere mehr.`
          : sep ? `Keine Zusage – ${shortName(sel.partner)}s Gegenvorschlag steht in der Spalte „bietet“.`
            : two ? 'Keine Zusage – die Gegenvorschläge stehen oben in der Übersicht.' : 'Keine Zusage – der Gegenvorschlag steht in der Spalte „bietet“.');
    }
    bump();
  };
  const accept = (side: DuelFirm['side']) => { const r = acceptDuel(g, id, side); setNotice(r.done ? null : r.text); bump(); };

  // ----- Zeilen: eine Forderung, je Firma eine Spalte „bietet“ -----
  const rows: TermRow[] = [];
  // Bei zwei Firmen zeigt die Tabelle das Angebot der gewählten Firma; die Forderung geht trotzdem an beide.
  const [fa, fb] = two ? [sel, undefined] : firms;
  const cmp = two ? [sel].filter((f) => !f.out) : live;
  const cell = (f: DuelFirm | undefined, show: (t: SponsorTerms, f: DuelFirm) => string) => (!f ? undefined : f.out ? 'ausgestiegen' : show(f.ask, f));
  const metAll = (ok: (t: SponsorTerms, f: DuelFirm) => boolean) => cmp.every((f) => ok(f.ask, f));
  const statusOf = (ok: (t: SponsorTerms, f: DuelFirm) => boolean): TermRow['status'] => (metAll(ok) ? 'met' : 'open');
  const titleOf = (st: TermRow['status']) => (st === 'met' ? 'Sein Angebot deckt deine Forderung in diesem Punkt' : 'Hier forderst du mehr, als angeboten wird');
  const pointRow = (key: string, ok: (t: SponsorTerms, f: DuelFirm) => boolean, weight: number) => {
    const st = statusOf(ok);
    return { key, status: st, statusTitle: titleOf(st), weight, known: true };
  };
  const maxBase = Math.max(...firms.map((f) => f.base.value));
  const minBase = Math.min(...firms.map((f) => f.base.value));
  const lo = r500(minBase * 0.7), hi = r500(maxBase * 1.8);
  if (open) {
    rows.push({
      ...pointRow('value', (t) => dem.value <= t.value, 3), label: 'Jahresbetrag',
      ask: cell(fa, (t) => money(t.value)), onAdopt: fa && !fa.out ? () => set({ value: fa.ask.value }) : undefined,
      ask2: cell(fb, (t) => money(t.value)), onAdopt2: fb && !fb.out ? () => set({ value: fb.ask.value }) : undefined,
      control: <Amount label="Jahresbetrag" value={dem.value} min={lo} max={hi} step={r500(maxBase / 100)} perUnit={unit * nominalPerUnit()} onChange={(x) => set({ value: x })}
        text={money(dem.value)} miss={!metAll((t) => dem.value <= t.value)} />,
      hint: <><b>Jahresbetrag</b> – was die Firma pro Saison zahlt, in Monatsraten. {deal && prev ? <>Heute zahlt {shortName(deal.partner)} {money(prev.value)} pro Jahr.</> : null}{two && !sep ? ' Wer überboten wird, legt nach – bis zu seiner Grenze.' : ''}</>,
    });
    const yMin = Math.min(...firms.map((f) => f.base.range[0])), yMax = Math.max(...firms.map((f) => f.base.range[1]));
    const yOpts = Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i);
    rows.push({
      ...pointRow('years', (t) => t.years === dem.years, 1), label: 'Laufzeit',
      ask: cell(fa, (t) => yearsWord(t.years)), onAdopt: fa && !fa.out ? () => set({ years: fa.ask.years }) : undefined,
      ask2: cell(fb, (t) => yearsWord(t.years)), onAdopt2: fb && !fb.out ? () => set({ years: fb.ask.years }) : undefined,
      control: <Seg<number> size="s" value={dem.years} onChange={(y) => set({ years: y })} options={yOpts.map((y) => ({ v: y, label: `${y} J.` }))} aria-label="Laufzeit" />,
      hint: <><b>Laufzeit</b> – {yMin}–{yMax} Jahre{poach ? ' ab sofort' : ' ab der nächsten Saison'}. Eine längere Bindung ist der Firma etwas wert, dafür steht der Betrag lange fest.</>,
    });
    for (const k of BONUS_KEYS) {
      const inBase = firms.some((f) => (f.base.bonuses[k] ?? 0) > 0);
      const bv = Math.max(0, ...firms.map((f) => f.base.bonuses[k] ?? 0)) || r500(maxBase * BONUS_DEFAULT[k]);
      const show = (t: SponsorTerms) => (t.bonuses[k] ? money(t.bonuses[k]!) : 'keine');
      rows.push({
        optional: inBase ? undefined : {
          group: 'Prämien', desc: BONUS_DESC[k], asked: live.some((f) => (f.ask.bonuses[k] ?? 0) > 0), used: (dem.bonuses[k] ?? 0) > 0,
          onRemove: () => set({ bonuses: { ...dem.bonuses, [k]: undefined } }), onAdd: () => set({ bonuses: { ...dem.bonuses, [k]: bv } }),
        },
        ...pointRow(k, (t) => (dem.bonuses[k] ?? 0) <= (t.bonuses[k] ?? 0), 1), label: BONUS_LABEL[k],
        ask: cell(fa, show), onAdopt: fa && !fa.out ? () => set({ bonuses: { ...dem.bonuses, [k]: fa.ask.bonuses[k] } }) : undefined,
        ask2: cell(fb, show), onAdopt2: fb && !fb.out ? () => set({ bonuses: { ...dem.bonuses, [k]: fb.ask.bonuses[k] } }) : undefined,
        control: <Amount label={BONUS_LABEL[k]} value={dem.bonuses[k] ?? 0} min={0} max={r500(bv * 3)} step={r500(bv / 10)} perUnit={unit * nominalPerUnit()}
          onChange={(x) => set({ bonuses: { ...dem.bonuses, [k]: x || undefined } })} text={dem.bonuses[k] ? money(dem.bonuses[k]!) : 'keine'}
          miss={!metAll((t) => (dem.bonuses[k] ?? 0) <= (t.bonuses[k] ?? 0))} />,
        hint: <><b>{BONUS_LABEL[k]}</b> – {BONUS_HINT[k]} Die Firma rechnet sie nach deiner Erfolgsaussicht ein (Chance etwa {pctText(views[0]?.ctx.p[k] ?? 0)} je Saison).</>,
      });
    }
    // Klauseln: je Art eine Zeile (beide Firmen können dieselbe Art verlangen).
    const kinds = uniq(firms.flatMap((f) => f.base.clauses.map((c) => c.kind)));
    for (const kind of kinds) {
      const sample = firms.flatMap((f) => f.base.clauses).find((c) => c.kind === kind)!;
      const fixed = firms.every((f) => f.base.clauses.every((c) => c.kind !== kind || clauseFixed(c)));
      const has = (f: DuelFirm) => f.base.clauses.findIndex((c) => c.kind === kind);
      const theirDrop = (t: SponsorTerms, f: DuelFirm) => { const i = has(f); return i >= 0 && t.drop.includes(i); };
      const show = (t: SponsorTerms, f: DuelFirm) => (has(f) < 0 ? 'keine' : clauseFixed(f.base.clauses[has(f)]) ? 'nicht verhandelbar' : theirDrop(t, f) ? 'gestrichen' : 'verlangt');
      const mine = dem.dropKinds.includes(kind);
      const toggle = (x: boolean) => set({ dropKinds: x ? uniq([...dem.dropKinds, kind]) : dem.dropKinds.filter((y) => y !== kind) });
      const adopt = (f: DuelFirm | undefined) => (f && !f.out && !fixed && has(f) >= 0 ? () => toggle(theirDrop(f.ask, f)) : undefined);
      rows.push({
        key: `k-${kind}`, label: clauseShort(sample), weight: clauseWeight(sample), known: true,
        ask: cell(fa, show), onAdopt: adopt(fa), ask2: cell(fb, show), onAdopt2: adopt(fb),
        control: fixed ? <span className="vt-ctl-note">bleibt im Vertrag</span>
          : <Seg<number> size="s" value={mine ? 1 : 0} onChange={(x) => toggle(x === 1)} options={[{ v: 0, label: 'bleibt' }, { v: 1, label: 'streichen' }]} aria-label={clauseLabel(sample)} />,
        status: fixed ? 'their' : !mine || cmp.every((f) => has(f) < 0 || theirDrop(f.ask, f)) ? 'met' : 'open',
        statusTitle: fixed ? 'Kern des Vertrags – die Firma streicht ihn nie' : undefined,
        hint: <><b>{clauseLabel(sample)}</b> – {CLAUSE_HINT[kind]}</>,
      });
    }
    if (firms.some((f) => f.base.optionOk)) {
      const show = (t: SponsorTerms, f: DuelFirm) => (!f.base.optionOk ? 'nicht möglich' : t.option ? '2 J. (+10 %)' : 'keine');
      rows.push({
        optional: firms.some((f) => f.base.option) ? undefined : {
          group: 'Optionen', desc: 'Du darfst im letzten Jahr um zwei Jahre verlängern', asked: live.some((f) => f.ask.option), used: dem.option,
          onRemove: () => set({ option: false }), onAdd: () => set({ option: true }),
        },
        ...pointRow('option', (t, f) => !dem.option || t.option || !f.base.optionOk, 1), label: 'Verlängerungsoption',
        ask: cell(fa, show), onAdopt: fa && !fa.out ? () => set({ option: fa.ask.option }) : undefined,
        ask2: cell(fb, show), onAdopt2: fb && !fb.out ? () => set({ option: fb.ask.option }) : undefined,
        control: <Seg<number> size="s" value={dem.option ? 1 : 0} onChange={(x) => set({ option: x === 1 })} options={[{ v: 0, label: 'keine' }, { v: 1, label: '2 J. (+10 %)' }]} aria-label="Verlängerungsoption" />,
        hint: <><b>Verlängerungsoption</b> – Im letzten Vertragsjahr kannst allein du um zwei Jahre verlängern, mit 10 % Aufschlag. Sie nützt dir; die Firma lässt sie sich etwas kosten.</>,
      });
    }
    for (const k of SPONSOR_EXTRAS) {
      if (!firms.some((f) => extraOpen(f.base, k))) continue;
      const on = !!dem.add?.includes(k);
      const toggle = (x: boolean) => set({ add: x ? uniq([...(dem.add ?? []), k]) : (dem.add ?? []).filter((y) => y !== k) });
      const show = (t: SponsorTerms, f: DuelFirm) => (!extraOpen(f.base, k) ? 'schon im Vertrag' : t.add?.includes(k) ? 'einverstanden' : '–');
      rows.push({
        key: `x-${k}`, label: EXTRA_LABEL[k], ask: cell(fa, show), ask2: cell(fb, show), status: on ? 'met' : 'na', weight: clauseWeight({ kind: k } as SponsorClause), known: true,
        optional: { group: 'Gegenleistungen', desc: EXTRA_DESC[k], asked: false, used: on, onRemove: () => toggle(false), onAdd: () => toggle(true) },
        control: <><Seg<number> size="s" value={on ? 1 : 0} onChange={(x) => toggle(x === 1)} options={[{ v: 0, label: 'nicht anbieten' }, { v: 1, label: 'anbieten' }]} aria-label={EXTRA_LABEL[k]} />
          <span className="vt-ctl-note">etwa {money(extraPremium(k) * maxBase)} pro Jahr wert</span></>,
        hint: <><b>{EXTRA_LABEL[k]}</b> – {CLAUSE_HINT[k]} Bietest du sie von dir aus an, ist sie der Firma etwa {money(extraPremium(k) * maxBase)} pro Jahr wert – so viel mehr kannst du fordern.</>,
      });
    }
  }

  // ----- Abschluss -----
  let outcome: OutcomeData | null = null;
  if (ended) {
    const win = s.deal ? firms.find((f) => f.side === s.deal!.side) : undefined;
    const termRows = (t: SponsorTerms, f: DuelFirm) => [
      { k: 'Jahresbetrag', v: money(t.value) }, { k: 'Laufzeit', v: yearsWord(t.years) },
      ...BONUS_KEYS.filter((k) => t.bonuses[k]).map((k) => ({ k: BONUS_LABEL[k], v: money(t.bonuses[k]!) })),
      { k: 'Klauseln', v: termsClauses(t, f.base).map(clauseLabel).join(' · ') || 'keine' },
    ];
    const recap = [{ k: 'Runden', v: String(s.round) }, ...(prev ? [{ k: 'Bisher pro Jahr', v: money(prev.value) }] : [])];
    outcome = s.status === 'agreed' && win && s.deal ? {
      ok: true, stamp: poach ? (win.side === 'new' ? 'Gewechselt' : 'Gehalten') : 'Verlängert', date: CalendarEngine.formatDate(today),
      parties: [personOf(g).manager?.name ?? 'Manager', win.partner],
      title: poach ? (win.side === 'new' ? `${win.partner} übernimmt die Fläche` : `${win.partner} bleibt Partner`) : `${win.partner} verlängert vorzeitig`,
      text: s.endNote ?? '', terms: termRows(s.deal.terms, win),
      recap: [{ k: 'Runden', v: String(s.round) }, { k: 'Erstes Angebot', v: money(win.base.value) }, { k: 'Abschluss', v: money(s.deal.terms.value) },
        { k: 'Mehr als das Erstangebot', v: `${s.deal.terms.value >= win.base.value ? '+' : '−'}${pctText(Math.abs(s.deal.terms.value / win.base.value - 1))}` }],
      next: [poach || win.side === 'new' ? 'Die neuen Bedingungen gelten ab sofort (Finanzen › Sponsoring).' : 'Die neuen Bedingungen gelten ab der nächsten Saison.',
        ...(s.deal.terms.option ? ['Die Verlängerungsoption ziehst du im letzten Vertragsjahr auf der Karteikarte.'] : [])],
    } : {
      ok: false, stamp: e.status === 'gone' ? 'Verfallen' : 'Gescheitert', date: CalendarEngine.formatDate(today),
      title: poach ? 'Kein neuer Vertrag' : `Keine Verlängerung mit ${e.partner}`, text: s.endNote ?? e.outcome ?? 'Die Gespräche sind beendet.',
      termsTitle: 'Bestehender Vertrag', terms: prev ? [{ k: 'Jahresbetrag', v: money(prev.value) }, { k: 'Restlaufzeit', v: yearsWord(prev.yearsLeft) }] : [],
      recap, next: ['Der bisherige Vertrag läuft unverändert weiter.'],
    };
  }

  const f0 = live[0] ?? firms[0];
  const tot = sponsorTotal(termsFor(f0, dem), views.find((v) => v.f === f0)?.ctx ?? views[0].ctx);
  const best = live.length ? live.reduce((a, f) => (f.ask.value > a.ask.value ? f : a)) : null;
  const mood = deal ? moodOf(g, club, deal).mood : 50;
  const levers: LeverItem[] = [];
  if (poach) {
    levers.push({ text: 'Zwei Firmen wollen die Fläche', side: 1, w: 3 });
    if (prev && e.offer) levers.push({ text: `Herausforderer bietet ${pctText(Math.max(0, e.offer.annualValue / Math.max(1, prev.value) - 1))} mehr`, side: 1, w: 2 });
    levers.push(mood >= 60 ? { text: 'Bisheriger Partner ist zufrieden', side: 1, w: 1 } : { text: 'Bisheriger Partner ist unzufrieden', side: -1, w: 1 });
  } else {
    levers.push(mood >= 70 ? { text: 'Der Partner will unbedingt verlängern', side: 1, w: 2 } : { text: 'Der Partner ist nur mäßig begeistert', side: -1, w: 1 });
    if (prev) levers.push({ text: `Vertrag läuft noch ${yearsWord(prev.yearsLeft)} – kein Zeitdruck`, side: -1, w: 1 });
  }
  if (CalendarEngine.addDays(today, 14) >= e.until) levers.push({ text: 'Das Angebot läuft bald aus', side: -1, w: 1 });
  const names: Record<string, string> = { du: 'Du', sponsor: shortName(e.partner) };
  for (const f of firms) names[f.side] = shortName(f.partner);
  const firmsHere = two && !sep ? 'beiden Firmen' : 'der Firma';
  const sendTo = sep ? shortName(sel.partner) : two ? 'beide' : shortName(e.partner);

  return (
    <NegFrame kind="sponsor" info="sponsorVerhandlung" onClose={onClose}
      context={<>{poach ? 'Abwerbeangebot' : 'Vorzeitige Verlängerung'} · {poach ? `${shortName(firms[0].partner)} gegen ${shortName(firms[1]?.partner ?? '')}` : e.partner} · {slotDef?.name ?? ''}</>}
      steps={[{ label: 'Verhandlung', state: ended === 'agreed' ? 'done' : ended ? 'fail' : 'now' }, { label: 'Abschluss', state: ended === 'agreed' ? 'done' : 'todo' }]}
      foot={<>
        <div className="vt-notice" aria-live="polite">{ended ? '' : notice ?? `Stelle deine Forderung ein – sie geht an ${sendTo}. Ein Klick auf ein Angebot übernimmt es für diesen Punkt.`}</div>
        <div className="vt-actions">
          {open && <button type="button" className="b3 b3-l vt-cancel" onClick={onClose}>Später entscheiden</button>}
          {open && firms.map((f) => (
            <button key={f.side} type="button" className="b3 b3-l" disabled={f.out} onClick={() => accept(f.side)}>{two ? `${shortName(f.partner)} annehmen` : 'Angebot annehmen'}</button>
          ))}
          {open ? <button type="button" className="b3 b3-l b3-primary vt-send" onClick={send}><Icon name="contracts" size={22} /><span>{sep ? `Forderung an ${shortName(sel.partner)}` : live.length > 1 ? 'Forderung an beide' : 'Forderung stellen'}</span></button>
            : <button type="button" className="b3 b3-l b3-primary vt-send" onClick={onClose}><span>{ended ? 'Fertig' : 'Schließen'}</span></button>}
        </div>
      </>}>
      <aside className="vt-left">
        <NegCard title={two ? 'Die beiden Firmen' : 'Der Partner'} className={`vt-who${two ? ' vt-who-duel' : ''}`}>
          {firms.map((f) => (
            <div key={f.side} className={`vt-who-head sponsor${f.out ? ' out' : ''}`}>
              <SponsorLogo name={f.partner} industry={f.industry} year={year} className="vt-sp-logo" />
              <div className="vt-who-r">
                <div className="vt-who-name">{f.partner}</div>
                <div className="vt-who-sub"><span>{industryName(f.industry)} · {COUNTRY_BY_ID[f.country]?.name ?? f.country}</span></div>
                <div className="vt-who-sub"><span>{f.side === 'old' ? 'Bisheriger Partner' : 'Herausforderer'}</span></div>
              </div>
            </div>
          ))}
          <Row k="Fläche">{slotDef?.name ?? e.slot}</Row>
          {prev && <Row k="Laufender Vertrag">{`${money(prev.value)} pro Jahr`}</Row>}
          {prev && <Row k="Restlaufzeit">{yearsWord(prev.yearsLeft)}</Row>}
          {deal && <Row k="Stimmung bisheriger Partner">{partnerMood(mood)}</Row>}
          <Row k="Angebot gültig bis">{CalendarEngine.formatDate(e.until)}</Row>
          <h4 className="vt-h">Kräfteverhältnis</h4>
          <Balance levers={levers} me="Du" them={two ? 'Firmen' : shortName(e.partner)} max={5} />
          {two && <>
            <h4 className="vt-h">Verhandlungsart</h4>
            <Seg<DuelMode> size="m" fill value={mode} onChange={changeMode} aria-label="Verhandlungsart"
              options={[{ v: 'joint', label: 'Mit beiden zugleich', disabled: !modeOpen && mode !== 'joint' }, { v: 'separate', label: 'Getrennte Angebote', disabled: !modeOpen && mode !== 'separate' }]} />
            <p className="vt-mode-note">{mode === 'joint'
              ? 'Eine Forderung an beide: Sie überbieten sich eher. Aber jede Firma hat eigene Vorlieben – passt die Forderung nicht dazu, schwindet ihre Geduld schneller.'
              : 'Jede Firma bekommt ihre eigene Forderung und hat eigene Runden. Niemand legt von selbst nach, dafür nimmst du auf jede Rücksicht.'}
              {modeOpen ? ' Wählbar bis zur ersten Forderung.' : ''}</p>
          </>}
        </NegCard>
      </aside>
      <div className="vt-mid">
        {outcome ? <Outcome o={outcome} /> : (
          <>
            <NegCard title={two ? 'Die Angebote – Klick zeigt die Firma im Tisch' : 'Chance auf Zusage'} info="v2_position" className={`vt-poscard vt-duelcard${two ? ' two' : ''}`} right={sep ? `${shortName(sel.partner)}: Runde ${roundNow} von ${SPONSOR_MAX_ROUNDS}` : `Runde ${s.round} von ${SPONSOR_MAX_ROUNDS}`}>
              {two ? <DuelOverview views={views} demOf={demOf} money={money} lo={lo} hi={hi} active={sel.side} onPick={setPick}
                logo={(f) => <SponsorLogo name={f.partner} industry={f.industry} year={year} className="vt-duelov-logo" />} />
                : <DuelChance views={views} dem={dem} money={money} lo={lo} hi={hi} ended={!!ended} />}
            </NegCard>
            <NegCard title="Vertragspunkte" className="vt-tablecard">
              <TermsTable rows={rows} askHead={fa ? head(fa) : 'bietet'} ask2Head={fb ? head(fb) : undefined} mineHead="Deine Forderung"
                defaultHint={<><b>{sep ? `Deine Forderung an ${shortName(sel.partner)}` : `Eine Forderung an ${firmsHere}`}</b> – Jede Firma rechnet alles in Kosten pro Jahr: Eine gestrichene Klausel oder höhere Prämien kosten sie so viel wie ein höherer Betrag.{two && !sep ? ' Wer überboten wird, legt nach, solange es seine Grenze erlaubt.' : sep ? ' Oben wählst du, mit welcher Firma du gerade sprichst.' : ''}</>} />
            </NegCard>
          </>
        )}
      </div>
      <div className="vt-side">
        <NegCard title="Stimmung" className="vt-moodcard">
          <DuelMood views={views} round={roundNow} maxRounds={SPONSOR_MAX_ROUNDS} />
        </NegCard>
        <NegCard title="Gespräch" className="vt-logcard">
          <TalkLog lines={s.log.map((l) => ({ who: l.who, text: l.text }))} names={names} />
        </NegCard>
        <NegCard title="Was der Vertrag bringt" className="vt-impact">
          {prev ? (() => {
            const ctx0 = views.find((v) => v.f === f0)?.ctx ?? views[0].ctx;
            const prevBonus = sponsorTotal({ value: prev.value, years: 1, bonuses: prev.bonuses ?? {}, drop: [], option: false }, ctx0).bonus;
            const pct = (a: number, b: number) => (b <= 0 ? (a > 0 ? 'neu' : '±0 %') : `${a >= b ? '+' : '−'}${pctText(Math.abs(a / b - 1))}`);
            const tone = (a: number, b: number) => (a > b ? ' pos' : a < b ? ' neg' : '');
            const line = (k: string, a: number, b: number, fmt: (x: number) => string, diff: string) => (
              <div className="vt-cmp-row" key={k}><span>{k}</span><span>{fmt(b)}</span><b>{fmt(a)}</b><em className={tone(a, b)}>{diff}</em></div>
            );
            return (
              <div className="vt-cmp">
                <div className="vt-cmp-row head"><span /><span>Bisher</span><span>Forderung</span><span>+/−</span></div>
                {line('Grundsumme', dem.value, prev.value, money, pct(dem.value, prev.value))}
                {line('Prämien', tot.bonus, prevBonus, (x) => (x > 0 ? money(x) : 'keine'), pct(tot.bonus, prevBonus))}
                {line('Zusammen', dem.value + tot.bonus, prev.value + prevBonus, money, pct(dem.value + tot.bonus, prev.value + prevBonus))}
                {poach ? line('Laufzeit', dem.years, prev.yearsLeft, (x) => yearsWord(x), `${dem.years >= prev.yearsLeft ? '+' : '−'}${Math.abs(dem.years - prev.yearsLeft)} J.`)
                  : line('Restlaufzeit', prev.yearsLeft + dem.years, prev.yearsLeft, (x) => yearsWord(x), `+${dem.years} J.`)}
                <div className="vt-cmp-note">{poach ? 'Je Saison. Bisher = laufender Vertrag; Prämien nach deiner Erfolgsaussicht geschätzt.' : 'Je Saison, neue Beträge ab der nächsten Saison. Prämien nach deiner Erfolgsaussicht geschätzt.'}</div>
              </div>
            );
          })() : <Row k="Pro Jahr" strong>{money(dem.value)}</Row>}
          <Row k={`Gesamt über ${yearsWord(dem.years)}`}>{money((dem.value + tot.bonus) * dem.years)}</Row>
          {best && two && <Row k="Bestes Angebot">{`${money(best.ask.value)} · ${shortName(best.partner)}`}</Row>}
        </NegCard>
      </div>
    </NegFrame>
  );
}
