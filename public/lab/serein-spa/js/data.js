// Serein — dati strutturati. Tutto è di fantasia: nomi, prezzi, durate, persone.

export const TAGS = [
  { id: 'corpo', it: 'Corpo', en: 'Body' },
  { id: 'viso', it: 'Viso', en: 'Face' },
  { id: 'acqua', it: 'Acqua e calore', en: 'Water and warmth' },
  { id: 'leggero', it: 'Tocco leggero', en: 'Light touch' },
  { id: 'deciso', it: 'Tocco deciso', en: 'Firm touch' },
  { id: 'due', it: 'In due', en: 'For two' }
];

// fascia di durata: [min, max] in minuti
export const DURATIONS = [
  { id: 'all', it: 'Qualsiasi', en: 'Any', range: [0, 999] },
  { id: 'short', it: 'Fino a 45 min', en: 'Up to 45 min', range: [0, 45] },
  { id: 'hour', it: 'Circa un’ora', en: 'About an hour', range: [46, 80] },
  { id: 'long', it: '90 min e oltre', en: '90 min and more', range: [81, 999] }
];

export const TREATMENTS = [
  {
    id: 'massaggio-serein',
    img: 'img/t-massaggio.webp',
    alt: { it: 'Mani che massaggiano una gamba sopra un telo bianco', en: 'Hands massaging a leg over a white towel' },
    kind: { it: 'Massaggio', en: 'Massage' },
    name: { it: 'Massaggio Serein', en: 'Serein massage' },
    desc: {
      it: 'Il nostro massaggio di casa: movimenti lunghi e lenti su tutto il corpo, olio tiepido di mandorla, nessuna fretta di arrivare da qualche parte.',
      en: 'Our house massage: long, slow strokes over the whole body, warm almond oil, and no hurry to get anywhere.'
    },
    includes: { it: 'Olio tiepido, telo di lino, tisana dopo', en: 'Warm oil, linen sheet, herbal tea afterwards' },
    options: [{ min: 50, price: 78 }, { min: 80, price: 112 }],
    tags: ['corpo', 'leggero']
  },
  {
    id: 'tessuto-profondo',
    img: 'img/t-profondo.webp',
    alt: { it: 'Due mani lavorano con decisione un avambraccio', en: 'Two hands working firmly on a forearm' },
    kind: { it: 'Massaggio', en: 'Massage' },
    name: { it: 'Tessuto profondo', en: 'Deep tissue' },
    desc: {
      it: 'Pressione decisa e lavoro lento su schiena, spalle e avambracci. La pressione si concorda prima e si può cambiare in qualsiasi momento.',
      en: 'Firm pressure and slow work on back, shoulders and forearms. We agree the pressure beforehand and you can change it at any time.'
    },
    includes: { it: 'Colloquio breve, impacco caldo sulle spalle', en: 'Short conversation, warm compress on the shoulders' },
    options: [{ min: 50, price: 86 }, { min: 80, price: 124 }],
    tags: ['corpo', 'deciso']
  },
  {
    id: 'rituale-del-sale',
    img: 'img/t-sale.webp',
    alt: { it: 'Mani coperte di sale fine che si sfiorano', en: 'Hands dusted with fine salt, gently touching' },
    kind: { it: 'Rituale corpo', en: 'Body ritual' },
    name: { it: 'Rituale del sale', en: 'Salt ritual' },
    desc: {
      it: 'Sale fine e olio d’oliva passati a mano su tutto il corpo, una doccia tiepida, poi un massaggio breve per chiudere. La pelle resta liscia per giorni.',
      en: 'Fine salt and olive oil worked by hand over the whole body, a warm shower, then a short massage to finish. Skin stays smooth for days.'
    },
    includes: { it: 'Doccia in stanza, crema finale', en: 'In-room shower, finishing cream' },
    options: [{ min: 45, price: 68 }, { min: 75, price: 98 }],
    tags: ['corpo', 'deciso']
  },
  {
    id: 'viso-al-vapore',
    img: 'img/t-vapore.webp',
    alt: { it: 'Un viso disteso avvolto dal vapore, con un panno sugli occhi', en: 'A resting face wrapped in steam, a cloth over the eyes' },
    kind: { it: 'Viso', en: 'Face' },
    name: { it: 'Viso al vapore', en: 'Steam facial' },
    desc: {
      it: 'Vapore tiepido alle erbe, pulizia delicata e un massaggio del viso fatto solo con le dita. Niente macchinari, niente luci forti.',
      en: 'Warm herbal steam, a gentle cleanse and a facial massage done with fingertips only. No machines, no bright lights.'
    },
    includes: { it: 'Panno caldo sugli occhi, maschera all’argilla', en: 'Warm eye cloth, clay mask' },
    options: [{ min: 40, price: 64 }, { min: 60, price: 88 }],
    tags: ['viso', 'leggero']
  },
  {
    id: 'viso-di-lino',
    img: 'img/t-lino.webp',
    alt: { it: 'Profilo di un volto con un telo bianco appoggiato sulla fronte', en: 'A face in profile with a white cloth resting on the forehead' },
    kind: { it: 'Viso', en: 'Face' },
    name: { it: 'Viso di lino', en: 'Linen facial' },
    desc: {
      it: 'Impacchi di lino caldi e freschi alternati, olio leggero, un lungo massaggio di collo e nuca. Pensato per chi passa le giornate davanti a uno schermo.',
      en: 'Alternating warm and cool linen compresses, light oil, a long neck and nape massage. Made for people who spend their days at a screen.'
    },
    includes: { it: 'Massaggio di mani e avambracci', en: 'Hand and forearm massage' },
    options: [{ min: 60, price: 84 }, { min: 75, price: 104 }],
    tags: ['viso', 'leggero']
  },
  {
    id: 'percorso-d-acqua',
    img: 'img/t-acqua.webp',
    alt: { it: 'Superficie d’acqua limpida attraversata da riflessi di luce', en: 'Clear water surface crossed by reflections of light' },
    kind: { it: 'Acqua', en: 'Water' },
    name: { it: 'Percorso d’acqua', en: 'Water path' },
    desc: {
      it: 'La vasca tiepida a 34 gradi, la sauna di betulla e la sala del tè, nell’ordine che preferisci. Riservato a te, o a voi due, per tutta la durata.',
      en: 'The warm pool at 34 degrees, the birch sauna and the tea room, in whatever order you like. Reserved for you, or the two of you, the whole time.'
    },
    includes: { it: 'Accappatoio, teli, tisane a volontà', en: 'Robe, towels, unlimited herbal tea' },
    options: [{ min: 90, price: 46 }, { min: 120, price: 58 }],
    tags: ['acqua', 'due']
  },
  {
    id: 'sauna-e-infuso',
    img: 'img/t-sauna.webp',
    alt: { it: 'Interno di una sauna in legno chiaro con panca illuminata', en: 'Inside a pale wood sauna with a softly lit bench' },
    kind: { it: 'Calore', en: 'Warmth' },
    name: { it: 'Sauna e infuso', en: 'Sauna and infusion' },
    desc: {
      it: 'La sauna a 75 gradi solo per te, con un infuso di erbe versato sulle pietre a metà seduta. Breve, asciutta, silenziosa.',
      en: 'The sauna at 75 degrees just for you, with a herbal infusion poured on the stones halfway through. Short, dry, quiet.'
    },
    includes: { it: 'Doccia fresca, telo, infuso in tazza', en: 'Cool shower, towel, a cup of infusion' },
    options: [{ min: 45, price: 36 }, { min: 60, price: 44 }],
    tags: ['acqua', 'due']
  },
  {
    id: 'mezza-giornata-lenta',
    img: 'img/t-lenta.webp',
    alt: { it: 'Una teiera e due tazze su un tavolo tondo sotto una finestra circolare', en: 'A teapot and two cups on a round table beneath a circular window' },
    kind: { it: 'Rituale lungo', en: 'Long ritual' },
    name: { it: 'Mezza giornata lenta', en: 'Slow half day' },
    desc: {
      it: 'Percorso d’acqua, un massaggio Serein e un’ora in sala del tè con qualcosa di semplice da mangiare. Per quando serve staccare davvero.',
      en: 'The water path, a Serein massage and an hour in the tea room with something simple to eat. For when you truly need to switch off.'
    },
    includes: { it: 'Tutto il percorso, piatto leggero, tisane', en: 'The full path, a light plate, herbal teas' },
    options: [{ min: 180, price: 158 }, { min: 240, price: 196 }],
    tags: ['corpo', 'acqua', 'leggero', 'due']
  }
];

export const PERIODS = [
  { id: 'any', it: 'È uguale', en: 'No preference', times: null },
  { id: 'morning', it: 'Mattino', en: 'Morning', times: ['09:30', '10:15', '11:00', '11:45'] },
  { id: 'afternoon', it: 'Pomeriggio', en: 'Afternoon', times: ['13:00', '14:15', '15:30', '16:15'] },
  { id: 'evening', it: 'Sera', en: 'Evening', times: ['17:30', '18:15', '19:00', '19:45'] }
];

// Testi generati da JS
export const STR = {
  count: { it: (n, t) => `${n} di ${t} trattamenti`, en: (n, t) => `${n} of ${t} treatments` },
  from: { it: 'da', en: 'from' },
  min: { it: 'min', en: 'min' },
  includes: { it: 'Comprende', en: 'Includes' },
  goodFor: { it: 'Adatto a', en: 'Good for' },
  durations: { it: 'Durate e prezzi', en: 'Durations and prices' },
  bookThis: { it: 'Prenota questo trattamento', en: 'Book this treatment' },
  empty: { it: 'Nessun trattamento con questa combinazione.', en: 'No treatment matches this combination.' },
  reset: { it: 'Togli i filtri', en: 'Clear filters' },
  pauseOn: { it: 'Ferma l’acqua', en: 'Still the water' },
  pauseOff: { it: 'Muovi l’acqua', en: 'Move the water' },
  taken: { it: 'occupato', en: 'taken' },
  noSlots: { it: 'Scegli prima un giorno.', en: 'Choose a day first.' },
  today: { it: 'oggi', en: 'today' },
  sumEmpty: { it: 'da scegliere', en: 'to be chosen' },
  errDay: { it: 'Scegli un giorno e un orario per continuare.', en: 'Choose a day and a time to continue.' },
  errName: { it: 'Scrivi il nome con cui chiamarti.', en: 'Tell us what name to use.' },
  errContact: { it: 'Lascia un’email o un numero, anche inventati: non verranno inviati.', en: 'Leave an email or a number, even made-up ones: they will not be sent.' },
  step: { it: (a, b) => `Passo ${a} di ${b}`, en: (a, b) => `Step ${a} of ${b}` },
  doneTitle: { it: n => `Tutto pronto, ${n}.`, en: n => `All set, ${n}.` },
  pressure: {
    leggera: { it: 'pressione leggera', en: 'light pressure' },
    media: { it: 'pressione media', en: 'medium pressure' },
    decisa: { it: 'pressione decisa', en: 'firm pressure' }
  },
  silence: { it: 'in silenzio', en: 'in silence' },
  at: { it: 'alle', en: 'at' }
};
