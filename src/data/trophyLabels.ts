// Anzeigenamen der Trophäen-Formen. Eigene kleine Datei, damit die 3D-Pokale (trophy3d) nicht über
// game/trophyCabinet den ganzen Spielablauf nachladen (in der Stadion-Testseite brach das Laden daran ab).

/** Form der gezeichneten Trophäe = Name des Foto-Slots (`images/trophies/<shape>.webp`). */
export type TrophyShape =
  | 'schale' | 'ddr' | 'teller' | 'pokal' | 'henkel' | 'cwc' | 'konferenz' | 'uefa'
  | 'halle' | 'jugend' | 'uyl' | 'aufstieg' | 'welt';

/** Anzeigename der Trophäe (Titel/Tooltip). */
export const TROPHY_LABEL: Record<TrophyShape, string> = {
  schale: 'Meisterschale', ddr: 'DDR-Meisterpokal', teller: 'Meisterteller der Staffel', pokal: 'Pokal', henkel: 'Henkelpokal',
  cwc: 'Pokal der Pokalsieger', konferenz: 'Europa-Trophäe', uefa: 'Europa-Pokal', halle: 'Hallenpokal', jugend: 'Jugendpokal',
  uyl: 'Jugend-Meisterliga', aufstieg: 'Aufstiegsmedaille', welt: 'Weltkugel-Trophäe',
};
