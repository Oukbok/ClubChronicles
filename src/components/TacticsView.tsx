// =============================================================================
// TAKTIK (Aufstellung › Taktik) – Runde 4 (Wahl Pascal 12/2026: Mockup runde4/06)
// -----------------------------------------------------------------------------
// Kopf: Grundidee, Formation mit Ball · gegen den Ball, rechts „Neue Taktik erstellen“,
// „Taktik speichern“ / „Taktik laden“. Darunter drei Spalten:
//   links  Feld mit Umschalter „Mit Ball“ / „Gegen den Ball“ (Punkte mit Namen); Klick auf
//          einen Spieler öffnet sein Fenster (großes Feld, Rolle, Einzelanweisungen, Harmonie)
//   Mitte  die 13 Anweisungen als Kacheln mit großen Symbolen, Spielraum mit Pfeilen/Schloss;
//          Klick auf eine Kachel öffnet das Fenster der Anweisung
//   rechts Übersicht nach Dritteln, Eingespielt / Energieverlust (Worte) / Müde ab, nächster
//          Gegner mit Gegenspieler im Fokus, Kapitän und Standards
// Liest/schreibt direkt g.clubs[managedClubId].tactics (wie LineupView).
// Teile in components/tactics/, CSS 28-tactics.css (`.tax-*`) und 28-tactics-r4.css.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Tactics } from '../types';
import type { Game } from '../game/state';
import { lineupFacts } from '../engine/lineupFacts';
import { seasonYearOf } from '../engine/match/era';
import { validOppFocus } from '../engine/playerInstr';
import { defFormationOf } from '../engine/defShape';
import { cohesionInfo } from '../game/cohesionGame';
import { nextOpponent, oppName } from '../game/opponentView';
import { useSubTab } from '../ui/SubTabs';
import { InfoTip } from '../ui/InfoTip';
import { effectiveFormation } from './lineup/lineupOps';
import { FocusPicker, type FocusCand } from './tactics/FocusPicker';
import { OPP_FOCUS, type InstrKey } from './tactics/instructions';
import { InstrPopup } from './tactics/InstrPopup';
import { InstrTiles } from './tactics/InstrTiles';
import { opponentSpots } from './tactics/oppSpots';
import { focusLink } from './tactics/playerInstructions';
import { PlayerPopup } from './tactics/PlayerPopup';
import { ShapePitch, againstSpots, type Dot } from './tactics/ShapePitch';
import Seg from '../ui/Seg';
import { useDelayedPlayerCard } from './playerCard/PlayerCardFloat';
import { attQuality, defQuality, demandGrid, lanesOf, sideCover } from '../engine/defCover';
import { CoverLayer, type CoverStyle } from './tactics/CoverLayer';
import type { FocusView, Phase } from './tactics/TacticPitch';
import { TacticOverview } from './tactics/TacticOverview';
import { TacticSaveLoad } from './tactics/TacticSaveLoad';
import { tacticBaseOf } from './tactics/tacticBase';
import { TacticWizard } from './tactics/wizard/TacticWizard';
import Icon from './Icon';

export default function TacticsView({ g, onChange }: { g: Game; onChange: () => void }) {
  const clubId = g.managedClubId;
  const myClub = g.clubs[clubId];
  const t: Tactics = myClub.tactics;
  const [, force] = useState(0);
  const [phase, setPhase] = useSubTab<Phase>('taktik-phase', 'ball');
  const today = g.calendar.currentDate;
  const year = seasonYearOf(today);
  const set = (patch: Partial<Tactics>) => { Object.assign(t, patch); force((n) => n + 1); onChange(); };
  const [wizard, setWizard] = useState(false);
  const [wizNote, setWizNote] = useState<string | null>(null);
  const [instr, setInstr] = useState<InstrKey | null>(null);
  const [player, setPlayer] = useState<string | null>(null);
  const base = tacticBaseOf(g);

  const tJson = JSON.stringify(t);
  const formation = useMemo(() => effectiveFormation(t), [t.formation, JSON.stringify(t.slotLayout ?? null)]); // eslint-disable-line react-hooks/exhaustive-deps
  const map = t.lineupMap ?? {};

  // Kommender Gegner und seine voraussichtliche Elf (für den Gegenspieler im Fokus)
  const nx = useMemo(() => nextOpponent(g), [today, g.fixtures.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const opp = nx ? g.clubs[nx.opp] ?? null : null;
  const spots = useMemo(() => opponentSpots(opp, g.players, year), [opp?.id, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const cands: FocusCand[] = useMemo(() => {
    const name = opp ? oppName(g, opp.id) : '';
    return spots.map((s) => ({ p: s.p, pos: s.pos, group: s.xi ? `Voraussichtliche Elf – ${name}` : 'Weitere Spieler' }));
  }, [spots]); // eslint-disable-line react-hooks/exhaustive-deps
  const focusOk = validOppFocus(t.oppFocus, opp?.playerIds, g.players) ? t.oppFocus : undefined;
  const focusKey = focusOk ? `${focusOk.playerId}:${focusOk.mode}` : '';
  const link = useMemo(() => (focusOk ? focusLink(t, opp ?? undefined, g.players) : null), [focusKey, tJson]); // eslint-disable-line react-hooks/exhaustive-deps
  const focusView: FocusView | null = useMemo(() => {
    if (!focusOk) return null;
    const sp = spots.find((s) => s.p.id === focusOk.playerId);
    const p = g.players[focusOk.playerId];
    if (!sp || !p) return null;
    const mode = OPP_FOCUS.modes.find((m) => m.mode === focusOk.mode)?.label.toLowerCase() ?? '';
    return { name: p.lastName, mode, x: sp.x, y: sp.y, markerSlot: link?.markerSlot ?? null };
  }, [focusKey, spots, link?.markerSlot]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kennzahlen der Elf und Eingespieltheit
  const facts = useMemo(() => lineupFacts(t, g.players, year, link?.targetPos), [tJson, today, link?.targetPos]); // eslint-disable-line react-hooks/exhaustive-deps
  const cohesion = useMemo(() => cohesionInfo(g, myClub)?.total ?? null, [tJson, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const tired = facts.firstTired ? g.players[facts.firstTired.playerId] : undefined;

  // Feld links: Punkte mit Namen; gegen den Ball dieselben Marker und Namen an den Plätzen der Form gegen den Ball,
  // ohne Linien zur Lage mit Ball (Wunsch Pascal 13.12.2026). Hover zeigt die Spieler-Infokarte.
  const name = (id: string) => g.players[map[id] ?? '']?.lastName;
  const extra = (id: string) => { const p = g.players[map[id] ?? '']; return p ? { cap: t.captainId === p.id, inj: !!p.injury } : {}; };
  const dots: Dot[] = useMemo(() => {
    const spots = phase === 'ball' ? formation.slots : againstSpots(t, year, formation.slots);
    return spots.map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with', pos: s.position, name: name(s.id), ...extra(s.id) }));
  }, [phase, formation, tJson]); // eslint-disable-line react-hooks/exhaustive-deps
  // Abwehr-Karte gegen den kommenden Gegner (engine/defCover.ts): rot = seine Angriffsräume, grün = von uns abgedeckt
  const covStyle = ((typeof localStorage !== 'undefined' && localStorage.getItem('coverMock')) || 'heat') as CoverStyle;
  const [covStep, setCovStep] = useState<1 | 2>(2);
  const cov = useMemo(() => {
    const xi = spots.filter((s) => s.xi);
    if (phase !== 'gegen' || !xi.length) return null;
    const cover = sideCover({ t, slots: formation.slots, q: (id) => { const p = g.players[map[id] ?? '']; return p ? defQuality(p) : null; } }, year, 34, 52);
    const demand = demandGrid(opp?.tactics, year, xi.map((s) => ({ x: 100 - s.x, y: 100 - s.y, pos: s.pos, q: attQuality(s.p) })), 34, 52);
    return { cover, demand, lanes: lanesOf(cover, demand), rings: xi.filter((s) => s.pos !== 'TW').map((s) => ({ x: s.x, y: s.y })) };
  }, [phase, tJson, spots]); // eslint-disable-line react-hooks/exhaustive-deps
  const hoverCard = useDelayedPlayerCard(false);
  const hoverDot = (id: string) => hoverCard.bind(g.players[map[id] ?? '']);
  const def = defFormationOf(t);

  return (
    <div className="tax-page tax-r4" data-formation={formation.id}>
      {/* Kopf in drei Karten über den Spalten (Wahl Pascal 7.12.2026, Mockup kopfzeile/4): kein Text auf dem Holz */}
      <div className="tax-head tax-head-cards">
        <div className="card tax-hc">
          <span className="tax-hkv"><span className="k">Offensiv</span><span className="v">{formation.label}</span></span>
          <span className="tax-hkv"><span className="k">Defensiv</span><span className="v">{def?.label ?? 'wie offensiv'}</span></span>
          <InfoTip k="taktikFormation" />
        </div>
        <div className="card tax-hc">
          <span className="tax-hkv grow"><span className="k">Grundidee</span><span className="v" data-base={base?.name ?? ''}>{base?.name ?? 'Keine'}</span></span>
          {wizNote && <span className="tax-sl-note" role="status">{wizNote}</span>}
          <button type="button" className="b3 b3-primary tax-big-btn" data-act="tactic-wizard" onClick={() => setWizard(true)}>
            <Icon name="tactics" size={22} /> Neue Taktik erstellen
          </button>
        </div>
        <div className="card tax-hc tax-hc-sl"><TacticSaveLoad g={g} t={t} year={year} set={set} /></div>
      </div>
      <div className="tax-cols">
        <section className="card tax-box tsp-box" aria-label="Spielfeld">
          <div className="tsp-top">
            <div className="tpb" role="radiogroup" aria-label="Phase">
              {([['ball', 'Offensiv', 'matchball', 'mit Ball'], ['gegen', 'Defensiv', 'shield', 'gegen den Ball']] as const).map(([v, l, ic, sub]) => (
                <button key={v} type="button" role="radio" aria-checked={phase === v} className={`tpb-b${phase === v ? ' on' : ''}`} onClick={() => setPhase(v)}>
                  <Icon name={ic} size={28} /><span className="tpb-t"><b>{l}</b><small>{sub}</small></span>
                </button>))}
            </div>
          </div>
          {cov && covStyle === 'steps' && (
            <Seg<1 | 2> size="s" value={covStep} onChange={setCovStep} aria-label="Schritt"
              options={[{ v: 1, label: '1 · Gegner' }, { v: 2, label: '2 · Mit deiner Abwehr' }]} />
          )}
          <ShapePitch big dots={covStyle === 'steps' && covStep === 1 && cov ? [] : dots} sel={player} onPick={setPlayer} hover={hoverDot} className="tsp-pitch"
            under={cov ? <CoverLayer {...cov} style={covStyle} step={covStep} rings={covStyle === 'lanes' || covStyle === 'zones' ? undefined : cov.rings} /> : undefined} />
          {hoverCard.card}
          {cov && opp
            ? <div className="tsp-hint tsp-cov"><span className="sw r" />Angriffsräume {oppName(g, opp.id)} <span className="sw g" />von dir abgedeckt</div>
            : <div className="tsp-hint">Spieler anklicken: Rolle, Einzelanweisungen, Harmonie</div>}
        </section>
        <InstrTiles t={t} year={year} base={base} onOpen={setInstr} set={set} />
        <TacticOverview t={t} year={year} players={g.players} facts={facts} cohesion={cohesion} tiredName={tired?.lastName ?? null}
          opp={nx ? { name: oppName(g, nx.opp), home: nx.home, t: opp?.tactics ?? null, club: opp, date: nx.date, comp: nx.comp } : null}
          focus={<FocusPicker focus={focusOk} cands={cands} onChange={(f) => set({ oppFocus: f })}
            empty={nx ? 'Vom kommenden Gegner liegen keine Kaderdaten vor.' : 'Kein Spiel angesetzt.'} />} />
      </div>
      {instr && <InstrPopup t={t} year={year} players={g.players} base={base} k={instr} onApply={set} onClose={() => setInstr(null)} />}
      {player && <PlayerPopup g={g} t={t} year={year} formation={formation} slot={player} phase={phase} focus={focusView} set={set} onClose={() => setPlayer(null)} />}
      {wizard && <TacticWizard g={g} t={t} year={year} onClose={() => setWizard(false)} onApplied={(n) => { setWizNote(n); force((x) => x + 1); onChange(); }} />}
    </div>
  );
}
