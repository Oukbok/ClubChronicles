// =============================================================================
// PLANER-BEDIENUNG (Wahl Pascal 14.12.2026, Mockup 04 „Wert-Kacheln“): statt
// kleiner Pillen je Einstellung eine Kachel mit dem gewählten Wert groß in der
// Mitte und großen Pfeilen ‹ › links und rechts, Punkte darunter zeigen die
// Stelle in der Reihe. Der Stil bekommt eine große Kachel mit Zeichnung, die
// Logen ein Zahlenfeld zum Eintippen mit Minus/Plus und „Max.“. Feste Höhen:
// nichts verschiebt sich nach einem Klick. CSS: styles/28-plan-tiles.css.
// =============================================================================
import { useEffect, useState, type ReactNode } from 'react';
import type { StyleLine } from '../../../engine/stadiumStyles';
import { Photo } from './PlanArt';

/** Kachel mit ‹ Wert › für eine Wahl aus wenigen Möglichkeiten. Kein Umlauf: an den Enden ist der Pfeil gesperrt.
 *  Mit `art` (Wunsch Pascal 15.12.2026, wie der Tribünenstil): großes Symbol über dem Namen und statt der Punkte
 *  eine Reihe kleiner Vorschaubilder zum direkten Anklicken; `chip` ersetzt das Vorschaubild (z. B. Jahrzehnt). */
export function CycleTile<T extends string | number>({ label, value, options, name, sub, onPick, disabled, wide, hl, empty = 'unterschiedlich', art, chip }: {
  label: string; value: T | null; options: T[]; name: (v: T) => string; sub?: (v: T | null) => string | undefined;
  onPick: (v: T) => void; disabled?: boolean; wide?: boolean; hl?: boolean; empty?: string;
  art?: (v: T) => ReactNode; chip?: (v: T) => ReactNode;
}) {
  const i = value == null ? -1 : options.indexOf(value);
  const go = (d: number) => {
    const j = i < 0 ? (d > 0 ? 0 : options.length - 1) : i + d;
    if (j >= 0 && j < options.length) onPick(options[j]);
  };
  const off = disabled || options.length < 2;
  const pic = !!(art || chip);
  const subText = sub?.(value);
  return (
    <div className={`pt-tile ${pic ? 'pt-pictile' : ''} ${wide ? 'wide' : ''} ${disabled ? 'off' : ''} ${hl ? 'hl' : ''}`} data-label={label}>
      <span className="pt-lab">{label}</span>
      <div className="pt-cyc">
        <button className="b3 b3-xl pt-arrow" disabled={off || i === 0} onClick={() => go(-1)} aria-label={`${label}: vorige Wahl`}>‹</button>
        {pic
          ? <div className="pt-pic">{art && <span className={`pt-big ${i < 0 ? 'mixed' : ''}`}>{art(i < 0 ? options[0] : options[i])}</span>}<b className="pt-val">{i < 0 ? empty : name(options[i])}</b></div>
          : <b className="pt-val">{i < 0 ? empty : name(options[i])}</b>}
        <button className="b3 b3-xl pt-arrow" disabled={off || i === options.length - 1} onClick={() => go(1)} aria-label={`${label}: nächste Wahl`}>›</button>
      </div>
      {pic
        ? <div className="pt-thumbs" role="group" aria-label={label}>{options.map((o, k) => (
            <button key={String(o)} type="button" className={`pt-thumb ${k === i ? 'on' : ''} ${chip ? 'txt' : ''}`} disabled={off}
              onClick={() => k !== i && onPick(o)} title={name(o)} aria-label={name(o)} aria-pressed={k === i}>{chip ? chip(o) : art!(o)}</button>
          ))}</div>
        : <div className="pt-dots" aria-hidden="true">{options.map((o, k) => <i key={String(o)} className={k === i ? 'on' : ''} />)}</div>}
      <small className="pt-sub">{pic && wide && i >= 0 ? <>{subText && <>{subText} · </>}{i + 1} von {options.length}</> : subText ?? ' '}</small>
    </div>
  );
}

/** Zahlenfeld zum Eintippen mit großem Minus/Plus und „Max.“ (Logen). */
export function NumberField({ label, value, max, onSet, disabled, hint }: { label: string; value: number; max: number; onSet: (n: number) => void; disabled?: boolean; hint: string }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = (s: string) => {
    const n = Math.round(Number(s));
    if (s.trim() !== '' && Number.isFinite(n)) onSet(Math.max(0, Math.min(max, n)));
  };
  return (
    <div className={`pt-field ${disabled ? 'off' : ''}`} data-label={label}>
      <span className="pt-lab">{label}</span>
      <div className="pt-num">
        <button className="b3 b3-xl" disabled={value <= 0} onClick={() => onSet(value - 1)} aria-label={`Weniger ${label}`}>−</button>
        <input type="text" inputMode="numeric" value={draft} disabled={disabled && value <= 0} aria-label={label}
          onChange={(e) => { const s = e.target.value.replace(/[^0-9]/g, '').slice(0, 3); setDraft(s); commit(s); }}
          onBlur={() => setDraft(String(value))} onFocus={(e) => e.target.select()}
          onKeyDown={(e) => { if (e.key === 'ArrowUp' && !disabled) { e.preventDefault(); onSet(Math.min(max, value + 1)); } if (e.key === 'ArrowDown') { e.preventDefault(); onSet(Math.max(0, value - 1)); } if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
        <button className="b3 b3-xl" disabled={disabled || value >= max} onClick={() => onSet(value + 1)} aria-label={`Mehr ${label}`}>+</button>
        <button className="b3 b3-xl pt-max" disabled={disabled || value >= max} onClick={() => onSet(max)}>{disabled ? "Max." : `Max. ${max}`}</button>
      </div>
      <small className="pt-hint">{hint}</small>
    </div>
  );
}

/** Fotos je Stil und Bauzeit (Wunsch Pascal 15.12.2026, Format wie die übrigen Planer-Kacheln, Wahl 02):
 *  `images/stadium-planner/style-<Linie>-<Bauzeit>.webp`, Bauzeit = Startjahr der Epoche (1975/1988/2003/2022/2030,
 *  `EPOCH_NAME` bis 1987 … 2030er), z. B. `style-E-2003`. Nur hier eingetragene Dateien
 *  werden geladen (sonst je Vorschaubild ein 404); ohne Eintrag bleibt die Linienzeichnung. */
// Gerenderte Tribünen der 25 Stadiontypen in Fotoqualität (hifi/epoch*.ts, `SET=cards node tests/stadium-hifi-shots.mjs`)
export const STYLE_PHOTOS = new Set<string>(['style-A-1975', 'style-B-1975', 'style-C-1975', 'style-D-1975', 'style-E-1975', 'style-A-1988', 'style-B-1988', 'style-C-1988', 'style-D-1988', 'style-E-1988', 'style-A-2003', 'style-B-2003', 'style-C-2003', 'style-D-2003', 'style-E-2003', 'style-A-2022', 'style-B-2022', 'style-C-2022', 'style-D-2022', 'style-E-2022', 'style-A-2030', 'style-B-2030', 'style-C-2030', 'style-D-2030', 'style-E-2030']);
const EPOCH_FILE_YEAR = [1975, 1988, 2003, 2022, 2030];

/** Stil-Bild: Foto für Linie + Bauzeit, wenn vorhanden, sonst die Linienzeichnung. */
export function StyleArt({ line, epoch }: { line: StyleLine; epoch?: number }) {
  const file = epoch != null && EPOCH_FILE_YEAR[epoch] ? `style-${line}-${EPOCH_FILE_YEAR[epoch]}` : null;
  const art = <StyleLineArt line={line} />;
  return file && STYLE_PHOTOS.has(file) ? <Photo file={file}>{art}</Photo> : art;
}

/** Schlichte Linienzeichnung je Stillinie (Fassade), über currentColor. */
function StyleLineArt({ line }: { line: StyleLine }) {
  const p: Record<StyleLine, ReactNode> = {
    A: <><path d="M10 58 H110" /><path d="M16 58 V30 H104 V58" /><path d="M12 30 L60 10 L108 30" />
      <path d="M16 40 H104 M16 49 H104 M38 30 V40 M60 30 V40 M82 30 V40 M27 40 V49 M49 40 V49 M71 40 V49 M93 40 V49 M38 49 V58 M60 49 V58 M82 49 V58" strokeWidth="1.2" /></>,
    B: <><path d="M10 58 H110" /><path d="M18 58 V22 H102 V58" /><path d="M10 18 H110 V22 H10 Z" /><path d="M38 22 V58 M60 22 V58 M82 22 V58" strokeWidth="1.4" /></>,
    C: <><path d="M10 58 H110" /><path d="M18 58 V24 M102 58 V24" /><path d="M8 24 H112 M8 12 H112" />
      <path d="M8 24 L20 12 L32 24 L44 12 L56 24 L68 12 L80 24 L92 12 L104 24 L112 16" strokeWidth="1.5" /><path d="M18 40 H102" strokeWidth="1.2" /></>,
    D: <><path d="M10 58 H110" /><path d="M14 58 C 18 30, 40 12, 60 12 C 80 12, 102 30, 106 58" /><path d="M26 58 C 30 38, 44 26, 60 26 C 76 26, 90 38, 94 58" strokeWidth="1.4" />
      <path d="M60 12 V26 M38 18 L44 30 M82 18 L76 30" strokeWidth="1.2" /></>,
    F: <><path d="M10 58 H110" /><path d="M16 58 V22 H104 V58" /><path d="M8 22 C 30 10, 50 10, 60 16 C 70 22, 90 22, 112 12" /><path d="M24 22 V58 M32 22 V58 M40 22 V58 M48 22 V58 M56 22 V58 M64 22 V58 M72 22 V58 M80 22 V58 M88 22 V58 M96 22 V58" strokeWidth="1.2" /></>,
    G: <><path d="M10 58 H110" /><path d="M16 58 V26 M104 58 V26" /><path d="M8 26 L20 10 L32 26 L44 10 L56 26 L68 10 L80 26 L92 10 L104 26 L112 16" /><path d="M16 58 L38 26 L60 58 L82 26 L104 58 M16 26 L38 58 L60 26 L82 58 L104 26" strokeWidth="1.2" /></>,
    H: <><path d="M10 58 H110" /><path d="M16 58 V24 H104 V58" /><path d="M8 24 H112 M8 12 H112 M8 12 V24 M112 12 V24" /><path d="M8 24 L21 12 L34 24 L47 12 L60 24 L73 12 L86 24 L99 12 L112 24" strokeWidth="1.2" /><path d="M38 24 V58 M60 24 V58 M82 24 V58 M16 41 H104" strokeWidth="1.2" /></>,
    E: <><path d="M10 58 H110" /><path d="M16 58 V14 H104 V58" /><path d="M16 26 H104 M16 38 H104 M16 50 H104 M38 14 V58 M60 14 V58 M82 14 V58" strokeWidth="1.2" /></>,
  };
  return <svg className="pt-art" viewBox="0 0 120 64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p[line]}</svg>;
}

/** Große Stil-Kachel: ‹ Zeichnung + Name › mit Punkten und Beschreibung. */
export function StyleTile({ label = 'Stil', lines, value, name, sub, onPick, epoch }: { label?: string; lines: StyleLine[]; value: StyleLine; name: (v: StyleLine) => string; sub: string; onPick: (v: StyleLine) => void; epoch?: number }) {
  const i = lines.indexOf(value);
  return (
    <div className="pt-field" data-label={label}>
      <span className="pt-lab">{label}</span>
      <div className="pt-tile pt-style">
        <div className="pt-stylerow">
          <button className="b3 b3-xl pt-arrow" disabled={i <= 0} onClick={() => onPick(lines[i - 1])} aria-label="Voriger Stil">‹</button>
          <div className="pt-pic"><span className="pt-big">{<StyleArt line={value} epoch={epoch} />}</span><b className="pt-val">{name(value)}</b></div>
          <button className="b3 b3-xl pt-arrow" disabled={i >= lines.length - 1} onClick={() => onPick(lines[i + 1])} aria-label="Nächster Stil">›</button>
        </div>
        {/* Kleine Vorschaubilder zum direkten Anklicken (Wunsch Pascal 15.12.2026), statt nur ‹ › zu blättern */}
        <div className="pt-thumbs" role="group" aria-label="Stile">{lines.map((l) => (
          <button key={l} type="button" className={`pt-thumb ${l === value ? 'on' : ''}`} onClick={() => l !== value && onPick(l)} title={name(l)} aria-label={name(l)} aria-pressed={l === value}><StyleArt line={l} epoch={epoch} /></button>
        ))}</div>
        <small className="pt-sub">{sub} · {i + 1} von {lines.length}</small>
      </div>
    </div>
  );
}
