// =============================================================================
// VEREINSGELÄNDE — Seitenleiste: Lage & Kennzahlen (Fläche, Anreise, Sicherheit,
// Wirkung, Saisonbilanz, Vorhaben, Lizenz) und die Bauliste je Kategorie.
// =============================================================================
import { playerLevel } from '../../../game/state';
import { useState } from 'react';
import { Game } from '../../../game/state';
import { Club, FacilityKey } from '../../../types';
import { ClubGrounds, GroundsModuleKey } from '../../../types/grounds';
import { GROUNDS_BY_KEY, GROUNDS_CATEGORIES, GROUNDS_MODULES, LOCATIONS, licenseMin } from '../../../data/groundsCatalog';
import {
  accessInfo, areaUsed, checkNext, groundsAttendanceParts, groundsMoodParts, incidentRisk, levelDef, levelOf, riskReduction, typicalAttendance,
} from '../../../engine/grounds';
import { FACILITIES, FACILITY_BY_KEY, facilityAvailable } from '../../../engine/infrastructure';
import { KV, Meter } from '../../../ui/DashPage';
import { stadiumComfort } from '../../../engine/stadiumStandard';
import { vColor } from '../../../ui/format';
import { money } from './GroundsDetail';
import { isOwned, plotsOf, siteOf } from '../../../engine/groundsPlots';
import { plotKey } from './PlotLayer';
import Icon from '../../../components/Icon';
import type { GroundKey } from './GroundsScene';
import { InfoTip } from '../../../ui/InfoTip';
import { clubMgmt } from '../../../game/clubMgmt';

import { decSep } from '../../../i18n';
import { landSummary, lotName } from '../../../engine/landSites';
import { LAND_BY_ID, LAND_KINDS, SIDE_NAME, statusOf, usedOn } from '../../../engine/landMap';
const pctS = (v: number) => `${v > 0 ? '+' : ''}${(v * 100).toFixed(1).replace('.', decSep())} %`;
const date = (d: string) => d.split('-').reverse().join('.');

interface Props { g: Game; club: Club; gr: ClubGrounds; year: number; onSelect: (k: GroundKey) => void; onChange: () => void }

export function GroundsPanel(props: Props) {
  const [tab, setTab] = useState<'lage' | 'bauen'>('lage');
  return (
    <div className="gp">
      <div className="seg-group gp-tabs">
        <button className={`seg-btn ${tab === 'lage' ? 'active' : ''}`} onClick={() => setTab('lage')}>Lage &amp; Wirkung</button>
        <button className={`seg-btn ${tab === 'bauen' ? 'active' : ''}`} onClick={() => setTab('bauen')}>Bauliste</button>
      </div>
      <div className="gp-body">{tab === 'lage' ? <Overview {...props} /> : <BuildList {...props} />}</div>
    </div>
  );
}

function Overview({ g, club, gr, year, onChange, onSelect }: Props) {
  const [note, setNote] = useState<string | null>(null);
  const loc = LOCATIONS[gr.location];
  const typ = typicalAttendance(club);
  const accTyp = accessInfo(club, gr, year, typ);
  const accFull = accessInfo(club, gr, year, club.stadium.capacity);
  const mood = clubMgmt(g).environment?.fanMood ?? 55;
  const risk = incidentRisk(gr, year, false, mood);
  const riskD = incidentRisk(gr, year, true, mood);
  const att = groundsAttendanceParts(club, gr, year);
  const moodParts = groundsMoodParts(gr, year, g.calendar.currentDate);
  const tier = playerLevel(g);
  const s = gr.stats;
  const sum = landSummary(club, gr), today = g.calendar.currentDate;
  const lots = Object.keys(gr.land?.plots ?? {}).filter((id) => LAND_BY_ID[id]).map((id) => {
    const st = statusOf(gr.land!, id, today), p = LAND_BY_ID[id];
    return { id, name: lotName(gr, id, LAND_KINDS[gr.land!.plots[id].kind ?? 'haeuser'].name, st), side: SIDE_NAME[p.side], size: p.size, used: usedOn(gr.land!, id), ready: st === 'ready' || st === 'built', rental: st === 'rental' };
  });
  const comfort = stadiumComfort(club, year);
  const lic = (['floodlight', 'press'] as const).map((k) => ({ k, need: licenseMin(k, tier, year), have: levelOf(gr, k) }));
  return (
    <>
      {comfort && <>
        <div className="gp-sec">Komfort gesamt<InfoTip k="stadionKomfort" /></div>
        <KV k="Stadion (Tribünen, Dach, Tafel …)" v={`${comfort.score.inside} / 100`} />
        <KV k="Umfeld (Verpflegung & Anreise)" v={`${Math.round(comfort.outside)} / ${Math.round(comfort.outsideMax)}`} />
        <KV k="Gesamt gegen Anspruch der Fans" strong v={`${Math.round(comfort.comfort)} / ${Math.round(comfort.expect)}`} color={comfort.comfort < comfort.expect - 1 ? 'var(--red)' : 'var(--green)'} />
      </>}
      <div className="gp-sec">Lage: {loc.name}</div>
      <div className="dnote">{loc.desc}</div>
      <div className="gp-sec">Fläche<InfoTip k="flaeche" /></div>
      <Meter label="Vorplatz des Stadions" value={sum.homeUsed} max={Math.max(1, sum.home)} color={sum.homeUsed >= sum.home ? 'var(--orange)' : undefined} text={`${sum.homeUsed} / ${sum.home} Parzellen`} />
      {sum.lots > 0 && <Meter label="Eigene Grundstücke" value={sum.lotsUsed} max={sum.lots} color={sum.lotsUsed >= sum.lots ? 'var(--orange)' : undefined} text={`${sum.lotsUsed} / ${sum.lots} Parzellen`} />}
      {sum.waiting > 0 && <div className="dnote" style={{ color: 'var(--orange)' }}>{sum.waiting} Parzellen Bedarf warten auf Land: Eine Einrichtung ist gewachsen, neben ihr ist nichts frei.</div>}
      {lots.map((l) => (
        <div key={l.id} className="gp-row">
          <span className="grow">{l.name}<small>Seite {l.side} · {l.rental ? `${l.size} Parzellen, Mietobjekt` : `${l.used} von ${l.size} Parzellen belegt`}</small></span>
          <span className="gp-st" style={{ color: l.used < l.size && l.ready ? 'var(--green)' : undefined }}>{l.rental ? 'vermietet' : !l.ready ? 'in Arbeit' : l.used < l.size ? `${l.size - l.used} frei` : 'voll'}</span>
        </div>
      ))}
      <div className="dnote">Grundstücke kaufst und bebaust du im Modell: ein Grundstück der Nachbarschaft anklicken.</div>
      {note && <div className="dnote" style={{ color: 'var(--accent-fg)', fontWeight: 700 }}>{note}</div>}

      <div className="gp-sec">Anreise<InfoTip k="anreise" /></div>
      <Meter label="Normales Spiel" value={Math.min(1.5, accTyp.ratio)} max={1.5} color={accTyp.ratio >= 1 ? 'var(--green)' : 'var(--orange)'} text={`${Math.round(Math.min(accTyp.ratio, 9) * 100)} %`} />
      <Meter label="Ausverkauft" value={Math.min(1.5, accFull.ratio)} max={1.5} color={accFull.ratio >= 1 ? 'var(--green)' : 'var(--red)'} text={`${Math.round(Math.min(accFull.ratio, 9) * 100)} %`} />
      <div className="dnote">Kapazität {accFull.capacity.toLocaleString('de-DE')} Personen ({accFull.spaces.toLocaleString('de-DE')} Stellplätze, Bus &amp; Bahn {accFull.transit.toLocaleString('de-DE')}, Wildparken {accFull.street.toLocaleString('de-DE')}); {Math.round(loc.walk * 100)} % kommen zu Fuß. Unter 100 % droht Anreise-Chaos.</div>

      <div className="gp-sec">Sicherheit<InfoTip k="sicherheit" /></div>
      <KV k="Risiko je Heimspiel" v={`${(risk * 100).toFixed(1).replace('.', decSep())} % · Derby ${(riskD * 100).toFixed(1).replace('.', decSep())} %`} color={riskD > 0.15 ? 'var(--orange)' : undefined} />
      <KV k="Senkung durch Maßnahmen" v={`−${Math.round(riskReduction(gr, year) * 100)} %`} />

      <div className="gp-sec">Wirkung</div>
      {att.length ? att.map((p) => <KV key={p.label} k={`Auslastung: ${p.label}`} v={pctS(p.value)} color={p.value < 0 ? 'var(--red)' : 'var(--green)'} />) : <div className="dnote">Keine Wirkung auf die Auslastung.</div>}
      {moodParts.map((p) => <KV key={p.label} k={`Stimmung: ${p.label}`} v={`${p.value > 0 ? '+' : ''}${p.value.toFixed(1).replace('.', decSep())}`} color={p.value < 0 ? 'var(--red)' : 'var(--green)'} />)}

      <div className="gp-sec">Lizenzauflagen<InfoTip k="lizenzauflagen" /></div>
      {lic.map((l) => (
        <KV key={l.k} k={l.k === 'floodlight' ? 'Flutlicht' : 'Presse & TV'} v={l.have >= l.need ? 'erfüllt' : `fehlt: ${levelDef(l.k, l.need)?.name}`} color={l.have >= l.need ? 'var(--green)' : 'var(--red)'} />
      ))}

      {(gr.projects.length > 0 || gr.talk) && <div className="gp-sec">Laufende Vorhaben</div>}
      {gr.projects.map((p) => (
        <button key={p.id} className="gp-row" onClick={() => onSelect(p.module)}>
          <Icon name="facilities" size={16} /><span className="grow">{levelDef(p.module, p.targetLevel)?.name}</span>
          <span className="gp-st">Bau bis {date(p.phaseEnd)}</span>
        </button>
      ))}
      {gr.talk && <button className="gp-row" onClick={() => onSelect('transit')}><Icon name="transit" size={16} /><span className="grow">Verhandlung ÖPNV</span><span className="gp-st">bis {date(gr.talk.decideDate)}</span></button>}

      <div className="gp-sec">Saison {s?.season ?? ''}</div>
      <KV k="Erlöse Umfeld" v={money(s?.income ?? 0, year)} color="var(--green)" />
      <KV k="Kosten Umfeld" v={money(s?.cost ?? 0, year)} />
      <KV k="davon Strafen & Polizei" info="sicherheit" v={money(s?.fines ?? 0, year)} color={(s?.fines ?? 0) > 0 ? 'var(--red)' : undefined} />
      <KV k="Ausschreitungen / Anreise-Chaos" v={`${s?.incidents ?? 0} / ${s?.chaos ?? 0}`} />
      {gr.prevStats && <div className="dnote">Vorsaison {gr.prevStats.season}: Saldo {money(gr.prevStats.income - gr.prevStats.cost, year)}</div>}
      {gr.log.slice(0, 4).map((e, i) => <div key={i} className="gp-log"><b>{date(e.date)}</b> {e.text.split('\n')[0]}</div>)}
    </>
  );
}

function BuildList({ club, gr, year, onSelect }: Props) {
  const status = (k: GroundsModuleKey): { text: string; tone?: string } => {
    const p = gr.projects.find((x) => x.module === k);
    if (p) return { text: 'im Bau', tone: 'var(--accent-fg)' };
    if (k === 'transit' && gr.talk) return { text: 'Verhandlung', tone: 'var(--accent-fg)' };
    const c = checkNext(club, gr, k, year);
    if (!c.def) return { text: 'max.', tone: 'var(--green)' };
    if (year < c.def.unlock) return { text: `ab ${c.def.unlock}`, tone: 'var(--text-3)' };
    return c.ok ? { text: 'ausbaubar', tone: 'var(--green)' } : { text: c.reason?.startsWith('Keine Fläche') ? 'kein Platz' : c.reason?.startsWith('Kontostand') ? 'zu teuer' : 'gesperrt', tone: 'var(--text-3)' };
  };
  const facRow = (k: FacilityKey) => {
    const d = FACILITY_BY_KEY[k];
    const lv = (club.infrastructure[k] as number) ?? 1;
    const avail = facilityAvailable(d, year) || lv >= 2;
    if (!avail && d.unlockYear && year < d.unlockYear - 15) return null;
    return (
      <button key={k} className="gp-row" onClick={() => avail && onSelect(k)} disabled={!avail}>
        <span className="grow">{d.name}</span>
        <span className="gp-lv">{avail ? `Stufe ${lv}` : '—'}</span>
        <span className="gp-st" style={{ color: avail ? undefined : 'var(--text-3)' }}>{avail ? '' : `ab ${d.unlockYear}`}</span>
      </button>
    );
  };
  return (
    <>
      {GROUNDS_CATEGORIES.map((cat) => (
        <div key={cat.key}>
          <div className="gp-sec"><Icon name={cat.icon} size={18} />{cat.name}</div>
          {cat.key === 'handel' && (['catering', 'merchandising'] as FacilityKey[]).map(facRow)}
          {GROUNDS_MODULES.filter((m) => m.category === cat.key && m.levels[0].unlock <= year + 15).map((m) => {
            const lv = levelOf(gr, m.key);
            const st = status(m.key);
            const cond = gr.modules[m.key]?.condition;
            return (
              <button key={m.key} className="gp-row" onClick={() => onSelect(m.key)}>
                <span className="grow">{m.name}<small>{lv ? m.levels[lv - 1].name : 'nicht vorhanden'}</small></span>
                {cond != null && cond < 60 && <span className="gp-cond" style={{ color: vColor(cond) }}>{Math.round(cond)} %</span>}
                <span className="gp-lv">{lv}/{m.levels.length}</span>
                <span className="gp-st" style={{ color: st.tone }}>{st.text}</span>
              </button>
            );
          })}
        </div>
      ))}
      <div className="gp-sec">Sport &amp; Betrieb</div>
      {FACILITIES.filter((d) => d.key !== 'stadium' && d.key !== 'catering' && d.key !== 'merchandising').map((d) => facRow(d.key))}
    </>
  );
}
