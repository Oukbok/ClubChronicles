// Vorschaubild für den Steam-Workshop (512 × 512 PNG): Navy-Fläche mit Logo und Name des Datensatzes.
// Farben aus den Tokens des Editors (keine festen Werte); ohne Canvas kein Bild (Steam nimmt dann seines).
const LOGO = 'assets/start/club-chronicles-logo.webp';

function token(name: string, fallbackVar: string): string {
  const css = getComputedStyle(document.documentElement);
  return css.getPropertyValue(name).trim() || css.getPropertyValue(fallbackVar).trim();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

/** Zeilen umbrechen (höchstens `max` Zeilen). */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > width && line) { out.push(line); line = w; } else line = t;
    if (out.length === max) break;
  }
  if (out.length < max && line) out.push(line);
  return out;
}

export async function workshopPreview(title: string, author?: string): Promise<Uint8Array | undefined> {
  try {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return undefined;
    ctx.fillStyle = token('--navy', '--text');
    ctx.fillRect(0, 0, 512, 512);
    const logo = await loadImage(LOGO);
    if (logo) {
      const w = 260, h = (logo.height / logo.width) * w;
      ctx.drawImage(logo, (512 - w) / 2, 40, w, h);
    }
    const ink = token('--navy-ink', '--bg');
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = `600 40px ${token('--font-display', '--font-ui') || 'sans-serif'}`;
    const lines = wrap(ctx, title.toUpperCase(), 440, 2);
    lines.forEach((l, i) => ctx.fillText(l, 256, 360 + i * 46));
    ctx.globalAlpha = 0.7;
    ctx.font = `500 22px ${token('--font-ui', '--font-display') || 'sans-serif'}`;
    ctx.fillText(author ? `Datensatz von ${author}` : 'Datensatz', 256, 470);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : undefined;
  } catch { return undefined; }
}
