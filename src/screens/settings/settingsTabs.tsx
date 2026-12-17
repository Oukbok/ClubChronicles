import type { AppSettings, DisplayMode } from '../../engine/save';
import { RESOLUTION_GROUPS } from '../../ui/DisplayFrame';
import Select from '../../ui/Select';
import { previewClick } from '../../ui/clickSound';
import { DESK_DEFAULT, DESK_WOODS, deskThumb } from '../../ui/desk';
import { THEME_DEFAULT, type Theme } from '../../ui/theme';
import type { Cones3d, Gfx3d } from '../../ui/gfx3d';
import { pressFreqOf } from '../../game/pressConf/freq';
import { SetGroup, SetRow, Seg, Slider, Switch } from './settingsParts';
import { LANGUAGES, resolveLang, type Lang } from '../../i18n';

// =============================================================================
// EINSTELLUNGEN – Inhalt der vier Reiter
// =============================================================================

export type SettingsTab = 'spiel' | 'fenster' | 'text' | 'anzeige';
export const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'spiel', label: 'Spielablauf' },
  { id: 'fenster', label: 'Fenster & Shows' },
  { id: 'text', label: 'Textmodus' },
  { id: 'anzeige', label: 'Anzeige & Ton' },
];

type P = { s: AppSettings; set: (patch: Partial<AppSettings>) => void; inGame?: boolean };

const SPEED3 = [['langsam', 'Langsam'], ['normal', 'Normal'], ['schnell', 'Schnell']] as const;
const secs = (ms: number) => `${(ms / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;

export function SettingsTabBody({ tab, s, set, inGame }: P & { tab: SettingsTab }) {
  if (tab === 'spiel') return <GameTab s={s} set={set} />;
  if (tab === 'fenster') return <ShowsTab s={s} set={set} inGame={inGame} />;
  if (tab === 'text') return <TextTab s={s} set={set} />;
  return <DisplayTab s={s} set={set} />;
}

function GameTab({ s, set }: P) {
  return (
    <>
      <SetGroup title="Zeit & Speichern">
        <SetRow title="Spieltempo" note="Wie lange ein Tag dauert, wenn die Zeit läuft.">
          <Slider value={s.speedMs} min={300} max={1600} step={100} onChange={(v) => set({ speedMs: v })} fmt={(v) => `${secs(v)} je Tag`} />
        </SetRow>
        <SetRow title="Automatisch speichern" note="Am Saisonende und bei wichtigen Meilensteinen.">
          <Switch on={s.autosave} onChange={(v) => set({ autosave: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Spielwelt">
        <SetRow title="Zufallsereignisse" note="Heimweh, Disziplinfälle, Mäzen, Fanprotest, Grippewelle …">
          <Seg value={s.eventFrequency ?? 'normal'} options={[['wenige', 'Wenige'], ['normal', 'Normal'], ['viele', 'Viele']]} onChange={(v) => set({ eventFrequency: v })} />
        </SetRow>
        <SetRow title="Gehälter anzeigen" note="Landesüblich: je Sprache wie üblich (Deutsch und Spanisch pro Jahr, Englisch pro Woche, Französisch und Portugiesisch pro Monat). Gilt auch für Eingaben in Verhandlungen.">
          <Seg value={s.wagePeriod ?? 'auto'} options={[['auto', 'Landesüblich'], ['jahr', 'Pro Jahr'], ['monat', 'Pro Monat'], ['woche', 'Pro Woche']]} onChange={(v) => set({ wagePeriod: v })} />
        </SetRow>
        <SetRow title="Qualifikation Hallenfinale" note="1988–2001: Schnitt (Ø Punkte je Spiel, wie damals) oder Platzierungspunkte je Turnier (Sieger 10, Zweiter 7, Dritter 5 …).">
          <Seg value={s.indoorScoring ?? 'schnitt'} options={[['schnitt', 'Schnitt'], ['platz', 'Platzierung']]} onChange={(v) => set({ indoorScoring: v })} />
        </SetRow>
      </SetGroup>
    </>
  );
}

function ShowsTab({ s, set, inGame }: P) {
  const brief = s.briefingAuto !== false;
  const draw = s.drawShow ?? 'immer';
  const indoor = s.indoorShow ?? 'an';
  const rating = s.ratingShow ?? 'an';
  return (
    <>
      <SetGroup title="Saison & Spieltag">
        <SetRow title="Saison-Briefing" note="Öffnet sich zum Spielstart und bei jedem Saisonwechsel.">
          <Switch on={brief} onChange={(v) => set({ briefingAuto: v })} />
        </SetRow>
        <SetRow sub off={!brief} title="Auftakt-Animation" note="Kurzer Vorspann vor dem Briefing.">
          <Switch on={s.briefingIntro !== false} disabled={!brief} onChange={(v) => set({ briefingIntro: v })} />
        </SetRow>
        <SetRow title="Vorschau „Nächstes Spiel“" note="Vor jedem eigenen Pflichtspiel. Aus: Knöpfe oben rechts in der Kopfleiste.">
          <Switch on={s.prematchScreen !== false} onChange={(v) => set({ prematchScreen: v })} />
        </SetRow>
        <SetRow title="Gegnerbericht vor dem Spiel" note="Kommt vor der Vorschau, danach geht es zur Aufstellung. Gelesen und umgesetzt bringt er einen kleinen Vorteil im Spiel.">
          <Switch on={s.oppReportFirst !== false} onChange={(v) => set({ oppReportFirst: v })} />
        </SetRow>
        <SetRow title="Spielbericht nach dem Spiel" note="Nach „Simulieren“ und nach dem Textmodus. Bleibt immer unter Aufstellung › Spielplan abrufbar.">
          <Seg value={s.matchReport ?? 'immer'} options={[['immer', 'Immer'], ['pokal', 'Nur Pokale'], ['nie', 'Nie']]} onChange={(v) => set({ matchReport: v })} />
        </SetRow>
        <SetRow title="Interviews & Pressekonferenzen" note={inGame
          ? 'Wie oft dich die Presse vor und nach Spielen befragt. Gilt für diesen Spielstand.'
          : 'Wie oft dich die Presse vor und nach Spielen befragt. Vorgabe für neue Spiele, im Spiel jederzeit änderbar.'}>
          <Seg value={pressFreqOf(s.pressConf)} options={[['off', 'Aus'], ['occasional', 'Gelegentlich'], ['frequent', 'Häufig']]} onChange={(v) => set({ pressConf: v })} />
        </SetRow>
        <SetRow title="Co-Trainer-Hinweise" note={inGame
          ? 'Kurze Hinweise unten rechts, was gerade wichtig ist. Laufen bis zum Saisonende, gelten für diesen Spielstand.'
          : 'Begleitete erste Saison: kurze Hinweise des Co-Trainers. Vorgabe für neue Spiele, im Spiel jederzeit änderbar.'}>
          <Switch on={s.coachGuide !== false} onChange={(v) => set({ coachGuide: v })} />
        </SetRow>
        <SetRow title="Transferfenster-Rückblick" note="Top-Transfers und eigene Transferbilanz nach jedem Fensterschluss.">
          <Switch on={s.transferWindowShow !== false} onChange={(v) => set({ transferWindowShow: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Wettbewerbe">
        <SetRow title="Pokalauslosung" note="Ziehung als Show. Eine Nachricht kommt immer.">
          <Seg value={draw} options={[['immer', 'Immer'], ['eigener', 'Mit eigenem Verein'], ['aus', 'Nur Nachricht']]} onChange={(v) => set({ drawShow: v })} />
        </SetRow>
        <SetRow sub off={draw === 'aus'} title="Tempo der Auslosung">
          <Seg value={s.drawSpeed ?? 'normal'} options={SPEED3} disabled={draw === 'aus'} onChange={(v) => set({ drawSpeed: v })} />
        </SetRow>
        <SetRow title="Hallenturniere" note="Turniertag deines Vereins (Winterpause bis 2004) als Show oder im Hintergrund.">
          <Seg value={indoor} options={[['an', 'Als Show'], ['aus', 'Im Hintergrund']]} onChange={(v) => set({ indoorShow: v })} />
        </SetRow>
        <SetRow sub off={indoor === 'aus'} title="Tempo der Hallenturniere">
          <Seg value={s.indoorSpeed ?? 'normal'} options={SPEED3} disabled={indoor === 'aus'} onChange={(v) => set({ indoorSpeed: v })} />
        </SetRow>
        <SetRow title="Ehrungen" note="Die Besten der Saison und die Gala zum Kristallstern.">
          <Seg value={s.awardsShow ?? 'an'} options={[['an', 'Zeremonie'], ['aus', 'Nur Nachricht']]} onChange={(v) => set({ awardsShow: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Kader">
        <SetRow title="Bewertungsrunde" note="Auf- und Abwertungen mit Begründung je Spieler. Steht auch im Spielerprofil.">
          <Seg value={rating} options={[['an', 'Als Show'], ['aus', 'Kompakte Liste']]} onChange={(v) => set({ ratingShow: v })} />
        </SetRow>
        <SetRow sub off={rating === 'aus'} title="Tempo der Bewertungsrunde">
          <Seg value={s.ratingSpeed ?? 'normal'} options={SPEED3} disabled={rating === 'aus'} onChange={(v) => set({ ratingSpeed: v })} />
        </SetRow>
        <SetRow sub off={rating === 'aus'} title="Nach jedem Spieler warten" note="Weiter erst mit „Spieler vor“.">
          <Switch on={!!s.ratingStepwise} disabled={rating === 'aus'} onChange={(v) => set({ ratingStepwise: v })} />
        </SetRow>
      </SetGroup>
    </>
  );
}

function TextTab({ s, set }: P) {
  return (
    <>
      <SetGroup title="Ablauf">
        <SetRow title="Lesetempo" note="Wie schnell der Ticker läuft.">
          <Seg value={s.matchTextSpeed ?? 'normal'} options={[['langsam', 'Langsam'], ['normal', 'Normal'], ['schnell', 'Schnell'], ['rasant', 'Rasant']]} onChange={(v) => set({ matchTextSpeed: v })} />
        </SetRow>
        <SetRow title="Spannungsmoment" note="Bei Großchancen löst sich der Text erst spät auf.">
          <Switch on={s.matchSuspense !== false} onChange={(v) => set({ matchSuspense: v })} />
        </SetRow>
        <SetRow title="Automatische Wechsel" note="Der Co-Trainer wechselt Verletzte und Erschöpfte selbst aus.">
          <Switch on={!!s.matchAutoSubs} onChange={(v) => set({ matchAutoSubs: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Anhalten">
        <SetRow title="Zur Halbzeit" note="Wechsel-Bildschirm mit Halbzeitansprache.">
          <Switch on={s.matchHalftimeTalk !== false} onChange={(v) => set({ matchHalftimeTalk: v })} />
        </SetRow>
        <SetRow title="Wenn ein Wechsel ansteht" note="Verletzung, Platzverweis, Erschöpfung oder Vorschlag des Co-Trainers.">
          <Switch on={s.matchStopSubs !== false} onChange={(v) => set({ matchStopSubs: v })} />
        </SetRow>
        <SetRow title="Zur Schlussphase" note="In der 75. Minute.">
          <Switch on={!!s.matchStopLate} onChange={(v) => set({ matchStopLate: v })} />
        </SetRow>
        <SetRow title="Bei Rückstand" note="Wenn deine Elf in Rückstand gerät.">
          <Switch on={!!s.matchStopBehind} onChange={(v) => set({ matchStopBehind: v })} />
        </SetRow>
      </SetGroup>
    </>
  );
}

function DisplayTab({ s, set }: P) {
  const vol = s.clickVolume ?? 60;
  return (
    <>
      <SetGroup title="Darstellung">
        <SetRow title="Hell oder dunkel" note="Dunkel schont abends die Augen: Holz abgedunkelt, Boxen in Graphit.">
          <Seg value={s.colorMode ?? THEME_DEFAULT} options={[['hell', 'Hell'], ['dunkel', 'Dunkel']] as [Theme, string][]} onChange={(v) => set({ colorMode: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Tischplatte">
        <div className="stw-desk">
          {DESK_WOODS.map((w) => {
            const on = (s.desk ?? DESK_DEFAULT) === w.id;
            return (
              <button key={w.id} type="button" className={`stw-wood${on ? ' on' : ''}`} aria-pressed={on} onClick={() => set({ desk: w.id })}>
                <img src={deskThumb(w.id)} alt="" draggable={false} />
                <span>{w.label}</span>
              </button>
            );
          })}
        </div>
      </SetGroup>
      <SetGroup title="Bildschirm">
        <SetRow title="Auflösung" note="Das Spiel ist für 4K gestaltet und wird 1:1 verkleinert.">
          <Select value={s.resolution} onChange={(v) => set({ resolution: v })} className="stw-select">
            <option value="auto">Automatisch</option>
            {RESOLUTION_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.options.map((o) => <option key={o} value={o}>{o.replace('x', ' × ')}</option>)}
              </optgroup>
            ))}
          </Select>
        </SetRow>
        <SetRow title="Anzeige-Modus">
          <Seg value={s.displayMode} options={[['window', 'Fenster'], ['borderless', 'Randlos'], ['fullscreen', 'Vollbild']] as [DisplayMode, string][]} onChange={(v) => set({ displayMode: v })} />
        </SetRow>
        <SetRow title="UI-Skalierung" note="Größere Elemente, weniger Inhalt je Seite.">
          <Slider value={s.uiScale} min={80} max={150} step={5} onChange={(v) => set({ uiScale: v })} fmt={(v) => `${v} %`} />
        </SetRow>
        <SetRow title="Schrift vergrößern" note="Für Laptop und Steam Deck. Spalten werden dann enger.">
          <Switch on={!!s.fontLift} onChange={(v) => set({ fontLift: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="3D-Grafik">
        <SetRow title="Grafikstufe" note="Stadion und Gelände in 3D. Hoch: mit weichen Schatten in Ecken und Lichtschein am Abend. Mittel: dieselben Modelle ohne Nachbearbeitung, für Laptops und Steam Deck. Niedrig: für schwache Grafik. Automatisch wählt nach der Grafikkarte.">
          <Seg value={s.gfx3d ?? 'auto'} options={[['auto', 'Automatisch'], ['hoch', 'Hoch'], ['mittel', 'Mittel'], ['niedrig', 'Niedrig']] as [Gfx3d, string][]} onChange={(v) => set({ gfx3d: v })} />
        </SetRow>
        <SetRow title="Lichtkegel des Flutlichts" note="Sichtbare Lichtstrahlen der Flutlichtmasten am Spieltag. Dezent: nur bei Nebel, Regen und Schnee. Kräftig: immer, wenn das Flutlicht brennt.">
          <Seg value={s.cones3d ?? 'dezent'} options={[['aus', 'Aus'], ['dezent', 'Dezent'], ['kraeftig', 'Kräftig']] as [Cones3d, string][]} onChange={(v) => set({ cones3d: v })} />
        </SetRow>
        <SetRow title="Kleine Animationen" note="Training, Leute auf dem Gelände, Fahrzeuge, Kräne und Fans in der Kurve.">
          <Switch on={s.anim3d !== false} onChange={(v) => set({ anim3d: v })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Sprache">
        <SetRow title="Sprache" note="Sprache aller Texte im Spiel. Gilt, sobald du „Speichern“ klickst.">
          {/* Auswahl per Liste (Wunsch Pascal 12.12.2026), damit weitere Sprachen Platz haben.
              Sprachnamen immer in der eigenen Sprache („Deutsch“, „English“), nie übersetzen. */}
          <Select value={resolveLang(s.language)} className="stw-select"
            options={LANGUAGES.map((l) => ({ value: l.id, label: <span translate="no">{l.label}</span>, text: l.label }))}
            onChange={(v) => set({ language: v as Lang })} />
        </SetRow>
      </SetGroup>
      <SetGroup title="Ton">
        <SetRow title="Klickgeräusch" note="Bei jedem Klick auf Knöpfe und Reiter.">
          <Switch on={s.soundEnabled} onChange={(v) => set({ soundEnabled: v })} />
        </SetRow>
        <SetRow sub off={!s.soundEnabled} title="Lautstärke">
          <div className="stw-vol">
            <Slider value={vol} min={5} max={100} step={5} disabled={!s.soundEnabled} onChange={(v) => set({ clickVolume: v })} onRelease={previewClick} fmt={(v) => `${v} %`} />
            <button type="button" className="b3" disabled={!s.soundEnabled} onClick={() => previewClick(vol)}>Probe</button>
          </div>
        </SetRow>
      </SetGroup>
    </>
  );
}
