// =============================================================================
// GALA KRISTALLSTERN — Bühne der TV-Gala (1990–2006) und der Show (ab 2007).
// Szenen je Akt (galaSteps.ts), gezeichnet auf einer festen Fläche 1920 × 1080,
// die GalaShow.tsx in das Popup einpasst. Nebel und Umrisse nur bei der Show.
// CSS 28-gala.css (.gl-*).
// =============================================================================
import type { CSSProperties, ReactNode } from 'react';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import PosBadge from '../../components/PosBadge';
import { GB_TITLE_LABEL } from '../../engine/goldenBall';
import type { GBEntry, GBYear } from '../../game/goldenBallGame';
import type { Game } from '../../game/state';
import { TeamName } from '../../views/stats/competition/parts';
import { EmptyRow, finalistHint, fmtNote, GoldenBallTrophy, kpis, NatTag, NomineeCard, RankRow, StageFace, statLine } from './GalaParts';
import { type GalaEra, type GalaStep, juryPoints } from './galaSteps';
import Icon from '../../components/Icon';

interface P { g: Game; y: GBYear; step: GalaStep; era: GalaEra; mine?: string; season: string }

/** Nebelschwaden (fest verteilt, ziehen langsam). */
function Fog({ top, h, n = 9, seed = 1 }: { top: number; h: number; n?: number; seed?: number }) {
  let s = seed;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const b: ReactNode[] = [];
  for (let i = 0; i < n; i++) b.push(<b key={i} style={{ left: `${rnd() * 90}%`, top: `${rnd() * 60}%`, width: 500 + rnd() * 700, height: 120 + rnd() * 160, opacity: 0.55 + rnd() * 0.45 }} />);
  return <div className="gl-fog" style={{ top, height: h }} aria-hidden>{b}</div>;
}
const Cone = ({ x, o = 1 }: { x: number; o?: number }) => <div className="gl-cone" style={{ left: x, opacity: o }} aria-hidden />;

function Head({ k, t, s }: { k: string; t?: string; s?: string }) {
  return <div className="gl-head"><div className="gl-kicker">{k}</div>{t && <div className="gl-title">{t}</div>}{s && <div className="gl-sub">{s}</div>}</div>;
}

function Finalist({ g, e, x, top = 290, sil, reveal, place, hint, season }: { g: Game; e: GBEntry; x: number; top?: number; sil: boolean; reveal?: boolean; place?: number; hint?: string; season: string }) {
  return (
    <div className="gl-fin" style={{ left: x, top }}>
      <div className="gl-fin-img"><StageFace g={g} e={e} h={430} sil={sil} reveal={reveal} /></div>
      {place && <div className="gl-placetag">{place}</div>}
      <div className="gl-fin-name"><PlayerLink id={e.p}>{e.n}</PlayerLink></div>
      <div className="gl-fin-club"><NatTag nat={e.nat} /><TeamName g={g} id={e.c} season={season} size={22} /></div>
      {hint && <div className="gl-fin-hint">{hint}</div>}
    </div>
  );
}

export function GalaStage({ g, y, step, era, mine, season }: P) {
  const top = y.top;
  const [w1, w2, w3] = top;
  const show = era === 'show';
  const kick = `Kristallstern ${y.year} · Gala live aus ${y.venue}`;
  const n = top.length;

  switch (step.a) {
    case 'curtain':
      return (
        <div className="gl-scene gl-open" key="curtain">
          <Cone x={700} />
          <Head k={`Gala live aus ${y.venue} · ${y.year}`} t={y.title} s={`Der Kristallstern · ${y.rule}`} />
          <div className="gl-plinth" />
          <div className="gl-trophy-big gl-glint"><GoldenBallTrophy size={300} live /></div>
          {show && <Fog top={780} h={300} n={8} seed={3} />}
          <div className="gl-curtain l" /><div className="gl-curtain r" /><div className="gl-valance" />
        </div>
      );
    case 'nominees': {
      const alpha = [...top].sort((a, b) => surname(a).localeCompare(surname(b), 'de'));
      return (
        <div className="gl-scene" key="nominees">
          <Cone x={200} o={0.6} /><Cone x={1200} o={0.6} />
          <Head k={kick} t="Die Nominierten" s={`${n} Spieler, alphabetisch – noch weiß niemand die Reihenfolge`} />
          {alpha.map((e, i) => (
            <div key={e.p} className="gl-pop" style={{ '--d': `${0.15 * i}s` } as CSSProperties}>
              <NomineeCard g={g} e={e} season={season} mine={e.c === mine} style={{ left: 225 + (i % 5) * 300, top: 220 + Math.floor(i / 5) * 370 }} />
            </div>
          ))}
        </div>
      );
    }
    case 'count': {
      const k = step.k ?? 1;
      const newest = n - k + 1; // Platz, der gerade enthüllt wird
      const alpha = [...top].sort((a, b) => surname(a).localeCompare(surname(b), 'de'));
      return (
        <div className="gl-scene" key="count">
          <Cone x={1100} o={0.55} />
          <Head k={kick} t={`Die Plätze ${n} bis 4`} />
          <div className="gl-sheet gl-rank" style={{ left: 110, top: 200, width: 760 }}>
            <h4>Rangliste der Jury</h4>
            {top.map((e, i) => (i + 1 >= newest
              ? <RankRow key={e.p} g={g} e={e} rank={i + 1} season={season} mine={e.c === mine} drop={i + 1 === newest} />
              : <EmptyRow key={e.p} rank={i + 1} label={i < 3 ? 'FINALE' : '· · ·'} />))}
          </div>
          <div className="gl-still">Noch im Rennen</div>
          {alpha.map((e, i) => {
            const r = top.indexOf(e) + 1;
            const pos = { left: 930 + (i % 5) * 180, top: 250 + Math.floor(i / 5) * 290 };
            if (r > newest) return <div key={e.p} className="gl-slot" style={pos}>{r}</div>;
            if (r === newest) return (
              <div key={e.p}>
                <div className="gl-leave"><NomineeCard g={g} e={e} season={season} mine={e.c === mine} className="sm" style={pos} /></div>
                <div className="gl-slot-num" style={pos}>{r}</div>
              </div>
            );
            return <NomineeCard key={e.p} g={g} e={e} season={season} mine={e.c === mine} className="sm" style={pos} />;
          })}
        </div>
      );
    }
    case 'finalists':
    case 'third': {
      const third = step.a === 'third';
      return (
        <div className="gl-scene" key={step.a}>
          <Cone x={300} o={third ? 1.4 : 1} /><Cone x={700} o={third ? 0.5 : 1} /><Cone x={1100} o={third ? 0.5 : 1} />
          <Head k={kick} t={third ? 'Platz 3' : 'Die drei Finalisten'} s={third ? undefined : `Einer von ihnen ist ${y.title.replace(/ des Jahres$/, '')} des Jahres`} />
          {show && <Fog top={560} h={520} n={12} seed={5} />}
          <Finalist g={g} e={w3} x={360} sil={!third} reveal={third} place={third ? 3 : undefined} hint={third ? statLine(w3) : finalistHint(w3)} season={season} />
          <Finalist g={g} e={w1} x={760} sil hint={finalistHint(w1)} season={season} />
          <Finalist g={g} e={w2} x={1160} sil hint={finalistHint(w2)} season={season} />
          {show && <Fog top={third ? 760 : 700} h={third ? 360 : 420} n={third ? 8 : 10} seed={11} />}
        </div>
      );
    }
    case 'final': {
      const R = (l: string, a: string | number, b: string | number) => <div className="gl-drow"><b>{a}</b><span>{l}</span><b>{b}</b></div>;
      const keep = w1.pos === 'TW' || w2.pos === 'TW';
      return (
        <div className="gl-scene" key="final">
          <Cone x={430} o={1.3} /><Cone x={970} o={1.3} />
          <Head k={kick} t="Das Finale" s="Zwei Spieler – ein Kristallstern" />
          {show && <Fog top={820} h={260} n={7} seed={8} />}
          {[w1, w2].map((e, i) => (
            <div key={e.p} className="gl-duo" style={{ left: i ? 1030 : 490 }}>
              <div className="gl-duo-img"><StageFace g={g} e={e} h={400} /></div>
              <div className="gl-fin-name"><PlayerLink id={e.p}>{e.n}</PlayerLink></div>
              <div className="gl-fin-club"><NatTag nat={e.nat} /><TeamName g={g} id={e.c} season={season} size={22} /></div>
            </div>
          ))}
          <div className="gl-vs">gegen</div>
          <div className="gl-duel"><div className="gl-pop" style={{ '--d': '0.4s' } as CSSProperties}>
            {R('Spiele', w1.ap, w2.ap)}{R('Note', fmtNote(w1.g), fmtNote(w2.g))}
            {keep ? R('Zu null', w1.cs, w2.cs) : R('Tore', w1.gl, w2.gl)}
            {keep ? R('Stärke', w1.ov, w2.ov) : R('Vorlagen', w1.as, w2.as)}
            {R('Titel', w1.tt?.length ?? 0, w2.tt?.length ?? 0)}
          </div></div>
        </div>
      );
    }
    case 'envelope':
      return (
        <div className="gl-scene" key="envelope">
          <Cone x={700} o={1.4} />
          <Head k={kick} />
          <div className="gl-say">„Und der Kristallstern {y.year} geht an<span className="gl-dots"><span>.</span><span>.</span><span>.</span></span>“<small>Die Laudatorin öffnet den Umschlag der Jury</small></div>
          <div className="gl-env">
            <div className="gl-env-back" /><div className="gl-env-flap-open" />
            <div className="gl-env-card">
              <div className="gl-env-star"><Icon name="star" size={54} /></div>
              <div className="gl-env-k">Kristallstern {y.year}</div><hr />
              <div className="gl-env-w">{w1.n}</div><div className="gl-env-w2">{w1.cn}</div>
            </div>
            <div className="gl-env-front" /><div className="gl-env-flap" />
            <div className="gl-env-seal"><Icon name="star" size={44} /></div>
          </div>
          {show && <Fog top={820} h={260} n={7} seed={4} />}
        </div>
      );
    case 'winner':
      return (
        <div className="gl-scene" key="winner">
          <div className="gl-burst" />
          <Cone x={700} o={1.6} />
          {show && <Sparks />}
          <div className="gl-head"><div className="gl-kicker">{y.title} {y.year}</div></div>
          <div className="gl-win-face"><StageFace g={g} e={w1} h={560} /></div>
          <div className="gl-win-trophy gl-glint"><GoldenBallTrophy size={260} live /></div>
          <div className={`gl-win-name ${w1.c === mine ? 'mine' : ''}`}><PlayerLink id={w1.p}>{w1.n}</PlayerLink><span className="gl-ul" /></div>
          <div className="gl-win-meta">
            <NatTag nat={w1.nat} height={20} /><PosBadge pos={w1.pos} /><span>{w1.a} Jahre</span><span className="gl-sep">·</span>
            <TeamName g={g} id={w1.c} season={season} size={30} />
            {w1.c === mine && <span className="gl-honor own">Aus deinem Kader</span>}
          </div>
          <div className="gl-kp">
            <h5>Kalenderjahr {y.year}</h5>
            {kpis(w1).map((x) => <div key={x.k} className="gl-kp-r"><span>{x.k}</span><b>{x.v}</b></div>)}
            <div>{w1.tt?.map((t) => <span key={t} className="gl-honor">{GB_TITLE_LABEL[t]}</span>)}</div>
          </div>
          {show && <Fog top={860} h={220} n={7} seed={2} />}
        </div>
      );
    default: {
      const pod = (e: GBEntry | undefined, place: number, x: number, lift: number) => e && (
        <div className={`gl-pod ${e.c === mine ? 'mine' : ''} p${place}`} style={{ left: x, bottom: 300 + lift }}>
          <div className="gl-pod-ph"><StageFace g={g} e={e} h={182} /></div>
          <div className="gl-pod-pl">{place}</div>
          <div className="gl-pod-nm"><PlayerLink id={e.p}>{e.n}</PlayerLink></div>
          <div className="gl-pod-mt"><NatTag nat={e.nat} /><PosBadge pos={e.pos} /><span>{e.a} J.</span><TeamName g={g} id={e.c} season={season} size={18} short /></div>
          <div className="gl-pod-kps">{[...kpis(e).slice(0, 3), { k: 'Punkte', v: String(juryPoints(e)) }].map((x) => <div key={x.k}><b>{x.v}</b><span>{x.k}</span></div>)}</div>
          <div className="gl-pod-why">{e.why ?? statLine(e)}</div>
        </div>
      );
      return (
        <div className="gl-scene" key="end">
          <Cone x={330} o={0.9} />
          <Head k={kick} t={y.title} />
          <div className="gl-step" style={{ left: 110, height: 60 }}>2</div>
          <div className="gl-step" style={{ left: 430, height: 100 }}>1</div>
          <div className="gl-step" style={{ left: 750, height: 40 }}>3</div>
          {pod(w2, 2, 110, 60)}{pod(w1, 1, 430, 100)}{pod(w3, 3, 750, 40)}
          {n > 3 && (
            <div className="gl-sheet gl-rank gl-rest" style={{ left: 1120, top: 220, width: 690 }}>
              <h4>Plätze 4 bis {n}</h4>
              {top.slice(3).map((e, i) => <RankRow key={e.p} g={g} e={e} rank={i + 4} season={season} mine={e.c === mine} />)}
            </div>
          )}
        </div>
      );
    }
  }
}

function Sparks() {
  let s = 7;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const out: ReactNode[] = [];
  for (let i = 0; i < 26; i++) out.push(<i key={i} className="gl-spark" style={{ left: 560 + r() * 800, top: r() * 300, animationDelay: `-${(r() * 4).toFixed(2)}s`, animationDuration: `${3 + r() * 3}s` }} />);
  return <>{out}</>;
}

/** Nachname (letztes Wort) für die alphabetische Reihenfolge. */
export function surname(e: GBEntry): string {
  return e.n.split(' ').pop() ?? e.n;
}
