// =============================================================================
// PROFI-STATUS DER UNTEREN LIGEN (Wunsch Pascal 14.12.2026: Ligaansehen auch für 2.–4. Ligen)
// -----------------------------------------------------------------------------
// Je Land (Code) und Ebene ab Saison-Startjahr: 'pro' = Profiliga, 'semi' = Halbprofis/Vertragsamateure,
// 'amateur' = Amateurliga. Eine Epoche gilt, bis die nächste beginnt. Länder ohne Eintrag: Regel
// `defaultStatus` unten (2. Ebene halbprofessionell bei angesehener 1. Liga, sonst Amateure; ab Ebene 3 Amateure).
// Nur für die Anzeige des Ligaansehens (game/leagueRepTiers.ts). Recherche: docs/research/league-rep-lower-tiers.md.
// Quellen (abgerufen 12/2026): en.wikipedia.org/wiki/English_Football_League (vier Profiligen seit 1920/21),
//   en.wikipedia.org/wiki/2._Bundesliga (zweigleisig 1974–81, eingleisig ab 1981), en.wikipedia.org/wiki/3._Liga
//   (2008 erste Profiliga der 3. Ebene), en.wikipedia.org/wiki/Oberliga_(football) und Regionalliga (Vertragsamateure),
//   en.wikipedia.org/wiki/Serie_C (Semiprofessionismo bis 1981, Lega Pro bis 2014), en.wikipedia.org/wiki/Serie_D,
//   en.wikipedia.org/wiki/Segunda_División_B, en.wikipedia.org/wiki/Primera_Federación,
//   fr.wikipedia.org/wiki/Championnat_de_France_de_football_de_deuxième_division (Division 2 „open“ mit Amateurvereinen
//   bis 1993), en.wikipedia.org/wiki/Championnat_National, en.wikipedia.org/wiki/Eerste_Divisie,
//   en.wikipedia.org/wiki/Challenger_Pro_League (Profilizenz ab 2016), en.wikipedia.org/wiki/Liga_Portugal_2
//   (Liga de Honra ab 1990/91), en.wikipedia.org/wiki/Liga_3_(Portugal), en.wikipedia.org/wiki/Russian_First_League.
// =============================================================================

export type TierStatus = 'pro' | 'semi' | 'amateur';

type Era = [from: number, tier2: TierStatus, tier3: TierStatus, tier4: TierStatus];

const STATUS: Record<string, Era[]> = {
  eng: [[1975, 'pro', 'pro', 'pro']],
  ger: [[1975, 'semi', 'semi', 'amateur'], [1981, 'pro', 'semi', 'amateur'], [1994, 'pro', 'semi', 'semi'], [2008, 'pro', 'pro', 'semi']],
  ita: [[1975, 'pro', 'semi', 'amateur'], [1978, 'pro', 'semi', 'semi'], [1981, 'pro', 'pro', 'pro'], [2014, 'pro', 'pro', 'amateur']],
  esp: [[1975, 'pro', 'amateur', 'amateur'], [1977, 'pro', 'semi', 'amateur'], [2021, 'pro', 'semi', 'semi']],
  fra: [[1975, 'semi', 'amateur', 'amateur'], [1993, 'pro', 'semi', 'amateur']],
  ned: [[1975, 'pro', 'amateur', 'amateur'], [2016, 'pro', 'semi', 'amateur']],
  bel: [[1975, 'semi', 'amateur', 'amateur'], [2016, 'pro', 'amateur', 'amateur']],
  por: [[1975, 'semi', 'amateur', 'amateur'], [1990, 'pro', 'amateur', 'amateur'], [2021, 'pro', 'semi', 'amateur']],
  urs: [[1975, 'pro', 'semi', 'amateur']],
  rus: [[1975, 'pro', 'semi', 'amateur']],
  sco: [[1975, 'semi', 'semi', 'amateur']],
  tur: [[1975, 'semi', 'amateur', 'amateur'], [2001, 'pro', 'semi', 'amateur']],
  gre: [[1975, 'semi', 'amateur', 'amateur'], [2010, 'pro', 'semi', 'amateur']],
};

/** Regel ohne Länderdaten: 2. Ebene halbprofessionell, wenn die 1. Liga mindestens `SEMI_FROM` Ansehen hat. */
export const SEMI_FROM = 60;

export function defaultStatus(tier: number, rep1: number): TierStatus {
  if (tier <= 1) return 'pro';
  if (tier === 2) return rep1 >= SEMI_FROM ? 'semi' : 'amateur';
  return 'amateur';
}

/** Status der Ebene `tier` (2–4) im Land `cc` in der Saison `year`; Ebene 1 gilt als Profiliga. */
export function tierStatus(cc: string | undefined, tier: number, year: number, rep1: number): TierStatus {
  if (tier <= 1) return 'pro';
  const eras = cc ? STATUS[cc] : undefined;
  if (!eras || tier > 4) return defaultStatus(tier, rep1);
  let hit = eras[0];
  for (const e of eras) if (e[0] <= year) hit = e;
  return hit[tier - 1] as TierStatus;
}

export const STATUS_LABEL: Record<TierStatus, string> = { pro: 'Profis', semi: 'Halbprofis', amateur: 'Amateure' };
