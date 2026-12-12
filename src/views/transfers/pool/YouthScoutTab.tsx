// =============================================================================
// TRANSFERS › SCOUTING › JUGEND-SICHTUNG (Wunsch Pascal: einen Scout auf einen
// Verein schicken, um seine Jugendspieler zu scouten) – game/youthScouting.ts.
// Links: laufende und abgeschlossene Sichtungen; rechts: neue Sichtung (Land,
// Verein, Scout); unten: die Talente aus den Sichtungen mit Schätzwerten.
// Derselbe Auftrag lässt sich im Vereinsprofil › Jugend starten.
// =============================================================================
import { useMemo, useState } from 'react';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { ClubLink } from '../../../components/club/ClubLink';
import { LandFlag } from '../../../components/competition/CountryFlag';
import PosBadge from '../../../components/PosBadge';
import { NatFlag } from '../../../components/competition/CountryFlag';
import { CalendarEngine } from '../../../engine/calendar';
import { knowCtx, poolRows, type PoolRow } from '../../../game/playerPool';
import { knowledgeOfRow, viewOfRow } from '../../../game/knowledge';
import { busySlots, scoutSlots } from '../../../game/scoutingGame';
import { scoutStaff } from '../../../game/scoutAbroad';
import { cancelYouthTrip, startYouthTrip, suggestedWeeks, YOUTH_WEEKS, youthTripBlocker, youthTripProgress, youthTripTerms } from '../../../game/youthScouting';
import WeekPick from '../../../ui/WeekPick';
import YouthForecast from '../../../components/club/YouthForecast';
import { homeCountryKey, type Game } from '../../../game/state';
import { countryName } from '../../../game/worldPool';
import { DashBox, DashPage, Empty, KV } from '../../../ui/DashPage';
import Select from '../../../ui/Select';
import { fmtPrice } from '../../../ui/format';
import { ClubCell, Face, OvEst, StarEst } from './poolParts';
import { personOf } from '../../../game/person';

import { decSep } from '../../../i18n';
interface ClubOpt { id: string; name: string; country: string; level: number; n: number }

export function YouthScoutTab({ g, onChange }: { g: Game; onChange: () => void }) {
  const [, setTick] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const { rows, clubs } = poolRows(g);
  const home = homeCountryKey(g);
  // Vereine mit Jugendspielern je Land (volle Jugend der KI-Vereine + Weltjugend)
  const byClub = useMemo(() => {
    const m = new Map<string, ClubOpt>();
    for (const r of rows) {
      if (r.clubId === g.managedClubId || !(r.kind === 'youth' || (r.kind === 'world' && r.youth))) continue;
      const o = m.get(r.clubId);
      if (o) o.n++;
      else m.set(r.clubId, { id: r.clubId, name: g.clubs[r.clubId]?.name ?? clubs.get(r.clubId)?.name ?? r.clubId, country: r.country, level: r.level, n: 1 });
    }
    return m;
  }, [rows, clubs, g]);
  const countries = useMemo(() => [...new Set([...byClub.values()].map((c) => c.country))]
    .sort((a, b) => (a === home ? -1 : b === home ? 1 : countryName(a).localeCompare(countryName(b), 'de'))), [byClub, home]);
  const [land, setLand] = useState(countries.includes(home) ? home : countries[0] ?? '');
  const list = [...byClub.values()].filter((c) => c.country === land).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'de'));
  const [club, setClub] = useState('');
  const cur = list.some((c) => c.id === club) ? club : list[0]?.id ?? '';
  const staff = scoutStaff(g);
  const [who, setWho] = useState(staff.find((m) => !m.busy)?.id ?? '');
  const s = personOf(g).scouting;
  const trips = s?.youthTrips ?? [];
  const log = s?.youthLog ?? [];
  const [weeks, setWeeks] = useState<number | null>(null);
  const wk = weeks ?? (cur ? suggestedWeeks(g, cur, who || undefined) : 4);
  const t = cur ? youthTripTerms(g, cur, wk, who || undefined) : null;
  const err = cur ? youthTripBlocker(g, cur, who || undefined, wk) : 'Kein Verein gewählt.';
  const refresh = (e: string | null, ok: string) => { setMsg(e ?? ok); setTick((x) => x + 1); onChange(); };

  // Talente aus den Sichtungen (je Verein der letzten Sichtungen, beste Schätzung zuerst)
  const ctx = knowCtx(g);
  const seen = new Set(log.map((l) => l.club));
  const talents = rows.filter((r) => seen.has(r.clubId) && r.youth && s?.reports[r.id])
    .map((r) => ({ r, e: viewOfRow(r, knowledgeOfRow(ctx, r)) })).sort((a, b) => b.e.st - a.e.st || b.e.ov - a.e.ov).slice(0, 60);
  const byId = new Map<string, PoolRow>(talents.map((x) => [x.r.id, x.r]));

  return (
    <DashPage className="scx-page">
      <DashBox title="Jugend-Sichtungen" info="jugendSichtung" span={2} right={`${trips.length} unterwegs · Plätze ${busySlots(g)} / ${scoutSlots(g)}`}>
        {trips.length ? trips.map((j) => (
          <div key={j.club} className="dlist-row pool-jobrow">
            <LandFlag country={j.country} />
            <span className="grow"><b><ClubLink id={j.club}>{j.clubName}</ClubLink></b><span className="muted"> · {j.staffName} · {Math.round(j.days / 7)} Wochen · {fmtPrice(j.cost)}</span></span>
            <span className="pool-jobmeter"><span className="dmeter-track"><span className="dmeter-fill" style={{ width: `${Math.round(youthTripProgress(g, j) * 100)}%`, background: 'var(--bar-fill-hi)' }} /></span>
              <span className="muted">zurück {CalendarEngine.formatDate(CalendarEngine.addDays(j.start, j.days))}</span></span>
            <button className="b3 b3-s" title="Reisegeld wird nicht erstattet, es gibt keinen Bericht." onClick={() => { cancelYouthTrip(g, j.club); refresh(null, `Sichtung bei ${j.clubName} abgebrochen.`); }}>Zurückholen</button>
          </div>
        )) : <Empty icon="youth">Kein Scout bei einer Jugend. Rechts wählst du Land, Verein und Scout – er beobachtet dort alle Jugendspieler und ist so lange nicht verfügbar.</Empty>}
        {log.length > 0 && <div className="dsec mt8">Zurückgekehrt</div>}
        {log.slice(0, 6).map((l) => (
          <div key={`${l.club}-${l.end}`} className="dlist-row scx-row">
            <span className="grow"><b><ClubLink id={l.club}>{l.clubName}</ClubLink></b><span className="muted"> · {l.staffName} · {CalendarEngine.formatDate(l.end)} · {l.n} Spieler · </span>
              {l.top.map((id, i) => { const r = byId.get(id); return r ? <span key={id}>{i ? ', ' : ''}<PlayerLink id={id}>{r.name}</PlayerLink></span> : null; })}
            </span>
          </div>
        ))}
      </DashBox>

      <DashBox title="Neue Sichtung" rows={2}>
        <div className="scx-form">
          <label className="scx-lab">Land</label>
          <Select value={land} onChange={(v) => { setLand(v); setClub(''); }} width="100%" options={countries.map((c) => ({ value: c, label: countryName(c), mine: c === home }))} />
          <label className="scx-lab">Verein</label>
          <Select value={cur} onChange={(v) => { setClub(v); setWeeks(null); }} width="100%" placeholder="Verein wählen"
            options={list.map((c) => ({ value: c.id, label: `${c.name} (${c.level}. Ebene · ${c.n})` }))} />
          <label className="scx-lab">Scout</label>
          <Select value={who} onChange={setWho} width="100%" placeholder="Scout wählen"
            options={staff.map((m) => ({ value: m.id, label: `${m.name}${m.busy ? ' (unterwegs)' : ''}`, disabled: m.busy }))} />
          <label className="scx-lab">Dauer</label>
          {cur && <WeekPick weeks={YOUTH_WEEKS} value={wk} onChange={setWeeks} cost={(w) => fmtPrice(youthTripTerms(g, cur, w, who || undefined).cost)} />}
        </div>
        {t && (
          <>
            <YouthForecast t={t} />
            <div className="mt8">
              <KV k="Zurück am" v={CalendarEngine.formatDate(CalendarEngine.addDays(g.calendar.currentDate, t.days))} />
              <KV k="Tempo" v={`ca. ${t.rate.toFixed(1).replace('.', decSep())} Spieler je Woche`} info="jugendSichtung" />
            </div>
          </>
        )}
        <button className="b3 b3-primary scx-go" disabled={!!err}
          onClick={() => refresh(startYouthTrip(g, cur, wk, who || undefined), `${staff.find((m) => m.id === who)?.name ?? 'Der Scout'} sichtet die Jugend von ${list.find((c) => c.id === cur)?.name}.`)}>Jugend scouten</button>
        <div className="scx-msg dnote" role="status">{msg ?? err ?? ''}</div>
      </DashBox>

      <DashBox title="Talente aus Sichtungen" span={2} flush right={talents.length ? `${talents.length}` : undefined}>
        {talents.length ? (
          <table className="dtable rl-players">
            <thead><tr><th>Name</th><th>Verein</th><th className="ctr w-s">Nat.</th><th className="ctr">Pos</th><th className="num w-s">Alter</th><th className="num">Stärke</th><th className="w-m">Potenzial</th></tr></thead>
            <tbody>
              {talents.map(({ r, e }) => (
                <tr key={r.id} data-pid={r.id}>
                  <td className="nowrap rl-name"><span className="tm-name"><Face r={r} /><PlayerLink id={r.id}>{r.name}</PlayerLink></span></td>
                  <td className="nowrap"><ClubCell g={g} id={r.clubId} world={clubs} /></td>
                  <td className="ctr"><NatFlag nat={r.nat} /></td>
                  <td className="ctr"><PosBadge pos={r.pos} /></td>
                  <td className="num">{r.age}</td>
                  <td className="num nowrap"><OvEst e={e} /></td>
                  <td className="nowrap"><StarEst e={e} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon="youth">Noch keine Sichtung abgeschlossen.</Empty>}
      </DashBox>
    </DashPage>
  );
}
