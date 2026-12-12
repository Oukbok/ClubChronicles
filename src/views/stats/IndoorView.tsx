import { useState } from 'react';
import { ClubLink } from '../../components/club/ClubLink';
import {
  INDOOR_LAST_WINTER, MASTERS_TEAMS,
  mastersTv, mastersVenue, winterYearOf,
} from '../../data/indoorHistory';
import { INDOOR_SQUAD_LABEL, IndoorMatch, winnerOf } from '../../engine/indoor';
import { MastersBox } from './indoor/MastersBox';
import { TeamName } from './competition/parts';
import { HallOfKingsBox } from './indoor/HallOfKingsBox';
import { mastersScoring } from '../../game/indoorMasters';
import { indoorPhaseFor, revivalNote } from '../../game/indoorMode';
import { allTournaments, mastersPrize, indoorName, indoorShort, setOwnIndoorDecision } from '../../game/indoorGame';
import { Game, homeCountryKey, homeCountryOf } from '../../game/state';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { abroadFor } from '../../data/indoorAbroad';
import { IndoorFlag } from '../../screens/indoor/IndoorFlag';
import { IndoorDecision, IndoorTournament, indoorState } from '../../game/winterShared';
import { DashBox, DashPage, Empty, KV, Meter } from '../../ui/DashPage';
import { fmtDM, fmtDay } from '../../ui/format';

// =============================================================================
// HALLE — Hallenturniere der Winterpause, Masters-Wertung (indoor/MastersBox.tsx), Hallen-Masters (1976–2004),
// Masters-Siegerliste | Hallenkönige (indoor/HallOfKingsBox.tsx)
// Spielablauf: game/indoorGame.ts · Historie: data/indoorHistory.ts
// =============================================================================
const PHASE_TEXT: Record<string, string> = {
  invitational: 'Einladungsturniere ohne Endrunde – Budenzauber mit den Profis der 1. Liga in vollen Hallen.',
  masters: 'Hallenpokal: Qualifikationsturniere, Wertung nach Durchschnittspunkten, die Besten spielen das Hallenfinale.',
  regional: 'Nach dem Aus des Hallenfinales laufen nur noch ein paar regionale Turniere aus.',
  none: 'Keine Hallenturniere mit Profis.',
};

const STAGE: Record<string, string> = { A: 'Gr. A', B: 'Gr. B', SF: 'HF', P3: 'P3', F: 'Finale' };

export function IndoorView({ g, onChange }: { g: Game; onChange: () => void }) {
  const st = indoorState(g);
  const cur = st.current?.season === g.season ? st.current : undefined;
  const wy = winterYearOf(g.season);
  const phase = cur?.phase ?? (homeCountryOf(g) === 'ger' ? indoorPhaseFor(g, wy) : 'none');
  const lateNote = homeCountryOf(g) === 'ger' ? revivalNote(g, wy) : null;
  const mid = g.managedClubId;
  const list = allTournaments(cur).sort((a, b) => a.date.localeCompare(b.date));
  const [selId, setSelId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const sel = list.find((t) => t.id === selId) ?? cur?.masters ?? [...list].reverse().find((t) => t.done) ?? list[0];
  const today = g.calendar.currentDate;

  const decide = (t: IndoorTournament, d: IndoorDecision) => { setNote(setOwnIndoorDecision(g, t.id, d)); onChange(); };

  const ownLabel = (t: IndoorTournament) => {
    if (t.own === undefined) return null;
    if (t.own === null) return <span style={{ color: 'var(--accent-fg)' }}>Einladung offen</span>;
    if (t.own === 'decline') return <span className="muted">abgesagt</span>;
    return <span style={{ color: 'var(--green)' }}>Zusage</span>;
  };

  // Reale Sieger nur bis zum aktuellen Winter (keine Vorschau auf die Zukunft).
  const title = (id: string) => st.titles[id] ?? 0;
  const homeKey = homeCountryKey(g);
  const abroadN = cur?.abroad?.length ?? abroadFor(wy).length;
  const ownPhaseStatus = phase === 'none'
    ? (homeCountryOf(g) !== 'ger'
      ? (abroadN ? 'Hallenturniere in deinem Heimatland und bei den Nachbarn: Einladungsturniere ohne Endrunde (Wettbewerbe › Halle, Turniere im Ausland).' : 'In diesem Winter gibt es keine Hallenturniere mit Profis.')
      : lateNote ?? (wy > INDOOR_LAST_WINTER ? `Seit ${INDOOR_LAST_WINTER + 1} keine Hallenturniere mehr in Deutschland${abroadN ? ' – im Ausland laufen noch einzelne Turniere' : ''}` : 'Noch keine Hallensaison'))
    : lateNote && phase !== 'masters' ? lateNote
    : phase === 'masters' && mastersScoring() === 'place'
      ? 'Hallenpokal: Qualifikationsturniere, Wertung nach Platzierungspunkten (Einstellung), die Besten spielen das Hallenfinale.'
      : PHASE_TEXT[phase];

  return (
    <DashPage>
      <DashBox title={`Hallenwinter ${g.season}`} icon="kalender" span={2}
        right={cur?.phase && cur.phase !== 'none' ? `${list.filter((t) => t.done).length}/${list.length} gespielt` : undefined}>
        {!list.length ? (
          <Empty icon="kalender">{phase === 'none'
            ? (wy > INDOOR_LAST_WINTER && !abroadN ? (lateNote ?? 'Der Hallenfußball mit Profis ist Geschichte – die Winterpause gehört dem Trainingslager.') : abroadN ? 'Die Einladungen für die Hallenturniere kommen Anfang November.' : 'Hallenturniere gibt es in dieser Saison nicht.')
            : 'Die Einladungen für die Hallenturniere kommen Anfang November.'}</Empty>
        ) : list.map((t) => {
          const mine = t.own !== undefined;
          const editable = mine && !t.done && t.date > today;
          return (
            <div key={t.id} className={`dlist-row dl-fix clickable ${sel?.id === t.id ? 'win-sel' : ''}`} onClick={() => setSelId(t.id)}>
              <span className="meta" style={{ minWidth: 72 }}>{fmtDay(t.date)}{t.days > 1 ? ' +1' : ''}</span>
              <span className="grow">
                {t.kind === 'abroad' && t.cc && t.cc !== homeKey && <span className="ix-flag"><CountryFlag country={t.cc} height={12} /></span>}
                <b>{t.kind === 'masters' || t.kind === 'abroad' ? t.name : t.city}</b>
                <span className="muted"> · {t.kind === 'abroad' ? `${t.hall}, ${t.city}` : t.hall}{t.kind !== 'masters' ? ` · ${t.clubIds.map((id) => indoorShort(g, id)).join(', ')}` : ''}</span>
              </span>
              {mine && <span className="mini nowrap">{ownLabel(t)}</span>}
              {editable && (
                <span className="dbtnrow" onClick={(e) => e.stopPropagation()}>
                  <button className={`rad ${t.own && t.own !== 'decline' ? 'on' : ''}`} title="Den Hallenkader stellst du am Turniertag zusammen" onClick={() => decide(t, 'mix')}>Zusage</button>
                  <button className={`rad ${t.own === 'decline' ? 'on' : ''}`} onClick={() => decide(t, 'decline')}>Absage</button>
                </span>
              )}
              {t.done && t.result && <span className="meta">Sieger <b>{indoorShort(g, t.result.ranking[0])}</b>{t.result.ranking.includes(mid) ? ` · ihr: ${t.result.ranking.indexOf(mid) + 1}.` : ''}</span>}
            </div>
          );
        })}
        {note && <div className="dnote mt8" style={{ color: 'var(--accent-fg)' }}>{note}</div>}
      </DashBox>

      <DashBox title="Hallenfußball" info="halle" icon="trophy" right={phase === 'masters' ? `Endrunde ${wy}` : undefined}>
        <div className="dnote" style={{ marginBottom: 8 }}>{ownPhaseStatus}</div>
        {phase === 'masters' && (
          <>
            <KV k="Endrunde" v={<span data-nolink>{`${mastersVenue(wy).hall}, ${mastersVenue(wy).city}`}</span>} />
            <KV k="Teilnehmer" v={`${MASTERS_TEAMS} Beste der Tour`} />
            <KV k="Antrittsgeld" v={mastersPrize(wy).start ? fmtDM(mastersPrize(wy).start) : 'keines'} />
            <KV k="Siegprämie" v={fmtDM(mastersPrize(wy).winner)} />
            <KV k="Fernsehen" v={mastersTv(wy)} />
          </>
        )}
        <KV k="Hallenfinal-Titel (dein Verein)" v={String(title(mid))} />
        <KV k="Turniersiege (dein Verein)" v={String(st.wins[mid] ?? 0)} />
        {/* Verständlicher (Wunsch Pascal): wer Einladungen absagt, verärgert die Veranstalter und wird seltener eingeladen. */}
        <Meter label="Verärgerte Veranstalter (durch deine Absagen)" value={Math.min(100, st.snub * 33)} color="var(--red)" text={st.snub >= 2 ? 'du wirst seltener eingeladen' : st.snub > 0 ? 'leicht verärgert – noch folgenlos' : 'alle zufrieden'} />
        <div className="dnote mt8">Plus: Antrittsgeld, Fans, Spielpraxis für Reservisten, Moral bei Titeln. Minus: harter Boden und Bande (Verletzungen), müde Spieler, kürzere Pause, Konflikt mit dem Trainingslager.</div>
      </DashBox>

      <MastersBox g={g} st={st} cur={cur} wy={wy} />

      <DashBox title={!sel ? 'Turnier' : sel.kind === 'masters' || sel.kind === 'abroad' ? sel.name : `Turnier ${sel.city} ${fmtDay(sel.date)}`} icon="matchball">
        {!sel ? <Empty icon="matchball">Kein Turnier ausgewählt.</Empty> : !sel.done || !sel.result ? (
          <>
            <div className="dnote" data-nolink>{fmtDay(sel.date)} · {sel.hall}, {sel.city}</div>
            <div className="dsec">Teilnehmer</div>
            {sel.clubIds.length ? sel.clubIds.map((id) => (
              <div key={id} className="dlist-row"><span className="grow ind-team"><IndoorFlag g={g} id={id} /><TeamName g={g} id={id} season={g.season} size={22} /></span>
                <span className="meta">{id === mid ? (sel.own === 'decline' ? 'abgesagt' : sel.own ? (sel.ownIds?.length ? 'eigene Auswahl' : 'zugesagt') : 'offen') : sel.squads[id] ? INDOOR_SQUAD_LABEL[sel.squads[id]] : ''}</span></div>
            )) : <div className="dnote">Das Teilnehmerfeld steht nach der letzten Qualifikation fest.</div>}
          </>
        ) : (
          <>
            {sel.result.tables.map((tb, gi) => (
              <div key={gi}>
                <div className="dsec">Gruppe {gi === 0 ? 'A' : 'B'}</div>
                {tb.map((r) => (
                  <div key={r.id} className={`dlist-row ${r.id === mid ? 'win-me' : ''}`}>
                    <span className="grow ind-team"><IndoorFlag g={g} id={r.id} /><TeamName g={g} id={r.id} season={g.season} size={20} /></span><span className="meta">{r.gf}:{r.ga}</span><b>{r.pts}</b>
                  </div>
                ))}
              </div>
            ))}
            <div className="dsec">K.-o.-Runde</div>
            {sel.result.matches.filter((m) => m.stage !== 'A' && m.stage !== 'B').map((m, i) => <MatchLine key={i} g={g} m={m} mid={mid} />)}
          </>
        )}
      </DashBox>

      <HallOfKingsBox g={g} st={st} />
    </DashPage>
  );
}

function MatchLine({ g, m, mid }: { g: Game; m: IndoorMatch; mid: string }) {
  const w = winnerOf(m);
  return (
    <div className={`dlist-row ${m.a === mid || m.b === mid ? 'win-me' : ''}`}>
      <span className="meta" style={{ minWidth: 48 }}>{STAGE[m.stage]}</span>
      <span className="grow"><IndoorFlag g={g} id={m.a} /><span style={{ fontWeight: w === m.a ? 800 : 400 }}>{indoorShort(g, m.a)}</span> – <IndoorFlag g={g} id={m.b} /><span style={{ fontWeight: w === m.b ? 800 : 400 }}>{indoorShort(g, m.b)}</span></span>
      <b>{m.ga}:{m.gb}</b>{m.pa != null && <span className="meta">({m.pa}:{m.pb} NM)</span>}
    </div>
  );
}
