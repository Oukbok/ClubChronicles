// Seitenwahl des laufenden Spiels mit Verlauf „Zurück“/„Vorwärts“ (je bis zu 20 Seiten,
// geleert, sobald ein neuer Tag beginnt) und Tastatur Alt+← / Alt+→ (nicht in Eingabefeldern).
// 'chronicle' (Menü Wettbewerbe › Fußball-Chronik) ist keine Seite, sondern öffnet das große Chronik-Fenster; 'supercup' springt
// nach Wettbewerbe › Nationale Pokale › Gipfelpokal. Entfernte Seiten (Kategorie-Übersichten
// Kader/Jugend/Transfers/Finanzen/Statistiken, Seite Privat – Wunsch Pascal) führen auf ihren Nachfolger.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Screen } from './navigation';
import { presetSubTab } from '../ui/SubTabs';
import { closeAllProfiles } from '../ui/closeProfiles';
import { backTopProfile, profilePageOpen } from '../ui/profilePage';

/** Eine Seite wählen schließt offene Profil-Seiten (ui/profilePage.ts) – sonst lägen sie über der neuen Seite. */
const leaveProfiles = () => { if (profilePageOpen()) closeAllProfiles(); };

/** Frühere Seiten → Nachfolger (alte Sprungziele aus Nachrichten, Spielständen, Erweiterungen). */
const REMOVED: Record<string, Screen> = {
  'cat-kader': 'squad', 'cat-jugend': 'youth', 'cat-transfers': 'transfers', 'cat-statistiken': 'table', privat: 'karriere',
  'cat-finanzen': 'finances',
  // Presse (Sportzeitung) entfernt, Wunsch Pascal 12/2026.
  presse: 'dashboard',
};
/** Seite oder ihr Nachfolger, falls sie entfernt wurde. */
export const liveScreen = (s: Screen | string): Screen => REMOVED[s] ?? (s as Screen);

export function useScreenHistory(currentDate: string) {
  const [screen, setScreenRaw] = useState<Screen>('dashboard');
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [hist, setHist] = useState<{ back: Screen[]; fwd: Screen[] }>({ back: [], fwd: [] });
  const histRef = useRef(hist);
  histRef.current = hist;
  const screenRef = useRef<Screen>('dashboard');
  useEffect(() => { screenRef.current = screen; }, [screen]);

  const setScreen = useCallback((to: Screen) => {
    if (to === 'chronicle') { setChronicleOpen(true); return; }
    leaveProfiles();
    // 'supercup' ist kein Menüpunkt mehr: Wettbewerbe › Nationale Pokale › Gipfelpokal.
    let s = liveScreen(to);
    if (s === 'supercup') { presetSubTab('cup-tab', 'gipfel'); s = 'cup'; }
    // 'ligensystem' ist kein Menüpunkt mehr (Ligensystem nur im Länderprofil): Wettbewerbe › Liga.
    if (s === 'ligensystem') s = 'table';
    const cur = screenRef.current;
    if (s !== cur) setHist((h) => ({ back: [...h.back, cur].slice(-20), fwd: [] }));
    screenRef.current = s;
    setScreenRaw(s);
  }, []);
  const goBack = useCallback(() => {
    const h = histRef.current;
    if (!h.back.length) return;
    leaveProfiles();
    const to = h.back[h.back.length - 1];
    setHist({ back: h.back.slice(0, -1), fwd: [...h.fwd, screenRef.current].slice(-20) });
    screenRef.current = to;
    setScreenRaw(to);
  }, []);
  const goForward = useCallback(() => {
    const h = histRef.current;
    if (!h.fwd.length) return;
    leaveProfiles();
    const to = h.fwd[h.fwd.length - 1];
    setHist({ back: [...h.back, screenRef.current].slice(-20), fwd: h.fwd.slice(0, -1) });
    screenRef.current = to;
    setScreenRaw(to);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault();
      // Profil als Seite offen: Alt+← schließt es (wie der Zurück-Pfeil im Bereichskopf).
      if (profilePageOpen()) { if (e.key === 'ArrowLeft') backTopProfile(); return; }
      if (e.key === 'ArrowLeft') goBack(); else goForward();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goBack, goForward]);
  useEffect(() => { setHist({ back: [], fwd: [] }); }, [currentDate]);

  return {
    screen, setScreen, chronicleOpen, setChronicleOpen,
    onBack: hist.back.length ? goBack : undefined,
    onForward: hist.fwd.length ? goForward : undefined,
  };
}
