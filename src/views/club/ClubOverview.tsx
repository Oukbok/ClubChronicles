// =============================================================================
// Verein › Verein im Foto-Stil (Wahl Pascal 13.12.2026, Mockup runde3/runde2 Verein 02
// „Gelände als Fotokacheln“): links der Vereinsausweis über beide Reihen (Zeilen füllen die Box,
// darunter Rechtsform & Anteile), oben rechts das Stadion als Fotobühne, darunter das Vereinsgelände
// als Fotokacheln mit Stufen und die Fans mit Kennzahlen und den meisten Zuschauern.
// CSS: styles/28-club-overview.css
// =============================================================================
import type { ReactNode } from 'react';
import { requestGrounds } from '../../ui/groundsRequest';
import ClubCrest from '../../components/ClubCrest';
import { ClubLink } from '../../components/club/ClubLink';
import { STAFF_BY_ID, staffMonthlyTotal } from '../../data/staff';
import { stadiumKindOf, stadiumPhoto } from '../../data/prematchImages';
import type { NewsKind } from '../../data/newsPhotos';
import type { PressMotif } from '../../data/pressPhotos';
import { economyScale, yearOf } from '../../engine/economy';
import { PHILOSOPHY_LABEL } from '../../engine/environment';
import { expectedAttendance, expectedAttendanceRate } from '../../engine/finances';
import { FACILITIES, facilityAvailable, MAX_LEVEL } from '../../engine/infrastructure';
import { priceOf, seatPriceScale } from '../../engine/seating';
import { extrasOf } from '../../engine/stadiumExtras';
import { clubMgmt } from '../../game/clubMgmt';
import { ensureEnvironment } from '../../game/environmentGame';
import { rivalViews } from '../../game/rivalryGame';
import type { Game } from '../../game/state';
import type { Screen } from '../../shell/navigation';
import { DashBox, DashPage } from '../../ui/DashPage';
import { fmtDMfull, fmtRep, fmtStaffWageShort } from '../../ui/format';
import { PhotoCard, PhotoFigure, PhotoStage, photoFor } from '../../ui/photo/PhotoKit';
import type { ClubMotif } from '../../data/clubPhotos';
import { CorporateBox } from '../finance/businessBoxes';
import { decSep, t as tt, tr } from '../../i18n';

const FAC_SHORT: Record<string, string> = {
  stadium: 'Stadion', trainingCenter: 'Training', youthAcademy: 'Akademie', medical: 'Medizin', merchandising: 'Fanshop',
  catering: 'Catering', rehaCenter: 'Reha', nlz: 'Nachwuchs', performanceCenter: 'Leistung', dataCenter: 'Daten',
};
const FAC_PHOTO: Record<string, { press?: PressMotif[]; news?: NewsKind[]; club?: ClubMotif[] }> = {
  stadium: { news: ['construction'], press: ['stadion'] }, trainingCenter: { press: ['training'] }, youthAcademy: { club: ['youth'], news: ['academy'] },
  medical: { news: ['medical'] }, merchandising: { club: ['shop'], news: ['marketing'] }, catering: { news: ['fan-relations'] },
  rehaCenter: { press: ['verletzung'] }, nlz: { press: ['nachwuchs'] }, performanceCenter: { press: ['training'] }, dataCenter: { news: ['scouting'] },
};

const moodWord = (m: number) => (m >= 70 ? 'begeistert' : m >= 45 ? 'zufrieden' : m >= 25 ? 'unruhig' : 'verärgert');
const de = (n: number) => n.toLocaleString('de-DE');

export function VereinDashboard({ g, onGoto, onChange, onOpenKits }: { g: Game; onGoto: (s: Screen) => void; onChange: () => void; onOpenKits?: () => void }) {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(g.calendar.currentDate);
  const env = ensureEnvironment(g);
  const infra = club.infrastructure as unknown as Record<string, number>;
  const hired = clubMgmt(g).hiredStaff ?? [];
  const staff = hired.map((id) => STAFF_BY_ID[id]).filter(Boolean);
  const staffCost = staffMonthlyTotal(hired, economyScale(year));
  const facs = FACILITIES.filter((f) => facilityAvailable(f, year));
  const full = facs.filter((f) => (infra[f.key] ?? 0) >= MAX_LEVEL).length;
  const rival = rivalViews(g)[0];
  const home = g.fixtures.filter((m) => m.homeClubId === club.id && m.result);
  const avgAtt = home.length ? Math.round(home.slice(-6).reduce((s, m) => s + m.result!.attendance, 0) / Math.min(6, home.length)) : expectedAttendance(club, undefined, year);
  const rate = Math.round(expectedAttendanceRate(club, undefined, year) * 100);
  const cap = club.stadium.capacity;
  const top = [...home].sort((a, b) => b.result!.attendance - a.result!.attendance).slice(0, 5);
  const mood = Math.round(env.fanMood);
  const trend = env.memberTrend * 1200;
  const groups = env.scene?.groups.length ?? 0;

  const rows: [string, ReactNode][] = [
    ['Vereinsfarben', <span key="c" className="dswatch"><i style={{ background: club.colors.primary }} /><i style={{ background: club.colors.secondary }} /></span>],
    ['Ansehen', tt('{0} von 100', fmtRep(club.reputation))],
    ['Mitglieder', de(env.members)],
    ['Stadion', club.stadium.name],
    ['Mitarbeiter', staff.length ? tt('{0} Stellen · {1}', staff.length, tr(fmtStaffWageShort(staffCost))) : 'keine angestellt'],
    ['Vorstandsziel', club.boardExpectation || '–'],
    ['Leitbild der Fans', PHILOSOPHY_LABEL[env.philosophy]],
    ['Rivale', rival ? <ClubLink key="r" id={rival.clubId}>{rival.name}</ClubLink> : 'noch keiner'],
  ];

  return (
    <DashPage className="cov-page">
      <DashBox title="Vereinsausweis" rows={2} info="ansehen" className="cov-id">
        <div className="cov-head">
          <ClubCrest club={club} size={96} />
          <div><b><ClubLink id={club.id}>{club.name}</ClubLink></b><span>{club.city} · {tt('seit {0}', club.founded)}</span></div>
        </div>
        <div className="cov-rows">
          {rows.map(([k, v]) => <div key={k} className="cov-row"><span>{k}</span><b>{v}</b></div>)}
        </div>
        <div className="dsec">Rechtsform & Anteile</div>
        <CorporateBox g={g} onChange={onChange} inline />
        {/* Trikots & Wappen gestalten (Wunsch Pascal 6.12.2026: hier statt „Editor“ im Zahnrad-Menü) */}
        {onOpenKits && <div className="cov-btns"><button type="button" className="b3" onClick={onOpenKits}>Trikots & Wappen gestalten</button></div>}
      </DashBox>

      <DashBox title="Stadion" bare span={2} className="pk-box cov-stadium" onClick={() => onGoto('stadium')}>
        <PhotoStage src={stadiumPhoto(stadiumKindOf(cap, extrasOf(club, year).track, year), year)} shade="left"
          cap={club.stadium.name} title={tt('{0} Plätze', de(cap))}>
          <div className="pk-figs">
            <PhotoFigure label="Auslastung" value={`${rate} %`} />
            <PhotoFigure label="Ø Zuschauer" value={de(avgAtt)} />
            <PhotoFigure label="Stehplatz" value={fmtDMfull(priceOf(club, 'steh', year) * seatPriceScale(club, year))} />
            <PhotoFigure label="Zustand" value={Math.round(club.stadium.condition)} />
          </div>
        </PhotoStage>
      </DashBox>

      <DashBox title="Vereinsgelände" info="einrichtungen" onTitle={() => { requestGrounds(); onGoto('stadium'); }} right={tt('{0} von {1} voll ausgebaut', full, facs.length)} className="cov-fac">
        <div className="cov-tiles" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.ceil(facs.length / 2))}, minmax(0, 1fr))` }}>
          {facs.map((f) => {
            const lv = infra[f.key] ?? 0;
            return (
              <PhotoCard key={f.key} src={photoFor(year, FAC_PHOTO[f.key] ?? { news: ['construction'] }, `fac|${f.key}`)} title={FAC_SHORT[f.key] ?? f.name}
                tag={`${lv}/${MAX_LEVEL}`} dim={lv < MAX_LEVEL} onClick={() => { requestGrounds(); onGoto('stadium'); }} className="cov-tile">
                <span className="cov-steps">{Array.from({ length: MAX_LEVEL }, (_, i) => <i key={i} className={i < lv ? 'on' : ''} />)}</span>
              </PhotoCard>
            );
          })}
        </div>
      </DashBox>

      <DashBox title="Fans" info="fanStimmung" onTitle={() => onGoto('fans')} right="Heimspiele" className="cov-fans">
        <div className="cov-figs">
          <div><span>Ø Zuschauer</span><b>{de(avgAtt)}</b><i>{tt('{0} % Auslastung', rate)}</i></div>
          <div><span>Mitglieder</span><b>{de(env.members)}</b><i>{`${trend >= 0 ? '+' : '−'}${Math.abs(trend).toFixed(1).replace('.', decSep())} % im Jahr`}</i></div>
          <div><span>Stimmung</span><b>{moodWord(mood)}</b><i>{tt('{0} von 100', mood)}</i></div>
        </div>
        <div className="dsec">Meiste Zuschauer gegen</div>
        <div className="cov-top">
          {top.length ? top.map((m) => {
            const opp = g.clubs[m.awayClubId];
            const att = m.result!.attendance;
            return (
              <div key={m.id} className="cov-top-row">
                <span className="cov-club">{opp && <ClubCrest club={opp} size={26} />}<span>{opp?.name ?? '—'}</span></span>
                <span className="cov-bar"><i style={{ width: `${Math.min(100, (att / Math.max(1, cap)) * 100)}%` }} /></span>
                <b>{de(att)}</b>
              </div>
            );
          }) : <div className="dnote">Noch kein Heimspiel in dieser Saison.</div>}
        </div>
        <div className="cov-row"><span>Fangruppen in der Kurve</span><b>{groups}</b></div>
      </DashBox>
    </DashPage>
  );
}
