// =============================================================================
// TRAINING › TRAINERTEAM (Wunsch Pascal 13.12.2026, Mockup training-mockups/runde2/
// 8-trainerteam/02 „Stellenplan und Profil“, Box heißt „Mitarbeiter“):
// links alle Stellen mit Besetzung (Reiter Stellen | Wirkung | Aufgaben) und der
// Knopf „Mitarbeitermarkt öffnen“, rechts oben die gewählte Person als Fotobühne mit
// Vertrag verlängern/Fortbildung/Entlassen, darunter Wirkung und auslaufende Verträge.
// Der Markt ist ein eigenes Fenster (StaffMarketModal.tsx). Logik wie bisher in
// game/trainerTeam.ts, game/staffWorld.ts; Verein › Mitarbeiter bleibt views/staff/StaffPage.tsx.
// =============================================================================
import { useEffect, useState } from 'react';
import Icon from '../../../components/Icon';
import PlayerAvatar from '../../../components/PlayerAvatar';
import { STAFF_BY_ID } from '../../../data/staff';
import { clubTrainingFactor } from '../../../engine/development';
import { economyScale, yearOf } from '../../../engine/economy';
import { memberMonthlySalary, trainingCourseCost, type StaffMember } from '../../../engine/staffPeople';
import { roleName, roleSlots, SKILL_LABEL, TEAM_ROLES } from '../../../engine/staffSkills';
import { coachingOutlook } from '../../../game/coachingGame';
import type { Game } from '../../../game/state';
import { ensureStaff } from '../../../game/staffGame';
import { staffTalkBlocker } from '../../../game/staffTalk';
import { ensureStaffWorld } from '../../../game/staffWorld';
import { canCourse, dismiss, monthsLeft, sendToCourse, severanceOf } from '../../../game/trainerTeam';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import type { Player } from '../../../types';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { fmtDM, fmtStaffWage, wageUnit } from '../../../ui/format';
import { PhotoFigure, PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { t as tt, tr } from '../../../i18n';
import { StaffDutiesPanel } from '../../staff/StaffDuties';
import { StaffEffectsPanel } from '../../staff/StaffEffects';
import { fitLevel, Level, LevelBar, originText, scopeRoles, topSkills } from '../../staff/staffUi';
import { TrRows } from '../trainingKit';
import { StaffMarketModal } from './StaffMarketModal';

const WHAT: Record<string, string> = Object.fromEntries(TEAM_ROLES.map((r) => [r.id, r.what]));
type Tab = 'slots' | 'fx' | 'duty';
const TABS: { id: Tab; label: string }[] = [{ id: 'slots', label: 'Stellen' }, { id: 'fx', label: 'Wirkung' }, { id: 'duty', label: 'Aufgaben' }];

/** Gesicht eines Mitarbeiters (Fotos aus faces/staff/<epoche>). */
export function StaffFace({ m, size, year }: { m: Pick<StaffMember, 'id' | 'name'>; size: number; year: number }) {
  return <span className="ts-face" style={{ width: size, height: size }}><PlayerAvatar player={{ id: m.id, fullName: m.name } as Player} size={size} staff year={year} /></span>;
}

interface Slot { key: string; role: string; m?: StaffMember; need?: boolean }

export function TeamStaffView({ g, onChange }: { g: Game; onChange: () => void }) {
  const [, setTick] = useState(0);
  const [tab, setTab] = useState<Tab>('slots');
  const [sel, setSel] = useState<string | null>(null);
  const [market, setMarket] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { setConfirm(false); }, [sel]);
  const refresh = (text?: string) => { setMsg(text ?? null); setTick((t) => t + 1); onChange(); };

  const today = g.calendar.currentDate, year = yearOf(today), scale = economyScale(year);
  ensureStaffWorld(g);
  const staff = ensureStaff(g);
  const club = g.clubs[g.managedClubId];
  const teamRoles = scopeRoles('team');
  const mine = staff.filter((m) => teamRoles.includes(m.roleId));
  const out = coachingOutlook(g);
  const team = out.team;
  const now = teamRoles.filter((id) => STAFF_BY_ID[id] && STAFF_BY_ID[id].unlockYear <= year);
  const later = teamRoles.filter((id) => STAFF_BY_ID[id] && STAFF_BY_ID[id].unlockYear > year).sort((a, b) => STAFF_BY_ID[a].unlockYear - STAFF_BY_ID[b].unlockYear);

  // Stellenplan: Besetzte je Stelle, gebrauchte offene Plätze einzeln, darüber hinaus höchstens ein freier.
  const slots: Slot[] = now.flatMap((roleId) => {
    const holders = mine.filter((m) => m.roleId === roleId).sort((a, b) => fitLevel(b, roleId) - fitLevel(a, roleId));
    const need = roleId === 'cheftrainer' ? 1 : roleId === 'cotrainer' ? team.need : 0;
    const missing = Math.max(0, Math.min(roleSlots(roleId, year), need) - holders.length);
    const spare = !missing && holders.length < roleSlots(roleId, year) ? 1 : 0;
    return [
      ...holders.map((m) => ({ key: m.id, role: roleId, m })),
      ...Array.from({ length: missing + spare }, (_, i) => ({ key: `vac:${roleId}:${i}`, role: roleId, need: i < missing })),
    ];
  });
  const cur = slots.find((s) => s.key === sel) ?? slots[0];
  const m = cur?.m;

  const rowOf = (s: Slot) => {
    if (!s.m) {
      return {
        key: s.key, on: cur?.key === s.key, onClick: () => setSel(s.key), cells: [
          <span className="ts-plus"><Icon name="plus" size={20} /></span>,
          <span className="ts-who"><b>{s.need ? 'fehlt' : 'unbesetzt'}</b><small>{roleName(s.role)}</small></span>,
          <span className="tr4-r tr4-dim">–</span>,
        ],
      };
    }
    const left = monthsLeft(s.m, today);
    return {
      key: s.key, on: cur?.key === s.key, onClick: () => setSel(s.key), cells: [
        <StaffFace m={s.m} size={38} year={year} />,
        <span className="ts-who"><b>{s.m.name}</b><small><span>{roleName(s.m.roleId)}</span> · <span className={left <= 6 ? 'ts-warn' : ''}>{left <= 6 ? 'läuft aus' : `bis ${s.m.contractEnd?.slice(0, 4) ?? '–'}`}</span></small></span>,
        <b className="tr4-r ts-lvl">{fitLevel(s.m, s.m.roleId)}</b>,
      ],
    };
  };

  const dev = club ? Math.round((clubTrainingFactor(club, team.extra) / clubTrainingFactor(club, 0) - 1) * 100) : 0;
  const ending = mine.map((x) => ({ x, left: monthsLeft(x, today) })).filter((r) => r.left <= 12).sort((a, b) => a.left - b.left);
  const extBlock = m ? staffTalkBlocker(g, m, true) : null;

  return (
    <DashPage className="ts-page">
      <DashBox title="Mitarbeiter" info="trainerniveau" rows={2} right={tt(mine.length === 1 ? '{0} Person' : '{0} Personen', mine.length)} className="ts-left">
        <div className="tr4-tabs">
          {TABS.map((x) => <button key={x.id} type="button" className={`tr4-tab ${tab === x.id ? 'on' : ''}`} onClick={() => setTab(x.id)}>{x.label}</button>)}
        </div>
        <div className="ts-leftbody">
          {tab === 'slots' && <TrRows cols="48px minmax(0,1fr) 52px" rows={slots.map(rowOf)} className="ts-slots" />}
          {tab === 'fx' && <StaffEffectsPanel g={g} scope="team" />}
          {tab === 'duty' && <StaffDutiesPanel g={g} onChange={() => refresh()} onSearch={(roleId) => setMarket(roleId)} />}
        </div>
        <div className="ts-foot">
          <button type="button" className="b3 b3-xl ts-marketbtn" onClick={() => setMarket(cur && !cur.m ? cur.role : 'all')}><Icon name="search" size={22} />Mitarbeitermarkt öffnen</button>
        </div>
      </DashBox>

      <DashBox title="Person" bare span={2} className="pk-box ts-stagebox">
        {m ? (
          <PhotoStage src={photoFor(year, { press: ['trainer'] }, `ts-${m.id}`)}
            cap={<><span>{roleName(m.roleId)}</span> · <span>{`seit ${m.hired.slice(0, 4)}`}</span> · <span>{`Vertrag bis ${m.contractEnd?.slice(0, 4) ?? '–'}`}</span></>}
            title={<span translate="no">{m.name}</span>}
            sub={<><span>{tt('{0} Jahre', m.age)}</span> · <span>{originText(m, true)}</span>{msg ? <> · <span className="ts-msg">{msg}</span></> : null}</>}>
            <div className="ts-stagerow">
              <StaffFace m={m} size={150} year={year} />
              <div className="pk-figs">
                <PhotoFigure label="Eignung" value={fitLevel(m, m.roleId)} />
                {topSkills(m, 2).map((s) => <PhotoFigure key={s.k} label={SKILL_LABEL[s.k]} value={s.v} />)}
                <PhotoFigure label="Gehalt" value={fmtStaffWage(memberMonthlySalary(m, scale), { unit: false })} sub={tt('pro {0}', tr(wageUnit()))} />
              </div>
            </div>
            <div className="pk-actions">
              <button type="button" className="b3 b3-xl tr4-ghost" disabled={!!extBlock} title={extBlock ?? 'Am Verhandlungstisch über Gehalt, Laufzeit und Vertragspunkte sprechen'}
                onClick={() => openContractScreen({ kind: 'staff', id: m.id })}><Icon name="contracts" size={22} />Vertrag verlängern</button>
              <button type="button" className="b3 b3-xl tr4-ghost" disabled={!canCourse(g, m)} title={canCourse(g, m) ? tt('Kosten {0} – Methodenstand {1}, Fähigkeiten rücken ans Potenzial', fmtDM(trainingCourseCost(m, scale)), year) : 'In diesem Jahr schon auf Fortbildung'}
                onClick={() => refresh(sendToCourse(g, m.id))}>Fortbildung</button>
              {confirm
                ? <button type="button" className="b3 b3-xl tr4-ghost ts-danger" onClick={() => { const t = dismiss(g, m.id); setSel(null); refresh(t); }}>{tt('Abfindung {0} zahlen', fmtDM(severanceOf(g, m)))}</button>
                : <button type="button" className="b3 b3-xl tr4-ghost" onClick={() => setConfirm(true)}><Icon name="close" size={20} />Entlassen</button>}
            </div>
          </PhotoStage>
        ) : (
          <PhotoStage src={photoFor(year, { press: ['trainer'] }, 'ts-vacant')} cap={roleName(cur?.role ?? 'cotrainer')}
            title={cur?.need ? 'Diese Stelle fehlt' : 'Stelle unbesetzt'}
            sub={<><span>{cur?.need ? (cur.role === 'cheftrainer' ? 'Ohne ihn leidet die Entwicklung deutlich.' : 'Für die Größe deines Vereins zu wenige.') : WHAT[cur?.role ?? ''] ?? ''}</span>{msg ? <> · <span className="ts-msg">{msg}</span></> : null}</>}>
            <div className="pk-actions">
              <button type="button" className="b3 b3-xl b3-primary" onClick={() => setMarket(cur?.role ?? 'all')}><Icon name="search" size={22} />Im Mitarbeitermarkt suchen</button>
            </div>
          </PhotoStage>
        )}
      </DashBox>

      <DashBox title="Wirkung" info="trainerniveau" right="Niveau des Trainerteams" className="ts-fx">
        <div className="tr4-figs">
          <div><span>Niveau</span><b>{Math.round(team.level)}</b><i>{tt('{0}. von {1}', out.rank, out.of)}</i></div>
          <div><span>Entwicklung</span><b>{dev >= 0 ? '+' : '−'}{Math.abs(dev)} %</b><i>{team.penalty < 0 ? 'Stellen fehlen' : 'durch das Trainerteam'}</i></div>
          <div><span>Gebremst</span><b>{out.limited.length}</b><i>Spieler</i></div>
        </div>
        <TrRows cols="minmax(0,1.2fr) minmax(0,1.4fr) 48px" rows={[
          { key: 'h', cells: [<span><span>Cheftrainer</span> <small className="tr4-dim">zählt 65 %</small></span>, <LevelBar v={team.head ? team.headLevel : 0} />, <b className="tr4-r">{team.head ? Math.round(team.headLevel) : '–'}</b>] },
          { key: 'a', cells: [<span><span>Co-Trainer</span> <small className="tr4-dim">zählt 35 %</small></span>, <LevelBar v={team.assistants.length ? team.assistLevel : 0} />, <b className="tr4-r">{team.assistants.length ? Math.round(team.assistLevel) : '–'}</b>] },
          { key: 'g', cells: [<span>Torhüter</span>, <LevelBar v={team.gkLevel} />, <b className="tr4-r">{Math.round(team.gkLevel)}</b>] },
          { key: 'l', cells: [<span>Feldspieler</span>, <LevelBar v={team.level} />, <b className="tr4-r">{Math.round(team.level)}</b>] },
        ]} />
        <div className="tr4-note"><span>Gebremst heißt: Das Potenzial eines Spielers liegt über dem Niveau der Trainer.</span> <button type="button" className="tr4-link" onClick={() => setTab('fx')}>Mehr</button></div>
      </DashBox>

      <DashBox title="Bald frei" right={tt(ending.length === 1 ? '{0} Vertrag' : '{0} Verträge', ending.length)} className="ts-ending">
        {ending.length ? (
          <TrRows cols="48px minmax(0,1fr) 150px" rows={ending.map(({ x, left }) => ({
            key: x.id, onClick: () => setSel(x.id), on: cur?.key === x.id, cells: [
              <StaffFace m={x} size={38} year={year} />,
              <span className="ts-who"><b>{x.name}</b><small><span>{roleName(x.roleId)}</span> · <span>{left <= 6 ? 'Vertrag läuft aus' : tt('noch {0} Monate', left)}</span></small></span>,
              <button type="button" className="tr4-fbtn wide" disabled={!!staffTalkBlocker(g, x, true)} onClick={(e) => { e.stopPropagation(); openContractScreen({ kind: 'staff', id: x.id }); }}>Verlängern</button>,
            ],
          }))} />
        ) : <div className="tr4-emptyslot">Alle Verträge laufen noch länger als ein Jahr.</div>}
        {later.length > 0 && <div className="tr4-note">{tt(later.length > 3 ? 'Später: {0} und {1} weitere' : 'Später: {0}', later.slice(0, 3).map((id) => tt('{0} (ab {1})', tr(roleName(id)), STAFF_BY_ID[id].unlockYear)).join(', '), later.length - 3)}</div>}
      </DashBox>

      {market && <StaffMarketModal g={g} role0={market} onClose={() => { setMarket(null); refresh(); }} />}
    </DashPage>
  );
}
