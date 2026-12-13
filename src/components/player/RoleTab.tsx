// =============================================================================
// Reiter „Rolle“ im Spielerprofil (Wunsch Pascal: „Zeige die Zufriedenheit im
// Spielerprofil“): vereinbarte Rolle mit Herkunft und Erwartung, Lage im Kader
// (Konkurrenz), Zufriedenheit mit Gründen, Spielzeit gegen Erwartung, Verlauf
// je Woche und je Saison. Fremde Spieler: was er bei dir fordern würde.
// Daten: game/squadRolesGame.ts, Rechnung engine/squadRoles.ts.
// =============================================================================
import { useClubProfile } from '../club/ClubLink';
import {
  ROLE_DEF, ROLE_MIN_GAMES, roleNeed, ROLE_ORDER, ROLE_TOLERANCE, roleLabel, satTone, satWord, shareRange, squadSpot,
} from '../../engine/squadRoles';
import { baseRoleOf, roleDemandFor, roleSatOf, roleYear, startersOf } from '../../game/squadRolesGame';
import { scoutKnowledge } from '../../game/transferTalks';
import { KNOW } from '../../game/knowledge';
import type { Player } from '../../types';
import { InfoTip } from '../../ui/InfoTip';
import Icon from '../Icon';
import { Line, Section } from './shared';
import { KV, Sec, TabFirst, TabStage } from './TabStage';
import { openPlayerTalk } from '../../views/squad/talk/talkOpen';
import { smoothPath, type Pt } from '../../ui/smoothPath';

// Keine festen Zahlen, nur Bereiche (Wunsch Pascal 12/2026): Anteile als Spanne um den Wert,
// Zufriedenheit und Gründe in Worten.
const pct = shareRange;
const pctN = (n: number) => pct(n / 100);
const effect = (v: number) => (v >= 10 ? 'stark positiv' : v > 0 ? 'positiv' : v <= -10 ? 'stark negativ' : v < 0 ? 'negativ' : 'neutral');
const dmy = (d: string) => d.split('-').reverse().join('.');
const SRC: Record<string, string> = { neg: 'Zusage aus der Vertragsverhandlung', talk: 'Zusage im Spielergespräch', set: 'Im Spielergespräch festgelegt – keine Zusage', auto: 'Vom Trainer zugeteilt – keine Zusage' };
const RESULT = ['entschuldigt', 'erfüllt', 'Zusage verfehlt', 'verfehlt'];
const SRC_SHORT: Record<string, string> = { neg: 'Zusage im Vertrag', talk: 'Zusage im Gespräch', set: 'im Gespräch festgelegt', auto: 'vom Trainer zugeteilt' };

export default function RoleTab({ p }: { p: Player }) {
  const g = useClubProfile()?.game;
  if (!g) return <div className="pp-grid"><Section title="Kaderstatus" icon={<Icon name="squad" size={15} />}><div className="dnote">Nur im laufenden Spiel verfügbar.</div></Section></div>;
  const own = g.clubs[g.managedClubId];
  const mine = p.clubId === own.id && !p.isYouth;
  if (!mine) return <ForeignRole p={p} />;
  const r = p.role;
  if (!r) return <div className="pp-grid"><Section title="Kaderstatus" icon={<Icon name="squad" size={15} />}><div className="dnote">Der Kaderstatus wird mit dem nächsten Spieltag festgelegt.</div></Section></div>;
  const def = ROLE_DEF[r.r];
  const sat = roleSatOf(g, p, own)!;
  const s = sat.share;
  const squad = own.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && !x.isYouth);
  const spot = squadSpot(p, squad, startersOf(own));
  const year = roleYear(g);
  const need = roleNeed(r.r, year, p.naturalPosition === 'TW');
  const base = baseRoleOf(g, p, own);
  const tone = satTone(r.sat);
  const ok = s.minShare >= need * ROLE_TOLERANCE;
  const toneColor = tone === 'good' ? 'var(--green)' : tone === 'ok' ? 'var(--yellow)' : tone === 'warn' ? 'var(--orange)' : 'var(--red)';
  const top = sat.why.filter((f) => f.value !== 0).sort((x, y) => Math.abs(y.value) - Math.abs(x.value))[0];
  const startNeed = def.starts;
  const band = (lo: number, hi: number, v: number) => (
    <div className="ptb-band"><i style={{ left: `${lo * 100}%`, width: `${Math.max(1, (hi - lo) * 100)}%` }} /><em style={{ left: `${Math.min(100, v * 100)}%` }} /></div>
  );
  const appShare = s.games ? s.apps / s.games : 0;
  const stage = (
    <TabStage p={p} motif="trainer" pos="center 30%" cap={`Kaderstatus · ${SRC_SHORT[r.src]} · seit ${dmy(r.on)}`} title={def.label}
      figs={[
        { l: 'Minuten', v: s.avail ? `${pct(s.minShare)}` : '–', s: `erwartet etwa ${pct(need)}` },
        { l: 'Startelf', v: s.avail ? `${pct(s.startShare)}` : '–', s: `erwartet etwa ${pct(startNeed)}` },
        { l: 'Zufriedenheit', v: satWord(r.sat), s: sat.value > r.sat + 3 ? 'steigend' : sat.value < r.sat - 3 ? 'fallend' : 'gleichbleibend' },
      ]} />
  );
  return (
    <TabFirst stage={stage} cols="260px minmax(0,1fr)" more={<>
      <Section title="Gründe der Zufriedenheit" right={satWord(r.sat)}>
        <ul className="rl-why">
          {sat.why.slice(0, 6).map((f) => <li key={f.label}><span>{f.label}</span><b className={f.value > 0 ? 'up' : f.value < 0 ? 'down' : ''}>{effect(f.value)}</b></li>)}
        </ul>
        {r.out === g.season && <div className="wish-block mt8">Will wegen seines Kaderstatus wechseln – Gespräch suchen oder mehr Einsätze geben.</div>}
      </Section>
      <Section title="Frühere Saisons">
        {r.h?.length ? (
          <table className="ptb-tab">
            <thead><tr><th>Saison</th><th>Kaderstatus</th><th className="r">Minuten</th><th className="r">Startelf</th><th>Zufriedenheit</th><th>Bilanz</th></tr></thead>
            <tbody>{[...r.h].reverse().map((h) => (
              <tr key={h[0]}><td>{h[0]}/{String((h[0] + 1) % 100).padStart(2, '0')}</td><td>{ROLE_DEF[ROLE_ORDER[h[1]]].label}</td><td className="r">{pctN(h[2])}</td><td className="r">{pctN(h[3])}</td><td>{satWord(h[4])}</td>
                <td className={h[5] === 1 ? 'ptb-pos' : h[5] >= 2 ? 'ptb-neg' : 'ptb-dim'}>{RESULT[h[5]]}</td></tr>
            ))}</tbody>
          </table>
        ) : <div className="dnote">Noch keine abgeschlossene Saison mit dieser Messung.</div>}
      </Section>
    </>}>
      <div className="ptb-card">
        <span style={{ fontSize: 12.5 }}>{def.desc}</span>
        <KV rows={[
          [<>Zusage<InfoTip k="rollenZusage" /></>, r.src === 'neg' || r.src === 'talk' ? 'ja' : 'keine'],
          ['Lage im Kader', <span key="l" style={base === r.r ? undefined : { color: 'var(--neg)' }}>{roleLabel(base)}</span>],
          ['Konkurrenz', spot.better.length ? `${spot.better.length} stärker` : 'niemand stärker'],
          ['Grund', top ? <span key="g" className={top.value > 0 ? 'ptb-pos' : 'ptb-neg'}>{top.label}</span> : '—'],
        ]} />
        <button type="button" className="ptb-btn" style={{ alignSelf: 'flex-start', marginTop: 'auto' }} onClick={() => openPlayerTalk(p.id)}>Im Spielergespräch ändern</button>
      </div>
      <div className="ptb-col">
        <Sec t={<>Erwartung und Wirklichkeit<InfoTip k="rollen" /></>} r="grau = erwartet · Strich = tatsächlich" />
        <div className="ptb-expect">
          <span className="ptb-dim">Minuten</span>{band(need * ROLE_TOLERANCE, need, s.minShare)}<b style={s.avail >= ROLE_MIN_GAMES ? { color: ok ? 'var(--pos)' : 'var(--neg)' } : undefined}>{s.avail ? `etwa ${pct(s.minShare)}` : 'noch keine Spiele'}</b>
          <span className="ptb-dim">Startelf</span>{band(startNeed * ROLE_TOLERANCE, startNeed, s.startShare)}<b>{s.avail ? `etwa ${pct(s.startShare)}` : '—'}</b>
          <span className="ptb-dim">Einsätze</span>{band(need * ROLE_TOLERANCE, Math.min(1, need * 1.1), appShare)}<b>{s.games ? (s.apps >= s.games * 0.9 ? 'fast immer' : s.apps >= s.games * 0.6 ? 'meistens' : s.apps >= s.games * 0.3 ? 'gelegentlich' : s.apps > 0 ? 'selten' : 'noch keine') : '—'}</b>
        </div>
        <Sec t="Zufriedenheit je Woche" r={`letzte ${Math.max(1, (r.w ?? []).length)} Wochen`} />
        <Spark values={r.w ?? []} />
      </div>
    </TabFirst>
  );
}

function Spark({ values }: { values: number[] }) {
  const w = 1000, h = 100;
  if (values.length < 2) return <div className="rl-spark-empty">Der Verlauf füllt sich ab dem nächsten Montag.</div>;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - (v / 100) * h] as Pt);
  return (
    <div className="ptb-chart" style={{ flex: 1, minHeight: 40 }}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Verlauf der Zufriedenheit">
        <line x1="0" x2={w} y1={h - 0.6 * h} y2={h - 0.6 * h} className="grid" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={smoothPath(pts)} className="ln" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="ptb-dim" style={{ position: 'absolute', right: 0, top: 'calc(40% - 16px)', fontSize: 10.5 }}>zufrieden</span>
    </div>
  );
}

/** Fremder Spieler: Was er bei dir als Rolle fordern würde. */
function ForeignRole({ p }: { p: Player }) {
  const g = useClubProfile()!.game!;
  const own = g.clubs[g.managedClubId];
  const k = scoutKnowledge(g, p);
  const known = k >= KNOW.wishes;
  const d = roleDemandFor(g, p, own);
  const stage = (
    <TabStage p={p} motif="trainer" pos="center 30%" cap={`Kaderstatus bei ${own.name} · ${known ? 'Einschätzung des Stabs' : 'kaum bekannt'}`} title={roleLabel(d.base)}
      figs={[{ l: 'Würde fordern', v: known ? roleLabel(d.want) : '?' }, { l: 'Nimmt hin', v: known ? roleLabel(d.min) : '?' }]} small />
  );
  return (
    <TabFirst stage={stage} cols="1fr" auto>
    <div className="pp-grid pp-grid-role">
      <Section title={<>Kaderstatus bei {own.shortName ?? own.name}<InfoTip k="rolleVerhandlung" /></>} icon={<Icon name="squad" size={15} />} right={known ? 'Einschätzung des Stabs' : 'kaum bekannt'}>
        <div className="pp-list">
          <Line label="Lage in deinem Kader" value={roleLabel(d.base)} strong />
          <Line label="Er würde fordern" value={known ? roleLabel(d.want) : 'unbekannt'} />
          <Line label="Nimmt mindestens hin" value={known ? roleLabel(d.min) : 'unbekannt'} />
        </div>
        <div className="dnote mt8">Der Kaderstatus ist Teil der Vertragsverhandlung: Ein höherer Status spart Gehalt, ein niedrigerer kostet Aufschlag.</div>
      </Section>
      <Section title="Warum" icon={<Icon name="watchlist" size={15} />}>
        {known ? <ul className="pp-bullets">{d.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
          : <div className="dnote">Seine Vorstellungen kennt dein Stab noch nicht – Scouting oder ein Gespräch schaffen Klarheit.</div>}
      </Section>
    </div>
    </TabFirst>
  );
}
