// =============================================================================
// Spielerwerte → Körpergrenzen in Metern und Sekunden. Gemeinsame Umrechnung für die
// Match-Engine und die 3D-Szene (Plan „Spieler entscheiden nach ihren Werten“, 12/2026):
// beide deuten Schnelligkeit, Antritt, Wenden usw. gleich. Übernommen aus der 3D-Torszene
// (match3d/abilities.ts, Stand 14.12.2026) mit einer Änderung: Ballkontrolle ist seit
// Spielerwerte 2.0 ohne Wirkung, der erste Kontakt liest nur die Ballannahme.
// Wert 60 = Durchschnitt eines Profis; `spread` = Deutlichkeit (1 = wie im echten Fußball).
// Die Engine entscheidet, was passiert; die 3D-Szene zeigt mit diesen Grenzen nur, wie.
// =============================================================================
import type { PlayerAttributes } from '../types';

export interface Physique {
  /** Höchsttempo im Sprint (m/s). */ top: number;
  /** Antritt: Beschleunigung aus dem Stand (m/s²), nimmt zum Höchsttempo hin ab. */ accel: number;
  /** Bremsen (m/s²). */ decel: number;
  /** Querbeschleunigung in der Kurve (m/s²): Wendekreis = Tempo² / turn. */ turn: number;
  /** Sprung: wie hoch die Hüfte steigt (m). */ jump: number;
  /** Erster Kontakt: Streuung in Metern (klein = Ball klebt am Fuß). */ touch: number;
  /** Abstand der Ballberührungen im Lauf, Faktor (unter 1 = enger). */ carry: number;
  /** Pass und Schuss: Streuung der Richtung in Grad. */ aim: number;
  /** Reaktionszeit (s): Verteidiger beim Stellen, Torwart bei der Parade. */ react: number;
  /** Reichweite einer Grätsche oder eines gestreckten Beins (m). */ reach: number;
  /** Standfestigkeit im Rempler, 0–1. */ power: number;
}

export interface PhysiqueOpts {
  /** Torwart: Reaktion aus den Reflexen statt aus Stellungsspiel/Konzentration. */
  gk?: boolean;
  /** Energie im Spiel 0–100 (100 = frisch); müde bis zu 12 % langsamer. Standard 100. */
  energy?: number;
  /** Sammel-Tempo für Figuren ohne Einzelwerte (Rückfall für Schnelligkeit/Antritt). */
  pace?: number;
  /** Deutlichkeit der Unterschiede, Standard 1. */
  spread?: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mix = (...v: (number | undefined)[]) => {
  const k = v.filter((x): x is number => x != null);
  return k.length ? k.reduce((a, b) => a + b, 0) / k.length : undefined;
};

/** Körpergrenzen eines Spielers aus seinen Werten (fehlende Werte = Durchschnitt 60). */
export function physiqueOf(a: Partial<PlayerAttributes>, o: PhysiqueOpts = {}): Physique {
  const s = o.spread ?? 1;
  /** Wert 0–100 → Abweichung vom Durchschnitt: 60 = 0, 100 = +1, 20 = −1 (mal Deutlichkeit). */
  const dev = (v: number | undefined, fallback = 60) => clamp(((v ?? fallback) - 60) / 40, -1.5, 1) * s;
  const tired = clamp(((o.energy ?? 100) - 100) / 100, -0.5, 0);
  const fresh = 1 + tired * 0.25;
  const pace = o.pace ?? 60;
  const nimble = dev(mix(a.agility, a.balance));
  return {
    // Echte Sprintwerte (Profis 32–33 km/h): 60 = 8,9 m/s, 100 = 10,1, 20 = 7,7 – voller Sprint; die 3D-Szene läuft im
    // normalen Spielzug × 0,76, im Konter × 0,93 davon (match3d/abilities.ts EFFORT/EFFORT_BREAK).
    top: (8.9 + 1.2 * dev(a.speed, pace)) * fresh,
    accel: (6.0 + 2.0 * dev(a.acceleration, pace)) * fresh,
    decel: 7.5 + 1.5 * nimble,
    turn: 6.5 + 2.5 * nimble,
    jump: 0.34 + 0.12 * dev(a.jumping),
    touch: clamp(0.22 - 0.2 * dev(a.firstTouch), 0.04, 0.6),
    carry: clamp(1 - 0.3 * dev(mix(a.dribbling, a.technique)), 0.6, 1.5),
    aim: clamp(4 - 3.2 * dev(mix(a.passing, a.shooting)), 0.6, 9),
    react: clamp(0.26 - 0.1 * dev(o.gk ? a.reflexes : mix(a.positioning, a.concentration)), 0.14, 0.45),
    reach: 2.6 + 0.4 * dev(a.tackling),
    power: clamp(0.5 + 0.4 * dev(mix(a.strength, a.balance)), 0.05, 0.95),
  };
}
