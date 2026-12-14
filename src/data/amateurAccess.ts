// =============================================================================
// ZUGANG VON UNTEN IN DIE 3./4. EBENE JE LAND UND EPOCHE (Wunsch Pascal 14.12.2026)
// -----------------------------------------------------------------------------
// „Für Amateurmannschaften unter den anzeigbaren Ligen: Sie sind in einem Pool, haben imaginäre Spiele
// und am Ende entscheidet der Zufall, wer aufsteigt – gewichtet nach der Gesamtstärke der 1. Mannschaft,
// vorausgesetzt es existiert eine Liga, in der Amateure spielen dürfen.“
//
// `entryFor(cc, jahr, ebene)` = wie viele Vereine JE STAFFEL der Ebene 3 bzw. 4 aus der Ebene darunter
// aufsteigen (Startjahr der gespielten Saison). Liegt darunter keine angezeigte Liga mehr, ist das der
// Zugang aus dem Amateur-Pool (Los nach Stärke, engine/amateurLottery.ts). 0 = geschlossen (kein sportlicher
// Aufstieg, z. B. Schottland bis 2014 – Neulinge nur über Aufstockung/Wahl, das regelt die Ligagröße).
// null = keine Angabe → bisherige Rechnung (engine/worldDeep.ts, data/deepMoves.ts).
// Die 2. Ebene bekommt ihre Zahlen weiter aus den Weltdaten (data/world/structure.ts).
//
// Zahlen gerundet aus den Ligasystem- und Saisonartikeln (Recherche docs/research/amateur-tiers.md):
// historische Aufsteiger insgesamt geteilt durch die Staffeln der aufnehmenden Ebene; im Spiel höchstens
// vier Staffeln je Ebene (data/world/deepStructure.ts DEEP_MAX_GROUPS), die Zahl je Staffel bleibt.
// =============================================================================

type Entry = (y: number, tier: number) => number | null;

const eng: Entry = (y, t) => {
  if (t === 3) return y === 1994 ? 3 : 4; // Fourth Division → Third Division (1994/95 nur 3)
  // Football League ← Non-League: bis 1986 Wiederwahl (abgewählt nur 1976/77, 1977/78), dann 1, ab 2002/03 2.
  return y >= 2002 ? 2 : y >= 1986 ? 1 : y === 1976 || y === 1977 ? 1 : 0;
};
// Schottland: Scottish Football League bis 2014 geschlossen (Neulinge nur durch Wahl: 1994, 2000, 2002, 2008),
// ab 2014/15 Pyramiden-Play-off Highland/Lowland League → League Two.
const sco: Entry = (y, t) => (t === 3 ? (y < 1994 ? 0 : 2) : y < 1994 ? null : y < 2014 ? 0 : 1);
const esp: Entry = (y, t) => (t === 3 ? 4 : y >= 2021 ? 5 : 4);
const ita: Entry = (y, t) => (t === 3 ? (y < 1978 || y >= 2014 ? 3 : 4) : y < 1978 ? 3 : y >= 2014 ? 4 : y >= 1991 ? 3 : 2);
const fra: Entry = (y, t) => (t === 3 ? (y >= 1997 ? 4 : 2) : y >= 1993 ? 3 : 2);
const bel: Entry = (y, t) => (t === 3 ? (y >= 2016 ? 3 : 2) : 3);
const por: Entry = (y, t) => (t === 3 ? (y >= 2021 ? 2 : y >= 1990 && y < 2013 ? 2 : 3) : y >= 2021 ? 4 : 3);
const urs: Entry = () => 1; // Vtoraya Liga ← Meisterschaft der Amateure (KFK): Aufnahme auf Antrag, wenige je Zone
const rus: Entry = () => 2; // PFL/Vtoraya Liga ← Amateurliga (LFL): Zulassung über Lizenz
const tur: Entry = (y, t) => (t === 3 ? (y >= 1979 && y < 1984 ? null : y >= 2010 ? 4 : y >= 2001 ? 3 : 2) : y >= 2010 ? 3 : y >= 2001 ? 2 : null);
const gre: Entry = (y, t) => (t === 3 ? (y >= 1983 && y < 2013 ? 4 : y >= 2019 && y < 2021 ? 4 : y >= 2023 ? 2 : 3) : 2);
const aut: Entry = (y, t) => (t === 3 ? (y >= 2026 ? 2 : 3) : null); // Regionalliga ← Landesliga-Meister
const sui: Entry = (y, t) => (t === 3 ? (y >= 2012 ? 2 : 3) : y >= 2012 ? 2 : null);
const swe: Entry = (y, t) => (t === 3 ? (y >= 2006 ? 3 : 2) : y >= 2006 ? 2 : null);
const nor: Entry = (y, t) => (t === 3 ? (y >= 2017 ? 3 : 2) : y >= 2017 ? 3 : null);
const den: Entry = (y, t) => (t === 3 ? (y < 1986 ? 3 : y >= 1997 && y < 2005 ? 4 : 2) : 2);
const tch: Entry = (y, t) => (t === 3 ? (y >= 1977 ? 3 : 2) : 2);
const cze: Entry = () => 3; // ČFL/MSFL ← Divize-Sieger, Divize ← Kreismeister
const yug: Entry = (y, t) => (t === 3 && y >= 1988 ? 3 : null);
const rou: Entry = (y, t) => (t === 3 ? (y >= 2020 ? 3 : y >= 1992 ? 4 : 3) : null);
const pol: Entry = (y, t) => (t === 3 ? (y >= 2000 ? 4 : 2) : y >= 2014 ? 4 : 2);
const ukr: Entry = (_y, t) => (t === 3 ? 2 : null); // Druha Liha ← Amateure über Attestation (Lizenz)

const BY_CC: Record<string, Entry> = { eng, sco, esp, ita, fra, bel, por, urs, rus, tur, gre, aut, sui, swe, nor, den, tch, cze, yug, rou, pol, ukr };

/**
 * Aufsteiger je Staffel der Ebene `tier` (3/4) aus der Ebene darunter bzw. dem Amateur-Pool in der Saison mit
 * Startjahr `year` (gespielte Saison); 0 = geschlossen, null = keine Angabe (bisherige Rechnung).
 */
export function entryFor(cc: string | undefined, year: number, tier: number): number | null {
  if (!cc || tier < 3) return null;
  return BY_CC[cc]?.(year, tier) ?? null;
}

/** Länder mit eigenen Zugangszahlen (Test/Dokumentation). */
export const entryCountries = (): string[] => Object.keys(BY_CC);
