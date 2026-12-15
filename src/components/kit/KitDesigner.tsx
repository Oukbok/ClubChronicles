// =============================================================================
// KitDesigner — Steuerung wie im Godot-Trikot-Studio (Wunsch Pascal)
// =============================================================================
// Vorlagen (20 aus dem Studio, ohne Wappen), Schnitt, Muster (21), sechs Farben, vier Schalter,
// Regler (nur die, die beim gewählten Muster wirken), Zufällig/Zurücksetzen und große Live-Vorschau
// mit dem Wappen des Vereins. Genutzt im Vereins-Editor (ClubEditorModal) und im Datensatz-Editor.
// Gespeichert wird immer ein vollständiges Kit (alle Studio-Felder gesetzt).
// =============================================================================
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Kit, KitCut, KitStyle } from '../../types';
import { KIT_CUTS, KIT_SLIDERS, KIT_STYLES, kitStyleInfo, type KitSlider } from '../../data/kitStudio';
import { KIT_DECADES, kitDecade, type KitDecade } from '../../data/kitTemplates';
import { applyDesign, designLabel, designsOf, type KitDesign } from '../../data/kitDesigns';
import { tr } from '../../i18n';
import { kitEquals, resolveKit, type KitSpec } from '../../data/kits';
import Seg from '../../ui/Seg';
import Select from '../../ui/Select';
import KitImage from './KitImage';

import { decSep } from '../../i18n';

const DECADE_LABEL = (d: KitDecade) => `${d}er`;
const COLORS: { key: 'primary' | 'secondary' | 'accent' | 'collar' | 'cuff' | 'sleeve'; label: string }[] = [
  { key: 'primary', label: 'Grundfarbe' },
  { key: 'secondary', label: 'Musterfarbe' },
  { key: 'accent', label: 'Akzent' },
  { key: 'collar', label: 'Kragen' },
  { key: 'cuff', label: 'Bündchen' },
  { key: 'sleeve', label: 'Ärmel' },
];

const SWITCHES: { key: 'sleeveOwn' | 'sleevePlain' | 'flip' | 'sleeveSwap'; label: string }[] = [
  { key: 'sleeveOwn', label: 'Ärmel in eigener Farbe' },
  { key: 'sleevePlain', label: 'Muster nur auf dem Rumpf' },
  { key: 'flip', label: 'Muster spiegeln' },
  { key: 'sleeveSwap', label: 'Ärmel getauscht' },
];

/** Farbpalette für „Zufällig“ (wie im Studio). */
const PALETTE = ['#c8102e', '#1d4f9c', '#13284f', '#1f7a45', '#f2c010', '#151515', '#f4f4f2', '#56288a', '#e06a1a', '#23b5b0', '#8c1d2c', '#7fb2e5'];

/** Zufälliges Trikot; mit Vereinsfarben (Wahrscheinlichkeit ½) oder Palette. */
export function randomKit(cur: KitSpec, club?: { primary: string; secondary: string }): Kit {
  const r = Math.random;
  const pickC = () => PALETTE[Math.floor(r() * PALETTE.length)];
  let a = pickC(), b = pickC();
  while (b === a) b = pickC();
  if (club && r() < 0.5) { a = club.primary; b = club.secondary; }
  const style = KIT_STYLES[Math.floor(r() * KIT_STYLES.length)].key;
  return {
    ...cur, cut: KIT_CUTS[Math.floor(r() * 3)].key, style, primary: a, secondary: b, accent: a, collar: b, cuff: b, sleeve: a,
    sleeveOwn: false, sleevePlain: false, sleeveSwap: false, flip: false,
    count: 3 + Math.floor(r() * 8), width: Math.round((0.3 + r() * 0.3) * 100) / 100,
  };
}

function fmtSlider(k: KitSlider, v: number): string {
  if (k === 'count') return String(Math.round(v));
  if (k === 'angle') return `${Math.round(v)}°`;
  return v.toFixed(2).replace('.', decSep());
}

function Field({ label, children, dim }: { label: string; children: ReactNode; dim?: boolean }) {
  return <label className={`kt-field ${dim ? 'dim' : ''}`}><span className="kt-lbl">{label}</span>{children}</label>;
}

/** Gleiche Form wie ein Design (Muster + Regler, Farben egal)? */
function isDesign(k: KitSpec, d: KitDesign): boolean {
  const x = resolveKit(applyDesign(k, d));
  return x.style === k.style && x.count === k.count && Math.abs(x.width - k.width) < 1e-3 && Math.abs(x.angle - k.angle) < 0.5
    && Math.abs(x.offset - k.offset) < 1e-3 && Math.abs(x.wave - k.wave) < 1e-3 && x.flip === k.flip && x.sleevePlain === k.sleevePlain;
}

/** Muster der Epoche als Bildraster (Wunsch Pascal 15.12.2026); ohne Haken alle Epochen, nach Epoche getrennt. */
function DesignGrid({ k, decade, keeper, onPick }: { k: KitSpec; decade: KitDecade; keeper: boolean; onPick: (d: KitDesign) => void }) {
  const [onlyEra, setOnlyEra] = useState(true);
  const groups = onlyEra ? [decade] : [decade, ...KIT_DECADES.filter((d) => d !== decade)];
  return (
    <>
      <div className="kt-sec kt-sec-row">
        <span>{onlyEra ? `Muster der ${DECADE_LABEL(decade)}` : 'Muster aller Epochen'}</span>
        <button type="button" className={`chk b3-s ${onlyEra ? 'on' : ''}`} aria-pressed={onlyEra} data-act="kit-only-era"
          onClick={() => setOnlyEra(!onlyEra)}>Nur Muster der Epoche anzeigen</button>
      </div>
      <div className="kt-dsgn sb-out">
        {groups.map((d) => (
          <div key={d} className="kt-dgroup">
            {!onlyEra && <div className="kt-dhead">{d === decade ? `${DECADE_LABEL(d)} · Epoche des Trikots` : DECADE_LABEL(d)}</div>}
            <div className="kt-tpls">
              {designsOf(d, keeper).map((x) => (
                <button key={x.id} type="button" className={`kt-tpl ${isDesign(k, x) ? 'on' : ''}`} title={designLabel(x, tr)}
                  aria-label={`Muster ${designLabel(x, tr)}`} data-design={x.id} onClick={() => onPick(x)}>
                  <KitImage kit={resolveKit({ ...applyDesign(k, x), era: d })} crest={null} size={44} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function KitDesigner({ value, onChange, crest, reset, clubColors, image, head, extra, keeper = false }: {
  value: Kit;
  onChange: (k: Kit) => void;
  /** Wappen für die Vorschau (null = ohne). */
  crest: string | null;
  /** Stand für „Zurücksetzen“ (automatisch erzeugtes Trikot). */
  reset: Kit;
  clubColors?: { primary: string; secondary: string };
  /** Hochgeladenes Trikotbild (Vorschau zeigt es statt des Designs). */
  image?: string;
  /** Über der Vorschau (z. B. Heim/Auswärts-Wahl). */
  head?: ReactNode;
  /** Unter den Aktionen (z. B. eigenes Bild hochladen). */
  extra?: ReactNode;
  /** Torwarttrikot (Torwartmuster der Epoche). */
  keeper?: boolean;
}) {
  const k = useMemo(() => resolveKit(value), [value]);
  const info = kitStyleInfo(k.style);
  const decade = kitDecade(k);
  const set = (patch: Partial<Kit>) => {
    const next: Kit = { ...k, ...patch };
    if (patch.style) next.pattern = resolveKit({ ...next }).pattern;
    onChange(resolveKit(next));
  };
  const isReset = kitEquals(k, reset) && !image;
  // Vorschau füllt die Bühne (gemessen, Größe in Stufen von 8 px)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [pv, setPv] = useState(280);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const s = Math.floor(Math.min(el.clientWidth, el.clientHeight) / 8) * 8 - 8;
      if (s > 40) setPv(s);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="kt-ed">
      <div className="kt-col kt-col-stage">
        {head}
        <div className="kt-stage" ref={stageRef}>
          <KitImage kit={k} crest={crest} image={image} size={pv} live />
        </div>
        <div className="kt-actions">
          <button type="button" className="b3 b3-s" onClick={() => onChange(resolveKit(randomKit(k, clubColors)))}>Zufällig</button>
          <button type="button" className="b3 b3-s" disabled={isReset} onClick={() => onChange(resolveKit(reset))}>Zurücksetzen</button>
        </div>
        {extra}
      </div>

      <div className="kt-col">
        <div className="kt-sec" data-tx="kit">Form</div>
        <Field label="Schnitt">
          <Seg size="s" fill value={k.cut} onChange={(v) => set({ cut: v as KitCut })}
            options={KIT_CUTS.map((c) => ({ v: c.key, label: c.label }))} aria-label="Schnitt" />
        </Field>
        <Field label="Muster">
          <Select className="kt-select" size="s" value={k.style} onChange={(v) => set({ style: v as KitStyle })} aria-label="Muster">
            {KIT_STYLES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>
        </Field>
        <Field label="Epoche">
          <Select className="kt-select" size="s" value={String(decade)} onChange={(v) => set({ era: Number(v) })} aria-label="Epoche">
            {KIT_DECADES.map((d) => <option key={d} value={String(d)}>{DECADE_LABEL(d)}</option>)}
          </Select>
        </Field>
        <DesignGrid k={k} decade={decade} keeper={keeper} onPick={(d) => {
          // Muster übernehmen, Epoche (Schnitt und Stoff) bleibt
          set(applyDesign(k, d));
        }} />
      </div>

      <div className="kt-col">
        <div className="kt-sec">Farben</div>
        <div className="kt-colors">
          {COLORS.map((c) => (
            <Field key={c.key} label={c.label}
              dim={(c.key === 'accent' && !info.accent) || (c.key === 'sleeve' && !k.sleeveOwn) || (c.key === 'secondary' && k.style === 'einfarbig')}>
              <input type="color" className="kt-color" value={k[c.key]} onChange={(e) => set({ [c.key]: e.target.value })} aria-label={c.label} />
            </Field>
          ))}
        </div>
        <div className="kt-sec">Schalter</div>
        <div className="kt-switches">
          {SWITCHES.map((s) => (
            <label key={s.key} className="kt-check">
              <input type="checkbox" checked={k[s.key]} onChange={(e) => set({ [s.key]: e.target.checked })} />
              <span>{s.label}</span>
            </label>
          ))}
        </div>
        <div className="kt-sec">Muster einstellen</div>
        <div className="kt-sliders">
          {info.sliders.length === 0 && <div className="kt-note">Dieses Muster hat keine Regler.</div>}
          {KIT_SLIDERS.filter((s) => info.sliders.includes(s.key)).map((s) => (
            <label key={s.key} className="kt-slider">
              <span className="kt-lbl">{s.label}</span>
              <input type="range" min={s.min} max={s.max} step={s.step} value={k[s.key]} aria-label={s.label}
                onChange={(e) => set({ [s.key]: Number(e.target.value) })} />
              <span className="kt-val">{fmtSlider(s.key, k[s.key])}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
