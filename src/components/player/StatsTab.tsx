// Reiter „Statistik“ (Wahl Pascal 13.12.2026, Mockup 01 „Fotobühne“): Fotokopf mit den Saisonzahlen,
// darunter Saison und Karriere nebeneinander (Serien aus der Spielliste im Kopf) und die letzten Spiele. Diagramm, Attribut-
// Veränderungen und Bewertungen stehen im Reiter Entwicklung (DevTab.tsx).
import type { MatchLogEntry, Player, PlayerStats } from '../../types';
import type { Game } from '../../game/state';
import { useClubProfile } from '../club/ClubLink';
import { ClubByName } from '../../ui/LinkedText';
import { Grade, Sec, TabFirst, TabStage } from './TabStage';

import { decSep } from '../../i18n';
type Row = [string, (s: PlayerStats) => string | number];
const avg = (s: PlayerStats) => (s.averageRating > 0 ? s.averageRating.toFixed(2) : '–');
const pct = (a?: number, b?: number) => (b ? `${Math.round(((a ?? 0) / b) * 100)} %` : '–');
const per90 = (n: number, min: number) => (min > 0 ? ((n * 90) / min).toFixed(2) : '–');

const LEFT: Row[] = [
  ['Spiele', (s) => s.appearances],
  ['davon Startelf', (s) => s.starts],
  ['Minuten gespielt', (s) => s.minutesPlayed.toLocaleString('de-DE')],
  ['Tore', (s) => s.goals],
  ['Vorlagen', (s) => s.assists],
  ['Durchschnittsnote', avg],
  ['Tore / 90 Min.', (s) => per90(s.goals, s.minutesPlayed)],
];
const RIGHT: Row[] = [
  ['Karten G/GR/R', (s) => `${s.yellowCards}/${s.yellowRedCards}/${s.redCards}`],
  ['Zu-null-Spiele', (s) => s.cleanSheets],
  ['Schüsse (aufs Tor)', (s) => (s.detail ? `${s.detail[0]} (${s.detail[1]})` : '–')],
  ['Pässe angekommen', (s) => pct(s.detail?.[3], s.detail?.[2])],
  ['Zweikämpfe gewonnen', (s) => pct(s.detail?.[5], s.detail?.[4])],
];

/** Spieltermine des eigenen Vereins = alle Daten in den Spiellisten des Kaders. */
function clubDates(g: Game | undefined, p: Player): string[] {
  if (!g || p.clubId !== g.managedClubId) return [];
  const set = new Set<string>();
  for (const id of g.clubs[p.clubId]?.playerIds ?? []) for (const m of g.players[id]?.history?.matches ?? []) set.add(m.date);
  return [...set].sort();
}
const conceded = (m: MatchLogEntry) => Number(m.score.split(':')[1] ?? 0);

/** Serien aus der Spielliste: Spiele in Folge, ohne Tor/Gegentor, Bestnote. */
export function streaks(g: Game | undefined, p: Player) {
  const list = p.history?.matches ?? [];
  const mine = new Set(list.map((m) => m.date));
  const dates = clubDates(g, p);
  let row = 0;
  for (let i = dates.length - 1; i >= 0 && mine.has(dates[i]); i--) row++;
  const tail = (f: (m: MatchLogEntry) => boolean) => { let n = 0; for (let i = list.length - 1; i >= 0 && f(list[i]); i--) n++; return n; };
  const gk = p.naturalPosition === 'TW';
  return {
    row: dates.length ? row : null,
    dry: list.length ? (gk ? tail((m) => conceded(m) === 0) : tail((m) => m.goals === 0)) : null,
    gk,
    best: list.length ? Math.max(...list.map((m) => m.rating)) : null,
  };
}

const short = (d: string) => { const x = new Date(d); return `${x.getUTCDate()}.${x.getUTCMonth() + 1}.`; };
const COMP: Record<string, string> = { Europapokal: 'Europa' };

export default function StatsTab({ p }: { p: Player }) {
  const g = useClubProfile()?.game;
  const s = p.seasonStats, c = p.careerStats;
  const st = streaks(g, p);
  const ds = decSep();
  const rows: Row[] = [LEFT[0], LEFT[3], LEFT[4], RIGHT[2], RIGHT[3], RIGHT[4], ...(st.gk ? [RIGHT[1]] : []), RIGHT[0]];
  const list = p.history?.matches ?? [];
  const recent = [...list].reverse().slice(0, 15);
  const serie = [st.row != null && `${st.row} in Folge`, st.dry != null && `${st.dry} ${st.gk ? 'ohne Gegentor' : 'ohne Tor'}`].filter(Boolean).join(' · ');
  return (
    <TabFirst
      stage={<TabStage p={p} motif={st.gk ? 'torwart' : 'torschuss'} pos="center 30%" cap={`Saison ${g?.season ?? ''} · alle Wettbewerbe`} figs={[
        { l: 'Spiele', v: s.appearances, s: s.appearances ? (s.starts === s.appearances ? 'alle von Beginn' : `${s.starts} von Beginn`) : 'noch kein Einsatz' },
        st.gk ? { l: 'Zu null', v: s.cleanSheets } : { l: 'Tore', v: s.goals, s: s.minutesPlayed ? `${per90(s.goals, s.minutesPlayed).replace('.', ds)} je 90 Min.` : undefined },
        { l: 'Vorlagen', v: s.assists },
        { l: 'Ø Note', v: s.averageRating > 0 ? s.averageRating.toFixed(2).replace('.', ds) : '–', s: st.best != null ? `Bestnote ${st.best.toFixed(1).replace('.', ds)}` : undefined },
        { l: 'Minuten', v: s.minutesPlayed.toLocaleString('de-DE') },
      ]} />}
      cols="minmax(0,1fr) minmax(0,1fr)">
      <div className="ptb-col">
        <Sec t="Saison und Karriere" r={serie} />
        <table className="ptb-tab">
          <thead><tr><th /><th className="r">Saison</th><th className="r">Karriere</th></tr></thead>
          <tbody>{rows.map(([l, f]) => <tr key={l}><td>{l}</td><td className="r">{f(s)}</td><td className="r">{f(c)}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="ptb-col scroll">
        <Sec t="Letzte Spiele" r={list.length ? `${list.length} erfasst` : undefined} />
        {list.length === 0 ? <div className="ptb-note">Die Spielliste führt das Spiel nur für Spieler deines Vereins – sie füllt sich ab dem nächsten Einsatz.</div> : (
          <table className="ptb-tab">
            <thead><tr><th>Datum</th><th>Gegner</th><th className="c">Erg.</th><th className="c">T</th><th className="c">V</th><th className="r">Note</th></tr></thead>
            <tbody>
              {recent.map((m, i) => (
                <tr key={i}>
                  <td>{short(m.date)}</td>
                  <td className="club"><span className="ptb-dim">{COMP[m.competition] ?? m.competition}</span> {g ? <ClubByName g={g} name={m.opponent} /> : m.opponent} <span className="ptb-dim">({m.home ? 'H' : 'A'})</span></td>
                  <td className="c">{m.score}</td><td className="c">{m.goals || ''}</td><td className="c">{m.assists || ''}</td>
                  <td className="r"><Grade v={m.rating} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </TabFirst>
  );
}
