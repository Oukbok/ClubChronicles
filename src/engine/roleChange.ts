// =============================================================================
// ROLLE IM GESPRÄCH VERÄNDERN — reine Rechnung (Wunsch Pascal, 11/2026)
// -----------------------------------------------------------------------------
// „Gespräch mit Spieler → Rolle verändern → Rolle auswählen → Begründung auswählen.
// Spieler reagieren je nach Begründung realistisch (Charakter, Glaubwürdigkeit, ob die
// Begründung stimmt).“
//
// Ablauf im Spiel: game/roleChange.ts sammelt die Fakten (Noten, Konkurrenz, Alter,
// Neuzugänge, Verletzungen, Plan des Trainers) und bucht die Folgen. Hier stehen:
//   • `ROLE_REASONS` – Begründungen je Richtung (hoch/runter) mit Satz,
//   • `judgeReason` – stimmt die Begründung? (0 = falsch … 1 = stimmt) mit Beleg in Worten,
//   • `roleChangeReaction` – Annahme, Glaube, Folgen auf Zufriedenheit/Moral/Vertrag/
//     Glaubwürdigkeit/Wechselwunsch.
// Alles deterministisch (Zufall nur über den übergebenen Hash `h`).
// =============================================================================
import { roleIdx, type RoleKey, roleLabel } from './squadRoles';

import { decSep } from '../i18n';
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const grade = (x: number) => x.toFixed(1).replace('.', decSep());

export type RoleReasonKey = 'leistung' | 'konkurrenz' | 'alter' | 'entwicklung' | 'taktik' | 'neuzugang' | 'verletzung' | 'vertrauen';
export type RoleDir = 'up' | 'down';

export interface RoleReasonDef {
  key: RoleReasonKey;
  label: string;
  /** Satz an den Spieler je Richtung (fehlt = passt nicht zu dieser Richtung). */
  up?: string;
  down?: string;
}

export const ROLE_REASONS: RoleReasonDef[] = [
  { key: 'leistung', label: 'Leistung', up: 'Du hast dir das mit starken Leistungen verdient.', down: 'Deine Leistungen reichen im Moment nicht.' },
  { key: 'konkurrenz', label: 'Konkurrenz', up: 'Auf deiner Position ist ein Platz frei geworden.', down: 'Andere sind auf deiner Position gerade stärker.' },
  { key: 'taktik', label: 'Taktische Gründe', up: 'Du passt genau in unser System.', down: 'Für unser System brauchen wir auf deiner Position einen anderen Spielertyp.' },
  { key: 'entwicklung', label: 'Entwicklung', up: 'Du hast dich stark entwickelt – jetzt bekommst du mehr Verantwortung.', down: 'Du sollst in Ruhe reifen, ohne den Druck, jede Woche liefern zu müssen.' },
  { key: 'alter', label: 'Alter & Belastung', down: 'Wir müssen mit deinen Kräften haushalten – du sollst frisch sein, wenn es zählt.' },
  { key: 'neuzugang', label: 'Neuzugang', down: 'Wir haben auf deiner Position nachgelegt.' },
  { key: 'verletzung', label: 'Rückkehr nach Verletzung', up: 'Du bist wieder ganz fit – jetzt greifst du wieder an.', down: 'Nach deiner Verletzung musst du erst wieder reinkommen.' },
  { key: 'vertrauen', label: 'Vertrauen', up: 'Ich glaube an dich – du bekommst die Chance.' },
];
export const reasonDef = (k: RoleReasonKey): RoleReasonDef => ROLE_REASONS.find((r) => r.key === k)!;
export const reasonsFor = (dir: RoleDir): RoleReasonDef[] => ROLE_REASONS.filter((r) => !!r[dir]);

/** Fakten, an denen der Spieler die Begründung misst (game/roleChange.ts `roleFacts`). */
export interface RoleFacts {
  age: number;
  /** Durchschnittsnote der Saison (0–10, höher = besser), 0 = keine; `rated` = benotete Spiele. */
  rating: number;
  rated: number;
  /** Notenschnitt der Mannschaft (0 = keiner). */
  teamRating: number;
  /** Minuten gegen die Erwartung seiner jetzigen Rolle (1 = im Soll), null = zu wenige Spiele. */
  ratio: number | null;
  /** Spieler der Positionsgruppe, die klar stärker sind, und Stammplätze der Gruppe. */
  better: number;
  starters: number;
  /** Steht er in der Elf, die der Trainer bei vollem Kader aufstellen würde? */
  inPlan: boolean;
  /** Stärke-Zuwachs der letzten Monate (Punkte). */
  growth: number;
  /** Neuzugang der letzten Monate auf seiner Position, mindestens gleich stark (Name) – sonst null. */
  newcomer: string | null;
  /** Tage seit der Rückkehr aus einer längeren Verletzung (≥ 14 Tage), null = keine. */
  sinceInjury: number | null;
}

export interface ReasonJudgement {
  /** 0 = falsch … 1 = stimmt. */
  truth: number;
  /** Beleg in Worten (für Einschätzung und Antwort). */
  fact: string;
  /** Kurzwort für die Einschätzung des Trainerteams. */
  word: string;
}

const word = (t: number) => (t >= 0.7 ? 'stimmt' : t >= 0.4 ? 'teils' : 'stimmt nicht');

/** Stimmt die Begründung? Der Spieler kennt seine Noten, seine Konkurrenz und sein Alter. */
export function judgeReason(k: RoleReasonKey, dir: RoleDir, f: RoleFacts): ReasonJudgement {
  const out = (truth: number, fact: string): ReasonJudgement => ({ truth: clamp(truth, 0, 1), fact, word: word(truth) });
  switch (k) {
    case 'leistung': {
      // Ohne Spiele lässt sich Leistung nicht belegen – auch eine Hochstufung „für Leistung“
      // nimmt ihm niemand ab, der noch kein einziges Spiel gemacht hat (Wunsch Pascal 12/2026).
      if (f.rated === 0) return out(dir === 'up' ? 0.05 : 0.2, 'Er hat in dieser Saison noch kein einziges benotetes Spiel gemacht.');
      if (f.rated < 4) return out(dir === 'up' ? 0.3 : 0.4, `Erst ${f.rated} benotete${f.rated === 1 ? 's' : ''} Spiel${f.rated === 1 ? '' : 'e'} – kaum zu belegen.`);
      const d = ((f.teamRating || 5.15) - f.rating) / 1.6; // Note 0–10; positiv = schlechter als die Mannschaft
      const n = `Note ${grade(f.rating)}${f.teamRating ? ` (Mannschaft ${grade(f.teamRating)})` : ''}`;
      return dir === 'down' ? out(0.5 + d * 1.4, `${n}.`) : out(0.5 - d * 1.4, `${n}.`);
    }
    case 'konkurrenz': {
      const behind = f.better >= f.starters;
      if (dir === 'down') return out(behind ? 0.6 + Math.min(0.4, (f.better - f.starters) * 0.2) : 0.15, behind ? `${f.better} Spieler auf seiner Position sind klar stärker.` : 'Auf seiner Position ist kaum jemand stärker.');
      return out(behind ? 0.15 : 0.85, behind ? `${f.better} Spieler auf seiner Position sind klar stärker.` : 'Auf seiner Position ist ein Stammplatz für ihn da.');
    }
    case 'taktik':
      return dir === 'down' ? out(f.inPlan ? 0.25 : 0.75, f.inPlan ? 'Er steht in deiner besten Elf.' : 'In deiner besten Elf steht ein anderer.')
        : out(f.inPlan ? 0.85 : 0.35, f.inPlan ? 'Er steht in deiner besten Elf.' : 'In deiner besten Elf steht er nicht.');
    case 'entwicklung':
      if (dir === 'down') return out(f.age <= 21 ? 0.8 : f.age <= 23 ? 0.45 : 0.1, f.age <= 21 ? `Mit ${f.age} Jahren noch jung.` : `Mit ${f.age} Jahren kein Talent mehr, das reifen muss.`);
      return out(f.growth >= 3 ? 0.9 : f.growth >= 1 ? 0.6 : 0.2, f.growth >= 1 ? `+${Math.round(f.growth)} Stärke in den letzten Monaten.` : 'Zuletzt kaum Fortschritte.');
    case 'alter':
      return out(f.age >= 33 ? 0.9 : f.age >= 31 ? 0.7 : f.age >= 29 ? 0.4 : 0.05, `${f.age} Jahre alt.`);
    case 'neuzugang':
      return out(f.newcomer ? 0.85 : 0.05, f.newcomer ? `${f.newcomer} ist neu auf seiner Position.` : 'Auf seiner Position ist niemand Neues gekommen.');
    case 'verletzung':
      if (f.sinceInjury == null) return out(0.05, 'Er war zuletzt nicht länger verletzt.');
      if (dir === 'down') return out(f.sinceInjury <= 45 ? 0.85 : f.sinceInjury <= 90 ? 0.5 : 0.2, `Seit ${f.sinceInjury} Tagen wieder fit.`);
      return out(f.sinceInjury >= 10 ? 0.75 : 0.4, `Seit ${f.sinceInjury} Tagen wieder fit.`);
    case 'vertrauen':
      return out(0.5, 'Eine Frage des Vertrauens – belegen lässt sich das nicht.');
  }
}

export interface RoleChangeIn {
  from: RoleKey;
  to: RoleKey;
  /** Rolle, die die Lage im Kader hergibt. */
  base: RoleKey;
  /** Die jetzige Rolle ist eine Zusage: 'neg' Vertrag, 'talk' Gespräch, null keine. */
  promise: 'neg' | 'talk' | null;
  reason: RoleReasonKey;
  judge: ReasonJudgement;
  pe: { ehrgeiz: number; loyalitaet: number; rampenlicht: number };
  professionalism: number;
  age: number;
  /** Glaubwürdigkeit 0–100. */
  trust: number;
  /** Tage seit der letzten Rollenänderung im Gespräch (null = keine). */
  sinceChange: number | null;
  /** Wirkung des Gesprächs (Abnutzung bei vielen Gesprächen), 0..1. */
  wear: number;
  /** Zufall 0..1 (fest aus Spieler, Tag, Rolle, Begründung). */
  h: number;
}

export interface RoleChangeOut {
  dir: RoleDir;
  /** Nimmt er es an (runter) bzw. glaubt er es (hoch)? */
  success: boolean;
  /** Erfolgsaussicht vorher (für die Einschätzung). */
  chance: number;
  /** Hat er die Begründung als vorgeschoben durchschaut? */
  caught: boolean;
  sat: number;
  morale: number;
  /** Vertragszufriedenheit. */
  contract: number;
  /** Glaubwürdigkeit. */
  trust: number;
  /** Will wechseln. */
  wantsOut: boolean;
  /** Gründe seiner Reaktion (für die Anzeige). */
  why: string[];
  quote: string;
  text: string;
}

const pick = <T,>(xs: T[], h: number): T => xs[Math.floor(h * 997) % xs.length];

/** Chance, dass er die Änderung annimmt bzw. glaubt (für Einschätzung und Reaktion). */
export function roleChangeChance(x: Omit<RoleChangeIn, 'h'>): { chance: number; why: string[] } {
  const why: string[] = [];
  const dir: RoleDir = roleIdx(x.to) > roleIdx(x.from) ? 'up' : 'down';
  const steps = Math.abs(roleIdx(x.to) - roleIdx(x.from));
  const t = x.judge.truth;
  const ego = (x.pe.ehrgeiz - 50) / 200 + (x.pe.rampenlicht - 50) / 250;
  let c: number;
  if (dir === 'up') {
    // Er freut sich – die Frage ist, ob er es glaubt (weit über der Lage im Kader nur bei hoher Glaubwürdigkeit).
    const real = roleIdx(x.to) <= roleIdx(x.base) + 1;
    c = real ? 0.85 : clamp(x.trust / 100, 0.2, 0.9) - 0.1 * (steps - 1);
    if (!real) why.push(`${roleLabel(x.to)} liegt über seiner Lage im Kader – er muss dir glauben`);
    // Auch beim Hochstufen prüft er die Begründung: Eine unpassende macht ihn skeptisch
    // (Wunsch Pascal 12/2026 – vorher nahm er fast alles an).
    if (x.reason !== 'vertrauen') { c += t >= 0.5 ? (t - 0.5) * 0.4 : (t - 0.5) * 1.1; if (t >= 0.7) why.push('Begründung passt'); else if (t < 0.4) why.push('Begründung wirkt vorgeschoben – er wird skeptisch'); }
    else c += (x.trust - 60) / 300;
  } else {
    c = 0.38 + x.pe.loyalitaet / 260 + (x.professionalism - 50) / 220 - ego - 0.12 * (steps - 1);
    if (x.pe.loyalitaet >= 65) why.push('loyal');
    if (x.professionalism >= 65) why.push('Profi');
    if (ego > 0.12) why.push('ehrgeizig, will im Mittelpunkt stehen');
    if (roleIdx(x.from) >= roleIdx('key')) { c -= 0.1; why.push(`verliert seinen Platz als ${roleLabel(x.from)}`); }
    if (steps >= 2) why.push(`gleich ${steps} Stufen tiefer`);
    // Die Begründung zählt viel: Wer sieht, dass sie stimmt, schluckt es; wer sie durchschaut, nicht.
    c += t >= 0.7 ? 0.25 : t >= 0.4 ? 0.05 : -0.22;
    why.push(t >= 0.7 ? 'sieht ein, dass die Begründung stimmt' : t >= 0.4 ? 'Begründung nur halb überzeugend' : 'hält die Begründung für vorgeschoben');
    if (x.reason === 'alter' && x.age >= 31) { c += 0.08; }
    if (x.reason === 'alter' && x.age < 29) why.push('fühlt sich zu jung für dieses Argument');
    if (x.reason === 'entwicklung' && x.age <= 21) c += 0.06;
    if (x.promise) { c -= x.promise === 'neg' ? 0.18 : 0.1; why.push(x.promise === 'neg' ? 'der Kaderstatus steht in seinem Vertrag' : 'du hattest ihm den Kaderstatus zugesagt'); }
  }
  if (x.sinceChange != null && x.sinceChange < 45) { c -= 0.15; why.push('schon wieder ein neuer Kaderstatus'); }
  c += (x.trust - 60) / 500;
  return { chance: clamp(c, 0.05, 0.95), why };
}

/** Reaktion auf die Rollenänderung mit Folgen. */
export function roleChangeReaction(x: RoleChangeIn): RoleChangeOut {
  const dir: RoleDir = roleIdx(x.to) > roleIdx(x.from) ? 'up' : 'down';
  const steps = Math.abs(roleIdx(x.to) - roleIdx(x.from));
  const { chance, why } = roleChangeChance(x);
  const t = x.judge.truth;
  // Durchschaut: falsche Begründung (vor allem beim Zurückstufen) – Ehrgeizige und Erfahrene merken es eher.
  // Hochstufen: wer die Begründung durchschaut, glaubt auch der neuen Rolle nicht.
  const caught = x.reason !== 'vertrauen' && t < 0.4 && x.h * 0.7 + (1 - t) * 0.5 > 0.6;
  const success = x.h < chance && !(dir === 'up' && caught);
  const w = clamp(x.wear, 0.3, 1);
  let sat = 0, morale = 0, contract = 0, trust = 0, wantsOut = false;
  if (dir === 'up') {
    sat = success ? 12 + 4 * steps : caught ? 2 : 5;
    morale = (success ? 5 + steps : caught ? 0 : 2) * w;
    contract = success ? 2 : 0;
    if (caught) trust -= 1;
  } else {
    sat = success ? -3 - steps : -10 - 4 * steps;
    morale = (success ? -2 : -6 - 2 * steps) * w;
    contract = success ? -1 : -3 * steps;
    if (x.promise) trust -= x.promise === 'neg' ? 5 : 3;
    if (x.promise === 'neg') contract -= 4;
    if (caught) { trust -= 2; sat -= 4; }
    // Wechselwunsch: abgelehnt, ehrgeizig oder im Rampenlicht, aus einer echten Rolle heraus, in den besten Jahren.
    wantsOut = !success && roleIdx(x.from) >= roleIdx('rotation') && x.age >= 20 && x.age <= 33
      && (x.pe.ehrgeiz >= 62 || x.pe.rampenlicht >= 70 || (steps >= 2 && x.pe.loyalitaet < 50));
  }
  const quote = dir === 'up'
    ? (success ? pick(['Danke, Trainer. Ich werde es dir zurückzahlen.', 'Das wollte ich hören. Ich bin bereit.', 'Endlich. Ich lasse dich nicht hängen.'], x.h)
      : caught ? (x.reason === 'leistung' ? pick(['Welche Leistung? Ich habe doch kaum gespielt.', 'Leistung? Du hast mich doch noch gar nicht spielen sehen.'], x.h)
        : pick(['Schöne Worte. Ich glaube es, wenn ich auf dem Platz stehe.', 'Das sagst du doch nur, damit ich ruhig bin.', 'Klingt nett, aber das passt nicht zu dem, was ich sehe.'], x.h))
        : pick(['Mal sehen, ob das diesmal stimmt.', 'Das habe ich schon öfter gehört.'], x.h))
    : success
      ? (t >= 0.7 ? pick(['Ich verstehe es. Ich arbeite mich zurück.', 'Ehrlich ist mir lieber. Ich zeige es im Training.', 'Ist hart, aber du hast recht.'], x.h)
        : pick(['Gefällt mir nicht, aber ich akzeptiere es.', 'Okay. Ich beiße mich durch.'], x.h))
      : caught ? pick(['Das ist doch nur vorgeschoben. Sag mir lieber die Wahrheit.', 'Glaubst du, das merke ich nicht?', 'Das stimmt einfach nicht, und das weißt du.'], x.h)
        : wantsOut ? pick(['Dann muss ich mir wohl einen neuen Verein suchen.', 'So nicht. Mein Berater wird sich melden.'], x.h)
          : pick(['Das ist nicht fair.', 'Damit bin ich nicht einverstanden.', 'Ich hätte mehr erwartet.'], x.h);
  const text = dir === 'up'
    ? (success ? `Er nimmt den neuen Kaderstatus (${roleLabel(x.to)}) begeistert an.` : caught ? 'Die Begründung nimmt er dir nicht ab – er bleibt skeptisch, ob der Kaderstatus ernst gemeint ist.' : 'Er freut sich, glaubt dir aber nur halb.')
    : success ? `Er nimmt den neuen Kaderstatus (${roleLabel(x.to)}) hin.` : caught ? 'Er durchschaut die Begründung und ist verärgert.' : 'Er ist mit dem neuen Kaderstatus nicht einverstanden.';
  return { dir, success, chance, caught, sat: Math.round(sat), morale, contract, trust, wantsOut, why, quote, text };
}
