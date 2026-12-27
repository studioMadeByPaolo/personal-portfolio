/* Pulse Yard — dati fittizi dell'orario (concept dimostrativo).
   Modulo puro: nessun accesso al DOM, così lo stesso codice genera
   il markup statico di index.html e quello ri-renderizzato nel browser. */

export const DAYS = [
  { id: 'lun', it: 'Lunedì', en: 'Monday', sIt: 'Lun', sEn: 'Mon' },
  { id: 'mar', it: 'Martedì', en: 'Tuesday', sIt: 'Mar', sEn: 'Tue' },
  { id: 'mer', it: 'Mercoledì', en: 'Wednesday', sIt: 'Mer', sEn: 'Wed' },
  { id: 'gio', it: 'Giovedì', en: 'Thursday', sIt: 'Gio', sEn: 'Thu' },
  { id: 'ven', it: 'Venerdì', en: 'Friday', sIt: 'Ven', sEn: 'Fri' },
  { id: 'sab', it: 'Sabato', en: 'Saturday', sIt: 'Sab', sEn: 'Sat' },
];

export const TYPES = {
  forza: { it: 'Forza', en: 'Strength' },
  motore: { it: 'Motore', en: 'Engine' },
  boxe: { it: 'Boxe', en: 'Boxing' },
  mobilita: { it: 'Mobilità', en: 'Mobility' },
  corsa: { it: 'Corsa', en: 'Running' },
};

export const LEVELS = {
  all: { it: 'Aperta a tutti', en: 'Open to all', n: 0 },
  base: { it: 'Base', en: 'Beginner', n: 1 },
  inter: { it: 'Intermedio', en: 'Intermediate', n: 2 },
  avanz: { it: 'Avanzato', en: 'Advanced', n: 3 },
};

export const COACHES = {
  irene: 'Irene Sala',
  dario: 'Dario Conti',
  marta: 'Marta Rinaldi',
  luca: 'Luca Ferri',
};

export const AREAS = {
  ferro: { it: 'Sala Ferro', en: 'Iron Room' },
  cortile: { it: 'Il Cortile (pista esterna)', en: 'The Yard (outdoor track)' },
  ring: { it: 'Angolo Ring', en: 'Ring Corner' },
  lenta: { it: 'Sala Lenta', en: 'Slow Room' },
};

/* Tipologie di classe */
export const KINDS = {
  'ferro-base': {
    type: 'forza', level: 'base', min: 60, coach: 'luca', area: 'ferro',
    it: { name: 'Ferro Base', desc: 'Squat, stacco e spinte a carico leggero, con il tempo per capire ogni posizione. Si parte dal bilanciere scarico e il coach corregge una persona alla volta.', bring: 'Scarpe a suola piatta, asciugamano.' },
    en: { name: 'Iron Basics', desc: 'Squat, deadlift and presses with light loads and time to understand each position. You start with an empty bar and the coach corrects one person at a time.', bring: 'Flat-soled shoes, towel.' },
  },
  ferro: {
    type: 'forza', level: 'inter', min: 60, coach: 'irene', area: 'ferro',
    it: { name: 'Ferro', desc: 'Un sollevamento principale e due complementari, in gruppi da tre per pedana. I carichi li scegli con il coach, in base a com’è andata la settimana.', bring: 'Scarpe a suola piatta, quaderno dei carichi se ne hai uno.' },
    en: { name: 'Iron', desc: 'One main lift and two accessories, three people per platform. You pick the loads with your coach, based on how your week went.', bring: 'Flat-soled shoes, your training log if you keep one.' },
  },
  'ferro-pesante': {
    type: 'forza', level: 'avanz', min: 75, coach: 'irene', area: 'ferro',
    it: { name: 'Ferro Pesante', desc: 'Sessione lunga per chi conosce già i fondamentali: serie pesanti, recuperi veri, niente fretta. Si entra dopo un colloquio con il coach.', bring: 'Scarpe da sollevamento, cintura se la usi.' },
    en: { name: 'Heavy Iron', desc: 'A long session for people who already know the basics: heavy sets, real rest, no rush. Entry after a chat with the coach.', bring: 'Lifting shoes, belt if you use one.' },
  },
  motore: {
    type: 'motore', level: 'all', min: 45, coach: 'marta', area: 'cortile',
    it: { name: 'Motore 45', desc: 'Quarantacinque minuti a intervalli tra slitta, corde e vogatore. Ogni stazione ha una versione più leggera e una più dura: scegli tu il ritmo.', bring: 'Scarpe da allenamento, borraccia.' },
    en: { name: 'Engine 45', desc: 'Forty-five minutes of intervals across sled, ropes and rower. Every station has a lighter and a harder version: you set the pace.', bring: 'Training shoes, water bottle.' },
  },
  'motore-lungo': {
    type: 'motore', level: 'inter', min: 60, coach: 'marta', area: 'cortile',
    it: { name: 'Motore Lungo', desc: 'Blocchi più lunghi e recuperi più corti. Si lavora a coppie, uno spinge e l’altro conta, poi ci si scambia.', bring: 'Scarpe da allenamento, borraccia, un cambio.' },
    en: { name: 'Long Engine', desc: 'Longer blocks, shorter rests. You work in pairs: one pushes, one counts, then you swap.', bring: 'Training shoes, water bottle, a change of clothes.' },
  },
  slitta: {
    type: 'motore', level: 'avanz', min: 45, coach: 'marta', area: 'cortile',
    it: { name: 'Slitta & Corde', desc: 'La classe più intensa della settimana, tutta sulla pista del cortile. Poche stazioni, tanti metri, gruppo ridotto a otto persone.', bring: 'Scarpe con buona presa, guanti leggeri se preferisci.' },
    en: { name: 'Sled & Ropes', desc: 'The most intense class of the week, all of it on the yard track. Few stations, many metres, group capped at eight.', bring: 'Shoes with good grip, light gloves if you like.' },
  },
  'guantoni-base': {
    type: 'boxe', level: 'base', min: 50, coach: 'dario', area: 'ring',
    it: { name: 'Guantoni Base', desc: 'Guardia, spostamenti e i primi quattro colpi al sacco. Nessun contatto tra persone: si lavora solo su sacco e colpitori.', bring: 'Fasce per le mani. I guantoni li prestiamo noi.' },
    en: { name: 'Gloves Basics', desc: 'Stance, footwork and your first four punches on the bag. No contact between people: bag and pads only.', bring: 'Hand wraps. We lend you the gloves.' },
  },
  sacco: {
    type: 'boxe', level: 'inter', min: 50, coach: 'dario', area: 'ring',
    it: { name: 'Sacco & Colpitori', desc: 'Combinazioni a coppie sui colpitori e round al sacco a tempo. Tecnica prima della potenza, sempre senza contatto.', bring: 'Fasce e guantoni personali, se li hai.' },
    en: { name: 'Bag & Pads', desc: 'Pad combinations in pairs and timed rounds on the bag. Technique before power, always non-contact.', bring: 'Your own wraps and gloves, if you have them.' },
  },
  round12: {
    type: 'boxe', level: 'avanz', min: 60, coach: 'dario', area: 'ring',
    it: { name: 'Round 12', desc: 'Dodici round da tre minuti tra sacco, corda e colpitori, con un minuto di recupero. Per chi ha già qualche mese di guantoni alle spalle.', bring: 'Fasce, guantoni, corda per saltare.' },
    en: { name: 'Round 12', desc: 'Twelve three-minute rounds across bag, rope and pads, one minute rest. For people with a few months of gloves behind them.', bring: 'Wraps, gloves, skipping rope.' },
  },
  sblocco: {
    type: 'mobilita', level: 'all', min: 45, coach: 'luca', area: 'lenta',
    it: { name: 'Sblocco', desc: 'Anche, spalle e colonna a ritmo lento, con respirazione guidata. Va bene da sola o dopo un’altra classe.', bring: 'Abiti comodi, calze. Il tappetino c’è.' },
    en: { name: 'Unlock', desc: 'Hips, shoulders and spine at a slow pace, with guided breathing. Works on its own or after another class.', bring: 'Comfortable clothes, socks. Mats are provided.' },
  },
  'mob-profonda': {
    type: 'mobilita', level: 'inter', min: 60, coach: 'luca', area: 'lenta',
    it: { name: 'Mobilità Profonda', desc: 'Un’ora di posizioni tenute a lungo e controllo attivo a fine corsa. Poche parole, luci basse, telefono nell’armadietto.', bring: 'Abiti comodi, una felpa per il finale.' },
    en: { name: 'Deep Mobility', desc: 'An hour of long holds and active end-range control. Few words, low lights, phone in the locker.', bring: 'Comfortable clothes, a jumper for the cooldown.' },
  },
  'run-tecnica': {
    type: 'corsa', level: 'base', min: 50, coach: 'marta', area: 'cortile',
    it: { name: 'Yard Run Tecnica', desc: 'Andature, appoggio e cadenza sui sessanta metri della pista del cortile. Si corre poco e bene, a qualsiasi passo.', bring: 'Scarpe da corsa, uno strato in più d’inverno.' },
    en: { name: 'Yard Run Technique', desc: 'Drills, footstrike and cadence on the yard’s sixty-metre track. You run little and well, at any pace.', bring: 'Running shoes, an extra layer in winter.' },
  },
  ripetute: {
    type: 'corsa', level: 'inter', min: 50, coach: 'marta', area: 'cortile',
    it: { name: 'Ripetute', desc: 'Frazioni brevi a ritmo controllato con recupero camminato. I gruppi si formano per passo, nessuno resta indietro.', bring: 'Scarpe da corsa, orologio se lo usi.' },
    en: { name: 'Intervals', desc: 'Short reps at a controlled pace with walking recoveries. Groups are formed by pace, nobody gets dropped.', bring: 'Running shoes, a watch if you use one.' },
  },
  lungo: {
    type: 'corsa', level: 'all', min: 75, coach: 'marta', area: 'cortile',
    it: { name: 'Lungo del Sabato', desc: 'Uscita di gruppo dal cortile lungo il naviglio, a passo di conversazione. Si rientra insieme e il caffè è offerto.', bring: 'Scarpe da corsa, giacca leggera.' },
    en: { name: 'Saturday Long Run', desc: 'A group run from the yard along the canal, at conversation pace. Everyone comes back together and coffee is on us.', bring: 'Running shoes, light jacket.' },
  },
};

const WEEK = {
  lun: [['06:30', 'ferro-base'], ['07:30', 'motore'], ['12:45', 'sblocco'], ['18:00', 'guantoni-base'], ['18:30', 'ferro'], ['19:30', 'motore-lungo'], ['20:15', 'round12']],
  mar: [['06:30', 'run-tecnica'], ['07:30', 'ferro-base'], ['12:45', 'motore'], ['18:00', 'ferro-pesante'], ['18:30', 'sacco'], ['19:30', 'sblocco'], ['20:00', 'ripetute']],
  mer: [['06:30', 'motore'], ['07:30', 'ferro'], ['12:45', 'guantoni-base'], ['18:00', 'run-tecnica'], ['18:30', 'slitta'], ['19:30', 'ferro-base'], ['20:15', 'mob-profonda']],
  gio: [['06:30', 'ferro'], ['07:30', 'sblocco'], ['12:45', 'motore'], ['18:00', 'sacco'], ['18:30', 'ferro-pesante'], ['19:30', 'ripetute'], ['20:15', 'guantoni-base']],
  ven: [['06:30', 'motore'], ['07:30', 'ferro-base'], ['12:45', 'sblocco'], ['17:30', 'round12'], ['18:30', 'ferro'], ['19:30', 'motore-lungo']],
  sab: [['09:00', 'lungo'], ['09:30', 'ferro-base'], ['10:30', 'motore'], ['11:00', 'guantoni-base'], ['11:45', 'mob-profonda']],
};

const pad = (n) => String(n).padStart(2, '0');
function endTime(start, min) {
  const [h, m] = start.split(':').map(Number);
  const t = h * 60 + m + min;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

export const CLASSES = [];
for (const day of DAYS) {
  WEEK[day.id].forEach(([time, kind], i) => {
    const k = KINDS[kind];
    const cap = kind === 'slitta' ? 8 : 12;
    // posti liberi: numero dimostrativo, deterministico
    const seed = (day.id.charCodeAt(0) * 7 + day.id.charCodeAt(2) * 3 + i * 5 + kind.length) % 9;
    CLASSES.push({
      id: `${day.id}-${time.replace(':', '')}`,
      day: day.id, time, end: endTime(time, k.min), kind,
      type: k.type, level: k.level, min: k.min, coach: k.coach, area: k.area,
      cap, free: Math.min(cap, 1 + seed),
    });
  });
}

export const byId = (id) => CLASSES.find((c) => c.id === id);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function levelBars(level) {
  const n = LEVELS[level].n;
  if (!n) return '<span class="lvl lvl--all" aria-hidden="true"><i></i><i></i><i></i></span>';
  return `<span class="lvl" aria-hidden="true">${[1, 2, 3].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
}

export function renderSlot(c, lang) {
  const k = KINDS[c.kind];
  const with_ = lang === 'en' ? 'with' : 'con';
  return `<li class="slot" data-id="${c.id}" data-type="${c.type}" data-level="${c.level}" data-day="${c.day}">` +
    `<button type="button" class="slot__btn" aria-haspopup="dialog">` +
    `<span class="slot__time">${c.time}</span>` +
    `<span class="slot__main"><span class="slot__name">${esc(k[lang].name)}</span>` +
    `<span class="slot__meta"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${c.type}"></use></svg>${esc(TYPES[c.type][lang])}<span class="slot__sep" aria-hidden="true">/</span>${c.min}′</span></span>` +
    `<span class="slot__side">${levelBars(c.level)}<span class="slot__level">${esc(LEVELS[c.level][lang])}</span>` +
    `<span class="slot__coach">${with_} ${esc(COACHES[c.coach].split(' ')[0])}</span></span>` +
    `<svg class="slot__go" aria-hidden="true" focusable="false"><use href="#i-arrow"></use></svg>` +
    `</button></li>`;
}

export function renderBoard(lang) {
  const empty = lang === 'en' ? 'No class with these filters' : 'Nessuna classe con questi filtri';
  return DAYS.map((d) => {
    const list = CLASSES.filter((c) => c.day === d.id);
    return `<section class="day" data-day="${d.id}" aria-labelledby="day-${d.id}">` +
      `<h3 class="day__head" id="day-${d.id}"><span class="day__name">${d[lang]}</span><span class="day__today" hidden>${lang === 'en' ? 'Today' : 'Oggi'}</span><span class="day__count" aria-hidden="true">${pad(list.length)}</span></h3>` +
      `<ol class="day__list">${list.map((c) => renderSlot(c, lang)).join('')}</ol>` +
      `<p class="day__empty" hidden>${empty}</p></section>`;
  }).join('\n');
}

export function renderOptions(lang) {
  const first = lang === 'en' ? 'Choose a class' : 'Scegli una classe';
  return `<option value="">${first}</option>` + DAYS.map((d) =>
    `<optgroup label="${d[lang]}">` + CLASSES.filter((c) => c.day === d.id).map((c) =>
      `<option value="${c.id}">${d[lang === 'en' ? 'sEn' : 'sIt']} ${c.time} · ${esc(KINDS[c.kind][lang].name)}</option>`).join('') + '</optgroup>').join('');
}
