// =============================================================================
// MITARBEITERMARKT (Wunsch Pascal 13.12.2026: „Popup, das so wie der Transfermarkt
// aussieht, aber eben mit Mitarbeitern, die gefiltert werden können“; Mockup
// training-mockups/runde2/8-trainerteam/05 „Filterleiste“). Großes Fenster mit fester
// Größe: oben Filter (Stelle, Fähigkeit ab Wert, Alter, Verein, Nationalität, nur
// vereinslos, nur Ex-Profis), links die Tabelle nach Eignung, rechts die gewählte
// Person mit Fähigkeiten und „Verhandeln“ (Verhandlungstisch). Daten game/staffWorld.ts.
// =============================================================================
import { useMemo, useState } from 'react';
import { NatFlag } from '../../../components/competition/CountryFlag';
import { countryInfo, countryOfNat } from '../../../data/countryFlags';
import { economyScale, yearOf } from '../../../engine/economy';
import { memberMonthlySalary } from '../../../engine/staffPeople';
import { type CoachSkill, COACH_SKILLS, roleFit, roleName, SKILL_LABEL, TRAIT_INFO, TRAIT_LABEL } from '../../../engine/staffSkills';
import type { Game } from '../../../game/state';
import { ensureStaff } from '../../../game/staffGame';
import { anyClubName } from '../../../game/staffLean';
import { poachFee } from '../../../game/staffPoach';
import { staffMarket, type MarketRow } from '../../../game/staffWorld';
import { demandOf, moveBlocker } from '../../../game/trainerTeam';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import { fmtDM, fmtStaffWage, wageUnit } from '../../../ui/format';
import Select from '../../../ui/Select';
import { t as tt, tr } from '../../../i18n';
import { employerOptions } from '../../staff/StaffMarket';
import { availableIn, fitLevel, growthWord, LevelBar, originText, scopeRoles, topSkills } from '../../staff/staffUi';
import { AnyCrest } from '../../transfers/window/parts';
import { TrRows } from '../trainingKit';
import { StaffFace } from './TeamStaffView';

const MAX_ROWS = 80;
interface F { role: string; skill: '' | CoachSkill; min: number; age: number; club: string; nat: string; free: boolean; exPro: boolean }
const RESET = (role: string): F => ({ role, skill: '', min: 70, age: 0, club: '', nat: '', free: true, exPro: false });
// Sortierbare Spalten (Wunsch Pascal 13.12.2026). Texte zuerst aufsteigend, Zahlen absteigend.
type SortKey = 'name' | 'age' | 'nat' | 'club' | 'role' | 'fit' | 'skills' | 'growth' | 'demand';
const TEXT_KEYS: SortKey[] = ['name', 'nat', 'club', 'role', 'growth'];

/** Spaltenkopf zum Sortieren; der Pfeil hält immer seinen Platz (nichts verschiebt sich). */
function SortHead({ k, sort, desc, onSort, right, children }: { k: SortKey; sort: SortKey; desc: boolean; onSort: (k: SortKey) => void; right?: boolean; children: string }) {
  const on = sort === k;
  return (
    <button type="button" className={`ts-sort${on ? ' on' : ''}${right ? ' tr4-r' : ''}`} onClick={() => onSort(k)}
      aria-sort={on ? (desc ? 'descending' : 'ascending') : undefined}>
      {children}<span className="ts-sdir" aria-hidden="true">{on && !desc ? '▴' : '▾'}</span>
    </button>
  );
}

export function StaffMarketModal({ g, role0, onClose }: { g: Game; role0: string; onClose: () => void }) {
  const [f, setF] = useState<F>(() => RESET(role0));
  const [sel, setSel] = useState<string | null>(null);
  const set = (p: Partial<F>) => { setF((x) => ({ ...x, ...p })); setSel(null); };
  const year = yearOf(g.calendar.currentDate), scale = economyScale(year);
  const roles = useMemo(() => availableIn(scopeRoles('team'), year), [year]);
  const all = staffMarket(g, {
    role: f.role, onlyFree: f.free, clubId: !f.free && f.club ? f.club : undefined, exPro: f.exPro || undefined, maxAge: f.age || undefined, roles,
    min: f.skill ? { [f.skill]: f.min } : undefined,
  });
  const nats = [...new Set(all.map((r) => r.m.nat).filter((n): n is string => !!n))].sort();
  const rows = f.nat ? all.filter((r) => r.m.nat === f.nat) : all;
  const [sort, setSort] = useState<{ k: SortKey; desc: boolean }>({ k: 'fit', desc: true });
  const onSort = (k: SortKey) => setSort((x) => (x.k === k ? { k, desc: !x.desc } : { k, desc: !TEXT_KEYS.includes(k) }));
  const natName = (n?: string) => { const k = n ? countryOfNat(n) : null; return k ? countryInfo(k).name : n ?? ''; };
  const wageOf = (r: MarketRow) => memberMonthlySalary({ ...r.m, roleId: r.role, salaryFactor: demandOf(g, r.m, r.role) }, scale);
  function sortRows(list: MarketRow[]): MarketRow[] {
    const val = (r: MarketRow): string | number => {
      switch (sort.k) {
        case 'name': return r.m.name;
        case 'age': return r.m.age;
        case 'nat': return natName(r.m.nat);
        case 'club': return r.m.clubId ? anyClubName(g, r.m.clubId, true) : '';
        case 'role': return roleName(r.role);
        case 'fit': return r.fit;
        case 'skills': return topSkills(r.m, 1)[0]?.v ?? 0;
        case 'growth': return growthWord(r.m, r.role);
        case 'demand': return wageOf(r);
      }
    };
    const keyed = list.map((r) => ({ r, v: val(r) }));
    keyed.sort((a, b) => {
      const c = typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : String(a.v).localeCompare(String(b.v), 'de');
      return (sort.desc ? -c : c) || b.r.fit - a.r.fit;
    });
    return keyed.map((x) => x.r);
  }
  const demand = (r: MarketRow) => fmtStaffWage(wageOf(r), { unit: false });
  const shown = sortRows(rows.slice(0, MAX_ROWS));
  const cur: MarketRow | undefined = shown.find((r) => r.m.id === sel) ?? shown[0];

  // Vergleich mit dem besten eigenen Mann auf der Stelle.
  const holder = cur ? ensureStaff(g).filter((m) => m.roleId === cur.role).sort((a, b) => fitLevel(b, cur.role) - fitLevel(a, cur.role))[0] : undefined;
  const block = cur ? moveBlocker(g, cur.m, cur.role) : null;
  const skills = cur ? COACH_SKILLS.map((k) => ({ k, v: Math.round(cur.m.skills?.[k] ?? 1) })).sort((a, b) => b.v - a.v).slice(0, 6) : [];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl ts-market" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Mitarbeitermarkt">
        <div className="mx-head">
          <h2>Mitarbeitermarkt</h2>
          <div className="mx-sub"><span>{tt('{0} Mitarbeiter', all.length)}</span> · <span>Trainerteam</span></div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body ts-mbody">
          <div className="ts-mleft">
            <div className="ts-filters">
              <label><span>Stelle</span>
                <Select width={220} value={f.role} onChange={(v) => set({ role: v })} aria-label="Stelle">
                  <option value="all">Alle Stellen</option>
                  {roles.map((id) => <option key={id} value={id}>{roleName(id)}</option>)}
                </Select></label>
              <label><span>Fähigkeit</span>
                <Select width={200} value={f.skill} onChange={(v) => set({ skill: v as F['skill'] })} aria-label="Fähigkeit">
                  <option value="">egal</option>
                  {COACH_SKILLS.map((k) => <option key={k} value={k}>{SKILL_LABEL[k]}</option>)}
                </Select></label>
              <label><span>Mindestens</span>
                <Select width={120} value={String(f.min)} disabled={!f.skill} onChange={(v) => set({ min: Number(v) })} aria-label="Mindestwert">
                  {[60, 70, 80, 90].map((v) => <option key={v} value={String(v)}>{`ab ${v}`}</option>)}
                </Select></label>
              <label><span>Alter</span>
                <Select width={150} value={String(f.age)} onChange={(v) => set({ age: Number(v) })} aria-label="Alter">
                  <option value="0">jedes Alter</option>
                  {[35, 45, 55].map((v) => <option key={v} value={String(v)}>{`bis ${v}`}</option>)}
                </Select></label>
              <label><span>Verein</span>
                <Select width={220} value={f.club} disabled={f.free} onChange={(v) => set({ club: v })} aria-label="Verein">
                  <option value="">jeder Verein</option>
                  {employerOptions(g).map((grp) => (
                    <optgroup key={grp.label} label={grp.label}>
                      {grp.ids.map((id) => <option key={id} value={id}>{anyClubName(g, id)}</option>)}
                    </optgroup>
                  ))}
                </Select></label>
              <label><span>Nationalität</span>
                <Select width={190} value={f.nat} onChange={(v) => set({ nat: v })} aria-label="Nationalität">
                  <option value="">alle</option>
                  {nats.map((n) => <option key={n} value={n}>{natName(n)}</option>)}
                </Select></label>
            </div>
            <div className="ts-mbar">
              <b className="ts-count">{rows.length}</b><span>{rows.length === 1 ? 'Mitarbeiter gefunden' : 'Mitarbeiter gefunden'}</span>
              {rows.length > MAX_ROWS && <span className="tr4-dim">{tt('(die besten {0})', MAX_ROWS)}</span>}
              <span className="ts-gap" />
              <button type="button" className={`tr4-tab ${f.free ? 'on' : ''}`} onClick={() => set({ free: !f.free, club: '' })}>Nur vereinslos</button>
              <button type="button" className={`tr4-tab ${f.exPro ? 'on' : ''}`} onClick={() => set({ exPro: !f.exPro })}>Nur Ex-Profis</button>
              <button type="button" className="tr4-tab" onClick={() => { setF(RESET(f.role)); setSel(null); }}>Filter zurücksetzen</button>
            </div>
            <div className="ts-mtable">
              {shown.length ? (
                <TrRows cols="minmax(0,1.5fr) 52px 44px minmax(0,1.1fr) minmax(0,0.9fr) 84px minmax(0,1.3fr) minmax(0,0.9fr) 130px"
                  head={([['name', 'Name'], ['age', 'Alter', 1], ['nat', 'Nat.'], ['club', 'Verein'], ['role', 'Stelle'], ['fit', 'Eignung', 1], ['skills', 'Stärken'], ['growth', 'Aussicht'], ['demand', 'Forderung', 1]] as [SortKey, string, number?][])
                    .map(([k, label, r]) => <SortHead key={k} k={k} sort={sort.k} desc={sort.desc} onSort={onSort} right={!!r}>{label}</SortHead>)}
                  rows={shown.map((r) => ({
                    key: r.m.id, on: cur?.m.id === r.m.id, onClick: () => setSel(r.m.id), cells: [
                      <span className="ts-pl"><StaffFace m={r.m} size={34} year={year} /><span className="ts-who"><b translate="no">{r.m.name}</b><small>{originText(r.m)}</small></span></span>,
                      <span className="tr4-r">{r.m.age}</span>,
                      r.m.nat ? <NatFlag nat={r.m.nat} /> : <span />,
                      <span className="ts-pl"><span className="ts-crest">{r.m.clubId ? <AnyCrest g={g} id={r.m.clubId} size={30} /> : null}</span><span className="ts-who">{r.m.clubId ? <><b translate="no">{anyClubName(g, r.m.clubId, true)}</b><small>{`Vertrag bis ${r.m.contractEnd?.slice(0, 4) ?? '–'}`}</small></> : <><b>vereinslos</b><small>sofort frei</small></>}</span></span>,
                      <span>{roleName(r.role)}</span>,
                      <b className="tr4-r">{Math.round(r.fit)}</b>,
                      <span className="ts-skills">{topSkills(r.m, 2).map((x, i) => <span key={x.k}>{i ? ' · ' : ''}<span>{SKILL_LABEL[x.k]}</span> {x.v}</span>)}</span>,
                      <span className="tr4-dim ts-skills">{growthWord(r.m, r.role)}</span>,
                      <span className="tr4-r">{demand(r)}</span>,
                    ],
                  }))} />
              ) : <div className="tr4-emptyslot">Niemand passt zu diesen Vorgaben. Lockere den Filter oder such auch bei anderen Vereinen.</div>}
            </div>
          </div>

          <div className="ts-mright">
            {cur ? <>
              <div className="ts-phead">
                <StaffFace m={cur.m} size={150} year={year} />
                <div>
                  <div className="ts-tags"><span className="ts-tag on">{roleName(cur.role)}</span><span className="ts-tag">{cur.m.clubId ? anyClubName(g, cur.m.clubId, true) : 'vereinslos'}</span></div>
                  <div className="ts-pname" translate="no">{cur.m.name}</div>
                  <div className="ts-psub"><span>{tt('{0} Jahre', cur.m.age)}</span>{cur.m.nat ? <> · <span>{natName(cur.m.nat)}</span></> : null} · <span>{originText(cur.m)}</span></div>
                </div>
              </div>
              <div className="ts-pfigs">
                <div><span>{tt('Eignung als {0}', tr(roleName(cur.role)))}</span><b>{Math.round(cur.fit)}</b></div>
                <div>{holder
                  ? <><span>Besser als dein Mann</span><b>{(() => { const d = Math.round(cur.fit) - fitLevel(holder, cur.role); return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0'; })()}</b></>
                  : <><span>Deine Stelle</span><b className="ts-small">frei</b></>}</div>
              </div>
              <div className="tr4-sec">Fähigkeiten</div>
              <div className="ts-pskills">
                {skills.map((s) => <div key={s.k}><span>{SKILL_LABEL[s.k]}</span><LevelBar v={s.v} /><b>{s.v}</b></div>)}
              </div>
              <div className="tr4-sec">Das weiß dein Scout</div>
              <div className="ts-pnotes">
                <span>{growthWord(cur.m, cur.role)}</span>
                {cur.m.traits?.map((t) => <span key={t}><b>{TRAIT_LABEL[t]}:</b> {TRAIT_INFO[t]}</span>)}
                {cur.m.home === g.managedClubId && <span>Früherer Spieler deines Vereins: kommt dir beim Gehalt entgegen.</span>}
                {Math.round(roleFit(cur.m.skills, cur.role, 1)) < 60 && <span>Für diese Stelle eher eine Notlösung.</span>}
              </div>
              <div className="ts-pfoot">
                <div className="ts-pdemand"><span>Gehaltsforderung</span><b>{demand(cur)} / <span>{tr(wageUnit())}</span></b></div>
                {cur.m.clubId && <div className="ts-pdemand"><span>Ablöse</span><b>{fmtDM(poachFee(g, cur.m))}</b></div>}
                <div className="ts-pnote">{block ?? ''}</div>
                <button type="button" className="b3 b3-xl b3-primary" disabled={!!block} onClick={() => { onClose(); openContractScreen({ kind: 'staff', id: cur.m.id, role: cur.role }); }}>Verhandeln</button>
              </div>
            </> : <div className="tr4-emptyslot">Wähle links jemanden aus.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
