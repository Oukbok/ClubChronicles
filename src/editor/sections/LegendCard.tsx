// =============================================================================
// Starspieler › Karteikarte (Umbau 12/2026, Mockup 2): Kopf mit Gesicht (ganzer Kopf),
// Name, Position, Land, Geburt, Sternen und Verein zum Spielstart; Reiter Person,
// Werte & Charakter, Laufbahn (Zeitleiste, LegendCareer.tsx) und Bilder.
// Für Tests: Wurzel `.ed-legend`, Reiter `.ed-ctab[data-tab]`, Felder `.ed-field`.
// =============================================================================
import type { ReactNode } from 'react';
import Icon from '../../components/Icon';
import { PosTag } from '../../components/PosBadge';
import { StarRating } from '../../components/StarRating';
import type { Dataset } from '../../data/dataset/schema';
import { FACE_OPTIONS } from '../../data/faceGroups';
import { LEGEND_COUNTRIES, LEGEND_TYPES, STAR_STEPS, legendGamePot, starPotRange, type LegendDef } from '../../data/legends';
import { ALL_POSITIONS, ATTRIBUTE_LABELS_DE, type AttributeKey } from '../../types';
import { attrKeyOf } from '../../data/attrNames';
import { ClubLabel, ClubPicker } from '../ClubPicker';
import { PhotoGallery, PhotoRightsNote } from '../PhotoGallery';
import { PortraitEditor } from '../PortraitEditor';
import { FieldForm, type Col } from '../TableEditor';
import { LegendCareer } from './LegendCareer';
import { legendPhotoSet } from './Photos';
import { clubAtStart, legendCountry, LegendFace, LegendFlag, legendFlag, shownNick, starNum, starWord } from './legendBits';

export type CardTab = 'person' | 'values' | 'career' | 'images';

const COUNTRY_OPTS = Object.entries(LEGEND_COUNTRIES).map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, undefined));
const POS_OPTS = (ALL_POSITIONS as string[]).map((x) => ({ value: x, label: x }));
/** Nebenpositionen als Kürzel, Hauptposition ausgenommen. */
const pos2Opts = (main: string) => (ALL_POSITIONS as string[]).filter((x) => x !== main).map((x) => ({ value: x, label: x }));
/** Fähigkeiten nach Namen sortiert; gespeichert wird der englische Schlüssel (Datensatz englisch, Wunsch Pascal). */
const ATTR_OPTS = (Object.keys(ATTRIBUTE_LABELS_DE) as AttributeKey[]).map((k) => ({ value: k, label: ATTRIBUTE_LABELS_DE[k] })).sort((a, b) => a.label.localeCompare(b.label, undefined));
const STAR_OPTS = STAR_STEPS.map((x) => ({ value: String(x), label: `${starWord(x)} Sterne` }));
const FOOT_OPTS = [{ value: 'right', label: 'rechts' }, { value: 'left', label: 'links' }, { value: 'both', label: 'beidfüßig' }];
const num = (key: string, label: string, hint?: string, step = 1): Col => ({ key, label, type: 'number', step, hint });

/** Abschnitt einer Karteikarte: Titel (klein, Großbuchstaben) + Inhalt. */
export function CardSec({ title, children }: { title: string; children: ReactNode }) {
  return <section className="ed-csec"><div className="ed-sec">{title}</div>{children}</section>;
}

/** Feld mit eigenem Bedienelement (gleiche Optik wie FieldForm). */
function Fld({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <div className="ed-field"><span className="ed-label">{label}</span>{children}{hint && <span className="ed-hint">{hint}</span>}</div>;
}

const birthText = (b: string) => (/^\d{4}-\d{2}-\d{2}$/.test(b) ? `${b.slice(8)}.${b.slice(5, 7)}.${b.slice(0, 4)}` : b);

export function LegendCard({ ds, l, tab, setTab, startYear, onChange, onCopy, onDelete }: {
  ds: Dataset; l: LegendDef; tab: CardTab; setTab: (t: CardTab) => void; startYear: number;
  onChange: () => void; onCopy: () => void; onDelete: () => void;
}) {
  if (!l.hidden) l.hidden = { consistency: 70, nerves: 70, injury: 30, tempo: 60, professionalism: 70, ambition: 70, adaptability: 60 };
  const obj = l as unknown as Record<string, unknown>;
  const photos = (ds.playerPhotos ?? []).find((x) => x.legendId === l.id);
  const nImg = (photos?.portrait ? 1 : 0) + (photos?.photos?.length ?? 0);
  const at = clubAtStart(l, startYear);
  const tabs: [CardTab, string, number | null][] = [['person', 'Person', null], ['values', 'Werte & Charakter', null], ['career', 'Laufbahn', l.career?.length ?? 0], ['images', 'Bilder', nImg]];
  return (
    <div className="ed-card2 ed-legend">
      <div className="ed-chead">
        <LegendFace ds={ds} l={l} size={78} />
        <div className="ed-chead-t">
          <div className="ed-chead-n">{shownNick(l) || `${l.firstName} ${l.lastName}`}{shownNick(l) && <span className="ed-chead-civil">{l.firstName} {l.lastName}</span>}</div>
          <div className="ed-chead-s">
            <PosTag pos={l.pos} />
            <span className="ed-land"><LegendFlag code={l.country} h={13} /> {legendCountry(l.country)}</span>
            <span>geb. {birthText(l.birth)}</span>
            {l.stars != null && <StarRating lo={starNum(l.stars)} hi={starNum(l.stars)} size={15} label="Sterne" plain />}
          </div>
          <div className="ed-chead-c">
            <span className="ed-chead-y">{startYear}</span>
            {at.id ? <ClubLabel ds={ds} id={at.id} size={20} sub={false} /> : <span className="ed-dim">{at.how === 'young' ? 'noch nicht im Profifußball' : at.how === 'end' ? 'Karriere schon beendet' : 'Verein nach den Regeln im Heimatland'}</span>}
            {at.how === 'fix' && <span className="ed-tag">fester Startverein</span>}
          </div>
        </div>
        <div className="ed-chead-a">
          <button type="button" className="ed-ib" title="Kopie anlegen" aria-label="Kopie anlegen" data-act="legend-copy" onClick={onCopy}><Icon name="copy" size={18} /></button>
          <button type="button" className="ed-ib danger" title="Starspieler löschen (Rückgängig mit Strg+Z)" aria-label="Löschen" data-act="legend-delete" onClick={onDelete}><Icon name="trash" size={18} /></button>
        </div>
      </div>
      <div className="ed-ctabs" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`ed-ctab ${tab === k ? 'on' : ''}`} data-tab={k} onClick={() => setTab(k)}>
            {label}{n != null && <em>{n}</em>}
          </button>
        ))}
      </div>
      <div className="ed-cbody" key={tab}>
        {tab === 'person' && <PersonTab ds={ds} l={l} obj={obj} onChange={onChange} />}
        {tab === 'values' && <ValuesTab l={l} obj={obj} onChange={onChange} />}
        {tab === 'career' && <LegendCareer ds={ds} l={l} startYear={startYear} onChange={onChange} />}
        {tab === 'images' && (
          <>
            <CardSec title="Spielerbild (Porträt)">
              <PhotoRightsNote />
              <PortraitEditor set={photos} ensure={() => legendPhotoSet(ds, l.id)} onChange={onChange} />
            </CardSec>
            <CardSec title="Fotos für Zeitung und Newscenter">
              <PhotoGallery set={photos} onChange={onChange} ensure={() => legendPhotoSet(ds, l.id)} />
            </CardSec>
          </>
        )}
      </div>
    </div>
  );
}

function PersonTab({ ds, l, obj, onChange }: { ds: Dataset; l: LegendDef; obj: Record<string, unknown>; onChange: () => void }) {
  const [lo, hi] = l.stars != null ? starPotRange(starNum(l.stars)) : [0, 0];
  return (
    <>
      <CardSec title="Person">
        <FieldForm obj={obj} onChange={onChange} cols={[
          { key: 'firstName', label: 'Vorname' }, { key: 'lastName', label: 'Nachname' },
          { key: 'nickname', label: 'Spitzname', optional: true, placeholder: () => 'automatisch', hint: 'ersetzt im Spiel Vor- und Nachname (Listen, Ticker, Presse); das Profil zeigt beide. Leer = automatisch (Brasilien, Portugal, Spanien wie bei erzeugten Spielern), „-“ = keiner. Nur erfundene Spitznamen' },
          { key: 'birth', label: 'Geburtsdatum', hint: 'JJJJ-MM-TT' },
          { key: 'country', label: 'Land', type: 'select', options: COUNTRY_OPTS },
          { key: 'face', label: 'Ethnie (verdeckt)', type: 'select', options: FACE_OPTIONS, optional: true, emptyLabel: 'automatisch', hint: 'bestimmt nur das Gesicht; leer = typisch fürs Land' },
          { key: 'id', label: 'ID', hint: 'Kleinbuchstaben, Ziffern, _ und -' },
        ]} />
      </CardSec>
      <CardSec title="Spiel">
        <FieldForm obj={obj} onChange={onChange} cols={[
          { key: 'pos', label: 'Position', type: 'select', options: POS_OPTS },
          { key: 'pos2', label: 'Weitere Positionen', type: 'multi', pick: 'checks', optional: true, options: pos2Opts(l.pos), hint: 'Positionen, die er außer seiner Hauptposition gut spielt' },
          { key: 'stars', label: 'Sterne', type: 'select', options: STAR_OPTS, hint: l.stars != null ? `Potenzial zum Karrierestart ${lo}–${hi} (dieser Eintrag ${legendGamePot(l)}); 5 = Jahrhunderttalent` : undefined },
          { key: 'type', label: 'Spielertyp', type: 'select', options: LEGEND_TYPES.map((t) => ({ value: t.id, label: t.label })) },
          { key: 'foot', label: 'Starker Fuß', type: 'select', options: FOOT_OPTS },
          num('height', 'Größe (cm)'),
          { key: 'parade', label: 'Paradewerte', type: 'multi', pick: 'chips', max: 2, optional: true, options: ATTR_OPTS, canon: attrKeyOf, hint: 'bis zu zwei Fähigkeiten, die 99 erreichen dürfen; leer = automatisch' },
          { key: 'strengths', label: 'Stärken', type: 'multi', pick: 'chips', optional: true, options: ATTR_OPTS, canon: attrKeyOf, hint: 'Fähigkeiten deutlich über seinem Niveau' },
          { key: 'weaknesses', label: 'Schwächen', type: 'multi', pick: 'chips', optional: true, options: ATTR_OPTS, canon: attrKeyOf, hint: 'Fähigkeiten deutlich unter seinem Niveau' },
        ]} />
      </CardSec>
      <CardSec title="Erscheinen im Spiel">
        <div className="ed-form">
          <Fld label="Startverein" hint={l.career?.length ? 'leer = Verein seiner Laufbahn zum Spielstart' : 'leer = nach den Regeln im Heimatland (Jugend nach Ausbildungsqualität, Profis nach Ruf)'}>
            <ClubPicker ds={ds} value={l.club} home={legendFlag(l.country)} act="legend-club" empty={l.career?.length ? 'Kein fester Startverein – nach Laufbahn' : 'Kein fester Startverein – nach Regeln'}
              onPick={(id) => { if (id) l.club = id; else delete l.club; onChange(); }} />
          </Fld>
        </div>
        <FieldForm obj={obj} onChange={onChange} cols={[
          { key: 'spawnYear', label: 'Erscheinungsjahr', type: 'number', optional: true, hint: 'leer = nach Alter; sonst am 1. Juli dieses Jahres (unter 18 in die Jugend, sonst als Profi)' },
          { key: 'since', label: 'Im Startverein seit', optional: true, hint: 'JJJJ-MM-TT; leer = passend zum Alter' },
          { key: 'clubIf.minRep', label: 'nur wenn Ansehen ≥', type: 'number', optional: true, hint: 'Ansehen des Vereins 0–100 im Erscheinungsjahr' },
          { key: 'clubIf.maxRep', label: 'nur wenn Ansehen ≤', type: 'number', optional: true },
          { key: 'clubIf.fallback', label: 'Sonst', type: 'select', optional: true, options: [{ value: 'random', label: 'zufälliger Verein' }, { value: 'wait', label: 'ein Jahr warten (bis 23)' }], hint: 'wenn der Verein die Bedingungen nicht erfüllt' },
          { key: 'clubIf.tier1', label: 'nur in der obersten Liga', type: 'bool' },
          { key: 'ownOk', label: 'auch beim Verein des Spielers', type: 'bool', hint: 'sonst nie als Profi zu deinem Verein' },
          { key: 'squad', label: 'Kaderspieler', type: 'bool', hint: 'echte Kader ab 2022: erscheint nur bei einem Spielstart, an dem ihn seine Laufbahn bei einem Verein führt' },
        ]} />
      </CardSec>
    </>
  );
}

/** Stärke je Saison (Feld `ratings`): ein Zahlenfeld je Saisonjahr, leer = aus Sternen und Alter. */
function RatingsForm({ l, onChange }: { l: LegendDef; onChange: () => void }) {
  const keys = Object.keys(l.ratings ?? {}).map(Number).filter(Number.isFinite);
  const from = Math.min(2022, ...keys), to = Math.max(2026, ...keys);
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const set = (y: number, v: string) => {
    const n = Math.round(Number(v));
    const r = { ...(l.ratings ?? {}) };
    if (v.trim() === '' || !Number.isFinite(n)) delete r[String(y)]; else r[String(y)] = Math.max(30, Math.min(99, n));
    if (Object.keys(r).length) l.ratings = r; else delete l.ratings;
    onChange();
  };
  return (
    <div className="ed-form ed-ratings">
      {years.map((y) => (
        <label key={y} className="ed-field" data-year={y}>
          <span className="ed-label">{`${y}/${String(y + 1).slice(2)}`}</span>
          <input className="ed-in num" type="number" min={30} max={99} defaultValue={l.ratings?.[String(y)] ?? ''} key={`${l.id}|${y}|${l.ratings?.[String(y)] ?? ''}`}
            onBlur={(e) => { if (e.target.value !== String(l.ratings?.[String(y)] ?? '')) set(y, e.target.value); }} />
        </label>
      ))}
    </div>
  );
}

function ValuesTab({ l, obj, onChange }: { l: LegendDef; obj: Record<string, unknown>; onChange: () => void }) {
  return (
    <>
      <CardSec title="Stärke je Saison (zum Saisonstart, leer = aus Sternen und Alter)">
        <RatingsForm l={l} onChange={onChange} />
      </CardSec>
      <CardSec title="Charakter (0–100)">
        <FieldForm obj={obj} onChange={onChange} cols={[
          num('hidden.professionalism', 'Professionalität'), num('hidden.ambition', 'Ehrgeiz'), num('hidden.adaptability', 'Anpassungsfähigkeit'),
          num('hidden.consistency', 'Konstanz'), num('hidden.nerves', 'Nervenstärke'),
        ]} />
      </CardSec>
      <CardSec title="Persönlichkeit (0–100)">
        <FieldForm obj={obj} onChange={onChange} cols={[
          num('persona.loyalitaet', 'Loyalität'), num('persona.geld', 'Geld'), num('persona.heimat', 'Heimatverbundenheit'),
          num('persona.abenteuer', 'Abenteuerlust'), num('persona.rampenlicht', 'Rampenlicht'), num('persona.familie', 'Familie'),
        ]} />
      </CardSec>
      <CardSec title="Körper und Entwicklung (0–100, im Spiel verdeckt)">
        <FieldForm obj={obj} onChange={onChange} cols={[num('hidden.injury', 'Verletzungsanfälligkeit', 'hoch = anfällig'), num('hidden.tempo', 'Entwicklungstempo')]} />
      </CardSec>
      <CardSec title="Karrierekurve">
        <FieldForm obj={obj} onChange={onChange} cols={[
          num('maturity', 'Frühreife', '−1 Spätentwickler … +1 früh fertig', 0.1),
          num('longevity', 'Langlebigkeit', '−1 früher Abbau … +1 spielt lange', 0.1),
        ]} />
      </CardSec>
    </>
  );
}
