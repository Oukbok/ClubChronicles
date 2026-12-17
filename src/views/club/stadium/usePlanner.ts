// =============================================================================
// Zustand des Stadion-Planers (nur Oberfläche): ein Entwurf des ganzen Stadions
// (14 Blöcke), bearbeitet je Tribüne (engine/stadiumStands.ts). Zwei Vorhaben:
// `remodel` = Umbau des Bestands (Entwurf startet beim heutigen Stadion, gebaut
// werden nur die geänderten Blöcke) und `new` = Neubau (Entwurf startet bei einer
// Vorgabe aus Plätzen, Stehplätzen, Dach und Stil und lässt sich je Tribüne
// anpassen). Gemerkt je Spielstand im localStorage; der Spielstand selbst ändert
// sich erst mit „Bauen“.
// =============================================================================
import { useEffect, useState } from 'react';
import { yearOf } from '../../../engine/economy';
import { vipAvailable } from '../../../engine/stadiumBlocks';
import { extrasOf, freshExtras, sameBoards, type StadiumExtras } from '../../../engine/stadiumExtras';
import { followsRules } from '../../../engine/stadiumRules';
import { STAND_KEYS, templateBlocks, type StandKey } from '../../../engine/stadiumStands';
import { nextSelection, ringPos, type PickHow } from './standSelect';
import { REBUILD_MIN, rebuildBlocks, type RebuildSpec } from '../../../engine/stadiumStandard';
import { stadiumStyle } from '../../../engine/stadiumStyles';
import type { BuildMode } from '../../../game/stadiumBuild';
import { personOf } from '../../../game/person';
import type { Game } from '../../../game/state';
import type { StadiumBlock } from '../../../types';
import { PlanMap, applyPlan, cleanPlan, planList, putInPlan } from './planModel';

export type PlanKind = 'remodel' | 'new';
export type StepId = 'start' | 'stands' | 'extras' | 'look' | 'build' | 'check';
export const STEPS: Record<PlanKind, { id: StepId; name: string }[]> = {
  remodel: [{ id: 'start', name: 'Vorhaben' }, { id: 'stands', name: 'Tribünen' }, { id: 'extras', name: 'Ausstattung' }, { id: 'look', name: 'Gestaltung' }, { id: 'build', name: 'Bauablauf' }, { id: 'check', name: 'Prüfen' }],
  new: [{ id: 'start', name: 'Vorhaben' }, { id: 'stands', name: 'Tribünen' }, { id: 'extras', name: 'Ausstattung' }, { id: 'look', name: 'Gestaltung' }, { id: 'check', name: 'Prüfen' }],
};

const KEY = 'fm_stadium_plan';
// Entwurf gehört zu genau diesem Stadion: Verein, Manager, Startjahr und heutiger Bestand (Baujahr, Plätze). Sonst tauchte
// in einem anderen Spielstand mit gleichem Verein und Manager (z. B. die Test-Vorlagen) ein fremder Entwurf auf (Pascal 17.12.2026).
const fingerprint = (g: Game) => {
  const st = g.clubs[g.managedClubId]?.stadium;
  return `${g.managedClubId}|${personOf(g).manager?.name ?? ''}|${(g as unknown as { startYear?: number }).startYear ?? 1975}|${st?.built ?? ''}|${(st?.capacity ?? 0) + (st?.blockProject?.capacityLoss ?? 0)}`;
};
const sameX = (a: StadiumExtras, b: StadiumExtras) => a.ads === b.ads && a.track === b.track && sameBoards(a, b);

interface Stored { fp?: string; plan?: PlanMap; extras?: StadiumExtras | null; newExtras?: StadiumExtras | null; mode?: BuildMode; kind?: PlanKind; spec?: RebuildSpec; fresh?: StadiumBlock[] }
function load(g: Game, blocks: StadiumBlock[]): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const d = JSON.parse(raw) as Stored;
    if (d.fp !== fingerprint(g)) return {};
    const plan = d.plan ? cleanPlan(blocks, d.plan) : {};
    return { ...d, plan: followsRules(applyPlan(blocks, plan)) ? plan : {}, fresh: d.fresh && followsRules(d.fresh) ? d.fresh : undefined };
  } catch { return {}; }
}

export function usePlanner(g: Game, blocks: StadiumBlock[], editable: boolean) {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(g.calendar.currentDate);
  const curX = extrasOf(club, year);
  const [stored] = useState<Stored>(() => (editable ? load(g, blocks) : {}));
  const [kind, setKindRaw] = useState<PlanKind>(stored.kind ?? 'remodel');
  // Neubau-Entwurf bleibt gemerkt, auch wenn gerade der Umbau gezeigt wird (Klick aufs Stadion wechselt zum Umbau)
  const [hadNew, setHadNew] = useState(!!stored.fresh || stored.kind === 'new');
  const [step, setStep] = useState<StepId>('start');
  const [plan, setPlan] = useState<PlanMap>(stored.plan ?? {});
  const defaultSpec = (): RebuildSpec => ({
    capacity: Math.max(REBUILD_MIN, Math.round((club.stadium.capacity + (club.stadium.blockProject?.capacityLoss ?? 0)) / 1000) * 1000),
    standing: year < 1995 ? 2 : 1, roof: year < 1990 ? 'partial' : 'full', lounges: 0, vip: vipAvailable(year), style: stadiumStyle(club.stadium).line,
  });
  /** Vorgabe: Platzarten, Dach, VIP und Stil aus rebuildBlocks, Größe als rundes Stadion (templateBlocks). */
  const template = (sp: RebuildSpec) => templateBlocks(rebuildBlocks(sp, year), sp.capacity, year);
  const [spec, setSpecRaw] = useState<RebuildSpec>(stored.spec ?? defaultSpec);
  const [fresh, setFresh] = useState<StadiumBlock[]>(() => stored.fresh ?? template(stored.spec ?? defaultSpec()));
  const [extrasRaw, setExtras] = useState<StadiumExtras | null>(stored.extras ?? null);
  // Ausstattung des Neubaus (Wunsch Pascal 15.12.2026): eigener Entwurf, Ausgangspunkt ist die mitgelieferte Ausstattung
  const [newXRaw, setNewX] = useState<StadiumExtras | null>(stored.newExtras ?? null);
  const [mode, setMode] = useState<BuildMode>(stored.mode ?? 'stages');
  // Gewählte Tribünen (Wunsch Pascal 14.12.2026): Klick wählt genau eine, mit Shift mehrere (nur Tribünen, die Ecken allein)
  const [sel, setSel] = useState<StandKey[]>([]);
  // Letzte Wahl im Ring (Anfang eines Shift-Bereichs), standSelect.ts
  const [anchor, setAnchor] = useState<number | null>(null);
  const open: StandKey | null = sel.length === 1 ? sel[0] : null;
  const setOpen = (k: StandKey | null) => setSel(k ? [k] : []);
  const baseX = kind === 'new' ? freshExtras(club, fresh, year) : curX;
  const rawX = kind === 'new' ? newXRaw : extrasRaw;
  const extras = rawX && !sameX(rawX, baseX) ? rawX : null;
  const list = planList(blocks, plan);
  useEffect(() => {
    try {
      if (list.length || extras || kind === 'new' || hadNew) localStorage.setItem(KEY, JSON.stringify({ fp: fingerprint(g), plan, extras: extrasRaw, newExtras: newXRaw, mode, kind, spec, fresh: kind === 'new' || hadNew ? fresh : undefined }));
      else localStorage.removeItem(KEY);
    } catch { /* ohne Speicher */ }
  }, [plan, extrasRaw, newXRaw, mode, kind, spec, fresh, hadNew]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Entwurf des ganzen Stadions und der Weg, ihn zu ändern (je nach Vorhaben). */
  const design = kind === 'new' ? fresh : applyPlan(blocks, plan);
  const setDesign = (next: StadiumBlock[]) => { if (kind === 'new') setFresh(next); else setPlan(putInPlan(blocks, {}, next)); };
  const setSpec = (patch: Partial<RebuildSpec>) => { const s = { ...spec, ...patch }; setSpecRaw(s); setFresh(template(s)); };
  const setKind = (k: PlanKind) => { setKindRaw(k); setOpen(null); if (k === 'new') setHadNew(true); };
  const steps = STEPS[kind];
  const at = Math.max(0, steps.findIndex((s) => s.id === step));
  const discard = () => { setPlan({}); setExtras(null); setNewX(null); setOpen(null); setKindRaw('remodel'); setHadNew(false); const s = defaultSpec(); setSpecRaw(s); setFresh(template(s)); setStep('start'); };
  /** Tribüne wählen (Grundriss oder Modell): Klick = nur diese, Strg = einzeln dazu/weg, Shift = Bereich rund ums Stadion. */
  const pickStand = (k: StandKey, how: PickHow = 'only', pos = ringPos(k)) => {
    const r = nextSelection(sel, anchor, k, pos, how);
    setSel(r.sel); setAnchor(r.anchor);
  };
  /** „Ganzes Stadion auswählen“ / „Auswahl aufheben“. */
  const selectAll = () => { setSel([...STAND_KEYS]); setAnchor(null); };
  const clearSel = () => { setSel([]); setAnchor(null); };
  /** Tribüne im Modell angeklickt: Schritt „Tribünen“ mit dieser Wahl. `fromView` = Planer war zu: dann Schritt „Vorhaben“ im Umbau des
   *  heutigen Stadions, nie ein gemerkter Neubau-Entwurf (Pascal 17.12.2026: Stadion darf sich beim Anklicken nicht verwandeln). */
  const openStand = (k: StandKey | null, how: PickHow = 'only', pos?: number, fromView = false) => {
    if (!k) { clearSel(); return; }
    // Planer war zu (Wunsch Pascal 17.12.2026): immer erst Schritt 1 „Vorhaben“ mit dem heutigen Stadion, nichts gewählt
    if (fromView) { setKindRaw('remodel'); clearSel(); setStep('start'); return; }
    pickStand(k, how, pos ?? ringPos(k));
    setStep('stands');
  };

  return {
    kind, setKind, step: steps[at].id, steps, at, setStep, next: () => setStep(steps[Math.min(steps.length - 1, at + 1)].id), back: () => setStep(steps[Math.max(0, at - 1)].id),
    plan, list, design, setDesign, spec, setSpec, open, setOpen, sel, pickStand, openStand, selectAll, clearSel,
    extras, curExtras: baseX, shownExtras: extras ?? baseX, setExtras: kind === 'new' ? setNewX : setExtras, mode, setMode, discard,
    /** Etwas geplant? (Zähler am Knopf „Stadion planen“) */
    count: kind === 'new' ? 1 : list.length + (extras ? 1 : 0),
  };
}
export type PlannerState = ReturnType<typeof usePlanner>;
