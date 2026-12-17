// Reliefkarte eines Landes (Wettbewerbe › Liga, Box über den Begegnungen – Wunsch Pascal 12/2026).
// Gleiche Quelle wie die Karte „Anreise“ in „Nächstes Spiel“ (screens/prematch/PrematchMap.tsx): das in ChatGPT
// gestaltete Kartenbild images/prematch/maps/<code>.webp, sonst die Natural-Earth-Karte in Papierfarben.
// Ohne Landesvorlage (data/prematchImages.ts MAP_CALIBRATION) gibt es keine Karte → `null`.
import { WORLD_BORDERS, WORLD_LAND } from '../../data/campWorldMap';
import { MAP_CALIBRATION, mapCountryOf, mapImage } from '../../data/prematchImages';

/** Kartencode zum Flaggen-Schlüssel („Deutschland“ → ger, vor dem 3. 10. 1990 frg) oder null. */
export function reliefCode(countryKey: string, date: string): string | null {
  return mapCountryOf(countryKey, date);
}

// „meet“ statt „slice“: die schmale Box schnitt sonst Länder seitlich ab (Deutschland im Osten, Wunsch Pascal 17.12.2026).
// Der Rand oberhalb/unterhalb zeigt das übrige Kartenbild bzw. das Meer.
export function CountryRelief({ code, name }: { code: string; name: string }) {
  const cal = MAP_CALIBRATION[code];
  if (!cal) return null;
  const img = mapImage(code);
  const [vx, vy, vw, vh] = cal.view;
  return (
    <div className="cmp-relief">
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Karte: ${name}`}>
        <rect x={vx - vw} y={vy - vh} width={vw * 3} height={vh * 3} className="pm-sea" />
        {img
          ? <image href={img} width={cal.width} height={cal.height} />
          : (
            <g transform={`matrix(${cal.pxPerDegLon} 0 0 ${cal.pxPerDegLat} ${-cal.lon0 * cal.pxPerDegLon} ${cal.lat1 * cal.pxPerDegLat})`}>
              <path d={WORLD_LAND} className="pm-land" vectorEffect="non-scaling-stroke" />
              <path d={WORLD_BORDERS} className="pm-border" vectorEffect="non-scaling-stroke" />
            </g>
          )}
      </svg>
    </div>
  );
}
