// =============================================================================
// STADION IM LEERLAUF VORBEREITEN. Die 3D-Ansicht unter Verein › Stadion &
// Gelände braucht beim ersten Aufbau gut eine Sekunde Rechenzeit am Stück – die
// Seite stand beim Öffnen kurz still (Hinweis Pascal 17.12.2026). Deshalb wird
// sie vorher unsichtbar aufgebaut: sobald niemand klickt, scrollt oder tippt
// (2,5 s ohne Eingabe), die Zeit steht und eine andere Seite offen ist. Die
// fertige Ansicht bleibt erhalten (Stadium3D.tsx `kept`) und erscheint beim
// Öffnen sofort; die Spieltagsansicht wird gleich mit vorgebaut.
// Neu vorbereitet wird nach jedem Tageswechsel (Baustellen, Wetter, Jahreszeit).
// =============================================================================
import { Suspense, useEffect, useRef, useState } from 'react';
import type { Game } from '../game/state';
import * as P from './lazyParts';

/** Ohne Eingabe so lange, bevor vorbereitet wird. */
const IDLE_MS = 2500;

export function StadiumPreload({ g, screen, running }: { g: Game; screen: string; running: boolean }) {
  const [on, setOn] = useState(false);
  const lastInput = useRef(performance.now());
  /** Für dieses Datum schon vorbereitet (oder die Ansicht wird hier nicht erhalten: dann nie wieder). */
  const doneFor = useRef<string | null>(null);
  const off = useRef(false);
  const date = g.calendar.currentDate;
  const busyScreen = screen === 'stadium' || screen === 'facilities';
  const allowed = !busyScreen && !running && !off.current && doneFor.current !== date;

  // letzte Eingabe merken
  useEffect(() => {
    const mark = () => { lastInput.current = performance.now(); };
    const evs = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const;
    for (const e of evs) window.addEventListener(e, mark, { passive: true, capture: true });
    return () => { for (const e of evs) window.removeEventListener(e, mark, { capture: true }); };
  }, []);
  // Spiel verlassen: erhaltene Ansicht freigeben
  useEffect(() => () => { void import('../views/club/stadium/Stadium3D').then((m) => m.dropKeptStadium()).catch(() => undefined); }, []);
  // auf Leerlauf warten
  useEffect(() => {
    if (!allowed || on) return;
    const id = window.setInterval(() => {
      if (document.hidden || performance.now() - lastInput.current < IDLE_MS) return;
      if (document.querySelector('.modal-overlay')) return; // kein Fenster offen (Spielvorschau, Verhandlung …)
      setOn(true);
    }, 500);
    return () => clearInterval(id);
  }, [allowed, on]);
  // Zeit läuft oder Stadion geöffnet: Vorbereiten abbrechen (die halbfertige Ansicht bleibt trotzdem erhalten)
  useEffect(() => { if (on && (running || busyScreen)) setOn(false); }, [on, running, busyScreen]);

  // im selben Bild abbauen, in dem die Stadionseite erscheint: so übernimmt sie die Ansicht, statt eine zweite zu bauen
  if (!on || running || busyScreen) return null;
  const done = () => {
    doneFor.current = date; setOn(false);
    // ohne Grafikkarte wird die Ansicht nicht erhalten: dann lohnt das Vorbereiten nicht
    void import('../views/club/stadium/Stadium3D').then((m) => { if (m.keptStadiumYear() == null) off.current = true; });
  };
  return (
    <div className="s3d-prep" aria-hidden="true">
      <Suspense fallback={null}>
        <P.StadiumView g={g} onChange={() => undefined} prepare={done} />
      </Suspense>
    </div>
  );
}
