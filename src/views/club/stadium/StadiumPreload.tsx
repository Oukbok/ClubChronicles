// =============================================================================
// STADION UNBEMERKT VORLADEN (Wunsch Pascal 17.12.2026: „an einer klugen Stelle
// langsam vorladen, sodass der Spieler es nicht merkt“). Steht die Zeit still
// und ist kein Spiel offen, baut ein unsichtbarer Betrachter das Stadion der
// Seite „Stadion & Gelände“ in kleinen Schritten auf, übersetzt die Shader und
// lädt Bilder und Formen auf die Grafikkarte – danach zeichnet er nichts mehr.
// Öffnet der Spieler die Seite, übernimmt sie diesen Betrachter (Stadium3D.tsx)
// und alles ist sofort da. Daneben baut er die andere Fassung (mit bzw. ohne
// Zuschauer), damit auch „Spieltag“ ohne Wartezeit umschaltet. Ist das Stadion
// fertig, zeigt der unsichtbare Betrachter kurz die andere Fassung (mit deren
// Wetter), damit auch ihre Shader, Bilder und Formen auf der Grafikkarte liegen,
// und kehrt dann zurück: sonst hing „Spieltag an“ noch 0,3–0,4 s (17.12.2026).
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import type { Game } from '../../../game/state';
import { Stadium3D } from './Stadium3D';
import { matchdayStored, sceneBase } from './sceneBase';
import { qualitySetting, softwareGpu } from '../../../ui/stadiumQuality';

/** `idle`: Zeit steht, kein Spiel und kein Fenster mit eigener Grafik offen – erst dann (und nach 3 s Ruhe) beginnen. */
export function StadiumPreload({ g, idle }: { g: Game; idle: boolean }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!idle || go) return;
    const t = window.setTimeout(() => setGo(true), 3000);
    return () => clearTimeout(t);
  }, [idle, go]);
  // Während die Zeit läuft, bleibt der letzte Stand stehen (kein Neuaufbau mitten in der Simulation)
  const last = useRef<ReturnType<typeof sceneBase> | null>(null);
  const alt = useRef<ReturnType<typeof sceneBase> | null>(null);
  // 0 = gezeigte Fassung, 1 = andere Fassung kurz zeigen (übersetzen, hochladen), 2 = zurück und fertig; je Spieltag neu
  const [phase, setPhase] = useState(0);
  const day = g.calendar.currentDate;
  useEffect(() => { setPhase(0); }, [day]);
  if (go && (idle || !last.current) && qualitySetting() !== 'low' && (qualitySetting() !== 'auto' || !softwareGpu())) {
    const md = matchdayStored();
    last.current = sceneBase(g, md);
    alt.current = sceneBase(g, !md);
  }
  if (!go || !last.current) return null;
  const a = alt.current, b = phase === 1 && a ? a : last.current, other = phase === 1 ? last.current : a;
  const warmed = () => { if (phase === 0 && idle && a) window.setTimeout(() => setPhase((p) => (p === 0 ? 1 : p)), 400); else if (phase === 1) setPhase(2); };
  return (
    <div className="s3d-preload" aria-hidden>
      <Stadium3D {...b.view} weather={b.weather} hidden also={other?.view} onWarmed={warmed} />
    </div>
  );
}
