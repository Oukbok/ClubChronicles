// =============================================================================
// Halbzeit, Schritt 2 „Kabinenansprache“ (Wahl Pascal 8.12.2026: Mockup 8, Auswahl als
// Knöpfe zum Drücken statt Kreisen). Links das Feld mit drei Bändern (Abwehr, Mittelfeld,
// Angriff) und „Ganze Mannschaft“, Mitte die Einzelnen, rechts die Wahl für das Gewählte,
// die Zusammenfassung und der Co-Trainer. Alles bleibt Entwurf bis „Ansprache halten“.
// Nach „Ansprache halten“ zeigt dieselbe Seite, wie sie ankommt (Wunsch Pascal 8.12.2026): Körpersprache
// je Spieler in der Mitte und auf dem Feld, rechts Stimmung in der Kabine und Kapitän – ohne Zahlen.
// =============================================================================
import { useLayoutEffect, useRef, useState } from 'react';
import FaceThumb from '../../../components/FaceThumb';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/iconPaths';
import PitchSVG from '../../../components/lineup/PitchSVG';
import { LeaderName } from '../../../components/player/LeaderMark';
import { MoraleIcon, playerMorale100 } from '../../../components/status';
import { grade } from '../../../engine/match/finish';
import { talkUnitOf } from '../../../engine/match/sideline';
import type { MatchSim } from '../../../engine/match/sim';
import type { MPlayer, PlayerTalk, Side, TalkUnit, TeamTalk } from '../../../engine/match/types';
import { DashBox } from '../../../ui/DashPage';
import { vColor } from '../../../ui/format';
import { posGroupClass } from '../../../ui/positionBadges';
import { fmtGrade, gradeCls, gradeEarly } from '../board/LineupBoard';
import { draftPlayers, draftStrength, playerSlot, type Draft } from './draft';
import { PLAYER_TALKS, TALK_LABEL, TEAM_LABEL, TEAM_TALKS, UNIT_DAT, UNIT_LABEL, captainLine, talkMood, talkReactions, type ReactionRow } from './talkWords';
import type { TalkOutcome } from './draft';
import { CaptainMark } from '../../../components/lineup/CaptainMark';

export type TalkTarget = { kind: 'team' } | { kind: 'unit'; u: TalkUnit } | { kind: 'player'; id: string };
const UNITS: TalkUnit[] = ['att', 'mid', 'def'];
const UNIT_ICON: Record<TalkUnit, IconName> = { def: 'shield', mid: 'unitMid', att: 'unitAtt' };
const short = (m: MPlayer) => `${m.p.firstName?.[0] ? `${m.p.firstName[0]}. ` : ''}${m.p.lastName}`;

export function HalftimeTalkPage({ sim, side, d, target, onTarget: pickTarget, outcome, onTeam, onUnit, onPlayerTalk, onPlayer }: {
  sim: MatchSim; side: Side; d: Draft; target: TalkTarget; onTarget: (t: TalkTarget) => void;
  /** Gesetzt nach „Ansprache halten“: Seite zeigt, wie es ankommt, und ist nicht mehr bedienbar. */
  outcome?: TalkOutcome | null;
  onTeam: (k: TeamTalk | null) => void; onUnit: (u: TalkUnit, k: PlayerTalk | null) => void;
  onPlayerTalk: (id: string, k: PlayerTalk | null) => void; onPlayer: (id: string) => void;
}) {
  const { field } = draftPlayers(sim, side, d);
  const said = !!outcome;
  const onTarget = (x: TalkTarget) => { if (!said) pickTarget(x); };
  const rows = outcome ? talkReactions(sim, side, outcome) : [];
  const react = new Map(rows.map((r) => [r.m.id, r]));
  const mood = outcome ? talkMood(rows, !!outcome.team || Object.keys(outcome.players).length > 0) : null;
  const t = sim.team(side);
  const capOn = rows.some((r) => r.m.id === t.captainId);
  const early = gradeEarly(sim);
  const unitOf = (m: MPlayer) => { const sid = playerSlot(d, m.id); const pos = d.slots.find((s) => s.id === sid)?.position ?? m.pos; return talkUnitOf(pos); };
  const avg = (u: TalkUnit) => { const l = field.filter((m) => unitOf(m) === u); return l.length ? l.reduce((s, m) => s + grade(sim, m), 0) / l.length : 0; };
  const [h, a] = sim.score();
  const mine = side === 'home' ? h : a, theirs = side === 'home' ? a : h;

  // Rechte Box: was gilt für das Gewählte?
  const sel = target.kind === 'player' ? field.find((m) => m.id === target.id) : undefined;
  const title = target.kind === 'team' ? 'Ansprache an alle' : target.kind === 'unit' ? `Ansprache an ${target.u === 'def' ? 'die Abwehr' : target.u === 'mid' ? 'das Mittelfeld' : 'den Angriff'}`
    : sel ? `Ansprache an ${short(sel)}` : 'Ansprache';
  const right = early ? undefined : target.kind === 'unit' ? `Schnitt ${fmtGrade(avg(target.u))}` : sel ? `Note ${fmtGrade(grade(sim, sel))}` : undefined;
  const opts = target.kind === 'team' ? TEAM_TALKS : PLAYER_TALKS;
  const cur: string | null = target.kind === 'team' ? d.talk : target.kind === 'unit' ? d.unitTalks[target.u] ?? null : sel ? d.talks[sel.id] ?? null : null;
  const press = (k: string) => {
    const v = cur === k ? null : k;
    if (target.kind === 'team') onTeam(v as TeamTalk | null);
    else if (target.kind === 'unit') onUnit(target.u, v as PlayerTalk | null);
    else if (sel) onPlayerTalk(sel.id, v as PlayerTalk | null);
  };
  const selUnit = sel ? unitOf(sel) : null;
  const unitNote = target.kind === 'player' && sel && selUnit && d.unitTalks[selUnit] && !d.talks[sel.id]
    ? `Ohne eigenes Wort hört ${short(sel)} auf die Ansprache an ${UNIT_DAT[selUnit]}.` : null;

  // Zusammenfassung
  const sum: { icon: IconName; k: string; v: string }[] = [];
  if (d.talk) sum.push({ icon: 'teamAll', k: 'An alle', v: TEAM_LABEL[d.talk] });
  for (const u of ['def', 'mid', 'att'] as TalkUnit[]) if (d.unitTalks[u]) sum.push({ icon: UNIT_ICON[u], k: UNIT_LABEL[u], v: TALK_LABEL[d.unitTalks[u]!] });
  for (const m of field) if (d.talks[m.id]) sum.push({ icon: 'person', k: short(m), v: TALK_LABEL[d.talks[m.id]] });
  const silent = (['def', 'mid', 'att'] as TalkUnit[]).filter((u) => !d.unitTalks[u]).map((u) => UNIT_LABEL[u]);

  // Co-Trainer
  const weak = early ? undefined : [...field].filter((m) => unitOf(m)).sort((x, y) => grade(sim, x) - grade(sim, y))[0];
  const goals = (n: number, z: string, one: string, many: string) => (n === 0 ? z : n === 1 ? one : `${n} ${many}`);
  const co = [
    `Die Abwehr: ${goals(theirs, 'noch ohne Gegentor', 'ein Gegentor', 'Gegentore')}${early ? '' : `, Schnitt ${fmtGrade(avg('def'))}`}.`,
    weak ? `${short(weak)} kommt nicht ins Spiel (Note ${fmtGrade(grade(sim, weak))}).` : null,
    `Vorne: ${goals(mine, 'noch kein Tor', 'ein Tor', 'Tore')}${early ? '' : `, Schnitt ${fmtGrade(avg('att'))}`}.`,
    mine < theirs ? 'Bei Rückstand helfen oft Mut oder eine klare Predigt.' : mine > theirs ? 'Bei Führung lieber loben oder ruhig analysieren, nicht predigen.' : 'Bei offenem Spiel nimmt „Druck rausnehmen“ die Angst.',
  ].filter(Boolean) as string[];

  return (
    <div className={`ht-grid ${said ? 'is-said' : ''}`}>
      <DashBox title="Mannschaftsteile" right={said ? 'Punkt = Körpersprache' : 'Klick auf ein Band'} className="ht-pitchbox">
        <button type="button" disabled={said} className={`ht-teambtn ${target.kind === 'team' && !said ? 'on' : ''}`} onClick={() => onTarget({ kind: 'team' })}>
          <Icon name="teamAll" size={22} /> Ganze Mannschaft {d.talk && <em>{TEAM_LABEL[d.talk]}</em>}
        </button>
        <TalkPitch sim={sim} side={side} d={d} target={said ? { kind: 'team' } : target} onTarget={onTarget} unitOf={unitOf} react={said ? react : null} />
      </DashBox>
      {said ? (
        <DashBox title="So kommt die Ansprache an" right="Körpersprache" flush className="ht-players">
          <div className="ht-plist">
            {field.map((m) => react.get(m.id) && <ReactRow key={m.id} r={react.get(m.id)!} pos={d.slots.find((x) => x.id === playerSlot(d, m.id))?.position ?? m.pos} onPlayer={onPlayer} />)}
          </div>
        </DashBox>
      ) : (
        <DashBox title="Einzelne Spieler" right="Note · Moral" flush className="ht-players">
        <div className="ht-plist">
          {field.map((m) => {
            const sid = playerSlot(d, m.id);
            const pos = d.slots.find((s) => s.id === sid)?.position ?? m.pos;
            const k = d.talks[m.id];
            const on = target.kind === 'player' && target.id === m.id;
            const g = grade(sim, m);
            return (
              <div key={m.id} className={`ht-prow ${on ? 'on' : ''}`} role="button" tabIndex={0}
                onClick={() => onTarget({ kind: 'player', id: m.id })} onDoubleClick={() => onPlayer(m.id)}>
                <span className={`ht-pos ${posGroupClass(pos)}`}>{pos}</span>
                <FaceThumb p={m.p} size={40} />
                <span className="ht-pn">{m.p.firstName} {m.p.lastName}{m.yellow > 0 && <i className="ms-card y" />}</span>
                <span className={early ? 'tm-dim ht-gr' : `ms-grade ht-gr ${gradeCls(g)}`}>{early ? '–' : fmtGrade(g)}</span>
                <MoraleIcon value={playerMorale100(m.p)} size={20} />
                <span className={`ht-said ${k ? '' : 'empty'}`}>{k ? TALK_LABEL[k] : 'nichts'}</span>
              </div>
            );
          })}
        </div>
      </DashBox>
      )}
      <div className="ht-col">
        {said && mood ? (
          <DashBox title="Stimmung in der Kabine" className="ht-optbox">
            <div className="ht-mood">
              <div className="ht-mood-big"><Icon name={mood.up === null ? 'minus' : mood.up ? 'trendUp' : 'trendDown'} size={40} /><b>{mood.word}</b></div>
              <p>{mood.text}</p>
            </div>
          </DashBox>
        ) : (
        <DashBox title={title} right={right} className="ht-optbox">
          <div className={`ht-opts ${target.kind === 'team' ? 'five' : ''}`}>
            {opts.map(([k, label, hint]) => (
              <button key={k} type="button" className={`b3 ht-opt ${cur === k ? 'on' : ''}`} aria-pressed={cur === k} onClick={() => press(k)}>
                <b>{label}</b><span>{hint}</span>
              </button>
            ))}
          </div>
          <p className="ht-dim">{unitNote ?? (cur ? 'Nochmal drücken nimmt die Wahl zurück.' : 'Ohne Auswahl sagst du hier nichts.')}</p>
        </DashBox>
        )}
        <DashBox title="Deine Ansprache" right={sum.length ? `${sum.length} ${sum.length === 1 ? 'Botschaft' : 'Botschaften'}` : 'noch nichts'} className="ht-sumbox">
          <div className="ht-sum">
            {sum.map((r, i) => <div key={i} className="ht-sum-r"><span className="ht-sum-k"><Icon name={r.icon} size={20} /> {r.k}</span><b>{r.v}</b></div>)}
            {!sum.length && <p className="ht-dim">Wähle links die ganze Mannschaft, einen Mannschaftsteil oder einen Spieler.</p>}
          </div>
          {sum.length > 0 && <p className="ht-dim">Wer einzeln angesprochen wird, hört vor allem darauf.{silent.length && silent.length < 3 ? ` ${silent.join(', ')}: nichts gesagt.` : ''}</p>}
        </DashBox>
        {said && outcome ? (
          <DashBox title={capOn ? 'Kapitän' : 'Wortführer'} className="ht-cobox">
            <p className="ht-p">{captainLine(sim, side, rows, outcome)}</p>
          </DashBox>
        ) : (
        <DashBox title="Co-Trainer" className="ht-cobox">
          <div className="ht-co-h"><Icon name="coachNote" size={20} /> Co-Trainer zur Pause</div>
          <ul className="ht-co">{co.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </DashBox>
        )}
      </div>
    </div>
  );
}

/** Eine Zeile „So kommt es an“: wer, was er gehört hat, Körpersprache (ohne Zahlen). */
function ReactRow({ r, pos, onPlayer }: { r: ReactionRow; pos: string; onPlayer: (id: string) => void }) {
  return (
    <div className="ht-prow ht-rrow" onDoubleClick={() => onPlayer(r.m.id)}>
      <span className={`ht-pos ${posGroupClass(pos)}`}>{pos}</span>
      <FaceThumb p={r.m.p} size={40} />
      <span className="ht-rn"><b>{r.m.p.firstName} {r.m.p.lastName}</b><span className="ht-heard">{r.heard}</span></span>
      <span className={`ht-dot ${r.tone}`} />
      <span className={`ht-rt ${r.tone}`}>{r.text}</span>
    </div>
  );
}

/** Feld mit den Karten des Entwurfs und drei klickbaren Bändern um die Mannschaftsteile. */
function TalkPitch({ sim, side, d, target, onTarget, unitOf, react }: {
  sim: MatchSim; side: Side; d: Draft; target: TalkTarget; onTarget: (t: TalkTarget) => void; unitOf: (m: MPlayer) => TalkUnit | null;
  /** Nach der Ansprache: Körpersprache je Spieler als Punkt an der Karte. */
  react: Map<string, ReactionRow> | null;
}) {
  const t = sim.team(side);
  const pitchRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const [stretch, setStretch] = useState(1);
  const [bands, setBands] = useState<Partial<Record<TalkUnit, { top: number; h: number }>>>({});
  const layoutKey = d.slots.map((s) => `${s.id}${s.y}${d.map[s.id]}`).join();
  useLayoutEffect(() => {
    const el = pitchRef.current;
    if (!el) return;
    const measure = () => { const w = el.clientWidth, hh = el.clientHeight; if (w > 50 && hh > 50) setStretch(Math.max(1, Math.min(1.6, (w / hh) / (72 / 109)))); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Bänder an den echten Kartenrändern ausrichten (Anzeige ist skaliert: k = sichtbare / eigene Höhe).
  useLayoutEffect(() => {
    const f = fieldRef.current;
    if (!f) return;
    const run = () => {
      const fr = f.getBoundingClientRect();
      const k = fr.height / (f.offsetHeight || 1);
      if (!fr.height) return;
      const R: Partial<Record<TalkUnit, { lo: number; hi: number }>> = {};
      f.querySelectorAll<HTMLElement>('.ht-slot').forEach((sl) => {
        const u = sl.dataset.unit as TalkUnit | undefined;
        if (!u) return;
        const els = [sl, ...sl.querySelectorAll<HTMLElement>('*')].map((e) => e.getBoundingClientRect());
        const lo = Math.min(...els.map((r) => r.top)) - fr.top, hi = Math.max(...els.map((r) => r.bottom)) - fr.top;
        const x = (R[u] ??= { lo: 1e9, hi: -1e9 });
        x.lo = Math.min(x.lo, lo); x.hi = Math.max(x.hi, hi);
      });
      const order = UNITS.filter((u) => R[u]);
      const b = order.map((u) => ({ u, lo: R[u]!.lo - 18 * k, hi: R[u]!.hi + 12 * k }));
      for (let i = 0; i < b.length - 1; i++) if (b[i].hi > b[i + 1].lo - 8 * k) { const m = (b[i].hi + b[i + 1].lo) / 2; b[i].hi = m - 4 * k; b[i + 1].lo = m + 4 * k; }
      const out: Partial<Record<TalkUnit, { top: number; h: number }>> = {};
      for (const x of b) out[x.u] = { top: Math.max(0, x.lo) / k, h: (x.hi - Math.max(0, x.lo)) / k };
      setBands(out);
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(f);
    return () => ro.disconnect();
  }, [layoutKey, stretch]);

  return (
    <div className="lu-board tm-sys-board ht-board">
      <div className="lu-pitch-area">
        <div className="lu-pitch wide" ref={pitchRef}>
          <div className="lu-field" ref={fieldRef}>
            <PitchSVG stretch={stretch} />
            {UNITS.map((u) => bands[u] && (
              <div key={u} className={`ht-band ${target.kind === 'unit' && target.u === u ? 'sel' : ''} ${d.unitTalks[u] ? 'set' : ''}`}
                style={{ top: bands[u]!.top, height: bands[u]!.h }} role="button" tabIndex={0} aria-label={`Ansprache an ${UNIT_LABEL[u]}`}
                onClick={() => onTarget({ kind: 'unit', u })}>
                <span className="ht-band-l"><Icon name={UNIT_ICON[u]} size={18} /> {UNIT_LABEL[u]}{d.unitTalks[u] && <em>{TALK_LABEL[d.unitTalks[u]!]}</em>}</span>
              </div>
            ))}
            {d.slots.map((s) => {
              const id = d.map[s.id];
              const m = id ? t.players.find((x) => x.id === id) : undefined;
              if (!m) return null;
              const st = draftStrength(sim, side, d, m.id);
              const u = unitOf(m);
              const said = d.talks[m.id];
              const on = target.kind === 'player' && target.id === m.id;
              return (
                <div key={s.id} data-unit={u ?? undefined} className={`lu-slot tm-sys-slot ht-slot ${s.position === 'TW' ? 'gk' : ''} ${on ? 'sel' : ''}`}
                  style={{ left: `${s.x}%`, top: `${s.y}%` }} onClick={() => onTarget({ kind: 'player', id: m.id })}>
                  <div className="lu-card">
                    <div className="lu-card-top">
                      <span className={`lu-card-pos ${posGroupClass(s.position)}`}>{s.position}</span>
                      {t.captainId === m.id && <CaptainMark />}
                      <span className="lu-card-suit" style={{ color: vColor(st) }}>{st}</span>
                    </div>
                    <FaceThumb p={m.p} size={40} className="lu-card-head" />
                    <div className="lu-card-name"><LeaderName p={m.p}>{m.p.lastName}</LeaderName></div>
                  </div>
                  {said && <span className="ht-bubble"><Icon name="talk" size={14} /> {TALK_LABEL[said]}</span>}
                  {react?.get(m.id) && <span className={`ht-cdot ${react.get(m.id)!.tone}`} title={react.get(m.id)!.text} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
