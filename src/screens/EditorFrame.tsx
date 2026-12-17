import { useEffect } from 'react';
import { createPortal } from 'react-dom';

// =============================================================================
// DATENSATZ-EDITOR IM SPIEL (Wunsch Pascal 6.12.2026): Hauptmenü › Datensatz-Editor öffnet den
// Editor direkt über dem Startbildschirm statt eines eigenen Fensters/Tabs. Der Editor bleibt
// eine eigene Seite (`editor/`, zweiter esbuild-Einstieg) und läuft hier in einem Rahmen; sein
// Knopf „Zurück zum Spiel“ meldet sich per postMessage. Datensätze teilen Spiel und Editor über
// die Bibliothek (IndexedDB) + BroadcastChannel, die Arbeitskopie des Editors bleibt gesichert.
// Gerendert per Portal in <body> (nicht im skalierten Spielrahmen). Desktop: CSP `frame-ancestors 'self'` (desktop/main.cjs).
// =============================================================================
export function EditorFrame({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if ((e.data as { type?: string } | null)?.type === 'club-chronicles-editor-close') onClose();
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [onClose]);
  // Außerhalb des skalierten Spielrahmens (DisplayFrame): der Editor hat eigene Maße und füllt das Fenster.
  return createPortal(<iframe className="st-editor" src="editor/" aria-label="Datensatz-Editor" data-act="editor-frame" />, document.body);
}
