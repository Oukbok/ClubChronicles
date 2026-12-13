// Reiter „Details“ (Wahl Pascal 13.12.2026, Mockup Runde 2 „Drei Karten“): Fotokopf mit Verfügbarkeit,
// Sperre, Karten, Frische und Fitness; darunter Einsatz, Belastung (Kästchen) und Training (zusätzliche
// Position als Navy-Auswahl, nur eigener Kader). Die Krankenakte folgt darunter (Reiter scrollt).
import { recurWord, treatmentOf } from '../../engine/injuries';
import { useRef, useState } from 'react';
import type { Player, Position } from '../../types';
import { useClubProfile } from '../club/ClubLink';
import { POSITION_NAMES_DE, positionSuitability } from '../../engine/positions';
import { rankedPositions, setTrainingPosition, skillOf, TRAIN_CAP } from '../../engine/positionSkill';
import { InfoTip } from '../../ui/InfoTip';
import { fitness100, freshness100, statusLevel, statusWord } from '../status';
import { hiddenFor } from '../../game/hiddenTraits';
import { LevelBoxes } from '../../ui/StepBoxes';
import { LEVEL_WORDS, levelOf } from '../../data/characterWords';
import { streaks } from './StatsTab';
import { KV, Sec, TabFirst, TabStage } from './TabStage';
import { attrSpan, spanText } from '../../game/knowledge';
import { AVAIL_DE, INJURY_SEV_DE, INJURY_TYPE_DE, Line, Section, utcDate } from './shared';
import { isRetired } from '../../game/formerProfile';
import Select from '../../ui/Select';

/** Saison zu einem Datum (Juli–Juni), z. B. „1978/79“. */
export function seasonOfDate(iso: string): string {
  const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7));
  const s = m >= 7 ? y : y - 1;
  return `${s}/${String((s + 1) % 100).padStart(2, '0')}`;
}

const weeksText = (days: number) => (days >= 14 ? `${Math.round(days / 7)} Wochen` : `${days} Tag${days === 1 ? '' : 'e'}`);

/** Training: zusätzliche Position als Navy-Auswahl (keine Formular-Kreise). */
function TrainCard({ p, onChange }: { p: Player; onChange: () => void }) {
  const g = useClubProfile()?.game;
  const [, force] = useState(0);
  const today = g?.calendar.currentDate;
  if (!today) return null;
  const train = p.positionSkill?.train ?? null;
  const options = rankedPositions(p, positionSuitability).filter((r) => r.pos !== p.naturalPosition && r.skill < TRAIN_CAP).slice(0, 8);
  const set = (v: Position | null) => { setTrainingPosition(p, v, today); force((n) => n + 1); onChange(); };
  return (
    <div className="ptb-card">
      <Sec t={<>Training<InfoTip k="positionstraining" /></>} r="Zusätzliche Position" />
      <div className="ptb-picks" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <button type="button" className={`ptb-pick${train ? '' : ' on'}`} onClick={() => set(null)}><b>keine</b><span>gelernte Positionen</span></button>
        {options.map((o) => (
          <button key={o.pos} type="button" className={`ptb-pick${train === o.pos ? ' on' : ''}`} onClick={() => set(o.pos)} title={POSITION_NAMES_DE[o.pos]}>
            <b>{o.pos}</b><span>Vertrautheit {Math.round(o.skill)}</span>
          </button>
        ))}
      </div>
      {train && <div className="ptb-note">Training allein bringt die Vertrautheit als {POSITION_NAMES_DE[train]} bis {TRAIN_CAP}, den Rest holt er sich in Spielen.</div>}
    </div>
  );
}

/** Belastung als Kästchen (Wunsch Pascal: gestufte Angaben als Kästchen). */
function StepRow({ label, level, word }: { label: string; level: number | null; word: string }) {
  return <div className="ptb-step"><span>{label}</span><LevelBoxes level={level} /><small>{word}</small></div>;
}

export default function DetailsTab({ p, onChange }: { p: Player; onChange: () => void }) {
  const g = useClubProfile()?.game;
  const inj = p.injury;
  // Diagnose aus dem Verletzungskatalog: Behandlung der Epoche (engine/injuries.ts).
  const care = inj && g ? treatmentOf(inj, Number(g.calendar.currentDate.slice(0, 4))) : undefined;
  const hist = [...(p.history?.injuries ?? [])].reverse();
  const total = hist.reduce((a, h) => a + h.days, 0);
  const mine = !!g && p.clubId === g.managedClubId && !p.isYouth && !isRetired(p);
  const fr = freshness100(p), fi = fitness100(p);
  const kraft = attrSpan(p, 'strength');
  const hid = hiddenFor(g, p, 'verletzung');
  const st = streaks(g, p);
  const t = g?.clubs[p.clubId]?.tactics;
  const xi = t ? (t.lineupMap && Object.keys(t.lineupMap).length ? Object.values(t.lineupMap) : t.startingXI) : [];
  const roles = t ? [t.captainId === p.id && 'Kapitän', t.penaltyTakerId === p.id && 'Elfmeter',
    t.freeKickTakerId === p.id && 'Freistöße', t.cornerTakerId === p.id && 'Ecken'].filter(Boolean) as string[] : [];
  const pos = t?.assignedPositions?.[p.id];
  const s = p.seasonStats;
  const last = hist[0];
  const krankenakte = useRef<HTMLDivElement>(null);
  const status = AVAIL_DE[p.availability];
  const stage = (
    <TabStage p={p} motif={inj ? 'verletzung' : 'training'} pos="center 30%" cap={`Verfügbarkeit · ${mine ? 'Trainerteam' : 'Einschätzung'}`} title={status}
      figs={[
        { l: 'Sperre', v: p.suspensionMatches > 0 ? `${p.suspensionMatches} Sp.` : 'keine' },
        { l: 'Gelbe Karten', v: p.yellowCardCount, s: 'Konto' },
        { l: 'Frische', v: fr, s: statusWord('frische', statusLevel('frische', fr)) },
        { l: 'Fitness', v: fi, s: statusWord('fitness', statusLevel('fitness', fi)) },
      ]}
      sub={inj ? `${inj.description || INJURY_TYPE_DE[inj.type]} (${INJURY_SEV_DE[inj.severity]})${care ? ` · ${care.name}` : ''} · zurück voraussichtlich ${utcDate(inj.expectedReturnDate)}, noch ${inj.daysRemaining} Tage${inj.code ? ` · Rückfallgefahr ${recurWord(inj)}` : ''}` : undefined} />
  );
  return (
    <TabFirst stage={stage} cols={mine ? '1fr 1fr 1.1fr' : '1fr 1fr'} more={
      <div ref={krankenakte}>
        <Section title="Krankenakte" right={hist.length ? `${hist.length} · ${total} Ausfalltage` : undefined}>
          <table className="ptb-tab">
            <thead><tr><th>Saison</th><th>Verletzung</th><th>Datum</th><th>Ort</th><th className="r">Ausfallzeit</th></tr></thead>
            <tbody>
              {hist.slice(0, 30).map((h, i) => (
                <tr key={i}>
                  <td>{seasonOfDate(h.date)}</td>
                  <td>{h.description || INJURY_TYPE_DE[h.type]} <span className="ptb-dim">· {h.recur ? 'Rückfall' : INJURY_SEV_DE[h.severity]}</span></td>
                  <td>{utcDate(h.date)}</td>
                  <td>{h.fromTraining ? 'Training' : 'Spiel'}</td>
                  <td className="r">{weeksText(h.days)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {hist.length === 0 && <div className="pp-note">Bisher keine Verletzung im Spiel.</div>}
        </Section>
      </div>
    }>
      <div className="ptb-card">
        <Sec t="Einsatz" />
        <KV rows={[
          [mine ? 'Spieltagskader' : 'Zuletzt aufgestellt', p.isYouth ? 'Jugend' : !xi.length ? 'vor dem Spiel' : xi.includes(p.id) ? `Startelf${pos ? ` als ${pos}` : ''}` : t?.substitutes.includes(p.id) ? 'Ersatzbank' : 'nicht im Kader'],
          ['Startelf (Saison)', s.appearances ? `${s.starts} von ${s.appearances}` : 'noch kein Einsatz'],
          ['Aufgaben', roles.length ? roles.join(', ') : '—'],
          ['Spiele in Folge', st.row ?? '–'],
          ['Letzte Verletzung', last ? `${utcDate(last.date)} · ${weeksText(last.days)}` : 'keine'],
        ]} />
      </div>
      <div className="ptb-card">
        <Sec t="Belastung" />
        <div className="ptb-steps">
          <StepRow label="Frische" level={statusLevel('frische', fr)} word={statusWord('frische', statusLevel('frische', fr))} />
          <StepRow label="Fitness" level={statusLevel('fitness', fi)} word={statusWord('fitness', statusLevel('fitness', fi))} />
          <StepRow label="Kraft" level={levelOf(kraft.mid)} word={LEVEL_WORDS[levelOf(kraft.mid) - 1]} />
          <StepRow label="Verletzungsanfälligkeit" level={hid.word ? 5 - hid.level : null} word={hid.word ? `${hid.word} · ${hid.source === 'Trainerteam' ? 'Ärzte' : 'Scouts'}${hid.certainty !== 'gesichert' ? `, ${hid.certainty}` : ''}` : 'noch kein Urteil'} />
        </div>
        {hist.length > 0 && <button type="button" className="ptb-btn" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
          onClick={() => krankenakte.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Krankenakte · {hist.length} Verletzung{hist.length === 1 ? '' : 'en'}</button>}
      </div>
      {mine && <TrainCard p={p} onChange={onChange} />}
    </TabFirst>
  );
}
