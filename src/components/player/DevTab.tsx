// Reiter „Entwicklung“ (Wahl Pascal 13.12.2026, Mockup Runde 2 „Großer Graph“): Fotokopf mit Stärke,
// Entwicklung seit der Verpflichtung und in dieser Saison, Erfahrung; darunter der große Graph mit
// wählbaren Werten (DevBigChart.tsx). Attribut-Veränderungen, Training Woche für Woche und die
// Auf-/Abwertungsrunden folgen darunter (Reiter scrollt). Fremde Spieler: nur der Hinweis –
// Verläufe verrieten wahre Werte.
import type { Player } from '../../types';
import { useClubProfile } from '../club/ClubLink';
import { InfoTip } from '../../ui/InfoTip';
import DevBigChart from './DevBigChart';
import { ovSeries } from './DevChart';
import { AttributeChanges, RatingHistory, TrainingLog } from './DevelopmentParts';
import { Section, utcDate } from './shared';
import { attrSpan, isEstimated, ovSpan } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { TabFirst, TabStage } from './TabStage';

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');

export default function DevTab({ p, view }: { p: Player; view: string; onView: (v: string) => void }) {
  const g = useClubProfile()?.game;
  const today = g?.calendar.currentDate ?? new Date().toISOString().slice(0, 10);
  const est = isEstimated(p);
  // Seit der Verpflichtung: letzter Wechsel zum Verein, sonst Beginn des Verlaufs.
  const club = g?.clubs[p.clubId]?.name;
  const tr = [...(p.history?.transfers ?? [])].filter((t) => t.toClub === club).sort((a, b) => a.date.localeCompare(b.date)).pop();
  const ov = ovSeries(p, today);
  const now = Math.round(p.overall);
  const at = (d: string) => (ov.filter((x) => x.d <= d).pop() ?? ov.find((x) => x.d >= d))?.v.ov;
  const since = tr?.date ?? ov[0]?.d;
  const ovJoin = since ? at(since) : undefined;
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  const seasonStart = `${m >= 7 ? y : y - 1}-07-01`;
  const ovSeason = at(seasonStart);
  // Fähigkeiten, die seit Saisonbeginn gestiegen sind (Monatspunkte/Bewertungen, eigener Kader).
  const snaps = [...(p.history?.attributeSnapshots ?? [])].filter((s) => s.date <= seasonStart).pop();
  const up = snaps ? Object.keys(snaps.attributes).filter((k) => (p.attributes as unknown as Record<string, number>)[k] > (snaps.attributes as Record<string, number>)[k]).length : null;
  const exp = attrSpan(p, 'experience');

  const stage = (
    <TabStage p={p} motif="training" pos="center 45%"
      cap={`Entwicklung${since ? ` · seit ${tr ? 'Verpflichtung ' : ''}${utcDate(since)}` : ''}`}
      figs={est ? [{ l: 'Stärke', v: <EstValue s={ovSpan(p, g)} color={false} />, s: 'Einschätzung' }, { l: 'Erfahrung', v: <EstValue s={exp} color={false} /> }] : [
        { l: 'Stärke', v: now, s: 'aktuell' },
        ...(ovJoin != null ? [{ l: tr ? 'Seit Verpflichtung' : 'Seit Beginn', v: signed(now - ovJoin), s: `${ovJoin} → ${now}` }] : []),
        ...(ovSeason != null ? [{ l: 'Diese Saison', v: signed(now - ovSeason), s: up != null ? `${up} Fähigkeit${up === 1 ? '' : 'en'} gestiegen` : undefined }] : []),
        { l: 'Erfahrung', v: <EstValue s={exp} color={false} /> },
      ]}
      sub={est ? 'Den Verlauf von Stärke und Werten kennt nur, wer den Spieler täglich sieht – bei fremden Spielern gibt es nur die Schätzung deines Stabs.' : undefined} />
  );
  if (est) return <TabFirst stage={stage} cols="1fr" auto>{null}</TabFirst>;
  return (
    <TabFirst stage={stage} cols="minmax(0,1fr) 196px" more={<>
      <Section title={<>Attribut-Veränderungen<InfoTip k="spielerentwicklung" /></>}><AttributeChanges p={p} /></Section>
      <Section title="Training Woche für Woche"><TrainingLog p={p} /></Section>
      <Section title="Auf- und Abwertungsrunden"><RatingHistory p={p} /></Section>
    </>}>
      <DevBigChart p={p} g={g} view={view} />
    </TabFirst>
  );
}
