// =============================================================================
// Vereine › Karteikarte (Umbau 12/2026): Kopf mit Wappen, Name (wie im Spiel, in
// Landessprache), Land, Stadt, Liga der gewählten Saison; Reiter Verein / Ligen /
// Wappen & Trikots. Jedes Land gleich: Stadion, Plätze und Gründung für jeden Verein
// (`RealClub.founded/stadium/capacity`); Deutschland/DDR zusätzlich die Startaufstellung 1975/76.
// Für Tests: Wurzel `.ed-clubcard`, Reiter `.ed-ctab[data-tab]`, Felder `.ed-field`, Titel `.ed-chead-n`.
// =============================================================================
import { useState, type ReactNode } from 'react';
import ClubCrest from '../../../components/ClubCrest';
import Icon from '../../../components/Icon';
import { CountryFlag } from '../../../components/competition/CountryFlag';
import type { Dataset } from '../../../data/dataset/schema';
import { realClubName } from '../../../data/world/index';
import { COUNTRY_BY_CC, seasonLabelOf } from '../../../data/world/countries';
import { FieldForm, type Col } from '../../TableEditor';
import Select from '../../../ui/Select';
import { LOOK_SIDES, SEAT_COLORS, TEXT_MAX, TEXT_SIDES, cleanText, seatHex } from '../../../engine/stadiumLook';
import type { BlockSide, StadiumLook } from '../../../types';
import { standardDataset } from '../../clubMirror';
import { ClubKits } from '../ClubKits';
import { CrestEras } from '../CrestEras';
import { CardSec } from '../LegendCard';
import { crestOf } from './ClubList';
import { ClubSeasons } from './ClubSeasons';
import {
  cityOf, colorsOf, isBuiltinId, renameId, setStart, startLists, shortOf, shownName, START_SLOTS, tierIn, tierName,
  type ClubRow, type StartKey,
} from './model';

export type ClubTab = 'club' | 'leagues' | 'images';
const SLUG = /^[a-z0-9][a-z0-9_-]*$/;

type View = { name: string; short: string; city: string; primary: string; secondary: string; founded?: number; stadium?: string; capacity?: number; level?: number };

export function viewOf(r: ClubRow): View {
  const c = colorsOf(r), o = r.start?.obj;
  return {
    name: shownName(r), short: shortOf(r), city: cityOf(r), primary: c.primary, secondary: c.secondary,
    founded: r.rc?.founded ?? o?.founded, stadium: r.rc?.stadium ?? o?.stadium, capacity: r.rc?.capacity ?? o?.capacity,
    level: o?.reputation ?? o?.strength,
  };
}

/** Geänderte Felder der Ansicht in Weltdaten und (falls vorhanden) Startverein schreiben. */
export function writeBack(r: ClubRow, v: View, v0: View): void {
  const rc = r.rc, o = r.start?.obj;
  if (v.name !== v0.name) {
    if (rc) {
      // Eingebaute Umbenennungen (z. B. Karl-Marx-Stadt → Chemnitz) gelten nur für den eingebauten Namen.
      const std = standardDataset().worldData?.[r.cc]?.clubs.find((c) => c.id === r.id);
      if (rc.rename && JSON.stringify(rc.rename) === JSON.stringify(std?.rename)) delete rc.rename;
      rc.name = v.name;
    }
    if (o) o.name = v.name;
  }
  if (v.short !== v0.short) { if (rc) rc.short = v.short; if (o) { if (o.short != null) o.short = v.short; else o.shortName = v.short; } }
  if (v.city !== v0.city) { if (rc) rc.city = v.city; if (o) o.city = v.city; }
  if (v.primary !== v0.primary || v.secondary !== v0.secondary) {
    const col = { primary: v.primary, secondary: v.secondary };
    if (rc) rc.colors = col;
    if (o) { if (o.colors) o.colors = { ...col }; else { o.primary = col.primary; o.secondary = col.secondary; } }
  }
  for (const k of ['founded', 'stadium', 'capacity'] as const) {
    if (v[k] === v0[k]) continue;
    const raw = v[k] as unknown;
    const val = raw === '' || raw == null ? undefined : raw;
    if (rc) { if (val == null) delete rc[k]; else (rc as unknown as Record<string, unknown>)[k] = val; }
    // Startverein der 1. Liga braucht immer einen Wert (Rückfall wie bei neuen Vereinen).
    if (o && r.start?.key === 'tier1') (o as unknown as Record<string, unknown>)[k] = val ?? (k === 'founded' ? 1900 : k === 'stadium' ? `Stadion ${v.city}` : 25000);
  }
  if (v.level !== v0.level && o) { if (r.start?.key === 'tier1') o.reputation = v.level ?? 60; else o.strength = v.level ?? 56; }
}

/** Feld mit eigenem Bedienelement (gleiche Optik wie FieldForm). */
function Fld({ label, hint, wide, children }: { label: string; hint?: ReactNode; wide?: boolean; children: ReactNode }) {
  return <div className={`ed-field${wide ? ' ed-wide' : ''}`}><span className="ed-label">{label}</span>{children}{hint && <span className="ed-hint">{hint}</span>}</div>;
}

export function ClubCard({ ds, r, year, tab, setTab, onChange, onDelete, onRenamed }: {
  ds: Dataset; r: ClubRow; year: number; tab: ClubTab; setTab: (t: ClubTab) => void;
  onChange: () => void; onDelete: () => void; onRenamed: (id: string) => void;
}) {
  const def = COUNTRY_BY_CC[r.cc];
  const e = ds.worldData?.[r.cc];
  const at = tierIn(e?.seasons[year], r.id);
  const nSeasons = Object.values(e?.seasons ?? {}).filter((row) => tierIn(row, r.id).tier).length;
  const nImg = (ds.crests?.[r.id] ? 1 : 0) + (ds.crestEras?.[r.id]?.length ?? 0) + Object.keys(ds.kits?.[r.id] ?? {}).length;
  const tabs: [ClubTab, string, number | null][] = [['club', 'Verein', null], ['leagues', 'Ligen', nSeasons], ['images', 'Wappen & Trikots', nImg]];
  const preview = crestOf(ds, r);
  return (
    <div className="ed-card2 ed-clubcard">
      <div className="ed-chead">
        <span className="ed-chead-crest"><ClubCrest club={preview} size={64} /></span>
        <div className="ed-chead-t">
          <div className="ed-chead-n">{shownName(r) || '–'}</div>
          <div className="ed-chead-s">
            <span className="ed-land"><CountryFlag country={def?.key ?? ''} height={13} noLink /> {def?.name ?? r.cc}</span>
            {cityOf(r) && <span>{cityOf(r)}</span>}
            {shortOf(r) && <span className="ed-tag">{shortOf(r)}</span>}
          </div>
          <div className="ed-chead-c">
            <span className="ed-chead-y">{seasonLabelOf(year)}</span>
            {at.tier ? <span>{tierName(r.cc, at.tier, year, e)}, Platz {at.place}</span> : <span className="ed-dim">keine Liga in den Daten</span>}
            {r.start && <span className="ed-tag">Start 1975/76: {START_SLOTS[r.cc]?.find((s) => s.key === r.start!.key)?.label}</span>}
          </div>
        </div>
        <div className="ed-chead-a">
          <button type="button" className="ed-ib danger" title="Verein löschen (Rückgängig mit Strg+Z)" aria-label="Löschen" data-act="club-delete" onClick={onDelete}><Icon name="trash" size={18} /></button>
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
        {tab === 'club' && <ClubTabBody ds={ds} r={r} onChange={onChange} onRenamed={onRenamed} />}
        {tab === 'leagues' && <ClubSeasons ds={ds} r={r} onChange={onChange} />}
        {tab === 'images' && (
          <>
            <CardSec title="Wappen"><CrestEras ds={ds} club={preview} onChange={onChange} /></CardSec>
            <CardSec title="Trikots"><ClubKits ds={ds} club={preview} onChange={onChange} /></CardSec>
          </>
        )}
      </div>
    </div>
  );
}

function ClubTabBody({ ds, r, onChange, onRenamed }: { ds: Dataset; r: ClubRow; onChange: () => void; onRenamed: (id: string) => void }) {
  const v0 = viewOf(r);
  const v = { ...v0 } as Record<string, unknown>;
  const commit = () => { writeBack(r, v as View, v0); onChange(); };
  const tier1 = r.start?.key === 'tier1';
  const stadiumOk = !!r.rc || tier1;
  const builtinName = r.rc && r.rc.name !== v0.name ? r.rc.name : null;
  const slots = START_SLOTS[r.cc];
  return (
    <>
      <CardSec title="Verein">
        <FieldForm obj={v} onChange={commit} cols={[
          { key: 'name', label: 'Name', hint: builtinName ? `im Spiel in Landessprache; Grundname im Datensatz „${builtinName}“` : undefined },
          { key: 'short', label: 'Kürzel', hint: 'drei Buchstaben, z. B. für Tabellen' },
          { key: 'city', label: 'Stadt' },
          { key: 'primary', label: 'Farbe 1', type: 'color' },
          { key: 'secondary', label: 'Farbe 2', type: 'color' },
          ...(stadiumOk ? [{ key: 'founded', label: 'Gegründet', type: 'number', optional: !tier1, placeholder: () => 'unbekannt' } as Col] : []),
        ]} />
        <IdField ds={ds} r={r} onChange={onChange} onRenamed={onRenamed} />
      </CardSec>
      {stadiumOk && (
        <CardSec title="Stadion">
          <FieldForm obj={v} onChange={commit} cols={[
            { key: 'stadium', label: 'Stadion', optional: !tier1, placeholder: () => `Stadion ${v0.city}`, hint: tier1 ? undefined : 'leer = „Stadion <Stadt>“' },
            { key: 'capacity', label: 'Plätze', type: 'number', optional: !tier1, hint: tier1 ? undefined : 'leer = nach Ansehen' },
          ]} />
          <div className="ed-hint">Gilt, wenn der Verein im Land deines Vereins spielt (Startland beim neuen Spiel). Im Ausland zählen nur Name, Farben, Wappen und Trikots.</div>
        </CardSec>
      )}
      {r.rc && <LookSec r={r} colors={{ primary: v0.primary, secondary: v0.secondary }} onChange={onChange} />}
      {r.rc && <RenameList r={r} onChange={onChange} />}
      {slots ? (
        <CardSec title="Startaufstellung 1975/76">
          <div className="ed-start-pick" role="radiogroup">
            {[{ key: '', label: 'nicht dabei' }, ...slots].map((s) => (
              <button key={s.key} type="button" role="radio" aria-checked={(r.start?.key ?? '') === s.key} className={`rad ${(r.start?.key ?? '') === s.key ? 'on' : ''}`}
                data-act="club-start" data-value={s.key} onClick={() => { setStart(ds, r, (s.key || null) as StartKey | null); onChange(); }}>{s.label}</button>
            ))}
          </div>
          {r.start && (
            <FieldForm obj={v} onChange={commit} cols={[
              { key: 'level', label: tier1 ? 'Ansehen' : 'Stärke', type: 'number', hint: tier1 ? '1–99: höher = stärkerer Kader, mehr Geld, höhere Erwartungen' : 'etwa 40–80: Kader, Stadion und Zuschauer, sobald der Verein in deine Liga kommt' },
            ]} />
          )}
          <div className="ed-hint">Beim Start 1975/76 spielen diese Vereine in den Ligen {r.cc === 'gdr' ? 'der DDR' : 'Deutschlands'}; jede Liga braucht eine gerade Zahl an Vereinen. Spätere Startjahre nutzen die Ligen je Saison.</div>
        </CardSec>
      ) : (
        <CardSec title="Stärke">
          <div className="ed-hint">Ansehen und Stärke ergeben sich beim Spielstart aus der Tabelle der Vorsaison (Reiter „Ligen“) und dem Niveau des Landes (Länder & Ligen › Europa). So gilt dieselbe Regel für jedes Land.</div>
        </CardSec>
      )}
    </>
  );
}

/** ID: eingebaute Vereine fest (Spielstände, Wappen, Trikots), eigene Vereine änderbar – alle Verweise ziehen mit. */
function IdField({ ds, r, onChange, onRenamed }: { ds: Dataset; r: ClubRow; onChange: () => void; onRenamed: (id: string) => void }) {
  const fixed = isBuiltinId(standardDataset(), r);
  const [draft, setDraft] = useState(r.id);
  const taken = draft !== r.id && (Object.values(ds.worldData ?? {}).some((w) => w.clubs.some((c) => c.id === draft)) || startLists(ds).some(([, l]) => l.some((c) => c.id === draft)));
  const bad = !SLUG.test(draft) || taken;
  const apply = () => { if (draft === r.id || bad) return; const next = draft; renameId(ds, r, next); onRenamed(next); onChange(); };
  return (
    <div className="ed-form ed-id-row">
      <Fld label="ID" hint={fixed ? 'eingebauter Verein: ID fest (Spielstände, Wappen und Trikots hängen an ihr)' : bad ? (taken ? 'ID schon vergeben' : 'nur Kleinbuchstaben, Ziffern, _ und -') : 'eigener Verein: Änderung gilt für alle Verweise (Saisons, Laufbahnen, Wappen)'}>
        <input className={`ed-in ${bad ? 'bad' : ''}`} value={draft} readOnly={fixed} data-act="club-id"
          onChange={(e) => setDraft(e.target.value)} onBlur={apply} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
      </Fld>
    </div>
  );
}

/**
 * Stadiongestaltung als Voreinstellung (Wunsch Pascal 17.12.2026): Sitzfarbe je Tribüne und Schriftzüge in den Sitzen
 * von Haupt- und Gegentribüne (`RealClub.look`, engine/stadiumLook.ts). Gilt im Spiel, bis der Spieler im Planer selbst gestaltet.
 */
function LookSec({ r, colors, onChange }: { r: ClubRow; colors: { primary: string; secondary: string }; onChange: () => void }) {
  const rc = r.rc!;
  const look: StadiumLook = rc.look ?? {};
  const save = (next: StadiumLook) => {
    const clean: StadiumLook = {};
    if (next.seats && Object.keys(next.seats).length) clean.seats = next.seats;
    if (next.text && Object.values(next.text).some((x) => x?.text)) clean.text = next.text;
    if (clean.seats || clean.text) rc.look = clean; else delete rc.look;
    onChange();
  };
  const opts = SEAT_COLORS.map((c) => ({ value: c.id, label: <span className="ed-look-opt"><i style={{ background: seatHex(c.id, colors) }} />{c.name}</span>, text: c.name }));
  const setSeat = (side: BlockSide, id: string) => { const seats = { ...(look.seats ?? {}) }; if (id === 'club') delete seats[side]; else seats[side] = id; save({ ...look, seats }); };
  const setText = (side: 'main' | 'opposite', patch: Partial<{ text: string; color: string }>) => {
    const cur = { text: look.text?.[side]?.text ?? '', color: look.text?.[side]?.color ?? 'club2', ...patch };
    const text = { ...(look.text ?? {}) };
    if (cur.text) text[side] = cur; else delete text[side];
    save({ ...look, text });
  };
  return (
    <CardSec title="Stadion: Sitzfarben und Schriftzüge">
      <div className="ed-form ed-look" data-act="club-look">
        {LOOK_SIDES.map((s) => (
          <Fld key={s.id} label={s.name}>
            <Select value={look.seats?.[s.id] ?? 'club'} options={opts} width="100%" onChange={(v) => setSeat(s.id, v)} aria-label={`Sitzfarbe ${s.name}`} />
          </Fld>
        ))}
        {TEXT_SIDES.map((s) => (
          <Fld key={s.id} wide label={`Schriftzug ${s.name}`} hint={look.text?.[s.id]?.text ? `im Spiel: ${cleanText(look.text[s.id]!.text) || '–'}` : `höchstens ${TEXT_MAX} Zeichen`}>
            <span className="ed-look-text">
              <input className="ed-in" value={look.text?.[s.id]?.text ?? ''} maxLength={TEXT_MAX} translate="no" data-act={`club-look-text-${s.id}`} onChange={(e) => setText(s.id, { text: e.target.value })} />
              <Select value={look.text?.[s.id]?.color ?? 'club2'} options={opts} width={200} disabled={!look.text?.[s.id]?.text} onChange={(v) => setText(s.id, { color: v })} aria-label={`Farbe Schriftzug ${s.name}`} />
            </span>
          </Fld>
        ))}
      </div>
      <div className="ed-hint">Voreinstellung im Spiel, solange der Spieler sein Stadion nicht selbst gestaltet (Stadion › Stadion planen › Gestaltung). Schriftzüge erscheinen nur auf Tribünen mit durchgehenden Sitzplätzen.</div>
    </CardSec>
  );
}

/** Spätere Namen ab Jahr (`rename`), z. B. nach einer Fusion oder Umbenennung. */
function RenameList({ r, onChange }: { r: ClubRow; onChange: () => void }) {
  const rc = r.rc!;
  const list = rc.rename ?? [];
  const set = (next: [number, string][]) => { if (next.length) rc.rename = next; else delete rc.rename; onChange(); };
  return (
    <CardSec title="Namen im Lauf der Zeit">
      <div className="ed-ren" data-act="club-renames">
        <div className="ed-ren-row first"><span className="ed-ren-y">bis dahin</span><span className="ed-ren-n">{shownName(r)}</span></div>
        {list.map(([y, n], i) => (
          <div key={i} className="ed-ren-row">
            <input className="ed-in num ed-ren-yin" type="number" value={y} aria-label="ab Jahr"
              onChange={(e) => set(list.map((x, j) => (j === i ? [Number(e.target.value), x[1]] : x)) as [number, string][])} />
            <input className="ed-in" value={n} aria-label="Name"
              onChange={(e) => set(list.map((x, j) => (j === i ? [x[0], e.target.value] : x)) as [number, string][])} />
            <span className="ed-ren-game">{realClubName({ ...rc, rename: [[0, n]] }, 1, r.cc) !== n ? `im Spiel: ${realClubName({ ...rc, rename: [[0, n]] }, 1, r.cc)}` : ''}</span>
            <button type="button" className="ed-ib" title="Umbenennung entfernen" aria-label="Entfernen" onClick={() => set(list.filter((_, j) => j !== i))}><Icon name="trash" size={16} /></button>
          </div>
        ))}
        <button type="button" className="b3 b3-s ed-ren-add" data-act="club-rename-add"
          onClick={() => set(([...list, [Math.max(1976, ...list.map(([y]) => y + 1)), shownName(r)]] as [number, string][]).sort((a, b) => a[0] - b[0]))}>
          <Icon name="plus" size={15} /> Umbenennung ab Jahr
        </button>
        <span className="ed-hint">Der neue Name gilt ab 1. Juli des Jahres (Saisonbeginn), bis zur nächsten Umbenennung.</span>
      </div>
    </CardSec>
  );
}
