// =============================================================================
// TRANSFERS › SCOUTING (Wunsch Pascal): drittes Menü
//   Aufträge (laufende Einzelaufträge, Berichte, Abteilung) | Software & Abos
//   (SoftwareTab.tsx) | Scouts im Ausland (AbroadTab.tsx) | Jugend-Sichtung (YouthScoutTab.tsx)
// =============================================================================
import { t, tr } from '../../../i18n';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { ClubLink } from '../../../components/club/ClubLink';
import { useMemo, useState } from 'react';
import PosBadge from '../../../components/PosBadge';
import { NatFlag } from '../../../components/competition/CountryFlag';
import { knowCtx, knowWord, poolRows, type Estimate, type PoolRow } from '../../../game/playerPool';
import { knowledgeOfRow, viewOfRow } from '../../../game/knowledge';
import { busySlots, cancelScouting, jobProgress, jobTerms, scoutSlots, scoutingOf } from '../../../game/scoutingGame';
import { SubTabsPage, useSubTab } from '../../../ui/SubTabs';
import { SoftwareTab } from './SoftwareTab';
import { AbroadTab } from './AbroadTab';
import { YouthScoutTab } from './YouthScoutTab';
import type { Game } from '../../../game/state';
import { CalendarEngine } from '../../../engine/calendar';
import { DashBox, DashPage, Empty, KV } from '../../../ui/DashPage';
import { fmtPrice } from '../../../ui/format';
import { ClubCell, Face, KnowBar, OvEst, StarEst, ValueEst } from './poolParts';
import { personOf } from '../../../game/person';
import { EmptyStage, photoFor } from '../../../ui/photo/PhotoKit';
import { openScreen } from '../../../ui/screenOpener';
import { yearOf } from '../../../engine/economy';

type ScoutTab = 'auftraege' | 'software' | 'ausland' | 'jugend';

export function ScoutingView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [tab, setTab] = useSubTab<ScoutTab>('scouting', 'auftraege');
  const s = personOf(g).scouting;
  const tabs = [
    { id: 'auftraege' as const, label: 'Aufträge', count: (s?.jobs.length ?? 0) + (s?.queue?.length ?? 0) || undefined },
    { id: 'software' as const, label: 'Software & Abos', count: ((s?.subs ?? []).filter((x) => !x.end).length + (s?.buys?.length ?? 0)) || undefined },
    { id: 'ausland' as const, label: 'Scouts im Ausland', count: s?.abroad?.length || undefined },
    { id: 'jugend' as const, label: 'Jugend-Sichtung', count: s?.youthTrips?.length || undefined },
  ];
  return (
    <SubTabsPage tabs={tabs} active={tab} onSelect={setTab}>
      {tab === 'auftraege' && <JobsTab g={g} onChange={onChange} onYouth={() => setTab('jugend')} />}
      {tab === 'software' && <SoftwareTab g={g} onChange={onChange} />}
      {tab === 'ausland' && <AbroadTab g={g} onChange={onChange} />}
      {tab === 'jugend' && <YouthScoutTab g={g} onChange={onChange} />}
    </SubTabsPage>
  );
}

function JobsTab({ g, onChange, onYouth }: { g: Game; onChange: () => void; onYouth: () => void }) {
  const [, setTick] = useState(0);
  const s = scoutingOf(g);
  const { rows, clubs } = poolRows(g);
  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  const ctx = knowCtx(g);
  const est = (r: PoolRow): Estimate => viewOfRow(r, knowledgeOfRow(ctx, r));
  const reports = Object.entries(s.reports).sort((a, b) => b[1].date.localeCompare(a[1].date))
    .map(([id, rep]) => ({ id, rep, r: byId.get(id) })).filter((x): x is { id: string; rep: typeof x.rep; r: PoolRow } => !!x.r);
  const slots = scoutSlots(g);
  const home = jobTerms(g, false, false), abroad = jobTerms(g, true, false);
  const cancel = (id: string) => { cancelScouting(g, id); setTick((t) => t + 1); onChange(); };

  const dept = (
  <DashBox title="Abteilung" rows={2}>
    <KV k="Aufträge gleichzeitig" v={slots} info="scouting" />
    <KV k="Ziel" v="wählbar 50–100 %" info="scoutDauer" />
    <KV k="Üblich Inland" v={`${home.days} Tage · ${fmtPrice(home.cost)}`} />
    <KV k="Üblich Ausland" v={`${abroad.days} Tage · ${fmtPrice(abroad.cost)}`} />
    <KV k="Jugendspieler" v="+4 Tage" />
    <div className="dnote mt8">Jeder Scouting-Mitarbeiter (Scout, Chefscout, internationaler Scout, Nachwuchskoordinator) übernimmt einen weiteren Auftrag; Scouts im Ausland belegen ebenfalls einen Platz. Ein internationaler Scout macht Auslandsreisen kürzer und billiger, Video- und Datenanalysten beschleunigen jede Beobachtung, gute Scouts liefern genauere Berichte.</div>
    <div className="dnote mt8">Wie gut du einen Spieler kennst, hängt auch ohne Scout von vielem ab: Spieler deiner Liga und Gegner, gegen die du oft spielst, kennst du gut, Stars kennt jeder, Amateure, Jugendliche und kleine Auslandsligen kaum. Mit Fernsehen, Internet und Datenbanken wächst das Wissen über die Jahrzehnte. Berichte veralten nach einigen Jahren.</div>
  </DashBox>
  );
  // Leerzustand als Fotobühne (Wahl Pascal 12.12.2026, Mockup foto/10 Variante 1).
  if (!s.jobs.length && !(s.queue?.length) && !reports.length) {
    return (
      <DashPage>
        <DashBox title="Scouting" bare span={2} rows={2} className="pk-box">
          <EmptyStage src={photoFor(yearOf(g.calendar.currentDate), { news: ['scouting'] }, 'empty-scouting')}
            cap={`Scouting · 0 von ${slots} unterwegs`} title="Noch kein Scout unterwegs"
            sub={t('Schick bis zu {0} los. Berichte erscheinen hier, sobald der erste zurück ist.', slots === 1 ? tr('einen Scout') : t('{0} Scouts gleichzeitig', slots))}
            actions={[{ label: 'Spieler suchen', onClick: () => openScreen('spielerpool'), primary: true }, { label: 'Jugend-Sichtung', onClick: onYouth }]}
            steps={[
              { t: 'Spieler wählen', s: 'im Spielerpool, über den Steckbrief oder per Rechtsklick' },
              { t: 'Genauigkeit festlegen', s: '50–100 % · die Prognose zeigt Dauer und Kosten' },
              { t: 'Bericht lesen', s: 'Stärke, Potenzial und Wert genauer als vorher' },
            ]} />
        </DashBox>
        {dept}
      </DashPage>
    );
  }

  return (
    <DashPage>
      <DashBox title="Scouts unterwegs" info="scouting" span={2} right={`${busySlots(g)} / ${slots}${s.abroad?.length ? ` · ${s.abroad.length} im Ausland` : ''}${s.youthTrips?.length ? ` · ${s.youthTrips.length} Jugend-Sichtung` : ''}${s.queue?.length ? ` · ${s.queue.length} vorgemerkt` : ''}`}>
        {s.jobs.length ? s.jobs.map((j) => {
          const r = byId.get(j.id);
          return (
            <div key={j.id} className="dlist-row pool-jobrow">
              {r && <Face r={r} size={24} />}
              <span className="grow"><b><PlayerLink id={j.id}>{j.name}</PlayerLink></b><span className="muted"> · <ClubLink id={r?.clubId}>{j.clubName}</ClubLink>{j.abroad ? ' · Ausland' : ''}{j.youth ? ' · Jugend' : ''}
                {` · ${j.target ? `Ziel ${Math.round(j.target * 100)} %` : j.weeks ? `${j.weeks} ${j.weeks === 1 ? 'Woche' : 'Wochen'}` : `${j.days} Tage`}${j.k ? ` · danach ${knowWord(j.k)}` : ''}${j.grp ? ' · Sammelauftrag' : ''}`}</span></span>
              <span className="pool-jobmeter"><span className="dmeter-track"><span className="dmeter-fill" style={{ width: `${Math.round(jobProgress(g, j) * 100)}%`, background: 'var(--bar-fill-hi)' }} /></span>
                <span className="muted">bis {CalendarEngine.formatDate(CalendarEngine.addDays(j.start, j.days))}</span></span>
              <button className="dchip" onClick={() => cancel(j.id)} title="Reisekosten werden nicht erstattet">Abbrechen</button>
            </div>
          );
        }) : <Empty icon="watchlist" action={{ label: 'Spieler suchen', screen: 'spielerpool' }}>Kein Scout unterwegs. Im Spielerpool wählst du einen Spieler und schickst über den Steckbrief oder per Rechtsklick einen Scout los – du wählst, wie genau (50–100 %), die Prognose zeigt Dauer und Kosten. Mit Strg/Umschalt oder den Häkchen auch mehrere auf einmal – ein Scout übernimmt sie nacheinander.</Empty>}
        {(s.queue ?? []).map((q, i) => {
          const r = byId.get(q.id);
          return (
            <div key={q.id} className="dlist-row pool-jobrow wait">
              {r && <Face r={r} size={24} />}
              <span className="grow"><b><PlayerLink id={q.id}>{q.name}</PlayerLink></b><span className="muted"> · <ClubLink id={r?.clubId}>{q.clubName}</ClubLink>{q.abroad ? ' · Ausland' : ''}{q.youth ? ' · Jugend' : ''}{q.target ? ` · Ziel ${Math.round(q.target * 100)} %` : q.weeks ? ` · ${q.weeks} ${q.weeks === 1 ? 'Woche' : 'Wochen'}` : ''}{q.grp ? ' · Sammelauftrag' : ''}</span></span>
              <span className="pool-jobmeter"><span className="muted">vorgemerkt · Platz {i + 1}</span></span>
              <button className="dchip" onClick={() => cancel(q.id)}>Entfernen</button>
            </div>
          );
        })}
      </DashBox>

      {dept}

      <DashBox title="Berichte" span={2} flush right={`${reports.length}`}>
        {reports.length ? (
          <table className="dtable rl-players">
            <thead><tr><th>Name</th><th>Verein</th><th className="ctr w-s">Land</th><th className="ctr">Pos</th><th className="num w-s">Alter</th><th className="num">Stärke</th><th className="w-m">Potenzial</th><th className="num w-l">Wert</th><th className="ctr">Bekannt</th><th className="num w-l">Bericht</th></tr></thead>
            <tbody>
              {reports.slice(0, 100).map(({ id, rep, r }) => {
                const e = est(r);
                return (
                  <tr key={id} data-pid={id}>
                    <td className="nowrap rl-name"><span className="tm-name"><Face r={r} /><span>{r.name}</span></span></td>
                    <td className="nowrap"><ClubCell g={g} id={r.clubId} world={clubs} /></td>
                    <td className="ctr"><NatFlag nat={r.nat} /></td>
                    <td className="ctr"><PosBadge pos={r.pos} /></td>
                    <td className="num">{r.age}</td>
                    <td className="num nowrap"><OvEst e={e} /></td>
                    <td className="nowrap"><StarEst e={e} /></td>
                    <td className="num nowrap"><ValueEst g={g} r={r} e={e} /></td>
                    <td className="ctr"><KnowBar k={e.k} /></td>
                    <td className="num muted">{CalendarEngine.formatDate(rep.date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty icon="watchlist">Noch keine Berichte.</Empty>}
      </DashBox>
    </DashPage>
  );
}
