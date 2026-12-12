import { useMemo, useRef, useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import Icon from '../../components/Icon';
import PlayerAvatar, { thumbSrc } from '../../components/PlayerAvatar';
import { managerFacePool, managerFaceSex, managerFacesOf, pickImage, seedFaceKey } from '../../components/faces/managerFaces';
import { loadImage, renderPortrait } from '../../editor/PortraitEditor';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { NATIONALITIES } from '../../data/countryFlags';
import { ManagerBackground, ManagerStyle, Player } from '../../types';
import { bgPointsOf } from '../../game/managerSkills/skills';
import Select from '../../ui/Select';
import {
  BG_DE, birthYearsFor, MONTHS, NewGameDraft, STYLE_DE, ageAtStart, allPreviewClubs, daysInMonth, draftFaceImage, fullName, managerFace,
} from './draft';

// Schritt 2: Charakter (nach dem Startjahr: Geburtsjahre und Vereinslisten richten sich danach) — Profilbild
// (Porträt + Galerie, eigenes Bild), Persönliches + Herkunft, Werdegang (= Fähigkeitspunkte, Wunsch Pascal 12.12.2026:
// nicht mehr Ruf – der Ruf entsteht im Spiel und steht in Privat › Karriere) und Spielstil.
const FLAG_OF: Record<string, string> = { Österreich: 'Oesterreich', Dänemark: 'Daenemark', Türkei: 'Tuerkei', Rumänien: 'Rumaenien' };

/** Fähigkeitspunkte je Werdegang (game/managerSkills/skills.ts BG_POINTS) und Stärken (game/private/privateState.ts). */
const BG_PERKS: Record<ManagerBackground, string[]> = {
  legend: ['Medien lieben dich', 'Großes Netzwerk'],
  ex_pro: ['Draht zur Mannschaft', 'Kennt die Kabine'],
  tactician: ['Taktik-Wissen', 'Gut vorbereitet'],
  youth_coach: ['Auge für Talente', 'Geduld mit Jungen'],
  rookie: ['Niemand erwartet etwas', 'Viel Luft nach oben'],
  outsider: ['Frischer Blick', 'Muss sich erst beweisen'],
};
/** Wo die Werdegang-Punkte gelten (feste Sätze für die Übersetzung; Werte in BG_POINTS). */
const BG_WHERE: Record<ManagerBackground, string> = {
  legend: 'Frei verteilbar',
  ex_pro: 'Frei verteilbar',
  tactician: 'Frei verteilbar',
  youth_coach: 'Frei verteilbar',
  rookie: 'Keine Punkte, 25 % mehr Erfahrung',
  outsider: 'Abzug von den Startpunkten',
};

const ClubSel = ({ value, onChange, exclude, label, year }: { value: string; onChange: (v: string) => void; exclude?: string; label: string; year: number }) => {
  const clubs = useMemo(() => allPreviewClubs(year), [year]);
  const sel = clubs.find((c) => c.id === value);
  return (
    <label className="ng-field">{label}
      <span className="ng-with-lead">
        {sel && <span className="ng-lead"><ClubCrest club={sel.club} size={26} /></span>}
        <Select className="ng-sel" size="l" value={value} onChange={(v) => onChange(v)}>
          <option value="">keiner</option>
          {clubs.filter((c) => c.id !== exclude).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </span>
    </label>
  );
};

/** Profilbild: großes Porträt + Galerie (Mockup 1, Wunsch Pascal 8.12.2026), Zufall und eigenes Bild.
 *  Über der Galerie die Wahl Mann/Frau, darunter 4 Zeilen à 5 Gesichter (Wunsch Pascal 12.12.2026). */
function FacePanel({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  const age = ageAtStart(d);
  const face = managerFace(d.avatarSeed, fullName(d)) as unknown as Player;
  const pool = useMemo(() => managerFacePool(), []);
  const sex = d.sex ?? managerFaceSex(d.faceKey) ?? 'm';
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const shown = managerFacesOf(pool, sex);
  const seedKey = seedFaceKey(d.avatarSeed, d.startYear, sex);
  // Seite wechseln: ein Gesicht der anderen Seite fällt weg, dann gilt das gewürfelte der neuen Seite.
  const pickSex = (s: 'm' | 'w') => set({ sex: s, ...(managerFaceSex(d.faceKey) && managerFaceSex(d.faceKey) !== s ? { faceKey: undefined } : {}) });
  const selected = d.faceUpload ? '' : d.faceKey || seedKey;
  const random = () => {
    const from = shown.length ? shown : pool;
    const others = from.filter((p) => p.key !== selected);
    const pick = (others.length ? others : from)[Math.floor(Math.random() * Math.max(1, others.length || from.length))];
    if (pick) set({ faceKey: pick.key, faceUpload: undefined });
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    try {
      const { img, url } = await loadImage(f);
      try { set({ faceUpload: renderPortrait({ img, zoom: 1, x: 0, y: 0 }) }); setErr(''); } finally { URL.revokeObjectURL(url); }
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <section className="ng-panel ng-face-panel">
      <div className="ng-face-top">
        <div className="ng-face-big"><PlayerAvatar player={{ ...face, age }} image={draftFaceImage(d)} size={222} staff year={d.startYear} priority /></div>
        <div className="ng-face-meta">
          <h3 className="ng-h">Dein Gesicht</h3>
          <b className="ng-face-name">{fullName(d) || 'Dein Name'}</b>
          <span className="ng-face-sub"><CountryFlag country={FLAG_OF[d.nationality] ?? d.nationality} height={16} /> {age} Jahre · {BG_DE[d.background].label}</span>
          <div className="ng-face-btns">
            <button type="button" className="ng-btn ghost" onClick={random}><Icon name="dice" size={18} /> Zufall</button>
            <button type="button" className="ng-btn ghost" onClick={() => file.current?.click()}><Icon name="upload" size={18} /> Eigenes Bild</button>
            {d.faceUpload && <button type="button" className="ng-btn ghost square" aria-label="Eigenes Bild entfernen" title="Eigenes Bild entfernen" onClick={() => set({ faceUpload: undefined })}><Icon name="close" size={18} /></button>}
          </div>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void upload(f); }} />
          <p className={`ng-note ng-face-note${err ? ' err' : ''}`}>{err || (d.faceUpload ? 'Eigenes Bild – wird mittig im Kopfformat zugeschnitten.' : 'Frisur und Bart gehen mit der Zeit, ab 2030 wirst du mit deinem Bild älter.')}</p>
        </div>
      </div>
      <div className="ng-face-pick">
        <div className="ng-h-row"><h3 className="ng-h">Auswahl</h3><span className="ng-face-count">{shown.length} Gesichter</span></div>
        <div className="ng-seg small ng-face-dec">
          {([['m', 'Mann'], ['w', 'Frau']] as const).map(([k, label]) => (
            <button key={k} type="button" className={sex === k ? 'on' : ''} onClick={() => pickSex(k)}>{label}</button>
          ))}
        </div>
        <div className="ng-face-grid">
          {shown.map((p) => {
            const img = pickImage(p.key, age, d.startYear);
            return (
              <button key={p.key} type="button" className={`ng-face-cell${p.key === selected ? ' on' : ''}`} aria-label={`Gesicht ${p.nr}`}
                onClick={() => set({ faceKey: p.key, faceUpload: undefined })}>
                {img && <img src={thumbSrc(img.src)} alt="" loading="lazy" decoding="async" draggable={false} />}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function StepCharacter({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  return (
    <div className="ng-char">
      <FacePanel d={d} set={set} />

      <section className="ng-panel">
        <h3 className="ng-h">Persönliches</h3>
        <div className="ng-grid2">
          <label className="ng-field">Vorname
            <input className="ng-input" autoFocus value={d.firstName} maxLength={24} placeholder="z. B. Max" onChange={(e) => set({ firstName: e.target.value })} />
          </label>
          <label className="ng-field">Nachname
            <input className="ng-input" value={d.lastName} maxLength={28} placeholder="z. B. Mustermann" onChange={(e) => set({ lastName: e.target.value })} />
          </label>
        </div>
        <div className="ng-field">Geburtsdatum
          <div className="ng-date">
            <Select className="ng-sel" size="l" value={d.birthDay} onChange={(v) => set({ birthDay: +v })}>
              {Array.from({ length: daysInMonth(d.birthYear, d.birthMonth) }, (_, i) => <option key={i} value={i + 1}>{i + 1}.</option>)}
            </Select>
            <Select className="ng-sel" size="l" value={d.birthMonth} onChange={(v) => set({ birthMonth: +v })}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </Select>
            <Select className="ng-sel" size="l" value={d.birthYear} onChange={(v) => set({ birthYear: +v })}>
              {birthYearsFor(d.startYear).map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
        </div>
        <h3 className="ng-h ng-h-gap">Herkunft</h3>
        <div className="ng-grid2">
          <label className="ng-field">Nationalität
            <span className="ng-with-lead"><span className="ng-lead"><CountryFlag country={FLAG_OF[d.nationality] ?? d.nationality} height={16} /></span>
              <Select className="ng-sel" size="l" value={d.nationality} onChange={(v) => set({ nationality: v })}>
                {NATIONALITIES.map((n) => <option key={n} value={n}>{n}</option>)}
              </Select></span>
          </label>
          <label className="ng-field">Zweite Nationalität
            <Select className="ng-sel" size="l" value={d.nationality2} onChange={(v) => set({ nationality2: v })}>
              <option value="">keine</option>
              {NATIONALITIES.filter((n) => n !== d.nationality).map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          </label>
          <ClubSel year={d.startYear} label="Herzensverein" value={d.favoriteClubId} onChange={(v) => set({ favoriteClubId: v })} exclude={d.avoidClubId} />
          <ClubSel year={d.startYear} label="Niemals trainieren würde ich" value={d.avoidClubId} onChange={(v) => set({ avoidClubId: v })} exclude={d.favoriteClubId} />
        </div>
        <h3 className="ng-h ng-h-gap">Spielidee</h3>
        <div className="ng-seg">
          {(Object.keys(STYLE_DE) as ManagerStyle[]).map((s) => (
            <button key={s} type="button" className={d.style === s ? 'on' : ''} onClick={() => set({ style: s })}>{STYLE_DE[s]}</button>
          ))}
        </div>
        <p className="ng-note ng-push">Herzensverein, „Niemals“-Verein und Spielidee stehen in deinem Profil. Den „Niemals“-Verein bietet dir im Karrieremodus keiner an. Die Taktik stellst du im Spiel selbst ein.</p>
      </section>

      <section className="ng-panel">
        <h3 className="ng-h">Werdegang · Fähigkeitspunkte</h3>
        <div className="ng-bgcards">
          {(Object.keys(BG_DE) as ManagerBackground[]).map((b) => (
            <button key={b} type="button" data-bg={b} className={`ng-bgcard ${d.background === b ? 'on' : ''}`} onClick={() => set({ background: b })}>
              <span className="ng-bgcard-rep">{bgPointsOf(b).n > 0 ? `+${bgPointsOf(b).n}` : bgPointsOf(b).n < 0 ? `−${-bgPointsOf(b).n}` : '±0'}<small>Punkte</small></span>
              <span className="ng-bgcard-txt"><b>{BG_DE[b].label}</b><small>{BG_DE[b].desc}</small>
                <em className="ng-bgcard-where">{BG_WHERE[b]}</em>
                <em>{BG_PERKS[b].join(' · ')}</em></span>
            </button>
          ))}
        </div>
        <div className="ng-rep-help">
          <h3 className="ng-h">Was der Werdegang bringt</h3>
          <p>Dein Werdegang gibt dir Fähigkeitspunkte zusätzlich zu den Punkten der Schwierigkeit. Du verteilst sie im nächsten Schritt auf deine Fähigkeiten wie Training, Taktik oder Verhandlung. Alle Punkte sind frei verteilbar.</p>
          <p>Deinen Ruf wählst du nicht. Er beginnt nach der Größe deines Vereins und wächst mit Erfolgen. Du siehst ihn unter Privat › Karriere. Er bestimmt, wer dir Angebote macht, und hilft in Verhandlungen, wirkt aber nicht auf deine Fähigkeiten.</p>
        </div>
      </section>
    </div>
  );
}
