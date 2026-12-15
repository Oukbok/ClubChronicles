// Trikotvorstellung zum Saisonstart (Wunsch Pascal 14.12.2026): die neuen Trikots des Ausrüsters werden
// einzeln enthüllt, darunter ein Balken, wie sie bei den Fans ankommen, und ein kurzes Urteil.
// Teil der Fensterkette (shell/usePopupQueue.ts `kitOn`), Daten aus game/kitLaunch.ts.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import KitImage, { crestSrcOf } from '../../../components/kit/KitImage';
import { KitOutfit } from '../../../components/kit/KitOutfit';
import { kitBuild } from '../../../data/kitEra';
import { SLOT_LABEL, wishLine, type KitLaunchRecord } from '../../../game/kitLaunch';
import type { Game } from '../../../game/state';
import { modalHost } from '../../../ui/modalHost';

const verdict = (s: number) => (s >= 80 ? 'Begeistert' : s >= 65 ? 'Gut angekommen' : s >= 45 ? 'Gemischt' : 'Durchgefallen');

export function KitLaunchModal({ g, rec, onClose }: { g: Game; rec: KitLaunchRecord; onClose: () => void }) {
  const club = g.clubs[rec.clubId];
  const [shown, setShown] = useState<boolean[]>(rec.kits.map(() => false));
  const all = shown.every(Boolean);
  const next = shown.findIndex((v) => !v);
  const reveal = (i: number) => setShown((s) => s.map((v, j) => (j === i ? true : v)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Enter') return;
      e.stopPropagation();
      if (all) onClose(); else reveal(next);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [all, next, onClose]);
  const crest = club ? crestSrcOf(club) : null;
  return createPortal(
    <div className="modal-overlay kl-overlay">
      <div className="modal modal-xl kl-modal" role="dialog" aria-label={`Neue Trikots ${rec.season}`}>
        <div className="mx-head kl-head">
          <div><div className="mx-sub">Vorgestellt von <span translate="no">{rec.maker}</span></div><h2>Neue Trikots {rec.season}</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className={`mx-body kl-body kl-n${rec.kits.length}${rec.kits.some((k) => k.wish) ? ' kl-w' : ''}`}>
          {rec.kits.map((k, i) => (
            <section key={k.slot} className={`kl-card ${shown[i] ? 'on' : ''}`}>
              <h3>{SLOT_LABEL[k.slot]}</h3>
              <div className="kl-stage">
                <div className="kl-set">
                  {club ? (() => {
                    const b = { ...kitBuild(club, k.slot, rec.year), kit: k.kit } as ReturnType<typeof kitBuild>;
                    return <KitOutfit b={b} size={215}>{(ss) => <KitImage kit={k.kit} crest={crest} size={ss} />}</KitOutfit>;
                  })() : <KitImage kit={k.kit} crest={crest} size={300} />}
                </div>
                <button className="kl-cover" onClick={() => reveal(i)} disabled={shown[i]} aria-label={`${SLOT_LABEL[k.slot]} enthüllen`}>
                  <span>Enthüllen</span>
                </button>
              </div>
              <div className="kl-fans">
                <div className="kl-fans-top"><span>Bei den Fans</span><b>{shown[i] ? `${k.score} %` : ''}</b></div>
                <div className="kl-bar"><i style={{ width: shown[i] ? `${k.score}%` : '0%' }} /></div>
                <div className="kl-verdict">{shown[i] ? verdict(k.score) : ''}</div>
                <p className="kl-text">{shown[i] ? k.text : ''}</p>
                {k.wish && (
                  <div className={`kl-wish kl-wish-${k.wish.level}`}>
                    {shown[i] && <><div className="kl-wish-head"><span>Wunsch der Fans</span><b>{k.wish.title}</b></div><p>{k.wish.text}</p></>}
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
        <div className="mx-foot kl-foot">
          <span className={`kl-sum${all ? '' : ' kl-sum-wait'}`}>
            {/* Platz immer belegt, damit sich nach dem letzten Enthüllen nichts verschiebt */}
            <b>Fanstimmung {rec.mood > 0 ? `+${rec.mood}` : rec.mood < 0 ? `−${-rec.mood}` : '±0'}</b>
            <i>{rec.wish ? wishLine(rec.wish.id, rec.wish.level) : 'Alle Trikots findest du unter Verein › Trikots.'}</i>
          </span>
          {all
            ? <button className="b3 b3-primary" onClick={onClose}>Weiter</button>
            : <button className="b3 b3-primary" onClick={() => setShown(rec.kits.map(() => true))}>Alle enthüllen</button>}
        </div>
      </div>
    </div>,
    modalHost(),
  );
}
