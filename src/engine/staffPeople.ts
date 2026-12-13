// =============================================================================
// MITARBEITER 2.0 — echte Personen statt Rollen-Schalter
// -----------------------------------------------------------------------------
// Jede angestellte Rolle ist eine Person mit Qualität (1–99), Spezialgebiet,
// Methodenstand (Jahr, in dem ihr Wissen aktuell war), Alter und Vereinstreue.
//
// Wirkung:
//   • Entwicklung der Spieler: Niveau, Besetzung und Güte des Trainerteams –
//     engine/coaching.ts (Decke des Potenzials, Lerntempo, Abzüge ohne Cheftrainer
//     oder mit zu wenigen Co-Trainern).
//   • Methodenstand veraltet: ab 8 Jahren ohne Fortbildung sinkt die Wirkung.
//   • Spezialisten wirken nur auf passende Spieler (Torwart-, Technik-, Taktik-, Athletiktrainer).
//   • Förderspieler (max. 3) bekommen mehr Aufmerksamkeit – der Rest etwas weniger.
//   • Gute Leute werden abgeworben; Treue und ein großer Verein halten sie.
// Fähigkeiten, Stellen, Eignung: engine/staffSkills.ts. Personen erzeugen: engine/staffGen.ts.
// =============================================================================

import { STAFF_BY_ID, STAFF_CAPS, STAFF_COST_BASE, StaffEffects, StaffRole, staffSalaryScale } from '../data/staff';
import { makeName, pickOrigin } from '../data/origins';
import type { CoachPhilosophy, CoachStyle, Player } from '../types';
import type { CoachSkill, ExProInfo, StaffTrait } from './staffSkills';

export type CoachSpecialty = 'allround' | 'athletik' | 'technik' | 'taktik' | 'torwart' | 'mental' | 'jugend';

export const SPECIALTY_LABEL: Record<CoachSpecialty, string> = {
  allround: 'Allrounder', athletik: 'Athletik', technik: 'Technik', taktik: 'Taktik',
  torwart: 'Torwart', mental: 'Mentales', jugend: 'Nachwuchs',
};

export interface StaffMember {
  id: string;
  roleId: string;
  name: string;
  age: number;
  /** Fachliche Qualität 1–99 (Eignung für die besetzte Stelle). */
  quality: number;
  specialty: CoachSpecialty;
  /** Jahr, in dem der Methodenstand aktuell war (Ausbildung/letzte Fortbildung). */
  methodYear: number;
  /** Vereinstreue 0–100 (schützt vor Abwerbung). */
  loyalty: number;
  /** Gehaltsfaktor relativ zur Kostenklasse der Rolle. */
  salaryFactor: number;
  hired: string;
  // --- Trainerteam (engine/staffSkills.ts, game/staffWorld.ts); fehlt bei alten Spielständen ---
  /** Fachgebiete heute (1–99); `quality` folgt daraus je Rolle. */
  skills?: Partial<Record<CoachSkill, number>>;
  /** Erreichbarer Höchststand je Fachgebiet (Lernen im Beruf). */
  pot?: Partial<Record<CoachSkill, number>>;
  /** Ehemaliger Profi (Karriere-Eckdaten). */
  exPro?: ExProInfo;
  /** Nationalität (Kürzel). */
  nat?: string;
  /** Vertragsende (ISO). */
  contractEnd?: string;
  /** Nur Arbeitsmarkt: Verein, bei dem die Person angestellt ist (fehlt = vereinslos). */
  clubId?: string;
  /** Nur Arbeitsmarkt: seit wann vereinslos (Jahr). */
  freeSince?: number;
  /** Eigenschaft (höchstens eine; engine/staffSkills.ts `TRAIT_LABEL`). */
  traits?: StaffTrait[];
  /** Beruf des Quereinsteigers (Schlüssel aus engine/staffGen.ts `KINDS`). */
  bg?: string;
  /** Verein, mit dem die Person verbunden ist (ehemaliger Spieler mit vielen Einsätzen dort). */
  home?: string;
  /** Kommt aus dem Trainerpool der KI (game/coachCarousel.ts): Spielidee und Ansehen als Cheftrainer. */
  coach?: { id: string; style: CoachStyle; philosophy: CoachPhilosophy; rep: number; formation?: string };
  /** Jahr der letzten Fortbildung (eine je Jahr). */
  course?: number;
  /** Ausgehandelte Vertragspunkte (game/staffTalk.ts): Erfolgsprämie in Monatsgehältern, Abfindungsregel, Abwerbeschutz. */
  deal?: { bonus?: number; sev?: 'cap' | 'full'; protect?: boolean };
}

/** Trainingsphilosophie je Saisonphase (wenig Klickarbeit, spürbare Wirkung). */
export type TrainingFocus = 'balance' | 'belastung' | 'technik' | 'regeneration' | 'jugend';
export type SeasonPhase = 'vorbereitung' | 'hinrunde' | 'winter' | 'rueckrunde';

export const FOCUS_LABEL: Record<TrainingFocus, string> = {
  balance: 'Ausgewogen', belastung: 'Hohe Belastung', technik: 'Technik & Taktik', regeneration: 'Schonung', jugend: 'Talente fördern',
};
export const FOCUS_INFO: Record<TrainingFocus, string> = {
  balance: 'Keine Schwerpunkte, keine Nebenwirkungen.',
  belastung: 'Mehr Entwicklung (+6 %), aber höheres Verletzungsrisiko (+20 %) und weniger Frische.',
  technik: 'Mehr Entwicklung bei Technikern und jungen Spielern (+5 %), etwas weniger bei Älteren.',
  regeneration: 'Weniger Verletzungen (−20 %), dafür langsamere Entwicklung (−5 %).',
  jugend: 'Spieler bis 23 entwickeln sich schneller (+10 %), Ältere langsamer (−4 %).',
};
export const PHASE_LABEL: Record<SeasonPhase, string> = {
  vorbereitung: 'Vorbereitung (Jul–Aug)', hinrunde: 'Hinrunde (Sep–Nov)', winter: 'Winter (Dez–Jan)', rueckrunde: 'Rückrunde (Feb–Jun)',
};

export function phaseOf(dateISO: string): SeasonPhase {
  const m = Number(dateISO.slice(5, 7));
  if (m === 7 || m === 8) return 'vorbereitung';
  if (m >= 9 && m <= 11) return 'hinrunde';
  if (m === 12 || m === 1) return 'winter';
  return 'rueckrunde';
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// -----------------------------------------------------------------------------
// Kandidaten & Personen
// -----------------------------------------------------------------------------
function specialtyFor(roleId: string, r: () => number): CoachSpecialty {
  if (roleId === 'torwarttrainer') return 'torwart';
  if (roleId === 'konditionstrainer' || roleId === 'athletiktrainer') return 'athletik';
  if (roleId === 'jugendtrainer' || roleId === 'nachwuchskoord') return 'jugend';
  if (roleId === 'sportpsychologe' || roleId === 'fussballpsychologe') return 'mental';
  if (roleId === 'cheftrainer' || roleId === 'cotrainer') {
    const opts: CoachSpecialty[] = ['allround', 'allround', 'technik', 'taktik', 'athletik', 'mental'];
    return opts[Math.floor(r() * opts.length)];
  }
  return 'allround';
}

/**
 * Drei Bewerber für eine Rolle: günstiger Nachwuchsmann, solide Kraft, Spitzenkraft.
 * Die Spitzenkraft ist teuer und oft älter (Methodenstand evtl. nicht mehr frisch).
 */
export function makeCandidates(roleId: string, year: number, clubRep: number, r: () => number): StaffMember[] {
  const out: StaffMember[] = [];
  const tiers = [
    { q: [51, 72], age: [27, 36], fac: 0.7, method: [0, 2] },
    { q: [72, 84], age: [34, 52], fac: 1.0, method: [0, 10] },
    { q: [84, 96], age: [40, 62], fac: 2.0, method: [2, 16] },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    // Kleine Vereine bekommen seltener echte Spitzenkräfte.
    const repCap = i === 2 ? Math.round(79 + clubRep / 5) : 99;
    const quality = Math.min(repCap, t.q[0] + Math.floor(r() * (t.q[1] - t.q[0] + 1)));
    const age = t.age[0] + Math.floor(r() * (t.age[1] - t.age[0] + 1));
    const origin = pickOrigin(year, r, true);
    const n = makeName(origin, r, year - age);
    out.push({
      id: `st_${roleId}_${year}_${Math.floor(r() * 1e9)}`,
      roleId, name: `${n.firstName} ${n.lastName}`.trim(), age, quality,
      specialty: specialtyFor(roleId, r),
      methodYear: year - (t.method[0] + Math.floor(r() * (t.method[1] - t.method[0] + 1))),
      loyalty: 30 + Math.floor(r() * 50),
      salaryFactor: Math.round((t.fac * (0.85 + (quality - 49) / 100) + r() * 0.2) * 100) / 100,
      hired: '',
    });
  }
  return out;
}

/** Bestehende Rollen-Listen (alte Spielstände) in Personen umwandeln. */
export function migrateStaff(roleIds: string[], year: number, r: () => number): StaffMember[] {
  return roleIds.filter((id) => STAFF_BY_ID[id]).map((id) => {
    const c = makeCandidates(id, year, 60, r)[1];
    return { ...c, hired: `${year}-07-01` };
  });
}

export function memberMonthlySalary(m: StaffMember, scale: number): number {
  const role = STAFF_BY_ID[m.roleId];
  if (!role) return 0;
  return Math.round(STAFF_COST_BASE[role.costClass] * m.salaryFactor * staffSalaryScale(role, scale));
}

/** Methodenstand: nach 8 Jahren ohne Fortbildung verliert die Arbeit an Wirkung. */
export function methodFactor(m: StaffMember, year: number): number {
  // Lernfreudige halten sich selbst auf dem Laufenden (Abzug höchstens 5 %).
  return clamp(1 - Math.max(0, year - m.methodYear - 8) * 0.025, m.traits?.includes('lernfreudig') ? 0.95 : 0.65, 1);
}

/** Grundstufe der Skala 1–99: Veraltete Methoden kosten einen Teil des Abstands darüber (nie darunter). */
const METHOD_BASE = 49;
/** Wirksame Stärke 1–99 aus einer Eignung `q` und dem Methodenstand. */
export function effectiveOf(q: number, m: StaffMember, year: number): number {
  return q <= METHOD_BASE ? q : METHOD_BASE + (q - METHOD_BASE) * methodFactor(m, year);
}
/** Wirksame Stärke 1–99 in der besetzten Stelle. */
export function effectiveQuality(m: StaffMember, year: number): number {
  return effectiveOf(m.quality, m, year);
}
/**
 * Wirkung einer Stärke 1–99 relativ zu einer Spitzenkraft (84 = 1): wächst quadratisch,
 * schwache Leute bringen wenig (50 ≈ 0,22, 69 ≈ 0,59), sehr starke etwas mehr (99 ≈ 1,52).
 * Gemeinsame Kurve für Fachwirkung, Spezialisten, Trainingsqualität und Abdeckung des Stabs.
 */
export const effectShare = (level: number): number => (Math.max(0, level - 20) / 64) ** 2;

// -----------------------------------------------------------------------------
// Wirkung
// -----------------------------------------------------------------------------
/** Gedeckelte Effekte wie bisher, aber nach Qualität gewichtet. */
export function staffEffectsFromMembers(members: StaffMember[], year: number): StaffEffects {
  let injuryReduction = 0, rehabReduction = 0, recovery = 0, scouting = 0, reach = 0;
  for (const m of members) {
    const r: StaffRole | undefined = STAFF_BY_ID[m.roleId];
    if (!r) continue;
    // Faktor auf die Fachwirkung: 1 bei Stärke 78, mindestens 0,35, höchstens 1,5.
    const q = clamp(effectShare(effectiveQuality(m, year)) * 1.27, 0.35, 1.5);
    injuryReduction += (r.injuryReduction ?? 0) * q;
    rehabReduction += (r.rehabReduction ?? 0) * q;
    recovery += (r.recovery ?? 0) * q;
    scouting += (r.scouting ?? 0) * q;
    reach += (r.reach ?? 0) * q;
  }
  return {
    injuryReduction: Math.min(STAFF_CAPS.injuryReduction, injuryReduction),
    rehabReduction: Math.min(STAFF_CAPS.rehabReduction, rehabReduction),
    recovery: Math.min(STAFF_CAPS.recovery, recovery),
    scouting: Math.min(STAFF_CAPS.scouting, scouting),
    reach: Math.min(STAFF_CAPS.reach, reach),
  };
}

const OFFENSIVE = new Set(['OM', 'RA', 'LA', 'RM', 'LM', 'MS', 'HS', 'ZM', 'FL']);
const DEFENSIVE = new Set(['LIB', 'IV', 'RV', 'LV', 'DM', 'VS', 'AV']);

/** Spezialisten-Bonus für einen Spieler (Multiplikator 1,00 … 1,10). */
export function specialistBoost(members: StaffMember[], p: Player, year: number): number {
  let b = 0;
  for (const m of members) b += specialistShare(m, p, year);
  return 1 + Math.min(0.1, b);
}

function specialistShare(m: StaffMember, p: Player, year: number): number {
  const q = clamp(effectShare(effectiveQuality(m, year)) * 0.7, 0, 1); // 0..1
  switch (m.specialty) {
    case 'torwart': return p.naturalPosition === 'TW' ? 0.08 * q : 0;
    case 'technik': return OFFENSIVE.has(p.naturalPosition) ? 0.05 * q : 0;
    case 'taktik': return DEFENSIVE.has(p.naturalPosition) ? 0.05 * q : 0;
    case 'athletik': return 0.025 * q;
    case 'mental': return 0.02 * q;
    default: return 0;
  }
}

/** Fachgebiet mit dem größten Anteil am Spezialisten-Bonus (für die Begründung der Bewertung). */
export function topSpecialty(members: StaffMember[], p: Player, year: number): CoachSpecialty | null {
  let best: CoachSpecialty | null = null, bv = 0;
  for (const m of members) { const v = specialistShare(m, p, year); if (v > bv) { bv = v; best = m.specialty; } }
  return best;
}

/** Wirkung der Trainingsphilosophie auf Entwicklung und Verletzungsrisiko. */
export function focusEffect(focus: TrainingFocus, p: Player): { dev: number; injury: number } {
  switch (focus) {
    case 'belastung': return { dev: 1.06, injury: 1.2 };
    case 'regeneration': return { dev: 0.95, injury: 0.8 };
    case 'technik': return { dev: p.age <= 24 || OFFENSIVE.has(p.naturalPosition) ? 1.05 : 0.98, injury: 1 };
    case 'jugend': return { dev: p.age <= 23 ? 1.1 : 0.96, injury: 1 };
    default: return { dev: 1, injury: 1 };
  }
}

// -----------------------------------------------------------------------------
// Saisonwechsel: Altern, Ruhestand, Abwerbung
// -----------------------------------------------------------------------------
export interface StaffSeasonNews { left: { m: StaffMember; reason: string }[] }

export function staffSeasonTurnover(
  members: StaffMember[], clubRep: number, year: number, r: () => number, rivalName: () => string, poach = true,
): StaffSeasonNews {
  const left: { m: StaffMember; reason: string }[] = [];
  for (const m of [...members]) {
    m.age++;
    m.loyalty = clamp(m.loyalty + 3, 0, 100);
    if (m.age >= 66 || (m.age >= 62 && r() < 0.3)) {
      left.push({ m, reason: 'geht in den Ruhestand' });
      continue;
    }
    // Abwerbeschutz (ausgehandelt): Solange der Vertrag läuft, wechselt die Person nicht.
    const shielded = !!m.deal?.protect && !!m.contractEnd && Number(m.contractEnd.slice(0, 4)) > year;
    if (poach && m.quality >= 84 && !m.traits?.includes('treu') && !shielded) {
      const chance = 0.06 + (m.quality - 84) * 0.014 - m.loyalty / 500 + (clubRep < 70 ? 0.05 : 0) - (m.salaryFactor > 2.2 ? 0.04 : 0);
      if (r() < chance) left.push({ m, reason: `wird von ${rivalName()} abgeworben` });
    }
    // Die Fähigkeiten entwickeln sich über das Lernen im Beruf (engine/staffSkills.ts learnSeason).
  }
  for (const l of left) members.splice(members.indexOf(l.m), 1);
  return { left };
}

/** Kosten einer Fortbildung: drei Monatsgehälter. Setzt den Methodenstand auf heute. */
export function trainingCourseCost(m: StaffMember, scale: number): number {
  return memberMonthlySalary(m, scale) * 3;
}
