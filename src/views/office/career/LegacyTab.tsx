// =============================================================================
// Privat › Karriere, Reiter „Vermächtnis“ (Generationswechsel 2, game/legacy/generations.ts) im Foto-Stil
// (Wahl Pascal 13.12.2026, Mockup runde3/runde2 Vermächtnis 01 „Vitrine statt Kandidaten“):
// oben die Fotobühne mit dem Vermächtnis-Wert und seiner Rechnung (Wunsch Pascal: „was bedeutet die 376?“),
// rechts die Bilanz, unten die Vitrine in zwei Reihen und eine kleine Nachfolge mit gleich großen,
// nicht beschnittenen Gesichtern. CSS: styles/28-legacy.css
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../../game/state';
import type { Player } from '../../../types';
import {
  LEGACY_REP_MAX, MIN_HANDOVER_AGE, handOverTo, legacyGens, tenureStart, legacyScore, managerAge, managerName, successors,
  type Successor, type SuccessorKind,
} from '../../../game/legacy/generations';
import type { CareerData } from '../../../game/managerView';
import type { TrophyEntry, TrophyShape } from '../../../game/trophyCabinet';
import { trophyPhoto } from '../../../data/trophyImages';
import { ensureStaff } from '../../../game/staffGame';
import PlayerAvatar from '../../../components/PlayerAvatar';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { PhotoFigure, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { t as tt, tr } from '../../../i18n';
import { ppgText, wdlText } from './parts';

const KIND_DE: Record<SuccessorKind | 'start', string> = {
  start: 'Spielstart', kind: 'eigenes Kind', cotrainer: 'Co-Trainer', legende: 'Vereinslegende', extern: 'von außen',
};
const FACE = 96;
const SLOTS = 4;
const endYear = (season: string) => (season.includes('/') ? String(Number(season.slice(0, 4)) + 1) : season.slice(0, 4));

interface Shelf { title: string; n: number; shape: TrophyShape; years: string[] }
/** Titel für die Vitrine: je Titelart einmal, mit Jahren; Jugendtitel zusammengefasst am Ende. */
function shelves(titles: TrophyEntry[]): Shelf[] {
  const m = new Map<string, Shelf>();
  for (const e of titles) {
    const key = e.cat === 'jugend' ? 'jugend' : e.kind === 'staffel' || e.kind === 'aufstieg' ? e.kind : e.title;
    const label = e.cat === 'jugend' ? 'Jugendtitel' : e.kind === 'staffel' ? 'Staffelsieg' : e.kind === 'aufstieg' ? 'Aufstieg' : e.title;
    const x = m.get(key) ?? { title: label, n: 0, shape: e.shape, years: [] };
    x.n++; x.years.push(endYear(e.season)); m.set(key, x);
  }
  const list = [...m.values()];
  const youth = list.filter((x) => x.title === 'Jugendtitel');
  return [...list.filter((x) => x.title !== 'Jugendtitel').sort((a, b) => b.n - a.n), ...youth];
}
const lastOf = (a: string[]) => [...a].sort()[a.length - 1] ?? '';
const yearsLine = (s: Shelf) => (s.title === 'Jugendtitel' ? tt('zuletzt {0}', lastOf(s.years))
  : s.n <= 3 ? [...s.years].sort().join(' · ') : tt('zuletzt {0}', lastOf(s.years)));

export function LegacyTab({ g, d, onChange }: { g: Game; d: CareerData; onChange?: () => void }) {
  const [pick, setPick] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [fb, setFb] = useState('');
  const s = legacyScore(g);
  const age = managerAge(g);
  const able = successors(g);
  const list = (able.length ? able : successors(g, true)).slice(0, SLOTS);
  const gens = legacyGens(g);
  const bonus = Math.min(LEGACY_REP_MAX, Math.round(s.total / 60));
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const all = d.totals.all;
  const shelf = shelves(d.titles);
  const titleCount = d.titles.filter((t) => t.cat !== 'jugend').length;
  const cols = Math.max(4, Math.ceil(shelf.length / 2));
  const chosen = able.find((x) => `${x.kind}:${x.ref}` === pick);
  const staff = ensureStaff(g);
  const former = (g as { former?: { p?: Record<string, Player> } }).former?.p ?? {};
  const faceOf = (x: Successor) => {
    if (x.kind === 'cotrainer') { const m = staff.find((z) => z.id === x.ref); if (m) return <PlayerAvatar player={m as unknown as Player} size={FACE} staff year={year} />; }
    if (x.kind === 'legende' && former[x.ref]) return <PlayerAvatar player={former[x.ref]} size={FACE} year={year} />;
    return <PlayerAvatar player={{ id: x.ref, fullName: x.name } as Player} size={FACE} staff year={year} />;
  };
  const rows: [string, string][] = [
    ['Pflichtspiele', d.tally.n ? d.tally.n.toLocaleString('de-DE') : '–'],
    ['Siege · Remis · Niederlagen', wdlText(all)],
    ['Punkte je Spiel', ppgText(all)],
    ['Saisonziele erreicht', d.goalsJudged ? tt('{0} von {1}', d.goalsOk, d.goalsJudged) : '–'],
    ...d.records.slice(0, 3).map((r) => [tr(r.k), tr(r.v)] as [string, string]),
  ];
  return (
    <DashPage className="car-page leg2-page">
      <DashBox title="Vermächtnis" bare span={2} className="pk-box" info="vermaechtnis">
        <PhotoStage src={photoFor(year, { news: ['chronicle'] }, `legacy|${g.managedClubId}`)} shade="left" className="leg2-stage"
          cap={tt('Vermächtnis-Wert · {0} · seit {1}', managerName(g), tenureStart(g).slice(0, 4))} title={s.total}>
          <div className="pk-figs">
            <PhotoFigure label="Saisons im Amt" value={s.seasons * 3} sub={tt('{0} Saisons × 3', s.seasons)} />
            <PhotoFigure label="Erinnerungsstücke" value={s.piecePts * 5} sub={tt('{0} Stücke, Wert {1} × 5', s.pieces, s.piecePts)} />
            <PhotoFigure label="Sammelalbum" value={s.players} sub={tt('{0} Spieler × 1', s.players)} />
          </div>
          <span className="pk-sub leg2-why">
            {tt('Der Vermächtnis-Wert misst, was du dem Verein hinterlässt: Jahre im Amt, Erinnerungsstücke im Vereinsmuseum und Spieler in deinem Sammelalbum.')}
            {' '}{bonus > 0 ? tt('Übergibst du den Verein, startet dein Nachfolger mit +{0} Ansehen (je 60 Punkte +1, höchstens +{1}).', bonus, LEGACY_REP_MAX)
              : tt('Ab 30 Punkten erbt dein Nachfolger Ansehen (je 60 Punkte +1, höchstens +{0}).', LEGACY_REP_MAX)}
          </span>
        </PhotoStage>
      </DashBox>

      <DashBox title="Bilanz" right={titleCount ? tt('{0} Titel', titleCount) : undefined} className="leg2-rec">
        <div className="leg2-rows">{rows.map(([k, v]) => <div key={k} className="leg2-row"><span>{k}</span><b>{v}</b></div>)}</div>
      </DashBox>

      <DashBox title="Vitrine" bare span={2} className="leg2-vitrine">
        {shelf.length ? (
          <div className="leg2-shelf" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {shelf.map((x) => {
              const img = trophyPhoto(x.shape);
              return (
                <div key={x.title} className="leg2-trophy">
                  <span className="leg2-img">{img && <img src={img} alt="" />}</span>
                  <b>{x.n}×</b>
                  <span><em>{x.title}</em>{yearsLine(x)}</span>
                </div>
              );
            })}
          </div>
        ) : <div className="leg2-empty">{tt('Noch kein Titel in deiner Amtszeit. Jeder Pokal bekommt hier seinen Platz.')}</div>}
      </DashBox>

      <DashBox title="Nachfolge" info="nachfolge" right={able.length ? tt('{0} bereit', able.length) : tt('ab {0}', MIN_HANDOVER_AGE)} className="leg2-succ">
        <div className="leg2-faces">
          {Array.from({ length: SLOTS }, (_, i) => {
            const x = list[i];
            if (!x) return <div key={i} className="leg2-face empty"><span className="leg2-ph" /><b>{i === 0 ? 'Dein Kind' : '–'}</b><i>{i === 0 ? 'noch keins' : ''}</i></div>;
            const key = `${x.kind}:${x.ref}`;
            const can = able.some((y) => `${y.kind}:${y.ref}` === key);
            return (
              <button key={key} type="button" className={`leg2-face ${pick === key ? 'on' : ''}`} disabled={!can} title={x.why}
                onClick={() => { setPick(key); setConfirm(false); }}>
                <span className="leg2-pic">{faceOf(x)}</span>
                <b>{x.name}</b><i>{KIND_DE[x.kind]} · {x.age}</i>
              </button>
            );
          })}
        </div>
        {chosen ? (
          <div className="leg2-act">
            {confirm
              ? <button type="button" className="b3 b3-primary" onClick={() => { setFb(handOverTo(g, chosen)); setPick(''); setConfirm(false); onChange?.(); }}>{tt('Ja, an {0} übergeben', chosen.name)}</button>
              : <button type="button" className="b3" onClick={() => setConfirm(true)}>{tt('Verein an {0} übergeben', chosen.name)}</button>}
          </div>
        ) : null}
        <div className="dnote">{fb || (able.length ? tt('Wähle einen Nachfolger. Du spielst als er weiter: neuer Name, neues Alter, derselbe Verein.')
          : tt('Übergabe ab {0} – du bist {1}. Bis dahin siehst du, wer infrage käme.', MIN_HANDOVER_AGE, age))}</div>
        <div className="leg2-gens">
          <div className="leg2-row"><span>{tt('Erbe für den Nachfolger')}</span><b>{bonus > 0 ? tt('+{0} Ansehen', bonus) : tt('noch keins')}</b></div>
          <div className="leg2-row"><span>{tt('Generation')}</span><b>{gens.length + 1}</b></div>
        </div>
        {gens.length > 0 && <div className="leg2-gens">
          {gens.map((x) => <div key={x.from + x.n} className="leg2-row"><span>{x.n} · {x.from.slice(0, 4)}–{x.to.slice(0, 4)}</span><b>{x.score}</b></div>)}
        </div>}
      </DashBox>
    </DashPage>
  );
}
