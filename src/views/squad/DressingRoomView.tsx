// =============================================================================
// KABINE (Kader › Kabine) — Teamstimmung, Hierarchie-Pyramide, Gruppen, Außenseiter,
// Gespräche, Vorfälle und Maßnahmen.
// Rechnung: engine/dressingRoom.ts · Spielablauf: game/dressingRoomGame.ts ·
// Vorfälle: game/dressingRoomEvents.ts · Teile: views/squad/dressingRoom/
// =============================================================================
import { teamMoodNote } from '../../engine/match/teamMood';
import Short from '../../ui/Short';
import { usePlayerProfile } from '../../components/playerMenu/PlayerLink';
import { PlayerTable, type PlCol } from '../../components/playerList/PlayerTable';
import { PlayerCell } from '../../components/playerList/PlayerListCells';
import { useState } from 'react';
import { MORALE_LABEL, moraleStepOf, TIER_LABEL } from '../../engine/dressingRoom';
import { ensureLeadership, roomAnalysis, roomOf, squadOf } from '../../game/dressingRoomGame';
import { chooseEventOption } from '../../game/eventsGame';
import { Game } from '../../game/state';
import { DashBox, DashPage, Empty, Kpi } from '../../ui/DashPage';
import { condColor, fmtDay } from '../../ui/format';
import { MoraleIcon } from '../../components/status';
import { RoomPyramid } from './dressingRoom/RoomPyramid';
import { FactorList, MoodSpark, PlayerFocus, TeamActions, moodSeries } from './dressingRoom/RoomParts';
import { PromisesTab } from './promises/PromisesTab';
import PosBadge from '../../components/PosBadge';
import Icon from '../../components/Icon';
import { personOf } from '../../game/person';
import { CaptainMark } from '../../components/lineup/CaptainMark';

type Sort = 'einfluss' | 'moral';
type Tab = 'massnahmen' | 'vorfaelle' | 'verlauf' | 'versprechen';

export function DressingRoomView({ g, onChange }: { g: Game; onChange: () => void }) {
  const club = g.clubs[g.managedClubId];
  const dr = roomOf(club);
  const squad = squadOf(g, club);
  if (squad.length >= 11) ensureLeadership(g, club);
  const [sort, setSort] = useState<Sort>('einfluss');
  const [tab, setTab] = useState<Tab>('massnahmen');
  const [why, setWhy] = useState<'stimmung' | 'zusammenhalt'>('stimmung');
  const a = roomAnalysis(g);
  const profile = usePlayerProfile();
  const first = [...a.players].sort((x, y) => y.influence - x.influence)[0]?.id;
  const [sel, setSel] = useState<string | undefined>(first);
  const selected = sel && a.byId[sel] ? sel : first;
  if (squad.length < 11) return <DashPage><DashBox title="Kabine" icon="squad" span={3} rows={2}><Empty icon="squad">Zu wenige Spieler im Kader.</Empty></DashBox></DashPage>;

  const avgMorale = Math.round(squad.reduce((s, p) => s + (p.moraleScore ?? 60), 0) / squad.length);
  const mood = Math.round(dr.mood);
  const list = [...a.players].sort((x, y) => sort === 'einfluss' ? y.influence - x.influence : (g.players[x.id].moraleScore ?? 60) - (g.players[y.id].moraleScore ?? 60));
  const open = personOf(g).messages.filter((m) => m.eventRef?.type.startsWith('kabine_') && !m.eventRef.resolved);
  const recent = personOf(g).messages.filter((m) => m.eventRef?.type.startsWith('kabine_') && m.eventRef.resolved).slice(0, 5);
  const name = (id: string) => g.players[id]?.lastName ?? '–';
  // Wirkung der Teamstimmung im Spiel (engine/match/teamMood.ts) – nur in Worten, Zahlen im Wiki.
  const moodNote = teamMoodNote(dr.mood);
  // Spielerliste im Stil der Transfermarkt-Tabelle (Paket 5); Auswahl füllt „Spieler im Fokus“.
  const cols: PlCol<(typeof list)[number]>[] = [
    { k: 'name', head: 'Spieler', w: 'pl-w-player', cell: (o) => { const p = g.players[o.id]; return (
      <PlayerCell r={{ id: p.id, name: p.fullName, pos: p.naturalPosition, age: p.age, player: p }} club={club}
        tag={<>{o.id === dr.captainId ? <CaptainMark /> : dr.council?.includes(o.id) ? <span className="kb-council" title="Mannschaftsrat" role="img" aria-label="Mannschaftsrat"><Icon name="squad" size="100%" /></span> : null}
          {o.outsiderWhy.length > 0 && <span className="kb-why" title={`Außen vor: ${o.outsiderWhy.join(' · ')}`}><Icon name="warn" title={`Außen vor: ${o.outsiderWhy.join(' · ')}`} /></span>}</>}
        sub={TIER_LABEL[o.tier]} />); } },
    { k: 'pos', head: 'Pos.', w: 'pl-w-pos', cls: 'nowrap pl-c-pos', cell: (o) => <PosBadge p={g.players[o.id]} count /> },
    { k: 'inf', head: <Short s="Einfl.">Einfluss</Short>, w: 'pl-w-inf', cls: 'nowrap mk-num', sort: (o) => o.influence, desc: true,
      cell: (o) => <><span className="kb-mini"><i style={{ width: `${o.influence}%` }} /></span>{o.influence}</> },
    { k: 'mor', head: 'Moral', w: 'pl-w-icon', cls: 'ctr', sort: (o) => g.players[o.id].moraleScore ?? 60, desc: true, cell: (o) => <MoraleIcon value={Math.round(g.players[o.id].moraleScore ?? 60)} size={20} /> },
  ];
  const moodLabel = mood >= 72 ? 'Euphorie' : mood >= 58 ? 'gut' : mood >= 45 ? 'durchwachsen' : mood >= 35 ? 'angespannt' : 'Krise';

  return (
    <DashPage className="kb-page">
      <DashBox title="Stimmung" icon="fans" right={<span className="dbtnrow">
        <button className={`rad ${why === 'stimmung' ? 'on' : ''}`} onClick={() => setWhy('stimmung')}>Stimmung</button>
        <button className={`rad ${why === 'zusammenhalt' ? 'on' : ''}`} onClick={() => setWhy('zusammenhalt')}>Zusammenhalt</button>
      </span>}>
        <div className="dkpis kb-kpis">
          <Kpi value={<span style={{ color: condColor(mood) }}>{mood}</span>} label="Teamstimmung" info="teamstimmung" sub={moodLabel} />
          <Kpi value={<span style={{ color: condColor(a.cohesion) }}>{a.cohesion}</span>} label="Zusammenhalt" />
          <Kpi value={<span style={{ color: condColor(avgMorale) }}>{avgMorale}</span>} label="Ø Moral" sub={MORALE_LABEL[moraleStepOf(avgMorale)]} />
          <Kpi value={a.outsiders.length} label="Außen vor" sub={a.outsiders.length ? a.outsiders.slice(0, 2).map(name).join(', ') : 'niemand'} />
        </div>
        {why === 'stimmung'
          ? <><div className="dnote">Zielwert {a.moodTarget} – die Stimmung folgt ihm langsam.{moodNote ? ` ${moodNote}` : ''}</div><FactorList items={a.moodWhy} max={6} /></>
          : <FactorList items={a.cohesionWhy} max={7} />}
        <MoodSpark points={moodSeries(dr, g.calendar.currentDate, mood)} today={g.calendar.currentDate} />
      </DashBox>

      <DashBox title="Kabinen-Pyramide" icon="squad" rows={2} info="kabine_pyramide" className="kb-pyr" right={<span className="kb-legend">Symbol Moral · K Kapitän · R Rat · Ziffer Gruppe</span>}>
        <RoomPyramid a={a} players={g.players} conflicts={dr.conflicts ?? []} captainId={dr.captainId} council={dr.council ?? []} selected={selected} onSelect={setSel} />
      </DashBox>

      <DashBox title="Spieler" icon="squad" flush right={<span className="dbtnrow">
        <button className={`rad ${sort === 'einfluss' ? 'on' : ''}`} onClick={() => setSort('einfluss')}>Einfluss</button>
        <button className={`rad ${sort === 'moral' ? 'on' : ''}`} onClick={() => setSort('moral')}>Moral</button>
      </span>}>
        <PlayerTable rows={list} rowId={(o) => o.id} cols={cols} selectedId={selected} onSelect={setSel} onOpen={(id) => profile?.open(id)} className="kb-pl" />
      </DashBox>

      <DashBox title={tab === 'massnahmen' ? 'Maßnahmen' : tab === 'vorfaelle' ? 'Vorfälle' : tab === 'versprechen' ? 'Versprechen' : 'Verlauf'} icon="staff" className="kb-tabsbox" right={<span className="dbtnrow">
        <button className={`rad ${tab === 'massnahmen' ? 'on' : ''}`} onClick={() => setTab('massnahmen')}>Maßnahmen</button>
        <button className={`rad ${tab === 'vorfaelle' ? 'on' : ''}`} onClick={() => setTab('vorfaelle')}>Vorfälle{open.length ? ` (${open.length})` : ''}</button>
        <button className={`rad ${tab === 'verlauf' ? 'on' : ''}`} onClick={() => setTab('verlauf')}>Verlauf</button>
        <button className={`rad ${tab === 'versprechen' ? 'on' : ''}`} onClick={() => setTab('versprechen')}>Versprechen</button>
      </span>}>
        {tab === 'versprechen' && <PromisesTab g={g} onChange={onChange} />}
        {tab === 'massnahmen' && <TeamActions g={g} onChange={onChange} />}
        {tab === 'vorfaelle' && <>
          {open.length ? open.map((m) => (
            <div key={m.id} className="kb-incident">
              <div className="kb-inc-subj">{m.subject}</div>
              <div className="dnote">{m.bodyText}</div>
              <div className="dnote">Entscheide bis {fmtDay(m.eventRef!.deadline)}, sonst gilt „{m.choices?.find((c) => c.id === m.eventRef!.defaultChoice)?.label}“.</div>
              <div className="dbtnrow mt8">
                {m.choices?.map((c) => <button key={c.id} className="b3 b3-s" title={c.hint} onClick={() => { chooseEventOption(g, m, c.id); m.read = true; onChange(); }}>{c.label}</button>)}
              </div>
            </div>
          )) : <div className="dnote">Keine offenen Vorfälle. Streit, Forderungen oder Grüppchen kommen selten – du erfährst davon im Postfach und hier.</div>}
          {recent.length > 0 && <div className="dsec">Zuletzt entschieden</div>}
          {recent.map((m) => <div key={m.id} className="dlist-row"><span className="meta">{fmtDay(m.date)}</span><span className="grow kb-wrap">{m.subject}<span className="muted"> – {m.resultText}</span></span></div>)}
        </>}
        {tab === 'verlauf' && <>
          {(dr.log ?? []).length ? dr.log!.map((l, i) => <div key={i} className="dlist-row"><span className="meta">{fmtDay(l.date)}</span><span className="grow kb-wrap">{l.text}</span></div>)
            : <div className="dnote">Noch keine Maßnahmen oder Vorfälle.</div>}
        </>}
      </DashBox>

      <DashBox title="Spieler im Fokus" icon="contracts">
        {selected ? <PlayerFocus g={g} a={a} pid={selected} onChange={onChange} /> : <Empty icon="squad">Wähle einen Spieler.</Empty>}
      </DashBox>
    </DashPage>
  );
}
