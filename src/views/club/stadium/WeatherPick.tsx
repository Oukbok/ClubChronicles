// Wetter und Uhrzeit der Spieltagsansicht im 3D-Stadion (matchWeather.ts): Standard = nächstes Heimspiel,
// zum Ansehen frei wählbar. Daneben eine kurze Angabe (Tag, Anstoß, Temperatur).
import Select from '../../../ui/Select';
import type { StadiumWeather, TimeChoice, WeatherChoice } from './matchWeather';
import { WEATHER_NAME } from './matchWeather';

export function WeatherPick({ weather, time, info, onWeather, onTime }: {
  weather: WeatherChoice; time: TimeChoice; info: StadiumWeather; onWeather: (w: WeatherChoice) => void; onTime: (t: TimeChoice) => void;
}) {
  const day = `${Number(info.date.slice(8, 10))}.${Number(info.date.slice(5, 7))}. ${info.time}`;
  return (
    <div className="sv-weather">
      <Select className="sv-wx" size="s" width={150} value={weather} onChange={(v) => onWeather(v as WeatherChoice)} title="Wetter der Spieltagsansicht: wie beim nächsten Heimspiel oder zum Ansehen frei gewählt"
        options={[{ value: 'auto', label: 'Wie Heimspiel' }, ...(Object.keys(WEATHER_NAME) as (keyof typeof WEATHER_NAME)[]).map((k) => ({ value: k, label: WEATHER_NAME[k] }))]} />
      <Select className="sv-time" size="s" width={120} value={time} onChange={(v) => onTime(v as TimeChoice)} title="Uhrzeit: Anstoßzeit des nächsten Heimspiels oder frei gewählt"
        options={[{ value: 'auto', label: 'Anstoßzeit' }, ...(['13:30', '15:30', '18:30', '20:45'] as const).map((t) => ({ value: t, label: `${t} Uhr` }))]} />
      <span className="sv-wx-note" title={info.fixture ? 'Nächstes Heimspiel' : 'Kein Heimspiel mehr angesetzt: heutiges Datum'}>
        <span translate="no">{day}</span> · <span>{WEATHER_NAME[info.cond.weather]}</span> · <span translate="no">{`${Math.round(info.cond.temp)} °C`}</span>
      </span>
    </div>
  );
}
