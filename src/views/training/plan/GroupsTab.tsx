// =============================================================================
// Training › Trainingsplan › Trainingsgruppen (Wahl Pascal 15.12.2026, Mockup
// training-mockups/runde3/trainingsgruppen/02 „Einstellungen in den Karten“):
// fünf Gruppenkarten (Torhüter, Abwehr, Mittelfeld, Angriff, Reha) mit Foto, Leitung,
// Härte, Schwerpunkt und Spielern; darunter „Woche gesamt“. Regeln: game/trainingGroups.ts.
// CSS: styles/28-training-groups.css.
// =============================================================================
import { useState } from 'react';
import { yearOf } from '../../../engine/economy';
import { SKILL_LABEL } from '../../../engine/staffSkills';
import { Game } from '../../../game/state';
import { ensureStaff } from '../../../game/staffGame';
import { slotInfo } from '../../../game/trainerTeam';
import {
  FOCUS_OPTIONS, GROUP_SIZE, GroupView, HARDNESS, Hardness, LOAD_WORD, TGroupId, groupViews, leadCandidates, learnWord,
  loadLevel, riskWord, setGroupFocus, setGroupHard, setGroupLead,
} from '../../../game/trainingGroups';
import { Screen } from '../../../shell/navigation';
import { DashBox, DashPage } from '../../../ui/DashPage';
import Seg from '../../../ui/Seg';
import Select from '../../../ui/Select';
import { photoFor } from '../../../ui/photo/PhotoKit';
import { photoClubColors } from '../../../data/clubPhotos';
import { pressPhoto } from '../../../data/pressPhotos';
import { squadOf } from '../../shared';
import { byPosition } from './model';

/** Fünf verschiedene Trainingsfotos der Epoche (fest je Gruppe). */
function groupPhotos(year: number): Record<TGroupId, string | null> {
  const colors = photoClubColors();
  const used = new Set<string>();
  const out = {} as Record<TGroupId, string | null>;
  for (const id of ['tw', 'abwehr', 'mittelfeld', 'angriff', 'reha'] as TGroupId[]) {
    let pick: string | null = null;
    for (let i = 0; i < 24; i++) {
      // Pressefotos mit passenden Trikots (oder ohne Mannschaftstrikots) und das Vereinsfarben-Foto.
      const src = colors ? pressPhoto(year, ['training'], `tr-grp|${id}|${i}`, colors) : photoFor(year, { press: ['training'] }, `tr-grp|${id}|${i}`);
      if (!src) break;
      pick ??= src;
      if (!used.has(src)) { pick = src; break; }
    }
    if (pick) used.add(pick);
    out[id] = pick;
  }
  return out;
}

function Load({ lvl }: { lvl: 0 | 1 | 2 }) {
  return <span className={`trg-load ld${lvl}`}><i />{LOAD_WORD[lvl]}</span>;
}

function GroupCard({ g, v, photo, chef, refresh, ledBy }: { g: Game; v: GroupView; photo: string | null; chef: string; refresh: () => void; ledBy: Map<string, string> }) {
  const cands = leadCandidates(g, v.id);
  const other = (id: string) => { const t = ledBy.get(id); return t && t !== v.title ? t : null; };
  const leadOpts = [
    ...cands.map(({ m, val }) => ({ value: m.id, text: m.name, label: <span className="trg-opt"><b translate="no">{m.name}</b><small><span>{SKILL_LABEL[v.skill]}</span> {val}{other(m.id) && <> · <span>{`leitet ${other(m.id)}`}</span></>}</small></span> })),
    { value: 'chef', text: chef, label: <span className="trg-opt"><b translate="no">{chef}</b><small>leitet nebenbei</small></span>, divider: cands.length > 0 },
  ];
  const trainees = v.players.filter((p) => !p.injury).length;
  const crowd = trainees > GROUP_SIZE;
  return (
    <div className={`trg-card trg-${v.id}`} data-group={v.id}>
      <i className="trg-photo" style={photo ? { backgroundImage: `url(${photo})` } : undefined} />
      <div className="trg-body">
        <div className="trg-n"><span>{v.players.length}</span><b>{v.title}</b></div>
        <div className="trg-mini">
          <span>Leitung</span>
          <Select size="s" value={v.lead?.id ?? 'chef'} options={leadOpts} onChange={(x) => { setGroupLead(g, v.id, x); refresh(); }} aria-label="Leitung" />
          <small className="trg-s">{v.lead ? <><span>{v.leadRole}</span> · <span>{SKILL_LABEL[v.skill]}</span> {v.leadVal}</> : 'Cheftrainer · leitet nebenbei'}</small>
        </div>
        <div className="trg-mini">
          <span>Härte</span>
          <Seg<Hardness> size="s" fill value={v.hard} options={HARDNESS.map((h) => ({ v: h.v, label: h.label }))}
            onChange={(h) => { setGroupHard(g, v.id, h); refresh(); }} aria-label="Härte" />
        </div>
        <div className="trg-mini">
          <span>Schwerpunkt</span>
          <Select size="s" value={v.focus} onChange={(f) => { setGroupFocus(g, v.id, f); refresh(); }} aria-label="Schwerpunkt"
            options={[{ value: '', label: 'Keiner' }, ...FOCUS_OPTIONS[v.id].map((f) => ({ value: f.k, label: f.label }))]} />
        </div>
        <div className="trg-mini trg-list">
          <span>Spieler{crowd && <em className="trg-crowd" title={`Mehr als ${GROUP_SIZE} Spieler je Trainer senken den Lernreiz.`}>{`über ${GROUP_SIZE} je Trainer`}</em>}</span>
          <div className="trg-names">
            {[...v.players].sort(byPosition).map((p) => (
              <span key={p.id} data-pid={p.id} className={p.injury ? 'inj' : undefined}>
                <b translate="no">{p.fullName}</b>{p.injury && <small>{`verletzt · ${p.injury.daysRemaining} Tage`}</small>}
              </span>
            ))}
            {!v.players.length && <span className="none">niemand</span>}
          </div>
        </div>
        <div className="trg-w">
          <span>{`Lernreiz ${learnWord(v.learn)}`}</span>
          <Load lvl={loadLevel(v.load)} />
          <span>{`Risiko ${riskWord(v.risk)}`}</span>
        </div>
      </div>
    </div>
  );
}

export function GroupsTab({ g, refresh }: { g: Game; refresh: () => void; onGoto?: (s: Screen) => void }) {
  const [, setTick] = useState(0);
  const redraw = () => { setTick((t) => t + 1); refresh(); };
  const views = groupViews(g, squadOf(g));
  const year = yearOf(g.calendar.currentDate);
  const photos = groupPhotos(year);
  const chefM = ensureStaff(g).find((m) => m.roleId === 'cheftrainer');
  const chef = chefM?.name ?? 'Du selbst';
  const ledBy = new Map(views.filter((v) => v.lead).map((v) => [v.lead!.id, v.title]));
  // Woche gesamt: nach Spielern im Training gewichtet.
  const w = views.map((v) => ({ v, n: v.players.filter((p) => !p.injury).length }));
  const total = w.reduce((a, x) => a + x.n, 0) || 1;
  const avg = (f: (v: GroupView) => number) => w.reduce((a, x) => a + f(x.v) * x.n, 0) / total;
  const own = views.filter((v) => v.lead).length;
  const without = views.filter((v) => !v.lead && v.players.length);
  const of = (h: Hardness) => views.filter((v) => v.hard === h).map((v) => v.title).join(', ');
  const loadSub = [of('hart') && `hart: ${of('hart')}`, of('schonen') && `schonen: ${of('schonen')}`].filter(Boolean).join(' · ') || 'alle Gruppen normal';
  const riskHigh = views.filter((v) => v.risk > 1.15 && v.players.length).map((v) => v.title).join(', ');
  const coFree = slotInfo(g, 'cotrainer').free > 0;
  return (
    <DashPage className="trg-page">
      <DashBox title="Trainingsgruppen" bare span={3} className="trg-strip-box">
        <div className="trg-strip">
          {views.map((v) => <GroupCard key={v.id} g={g} v={v} photo={photos[v.id]} chef={chef} refresh={redraw} ledBy={ledBy} />)}
        </div>
      </DashBox>
      <DashBox title="Woche gesamt" span={3} info="trainingsgruppen" right="aus allen Gruppen" className="trg-sum-box">
        <div className="trg-sum">
          <div><span>Lernreiz Ø</span><b>{learnWord(avg((v) => v.learn))}</b><small>{`${own} von ${views.length} Gruppen mit eigenem Trainer`}</small></div>
          <div><span>Belastung</span><b><Load lvl={loadLevel(avg((v) => v.load), true)} /></b><small>{loadSub}</small></div>
          <div><span>Verletzungsrisiko</span><b>{riskWord(avg((v) => v.risk), true)}</b><small>{riskHigh ? `erhöht: ${riskHigh}` : 'keine Gruppe erhöht'}</small></div>
          <div>
            <span>Ohne eigenen Trainer</span>
            <b className={without.length ? 'warn' : undefined}>{without.length ? without.map((v) => v.title).join(', ') : 'keine'}</b>
            <small>{without.length ? (coFree ? 'Cheftrainer leitet nebenbei – Co-Trainer-Stelle frei' : 'Cheftrainer leitet nebenbei') : 'Jede Gruppe hat einen eigenen Trainer'}</small>
          </div>
        </div>
      </DashBox>
    </DashPage>
  );
}
