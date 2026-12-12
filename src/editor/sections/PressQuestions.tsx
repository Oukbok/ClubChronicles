// =============================================================================
// PRESSEKONFERENZEN (Datensatz-Feld `pressQuestions`, Abschalten über `removed` `press:<id>`).
// Muster Liste + Karteikarte: links alle Fragen (eingebaute aus src/data/pressConf/pool/*.json
// plus eigene), rechts die Karte mit Fragen, Antworten, Bedingungen, Prüfung und JSON-Feld.
// Eine eigene Frage mit gleicher id ersetzt die eingebaute. Format: docs/systems/media.md.
// Für Tests: Zeilen `tr[data-key]` (Frage-id), Karte `.ed-pqcard`.
// =============================================================================
import { useState } from 'react';
import Icon from '../../components/Icon';
import type { Dataset } from '../../data/dataset/schema';
import { BUILTIN_PRESS, BUILTIN_PRESS_FILES } from '../../data/pressConf/pool';
import { checkQuestion } from '../../game/pressConf/conditions';
import type { PcTone, PressQuestionDef } from '../../game/pressConf/types';
import { isBaseLang, langName, useContentLang } from '../contentLang';
import { LocInput } from '../LocInput';
import { JsonBlock } from '../JsonBlock';
import { useNavTarget } from '../nav';
import { tr } from '../../i18n';
import { CardSec } from './LegendCard';

type P = { ds: Dataset; onChange: () => void };
type Row = { d: PressQuestionDef; file: string; state: 'builtin' | 'changed' | 'own' | 'off' };
let memo = { id: '', q: '' };

const TONE: Record<PcTone, string> = {
  ruhig: 'ruhig', kampf: 'kämpferisch', witz: 'witzig', lob: 'Lob', druck: 'Druck', weg: 'ausweichend',
  fans: 'für die Fans', mahnung: 'mahnend', demut: 'demütig', stolz: 'stolz',
};
const PHASE: Record<string, string> = { pre: 'vor dem Spiel', post: 'nach dem Spiel', any: 'vor und nach' };
const STATE: Record<Row['state'], string> = { builtin: 'eingebaut', changed: 'geändert', own: 'eigene', off: 'aus' };
const FX: Record<string, string> = { team: 'Mannschaft', player: 'Spieler', fans: 'Fans', board: 'Vorstand', media: 'Medien' };

const fileOf = new Map<string, string>();
for (const [file, list] of Object.entries(BUILTIN_PRESS_FILES)) for (const q of list) fileOf.set(q.id, file);

function rowsOf(ds: Dataset): Row[] {
  const own = new Map((ds.pressQuestions ?? []).map((q) => [q.id, q]));
  const off = new Set((ds.removed ?? []).filter((k) => k.startsWith('press:')).map((k) => k.slice(6)));
  const rows: Row[] = BUILTIN_PRESS.map((b) => {
    const o = own.get(b.id);
    return { d: o ?? b, file: fileOf.get(b.id) ?? '', state: off.has(b.id) ? 'off' : o ? 'changed' : 'builtin' };
  });
  for (const q of ds.pressQuestions ?? []) if (!fileOf.has(q.id)) rows.push({ d: q, file: 'eigene', state: 'own' });
  return rows;
}

function fxText(fx: Record<string, unknown>): string {
  const parts = Object.entries(fx).flatMap(([k, v]) => {
    if (typeof v === 'number' && FX[k]) return [`${tr(FX[k])} ${v > 0 ? '+' : ''}${v}`];
    if (k === 'claim') return [tr(v === 'win' ? 'Ansage: Sieg' : 'Ansage: nicht verlieren')];
    if (k === 'rival' && v) return [tr('reizt den Gegner')];
    return [];
  });
  // Teile einzeln übersetzt: die Kette „… · …“ findet das Wörterbuch nicht als Ganzes.
  return parts.join(' · ') || tr('ohne Wirkung');
}

function QuestionCard({ ds, r, onChange, onCopy, onSelect }: P & { r: Row; onCopy: () => void; onSelect: (id: string) => void }) {
  const d = r.d;
  const lang = useContentLang();
  // Andere Sprache als die Grundsprache: jede Zeile ist ein Feld für die Fassung in dieser Sprache.
  const loc = !isBaseLang();
  const line = (s: string) => (loc ? <LocInput long value={s} onBase={() => undefined} onChange={onChange} /> : s);
  const errs = checkQuestion(d);
  const builtin = r.state !== 'own';
  const own = (ds.pressQuestions ??= []);
  const setOff = (off: boolean) => {
    const key = `press:${d.id}`;
    ds.removed = (ds.removed ?? []).filter((k) => k !== key);
    if (off) ds.removed.push(key);
    onChange();
  };
  const dropOwn = () => { ds.pressQuestions = own.filter((q) => q.id !== d.id); onChange(); };
  const apply = (v: PressQuestionDef) => {
    if (!v || typeof v !== 'object' || typeof v.id !== 'string') return;
    const rest = own.filter((q) => q.id !== d.id && q.id !== v.id);
    ds.pressQuestions = [...rest, v];
    onChange(); onSelect(v.id);
  };
  return (
    <div className="ed-card2 ed-pqcard" key={d.id}>
      <div className="ed-chead">
        <div className="ed-chead-t">
          <div className="ed-chead-n">{d.id}</div>
          <div className="ed-chead-s"><span>Thema {d.topic}</span><span>{PHASE[d.phase] ?? d.phase}</span><span>Gewicht {d.weight ?? 1}</span><span>{STATE[r.state]}{r.file && r.state !== 'own' ? ` · ${r.file}` : ''}</span></div>
        </div>
        <div className="ed-chead-a">
          <button type="button" className="ed-ib" title="Als eigene Frage kopieren" aria-label="Kopie anlegen" data-act="pq-copy" onClick={onCopy}><Icon name="copy" size={18} /></button>
          {builtin && r.state !== 'off' && <button type="button" className="ed-ib" title="Frage abschalten" aria-label="Abschalten" data-act="pq-off" onClick={() => setOff(true)}><Icon name="close" size={18} /></button>}
          {r.state === 'off' && <button type="button" className="ed-ib" title="Frage wieder einschalten" aria-label="Einschalten" data-act="pq-on" onClick={() => setOff(false)}><Icon name="eyeMono" size={18} /></button>}
          {r.state === 'changed' && <button type="button" className="ed-ib" title="Eingebaute Fassung wiederherstellen" aria-label="Zurücksetzen" data-act="pq-reset" onClick={dropOwn}><Icon name="undo" size={18} /></button>}
          {r.state === 'own' && <button type="button" className="ed-ib danger" title="Eigene Frage löschen" aria-label="Löschen" data-act="pq-delete" onClick={dropOwn}><Icon name="trash" size={18} /></button>}
        </div>
      </div>
      <div className="ed-cbody">
        {errs.length > 0 && <div className="ed-explain ed-pq-err">Fehler: {errs.join(' · ')} – die Frage wird im Spiel nicht gestellt.</div>}
        <CardSec title={`Fragen (${d.ask.length} Fassungen)`}>
          {loc && <div className="ed-explain">Fassung der Texte in <b translate="no">{langName(lang)}</b>. Platzhalter wie <code>{'{gegner}'}</code> bleiben unverändert stehen. Ein leeres Feld zeigt im Spiel den Text des Spiels.</div>}
          <ul className={`ed-pq-asks ${loc ? 'loc' : ''}`}>{d.ask.map((a, i) => <li key={i}>{line(a)}</li>)}</ul>
        </CardSec>
        <CardSec title={`Antworten (${d.answers.length}, im Spiel werden drei gezeigt)`}>
          <div className="ed-pq-answers">
            {d.answers.map((a, i) => (
              <div key={i} className="ed-pq-ans">
                <div className="ed-pq-ans-h"><b>{TONE[a.tone] ?? a.tone}</b><span className="ed-dim">{fxText(a.fx as Record<string, unknown>)}</span></div>
                {a.say.map((s, j) => <div key={j} className="ed-pq-say">{line(s)}</div>)}
                {a.head?.length ? (loc ? a.head.map((h, j) => <div key={j} className="ed-pq-say"><span className="ed-dim">Schlagzeile</span>{line(h)}</div>) : <div className="ed-dim">Schlagzeile: {a.head.join(' / ')}</div>) : null}
                {loc && a.react?.map((h, j) => <div key={j} className="ed-pq-say"><span className="ed-dim">Reaktion</span>{line(h)}</div>)}
              </div>
            ))}
          </div>
        </CardSec>
        <CardSec title="Bearbeiten">
          <div className="ed-explain">Bedingungen (<code>when</code>), Platzhalter wie <code>{'{gegner}'}</code> und Töne sind in der Anleitung beschrieben. Änderungen an einer eingebauten Frage werden als eigene Fassung im Datensatz gespeichert.</div>
          <JsonBlock value={d} rows={18} onApply={apply} />
        </CardSec>
      </div>
    </div>
  );
}

export function PressQuestionsSection({ ds, onChange }: P) {
  const target = useNavTarget();
  const rows = rowsOf(ds);
  const [st, setSt] = useState(() => ({ ...memo, id: target?.id || memo.id || rows[0]?.d.id || '' }));
  const set = (p: Partial<typeof memo>) => setSt((s) => (memo = { ...s, ...p }));
  const ql = st.q.trim().toLowerCase();
  const shown = rows.filter((r) => !ql || r.d.id.toLowerCase().includes(ql) || r.d.topic.toLowerCase().includes(ql) || r.file.includes(ql)
    || r.d.ask.some((a) => a.toLowerCase().includes(ql)));
  const cur = rows.find((r) => r.d.id === st.id) ?? rows[0];
  const freeId = (base: string) => { let i = 2; let id = base; while (rows.some((r) => r.d.id === id)) id = `${base}_${i++}`; return id; };
  const add = (from?: PressQuestionDef) => {
    const n: PressQuestionDef = from ? { ...JSON.parse(JSON.stringify(from)), id: freeId(`own_${from.id}`) } : {
      id: freeId('own_question'), topic: 'own', phase: 'pre', weight: 1,
      ask: ['Wie sehen Sie das Spiel gegen {gegner}?', 'Was erwarten Sie heute?'],
      answers: [
        { tone: 'ruhig', say: ['Wir bleiben ruhig.', 'Ein Spiel wie jedes andere.'], fx: { board: 1 } },
        { tone: 'kampf', say: ['Wir wollen gewinnen.', 'Heute holen wir drei Punkte.'], fx: { team: 2, claim: 'win' } },
        { tone: 'witz', say: ['Fragen Sie mich nach dem Spiel.', 'Ich habe noch nicht gefrühstückt.'], fx: { fans: 2, media: -3 } },
      ],
    };
    (ds.pressQuestions ??= []).push(n); onChange(); set({ id: n.id, q: '' });
  };
  const counts = { all: rows.length, off: rows.filter((r) => r.state === 'off').length, own: rows.filter((r) => r.state === 'own' || r.state === 'changed').length };
  return (
    <div className="ed-rec ed-press">
      <div className="ed-box ed-rec-list">
        <div className="ed-box-h"><span className="ed-box-t">Fragen</span></div>
        <div className="ed-box-b">
          <div className="ed-fbar">
            <label className="ed-fsearch"><Icon name="search" size={15} />
              <input value={st.q} placeholder="Suchen" data-act="pq-search" onChange={(ev) => set({ q: ev.target.value })} /></label>
            <button type="button" className="b3 b3-s" data-act="pq-add" onClick={() => add()}><Icon name="plus" size={15} /> Frage</button>
          </div>
          <div className="ed-fcount"><b>{shown.length}</b> von {counts.all} Fragen<span className="ed-hint">· {counts.own} eigene/geänderte · {counts.off} abgeschaltet</span></div>
          <div className="ed-tscroll">
            <table className="ed-table ed-rows ed-pq-list">
              <colgroup><col /><col className="c-t" /><col className="c-s" /></colgroup>
              <thead><tr><th>Frage</th><th>Thema</th><th>Stand</th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.d.id} data-key={r.d.id} className={`${cur?.d.id === r.d.id ? 'sel' : ''} ${r.state === 'off' ? 'off' : ''}`} onClick={() => set({ id: r.d.id })}>
                    <td><span className="ed-nm-t">{r.d.ask[0] ?? r.d.id}</span><div className="ed-dim">{r.d.id} · {PHASE[r.d.phase] ?? r.d.phase}</div></td>
                    <td className="ed-dim">{r.d.topic}</td>
                    <td className="ed-dim">{STATE[r.state]}{checkQuestion(r.d).length ? ' · Fehler' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="ed-box ed-rec-card">
        {cur ? <QuestionCard ds={ds} r={cur} onChange={onChange} onCopy={() => add(cur.d)} onSelect={(id) => set({ id })} />
          : <div className="ed-explain">Keine Fragen.</div>}
      </div>
    </div>
  );
}
