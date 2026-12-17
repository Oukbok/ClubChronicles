import { LinkedText } from '../../ui/LinkedText';
import { useState } from 'react';
import { InboxMessage } from '../../types';
import { Game } from '../../game/state';
import { chooseEventOption } from '../../game/eventsGame';
import { openContractScreen } from '../../screens/contract/contractOpen';
import Icon from '../../components/Icon';
import { eventResult } from './eventResult';
import { daysLeftText } from './dash/newsRows';

/** Hat die Nachricht eine offene Entscheidung oder ein Ergebnis, das EventChoices zeigt? */
export function hasEventChoices(msg: InboxMessage): boolean {
  return !!msg.resultText || (!!msg.choices?.length && !!msg.eventRef && !msg.eventRef.resolved);
}

/**
 * Entscheidungsknöpfe eines Zufallsereignisses (bzw. das Ergebnis danach).
 * `row`: Knöpfe nebeneinander (fester Entscheidungsbereich im Newscenter).
 */
export function EventChoices({ g, msg, onDone, row = false }: { g: Game; msg: InboxMessage; onDone?: () => void; row?: boolean }) {
  const [, tick] = useState(0);
  if (msg.resultText) {
    // Eine kurze farbige Zeile (Wunsch Pascal 12/2026), voller Text beim Darüberfahren.
    const r = eventResult(msg);
    return <div className={`ev-result ${r.tone}`} title={msg.resultText}><Icon name={r.tone === 'ok' ? 'check' : r.tone === 'no' ? 'close' : 'info'} size="1.15em" /><span><LinkedText g={g} text={r.text} /></span></div>;
  }
  if (!msg.choices?.length || !msg.eventRef || msg.eventRef.resolved) return null;
  return (
    <div className={`ev-choices ${row ? 'ev-row' : ''}`}>
      {row
        ? <div className="dsec ev-head"><span>Deine Entscheidung</span><span className="ev-due">{daysLeftText(msg.eventRef.deadline, g.calendar.currentDate)} · bis {msg.eventRef.deadline.split('-').reverse().join('.')}</span></div>
        : <div className="dsec">Deine Entscheidung (bis {msg.eventRef.deadline.split('-').reverse().join('.')})</div>}
      <div className="ev-list">
        {msg.choices.map((c) => (
          <button key={c.id} type="button" className="ev-choice" onClick={() => {
            // „renew:<Spieler>“ öffnet den Verhandlungstisch, ohne die Entscheidung abzuschließen (game/youthFollowUp.ts).
            if (c.id.startsWith('renew:')) { openContractScreen({ kind: 'renew', pid: c.id.slice(6) }); return; }
            chooseEventOption(g, msg, c.id); tick((t) => t + 1); onDone?.();
          }}>
            <span className="ev-choice-l">{c.label}</span>
            {c.hint && <span className="ev-choice-h">{c.hint}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
