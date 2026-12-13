// =============================================================================
// WETTER-AUSRÜSTUNG EINER SZENE – fasst Himmel (sky.ts), Niederschlag (precip.ts),
// Schneedecke (surfaces.ts) und Atemwolken (breath.ts) zusammen und rechnet das
// Licht für einen Zustand (conditions.ts): Sonnenfarbe und -stärke nach Höhe und
// Wolken, weiche Schatten bei Bewölkung, Fülllicht, Dunst. Die Szene setzt ihre
// eigenen Lichter mit `lightingOf` und hängt `rig.group` ein.
//
// Himmelsrichtungen: Nord = −x, Ost = −z (wie im Stadion, layout.ts). Andere
// Szenen drehen das mit `northAngle` (Bogenmaß, um die Hochachse).
// =============================================================================
import { Color, Group, Vector3, type Camera } from 'three';
import type { SceneConditions } from './conditions';
import { SkyDome, skyColors } from './sky';
import { Precipitation } from './precip';
import { PitchSnow } from './surfaces';
import { BreathPuffs, type Breather } from './breath';

const DEG = Math.PI / 180;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Richtung (Azimut ab Nord im Uhrzeigersinn, Höhe) als Einheitsvektor in three-Koordinaten. */
export function compass(azimuth: number, elevation: number, northAngle = 0): Vector3 {
  const a = azimuth * DEG + northAngle, e = elevation * DEG;
  return new Vector3(-Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
}

export interface Lighting {
  sunColor: Color; sunIntensity: number; /** Schattenstärke 0 … 1 (bedeckt = weich/blass). */ shadow: number;
  hemi: number; hemiSky: Color; ambient: number; env: number;
  fogColor: Color; background: Color;
  /** Faktor für Eigenleuchten (Lampen, Tafeln): am Abend kräftiger. */ glow: number;
  /** Abendlook (Lichtschein, Mond statt Sonne). */ night: boolean;
}

/** Licht für einen Zustand (Werte passend zu den Stärken des Stadions). */
export function lightingOf(c: SceneConditions): Lighting {
  const e = c.sunElevation, sky = skyColors(c);
  const up = smooth(-3, 14, e), night = 1 - smooth(-10, -2, e);
  const overcast = Math.max(0, c.cloud - 0.3) / 0.7;
  const sunColor = new Color('#ff9c55').lerp(new Color('#fff1dc'), smooth(2, 30, e));
  if (night > 0.5) sunColor.set('#9db4d8');
  const sunIntensity = Math.max(0.12 * night, 2.9 * up * (1 - 0.78 * overcast) * (1 - 0.6 * c.fog));
  const hemi = 0.2 + (0.2 + 0.55 * overcast + 0.3 * c.fog) * up;
  return {
    sunColor, sunIntensity, shadow: Math.max(0.15, 1 - 0.85 * overcast - 0.6 * c.fog),
    hemi, hemiSky: new Color('#dfeaf5').lerp(sky.horizon, 0.4), ambient: 0.08 + 0.06 * overcast * up,
    env: 0.06 + (0.54 + 0.2 * overcast) * up,
    fogColor: sky.horizon.clone(), background: sky.horizon.clone(),
    glow: c.phase === 'day' ? (c.floodOn ? 1.6 : 1) : c.phase === 'dusk' ? 2 : 2.6,
    night: c.phase !== 'day',
  };
}

/** Dunstbereich [nah, fern] in Metern. `focus` = Abstand Kamera–Blickpunkt, `radius` = Größe der Szene. */
export function fogRange(c: SceneConditions, focus: number, radius: number): [number, number] {
  const k = Math.max(c.fog, c.rain * 0.35, c.snow * 0.45);
  const near = focus + radius * 2.2, far = focus + radius * 9;
  // dichter Nebel: Feld noch erkennbar, Ränge milchig, Umfeld verschwindet
  const kk = Math.min(1, k * 1.4);
  return [near + (focus * 0.25 - near) * kk, far + (focus + radius * 0.8 - far) * kk];
}

export interface RigOptions { quality?: 'high' | 'low'; northAngle?: number; /** Spielfeld mit Schneedecke (Maße in Metern, Länge entlang x). */ pitch?: [number, number] | false; /** Höchstzahl Figuren mit Atemwolken. */ breathers?: number }

export class WeatherRig {
  readonly group = new Group();
  readonly sky: SkyDome;
  private rain: Precipitation; private snow: Precipitation;
  readonly pitchSnow: PitchSnow | null;
  readonly breath: BreathPuffs | null;
  readonly sunDir = new Vector3(0, 1, 0);
  /** Wind in m/s (three-Koordinaten), Richtung, in die er weht. */
  readonly wind = new Vector3();
  cond: SceneConditions | null = null;
  constructor(private o: RigOptions = {}) {
    const high = o.quality !== 'low';
    this.sky = new SkyDome(1800, high ? 5 : 3);
    this.rain = new Precipitation('rain', high ? 16000 : 4000);
    this.snow = new Precipitation('snow', high ? 9000 : 2500, 60);
    this.pitchSnow = o.pitch === false ? null : new PitchSnow(...(o.pitch ?? [105, 68]));
    this.breath = high && (o.breathers ?? 0) > 0 ? new BreathPuffs(o.breathers) : null;
    this.group.add(this.sky.mesh, this.rain.object, this.snow.object);
    if (this.pitchSnow) this.group.add(this.pitchSnow.mesh);
    if (this.breath) this.group.add(this.breath.points);
    this.group.name = 'weather';
  }
  set(c: SceneConditions) {
    this.cond = c;
    this.sunDir.copy(compass(c.sunAzimuth, c.sunElevation, this.o.northAngle));
    const to = compass(c.windFrom + 180, 0, this.o.northAngle);
    this.wind.copy(to).multiplyScalar(c.wind * 9);
    this.sky.set(c, this.sunDir, to);
    // Helligkeit der Teilchen: im Flutlicht hell, in der Dämmerung ohne Licht dunkel
    const bright = c.phase === 'day' ? 0.95 - c.cloud * 0.15 : c.floodOn ? 1 : 0.45;
    this.rain.set(c.rain, this.wind, bright);
    this.snow.set(c.snow, this.wind, bright);
    this.pitchSnow?.set(c);
    this.breath?.set(c.breath, this.wind, bright);
  }
  /** Läuft etwas (Regen, Schnee, Atemwolken)? Dann muss die Szene laufend zeichnen. */
  get animated(): boolean { const c = this.cond; return !!c && (c.rain > 0 || c.snow > 0 || (!!this.breath && c.breath)); }
  /** Vor jedem Bild: Zeit in Sekunden, Kamera, halbe Bildhöhe in Pixeln (Teilchengröße), Figuren für Atemwolken. */
  update(t: number, camera: Camera, pxScale = 450, breathers: Breather[] = []) {
    this.sky.tick(t);
    this.rain.update(t, camera, pxScale);
    this.snow.update(t, camera, pxScale);
    if (this.breath && this.cond?.breath) this.breath.update(t, breathers, pxScale);
  }
  dispose() { this.sky.dispose(); this.rain.dispose(); this.snow.dispose(); this.pitchSnow?.dispose(); this.breath?.dispose(); }
}

export { CLEAR_DAY, CLEAR_NIGHT, sceneConditions, type SceneConditions, type WeatherKind } from './conditions';
