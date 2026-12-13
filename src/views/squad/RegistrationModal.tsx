// =============================================================================
// POPUP „REGISTRIERUNG“ (Wunsch Pascal): Spieler für einen Wettbewerb an-/abhaken,
// Zähler je Regel (Gemeldet, Torhüter, Ausländer, Homegrown …), Regeltext der Epoche,
// Verstöße rot, „Automatisch auswählen“ (Vorschlag des Trainerteams), Speichern.
// Feste Größe, dunkelblaue Kastenköpfe wie die Seiten. Logik: game/registrationComps.ts.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import {
  compCheck, compConfirmed, compDeadline, compList, compOpen, compRuleTexts, compSave, compSuggest, compWholeSquad, regYouthPool, type CompKey,
} from '../../game/registrationComps';
import { assocTrained, bListEligible, clubTrained, foreignLabel, seasonYear } from '../../game/registrationGame';
import { countsAsForeign, homeRules, lacksWorkPermit, needsWorkPermit, workPermitOf } from '../../engine/registration';
import { euroRulesFor } from '../../data/registrationRules';
import { regRows } from '../../game/registrationComps';
import { NatFlag } from '../../components/competition/CountryFlag';
import PosBadge from '../../components/PosBadge';
import { vColor } from '../../ui/format';
import { seasonLabelOf } from '../../data/world/countries';

const GROUP_ORDER: Record<string, number> = { TW: 0, LIB: 1, IV: 1, RV: 1, LV: 1, DM: 2, ZM: 2, RM: 2, LM: 2, OM: 2, RA: 3, LA: 3, HS: 3, MS: 3 };
const GROUP_NAME = ['Tor', 'Abwehr', 'Mittelfeld', 'Angriff'];
const fmtDate = (d: string | null) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : '–');

export function RegistrationModal({ g, comp, onClose, onChange }: { g: Game; comp: CompKey; onClose: () => void; onChange?: () => void }) {
  const club = g.clubs[g.managedClubId];
  const year = seasonYear(g);
  const [draft, setDraft] = useState<string[]>(() => compList(g, comp));
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const squad = useMemo(() => club.playerIds.map((id) => g.players[id]).filter(Boolean)
    .sort((a, b) => (GROUP_ORDER[a.naturalPosition] ?? 9) - (GROUP_ORDER[b.naturalPosition] ?? 9) || b.overall - a.overall), [g, club]);
  // Jugend & zweite Mannschaft (nur Liga): getrennte Abschnitte unter den Profis.
  const youth = useMemo(() => (comp === 'league' ? regYouthPool(g) : []), [g, comp]);
  const row = regRows(g).find((r) => r.key === comp);
  const chk = compCheck(g, comp, draft);
  const open = compOpen(g, comp);
  const whole = compWholeSquad(g, comp);
  const saved = compList(g, comp);
  const dirty = draft.length !== saved.length || draft.some((id) => !saved.includes(id)) || !compConfirmed(g, comp);
  const r = homeRules(year);
  const euro = comp === 'euro';
  const toggle = (id: string) => { setNote(null); setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id])); };
  const save = () => { const err = compSave(g, comp, draft); setNote(err ?? 'Meldung gespeichert.'); if (!err) onChange?.(); };
  const tags = (p: Player): { t: string; cls?: string; tip?: string }[] => {
    const out: { t: string; cls?: string; tip?: string }[] = [];
    // Ausbildung nur zeigen, wenn eine Regel sie zählt (Homegrown, Local Player).
    const local = euro ? !!euroRulesFor(year).homegrown : !!(r.listLocal || r.local);
    if (local) { if (clubTrained(p, club)) out.push({ t: 'Verein' }); else if (assocTrained(p)) out.push({ t: 'Land' }); }
    if (countsAsForeign(p, year, euro)) out.push({ t: euro ? 'Ausländer' : foreignLabel(year).replace('-Spieler', ''), cls: 'fx' });
    if (!euro && r.youngFree != null && p.age <= r.youngFree) out.push({ t: `U${r.youngFree} frei` });
    if (euro && euroRulesFor(year).bList && bListEligible(p, club)) out.push({ t: 'B-Liste' });
    if (!euro && needsWorkPermit(p, year)) {
      const wp = workPermitOf(p, year);
      out.push({ t: wp.ok ? 'Arbeitserlaubnis' : 'keine Arbeitserlaubnis', cls: wp.ok ? undefined : 'bad', tip: [wp.short, ...wp.lines].join('\n') });
    }
    return out;
  };
  const line = (p: Player) => {
    const on = whole || draft.includes(p.id);
    const locked = whole || (!open.open && !(p.age <= 21 && clubTrained(p, club))) || (!euro && lacksWorkPermit(p, year));
    return (
      <label key={p.id} className={`rgm-p ${on ? 'on' : ''} ${locked ? 'locked' : ''}`} data-pid={p.id}>
        <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(p.id)} />
        <PosBadge p={p} compact single />
        <span className="rgm-name">{p.fullName}</span>
        <NatFlag nat={p.nationality} />
        <span className="rgm-age">{p.age}</span>
        <span className="rgm-tags">{tags(p).map((x) => <i key={x.t} className={x.cls} title={x.tip}>{x.t}</i>)}</span>
        <b style={{ color: vColor(p.overall) }}>{p.overall}</b>
      </label>
    );
  };
  const resYouth = youth.filter((x) => x.reserve).map((x) => x.p);
  const accYouth = youth.filter((x) => !x.reserve).map((x) => x.p);
  let lastGroup = -1;
  const host = (typeof document !== 'undefined' && (document.querySelector('.display-content') ?? document.body)) as Element;
  return createPortal(
    <div className="modal-overlay rgm-overlay" onClick={onClose}>
      <div className="rgm-panel" role="dialog" aria-label={`Registrierung ${row?.label ?? ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="rgm-head">
          <span className="rgm-title">Registrierung</span>
          <span className="rgm-comp">{row?.label} · Saison {seasonLabelOf(year)}</span>
          <span className="rgm-sp" />
          <span className={`rgb-st ${row?.status ?? 'offen'}`}>{row?.statusText}</span>
          <span className="rgm-dl">Frist {fmtDate(compDeadline(g, comp))}</span>
          <button className="rgm-x" onClick={onClose} aria-label="Schließen" title="Schließen">×</button>
        </div>
        <div className="rgm-body">
          <section className="card dbox rgm-list">
            <div className="dxh"><span className="dxh-title">Spieler</span><span className="dxh-right">{whole ? 'ganzer Kader' : `${draft.length} angehakt`}</span></div>
            <div className="rgm-scroll">
              {squad.map((p) => {
                const gi = GROUP_ORDER[p.naturalPosition] ?? 3;
                const head = gi !== lastGroup ? <div className="rgm-group" key={`g${gi}`}>{GROUP_NAME[gi]}</div> : null;
                lastGroup = gi;
                return [head, line(p)];
              })}
              {resYouth.length > 0 && <div className="rgm-group" key="gres">Zweite Mannschaft</div>}
              {resYouth.map((p) => line(p))}
              {accYouth.length > 0 && <div className="rgm-group" key="gyouth">Jugend</div>}
              {accYouth.map((p) => line(p))}
            </div>
          </section>
          <div className="rgm-side">
            <section className="card dbox rgm-counters">
              <div className="dxh"><span className="dxh-title">Regeln der Meldung</span><span className="dxh-right">{chk.ok ? 'erfüllt' : 'Verstoß'}</span></div>
              {chk.counters.map((c) => (
                <div key={c.key} className={`rgm-cnt ${c.ok ? '' : c.soft ? 'soft' : 'bad'} ${c.info ? 'info' : ''}`} data-k={c.key}>
                  <span>{c.label}</span><b>{c.value}</b>
                </div>
              ))}
              {[...chk.errors.map((t) => ({ t, bad: true })), ...chk.warnings.map((t) => ({ t, bad: false }))].map((x) => (
                <div key={x.t} className={`rgm-msg ${x.bad ? 'bad' : 'warn'}`}>{x.t}</div>
              ))}
            </section>
            <section className="card dbox rgm-rules">
              <div className="dxh"><span className="dxh-title">Regeln {seasonLabelOf(year)}</span></div>
              <div className="rgm-rtext">{compRuleTexts(g, comp).map((t) => <p key={t}>{t}</p>)}</div>
            </section>
          </div>
        </div>
        <div className="rgm-foot">
          <span className="rgm-note">{note ?? open.text}</span>
          <span className="rgm-sp" />
          {!whole && <button className="b3" disabled={!open.open} onClick={() => { setDraft(compSuggest(g, comp)); setNote('Vorschlag des Trainerteams übernommen.'); }}>Automatisch auswählen</button>}
          <button className="b3" onClick={onClose}>Schließen</button>
          <button className="b3 b3-primary" disabled={!dirty || !chk.ok} onClick={save}>{compConfirmed(g, comp) ? 'Speichern' : 'Melden'}</button>
        </div>
      </div>
    </div>,
    host,
  );
}
