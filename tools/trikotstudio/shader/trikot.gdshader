// Club Chronicles – Trikot-Shader
// Setzt ein Trikot aus einer Schnitt-Vorlage zusammen:
//   shade_tex  Graustufen: Licht, Falten, Stoff (0,5 = neutral, heller = Glanzlicht)
//   mask_tex   R = Kragen, G = Bündchen, B = Ärmel, A = Umriss
//   mask2_tex  R = Innenseite (Nacken)
// Farben und Muster kommen aus den Uniforms, das Wappen als eigene Textur.
// Muster-Nummern siehe skripte/trikot_daten.gd (MUSTER).
shader_type canvas_item;

uniform sampler2D shade_tex : filter_linear_mipmap;
uniform sampler2D mask_tex : filter_linear_mipmap;
uniform sampler2D mask2_tex : filter_linear_mipmap;
uniform sampler2D crest_tex : filter_linear_mipmap;
uniform sampler2D sponsor_tex : filter_linear_mipmap;
uniform bool has_crest = false;
uniform bool has_sponsor = false;
uniform vec4 crest_rect = vec4(0.58, 0.21, 0.12, 0.16);
uniform vec4 sponsor_rect = vec4(0.36, 0.33, 0.26, 0.09);

// Lage des Rumpfs in der Vorlage (aus vorlagen.json)
uniform float center = 0.5;
uniform float body_half = 0.23;
uniform float top = 0.01;
uniform float hem = 0.99;

uniform vec4 c1 : source_color = vec4(0.8, 0.1, 0.1, 1.0);
uniform vec4 c2 : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform vec4 c3 : source_color = vec4(0.1, 0.1, 0.1, 1.0);
uniform vec4 col_collar : source_color = vec4(1.0);
uniform vec4 col_cuff : source_color = vec4(1.0);
uniform vec4 col_sleeve : source_color = vec4(1.0);
uniform bool sleeve_own = false;
uniform bool sleeve_plain = false; // Muster nur auf dem Rumpf, Ärmel in der Grundfarbe
uniform bool sleeve_swap = false; // Ärmel gespiegelt: bei Zweigeteilt/Geviertelt der linke Ärmel in der rechten Farbe

uniform int pattern = 0;
uniform float p_count = 6.0;
uniform float p_width = 0.5;
uniform float p_angle = 35.0;
uniform float p_offset = 0.0;
uniform float p_amp = 1.0;
uniform bool p_flip = false;

uniform float sheen = 0.35;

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

	if (pattern == 1) { // Streifen
		float per = W / n;
		float f = fract(X / per + 0.5 + p_offset);
		return mix(a, b, band(f, w));
	} else if (pattern == 2) { // Mittelstreifen
		float half_w = w * W * 0.5;
		float m = 1.0 - smoothstep(half_w - 0.002, half_w + 0.002, abs(X + p_offset * W));
		return mix(a, b, m);
	} else if (pattern == 3) { // Ringel
		float per = H / n;
		float f = fract(Y / per + p_offset);
		return mix(a, b, band(f, w));
	} else if (pattern == 4) { // Wellen: Bänder mit feinen Linien darin
		float freq = 1.15 / W;
		float wy = Y + p_amp * 0.035 * sin((X + 0.2) * 6.2831853 * freq);
		float per = H / n;
		float f = fract(wy / per + p_offset);
		float inside = band(f, w);
		float lines = 0.5 + 0.5 * sin(f / max(w, 0.01) * 6.2831853 * 5.0);
		vec3 wave = mix(b, c, 0.35 * lines);
		return mix(a, wave, inside);
	} else if (pattern == 5) { // Schärpe
		float ang = radians(p_angle);
		vec2 dir = normalize(vec2(-sin(ang), cos(ang)));
		vec2 nrm = vec2(dir.y, -dir.x);
		vec2 p0 = vec2(W * 0.32, 0.0);
		float d = abs(dot(vec2(X, Y) - p0, nrm));
		float half_w = w * W * 0.25;
		return mix(a, b, 1.0 - smoothstep(half_w - 0.002, half_w + 0.002, d));
	} else if (pattern == 6) { // Nadelstreifen
		float per = W / n;
		float f = fract(X / per + 0.5 + p_offset);
		float lw = 0.004 + w * 0.01;
		return mix(a, b, band(f * per, lw) );
	} else if (pattern == 7) { // Brustring mit Paspel
		float yc = (0.12 + p_offset * 0.6) * H;
		float hh = (0.04 + w * 0.12) * H * 0.5;
		float d = abs(Y - yc);
		float inner = 1.0 - smoothstep(hh - 0.002, hh + 0.002, d);
		float pip = (1.0 - smoothstep(hh + 0.002, hh + 0.004, d)) * smoothstep(hh - 0.001, hh + 0.002, d);
		pip += (1.0 - smoothstep(hh + 0.010, hh + 0.012, d)) * smoothstep(hh + 0.007, hh + 0.009, d);
		vec3 col = mix(a, b, inner);
		return mix(col, c, clamp(pip, 0.0, 1.0));
	} else if (pattern == 8) { // Schulterkeile
		float ax = abs(X);
		float ang = radians(p_angle);
		vec2 nrm = normalize(vec2(-sin(ang), cos(ang)));
		float d = dot(vec2(ax, Y), nrm);
		float sp = 0.035 + p_offset * 0.03;
		float k = d / sp;
		float s1 = band(fract(k), w) * step(1.0, k) * step(k, 3.0);
		float zone = smoothstep(0.03, 0.07, ax) * (1.0 - smoothstep(0.30 * H, 0.36 * H, Y));
		return mix(a, b, s1 * zone);
	} else if (pattern == 9) { // Tannen (Ton in Ton)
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
	} else if (pattern == 10) { // Verlaufsstreifen (Sonnenuntergang)
		float t = smoothstep(0.05, 1.0, Y / H);
		vec3 base = mix(a, c, t);
		float per = W / n;
		float f = fract(X / per + 0.5 + p_offset);
		float s = smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(w, w + 0.25, f));
		return mix(base, mix(b, c, t * 0.7), s * 0.6);
	} else if (pattern == 11) { // Kanten (eckige Grafik)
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
	} else if (pattern == 12) { // Zweigeteilt
		return mix(a, b, smoothstep(-0.002, 0.002, X));
	} else if (pattern == 13) { // Geviertelt
		float sx = smoothstep(-0.002, 0.002, X);
		float sy = smoothstep(0.43 * H - 0.002, 0.43 * H + 0.002, Y);
		return mix(a, b, abs(sx - sy));
	} else if (pattern == 14) { // Karo
		float per = W / n;
		vec2 g = floor(vec2(X / per + 0.5, Y / per));
		return mix(a, b, mod(g.x + g.y, 2.0));
	} else if (pattern == 15) { // Diagonalstreifen
		float ang = radians(p_angle);
		float r = X * cos(ang) + Y * sin(ang);
		float per = W / n;
		return mix(a, b, band(fract(r / per + p_offset), w));
	} else if (pattern == 16) { // Chevron: zwei V-Bänder über der Brust (oben Farbe 3, darunter Farbe 2)
		float slope = tan(radians(clamp(p_angle, 5.0, 70.0)));
		float apex = (0.30 + p_offset * 0.4) * H;
		float d = (apex - abs(X) * slope) - Y;
		float bw = (0.03 + w * 0.06) * H;
		vec3 col = mix(a, c, band(d / bw, 1.0));
		return mix(col, b, band(-d / bw, 1.0));
	} else if (pattern == 17) { // Kreuz
		float bw = (0.06 + w * 0.20) * W;
		float yc = (0.36 + p_offset * 0.4) * H;
		float v = 1.0 - smoothstep(bw * 0.5 - 0.002, bw * 0.5 + 0.002, abs(X));
		float h = 1.0 - smoothstep(bw * 0.5 - 0.002, bw * 0.5 + 0.002, abs(Y - yc));
		return mix(a, b, max(v, h));
	} else if (pattern == 18) { // Farbverlauf von oben (Farbe 1) nach unten (Farbe 2)
		float t = clamp((Y / H - 0.1 - p_offset * 0.4) / max(0.2, 0.3 + w), 0.0, 1.0);
		return mix(a, b, smoothstep(0.0, 1.0, t));
	} else if (pattern == 19) { // Rauten mit feinen Linien (Farbe 3)
		float per = W / n;
		vec2 q = vec2(X / per + 0.5, Y / (per * 1.45) + p_offset);
		float k = mod(floor(q.x + q.y) + floor(q.x - q.y), 2.0);
		vec2 r = vec2(q.x + q.y, q.x - q.y) + 0.5;
		vec2 fr = abs(fract(r) - 0.5);
		float lw = 0.012 + w * 0.02;
		float line = 1.0 - smoothstep(lw, lw + 0.01, min(fr.x, fr.y));
		return mix(mix(a, b, k), c, line * 0.85);
	} else if (pattern == 20) { // Abstrakt: Pinselstriche in Farbe 2 und 3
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
				if (h1 > 0.25 + w * 0.6) { continue; }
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
		return col;
	}
	return a;
}

vec4 layer(sampler2D tex, vec4 rect, vec2 uv) {
	vec2 q = (uv - rect.xy) / rect.zw;
	if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { return vec4(0.0); }
	return texture(tex, q);
}

void fragment() {
	vec2 uv = UV;
	vec4 m = texture(mask_tex, uv);
	float inner = texture(mask2_tex, uv).r;
	float s = texture(shade_tex, uv).r * 2.0;

	vec3 col = pattern_color(uv, false);
	if (sleeve_swap) { col = mix(col, pattern_color(uv, true), m.b); }
	if (sleeve_plain) { col = mix(col, c1.rgb, m.b); }
	if (sleeve_own) { col = mix(col, col_sleeve.rgb, m.b); }
	col = mix(col, col_cuff.rgb, m.g);
	col = mix(col, col_collar.rgb, m.r);
	col = mix(col, c1.rgb * 0.9, inner);

	if (has_sponsor) {
		vec4 sp = layer(sponsor_tex, sponsor_rect, uv);
		col = mix(col, sp.rgb, sp.a * (1.0 - m.r));
	}
	if (has_crest) {
		vec4 cr = layer(crest_tex, crest_rect, uv);
		col = mix(col, cr.rgb, cr.a);
	}

	// Licht: Farbe × Schattierung, Glanz auf dunklen Stoffen aufhellen
	vec3 lit = col * s + max(s - 1.0, 0.0) * (vec3(1.0) - col) * sheen;
	COLOR = vec4(clamp(lit, 0.0, 1.0), m.a);
}
