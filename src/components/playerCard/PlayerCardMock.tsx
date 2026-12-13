// MOCKUP (nur Mockup-Zweig): vier Varianten der Spieler-Infokarte mit fester Größe und drei
// festen Positionsplätzen. Aktiv über localStorage.pcMock = 'a' | 'b' | 'c' | 'd'.
import type { Club, Player } from '../../types';
import type { Game } from '../../game/state';
import { LeaderName } from '../player/LeaderMark';
import PlayerAvatar from '../PlayerAvatar';
import ClubCrest from '../ClubCrest';
import { NatFlag, NatName } from '../competition/CountryFlag';
import { ScoutStarBar } from '../../views/shared';
import { worldClubInfo } from '../../game/worldPool';
import { bestPositions, nationName } from '../player/profileData';
import { footLabel, utcDate } from '../player/shared';
import { CardAttributes } from './PlayerCardParts';
import { famSpan, ovSpan, shownPlayer, suitSpan } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { valueSpan, wageSpan } from '../../game/knownMoney';
import { EstMoney } from '../EstMoney';
import { famStyle, famView } from '../player/famView';
import { LevelBoxes } from '../../ui/StepBoxes';
import { fitness100, form100, freshness100, playerMorale100, statusLevel, statusWord } from '../status';
import { ROLE_DEF } from '../../engine/squadRoles';
import { roleDemandFor } from '../../game/squadRolesGame';
import { fmtGrade } from '../../engine/gradeScale';
import Icon from '../Icon';

type V = 'a' | 'b' | 'c' | 'd';
const ls = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

function roleText(g: Game | undefined, p: Player): string {
  if (!g) return '—';
  if (p.clubId === g.managedClubId) {
    if (p.isYouth) return 'Jugendspieler';
    return p.role ? ROLE_DEF[p.role.r].label : '—';
  }
  return ROLE_DEF[roleDemandFor(g, p, g.clubs[g.managedClubId]).base].label;
}

interface Avail { ok: boolean; word: string; detail: string }
function availOf(p: Player): Avail {
  if (ls('pcMockInj')) return { ok: false, word: 'Verletzt', detail: 'Muskelfaserriss · noch 18 Tage' };
  if (p.availability === 'injured') return { ok: false, word: 'Verletzt', detail: `${p.injury?.description ?? ''} · noch ${p.injury?.daysRemaining ?? '?'} Tage` };
  if (p.availability === 'ill') return { ok: false, word: 'Krank', detail: `noch ${p.injury?.daysRemaining ?? '?'} Tage` };
  if (p.availability === 'suspended') return { ok: false, word: 'Gesperrt', detail: `${p.suspensionMatches} Spiel${p.suspensionMatches === 1 ? '' : 'e'}` };
  return { ok: true, word: 'Einsatzbereit', detail: '' };
}

/** Drei feste Positionsplätze; leere Plätze bleiben als gestrichelter Rahmen stehen. */
function PosSlots({ p }: { p: Player }) {
  const best = bestPositions(p).slice(0, 3);
  return (
    <div className="pcm-slots">
      {[0, 1, 2].map((i) => {
        const b = best[i];
        if (!b) return <div key={i} className="pcm-slot empty"><span>–</span></div>;
        const f = famView(famSpan(p, b.pos));
        return (
          <div key={i} className={`pcm-slot pc-t-${f.tier}${f.unsure ? ' unsure' : ''}`} style={famStyle(f)}>
            <b>{b.pos}</b><span><EstValue s={suitSpan(p, b.pos)} color={false} /></span>
          </div>
        );
      })}
    </div>
  );
}

function Lv({ label, v, kind }: { label: string; v: number; kind: 'fitness' | 'frische' | 'moral' | 'form' }) {
  const l = statusLevel(kind, v);
  return <div className="pcm-lv"><span>{label}</span><LevelBoxes level={l} size="s" /><em>{statusWord(kind, l)}</em></div>;
}
function Zustand({ p }: { p: Player }) {
  return (
    <div className="pcm-zust">
      <Lv label="Fitness" kind="fitness" v={fitness100(p)} />
      <Lv label="Frische" kind="frische" v={freshness100(p)} />
      <Lv label="Moral" kind="moral" v={playerMorale100(p)} />
      <Lv label="Form" kind="form" v={form100(p)} />
    </div>
  );
}
function Row({ label, children, cls }: { label: string; children: React.ReactNode; cls?: string }) {
  return <div className={`pcm-row${cls ? ` ${cls}` : ''}`}><span>{label}</span><b>{children}</b></div>;
}
function Saison({ p, cells }: { p: Player; cells?: boolean }) {
  const s = p.seasonStats;
  const gk = p.naturalPosition === 'TW';
  const items: [string, React.ReactNode][] = [
    ['Einsätze', s?.appearances ?? 0],
    gk ? ['Zu null', s?.cleanSheets ?? 0] : ['Tore', s?.goals ?? 0],
    gk ? ['Gegentore', '–'] : ['Vorlagen', s?.assists ?? 0],
    ['Ø-Note', s?.ratedMatches ? fmtGrade(s.averageRating) : '–'],
  ];
  if (gk) items[2] = ['Elfer geh.', s?.penaltiesSaved ?? 0];
  if (cells) return <div className="pcm-cells">{items.map(([l, v]) => <div key={l} className="pcm-cell"><span>{l}</span><b>{v}</b></div>)}</div>;
  return <>{items.map(([l, v]) => <Row key={l} label={l}>{v}</Row>)}</>;
}
function satLevel(sat: number) { return Math.max(1, Math.min(5, Math.ceil(sat / 20))); }

export default function PlayerCardMock({ p: real, g, v }: { p: Player; g?: Game; v: V }) {
  const p = shownPlayer(g, real);
  const club: Club | undefined = g?.clubs[p.clubId];
  const world = !club && g && p.clubId ? worldClubInfo(g, p.clubId) : undefined;
  const clubName = club?.name ?? world?.name ?? 'Vereinslos';
  const role = roleText(g, p);
  const av = availOf(p);
  const nick = ls('pcMockNick');
  const sat = Math.round(p.contract.satisfaction ?? 60);
  const c = p.contract;

  const head = (
    <header className="pc-bar">
      <h2 className="pc-name">{p.shirtNumber ? <span className="pc-no">{p.shirtNumber}</span> : null}<LeaderName p={p}>{p.fullName}</LeaderName>
        <span className="pcm-nick">{nick ? `„${nick}“` : ''}</span></h2>
      <span className="pc-bar-right">{!av.ok && <span className="pcm-bad-tag"><Icon name="medCross" size={14} />{av.word}</span>}{role !== '—' && <>{role} · </>}{clubName}</span>
    </header>
  );
  const portrait = (w = 230) => (
    <div className="pc-portrait" style={{ width: w }}>
      {club && <span className="pc-crest"><ClubCrest club={club} size={104} /></span>}
      <span className="pc-face"><PlayerAvatar key={p.id} player={p} club={club} size={130} priority /></span>
    </div>
  );
  const K = ({ l, children, big }: { l: string; children: React.ReactNode; big?: boolean }) => (
    <div className="pc-k"><span>{l}</span><b className={big ? 'pc-ovr' : undefined}>{children}</b></div>
  );
  const ovr = <EstValue s={ovSpan(p)} />;
  const stars = <div className="pc-k"><span>Potenzial</span><ScoutStarBar p={p} g={g} size={19} /></div>;
  const nat = <span className="pc-nat"><NatFlag nat={p.nationality} height={15} /><NatName nat={p.nationality}>{nationName(p.nationality)}</NatName></span>;
  const money = (
    <>
      <Row label="Marktwert"><EstMoney s={valueSpan(g, real)} kind="price" /></Row>
      <Row label="Gehalt"><EstMoney s={wageSpan(g, real)} kind="wage" /></Row>
      <Row label="Vertrag bis">{utcDate(c.expiryDate)}</Row>
    </>
  );
  const availLine = (
    <div className={`pcm-avail${av.ok ? '' : ' bad'}`}><Icon name="medCross" size={18} /><b>{av.word}</b>{av.detail && <span>{av.detail}</span>}</div>
  );

  if (v === 'a') return (
    <div className="pc-card pcm pcm-a">
      {head}
      <section className="pcm-a-top">
        {portrait(210)}
        <div className="pcm-a-keys">
          <K l="Stärke" big>{ovr}</K>{stars}<K l="Alter">{p.age} Jahre</K>
          <K l="Nation">{nat}</K><K l="Fuß">{footLabel(p)}</K><K l="Größe">{p.height} cm</K>
        </div>
      </section>
      <section className="pcm-a-pos"><span className="pc-pl">Positionen</span><PosSlots p={p} />{availLine}</section>
      <div className="pc-boxhead">Fähigkeiten</div>
      <div className="pc-body pcm-attrs"><CardAttributes p={p} /></div>
      <div className="pc-boxhead">Saison, Zustand &amp; Vertrag</div>
      <section className="pcm-3col">
        <div><div className="pc-sh">Saison</div><Saison p={p} /></div>
        <div><div className="pc-sh">Zustand</div><Zustand p={p} /></div>
        <div><div className="pc-sh">Vertrag</div>{money}<div className="pcm-lv"><span>Zufrieden</span><LevelBoxes level={satLevel(sat)} size="s" /><em>{sat}</em></div></div>
      </section>
    </div>
  );

  if (v === 'b') return (
    <div className="pc-card pcm pcm-b">
      {head}
      <div className="pcm-b-wrap">
        <aside className="pcm-b-side">
          {portrait(230)}
          <div className="pcm-b-keys"><K l="Stärke" big>{ovr}</K>{stars}</div>
          <div className="pc-sh">Positionen</div>
          <PosSlots p={p} />
          <div className="pcm-b-facts">
            <Row label="Kaderstatus">{role}</Row>
            <Row label="Alter">{p.age} Jahre</Row>
            <Row label="Nation">{nat}</Row>
            <Row label="Fuß">{footLabel(p)}</Row>
            <Row label="Größe">{p.height} cm</Row>
          </div>
          {availLine}
        </aside>
        <div className="pcm-b-main">
          <div className="pc-boxhead">Fähigkeiten</div>
          <div className="pc-body pcm-attrs"><CardAttributes p={p} /></div>
          <div className="pc-boxhead">Saison &amp; Zustand</div>
          <section className="pcm-2col">
            <div><Saison p={p} cells /><div className="pcm-b-money">{money}</div></div>
            <div><Zustand p={p} /><div className="pcm-lv"><span>Zufrieden</span><LevelBoxes level={satLevel(sat)} size="s" /><em>{sat} mit dem Vertrag</em></div></div>
          </section>
        </div>
      </div>
    </div>
  );

  if (v === 'c') return (
    <div className="pc-card pcm pcm-c">
      {head}
      <section className="pcm-c-top">
        {portrait(210)}
        <div className="pcm-c-right">
          <div className="pcm-c-keys"><K l="Stärke" big>{ovr}</K>{stars}<K l="Alter">{p.age} Jahre</K><K l="Nation">{nat}</K></div>
          <div className="pcm-c-pos"><span className="pc-pl">Positionen</span><PosSlots p={p} /></div>
        </div>
      </section>
      <section className="pcm-band">
        <div className="pcm-cell"><span>Kaderstatus</span><b>{role}</b></div>
        <div className="pcm-cell"><span>Fuß</span><b>{footLabel(p)}</b></div>
        <div className="pcm-cell"><span>Größe</span><b>{p.height} cm</b></div>
        <div className="pcm-cell"><span>Einsätze</span><b>{p.seasonStats?.appearances ?? 0}</b></div>
        <div className="pcm-cell"><span>{p.naturalPosition === 'TW' ? 'Zu null' : 'Tore'}</span><b>{p.naturalPosition === 'TW' ? p.seasonStats?.cleanSheets ?? 0 : p.seasonStats?.goals ?? 0}</b></div>
        <div className="pcm-cell"><span>Ø-Note</span><b>{p.seasonStats?.ratedMatches ? fmtGrade(p.seasonStats.averageRating) : '–'}</b></div>
        <div className={`pcm-cell st${av.ok ? '' : ' bad'}`}><span>Status</span><b>{av.ok ? 'Fit' : av.word}</b></div>
      </section>
      <div className="pc-boxhead">Fähigkeiten</div>
      <div className="pc-body pcm-attrs"><CardAttributes p={p} /></div>
      <div className="pc-boxhead">Zustand &amp; Vertrag</div>
      <section className="pcm-2col">
        <div><Zustand p={p} /></div>
        <div>{money}<div className="pcm-lv"><span>Zufrieden</span><LevelBoxes level={satLevel(sat)} size="s" /><em>{sat}</em></div></div>
      </section>
    </div>
  );

  // d: Aufbau wie heute, nur feste Größe, drei Plätze, Kästchen statt grauer Kacheln
  return (
    <div className="pc-card pcm pcm-d">
      {head}
      <section className="pc-top">
        {portrait(230)}
        <div className="pc-keys">
          <K l="Stärke" big>{ovr}</K>{stars}<K l="Alter">{p.age} Jahre</K><K l="Nation">{nat}</K><K l="Fuß">{footLabel(p)}</K><K l="Größe">{p.height} cm</K>
        </div>
      </section>
      <section className="pcm-d-pos"><PosSlots p={p} /></section>
      <div className="pc-boxhead">Fähigkeiten</div>
      <div className="pc-body pcm-attrs"><CardAttributes p={p} /></div>
      <div className="pc-boxhead">Zustand &amp; Vertrag</div>
      <section className="pcm-2col">
        <div><Zustand p={p} /></div>
        <div>{money}<div className="pcm-lv"><span>Zufrieden</span><LevelBoxes level={satLevel(sat)} size="s" /><em>{sat}</em></div></div>
      </section>
    </div>
  );
}
