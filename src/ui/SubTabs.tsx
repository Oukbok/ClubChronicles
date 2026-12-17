// =============================================================================
// SubTabs — das „dritte Menü“ (Reiterleiste unter dem Untermenü).
// Vorbild Training › Trainingsplan (Wunsch Pascal). Für Seiten mit mehreren
// gleichrangigen Ansichten (z. B. Jugend › Jugend A- bis G-Jugend).
//   <SubTabsPage tabs={…} active={tab} onSelect={setTab}> …DashPage… </SubTabsPage>
// Regel: Die Boxen darunter enden bündig mit der Leiste (gleiche Außenkanten,
// CSS `.sub3-page > .dpage` in 28-subtabs.css) – keine Box ragt seitlich hinaus.
// Gemerkter Reiter je Seite über `useSubTab(schlüssel, standard)` (nur im Speicher).
// =============================================================================
import { useEffect, useState, type ReactNode } from 'react';

export interface SubTab<T extends string> {
  id: T;
  label: ReactNode;
  /** kleine Zahl rechts neben der Beschriftung (z. B. Spieler, Angebote) */
  count?: number;
  /** roter Punkt hinter der Beschriftung (z. B. Sponsoring: freier Platz) */
  dot?: boolean;
  disabled?: boolean;
  title?: string;
}

export function SubTabs<T extends string>({ tabs, active, onSelect, className = '', extra }: {
  tabs: SubTab<T>[]; active: T; onSelect: (t: T) => void; className?: string;
  /** zusätzliche Bedienelemente rechts hinter den Reitern (z. B. „Filter“) */
  extra?: ReactNode;
}) {
  return (
    <nav className={`tabs sub3-tabs ${className}`} role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={active === t.id} disabled={t.disabled} title={t.title}
          className={`tab ${active === t.id ? 'active' : ''}`} onClick={() => onSelect(t.id)}>
          <span>{t.label}</span>
          {'dot' in t && <i className={`sub3-dot${t.dot ? '' : ' none'}`} aria-hidden="true" />}
          {/* Reiter mit Zähler-Feld (auch `count: undefined`) behalten den Platz, wenn die Zahl
              wegfällt – sonst rücken die Reiter z. B. nach „Annehmen“ zur Seite. */}
          {'count' in t && <span className={`sub3-n${t.count == null ? ' none' : ''}`}>{t.count ?? 0}</span>}
        </button>
      ))}
      {extra}
    </nav>
  );
}

/** Seite mit drittem Menü: Leiste oben, darunter der Inhalt (meist eine DashPage). */
export function SubTabsPage<T extends string>({ tabs, active, onSelect, className = '', tabsClassName = '', extra, children }: {
  tabs: SubTab<T>[]; active: T; onSelect: (t: T) => void; className?: string; tabsClassName?: string; extra?: ReactNode; children: ReactNode;
}) {
  return (
    <div className={`sub3-page ${className}`}>
      <SubTabs tabs={tabs} active={active} onSelect={onSelect} className={tabsClassName} extra={extra} />
      {children}
    </div>
  );
}

const remembered = new Map<string, string>();
const listeners = new Map<string, Set<(t: string) => void>>();

/** Reiter einer Seite vorwählen (z. B. Sprung aus dem Newscenter); ist die Seite schon offen,
 *  wechselt sie sofort auf den Reiter. */
export function presetSubTab(key: string, tab: string): void {
  remembered.set(key, tab);
  for (const l of listeners.get(key) ?? []) l(tab);
}

/** Reiter-Zustand, der beim Seitenwechsel erhalten bleibt (bis zum Neuladen). */
export function useSubTab<T extends string>(key: string, initial: T): [T, (t: T) => void] {
  const [tab, setTab] = useState<T>(() => (remembered.get(key) as T | undefined) ?? initial);
  useEffect(() => {
    const l = (t: string) => setTab(t as T);
    const set = listeners.get(key) ?? new Set();
    set.add(l); listeners.set(key, set);
    return () => { set.delete(l); };
  }, [key]);
  const set = (t: T) => { remembered.set(key, t); setTab(t); };
  return [tab, set];
}
