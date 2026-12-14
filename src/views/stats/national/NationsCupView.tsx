// =============================================================================
// WETTBEWERBE › WELTMEISTERSCHAFT / EUROPAMEISTERSCHAFT (Wunsch Pascal 12/2026).
// Links groß die gewählte Ausgabe (Gruppen + K.-o. über TournamentBox; Ausgaben vor
// dem Spielstart nur mit Endspiel), rechts oben Turnier-Steckbrief mit Torjägern,
// rechts unten Siegerliste bzw. Titel je Nation. Daten: game/national/tournamentArchive.ts.
// Name im Kopf folgt dem Datensatz (natTournamentName), das Menü sagt immer WM/EM aus.
// Wettbewerbe › Kontinentalturniere: dieselbe Seite je Turnier, Auswahl über das dritte
// Menü (Südamerika | Afrika | Asien | Nord-/Mittelamerika | Ozeanien | Kontinentalmeister).
// Wettbewerbe › Weitere Turniere: Olympia, U20-/U17-WM, U21-EM, Golf-/Südostasien-/Ostasienturnier, Goldpokal.
// =============================================================================
import { Fragment, useMemo, useState } from 'react';
import type { Game } from '../../../game/state';
import { NATION_BY_CODE, confOf, type TournamentKind } from '../../../data/nationalTeams';
import { CHAMP_LABEL, KIND_CONF, KIND_NAME, KIND_SHORT } from '../../../data/continentalCups';
import { SubTabsPage, useSubTab } from '../../../ui/SubTabs';
import { modeText, titleCounts, tournamentEditions, type Edition } from '../../../game/national/tournamentArchive';
import { natName } from '../../../game/national/nationalGame';
import { activeJob } from '../../../game/national/nationalJob';
import { homeNat } from '../../../game/registrationGame';
import { DashBox, DashPage, Empty, KV } from '../../../ui/DashPage';
import Select from '../../../ui/Select';
import Icon from '../../../components/Icon';
import { NatFlag, NatName } from '../../../components/competition/CountryFlag';
import { LinkedText } from '../../../ui/LinkedText';
import { TournamentBox } from '../NationalView';
import { QualificationBox, hasQualification } from './QualificationBox';
import { PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { tr } from '../../../i18n';

const fmtD = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const Flags = ({ hosts }: { hosts: string[] }) => <>{hosts.map((h) => <NatFlag key={h} nat={h} />)}</>;
const optLabel = (e: Edition) => `${e.year}${e.source === 'plan' ? ' (geplant)' : e.source === 'live' ? ' (läuft)' : ''}`;

export function NationsCupView({ g, kind }: { g: Game; kind: TournamentKind }) {
  const today = g.calendar.currentDate;
  const eds = useMemo(() => tournamentEditions(g, kind), [g, kind, today]); // eslint-disable-line react-hooks/exhaustive-deps
  // Vorauswahl: laufendes Turnier, dann das nächste mit laufender Qualifikation, sonst das letzte mit Ergebnis.
  const def = eds.find((e) => e.source === 'live') ?? eds.find((e) => e.source === 'plan' && hasQualification(g, kind, e.year)) ?? eds.find((e) => e.source !== 'plan') ?? eds[0];
  const [sel, setSel] = useState<number | null>(null);
  const e = eds.find((x) => x.year === sel) ?? def;
  const idx = e ? eds.indexOf(e) : -1;
  const home = homeNat(g);
  const job = activeJob(g);
  const [list, setList] = useState<'tore' | 'sieger' | 'titel'>('tore');
  // Endrunde oder Qualifikation/Ligaphase (falls im Spielstand vorhanden).
  const [view, setView] = useState<'end' | 'qual'>('end');
  const hasQ = !!e && hasQualification(g, kind, e.year);
  const showQ = hasQ && (view === 'qual' || !e?.t);
  const qName = kind === 'NL' || kind === 'NN' ? 'Ligaphase' : 'Qualifikation';
  const titles = useMemo(() => titleCounts(eds), [eds]);
  const label = KIND_NAME[kind];

  const header = (
    <span className="cmp-select">
      {hasQ && e?.t && <span className="ncx-view">{([['end', 'Endrunde'], ['qual', qName]] as const).map(([k, l]) => (
        <button key={k} type="button" className={`rad ${(k === 'qual') === showQ ? 'on' : ''}`} onClick={() => setView(k)}>{l}</button>))}</span>}
      {/* Liste neueste zuerst: „vorherige Ausgabe“ = weiter hinten */}
      <button className="b3 b3-icon" disabled={idx < 0 || idx >= eds.length - 1} onClick={() => setSel(eds[idx + 1].year)} title="Vorheriges Turnier" aria-label="Vorheriges Turnier"><Icon name="navPrev" size={18} /></button>
      <Select className="dselect ncx-year" width={150} popWidth={200} value={String(e?.year ?? '')} onChange={(v) => setSel(Number(v))} title="Turnier">
        {eds.length ? eds.map((x) => <option key={x.year} value={String(x.year)}>{optLabel(x)}</option>) : <option value="">–</option>}
      </Select>
      <button className="b3 b3-icon" disabled={idx <= 0} onClick={() => setSel(eds[idx - 1].year)} title="Nächstes Turnier" aria-label="Nächstes Turnier"><Icon name="navNext" size={18} /></button>
    </span>
  );

  // Kopf links (Wahl Pascal 12.12.2026, wie Turnierbäume 02): Foto mit Sieger bzw. Stand, darunter
  // Torjäger/Sieger/Titel; rechts groß Gruppen und K.-o.-Runde. Turnier-Steckbrief steht im Foto.
  const hostNames = e ? (e.hosts.length ? e.hosts.map((h) => natName(h)).join(', ') : e.place.replace(/^in /, '')) : '';
  const stageTitle = !e ? label : e.winner ? <span className="kv-flag ncx-stage-w"><NatFlag nat={e.winner} height={34} /> {natName(e.winner)}</span>
    : e.source === 'plan' && e.start ? `Anpfiff ${fmtD(e.start)}` : e.source === 'live' ? 'Das Turnier läuft' : 'Kein Ergebnis';
  const stageLines = e ? [
    e.winner ? `${CHAMP_LABEL[kind]}${e.score ? ` · Finale ${e.score}` : ''}${e.runnerUp ? ` gegen ${natName(e.runnerUp)}` : ''}` : null,
    e.start && e.end ? `${fmtD(e.start)} – ${fmtD(e.end)}` : null,
    modeText(e) || null,
    e.home ? `${natName(home)}: ${e.home}` : null,
  ].filter(Boolean) as string[] : [];
  return (
    <DashPage className="ncx-page ncx-stagepage">
      <DashBox title="Turnier" bare className="pk-box ncx-stagebox">
        <PhotoStage src={photoFor(e?.year ?? parseInt(today.slice(0, 4), 10), { press: ['pokal', 'torjubel'] }, `ncx|${kind}|${e?.year ?? 0}`, null)}
          cap={e ? `${e.name} ${e.year}${hostNames ? ` · ${hostNames}` : ''}` : label} title={stageTitle}
          sub={stageLines.length ? <>{stageLines.map((l, i) => <span key={i} className="cmp-trophy-l">{l}</span>)}</> : undefined} className="ncx-stage" />
      </DashBox>

      <DashBox span={2} rows={2} className="ncx-main" right={header} info="nationalteams"
        title={e ? <span className="kv-flag">{e.name} {e.year}{e.place ? <> <LinkedText g={g} text={tr(e.place)} /></> : ''}<Flags hosts={e.hosts} /></span> : label}>
        {!e ? <Empty icon="trophy">{kind === 'NL' ? 'Die Nationenliga beginnt im Herbst 2018.' : kind === 'NN' ? 'Die Nationenliga Nord- und Mittelamerikas beginnt im Herbst 2019.' : 'Noch kein Turnier bekannt.'}</Empty>
          : showQ ? <QualificationBox g={g} kind={kind} year={e.year} home={home} mine={job?.nat} />
          : e.t ? <TournamentBox t={e.t} today={today} home={home} mine={job?.nat} tree />
            : e.source === 'plan' ? <Empty icon="schedule">Anpfiff am {fmtD(e.start!)} – Teilnehmer, Aufgebote und Spielplan stehen 25 Tage vor dem Anpfiff fest.</Empty>
              : <FinalOnly e={e} />}
      </DashBox>

      <DashBox title={list === 'tore' ? (e?.source === 'live' ? 'Torjäger bisher' : 'Torjäger') : list === 'sieger' ? 'Siegerliste' : 'Titel je Land'} className="ncx-side" right={<span className="nt-tabs">{([['tore', 'Torjäger'], ['sieger', 'Sieger'], ['titel', 'Titel']] as const).map(([k, l]) => (
        <button key={k} type="button" className={`rad ${list === k ? 'on' : ''}`} onClick={() => setList(k)}>{l}</button>))}</span>}>
        {list === 'tore' ? (e?.top.length ? (
          <div className="nt-list">
            {e.top.slice(0, 12).map(([n, nat, k], i) => (
              <div key={n + i} className="ncx-scorer"><NatFlag nat={nat} /><span className="nt-pname">{n}</span><b>{k}</b></div>
            ))}
          </div>
        ) : <Empty icon="dashBall">{e?.source === 'history' ? 'Vor deinem Spielstart: nur das Endspiel ist bekannt.' : e?.source === 'record' ? 'Aus einem älteren Spielstand: nur das Ergebnis ist gespeichert.' : 'Noch keine Tore.'}</Empty>)
        : list === 'sieger' && !eds.some((x) => x.source !== 'plan') ? <Empty icon="trophy">Noch kein Sieger.</Empty>
        : list === 'sieger' ? (
          <div className="nt-list ncx-winners">
            {eds.filter((x) => x.source !== 'plan').map((x) => (
              <button key={x.year} type="button" className={`nt-arow ncx-wrow ${x.year === e?.year ? 'on' : ''} ${x.source === 'history' ? 'pre' : ''} ${x.winner === home ? 'mine' : ''}`}
                onClick={() => setSel(x.year)} title={x.source === 'history' ? 'Vor deinem Spielstart (echte Geschichte)' : undefined}>
                <span className="nt-date">{x.year}</span>
                <span className="nt-pname">{x.winner ? <><NatFlag nat={x.winner} /> {natName(x.winner)}</> : x.source === 'live' ? 'läuft' : '–'}</span>
                <span className="nt-club">{x.runnerUp ? <>vor {natName(x.runnerUp)}</> : ''}</span>
              </button>
            ))}
          </div>
        ) : titles.length ? (
          <div className="nt-list ncx-titles">
            {titles.filter((r) => r.titles > 0).map((r) => (
              <div key={r.nat} className={`nt-arow ncx-trow ${r.nat === home ? 'mine' : ''}`}>
                <span className="nt-pname"><NatFlag nat={r.nat} /> {natName(r.nat)}</span>
                <b className="ncx-tn">{r.titles}</b>
                <span className="nt-club" title={r.years.join(', ')}>{r.years.slice().sort((a, b) => a - b).join(', ')}</span>
              </div>
            ))}
          </div>
        ) : <Empty icon="trophy">Noch kein Sieger.</Empty>}
      </DashBox>
    </DashPage>
  );
}

/** Ausgabe ohne Spielplan (vor dem Spielstart oder aus älterem Spielstand): nur das Endspiel. */
function FinalOnly({ e }: { e: Edition }) {
  if (!e.winner) return <Empty icon="trophy">Für dieses Turnier ist kein Ergebnis hinterlegt.</Empty>;
  return (
    <div className="ncx-final">
      <div className="ncx-final-k">Finale</div>
      <div className="ncx-final-row">
        <span className="ncx-final-team r"><NatName nat={e.winner}>{natName(e.winner)}</NatName> <NatFlag nat={e.winner} height={28} /></span>
        {e.score ? <span className="ncx-final-score">{e.score}</span> : <span className="ncx-final-score vs">vor</span>}
        <span className="ncx-final-team">{e.runnerUp && <><NatFlag nat={e.runnerUp} height={28} /> <NatName nat={e.runnerUp}>{natName(e.runnerUp)}</NatName></>}</span>
      </div>
      <div className="dnote">{e.source === 'history'
        ? 'Dieses Turnier fand vor deinem Spielstart statt. Gruppen und Spielplan liegen nicht vor.'
        : 'Gruppen und Spielplan dieses Turniers sind in deinem Spielstand nicht gespeichert (älterer Stand) – neue Turniere bleiben vollständig erhalten.'}</div>
    </div>
  );
}

export const WorldCupView = ({ g }: { g: Game }) => <NationsCupView g={g} kind="WM" />;
export const EuroChampView = ({ g }: { g: Game }) => <NationsCupView g={g} kind="EM" />;

/** Wettbewerbe › Kontinentalturniere (drittes Menü je Turnier, Vorauswahl: Turnier des eigenen Kontinents). */
const CUP_TABS: TournamentKind[] = ['SA', 'AF', 'AS', 'NA', 'OC', 'KM'];
export function ContinentalCupsView({ g }: { g: Game }) {
  const y = parseInt(g.calendar.currentDate.slice(0, 4), 10);
  const homeConf = confOf(NATION_BY_CODE[homeNat(g)], y);
  const own = CUP_TABS.find((k) => KIND_CONF[k] === homeConf) ?? (homeConf === 'UEFA' && y >= 2018 ? 'NL' : 'SA');
  const [tab, setTab] = useSubTab<TournamentKind>('nat-cups', own);
  const tabs = [...CUP_TABS.map((k) => ({ id: k, label: KIND_SHORT[k] })), { id: 'FI' as TournamentKind, label: 'Duell' },
    { id: 'NL' as TournamentKind, label: 'Nationenliga' }, { id: 'NN' as TournamentKind, label: 'Nationenliga N/M' }];
  return (
    <SubTabsPage tabs={tabs} active={tab} onSelect={setTab}>
      <NationsCupView key={tab} g={g} kind={tab} />
    </SubTabsPage>
  );
}

/** Wettbewerbe › Weitere Turniere (data/moreCups.ts): Olympia, Jugend-WM/-EM, Regionalturniere, Goldpokal. */
const MORE_TABS: TournamentKind[] = ['OL', 'U20', 'U17', 'U21', 'GC', 'SE', 'EA', 'MU'];
export function MoreCupsView({ g }: { g: Game }) {
  const [tab, setTab] = useSubTab<TournamentKind>('nat-more', 'OL');
  return (
    <SubTabsPage tabs={MORE_TABS.map((k) => ({ id: k, label: KIND_SHORT[k] }))} active={tab} onSelect={setTab}>
      <NationsCupView key={tab} g={g} kind={tab} />
    </SubTabsPage>
  );
}
