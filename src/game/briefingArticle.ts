// =============================================================================
// BRIEFING-ARTIKEL — vollständiger Artikel zu einem Thema der Briefing-Seite
// (Aufmacher, Nebenthemen, Karten „Neu im Spiel“), angezeigt im Popup
// views/office/briefing/ArticleModal.tsx (Wunsch Pascal 12/2026).
// Die redaktionellen Kurztexte (ein bis zwei Sätze) werden zu einem langen Artikel:
//   • eigener ausführlicher Text je Ereignis/Karte (data/briefings/articles/,
//     Wunsch Pascal 12/2026 „deutlich länger“); fehlt er, eine Einordnung je Thema
//     (kurze, zeitlose Sätze, fest je Titel gewählt)
//   • weitere Meldungen derselben Saison zum selben Thema bzw. Ressort
//   • „Damals & heute“ aus den Unterschieden zum heutigen Fußball
//   • „Was es für dich bedeutet“ (inGame/where) und ein Epochen-Tipp zum Thema
// =============================================================================
import { topicMeta, type BriefingItem, type BriefingTopic, type DifferenceToToday } from '../data/briefings';
import { briefingPhoto } from '../data/briefingImages';
import type { GameChangeKind } from './briefingChanges';
import { cardsOf, storiesOf, type Card, type Story } from './briefingStories';
import { localEraTips, type SeasonBriefing } from './seasonBriefing';
import { cardBody, storyBody, type BodyPara } from '../data/briefings/articles';
import { localCurrencyText } from '../engine/moneyText';
import { isGerman, t as tt, tr } from '../i18n';

/** Datentext in der Spielsprache (Englisch: vor dem Zusammensetzen übersetzen, sonst greift die DOM-Übersetzung nicht). */
const L = (s: string) => (isGerman() ? s : tr(s));

export interface ArticlePara { head?: string; text: string }
export interface Article {
  id: string;
  /** Ressort: Fußball · Gesellschaft · Neu im Spiel. */
  rubric: string;
  /** Rubrik im Ressort (Themen- bzw. Änderungsart). */
  section: string;
  icon: string;
  title: string;
  lead: string;
  photo: string | null;
  caption: string;
  /** Monat/Jahr der Ausgabe, z. B. „Juli 1985“. */
  dateLine: string;
  paras: ArticlePara[];
  compare: { title: string; then: string; today: string; span: string }[];
  impact?: { text: string; where?: string; source?: string };
  tip?: { title: string; text: string; inGame: string; where?: string };
}

/** Einordnung je Thema: zwei Fassungen, fest aus dem Titel gewählt (zeitlos, ohne Zahlen). */
const CONTEXT: Record<BriefingTopic, string[]> = {
  regeln: [
    'Neue Regeln gelten vom ersten Spieltag an für alle Vereine gleich. Wer sie früh in Training und Aufstellung berücksichtigt, verschafft sich einen kleinen Vorsprung, bevor die Konkurrenz nachzieht.',
    'An der Seitenlinie wird über die Neuerung heftig diskutiert. Schiedsrichter, Trainer und Spieler müssen sich umstellen, und in den ersten Wochen sorgt sie erfahrungsgemäß für manche Überraschung.',
  ],
  liga: [
    'Für die Vereine verschieben sich damit Ziele, Termine und Einnahmen. Wer langfristig plant, schaut genau hin, welche Plätze am Saisonende etwas wert sind und wo die Belastung steigt.',
    'In den Geschäftsstellen wird neu gerechnet: Spielplan, Reisen und Prämien hängen am Wettbewerb. Für ambitionierte Vereine bedeutet das Chancen, für kleine Klubs oft zusätzlichen Druck.',
  ],
  geld: [
    'Das Geld im Fußball folgt neuen Wegen. Präsidenten und Schatzmeister müssen abwägen, wie viel sie in den Kader stecken und wie viel Polster sie für schlechte Zeiten behalten.',
    'Hinter den Kulissen wird verhandelt wie nie zuvor. Wer seine Verträge und Einnahmen im Griff hat, kann im Sommer zuschlagen, während andere auf die Kasse schauen müssen.',
  ],
  taktik: [
    'Auf dem Trainingsplatz zeigt sich, wie schnell sich der Fußball wandelt. Was gestern als modern galt, wird morgen kopiert, und wer stehen bleibt, wird von der Entwicklung überholt.',
    'Trainer tauschen sich aus, schauen bei der Konkurrenz zu und probieren Neues. Die Mannschaften, die sich am schnellsten anpassen, holen sich oft die entscheidenden Punkte.',
  ],
  medien: [
    'Wie die Menschen Fußball erleben, verändert auch die Vereine. Zuschauer, Reporter und Kameras bestimmen mit, welche Spiele zählen und wie viel Aufmerksamkeit ein Klub bekommt.',
    'In den Kurven und vor den Bildschirmen wird über nichts anderes gesprochen. Für die Vereine geht es dabei um Ruf, Stimmung und am Ende auch um Einnahmen.',
  ],
  politik: [
    'Auch wenn es nicht auf dem Platz passiert: Was Politik und Wirtschaft bewegt, kommt in Kurven, Kabinen und Geschäftsstellen an.',
    'Die großen Nachrichten des Jahres prägen den Alltag der Fans – und damit auch die Stimmung rund um das Stadion.',
  ],
  alltag: [
    'Der Alltag der Menschen ändert sich, und mit ihm die Art, wie sie ihren Verein begleiten. Am Stammtisch und in der Kurve ist das Thema allgegenwärtig.',
    'Was zu Hause und auf der Straße passiert, spiegelt sich am Spieltag wider – in Gesprächen auf den Rängen ebenso wie in der Kabine.',
  ],
  kultur: [
    'Die Schlagzeilen gehören in diesen Wochen nicht nur dem Fußball. Auch Spieler und Fans fiebern mit und sprechen in der Kabine darüber.',
    'Was die Menschen begeistert, färbt auf den Sport ab. Vereine und Spieler spüren die Stimmung des Jahres auch im Stadion.',
  ],
};

const KIND_TOPIC: Record<GameChangeKind, BriefingTopic> = {
  regel: 'regeln', liga: 'liga', wettbewerb: 'liga', geld: 'geld', technik: 'medien',
  training: 'taktik', halle: 'taktik', jugend: 'taktik', umfeld: 'geld', einrichtung: 'geld',
};

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const words = (t: string) => new Set(t.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').split(' ').filter((w) => w.length > 3));
const overlap = (a: string, b: string) => { const w = words(b); return [...words(a)].filter((x) => w.has(x)).length; };
const seasonOf = (y: number) => `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
const span = (d: DifferenceToToday) => (d.from === d.to ? tt('Saison {0}', seasonOf(d.from)) : tt('{0} bis {1}', seasonOf(d.from), seasonOf(d.to)));

/** Erster Satz als Vorspann, der Rest wird zum ersten Absatz. Kein Schnitt nach Zahlen/Abkürzungen („1. Liga“, „z. B.“). */
function splitLead(text: string): { lead: string; rest: string } {
  const re = /([a-zäöüß)“"])([.!?])\s+(?=[A-ZÄÖÜ„"])/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const end = m.index + 2;
    const word = text.slice(0, end).match(/(\S+)$/)?.[1] ?? '';
    if (end < 40 || /^(ca|bzw|Nr|Dr|St|usw|etc|vgl|z\.B|u\.a)\.$/.test(word) || word.length <= 2) continue;
    return { lead: text.slice(0, end), rest: text.slice(re.lastIndex).trim() };
  }
  return { lead: text, rest: '' };
}

/** Ausführliche Absätze in der Heimatwährung; Absätze nur über D-Mark/Euro fallen im Ausland weg. */
function bodyParas(body: BodyPara[] | undefined, year: number): ArticlePara[] {
  return (body ?? []).flatMap((p) => {
    const [head, raw] = typeof p === 'string' ? [undefined, p] : p;
    const text = localCurrencyText(raw, year);
    return text ? [{ head, text }] : [];
  });
}

/** Sätze mit nachfolgendem Leerraum (Grenze nur nach einem Wort, nicht nach „1.“ oder „z.“). */
const sentences = (t: string) => t.split(/(?<=[a-zäöüß)]{2}[.!?][“"]?\s+)(?=[A-ZÄÖÜ„"])/);

/** Einstieg + ausführlicher Text; ohne eigenen Text die Einordnung je Thema. */
function mainParas(rest: string, body: ArticlePara[], ctx: string): ArticlePara[] {
  if (!body.length) return [{ text: [rest, ctx].filter(Boolean).join(' ') }];
  // Sätze des Kurztexts, die der ausführliche Text ohnehin erzählt, nicht doppelt bringen.
  const all = body.map((p) => p.text).join(' ');
  const own = sentences(rest).filter((x) => { const n = words(x).size; return n < 3 || overlap(x, all) / n < 0.6; }).join('').trim();
  if (own) return [{ text: own }, ...body];
  const [first, ...more] = body;
  return [{ text: first.text }, ...more];
}

/** Passende Unterschiede zu heute: gleiches Thema, bevorzugt mit Wortbezug; höchstens zwei. */
function comparesFor(b: SeasonBriefing, topic: BriefingTopic, about: string, skip?: DifferenceToToday): Article['compare'] {
  const all = [...b.started, ...b.ended, ...b.lastSeason, ...b.differences.flatMap((g) => g.items)];
  const seen = new Set<string>();
  const pool = all.filter((d) => d !== skip && d.topic === topic && !seen.has(d.title) && seen.add(d.title));
  const ranked = pool.map((d) => ({ d, s: overlap(about, `${d.title} ${d.then} ${d.today}`) })).sort((x, y) => y.s - x.s);
  const pick = ranked.filter((x, i) => x.s > 0 || i === 0).slice(0, 2);
  return pick.map(({ d }) => ({ title: L(d.title), then: L(d.then), today: L(d.today), span: span(d) }));
}

/** Epochen-Tipp für die Seitenleiste; jeder Tipp erscheint je Briefing höchstens einmal (`used`). */
function tipFor(b: SeasonBriefing, topic: BriefingTopic, title: string, used: Set<string>): Article['tip'] {
  const tips = localEraTips(b.startYear).filter((t) => t.topic === topic && !used.has(t.title));
  if (!tips.length) return undefined;
  const t = tips[hash(title) % tips.length];
  used.add(t.title);
  return { title: L(t.title), text: L(t.text), inGame: L(t.inGame), where: t.where };
}

/** Weitere Meldungen der Saison: gleiches Thema zuerst, dann gleiches Ressort; ohne die anderen Artikel der Seite. */
function siblings(b: SeasonBriefing, self: string, topic: BriefingTopic, society: boolean, onPage: Set<string>, told = ''): ArticlePara[] {
  const items: BriefingItem[] = society ? b.society : b.football;
  // Meldungen, die der ausführliche Text schon erzählt (z. B. „Erstes WM-Elfmeterschießen“ im Artikel zum WM-Finale), fallen weg.
  const covered = (t: string) => { const n = words(t).size; return n > 0 && overlap(t, told) >= Math.max(1, Math.ceil(n / 2)); };
  const rest = items.filter((x) => x.title !== self && !covered(x.title));
  const fresh = rest.filter((x) => !onPage.has(x.title));
  const pool = (fresh.length ? fresh : rest).sort((x, y) => Number(y.topic === topic) - Number(x.topic === topic));
  return pool.slice(0, 2).map((x) => ({ head: L(x.title), text: L(x.text) + (x.inGame ? ` ${tt('Im Spiel: {0}.', L(x.inGame))}` : '') }));
}

function fromStory(b: SeasonBriefing, s: Story, i: number, onPage: Set<string>, dateLine: string, used: Set<string>): Article {
  const meta = topicMeta(s.topic);
  const society = s.kicker === 'Gesellschaft';
  const { lead, rest } = splitLead(L(s.text));
  const ctx = L(CONTEXT[s.topic][hash(s.title) % 2]);
  const body = bodyParas(storyBody(b.startYear, s.title), b.startYear);
  const paras: ArticlePara[] = [...mainParas(rest, body, ctx), ...siblings(b, s.title, s.topic, society, onPage, body.map((p) => p.text).join(' '))];
  return {
    id: `s${i}`, rubric: s.kicker, section: meta.label, icon: meta.icon, title: s.title, lead,
    photo: briefingPhoto(s.key, s.topic), caption: s.inGame ? L(s.inGame) : (s.topic === 'regeln' ? tt('Gilt ab der Saison {0}', b.season) : `${dateLine} · ${tt('Saison {0}', b.season)}`), dateLine, paras,
    compare: society ? [] : comparesFor(b, s.topic, `${s.title} ${s.text}`),
    impact: s.inGame ? { text: L(s.inGame) } : undefined,
    tip: society ? undefined : tipFor(b, s.topic, s.title, used),
  };
}

function fromCard(b: SeasonBriefing, c: Card, i: number, shown: Set<string>, dateLine: string, used: Set<string>): Article {
  const base = { id: `c${i}`, rubric: 'Neu im Spiel', section: c.label, icon: c.icon, title: c.title, photo: c.photo, dateLine };
  const src = c.src;
  if (src.kind === 'change') {
    const ch = src.change;
    const topic = KIND_TOPIC[ch.kind];
    const { lead, rest } = splitLead(L(ch.text));
    const more = b.inGame.filter((x) => x !== ch && !shown.has(x.title)).slice(0, 3)
      .map((x) => ({ head: L(x.title), text: L(x.text) }));
    return {
      ...base, lead, caption: ch.where ? L(ch.where) : tt('Gilt ab der Saison {0}', b.season),
      paras: [...mainParas(rest, bodyParas(cardBody(ch.title, ch.text), b.startYear), L(CONTEXT[topic][hash(ch.title) % 2])), ...more],
      compare: comparesFor(b, topic, `${ch.title} ${ch.text}`),
      impact: { text: ch.where ? tt('Zu finden unter {0}.', L(ch.where)) : tt('Gilt ab dieser Saison automatisch für alle Vereine.'), where: ch.where, source: ch.source },
      tip: tipFor(b, topic, ch.title, used),
    };
  }
  if (src.kind === 'diff') {
    const d = src.diff;
    const lead = src.ended ? tt('Ab dieser Saison ist es wie heute: {0}', L(d.today)) : L(d.then);
    const when = src.ended ? tt('Die alte Regelung galt {0} – nun ist sie Geschichte.', d.from === d.to ? tt('in der Saison {0}', seasonOf(d.from)) : tt('von {0} bis {1}', seasonOf(d.from), seasonOf(d.to))) : tt('So bleibt es bis zur Saison {0}. Erst danach gilt, was heute selbstverständlich ist.', seasonOf(d.to));
    return {
      ...base, lead, caption: `${span(d)} · ${L(topicMeta(d.topic).label)}`,
      paras: [...mainParas(when, bodyParas(cardBody(src.ended ? `Vorbei: ${d.title}` : d.title, d.then), b.startYear), L(CONTEXT[d.topic][hash(d.title) % 2])),
        ...[...b.started, ...b.ended].filter((x) => x !== d && !shown.has(x.title) && !shown.has(`Vorbei: ${x.title}`)).slice(0, 2)
          .map((x) => ({ head: b.ended.includes(x) ? tt('Ebenfalls vorbei: {0}', L(x.title)) : L(x.title), text: L(b.ended.includes(x) ? x.today : x.then) }))],
      compare: [{ title: L(d.title), then: L(d.then), today: L(d.today), span: span(d) }, ...comparesFor(b, d.topic, `${d.title} ${d.then}`, d).slice(0, 1)],
      tip: tipFor(b, d.topic, d.title, used),
    };
  }
  const t = src.tip;
  const { lead, rest } = splitLead(L(t.text));
  return {
    ...base, lead, caption: L(topicMeta(t.topic).label),
    paras: [...mainParas(rest, bodyParas(cardBody(t.title, t.text), b.startYear), L(CONTEXT[t.topic][hash(t.title) % 2])),
      ...localEraTips(b.startYear).filter((x) => x.title !== t.title && !shown.has(x.title))
        .sort((x, y) => Number(y.topic === t.topic) - Number(x.topic === t.topic)).slice(0, 2)
        .map((x) => ({ head: L(x.title), text: `${L(x.text)} ${L(x.inGame)}` }))],
    compare: comparesFor(b, t.topic, `${t.title} ${t.text}`),
    impact: { text: L(t.inGame), where: t.where },
    // weitere Epochen-Tipps stehen schon im Text – kein zusätzlicher Tipp in der Seitenleiste
  };
}

/**
 * Sätze im Text, die Vorspann, „Was es für dich bedeutet“ oder den Epochen-Tipp nur wiederholen, fallen weg
 * (die ausführlichen Texte erzählen manches nach, was Kurztext und Seitenleiste schon sagen).
 */
function dropRepeats(a: Article): Article {
  const shown = [a.lead, a.impact?.text, a.tip?.inGame, a.tip?.text].filter(Boolean) as string[];
  const repeats = (sentence: string) => {
    const n = words(sentence).size;
    return n >= 4 && shown.some((t) => overlap(sentence, t) / n >= 0.6);
  };
  const paras = a.paras.flatMap((p, i) => {
    if (i > 0 && p.head && !p.text) return [];
    const kept = sentences(p.text).filter((x) => !repeats(x)).join('').trim();
    return kept ? [{ ...p, text: kept }] : [];
  });
  return { ...a, paras: paras.length ? paras : a.paras };
}

/** Alle Artikel der Briefing-Seite in Anzeigereihenfolge: Aufmacher, Nebenthemen, Karten „Neu im Spiel“. */
export function briefingArticles(b: SeasonBriefing): Article[] {
  const st = storiesOf(b);
  const cards = cardsOf(b);
  const onPage = new Set(st.map((s) => s.title));
  const shown = new Set(cards.map((c) => c.title));
  const dateLine = `${isGerman() ? MONTHS[6] : tr('Juli')} ${b.startYear}`;
  // Tipps, die schon als eigene Karte laufen, stehen nicht noch einmal in der Seitenleiste.
  const used = new Set(cards.flatMap((c) => c.src.kind === 'tip' ? [c.src.tip.title] : []));
  return [...st.map((s, i) => fromStory(b, s, i, onPage, dateLine, used)), ...cards.map((c, i) => fromCard(b, c, i, shown, dateLine, used))].map(dropRepeats);
}
