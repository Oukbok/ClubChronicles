// Bild eines Ausweichstadions: Standbild aus dem 3D-Modell (src/stadium3d/viewer.ts stadiumStill), einmal je Angebot erzeugt.
// Es zeigt ein Stadion der passenden Größe in der Farbe des Vereins – kein Abbild eines bestimmten Stadions.
import { useEffect, useState } from 'react';
import type { AwayVenue } from '../../../game/stadiumBuild';
import { REBUILD_MIN, rebuildBlocks } from '../../../engine/stadiumStandard';

const cache = new Map<string, string>();

export function VenueStill({ venue, year }: { venue: AwayVenue; year: number }) {
  const key = `${venue.id}:${venue.capacity}`;
  const [url, setUrl] = useState<string | null>(cache.get(key) ?? null);
  useEffect(() => {
    if (cache.has(key)) { setUrl(cache.get(key)!); return; }
    let live = true;
    import('../../../stadium3d/viewer').then((m) => {
      // ältere Bauweise: Nachbarn und städtische Stadien sind selten neu
      const blocks = rebuildBlocks({ capacity: Math.max(REBUILD_MIN, venue.capacity), standing: 2, roof: 'partial', lounges: 0, vip: false }, Math.max(1955, year - 25));
      const img = m.stadiumStill({ blocks, track: venue.track, primary: venue.color ?? '#8a9097' }, 448, 252, { az: 0.6, el: 0.62, zoom: 2.1, year });
      cache.set(key, img);
      if (live) setUrl(img);
    }).catch(() => { /* ohne WebGL bleibt die Fläche leer */ });
    return () => { live = false; };
  }, [key]);
  return url ? <img className="spl-venue-img" src={url} alt="" /> : <span className="spl-venue-img" />;
}
