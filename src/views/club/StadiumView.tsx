// =============================================================================
// STADION — eine große Szene, direkt bedienbar:
//   • „Stadion planen“ bzw. Klick auf eine Tribüne öffnet den Planer (stadium/Planner.tsx):
//     Schritte Vorhaben, Tribünen, Ausstattung, Bauablauf, Prüfen; geplant wird je Tribüne,
//     die Szene zeigt sofort den Entwurf (geplante Blöcke blau). Gebaut wird erst im
//     letzten Schritt – Umbau als ein Projekt oder Neubau des ganzen Stadions.
//   • Buden, Fanshop, Parkplatz, Hospitality … rund ums Stadion anklicken →
//     dieselben Ausbau-Ansichten wie auf dem Vereinsgelände (GroundsDetail).
//   • Kassenhäuschen oder „Kartenverkauf“ → Seite Verein › Kartenverkauf (Preise je
//     Tribüne, Preiskategorie je Spiel, Prognose-Spannen; views/club/TicketsView.tsx).
//   • Leiste unten filtert, was anklickbar ist (Tribünen, Gastronomie, Handel …).
// Das Gelände liegt fest außerhalb der größtmöglichen Tribünen: beim Ausbau wachsen nur
// die Tribünen. Linke Maustaste verschiebt die Szene, das Mausrad zoomt (StadiumScene).
// =============================================================================
import { cityGeo } from '../../data/prematch/cityGeo';
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import Select from '../../ui/Select';
import { yearOf } from '../../engine/economy';
import { expectedSale, saleRevenue } from '../../engine/seating';
import { BLOCK_NAME, BLOCK_SIDE, blocksCapacity, migrateBlocks, roofShare, seatedCapacity } from '../../engine/stadiumBlocks';
import { ensureClubGrounds } from '../../game/groundsGame';
import { ensureStadiumBlocks, projectName } from '../../game/stadiumGame';
import { Game } from '../../game/state';
import { BlockId, FacilityKey, StadiumBlock } from '../../types';
import type { GroundsModuleKey } from '../../types/grounds';
import { fmtDM } from '../../ui/format';
import { FacilityDetail, ModuleDetail } from './grounds/GroundsDetail';
import { Planner } from './stadium/Planner';
import { opponentReps, perMatch } from './stadium/planModel';
import { usePlanner } from './stadium/usePlanner';
import { useFreeArea } from './stadium/useFreeArea';
import { STAND_KEYS, STAND_LABEL, standOf } from '../../engine/stadiumStands';
import { RebuildPanel } from './stadium/RebuildPanel';
import { EventsPanel } from './stadium/EventsPanel';
import { stadiumComfort, stampBuilt } from '../../engine/stadiumStandard';
import { boardsOf, extrasOf } from '../../engine/stadiumExtras';
import { siteView } from '../../engine/stadiumSites';
import { awayStands, fansOf, homeStands } from '../../engine/stadiumExtras';
import { STANDS } from '../../data/seatingCatalog';
import type { StandId } from '../../types';
import { levelOf } from '../../engine/grounds';
import { Stadium3D } from './stadium/Stadium3D';
import { stadiumWeather, winterWeather, WEATHER_NAME, type TimeChoice, type WeatherChoice } from './stadium/matchWeather';
import { WeatherPick } from './stadium/WeatherPick';
import { BarTileButton, ViewTile } from './stadium/StadiumBar';
import { BudgetModal } from '../finance/budget/BudgetModal';
import { budgetRoom } from '../../game/budgetPlan';
import { eventsState } from '../../game/stadiumEvents';
import { t } from '../../i18n';
import { isAdjacent, landMapOf } from '../../engine/landMap';
import { plotViews } from './stadium/plotViews';
import { PlotPanel } from './stadium/PlotPanel';
import { GroundsOverview } from './stadium/GroundsOverview';
import { takeGroundsRequest } from '../../ui/groundsRequest';
import type { GroundKey } from './grounds/GroundsScene';
import { ensureLand } from '../../game/landGame';
import { VENUE_GROUPS, Venue, VenueGroup, venuesOf } from './stadium/venues';
import { chooseLot } from '../../engine/landSites';
import { InfoTip } from '../../ui/InfoTip';
import { matchdayFans } from '../../game/stadiumFans';
import { ceremonyInput, finalDayOf } from '../../game/finalCeremony';
import { FinalCard } from './stadium/FinalCard';
import type { CeremonyPhase } from '../../stadium3d/ceremony';
import { howOf, ringPos } from './stadium/standSelect';

type Mode = 'alles' | 'tribuenen' | VenueGroup;
interface Anchor { x: number; y: number }
const lum = (hex: string) => { const n = parseInt((hex || '#888888').slice(1), 16); return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
const fmtD = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const POP_W = 420;

export function StadiumView({ g, onChange, onGoto, startGrounds, prepare }: { g: Game; onChange: () => void; onGoto?: (s: 'stadium' | 'marketing' | 'akademie' | 'kartenverkauf' | 'facilities') => void;
  /** Gelände-Übersicht gleich öffnen (alter Reiter „Vereinsgelände“). */
  startGrounds?: boolean;
  /** Unsichtbar im Leerlauf vorbereiten (shell/StadiumPreload.tsx): 3D-Ansicht aufbauen, Spieltag vorbauen, dann melden. */
  prepare?: () => void }) {
  useState(() => ensureStadiumBlocks(g)); // ältere Spielstände: Blöcke sofort anlegen
  const club = g.clubs[g.managedClubId];
  const st = club.stadium;
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const month = Number(today.slice(5, 7));
  const wrap = useRef<HTMLDivElement>(null);
  const free = useFreeArea(wrap);
  // Vorher/Nachher-Regler im Planer (Wahl Pascal 14.12.2026), Knopf unten in der Leiste
  const [compare, setCompare] = useState(false);
  const [mode, setMode] = useState<Mode>('alles');
  const [planOn, setPlanOn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [oldSel, setOldSel] = useState<BlockId | null>(null); // altes Ausbauprojekt läuft: nur Hinweis
  const [venue, setVenue] = useState<Venue['key'] | null>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  // Bausubstanz/Neubau (Popover rechts) und Vorschau des geplanten Neubaus in der Szene
  const [rebuild, setRebuild] = useState(false);
  const [events, setEvents] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [plot, setPlot] = useState<string | null>(null);
  // Vom Grundstück aus geöffnetes Gebäude (Einrichtung oder Anlage); gebaut wird dann auf diesem Grundstück (engine/landSites.ts `chooseLot`)
  const [fac, setFac] = useState<{ kind: 'facility' | 'module'; key: string } | null>(null);
  // Gelände-Übersicht (früher eigener Reiter „Vereinsgelände“): 'list' = Lage & Wirkung/Bauliste, sonst der gewählte Teil
  const [over, setOver] = useState<GroundKey | 'list' | null>(() => (!prepare && (takeGroundsRequest() || startGrounds) ? 'list' : null));
  const blocks = st.blocks?.length ? st.blocks : migrateBlocks(club, year); // altes Projekt läuft: nur Vorschau
  const editable = !!st.blocks?.length;
  const pd = usePlanner(g, blocks, editable);
  const isNew = planOn && pd.kind === 'new';
  /** Blöcke der im Planer geöffneten Tribüne (im Modell hervorgehoben). */
  const openIds = planOn && pd.step === 'stands' ? blocks.filter((b) => pd.sel.includes(standOf(b.id))).map((b) => b.id) : [];
  // Laufender Umbau: Baustellen im Modell (engine/stadiumSites.ts) – nicht im Planungsmodus und nicht in der Neubau-Vorschau
  const site = siteView(blocks, st.blockProject, today);
  const sitesOn = !planOn;
  // Spieltagsansicht (Etappe 7): Zuschauer nach der Auslastung der letzten Heimspiele, Fankurve und Gästeblock in ihren
  // Farben, mit Flutlicht als Abendspiel. Nur in der normalen Ansicht – beim Planen und im Neubau bleibt das Stadion leer.
  const [matchday, setMatchday] = useState(() => { try { return localStorage.getItem('fm_stadium_matchday') === '1'; } catch { return false; } });
  const toggleMatchday = () => setMatchday((v) => { try { localStorage.setItem('fm_stadium_matchday', v ? '0' : '1'); } catch { /* ohne Speicher */ } return !v; });
  const mdOn = matchday && sitesOn;
  const fanSt = fansOf(club);
  const standBlocks = (ids: StandId[]) => STANDS.filter((s) => ids.includes(s.id)).flatMap((s) => s.blocks);
  // Fans und Choreos (stadium3d/fans.ts): nach Epoche, Land, Fanszene und Rivalität mit dem nächsten Heimgegner
  const mdRate = Math.max(0.3, Math.min(1, st.averageAttendanceRate ?? 0.6));
  // beim Vorbereiten auch die andere Ansicht (Spieltag an/aus) berechnen, damit sie vorgebaut werden kann
  const mdFans = mdOn || (prepare && sitesOn) ? matchdayFans(g, mdRate) : null;
  // Ohne festgelegte Fankurve (Kartenverkauf › Fans) steht die Kurve hinter dem Tor mit den meisten Stehplätzen
  const standRows = (id: StandId) => standBlocks([id]).reduce((a, bid) => a + (site.blocks.find((b) => b.id === bid)?.tiers ?? []).reduce((x, t) => x + (t.seat === 'steh' ? t.rows * 2 : t.rows), 0), 0);
  const fanHomes: StandId[] = homeStands(fanSt).length ? homeStands(fanSt) : ([(['tor1', 'tor2', 'gegen'] as StandId[]).filter((id) => standRows(id) > 0).sort((a, b) => standRows(b) - standRows(a))[0]].filter(Boolean) as StandId[]);
  const crowdFor = (on: boolean) => on ? {
    rate: mdRate, home: primary, alt: secondary, away: mdFans?.away,
    fanBlocks: standBlocks(fanHomes), awayBlocks: standBlocks(awayStands(fanSt)),
  } : undefined;
  const crowdOf = () => crowdFor(mdOn);
  // Wetter und Tageszeit am Spieltag (src/weather3d): nächstes Heimspiel oder zum Ansehen gewählt
  const [wxPick, setWxPick] = useState<WeatherChoice>('auto');
  const [timePick, setTimePick] = useState<TimeChoice>('auto');
  // ohne Spieltag: im Winter fällt Schnee, auch beim Planen (Wunsch Pascal 15.12.2026: Ansicht wechselt beim Planen nicht)
  const snow = !mdOn ? winterWeather(g, club) : null;
  const wx = mdOn ? stadiumWeather(g, club, levelOf(club.grounds, 'floodlight') > 0, { weather: wxPick, time: timePick }) : null;
  const fansFor = (on: boolean) => on && !!mdFans && fanHomes.length > 0 ? { display: mdFans.display, awayAlt: mdFans.awayAlt } : undefined;
  const fansOn = fansFor(mdOn);
  const [goal, setGoal] = useState(0);
  // Finaltag (Wunsch Pascal 14.12.2026): Pokal auf dem Podest am Tunnel, Einlaufen, Siegerehrung – bei eigenem Endspiel
  // von selbst, sonst als Vorschau zuschaltbar (game/finalCeremony.ts, stadium3d/ceremony.ts)
  const finalDay = mdOn ? finalDayOf(g) : null;
  const [finalPreview, setFinalPreview] = useState(false);
  const [play, setPlay] = useState<{ phase: CeremonyPhase; n: number } | null>(null);
  const finalOn = mdOn && (!!finalDay || finalPreview);
  const ceremony = finalOn ? ceremonyInput(g, finalDay, year) : null;
  const shown = planOn ? pd.design : site.blocks;
  const gr = ensureClubGrounds(club, today);
  // Nachbarschaft aus der Gelände-Karte (engine/landMap.ts); Besitz folgt mit dem Kauf im Modell
  const land = ensureLand(club, gr, today);
  const hood = plotViews(landMapOf(club.id, gr.location), land, today, { ...(club.infrastructure as unknown as Record<string, number>), ...Object.fromEntries(Object.entries(gr.modules).map(([k, m]) => [k, m?.level ?? 0])) });
  const venues = venuesOf(club, year);
  // Werte der Kacheln unten (StadiumBar.tsx)
  const ownedPlots = hood.filter((p) => !!land.plots[p.id]).length;
  const evReq = eventsState(club).requests ?? [];
  const evOpen = evReq.filter((r) => r.status === 'open').length;
  const evYes = evReq.filter((r) => r.status === 'yes' && r.date >= today).length;
  const infraRoom = budgetRoom(g, 'infra');
  // Planer: eine ganze Tribüne leuchtet beim Überfahren auf und heißt so (Wunsch Pascal 14.12.2026)
  const standLinks = STAND_KEYS.map((k) => blocks.filter((b) => standOf(b.id) === k).map((b) => b.id));
  const standName = (id: BlockId) => `${STAND_LABEL[standOf(id)]} · ${blocksCapacity(shown.filter((b) => standOf(b.id) === standOf(id))).toLocaleString('de-DE')}`;

  const place = (e?: { clientX: number; clientY: number }) => {
    const r = wrap.current?.getBoundingClientRect();
    setAnchor(r && e ? { x: e.clientX - r.left, y: e.clientY - r.top } : null);
  };
  // Klick ins Leere schließt nur das Block-Popover; der Planungsmodus bleibt offen.
  // Escape schließt das offene Fenster rechts (Gelände, Gebäude, Grundstück …), nicht aber Fenster darüber
  const anyPop = !!(oldSel || venue || rebuild || events || plot || over);
  useEffect(() => {
    if (!anyPop || prepare) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.modal-overlay, .stw')) { e.stopPropagation(); close(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const close = () => { setOldSel(null); setVenue(null); setRebuild(false); setEvents(false); setPlot(null); setFac(null); setOver(null); chooseLot(null); };
  const exitPlan = () => { pd.setOpen(null); setPlanOn(false); setCompare(false); };
  const openPlan = () => { close(); setNotice(null); setMode('alles'); setPlanOn(true); };
  // Klick auf eine Tribüne im Modell: Planer öffnen, Schritt „Tribünen“, diese Tribüne aufgeklappt.
  const selectBlock = (id: BlockId | null, e?: { clientX: number; clientY: number; shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) => {
    setVenue(null); setRebuild(false); setEvents(false); setPlot(null); setOver(null); place(e);
    if (!id) return;
    if (!editable) { setOldSel(id); return; }
    setNotice(null); setMode('alles'); pd.openStand(standOf(id), howOf(e), ringPos(standOf(id), id), !planOn); setPlanOn(true);
  };
  const selectVenue = (v: Venue, e: { clientX: number; clientY: number }) => {
    if (v.kind === 'tickets') { close(); onGoto?.('kartenverkauf'); return; }
    setRebuild(false); setEvents(false); setPlot(null); setOver(null); setVenue(v.key); place(e);
  };
  const blocksActive = planOn || mode === 'alles' || mode === 'tribuenen' || mode === 'vip';
  // Ausstattung im Modell: im Planungsmodus der Entwurf, in der Neubau-Vorschau nur die Banden
  const shownX = planOn ? pd.shownExtras : extrasOf(club, year);
  const venueActive = (v: Venue) => !planOn && (mode === 'alles' || v.group === mode || (v.group === 'tickets' && mode !== 'tribuenen'));

  // Kennzahlen
  const cap = st.capacity;
  const seated = seatedCapacity(blocks);
  const exp = expectedSale(club, year, { awayRep: opponentReps(g).avg });
  const expRev = Object.values(saleRevenue(club, exp.sold, year)).reduce((a, v) => a + (v ?? 0), 0);
  const log = (st.seating?.log ?? []).slice(0, 8);
  const avgAtt = log.length ? Math.round(log.reduce((a, e) => a + Object.entries(e.sold).reduce((s, [k, v]) => s + (k === 'loge' ? (v ?? 0) * 11 : v ?? 0), 0), 0) / log.length) : 0;
  const bp = st.blockProject, old = club.stadiumProject;
  const primary = lum(club.colors?.primary ?? '') < 0.18 ? (club.colors?.secondary ?? '#c0392b') : (club.colors?.primary ?? '#c0392b');
  const secondary = club.colors?.secondary ?? '#ffffff';
  const preview = planOn ? perMatch(club, shown, year) : null;
  const comfort = stadiumComfort(club, year);
  // Entwurf im Planer: dieselben Kennzahlen nach dem Umbau, oben in der Leiste als „heute › Entwurf“ mit Änderung (Wahl Pascal 15.12.2026, Mockup 05)
  const draft = (() => {
    if (!preview) return null;
    const dCap = blocksCapacity(shown);
    const dBlocks = isNew ? shown : shown.map((b) => stampBuilt(blocks.find((c) => c.id === b.id), b, year));
    const dClub = { ...club, stadium: { ...st, blocks: dBlocks, capacity: dCap, extras: pd.shownExtras ?? st.extras, built: isNew ? year : st.built, condition: isNew ? 100 : st.condition } } as typeof club;
    const dc = stadiumComfort(dClub, year);
    // Zuschauer und Eintritt heute und im Entwurf mit derselben Rechnung (Gegnerstärke, Ausstattung), damit ohne Änderung „gleich“ steht
    const rep = opponentReps(g).avg;
    const now = perMatch(club, blocks, year, rep, pd.curExtras), to = perMatch(club, shown, year, rep, pd.shownExtras);
    return { cap: dCap, seated: dCap ? Math.round((seatedCapacity(shown) / dCap) * 100) : 0, roof: Math.round(roofShare(shown) * 100),
      att0: now.visitors, att: to.visitors, rev0: now.rev, rev: to.rev, comfort: dc ? dc.score.inside : null };
  })();

  // Popover-Lage: Tribünen-Popover an den Rand gegenüber dem Block (die Vorschau bleibt sichtbar).
  // Gebäude-, Gelände- und übrige Fenster immer rechts in der Leiste zwischen Kennzahlen- und Knopfleiste
  // (Wunsch Pascal 17.12.2026); eine Führungslinie zeigt aufs angeklickte Gebäude.
  const W = wrap.current?.clientWidth ?? 1600, H = wrap.current?.clientHeight ?? 800;
  const popLeft = oldSel && anchor && anchor.x >= W / 2 ? 16 : W - POP_W - 16;
  // Fenster zwischen Kennzahlenleiste und Knopfleiste (useFreeArea): nichts überlappt.
  // Feste Größe (Wunsch Pascal): Planen/Umschalten im Popover darf es nicht wachsen lassen – Inhalt scrollt intern.
  const popTop = free.top;
  const popH = H - popTop - free.bottom;
  const popStyle = { left: popLeft, top: popTop, width: POP_W, height: popH, maxHeight: popH };
  const lead = anchor && (oldSel || venue) && (anchor.x < popLeft - 12 || anchor.x > popLeft + POP_W + 12) ? (() => {
    const edgeX = popLeft > anchor.x ? popLeft : popLeft + POP_W;
    const y = Math.max(popTop + 24, Math.min(anchor.y, popTop + 260));
    return { x1: anchor.x, y1: anchor.y, x2: edgeX, y2: y };
  })() : null;
  const vdef = venue ? venues.find((v) => v.key === venue) : null;
  const common = { g, club, gr, year, onChange, onClose: close };
  const backToPlot = () => { chooseLot(null); setFac(null); };

  return (
    // Szenen-Seite: kein Rahmen, kein Kalender – Stadion und Umfeld füllen die Fläche (shell-scene in GameShell).
    <div className="scene-page">
        <div className="gr-wrap st-wrap sv-wrap" ref={wrap} onClick={() => close()}>
          <Stadium3D blocks={shown} primary={primary} year={year} geo={cityGeo(club.city)?.geo} date={`${today.slice(0, 7)}-15`} built={isNew ? year : club.stadium.built} sites={sitesOn ? site.sites : undefined} crowd={crowdOf()} fans={fansOn} goal={goal} ceremony={ceremony} play={finalOn ? play : null} weather={wx?.cond ?? snow} land={gr.plots?.length ?? 0} plots={hood} plotsActive={!planOn && !mdOn} plotsBuyable={hood.filter((x) => x.state === 'foreign' && isAdjacent(land, x.id)).map((x) => x.id)}
            prepare={prepare ? { alt: sitesOn ? { crowd: crowdFor(!mdOn), fans: fansFor(!mdOn) } : null, altWeather: sitesOn ? (mdOn ? winterWeather(g, club) : stadiumWeather(g, club, levelOf(club.grounds, 'floodlight') > 0, { weather: wxPick, time: timePick }).cond) : null, onPrepared: prepare } : undefined} selectedPlot={plot} onPlot={(id) => { close(); setPlot(id); }} track={shownX?.track}
            equipment={{ boards: shownX ? boardsOf(shownX) : undefined, ads: shownX?.ads ?? extrasOf(club, year).ads, floodlight: levelOf(club.grounds, 'floodlight') }}
            selected={oldSel} building={planOn ? [] : bp ? (bp.rebuild ? blocks.map((b) => b.id) : [bp.blockId, ...(bp.more ?? []).map((t) => t.id)]) : []}
            compare={compare && planOn && pd.count > 0 ? blocks : null} group={openIds} link={planOn ? standLinks : undefined} linkName={planOn ? standName : undefined} ghost={isNew ? [] : planOn ? pd.list.map((t) => t.id) : []}
            blocksActive={blocksActive} venues={venues.filter((v) => !land.sites[v.key])} venueActive={venueActive} selectedVenue={venue}
            onSelect={(id, e) => (id ? selectBlock(id, e) : close())} onVenue={selectVenue} />

          <div className="sv-kpis" onClick={(e) => e.stopPropagation()}>
            <div className="sv-kpi-name"><b>{st.name}<InfoTip k="stadionBloecke" /></b><span>Kontostand {fmtDM(club.finances.balance)}</span></div>
            {(() => {
              const n = (v: number) => v.toLocaleString('de-DE');
              const seatPct = cap ? Math.round((seated / cap) * 100) : 0, roofPct = Math.round(roofShare(blocks) * 100);
              /** Kennzahl; im Planer „heute › Entwurf“ und darunter die Änderung in Farbe. */
              const cell = (key: string, now: ReactNode, label: ReactNode, d?: { to: ReactNode; diff: number; text: string }, extra?: Partial<HTMLAttributes<HTMLDivElement>>) => (
                <div key={key} {...extra} className={`${extra?.className ?? ''} ${d ? 'sv-kpi-two' : ''}`}>
                  <b className="num">{d ? <><span className="sv-kpi-was">{now}</span><span className="sv-kpi-arrow">›</span>{d.to}</> : now}</b>
                  <span>{label}</span>
                  {d && <small className={`sv-kpi-diff ${d.diff > 0 ? 'pos' : d.diff < 0 ? 'neg' : ''}`}>{d.text}</small>}
                </div>
              );
              const sg = (v: number, f: (x: number) => string) => (v > 0 ? `+${f(v)}` : v < 0 ? `−${f(-v)}` : 'gleich');
              const D = draft;
              const comfortTo = D?.comfort != null && comfort ? <>{D.comfort}<small> / 100</small></> : null;
              return <>
                {cell('cap', n(cap), 'Plätze', D ? { to: n(D.cap), diff: D.cap - cap, text: sg(D.cap - cap, n) } : undefined)}
                {cell('seat', `${seatPct} %`, 'Sitzplätze', D ? { to: `${D.seated} %`, diff: D.seated - seatPct, text: D.seated === seatPct ? 'gleich' : `${sg(D.seated - seatPct, n)} Punkte` } : undefined)}
                {cell('roof', `${roofPct} %`, <>überdacht<InfoTip k="ueberdacht" /></>, D ? { to: `${D.roof} %`, diff: D.roof - roofPct, text: D.roof === roofPct ? 'gleich' : `${sg(D.roof - roofPct, n)} Punkte` } : undefined)}
                {D ? cell('att', n(D.att0), 'Zuschauer erwartet', { to: n(D.att), diff: D.att - D.att0, text: sg(D.att - D.att0, n) })
                  : cell('att', n(avgAtt || exp.attendance), avgAtt ? 'Ø Zuschauer zuletzt' : 'Zuschauer erwartet')}
                {cell('rev', fmtDM(D ? D.rev0 : expRev), 'Eintritt je Spiel', D ? { to: fmtDM(D.rev), diff: D.rev - D.rev0, text: sg(D.rev - D.rev0, fmtDM) } : undefined)}
                {comfort && cell('comfort', <>{comfort.score.inside}{!comfortTo && <small> / 100</small>}</>, <>Stadion-Komfort<InfoTip k="stadionKomfortInnen" /></>,
                  comfortTo && D?.comfort != null ? { to: comfortTo, diff: D.comfort - comfort.score.inside, text: sg(D.comfort - comfort.score.inside, n) } : undefined,
                  { className: 'sv-kpi-comfort', onClick: () => { close(); setRebuild(true); }, role: 'button', tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter') { close(); setRebuild(true); } } })}
              </>;
            })()}
            {(bp || old) && <div className="sv-kpi-build"><b>{bp ? projectName(bp) : `Ausbau Stufe ${old!.targetLevel}`}</b><span>im Bau bis {fmtD(bp ? bp.finishDate : old!.finishDate)}{bp ? ` · ${bp.capacityLoss.toLocaleString('de-DE')} Plätze gesperrt` : ''}</span></div>}
          </div>

          {mdOn && !(oldSel || vdef || rebuild || events || plot || over) && <FinalCard final={finalDay} myId={club.id} on={finalOn} onToggle={() => { setFinalPreview((v) => !v); setPlay(null); }}
            phase={finalOn ? play?.phase ?? null : null} onPlay={(ph) => setPlay((x) => ({ phase: ph, n: (x?.n ?? 0) + 1 }))}
            weather={wx && <WeatherPick weather={wxPick} time={timePick} info={wx} onWeather={setWxPick} onTime={setTimePick} />}
            onGoal={fansOn ? () => setGoal((n) => n + 1) : undefined} goalTip={`Torjubel in der Kurve zeigen${mdFans?.opponentName ? ` – nächstes Heimspiel gegen ${mdFans.opponentName}` : ''}`} />}

          {planOn && <Planner g={g} blocks={blocks} p={pd} onChange={onChange} onClose={exitPlan} onBuilt={(t) => { pd.discard(); exitPlan(); setNotice(t); onChange(); }} />}

          {lead && (oldSel || vdef) && (
            <svg className="sv-lead" width={W} height={H}>
              <line x1={lead.x1} y1={lead.y1} x2={lead.x2} y2={lead.y2} />
              <circle cx={lead.x1} cy={lead.y1} r={4} />
            </svg>
          )}
          {(oldSel || vdef || rebuild || events || plot || over) && (
            <div className="sv-pop" style={popStyle} onClick={(e) => e.stopPropagation()}>
              {plot && !fac && <PlotPanel key={plot} g={g} id={plot} onClose={close} onChange={onChange} onBuild={(kind, key) => { chooseLot(plot); setFac({ kind, key }); }} />}
              {plot && fac?.kind === 'facility' && <FacilityDetail key={fac.key} {...common} onClose={backToPlot} k={fac.key as FacilityKey} onGoto={onGoto} />}
              {plot && fac?.kind === 'module' && <ModuleDetail key={fac.key} {...common} onClose={backToPlot} k={fac.key as GroundsModuleKey} />}
              {over && <GroundsOverview g={g} club={club} gr={gr} year={year} sel={over} onSelect={(k) => setOver(k ?? 'list')} onClose={close} onChange={onChange} onGoto={onGoto} />}
              {events && <EventsPanel g={g} onClose={close} onChange={onChange} onGoto={(s) => { if (s === 'facilities') { close(); setOver('list'); } else onGoto?.(s); }} />}
              {rebuild && <RebuildPanel g={g} onClose={close} onPlanNew={editable ? () => { close(); setNotice(null); setMode('alles'); pd.setKind('new'); pd.setStep('start'); setPlanOn(true); } : undefined} />}
              {oldSel && !editable && <div className="sv-pop-body">
                <div className="sv-pop-head"><b>{BLOCK_NAME[oldSel]}</b><button className="modal-close sv-x" onClick={() => { close(); setOldSel(null); }}>×</button></div>
                <div className="sv-note">Der laufende Stadionausbau muss erst fertig werden. Danach kannst du jeden Block einzeln umbauen.</div>
              </div>}
              {vdef && vdef.kind === 'grounds' && <ModuleDetail key={vdef.key} {...common} k={vdef.key as GroundsModuleKey} />}
              {vdef && vdef.kind === 'facility' && <FacilityDetail key={vdef.key} {...common} k={vdef.key as FacilityKey} onGoto={onGoto} />}
            </div>
          )}

          <div className="sv-bar" onClick={(e) => e.stopPropagation()}>
            {editable && <BarTileButton tile={planOn
              ? { key: 'plan', cls: 'sv-plan-btn', title: 'Planung schließen', sub: pd.count ? t('Entwurf: {0} Änderungen', pd.count) : 'Tribüne anklicken oder links wählen', on: true, onClick: exitPlan,
                  tip: 'Planer: Tribüne im Stadion anklicken oder links wählen – das Modell zeigt den Entwurf. Gebaut wird erst im letzten Schritt.' }
              : { key: 'plan', cls: 'sv-plan-btn', title: 'Stadion planen', primary: true, badge: pd.count, onClick: openPlan, tip: notice ?? undefined,
                  sub: notice ?? (comfort ? t('{0} Plätze · Komfort {1} / {2}', cap.toLocaleString('de-DE'), comfort.score.inside, 100) : t('{0} Plätze', cap.toLocaleString('de-DE'))) }} />}
            <BarTileButton tile={{ key: 'compare', cls: 'sv-compare', title: 'Vorher/Nachher', on: compare && planOn, disabled: !planOn || !pd.count, onClick: () => setCompare((c) => !c),
              sub: planOn && pd.count ? 'Entwurf und heute im Vergleich' : 'Erst etwas planen',
              tip: planOn ? 'Entwurf und Stadion heute nebeneinander: die Kamera zeigt das ganze Stadion, der Schieber teilt das Bild' : 'Erst im Planer etwas planen, dann Entwurf und heute vergleichen' }} />
            <ViewTile value={planOn ? null : mode} onChange={(k) => { exitPlan(); setMode(k as Mode); close(); }} sub="Was im Modell anklickbar ist"
              tip="Linke Maustaste gedrückt verschiebt den Blick, rechte Maustaste gedrückt dreht, das Mausrad zoomt bis ins Stadion hinein. Grundstück der Nachbarschaft anklicken zum Kaufen. Tribüne anklicken zum Planen, Gebäude anklicken zum Ausbauen – die Kassen öffnen den Kartenverkauf."
              options={([['alles', 'Alles'], ['tribuenen', 'Tribünen'], ...VENUE_GROUPS.map((v) => [v.key, v.name])] as [Mode, string][]).map(([k, n]) => ({ value: k, label: n }))} />
            <BarTileButton tile={{ key: 'matchday', cls: 'sv-matchday', title: 'Spieltag', on: mdOn, disabled: !sitesOn, onClick: toggleMatchday,
              sub: wx ? <><span translate="no">{`${Number(wx.date.slice(8, 10))}.${Number(wx.date.slice(5, 7))}. ${wx.time}`}</span> · {WEATHER_NAME[wx.cond.weather]} · <span translate="no">{`${Math.round(wx.cond.temp)} °C`}</span></> : 'Zuschauer, Wetter, Flutlicht',
              tip: 'Stadion am Spieltag zeigen: Zuschauer nach der Auslastung der letzten Heimspiele, Wetter und Tageszeit des nächsten Heimspiels' }} />
            <BarTileButton tile={{ key: 'grounds', cls: 'sv-grounds', title: 'Gelände', on: !!over, onClick: () => { const o = !over; close(); exitPlan(); setOver(o ? 'list' : null); },
              sub: t('{0} von {1} Grundstücken', ownedPlots, hood.length), tip: 'Lage und Wirkung des Geländes, Bauliste aller Einrichtungen und Anlagen' }} />
            <BarTileButton tile={{ key: 'events', cls: 'sv-events', title: 'Veranstaltungen', on: events, onClick: () => { const o = !events; close(); exitPlan(); setEvents(o); },
              sub: evOpen ? t('{0} Anfragen offen', evOpen) : evYes ? t('{0} zugesagt', evYes) : 'Keine Termine', tip: 'Konzerte, Sportfeste und Feiern im Stadion: Anfragen, Termine, Einnahmen' }} />
            <BarTileButton tile={{ key: 'tickets', cls: 'sv-tickets', title: 'Kartenverkauf', onClick: () => onGoto?.('kartenverkauf'),
              sub: t('Ø {0} · {1} % ausgelastet', (avgAtt || exp.attendance).toLocaleString('de-DE'), Math.round(Math.min(1, (avgAtt || exp.attendance) / Math.max(1, cap)) * 100)),
              tip: 'Preise je Tribüne, Preiskategorie je Spiel, Prognose' }} />
            <BarTileButton tile={{ key: 'budget', cls: 'sv-budget', title: 'Budget ändern', on: budgetOpen, onClick: () => { close(); setBudgetOpen(true); },
              sub: infraRoom == null ? 'Saisonbudget' : t('Infrastruktur frei {0}', fmtDM(Math.max(0, infraRoom))),
              tip: 'Saisonbudget neu aufteilen: Gehälter, Transfers, Infrastruktur, Jugend, Reserve' }} />
          </div>
          {budgetOpen && <BudgetModal g={g} onClose={() => { setBudgetOpen(false); onChange(); }} />}
        </div>
    </div>
  );
}
