// =============================================================================
// Kalender › Planen: Wirkung der Termine am letzten Tag (Aufruf aus game/dayFinance.ts `finishActivities`).
// Teambuilding und Fanclubbesuche legen ein Ergebnis-Fenster in `g.planResults` (Fensterkette
// shell/usePopupQueue.ts, Anzeige views/office/calendar/PlanResultModal.tsx), die übrigen schicken eine Nachricht.
// Auswahl, Bedingungen und Schätzungen: game/calendarPlans.ts.
// =============================================================================
import type { PlannedActivity } from '../data/activities';
import { ensureBrand } from '../engine/clubBrand';
import { yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { hashStr, mulberry32 } from '../engine/leagues';
import { makeMessage, pushMessage } from '../engine/messages';
import { personaOf } from '../engine/persona';
import { scoutRangeText } from '../engine/scouting';
import { generateYouthPlayer } from '../engine/youth';
import type { Club, Player } from '../types';
import { fmtDM, fmtDay } from '../ui/format';
import {
  FORMAT_LABEL, type PlanMeta, type PlanResult, SPONSOR_KINDS, TB_GOALS, type Tone,
  benefitMoney, farewellGate, monShort, nextHalfStart, planPhoto, tbFactor, tbIdeas, tbInHalf,
} from './calendarPlans';
import { addBoost, logRoom, roomAnalysis, roomOf } from './dressingRoomGame';
import { finishTour, finishXmas } from './clubTrips';
import { CHOICE_HANDLERS } from './choiceHandlers';
import { harmonyTeamEvent } from './harmonyGame';
import { moraleJolt } from './moraleJolt';
import { yearsAtClub } from './playerWishesGame';
import { sponsorDayOffers } from './sponsorGame';
import type { Game } from './state';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const squadOf = (g: Game, club: Club) => club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
const sign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const toneOf = (n: number): Tone => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const msg = (g: Game, date: string, from: string, subject: string, body: string, relatedId?: string) =>
  pushMessage(personOf(g).messages, makeMessage({ date, category: 'board', from, subject, shortText: body.split('\n')[0].slice(0, 120), bodyText: body, relatedId }));
function fanMood(g: Game, d: number): [number, number] {
  const env = clubMgmt(g).environment;
  if (!env) return [0, 0];
  const before = Math.round(env.fanMood);
  env.fanMood = clamp(env.fanMood + d, 0, 100);
  return [before, Math.round(env.fanMood)];
}

/** Wirkung eines geplanten Termins mit Details; true = Ergebnis-Fenster vorgemerkt. */
export function finishPlan(g: Game, act: PlannedActivity, today: string): boolean {
  const club = g.clubs[g.managedClubId];
  const plan = act.plan;
  if (!club || !plan) return false;
  const r = mulberry32(hashStr(`plan|${act.id}|${today}`));
  switch (act.type) {
    case 'friendly': friendly(g, club, act, plan, today, r); return false;
    case 'teambuilding': return teambuilding(g, club, act, plan, today, r);
    case 'benefit': benefit(g, club, plan, today); return false;
    case 'farewell': farewell(g, club, plan, today); return false;
    case 'youthday': youthDay(g, club, act, plan, today, r); return false;
    case 'sponsorday': sponsorDay(g, club, plan, today, r); return false;
    case 'fanvisit': return fanVisit(g, club, act, plan, today, r);
    case 'tour': pushResult(g, finishTour(g, club, act, plan, today, r)); return true;
    case 'xmas': pushResult(g, finishXmas(g, club, act, plan, today, r)); return true;
    default: return false;
  }
}

// ----------------------------------------------------------------- Freundschaftsspiel
function friendly(g: Game, club: Club, act: PlannedActivity, plan: PlanMeta, today: string, r: () => number): void {
  const opp = plan.oppId ? g.clubs[plan.oppId] : undefined;
  const sq = squadOf(g, club).sort((a, b) => b.overall - a.overall);
  const fmt = plan.format ?? 'f90';
  sq.forEach((p, i) => {
    const first = i < 14;
    const fit = fmt === 'f2x60' ? 6 : fmt === 'f3x30' ? 4 : first ? 5 : 1;
    const form = fmt === 'f3x30' ? 2 : fmt === 'f2x60' ? 3 : first ? 4 : 1;
    p.attributes.fitness = Math.min(100, (p.attributes.fitness ?? 0) + fit);
    p.form = clamp((p.form ?? 50) + form, 0, 100);
    if (fmt === 'f2x60') p.frische = clamp((p.frische ?? 100) - 8, 0, 100);
    if (fmt === 'f90pen' && first) moraleJolt(g, p, 1, 'Testspiel mit Elfmeterschießen', today);
  });
  const avg = (ps: Player[]) => (ps.length ? ps.reduce((s, p) => s + p.overall, 0) / ps.length : 60);
  const own = avg(sq.slice(0, 11));
  const oth = opp ? avg(squadOf(g, opp).sort((a, b) => b.overall - a.overall).slice(0, 11)) : 60;
  const goals = (lambda: number) => { let k = 0, p = Math.exp(-lambda), s = p; const u = r(); while (u > s && k < 9) { k++; p *= lambda / k; s += p; } return k; };
  const a = goals(1.4 * Math.exp((own - oth) / 14)), b = goals(1.4 * Math.exp((oth - own) / 14));
  const money = plan.money ?? 0;
  if (money) book(club.finances, today, money, 'other', `Testspiel gegen ${opp?.name ?? 'Gast'}`, true);
  const home = plan.home !== false;
  const line = home ? `${club.name} – ${opp?.name ?? 'Gast'} ${a}:${b}` : `${opp?.name ?? 'Gastgeber'} – ${club.name} ${b}:${a}`;
  msg(g, today, 'Trainerstab', `Testspiel: ${line}`,
    `${line} (${FORMAT_LABEL[fmt]}).\n\n${money > 0 ? `Erlös: +${fmtDM(money)}` : money < 0 ? `Kosten: ${fmtDM(money)}` : 'Kein Erlös'}\n`
    + `Fitness ${fmt === 'f2x60' ? '+6 für alle' : fmt === 'f3x30' ? '+4 für alle' : '+5 für die erste Elf'}${fmt === 'f2x60' ? ', danach etwas müde' : ''}.`, opp?.id);
  act.label = `Testspiel ${line}`;
}

// ----------------------------------------------------------------- Teambuilding
const TB_REACT: Record<string, string[]> = {
  pos2: ['Fühlt sich angekommen', 'Hat neue Freunde in der Kabine', 'Lacht wieder', 'War der Mittelpunkt des Abends'],
  pos1: ['Hat die Neuen unter die Fittiche genommen', 'Fand es richtig gut', 'Sitzt jetzt mit am großen Tisch'],
  zero: ['Fand es nett', 'War dabei, mehr nicht'],
  neg: ['Wäre lieber zu Hause geblieben', 'Findet, es reicht mit den Events', 'Ist genervt'],
};
function teambuilding(g: Game, club: Club, act: PlannedActivity, plan: PlanMeta, today: string, r: () => number): boolean {
  const year = yearOf(today);
  const goal = plan.goal ?? 'zusammenhalt';
  const idea = tbIdeas(year).find((x) => x.id === plan.idea) ?? tbIdeas(year)[0];
  const n = tbInHalf(g, act.startDate).length + 1;
  const f = tbFactor(n);
  const dr = roomOf(club);
  (dr.events ??= []).push(act.startDate);
  const big = idea.id === 'reise' ? 1.4 : idea.id === 'ausflug' ? 1.15 : 1;
  const mood = 6 * big * f * (goal === 'frust' ? 1.6 : goal === 'feiern' ? 1.3 : 1);
  const coh = 8 * big * f * (goal === 'zusammenhalt' ? 1.6 : goal === 'fuehrung' ? 1.2 : 1);
  addBoost(dr, '*', mood, idea.label, today, 40);
  addBoost(dr, '#c', coh, idea.label, today, 60);
  const harmony = goal === 'zusammenhalt' || n <= 2 ? harmonyTeamEvent(g, today) : '';
  const a = roomAnalysis(g, club);
  const sq = squadOf(g, club);
  const lead = new Set([dr.captainId, ...(dr.council ?? [])].filter(Boolean) as string[]);
  const deltas = sq.map((p) => {
    const newbie = yearsAtClub(p, today) < 0.6;
    let d = 0;
    if (goal === 'integrieren' && newbie) d += 4;
    if (goal === 'fuehrung' && lead.has(p.id)) d += 4;
    if (goal === 'frust') d += 3;
    if (goal === 'feiern') d += 2;
    if (a.outsiders.includes(p.id)) d += 3;
    d = Math.round(d * f + (r() - 0.4) * 2);
    if (n >= 4 && p.age >= 29 && r() < 0.5) d -= 2; // Routiniers genervt
    return { p, d };
  });
  for (const x of deltas) if (x.d) moraleJolt(g, x.p, x.d, `Teambuilding: ${idea.label}`, today);
  const shown = [...deltas].sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 6).sort((x, y) => y.d - x.d);
  const pick = (k: string) => TB_REACT[k][Math.floor(r() * TB_REACT[k].length)];
  const grade = f >= 1 ? (r() < 0.8 ? 'Gelungen' : 'Ganz nett') : f >= 0.5 ? 'Ganz nett' : 'Verpufft';
  const goalLabel = TB_GOALS.find((x) => x.id === goal)!.label;
  const fxLine = { zusammenhalt: 'Der Zusammenhalt ist spürbar besser.', integrieren: 'Die Neuen sind jetzt mittendrin.', frust: 'Der Frust der letzten Wochen ist verflogen.', fuehrung: 'Kapitän und Mannschaftsrat haben den Ton angegeben.', feiern: 'Ein schöner Abend, die Stimmung ist gut.' }[goal];
  const after = n; // Events im Halbjahr bis einschließlich heute (später geplante zählen hier noch nicht)
  const advice = after >= 3 ? `„Das hat gereicht. Bis zum ${fmtDay(nextHalfStart(today))} ist die Mannschaft satt – noch ein Event bringt kaum etwas und nervt die Routiniers.“`
    : after === 2 ? '„Das war gut. Ein drittes Event in diesem Halbjahr würde nur noch halb so viel bringen – lieber nach dem Halbjahr wieder.“'
      : '„Gern wieder. Ein zweites Event in diesem Halbjahr verträgt die Mannschaft noch gut.“';
  const sat = [...tbInHalf(g, act.startDate).map((x) => monShort(x.startDate)), monShort(act.startDate)];
  if (after >= 2) sat.push('voll');
  logRoom(dr, today, `Teambuilding (${goalLabel}): ${idea.label}.`);
  pushResult(g, {
    id: act.id, type: 'teambuilding', date: today, sub: `Teambuilding · ${fmtDay(act.startDate)}`, title: idea.label, photo: planPhoto(g, 'teambuilding'),
    grade, gradeTone: grade === 'Verpufft' ? 'neg' : 'pos',
    text: `${fxLine}${f < 1 ? ` Als ${n}. Event im Halbjahr wirkte es aber nur etwa ${Math.round(f * 100)} % so stark.` : ''}${harmony ? ` ${harmony.trim()}` : ''}`,
    kv: [['Ziel', goalLabel], ['Teamstimmung', `+${Math.round(mood)}`], ['Zusammenhalt', `+${Math.round(coh)}`], ['Kosten', act.cost ? fmtDM(act.cost) : 'keine']],
    rowsTitle: 'So kam es an',
    rows: shown.map((x) => ({ pid: x.p.id, name: x.p.fullName, sub: pick(x.d >= 3 ? 'pos2' : x.d > 0 ? 'pos1' : x.d === 0 ? 'zero' : 'neg'), delta: sign(x.d), tone: toneOf(x.d) })),
    adviceTitle: 'Lohnt sich noch ein Event?', advice, adviceWho: 'Co-Trainer', sat,
    foot: 'Event abgeschlossen', footSub: after >= 2 ? `Nächstes sinnvolles Event: ab ${fmtDay(nextHalfStart(today))} (neues Halbjahr)` : `Events in diesem Halbjahr: ${after} von 2`,
  });
  return true;
}

// ----------------------------------------------------------------- Benefizspiel
function benefit(g: Game, club: Club, plan: PlanMeta, today: string): void {
  const opp = plan.oppId ? g.clubs[plan.oppId] : undefined;
  const { gate, cost } = opp ? benefitMoney(g, opp) : { gate: 0, cost: 0 };
  if (cost) book(club.finances, today, -cost, 'other', 'Benefizspiel: Stadion und Ordner', true);
  const target = plan.forClubId ? g.clubs[plan.forClubId] : undefined;
  if (target) book(target.finances, today, gate, 'other', `Benefizspiel bei ${club.name}`, true);
  const [m0, m1] = fanMood(g, target ? 3 : 4);
  club.boardConfidence = clamp((club.boardConfidence ?? 60) + 2, 0, 100);
  const b = ensureBrand(club); b.regional = Math.min(100, b.regional + 1);
  msg(g, today, 'Pressestelle', `Benefizspiel: ${fmtDM(gate)} für ${target?.name ?? plan.cause ?? 'den guten Zweck'}`,
    `${club.name} gegen ${opp?.name ?? 'Gast'}: Das Benefizspiel brachte ${fmtDM(gate)}${target ? `. Das Geld geht an ${target.name} und hilft bei der Lizenz.` : ` für ${plan.cause}.`}\n\nFan-Stimmung ${m0} → ${m1}, der Vorstand ist zufrieden. Eigene Kosten: ${fmtDM(cost)}.`);
}

// ----------------------------------------------------------------- Abschiedsspiel
function farewell(g: Game, club: Club, plan: PlanMeta, today: string): void {
  const p = plan.pid ? g.players[plan.pid] : undefined;
  const gate = farewellGate(g, plan.opp ?? 'mates');
  const share = plan.split === 'club' ? 1 : plan.split === 'half' ? 0.5 : 0;
  const cost = Math.round(gate * 0.06 / 500) * 500;
  book(club.finances, today, Math.round(gate * share) - cost, 'other', `Abschiedsspiel ${p?.fullName ?? ''}`.trim(), true);
  const [m0, m1] = fanMood(g, plan.split === 'club' ? 2 : 5);
  const dr = roomOf(club);
  addBoost(dr, '*', 5, `Abschied von ${p?.lastName ?? 'einem Verdienten'}`, today, 40);
  if (p) moraleJolt(g, p, 15, 'Sein Abschiedsspiel', today);
  msg(g, today, 'Pressestelle', `Abschiedsspiel für ${p?.fullName ?? 'einen Verdienten'}`,
    `Ausverkauftes Haus zum Abschied von ${p?.fullName ?? 'einem verdienten Spieler'}. Erlös ${fmtDM(gate)}: ${share === 0 ? 'ganz für ihn, wie es Tradition ist' : share === 0.5 ? 'halb für ihn, halb für die Jugend' : 'für den Verein'}.\n\nFan-Stimmung ${m0} → ${m1}. Die Mannschaft hat ihn gebührend verabschiedet.`, p?.id);
}

// ----------------------------------------------------------------- Jugendsichtungstag
const TYPE_YOUTH = 'youth_day';
function youthDay(g: Game, club: Club, act: PlannedActivity, plan: PlanMeta, today: string, r: () => number): void {
  const area = plan.area ?? 1, effort = plan.effort ?? 1;
  const acad = club.infrastructure.youthAcademy ?? 1;
  const roll = r() * (1.2 + area * 0.6 + effort * 0.6 + acad * 0.15);
  const n = Math.min(3, Math.floor(roll * 0.9));
  const ages: [number, number] = plan.ages === 'u13' ? [11, 12] : plan.ages === 'u15' ? [13, 14] : plan.ages === 'u17' ? [15, 16] : [11, 16];
  const players: Player[] = [];
  for (let i = 0; i < n; i++) {
    const age = ages[0] + Math.floor(r() * (ages[1] - ages[0] + 1));
    const p = generateYouthPlayer(club.id, `yday_${today}_${i}`, today, Math.max(1, acad), age, { pool: 'talent', potBias: effort * 0.2 - 0.3 });
    p.clubId = '';
    g.youthPlayers[p.id] = p;
    players.push(p);
  }
  fanMood(g, 1);
  const people = Math.round((50 + area * 55 + effort * 20 + acad * 6) * (plan.ages === 'alle' ? 1 : 0.55) * (0.85 + r() * 0.3));
  const m = makeMessage({
    date: today, category: 'training', from: 'Leiter Jugendakademie', subject: `Jugendsichtungstag: ${n ? `${n} Talent${n > 1 ? 'e' : ''} gefunden` : 'diesmal kein Talent'}`,
    shortText: `${people} Kinder und Jugendliche waren da${n ? `, ${n} wollen wir aufnehmen` : ''}.`,
    bodyText: `${people} Kinder und Jugendliche kamen zum Sichtungstag.${n ? ' Diese Spieler haben uns überzeugt:\n\n' + players.map((p) => `• ${p.fullName} · ${p.naturalPosition} · ${p.age} J. · Potenzial (Scouts) ${scoutRangeText(p)}`).join('\n') : '\n\nDiesmal war niemand dabei, der sofort in die Akademie passt. Nächstes Jahr wieder.'}`,
    actionRequired: n > 0, relatedId: players[0]?.id,
  });
  if (n) {
    m.choices = [{ id: 'aufnehmen', label: n > 1 ? 'Alle aufnehmen' : 'In die Akademie aufnehmen', hint: 'kostenlos' }, { id: 'ablehnen', label: 'Absagen' }];
    m.eventRef = { type: TYPE_YOUTH, deadline: addDays(today, 10), defaultChoice: 'aufnehmen', data: { ids: players.map((p) => p.id).join(',') } };
  }
  pushMessage(personOf(g).messages, m);
  act.label = `Jugendsichtungstag: ${n} Talent${n === 1 ? '' : 'e'}`;
}
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
CHOICE_HANDLERS[TYPE_YOUTH] = (g, ref, choice) => {
  const club = g.clubs[g.managedClubId];
  const ps = String(ref.data?.ids ?? '').split(',').filter(Boolean).map((id) => g.youthPlayers[id]).filter(Boolean);
  if (!ps.length) return { text: 'Die Gelegenheit ist vorbei.' };
  if (choice !== 'aufnehmen') { for (const p of ps) delete g.youthPlayers[p.id]; return { text: 'Abgesagt.' }; }
  for (const p of ps) { p.clubId = club.id; p.youthJoined = g.calendar.currentDate; if (!club.youthPlayerIds.includes(p.id)) club.youthPlayerIds.push(p.id); }
  return { text: `${ps.map((p) => p.fullName).join(', ')} ${ps.length > 1 ? 'gehören' : 'gehört'} jetzt zur Jugendakademie.` };
};

// ----------------------------------------------------------------- Sponsorentermin
function sponsorDay(g: Game, club: Club, plan: PlanMeta, today: string, r: () => number): void {
  const k = SPONSOR_KINDS.find((x) => x.id === plan.kind) ?? SPONSOR_KINDS[0];
  const n = Math.max(0, k.offers - (r() < 0.4 ? 1 : 0) + ((plan.pids?.length ?? 0) >= 3 ? 1 : 0));
  const partners = sponsorDayOffers(g, n, k.boost);
  const b = ensureBrand(club); b.regional = Math.min(100, b.regional + k.reg); b.national = Math.min(100, b.national + k.nat);
  for (const id of plan.pids ?? []) { const p = g.players[id]; if (p && k.tired) p.frische = clamp((p.frische ?? 100) - 6, 0, 100); }
  msg(g, today, 'Kaufmännischer Leiter', `Sponsorentermin: ${partners.length ? `${partners.length} neue Interessenten` : 'Partner zufrieden'}`,
    `${k.label}: Unsere Partner fühlen sich gut betreut${partners.length ? `, und neue Firmen haben sich gemeldet:\n\n${partners.map((x) => `• ${x}`).join('\n')}\n\nDie Angebote liegen unter Finanzen › Sponsoren.` : '. Für neue Partner sind gerade keine Flächen frei – das Interesse an uns ist trotzdem gestiegen.'}`);
}

// ----------------------------------------------------------------- Fanclubbesuche
const FANCLUBS = ['Fanclub „Adlerhorst“', 'Treue Seelen', 'Kurvenkinder', 'Alte Garde', 'Stammtisch 1975', 'Fanclub „Nordkurve“', 'Fanclub Umland', 'Rote Schals', 'Fanclub „Am Zaun“', 'Die Unentwegten'];
const PLACES = ['Nord', 'Süd', 'Ost', 'West', 'Altstadt', 'Umland', 'Hafen', 'Bahnhofsviertel'];
function fanVisit(g: Game, club: Club, act: PlannedActivity, plan: PlanMeta, today: string, r: () => number): boolean {
  const ps = (plan.pids ?? []).map((id) => g.players[id]).filter((p): p is Player => !!p && p.clubId === club.id);
  const prev = (clubMgmt(g).activities ?? []).filter((a) => a.type === 'fanvisit' && a.applied && a.id !== act.id && a.startDate < act.startDate).sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
  const recent = prev && (Date.parse(act.startDate) - Date.parse(prev.startDate)) / 86400000 < 60;
  const matchesPlayed = Math.max(1, ...squadOf(g, club).map((p) => p.seasonStats.appearances));
  const rows: PlanResult['rows'] = [];
  const quotes: NonNullable<PlanResult['quotes']> = [];
  let sum = 0;
  ps.forEach((p, i) => {
    const pe = personaOf(p);
    const rare = p.seasonStats.starts < matchesPlayed * 0.4;
    let d = Math.round(1 + (pe.rampenlicht - 50) / 30 + (r() - 0.4) * 2);
    let note = d >= 2 ? `Bekam viel Applaus, gab ${100 + Math.round(r() * 15) * 10} Autogramme` : 'Fans lobten seinen Einsatz';
    if (rare) { d = r() < 0.5 ? -1 : 1; note = d < 0 ? 'Fans fragten, warum er so selten spielt' : 'Die Fans wollen ihn öfter spielen sehen'; }
    else if (r() < 0.2) { d = 0; note = 'Hörte sich Kritik an den Eintrittspreisen an'; }
    if (recent) d = Math.min(d, 1);
    sum += d;
    if (d) moraleJolt(g, p, d * 2, 'Fanclubbesuch', today);
    const fc = FANCLUBS[(hashStr(p.id + today) + i) % FANCLUBS.length];
    const place = `${club.city ?? ''} ${PLACES[(hashStr(today + p.id) + i) % PLACES.length]}`.trim();
    rows.push({ pid: p.id, name: p.fullName, sub: `${fc} ${place}`, note, delta: `Moral ${sign(d)}`, tone: toneOf(d) });
    if (rare && quotes.length < 3) quotes.push({ text: `„Warum spielt ${p.lastName} nicht öfter?“`, who: fc, tone: '' });
  });
  for (const p of squadOf(g, club)) p.frische = clamp((p.frische ?? 100) + 3, 0, 100); // Training fällt aus
  const gain = Math.max(1, Math.round((2 + ps.length * 0.8 + sum * 0.3) * (recent ? 0.5 : 1)));
  const [m0, m1] = fanMood(g, gain);
  const b = ensureBrand(club); b.regional = Math.min(100, b.regional + (recent ? 0 : 1));
  if (m0 < 60 || r() < 0.35) quotes.unshift({ text: '„Die Stehplätze sind zu teuer geworden.“', who: 'mehrere Fanclubs', tone: 'neg' });
  if (m0 >= 50) quotes.splice(1, 0, { text: r() < 0.5 ? '„Endlich wieder eine Mannschaft, die kämpft.“' : '„Schön, dass ihr euch Zeit für uns nehmt.“', who: FANCLUBS[0], tone: 'pos' });
  const happy = rows.filter((x) => x.tone === 'pos').length, sad = rows.filter((x) => x.tone === 'neg').length;
  pushResult(g, {
    id: act.id, type: 'fanvisit', date: today, sub: `Fanclubbesuche · ${fmtDay(act.startDate)}`, title: 'Ein Tag bei den Fans', photo: planPhoto(g, 'fanvisit'),
    grade: m1 - m0 >= 4 ? 'Fans begeistert' : 'Fans zufrieden', gradeTone: 'pos',
    text: `${ps.length} Spieler waren bei Fanclubs in der Region. Kein Training heute – dafür war die Stimmung an den Stammtischen gut.${recent ? ' Der letzte Besuch ist erst kurz her, die Wirkung ist kleiner.' : ''}`,
    kv: [['Fan-Stimmung', `${m0} → ${m1}`], ['Ansehen in der Region', recent ? '=' : '+'], ['Training', 'ausgefallen (Frische +3)']],
    rowsTitle: 'Die Besuche', rows,
    quotesTitle: 'Was die Fans angesprochen haben', quotes: quotes.slice(0, 3),
    foot: `Stimmung +${m1 - m0} · ${happy} Spieler zufriedener${sad ? `, ${sad} nachdenklich` : ''}`,
    footSub: quotes.some((q) => q.tone === 'neg') ? 'Die Kritik an den Preisen kannst du unter Finanzen › Kartenverkauf aufgreifen.' : undefined,
  });
  return true;
}

// ----------------------------------------------------------------- Ergebnis-Fenster
function pushResult(g: Game, r: PlanResult): void {
  const list = (clubMgmt(g).planResults ??= []);
  list.push(r);
  if (list.length > 4) list.splice(0, list.length - 4);
}
/** Nächstes offenes Ergebnis-Fenster (Fensterkette). */
export const pendingPlanResult = (g: Game): PlanResult | undefined => clubMgmt(g).planResults?.[0];
export function closePlanResult(g: Game): void { clubMgmt(g).planResults?.shift(); if (clubMgmt(g).planResults && !clubMgmt(g).planResults.length) delete clubMgmt(g).planResults; }
