import { StarRating } from '../../components/StarRating';
import { useMemo, useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import KitImage from '../../components/kit/KitImage';
import { ClubPreview, LeagueKey, SortKey, backgroundLevels, leaguePreview, leaguesFor, sortClubs } from './clubPreview';
import { COUNTRY_BY_CC } from '../../data/world/countries';
import { jobNationFor } from '../../game/national/jobNations';
import { countryInfo } from '../../data/countryFlags';
import { RestTip, infoRest } from '../../ui/RestTip';
import { InfoTip } from '../../ui/InfoTip';
import { clubBandVars, type CareerOffer, type NewGameDraft } from './draft';

// Schritt 5: Verein — oben Art des Einstiegs (Verein wählen / Karriere von unten / nur Nationaltrainer) + „Zusätzlich Nationaltrainer“;
// darunter Liga | Vereine | große Vorschau (Wappen, Trikots, Stadion, Stärke, Ziel) bzw. drei Angebote + Vorschau.
/** Vereinsfarben als CSS-Variablen (Band an der Vorschau, Kante der gewählten Zeile). */
const clubVars = (c: ClubPreview) => clubBandVars(c.primary, c.secondary);

/** Ansehen in halben Sternen (Wunsch Pascal: Sterne wie beim Spielerpotenzial statt Punkte). */
const repStars = (rep: number) => Math.max(0.5, Math.min(5, Math.round((rep - 45) / 4.5) / 2));

function ClubDetail({ c, leagueName }: { c: ClubPreview; leagueName: string }) {
  const pct = Math.round(((c.size - c.rank + 1) / c.size) * 100);
  return (
    <section className="ng-panel ng-detail ng-clubband" style={clubVars(c)}>
      <div className="ng-detail-head">
        <ClubCrest club={c.club} size={150} />
        <div className="ng-detail-id">
          <div className="ng-detail-name">{c.name}</div>
          <div className="ng-detail-sub">{c.city} · {c.region}{c.founded ? ` · gegründet ${c.founded}` : ''}</div>
          <span className="ng-tag">{c.role}</span>
        </div>
      </div>
      <div className="ng-detail-grid">
        <div className="ng-stat"><span>Liga</span><b>{leagueName}</b></div>
        <div className="ng-stat"><span>Kaderstärke <InfoTip k="ngKaderstaerke" /></span><b>{c.rank}. von {c.size}</b></div>
        <div className="ng-stat"><span>Ansehen <InfoTip k="ansehen" /></span><StarRating lo={repStars(c.reputation)} hi={repStars(c.reputation)} size={18} label="Ansehen" /></div>
        <div className="ng-stat"><span>Finanzkraft</span><StarRating lo={c.finance} hi={c.finance} size={18} label="Finanzkraft" /></div>
      </div>
      <div className="ng-meter"><i style={{ width: `${pct}%` }} /></div>
      <div className="ng-kv"><span>Stadion</span><b>{c.stadium}</b></div>
      <div className="ng-kv"><span>Plätze</span><b>{c.capacity.toLocaleString('de-DE')}</b></div>
      <div className="ng-kv"><span>Ziel des Vorstands <InfoTip k="saisonziel" /></span><b>{c.expectation}</b></div>
      <div className="ng-kv"><span>Rivalen</span><b>{c.rivals.length ? c.rivals.join(', ') : 'keine in der Region'}</b></div>
      <div className="ng-kits">
        <div><KitImage club={c.club} which="home" size={104} /><small>Heim</small></div>
        <div><KitImage club={c.club} which="away" size={104} /><small>Auswärts</small></div>
      </div>
      <p className="ng-note ng-hint ng-push">Kaderstärke ist eine Einschätzung im Ligavergleich, Finanzkraft im Vergleich mit allen Vereinen des Landes; die Kader entstehen beim Start.</p>
    </section>
  );
}

/** Multiplayer (Hot Seat): von anderen gewählte Vereine (ausgegraut) und feste Liga für weitere Manager. */
export interface MultiPick { taken: Map<string, string>; lockLeague?: LeagueKey }

function ManagerPick({ d, set, multi }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void; multi?: MultiPick }) {
  const [sort, setSort] = useState<SortKey>('reputation');
  const allLeagues = useMemo(() => leaguesFor(d.country, d.startYear), [d.datasetId, d.country, d.startYear]);
  const leagues = multi?.lockLeague ? allLeagues.filter((l) => l.key === multi.lockLeague) : allLeagues;
  const lower0 = useMemo(() => backgroundLevels(d.country, d.startYear), [d.country, d.startYear]);
  const lower = multi?.lockLeague ? [] : lower0;
  const previews = useMemo(() => Object.fromEntries(allLeagues.map((l) => [l.key, leaguePreview(l.key, d.country, d.startYear)])) as Record<LeagueKey, ClubPreview[]>, [leagues]);
  const league = leagues.find((l) => l.key === d.league) ?? leagues[0];
  const list = sortClubs(previews[league.key] ?? [], sort);
  const sel = (previews[league.key] ?? []).find((c) => c.id === d.clubId) ?? list.find((c) => !multi?.taken.has(c.id));
  const chooseLeague = (k: LeagueKey) => { if (k !== d.league) set({ league: k, clubId: sortClubs(previews[k], 'reputation').find((c) => !multi?.taken.has(c.id))?.id ?? '' }); };
  return (
    <div className="ng-clubcols">
      <section className="ng-panel ng-leaguelist">
        <div className="ng-h-row"><h3 className="ng-h">Liga</h3><span className="ng-h-side">{COUNTRY_BY_CC[d.country]?.name ?? ''}</span></div>
        <div className="ng-list sb-out">
          {leagues.map((l) => (
            <button key={l.key} type="button" className={`ng-row ng-league ${league.key === l.key ? 'on' : ''}`} onClick={() => chooseLeague(l.key)}>
              <span className="ng-row-tier">{l.tier}</span>
              <span className="ng-row-main"><b>{l.name}</b><small>{previews[l.key]?.length ?? 0} Vereine</small></span>
            </button>
          ))}
          {lower.map((l) => (
            <div key={l.tier} className="ng-row off" title="Diese Ebene ist nicht als eigene Liga wählbar.">
              <span className="ng-row-tier">{l.tier}</span>
              <span className="ng-row-main"><b>{l.name}</b><small>{l.staffeln > 1 ? `${l.staffeln} Staffeln · ` : ''}nicht wählbar</small></span>
            </div>
          ))}
        </div>
        <p className="ng-note ng-push">{multi?.lockLeague ? 'Im Multiplayer spielen vorerst alle Manager in derselben Liga – gewählt vom ersten Manager.' : league.note}</p>
      </section>
      <section className="ng-panel ng-clublist">
        <div className="ng-h-row">
          <h3 className="ng-h">{league.name}</h3>
          <div className="ng-seg small">
            {([['reputation', 'Stärke'], ['name', 'Name'], ['region', 'Region']] as [SortKey, string][]).map(([k, l]) => (
              <button key={k} type="button" className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="ng-list sb-out">
          {list.map((c) => { const by = multi?.taken.get(c.id); return (
            <button key={c.id} type="button" className={`ng-row ng-club ${sel?.id === c.id ? 'on' : ''} ${by ? 'off' : ''}`} style={clubVars(c)} disabled={!!by}
              title={by ? `Schon gewählt von ${by}` : undefined} onClick={() => set({ clubId: c.id })}>
              <span className="ng-row-crest"><ClubCrest club={c.club} size={34} /></span>
              <span className="ng-row-main"><b>{c.name}</b><small>{by ? `Gewählt von ${by}` : sort === 'region' ? c.region : c.role}</small></span>
              <StarRating lo={repStars(c.reputation)} hi={repStars(c.reputation)} size={15} label="Ansehen" plain />
            </button>
          ); })}
        </div>
      </section>
      {sel && <ClubDetail c={sel} leagueName={league.name} />}
    </div>
  );
}

function CareerPick({ d, set, offers }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void; offers: CareerOffer[] }) {
  const sel = offers.find((o) => o.club.id === d.clubId) ?? offers[0];
  return (
    <div className="ng-clubcols career">
      <section className="ng-panel ng-offers-panel">
        <h3 className="ng-h">Deine Angebote · {COUNTRY_BY_CC[d.country]?.name ?? ''}</h3>
        <div className="ng-offers">
          {offers.map((o) => (
            <button key={o.club.id} type="button" className={`ng-offer ${sel?.club.id === o.club.id ? 'on' : ''}`} style={clubVars(o.club)} onClick={() => set({ clubId: o.club.id, league: o.league })}>
              <ClubCrest club={o.club.club} size={72} />
              <span className="ng-offer-txt">
                <b>{o.club.name}</b>
                <small>{o.leagueName} · Kaderstärke {o.club.rank}. von {o.club.size}</small>
                <em>Ziel: {o.club.expectation}</em>
              </span>
            </button>
          ))}
        </div>
        <p className="ng-note ng-push">Die Angebote entstehen neu, wenn du Startjahr oder Land änderst. Steigst du aus der untersten Liga ab, wirst du entlassen und wählst unter neuen Angeboten.</p>
      </section>
      {sel && <ClubDetail c={sel.club} leagueName={sel.leagueName} />}
    </div>
  );
}

const MODES: { k: 'manager' | 'career' | 'national'; title: string; text: string }[] = [
  { k: 'manager', title: 'Verein wählen', text: 'Du suchst dir deinen Verein selbst aus und bleibst ihm über Jahrzehnte treu.' },
  { k: 'career', title: 'Karriere von unten', text: 'Drei schwächere Vereine bieten dir einen Job an – du nimmst eines der Angebote.' },
  { k: 'national', title: 'Nur Nationaltrainer', text: 'Kein Verein – du führst eine Nationalmannschaft durch Qualifikationen und Turniere.' },
];

/** Modus „nur Nationaltrainer“: statt Liga/Verein eine Übersicht, was dich erwartet. */
function NationalOnlyInfo() {
  const tiles: [string, string][] = [
    ['Aufgebot', 'Vor jedem Länderspielfenster nominierst du dein Aufgebot aus allen Spielern deines Landes – im In- und Ausland.'],
    ['Turniere', 'Qualifikation, EM und WM: Der Verband setzt dir je Turnier ein Ziel nach der Stärke deines Landes.'],
    ['Vertrauen & Vertrag', 'Erreichst du das Ziel, verlängert der Verband. Endet die Amtszeit, melden sich andere Verbände.'],
    ['Beobachten', 'Spielerpool und Scouting zeigen dir Form und Entwicklung der Kandidaten über die Jahre.'],
  ];
  return (
    <section className="ng-panel ng-natonly">
      <h3 className="ng-h">Ohne Verein</h3>
      <div className="ng-natonly-tiles">
        {tiles.map(([t, x], i) => <div key={t} className="ng-natonly-tile" style={{ ['--i' as string]: i }}><b>{t}</b><small>{x}</small></div>)}
      </div>
      <p className="ng-note ng-push">Der Vereinsfußball deines Landes läuft ohne dich weiter: Ligen, Pokale und Transfers siehst du unter Wettbewerbe. Die Nation wählst du im nächsten Schritt.</p>
    </section>
  );
}

export function StepClub({ d, set, offers, chooseMode, multi }: {
  d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void; offers: CareerOffer[]; chooseMode: (m: 'manager' | 'career' | 'national') => void;
  /** Multiplayer: nur „Verein wählen“, vergebene Vereine ausgegraut. */
  multi?: MultiPick;
}) {
  if (multi) return <div className="ng-clubstep"><ManagerPick d={d} set={set} multi={multi} /></div>;
  const own = countryInfo(d.nationality).code;
  const active = d.nationalOnly ? 'national' : d.mode;
  return (
    <div className="ng-clubstep">
      <div className={`ng-clubtop ${d.nationalOnly ? 'solo' : ''}`}>
        <div className="ng-modes">
          {MODES.map((m) => (
            <button key={m.k} type="button" data-mode={m.k} className={`ng-mode ${active === m.k ? 'on' : ''}`} onClick={() => chooseMode(m.k)}>
              <b>{m.title}</b><small>{m.text}</small>
            </button>
          ))}
        </div>
        {/* Bei „Nur Nationaltrainer“ unsichtbar, aber mit Platz: die Modus-Knöpfe bleiben stehen. */}
        <button type="button" role="switch" aria-checked={d.nationalOn} className={`ng-mode ng-natswitch ${d.nationalOn ? 'on' : ''}`}
            disabled={d.nationalOnly} aria-hidden={d.nationalOnly || undefined} tabIndex={d.nationalOnly ? -1 : undefined}
            onClick={() => set({ nationalOn: !d.nationalOn, ...(!d.nationalOn ? { nationalTeam: jobNationFor(d.nationalTeam === 'GER' && own ? own : d.nationalTeam, d.startYear, 'GER') } : {}) })}>
            <span className="ng-switch" aria-hidden />
            <span><b><RestTip as="span" tip={infoRest('nationaltrainer')}>Zusätzlich Nationaltrainer</RestTip></b><small>Neben dem Verein eine Nationalmannschaft betreuen – die Nation wählst du im nächsten Schritt.</small></span>
        </button>
      </div>
      {d.nationalOnly ? <NationalOnlyInfo /> : d.mode === 'career' ? <CareerPick d={d} set={set} offers={offers} /> : <ManagerPick d={d} set={set} />}
    </div>
  );
}
