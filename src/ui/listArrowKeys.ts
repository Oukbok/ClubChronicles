// =============================================================================
// Pfeil hoch/runter in Listen mit Detailansicht (Wunsch Pascal 12/2026): wechselt die gewählte
// Zeile und scrollt sie ins Bild. Nicht in Eingabefeldern, nicht bei offenem Fenster/Menü.
// Genutzt von Spielertabellen (`usePlayerListKeys`) und dem Newscenter.
// =============================================================================
import { useEffect, useRef } from 'react';

/** true, wenn die Pfeiltaste gerade einem Eingabefeld, einer Auswahlliste oder einem Fenster gehört. */
export function arrowKeysBusy(): boolean {
  const a = document.activeElement;
  if (a?.matches('input, textarea, select, [contenteditable="true"], [role="listbox"] *')) return true;
  return !!document.querySelector('.modal-overlay, [aria-modal="true"], .mk-filter, .pcm-layer');
}

/** Pfeil hoch/runter wählt den vorigen/nächsten Eintrag von `ids`; `rowOf(id)` liefert die Zeile,
 *  die danach mit `block: 'nearest'` ins Bild gescrollt wird (nur so weit wie nötig). */
export function useListArrowKeys(ids: string[], selectedId: string | null | undefined,
  onSelect: ((id: string) => void) | undefined, rowOf: (id: string) => Element | null | undefined) {
  const cur = useRef({ ids, selectedId, onSelect, rowOf });
  cur.current = { ids, selectedId, onSelect, rowOf };
  const active = !!onSelect;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.defaultPrevented || arrowKeysBusy()) return;
      const { ids, selectedId, onSelect, rowOf } = cur.current;
      if (!onSelect || !ids.length) return;
      const i = ids.indexOf(selectedId ?? '');
      const j = Math.max(0, Math.min(ids.length - 1, (i < 0 ? 0 : i) + (e.key === 'ArrowDown' ? 1 : -1)));
      e.preventDefault();
      if (j === i) return;
      onSelect(ids[j]);
      rowOf(ids[j])?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
}
