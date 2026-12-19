// =============================================================================
// Fenster eines Sponsor-Ereignisses (Wahl Pascal 15.12.2026):
//   04 Abwerbeangebot als Duell bisher | Unterschied | Herausforderer
//   05 übrige Ereignisse mit Fotokopf (Schieflage, Skandal, Aufstockung …)
//   06 vorzeitige Verlängerung mit Zeitstrahl alter / neuer Vertrag
//   „Verhandeln“ öffnet den Verhandlungstisch (Wunsch Pascal 19.12.2026: wie bei Spielern,
//   alle Vertragspunkte; Abwerbung mit beiden Firmen) – screens/negotiation/SponsorDuelTalk.tsx.
// Unten immer vier große Knöpfe: Annehmen (sicher) / Verhandeln (vielleicht mehr) /
// Ablehnen / Später entscheiden. Feste Fenstergröße, Inhalt scrollt intern.
// Logik: game/sponsorEvents.ts, game/sponsorDuel.ts.
// =============================================================================
import { useState, type ReactNode } from 'react';
import { SLOT_BY_ID } from '../../../data/sponsorCatalog';
import { economyScale, yearOf } from '../../../engine/economy';
import { openDuel } from '../../../game/sponsorDuel';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import { dealOf, decideSponsorEvent, deferSponsorEvent, sponsorEventById, type SpChoice, type SponsorEvent } from '../../../game/sponsorEvents';
import { moodOf } from '../../../game/sponsorMood';
import type { Game } from '../../../game/state';
import type { SponsorDeal, SponsorDealOffer } from '../../../types/sponsor';
import { PhotoStage, photoFor } from '../../../ui/photo/PhotoKit';
import { fmtDM } from '../../../ui/format';
import { MoodMeter, eventTitle, dayText, Tag } from './eventParts';
import { untilSeason } from './model';
import { bonusText, partnerMeta } from './parts';
import { SponsorLogo } from './SponsorLogo';
import { clauseLabel } from '../../../engine/sponsorship';

export function SponsorEventModal({ g, id, onClose, onChange }: { g: Game; id: string; onClose: () => void; onChange: () => void }) {
  const [, force] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const e = sponsorEventById(g, id);
  if (!e) return null;
  const refresh = () => { force((x) => x + 1); onChange(); };
  const later = () => { deferSponsorEvent(g, e.id); onChange(); onClose(); };
  const choose = (ch: SpChoice) => {
    if (ch === 'counter' && (e.kind === 'poach' || e.kind === 'extend')) {
      if (!openDuel(g, e.id)) { setNote('Gerade ist keine Verhandlung möglich.'); return; }
      later();
      openContractScreen({ kind: 'sponsor', event: e.id });
      return;
    }
    const r = decideSponsorEvent(g, e.id, ch);
    setNote(r.ok ? null : r.text);
    refresh();
  };
  const close = () => { if (e.status === 'open') deferSponsorEvent(g, e.id); onChange(); onClose(); };
  const kind = e.kind === 'poach' ? 'poach' : e.kind === 'extend' ? 'extend' : 'photo';
  return (
    <div className="modal-overlay" onClick={close}>
      <div className={`modal modal-xl spe-modal spe-k-${kind}`} onClick={(ev) => ev.stopPropagation()}>
        {kind === 'poach' ? <PoachView g={g} e={e} onClose={close} />
          : kind === 'extend' ? <ExtendView g={g} e={e} onClose={close} />
            : <PhotoView g={g} e={e} onClose={close} />}
        <Footer e={e} note={note} onChoose={choose} onLater={later} onClose={close} />
      </div>
    </div>
  );
}

const money = (g: Game, base: number) => fmtDM(Math.round(base * economyScale(yearOf(g.calendar.currentDate))));

function Head({ e, kick, title, logo, onClose }: { e: SponsorEvent; kick: string; title: string; logo?: ReactNode; onClose: () => void }) {
  return (
    <div className="spe-head">
      {logo}
      <div className="spe-head-t"><div className="spe-kick">{kick}</div><h2>{title}</h2></div>
      <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
      {e.status !== 'open' && <span className="spe-head-done"><Tag tone={e.status === 'done' ? 'pos' : ''}>{e.status === 'done' ? 'Erledigt' : 'Verfallen'}</Tag></span>}
    </div>
  );
}

const Logo = ({ name, industry, year, big = true }: { name: string; industry: SponsorDeal['industry']; year: number; big?: boolean }) => (
  <SponsorLogo name={name} industry={industry} year={year} variant="mark" className={`spe-logo ${big ? 'big' : ''}`} />
);
const KVr = ({ k, v, up }: { k: ReactNode; v: ReactNode; up?: boolean }) => <div className="spe-kv"><span>{k}</span><b className={up ? 'up' : ''}>{v}</b></div>;
const clausesText = (cl: SponsorDeal['clauses']) => cl.length ? cl.map(clauseLabel).join(' · ') : 'keine';

/** 04 Abwerbeangebot: Duell. */
function PoachView({ g, e, onClose }: { g: Game; e: SponsorEvent; onClose: () => void }) {
  const d = dealOf(g, e);
  const o = e.offer!;
  const year = yearOf(g.calendar.currentDate);
  const c = g.clubs[e.clubId];
  const mood = d ? moodOf(g, c, d).mood : 50;
  const diff = d ? o.annualValue - d.annualValue : 0;
  const fee = d ? Math.round(d.annualValue * Math.max(1, d.yearsLeft) * 0.5) : 0;
  return (
    <>
      <Head e={e} onClose={onClose} kick={`Abwerbeangebot · ${SLOT_BY_ID[e.slot].short} · Antwort bis ${dayText(e.until)}${e.until.slice(0, 4)}`} title={eventTitle(g, e)} />
      <div className="spe-body sb-keep">
        <div className="spe-duel">
          <div className="spe-side">
            <div className="spe-kick">Bisher</div>
            <div className="spe-side-hd"><Logo name={e.partner} industry={e.industry} year={year} /><div><b>{e.partner}</b><span>{d ? `${partnerMeta(d)} · seit ${d.since}` : ''}</span></div></div>
            {d && <>
              <KVr k="Pro Jahr" v={money(g, d.annualValue)} />
              <KVr k="Läuft bis" v={untilSeason(g.season, d.yearsLeft)} />
              <KVr k="Prämien" v={bonusText(d.bonuses, year) || '–'} />
              <KVr k="Klauseln" v={clausesText(d.clauses)} />
              <KVr k="Stimmung" v={<MoodMeter value={mood} />} />
            </>}
            <div className="spe-note">{mood >= 60 ? `${e.partner} hängt an der Fläche und würde in einer Verhandlung wohl mitbieten.` : `${e.partner} ist nicht mehr begeistert. Ob der Partner mitbietet, ist offen.`}</div>
          </div>
          <div className="spe-mid">
            <div className="spe-logos"><span className="old"><Logo name={e.partner} industry={e.industry} year={year} /></span><span className="arrow">→</span><Logo name={o.partner} industry={o.industry} year={year} /></div>
            <div className="spe-delta">+{Math.round((e.pct ?? 0) * 100)} %<small>mehr pro Jahr ({diff >= 0 ? '+' : ''}{money(g, diff)})</small></div>
            {d && o.years > d.yearsLeft && <div className="spe-delta sm">+{o.years - d.yearsLeft} {o.years - d.yearsLeft === 1 ? 'Jahr' : 'Jahre'}<small>längere Laufzeit</small></div>}
            <Tag>Ablöse {money(g, fee)} zahlt der Herausforderer</Tag>
          </div>
          <div className="spe-side new">
            <div className="spe-kick">Herausforderer</div>
            <div className="spe-side-hd"><Logo name={o.partner} industry={o.industry} year={year} /><div><b>{o.partner}</b><span>{partnerMeta(o)} · neu</span></div></div>
            <KVr k="Pro Jahr" v={money(g, o.annualValue)} up />
            <KVr k="Läuft bis" v={untilSeason(g.season, o.years)} up={!!d && o.years > d.yearsLeft} />
            <KVr k="Prämien" v={bonusText(o.bonuses, year) || '–'} />
            <KVr k="Klauseln" v={clausesText(o.clauses)} />
            <KVr k="Ab wann" v="sofort" />
            <div className="spe-note">{e.cause} Bleibt das Angebot liegen, zieht {o.partner} es zum {dayText(e.until)} zurück.</div>
          </div>
        </div>
      </div>
    </>
  );
}

/** 06 vorzeitige Verlängerung: Kennzahlen + Zeitstrahl. */
function ExtendView({ g, e, onClose }: { g: Game; e: SponsorEvent; onClose: () => void }) {
  const d = dealOf(g, e);
  const o = e.offer!;
  const year = yearOf(g.calendar.currentDate);
  const c = g.clubs[e.clubId];
  const left = d?.yearsLeft ?? 1;
  const span = Math.max(5, left + o.years + 1);
  const start = Number(g.season.slice(0, 4));
  const pct = (n: number) => `${(n / span) * 100}%`;
  const seasons = Array.from({ length: span }, (_, i) => `${start + i}/${String(start + i + 1).slice(2)}`);
  const mood = d ? moodOf(g, c, d).mood : 60;
  const oldTitle = d?.bonuses.title ?? 0, newTitle = o.bonuses.title ?? 0;
  return (
    <>
      <Head e={e} onClose={onClose} logo={<Logo name={e.partner} industry={e.industry} year={year} />}
        kick={`Vorzeitige Verlängerung · ${SLOT_BY_ID[e.slot].short} · Angebot bis ${dayText(e.until)}${e.until.slice(0, 4)}`} title={eventTitle(g, e)} />
      <div className="spe-body sb-keep">
        <div className="spe-cmp">
          <div><small>Pro Jahr</small><b>{money(g, o.annualValue)}</b><span>bisher {d ? money(g, d.annualValue) : '–'} · {(e.pct ?? 0) >= 0 ? '+' : ''}{Math.round((e.pct ?? 0) * 100)} %</span></div>
          <div><small>Laufzeit</small><b>bis {untilSeason(g.season, left + o.years)}</b><span>{o.years} {o.years === 1 ? 'Jahr' : 'Jahre'} länger</span></div>
          <div><small>Gilt ab</small><b>{untilSeason(g.season, 2)}</b><span>bis dahin gilt der alte Vertrag</span></div>
          <div><small>Stimmung</small><b>{<MoodMeter value={mood} />}</b><span>{mood >= 70 ? 'Gespräch ohne Risiko' : 'Partner wartet ab'}</span></div>
        </div>
        <div className="spe-tl">
          <div className="yrs" style={{ gridTemplateColumns: `repeat(${span}, 1fr)` }}>{seasons.map((s) => <span key={s}>{s}</span>)}</div>
          <div className="lane"><span className="lbl">Jetzt</span><div className="bx" style={{ left: 0, width: pct(left) }}>{d ? money(g, d.annualValue) : ''} pro Jahr</div><div className="bx gone" style={{ left: pct(left), width: pct(span - left) }}>frei, Markt offen</div></div>
          <div className="lane"><span className="lbl">Mit Verlängerung</span><div className="bx" style={{ left: 0, width: pct(1) }}>{d ? money(g, d.annualValue) : ''}</div><div className="bx new" style={{ left: pct(1), width: pct(left - 1 + o.years) }}>{money(g, o.annualValue)} pro Jahr</div></div>
          <div className="today" style={{ left: pct(dayShare(g.calendar.currentDate)) }}><span>Heute</span></div>
        </div>
        <div className="spe-cols">
          <div><div className="dsec">Warum jetzt</div><p>{e.cause} {e.partner} will sich die Fläche sichern, bevor andere bieten.</p></div>
          <div><div className="dsec">Gut zu wissen</div><p>Wer jetzt verlängert, verzichtet auf ein vielleicht höheres Angebot später. Fällt der Verein ab, ist der höhere Wert trotzdem sicher.</p></div>
        </div>
        <div className="spe-cols">
          <div><div className="dsec">Was sich am Vertrag ändert</div>
            <div className="spe-why">
              <div className={newTitle > oldTitle ? 'p' : ''}><span>Prämie Meister</span><em>{oldTitle ? money(g, oldTitle) : '–'} → {newTitle ? money(g, newTitle) : '–'}</em></div>
              <div><span>Klauseln</span><em>{clausesText(o.clauses)}</em></div>
              {d?.clauses.some((x) => x.kind === 'option') && <div className="n"><span>Verlängerungsoption</span><em>entfällt</em></div>}
            </div>
          </div>
          <div />
        </div>
      </div>
    </>
  );
}

/** Anteil der laufenden Saison (1. Juli = 0). */
function dayShare(iso: string): number {
  const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7));
  const start = Date.UTC(m >= 7 ? y : y - 1, 6, 1);
  return Math.max(0, Math.min(1, (Date.parse(iso + 'T00:00:00Z') - start) / (365 * 86400000)));
}

const PHOTO_TEXT: Partial<Record<SponsorEvent['kind'], { body: string; board: string }>> = {
  crisis: { body: 'Der Partner bittet, den Vertrag bis zum Ende zu kürzen. Die Geschäftsführung schreibt, man stehe zum Verein und werde das nicht vergessen.', board: 'Eine Kürzung hilft der Firma, das Geld fehlt dem Verein aber für immer. Wer hart bleibt, verliert vielleicht den Partner – und andere Firmen hören davon.' },
  downward: { body: 'Der Partner ist unzufrieden und will weniger zahlen. Sonst steigt er zum Saisonende aus.', board: 'Ein kleinerer Vertrag ist besser als eine leere Fläche – außer der Markt zahlt gerade mehr.' },
  topup: { body: 'Der Partner will mehr Sichtbarkeit und zahlt dafür mehr, wenn die Mannschaft einmal je Saison zu einem Freundschaftsspiel antritt.', board: 'Mehr Geld kostet ein paar Kräfte im Winter. Für einen zufriedenen Partner meist ein gutes Geschäft.' },
  scandal: { body: 'Ein Bericht über Missstände beim Partner macht Schlagzeilen. Die Fans fragen, ob der Verein festhält.', board: 'Wer festhält, gewinnt einen treuen Partner. Wer geht, gewinnt die Kurve – der Vertrag endet dann ohne Ablöse.' },
};

/** 05 übrige Ereignisse: Fotokopf. */
function PhotoView({ g, e, onClose }: { g: Game; e: SponsorEvent; onClose: () => void }) {
  const d = dealOf(g, e);
  const year = yearOf(g.calendar.currentDate);
  const c = g.clubs[e.clubId];
  const src = photoFor(year, { news: e.kind === 'protest' ? ['fan-relations'] : ['marketing', 'office', 'board-room'] }, e.id, null);
  const t = PHOTO_TEXT[e.kind];
  return (
    <>
      <div className="spe-photo">
        <PhotoStage src={src} cap={`${e.status === 'open' ? 'Sponsor-Ereignis' : 'Meldung'} · ${SLOT_BY_ID[e.slot].short}${e.status === 'open' ? ` · Antwort bis ${dayText(e.until)}${e.until.slice(0, 4)}` : ''}`} title={eventTitle(g, e)} />
        <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
      </div>
      <div className="spe-body sb-keep">
        <div className="spe-cols">
          <div>
            <p>{e.cause ?? e.outcome} {t?.body}</p>
            {d && <>
              <KVr k="Partner seit" v={d.since} />
              <KVr k="Pro Jahr" v={money(g, d.annualValue)} />
              <KVr k="Läuft bis" v={untilSeason(g.season, d.yearsLeft)} />
              <KVr k="Stimmung" v={<MoodMeter value={moodOf(g, c, d).mood} />} />
            </>}
          </div>
          <div>
            {t && <><div className="dsec">So sieht es der Vorstand</div><p>{t.board}</p></>}
            {e.outcome && <><div className="dsec">Ergebnis</div><p>{e.outcome}</p></>}
          </div>
        </div>
      </div>
    </>
  );
}

/** Beschreibung je Knopf und Ereignisart. */
function optText(e: SponsorEvent, ch: SpChoice | 'later', o?: SponsorDealOffer): string {
  const p = `${Math.round((e.pct ?? 0) * 100)} %`;
  if (ch === 'later') return 'Das Fenster schließt. Die Entscheidung wartet unter Partner & Ereignisse bis zur Frist.';
  const T: Record<string, [string, string, string]> = {
    poach: [`Sicher: ${o?.partner ?? 'der Herausforderer'} übernimmt sofort und zahlt die Ablöse. ${e.partner} geht verärgert.`, 'Beide an den Verhandlungstisch: eine Forderung an beide, sie überbieten sich. Alle Vertragspunkte sind verhandelbar, einer kann aussteigen.', `Du hältst zu ${e.partner}. Der Partner ist dankbar und wird großzügiger.`],
    extend: ['Sicher: die neuen Bedingungen gelten ab der nächsten Saison.', 'Am Verhandlungstisch: Betrag, Laufzeit, Prämien, Klauseln. Vielleicht mehr – begeisterte Partner geben eher nach.', 'Das Angebot verfällt. Im letzten Vertragsjahr kommt das normale Verlängerungsangebot.'],
    crisis: [`Sicher: ${p} weniger bis Vertragsende. Der Partner wird treu.`, 'Du bietest die halbe Kürzung an. Vielleicht klappt es, sonst bleibt es bei der Bitte.', 'Vertrag ohne Ablöse auflösen, die Fläche wird frei. Andere Partner halten den Verein für hart.'],
    downward: [`Sicher: ${p} weniger, der Partner bleibt.`, 'Du bietest die halbe Kürzung an. Klappt es nicht, steigt der Partner aus.', 'Der Vertrag endet zum Saisonende.'],
    topup: [`Sicher: +${p} pro Jahr, dafür ein Freundschaftsspiel beim Partner je Saison.`, 'Mehr Geld ohne Freundschaftsspiel? Vielleicht – oder der Partner zieht zurück.', 'Alles bleibt, wie es ist.'],
    scandal: ['Der Verein hält zum Partner. Die Fans murren, der Partner vergisst es nicht.', 'Eine Entschädigung für den Imageschaden fordern. Vielleicht zahlt der Partner.', 'Vertrag ohne Ablöse beenden. Die Kurve applaudiert.'],
  };
  const row = T[e.kind];
  return row ? row[ch === 'accept' ? 0 : ch === 'counter' ? 1 : 2] : '';
}

function Footer({ e, note, onChoose, onLater, onClose }: {
  e: SponsorEvent; note: string | null; onChoose: (c: SpChoice) => void; onLater: () => void; onClose: () => void;
}) {
  if (e.status !== 'open') {
    return (
      <div className="spe-foot one">
        <div className="spe-result">{e.outcome}</div>
        <button className="b3 b3-xl b3-primary" onClick={onClose}>Schließen</button>
      </div>
    );
  }
  return (
    <div className="spe-foot">
      {note && <div className="spe-warn">{note}</div>}
      <div className="spe-opt"><button className="b3 b3-xl b3-primary" onClick={() => onChoose('accept')}>Annehmen</button><span>{optText(e, 'accept', e.offer)}</span></div>
      <div className="spe-opt"><button className="b3 b3-xl" onClick={() => onChoose('counter')}>{e.duel ? 'Weiter verhandeln' : 'Verhandeln'}</button><span>{optText(e, 'counter')}</span></div>
      <div className="spe-opt"><button className="b3 b3-xl" onClick={() => onChoose('reject')}>Ablehnen</button><span>{optText(e, 'reject')}</span></div>
      <div className="spe-opt"><button className="b3 b3-xl" onClick={onLater}>Später entscheiden</button><span>{optText(e, 'later')}</span></div>
    </div>
  );
}
