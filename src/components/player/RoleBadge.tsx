// =============================================================================
// Rolle + Zufriedenheit als kleines Zeichen für Tabellen (Kader › Kader):
// Kurzname der Rolle und ein Kästchen in der Farbe der Zufriedenheit.
// Tooltip: Rolle, Zusage, Spielzeit gegen Erwartung, Zufriedenheit.
// =============================================================================
import { isRolePromise, ROLE_DEF, roleNeed, roleShare, satTone, satWord, shareRange } from '../../engine/squadRoles';
import type { Player } from '../../types';
import { t, tr } from '../../i18n';

export function RoleBadge({ p }: { p: Player }) {
  const r = p.role;
  if (!r) return <span className="muted">—</span>;
  const def = ROLE_DEF[r.r];
  const s = roleShare(r.c);
  const tone = satTone(r.sat);
  // Ganzer Satz über t(): die DOM-Übersetzung zerlegt ihn sonst an den Punkten und lässt „der“ stehen.
  const need = shareRange(roleNeed(r.r, Number(r.season.slice(0, 4)), p.naturalPosition === 'TW'));
  const tip = t('{0}{1} · erwartet etwa {2} der Minuten{3} · {4}{5}',
    tr(def.label), isRolePromise(r.src) ? tr(' (Zusage)') : r.src === 'set' ? tr(' (festgelegt)') : '', need,
    s.avail ? t(', bisher etwa {0}', shareRange(s.minShare)) : '', tr(satWord(r.sat)), r.out ? tr(' · will wechseln') : '');
  return (
    <span className={`rl-badge ${tone}`} title={tip} aria-label={tip} data-tx="role">
      <i aria-hidden="true" />{def.short}{isRolePromise(r.src) && <b aria-hidden="true">Z</b>}
    </span>
  );
}
