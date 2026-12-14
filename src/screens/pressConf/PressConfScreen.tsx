// =============================================================================
// PRESSEKONFERENZ — Bildschirm (Variante 1 „Bühne“, Wahl Pascal 5.12.2026)
// Großes Pressefoto des Jahrzehnts, oben die Paarung mit beiden Wappen, unten die
// Frage als Bauchbinde mit Reporter, darunter drei Antwortkarten (Ton + Text).
// Keine Zahlen zur Wirkung (Wunsch Pascal) – mutige Worte werden nach dem Spiel
// abgerechnet (game/pressConf/apply.ts). Bedienung: Klick oder Tasten 1–3,
// Leertaste/Enter weiter; Esc = Co-Trainer schicken. Mechanik: game/pressConf/.
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import Icon from '../../components/Icon';
import type { IconName } from '../../components/iconPaths';
import PlayerAvatar from '../../components/PlayerAvatar';
import { MEDIA_LABEL, TONE_LABEL } from '../../data/pressConf/media';
import { pressPhoto } from '../../data/pressPhotos';
import { clubPhoto } from '../../data/clubPhotos';
import { yearOf } from '../../engine/economy';
import { applyAnswer, finishConference, headlineOf, riskOf } from '../../game/pressConf/apply';
import type { PcTone, PressConference } from '../../game/pressConf/types';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { fmtDateFull } from '../../ui/format';

const TONE_ICON: Record<PcTone, IconName> = {
  ruhig: 'pcRuhig', kampf: 'pcKampf', witz: 'pcWitz', lob: 'pcLob', druck: 'pcDruck', weg: 'pcWeg',
  fans: 'pcFans', mahnung: 'pcMahnung', demut: 'pcDemut', stolz: 'pcStolz',
};
/** Wie lange die Reaktion im Raum stehen bleibt, bevor die nächste Frage kommt. */
const REACT_MS = 1400;

export function PressConfScreen({ g, c, onClose }: { g: Game; c: PressConference; onClose: () => void }) {
  const year = yearOf(c.date);
  const me = g.clubs[g.managedClubId];
  const opp = c.oppId ? g.clubs[c.oppId] : undefined;
  // Podium vor der Wand in den Farben des eigenen Vereins (data/clubPhotos.ts), sonst Pressefoto.
  const photo = useMemo(() => clubPhoto(year, me?.colors, 'press') ?? pressPhoto(year, ['pressekonferenz'], c.id, me?.colors), [year, c.id, me?.colors]);
  const [qi, setQi] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(() => c.questions.map(() => null));
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);
  const q = c.questions[qi];
  const picked = picks[qi];

  const choose = (ai: number) => {
    if (done || picked != null || !q.answers[ai]) return;
    applyAnswer(g, c, qi, q.answers[ai]);
    const next = picks.slice(); next[qi] = ai;
    setPicks(next);
    timer.current = window.setTimeout(() => {
      if (qi + 1 < c.questions.length) setQi(qi + 1);
      else { finishConference(g, c, next, false); setDone(true); }
    }, REACT_MS);
  };
  const skip = () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (!done) finishConference(g, c, picks, picks.every((p) => p == null));
    onClose();
  };
  // Nach der letzten Antwort: Leertaste/Enter/Klick schließt.
  const keyRef = useRef({ choose, skip, done, onClose });
  keyRef.current = { choose, skip, done, onClose };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keyRef.current;
      if (e.key === 'Escape') { e.preventDefault(); k.skip(); return; }
      if (k.done && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); k.onClose(); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= 3) { e.preventDefault(); k.choose(n - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (timer.current) window.clearTimeout(timer.current); };
  }, []);

  const head = done ? headlineOf(c, picks) : null;
  const bold = picks.some((p, i) => p != null && riskOf(c.questions[i].answers[p]) > 0);
  const reporter = { id: q.reporter.id, face: undefined, dateOfBirth: `${year - 48}-01-01`, age: 48 } as unknown as Player;
  const pair = !opp || c.homeId !== opp.id ? [me, opp] : [opp, me];

  return (
    <div className="pm-root pcf-root" role="dialog" aria-label="Pressekonferenz">
      <div className="pmw pcf">
        <header className="pmw-head">
          <span className="pmw-t">Pressekonferenz</span>
          <span className="pmw-c">{c.title} · {MEDIA_LABEL[c.media]}</span>
          <span className="pmw-d">{fmtDateFull(c.date)}</span>
          <button type="button" className="pmw-close" onClick={skip} aria-label="Schließen" title="Esc: Co-Trainer schicken"><Icon name="close" size={22} /></button>
        </header>

        <div className="pcf-stage" style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
          <div className="pcf-shade" />
          <div className="pcf-chips">
            <span className="pcf-chip pcf-pair">
              {pair[0] && <ClubCrest club={pair[0]} size={30} />}
              <span>{pair[0]?.name ?? ''}</span>
              <span className="pcf-dash">{c.score ?? '–'}</span>
              {pair[1] && <ClubCrest club={pair[1]} size={30} />}
              <span>{pair[1]?.name ?? ''}</span>
            </span>
            {c.label && <span className="pcf-chip">{c.label}</span>}
          </div>
          <div className="pcf-num">
            <div className="pcf-num-l">{done ? 'Fertig' : 'Frage'}</div>
            <div className="pcf-num-n">{done ? c.questions.length : qi + 1} / {c.questions.length}</div>
            <div className="pcf-prog">{c.questions.map((_, i) => <i key={i} className={picks[i] != null ? 'done' : i === qi && !done ? 'on' : ''} />)}</div>
          </div>
          {!done ? (
            <div className="pcf-q" key={qi}>
              <div className="pcf-face"><PlayerAvatar player={reporter} staff year={year} size={118} priority /></div>
              <div className="pcf-qt">
                <div className="pcf-who"><b>{q.reporter.name}</b> · {q.reporter.outlet}</div>
                <div className="pcf-text">„{q.text}“</div>
                <div className="pcf-react">{picked != null ? q.answers[picked].react : ''}</div>
              </div>
            </div>
          ) : (
            <div className="pcf-q pcf-end">
              <div className="pcf-qt">
                <div className="pcf-who">Schlagzeile morgen{head ? ` · ${head.outlet}` : ''}</div>
                <div className="pcf-text pcf-head">{head ? head.head : 'Keine großen Schlagzeilen'}</div>
                <div className="pcf-react">{bold ? 'Deine mutigen Worte werden nach dem Spiel abgerechnet.' : 'Ruhige Antworten, ruhige Presse.'}</div>
              </div>
            </div>
          )}
        </div>

        {!done ? (
          <div className="pcf-ans">
            {q.answers.map((a, i) => (
              <button key={`${qi}-${i}`} type="button" className={`pcf-card ${picked === i ? 'on' : ''} ${picked != null && picked !== i ? 'off' : ''}`}
                onClick={() => choose(i)} disabled={picked != null}>
                <span className="pcf-tone"><Icon name={TONE_ICON[a.tone]} size={22} />{TONE_LABEL[a.tone]}<i>{i + 1}</i></span>
                <span className="pcf-x">{a.text}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="pcf-ans pcf-sum">
            {c.questions.map((qq, i) => {
              const p = picks[i];
              const a = p != null ? qq.answers[p] : null;
              return (
                <div key={i} className="pcf-card pcf-said">
                  <span className="pcf-tone">{a && <Icon name={TONE_ICON[a.tone]} size={22} />}{a ? TONE_LABEL[a.tone] : 'Keine Antwort'}</span>
                  <span className="pcf-x">{a ? `„${a.text}“` : ''}</span>
                </div>
              );
            })}
          </div>
        )}

        <footer className="pcf-foot">
          {!done ? (
            <>
              <button type="button" className="b3 b3-l" onClick={skip}>Co-Trainer schicken</button>
              <span className="pcf-hint">Er antwortet zurückhaltend: keine Schlagzeile, keine Wirkung.</span>
              <span className="pcf-keys">Tasten 1 · 2 · 3</span>
            </>
          ) : (
            <>
              <span className="pcf-hint">Sichere Antworten bringen wenig, aber sicher. Mutige zahlen sich aus, wenn das Spiel danach gelingt.</span>
              <button type="button" className="b3 b3-l b3-primary pcf-go" onClick={onClose}>Weiter</button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
