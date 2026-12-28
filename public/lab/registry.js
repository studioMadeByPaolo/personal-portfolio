/*
 * Made by Paolo — Lab registry.
 *
 * The single source of truth for the concept sites. The Lab page (/lab/), the "Creative Lab"
 * section of the home page and scripts/lab-previews.mjs all read this file.
 *
 * To add a concept: put the site in public/lab/<slug>/, add one entry below, run
 * scripts/lab-previews.mjs <slug>, add the URL to sitemap.xml. See docs/lab/README.md.
 *
 * Fields
 *   slug         folder name under /lab/ and the id used in ?concept=<slug> on the contact form
 *   name         name of the fictional business (never translated)
 *   category     one key of `categories`
 *   status       'published' is listed; anything else ('draft', 'hidden') is ignored everywhere
 *   featured     shown in the large featured area of the Lab; the first three featured entries
 *                (in this order) are the ones on the home page
 *   url          where the experience lives
 *   kind         what the business is, localized, two or three words
 *   description  localized, one or two sentences: what the visitor can do there
 *   signature    localized, the one interaction worth opening it for (a few words)
 *   tech         short, not localized
 *   tone         'dark' | 'light': the overall tone of the concept's own palette
 *   accent       one colour from the concept's palette, used for small accents on its card
 *   preview      images made by scripts/lab-previews.mjs (paths relative to /lab/)
 *                desktop 1440×900, desktopSmall 720×450, detail 960×600 (a second frame,
 *                shown on hover), mobile 780×1688, mobileSmall 390×844
 *                mobileFold: where a card that shows only the top of the mobile capture must end, in px
 *                down the 390×844 frame. Pick a line of empty background under the hero headline, close
 *                to 433 (a 9:10 card), so the card never slices a line of text. Check it again whenever
 *                the mobile preview is regenerated.
 *   video        optional { src, width, height }: a short muted loop made by
 *                scripts/lab-videos.mjs, only loaded on desktop when the card is on screen.
 *                null when there is none.
 */
(function () {
  // Images are served with a one-year immutable cache. Bump V whenever previews are regenerated,
  // otherwise returning visitors keep the old pictures.
  var V = '?v=3';
  var P = function (slug, mobileFold) {
    return {
      mobileFold: mobileFold,
      desktop: 'previews/' + slug + '-desktop.webp' + V,
      desktopSmall: 'previews/' + slug + '-desktop-720.webp' + V,
      detail: 'previews/' + slug + '-detail.webp' + V,
      mobile: 'previews/' + slug + '-mobile.webp' + V,
      mobileSmall: 'previews/' + slug + '-mobile-390.webp' + V
    };
  };

  window.LAB_REGISTRY = {
    base: '/lab/',

    categories: [
      { key: 'hospitality', label: { it: 'Ospitalità', en: 'Hospitality' } },
      { key: 'food-drink', label: { it: 'Food & Drink', en: 'Food & Drink' } },
      { key: 'business', label: { it: 'Aziende', en: 'Business' } },
      { key: 'professionals', label: { it: 'Professionisti', en: 'Professionals' } }
    ],

    concepts: [
      {
        slug: 'velvet-hour-cocktail-bar',
        name: 'Velvet Hour',
        category: 'food-drink',
        status: 'published',
        featured: true,
        url: '/lab/velvet-hour-cocktail-bar/',
        kind: { it: 'Cocktail bar', en: 'Cocktail bar' },
        description: {
          it: 'Entri, ti avvicini, ti siedi al bancone: un bar in 3D da attraversare con lo scroll, e quattro drink che si costruiscono davanti a te.',
          en: 'Walk in, come closer, take a seat: a 3D bar you cross by scrolling, and four drinks that are built in front of you.'
        },
        signature: { it: 'Il drink versato in tempo reale', en: 'A drink poured in real time' },
        tech: 'WebGL · three.js',
        tone: 'dark',
        accent: '#D19B58',
        preview: P('velvet-hour-cocktail-bar', 388),
        video: { src: 'previews/velvet-hour-cocktail-bar-loop.mp4', width: 960, height: 600 }
      },
      {
        slug: 'casa-bruma-boutique-hotel',
        name: 'Casa Bruma',
        category: 'hospitality',
        status: 'published',
        featured: true,
        url: '/lab/casa-bruma-boutique-hotel/',
        kind: { it: 'Boutique hotel alpino', en: 'Alpine boutique hotel' },
        description: {
          it: 'Dalla nebbia della valle al caldo di una stanza: la finestra si apre, e ti ritrovi dentro. Camere di giorno e di sera, una giornata in sei momenti.',
          en: 'From the fog in the valley to the warmth of a room: the window opens and you are inside. Rooms by day and by evening, one day in six moments.'
        },
        signature: { it: 'La finestra che diventa la stanza', en: 'The window that becomes the room' },
        tech: 'Scroll cinematico · CSS',
        tone: 'dark',
        accent: '#BA946D',
        preview: P('casa-bruma-boutique-hotel', 466),
        video: { src: 'previews/casa-bruma-boutique-hotel-loop.mp4', width: 960, height: 600 }
      },
      {
        slug: 'atelier-meridian-watchmaker',
        name: 'Atelier Meridian',
        category: 'business',
        status: 'published',
        featured: true,
        url: '/lab/atelier-meridian-watchmaker/',
        kind: { it: 'Orologeria artigianale', en: 'Independent watchmaker' },
        description: {
          it: 'Un orologio meccanico modellato in 3D ed esposto come in una teca: si smonta pezzo per pezzo, si gira, si configura con quadrante e cinturino.',
          en: 'A mechanical watch modelled in 3D and shown like a museum piece: take it apart layer by layer, turn it, choose dial and strap.'
        },
        signature: { it: 'La vista esplosa del movimento', en: 'The exploded view of the movement' },
        tech: 'WebGL · three.js',
        tone: 'dark',
        accent: '#C9B48A',
        preview: P('atelier-meridian-watchmaker', 433),
        video: { src: 'previews/atelier-meridian-watchmaker-loop.mp4', width: 960, height: 600 }
      },
      {
        slug: 'materia-fine-dining',
        name: 'Materia',
        category: 'food-drink',
        status: 'published',
        featured: false,
        url: '/lab/materia-fine-dining/',
        kind: { it: 'Ristorante fine dining', en: 'Fine dining restaurant' },
        description: {
          it: 'Un percorso di degustazione raccontato dalla materia prima al piatto. Il piatto, in 3D, si solleva e si scompone nei suoi ingredienti; cambia con la stagione.',
          en: 'A tasting menu told from the raw ingredient to the plate. The dish, in 3D, lifts and comes apart into its ingredients, and changes with the season.'
        },
        signature: { it: 'Il piatto che si scompone', en: 'The dish that comes apart' },
        tech: 'WebGL · three.js',
        tone: 'light',
        accent: '#C8962E',
        preview: P('materia-fine-dining', 423),
        video: null
      },
      {
        slug: 'forma-studio-architecture',
        name: 'Forma Studio',
        category: 'professionals',
        status: 'published',
        featured: false,
        url: '/lab/forma-studio-architecture/',
        kind: { it: 'Studio di architettura', en: 'Architecture practice' },
        description: {
          it: 'Un padiglione da attraversare: dal modello in assonometria agli interni. Cambi i materiali, sposti il sole, accendi il camino al tramonto.',
          en: 'A pavilion to walk through, from the axonometric model to the interiors. Swap the materials, move the sun, light the fire at dusk.'
        },
        signature: { it: 'Materiali e luce, dal vivo', en: 'Materials and daylight, live' },
        tech: 'WebGL · three.js',
        tone: 'light',
        accent: '#B4532A',
        preview: P('forma-studio-architecture', 440),
        video: null
      },
      {
        slug: 'corte-viva-osteria',
        name: 'Corte Viva',
        category: 'food-drink',
        status: 'published',
        featured: false,
        url: '/lab/corte-viva-osteria/',
        kind: { it: 'Osteria contemporanea', en: 'Contemporary osteria' },
        description: {
          it: 'Un’osteria di famiglia con la voce di un manifesto: il menu è un foglio stampato che si sfoglia, i piatti del giorno cambiano con la data.',
          en: 'A family osteria with the voice of a poster: the menu is a printed sheet you leaf through, and the daily specials follow the calendar.'
        },
        signature: { it: 'Il menu che si sfoglia', en: 'A menu you leaf through' },
        tech: 'CSS 3D · illustrazione',
        tone: 'light',
        accent: '#D9442B',
        preview: P('corte-viva-osteria', 448),
        video: null
      },
      {
        slug: 'serein-spa',
        name: 'Serein',
        category: 'hospitality',
        status: 'published',
        featured: false,
        url: '/lab/serein-spa/',
        kind: { it: 'Spa e benessere', en: 'Spa & wellness' },
        description: {
          it: 'Luce d’acqua che si muove sulla pietra, e un modo semplice di scegliere il trattamento: quanto tempo hai, di cosa hai bisogno, quando.',
          en: 'Water light moving over stone, and a simple way to choose a treatment: how much time you have, what you need, when.'
        },
        signature: { it: 'La luce dell’acqua, in uno shader', en: 'Water light, drawn by a shader' },
        tech: 'WebGL · shader',
        tone: 'light',
        accent: '#81968A',
        preview: P('serein-spa', 433),
        video: null
      },
      {
        slug: 'pulse-yard-fitness',
        name: 'Pulse Yard',
        category: 'business',
        status: 'published',
        featured: false,
        url: '/lab/pulse-yard-fitness/',
        kind: { it: 'Studio di allenamento', en: 'Boutique training studio' },
        description: {
          it: 'Nero, lime e tipografia in corsa. L’orario della settimana si filtra per disciplina, livello e giorno, e ogni classe si apre con un link da condividere.',
          en: 'Black, lime and type at full sprint. The weekly timetable filters by discipline, level and day, and every class opens on a link you can share.'
        },
        signature: { it: 'L’orario che si riordina', en: 'The timetable that re-sorts itself' },
        tech: 'Animazioni FLIP',
        tone: 'dark',
        accent: '#C4F64B',
        preview: P('pulse-yard-fitness', 428),
        video: null
      },
      {
        slug: 'noor-field-photography',
        name: 'Noor Field',
        category: 'professionals',
        status: 'published',
        featured: false,
        url: '/lab/noor-field-photography/',
        kind: { it: 'Fotografa', en: 'Photographer' },
        description: {
          it: 'Tre serie in bianco e nero, un provino a contatto con i segni a matita rossa e un visore in cui ogni fotografia si apre crescendo dalla sua miniatura.',
          en: 'Three black-and-white series, a contact sheet with red grease-pencil marks, and a viewer where each photograph grows out of its thumbnail.'
        },
        signature: { it: 'Il provino a contatto', en: 'The contact sheet' },
        tech: 'View Transitions',
        tone: 'dark',
        accent: '#A44D48',
        preview: P('noor-field-photography', 433),
        video: null
      },
      {
        slug: 'studio-lexa-legal',
        name: 'Studio Lexa',
        category: 'professionals',
        status: 'published',
        featured: false,
        url: '/lab/studio-lexa-legal/',
        kind: { it: 'Studio legale', en: 'Law firm' },
        description: {
          it: 'Il diritto, detto chiaro: le materie spiegate in parole semplici, un traduttore dal giuridichese e una richiesta di colloquio in pochi passi.',
          en: 'The law, in plain words: practice areas explained simply, a legalese translator and a consultation request in a few steps.'
        },
        signature: { it: 'Il traduttore dal giuridichese', en: 'The legalese translator' },
        tech: 'Editoriale · tipografia',
        tone: 'light',
        accent: '#CDA982',
        preview: P('studio-lexa-legal', 420),
        video: null
      },
      {
        slug: 'oddform-creative-portfolio',
        name: 'Oddform',
        category: 'professionals',
        status: 'published',
        featured: false,
        url: '/lab/oddform-creative-portfolio/',
        kind: { it: 'Studio creativo', en: 'Creative studio' },
        description: {
          it: 'Un foglio che si ripiega in una forma diversa per ogni progetto: la scultura segue il cursore, le pagine si aprono con una piega.',
          en: 'One sheet that folds into a different shape for every project: the sculpture follows the pointer and pages open with a fold.'
        },
        signature: { it: 'La scultura che si ripiega', en: 'The sculpture that re-folds' },
        tech: 'WebGL2 · shader',
        tone: 'light',
        accent: '#FF4F1F',
        preview: P('oddform-creative-portfolio', 362),
        video: null
      },
      {
        slug: 'vector-north-consulting',
        name: 'Vector North',
        category: 'business',
        status: 'published',
        featured: false,
        url: '/lab/vector-north-consulting/',
        kind: { it: 'Consulenza strategica', en: 'Strategy consultancy' },
        description: {
          it: 'Dal rumore alla rotta: una roadmap interattiva in quattro tappe e una matrice di decisione che puoi modificare con i tuoi criteri.',
          en: 'From noise to a heading: an interactive roadmap in four stages and a decision matrix you can edit with your own criteria.'
        },
        signature: { it: 'La matrice di decisione', en: 'The decision matrix' },
        tech: 'SVG · dati interattivi',
        tone: 'light',
        accent: '#2B4BF2',
        preview: P('vector-north-consulting', 398),
        video: null
      }
    ]
  };

  /* Small helpers shared by the two pages that render the registry. */
  window.LAB_REGISTRY.published = function () {
    return this.concepts.filter(function (c) { return c.status === 'published'; });
  };
  window.LAB_REGISTRY.find = function (slug) {
    for (var i = 0; i < this.concepts.length; i++) if (this.concepts[i].slug === slug) return this.concepts[i];
    return null;
  };
})();
