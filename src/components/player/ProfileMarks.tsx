// =============================================================================
// Zustands-Symbole hinter dem Namen im Spielerprofil (Wunsch Pascal: „Symbole hinter dem
// Namen, z. B. Teambonus oder spielt noch in der Jugend“). Reihenfolge: Führungsspieler
// (LeaderMark), Kapitän, Jugend/Profitraining, Nationalspieler, Verletzung, Sperre,
// Transferliste, Leihe, Leihliste, auslaufender Vertrag. Jedes Symbol zeigt beim
// Zeigen/Fokus/Tippen sofort eine Erklärung (useFloatTip). Ersetzt die früheren Etiketten
// „Jugend“/„Transferliste“/„Leihe“/„Leihliste“ in der Vereinszeile. CSS `.pmk*` in 28-profile2.css.
// =============================================================================
import { t, tr } from '../../i18n';
import type { ReactNode } from 'react';
import type { Club, Player } from '../../types';
import { YOUTH_AGE_CLASS_LABEL, youthAgeClass } from '../../types';
import type { Game } from '../../game/state';
import Icon, { type IconName } from '../Icon';
import { useFloatTip } from '../status/StatusTip';
import SuspensionCard from '../status/SuspensionCard';
import { LeaderMark } from './LeaderMark';
import { fmtDay } from '../../ui/format';
import { clubMgmt } from '../../game/clubMgmt';
import { worldClubInfo } from '../../game/worldPool';

type Tone = 'neutral' | 'neg' | 'warn';
interface MarkSpec { key: string; icon: IconName; tone: Tone; title: string; text: string }

/** Tage zwischen zwei ISO-Daten (UTC). */
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000);

/** Alle zutreffenden Zustände eines Spielers (ohne Führungsspieler – eigenes Zeichen). */
export function profileMarks(p: Player, club: Club | undefined, g: Game | undefined): MarkSpec[] {
  const out: MarkSpec[] = [];
  const today = g?.calendar?.currentDate;

  if (club?.tactics?.captainId === p.id) out.push({ key: 'cap', icon: 'captain', tone: 'neutral', title: 'Kapitän', text: `Trägt die Kapitänsbinde bei ${club.name}.` });

  if (p.isYouth) {
    const cls = youthAgeClass(p.youthCall?.age0 ?? p.age);
    const team = cls ? YOUTH_AGE_CLASS_LABEL[cls] : 'Jugend';
    if (p.youthCall) {
      out.push({ key: 'youth', icon: 'youth', tone: 'neutral', title: 'Jugendspieler bei den Profis',
        text: `Gehört zur ${team}, ist zurzeit zu den Profis abgestellt (bis ${fmtDay(p.youthCall.until)}) und spielt dort mit.` });
    } else {
      out.push({ key: 'youth', icon: 'youth', tone: 'neutral', title: 'Jugendspieler', text: `Spielt noch in der ${team} und hat keinen Profivertrag.` });
      const pt = (g ? clubMgmt(g).youthProTraining : undefined)?.[p.id];
      if (pt) out.push({ key: 'protrain', icon: 'training', tone: 'neutral', title: 'Trainiert mit den Profis',
        text: pt.until ? `Trainiert bis ${fmtDay(pt.until)} mit den Profis, spielt aber weiter in der Jugend.` : 'Trainiert dauerhaft mit den Profis, spielt aber weiter in der Jugend.' });
    }
  }

  // Sohn einer Vereinslegende (game/families.ts).
  if (p.father) {
    const fc = g?.clubs[p.father.clubId]?.name;
    out.push({ key: 'father', icon: 'home', tone: 'neutral', title: 'Sohn einer Vereinslegende',
      text: `Sohn von ${p.father.name}, der ${p.father.apps} Pflichtspiele${fc ? ` für ${fc}` : ''} bestritt.` });
  }

  const caps = p.intl?.caps ?? 0;
  if (caps > 0) {
    const year = today ? Number(today.slice(0, 4)) : NaN;
    const last = p.intl?.last ? Number(String(p.intl.last).slice(0, 4)) : NaN;
    const former = Number.isFinite(year) && Number.isFinite(last) && year - last >= 3;
    out.push({ key: 'intl', icon: 'international', tone: 'neutral', title: former ? 'Ehemaliger Nationalspieler' : 'Nationalspieler',
      text: `${t(caps === 1 ? '{0} Länderspiel' : '{0} Länderspiele', caps)}, ${t(p.intl?.goals === 1 ? '{0} Tor' : '{0} Tore', p.intl?.goals ?? 0)}${p.intl?.last ? ` · ${t('zuletzt {0}', p.intl.last)}` : ''}.` });
  }

  if (p.injury) {
    const d = p.injury.daysRemaining;
    out.push({ key: 'inj', icon: 'injury', tone: 'neg', title: 'Verletzt',
      text: `${p.injury.description} · fällt noch ${d} ${d === 1 ? 'Tag' : 'Tage'} aus (voraussichtlich bis ${fmtDay(p.injury.expectedReturnDate)}).` });
  }

  // Platzhalter: die Sperre zeichnet ihr eigenes Kartensymbol (SuspensionCard).
  if (p.suspensionMatches > 0) out.push({ key: 'susp', icon: 'warn', tone: 'neg', title: 'Gesperrt', text: '' });

  if (p.transferListed) out.push({ key: 'tl', icon: 'transfers', tone: 'neutral', title: 'Auf der Transferliste', text: 'Der Verein ist bereit, ihn abzugeben.' });
  if (p.loan) {
    const lent = !!g && p.loan.fromClubId === g.managedClubId;
    const from = g?.clubs[p.loan.fromClubId]?.name ?? (g ? worldClubInfo(g, p.loan.fromClubId)?.name : undefined);
    out.push({ key: 'loan', icon: 'transit', tone: 'neutral', title: lent ? 'Verliehen' : 'Leihspieler',
      text: lent ? 'Von deinem Verein ausgeliehen.' : `Ausgeliehen${from ? ` von ${from}` : ''}.` });
  }
  if (p.loanListed) out.push({ key: 'll', icon: 'swap', tone: 'neutral', title: 'Auf der Leihliste', text: 'Der Verein würde ihn verleihen.' });

  const exp = p.contract?.expiryDate;
  if (club && today && exp && !p.isYouth) {
    const left = daysBetween(today, exp);
    if (left >= 0 && left <= 183) out.push({ key: 'ctr', icon: 'hourglass', tone: 'warn', title: 'Vertrag läuft aus',
      text: `Vertrag endet am ${fmtDay(exp)}${left <= 31 ? ' – in wenigen Wochen ablösefrei' : ''}.` });
  }
  return out;
}

function Mark({ m }: { m: MarkSpec }) {
  const tip = useFloatTip((): ReactNode => (
    <span className="pmk-tip-row"><span><b>{m.title}</b><br />{m.text}</span></span>
  ), m.key, 'pmk-tip');
  return (
    <span {...tip.handlers} className={`pmk pmk-${m.tone}`} tabIndex={0} role="img" aria-label={`${m.title}: ${m.text}`} data-mark={m.key}>
      <Icon name={m.icon} size="1em" title={m.title} />
      {tip.layer}
    </span>
  );
}

/** Symbolreihe hinter dem Namen (Führungsspieler zuerst). */
export default function ProfileMarks({ p, club, g }: { p: Player; club?: Club; g?: Game }) {
  const marks = profileMarks(p, club, g);
  return (
    <span className="pmk-row">
      <LeaderMark p={p} />
      {marks.map((m) => (m.key === 'susp'
        ? <span key="susp" className="pmk pmk-susp"><SuspensionCard p={p} size={22} /></span>
        : <Mark key={m.key} m={m} />))}
    </span>
  );
}
