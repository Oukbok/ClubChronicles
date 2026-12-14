import ClubCrest from '../../components/ClubCrest';
import { ScoutBulkButton } from '../../components/scouting/ScoutBulkButton';
import { ovSpan } from '../../game/knowledge';
import { ClubLink } from '../../components/club/ClubLink';
import { ClubByName, LinkedText } from '../../ui/LinkedText';
import PlayerModal from '../../components/PlayerModal';
import { CalendarEngine } from '../../engine/calendar';
import { getAvailablePlayers } from '../../engine/transfers';
import { activeTalks, sellerOf, startTalk, talkBlocker, TransferTalk } from '../../game/transferTalks';
import { openContractScreen } from '../../screens/contract/contractOpen';
import { Game } from '../../game/state';
import { Player } from '../../types';
import { YouthScoutBox } from './YouthScoutBox';
import { DashBox, DashPage, Empty, KV, Kpi, Meter } from '../../ui/DashPage';
import { fmtDM, vColor, fmtPrice, wageHead } from '../../ui/format';
import { GROUP_DE, PlayerRow, ScoutStars, avg, groupOf, monthsUntil, scoutMid, squadOf } from '../shared';
import { useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { Pager } from '../../ui/SubTabsPager';
import { InfoTip } from '../../ui/InfoTip';
import { PlayerSearchModal } from './search/PlayerSearchModal';
import { TransferWindowModal } from './window/TransferWindowModal';
import { activeCount, runSearch, type SearchCriteria } from '../../game/playerSearch';
import PosBadge from '../../components/PosBadge';
import FaceThumb from '../../components/FaceThumb';
import { NatFlag } from '../../components/competition/CountryFlag';
import { CommittedBox, LoansBox, RunningTalksBox } from './NegotiationsOverview';
import { MarketTable } from './MarketTable';
import { MarketInfoBox } from './MarketInfoBox';
import { poolRows } from '../../game/playerPool';
import { worldPreviewPlayer } from '../../game/worldPool';
import { EMPTY_FILTER, FilterButton, filterCount, passes, type MarketFilter } from './MarketFilter';
import { marketInfoRows, rowsFor } from '../../game/marketView';
import { homeCountryOf } from '../../game/state';
import { incomingOffers } from '../../game/incomingOffers';
import { personOf } from '../../game/person';
import { t as tt, tr } from '../../i18n';

/** Nationalität der Einheimischen (für „Herkunft“ im Filter). */
const homeNat = (g: Game): string => homeCountryOf(g).toUpperCase();
/** Obergrenzen für „Transferwert bis“ (1975-Basis). */
const VALUE_STEPS = [50_000, 100_000, 200_000, 400_000, 700_000, 1_000_000, 1_500_000, 2_500_000, 4_000_000];

// =============================================================================
// TRANSFERS — Transfermarkt, Verhandlungen (Beobachtung: ./watch/WatchlistView.tsx)
// =============================================================================
const GROUPS = ['GK', 'DEF', 'MID', 'ATT'];
const IDEAL: Record<string, number> = { GK: 2, DEF: 6, MID: 6, ATT: 4 };

/** Vereins-Bedarf je Mannschaftsteil: Anzahl und Ø Stärke gegen Richtwert. */
export function needs(g: Game) {
  const sq = squadOf(g);
  return GROUPS.map((k) => {
    const xs = sq.filter((p) => groupOf(p) === k);
    return { k, n: xs.length, avg: Math.round(avg(xs.map((p) => p.overall))), short: xs.length < IDEAL[k] };
  });
}

export function usePlayerModal(g: Game) {
  const [sel, setSel] = useState<string | null>(null);
  const p = sel ? g.players[sel] ?? worldPreviewPlayer(g, sel) ?? null : null; // Weltspieler: Vorschau-Profil wie im Spielerpool
  const modal = p ? (
    <PlayerModal player={p} club={g.clubs[p.clubId]} squad={g.clubs[p.clubId]?.playerIds.map((id) => g.players[id])}
      today={g.calendar.currentDate} season={g.season} onClose={() => setSel(null)} />
  ) : null;
  return { open: setSel, modal };
}

/** Verhandlung öffnen (neu starten oder fortsetzen). */
export function useTalk(g: Game, onChange: () => void) {
  const [err, setErr] = useState<string | null>(null);
  const open = (playerId: string) => {
    const r = startTalk(g, playerId);
    if (typeof r === 'string') { setErr(r); return; }
    setErr(null); onChange(); openContractScreen({ kind: 'transfer', talkId: r.id });
  };
  // Verhandelt wird am Verhandlungstisch (screens/negotiation/TransferFlow.tsx).
  return { open, openTalk: (t: TransferTalk) => openContractScreen({ kind: 'transfer', talkId: t.id }), modal: null, err };
}

export function TalkButton({ g, p, onTalk }: { g: Game; p: Player; onTalk: (id: string) => void }) {
  const running = activeTalks(g).some((t) => t.playerId === p.id);
  const block = running ? null : talkBlocker(g, p);
  return <button className={`dchip ${block ? '' : 'on'}`} title={block ?? undefined} aria-disabled={!!block || undefined} onClick={() => { if (!block) onTalk(p.id); }}>{running ? 'Fortsetzen' : 'Verhandeln'}</button>;
}

function NeedsBox({ g }: { g: Game }) {
  return (
    <DashBox title="Kaderbedarf" info="kaderbedarf" icon="dashKader">
      {needs(g).map((n) => (
        <Meter key={n.k} label={`${GROUP_DE[n.k]} · Ø ${n.avg || '–'}`} value={n.n} max={IDEAL[n.k] + 2}
          text={`${n.n} / ${IDEAL[n.k]}`} color={n.short ? 'var(--red)' : undefined} />
      ))}
      <div className="dnote mt8">Richtwert: 2 Torhüter, je 6 Abwehr- und Mittelfeldspieler, 4 Stürmer. Rot = zu dünn besetzt.</div>
    </DashBox>
  );
}

// --- TRANSFERMARKT ----------------------------------------------------------
const MARKET_PAGE = 60;
export function TransfersView({ g, onDone }: { g: Game; onDone: () => void }) {
  const [grp, setGrp] = useSubTab<string>('transfers.markt', 'all');
  const { open, modal } = usePlayerModal(g);
  const talk = useTalk(g, onDone);
  const [search, setSearch] = useState<SearchCriteria | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bilanz, setBilanz] = useState(false);
  // Reihenfolge (und damit die Seiten) nach der Schätzung deines Stabs, nie nach wahren Werten.
  const all = search ? runSearch(g, search) : getAvailablePlayers(g.players, g.managedClubId).map((p) => [p, ovSpan(p, g).mid] as const).sort((a, b) => b[1] - a[1]).map(([p]) => p);
  const [mf, setMf] = useState<MarketFilter>(EMPTY_FILTER);
  // Filter-Popup (Wunsch Pascal): nach dem Wissen des Stabs, vor dem Aufteilen in Seiten
  const grpRows = rowsFor(g, all.filter((p) => grp === 'all' || groupOf(p) === grp));
  const info = marketInfoRows(g, grpRows);
  const matches = grpRows.filter((r) => passes(mf, r, info.get(r.id), homeNat(g)));
  // Blättern (Wunsch Pascal 12/2026): je Seite MARKET_PAGE Spieler, Knöpfe rechts in der Leiste wie im Spielerpool.
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(matches.length / MARKET_PAGE));
  const pg = Math.min(page, pages - 1);
  const list = matches.slice(pg * MARKET_PAGE, pg * MARKET_PAGE + MARKET_PAGE);
  // Spielerinfo-Box (Wunsch Pascal „#8“): gewählte Zeile, beim Öffnen der erste Spieler (MarketTable).
  const [selId, setSelId] = useState<string | null>(null);
  const selRow = list.find((r) => r.id === selId) ?? list[0];


  // Drittes Menü: Mannschaftsteile (ui/SubTabs). Die Box hat keinen eigenen Kopf mehr (der Name steht
  // im Bereichskopf, Wunsch Pascal: mehr Zeilen) – Suche/Transferbilanz sitzen rechts in der Leiste.
  const tabs = [{ id: 'all', label: 'Alle', count: all.length },
    ...GROUPS.map((k) => ({ id: k, label: GROUP_DE[k], count: all.filter((p) => groupOf(p) === k).length }))];

  return (
    <SubTabsPage tabs={tabs} active={grp} onSelect={(k) => { setGrp(k); setPage(0); }}
      extra={<>
        <FilterButton f={mf} onChange={(x) => { setMf(x); setPage(0); }} valueSteps={VALUE_STEPS} />
        <Pager pg={pg} pages={pages} onPage={setPage} />
        <span className="sub3-side">
          <button className={`dchip b3-s ${search ? 'on' : ''}`} onClick={() => setSearchOpen(true)}>Spieler suchen{search ? ` · ${activeCount(search)}` : ''}</button>
          {search && <button className="dchip b3-s" onClick={() => { setSearch(null); setPage(0); }} title="Wieder alle abgabebereiten Spieler zeigen">Suche aufheben</button>}
          <button className="dchip b3-s" onClick={() => setBilanz(true)}>Transferbilanz</button>
        </span>
      </>}>
    <DashPage className="mk-split">
      <DashBox bare title={search ? 'Suchergebnis' : 'Transfermarkt'} span={1} rows={2} flush className="mk-box-wide">
        {list.length ? <MarketTable g={g} rows={list} info={info} count={matches.length} onOpen={open} selectedId={selRow?.id ?? null} onSelect={setSelId} filtered={!!search || grp !== 'all' || filterCount(mf) > 0}
              bulk={(ids, clear) => <ScoutBulkButton g={g} ids={ids} clear={clear} />}
          extra={<>
            {/* Transferbudget/Gehaltsspielraum stehen im Bereichskopf (shell/areaFacts.ts) */}
            <span className="mk-kv">Bedarf{needs(g).map((n) => <span key={n.k} className={`mk-need ${n.short ? 'short' : ''}`} title={`${GROUP_DE[n.k]}: ${n.n} von ${IDEAL[n.k]} · Ø ${n.avg || '–'}`}>{GROUP_DE[n.k]} {n.n}/{IDEAL[n.k]}</span>)}<InfoTip k="kaderbedarf" /></span>
          </>}
          />
          : <Empty icon="transfers">{filterCount(mf) ? 'Keine Spieler zu deinen Filtern.' : search ? 'Keine Spieler zu deiner Suche – lockere die Vorgaben.' : 'Derzeit keine Spieler auf dem Markt.'}</Empty>}
        {talk.err && <div className="dnote mk-err">{talk.err}</div>}
      </DashBox>
      <DashBox bare title="Spielerinfo" span={1} rows={2} className="mib-box">
        {selRow ? <MarketInfoBox g={g} id={selRow.id} row={selRow} info={info.get(selRow.id)} onChange={onDone} /> : <Empty icon="transfers">Kein Spieler gewählt.</Empty>}
      </DashBox>

      {modal}
      {talk.modal}
      {searchOpen && <PlayerSearchModal g={g} initial={search} onClose={() => setSearchOpen(false)} onSearch={(c) => { setSearch(c); setGrp('all'); setPage(0); setSearchOpen(false); }} />}
      {bilanz && <TransferWindowModal g={g} onClose={() => setBilanz(false)} />}
    </DashPage>
    </SubTabsPage>
  );
}

// --- BEOBACHTUNG: eigene Listen in ./watch/WatchlistView.tsx ------------------

// --- AKTIVE VERHANDLUNGEN ---------------------------------------------------
type NegTab = 'uebersicht' | 'bilanz';
export function VerhandlungenView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [tab, setTab] = useSubTab<NegTab>('transfers.verhandlungen', 'uebersicht');
  const talk = useTalk(g, onChange);
  const running = activeTalks(g).filter((t) => t.phase !== 'agreed').length + incomingOffers(g).length;
  return (
    <SubTabsPage active={tab} onSelect={setTab}
      tabs={[{ id: 'uebersicht', label: 'Übersicht', count: running || undefined }, { id: 'bilanz', label: 'Meldungen & Bilanz' }]}>
      {tab === 'uebersicht' ? (
        <DashPage>
          <RunningTalksBox g={g} onOpen={talk.openTalk} onChange={onChange} />
          <CommittedBox g={g} onOpen={talk.openTalk} />
          <LoansBox g={g} />
          {talk.modal}
        </DashPage>
      ) : <NegotiationsLedger g={g} onChange={onChange} />}
    </SubTabsPage>
  );
}

function NegotiationsLedger({ g, onChange }: { g: Game; onChange: () => void }) {
  const club = g.clubs[g.managedClubId];
  const { open, modal } = usePlayerModal(g);
  const talk = useTalk(g, onChange);
  const talks = [...(personOf(g).transferTalks ?? [])].sort((a, b) => b.lastAction.localeCompare(a.lastAction));
  const PHASE: Record<string, string> = { club: 'Gespräch mit dem Verein', player: 'Gespräch mit dem Spieler', agreed: 'Einigung – Wechsel im nächsten Fenster', done: 'abgeschlossen', failed: 'gescheitert' };
  const news = personOf(g).messages.filter((m) => m.category === 'transfer' || m.category === 'contract');
  const moves = Object.values(g.players).flatMap((p) => (p.history?.transfers ?? [])
    .filter((t) => t.toClub === club.name || t.fromClub === club.name).map((t) => ({ p, t })))
    .sort((a, b) => b.t.date.localeCompare(a.t.date));
  const tx = club.finances.transactions ?? [];
  const spent = Math.abs(tx.filter((t) => t.category === 'transfer_expense').reduce((s, t) => s + t.amount, 0));
  const earned = tx.filter((t) => t.category === 'transfer_income').reduce((s, t) => s + t.amount, 0);
  const ownListed = squadOf(g).filter((p) => p.transferListed);
  const unsettled = squadOf(g).filter((p) => p.transferListed || p.contract.satisfaction < 60 || monthsUntil(g.calendar.currentDate, p.contract.expiryDate) <= 12)
    .sort((a, b) => a.contract.satisfaction - b.contract.satisfaction);

  return (
    <DashPage>
      <DashBox title="Verhandlungen & Meldungen" span={2} right={`${activeTalks(g).length} laufend`}>
        {talks.map((t) => {
          const pl = g.players[t.playerId];
          return (
            <div key={t.id} className="dlist-row clickable" onClick={() => talk.openTalk(t)}>
              <PosBadge p={pl} compact />
              <span className="grow"><b>{pl?.fullName ?? 'Spieler'}</b><span className="muted"> · <ClubLink id={t.sellerId}>{sellerOf(g, t.sellerId)?.shortName}</ClubLink> · {PHASE[t.phase]}</span></span>
              <span className="val" style={{ color: t.phase === 'failed' ? 'var(--red)' : t.phase === 'done' || t.phase === 'agreed' ? 'var(--green)' : 'var(--accent-fg)' }}>{t.phase === 'club' && t.round ? fmtPrice(t.currentAsk) : t.pkg ? fmtPrice(t.pkg.fee) : ''}</span>
            </div>
          );
        })}
        {talks.length > 0 && <div className="dsec">Meldungen</div>}
        {news.length ? news.map((m) => (
          <div key={m.id} className="dlist-row">
            <span className="meta" style={{ minWidth: 150 }}>{CalendarEngine.formatDate(m.date)}</span>
            <span className="grow"><b style={{ fontWeight: m.read ? 600 : 900 }}><LinkedText g={g} text={m.subject} /></b><span className="dnote" style={{ display: 'block' }}><LinkedText g={g} text={m.shortText} /></span></span>
          </div>
        )) : talks.length ? null : <Empty icon="negotiations">Keine laufenden Gespräche. Verhandeln kannst du im Transfermarkt und in der Beobachtungsliste.</Empty>}
      </DashBox>

      <DashBox title="Wechselkandidaten im eigenen Kader" info="wechselgefahr" icon="contracts" span={2} right={`${unsettled.length} Spieler`}>
        {unsettled.length ? unsettled.map((p) => (
          <PlayerRow key={p.id} p={p} onClick={() => open(p.id)} value={Math.round(p.contract.satisfaction)}
            sub={[p.transferListed && tr('auf der Transferliste'), p.contract.satisfaction < 60 && tr('unzufrieden – für andere Vereine verfügbar'),
              monthsUntil(g.calendar.currentDate, p.contract.expiryDate) <= 12 && tt('Vertrag endet {0}', CalendarEngine.formatDate(p.contract.expiryDate))].filter(Boolean).join(' · ')} />
        )) : <Empty icon="contracts">Alle Spieler sind zufrieden und vertraglich gebunden.</Empty>}
        <div className="dnote mt8">Spieler mit einer Vertragszufriedenheit unter 60 können von anderen Vereinen abgeworben werden.</div>
      </DashBox>

      <DashBox title="Transferbilanz" icon="finances">
        <div className="dkpis">
          <Kpi value={fmtDM(earned)} label="Einnahmen" color="var(--green)" />
          <Kpi value={fmtDM(spent)} label="Ausgaben" color="var(--red)" />
        </div>
        <KV k="Saldo" v={fmtDM(earned - spent)} strong color={earned - spent >= 0 ? 'var(--green)' : 'var(--red)'} />
        <KV k="Eigene Spieler auf der Transferliste" v={ownListed.length} />
        {ownListed.slice(0, 3).map((p) => <PlayerRow key={p.id} p={p} value={fmtPrice(p.contract.transferValue)} color="var(--text)" onClick={() => open(p.id)} />)}
      </DashBox>

      <DashBox title="Wechsel des Vereins" icon="transfers" right={`${moves.length}`}>
        {moves.length ? moves.slice(0, 10).map(({ p, t }) => (
          <PlayerRow key={p.id + t.date} p={p} onClick={() => open(p.id)}
            sub={t.toClub === club.name ? <>von <ClubByName g={g} name={t.fromClub} /></> : <>zu <ClubByName g={g} name={t.toClub} /></>}
            value={fmtDM(t.fee)} color={t.toClub === club.name ? 'var(--red)' : 'var(--green)'} />
        )) : <Empty icon="transfers">Noch keine Wechsel.</Empty>}
      </DashBox>
      {modal}
      {talk.modal}
    </DashPage>
  );
}
