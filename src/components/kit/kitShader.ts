// =============================================================================
// Trikot-Shader (WebGL 1 / GLSL ES 1.0) – Übertragung von tools/trikotstudio/shader/trikot.gdshader
// =============================================================================
// Muster 0–20: `pattern_color` Zeile für Zeile aus dem Godot-Studio; 21–49 nur im Spiel (Wunsch Pascal 14.12.2026: ~50 Muster) (nur `texture` → `texture2D`,
// `continue` → if-Block, `pattern` → `u_pattern`). Änderungen am Studio-Shader hier nachziehen.
// Ausgabe vormultipliziert (premultipliedAlpha des Kontexts); Wappen-Textur ebenfalls vormultipliziert.
// =============================================================================

export const KIT_VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/** Muster-Funktion `pattern_color` mit allen Uniforms, auch für die flache 3D-Trikotfläche (kit3d/kitTexture.ts). */
export const KIT_PATTERN_GLSL = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D shade_tex;
uniform sampler2D mask_tex;
uniform sampler2D mask2_tex;
uniform sampler2D crest_tex;
uniform bool has_crest;
uniform vec4 crest_rect;
uniform float center;
uniform float body_half;
uniform float top;
uniform float hem;
uniform vec3 c1;
uniform vec3 c2;
uniform vec3 c3;
uniform vec3 col_collar;
uniform vec3 col_cuff;
uniform vec3 col_sleeve;
uniform bool sleeve_own;
uniform bool sleeve_plain;
uniform bool sleeve_swap;
uniform int u_pattern;
uniform float p_count;
uniform float p_width;
uniform float p_angle;
uniform float p_offset;
uniform float p_amp;
uniform bool p_flip;
uniform float sheen;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float band(float f, float w) {
  // weiche Kante (1 Pixel bei 1024 px) statt Treppen
  float e = 0.004;
  return smoothstep(0.0, e, f) * (1.0 - smoothstep(w - e, w, f));
}

vec3 pattern_color(vec2 uv, bool mirror) {
  float X = uv.x - center;
  if (mirror) { X = -X; }
  float Y = uv.y - top;
  float H = hem - top;
  float W = body_half * 2.0;
  if (p_flip) { X = -X; }
  vec3 a = c1.rgb;
  vec3 b = c2.rgb;
  vec3 c = c3.rgb;
  float n = max(p_count, 1.0);
  float w = clamp(p_width, 0.0, 1.0);

  if (u_pattern == 1) { // Streifen
    float per = W / n;
    float f = fract(X / per + 0.5 + p_offset);
    return mix(a, b, band(f, w));
  } else if (u_pattern == 2) { // Mittelstreifen
    float half_w = w * W * 0.5;
    float m = 1.0 - smoothstep(half_w - 0.002, half_w + 0.002, abs(X + p_offset * W));
    return mix(a, b, m);
  } else if (u_pattern == 3) { // Ringel
    float per = H / n;
    float f = fract(Y / per + p_offset);
    return mix(a, b, band(f, w));
  } else if (u_pattern == 4) { // Wellen: Bänder mit feinen Linien darin
    float freq = 1.15 / W;
    float wy = Y + p_amp * 0.035 * sin((X + 0.2) * 6.2831853 * freq);
    float per = H / n;
    float f = fract(wy / per + p_offset);
    float inside = band(f, w);
    float lines = 0.5 + 0.5 * sin(f / max(w, 0.01) * 6.2831853 * 5.0);
    vec3 wave = mix(b, c, 0.35 * lines);
    return mix(a, wave, inside);
  } else if (u_pattern == 5) { // Schärpe
    float ang = radians(p_angle);
    vec2 dir = normalize(vec2(-sin(ang), cos(ang)));
    vec2 nrm = vec2(dir.y, -dir.x);
    vec2 p0 = vec2(W * 0.32, 0.0);
    float d = abs(dot(vec2(X, Y) - p0, nrm));
    float half_w = w * W * 0.25;
    return mix(a, b, 1.0 - smoothstep(half_w - 0.002, half_w + 0.002, d));
  } else if (u_pattern == 6) { // Nadelstreifen
    float per = W / n;
    float f = fract(X / per + 0.5 + p_offset);
    float lw = 0.004 + w * 0.01;
    return mix(a, b, band(f * per, lw) );
  } else if (u_pattern == 7) { // Brustring mit Paspel
    float yc = (0.12 + p_offset * 0.6) * H;
    float hh = (0.04 + w * 0.12) * H * 0.5;
    float d = abs(Y - yc);
    float inner = 1.0 - smoothstep(hh - 0.002, hh + 0.002, d);
    float pip = (1.0 - smoothstep(hh + 0.002, hh + 0.004, d)) * smoothstep(hh - 0.001, hh + 0.002, d);
    pip += (1.0 - smoothstep(hh + 0.010, hh + 0.012, d)) * smoothstep(hh + 0.007, hh + 0.009, d);
    vec3 col = mix(a, b, inner);
    return mix(col, c, clamp(pip, 0.0, 1.0));
  } else if (u_pattern == 8) { // Schulterkeile
    float ax = abs(X);
    float ang = radians(p_angle);
    vec2 nrm = normalize(vec2(-sin(ang), cos(ang)));
    float d = dot(vec2(ax, Y), nrm);
    float sp = 0.035 + p_offset * 0.03;
    float k = d / sp;
    float s1 = band(fract(k), w) * step(1.0, k) * step(k, 3.0);
    float zone = smoothstep(0.03, 0.07, ax) * (1.0 - smoothstep(0.30 * H, 0.36 * H, Y));
    return mix(a, b, s1 * zone);
  } else if (u_pattern == 9) { // Tannen (Ton in Ton)
    float per = W / n;
    vec2 q = vec2(X / per + 0.5, Y / (per * 1.6));
    float row = floor(q.y);
    q.x += mod(row, 2.0) * 0.5;
    vec2 l = fract(q);
    float ly = fract(l.y * 3.0);
    float tier = floor(l.y * 3.0);
    float half_w = (0.12 + 0.1 * tier) * ly + 0.03 * tier;
    float tree = 1.0 - smoothstep(half_w - 0.015, half_w + 0.015, abs(l.x - 0.5));
    float trunk = step(abs(l.x - 0.5), 0.03) * step(0.96, l.y);
    return mix(a, b, max(tree, trunk) * 0.95);
  } else if (u_pattern == 10) { // Verlaufsstreifen (Sonnenuntergang)
    float t = smoothstep(0.05, 1.0, Y / H);
    vec3 base = mix(a, c, t);
    float per = W / n;
    float f = fract(X / per + 0.5 + p_offset);
    float s = smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(w, w + 0.25, f));
    return mix(base, mix(b, c, t * 0.7), s * 0.6);
  } else if (u_pattern == 11) { // Kanten (eckige Grafik)
    float m = 0.0;
    // zwei diagonale Bänder über die linke Schulter
    float d1 = (X * 0.9 - Y) / 0.07;
    m = max(m, band(fract(d1), w * 0.55) * step(-2.0, d1) * step(d1, 0.0) * step(X, -0.04));
    // Berg auf der Brust
    float peak = 0.60 * H - abs(X - 0.03) * 1.05;
    float ridge = smoothstep(peak - 0.003, peak + 0.003, Y) * (1.0 - smoothstep(peak + 0.03, peak + 0.033, Y));
    m = max(m, ridge * step(abs(X), 0.22));
    // gestufte Linie rechts unten
    float d2 = (X * 0.9 + Y) / 0.09;
    m = max(m, band(fract(d2), w * 0.4) * step(8.0, d2) * step(d2, 10.0) * step(0.04, X));
    return mix(a, b, m);
  } else if (u_pattern == 12) { // Zweigeteilt
    return mix(a, b, smoothstep(-0.002, 0.002, X));
  } else if (u_pattern == 13) { // Geviertelt
    float sx = smoothstep(-0.002, 0.002, X);
    float sy = smoothstep(0.43 * H - 0.002, 0.43 * H + 0.002, Y);
    return mix(a, b, abs(sx - sy));
  } else if (u_pattern == 14) { // Karo
    float per = W / n;
    vec2 g = floor(vec2(X / per + 0.5, Y / per));
    return mix(a, b, mod(g.x + g.y, 2.0));
  } else if (u_pattern == 15) { // Diagonalstreifen
    float ang = radians(p_angle);
    float r = X * cos(ang) + Y * sin(ang);
    float per = W / n;
    return mix(a, b, band(fract(r / per + p_offset), w));
  } else if (u_pattern == 16) { // Chevron: zwei V-Bänder über der Brust (oben Farbe 3, darunter Farbe 2)
    float slope = tan(radians(clamp(p_angle, 5.0, 70.0)));
    float apex = (0.30 + p_offset * 0.4) * H;
    float d = (apex - abs(X) * slope) - Y;
    float bw = (0.03 + w * 0.06) * H;
    vec3 col = mix(a, c, band(d / bw, 1.0));
    return mix(col, b, band(-d / bw, 1.0));
  } else if (u_pattern == 17) { // Kreuz
    float bw = (0.06 + w * 0.20) * W;
    float yc = (0.36 + p_offset * 0.4) * H;
    float v = 1.0 - smoothstep(bw * 0.5 - 0.002, bw * 0.5 + 0.002, abs(X));
    float h = 1.0 - smoothstep(bw * 0.5 - 0.002, bw * 0.5 + 0.002, abs(Y - yc));
    return mix(a, b, max(v, h));
  } else if (u_pattern == 18) { // Farbverlauf von oben (Farbe 1) nach unten (Farbe 2)
    float t = clamp((Y / H - 0.1 - p_offset * 0.4) / max(0.2, 0.3 + w), 0.0, 1.0);
    return mix(a, b, smoothstep(0.0, 1.0, t));
  } else if (u_pattern == 19) { // Rauten mit feinen Linien (Farbe 3)
    float per = W / n;
    vec2 q = vec2(X / per + 0.5, Y / (per * 1.45) + p_offset);
    float k = mod(floor(q.x + q.y) + floor(q.x - q.y), 2.0);
    vec2 r = vec2(q.x + q.y, q.x - q.y) + 0.5;
    vec2 fr = abs(fract(r) - 0.5);
    float lw = 0.012 + w * 0.02;
    float line = 1.0 - smoothstep(lw, lw + 0.01, min(fr.x, fr.y));
    return mix(mix(a, b, k), c, line * 0.85);
  } else if (u_pattern == 20) { // Abstrakt: Pinselstriche in Farbe 2 und 3
    float ang = radians(p_angle);
    vec2 r = vec2(X * cos(ang) + Y * sin(ang), -X * sin(ang) + Y * cos(ang));
    float sc = W / n;
    vec2 g = r / vec2(sc * 2.0, sc * 0.55);
    vec2 cell = floor(g);
    vec3 col = a;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 id = cell + vec2(float(i), float(j));
        float h1 = hash(id + p_offset * 7.0);
        if (h1 <= 0.25 + w * 0.6) {
        float h2 = hash(id + 13.1);
        float h3 = hash(id + 29.7);
        vec2 l = g - id - vec2(0.5 + (h2 - 0.5) * 0.6, 0.5 + (h3 - 0.5) * 0.5);
        float tilt = (h3 - 0.5) * 1.2;
        l = vec2(l.x, l.y + l.x * tilt);
        float u = clamp(l.x / (0.9 + h2 * 0.6) + 0.5, 0.0, 1.0);
        float thick = (0.28 + 0.34 * h3) * (1.0 - u * 0.85) * smoothstep(0.0, 0.10, u);
        float edge = 0.03 * sin(u * 40.0 + h1 * 20.0);
        float m = (1.0 - smoothstep(thick - 0.02, thick + 0.02, abs(l.y + edge))) * step(abs(l.x), 0.5 * (0.9 + h2 * 0.6));
        col = mix(col, h2 > 0.45 ? b : c, m);
        }
      }
    }
    return col;
  } else if (u_pattern == 21) { // Doppelstreifen: zwei schmale Streifen mittig
    float gap = (0.03 + p_offset * 0.08) * W;
    float sw = (0.02 + w * 0.06) * W;
    float d = abs(abs(X) - gap - sw * 0.5);
    return mix(a, b, 1.0 - smoothstep(sw * 0.5 - 0.002, sw * 0.5 + 0.002, d));
  } else if (u_pattern == 22) { // Seitenbahnen
    float edge = W * (0.5 - (0.08 + w * 0.12));
    float s = smoothstep(edge - 0.002, edge + 0.002, abs(X));
    float pip = band((abs(X) - edge + 0.004) / 0.008, 1.0);
    return mix(mix(a, b, s), c, pip * 0.9);
  } else if (u_pattern == 23) { // Brustband
    float yc = (0.18 + p_offset * 0.5) * H;
    float hh = (0.05 + w * 0.12) * H;
    return mix(a, b, 1.0 - smoothstep(hh - 0.002, hh + 0.002, abs(Y - yc)));
  } else if (u_pattern == 24) { // Schulterjoch mit Paspel (Farbe 3)
    float yl = (0.12 + w * 0.2) * H;
    float m = 1.0 - smoothstep(yl - 0.002, yl + 0.002, Y);
    return mix(mix(a, b, m), c, band((Y - yl) / 0.008, 1.0));
  } else if (u_pattern == 25) { // Diagonal geteilt
    float ang = radians(p_angle);
    float r = X * cos(ang) - (Y - H * (0.45 + p_offset * 0.3)) * sin(ang);
    return mix(a, b, smoothstep(-0.002, 0.002, r));
  } else if (u_pattern == 26) { // Bogen über der Brust
    float yc = (0.30 + p_offset * 0.3) * H - (X * X) * 3.2;
    float hh = (0.03 + w * 0.08) * H;
    return mix(a, b, 1.0 - smoothstep(hh - 0.002, hh + 0.002, abs(Y - yc)));
  } else if (u_pattern == 27) { // Punkte, nach unten größer (Rasterdruck)
    float per = W / n;
    vec2 q = vec2(X / per + 0.5, Y / per);
    q.x += mod(floor(q.y), 2.0) * 0.5;
    float t = clamp(Y / H * (0.6 + w) - p_offset * 0.4, 0.0, 1.0);
    float rr = 0.48 * t;
    float d = length(fract(q) - 0.5);
    return mix(a, b, 1.0 - smoothstep(rr - 0.03, rr + 0.03, d));
  } else if (u_pattern == 28) { // Pixel: Blöcke lösen sich nach oben auf
    float per = W / n;
    vec2 g = floor(vec2(X / per, Y / per));
    float t = clamp((Y / H - 0.25 - p_offset * 0.3) / max(0.2, 0.2 + w), 0.0, 1.0);
    return mix(a, b, step(1.0 - t, hash(g)));
  } else if (u_pattern == 29) { // Zickzack-Ringel
    float per = H / n;
    float zz = abs(fract(X / (W / 5.0)) - 0.5) * (W / 5.0) * 0.9;
    float f = fract((Y + zz) / per + p_offset);
    return mix(a, b, band(f, w));
  } else if (u_pattern == 30) { // Tarnmuster in drei Tönen
    vec2 p = vec2(X, Y) * (3.0 + n * 0.6) + p_offset * 5.0;
    vec2 i0 = floor(p); vec2 f0 = fract(p); f0 = f0 * f0 * (3.0 - 2.0 * f0);
    float v = mix(mix(hash(i0), hash(i0 + vec2(1.0, 0.0)), f0.x), mix(hash(i0 + vec2(0.0, 1.0)), hash(i0 + vec2(1.0, 1.0)), f0.x), f0.y);
    vec2 p2 = p * 2.1 + 3.7;
    vec2 i1 = floor(p2); vec2 f1 = fract(p2); f1 = f1 * f1 * (3.0 - 2.0 * f1);
    v = v * 0.65 + 0.35 * mix(mix(hash(i1), hash(i1 + vec2(1.0, 0.0)), f1.x), mix(hash(i1 + vec2(0.0, 1.0)), hash(i1 + vec2(1.0, 1.0)), f1.x), f1.y);
    vec3 col = mix(a, b, smoothstep(0.44, 0.47, v));
    return mix(col, c, smoothstep(0.62, 0.65, v));
  } else if (u_pattern == 31) { // Marmor (Ton in Ton)
    vec2 p = vec2(X, Y) * 6.0;
    vec2 i0 = floor(p); vec2 f0 = fract(p); f0 = f0 * f0 * (3.0 - 2.0 * f0);
    float v = mix(mix(hash(i0), hash(i0 + vec2(1.0, 0.0)), f0.x), mix(hash(i0 + vec2(0.0, 1.0)), hash(i0 + vec2(1.0, 1.0)), f0.x), f0.y);
    float vein = abs(sin((X * 4.0 + Y * 9.0 + v * 4.0 + p_offset * 3.0) * (1.0 + n * 0.3)));
    return mix(a, b, 1.0 - smoothstep(0.0, 0.08 + w * 0.2, vein));
  } else if (u_pattern == 32) { // Splitter: Dreiecke in drei Tönen
    float per = W / n;
    vec2 q = vec2(X / per, Y / per) + p_offset;
    vec2 g = floor(q); vec2 l = fract(q);
    float up = step(l.x, l.y);
    float h = hash(g + up * 7.3);
    vec3 col = a;
    if (h > 1.0 - w * 0.7) { col = b; } else if (h > 0.85 - w * 0.5) { col = c; }
    return col;
  } else if (u_pattern == 33) { // Gitter aus feinen Linien
    float per = W / n;
    vec2 f = abs(fract(vec2(X / per + 0.5 + p_offset, Y / per)) - 0.5) * per;
    float lw = 0.002 + w * 0.006;
    return mix(a, b, 1.0 - smoothstep(lw, lw + 0.002, min(f.x, f.y)));
  } else if (u_pattern == 34) { // Waben (Ton in Ton)
    float per = W / n;
    vec2 p = vec2(X, Y) / per;
    vec2 r = vec2(1.0, 1.732);
    vec2 h = r * 0.5;
    vec2 a1 = mod(p, r) - h;
    vec2 a2 = mod(p - h, r) - h;
    vec2 gv = dot(a1, a1) < dot(a2, a2) ? a1 : a2;
    vec2 ab = abs(gv);
    float e = 0.5 - max(dot(ab, normalize(vec2(1.0, 1.732))), ab.x);
    return mix(a, b, 1.0 - smoothstep(0.02 + w * 0.05, 0.04 + w * 0.05, e));
  } else if (u_pattern == 35) { // Trikolore: drei senkrechte Bahnen
    float t = X / W + 0.5;
    vec3 col = mix(a, b, smoothstep(0.333, 0.336, t));
    return mix(col, c, smoothstep(0.664, 0.667, t));
  } else if (u_pattern == 36) { // Drei Querbahnen
    float t = Y / H;
    float y1 = 0.30 + p_offset * 0.2;
    vec3 col = mix(a, b, smoothstep(y1, y1 + 0.003, t));
    return mix(col, c, smoothstep(y1 + 0.3, y1 + 0.303, t));
  } else if (u_pattern == 37) { // Abgesetzter Saum unten
    float yl = (0.62 + p_offset * 0.25 - w * 0.2) * H;
    float m = smoothstep(yl - 0.002, yl + 0.002, Y);
    return mix(mix(a, b, m), c, band((Y - yl + 0.004) / 0.008, 1.0));
  } else if (u_pattern == 38) { // Fischgrät (Ton in Ton)
    float per = W / n;
    float col = floor(X / per);
    float s = mod(col, 2.0) * 2.0 - 1.0;
    float f = fract((Y + s * (X - col * per)) / (per * 0.5) + p_offset);
    return mix(a, b, band(f, w * 0.6 + 0.1));
  } else if (u_pattern == 39) { // Feine Querstreifen
    float per = H / (n * 3.0);
    float f = fract(Y / per + p_offset);
    return mix(a, b, band(f * per, 0.002 + w * 0.006));
  } else if (u_pattern == 40) { // Großer Pfeil nach oben
    float apex = (0.12 + p_offset * 0.3) * H;
    float slope = tan(radians(clamp(p_angle, 10.0, 70.0)));
    float d = Y - (apex + abs(X) * slope);
    float bw = (0.08 + w * 0.15) * H;
    return mix(a, b, band(d / bw, 1.0));
  } else if (u_pattern == 41) { // Strahlen vom Kragen
    float ang = atan(X, Y + 0.08);
    float f = fract(ang / 6.2831853 * n * 4.0 + p_offset);
    float fade = smoothstep(0.05, 0.25, Y / H);
    return mix(a, b, band(f, w) * fade);
  } else if (u_pattern == 42) { // Große Welle teilt das Trikot
    float yc = (0.5 + p_offset * 0.3) * H + 0.06 * sin((X / W) * 6.2831853 * (0.6 + n * 0.1));
    return mix(a, b, smoothstep(yc - 0.002, yc + 0.002, Y));
  } else if (u_pattern == 43) { // Streifen laufen nach unten aus
    float per = W / n;
    float f = fract(X / per + 0.5 + p_offset);
    float t = 1.0 - smoothstep(0.2, 0.75, Y / H);
    return mix(a, b, band(f, w * t));
  } else if (u_pattern == 44) { // Kreise um die Brust
    float d = length(vec2(X - W * 0.18, Y - 0.22 * H));
    float per = W / n;
    float f = fract(d / per - p_offset);
    return mix(a, b, band(f, w) * (1.0 - smoothstep(0.6 * H, 0.75 * H, d)));
  } else if (u_pattern == 45) { // Waagerecht geteilt
    float yl = (0.45 + p_offset * 0.3) * H;
    return mix(a, b, smoothstep(yl - 0.002, yl + 0.002, Y));
  } else if (u_pattern == 46) { // Schulterband über Schultern und Ärmel
    float yl = (0.04 + w * 0.1) * H;
    float m = 1.0 - smoothstep(yl - 0.002, yl + 0.002, Y - abs(X) * 0.18);
    return mix(a, b, m * smoothstep(0.04, 0.06, abs(X)));
  } else if (u_pattern == 47) { // Einzelner Streifen seitlich der Mitte
    float xc = (0.12 + p_offset * 0.2) * W;
    float hw = (0.03 + w * 0.08) * W;
    return mix(a, b, 1.0 - smoothstep(hw - 0.002, hw + 0.002, abs(X - xc)));
  } else if (u_pattern == 48) { // Vichy-Karo (feines Hemdkaro)
    float per = W / (n * 2.0);
    vec2 g = mod(floor(vec2(X / per + 0.5, Y / per)), 2.0);
    return mix(a, b, (g.x + g.y) * 0.5);
  } else if (u_pattern == 49) { // Diagonales Linienraster
    float per = W / n;
    vec2 r = vec2(X + Y, X - Y) / per + p_offset;
    vec2 f = abs(fract(r) - 0.5) * per;
    float lw = 0.002 + w * 0.006;
    return mix(a, b, 1.0 - smoothstep(lw, lw + 0.002, min(f.x, f.y)));
  }
  return a;
}

`;

export const KIT_FRAG = KIT_PATTERN_GLSL + `
void main() {
  vec2 uv = v_uv;
  vec4 m = texture2D(mask_tex, uv);
  float inner = texture2D(mask2_tex, uv).r;
  float s = texture2D(shade_tex, uv).r * 2.0;

  vec3 col = pattern_color(uv, false);
  if (sleeve_swap) { col = mix(col, pattern_color(uv, true), m.b); }
  if (sleeve_plain) { col = mix(col, c1, m.b); }
  if (sleeve_own) { col = mix(col, col_sleeve, m.b); }
  col = mix(col, col_cuff, m.g);
  // Innenseite einfarbig (Wunsch Pascal 14.12.2026): Grundfarbe im Schatten,
  // klar abgesetzt vom Kragen, der danach obenauf liegt.
  vec3 inner_col = c1 * 0.72;
  if (distance(inner_col, col_collar) < 0.3) {
    inner_col = dot(c1, vec3(0.299, 0.587, 0.114)) > 0.12 ? c1 * 0.45 : mix(c1, vec3(1.0), 0.3);
  }
  float inside = smoothstep(0.1, 0.6, inner);
  col = mix(col, inner_col, inside);
  col = mix(col, col_collar, m.r);
  // Innenseite ohne Falten, Etikett und Schatten der Vorlage: eine Fläche (Pascal 14.12.2026)
  s = mix(s, 0.92, inside * (1.0 - m.r));

  if (has_crest) {
    vec2 q = (uv - crest_rect.xy) / crest_rect.zw;
    if (q.x >= 0.0 && q.y >= 0.0 && q.x <= 1.0 && q.y <= 1.0) {
      vec4 cr = texture2D(crest_tex, q);
      col = col * (1.0 - cr.a) + cr.rgb;
    }
  }

  vec3 lit = col * s + max(s - 1.0, 0.0) * (vec3(1.0) - col) * sheen;
  float a = m.a;
  gl_FragColor = vec4(clamp(lit, 0.0, 1.0) * a, a);
}`;
