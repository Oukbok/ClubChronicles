// Form der Rohzeilen der echten Kader (raw.ts), für Node und Browser gleich.
export interface SquadRaw {
  /** Kaderspieler ab 2022 je Land (Reihenfolge wie im Register raw.ts). */
  files: string[][];
  /** Echte Kader der Top-100-Vereine 1975–2021. */
  hist: string[];
  /** Stärke je Saison 1975–2021 für schon vorhandene Kaderspieler. */
  histPatch: string[];
  /** Echte Kader 2022–2026 aller ersten Ligen Europas. */
  europe: string[];
  /** Stärke/Laufbahn 2022–2026 für schon vorhandene Kaderspieler. */
  euPatch: string[];
  /** Ergänzungen bestehender Starspieler. */
  patch: string[];
  /** Bundesliga 2025/26 und 2026/27. */
  blPatch: string[];
}
