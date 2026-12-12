// =============================================================================
// Saison-Briefing — Bausteine für Popup (BriefingModal) und Archiv (BriefingView)
// =============================================================================
import { useState } from 'react';
import { briefingCardPhoto, briefingImageKey, briefingKindPhoto, briefingPhoto } from '../../../data/briefingImages';
import { topicMeta } from '../../../data/briefings';
import type { BriefingItem, DifferenceToToday } from '../../../data/briefings';
import { formatMoneyShort } from '../../../engine/economy';
import { CHANGE_KIND_META, GameChange, GameChangeKind } from '../../../game/briefingChanges';
import Icon, { type IconName } from '../../../components/Icon';
import { whereLabel } from './TasksPanel';
import type { BriefingHighlight, BriefingSituation, DifferenceGroup, SeasonBriefing } from '../../../game/seasonBriefing';

import { decSep } from '../../../i18n';
/** Foto oder ruhiger, gezeichneter Ersatz mit Themen-Symbol (Briefing-Seite und Artikel). */
export function BriefingPhoto({ src, icon, label, className = '' }: { src: string | null; icon: string; label: string; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`bf2-photo ${className} ${src && !bad ? 'has' : 'ph'}`}>
      {src && !bad ? <img src={src} alt={label} loading="lazy" onError={() => setBad(true)} />
        : <span className="bf2-ph"><Icon name={icon as IconName} size={44} /></span>}
    </div>
  );
}

/** Foto zu einem Punkt des Überblicks: Ereignisfoto, Karte „Damals & heute“ bzw. Art „Neu im Spiel“. */
export function highlightPhoto(b: SeasonBriefing, h: BriefingHighlight): string | null {
  const item = [...b.football, ...b.society].find((x) => x.title === h.title);
  if (item) return briefingPhoto(briefingImageKey(b.startYear, item.title), item.topic);
  const diff = [...b.ended, ...b.started, ...b.lastSeason, ...b.differences.flatMap((g) => g.items)].find((d) => d.title === h.title);
  if (diff) return briefingCardPhoto('diff', diff.title, diff.topic, b.startYear);
  const change = b.inGame.find((c) => c.title === h.title);
  return change ? briefingKindPhoto(change.kind) : null;
}

/** Überblick (Variante 6): Punkte als Zeilen mit Foto. */
export function HighlightRows({ b }: { b: SeasonBriefing }) {
  if (!b.highlights.length) return <p className="bf-empty">Für diese Saison liegen noch keine Briefing-Texte vor.</p>;
  return (
    <div className="bfw-rows">
      {b.highlights.map((h, i) => (
        <div key={i} className="bfw-hl">
          <BriefingPhoto src={highlightPhoto(b, h)} icon={h.icon} label={h.title} />
          <div><span className="bfw-k">{h.kicker}</span><b>{h.title}</b><p>{h.text}</p></div>
        </div>
      ))}
    </div>
  );
}

/** „Deine Ausgangslage“ als Kennzahlen-Liste. */
export function Situation({ sit, year }: { sit?: BriefingSituation; year: number }) {
  if (!sit) return <p className="bf-empty">Für diese Saison wurde keine Ausgangslage festgehalten.</p>;
  const rows: [string, string, boolean?][] = [
    ['Saisonziel', sit.goal, true],
    ['Liga', sit.league],
    ['Kaderstärke', `Rang ${sit.rank} von ${sit.of}`],
    ['Vertrauen Vorstand', `${sit.confidence} / 100`],
    ['Kontostand', formatMoneyShort(sit.balance, year)],
    ['Transferbudget', formatMoneyShort(sit.transferBudget, year)],
    ['Kader', `${sit.squad} Spieler · Ø ${String(sit.avgAge).replace('.', decSep())} Jahre`],
    ['Ø Stärke', String(sit.avgOvr)],
  ];
  if (sit.foreigners > 0) rows.push(['Ausländer', String(sit.foreigners)]);
  if (sit.best) rows.push(['Bester Spieler', `${sit.best.name} (${sit.best.ovr})`]);
  return (
    <div className="bf-sit">
      {rows.map(([k, v, strong]) => (
        <div key={k} className={`bf-sit-row ${strong ? 'strong' : ''}`}><span>{k}</span><b>{v}</b></div>
      ))}
    </div>
  );
}

/** Fußball- bzw. Gesellschaftspunkte als Karten mit Themen-Symbol. */
export function ItemGrid({ items, empty, year }: { items: BriefingItem[]; empty: string; year?: number }) {
  if (!items.length) return <p className="bf-empty">{empty}</p>;
  return (
    <div className="bf-items">
      {items.map((it, i) => {
        const m = topicMeta(it.topic);
        return (
          <article key={i} className="bf-item">
            {year != null && <BriefingPhoto src={briefingPhoto(briefingImageKey(year, it.title), it.topic)} icon={m.icon} label={it.title} />}
            <header><span className="bf-kicker">{m.label}</span></header>
            <h3>{it.title}</h3>
            <p>{it.text}</p>
            {it.inGame && <div className="bf-ingame"><span><b>Im Spiel:</b> {it.inGame}</span></div>}
          </article>
        );
      })}
    </div>
  );
}

/** Tabelle Damals | Heute, nach Thema gruppiert. */
export function DiffTable({ groups }: { groups: DifferenceGroup[] }) {
  return (
    <div className="bf-diff">
      <div className="bf-diff-head"><span /><span>Damals</span><span>Heute</span></div>
      {groups.map((g) => (
        <section key={g.topic} className="bf-diff-group">
          <h4>{g.label}</h4>
          {g.items.map((d, i) => <DiffRow key={i} d={d} />)}
        </section>
      ))}
    </div>
  );
}

function DiffRow({ d }: { d: DifferenceToToday }) {
  return (
    <div className="bf-diff-row">
      <span className="bf-diff-title">{d.title}<small>{d.from}–{d.to}</small></span>
      <span className="bf-then">{d.then}</span>
      <span className="bf-today">{d.today}</span>
    </div>
  );
}

function DiffList({ title, icon, list, note }: { title: string; icon: string; list: DifferenceToToday[]; note: (d: DifferenceToToday) => string }) {
  if (!list.length) return null;
  return (
    <section className="bf-sec">
      <h4 className="bf-sec-title">{title} <span className="bf-count">{list.length}</span></h4>
      {list.map((d, i) => (
        <div key={i} className="bf-change">
          <div><b>{d.title}</b><p>{note(d)}</p></div>
        </div>
      ))}
    </section>
  );
}

/** Reiter „Damals & heute“: erste Saison komplett, danach die Wechsel + aufklappbarer Rest. */
export function DiffTab({ b }: { b: SeasonBriefing }) {
  const [open, setOpen] = useState(false);
  const total = b.differences.reduce((a, g) => a + g.items.length, 0);
  if (b.first) {
    return total
      ? <><p className="bf-lead">{total} Dinge, die 1975 anders sind als im Fußball von heute (2025/26):</p><DiffTable groups={b.differences} /></>
      : <p className="bf-empty">Keine Unterschiede hinterlegt.</p>;
  }
  const none = !b.ended.length && !b.started.length && !b.lastSeason.length;
  return (
    <>
      {none && <p className="bf-lead">In dieser Saison ändert sich am Abstand zum heutigen Fußball nichts.</p>}
      <DiffList title="Ab jetzt wie heute" icon="hourglass" list={b.ended} note={(d) => `Bisher: ${d.then} Jetzt wie heute: ${d.today}`} />
      <DiffList title="Neu anders als heute" icon="hourglass" list={b.started} note={(d) => `${d.then} Heute: ${d.today}`} />
      <DiffList title="Zum letzten Mal" icon="hourglass" list={b.lastSeason} note={(d) => `${d.then} Ab nächster Saison: ${d.today}`} />
      {total > 0 && (
        <section className="bf-sec">
          <button className="bf-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            <span className={`bf-caret ${open ? 'open' : ''}`}>›</span> Noch anders als heute <span className="bf-count">{total}</span>
          </button>
          {open && <DiffTable groups={b.differences} />}
        </section>
      )}
    </>
  );
}

/** Reiter „Neu im Spiel“: automatisch abgeleitete Änderungen, nach Art gruppiert. */
export function ChangesTab({ list, first }: { list: GameChange[]; first: boolean }) {
  if (!list.length) return <p className="bf-empty">Im Spiel selbst ändert sich zu dieser Saison nichts – die Regeln bleiben wie in der Vorsaison.</p>;
  const kinds = [...new Set(list.map((c) => c.kind))] as GameChangeKind[];
  return (
    <>
      <p className="bf-lead">{first ? 'Damit startest du – das gilt zu Spielbeginn im Spiel:' : 'Das ändert sich zu dieser Saison im Spiel:'}</p>
      <div className="bf-changes">
        {kinds.map((k) => (
          <section key={k} className="bf-sec">
            <h4 className="bf-sec-title">{CHANGE_KIND_META[k].label}</h4>
            {list.filter((c) => c.kind === k).map((c, i) => (
              <div key={i} className="bf-change">
                <div>
                  <b>{c.title}</b>
                  <p>{c.text}</p>
                  {c.where && <span className="bf-where">{whereLabel(c.where)}</span>}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
