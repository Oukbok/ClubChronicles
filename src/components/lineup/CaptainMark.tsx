// Kapitänsbinde an Spielerkarten und in Listen (Wahl Pascal 13.12.2026, Mockup 02): gefüllte Binde in
// Vereinsfarbe statt des Buchstabens „K“ – sprachfrei und nie mit dem roten Verletzungszeichen zu verwechseln.
import Icon from '../Icon';

export function CaptainMark() {
  return <span className="lu-cap" title="Kapitän" role="img" aria-label="Kapitän"><Icon name="captainBand" size="100%" /></span>;
}
