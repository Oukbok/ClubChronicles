import Icon from '../components/Icon';
import { applyDataset, setCrestDate } from '../data/dataset/apply';
import { activeDatasetIdCached, cachedDataset } from '../data/dataset/storage';
import { AppSettings } from '../engine/save';
import { createNewGame } from '../game/newGame';
import type { Game } from '../game/state';
import { NewGameOptions } from '../types';
import { useEffect, useMemo, useState } from 'react';
import { NewGameDraft, NEW_GAME_SPEED_MS, allPreviewClubs, careerOffers, fullName, gameOptions, managerProfile, nameOk } from './newgame/draft';
import { PersonTabs, StepPlayers, personDefaults, splitPersonal } from './newgame/multiplayer';
import { StepCharacter } from './newgame/StepCharacter';
import { StepRealism } from './newgame/StepRealism';
import { StepEpoch } from './newgame/StepEpoch';
import { StepCountry } from './newgame/StepCountry';
import { StepClub } from './newgame/StepClub';
import { StepNation } from './newgame/StepNation';
import { StepOptions } from './newgame/StepOptions';
import { StepSkills } from './newgame/StepSkills';
import { StepWelcome } from './newgame/StepWelcome';
import { leaguePreview, leaguesFor, sortClubs } from './newgame/clubPreview';
import { playableCountries } from '../game/worldCompose';
import { seasonLabelOf } from '../data/world/countries';
import { jobNationFor } from '../game/national/jobNations';

// -----------------------------------------------------------------------------
// NEUES SPIEL — Spielstart (Wunsch Pascal 11/2026: „Lust auf das Spiel machen“), Schritte:
//   1. Epoche  2. Charakter  3. Fähigkeiten  4. Realismus  5. Land  6. Verein  (Nationalteam)  7. Feinschliff  8. Anpfiff
//   (Wunsch Pascal 11.12.2026: Startjahr wieder zuerst – Geburtsjahre, Vereine, Länder richten sich danach;
//   Fähigkeiten direkt nach dem Charakter.) Geht man zurück zur Epoche, verschiebt `chooseYear` das Geburtsjahr
//   (Alter bleibt) und verwirft Herzens-/„Niemals“-Verein, die es im gewählten Jahr nicht gibt.
//   Schwierigkeit wählt man schon bei den Fähigkeiten (Startpunkte hängen daran), im Feinschliff erneut änderbar.
//   Fähigkeiten nur mit Verein: wählt man im Schritt Verein „Nur Nationaltrainer“, fällt der (schon erledigte) Schritt weg –
//   deshalb merkt sich der Assistent den Schritt über seine Kennung, nicht über die Nummer.
// „Nationalteam“ nur mit „Zusätzlich Nationaltrainer“ (Schalter im Schritt Verein) bzw. im Modus „Nur Nationaltrainer“. Simulationstiefe gibt es nicht:
// Die volle Welt kostet je Spieltag nur Millisekunden (Messung docs/research/newgame-start.md).
// Spieltempo ist nicht wählbar (800 ms, im Spiel unter Einstellungen änderbar).
// Im letzten Schritt wird die Spielwelt erzeugt; „Karriere starten“ übernimmt genau dieses Spiel.
// -----------------------------------------------------------------------------
export type { NewGameDraft } from './newgame/draft';

type StepId = 'players' | 'character' | 'realism' | 'epoch' | 'country' | 'club' | 'nation' | 'options' | 'skills' | 'welcome';
type StepDef = { id: StepId; label: string; title: string; lead: string };
function stepsFor(year: number, national: boolean, career: boolean, natOnly = false, multi = false): StepDef[] {
  const se = seasonLabelOf(year);
  const all: StepDef[] = [
    { id: 'epoch', label: 'Epoche', title: 'Wann beginnst du?', lead: 'Jede Zeit hat ihre Regeln. Wähle dein Startjahr.' },
    { id: 'character', label: 'Charakter', title: 'Wer bist du?', lead: 'Name, Herkunft, Gesicht und Werdegang – so kennt dich die Fußballwelt.' },
    { id: 'skills', label: 'Fähigkeiten', title: 'Was kannst du?', lead: 'Verteile deine Fähigkeitspunkte. Wie viele du hast, hängt von Schwierigkeit und Werdegang ab.' },
    { id: 'realism', label: 'Realismus', title: 'Wie viel Geschichte?', lead: 'Soll die Welt der echten Geschichte folgen – oder schreibst du sie neu?' },
    { id: 'country', label: 'Land', title: 'Wo beginnst du?', lead: `Dein Heimatland bekommt volle Kader. Alle anderen Länder spielen ${se} im Hintergrund mit.` },
    natOnly ? { id: 'club', label: 'Einstieg', title: 'Dein Einstieg', lead: 'Ein Verein, die Karriere von unten – oder nur die Nationalmannschaft.' } : { id: 'club', label: career ? 'Angebote' : 'Verein', title: career ? 'Deine Angebote' : 'Dein Verein', lead: career ? 'Noch kennt dich keiner. Drei Vereine trauen dir den Job zu.' : 'Bei welchem Verein schreibst du Geschichte?' },
    { id: 'nation', label: 'Nationalteam', title: 'Deine Nationalmannschaft', lead: natOnly ? `Welches Land betreust du? Rang und Stärke Stand Sommer ${year}.` : `Welches Land betreust du neben deinem Verein? Rang und Stärke Stand Sommer ${year}.` },
    { id: 'options', label: 'Feinschliff', title: 'Letzte Einstellungen', lead: 'Schwierigkeit und Spielsysteme – alles Weitere später im Spiel.' },
    { id: 'welcome', label: 'Anpfiff', title: 'Dein erster Arbeitstag', lead: natOnly ? `Verband, Kandidaten und Öffentlichkeit warten. Alles bereit für die Saison ${se}.` : `Mannschaft, Vorstand und Fans warten. Alles bereit für die Saison ${se}.` },
  ];
  // Multiplayer (Hot Seat): erst die Mitspieler, Charakter/Fähigkeiten/Verein je Manager, kein Nationalteam.
  if (multi) return [
    { id: 'players', label: 'Mitspieler', title: 'Wer spielt mit?', lead: 'Zwei bis vier Manager an einem Rechner – jeder mit eigenem Verein. Die Zeit hält für alle an, sobald einer handeln muss.' },
    ...all.filter((s) => s.id !== 'nation').map((s) => s.id === 'club' ? { ...s, label: 'Vereine', title: 'Eure Vereine', lead: 'Jeder Manager wählt einen eigenen Verein. Schon gewählte Vereine sind für die anderen ausgegraut.' } : s),
  ];
  const list = natOnly ? all.filter((s) => s.id !== 'skills') : all;
  return national || natOnly ? list : list.filter((s) => s.id !== 'nation');
}

const firstLeague = (cc = 'ger', year = 1975) => leaguesFor(cc, year)[0]?.key ?? 'tier1';
const topClub = (cc = 'ger', year = 1975) => sortClubs(leaguePreview(firstLeague(cc, year), cc, year), 'reputation')[0]?.id ?? '';

/** Spieltempo für Oberflächentests (`window.__FM_NEWGAME_SPEED__`), sonst fest 800 ms. */
const startSpeed = () => Number((window as unknown as { __FM_NEWGAME_SPEED__?: number }).__FM_NEWGAME_SPEED__) || NEW_GAME_SPEED_MS;

export function NewGameScreen({ defaults, onBack, onStart, onSettings, multi = false }: {
  defaults: AppSettings; onBack: () => void;
  /** Multiplayer (Hot Seat, game/hotseat.ts): 2–4 Manager mit eigenem Verein. */
  multi?: boolean;
  onStart: (o: NewGameOptions, prebuilt?: Game) => void;
  onSettings?: (s: AppSettings) => void;
}) {
  const [stepId, setStepId] = useState<StepId>(multi ? 'players' : 'epoch');
  const [d, setD] = useState<NewGameDraft>(() => {
    const ds0 = activeDatasetIdCached();
    applyDataset(cachedDataset(ds0));
    return {
      datasetId: ds0, difficulty: 'normal', injuries: true, realism: 'standard', realismScope: 'both',
      briefingAuto: defaults.briefingAuto !== false, briefingIntro: defaults.briefingIntro !== false, coachGuide: defaults.coachGuide !== false, starAmount: 'all', indoorMode: 'historic', ironman: false,
      mode: 'manager', offerSeed: Math.floor(Math.random() * 2 ** 31),
      league: 'tier1', clubId: topClub(), startYear: 1975, country: 'ger',
      firstName: '', lastName: '', birthDay: 1, birthMonth: 1, birthYear: 1940,
      nationality: 'Deutschland', nationality2: '', avatarSeed: Math.random().toString(36).slice(2, 8),
      favoriteClubId: '', avoidClubId: '', style: 'balanced', background: 'ex_pro', story: 'erbe', privateLife: true, futureRules: true,
      nationalOn: false, nationalTeam: 'GER', nationalSackable: true, nationalOnly: false,
    };
  });
  const set = (p: Partial<NewGameDraft>) => setD((x) => ({ ...x, ...p }));
  // --- Multiplayer: weitere Manager (nur ihre persönlichen Felder, Rest teilen alle) ---
  const [count, setCount] = useState(2);
  const [pi, setPi] = useState(0);
  const [others, setOthers] = useState<Partial<NewGameDraft>[]>(() => [1, 2, 3].map(() => personDefaults(d)));
  const persons = multi ? [d, ...others.slice(0, count - 1).map((o) => ({ ...d, ...o }))] : [d];
  const cur0 = Math.min(pi, persons.length - 1);
  const dv = persons[cur0];
  const setV = (p: Partial<NewGameDraft>) => {
    if (cur0 === 0) { set(p); return; }
    const [own, shared] = splitPersonal(p);
    if (Object.keys(shared).length) set(shared);
    setOthers((xs) => xs.map((x, i) => (i === cur0 - 1 ? { ...x, ...own } : x)));
  };
  setCrestDate(`${d.startYear}-07-01`);

  const clubFor = (mode: NewGameDraft['mode'], cc: string, y: number, avoid: string): Pick<NewGameDraft, 'league' | 'clubId'> => {
    if (mode !== 'career') return { league: firstLeague(cc, y), clubId: topClub(cc, y) };
    const o = careerOffers(d.offerSeed, avoid, cc, y)[0];
    return { league: o?.league ?? 'tier1', clubId: o?.club.id ?? '' };
  };
  const chooseDataset = (id: string) => {
    applyDataset(cachedDataset(id));
    const cc = playableCountries(d.startYear).includes(d.country) ? d.country : 'ger';
    set({ datasetId: id, country: cc, ...clubFor(d.mode, cc, d.startYear, ''), favoriteClubId: '', avoidClubId: '' });
  };
  const chooseYear = (y: number) => {
    const cc = playableCountries(y).includes(d.country) ? d.country : 'ger';
    // Herzens-/„Niemals“-Verein nur behalten, wenn es den Verein im neuen Startjahr gibt (Rückweg aus dem Charakter).
    const ids = d.favoriteClubId || d.avoidClubId ? new Set(allPreviewClubs(y).map((c) => c.id)) : null;
    const keep = (id: string) => (id && ids?.has(id) ? id : '');
    set({ startYear: y, birthYear: d.birthYear + (y - d.startYear), favoriteClubId: keep(d.favoriteClubId), avoidClubId: keep(d.avoidClubId), country: cc, ...clubFor(d.mode, cc, y, keep(d.avoidClubId)), nationalTeam: jobNationFor(d.nationalTeam, y, 'GER') });
  };
  const chooseCountry = (cc: string) => {
    if (cc === d.country) return;
    set({ country: cc, ...clubFor(d.mode, cc, d.startYear, d.nationalOnly ? '' : d.avoidClubId) });
  };
  const offers = useMemo(() => careerOffers(d.offerSeed, d.avoidClubId, d.country, d.startYear), [d.offerSeed, d.avoidClubId, d.datasetId, d.country, d.startYear]);
  useEffect(() => {
    if (d.mode !== 'career' || offers.some((o) => o.club.id === d.clubId)) return;
    set(offers[0] ? { clubId: offers[0].club.id, league: offers[0].league } : { clubId: '' });
  }, [d.mode, d.clubId, offers]); // eslint-disable-line react-hooks/exhaustive-deps
  const STEPS = stepsFor(d.startYear, d.nationalOn, d.mode === 'career', d.nationalOnly, multi);
  const step = Math.max(0, STEPS.findIndex((s) => s.id === stepId));
  const sid = STEPS[step].id;
  const setStep = (i: number) => setStepId(STEPS[Math.max(0, Math.min(STEPS.length - 1, i))].id);
  const chooseMode = (m: NewGameDraft['mode'] | 'national') => {
    // Nur Nationaltrainer: Platzhalter-Verein = stärkster Verein der 1. Liga (steigt nicht ab, läuft über die KI).
    if (m === 'national') {
      if (!d.nationalOnly) set({ nationalOnly: true, mode: 'manager', ...clubFor('manager', d.country, d.startYear, ''), nationalTeam: jobNationFor(d.nationalTeam, d.startYear, 'GER') });
      return;
    }
    if (d.nationalOnly) { set({ nationalOnly: false, mode: m, ...(m === 'career' ? { clubId: offers[0]?.club.id ?? '', league: offers[0]?.league ?? 'tier1' } : clubFor('manager', d.country, d.startYear, d.avoidClubId)) }); return; }
    if (m === d.mode) return;
    if (m === 'career') set({ mode: m, clubId: offers[0]?.club.id ?? '', league: offers[0]?.league ?? 'tier1' });
    else set({ mode: m, ...clubFor('manager', d.country, d.startYear, d.avoidClubId) });
  };

  // Multiplayer: Vereine der weiteren Manager in der Liga des ersten, alle verschieden (frei = der stärkste noch freie).
  const takenBy = (except: number) => new Map(persons.flatMap((p, i) => (i !== except && p.clubId ? [[p.clubId, fullName(p) || `Manager ${i + 1}`] as [string, string]] : [])));
  useEffect(() => {
    if (!multi) return;
    const pool = sortClubs(leaguePreview(d.league, d.country, d.startYear), 'reputation').map((c) => c.id);
    const used = new Set([d.clubId]);
    let changed = false;
    const next = others.map((o, i) => {
      if (i >= count - 1) return o;
      if (o.clubId && pool.includes(o.clubId) && !used.has(o.clubId)) { used.add(o.clubId); return o; }
      const free = pool.find((id) => !used.has(id)) ?? '';
      used.add(free); changed = true;
      return { ...o, clubId: free };
    });
    if (changed) setOthers(next);
  }, [multi, d.league, d.country, d.startYear, d.datasetId, d.clubId, count]); // eslint-disable-line react-hooks/exhaustive-deps
  const extraHumans = multi ? persons.slice(1).map((p) => ({ clubId: p.clubId, manager: managerProfile(p), ...(p.privateLife ? {} : { privateLife: false }) })) : undefined;
  const fullOptions = () => ({ ...gameOptions(d), ...(extraHumans ? { extraHumans } : {}) });

  // --- Spielwelt für „Anpfiff“ erzeugen (≈ 1–3 s, blockiert die Seite) ---
  // Erst im letzten Schritt, wo „Die Spielwelt wird aufgebaut …“ steht: Früher lief das schon ab
  // „Feinschliff“ und bei jedem Klick dort erneut – die Seite wirkte dann aufgehängt (Meldung Pascal 12/2026).
  const optsKey = JSON.stringify(fullOptions());
  const [built, setBuilt] = useState<{ key: string; game: Game } | null>(null);
  useEffect(() => {
    if (step < STEPS.length - 1 || built?.key === optsKey) return;
    const t = setTimeout(() => {
      applyDataset(cachedDataset(d.datasetId));
      setBuilt({ key: optsKey, game: createNewGame(fullOptions()) });
    }, 60);
    return () => clearTimeout(t);
  }, [step, optsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = built?.key === optsKey ? built.game : null;

  const clubsOk = new Set(persons.map((p) => p.clubId)).size === persons.length && persons.every((p) => !!p.clubId);
  const canNext = sid === 'character' ? persons.every(nameOk) : sid === 'club' ? clubsOk && (d.mode !== 'career' || offers.some((o) => o.club.id === d.clubId)) : true;
  const last = step === STEPS.length - 1;
  const start = () => {
    if (!ready) return;
    const speed = startSpeed();
    // Nur Nationaltrainer: das Saison-Briefing ist vereinsbezogen und bleibt aus (shell/usePopupQueue.ts) – App-Einstellung unverändert.
    onSettings?.({ ...defaults, speedMs: speed, ...(d.nationalOnly ? {} : { briefingAuto: d.briefingAuto, briefingIntro: d.briefingIntro, coachGuide: d.coachGuide }) });
    ready.calendar.speedMs = speed;
    onStart({ ...fullOptions(), speedMs: speed }, ready);
  };
  const hint = sid === 'character' && !canNext ? (multi ? 'Gib für jeden Manager Vor- und Nachnamen ein (Nachname mindestens 2 Zeichen).' : 'Gib Vor- und Nachnamen ein (Nachname mindestens 2 Zeichen).')
    : sid === 'club' && !canNext && multi ? 'Jeder Manager braucht einen eigenen Verein.'
    : sid === 'club' && !canNext ? (d.mode === 'career' && !offers.length ? 'Für dieses Land und Startjahr gibt es keine Angebote – wähle ein anderes Startjahr oder Land.' : 'Wähle einen Verein.')
    : last && !ready ? 'Die Spielwelt wird aufgebaut …' : null;
  const cur = STEPS[step];

  return (
    <div className="ng-root">
      <header className="ng-head">
        <div className="ng-brand">
          <span className="ng-brand-y">Club Chronicles</span>
          <span className="ng-brand-t">{multi ? 'Multiplayer' : 'Neue Karriere'}</span>
          {step > 0 && fullName(d) ? <span className="ng-brand-n">{fullName(d)}</span> : null}
        </div>
        <nav className="ng-steps" aria-label="Schritte" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }}>
          {STEPS.map((s, i) => (
            <button key={s.id} type="button" className={`ng-step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`}
              disabled={i > step} onClick={() => i < step && setStep(i)}>
              <span className="ng-step-no">{i < step ? <Icon name="check" size={18} /> : String(i + 1).padStart(2, '0')}</span>
              <span className="ng-step-txt">{s.label}</span>
            </button>
          ))}
        </nav>
        <button type="button" className="ng-btn ghost" onClick={onBack}><Icon name="mainmenu" size={20} /> Hauptmenü</button>
      </header>

      <main className="ng-body">
        <div key={sid} className="ng-stage">
          <div className="ng-title">
            <span className="ng-kicker">Schritt {step + 1} von {STEPS.length}</span>
            <h1>{cur.title}</h1>
            <p>{cur.lead}</p>
          </div>
          <div className="ng-content">
            {multi && (sid === 'character' || sid === 'skills' || sid === 'club') && <PersonTabs persons={persons} active={cur0} onPick={setPi} />}
            {sid === 'players' && <StepPlayers count={count} setCount={(n) => { setCount(n); setPi(0); }} />}
            {sid === 'character' && <StepCharacter key={cur0} d={dv} set={setV} />}
            {sid === 'realism' && <StepRealism d={d} set={set} />}
            {sid === 'epoch' && <StepEpoch d={d} chooseYear={chooseYear} set={set} />}
            {sid === 'country' && <StepCountry d={d} chooseCountry={chooseCountry} chooseDataset={chooseDataset} />}
            {sid === 'club' && <StepClub key={cur0} d={dv} set={setV} offers={offers} chooseMode={chooseMode}
              multi={multi ? { taken: takenBy(cur0), ...(cur0 > 0 ? { lockLeague: d.league } : {}) } : undefined} />}
            {sid === 'nation' && <StepNation d={d} set={set} />}
            {sid === 'options' && <StepOptions d={d} set={set} />}
            {sid === 'skills' && <StepSkills key={cur0} d={dv} set={setV} />}
            {sid === 'welcome' && <StepWelcome d={d} game={ready} />}
          </div>
        </div>
      </main>

      <footer className="ng-foot">
        <button type="button" className="ng-btn ghost big" onClick={() => (step === 0 ? onBack() : setStep(step - 1))}><Icon name="navPrev" size={20} /> Zurück</button>
        <div className="ng-foot-info" role="status">{hint}</div>
        {last
          ? <button type="button" className="ng-btn primary big" disabled={!ready} onClick={start}>Karriere starten <Icon name="newGame" size={22} /></button>
          : <button type="button" className="ng-btn primary big" disabled={!canNext} onClick={() => setStep(step + 1)}>Weiter <Icon name="navNext" size={20} /></button>}
      </footer>
    </div>
  );
}
