// Reiter „Allgemein“ (Vorbild EA Fussball Manager, Umbau Wunsch Pascal 12/2026): oben links eine halb
// breite Tabelle mit so vielen Zeilen, wie es Persönlichkeitswerte gibt (Gesprochene Sprachen mit
// Sprachkurs, Karrierephase, Merkmale, Mentor, Disziplin, Länderspiele, Halle; freie Plätze füllen
// Verletzungsanfälligkeit, Verletzungen und Höchste Stärke – Wunsch Pascal 12/2026, Mockup 4), rechts daneben die Persönlichkeit (acht Werte mit 5-Stufen-Skala, früher Reiter „Charakter“),
// Die Kacheln Alter … Form stehen seit 12/2026 als Band über volle Breite (ProfileBand.tsx, Wunsch Pascal Mockup 2).
// Darunter „Stimmen des Stabs“ (staffVoices.ts): Cheftrainer, Co-/Torwarttrainer, Kondition/Arzt je ein Satz.
// Erklärungen erscheinen nach 1 s Stillstand über einer Zeile (ui/RestTip.tsx), Texte in data/profileTips.ts.
import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Player } from '../../types';
import { useClubProfile } from '../club/ClubLink';
import { hallRecOf, hallRuf, isHallSpecialist } from '../../game/indoorRecords';
import { careerPhase, PHASE_LABEL } from '../../engine/persona';
import { fmtPrice } from '../../ui/format';
import { RestTip, type RestTipContent } from '../../ui/RestTip';
import { PERSONALITY_TIP, PROFILE_TIP } from '../../data/profileTips';
import { playerTypeLabel, utcDate } from './shared';
import { Sec, TabFirst, TabStage } from './TabStage';
import { disciplineText } from './profileData';
import { attrSpan, ovSpan, type Span } from '../../game/knowledge';
import { isGerman, t, tr } from '../../i18n';
import { hiddenFor } from '../../game/hiddenTraits';
import { peakOf } from '../../engine/teamBoost';
import { EstValue } from '../EstValue';
import { characterViewOf, type CharacterEntry, type CharacterLevel, type CharacterView } from '../../game/characterView';
import { knowWord } from '../../game/playerPool';
import { LEVEL_WORDS, levelOf } from '../../data/characterWords';
import { CharacterScale } from './CharacterScale';
import { traitsOf } from '../../engine/playerTraits';
import TraitChips from './TraitChips';
import { MENTOR_MAX_AGE, MENTOR_MIN_YOUNG } from '../../engine/characterGrowth';
import { openMentorPicker } from './MentorModal';
import { isRetired } from '../../game/formerProfile';
import { staffVoices } from './staffVoices';
import { bookLanguageCourse, canBookCourse, languageStatus, LANG_COURSE_COST } from '../../game/languages';

/** Zeilen der linken Tabelle = Anzahl der Persönlichkeitswerte (Wunsch Pascal). */
const ROWS = 7;

function sourceNote(v: CharacterView): string {
  if (v.source === 'Trainerteam') return 'Trainerteam · genau';
  const k = knowWord(v.knowledge);
  if (v.accuracy === 'genau') return `Scouts · genau (${k})`;
  if (v.accuracy === 'grob') return `Scouts · grobe Einschätzung (${k})`;
  return `Scouts · ${k}`;
}

/** Führung, Lauffreudigkeit, Aggressivität (Attribute, Spanne aus game/knowledge.ts) als Stufen-Eintrag. */
function attrEntry(label: string, s: Span, unknown: boolean): Pick<CharacterEntry, 'label' | 'level' | 'levelHi' | 'word'> {
  if (unknown) return { label, level: null, word: 'unbekannt' };
  const lo = levelOf(s.lo) as CharacterLevel, hi = levelOf(s.hi) as CharacterLevel;
  if (lo === hi) return { label, level: lo, word: LEVEL_WORDS[lo - 1] };
  return { label, level: lo, levelHi: hi, word: isGerman() ? `${LEVEL_WORDS[lo - 1]} bis ${LEVEL_WORDS[hi - 1]}` : t('{0} bis {1}', tr(LEVEL_WORDS[lo - 1]), tr(LEVEL_WORDS[hi - 1]).toLowerCase()) };
}

const MONTH = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
/** „Nov. 1985“ aus einem ISO-Datum (UTC). */
const monthYear = (iso: string) => { const d = new Date(iso); return `${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

/**
 * Freie Zeilen „Gesundheit & Höchststand“ (Wunsch Pascal 12/2026, Mockup 4): Verletzungsanfälligkeit nur als
 * Einschätzung (verdeckter Wert, game/hiddenTraits.ts), Verletzungen der Karriere (engine/history.ts, höchstens
 * 30 gemerkt) und die höchste je erreichte Stärke (engine/teamBoost.ts `peakOf`; fremde Spieler als Spanne).
 */
function healthRows(g: Parameters<typeof hiddenFor>[0], p: Player): ReactNode[] {
  const hid = hiddenFor(g, p, 'verletzung');
  const inj = p.history?.injuries ?? [];
  const last = inj[inj.length - 1];
  const peak = peakOf(p);
  const own = !!g && p.clubId === g.managedClubId;
  const ov = own ? { lo: p.overall, hi: p.overall, mid: p.overall, exact: true } as Span : ovSpan(p, g);
  const up = peak - p.overall;
  const peakS: Span = { lo: Math.min(99, ov.lo + up), hi: Math.min(99, ov.hi + up), mid: Math.min(99, ov.mid + up), exact: ov.exact };
  const at = (p.development.abilityHistory ?? []).find((h) => h.ability >= peak);
  return [
    <Row key="injp" label="Verletzungsanfälligkeit" tip={PROFILE_TIP.anfaelligkeit}>
      {hid.word ?? <span className="dim">noch kein Urteil</span>}
      <span className="dim">&nbsp;· {hid.source === 'Trainerteam' ? 'Einschätzung Ärzte' : 'Scouts'}{hid.word && hid.certainty !== 'gesichert' ? `, ${hid.certainty}` : ''}</span>
    </Row>,
    <Row key="inj" label="Verletzungen" tip={PROFILE_TIP.verletzungen}>
      {inj.length ? <>{inj.length}{inj.length >= 30 ? '+' : ''} in der Karriere<span className="dim">&nbsp;· zuletzt {monthYear(last.date)}</span></> : <span className="dim">noch keine</span>}
    </Row>,
    <Row key="peak" label="Höchste Stärke" tip={PROFILE_TIP.hoechststaerke}>
      <EstValue s={peakS} color={false} />
      <span className="dim">&nbsp;· {up > 0 ? `${at ? `erreicht ${new Date(at.date).getUTCFullYear()}, ` : ''}seitdem −${up}` : 'aktuell'}</span>
    </Row>,
  ];
}

/** Höchste Stärke, bei fremden Spielern als Spanne (Kenntnis wie die Stärke). */
function peakSpan(g: Parameters<typeof ovSpan>[1], p: Player): Span {
  const ov = ovSpan(p, g), up = peakOf(p) - p.overall;
  return { lo: Math.min(99, ov.lo + up), hi: Math.min(99, ov.hi + up), mid: Math.min(99, ov.mid + up), exact: ov.exact };
}

/** Fortschritt in der Landessprache in Worten (ohne Prozent). */
const learnWord = (x: number) => (x < 0.35 ? 'erste Brocken' : x < 0.7 ? 'Grundkenntnisse' : 'fast fließend');

export default function GeneralTab({ p }: { p: Player }) {
  const api = useClubProfile();
  const g = api?.game;
  const [, bump] = useState(0);
  // Stimmen des Stabs (Wunsch Pascal 6.12.2026, Mockup 4): nur was für die Position zählt.
  const voices = staffVoices(g, p);
  // Hallenruf (game/indoorRecords.ts): nur wer in der Halle getroffen oder gewonnen hat.
  const hr = g ? hallRecOf(g, p.id) : undefined;
  const hall = g && hr && (hr.g > 0 || hr.w > 0) ? { r: hr, ruf: hallRuf(hr) } : null;
  // Persönlichkeit: fünf Charakterwerte + Führung, Lauffreudigkeit, Aggressivität.
  const v = characterViewOf(g, p);
  const unknown = v.accuracy === 'unbekannt';
  const pers: { key: keyof typeof PERSONALITY_TIP; e: Pick<CharacterEntry, 'label' | 'level' | 'levelHi' | 'word'> }[] = [
    ...v.entries.map((e) => ({ key: e.key, e })),
    { key: 'leadership' as const, e: attrEntry('Führungsqualitäten', attrSpan(p, 'leadership'), unknown) },
    { key: 'workRate' as const, e: attrEntry('Lauffreudigkeit', attrSpan(p, 'workRate'), unknown) },
    { key: 'aggression' as const, e: attrEntry('Aggressivität', attrSpan(p, 'aggression'), unknown) },
  ];
  // Nach dem Karriereende keine Kurse/Mentoren mehr (game/formerPlayers.ts)
  const retired = isRetired(p);
  const own = !!g && p.clubId === g.managedClubId && !retired;
  const mentor = p.mentorId ? g?.players[p.mentorId] : undefined;
  const lang = languageStatus(g, p);
  const book = () => { if (g && bookLanguageCourse(g, p)) { bump((n) => n + 1); api?.onChange?.(); } };

  const rows: ReactNode[] = [
    <Row key="lang" label="Gesprochene Sprachen" tip={lang.learning
      ? { title: PROFILE_TIP.sprachen.title, text: `${lang.learning}: ${learnWord(lang.progress)}${lang.course ? `, im Sprachkurs seit ${utcDate(lang.course)}` : ''}. ${PROFILE_TIP.sprachen.text}` }
      : PROFILE_TIP.sprachen}>
      <span className="pp2-ellip">{[lang.mother, ...lang.learned].join(', ')}
        {lang.learning && <span className="dim">&nbsp;· lernt {lang.learning}{lang.course ? ' im Kurs' : ''}</span>}</span>
      {own && canBookCourse(g, p) && (
        <button type="button" className="b3 b3-s pp2-rowbtn" onClick={book} title={`Kostet einmalig ${fmtPrice(LANG_COURSE_COST)}`}>Sprachkurs</button>
      )}
    </Row>,
    <Row key="phase" label="Karrierephase" tip={PROFILE_TIP.karrierephase}>{PHASE_LABEL[careerPhase(p)]}</Row>,
    // Merkmale (engine/playerTraits.ts): fremde Spieler erst, wenn das Scouting ihn etwas kennt; Erklärung je Merkmal nach 1 s.
    <Row key="traits" label="Merkmale">{unknown ? <span className="dim">unbekannt</span> : <TraitChips list={traitsOf(p)} />}</Row>,
  ];
  if (own && p.age <= MENTOR_MAX_AGE && p.age >= MENTOR_MIN_YOUNG) rows.push(
    <Row key="mentor" label="Mentor" tip={PROFILE_TIP.mentor}>
      <span className="pp2-ellip">{mentor ? mentor.fullName : <span className="dim">keiner</span>}</span>
      <button type="button" className="b3 b3-s pp2-rowbtn" onClick={() => openMentorPicker(p.id)}>{mentor ? 'Ändern' : 'Zuweisen'}</button>
    </Row>,
  );
  rows.push(<Row key="disc" label="Disziplin" tip={PROFILE_TIP.disziplin}>{disciplineText(p)}</Row>);
  if (p.intl?.caps) rows.push(<Row key="intl" label="Länderspiele" tip={PROFILE_TIP.laenderspiele}>{p.intl.caps} · {p.intl.goals} Tore{p.intl.tourn?.length ? <span className="dim"> · {p.intl.tourn.map((x) => `${x.t} (${x.res})`).join(', ')}</span> : null}</Row>);
  for (const r of healthRows(g, p).slice(0, 2)) if (rows.length < ROWS) rows.push(r);

  // Fotokopf (Wahl Pascal 13.12.2026, Mockup Runde 2 „Allgemein 01“): Spielertyp, Sprachen, Höchste Stärke und
  // je nach Spieler Halle/Länderspiele/Verletzungen; darunter ein Satz des Cheftrainers.
  const year = Number((g?.calendar.currentDate ?? '1975').slice(0, 4));
  const peak = peakOf(p), up = peak - p.overall;
  const peakAt = (p.development.abilityHistory ?? []).find((h) => h.ability >= peak);
  const inj = p.history?.injuries ?? [];
  const fourth = hall ? { l: 'Halle', v: `${hall.r.g} Tore`, s: `${isHallSpecialist(g!, p.id) ? 'Hallenspezialist · ' : ''}Hallenruf ${hall.ruf}` }
    : p.intl?.caps ? { l: 'Länderspiele', v: p.intl.caps, s: `${p.intl.goals} Tore` }
    : { l: 'Verletzungen', v: inj.length, s: inj.length ? `zuletzt ${monthYear(inj[inj.length - 1].date)}` : 'noch keine' };
  const head = voices[0];
  const rest = voices.slice(1);
  const stage = (
    <TabStage p={p} motif="zweikampf" small pos="center 30%"
      cap={`${PHASE_LABEL[careerPhase(p)]}${p.age ? ` · ${p.age} Jahre` : ''}`}
      figs={[
        { l: 'Spielertyp', v: playerTypeLabel(p, year, !unknown) },
        { l: 'Sprachen', v: [lang.mother, ...lang.learned].slice(0, 2).join(', '), s: lang.learning ? `lernt ${lang.learning}` : undefined },
        { l: 'Höchste Stärke', v: own ? peak : <EstValue s={peakSpan(g, p)} color={false} />, s: up > 0 ? `${peakAt ? `${new Date(peakAt.date).getUTCFullYear()}, ` : ''}seitdem −${up}` : 'aktuell' },
        fourth,
      ]}
      sub={head ? <>„{head.text}“ – {head.name ? `${head.name}, ` : ''}{head.role}</> : undefined} />
  );

  return (
    <TabFirst stage={stage} cols="minmax(0,1.35fr) minmax(0,1fr)">
      <div className="ptb-col">
        <Sec t="Persönlichkeit" r={sourceNote(v)} />
        <div className="ptb-pers">
          {pers.map(({ key, e }) => (
            <RestTip key={key} className="chs-row" tip={{ title: e.label, text: PERSONALITY_TIP[key] }}>
              <span className="chs-lbl">{e.label}</span>
              <CharacterScale e={e} />
              <span className={`chs-word${e.level == null ? ' none' : ''}`}>{e.word}</span>
            </RestTip>
          ))}
        </div>
        {rest.length > 0 && <>
          <Sec t="Stimmen des Stabs" r={own ? undefined : 'Einschätzung von außen'} />
          <div className="ptb-voices">
            {rest.map((x) => <span key={x.role}><span className="ptb-dim">{x.role} ·</span> {x.text}</span>)}
          </div>
        </>}
      </div>
      <div className="ptb-col scroll">
        <Sec t="Spielerdaten" />
        <div className="pp-list pp2-gen-list ptb-genlist">{rows}</div>
      </div>
    </TabFirst>
  );
}

function Row({ label, tip, children }: { label: string; tip?: RestTipContent; children: ReactNode }) {
  return <RestTip className="pp-line pp2-row" tip={tip}><span className="pp-line-lbl">{label}</span><span>{children}</span></RestTip>;
}
