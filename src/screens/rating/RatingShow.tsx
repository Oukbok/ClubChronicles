// =============================================================================
// AUF- UND ABWERTUNGSRUNDE – Mockup 10 „Stempel“ (Wahl Pascal 8.12.2026).
// Die Runde zeigt NUR Ereignisse: das Training wirkt jede Woche direkt auf die Werte
// (engine/attrTraining.ts), hier erscheinen die Ereignisse der Runde (engine/ratingEvents.ts).
// Links der aktuelle Spieler mit je einer Stempelkarte „Aufwertung“/„Abwertung“ pro Ereignis
// (Chance, Begründung, Werte alt → neu), rechts der Kader mit Ereignisnamen, unten die
// Tempo-Kacheln wie im Textmodus (Pause/Normal/Schnell/Rasant), „einzeln bestätigen“,
// „Zum Ende“ und WEITER. Werte sind bereits angewandt – die Show enthüllt sie nur.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import Icon from '../../components/Icon';
import PlayerAvatar from '../../components/PlayerAvatar';
import PosBadge from '../../components/PosBadge';
import type { RatingResult } from '../../engine/development';
import type { RatingEvent } from '../../engine/ratingEvents';
import type { AppSettings } from '../../engine/save';
import type { Game } from '../../game/state';
import { type Player, type Position } from '../../types';
import { fmtDateFull } from '../../ui/format';
import { SpeedButtons } from '../match/board/OptionsBox';
import type { TextSpeed } from '../match/useTicker';
import { attrLabel } from '../../data/attrNames';

import { decSep } from '../../i18n';
const sgn = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0');
const cls = (d: number) => (d > 0 ? 'up' : d < 0 ? 'down' : 'flat');
/** Sekunden je Spieler nach Tempo. */
const SECS: Record<TextSpeed, number> = { langsam: 9, normal: 6, schnell: 3.5, rasant: 1.8 };

interface Row { r: RatingResult; p: Player | undefined; events: RatingEvent[]; last: string }

function Trend({ d }: { d: number }) {
  return (
    <svg className={`rs-trend ${cls(d)}`} viewBox="0 0 16 16" width={13} height={13} aria-hidden="true">
      {d > 0 ? <path d="M8 2 L15 13 H1 Z" fill="currentColor" />
        : d < 0 ? <path d="M8 14 L15 3 H1 Z" fill="currentColor" />
        : <rect x="2" y="7" width="12" height="2.4" rx="1" fill="currentColor" />}
    </svg>
  );
}

function Stamp({ e, i }: { e: RatingEvent; i: number }) {
  return (
    <div className={`rs-card ${e.good ? 'good' : 'bad'}`} style={{ animationDelay: `${i * 0.25}s` }}>
      <div className="rs-stamp" style={{ transform: `rotate(${e.good ? -5 : 4}deg)` }}>{e.good ? 'Aufwertung' : 'Abwertung'}</div>
      <span className="rs-chance">Chance {Math.round(e.chance)} %</span>
      <div className="rs-ev">{e.name}</div>
      <div className="rs-why">{e.why}</div>
      <div className="rs-fx">
        {e.fx.map(([k, o, d]) => (
          <div key={k} className="rs-fx-row">
            <span className="rs-fx-n">{attrLabel(k)}</span>
            <span className="rs-fx-v">{o} <i>→</i> <b>{o + d}</b></span>
            <span className={`rs-fx-d ${cls(d)}`}>{sgn(d)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stage({ row, g }: { row: Row; g: Game }) {
  const p = row.p;
  const club = p ? g.clubs[p.clubId] : undefined;
  const s = p?.seasonStats;
  const avg = s && s.ratedMatches ? (s.ratingSum / s.ratedMatches).toFixed(1).replace('.', decSep()) : null;
  const facts = [
    `${row.r.age} Jahre`, p ? `Nr. ${p.shirtNumber}` : '',
    s ? `${s.appearances} Einsätze` : '', s ? `${s.minutesPlayed.toLocaleString('de-DE')} Minuten` : '',
    s ? `${s.goals} Tore` : '', s ? `${s.assists} Vorlagen` : '', avg ? `Notenschnitt ${avg}` : '',
  ].filter(Boolean).join(' · ');
  const all = row.events.flatMap((e) => e.fx);
  const ups = all.filter(([, , d]) => d > 0), downs = all.filter(([, , d]) => d < 0);
  const list = (xs: typeof all) => xs.map(([k, , d]) => `${attrLabel(k)} ${sgn(d)}`).join(' · ');
  const d = row.r.newOverall - row.r.oldOverall;
  return (
    <div className="rs-stage" key={row.r.playerId}>
      <div className="rs-who">
        <span className="rs-face">{p && <PlayerAvatar player={p} club={club} size={88} priority />}</span>
        <div className="rs-who-t">
          <div className="rs-name"><PosBadge pos={row.r.position as Position} /><span>{row.r.playerName}</span></div>
          <div className="rs-facts">{facts}</div>
        </div>
        <div className="rs-score">
          <span className="rs-score-l">Stärke</span>
          <span className="rs-old">{row.r.oldOverall}</span>
          <span className="rs-arr">→</span>
          <span className={`rs-new ${cls(d)}`}>{row.r.newOverall}</span>
        </div>
      </div>
      <div className="rs-cards">{[...row.events].sort((a, b) => Number(b.good) - Number(a.good)).map((e, i) => <Stamp key={e.key + i} e={e} i={i} />)}</div>
      <div className="rs-sum">
        {ups.length > 0 && <span>Steigt: <b className="up">{list(ups)}</b></span>}
        {downs.length > 0 && <span>Sinkt: <b className="down">{list(downs)}</b></span>}
        {!ups.length && !downs.length && <span>Die Ereignisse ändern hier keinen Wert (Deckel erreicht).</span>}
      </div>
    </div>
  );
}

export function RatingShow({ g, results, anlass, settings, onSettings, onClose }: {
  g: Game; results: RatingResult[]; anlass: string; settings: AppSettings;
  onSettings: (s: AppSettings) => void; onClose: () => void;
}) {
  const rows: Row[] = useMemo(() => results
    .map((r) => ({ r, p: g.players[r.playerId], events: r.events ?? [], last: r.playerName.split(' ').slice(-1)[0] }))
    .sort((a, b) => a.last.localeCompare(b.last, 'de')), [g, results]);
  const evRows = useMemo(() => rows.filter((x) => x.events.length), [rows]);
  const quiet = useMemo(() => rows.filter((x) => !x.events.length), [rows]);
  const initSpeed = (settings.ratingSpeed === 'langsam' ? 'normal' : settings.ratingSpeed) as TextSpeed | undefined;
  const [speed, setSpeed] = useState<TextSpeed>(initSpeed ?? 'normal');
  const [paused, setPaused] = useState(false);
  const [manual, setManual] = useState(!!settings.ratingStepwise);
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(SECS[speed]);
  const n = evRows.length;
  const done = step >= n;
  const [picked, setPicked] = useState(0);
  const shownIdx = done ? picked : step;
  const row = evRows[Math.min(shownIdx, n - 1)];
  const date = g.calendar.currentDate;
  const club = g.clubs[g.managedClubId];

  // Taktgeber: je Spieler SECS[speed] Sekunden, danach der nächste (außer Pause/einzeln bestätigen).
  useEffect(() => { setLeft(SECS[speed]); }, [step, speed]);
  useEffect(() => {
    if (done || paused || manual) return;
    const id = setInterval(() => setLeft((v) => {
      if (v <= 0.25) { setStep((s) => s + 1); return SECS[speed]; }
      return v - 0.25;
    }), 250);
    return () => clearInterval(id);
  }, [done, paused, manual, speed, step]);

  const saveSpeed = (s: TextSpeed) => {
    setSpeed(s); setPaused(false);
    onSettings({ ...settings, ratingSpeed: s === 'rasant' ? 'schnell' : s, ratingStepwise: manual });
  };
  const next = () => { if (done) onClose(); else { setPaused(false); setStep(step + 1); } };
  const toEnd = () => { setPicked(0); setStep(n); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.cmx-overlay, .pp-overlay')) return;
      if (e.code === 'Space') { e.preventDefault(); if (!done) setPaused((v) => !v); }
      else if (e.key === 'Enter') { e.preventDefault(); next(); }
      else if (e.key === 'Escape') { e.preventDefault(); if (done) onClose(); else toEnd(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const status = !n ? 'Keine Ereignisse in dieser Runde'
    : done ? `${n} ${n === 1 ? 'Ereignis-Spieler' : 'Ereignis-Spieler'} · Zeile anklicken zum Ansehen`
    : `Ereignis ${step + 1} von ${n}${manual ? ' · wartet auf Weiter' : paused ? ' · angehalten' : ` · nächstes in ${Math.ceil(left)} s`}`;

  return (
    <div className={`rv-overlay ${paused ? 'paused' : ''}`} role="dialog" aria-label={`Bewertungsrunde ${anlass}`}>
      <div className="rv rs">
        <header className="rv-head">
          {club && <ClubCrest club={club} size={40} />}
          <div className="rv-titles">
            <h2 className="rv-title">Auf- und Abwertungsrunde</h2>
            <div className="rv-subtitle">{club?.name} · {anlass} · {fmtDateFull(date)} · nur Ereignisse, das Training wirkt jede Woche</div>
          </div>
          <button className="rs-x" onClick={onClose} aria-label="Schließen" title="Esc"><Icon name="close" size={22} /></button>
        </header>

        <div className="rs-body">
          <section className="rs-main">
            {row ? <Stage row={row} g={g} /> : (
              <div className="rs-empty">
                <div className="rs-ev">Keine Ereignisse</div>
                <div className="rs-why">In dieser Runde ist im Kader nichts Besonderes passiert. Die Werte haben sich über das wöchentliche Training verändert, das siehst du im Spielerprofil unter „Entwicklung“.</div>
              </div>
            )}
          </section>
          <aside className="rs-side">
            <div className="rs-side-h">Kader<span>{n ? `${Math.min(step + 1, n)} von ${n}` : '–'}</span></div>
            <div className="rs-list">
              {evRows.map((x, i) => {
                const d = x.r.newOverall - x.r.oldOverall;
                const seen = done || i < step;
                const cur = i === shownIdx;
                return (
                  <button key={x.r.playerId} type="button" className={`rs-li ${cur ? 'cur' : ''} ${!seen && !cur ? 'open' : ''}`}
                    onClick={() => { if (done) setPicked(i); }}>
                    <span className="rs-li-st">{cur && !done ? <Icon name="navNext" size={14} /> : seen ? <Trend d={d} /> : '·'}</span>
                    <span className="rs-li-f">{x.p && <PlayerAvatar player={x.p} club={club} size={30} />}</span>
                    <PosBadge pos={x.r.position as Position} />
                    <span className="rs-li-n"><b>{x.last}</b><span>{seen || cur ? x.events.map((e) => e.name).join(' · ') : ' '}</span></span>
                    <span className="rs-li-o">{x.r.oldOverall}</span>
                    <span className={`rs-li-v ${cls(d)}`}>{seen || cur ? x.r.newOverall : '·'}</span>
                    <span className={`rs-li-d ${cls(d)}`}>{(seen || cur) && d ? sgn(d) : ''}</span>
                  </button>
                );
              })}
              {quiet.length > 0 && <div className="rs-quiet">Ohne Ereignis: {quiet.map((x) => x.last).join(', ')}</div>}
            </div>
          </aside>
        </div>

        <footer className="rs-foot">
          <div className="rs-spd">
            <SpeedButtons speed={speed} paused={paused} onSpeed={saveSpeed} onPause={() => setPaused((v) => !v)} />
          </div>
          <button type="button" className={`chk ${manual ? 'on' : ''}`} aria-pressed={manual}
            onClick={() => { setManual(!manual); onSettings({ ...settings, ratingStepwise: !manual }); }}>Jeden Spieler einzeln bestätigen</button>
          <span className="rv-foot-sp" />
          <span className="rs-status">{status}</span>
          {!done && <button className="b3 b3-l" onClick={toEnd} title="Esc"><Icon name="skip" size={18} /> Zum Ende</button>}
          <button className="b3 b3-l b3-primary rv-ok" onClick={next} title="Enter">{done ? 'Fertig' : 'Weiter'}</button>
        </footer>
      </div>
    </div>
  );
}
