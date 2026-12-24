/* Freshly Plucked — a very small survival story */
(() => {
  'use strict';

  // ---------------------------------------------------------------- helpers
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const wrng = mulberry32(0x51ee7);
  const wr = (a, b) => a + (b - a) * wrng();
  const wrpick = (arr) => arr[Math.floor(wrng() * arr.length)];
  const mr = (a, b) => a + Math.random() * (b - a);
  const zeroTools = () => { const t = {}; for (const k in TOOL_DEF) t[k] = 0; return t; };

  // ---------------------------------------------------------------- world constants
  const CX = 2800, CY = 1950, RX = 2450, RY = 1600;
  const WORLD_W = 6000, WORLD_H = 4000;
  const POND = { x: 2500, y: 2920, rx: 205, ry: 145 };
  // the four points on the pool shore he walks to for a drink, fixed so that
  // everything placed near the water knows where they are
  const DRINK_SPOTS = [0.5, 2.0, 3.7, 5.2].map((a) => ({
    x: POND.x + Math.cos(a) * POND.rx * 1.3,
    y: POND.y + Math.sin(a) * POND.ry * 1.3,
  }));
  const MONO = { x: 2880, y: 690 };
  const ISLET = { x: 5400, y: 780, rx: 230, ry: 185 };
  const DAY = 300;          // seconds in a full day
  const ENDING_AT = 24;     // understandings needed for the stone to open
  // The other sailor's count. His home post holds the days before he crossed,
  // his far post the days after, and the count stops at the far post's grave.
  const HOME_POST_DAYS = 23;   // four groups of five, and three
  const FAR_POST_DAYS = 17;    // three groups of five, and two
  const CAMP_COUNT = 3;        // old camps in a line from the landing to the crossing

  // ---------------------------------------------------------------- items
  const ITEMS = {
    berry:    { name: 'berries',     color: '#bf4a63', food: 11 },
    mushroom: { name: 'mushroom',    color: '#b8794f', food: 4 },
    stick:    { name: 'stick',       color: '#8a6242' },
    log:      { name: 'log',         color: '#6d4a2f' },
    stone:    { name: 'stone',       color: '#98a2a4' },
    sharp:    { name: 'sharp stone', color: '#7c8a8e' },
    flint:    { name: 'flint',       color: '#4a4f58' },
    fiber:    { name: 'cord',        color: '#8aa163' },
    tinder:   { name: 'dry grass',   color: '#c3ac6b' },
    fish:     { name: 'fish',        color: '#8ab7c9', food: 13 },
    cooked:   { name: 'cooked fish', color: '#d99a5b', food: 38 },
    plank:    { name: 'plank',       color: '#b58a5c' },
    rope:     { name: 'rope',        color: '#b7a171' },
    clay:     { name: 'clay',        color: '#b07f63' },
    reed:     { name: 'reeds',       color: '#9bb06e' },
    shell:    { name: 'shells',      color: '#e6cdb7' },
    seed:     { name: 'seeds',       color: '#d9c07c' },
    grain:    { name: 'grain',       color: '#d6b76a', food: 8 },
    veg:      { name: 'greens',      color: '#7ca959', food: 15 },
    fig:      { name: 'prickly pear', color: '#c05d55', food: 9 },
    dried:    { name: 'dried fish',  color: '#c08a5a', food: 30 },
    stew:     { name: 'stew',        color: '#c98d52', food: 58 },
    bread:    { name: 'bread',       color: '#d9b579', food: 46 },
    obsidian: { name: 'obsidian',    color: '#3b3d4a' },
  };

  // What a thing is, said once when he first gets his hands on it. After that it
  // is only a thing in his pockets, and one small line over his head.
  const GATHER = {
    berry:    { label: 'berries',     title: 'Berries.',      blurb: 'Tart. He approves of them enormously.' },
    stone:    { label: 'stone',       title: 'Stone.',        blurb: 'It comes loose with a grunt. Some are sharper than others.' },
    fiber:    { label: 'cord',        title: 'Cord.',         blurb: 'Twisted grass holds a knot. That feels important.' },
    tinder:   { label: 'tinder',      title: 'Tinder.',       blurb: 'Dry straw would catch a spark, if he had one.' },
    stick:    { label: 'sticks',      title: 'Sticks.',       blurb: 'Dry wood, lying where it fell.' },
    log:      { label: 'logs',        title: 'Wood.',         blurb: 'Two lengths of trunk. Heavy, and worth the carrying.' },
    flint:    { label: 'flint',       title: 'Flint.',        blurb: 'Dark, hard, and strangely warm from the sun.' },
    clay:     { label: 'clay',        title: 'Clay.',         blurb: 'It comes up in a wet lump and keeps the shape of his fingers.' },
    reed:     { label: 'reeds',       title: 'Reeds.',        blurb: 'Long, hollow, and good for bending into things.' },
    grain:    { label: 'grain',       title: 'Grain.',        blurb: 'Fat seeds on a tall stalk. He could eat them now, or plant them instead.' },
    seed:     { label: 'seed',        title: 'A seed.',       blurb: 'One seed, kept back from the meal.' },
    shell:    { label: 'a shell',     title: 'A shell.',      blurb: 'A small cup, already made, left on the beach by someone else.' },
    obsidian: { label: 'black glass', title: 'Black glass.',  blurb: 'It breaks into edges that would cut the air if it looked at it wrong.' },
    fish:     { label: 'a fish',      title: 'A fish.',       blurb: 'Cold and silver, and still surprised about it.' },
    mushroom: { label: 'a mushroom',  title: 'A mushroom.',   blurb: 'It looks like food. It is a lesson.' },
        veg:      { label: 'greens',      title: 'Greens.',        blurb: 'Leaf and root, out of his own ground.' },
    fig:      { label: 'a prickly pear', title: 'Prickly pear.', blurb: 'The spines get him twice, and then the inside is cool and wet. In this country that is a feast.' },
  };

  // tools are not inventory: each is a thing in his hands with a life of its own
  const TOOL_DEF = {
    axe:    { name: 'axe',    dur: 9 },
    spear:  { name: 'spear',  dur: 7 },
    knife:  { name: 'knife',  dur: 14 },
    hoe:    { name: 'hoe',    dur: 12 },
    pick:   { name: 'pick',   dur: 12 },
    hammer: { name: 'hammer', dur: 16 },
    bucket: { name: 'bucket', dur: 40 },
    rod:    { name: 'rod',    dur: 10 },
    torch:  { name: 'torch',  dur: 30 },
  };

  // The four things his hands make to use by hand are not spent like sticks.
  // Each has an edge that dulls with work and comes back on a pale stone. They
  // never give out: a dull tool only does its work worse.
  const MEND_TOOLS = ['axe', 'spear', 'knife', 'hoe'];
  const TOOL_EDGE = { axe: 0.10, spear: 0.12, knife: 0.08, hoe: 0.18 };
  const EDGE_MIN = 0.15;    // an edge wears down to here and no further
  const EDGE_DULL = 0.65;   // below this the work goes slower
  const EDGE_HONE = 0.55;   // below this a quiet hour goes to the stone
  const zeroEdges = () => ({ axe: 1, spear: 1, knife: 1, hoe: 1 });

  // what a built thing is, and how much of the world it changes around it
  const BUILDS = {
    fire:    { label: 'fire',        r: 150 },
    shelter: { label: 'lean-to',     r: 135, indoor: true },
    hut:     { label: 'hut',         r: 190, indoor: true },
    bed:     { label: 'bed',         r: 44 },
    hearth:  { label: 'hearth',      r: 215, fire: true, indoor: true },
    well:    { label: 'well',        r: 95, water: true },
    plot:    { label: 'garden',      r: 52, farm: true },
    granary: { label: 'granary',     r: 80 },
    rack:    { label: 'drying rack', r: 72 },
    oven:    { label: 'oven',        r: 120 },
    chest:   { label: 'chest',       r: 46 },
    table:   { label: 'table',       r: 50 },
    lamp:    { label: 'lamp',        r: 165, light: true },
    fence:   { label: 'fence',       r: 46 },
    dock:    { label: 'dock',        r: 95, water: true },
    raft:    { label: 'raft',        r: 70, water: true, sea: true },
    boat:    { label: 'boat',        r: 90, water: true, sea: true },
    sail:    { label: 'sailboat',    r: 90, water: true, sea: true },
    beacon:  { label: 'signal fire', r: 130, signal: true },
    // what he makes for the place and not for himself: not recipes, no plan
    cairn:     { label: 'cairn',       r: 26 },
    windbreak: { label: 'windbreak',   r: 46 },
    bench:     { label: 'bench',       r: 30 },
    trailmark: { label: 'trail marks', r: 18 },
  };

  const INSIGHTS = [
    { id: 'thirst',   title: 'Water',            text: 'The pool is for drinking. His body knew before he did.' },
    { id: 'berries',  title: 'Berries',          text: 'Bushes make berries. Berries make a belly quiet.' },
    { id: 'hands',    title: 'Bare hands',       text: 'Wood does not care about hands. It wants an edge.' },
    { id: 'stone',    title: 'Stone',            text: 'Stones come loose from boulders. Two of them can be knocked together.' },
    { id: 'flint',    title: 'Flint',            text: 'The dark harbour stones are hard. Something about them wants to spark.' },
    { id: 'cord',     title: 'Cord',             text: 'Green grass twists into a cord that holds a knot.' },
    { id: 'tinder',   title: 'Tinder',           text: 'Dry straw catches a spark and keeps it alive.' },
    { id: 'knap',     title: 'An edge',          text: 'One stone can break another into an edge. Then stone becomes a tool.' },
    { id: 'haft',     title: 'Hafting',          text: 'Cord ties stone to stick. The stick grows teeth.' },
    { id: 'fire',     title: 'Fire',             text: 'Warmth, light, and a way to make food gentler.' },
    { id: 'cook',     title: 'Cooking',          text: 'Fire changes fish into something better and safer.' },
    { id: 'fish',     title: 'Fishing',          text: 'Fish hold in the shallows. A spear reaches where hands cannot.' },
    { id: 'roof',     title: 'A roof',           text: 'The night has teeth made of cold. A roof blunts them.' },
    { id: 'sleep',    title: 'Sleep',            text: 'Sleep is not laziness. It is mending.' },
    { id: 'notFood',  title: 'Not food',         text: 'Some mushrooms are a lesson, not a meal.' },
    { id: 'kindness', title: 'Small kindness',   text: 'The crab remembers being fed.' },
    { id: 'monolith', title: 'The humming stone',text: 'It knows he was not born here. It is waiting to see what he becomes.' },

    { id: 'walls',     ch: 'settling', title: 'Walls',           text: 'Split a log and it lies flat. Flat things stack into walls.' },
    { id: 'comfort',   ch: 'settling', title: 'Comfort',         text: 'A roof stops the wind. A bed stops the ache.' },
    { id: 'water',     ch: 'settling', title: 'Carrying water',  text: 'A pot can carry the pool to wherever he is.' },
    { id: 'clay',      ch: 'settling', title: 'Clay',            text: 'The bank by the pool is soft and takes a shape. Fire makes it keep it.' },
    { id: 'grain',     ch: 'settling', title: 'Wild grain',      text: 'The tall grass by the rocks has fat seeds on it. Seeds are next month, if he is careful.' },
    { id: 'soil',      ch: 'settling', title: 'Thin ground',      text: 'Some of the island is only a hand of sand over rock, or salt, or bog. What he plants there comes up, thinks about it, and gives up.' },
    { id: 'harvest',   ch: 'settling', title: 'A harvest',       text: 'What he plants, he can eat. The island does not have to be found. It can be made.' },
    { id: 'preserve',  ch: 'settling', title: 'Keeping food',    text: 'Smoke and moving air dry a fish into something that waits.' },
    { id: 'path',      ch: 'settling', title: 'A worn path',     text: 'His feet have started to make a line across the grass. The island knows him now.' },

    { id: 'sea',       ch: 'a life',   title: 'The sea is crossable', text: 'The water is not a wall. It is a road with no marks on it.' },
    { id: 'boat',      ch: 'a life',   title: 'A boat',          text: 'Logs lashed together hold a man. The sea stops being the edge of the world.' },
    { id: 'voyage',    ch: 'a life',   title: 'Another shore',   text: 'There is a second island. He is not the only thing out here.' },
    { id: 'sail',      ch: 'a life',   title: 'A sail',          text: 'The wind is going somewhere. He could go with it.' },
    { id: 'signal',    ch: 'a life',   title: 'A signal',        text: 'A fire on the hill can be seen from very far away.' },
    { id: 'home',      ch: 'a life',   title: 'A home',          text: 'Walls, a bed, a fire that is not going out. He has made a place, not just a shelter.' },
    { id: 'lamp',      ch: 'a life',   title: 'Light at night',  text: 'A small flame in a clay dish makes the dark smaller.' },
    { id: 'wellwater', ch: 'a life',   title: 'A well',          text: 'Water where he lives, instead of a walk to it.' },
    { id: 'obsidian',  ch: 'a life',   title: 'Black glass',     text: 'Volcanic glass breaks sharper than any stone. Almost too sharp to hold.' },
    { id: 'bread',     ch: 'a life',   title: 'Bread',           text: 'Grain, crushed and wet and baked. It is a different kind of eating.' },
    { id: 'stew',      ch: 'a life',   title: 'A proper meal',   text: 'Everything good in one pot, and time to let it argue.' },

    { id: 'forest',    ch: 'island', title: 'Deep woods',        text: 'The north woods are another island laid over this one: close, dark, and full of wood.' },
    { id: 'dunes',     ch: 'island', title: 'The dry country',   text: 'The pale ground holds no water at all. Whatever lives there has decided not to need much.' },
    { id: 'marsh',     ch: 'island', title: 'Soft ground',       text: 'The west end is more water than ground. Reeds, clay, and green things rotting happily.' },
    { id: 'crags',     ch: 'island', title: 'The high ground',   text: 'Bare stone, and wind with nothing to stop it. From up there the island is suddenly small.' },
    { id: 'prickly',   ch: 'island', title: 'Prickly pear',      text: 'The cactus keeps its water behind spines. It costs blood, and it is worth it.' },
    { id: 'spring',    ch: 'island', title: 'A hot spring',      text: 'Warm water out of the ground. The island is warm underneath, and not all one temperature.' },
    { id: 'bones',     ch: 'island', title: 'Something enormous', text: 'A rib cage taller than he is, half out of the sand. He is not the first thing to live here.' },
    { id: 'wreck',     ch: 'island', title: 'Someone else',      text: 'A boat, broken and half-swallowed by sand. Whoever sailed it did not stay.' },
    { id: 'stones',    ch: 'island', title: 'A ring of stones',  text: 'Stones stood on their ends in a circle, by hands that were not his. The island has been thought about before.' },
    { id: 'marks',     ch: 'island', title: 'Marks in the wood', text: 'Posts cut with marks in groups of five, one where the sea steps back from the home shore and one on the far shore. Someone counted his days here, and stopped. He is not the first to count days on this water.' },
    { id: 'sailor',    ch: 'island', title: 'The other sailor',   text: 'Twenty-three days counted on the home shore, then seventeen on the far one. Beyond the second post is a low mound of stones. The man lasted forty days here, and the sea kept him.' },
    { id: 'sky',       ch: 'island', title: 'The sky',          text: 'The sky says what is coming before it happens. Cloud first, then wind, then rain.' },
  ];

  // an idea that arrives a little after the understanding does
  const IDEAS = {
    thirst: 'water is the first thing he ever needed.',
    berries: 'the bushes refill, if he waits.',
    hands: 'wood wants an edge.',
    stone: 'two stones could fight each other.',
    flint: 'flint wants to be struck.',
    cord: 'cord could hold a stone to a stick.',
    tinder: 'if a spark landed there, it would stay.',
    knap: 'a sharp stone needs a handle.',
    haft: 'with an axe, the trees are not so tall.',
    fire: 'fire could make fish gentler.',
    cook: 'warm food is a different thing from food.',
    fish: 'the shallows are full of food.',
    roof: 'a roof would blunt the cold.',
    sleep: 'sleep is not laziness.',
    notFood: 'his mouth remembers for him.',
    kindness: 'the crab follows him now.',
    monolith: 'something here has been waiting.',
    walls: 'flat wood stacks.',
    comfort: 'sleeping well is not the same as sleeping.',
    water: 'the pool could come with him.',
    clay: 'wet clay remembers his thumbs.',
    grain: 'seeds are a promise about next month.',
    soil: 'not every patch of ground wants to grow.',
    harvest: 'he could grow his own island.',
    preserve: 'food could wait.',
    path: 'he has been this way before.',
    sea: 'there is more out there, and it is not far.',
    boat: 'the sea is a road.',
    voyage: 'someone else made a shore too.',
    sail: 'the wind is free.',
    signal: 'someone might be looking.',
    home: 'this is a place now.',
    lamp: 'the dark is only a size problem.',
    wellwater: 'no more walks for water.',
    obsidian: 'glass that cuts better than stone.',
    bread: 'grain is not only for birds.',
    stew: 'a pot makes a meal out of a handful.',
    forest: 'there is more wood here than he could use.',
    dunes: 'nothing here is wet. he will have to carry it.',
    marsh: 'the ground gives. there is water under it.',
    crags: 'from up here the island is small.',
    prickly: 'the spines are the price of the water.',
    spring: 'the island is warm underneath.',
    bones: 'he is not the first thing to live here.',
    wreck: 'someone else was alone here too.',
    stones: 'the island has been thought about before.',
    marks: 'he counted his days here too.',
    sailor: 'forty days. he counted every one of them.',
    sky: 'the sky says it first.',
  };

  // ---------------------------------------------------------------- beliefs
  // What he thinks is true, which is not the same as what is true. A belief is a
  // claim he is holding, with a little confidence behind it. A test that goes
  // against it costs him the confidence, and he has to change his mind before he
  // gets the understanding. Soil is the first; the others can follow later.
  const BELIEFS = {
    soil: {
      insight: 'soil',
      start: 'anywhere',
      claims: {
        anywhere: {
          text: 'ground is ground. Anything planted in it should come up.',
          sure: 0.6,
        },
        technique: {
          text: 'the ground is fine. He must be planting them wrong.',
          sure: 0.46,
        },
        soil: {
          text: 'it is the ground itself. Dark, deep earth holds a plant; pale ground does not.',
          sure: 0.9,
        },
      },
    },
    fire: {
      insight: 'fire',
      start: 'made',
      claims: {
        made: {
          text: 'a fire is a thing, once made. It sits there being a fire.',
          sure: 0.62,
        },
        fuel: {
          text: 'a fire eats. It will keep eating for as long as it is given wood.',
          sure: 0.48,
        },
        fire: {
          text: 'fire is not a thing he made. It is a thing he keeps.',
          sure: 0.9,
        },
      },
    },
    roof: {
      insight: 'roof',
      start: 'ground',
      claims: {
        ground: {
          text: 'the cold comes up out of the earth. Sleep off the ground and it cannot reach him.',
          sure: 0.5,
        },
        above: {
          text: 'it is not the ground. It comes down out of the sky. He needs something over his head.',
          sure: 0.5,
        },
        roof: {
          text: 'a roof is a thing he builds, not a thing he finds.',
          sure: 0.9,
        },
      },
    },
    fish: {
      insight: 'fish',
      start: 'hands',
      claims: {
        hands: {
          text: 'the shallows are thick with fish. A quick hand could take one.',
          sure: 0.58,
        },
        spear: {
          text: 'he is not slow. He is too short. It is the reach that is missing.',
          sure: 0.5,
        },
        fish: {
          text: 'the fish hold in the shallows, and a point reaches them where a hand cannot.',
          sure: 0.9,
        },
      },
    },
    sky: {
      insight: 'sky',
      start: 'sudden',
      claims: {
        sudden: {
          text: 'weather comes out of nowhere. There is no warning and no pattern to it.',
          sure: 0.6,
        },
        ground: {
          text: 'the island makes its own weather. It keeps it under the ground and lets it go when it is ready.',
          sure: 0.46,
        },
        sky: {
          text: 'the sky tells him first. Cloud, then wind, then rain.',
          sure: 0.9,
        },
      },
    },
    sea: {
      insight: 'sea',
      start: 'wall',
      claims: {
        wall: {
          text: 'the sea is a wall. It is the end of the island, and there is nothing past it.',
          sure: 0.6,
        },
        open: {
          text: 'the water goes past the island. There is another edge out there somewhere.',
          sure: 0.5,
        },
        sea: {
          text: 'the water is not a wall. It is a road with no marks on it.',
          sure: 0.9,
        },
      },
    },
  };

  // ---------------------------------------------------------------- feelings
  // Not a mood bar. A passing state, named by whatever caused it, that changes
  // how he moves and how fast he spends himself. Fear is ambient and builds on
  // its own; the rest are moments.
  const MOODS = {
    joy:    { label: 'delighted',  move: 1.06 },
    wonder: { label: 'struck',     move: 1 },
    worry:  { label: 'uneasy',     move: 1.24 },
    fear:   { label: 'frightened', move: 1.8 },
    sad:    { label: 'low',        move: 0.92 },
  };
  const MOOD_RANK = { fear: 4, wonder: 3, worry: 2, joy: 1, sad: 1 };
  const WEAR_CELL = 44;

  // what each kind of thing is called in his head, and how curious it makes him
  const NOVELTY = {
    pond:     { insight: 'thirst',   label: 'the pool',          cue: 30 },
    bush:     { insight: 'berries',  label: 'the berry bush',    cue: 44 },
    rock:     { insight: 'stone',    label: 'a boulder',         cue: 46 },
    tuft:     { insight: 'cord',     label: 'the green grass',   cue: 30 },
    dry:      { insight: 'tinder',   label: 'the dry straw',     cue: 30 },
    stick:    { insight: null,       label: 'a fallen stick',    cue: 22 },
    mushroom: { insight: 'notFood',  label: 'a mushroom',        cue: 30 },
    flint:    { insight: 'flint',    label: 'a dark stone',      cue: 22 },
    fish:     { insight: 'fish',     label: 'the shallows',      cue: 18 },
    tree:     { insight: 'hands',    label: 'a tree',            cue: 118 },
    monolith: { insight: 'monolith', label: 'the humming stone', cue: 128 },
    clay:     { insight: 'clay',     label: 'the clay bank',     cue: 36 },
    reed:     { insight: null,       label: 'the reeds',         cue: 26 },
    wheat:    { insight: 'grain',    label: 'the wild grain',    cue: 34 },
    shell:    { insight: null,       label: 'a shell',           cue: 18 },
    obsidian: { insight: 'obsidian', label: 'black glass',       cue: 54 },
    palm:     { insight: null,       label: 'a palm',            cue: 40 },
    cactus:   { insight: 'prickly',  label: 'a cactus',          cue: 34 },
    spring:   { insight: 'spring',   label: 'the steaming pool', cue: 54, find: true },
    bones:    { insight: 'bones',    label: 'the white bones',   cue: 96, find: true },
    wreck:    { insight: 'wreck',    label: 'the broken boat',   cue: 88, find: true },
    stones:   { insight: 'stones',   label: 'the standing stones', cue: 104, find: true },
    marks:    { insight: 'marks',    label: 'the cut post',       cue: 44, find: true },
    hpost:    { insight: 'marks',    label: 'the post on the home shore', cue: 40, find: true },
    camp:     { insight: null,       label: 'an old camp',        cue: 34, find: true },
    grave:    { insight: null,       label: 'the grave',          cue: 44, find: true },
  };

  const RECIPES = [
    // edges and binding
    { id: 'sharp',   name: 'Knap a sharp stone',      cost: { stone: 2 },                       out: { sharp: 1 }, gate: 'stone' },
    { id: 'rope',    name: 'Twist a rope',            cost: { fiber: 3 },                       out: { rope: 1 },  gate: 'cord' },
    { id: 'bag',     name: 'Stitch a little bag',     cost: { fiber: 4, stick: 2 },             bag: true,        gate: 'cord' },
    { id: 'axe',     name: 'Haft an axe',             cost: { sharp: 1, stick: 2, fiber: 1 },   tool: 'axe',      gate: 'cord' },
    { id: 'spear',   name: 'Haft a spear',            cost: { sharp: 1, stick: 1, fiber: 1 },   tool: 'spear',    gate: 'cord' },
    { id: 'knife',   name: 'Haft a knife',            cost: { sharp: 1, stick: 1, fiber: 1 },   tool: 'knife',    gate: 'cord' },
    { id: 'hammer',  name: 'Make a hammer',           cost: { stone: 2, stick: 2, fiber: 2 },   tool: 'hammer',   gate: 'haft' },
    { id: 'hoe',     name: 'Haft a hoe',              cost: { sharp: 1, stick: 2, fiber: 2 },   tool: 'hoe',      gate: 'haft' },
    { id: 'pick',    name: 'Haft a pick',             cost: { sharp: 2, stick: 2, fiber: 2 },   tool: 'pick',     gate: 'haft' },
    { id: 'rod',     name: 'Make a fishing rod',      cost: { stick: 2, fiber: 2, sharp: 1 },   tool: 'rod',      gate: 'fish' },
    { id: 'torch',   name: 'Make a torch',            cost: { stick: 1, tinder: 1, fiber: 1 },  tool: 'torch',    gate: 'tinder' },
    { id: 'bucket',  name: 'Fire a clay pot',         cost: { clay: 3, tinder: 1 },             tool: 'bucket',   gate: 'clay' },
    { id: 'plank',   name: 'Split a plank',           cost: { log: 1 },                         out: { plank: 2 }, gate: 'haft', needsTool: 'axe' },

    // shelter and home
    { id: 'fire',    name: 'Make a fire',             cost: { stick: 2, tinder: 1, flint: 1 },  build: 'fire',    gate: 'tinder' },
    { id: 'shelter', name: 'Build a lean-to',         cost: { log: 3, stick: 2, fiber: 2 },     build: 'shelter', gate: 'roof' },
    { id: 'hut',     name: 'Raise a hut',             cost: { plank: 6, log: 4, rope: 2 },      build: 'hut',     gate: 'roof',    needsTool: 'hammer' },
    { id: 'bed',     name: 'Make a bed',              cost: { plank: 3, fiber: 4 },             build: 'bed',     gate: 'comfort', needsTool: 'hammer', needsBuild: 'hut' },
    { id: 'hearth',  name: 'Build a hearth',          cost: { stone: 8, clay: 2 },              build: 'hearth',  gate: 'walls' },
    { id: 'well',    name: 'Dig a well',              cost: { stone: 8, rope: 2, plank: 2 },    build: 'well',    gate: 'water',   needsTool: 'hammer', needsBuild: 'hut' },
    { id: 'chest',   name: 'Build a chest',           cost: { plank: 4, rope: 1 },              build: 'chest',   gate: 'walls' },
    { id: 'table',   name: 'Make a table',            cost: { plank: 2, stick: 2 },             build: 'table',   gate: 'comfort', needsTool: 'hammer', needsBuild: 'hut' },
    { id: 'lamp',    name: 'Set a clay lamp',         cost: { clay: 1, tinder: 1, fiber: 1 },   build: 'lamp',    gate: 'clay' },

    // eating better
    { id: 'plot',    name: 'Break ground for a garden', cost: { seed: 2 },                     build: 'plot',    gate: 'grain',   needsTool: 'hoe' },
    { id: 'rack',    name: 'Build a drying rack',     cost: { stick: 4, fiber: 2 },             build: 'rack',    gate: 'cook' },
    { id: 'granary', name: 'Build a granary',         cost: { plank: 4, log: 4, rope: 2 },      build: 'granary', gate: 'harvest' },
    { id: 'oven',    name: 'Build a stone oven',      cost: { stone: 10, clay: 4 },             build: 'oven',    gate: 'clay',    needsBuild: 'hearth' },
    { id: 'fence',   name: 'Fence the garden',        cost: { stick: 6, rope: 2 },              build: 'fence',   gate: 'harvest' },

    // the sea
    { id: 'dock',    name: 'Build a dock',            cost: { log: 6, plank: 4, rope: 4 },      build: 'dock',    gate: 'sea',     needsTool: 'hammer' },
    { id: 'raft',    name: 'Lash a raft',             cost: { log: 6, rope: 4 },                build: 'raft',    gate: 'sea',     needsBuild: 'dock' },
    { id: 'boat',    name: 'Build a boat',            cost: { plank: 8, log: 4, rope: 6 },      build: 'boat',    gate: 'boat',    needsBuild: 'dock', needsTool: 'hammer' },
    { id: 'sail',    name: 'Rig a sail',              cost: { rope: 4, fiber: 8, plank: 2 },    build: 'sail',    gate: 'sail',    needsBuild: 'boat', needsTool: 'hammer' },
    { id: 'beacon',  name: 'Build a signal fire',     cost: { log: 8, stone: 6, rope: 2 },      build: 'beacon',  gate: 'signal' },
  ];

  // ---------------------------------------------------------------- state
  const G = {
    started: false,
    overlay: null,
    time: 0,
    dayFrac: 0.30,
    day: 1,
    hunger: 74,
    thirst: 66,
    spirit: 100,
    inv: {},
    tools: zeroTools(),
    edge: zeroEdges(),
    bag: false,
    store: { granary: {}, chest: {} },
    learned: new Set(),
    beliefs: {},
    mood: null,
    fear: 0,
    sitUntil: 0,
    wear: {},
    wearFade: 0,
    monoAwed: false,
    isletAwed: false,
    isletMark: false,
    graveGift: null,
    graveAt: 0,
    fearSaid: 0,
    nodes: [],
    fires: [],
    shelters: [],
    deco: [],
    patches: [],
    particles: [],
    player: { x: 0, y: 0, walk: 0, facing: 1, moving: false, exert: 1 },
    cam: { x: 0, y: 0 },
    spawn: { x: 0, y: 0 },
    shape: null,
    action: null,
    crab: null,
    cold: false,
    coldWarnedDay: 0,
    uiTimer: 0,
    visibleRecipes: [],
    sleepTimer: false,
    startTime: 0,
    hinted: false,
    saveTimer: 4,
    plan: null,
    autoPause: 0.6,
    ambition: null,
    intent: '',
    idea: null,
    reflectNext: 0,
    tries: {},
    putOff: {},
    stall: null,
    stoneAsked: false,
    oneMore: false,
    oneMoreAsks: 0,
    lastDay: null,
    torchUntil: 0,
    stoneCd: 0,
    left: false,
    storyAt: 0,
    names: {},
    self: '',
    tally: null,
    journal: [],
    journalDay: 0,
    dayMarks: {},
    daySeq: 0,
    dayWeather: [],
    fallDay: 0,
    fallTaken: 0,
    stormDay: 0,
    wetWood: 0,
    wetT: 0,
    rackFishAt: 0,
    rackFor: 0,
    wrack: [],
    thought: null,
    thoughtCd: 0,
    labels: [],
    witnessed: {},
    explained: {},
    met: {},
    findNext: 0,
    look: null,
    findPlace: null,
    nextLearnAt: 0,
    learnQueue: [],
    visited: {},
    probes: {},
    ground: '',
    biomeMap: null,
    biomeStep: 18,
    modeCache: '',
    ambCache: '',
    outline: null,
    outlineGrass: null,
    pondPath: null,
    ripples: [],
    structures: [],
    plots: [],
    soilPatches: [],
    home: null,
    garden: null,
    weather: { kind: 'clear', t: 0, next: 80, wind: 0.4 },
    puddles: [],
    puddleAt: 0,
    comfort: 0,
    onIslet: false,
    seenIslet: false,
    voyageTimer: 0,
    pendingRec: null,
    pendingSite: null,
    trail: [],
    trailTimer: 0,
    trailNext: 0,
    viewAt: 0,
    seaNotice: 0,
    builtSeen: {},
    badBeds: [],
    skin: 'husk',
    wilds: [],
    wildMarks: [],
    footprints: [],
    charted: {},
    landCells: 0,
    wet: 0,
    sick: 0,
    rest: null,
    gustUntil: 0,
    omens: [],
    omenCool: { breeze: 0, leaf: 0, star: 0 },
    starSeen: 0,
    skyStarAt: 0,
    soundOn: true,
    sail: null,
    sailDay: 0,
    sailDone: false,
  };

  // ---------------------------------------------------------------- dom + canvas
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');
  const els = {
    stage: $('stage'),
    vitals: $('vitals'),
    barHunger: $('barHunger'), barThirst: $('barThirst'), barSpirit: $('barSpirit'),
    pockets: $('pockets'), carryLine: $('carryLine'), craftList: $('craftList'),
    toasts: $('toasts'), journal: $('journal'), journalList: $('journalList'), journalSub: $('journalSub'),
    journalBtn: $('journalBtn'), journalClose: $('journalClose'),
    dayLabel: $('dayLabel'), phaseLabel: $('phaseLabel'), sunIcon: $('sunIcon'),
    mindText: $('mindText'), ambition: $('ambition'), resetBtn: $('resetBtn'), weatherLabel: $('weatherLabel'),
    mapNote: $('mapNote'), soundBtn: $('soundBtn'), omenBtns: Array.from(document.querySelectorAll('.omenbtn')),
    start: $('start'), startBtn: $('startBtn'),
    ending: $('ending'), endingEyebrow: $('endingEyebrow'), endingTitle: $('endingTitle'),
    endingBody: $('endingBody'), endingLast: $('endingLast'), endActions: $('endActions'),
    fade: $('fade'),
  };

  try { G.soundOn = localStorage.getItem('fp-sound') !== '0'; } catch (e) {}

  let VW = 0, VH = 0, DPR = 1;

  function resize() {
    VW = window.innerWidth;
    VH = window.innerHeight;
    const cssPx = VW * VH;
    const capPx = 8.5e6;
    let scale = Math.min(2, window.devicePixelRatio || 1);
    if (cssPx * scale * scale > capPx) scale = Math.max(1, Math.sqrt(capPx / cssPx));
    DPR = scale;
    canvas.width = Math.round(VW * DPR);
    canvas.height = Math.round(VH * DPR);
    canvas.style.width = VW + 'px';
    canvas.style.height = VH + 'px';
    lightCanvas.width = canvas.width;
    lightCanvas.height = canvas.height;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    lctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  // ---------------------------------------------------------------- terrain
  function islandR(a) {
    return 1 + 0.055 * Math.sin(a * 3 + 1.05) + 0.03 * Math.sin(a * 5 - 0.6) + 0.015 * Math.sin(a * 9 + 2.3);
  }

  function pondWobble(a) {
    return 1 + 0.06 * Math.sin(a * 4 + 0.6) + 0.03 * Math.sin(a * 7 - 1.1);
  }

  function isletTerrain(x, y) {
    const px = (x - ISLET.x) / ISLET.rx, py = (y - ISLET.y) / ISLET.ry;
    const a = Math.atan2(py, px);
    const wob = 1 + 0.055 * Math.sin(a * 3 + 2.1) + 0.03 * Math.sin(a * 5 + 0.4);
    const d = Math.hypot(px, py) / wob;
    if (d > 1) return 'water';
    return d > 0.76 ? 'sand' : 'grass';
  }

  function buildIsletPath(scale) {
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU;
      const wob = 1 + 0.055 * Math.sin(a * 3 + 2.1) + 0.03 * Math.sin(a * 5 + 0.4);
      const s = (scale || 1) * wob;
      pts.push([ISLET.x + Math.cos(a) * ISLET.rx * s, ISLET.y + Math.sin(a) * ISLET.ry * s]);
    }
    return pts;
  }

  // ---------------------------------------------------------------- the water line
  // The sea keeps its own hours. Once a day it steps back from the shore and
  // leaves a line of wet sand running out toward the far island, and then it
  // takes it away again. Nobody says so. It is there to be seen, and it can be
  // walked by a man who happens to be there at that hour.
  const TIDE_LOW = 0.30;

  function tideAt() {
    // high water at dawn and at midnight, the lowest of the day in the afternoon
    return 0.5 + 0.5 * Math.cos(TAU * G.dayFrac);
  }

  function barDry() { return tideAt() < TIDE_LOW; }

  // The bar runs from the nearest home shore to the far island's landing. A
  // curve, because a bank is not a ruler, and one width for the walking and the
  // drawing, so what he can see is what he can cross.
  const SANDBAR = (() => {
    const a = Math.atan2((ISLET.y - CY) / RY, (ISLET.x - CX) / RX);
    const r = islandR(a);
    const home = { x: CX + Math.cos(a) * RX * r * 0.965, y: CY + Math.sin(a) * RY * r * 0.965 };
    const ia = Math.atan2((CY - ISLET.y) / ISLET.ry, (CX - ISLET.x) / ISLET.rx);
    // the far end sits inside the island's own sand, not on its rim, so a man
    // who walks the bar is on the far shore and not only beside it
    const far = {
      x: ISLET.x + Math.cos(ia) * ISLET.rx * 0.9,
      y: ISLET.y + Math.sin(ia) * ISLET.ry * 0.9,
    };
    const mid = { x: (home.x + far.x) / 2, y: (home.y + far.y) / 2 };
    const nx = -(far.y - home.y), ny = far.x - home.x;
    const nl = Math.hypot(nx, ny) || 1;
    const ctrl = { x: mid.x + (nx / nl) * 36, y: mid.y + (ny / nl) * 36 };
    return {
      home, far, ctrl, mid,
      minX: Math.min(home.x, far.x) - 70, maxX: Math.max(home.x, far.x) + 70,
      minY: Math.min(home.y, far.y) - 70, maxY: Math.max(home.y, far.y) + 70,
    };
  })();

  const BAR_HALF = 44;

  function barPoints(n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([
        u * u * SANDBAR.home.x + 2 * u * t * SANDBAR.ctrl.x + t * t * SANDBAR.far.x,
        u * u * SANDBAR.home.y + 2 * u * t * SANDBAR.ctrl.y + t * t * SANDBAR.far.y,
      ]);
    }
    return pts;
  }
  const BAR_PTS = barPoints(12);

  function segDist(x, y, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const l = dx * dx + dy * dy || 1;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1);
    return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
  }

  function onSandbar(x, y) {
    if (x < SANDBAR.minX || x > SANDBAR.maxX || y < SANDBAR.minY || y > SANDBAR.maxY) return false;
    for (let i = 1; i < BAR_PTS.length; i++) {
      const a = BAR_PTS[i - 1], b = BAR_PTS[i];
      if (segDist(x, y, a[0], a[1], b[0], b[1]) < BAR_HALF) return true;
    }
    return false;
  }

  // The pool has no spring and no stream out. It is rain that stayed, so a dry
  // spell takes it back from its own rim and leaves the mud it made behind.
  function poolLevel() {
    const s = seasonNow().id;
    const rainy = G.weather && (G.weather.kind === 'rain' || G.weather.kind === 'storm');
    const base = s === 'dry' ? 0.72 : s === 'wet' ? 0.99 : 0.88;
    return clamp(base + (rainy ? 0.05 : 0), 0.55, 1.04);
  }

  function terrainAt(x, y) {
    const dx = (x - CX) / RX, dy = (y - CY) / RY;
    const a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) / islandR(a);
    if (r > 1) {
      // The far island's own sand is sand at any tide. The bar is sand only
      // while the sea is out; the rest of the day it is a pale ridge under the
      // water, which is why it is easy to miss.
      const t = isletTerrain(x, y);
      if (t !== 'water' || !onSandbar(x, y)) return t;
      return barDry() ? 'sand' : 'water';
    }
    const px = (x - POND.x) / POND.rx, py = (y - POND.y) / POND.ry;
    const pa = Math.atan2(py, px);
    const pd = Math.hypot(px, py) / pondWobble(pa);
    if (pd < poolLevel()) return 'water';
    return r > 0.855 ? 'sand' : 'grass';
  }

  function inView(x, y, pad) {
    pad = pad || 0;
    return x > G.cam.x - VW / 2 - pad && x < G.cam.x + VW / 2 + pad &&
           y > G.cam.y - VH / 2 - pad && y < G.cam.y + VH / 2 + pad;
  }

  function buildOutline(scale, steps) {
    steps = steps || 340;
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU;
      const r = islandR(a) * scale;
      pts.push([CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r]);
    }
    return pts;
  }

  function buildPondPath(scale) {
    const s = scale == null ? 1 : scale;
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU;
      const w = pondWobble(a) * s;
      pts.push([POND.x + Math.cos(a) * POND.rx * w, POND.y + Math.sin(a) * POND.ry * w]);
    }
    return pts;
  }

  function pathFromPoints(c, pts) {
    const n = pts.length;
    c.beginPath();
    c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    c.closePath();
  }

  // ---------------------------------------------------------------- world building
  function makeNode(type, x, y) {
    const base = { type, x, y, seed: wrng() * 1000, range: 74, solid: 0, dead: false, uses: 1, maxUses: 1, regrow: 90 };
    switch (type) {
      case 'tree':     return Object.assign(base, { uses: 3, maxUses: 3, solid: 16, scale: wr(0.85, 1.3), regrow: 210, range: 88 });
      case 'rock':     return Object.assign(base, { uses: 4, maxUses: 4, solid: 22, scale: wr(0.85, 1.25), regrow: 240, range: 82 });
      case 'bush':     return Object.assign(base, { uses: 3, maxUses: 3, regrow: 120, range: 72 });
      case 'tuft':     return Object.assign(base, { regrow: 85, range: 64 });
      case 'dry':      return Object.assign(base, { regrow: 85, range: 64 });
      case 'stick':    return Object.assign(base, { regrow: 75, range: 66 });
      case 'mushroom': return Object.assign(base, { regrow: 150, range: 60 });
      case 'flint':    return Object.assign(base, { uses: 2, maxUses: 2, regrow: 270, range: 68 });
      case 'fish':     return Object.assign(base, { uses: 2, maxUses: 2, regrow: 130, range: 100 });
      case 'pond':     return Object.assign(base, { uses: 999, maxUses: 999, range: 82 });
      case 'monolith': return Object.assign(base, { uses: 999, solid: 26, range: 100 });
      case 'clay':     return Object.assign(base, { uses: 3, maxUses: 3, regrow: 240, range: 66 });
      case 'reed':     return Object.assign(base, { uses: 2, maxUses: 2, regrow: 150, range: 68 });
      case 'wheat':    return Object.assign(base, { uses: 2, maxUses: 2, regrow: 200, range: 64 });
      case 'shell':    return Object.assign(base, { uses: 2, maxUses: 2, regrow: 260, range: 58 });
      case 'obsidian': return Object.assign(base, { uses: 2, maxUses: 2, regrow: 420, range: 72 });
      case 'palm':     return Object.assign(base, { uses: 2, maxUses: 2, solid: 14, scale: wr(0.9, 1.2), regrow: 300, range: 84 });
      case 'cactus':   return Object.assign(base, { uses: 3, maxUses: 3, solid: 7, scale: wr(0.85, 1.2), regrow: 260, range: 68 });
      case 'spring':   return Object.assign(base, { uses: 999, maxUses: 999, solid: 0, range: 96 });
      case 'bones':    return Object.assign(base, { uses: 999, maxUses: 999, solid: 26, range: 104 });
      case 'wreck':    return Object.assign(base, { uses: 1, maxUses: 1, solid: 30, range: 104 });
      case 'stones':   return Object.assign(base, { uses: 999, maxUses: 999, solid: 30, range: 110 });
      case 'marks':    return Object.assign(base, { uses: 999, maxUses: 999, solid: 20, range: 96 });
      case 'hpost':    return Object.assign(base, { uses: 999, maxUses: 999, solid: 20, range: 96 });
      case 'camp':     return Object.assign(base, { uses: 999, maxUses: 999, range: 96 });
      case 'grave':    return Object.assign(base, { uses: 999, maxUses: 999, solid: 24, range: 104 });
      default:         return base;
    }
  }

  function sampleSpot(kind, spacing, gapPond, pred, biome, near, opt) {
    opt = opt || {};
    for (let i = 0; i < 900; i++) {
      let x, y;
      if (near) {
        // a place he should come upon sits where his own errands already take
        // him, so it can come into view instead of waiting off the screen
        const a = wr(0, TAU);
        const rr = Math.sqrt(wrng()) * near.r;
        x = clamp(near.x + Math.cos(a) * rr, 60, WORLD_W - 60);
        y = clamp(near.y + Math.sin(a) * rr, 60, WORLD_H - 60);
      } else {
        const a = wr(0, TAU);
        let rr;
        if (kind === 'sand') rr = wr(0.875, 0.985);
        else if (kind === 'water') rr = wr(1.015, 1.055);
        else rr = Math.sqrt(wrng()) * 0.8;
        const r = islandR(a) * rr;
        x = CX + Math.cos(a) * RX * r;
        y = CY + Math.sin(a) * RY * r;
      }
      const t = terrainAt(x, y);
      if (kind === 'water') { if (t !== 'water') continue; }
      else if (t !== kind) continue;
      if (biome && biomeAt(x, y) !== biome) continue;
      if (pred && !pred(x, y)) continue;
      if (kind !== 'water') {
        // a thing he can walk up to has to stand on this island, not out on the
        // far shore and not on the wet line the tide leaves
        if (!insideIsland(x, y)) continue;
        if (gapPond && pondClear(x, y) < gapPond) continue;
        // grass that is only dry today is not dry ground: the pool widens in
        // the wet season, so anything on its shore keeps back from the rim
        if (opt.pondMargin && pondClear(x, y) < opt.pondMargin) continue;
        if (opt.spawnClear && dist2(x, y, G.landing.x, G.landing.y) < opt.spawnClear * opt.spawnClear) continue;
        // and not on top of one of the places he drinks from either
        if (opt.drinkClear && DRINK_SPOTS.some((d) => dist2(x, y, d.x, d.y) < opt.drinkClear * opt.drinkClear)) continue;
        if (dist2(x, y, MONO.x, MONO.y) < 190 * 190) continue;
      }
      let ok = true;
      for (const n of G.nodes) {
        if (spacing > 0 && dist2(x, y, n.x, n.y) < spacing * spacing) { ok = false; break; }
      }
      if (!ok) continue;
      return { x, y };
    }
    return null;
  }

  function addScatter(type, count, kind, spacing, gapPond, pred, biome) {
    for (let i = 0; i < count; i++) {
      const s = sampleSpot(kind, spacing, gapPond, pred, biome);
      if (s) G.nodes.push(makeNode(type, s.x, s.y));
    }
  }

  function placeLandmark(type, biome, kind, spacing, near, opt) {
    const s = sampleSpot(kind, spacing || 240, 0, null, biome, near, opt);
    if (s) G.nodes.push(makeNode(type, s.x, s.y));
    return s;
  }

  // The bad patches are a stride across, wide enough to walk around and small
  // enough to plant in by mistake. The good ones are the reward for looking.
  function addSoilPatch(kind, count, rMin, rMax) {
    for (let i = 0; i < count; i++) {
      for (let t = 0; t < 140; t++) {
        const a = wr(0, TAU);
        const rr = Math.sqrt(wrng()) * 0.78;
        const r = islandR(a) * rr;
        const x = CX + Math.cos(a) * RX * r;
        const y = CY + Math.sin(a) * RY * r;
        if (terrainAt(x, y) !== 'grass' || inPond(x, y)) continue;
        if (Math.hypot(x - POND.x, y - POND.y) < 220) continue;
        if (dist2(x, y, MONO.x, MONO.y) < 250 * 250) continue;
        if (G.soilPatches.some((p) => dist2(p.x, p.y, x, y) < (p.r + 165) * (p.r + 165))) continue;
        G.soilPatches.push({ x, y, r: wr(rMin, rMax), kind, seed: wrng() * 9 });
        break;
      }
    }
  }

  // ---------------------------------------------------------------- the shape of a run
  // The character is new every time. Now the island is not quite the same island
  // twice either: three things are rolled when a run begins and then kept. The
  // stretch of shore he is left on, the place the humming stone stands, and
  // which of the old things are out there. The stone and the finds are placed
  // from those, so the beach he wakes on and the walk to the stone are never in
  // the same place twice.
  const FIND_POOL = ['wreck', 'bones', 'spring', 'stones'];
  // A find is placed by chance, so it is given rules first: away from the water
  // line even when the pool is full, a walk away from where he wakes, and not on
  // top of a drinking place.
  const FIND_RULES = { pondMargin: 1.12, spawnClear: 240, drinkClear: 90 };
  const SHAPE_DEFAULT = {
    land: Math.PI / 2,
    mono: { x: MONO.x, y: MONO.y },
    finds: FIND_POOL.slice(),
    lean: 'boat',
  };

  function rollShape() {
    // any stretch of the shore is as good a place to be left as the next
    const land = mr(0, TAU);
    const beach = landingPoint(land);
    // the stone stands on open ground, a real walk from the water, and never
    // within sight of the beach, so the island still has to be crossed
    let mono = { x: MONO.x, y: MONO.y };
    for (let i = 0; i < 500; i++) {
      const a = mr(0, TAU);
      const rr = Math.sqrt(mr(0.02, 1)) * 0.82;
      const k = islandR(a) * rr;
      const x = CX + Math.cos(a) * RX * k;
      const y = CY + Math.sin(a) * RY * k;
      if (!insideIsland(x, y) || terrainAt(x, y) !== 'grass') continue;
      if (Math.hypot(x - POND.x, y - POND.y) < 520) continue;
      if (Math.hypot(x - beach.x, y - beach.y) < 1100) continue;
      mono = { x, y };
      break;
    }
    // not every old thing is on this island. Two or three of them are out
    // there, and the rest are not: a run can have no ring of stones, or no
    // boat, and never know the difference. The far shore's post belongs to
    // another man and is always there.
    const pool = FIND_POOL.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(mr(0, i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return {
      land, mono, finds: pool.slice(0, mr(0, 1) < 0.5 ? 2 : 3),
      ruin: { kind: lastLife() || RUIN_KINDS[Math.floor(mr(0, RUIN_KINDS.length))] },
      // what this island gives him a mind for. It is rolled with the shore, the
      // stone and the old things, and saved with them, so a reloaded run wants
      // what it wanted before.
      lean: LIVES[Math.floor(mr(0, LIVES.length))],
    };
  }

  function shapeFinds(type) {
    return !!(G.shape && G.shape.finds.indexOf(type) >= 0);
  }

  // One small ruin from a man who was here before: the frame of a broken boat,
  // a patch of old beds gone to grass, a fallen roof and a cold ring, a leaning
  // cairn, or an old worn line through the grass. Which one it is follows the
  // life the last man lived; a first pluck rolls it. Nobody says what it is or
  // who left it. He never sets out for it, it is not on the map, and it never
  // stops him. It is simply on the island.
  // the five lives the ending names and the five ruins they leave behind
  const LIVES = ['boat', 'garden', 'home', 'place', 'walk'];
  const RUIN_KINDS = LIVES;
  const LEGACY_RUIN = { leanto: 'home', trail: 'walk', cross: 'place', ring: 'home' };

  // The last life's word is kept beside the sound choice, outside the run save.
  // It is only one word, and nothing in the journal or a card ever says it.
  const LAST_LIFE_KEY = 'fp-last-life';

  function lastLife() {
    try {
      const w = localStorage.getItem(LAST_LIFE_KEY);
      return RUIN_KINDS.indexOf(w) >= 0 ? w : null;
    } catch (e) { return null; }
  }

  function keepLastLife(life) {
    if (RUIN_KINDS.indexOf(life) < 0) return;
    try { localStorage.setItem(LAST_LIFE_KEY, life); } catch (e) {}
  }

  function placeRuin() {
    if (!G.shape) return;
    const old = G.shape.ruin;
    const oldKind = old && (RUIN_KINDS.indexOf(old.kind) >= 0 ? old.kind : LEGACY_RUIN[old.kind]);
    if (old && typeof old.x === 'number' && typeof old.y === 'number' && oldKind) {
      // an older save keeps its ruin where it was left; only its kind is brought up to date
      if (old.kind !== oldKind) old.kind = oldKind;
      return;
    }
    const kind = oldKind || lastLife() || RUIN_KINDS[Math.floor(Math.random() * RUIN_KINDS.length)];
    const opt = { pondMargin: 1.12, spawnClear: 260, drinkClear: 90 };
    let s = sampleSpot('grass', 120, 0, null, null, { x: G.landing.x, y: G.landing.y, r: 1000 }, opt);
    if (!s) s = sampleSpot('grass', 120, 0, null, null, null, opt);
    if (!s) { G.shape.ruin = null; return; }
    G.shape.ruin = {
      kind, x: Math.round(s.x), y: Math.round(s.y),
      seed: Math.round(Math.random() * 1000) / 10,
      ang: Math.round((Math.random() * Math.PI - Math.PI / 2) * 100) / 100,
      len: Math.round(mr(96, 150)),
    };
  }

  // nothing he builds stands on the ruin
  function ruinNear(x, y, pad) {
    const r = G.shape && G.shape.ruin;
    if (!r || typeof r.x !== 'number') return false;
    const reach = pad + ((r.kind === 'walk' || r.kind === 'garden') ? (r.len || 120) * 0.45
      : r.kind === 'boat' ? 58 : 46);
    return dist2(x, y, r.x, r.y) < reach * reach;
  }

  function buildWorld() {
    // the shape of this run: the shore he lands on, where the stone stands and
    // which finds exist. A saved run keeps the one it woke up on.
    if (!G.shape) G.shape = rollShape();
    MONO.x = G.shape.mono.x;
    MONO.y = G.shape.mono.y;
    // where his feet will touch, known now so nothing is put on top of him
    G.landing = findSpawn();

    G.nodes = [];
    G.fires = [];
    G.shelters = [];
    G.deco = [];
    G.patches = [];
    G.particles = [];
    G.soilPatches = [];
    G.puddles = [];
    G.puddleAt = 0;
    G.home = null;
    G.garden = null;

    G.outline = buildOutline(1.0);
    G.outlineGrass = buildOutline(0.855);
    G.pondPath = buildPondPath();
    G.ripples = [1.02, 1.065, 1.12, 1.19, 1.28].map((s) => buildOutline(s));
    buildBiomeMap();

    G.nodes.push(makeNode('monolith', MONO.x, MONO.y));

    // ground first, so everything that grows knows what it is growing in
    addSoilPatch('barren', 16, 110, 195);
    addSoilPatch('rich', 11, 120, 210);

    // the things worth crossing the island for, placed before the ordinary
    // growth so each one has room to stand as a landmark
    // A find has to come into view, or he stops to look at something that is
    // not there. Each one sits where his own errands already carry him: the
    // shore he lands on, and the ground around the pool he drinks from. Nothing
    // he plants or builds is placed near any of them. The monolith is still the
    // one thing he means to reach.
    const beach = G.landing;
    const around = (x, y, r) => ({ x: x, y: y, r: r });
    const drinkSpots = DRINK_SPOTS;
    // the shore he lands on comes first in the list, so the boat is what he
    // comes upon first, on the day he arrives
    if (shapeFinds('wreck')) placeLandmark('wreck', null, 'sand', 700, around(beach.x, beach.y, 1000), FIND_RULES);
    if (shapeFinds('bones')) placeLandmark('bones', null, 'sand', 200, around(beach.x, beach.y, 1500), FIND_RULES);
    // the pool finds sit on the shore he drinks from, a short walk from one of
    // the drinking spots. A narrow phone view holds one of them from where he
    // already stands, so the errand that brings him past them keeps working all
    // run, on any screen.
    const shore = drinkSpots.filter((d) => terrainAt(d.x, d.y) === 'grass');
    if (shore.length > 1) {
      // the two shores he drinks from most: one find each, close enough to be
      // in the frame from the water
      const sp = shore[0], st = shore[3 % shore.length];
      if (shapeFinds('spring')) placeLandmark('spring', null, 'grass', 160, around(sp.x, sp.y, 120), FIND_RULES);
      if (shapeFinds('stones') && !placeLandmark('stones', 'meadow', 'grass', 160, around(st.x, st.y, 160), FIND_RULES)) {
        placeLandmark('stones', null, 'grass', 160, around(st.x, st.y, 160), FIND_RULES);
      }
    } else {
      if (shapeFinds('spring')) placeLandmark('spring', null, 'grass', 230, around(POND.x, POND.y, 300), FIND_RULES);
      if (shapeFinds('stones')) placeLandmark('stones', null, 'grass', 230, around(POND.x, POND.y, 360), FIND_RULES);
    }

    // the meadows: the gentle middle of the island, where he starts
    addScatter('tree', 15, 'grass', 150, 1.5, null, 'meadow');
    addScatter('rock', 9, 'grass', 150, 1.4, null, 'meadow');
    addScatter('bush', 24, 'grass', 120, 1.5, (x, y) => soilAt(x, y) > 0.38, 'meadow');
    addScatter('tuft', 30, 'grass', 60, 1.2, null, 'meadow');
    addScatter('dry', 14, 'grass', 70, 1.35, null, 'meadow');
    addScatter('stick', 20, 'grass', 70, 1.2, null, 'meadow');
    addScatter('mushroom', 8, 'grass', 100, 1.5, (x, y) => soilAt(x, y) > 0.4, 'meadow');
    addScatter('wheat', 20, 'grass', 100, 1.3, (x, y) => soilAt(x, y) > 0.44, 'meadow');

    // the deep woods: wood, mushrooms, and a floor of fallen sticks
    addScatter('tree', 52, 'grass', 118, 1.5, null, 'forest');
    addScatter('rock', 8, 'grass', 150, 1.4, null, 'forest');
    addScatter('bush', 14, 'grass', 120, 1.5, (x, y) => soilAt(x, y) > 0.38, 'forest');
    addScatter('tuft', 24, 'grass', 62, 1.2, null, 'forest');
    addScatter('stick', 30, 'grass', 66, 1.2, null, 'forest');
    addScatter('dry', 8, 'grass', 80, 1.35, null, 'forest');
    addScatter('mushroom', 26, 'grass', 86, 1.5, (x, y) => soilAt(x, y) > 0.4, 'forest');

    // the wet ground: reeds, clay, and more water than the rest of the island
    addScatter('reed', 34, 'grass', 64, 0, null, 'marsh');
    addScatter('clay', 16, 'grass', 78, 0, null, 'marsh');
    addScatter('tree', 12, 'grass', 140, 1.5, null, 'marsh');
    addScatter('bush', 12, 'grass', 120, 1.5, null, 'marsh');
    addScatter('tuft', 26, 'grass', 62, 1.2, null, 'marsh');
    addScatter('mushroom', 14, 'grass', 90, 1.5, null, 'marsh');
    addScatter('wheat', 10, 'grass', 100, 1.3, (x, y) => soilAt(x, y) > 0.44, 'marsh');

    // the dry country: pale grass, flint, and cactus
    addScatter('dry', 34, 'grass', 66, 1.3, null, 'dunes');
    addScatter('cactus', 16, 'grass', 108, 1.3, null, 'dunes');
    addScatter('flint', 18, 'grass', 82, 0, null, 'dunes');
    addScatter('rock', 8, 'grass', 150, 1.4, null, 'dunes');
    addScatter('stick', 8, 'grass', 80, 1.2, null, 'dunes');
    addScatter('tuft', 10, 'grass', 70, 1.2, null, 'dunes');

    // the high ground: stone, flint, and the black glass
    addScatter('rock', 34, 'grass', 108, 1.4, null, 'crags');
    addScatter('flint', 14, 'grass', 84, 0, null, 'crags');
    addScatter('obsidian', 10, 'grass', 120, 0, null, 'crags');
    addScatter('tuft', 12, 'grass', 70, 1.2, null, 'crags');
    addScatter('dry', 8, 'grass', 80, 1.3, null, 'crags');

    // the shore
    addScatter('flint', 10, 'sand', 84, 0);
    addScatter('shell', 16, 'sand', 80, 0);
    addScatter('palm', 10, 'sand', 120, 0);
    addScatter('fish', 14, 'water', 170, 0);

    // pools of its own, out in the wet ground
    for (let i = 0; i < 5; i++) {
      const s = sampleSpot('grass', 60, 0, null, 'marsh');
      if (s) G.nodes.push(makeNode('pond', s.x, s.y));
    }

    addPondRing('clay', 12);
    addPondRing('reed', 16);

    // the far islet: only reachable with something that floats
    G.isletPath = buildIsletPath(1);
    G.isletGrass = buildIsletPath(0.76);
    addIslet('palm', 5, 'grass');
    addIslet('tree', 4, 'grass');
    addIslet('wheat', 5, 'grass');
    addIslet('obsidian', 7, 'sand');
    addIslet('shell', 7, 'sand');
    addIslet('tuft', 7, 'grass');
    const isl = isletSpot('grass');
    if (isl) G.nodes.push(makeNode('pond', isl.x, isl.y));

    // drinking spots around the pool
    drinkSpots.forEach((d) => {
      if (terrainAt(d.x, d.y) === 'water') return;
      // a drinking place is not put down on top of one of the old things
      if (G.nodes.some((n) => FINDS[n.type] && dist2(d.x, d.y, n.x, n.y) < 90 * 90)) return;
      G.nodes.push(makeNode('pond', d.x, d.y));
    });

    // soft ground variation
    for (let i = 0; i < 48; i++) {
      const s = sampleSpot('grass', 0, 0);
      if (s) G.patches.push({ x: s.x, y: s.y, rx: wr(80, 220), ry: wr(56, 140), rot: wr(0, TAU), light: wrng() > 0.45 });
    }

    // small bits of scenery, chosen by what kind of ground they are on
    for (let i = 0; i < 1250; i++) {
      const a = wr(0, TAU);
      const rr = Math.sqrt(wrng()) * 0.985;
      const r = islandR(a) * rr;
      const x = CX + Math.cos(a) * RX * r;
      const y = CY + Math.sin(a) * RY * r;
      if (inPond(x, y)) continue;
      const t = terrainAt(x, y);
      const b = biomeAt(x, y);
      let type;
      if (t === 'water') {
        if (wrng() > 0.55) continue;
        type = 'wave';
      } else if (t === 'sand') {
        type = wrpick(['pebble', 'shell', 'shell', 'star', 'pebble']);
      } else if (b === 'dunes') {
        type = wrpick(['dryblade', 'dryblade', 'pebble', 'star', 'pebble']);
      } else if (b === 'crags') {
        type = wrpick(['pebble', 'pebble', 'pebble', 'dryblade']);
      } else if (b === 'marsh') {
        type = wrpick(['blade', 'blade', 'flower', 'pebble', 'leaf', 'leaf']);
      } else if (b === 'forest') {
        type = wrpick(['blade', 'leaf', 'leaf', 'mushroomcap', 'pebble']);
      } else {
        type = wrpick(['blade', 'blade', 'blade', 'flower', 'pebble', 'leaf']);
      }
      G.deco.push({ type, x, y, rot: wr(0, TAU), scale: wr(0.7, 1.35), tint: wrng(), biome: b });
    }

    // Once in a long run a sail goes by on the horizon. It is out there for a
    // day and a half, and he only sees it if he happens to be on the shore it
    // passes. Nothing he does brings it in, and nothing he does calls it.
    G.sail = null;
    G.sailDone = false;
    G.sailDay = G.day + mr(1.9, 3.0);

    // the one thing he ever takes from another life on the island, and the only
    // mark a friendship makes on the ground
    G.crabShell = null;
    G.crab = {
      x: 0, y: 0, home: { x: 0, y: 0 }, roam: null, lx: 0, ly: 0, still: 0, offer: 0,
      vx: 0, vy: 0, timer: 0, friend: false, walk: 0, facing: 1,
      giftAt: 0, carrying: 0, fetch: null, pick: 0, doze: false,
    };
    // it lives on the beach he lands on, not on the far side of the island. He
    // will never look for it; it is simply there, doing its own small business.
    const landing = G.landing;
    let cs = null;
    for (let i = 0; i < 500; i++) {
      const a = wr(0, TAU), rr = mr(90, 620);
      const x = clamp(landing.x + Math.cos(a) * rr, 40, WORLD_W - 40);
      const y = clamp(landing.y + Math.sin(a) * rr, 40, WORLD_H - 40);
      if (terrainAt(x, y) !== 'sand' || inPond(x, y) || !insideIsland(x, y)) continue;
      cs = { x, y };
      break;
    }
    if (!cs) cs = sampleSpot('sand', 20, 0, null, null, null, { spawnClear: 70 }) || landing;
    G.crab.x = cs.x;
    G.crab.y = cs.y;
    G.crab.home.x = G.crab.x;
    G.crab.home.y = G.crab.y;

    seedWilds();

    // one thing was left on the far shore, and it was left by a man who is not
    // here now. It goes in after the scatter, so nothing grows on top of it.
    placeIsletMarks();
    // and the rest of what that man left. Placed after everything else, so the
    // nodes of a save from before him keep their places in the list.
    placeSailorStory();
    // one ruin from an earlier run, rolled with the shape of this island
    placeRuin();

    // how much land there is to draw, so his map can say how far along it is
    G.landCells = 0;
    for (let y = 0; y < WORLD_H; y += 100) {
      for (let x = 0; x < WORLD_W; x += 100) {
        if (terrainAt(x + 50, y + 50) !== 'water') G.landCells++;
      }
    }
  }

  // two gulls on the shore he lands on, and one each of the shy things, spread
  // over the grounds where they belong. None of them is placed near a plan.
  function seedWilds() {
    G.wilds = [];
    const kinds = ['gull', 'gull', 'gull', 'hare', 'hare', 'lizard', 'lizard', 'frog', 'frog'];
    let gullOnBeach = false;
    for (const kind of kinds) {
      const def = WILDS[kind];
      let s;
      if (kind === 'gull' && !gullOnBeach) {
        // one gull is always on the beach he lands on. The rest are wherever
        // the island put them, and are met, or are not.
        gullOnBeach = true;
        const landing = G.landing;
        for (let i = 0; i < 240 && !s; i++) {
          const a = mr(0, TAU), rr = mr(120, 520);
          const x = clamp(landing.x + Math.cos(a) * rr, 60, WORLD_W - 60);
          const y = clamp(landing.y + Math.sin(a) * rr, 60, WORLD_H - 60);
          if (terrainAt(x, y) !== 'sand' || inPond(x, y) || !insideIsland(x, y)) continue;
          s = { x, y };
        }
      } else if (kind === 'frog') {
        // frogs live at the pool, not somewhere vaguely in the marsh
        for (let i = 0; i < 200 && !s; i++) {
          const a = mr(0, TAU), k = mr(1.06, 1.34);
          const x = POND.x + Math.cos(a) * POND.rx * k;
          const y = POND.y + Math.sin(a) * POND.ry * k;
          if (terrainAt(x, y) !== 'grass') continue;
          if (G.nodes.some((n) => dist2(x, y, n.x, n.y) < 36 * 36)) continue;
          s = { x, y };
        }
      } else {
        s = sampleSpot(def.near, 40, 0.5, null, def.biome);
      }
      if (!s) continue;
      // the gulls have an inland spot as well as their sand, a short walk up
      // from the shore: the sky sends them there before bad weather
      let ix = null, iy = null;
      if (kind === 'gull') {
        const dx = CX - s.x, dy = CY - s.y, dd = Math.hypot(dx, dy) || 1;
        for (let d = 100; d <= 460; d += 30) {
          const x = s.x + (dx / dd) * d, y = s.y + (dy / dd) * d;
          if (terrainAt(x, y) === 'grass' && !inPond(x, y) && insideIsland(x, y)) { ix = x; iy = y; break; }
        }
      }
      G.wilds.push({
        kind, x: s.x, y: s.y, hx: s.x, hy: s.y, vx: 0, vy: 0,
        t: mr(0, 3), face: 1, walk: 0, gone: 0, fled: 0, lift: 0, peck: mr(0.5, 2.5),
        ix, iy, hidden: false, bask: false, call: false, inland: false, track: 0, formDay: 0,
        hopT: mr(0.4, 2), hops: 0, air: 0, airDur: 0,
      });
    }
  }

  function addPondRing(type, count) {
    for (let i = 0; i < count; i++) {
      for (let t = 0; t < 80; t++) {
        const a = wr(0, TAU);
        const k = wr(1.1, 1.45);
        const x = POND.x + Math.cos(a) * POND.rx * k;
        const y = POND.y + Math.sin(a) * POND.ry * k;
        if (terrainAt(x, y) !== 'grass') continue;
        if (G.nodes.some((n) => dist2(n.x, n.y, x, y) < 44 * 44)) continue;
        G.nodes.push(makeNode(type, x, y));
        break;
      }
    }
  }

  function isletSpot(kind) {
    for (let i = 0; i < 200; i++) {
      const a = wr(0, TAU);
      const rr = Math.sqrt(wrng()) * 1.02;
      const x = ISLET.x + Math.cos(a) * ISLET.rx * rr;
      const y = ISLET.y + Math.sin(a) * ISLET.ry * rr;
      if (terrainAt(x, y) !== kind) continue;
      if (G.nodes.some((n) => dist2(n.x, n.y, x, y) < 58 * 58)) continue;
      return { x, y };
    }
    return null;
  }

  function addIslet(type, count, kind) {
    for (let i = 0; i < count; i++) {
      const s = isletSpot(kind);
      if (s) G.nodes.push(makeNode(type, s.x, s.y));
    }
  }

  // The far shore has one landing, on the side that faces home, so a man who
  // crosses twice comes ashore in the same place. He meets the thing the other
  // sailor left because he turns up, and it is in sight from the water.
  function isletLandSpot() {
    const a = Math.atan2((CY - ISLET.y) / ISLET.ry, (CX - ISLET.x) / ISLET.rx);
    return {
      x: ISLET.x + Math.cos(a) * ISLET.rx * 0.92,
      y: ISLET.y + Math.sin(a) * ISLET.ry * 0.92,
    };
  }

  // Placed last, so an old run's node list keeps its order, and nudged to a
  // spot with room to stand. Nobody sets out for it. He walks the far shore on
  // his own business and it is there.
  function placeIsletMarks() {
    const land = isletLandSpot();
    const inward = Math.atan2(land.y - ISLET.y, land.x - ISLET.x) + Math.PI;
    // A short walk in from the water, and near enough to be inside the frame of
    // a phone when he steps off the raft. Any spot that close is in view; the
    // only thing to avoid is growing on top of it.
    let fallback = null;
    for (let i = 0; i < 120; i++) {
      const b = inward + wr(-1.1, 1.1);
      const d = wr(92, 128);
      const x = land.x + Math.cos(b) * d;
      const y = land.y + Math.sin(b) * d;
      if (terrainAt(x, y) !== 'grass') continue;
      if (!fallback) fallback = { x, y };
      if (G.nodes.some((n) => dist2(x, y, n.x, n.y) < 60 * 60)) continue;
      G.nodes.push(makeNode('marks', x, y));
      return true;
    }
    const s = fallback || { x: land.x + Math.cos(inward) * 105, y: land.y + Math.sin(inward) * 105 };
    G.nodes.push(makeNode('marks', s.x, s.y));
    return true;
  }

  // The rest of the other sailor's story lies on the ground, and nothing tells
  // it but the things themselves. A line of cold camps runs from where the shore
  // let him in to the place the sea steps back; a post there counts the days he
  // waited to cross; a post on the far shore counts the days after; and the
  // stones beyond it are where the count stopped. All of it always stands,
  // whatever else this run's island happens to hold.
  // what a thing left on the ground keeps clear of: anything with a body to it,
  // and the few things put down on purpose. Grass, straw, shells and reeds grow
  // beside it and through it.
  function sailorKeeps(n) {
    return n.type === 'bush' || n.type === 'pond' || n.type === 'spring' ||
      n.type === 'wreck' || n.type === 'bones' || n.type === 'stones' || n.type === 'marks' ||
      n.type === 'camp' || n.type === 'hpost' || n.type === 'grave' || n.type === 'obsidian';
  }

  function sailorOK(x, y, spacing, onIslet, minLanding) {
    const t = terrainAt(x, y);
    if (onIslet) {
      if (!onIsletPos(x, y) || t !== 'grass') return false;
    } else {
      if (!insideIsland(x, y)) return false;
      if (t !== 'grass' && t !== 'sand') return false;
      if (pondClear(x, y) < 1.15) return false;
      if (dist2(x, y, MONO.x, MONO.y) < 190 * 190) return false;
      if (minLanding && dist2(x, y, G.landing.x, G.landing.y) < minLanding * minLanding) return false;
      if (DRINK_SPOTS.some((d) => dist2(x, y, d.x, d.y) < 80 * 80)) return false;
    }
    // the island is already thick with grass, straw and shells, and a thing left
    // on the ground only keeps clear of what has a body to it
    if (G.nodes.some((n) => (n.solid > 0 || sailorKeeps(n)) && dist2(x, y, n.x, n.y) < spacing * spacing)) return false;
    return true;
  }

  function sailorSpot(tx, ty, maxR, spacing, onIslet, minLanding) {
    for (let i = 0; i < 600; i++) {
      const a = wr(0, TAU);
      const rr = Math.sqrt(wrng()) * maxR * Math.min(1, 0.3 + i / 90);
      const x = clamp(tx + Math.cos(a) * rr, 40, WORLD_W - 40);
      const y = clamp(ty + Math.sin(a) * rr, 40, WORLD_H - 40);
      if (sailorOK(x, y, spacing, onIslet, minLanding)) return { x, y };
    }
    return null;
  }

  function placeSailorStory() {
    // the post where he began to count, a short way along the shore from the
    // landing, inside the first view a man has of the island
    const L = G.landing;
    let hp = null;
    for (let i = 0; i < 500 && !hp; i++) {
      const a = wr(0, TAU);
      const rr = wr(125, 190);
      const x = L.x + Math.cos(a) * rr;
      const y = L.y + Math.sin(a) * rr;
      if (Math.abs(x - L.x) > 128) continue;
      if (sailorOK(x, y, 100, false, 120)) hp = { x, y };
    }
    if (!hp) hp = sailorSpot(L.x, L.y, 220, 100, false, 120);
    if (hp) G.nodes.push(makeNode('hpost', hp.x, hp.y));

    // a line of camps, from the landing to the crossing. When the landing is
    // close to the crossing already, the line bows inland, so there is a walk
    // in it for a man to leave camps along.
    const a = G.landing, b = SANDBAR.home;
    const lx = b.x - a.x, ly = b.y - a.y;
    const span = Math.hypot(lx, ly) || 1;
    const nx = -ly / span, ny = lx / span;
    const side = ((CX - (a.x + b.x) / 2) * nx + (CY - (a.y + b.y) / 2) * ny) >= 0 ? 1 : -1;
    const bow = clamp(340 - span * 0.35, 70, 330) * side;
    const mx = (a.x + b.x) / 2 + nx * bow, my = (a.y + b.y) / 2 + ny * bow;
    for (let i = 0; i < CAMP_COUNT; i++) {
      const k = 0.16 + i * 0.30;
      const u = 1 - k;
      const tx = u * u * a.x + 2 * u * k * mx + k * k * b.x;
      const ty = u * u * a.y + 2 * u * k * my + k * k * b.y;
      const s = sailorSpot(tx, ty, 130, 110, false, 130) || sailorSpot(tx, ty, 220, 110, false, 130);
      if (!s) continue;
      const n = makeNode('camp', s.x, s.y);
      n.variant = i;
      G.nodes.push(n);
    }

    // the grave on the far shore: on the grass, in the same phone view as the
    // landing, so a man who comes ashore at all comes upon it. The count and
    // where it stopped are two things seen on one screen.
    const land = isletLandSpot();
    let gs = null;
    for (let i = 0; i < 500 && !gs; i++) {
      const x = land.x + wr(20, 122);
      const y = land.y + wr(-270, 80);
      if (!onIsletPos(x, y) || terrainAt(x, y) !== 'grass') continue;
      if (G.nodes.some((n) => (n.solid > 0 || sailorKeeps(n)) && dist2(x, y, n.x, n.y) < 56 * 56)) continue;
      gs = { x, y };
    }
    if (!gs) gs = sailorSpot(ISLET.x, ISLET.y, 110, 56, true, 0);
    if (gs) G.nodes.push(makeNode('grave', gs.x, gs.y));
  }

  function inPond(x, y) {
    const px = (x - POND.x) / POND.rx, py = (y - POND.y) / POND.ry;
    return Math.hypot(px, py) / pondWobble(Math.atan2(py, px)) < 1;
  }

  // ---------------------------------------------------------------- biomes
  // One island, five kinds of ground. The borders wander: a warp field drags the
  // edges of each region about so nothing meets in a straight line. Nothing is
  // labelled. He finds out where he is by what grows there, and what does not.
  const BIOMES = {
    meadow: {
      label: 'the meadows',
      seed: [0, 0.44],
      arrive: ['The meadows.', 'Open grass, the sun on it, and the sea not far behind. It is a good place to be small in.'],
    },
    forest: {
      label: 'the deep woods',
      seed: [-0.4, -0.34],
      arrive: ['The woods.', 'The light thins between the trunks. There is more wood here than he could use in a lifetime, and it smells like rain.'],
      insight: 'forest',
    },
    dunes: {
      label: 'the dry country',
      seed: [0.6, -0.1],
      arrive: ['The dry country.', 'The ground turns pale and loose. Nothing here is wet, and the wind has been at it a long time.'],
      insight: 'dunes',
    },
    marsh: {
      label: 'the wet ground',
      seed: [-0.6, 0.26],
      reach: 0.58,
      arrive: ['The wet ground.', 'The ground gives under his feet and comes up dark. Reeds, standing water, and green things crowded together.'],
      insight: 'marsh',
    },
    crags: {
      label: 'the high ground',
      seed: [0.06, -0.64],
      reach: 0.9,
      arrive: ['The high ground.', 'Bare stone, and the wind coming over it with nothing to stop it. From up here the island is suddenly small.'],
      insight: 'crags',
    },
  };
  const BIOME_ORDER = ['meadow', 'forest', 'dunes', 'marsh', 'crags'];

  // what the ground under him is willing to grow
  const BIOME_SOIL = { meadow: 0.56, forest: 0.64, dunes: 0.18, marsh: 0.62, crags: 0.34 };

  // Each ground has its own air. It is not a forecast and nobody announces it;
  // he only finds out what a place feels like by standing in it.
  const REGION_AIR = {
    meadow: { note: '', thirst: 1, mood: 0 },
    forest: { note: 'still air', thirst: 0.9, mood: 0 },
    dunes: { note: 'dry wind', thirst: 1.35, mood: 0.05, fx: 'dust' },
    marsh: { note: 'sea fog', thirst: 0.85, mood: 0.04, fx: 'fog' },
    crags: { note: 'high wind', thirst: 1.1, mood: 0.03, fx: 'gust' },
    islet: { note: 'sea wind', thirst: 1, mood: 0.02, fx: 'spray' },
  };

  // A season that turns. Six days each: the green, then the dry, then the wet,
  // and round again. Nobody announces it. He works it out from what the ground
  // does, and a long run stops looking the same from one week to the next.
  const SEASON_DAYS = 6;
  const SEASONS = [
    { id: 'green', note: 'the green', p: [0.44, 0.26, 0.21, 0.09], berry: 1, grow: 1, thirst: 1, dry: 1 },
    { id: 'dry',   note: 'the dry',   p: [0.62, 0.24, 0.11, 0.03], berry: 3.2, grow: 1.6, thirst: 1.22, dry: 1.9 },
    { id: 'wet',   note: 'the wet',   p: [0.25, 0.22, 0.36, 0.17], berry: 0.75, grow: 0.85, thirst: 0.9, dry: 0.7 },
  ];

  function seasonNow() {
    const i = Math.floor(Math.max(0, G.day - 1) / SEASON_DAYS) % SEASONS.length;
    return SEASONS[i];
  }

  // The year shows on the ground. The season already follows the day count, so
  // none of this is saved: the drawing asks the day what season it is, and the
  // colour settles into the new season over the first hours of it.
  const SEASON_TURN = 0.45;   // days to settle into a new season
  const SEASON_TONES = {
    // columns: the green, the dry, the wet
    grassA:  [[147, 176, 107], [181, 172, 112], [110, 148, 87]],
    grassB:  [[137, 167, 99],  [170, 161, 104], [101, 139, 81]],
    grassC:  [[120, 148, 90],  [154, 147, 95],  [87, 124, 73]],
    sandA:   [[227, 207, 162], [235, 216, 168], [212, 191, 146]],
    sandB:   [[216, 193, 144], [224, 203, 152], [198, 177, 130]],
    pondA:   [[76, 142, 153],  [92, 143, 148],  [62, 129, 143]],
    pondB:   [[67, 129, 141],  [84, 132, 138],  [55, 119, 135]],
    // leaves and blades: dull and dusty in the dry, deep and full in the wet,
    // new and pale when the green comes back (see FRESH_TONES)
    leafDark:  [[95, 138, 82],  [136, 136, 78], [63, 107, 69]],
    leafMid:   [[103, 146, 90], [146, 139, 86], [74, 122, 76]],
    leafLight: [[120, 164, 104], [162, 151, 94], [90, 136, 84]],
    leafMid2:  [[111, 154, 94], [150, 143, 88], [78, 126, 78]],
    leafGlint: [[214, 234, 170], [236, 222, 168], [186, 220, 176]],
    bushA:     [[93, 131, 81],  [128, 124, 73], [64, 104, 68]],
    bushB:     [[108, 149, 92], [140, 134, 83], [76, 118, 78]],
    bushC:     [[123, 167, 104], [154, 146, 92], [90, 134, 86]],
  };
  const FRESH_TONES = {
    grassA: 1, grassB: 1, grassC: 1,
    leafDark: 1, leafMid: 1, leafLight: 1, leafMid2: 1, leafGlint: 1,
    bushA: 1, bushB: 1, bushC: 1,
  };

  function seasonMix() {
    const f = Math.max(0, (G.day || 1) - 1) + (G.dayFrac || 0);
    const i = Math.floor(f / SEASON_DAYS) % SEASONS.length;
    const p = f / SEASON_DAYS - Math.floor(f / SEASON_DAYS);
    // the run starts in the green: there is no season before day one
    const k = G.day <= 1 ? 1 : smooth((p * SEASON_DAYS) / SEASON_TURN);
    const prev = (i + SEASONS.length - 1) % SEASONS.length;
    const m = { green: 0, dry: 0, wet: 0, fresh: 0 };
    m[SEASONS[i].id] = k;
    m[SEASONS[prev].id] += 1 - k;
    if (SEASONS[i].id === 'green') {
      // new growth is palest at the turn back and settles into the green
      m.fresh = k * (1 - smooth((p * SEASON_DAYS - 0.2) / 1.6));
    }
    return m;
  }

  function seasonTone(name, alpha) {
    const m = seasonMix();
    const t = SEASON_TONES[name];
    let r = t[0][0] * m.green + t[1][0] * m.dry + t[2][0] * m.wet;
    let g = t[0][1] * m.green + t[1][1] * m.dry + t[2][1] * m.wet;
    let b = t[0][2] * m.green + t[1][2] * m.dry + t[2][2] * m.wet;
    if (m.fresh > 0 && FRESH_TONES[name]) {
      const f = m.fresh * 0.5;
      r += (190 - r) * f; g += (218 - g) * f; b += (132 - b) * f;
    }
    r = Math.round(r); g = Math.round(g); b = Math.round(b);
    return alpha == null ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  // when a picked-out node will carry again. In a dry spell a bush waits a long
  // time for its berries, and the soft green things take longer to come back.
  function regrowIn(n) {
    const s = seasonNow();
    let f = 1;
    if (n.type === 'bush') f = s.berry;
    else if (n.type === 'tuft' || n.type === 'dry' || n.type === 'mushroom' || n.type === 'wheat') f = s.grow;
    return (n.regrow || 90) * f;
  }

  // Other lives. He cannot call them, feed them or follow them anywhere. They
  // are here because the island is not only his, and he meets them by turning up.
  const WILDS = {
    gull: {
      near: 'sand', flee: 150, speed: 34, rate: 22,
      title: 'A gull.', mood: 'wonder', label: 'a gull',
      text: 'It stands on the wet sand with its feet in the cold and does not care that he is here, until it does.',
    },
    hare: {
      near: 'grass', biome: 'meadow', flee: 190, speed: 46, rate: 150,
      title: 'A hare.', mood: 'joy', label: 'a hare',
      text: 'It sits very still, which is what it does instead of hiding. Then the still thing is gone, and the grass is moving where it was.',
    },
    lizard: {
      near: 'grass', biome: 'crags', flee: 120, speed: 26, rate: 95,
      title: 'A lizard.', mood: 'wonder', label: 'a lizard',
      text: 'It is the colour of the stone it is on. He would not have seen it at all if it had not blinked.',
    },
    frog: {
      near: 'grass', biome: 'marsh', flee: 100, speed: 24, rate: 70,
      title: 'A frog.', mood: 'joy', label: 'a frog',
      text: 'It sits on a leaf with its hands together, like a small serious person.',
    },
  };

  function hash01(ix, iy) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + 1013904223;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x - ix), fy = smooth(y - iy);
    const a = hash01(ix, iy), b = hash01(ix + 1, iy);
    const c = hash01(ix, iy + 1), d = hash01(ix + 1, iy + 1);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  }

  function biomeAt(x, y) {
    const u = (x - CX) / RX, v = (y - CY) / RY;
    const w = 0.24;
    const uu = u + (vnoise(x * 0.00052 + 13.7, y * 0.00052 - 4.1) - 0.5) * w;
    const vv = v + (vnoise(x * 0.00052 - 27.3, y * 0.00052 + 8.9) - 0.5) * w;
    let best = 'meadow', bd = Infinity;
    for (const id of BIOME_ORDER) {
      const def = BIOMES[id];
      const s = def.seed;
      const dx = uu - s[0], dy = vv - s[1];
      const d = (dx * dx + dy * dy * 1.18) * (def.reach || 1);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }

  // a coarse skin of colour, smoothed up over the grass so the regions meet in
  // soft edges instead of a line
  function buildBiomeMap() {
    const c = document.createElement('canvas');
    const step = G.biomeStep;
    const w = Math.ceil(WORLD_W / step), h = Math.ceil(WORLD_H / step);
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const ink = {
      meadow: [176, 196, 120, 26],
      forest: [40, 68, 45, 168],
      dunes: [219, 194, 136, 168],
      marsh: [50, 92, 84, 150],
      crags: [150, 150, 128, 140],
    };
    for (let j = 0; j < h; j++) {
      const y = (j + 0.5) * step;
      for (let i = 0; i < w; i++) {
        const x = (i + 0.5) * step;
        if (terrainAt(x, y) !== 'grass') continue;
        const col = ink[biomeAt(x, y)] || ink.meadow;
        const n = 0.76 + 0.36 * vnoise(x * 0.0016 + 5.3, y * 0.0016 - 2.7);
        const p = (j * w + i) * 4;
        img.data[p] = col[0];
        img.data[p + 1] = col[1];
        img.data[p + 2] = col[2];
        img.data[p + 3] = clamp(col[3] * n, 0, 255);
      }
    }
    g.putImageData(img, 0, 0);
    G.biomeMap = c;
  }

  // knowing where he is comes from working the ground, not from standing on it
  function learnGround(x, y) {
    const def = BIOMES[biomeAt(x, y)];
    if (def && def.insight) learn(def.insight);
  }

  function trackGround() {
    if (G.onIslet) return;
    const p = G.player;
    // the first time he walks on the bed the pool has left behind in a dry spell
    if (!G.explained['pond-mud'] && poolLevel() < 0.92 && inPond(p.x, p.y) && terrainAt(p.x, p.y) !== 'water') {
      explainOnce('pond-mud', 'The pool has left its bed.', 'The water is back from the rim, and the ground it kept is soft and cracked under his feet. In a dry spell a man can walk where the water was.', 'the mud');
      think(placeWord('pool', 'the pool') + ' is smaller than it was.');
    }
    const b = biomeAt(p.x, p.y);
    if (b === G.ground) return;
    G.ground = b;
    const first = !G.visited[b];
    G.visited[b] = 1;
    if (!first || b === 'meadow') return;
    const def = BIOMES[b];
    if (!def) return;
    explainOnce('ground-' + b, def.arrive[0], def.arrive[1]);
    if (b === 'crags') {
      feel('wonder', 8, 'the high ground');
      sitFor(4.5, 'looking out from the high ground');
      // the opening sit on the shore is not a view he chose; the name waits for a real one
      if (G.time - G.startTime > 15) nameView('high');
    }
    else if (b === 'forest') feel('worry', 5, 'the deep woods');
    else if (b === 'dunes') feel('wonder', 6, 'the dry country');
    else if (b === 'marsh') feel('worry', 4, 'the soft ground');
    saveRunSoon();
  }

  // ---------------------------------------------------------------- soil
  // One island, many grounds: deep and dark in some places, a hand of sand over
  // rock in others, salt at the rim, bog by the pool. Nothing is labelled. He
  // finds out the way anyone does, by planting something and watching it fail.
  const SOIL_DEAD = 0.34;
  const SOIL_GOOD = 0.5;

  function soilAt(x, y) {
    const base = BIOME_SOIL[biomeAt(x, y)];
    let s = (base == null ? 0.52 : base)
      + 0.07 * Math.sin(x * 0.0031 + 1.3) * Math.cos(y * 0.0027 - 0.8)
      + 0.05 * Math.sin((x + y) * 0.0061 + 2.4)
      + 0.04 * Math.cos((x - y) * 0.0093 - 1.1)
      + 0.03 * Math.sin(x * 0.0171 + y * 0.0067) * Math.cos(y * 0.0151 - x * 0.0043);
    const dx = (x - CX) / RX, dy = (y - CY) / RY;
    const rim = Math.hypot(dx, dy) / islandR(Math.atan2(dy, dx));
    if (rim > 0.82) s -= (rim - 0.82) * 1.4;
    const pd = Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry);
    if (pd < 1.6) s -= (1.6 - pd) * 0.16;
    if (dist2(x, y, MONO.x, MONO.y) < 260 * 260) s -= 0.12;
    for (const p of G.soilPatches || []) {
      const d = Math.hypot(x - p.x, y - p.y) / p.r;
      if (d >= 1) continue;
      s = lerp(s, p.kind === 'barren' ? 0.11 : 0.86, smooth(1 - d));
    }
    return clamp(s, 0, 1);
  }

  function soilWord(q) {
    return q >= 0.62 ? 'rich ground' : q >= SOIL_GOOD ? 'workable ground'
      : q >= SOIL_DEAD ? 'thin ground' : 'dead ground';
  }

  // Where his feet first touch the island: on the sand of one stretch of shore.
  // Which stretch is rolled with the rest of the run's shape, so no two runs
  // begin in the same place.
  function landingPoint(a) {
    a = typeof a === 'number' ? a : Math.PI / 2;
    for (let r = 0.99; r > 0.5; r -= 0.01) {
      const k = islandR(a) * r;
      const x = CX + Math.cos(a) * RX * k;
      const y = CY + Math.sin(a) * RY * k;
      if (terrainAt(x, y) !== 'water') return { x, y };
    }
    return { x: CX, y: CY + RY * 0.9 };
  }

  function findSpawn() {
    return landingPoint(G.shape ? G.shape.land : Math.PI / 2);
  }

  // The far shore is not this island, and the sea is not ground. Anything he is
  // meant to walk up to has to stand inside the water line.
  function insideIsland(x, y) {
    const dx = (x - CX) / RX, dy = (y - CY) / RY;
    return Math.hypot(dx, dy) <= islandR(Math.atan2(dy, dx));
  }

  // how far out from the middle of the pool a point is, in pool widths
  function pondClear(x, y) {
    return Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry);
  }

  // ---------------------------------------------------------------- inventory
  function addItem(key, n) {
    n = n || 1;
    G.inv[key] = (G.inv[key] || 0) + n;
    refreshPockets();
    refreshCraft();
  }

  function takeItem(key, n) {
    n = n || 1;
    G.inv[key] = Math.max(0, (G.inv[key] || 0) - n);
    if (key === 'log' || key === 'stick') clampWet();
    refreshPockets();
    refreshCraft();
  }

  // ---------------------------------------------------------------- what he can carry
  // A man's hands are only so big. Three kinds of thing and three kinds of food,
  // and no more, until he makes something with a mouth to put them in.
  const FOOD_KINDS = new Set(['berry', 'mushroom', 'grain', 'veg', 'fig', 'fish', 'cooked', 'dried', 'bread', 'stew']);
  const CARRY_PLAIN = { thing: 3, food: 3 };
  const CARRY_BAG = { thing: 6, food: 6 };

  function carryCaps() { return G.bag ? CARRY_BAG : CARRY_PLAIN; }
  function carryKind(key) { return FOOD_KINDS.has(key) ? 'food' : 'thing'; }
  function carried(kind) {
    const out = [];
    for (const k in G.inv) if ((G.inv[k] || 0) > 0 && carryKind(k) === kind) out.push(k);
    return out;
  }
  function roomFor(key) {
    if ((G.inv[key] || 0) > 0) return true;
    const kind = carryKind(key);
    return carried(kind).length < carryCaps()[kind];
  }

  function carryFull() {
    G.carryFullUntil = G.time + 40;
    note('hands-full', 'His hands are full.',
      'Three kinds of thing, three kinds of food, and that is a man with no pockets. Something has to go down, or something has to be made to carry it.', '', 26);
    think('nowhere to put it.');
    return false;
  }

  // what the thing he is working towards will need, so he does not set down the
  // very stone he is about to haft
  function wantedKinds() {
    const want = new Set();
    const rec = G.ambition || nextAmbition();
    if (!rec) return want;
    for (const s of planStepsFor(rec)) {
      if (s.rec) for (const k in s.rec.cost) want.add(k);
      if (s.item) want.add(s.item);
    }
    return want;
  }

  // His hands are full and he wants something else: he sets down the least of
  // what he is not using. It stays where he leaves it, and he can come back.
  function makeRoom(key) {
    if (roomFor(key)) return true;
    const want = wantedKinds();
    const held = carried(carryKind(key)).filter((k) => k !== key && !want.has(k));
    if (!held.length) return carryFull();
    held.sort((a, b) => (G.inv[a] - G.inv[b]) || (a < b ? -1 : 1));
    const drop = held[0];
    const name = (ITEMS[drop] || {}).name || drop;
    G.inv[drop] = 0;
    if (drop === 'log' || drop === 'stick') clampWet();
    refreshPockets();
    note('put-down', 'He sets something down.',
      'His hands are only so big. The ' + name + ' stays where he leaves it, and he can pick it up again.', '', 55, 'sets down the ' + name);
    return true;
  }

  // A thing he makes has to fit in his hands once what it is made from is used
  // up. If the new kind will not fit, he first sets down the least of what he
  // is not using: a spare of the recipe's own material, or a kind his plan
  // does not call for. If nothing can be spared, the making waits.
  function fitAfterMake(out, cost) {
    if (!out) return true;
    cost = cost || {};
    for (const k in out) {
      if (!(out[k] > 0)) continue;
      for (;;) {
        const after = {};
        for (const q in G.inv) {
          const left = (G.inv[q] || 0) - (cost[q] || 0);
          if (left > 0) after[q] = left;
        }
        if (after[k] > 0) break;
        const kind = carryKind(k);
        const held = Object.keys(after).filter((q) => carryKind(q) === kind);
        if (held.length < carryCaps()[kind]) break;
        const want = wantedKinds();
        const spare = held.filter((q) => !want.has(q) || cost[q] > 0);
        if (!spare.length) return false;
        spare.sort((a, b) => ((cost[b] > 0 ? 1 : 0) - (cost[a] > 0 ? 1 : 0)) ||
          (after[a] - after[b]) || (a < b ? -1 : 1));
        const drop = spare[0];
        G.inv[drop] = cost[drop] > 0 ? cost[drop] : 0;
        const name = (ITEMS[drop] || {}).name || drop;
        refreshPockets();
        refreshCraft();
        note('put-down', 'He sets something down.',
          'His hands are only so big. The ' + name + ' stays where he leaves it, and he can pick it up again.', '', 55, 'sets down the ' + name);
      }
    }
    return true;
  }

  // a small thing that comes with the main one: it fits, or it is left
  function give(key, n) {
    if (!roomFor(key)) return false;
    addItem(key, n || 1);
    gathered(key, n || 1);
    return true;
  }

  function hasCost(cost) {
    return Object.keys(cost).every((k) => (G.inv[k] || 0) >= cost[k]);
  }

  function spend(cost) {
    for (const k in cost) G.inv[k] = Math.max(0, (G.inv[k] || 0) - cost[k]);
  }

  // ---------------------------------------------------------------- what he puts away
  // The chest and the granary are his store. Food he is not carrying for the
  // day goes in the granary; spare wood, stone and goods go in the chest. The
  // pocket rule does not change: what he carries is still three kinds of thing
  // and three kinds of food until a bag. The store goes with the run, and a run
  // saved before there was a store opens with both empty.
  function emptyStore() { return { granary: {}, chest: {} }; }
  function cleanStore(raw) {
    const out = emptyStore();
    if (!raw || typeof raw !== 'object') return out;
    for (const which of ['granary', 'chest']) {
      const src = raw[which];
      if (!src || typeof src !== 'object') continue;
      for (const k in src) {
        const n = Math.floor(Number(src[k]) || 0);
        if (n > 0 && ITEMS[k]) out[which][k] = n;
      }
    }
    return out;
  }
  function storeOf(key) { return FOOD_KINDS.has(key) ? 'granary' : 'chest'; }
  function storeCount(key) {
    if (!G.store) return 0;
    return ((G.store.granary[key] || 0) + (G.store.chest[key] || 0));
  }
  function storeList(which) {
    if (!G.store || !G.store[which]) return [];
    const out = [];
    for (const k of POCKET_ORDER) {
      const n = G.store[which][k] || 0;
      if (n > 0) out.push({ k: k, n: n });
    }
    return out;
  }
  function atHome(r) {
    const rad = r || 420;
    return !!(G.home && dist2(G.player.x, G.player.y, G.home.x, G.home.y) <= rad * rad);
  }

  // what he can count on for a recipe right now: his pockets, and at home the
  // chest and the granary too
  function heldNow(k) {
    return (G.inv[k] || 0) + (atHome() && G.store ? storeCount(k) : 0);
  }
  function canPay(cost) {
    if (hasCost(cost)) return true;
    if (!atHome() || !G.store) return false;
    return Object.keys(cost).every((k) => (G.inv[k] || 0) + storeCount(k) >= cost[k]);
  }

  // what he is carrying past what the day asks for, and not what his plan needs
  // next. Food goes in the granary; wood, stone and goods in the chest.
  function stowSurplus(which) {
    const want = wantedKinds();
    const out = {};
    for (const k in G.inv) {
      const n = G.inv[k] || 0;
      if (n <= 0 || storeOf(k) !== which) continue;
      if (want.has(k)) continue;
      let keep = PLENTY[k];
      if (keep == null) keep = n;
      if (k === 'grain') keep = Math.max(keep, grainLarder());
      if (k === 'seed') keep = Math.max(keep, seedLarder());
      if (n > keep) out[k] = n - keep;
    }
    return out;
  }

  // a quiet hour at home: he walks to the store and sets down what he is not
  // carrying for the day. It is not a plan or a find: only what he does at home.
  function stowReady() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan || G.onIslet) return false;
    if (G.hunger < 40 || G.thirst < 40 || G.cold || G.fear > 0.5) return false;
    if (G.weather.kind === 'storm') return false;
    if (nightAmount(G.dayFrac) > 0.55) return false;
    if (!atHome()) return false;
    return true;
  }

  function stowStore() {
    if (!stowReady()) return false;
    for (const which of ['granary', 'chest']) {
      const b = buildAt(which);
      if (!b) continue;
      const job = stowSurplus(which);
      if (!Object.keys(job).length) continue;
      say(which === 'granary' ? 'putting food in the granary' : 'putting things in the chest');
      goToStructure(b, 'store');
      return true;
    }
    return false;
  }

  function stowAt(b) {
    if (!b || (b.type !== 'granary' && b.type !== 'chest')) return;
    const which = b.type;
    const job = stowSurplus(which);
    const keys = Object.keys(job);
    if (!keys.length) return;
    startAction(1.25, which === 'granary' ? 'putting food in the granary' : 'putting things in the chest', () => {
      if (!G.store) G.store = emptyStore();
      let total = 0;
      for (const k of keys) {
        const n = Math.min(job[k], G.inv[k] || 0);
        if (n <= 0) continue;
        G.inv[k] = (G.inv[k] || 0) - n;
        G.store[which][k] = (G.store[which][k] || 0) + n;
        total += n;
      }
      if (!total) return;
      clampWet();
      refreshPockets();
      refreshCraft();
      refreshJournal();
      saveRunSoon();
      if (which === 'granary') {
        note('granary-store', 'Put away.', 'The food he does not need today goes into the dry dark of the granary. It will wait there, and his hands are lighter for it.', '', 30, 'in the granary');
      } else {
        note('chest-store', 'Put away.', 'The spare wood and stone go into the chest. What he is not carrying today is kept, and the yard is tidier for it.', '', 30, 'in the chest');
      }
    });
  }

  // what he needs for a recipe he takes from the store when he is home. The
  // pocket rule stays: a kind he is not carrying needs room in his hands.
  function takeFromStore(cost) {
    if (!atHome() || !G.store) return 0;
    let total = 0;
    for (const k in cost) {
      let missing = cost[k] - (G.inv[k] || 0);
      if (missing <= 0) continue;
      if (storeCount(k) <= 0) continue;
      if ((G.inv[k] || 0) <= 0 && !roomFor(k) && !makeRoom(k)) continue;
      for (const which of ['granary', 'chest']) {
        if (missing <= 0) break;
        const n = G.store[which][k] || 0;
        if (n <= 0) continue;
        const q = Math.min(n, missing);
        G.store[which][k] = n - q;
        if (G.store[which][k] <= 0) delete G.store[which][k];
        G.inv[k] = (G.inv[k] || 0) + q;
        missing -= q;
        total += q;
      }
    }
    if (total > 0) {
      refreshPockets();
      refreshCraft();
      refreshJournal();
      saveRunSoon();
      note('from-store', 'Out of the store.', 'A recipe wanted more than his pockets held, so he took the rest out of what he had put away. That is what a store is for.', '', 40, 'out of the store');
    }
    return total;
  }

  function useTool(tool) {
    if (!G.tools[tool]) return;
    // Axes, spears, knives and hoes are not used up. They go dull.
    if (MEND_TOOLS.indexOf(tool) >= 0) { dullTool(tool); return; }
    G.tools[tool] -= 1;
    if (G.tools[tool] <= 0) {
      G.tools[tool] = 0;
      feel('sad', 4, 'the tool gave out');
      note('broke-' + tool, 'The ' + tool + ' gives out.', 'It was good while it lasted.', '', 4);
    }
    refreshPockets();
    refreshCraft();
  }

  function toolEdge(tool) {
    const v = G.edge && typeof G.edge[tool] === 'number' ? G.edge[tool] : 1;
    return clamp(v, EDGE_MIN, 1);
  }

  function dullTool(tool, amount) {
    if (!(G.tools[tool] > 0)) return;
    if (!G.edge) G.edge = zeroEdges();
    const before = toolEdge(tool);
    const after = Math.max(EDGE_MIN, before - (typeof amount === 'number' ? amount : (TOOL_EDGE[tool] || 0.1)));
    G.edge[tool] = after;
    if (before >= EDGE_DULL && after < EDGE_DULL) toolDulled(tool);
    refreshPockets();
  }

  // the moment the edge stops being what it was
  function toolDulled(tool) {
    const words = {
      axe: ['The axe is going dull.', 'The edge has softened with work. It still bites into wood, but the trunk will want more strokes for it now. A pale stone would put it right.'],
      spear: ['The spear is blunting.', 'The point has gone into water and sand too many times. A fish is quicker to slip off it now. A pale stone would put it right.'],
      knife: ['The knife is going dull.', 'It still cuts, but it drags where it went clean before. A pale stone would put it right.'],
      hoe: ['The hoe is going dull.', 'The blade turns the soil slower than it did. A pale stone would put it right.'],
    };
    const w = words[tool];
    if (!w) return;
    explainOnce('dull-' + tool, w[0], w[1], 'the ' + tool + ' is dull');
    think('the ' + tool + ' is going dull.');
  }

  // a knife or a hoe at its full edge works at the old pace; a dull one drags
  function toolTime(base, tool) {
    if ((G.tools[tool] || 0) <= 0) return base;
    return base * (0.9 + 1.0 * (1 - toolEdge(tool)));
  }

  // a dull axe needs more strokes for the same wood
  function axeStrokes() {
    const e = toolEdge('axe');
    return e >= EDGE_DULL ? 1 : e >= 0.35 ? 2 : 3;
  }

  function wornTools() {
    return MEND_TOOLS.filter((t) => (G.tools[t] || 0) > 0 && toolEdge(t) < EDGE_HONE);
  }

  // a quiet hour by the fire or under his own roof is when the edge goes back
  // to the pale stone. Nothing is spent but the time.
  function mendReady() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan || G.onIslet) return false;
    if (!wornTools().length) return false;
    if (G.hunger < 40 || G.thirst < 40 || G.cold || G.fear > 0.5) return false;
    if (G.weather.kind === 'storm') return false;
    const p = G.player;
    const fire = nearestLitFire();
    const byFire = !!(fire && dist2(p.x, p.y, fire.x, fire.y) < 210 * 210);
    return byFire || roofOver(p.x, p.y);
  }

  function mendTools() {
    if (!mendReady()) return false;
    const worn = wornTools();
    const what = worn.length === 1 ? 'the ' + worn[0] : 'his tools';
    if (!startAction(1.9, 'honing ' + what, () => {
      if (!G.edge) G.edge = zeroEdges();
      for (const t of MEND_TOOLS) if ((G.tools[t] || 0) > 0) G.edge[t] = 1;
      explainOnce('hone-edge', 'The pale stone.',
        'A pale stone, turned over the edge, and a little time. The axe bites again, the spear point is true, the knife goes clean, the hoe turns the soil like it did the first day. He straightened what was bent, and he made these things with his own hands. It is right to look after them.',
        'a sharp edge');
      say('a sharp edge');
      feel('joy', 5, 'a sharp edge');
      refreshPockets();
      saveRunSoon();
    })) return false;
    return true;
  }

  // A quiet hour is also when he sets right what the wind got at. He does not
  // set out for it: the thing he made is standing wrong, and he goes to it. It
  // is never a recipe, a want, a find or a lesson, and nothing here changes the
  // choice at the door.
  function brokenThings() {
    return G.structures.filter((s) => s.damaged && sameLand(s.x, s.y));
  }

  function mendBrokenReady() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan || G.onIslet) return false;
    if (!hasRoof()) return false;
    if (G.hunger < 45 || G.thirst < 45 || G.cold || G.fear > 0.5) return false;
    if (G.weather.kind === 'storm') return false;
    if (nightAmount(G.dayFrac) > 0.50) return false;
    return brokenThings().length > 0;
  }

  function mendBroken() {
    if (!mendBrokenReady()) return false;
    const p = G.player;
    const list = brokenThings().slice().sort((a, b) =>
      dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y));
    const s = list[0];
    say(s.type === 'hut' || s.type === 'shelter'
      ? 'the roof needs a plank'
      : 'setting right what the wind moved');
    goToStructure(s, 'mend');
    return true;
  }

  function mendStructure(s) {
    if (!s || !s.damaged) return;
    const verb = s.type === 'hut' || s.type === 'shelter' ? 'setting the roof plank back'
      : s.type === 'windbreak' ? 'standing the windbreak up again'
        : s.type === 'cairn' ? 'piling the cairn again'
          : 'setting the bench back on its stones';
    startAction(s.type === 'cairn' ? 2.6 : 2.2, verb, () => {
      if (!s.damaged) return;
      s.damaged = null;
      s.noticed = 1;
      burst(s.x, s.y - 10, s.type === 'bench' ? '#c9a875' : s.type === 'cairn' ? '#9aa09a' : '#a6a99e', 12, 60);
      const line = s.type === 'hut' || s.type === 'shelter' ? 'i set the roof plank back.'
        : s.type === 'windbreak' ? 'i stood the windbreak up again.'
          : s.type === 'cairn' ? 'i piled the cairn again.'
            : 'i set the bench back on its stones.';
      markDay('mend:' + s.type, 6, line);
      note('mend-' + s.type, 'Set right.', 'It was down, and now it stands where he put it. Nothing he made is finished: it is only kept.', '', 60, 'set right');
      think('there. it stands again.');
      feel('joy', 4, 'set right');
      refreshJournal();
      saveRunSoon();
    });
  }

  // ---------------------------------------------------------------- knowledge
  // He does not understand a thing the first time it happens to him. It has to
  // happen, and happen again, before it settles into something he knows, and
  // only so much of it lands in one stretch.
  const LEARN_NEED = {
    berries: 3, stone: 3, cord: 2, tinder: 2, thirst: 2, flint: 2, hands: 2,
    clay: 2, grain: 2, fish: 2, obsidian: 2,
  };
  const LEARN_GAP = 10;

  function learn(id) {
    if (G.asleep) return false;
    if (!id || G.learned.has(id)) return false;
    const ins = INSIGHTS.find((i) => i.id === id);
    if (!ins) return false;
    const need = LEARN_NEED[id] || 1;
    if (need > 1) {
      const seen = (G.witnessed[id] || 0) + 1;
      G.witnessed[id] = seen;
      if (seen < need) return false;
    }
    if (G.time < G.nextLearnAt) {
      // a thing he has earned still lands, a moment later, when something else
      // has finished settling
      if (G.learnQueue.indexOf(id) < 0) G.learnQueue.push(id);
      return false;
    }
    G.nextLearnAt = G.time + LEARN_GAP;
    G.learned.add(id);
    // an understanding settles whatever belief was pointing at it
    if (BELIEFS[id]) {
      const b = beliefOf(id);
      if (b) {
        dropClaim(id, b.claim, id);
        b.claim = id;
        b.sure = 0.92;
      }
    }
    toast('Understanding · ' + ins.title, ins.text, 'insight');
    markDay('insight:' + id, 6, 'i worked something out today about ' + ins.title.toLowerCase() + '.');
    sfx.chime();
    feel('joy', 7, 'understanding');
    burst(G.player.x, G.player.y - 22, '#f2dd9a', 16, 90);
    refreshJournal();
    refreshCraft();
    if (IDEAS[id]) G.idea = { text: IDEAS[id], t: 7 };
    think('oh!');
    return true;
  }

  function toast(title, text, kind, place) {
    if (G.asleep) return;
    // while he sits over a find, everything said keeps clear of it
    place = place || G.findPlace || '';
    // on a short screen there is no room for a card beside the thing and for
    // the cards the HUD already has. Every card uses the one stack there, and
    // the stack keeps only its newest.
    const short = VH < 520;
    if (short) place = '';
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '') + (place ? ' ' + place : '');
    el.innerHTML = '<b>' + esc(title) + '</b>' + (text ? '<span>' + esc(text) + '</span>' : '');
    // a placed card sits on the stage itself: the toast stack is moved by a
    // transform, and a fixed child of it would move with the stack
    (place ? els.stage : els.toasts).appendChild(el);
    if (place) {
      // a second card in the same corner sits under the first, not on it
      let drop = 0;
      for (const o of els.stage.querySelectorAll('.toast.at-left, .toast.at-right, .toast.at-top, .toast.at-bottom')) {
        if (o !== el) drop += o.offsetHeight + 8;
      }
      if (drop) {
        if (place === 'at-bottom') el.style.bottom = (140 + drop) + 'px';
        else el.style.top = ((place === 'at-top' ? 100 : 116) + drop) + 'px';
      }
    } else {
      const keep = short ? 1 : 3;
      while (els.toasts.children.length > keep) els.toasts.removeChild(els.toasts.firstChild);
    }
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 550);
    }, 4600);
  }

  // one sentence, the first time only. After that it is a word over his head.
  function explainOnce(key, title, text, label) {
    // nothing is shown or spent while he sleeps
    if (G.asleep) return false;
    if (!G.explained[key]) {
      G.explained[key] = 1;
      toast(title, text);
      return true;
    }
    if (label) floatWord(label);
    return false;
  }

  // a small line over his head, not a panel. Gains of the same thing in quick
  // succession fold into one, so a bush does not stack three notices.
  function floatGain(label, n) {
    n = n || 1;
    const old = G.labels.find((l) => l.gain && l.label === label && l.t < 1.1);
    if (old) {
      old.n += n;
      old.text = '+' + old.n + ' ' + label;
      old.t = Math.min(old.t, 0.4);
      return;
    }
    if (G.labels.length > 8) G.labels.shift();
    // a second thing picked up at the same moment sits above the first
    const lift = Math.min(3, G.labels.filter((l) => l.t < 0.9).length);
    G.labels.push({ gain: true, label, n, text: '+' + n + ' ' + label, x: G.player.x, y: G.player.y - 46 - lift * 15, t: 0, life: 1.7 });
  }

  // the same thing said small: no count, just what happened
  function floatWord(text) {
    if (G.asleep) return;
    const old = G.labels.find((l) => !l.gain && l.text === text && l.t < 1.1);
    if (old) { old.t = Math.min(old.t, 0.4); return; }
    if (G.labels.length > 8) G.labels.shift();
    const lift = Math.min(3, G.labels.filter((l) => l.t < 0.9).length);
    G.labels.push({ text, x: G.player.x, y: G.player.y - 46 - lift * 15, t: 0, life: 1.7 });
  }

  // the first of a thing gets a sentence. The rest are just things in his hands.
  function gathered(item, n) {
    n = n || 1;
    const g = GATHER[item];
    if (!g) {
      floatGain((ITEMS[item] || {}).name || item, n);
      return;
    }
    if (!G.explained['g-' + item]) {
      G.explained['g-' + item] = 1;
      toast(g.title, g.blurb);
      return;
    }
    floatGain(g.label, n);
  }

  // the short version, used over his head once the panel has been spent
  const NOTE_WORDS = {
    'ate-berry': 'berries', 'ate-mushroom': 'bitter', 'ate-fish': 'raw fish',
    'ate-cooked': 'warm food', 'ate-dried': 'dried fish', 'ate-grain': 'grain',
    'ate-veg': 'greens', 'ate-fig': 'prickly pear', 'ate-stew': 'stew', 'ate-bread': 'bread',
    full: 'full', ripe: 'garden ready', wilt: 'not taking', 'garden-wait': 'still growing',
    'thin-bed': 'thin ground', 'plot-gone': 'bed turned over', 'no-plot': 'nowhere to dig',
    'well-drink': 'water at home', 'rack-fish': 'on the rack', 'rack-empty': 'rack empty',
    'oven-empty': 'oven empty', 'hearth-idle': 'the fire', bed: 'the bed', chest: 'the chest',
    beacon: 'the signal fire', nocraft: 'too wide to walk', 'raft-shy': 'not yet',
    cold: 'the cold', firedout: 'the fire went out', cooked: 'cooked',
    'hands-full': 'hands full', 'put-down': 'set down', 'bag-made': 'a bag',
    missing: 'not enough yet', ashes: 'only ash', 'harvest-toast': 'a harvest',
  };

  const noteTimes = {};
  // A thing is worth a panel once. Every time after that it is a small word over
  // his head; the corner of the screen is not a feed.
  function note(key, title, text, kind, cooldown, label) {
    // what the island has to say in the night is kept and said when he wakes
    if (G.asleep) {
      (G.nightNotes || (G.nightNotes = [])).push([key, title, text, kind, cooldown, label]);
      return false;
    }
    const now = performance.now() / 1000;
    if (!G.explained['n-' + key]) {
      G.explained['n-' + key] = 1;
      noteTimes[key] = now;
      toast(title, text, kind);
      return true;
    }
    if (noteTimes[key] && now - noteTimes[key] < (cooldown || 8)) return false;
    noteTimes[key] = now;
    const words = label || NOTE_WORDS[key] ||
      (key.indexOf('broke-') === 0 ? 'the ' + key.slice(6) + ' broke' : 'again');
    floatWord(words);
    return false;
  }

  function countLearned() { return G.learned.size; }

  function beliefOf(id) {
    const def = BELIEFS[id];
    if (!def) return null;
    if (!G.beliefs[id]) {
      G.beliefs[id] = { claim: def.start, sure: def.claims[def.start].sure, tests: 0, formed: 0, dropped: [] };
    }
    return G.beliefs[id];
  }

  function beliefClaim(id) {
    const b = beliefOf(id);
    return b ? b.claim : null;
  }

  // He changes his mind. The old claim is dropped for a new one, and the new one
  // is only ever as sure as a guess has any right to be.
  function holdBelief(id, claim) {
    const def = BELIEFS[id], b = beliefOf(id);
    if (!def || !b || !def.claims[claim]) return;
    dropClaim(id, b.claim, claim);
    b.claim = claim;
    b.sure = def.claims[claim].sure;
    b.tests = 0;
    b.formed = G.time;
    refreshJournal();
    saveRunSoon();
  }

  // He keeps the claim he let go, and the day he let it go, so the journal can
  // show the change rather than only the thing he thinks now.
  function dropClaim(id, oldClaim, newClaim) {
    const def = BELIEFS[id], b = beliefOf(id);
    if (!def || !b || !def.claims[oldClaim] || oldClaim === newClaim) return;
    if (!Array.isArray(b.dropped)) b.dropped = [];
    const at = b.dropped.findIndex((d) => d && d.claim === oldClaim);
    if (at >= 0) b.dropped.splice(at, 1);
    b.dropped.push({ claim: oldClaim, day: G.day || 1 });
  }

  // the old claims, struck through, under the one he holds now
  function claimHistory(id) {
    const def = BELIEFS[id], b = G.beliefs[id];
    if (!def || !b || !Array.isArray(b.dropped) || !b.dropped.length) return '';
    const rows = [];
    for (const d of b.dropped) {
      const c = d && def.claims[d.claim];
      if (!c) continue;
      rows.push('<span class="dropped"><s>' + esc(c.text) + '</s> <em>let go on day ' + (d.day || 1) + '</em></span>');
    }
    return rows.join('');
  }

  function sureWord(sure) {
    return sure >= 0.8 ? 'He is certain of it.'
      : sure >= 0.55 ? 'He is fairly sure.'
      : sure >= 0.35 ? 'He is not sure, but he will try it.'
      : 'He is starting to doubt it.';
  }

  // the journal shows what he currently thinks, not just what he has settled
  function beliefNote(id) {
    const def = BELIEFS[id];
    if (!def || G.learned.has(id)) return '';
    const b = beliefOf(id);
    const claim = def.claims[b.claim];
    if (!claim) return '';
    return 'He believes: ' + claim.text + ' ' + sureWord(b.sure);
  }

  // ---------------------------------------------------------------- feeling
  function feel(kind, secs, why) {
    if (G.asleep) return;
    const m = MOODS[kind];
    if (!m) return;
    if (G.mood && G.mood.t > 0 && (MOOD_RANK[G.mood.kind] || 0) > (MOOD_RANK[kind] || 0)) return;
    G.mood = { kind, why: why || '', t: secs || 6 };
  }

  function moodWord() {
    if (G.mood) return MOODS[G.mood.kind].label;
    if (G.fear >= 0.7) return 'frightened';
    if (G.fear >= 0.4) return 'uneasy';
    return 'steady';
  }

  function groundsWord() {
    const n = BIOME_ORDER.filter((b) => G.visited[b]).length;
    return n <= 1 ? 'one kind of ground' : n + ' kinds of ground';
  }

  // how fast he is willing to move right now
  function moveFactor() {
    if (G.fear >= 0.72) return 1.8;
    if (G.fear >= 0.44 || (G.mood && G.mood.kind === 'worry')) return 1.26;
    if (G.mood) return MOODS[G.mood.kind].move;
    return 1;
  }

  // something to stop and look at. He sits, the clock runs, the view is the point.
  function sitFor(secs, why) {
    if (G.cold || G.action || G.time < G.sitUntil) return;
    G.sitUntil = G.time + secs;
    G.plan = null;
    G.spirit = clamp(G.spirit + 3, 0, 100);
    say(why || 'sitting, taking it in');
    feel('wonder', secs + 2, why || 'the view');
  }

  // worn ground: where he keeps walking becomes easier walking
  function wearKey(x, y) { return Math.floor(x / WEAR_CELL) + ',' + Math.floor(y / WEAR_CELL); }
  function wearAt(x, y) { return G.wear[wearKey(x, y)] || 0; }
  function addWear(x, y, amt) {
    const k = wearKey(x, y);
    const before = G.wear[k] || 0;
    const w = Math.min(1, before + amt);
    G.wear[k] = w;
    if (before < 0.8 && w >= 0.8 && !G.learned.has('path')) learn('path');
  }
  // Worn ground only grew before this, so after enough days every route was
  // packed and a path said nothing about where he goes now. So the wear sinks
  // back where his feet are not. The ground under him and just around him keeps
  // the tread; anything further off gives a little back each pass. A route he
  // walks most days is trodden again faster than it goes, and a route he left
  // behind greys out over about a week.
  const WEAR_FADE = 0.00035;  // per second of his time: about a tenth a day
  const WEAR_KEEP = 90;       // px around his feet that holds its tread
  function updateWear(dt) {
    G.wearFade += dt;
    if (G.wearFade < 5) return;
    const age = G.wearFade;
    G.wearFade = 0;
    const p = G.player;
    for (const k in G.wear) {
      const parts = k.split(',');
      const cx = (Number(parts[0]) + 0.5) * WEAR_CELL;
      const cy = (Number(parts[1]) + 0.5) * WEAR_CELL;
      if (dist2(cx, cy, p.x, p.y) < WEAR_KEEP * WEAR_KEEP) continue;
      const w = G.wear[k] - WEAR_FADE * age;
      if (w < 0.05) delete G.wear[k];
      else G.wear[k] = w;
    }
  }

  function updateFeelings(dt) {
    if (G.mood) {
      G.mood.t -= dt;
      if (G.mood.t <= 0) G.mood = null;
    }
    const p = G.player;
    const dark = nightAmount(G.dayFrac);
    const home = homeAnchor();
    let f = 0;
    if (dark > 0.45) {
      // the dark itself is only uneasy; it is being far from the fire and off
      // his own ground that turns it into dread
      f += 0.32 * dark;
      if (!nearWarmth()) f += 0.2 * dark;
      if (dist2(p.x, p.y, home.x, home.y) > 760 * 760) f += 0.14;
      if (wearAt(p.x, p.y) < 0.05) f += 0.1;
    }
    if (G.weather.kind === 'storm') f += indoorNow() ? 0.14 : 0.32;
    if (G.onIslet) f += 0.2;
    const mono = G.nodes.find((n) => n.type === 'monolith');
    if (mono && dark > 0.4 && dist2(p.x, p.y, mono.x, mono.y) < 300 * 300) f += 0.26;
    G.fear = lerp(G.fear, Math.min(0.9, f), dt * 0.55);

    // fear takes hold all at once and lets go slowly. Without that he dithers at
    // the edge of the firelight and walks out and back until morning.
    if (!G.spooked && G.fear > 0.56) {
      G.spooked = true;
      G.huddleUntil = 0;
    } else if (G.spooked && (G.fear < 0.34 || (G.huddleUntil && G.time > G.huddleUntil))) {
      G.spooked = false;
      G.huddleUntil = 0;
    }

    if (G.fear > 0.55 && G.time > (G.fearSaid || 0)) {
      G.fearSaid = G.time + 26;
      think(pickOne([
        'not here. not in the dark.',
        'he does not like this part of the island.',
        'the dark has a lot of room in it.',
      ]));
    }

    // something worth the trouble of stopping
    if (mono && dark < 0.4 && !G.monoAwed && dist2(p.x, p.y, mono.x, mono.y) < 250 * 250) {
      G.monoAwed = true;
      sitFor(7, 'looking up at the humming stone');
      think('it has been here longer than the trees.');
    }
    if (G.onIslet && !G.isletAwed) {
      G.isletAwed = true;
      sitFor(6, 'sitting on the far shore');
      think('another shore. it is real.');
    }
    // the fog does not take the path. It takes his sight of it, which is the
    // same thing when the walking was the easy part. He has to own a path first.
    if (!G.explained['fog-path'] && G.learned.has('path') && dark < 0.45 && fogNow()) {
      explainOnce('fog-path', 'The fog takes the path.', 'He was walking a line his feet had worn, and then the grey closed in. There is the next step and no further, and the line is only in his head now.', 'lost the path');
      think('the path was there a moment ago.');
      feel('worry', 6, 'the fog');
    }
  }

  // ---------------------------------------------------------------- crafting
  function recipeRank(r) {
    const i = wantedIds().indexOf(r.id);
    return i < 0 ? 90 : i;
  }

  function refreshCraft() {
    const vis = RECIPES.filter((r) => (!r.gate || G.learned.has(r.gate)) && toolOk(r) && buildOk(r));
    vis.sort((a, b) => recipeRank(a) - recipeRank(b));
    G.visibleRecipes = vis.filter((r) => wantedIds().indexOf(r.id) >= 0 && ambitionValid(r)).slice(0, 7);
    if (!G.visibleRecipes.length) {
      els.craftList.innerHTML = '<p class="empty">Nothing pressing. He is looking around, and the island is not finished with him.</p>';
      return;
    }
    els.craftList.innerHTML = G.visibleRecipes.map((r) => {
      const affordable = canPay(r.cost);
      const cost = Object.keys(r.cost).map((k) => {
        const have = heldNow(k);
        return r.cost[k] + ' ' + ITEMS[k].name + (have < r.cost[k] ? ' (' + have + ')' : '');
      }).join(' · ') || 'just the doing';
      const blocks = [];
      if (r.needsTool && !(G.tools[r.needsTool] || 0)) blocks.push('needs a ' + TOOL_DEF[r.needsTool].name);
      if (r.needsBuild && !hasBuild(r.needsBuild)) blocks.push('needs a ' + BUILDS[r.needsBuild].label);
      const sub = blocks.length ? blocks.join(', ') : cost;
      return '<div class="recipe wish' + (affordable && !blocks.length ? ' ready' : '') + '">' +
        '<span class="rtext"><span class="rname">' + esc(r.name) + '</span>' +
        '<span class="rcost' + (affordable && !blocks.length ? '' : ' missing') + '">' + esc(sub) + '</span></span></div>';
    }).join('');
  }

  function hasBuild(type) {
    if (type === 'plot') return G.plots.length > 0;
    if (type === 'shelter' && buildAt('hut')) return true;
    return G.structures.some((s) => s.type === type);
  }

  function buildAt(type) {
    return G.structures.find((s) => s.type === type) || null;
  }

  function toolOk(rec) {
    return !rec.needsTool || (G.tools[rec.needsTool] || 0) > 0;
  }

  function buildOk(rec) {
    return !rec.needsBuild || hasBuild(rec.needsBuild);
  }

  const craftVerdict = { t: 0, text: '' };
  function craftNo(what) {
    craftVerdict.t = G.time;
    craftVerdict.text = what;
  }

  function craft(rec) {
    if (!rec || !G.started) return;
    if (G.overlay || G.sleepTimer || G.action) return;
    if (rec.gate && !G.learned.has(rec.gate)) return;
    if (!toolOk(rec)) { craftNo('needs ' + (TOOL_DEF[rec.needsTool] || {}).name); return; }
    if (!buildOk(rec)) { craftNo('needs a ' + (BUILDS[rec.needsBuild] || {}).label); return; }
    // what he needs for a recipe he takes from the store when he is home
    if (!hasCost(rec.cost) && atHome()) takeFromStore(rec.cost);
    if (!hasCost(rec.cost)) {
      note('missing', 'Not enough yet.', 'He needs to gather a little more.', '', 3);
      return;
    }
    // the thing he makes has to fit in his hands once it is done
    if (!fitAfterMake(rec.out, rec.cost)) { carryFull(); return; }
    const p = G.player;
    // the sound of the work itself: a spark for a fire, the axe on wood for a
    // plank, and the hammer for anything raised with it
    if (rec.id === 'fire') sfx.work('flint');
    else if (rec.id === 'plank') sfx.work('axe');
    else if (rec.needsTool === 'hammer') sfx.work('hammer');
    // a dull hoe turns the ground slower
    const workDur = rec.build === 'plot' ? toolTime(1.5, 'hoe') : (rec.build ? 1.5 : 1.05);
    startAction(workDur, rec.build ? 'building' : 'making', () => {
      spend(rec.cost);
      if (rec.build) {
        const chosen = G.pendingSite && dist2(p.x, p.y, G.pendingSite.x, G.pendingSite.y) < 120 * 120 ? G.pendingSite : siteFor(rec.build);
        const at = chosen || { x: p.x, y: p.y };
        G.pendingSite = null;
        const plotsBefore = G.plots.length;
        placeBuild(rec.build, at.x, at.y);
        if (rec.build === 'plot' && G.plots.length > plotsBefore) dullTool('hoe');
      } else if (rec.tool) {
        G.tools[rec.tool] = (G.tools[rec.tool] || 0) + TOOL_DEF[rec.tool].dur;
        if (TOOL_EDGE[rec.tool]) { if (!G.edge) G.edge = zeroEdges(); G.edge[rec.tool] = 1; }
        if (rec.id === 'axe' || rec.id === 'spear' || rec.id === 'knife') learn('haft');
        if (rec.id === 'plank') learn('walls');
        if (rec.id === 'bucket') learn('water');
        thinkingTool(rec);
      } else if (rec.bag) {
        G.bag = true;
        refreshPockets();
        feel('joy', 6, 'somewhere to put things');
        note('bag-made', 'A bag.',
          'Grass and sticks, knotted into something with a mouth. His hands are the same size. What they can hold is not.', '', 40, 'a bag');
      } else if (rec.out) {
        for (const k in rec.out) addItem(k, rec.out[k]);
        if (rec.id === 'sharp') learn('knap');
        if (rec.id === 'plank') { learn('walls'); dullTool('axe', 0.04); }
      }
      refreshPockets();
      refreshCraft();
    });
  }

  function thinkingTool(rec) {
    const words = {
      axe: ['An axe.', 'Stone, stick, and cord. Wood is in trouble.'],
      spear: ['A spear.', 'Stone on a stick. The shallows are in trouble.'],
      knife: ['A knife.', 'Small, sharp, and immediately useful for a hundred things.'],
      hammer: ['A hammer.', 'Something to hit things with, on purpose.'],
      hoe: ['A hoe.', 'For making the ground agree with him.'],
      pick: ['A pick.', 'Boulders have a weakness after all.'],
      rod: ['A rod.', 'The fish no longer need to be crept up on.'],
      torch: ['A torch.', 'A little piece of fire he can carry.'],
      bucket: ['A pot.', 'It holds water, and water is heavy everywhere else.'],
    };
    const w = words[rec.id];
    if (w) explainOnce('tool-' + rec.id, w[0], w[1], w[0].replace(/\.$/, '').toLowerCase());
  }

  // ---------------------------------------------------------------- the homestead
  function nearWater(x, y, r) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      if (terrainAt(x + Math.cos(a) * r, y + Math.sin(a) * r) === 'water') return true;
    }
    return false;
  }

  function findLandNear(x, y) {
    for (let r = 0; r < 600; r += 18) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + r * 0.01;
        const nx = clamp(x + Math.cos(a) * r, 60, WORLD_W - 60);
        const ny = clamp(y + Math.sin(a) * r, 60, WORLD_H - 60);
        if (terrainAt(nx, ny) !== 'water') return { x: nx, y: ny };
      }
    }
    return { x: x, y: y };
  }

  // ---------------------------------------------------------------- the yard
  // He used to build whatever he had just finished wherever he happened to be
  // standing, which is how a man ends up with a garden in four places and a
  // house somewhere else. A fire is a place. After that, everything goes round
  // it: the hut, the beds, the well, the garden, the oven, the drying rack.
  const YARD = {
    fire:     [0, 44],
    shelter:  [-64, -34],
    hut:      [0, -58],
    bed:      [78, 26],
    table:    [-78, 30],
    chest:    [62, -6],
    lamp:     [-58, 14],
    hearth:   [-124, 72],
    well:     [138, 84],
    rack:     [10, 142],
    granary:  [-168, -26],
    oven:     [168, -30],
  };

  // The anchor of a building is the middle of its foot, not its middle, so a
  // hut whose anchor is dry can still stand half out over the pool. Each thing
  // needs land under its whole base, not under one point.
  const FOOT = {
    shelter: 40, hut: 58, granary: 32, oven: 32, well: 30, rack: 26,
    table: 36, chest: 24, bed: 28, hearth: 22, lamp: 10, plot: 26,
  };

  function footOnLand(x, y, r) {
    // the pool's full rim, not the water of today: a bank that is dry in a dry
    // spell is still the pool's, and a hut does not go there
    if (terrainAt(x, y) === 'water' || inPond(x, y)) return false;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      if (terrainAt(nx, ny) === 'water' || inPond(nx, ny)) return false;
    }
    return true;
  }

  // dry ground is not enough. A spot that is half in the pool is no good, and
  // neither is a spot on top of the granary, a tree or a garden bed: the yard
  // has spacing, and a move has to keep it.
  function footSpotOK(x, y, foot, spacing, ignore) {
    if (!footOnLand(x, y, foot)) return false;
    if (dist2(x, y, MONO.x, MONO.y) < 100 * 100) return false;
    if (G.structures.some((s) => s !== ignore && s.type !== 'fire' && dist2(s.x, s.y, x, y) < spacing * spacing)) return false;
    if (G.plots.some((q) => dist2(q.x, q.y, x, y) < 46 * 46)) return false;
    if (G.nodes.some((n) => n.solid && dist2(n.x, n.y, x, y) < 56 * 56)) return false;
    if (ruinNear(x, y, 40)) return false;
    return true;
  }

  // Move a thing off the water without pulling the yard apart. It looks in
  // rings around where it stood: the first ring with a clear spot wins, and in
  // that ring it takes the spot nearest the fire. It never carries a house far
  // from the fire to find dry ground.
  function findFootNear(x, y, foot, type, ignore) {
    const home = homeAnchor();
    const spacing = type === 'hut' || type === 'shelter' ? 66 : 36;
    const away = Math.hypot(x - home.x, y - home.y);
    const leash = Math.min(340, Math.max(170, away + 40));
    for (let r = 20; r < 420; r += 20) {
      let best = null, bd = Infinity;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU + r * 0.05;
        const nx = clamp(x + Math.cos(a) * r, 80, WORLD_W - 80);
        const ny = clamp(y + Math.sin(a) * r, 80, WORLD_H - 80);
        if (dist2(nx, ny, home.x, home.y) > leash * leash) continue;
        if (!footSpotOK(nx, ny, foot, spacing, ignore)) continue;
        const d = dist2(nx, ny, home.x, home.y);
        if (d < bd) { bd = d; best = { x: nx, y: ny }; }
      }
      if (best) return best;
    }
    // nowhere clear near the yard: dry ground at any distance still beats a
    // roof standing in the water
    for (let r = 20; r < 420; r += 20) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + r * 0.05;
        const nx = clamp(x + Math.cos(a) * r, 80, WORLD_W - 80);
        const ny = clamp(y + Math.sin(a) * r, 80, WORLD_H - 80);
        if (footOnLand(nx, ny, foot)) return { x: nx, y: ny };
      }
    }
    return { x, y };
  }

  function homeAnchor() {
    if (G.home) return G.home;
    const roof = buildAt('hut') || buildAt('shelter');
    if (roof) return { x: roof.x, y: roof.y };
    if (G.fires.length) return { x: G.fires[0].x, y: G.fires[0].y };
    return { x: G.player.x, y: G.player.y };
  }

  function yardFree(x, y, spacing, ignore, leafRoom, foot) {
    if (terrainAt(x, y) === 'water' || inPond(x, y)) return false;
    if (foot && !footOnLand(x, y, foot)) return false;
    if (dist2(x, y, MONO.x, MONO.y) < 100 * 100) return false;
    if (G.structures.some((s) => s.type !== 'fire' && s.type !== ignore && dist2(s.x, s.y, x, y) < spacing * spacing)) return false;
    if (G.plots.some((q) => dist2(q.x, q.y, x, y) < 46 * 46)) return false;
    const room = leafRoom || 56;
    if (G.nodes.some((n) => n.solid && dist2(n.x, n.y, x, y) < room * room)) return false;
    if (ruinNear(x, y, 40)) return false;
    return true;
  }

  function yardSpot(type, home, ignore) {
    const off = YARD[type];
    if (!off) return null;
    const spacing = type === 'fire' || type === 'hut' || type === 'shelter' ? 66 : 36;
    const foot = FOOT[type] || 0;
    for (let ring = 0; ring < 9; ring++) {
      const n = ring === 0 ? 1 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / 8) * TAU + ring * 0.41;
        const x = clamp(home.x + off[0] + Math.cos(a) * ring * 20, 80, WORLD_W - 80);
        const y = clamp(home.y + off[1] + Math.sin(a) * ring * 18, 80, WORLD_H - 80);
        if (yardFree(x, y, spacing, ignore, null, foot)) return { x, y };
      }
    }
    return null;
  }

  // a garden is a rectangle of beds, not four separate accidents
  function gardenSlot(origin, i) {
    const col = i % 3, row = Math.floor(i / 3);
    return { x: origin.x + (col - 1) * 64, y: origin.y + (row - 1) * 50 };
  }

  // one bed, one cell of the same row. Nothing is ever planted outside the row.
  function gardenSlotFree(origin, i, ignore) {
    const slot = gardenSlot(origin, i);
    if (terrainAt(slot.x, slot.y) !== 'grass' || inPond(slot.x, slot.y)) return false;
    if (G.structures.some((s) => s.type !== 'plot' && s.type !== 'fire' && dist2(s.x, s.y, slot.x, slot.y) < 34 * 34)) return false;
    if (G.plots.some((q) => q !== ignore && dist2(q.x, q.y, slot.x, slot.y) < 46 * 46)) return false;
    // beds are not laid against a bush or a rock: the ground has to be clear.
    // Every prop counts here, not only the ones he can walk into.
    if (G.nodes.some((n) => dist2(n.x, n.y, slot.x, slot.y) < 72 * 72)) return false;
    if (ruinNear(slot.x, slot.y, 40)) return false;
    return true;
  }

  function freeGardenSlot(origin, ignore) {
    for (let i = 0; i < 30; i++) if (gardenSlotFree(origin, i, ignore)) return gardenSlot(origin, i);
    return null;
  }

  // a row with a tree standing in the middle of it is not a row: the beds have
  // to be able to sit in the first cells, one after another
  function rowFree(origin, n, ignore) {
    for (let i = 0; i < n; i++) if (!gardenSlotFree(origin, i, ignore)) return false;
    return true;
  }

  // the whole row's ground, not just the corner where he puts the first stake
  function rowSoil(origin, n) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const s = gardenSlot(origin, i);
      sum += soilAt(s.x, s.y);
    }
    return sum / n;
  }

  function findGardenOrigin(good) {
    const home = homeAnchor();
    const radii = good ? [190, 225, 265, 310, 360, 415, 470] : [168, 195, 225, 260, 300, 345, 395];
    for (const room of [4, 3, 1]) {
      let best = null, bs = -Infinity;
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * TAU + 0.35;
        for (const r of radii) {
          const x = clamp(home.x + Math.cos(a) * r, 80, WORLD_W - 80);
          const y = clamp(home.y + Math.sin(a) * r, 80, WORLD_H - 80);
          if (terrainAt(x, y) !== 'grass' || inPond(x, y)) continue;
          if (dist2(x, y, POND.x, POND.y) < 205 * 205) continue;
          if (dist2(x, y, MONO.x, MONO.y) < 260 * 260) continue;
          if (!rowFree({ x, y }, room)) continue;
          // before he knows soil he wants flat ground and a short walk, and will
          // still take a patch that looks darker if one is close. After, the
          // ground itself does the choosing.
          const q = rowSoil({ x, y }, room);
          const score = q * (good ? 6 : 1.8) - Math.abs(r - 195) * (good ? 0.008 : 0.02);
          if (score > bs) { bs = score; best = { x, y }; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  function gardenAnchor() {
    const good = G.learned.has('soil');
    if (G.garden && (!good || rowSoil(G.garden, 3) >= SOIL_GOOD) && freeGardenSlot(G.garden)) return G.garden;
    const best = findGardenOrigin(good) || findGardenOrigin(false);
    if (best) G.garden = best;
    return best;
  }

  // ground that has already killed a bed is not offered to him again. Without
  // this he turns the same dead corner over for days, which is not learning,
  // it is only repetition.
  function badBedNear(x, y) {
    for (const b of (G.badBeds || [])) {
      if (dist2(x, y, b.x, b.y) < 130 * 130) return true;
    }
    return false;
  }

  function plotSite(ignore) {
    const good = G.learned.has('soil');
    const origin = gardenAnchor();
    let slot = origin ? freeGardenSlot(origin, ignore) : null;
    if (slot && badBedNear(slot.x, slot.y)) slot = null;
    if (slot && (!good || soilAt(slot.x, slot.y) >= SOIL_GOOD)) return slot;

    // the row is full, or the ground there will not do. He finds a new clearing
    // near the house and starts a row in it.
    const home = homeAnchor();
    let best = null, bq = good ? SOIL_GOOD : -1;
    for (let i = 0; i < 320; i++) {
      const a = mr(0, TAU), rr = mr(140, good ? 470 : 360);
      const x = clamp(home.x + Math.cos(a) * rr, 80, WORLD_W - 80);
      const y = clamp(home.y + Math.sin(a) * rr, 80, WORLD_H - 80);
      if (terrainAt(x, y) !== 'grass' || inPond(x, y)) continue;
      if (dist2(x, y, POND.x, POND.y) < 195 * 195) continue;
      if (!rowFree({ x, y }, 4, ignore)) continue;
      if (badBedNear(x, y)) continue;
      const q = soilAt(x, y);
      if (q > bq) { bq = q; best = { x, y }; }
    }
    if (best) {
      G.garden = best;
      slot = freeGardenSlot(best, ignore);
      if (slot) return slot;
    }
    if (origin) {
      slot = freeGardenSlot(origin, ignore);
      if (slot && !badBedNear(slot.x, slot.y) &&
          (!good || soilAt(slot.x, slot.y) >= SOIL_GOOD)) return slot;
    }

    // His own ground is crowded with trees and his own buildings, and a bed may
    // not go against any of them. If nothing fits near home, he walks further
    // out rather than turning the same failed row over for a week.
    for (let i = 0; i < 900; i++) {
      const x = mr(140, WORLD_W - 140), y = mr(140, WORLD_H - 140);
      if (terrainAt(x, y) !== 'grass' || inPond(x, y)) continue;
      if (dist2(x, y, POND.x, POND.y) < 195 * 195) continue;
      if (!rowFree({ x, y }, 4, ignore)) continue;
      if (badBedNear(x, y)) continue;
      if (soilAt(x, y) < (good ? SOIL_GOOD : 0.12)) continue;
      G.garden = { x, y };
      slot = freeGardenSlot(G.garden, ignore);
      if (slot) return slot;
      break;
    }
    return null;
  }

  // a house belongs on ground, not on the tide line where he happened to land
  function findGrassNear(x, y) {
    for (let r = 30; r < 380; r += 22) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + r * 0.05;
        const nx = clamp(x + Math.cos(a) * r, 80, WORLD_W - 80);
        const ny = clamp(y + Math.sin(a) * r, 80, WORLD_H - 80);
        if (terrainAt(nx, ny) === 'grass' && !inPond(nx, ny)) return { x: nx, y: ny };
      }
    }
    return null;
  }

  function siteFor(type) {
    const p = G.player;
    let home = homeAnchor();
    if ((type === 'shelter' || type === 'hut') && terrainAt(home.x, home.y) !== 'grass') {
      const g = findGrassNear(home.x, home.y);
      if (g) { G.home = g; home = g; }
    }
    if (type === 'raft' || type === 'boat' || type === 'sail') {
      const dock = buildAt('dock');
      if (dock) return { x: dock.x + 10, y: dock.y + 8 };
    }
    if (type === 'dock') {
      let best = null, bd = Infinity;
      for (let i = 0; i < 260; i++) {
        const a = mr(0, TAU), rr = mr(320, 900);
        const x = clamp(home.x + Math.cos(a) * rr, 80, WORLD_W - 80);
        const y = clamp(home.y + Math.sin(a) * rr, 80, WORLD_H - 80);
        if (terrainAt(x, y) !== 'sand') continue;
        if (!nearWater(x, y, 66)) continue;
        if (G.structures.some((s) => dist2(s.x, s.y, x, y) < 100 * 100)) continue;
        const d = dist2(x, y, home.x, home.y);
        if (d < bd) { bd = d; best = { x, y }; }
      }
      return best;
    }
    if (type === 'plot') return plotSite();
    if (type === 'fence') {
      const g = gardenAnchor();
      if (g) return { x: clamp(g.x + 88, 80, WORLD_W - 80), y: g.y };
    }
    if (type === 'beacon') {
      let best = null, bd = -Infinity;
      for (let i = 0; i < 150; i++) {
        const a = mr(0, TAU), rr = mr(240, 640);
        const x = clamp(home.x + Math.cos(a) * rr, 80, WORLD_W - 80);
        const y = clamp(home.y + Math.sin(a) * rr, 80, WORLD_H - 80);
        if (terrainAt(x, y) === 'water' || inPond(x, y)) continue;
        if (G.structures.some((s) => dist2(s.x, s.y, x, y) < 120 * 120)) continue;
        if (G.nodes.some((n) => n.solid && dist2(n.x, n.y, x, y) < 60 * 60)) continue;
        if (ruinNear(x, y, 40)) continue;
        // a signal wants to be seen, which here means inland and up
        const dx = (x - CX) / RX, dy = (y - CY) / RY;
        const high = -Math.hypot(dx, dy);
        if (high > bd) { bd = high; best = { x, y }; }
      }
      if (best) return best;
    }
    if (type === 'fire') {
      // a fire is made where he stands, unless he already has a place
      if (!G.home || dist2(home.x, home.y, p.x, p.y) > 620 * 620) return { x: p.x, y: p.y };
      const spot = yardSpot('fire', home);
      if (spot) return spot;
      return { x: p.x, y: p.y };
    }
    if (YARD[type]) {
      const spot = yardSpot(type, home, type === 'hut' ? 'shelter' : null);
      if (spot) return spot;
    }
    // anything else stands in the yard, never on the far side of the island
    for (let i = 0; i < 160; i++) {
      const a = mr(0, TAU), rr = mr(60, 210);
      const x = clamp(home.x + Math.cos(a) * rr, 80, WORLD_W - 80);
      const y = clamp(home.y + Math.sin(a) * rr, 80, WORLD_H - 80);
      const t = terrainAt(x, y);
      if (t !== 'grass' && t !== 'sand') continue;
      if (!yardFree(x, y, 60, null, null, FOOT[type] || 0)) continue;
      return { x, y };
    }
    return { x: p.x, y: p.y };
  }

  function placeBuild(type, x, y) {
    const meta = BUILDS[type] || {};
    if (type !== 'plot' && (terrainAt(x, y) === 'water' || inPond(x, y))) {
      const land = findLandNear(x, y);
      x = land.x; y = land.y;
    }
    // the base of a wide thing has to be dry, or it is drawn half over the water
    if (FOOT[type] && !footOnLand(x, y, FOOT[type])) {
      const land = findFootNear(x, y, FOOT[type], type);
      x = land.x; y = land.y;
    }
    if (type === 'plot' && (terrainAt(x, y) !== 'grass' || inPond(x, y))) {
      note('no-plot', 'Nowhere to break ground.', 'He turns a circle with the hoe and does not like any of it.', '', 20);
      return;
    }
    if (!G.home && (type === 'fire' || type === 'shelter' || type === 'hut')) G.home = { x, y };
    const s = { type, x, y, seed: Math.random() * 10, born: G.time };

    if (type === 'fire') {
      // he does not build a second fire beside the ashes of the first one.
      // He puts a stick into the one he already has.
      const old = G.fires.find((f) => !f.hearth && !f.beacon);
      if (old) {
        old.fuel = Math.min(old.maxFuel, old.fuel + 170);
        burst(old.x, old.y - 10, '#f2a65a', 12, 70);
        explainOnce('relight', 'The fire comes back.', 'The ashes were still there, and a stick was enough. He did not need a second fire. He needed to keep the one he had.', 'the old fire');
        saveRunSoon();
        return;
      }
      G.fires.push({ x, y: y + 2, fuel: 170, maxFuel: 250, seed: s.seed });
      burst(x, y, '#f2a65a', 16, 100);
      explainOnce('build-fire', 'Fire.', 'He made fire. It is small, and it is his.', 'a fire');
      feel('joy', 7, 'a fire of his own');
      // the first flame feels like a possession. Understanding comes when he
      // finds out what it costs to keep one.
      if (beliefOf('fire').claim !== 'made') learn('fire');
    } else if (type === 'hearth') {
      G.fires.push({ x, y: y + 2, fuel: 300, maxFuel: 360, seed: s.seed, hearth: true });
      burst(x, y, '#f2a65a', 18, 110);
      explainOnce('build-hearth', 'A hearth.', 'Stone around a flame. The fire has a home before he does.', 'a hearth');
    } else if (type === 'beacon') {
      G.fires.push({ x, y: y + 2, fuel: 420, maxFuel: 620, seed: s.seed, beacon: true });
      burst(x, y, '#f7b768', 26, 140);
      explainOnce('build-beacon', 'A signal fire.', 'Dry wood, a high flame, and a great deal of hope about ships.', 'the beacon');
    } else if (type === 'shelter' || type === 'hut') {
      if (type === 'hut') {
        // the lean-to was the first try. The hut is the same idea, done properly.
        G.structures = G.structures.filter((q) => q.type !== 'shelter');
        G.shelters = G.shelters.filter((q) => q.hut);
      }
      G.shelters.push({ x, y, seed: s.seed, hut: type === 'hut' });
      burst(x, y, '#c2a366', 16, 90);
      if (type === 'shelter') explainOnce('build-shelter', 'A roof.', 'Three logs, some cord, and a great deal of optimism.', 'a roof');
      else explainOnce('build-hut', 'A hut.', 'Walls, a roof that holds, and a door he can shut. It is not the aether\u2019s doing. It is his.', 'a hut');
    } else if (type === 'plot') {
      const soil = soilAt(x, y);
      const plot = { x, y, growth: 0, water: 0.55, sown: 'grain', ripe: false, seed: s.seed, soil, failed: false, bad: 0, checked: false };
      G.plots.push(plot);
      s.plot = plot;
      burst(x, y, '#8a6a45', 14, 70);
      explainOnce('build-plot', 'A garden.', 'A rectangle of turned earth. It looks like a promise, or a mistake. Time will say.', 'a bed of soil');
    } else if (type === 'well') {
      s.water = 0.55;
      burst(x, y, '#bfe6e0', 14, 70);
      explainOnce('build-well', 'A well.', 'He dug until the island gave him water where he lives.', 'a well');
      learn('wellwater');
    } else if (type === 'bed') {
      explainOnce('build-bed', 'A bed.', 'Planks, cord, and a heap of dry grass. He lies on it and understands why people invented them.', 'a bed');
      learn('comfort');
    } else if (type === 'lamp') {
      explainOnce('build-lamp', 'A lamp.', 'A little flame in a clay dish. The dark pulls back to a polite distance.', 'a lamp');
      learn('lamp');
    } else if (type === 'dock') {
      const water = findLandNear(x + 20, y + 20);
      explainOnce('build-dock', 'A dock.', 'Planks out over the water. The sea has a doorway now.', 'a dock');
      learn('sea');
    } else if (type === 'raft') {
      explainOnce('build-raft', 'A raft.', 'Logs, rope, and no dignity at all. It floats.', 'a raft');
      learn('boat');
    } else if (type === 'boat') {
      explainOnce('build-boat', 'A boat.', 'It sits in the water like it belongs there. The horizon has stopped being a wall.', 'a boat');
    } else if (type === 'sail') {
      explainOnce('build-sail', 'A sail.', 'A square of woven fibre and rope. The wind takes an interest in him.', 'a sail');
    } else if (type === 'oven') {
      explainOnce('build-oven', 'An oven.', 'Stone and clay with a hot mouth. Grain is about to become something else.', 'an oven');
    } else if (type === 'rack') {
      explainOnce('build-rack', 'A drying rack.', 'Sticks in the wind. Fish will learn to wait on it.', 'a drying rack');
    } else if (type === 'granary') {
      explainOnce('build-granary', 'A granary.', 'A dry little house for food. The harvest has somewhere to go.', 'a granary');
    }

    if (type !== 'plot' && type !== 'fire') G.structures.push(s);
    if (type === 'fire') G.structures.push(s);
    // what he made today, in his own words, for the evening's line
    const dayLine = {
      fire: [8, 'i made a fire. it is small and it is mine.'],
      hearth: [6, 'i built a hearth. the fire has a home.'],
      beacon: [5, 'i built a signal fire on the hill.'],
      shelter: [9, 'i put a roof over my head.'],
      hut: [10, 'i built a hut. walls, and a door i can shut.'],
      plot: [8, 'i turned a bed of soil for a garden.'],
      well: [8, 'i dug a well. water where i live.'],
      bed: [5, 'i made a bed to sleep off the ground.'],
      dock: [7, 'i built a dock out over the water.'],
      raft: [8, 'i made a raft. it floats.'],
      boat: [9, 'i built a boat that sits in the water like it belongs there.'],
      sail: [8, 'i made a sail. the wind takes an interest in me.'],
      oven: [6, 'i built an oven. stone and clay with a hot mouth.'],
    };
    if (dayLine[type]) markDay('build:' + type, dayLine[type][0], dayLine[type][1]);
    else {
      const what = ((BUILDS[type] || {}).label || type).toLowerCase();
      markDay('build:' + type, 4, 'i built ' + (/^[aeiou]/.test(what) ? 'an ' : 'a ') + what + '.');
    }

    // things he notices only once they exist
    if (hasBuild('hut') && hasBuild('bed') && hasBuild('hearth') && !G.learned.has('home')) learn('home');
    G.comfort = comfortScore();
    refreshCraft();
    saveRunSoon();
  }

  // ---------------------------------------------------------------- for the place
  // A roof, a full belly, water and a little spirit: this is the hour a man is
  // not only staying alive. What he does with such an hour is not for himself.
  // A bench at the view he named, a cairn on the high ground, a windbreak on
  // the beach, a marked way back home. Nothing here is a recipe, nothing is in
  // his plans, and none of it counts as unfinished business at the door.
  function giftReady() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.onIslet || G.plan) return false;
    if (!hasBuild('hut') && !hasBuild('shelter')) return false;
    if (G.hunger < 55 || G.thirst < 50 || G.cold) return false;
    if (G.spirit < 55 || G.fear > 0.5) return false;
    if (nightAmount(G.dayFrac) > 0.42) return false;
    // a squall keeps him in. Rain does not: the quiet hour can be wet, and a
    // bench or a windbreak set down in it is for the place all the same.
    if (G.weather.kind === 'storm') return false;
    return true;
  }

  // dry, clear ground for a thing that is for the place: not in the water, not
  // against the humming stone, not on a tree or a boulder, not in the yard's way
  function giftSpot(x, y, foot, spacing, test) {
    for (let r = 0; r <= 130; r += 14) {
      const n = r === 0 ? 1 : 10;
      for (let i = 0; i < n; i++) {
        const a = (i / 10) * TAU + r * 0.07;
        const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
        if (nx < 70 || ny < 70 || nx > WORLD_W - 70 || ny > WORLD_H - 70) continue;
        if (!footOnLand(nx, ny, foot)) continue;
        if (test && !test(nx, ny)) continue;
        if (dist2(nx, ny, MONO.x, MONO.y) < 120 * 120) continue;
        if (G.structures.some((s) => dist2(s.x, s.y, nx, ny) < spacing * spacing)) continue;
        if (G.plots.some((q) => dist2(q.x, q.y, nx, ny) < 48 * 48)) continue;
        if (G.nodes.some((q) => q.solid && dist2(q.x, q.y, nx, ny) < 44 * 44)) continue;
        return { x: nx, y: ny };
      }
    }
    return null;
  }

  // A seed he set in the ground, and what comes of it. It is a buried seed at
  // first, then a small shoot, then a young tree. The ages are game seconds of
  // growing time, so a night and a dry spell count for less than a wet day.
  const SAPLING_SPROUT = 420;
  const SAPLING_TREE = 1300;

  function saplingStage(s) {
    const age = (s && s.age) || 0;
    return age >= SAPLING_TREE ? 'tree' : age >= SAPLING_SPROUT ? 'sprout' : 'seed';
  }

  function finishGift(type, site, title, text, label, extra) {
    const made = { type, x: site.x, y: site.y, seed: Math.random() * 10, born: G.time };
    if (extra) Object.assign(made, extra);
    G.structures.push(made);
    const giftLine = {
      bench: 'i set a bench at ' + (G.names && G.names.view ? G.names.view.n.toLowerCase() : 'the view') + '.',
      cairn: 'i piled a cairn on the high ground.',
      windbreak: 'i set a windbreak on the beach.',
      trailmark: 'i marked the way home with stakes.',
      sapling: 'i set a seed in the ground near home.',
    };
    markDay('gift:' + type, 7, giftLine[type] || 'i left something for the place.');
    burst(site.x, site.y - 6, type === 'bench' ? '#c9a875' : type === 'sapling' ? '#7a6042' : '#a6a99e', 12, 60);
    explainOnce('gift-' + type, title, text, label);
    feel('joy', 6, label);
    refreshCraft();
    saveRunSoon();
  }

  // The moment itself. He is at a place and has nothing pressing; the place is
  // the one that asks. He never sets out for any of this.
  function placeGift() {
    if (!giftReady()) return false;
    const p = G.player;
    const view = G.names && G.names.view;
    const atView = view && dist2(p.x, p.y, view.x, view.y) < 130 * 130;

    // a bench at the view he named. A seat for the place, where he sat.
    if (atView && !hasBuild('bench')) {
      const site = giftSpot(view.x, view.y, 14, 52, (x, y) => terrainAt(x, y) !== 'water' && !inPond(x, y));
      if (site && startAction(2.2, 'setting a bench at ' + view.n.toLowerCase(), () => {
        finishGift('bench', site, 'A bench.',
          'Two stones and a plank from what he had, set down where he sat. The view is not going anywhere, and now neither is the seat. He made it for the place, not for himself. Tomorrow it will still be here.', 'a bench at ' + view.n.toLowerCase());
      })) return true;
    }

    // the way back home, with a stake at every bend. Only when the view is a
    // real walk from home: a short step needs no marks.
    if (atView && hasBuild('bench') && !hasBuild('trailmark')) {
      const h = homeAnchor();
      if (dist2(view.x, view.y, h.x, h.y) > 280 * 280) {
        say('the way home could be plain');
        think('the way back should be marked.');
        G.trailNext = G.time + 0.8;
        G.plan = { kind: 'trail', target: { x: h.x, y: h.y }, arrive: 70, t: 0, bestD: Infinity, stuck: 0 };
        return true;
      }
    }

    // a cairn on the high ground. Stones from the scree, piled steady.
    if (!hasBuild('cairn') && biomeAt(p.x, p.y) === 'crags') {
      const site = giftSpot(p.x, p.y, 12, 56, (x, y) => biomeAt(x, y) === 'crags' && terrainAt(x, y) !== 'water');
      if (site && startAction(2.4, 'piling stones into a cairn', () => {
        finishGift('cairn', site, 'A cairn.',
          'Stones from the scree, one on another, made steady. It marks no trail and carries no message. It is a man saying: I was up here, and I left it a little more than I found it.', 'a cairn');
      })) return true;
    }

    // a windbreak on the beach. Sticks and driftwood set into the sand.
    if (!hasBuild('windbreak') && terrainAt(p.x, p.y) === 'sand') {
      const site = giftSpot(p.x, p.y, 12, 74, (x, y) => terrainAt(x, y) === 'sand');
      if (site && startAction(2.3, 'setting a windbreak on the beach', () => {
        finishGift('windbreak', site, 'A windbreak.',
          'Bent sticks and driftwood set into the sand and leaning the way the wind goes. There is nothing behind it to keep and nothing to keep off. It stands between the wind and the place, because the place is worth standing up for.', 'a windbreak');
      })) return true;
    }

    // a seed set in the bare ground near home, to grow into a tree for the
    // island after him. He keeps the seeds his beds still need; one he can
    // spare goes into the earth a few steps from his door.
    if (!hasBuild('sapling') && (G.inv.seed || 0) > 0 && atHome(300)) {
      const bedsLeft = Math.max(0, 2 - G.plots.length);
      if ((G.inv.seed || 0) > bedsLeft * 2) {
        const h = homeAnchor();
        const site = giftSpot(h.x, h.y, 10, 64, (x, y) =>
          terrainAt(x, y) === 'grass' && !inPond(x, y) && !ruinNear(x, y, 30));
        if (site && startAction(1.9, 'planting a seed by home', () => {
          takeItem('seed', 1);
          finishGift('sapling', site, 'A seed in the ground.',
            'He presses one seed into the bare earth a few steps from his door and covers it over. It is not for his dinner and not for his roof. He took trees from this island, and this is one thing he can give back that goes on living after he is gone.', 'a seed in the ground', { age: 0 });
        })) return true;
      }
    }
    return false;
  }

  // A view he has named is a place he can go back to. With nothing else he
  // means to do and the day in good order, he takes the walk, sits a while and
  // looks out. It is the one way any of these begins: he goes to a place that
  // is his, not to a job.
  function placeViewWalk() {
    if (!giftReady()) return false;
    const view = G.names && G.names.view;
    if (!view) return false;
    if (G.time < (G.viewAt || 0)) return false;
    const p = G.player;
    if (dist2(p.x, p.y, view.x, view.y) < 70 * 70) return false;
    // he sets out only with time to get there and sit before the dark. A walk
    // begun at dusk is a walk with no hour left at the end of it for the bench,
    // and it costs a whole day before he can go again.
    const secs = Math.hypot(view.x - p.x, view.y - p.y) / 90 + 16;
    const arrive = G.dayFrac + secs / DAY;
    if (arrive > 0.705 || nightAmount(arrive) > 0.05) return false;
    G.viewAt = G.time + mr(60, 110);
    say('going back to ' + view.n.toLowerCase());
    G.plan = { kind: 'view', target: { x: view.x, y: view.y }, arrive: 44, t: 0, bestD: Infinity, stuck: 0 };
    return true;
  }

  // a stake with a pale tie at the top, set down every dozen steps of the walk
  // home, on dry ground, clear of the yard and the last one.
  function dropTrailMark() {
    if (G.time < G.trailNext) return;
    const p = G.player, h = G.plan.target;
    if (dist2(p.x, p.y, h.x, h.y) < 95 * 95) return;
    if (G.structures.filter((s) => s.type === 'trailmark').length >= 14) return;
    const site = giftSpot(p.x, p.y, 6, 70, (x, y) => terrainAt(x, y) !== 'water' && !inPond(x, y));
    if (!site) return;
    G.structures.push({ type: 'trailmark', x: site.x, y: site.y, seed: Math.random() * 10, born: G.time });
    G.trailNext = G.time + 1.05;
    saveRunSoon();
  }

  function comfortScore() {
    let c = 0;
    if (hasBuild('shelter') && !hasBuild('hut')) c += 1;
    if (hasBuild('hut')) c += 2;
    if (hasBuild('bed')) c += 2;
    if (hasBuild('table')) c += 1;
    if (hasBuild('hearth')) c += 1;
    if (hasBuild('chest')) c += 1;
    if (hasBuild('lamp')) c += 1;
    if (hasBuild('granary')) c += 1;
    return c;
  }

  function indoorNow() {
    const p = G.player;
    for (const s of G.structures) {
      const meta = BUILDS[s.type];
      if (!meta || !meta.indoor) continue;
      if (dist2(p.x, p.y, s.x, s.y) < meta.r * meta.r) return true;
    }
    return false;
  }

  // is there a roof over this spot? For weather only a lean-to or a hut counts.
  // A hearth keeps the flame out of the rain, but it does not stop the wind. A
  // roof with a plank lifted by the wind does not keep the weather off either;
  // with `any` it still counts as a roof he can stand under.
  function roofOver(x, y, any) {
    for (const s of G.structures) {
      if (s.type !== 'shelter' && s.type !== 'hut') continue;
      if (s.damaged && !any) continue;
      const meta = BUILDS[s.type];
      if (dist2(x, y, s.x, s.y) < meta.r * meta.r) return true;
    }
    return false;
  }

  // a dry night by a lit fire, with a roof over him or a seat beside him. He
  // does not go straight to bed in that case: he stays up a while.
  function nightFireStayOk(fire) {
    if (!fire || fire.fuel <= 0) return false;
    if (G.onIslet) return false;
    if (G.cold || G.spooked) return false;
    if (G.hunger < 50 || G.thirst < 50 || G.spirit < 60) return false;
    const dry = G.weather.kind !== 'rain' && G.weather.kind !== 'storm';
    if (!dry) return false;
    const roof = roofOver(G.player.x, G.player.y);
    const bench = buildAt('bench');
    const seat = !!(bench && dist2(G.player.x, G.player.y, bench.x, bench.y) < 180 * 180);
    if (!roof && !seat) return false;
    // night is not over yet, but it will be soon
    if (G.dayFrac > 0.88) return false;
    return true;
  }

  // A day of rest he chooses. A worn man or a man whose belly has turned, with
  // a roof to stay under, gives himself the day: he goes in, feeds the fire,
  // hones what he carries and watches the rain. He takes nothing up until the
  // next dawn, and the rest ends at once if hunger or thirst grows.
  const REST_SPIRIT = 35;
  const REST_NEED = 40;
  const REST_FIRE_LOW = 90;

  function restingNow() {
    return !!(G.rest && G.rest.day === G.day && !G.rest.ended);
  }

  function hasRoof() {
    return (G.shelters || []).length > 0 ||
      (G.structures || []).some((s) => s.type === 'hut' || s.type === 'shelter');
  }

  // the moment the day is his to give: low spirit or a turned belly, with a
  // roof, in daylight, and no urgent need in the way
  function restWanted() {
    if (!G.started || G.overlay || G.sleepTimer || G.action || G.onIslet) return false;
    if (!hasRoof()) return false;
    if (G.rest && G.rest.day === G.day) return false;
    if (G.cold || G.fear > 0.5) return false;
    if (G.hunger < REST_NEED || G.thirst < REST_NEED) return false;
    if (!(G.spirit < REST_SPIRIT || G.sick > G.time)) return false;
    if (nightAmount(G.dayFrac) > 0.5 || G.dayFrac >= 0.80) return false;
    return true;
  }

  function beginRest() {
    G.rest = { day: G.day, ended: false };
    G.plan = null;
    G.autoPause = 0.8;
    say('giving himself the day');
    G.thoughtCd = 0;
    think('today i give myself the day.');
    markDay('rest', 6, 'i gave myself the day.');
    saveRunSoon();
  }

  // it ends at once if hunger or thirst grows
  function restOver() {
    if (!restingNow()) return false;
    return G.hunger < REST_NEED || G.thirst < REST_NEED;
  }

  function endRest() {
    if (!G.rest) return;
    G.rest.ended = true;
    G.plan = null;
    G.autoPause = 0.2;
    saveRunSoon();
  }

  // the fire of his own roof, not the beacon on the hill
  function restFire() {
    const p = G.player;
    let best = null, bd = 320 * 320;
    for (const f of G.fires) {
      if (f.beacon || !sameLand(f.x, f.y)) continue;
      const d = dist2(f.x, f.y, p.x, p.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  function restMind() {
    const p = G.player;
    // stay in: get under the roof first
    if (!roofOver(p.x, p.y, true)) {
      const shelter = nearestShelter();
      if (shelter) {
        say('back under his roof');
        goToRoof(shelter);
        return;
      }
    }
    // feed the fire when it runs low
    const fire = restFire();
    if (fire && woodAt() > 0 && fire.fuel < REST_FIRE_LOW) {
      say('feeding the fire');
      goToFire(fire, 'feed');
      return;
    }
    // mend what he carries
    if (mendTools()) return;
    // and watch the rain from the dry
    const wet = G.weather.kind === 'rain' || G.weather.kind === 'storm';
    if (wet) {
      say(pickOne(['watching the rain', 'listening to the rain on the roof']));
      G.autoPause = mr(3.5, 6);
      return;
    }
    const lines = fire && fire.fuel > 0
      ? ['resting today', 'watching the fire', 'sitting by the fire', 'doing nothing today']
      : ['resting today', 'sitting under his roof', 'doing nothing today', 'taking the weight off'];
    say(pickOne(lines));
    G.autoPause = mr(3.5, 6);
  }

  function seaCraft() {
    return buildAt('sail') || buildAt('boat') || buildAt('raft') || null;
  }

  function removePlot(pl) {
    G.plots = G.plots.filter((q) => q !== pl);
    G.structures = G.structures.filter((s) => s.plot !== pl);
  }

  // He carries the bed to ground that will hold something. It is the first time
  // he has moved a thing he built because of something he worked out.
  function movePlot(pl) {
    const site = plotSite(pl);
    if (!site) return false;
    const q = soilAt(site.x, site.y);
    // moving a bed to ground that is no better is just walking with extra steps
    if (q <= pl.soil + 0.04) return false;
    pl.x = site.x; pl.y = site.y;
    pl.soil = q;
    pl.growth = 0; pl.water = 0.55; pl.failed = false; pl.bad = 0; pl.checked = false;
    const s = G.structures.find((q) => q.plot === pl);
    if (s) { s.x = pl.x; s.y = pl.y; }
    burst(pl.x, pl.y - 4, '#8a6a45', 14, 70);
    saveRunSoon();
    return true;
  }

  // once he knows, the whole garden moves: one clearing, one row, one place to
  // walk to in the morning. Leaving half of it on dead ground is how a man ends
  // up with a farm in two pieces.
  function packGarden(anchor) {
    let n = 0;
    for (const pl of G.plots) {
      if (pl.ripe) continue;
      let placed = null;
      for (const goodFirst of [true, false]) {
        for (let i = n; i < 30; i++) {
          if (!gardenSlotFree(anchor, i, pl)) continue;
          const slot = gardenSlot(anchor, i);
          const q = soilAt(slot.x, slot.y);
          if (goodFirst && q < SOIL_GOOD) continue;
          placed = slot;
          n = i + 1;
          break;
        }
        if (placed) break;
      }
      if (!placed) continue;
      pl.x = placed.x; pl.y = placed.y;
      pl.soil = soilAt(pl.x, pl.y);
      pl.growth = 0; pl.water = 0.55; pl.failed = false; pl.bad = 0; pl.checked = false;
      const s = G.structures.find((q) => q.plot === pl);
      if (s) { s.x = pl.x; s.y = pl.y; }
    }
    saveRunSoon();
  }

  function interactPlot(pl) {
    if (pl.soil == null) pl.soil = soilAt(pl.x, pl.y);
    const thin = pl.soil < SOIL_GOOD;
    if (pl.failed || (thin && G.learned.has('soil') && !pl.ripe)) {
      const knew = G.learned.has('soil');
      const belief = beliefOf('soil');
      // The first bed that will not grow does not hand him the answer. It hands
      // him a wrong one, and he spends another crop finding out it is wrong.
      if (!knew && pl.failed && belief.claim === 'anywhere') {
        startAction(1.4, 'turning the bed over', () => {
          holdBelief('soil', 'technique');
          pl.failed = false; pl.bad = 0; pl.growth = 0; pl.water = 0.9;
          burst(pl.x, pl.y - 4, '#8a6a45', 12, 60);
          explainOnce('garden-theory', 'A theory.', 'The seed came up, so the seed is fine. It must be him — too shallow, too dry, planted at the wrong hour. He turns this bed over and puts another seed in it, more carefully.', 'a theory');
          think('it must be how he is planting them.');
          saveRunSoon();
        });
        return;
      }
      startAction(1.7, 'turning the bed over', () => {
        if (!knew) {
          belief.tests += 1;
          explainOnce('garden-wrong', 'Wrong twice.', 'Not the seed. Not his hands. The ground itself — pale, shallow, a hand of sand over rock. Some of this island will not grow a thing, however carefully he asks it.', 'wrong again');
          learn('soil');
          const anchor = findGardenOrigin(true) || findGardenOrigin(false);
          if (anchor) {
            G.garden = anchor;
            packGarden(anchor);
            burst(anchor.x, anchor.y - 4, '#8a6a45', 18, 90);
            explainOnce('garden-moves', 'The garden moves.', 'That ground was never going to grow anything. He carries every bed to a clearing that will, and puts them all back in one row.', 'the garden moves');
            return;
          }
        }
        if (thin && movePlot(pl)) {
          if (knew) explainOnce('garden-better', 'A better patch.', 'He looks at the ground before he plants now. This one is darker and deeper, and it sits where the rain collects.', 'better ground');
          else explainOnce('garden-better-2', 'A better patch.', 'That ground would not grow anything. This ground, a short walk off, might.', 'better ground');
          return;
        }
        if (!pl.failed) {
          // thin, but there is nothing better within reason. He leaves it in.
          pl.checked = true;
          note('thin-bed', 'Thin ground.', 'Not a good bed, but the best this corner of the island is offering. He leaves it and hopes.', '', 18);
          saveRunSoon();
          return;
        }
        burst(pl.x, pl.y - 4, '#a8997e', 10, 50);
        G.badBeds = G.badBeds || [];
        G.badBeds.push({ x: pl.x, y: pl.y });
        if (G.badBeds.length > 24) G.badBeds.shift();
        removePlot(pl);
        note('plot-gone', 'That bed is finished.', 'He turns the dead ground back over and counts the seed lost.', '', 14);
        saveRunSoon();
      });
      return;
    }
    if (pl.ripe && !cropWanted()) {
      note('garden-keeps', 'The grain can wait.', 'There is more in his hands than he will eat before the next crop. It stands in the field, gold and patient, and that is a kind of keeping too.', '', 16);
      return;
    }
    if (pl.ripe) {
      if (!makeRoom('grain')) return;
      startAction(1.2, 'harvesting', () => {
        addItem('grain', 3);
        if ((G.inv.seed || 0) < seedLarder()) give('seed', Math.min(2, seedLarder() - (G.inv.seed || 0)));
        pl.ripe = false;
        pl.growth = 0;
        pl.water = Math.max(0.35, pl.water);
        learn('harvest');
        burst(pl.x, pl.y - 6, '#d6b76a', 14, 70);
        note('harvest-toast', 'A harvest.', 'Grain, and seeds for the next one. The garden is not a lucky find. It is a plan.', '', 30, 'a harvest');
      });
      return;
    }
    if ((G.tools.bucket || 0) > 0 && pl.water < 0.72) {
      startAction(0.9, 'watering', () => {
        pl.water = 1;
        burst(pl.x, pl.y - 4, '#bfe6e0', 10, 50);
        if (!G.learned.has('water')) learn('water');
      });
      return;
    }
    note('garden-wait', 'The garden is doing its slow work.', 'Green shoots, and a great deal of waiting.', '', 10);
  }

  function interactWell(w) {
    if (w.water == null) w.water = 0.55;
    const low = w.water < 0.2;
    const dry = w.water < 0.02;
    sfx.work('well');
    startAction(0.8, 'drawing water', () => {
      // a well is a hole with water in it, not a spring. What comes up is what
      // the last rain put down, so after a dry spell the bucket is a small matter.
      G.thirst = clamp(G.thirst + (dry ? 14 : low ? 30 : 46), 0, 100);
      w.water = clamp(w.water - 0.12, 0, 1);
      if ((G.tools.bucket || 0) > 0) useTool('bucket');
      burst(w.x, w.y - 10, '#bfe6e0', 10, 55);
      if (low) {
        note('well-low', 'The well is low.', 'The bucket comes up half full, and then a third. A well is not a spring: it waits for rain like everything else.', '', 40, 'the well is low');
      } else {
        note('well-drink', 'Water, at home.', 'No walk, no pool, no waiting. He drinks and feels absurdly rich.', '', 9);
      }
    });
  }

  function interactRack(r) {
    if (heldNow('fish') > 0) {
      startAction(1.0, 'hanging fish', () => {
        takeFromStore({ fish: 1 });
        takeItem('fish', 1);
        r.drying = (r.drying || 0) + 1;
        if (!r.readyAt) r.readyAt = G.time + 26;
        learn('preserve');
        note('rack-fish', 'On the rack.', 'Smoke and wind will do the rest. Food that waits is a different kind of wealth.', '', 9);
      });
    } else if (r.dried > 0) {
      if (!makeRoom('dried')) return;
      startAction(0.5, 'taking the fish', () => {
        const n = r.dried;
        r.dried = 0;
        addItem('dried', n);
        note('dried', 'Dried fish.', 'It is tough, salty, and will keep. He feels like a person with a pantry.', '', 30, 'dried fish');
      });
    } else {
      note('rack-empty', 'The rack is empty.', 'It wants fish, and a little patience.', '', 8);
    }
  }

  function interactOven(o) {
    if (heldNow('grain') >= 3) {
      if (!fitAfterMake({ bread: 1 }, { grain: 3 })) { carryFull(); return; }
      startAction(1.6, 'baking', () => {
        takeFromStore({ grain: 3 });
        takeItem('grain', 3);
        addItem('bread', 1);
        learn('bread');
        burst(o.x, o.y - 10, '#e3c38c', 12, 60);
        note('bread-made', 'Bread.', 'Grain, crushed and wet and baked. It smells like the idea of staying.', '', 30, 'bread');
      });
    } else {
      note('oven-empty', 'The oven is warm and empty.', 'It would like three grain and a little time.', '', 8);
    }
  }

  function interactHearth(f) {
    if (f.fuel <= 0) {
      if (woodAt() > 0) {
        sfx.work('flint');
        startAction(0.7, 'lighting the hearth', () => {
          burnWood(f, 140);
        });
      }
      return;
    }
    if (heldNow('fish') > 0 && heldNow('veg') > 0) {
      if (!fitAfterMake({ stew: 1 }, { fish: 1, veg: 1 })) { carryFull(); return; }
      startAction(1.8, 'making stew', () => {
        takeFromStore({ fish: 1, veg: 1 });
        takeItem('fish', 1);
        takeItem('veg', 1);
        addItem('stew', 1);
        learn('stew');
        burst(f.x, f.y - 12, '#e6a860', 14, 70);
        note('stew-made', 'Stew.', 'Fish, greens, and time in one pot. He eats standing up, and it is the best thing he has ever made.', '', 30, 'stew');
      });
    } else if ((G.inv.fish || 0) > 0) {
      interactFire(f);
    } else if (woodAt() > 0) {
      feedFire(f);
    } else {
      note('hearth-idle', 'The hearth crackles.', 'He sits close enough to feel it on his face.', '', 10);
    }
  }

  function interactStructure(s) {
    switch (s.type) {
      case 'well': return interactWell(s);
      case 'rack': return interactRack(s);
      case 'oven': return interactOven(s);
      case 'hearth': {
        const f = G.fires.find((q) => Math.abs(q.x - s.x) < 4 && Math.abs(q.y - (s.y + 2)) < 6);
        if (f) return interactHearth(f);
        return;
      }
      case 'plot': if (s.plot) return interactPlot(s.plot); return;
      case 'bed':
        if (G.onIslet) return sleep();
        if (nightAmount(G.dayFrac) > 0.45 || G.spirit < 45) return sleep();
        note('bed', 'The bed.', 'Planks, cord and dry grass. He will sleep well here tonight.', '', 12);
        return;
      case 'chest':
        note('chest', 'The chest.', 'It holds what he cannot carry, which is the whole point of a chest.', '', 12);
        return;
      case 'dock': case 'raft': case 'boat': case 'sail':
        return voyage();
      case 'beacon':
        note('beacon', 'The signal fire.', 'If anyone is out there, they can see this.', '', 12);
        return;
    }
  }

  function voyage() {
    if (G.voyageTimer || G.action || G.overlay) return;
    const craft = seaCraft();
    if (!craft) {
      note('nocraft', 'The water is too wide for walking.', 'He would need something that floats.', '', 8);
      return;
    }
    if (craft.type === 'raft' && !G.onIslet && G.day < 2) {
      note('raft-shy', 'The raft looks small.', 'The far shore looks smaller. Tomorrow, maybe.', '', 10);
      return;
    }
    G.voyageTimer = 1;
    say(G.onIslet ? 'the crossing home' : 'pushing off');
    els.fade.classList.add('on');
    startAction(2.9, 'sailing', () => {
      const toIslet = !G.onIslet;
      G.onIslet = toIslet;
      if (toIslet) {
        let s = isletLandSpot();
        if (terrainAt(s.x, s.y) === 'water') s = isletSpot('sand') || { x: ISLET.x, y: ISLET.y + ISLET.ry * 0.8 };
        G.player.x = s.x;
        G.player.y = s.y;
        G.seenIslet = true;
        learn('voyage');
        explainOnce('shore-new', 'Another shore.', 'Sand, palms, and black glass underfoot. The sea had another side all along.', 'the far shore');
      } else {
        const s = findLandNear(craft.x, craft.y);
        G.player.x = s.x;
        G.player.y = s.y;
        explainOnce('shore-home', 'Home water.', 'The island is exactly where he left it.', 'home water');
      }
      G.cam.x = G.player.x;
      G.cam.y = G.player.y;
      G.plan = null;
      G.voyageTimer = 0;
      els.fade.classList.remove('on');
    });
  }

  function updateStructures(dt) {
    const fill = G.weather.kind === 'rain' ? 0.0018 : G.weather.kind === 'storm' ? 0.0026 : -0.00012;
    for (const s of G.structures) {
      // the seed he set grows in the daylight, slower in the dry and faster in
      // the rain, until it is a young tree and stops there
      if (s.type === 'sapling') {
        if (typeof s.age !== 'number') s.age = 0;
        if (s.age < SAPLING_TREE) {
          const light = 1 - nightAmount(G.dayFrac) * 0.7;
          const wet = G.weather.kind === 'rain' || G.weather.kind === 'storm' ? 1.3
            : seasonNow().dry > 1.4 ? 0.75 : 1;
          s.age += dt * light * wet;
        }
        continue;
      }
      if (s.type === 'well') {
        if (s.water == null) s.water = 0.55;
        const before = s.water;
        s.water = clamp(before + fill * dt, 0, 1);
        // rain is not only weather. It is water, and water goes where holes go
        if (fill > 0 && before < 0.95 && s.water >= 0.95) {
          note('well-full', 'The rain fills the well.', 'Water comes out of the sky and down the hole he dug. It is the same water, and now it is at home.', '', 60, 'the rain fills the well');
        }
        continue;
      }
      if (s.type !== 'rack') continue;
      // nothing dries in the rain: the fish on the rack waits it out
      if (s.drying > 0 && (G.weather.kind === 'rain' || G.weather.kind === 'storm')) {
        s.readyAt = (s.readyAt || G.time) + dt;
        continue;
      }
      if (s.drying > 0 && G.time >= (s.readyAt || 0)) {
        s.drying -= 1;
        s.dried = (s.dried || 0) + 1;
        s.readyAt = s.drying > 0 ? G.time + 26 : 0;
      }
    }
    if (G.voyageTimer > 0) {
      // handled by the action timer
    }
  }

  function updatePlots(dt) {
    const rain = G.weather.kind === 'rain' || G.weather.kind === 'storm';
    const light = 1 - nightAmount(G.dayFrac) * 0.75;
    for (const pl of G.plots) {
      if (pl.soil == null) pl.soil = soilAt(pl.x, pl.y);
      if (pl.ripe) continue;
      if (rain) pl.water = 1;
      else pl.water = Math.max(0, pl.water - dt * 0.0032 * seasonNow().dry);
      if (pl.failed) continue;
      if (pl.soil < SOIL_DEAD) {
        // it comes up, and then it just stops, and goes yellow
        pl.bad = (pl.bad || 0) + dt;
        pl.growth += dt * light * 0.06;
        // a bed he is deliberately retesting comes up wrong faster, because this
        // time he is watching it and not looking away
        const limit = beliefClaim('soil') === 'technique' ? 7.5 : 11;
        if (pl.bad > limit) {
          pl.failed = true;
          feel('sad', 5, 'the bed went yellow');
          note('wilt', 'The garden is not taking.', 'The shoots came up yellow and stopped. Something under this patch of ground is not soil.', '', 26);
          think(beliefClaim('soil') === 'technique'
            ? 'not the seed, then. it is the ground.'
            : 'maybe it is him, not the ground.');
          saveRunSoon();
        }
        continue;
      }
      pl.bad = 0;
      pl.growth += dt * light * (0.35 + pl.water * 1.05) * (0.6 + pl.soil * 0.8);
      if (pl.growth >= 55 && !pl.ripe) {
        pl.ripe = true;
        note('ripe', 'The garden is ready.', 'The grain has gone gold and heavy. He did that.', '', 20);
      }
    }
  }

  // A squall has thunder in it. A pale flash goes out over the water every so
  // often, more often at night, and a low rolling voice follows after a beat
  // from the sea. It hurts nothing and teaches nothing, and nothing here is
  // saved: the sky speaks and is gone.
  const stormSky = { next: 0, at: -99, x: 0.5, seed: 1, dist: 0.5, bolt: 0 };

  function seaSide(x, y) {
    // which way the water lies from him: -1 left, 1 right
    let best = 0, bestD = 1e9;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU;
      for (let d = 140; d <= 1500; d += 140) {
        if (terrainAt(x + Math.cos(a) * d, y + Math.sin(a) * d) === 'water') {
          if (d < bestD) { bestD = d; best = Math.cos(a); }
          break;
        }
      }
    }
    return best >= 0 ? 1 : -1;
  }

  function updateStormSky() {
    if (G.weather.kind !== 'storm' || G.asleep) { stormSky.next = 0; return; }
    if (!stormSky.next) { stormSky.next = G.time + mr(2.5, 6); return; }
    if (G.time < stormSky.next) return;
    // a flash that came due while he slept is not owed to him; it comes again
    // a little after he wakes
    if (G.time > stormSky.next + 3) { stormSky.next = G.time + mr(2.5, 6); return; }
    // more often at night
    const n = nightAmount(G.dayFrac);
    stormSky.next = G.time + mr(lerp(22, 10, n), lerp(42, 19, n));
    stormSky.at = G.time;
    const p = G.player;
    stormSky.x = seaSide(p.x, p.y) > 0 ? mr(0.6, 0.9) : mr(0.1, 0.4);
    stormSky.seed = Math.floor(mr(1, 4000));
    stormSky.dist = Math.random();
    stormSky.bolt = Math.random() < 0.75 ? 1 : 0;
    // the sound comes after the light: a farther flash waits longer
    sfx.thunderAt = G.time + lerp(2.4, 0.5, stormSky.dist);
    sfx.thunderDist = stormSky.dist;
  }

  function updateWeather(dt) {
    const w = G.weather;
    w.t += dt;
    if (w.t >= w.next) {
      w.t = 0;
      w.next = mr(80, 170);
      const roll = Math.random();
      const was = w.kind;
      // the season leans on the sky: a dry spell hardly rains, the wet hardly stops
      const odds = seasonNow().p;
      w.prev = was;
      w.kind = roll < odds[0] ? 'clear'
        : roll < odds[0] + odds[1] ? 'cloud'
        : roll < odds[0] + odds[1] + odds[2] ? 'rain' : 'storm';
      markSky();
      // he remembers the grey. A rain that came sooner than a day after a grey
      // sky still came from that sky, and not out of the ground.
      if (w.kind === 'cloud') w.greyAt = G.time;
      // the first rain puts water down where he is, and it stays there after
      // the sky has forgotten about it
      if (w.kind !== was && (w.kind === 'rain' || w.kind === 'storm')) {
        spawnPuddles(w.kind === 'storm' ? 10 : 7, 900);
        // rain on an open rack: fish he left out to dry are spoiled by it
        for (const s of G.structures) {
          if (s.type !== 'rack' || !(s.dried > 0)) continue;
          s.dried = 0;
          note('rack-rain', 'The rain on the rack.', 'It came off the grey sky onto the fish he had left out to dry. What was nearly kept is only wet again.', '', 120, 'the rain got the fish');
        }
      }
      // the sky is a thing he can learn to read, and get wrong on the way
      if (w.kind !== was && (w.kind === 'rain' || w.kind === 'storm') &&
          !G.learned.has('sky') && !G.asleep) {
        const b = beliefOf('sky');
        // being caught in the first rain is what shakes him. The second lesson
        // only needs him watching, and a man can watch from under his own roof.
        if (b.claim === 'sudden' && !indoorNow()) {
          holdBelief('sky', 'ground');
          explainOnce('sky-ground', 'Where did it come from?', 'It was clear, and then it was not. He decides the island does this on its own, the way the spring comes up warm: it keeps its weather under the ground and lets it go when it is ready. There is no point watching a sky that does nothing until it is too late.', 'it keeps its own');
          think('it is the island. not the sky.');
        } else if (b.claim === 'ground' &&
                   (was === 'cloud' || (w.greyAt && G.time - w.greyAt <= DAY))) {
          // the rain did not come from nowhere. It came after a grey sky, and he
          // was watching the wrong thing all along
          learn('sky');
          feel('wonder', 8, 'the sky');
          think('the cloud came first. it always does.');
        }
      }
      if (w.kind !== was && w.kind === 'storm') {
        explainOnce('squall', 'A squall.', 'The sea goes grey and the wind starts pushing things over. He should be under something.', 'a squall');
        // the squall shows him what wind does to a fire he built in the open. It
        // is not a rule he is told; it is a cold, dark evening all at once. A
        // squall always takes an open flame; a roof is the whole difference.
        for (const f of G.fires) {
          if (f.fuel <= 0 || f.beacon || f.hearth || roofOver(f.x, f.y)) continue;
          f.fuel = 0;
          feel('sad', 7, 'the wind took the fire');
          note('wind-fire', 'The wind takes the fire.', 'It was burning in the open, and the squall came over it sideways. There is a wet ring of ash where it was.', '', 45, 'the wind took the fire');
          think('the wind got to it before he did.');
        }
        // and the island is not the same one when the sky clears
        fellTrees();
        stormDamage();
        if (Math.random() < 0.75) spawnWrack(12);
      }
      if (w.kind !== was && (w.kind === 'rain' || w.kind === 'storm') &&
          biomeAt(G.player.x, G.player.y) === 'crags') {
        explainOnce('crags-rain', 'The rain comes off the high ground.', 'It arrives sideways, all at once, as if the hill had been holding it. Nowhere on this ground is out of the wind.', 'rain off the hill');
      }
    }
    const target = w.kind === 'storm' ? 1 : w.kind === 'rain' ? 0.72 : w.kind === 'cloud' ? 0.5 : 0.32;
    w.wind = lerp(w.wind, target, dt * 0.5);
  }

  // ---------------------------------------------------------------- marks on the ground
  // Rain leaves puddles, and wind leaves grit against the lee side of a roof.
  // Neither is a rule he is told. They are the last few days, written on the
  // ground where a man can see them.
  const WIND_DIR = -0.9;   // the wind comes off the south-east, all year

  function spawnPuddles(n, maxD) {
    const p = G.player;
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < 40; t++) {
        const a = wr(0, TAU), d = wr(70, maxD || 900);
        const x = clamp(p.x + Math.cos(a) * d, 60, WORLD_W - 60);
        const y = clamp(p.y + Math.sin(a) * d, 60, WORLD_H - 60);
        if (terrainAt(x, y) === 'water' || inPond(x, y)) continue;
        if (G.nodes.some((q) => q.solid && dist2(q.x, q.y, x, y) < 44 * 44)) continue;
        if (G.structures.some((q) => dist2(q.x, q.y, x, y) < 74 * 74)) continue;
        if (G.fires.some((q) => dist2(q.x, q.y, x, y) < 80 * 80)) continue;
        if (G.plots.some((q) => dist2(q.x, q.y, x, y) < 60 * 60)) continue;
        if (G.puddles.some((q) => dist2(q.x, q.y, x, y) < 70 * 70)) continue;
        G.puddles.push({ x, y, r: wr(10, 26), wet: 1, seed: wr(0, TAU), sand: terrainAt(x, y) === 'sand' });
        break;
      }
    }
    while (G.puddles.length > 26) G.puddles.shift();
  }

  // A squall does not only go over. It takes a stand of trees down: one trunk and
  // the two beside it. The gap in the wood is new, the trunks lie where they fell,
  // and the wood on them is his without an edge. It happens at most once a day,
  // and not on every squall: the standing wood is the island's, too.
  function fellTrees() {
    if (G.fallDay === G.day) return;
    if (Math.random() > 0.6) return;
    const p = G.player;
    const fits = (n) => {
      if (n.type !== 'tree' || n.dead || n.fallen) return false;
      if (onIsletPos(n.x, n.y)) return false;
      if (Math.hypot(n.x - p.x, n.y - p.y) > 640) return false;
      if (dist2(n.x, n.y, MONO.x, MONO.y) < 170 * 170) return false;
      if (G.structures.some((s) => dist2(n.x, n.y, s.x, s.y) < 150 * 150)) return false;
      if (G.fires.some((f) => dist2(n.x, n.y, f.x, f.y) < 150 * 150)) return false;
      if (G.plots.some((pl) => dist2(n.x, n.y, pl.x, pl.y) < 120 * 120)) return false;
      if (dist2(n.x, n.y, p.x, p.y) < 70 * 70) return false;
      return true;
    };
    const near = G.nodes.filter(fits).sort((a, b) => dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y));
    if (!near.length) return;
    // a trunk with another tree close by reads as a gap in the wood; a lone tree
    // is still a tree down
    let first = near[0];
    for (const n of near.slice(0, 8)) {
      if (near.some((m) => m !== n && dist2(n.x, n.y, m.x, m.y) < 420 * 420)) { first = n; break; }
    }
    const stand = [first];
    for (const n of near) {
      if (stand.length >= 3) break;
      if (n !== first && dist2(n.x, n.y, first.x, first.y) < 420 * 420) stand.push(n);
    }
    G.fallDay = G.day;
    for (const n of stand) {
      n.fallen = 'trunk';
      n.fallUses = 2;
      n.fallAngle = mr(0, TAU);
      n.uses = 0;
    }
    feel('worry', 6, 'the wind took the trees');
    think('the wind got the trees.');
    note('wind-trees', 'The wind takes the trees.', 'One trunk comes down, and the two beside it. The wood lies where it fell with the leaves still on it, and the gap in the wood is new. What is on the ground is his without an axe; the gap will still be there tomorrow.', '', 60, 'the wind took the trees');
    saveRunSoon();
  }

  // A squall also gets at what he built. The wind lays the windbreak flat, tips
  // the cairn, rolls the bench and lifts a plank from a roof, one thing at most
  // in a day and not in every squall. A roof with a plank lifted no longer keeps
  // the weather off what is under it. He sees it when he is near, and he sets it
  // right in a quiet hour. It is not a want, a recipe, a find or a lesson.
  const STORM_BREAK = {
    shelter: 'plank', hut: 'plank', windbreak: 'flat', cairn: 'tipped', bench: 'rolled',
  };
  const STORM_WORD = {
    plank: 'a roof plank lifted', flat: 'the windbreak laid flat',
    tipped: 'the cairn tipped over', rolled: 'the bench rolled over',
  };

  function stormDamage() {
    if (G.stormDay === G.day) return;
    if (Math.random() > 0.6) return;
    const fits = G.structures.filter((s) => STORM_BREAK[s.type] && !s.damaged && sameLand(s.x, s.y));
    if (!fits.length) return;
    G.stormDay = G.day;
    const s = fits[Math.floor(Math.random() * fits.length)];
    s.noticed = 0;
    s.damaged = STORM_BREAK[s.type];
    saveRunSoon();
  }

  // The sea leaves its line on the sand when it has been up the beach: a dark
  // line of weed and wrack that the sun takes back over the next days.
  function spawnWrack(n) {
    const p = G.player;
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < 70; t++) {
        let x, y;
        if (t < 35) {
          const a = wr(0, TAU), d = wr(60, 1100);
          x = clamp(p.x + Math.cos(a) * d, 60, WORLD_W - 60);
          y = clamp(p.y + Math.sin(a) * d, 60, WORLD_H - 60);
        } else {
          // he may be a long way from the beach. The sea still leaves its line somewhere.
          const a = wr(0, TAU), rr = wr(0.875, 0.985) * islandR(a);
          x = CX + Math.cos(a) * RX * rr;
          y = CY + Math.sin(a) * RY * rr;
        }
        if (onIsletPos(x, y) || !insideIsland(x, y)) continue;
        if (terrainAt(x, y) !== 'sand') continue;
        if (!nearWater(x, y, 46)) continue;
        if (G.wrack.some((q) => dist2(q.x, q.y, x, y) < 40 * 40)) continue;
        G.wrack.push({ x, y, len: wr(14, 34), ang: wr(0, TAU), seed: wr(0, 100), wet: 1 });
        break;
      }
    }
    while (G.wrack.length > 40) G.wrack.shift();
  }

  function updateGroundMarks(dt) {
    const w = G.weather;
    const rainy = w.kind === 'rain' || w.kind === 'storm';
    if (!G.puddles) G.puddles = [];
    if (rainy) {
      for (const q of G.puddles) q.wet = Math.min(1, q.wet + dt * 0.6);
      G.puddleAt = (G.puddleAt || 0) - dt;
      if (G.puddleAt <= 0) {
        G.puddleAt = mr(4, 9);
        spawnPuddles(1, 760);
      }
    } else {
      // the sun takes it back. A dry spell takes it faster, the wet slower.
      const dry = 200 * seasonNow().dry;
      for (const q of G.puddles) q.wet -= dt / dry;
    }
    if (G.puddles.length) G.puddles = G.puddles.filter((q) => q.wet > 0.04);
    // the wrack line the storm left dries back into the sand over a few days
    for (const q of G.wrack || []) q.wet -= dt / (520 * seasonNow().dry);
    if (G.wrack && G.wrack.length) G.wrack = G.wrack.filter((q) => q.wet > 0.04);

    // grit collects on the quiet side of a roof while the wind is up, and the
    // next rain washes it away
    for (const s of G.structures) {
      if (s.type !== 'hut' && s.type !== 'shelter') continue;
      if (s.grit == null) s.grit = 0;
      if (rainy) s.grit = Math.max(0, s.grit - dt / 60);
      else s.grit = Math.min(1, s.grit + Math.max(0, w.wind - 0.3) * dt * 0.06 * seasonNow().dry);
    }

    // small marks the wild things leave: a hare's form in the grass and gull
    // tracks on the sand. They fade, and rain washes the tracks out faster.
    if (!G.wildMarks) G.wildMarks = [];
    for (const q of G.wildMarks) {
      const life = q.kind === 'form' ? 820 : (rainy ? 130 : 560);
      q.fade -= dt / life;
    }
    if (G.wildMarks.length) G.wildMarks = G.wildMarks.filter((q) => q.fade > 0.04);

    // his own prints go back into the ground a little at a time, and rain
    // takes them back faster than the sun does
    if (!G.footprints) G.footprints = [];
    for (const q of G.footprints) {
      const life = q.surface === 'sand' ? (rainy ? 140 : 520) : (rainy ? 120 : 420);
      q.fade -= dt / life;
    }
    if (G.footprints.length) G.footprints = G.footprints.filter((q) => q.fade > 0.04);

    // the first time he stands close to water the weather left behind
    if (!G.explained['puddle-wet'] && !rainy) {
      for (const q of G.puddles) {
        if (q.wet < 0.45) continue;
        if (dist2(q.x, q.y, G.player.x, G.player.y) < 70 * 70) {
          explainOnce('puddle-wet', 'The rain stays a while.', 'The water is here, in the low places, and the sun is taking it back a little at a time. The ground remembers the weather better than he does.', 'the rain stays');
          think('it will be gone by tonight.');
          break;
        }
      }
    }
  }

  function weatherWord() {
    const w = G.weather.kind;
    const base = w === 'rain' ? 'rain' : w === 'storm' ? 'squall' : w === 'cloud' ? 'cloud' : 'clear';
    const air = regionAir();
    if (air.note) return base + ' · ' + air.note;
    return base;
  }

  function saveRunSoon() {
    G.saveTimer = Math.min(G.saveTimer, 0.8);
  }

  // ---------------------------------------------------------------- actions

  // ---------------------------------------------------------------- actions
  function startAction(dur, verb, done) {
    if (G.action) return false;
    G.action = { t: 0, dur, verb, done };
    return true;
  }

  function updateAction(dt) {
    if (!G.action) return;
    G.action.t += dt;
    if (G.action.t >= G.action.dur) {
      const done = G.action.done;
      G.action = null;
      if (done) done();
    }
  }

  // ---------------------------------------------------------------- interaction
  function harvestNode(n, item, count, dur, verb, after) {
    if (!makeRoom(item)) return;
    startAction(dur, verb, () => {
      addItem(item, count);
      gathered(item, count);
      learnGround(n.x, n.y);
      burst(n.x, n.y - 8, ITEMS[item].color, 8, 60);
      n.uses -= 1;
      if (n.uses <= 0) {
        n.dead = true;
        n.regrowAt = G.time + regrowIn(n);
      }
      if (after) after();
    });
  }

  function interactNode(n) {
    switch (n.type) {
      case 'pond':
        startAction(0.75, 'drinking', () => {
          G.thirst = clamp(G.thirst + 42, 0, 100);
          burst(n.x, n.y - 6, '#bfe6e0', 9, 60);
          learn('thirst');
          explainOnce('drink', 'Water.', 'Cold, clean, unmistakable. How did he ever not know this?');
          markDay('drink', 2, 'i drank at ' + placeWord('pool', 'the pool') + '.');
          if (G.names && G.names.pool) think(pickOne([
            'the water at ' + placeWord('pool', 'the pool') + ' is cold and clean.',
            'back at ' + placeWord('pool', 'the pool') + '.',
          ]));
        });
        break;

      case 'tree':
        if (n.fallen === 'trunk') {
          // the squall did the felling. The wood on the ground asks nothing of an axe.
          if (!makeRoom('log')) return;
          startAction(0.95, 'taking wood from the fallen tree', () => {
            addItem('log', 1);
            gathered('log', 1);
            learnGround(n.x, n.y);
            burst(n.x, n.y - 14, '#c49a6c', 10, 70);
            n.fallUses = (n.fallUses || 1) - 1;
            if (n.fallUses <= 0) n.fallen = 'stump';
            note('fallen-wood', 'Wood on the ground.', 'Half a trunk, still green, with the leaves on it. The wind did the felling, and it did not ask him whether he wanted any.', '', 40, 'fallen wood');
            saveRunSoon();
          });
        } else if (n.fallen === 'stump') {
          note('stump', 'Only a stump.', 'The trunk is gone. The stump stays where the tree stood, with the ring of its years in the top of it.', '', 40, 'only a stump');
        } else if (G.tools.axe > 0) {
          if (!makeRoom('log')) return;
          sfx.work('axe');
          const need = axeStrokes();
          startAction(0.95, 'chopping', () => {
            useTool('axe');
            n.chop = (n.chop || 0) + 1;
            burst(n.x, n.y - 22, '#c49a6c', 5, 54);
            if (n.chop < need) {
              think('it wants another stroke.');
              return;
            }
            n.chop = 0;
            addItem('log', 2);
            gathered('log', 2);
            learnGround(n.x, n.y);
            burst(n.x, n.y - 22, '#c49a6c', 11, 80);
            n.uses -= 1;
            if (n.uses <= 0) { n.dead = true; n.regrowAt = G.time + regrowIn(n); }
            G.treesCut = (G.treesCut || 0) + 1;
            saveRunSoon();
          });
        } else {
          learn('hands');
          G.probes.tree = G.time + 70;
          burst(n.x, n.y - 14, '#c49a6c', 5, 40);
          explainOnce('punch', 'The trunk does not care.', 'Bare hands and wood have never been friends.');
        }
        break;

      case 'rock':
        harvestNode(n, 'stone', Math.random() < 0.35 ? 2 : 1, 0.8, 'prying', () => {
          learn('stone');
        });
        break;

      case 'bush':
        harvestNode(n, 'berry', 2, 0.55, 'picking', () => {
          learn('berries');
        });
        break;

      case 'tuft':
        harvestNode(n, 'fiber', 2, 0.45, 'gathering', () => {
          learn('cord');
        });
        break;

      case 'dry':
        harvestNode(n, 'tinder', 2, 0.45, 'gathering', () => {
          learn('tinder');
        });
        break;

      case 'stick':
        harvestNode(n, 'stick', 2, 0.35, 'collecting');
        break;

      case 'mushroom':
        harvestNode(n, 'mushroom', 1, 0.35, 'picking', () => {
          if (!G.learned.has('notFood') && (G.inv.mushroom || 0) > 0) {
            eat('mushroom');
          }
        });
        break;

      case 'flint':
        harvestNode(n, 'flint', 1, 0.5, 'collecting', () => {
          learn('flint');
        });
        break;

      case 'clay':
        harvestNode(n, 'clay', 2, 0.7, 'digging', () => {
          learn('clay');
        });
        break;

      case 'reed':
        harvestNode(n, 'reed', 2, toolTime(0.45, 'knife'), 'cutting', () => {
          if ((G.tools.knife || 0) > 0) dullTool('knife');
        });
        break;

      case 'wheat':
        harvestNode(n, 'grain', 2, toolTime(0.6, 'knife'), 'stripping', () => {
          learn('grain');
          if ((G.inv.seed || 0) < seedLarder()) {
            // seed for the next bed is the reason he came. If his hands are
            // full he sets down what he is not using, so the seed is not left
            // behind in the ear and the next bed is not walked to for ever.
            makeRoom('seed');
            give('seed', 1);
          }
          if ((G.tools.knife || 0) > 0) dullTool('knife');
        });
        break;

      case 'shell':
        harvestNode(n, 'shell', 1, 0.35, 'collecting');
        break;

      case 'obsidian':
        harvestNode(n, 'obsidian', 1, 0.7, 'breaking off', () => {
          learn('obsidian');
        });
        break;

      case 'palm':
        harvestNode(n, 'stick', 1, 0.6, 'tearing', () => {
          give('fiber', 1);
          explainOnce('palm', 'Palm.', 'The leaves tear into long strips. Good for roof and rope both.');
        });
        break;

      case 'cactus':
        harvestNode(n, 'fig', 2, 0.7, 'picking', () => {
          learn('prickly');
          explainOnce('cactus', 'Spines.', 'They go into his fingers and stay there. The fruit underneath is cool and wet, and there is more water in it than he expected.');
        });
        break;

      case 'spring':
        startAction(0.95, 'drinking', () => {
          G.thirst = clamp(G.thirst + 46, 0, 100);
          G.spirit = clamp(G.spirit + 4, 0, 100);
          burst(n.x, n.y - 8, '#cfe8e2', 10, 60);
          learn('spring');
          learnGround(n.x, n.y);
          // the first meeting happened when he came upon it. Water he already
          // knows is only water.
          floatWord('the warm water');
        });
        break;

      case 'bones':
        learn('bones');
        learnGround(n.x, n.y);
        if (explainOnce('bones', 'A rib cage.', 'Several times his height, half out of the sand, and old. Something enormous lay down here and did not get up.')) {
          sitFor(6, 'sitting with the bones');
          feel('wonder', 9, 'something enormous');
        } else {
          explainOnce('bones-again', 'The bones.', 'He puts a hand on one. It is warm from the sun, the way stone is.');
        }
        break;

      case 'wreck':
        if (n.uses > 0) {
          if (!makeRoom('rope')) return;
          startAction(1.6, 'searching the wreck', () => {
            addItem('rope', 2);
            gathered('rope', 2);
            give('plank', 1);
            n.uses = 0;
            learn('wreck');
            learnGround(n.x, n.y);
            explainOnce('wreck', 'A boat.', 'Broken open and half-swallowed by sand. There is still rope in it, and a plank he can pull free. Whoever sailed it did not stay.');
            feel('wonder', 8, 'someone else was here');
          });
        } else {
          explainOnce('wreck-again', 'The wreck.', 'Only ribs and sand now. He takes a moment anyway.');
        }
        break;

      case 'stones':
        learn('stones');
        learnGround(n.x, n.y);
        if (explainOnce('stones', 'A ring of stones.', 'Set on their ends in a circle, by hands that were not his. The island has been thought about before.')) {
          sitFor(7, 'standing in the ring');
          feel('wonder', 10, 'the ring of stones');
        }
        break;

      case 'marks':
        if (G.met.marks === 1 && !G.isletMark) {
          cutOwnMark(n);
          break;
        }
        explainOnce('marks-again', 'The post.', 'The cuts are still there, the other man\'s groups and the one line of his own. He reads them the way a man reads a letter from someone he never met.');
        break;

      case 'fish':
        // a rod carries his line out past the reach of an arm. He fishes from
        // the shore with it while it lasts and keeps the point for the day it
        // is gone.
        if ((G.tools.rod || 0) > 0) {
          startAction(1.2, 'fishing', () => {
            useTool('rod');
            if (Math.random() < 0.74) {
              if (!makeRoom('fish')) return;
              addItem('fish', 1);
              gathered('fish', 1);
              learnGround(n.x, n.y);
              learn('fish');
              markDay('fish', 4, 'i fished from the shore.');
              burst(n.x, n.y, '#bfe6ea', 10, 64);
              n.uses -= 1;
              if (n.uses <= 0) { n.dead = true; n.regrowAt = G.time + regrowIn(n); }
            } else {
              G.probes.fish = G.time + 70;
              explainOnce('rod-miss', 'The line goes still.', 'The line goes still, the water moves, and the fish is somewhere else in the water.');
            }
          });
          break;
        }
        // a man who thinks a quick hand is enough does not reach for the point
        if (G.tools.spear > 0 && !(beliefClaim('fish') === 'hands' && !G.learned.has('fish'))) {
          const edge = toolEdge('spear');
          startAction(1.0, 'spearing', () => {
            useTool('spear');
            // a blunted point slips more often
            if (Math.random() < 0.78 * (0.45 + 0.55 * edge)) {
              if (!makeRoom('fish')) return;
              addItem('fish', 1);
              gathered('fish', 1);
              // the first fish is not taken by being quick. It is taken by
              // reaching further than an arm does. One fish is enough to change
              // his mind; the second is enough to make it an understanding.
              if (!G.learned.has('fish')) {
                if (beliefClaim('fish') === 'hands') holdBelief('fish', 'spear');
                else if (beliefClaim('fish') === 'spear') {
                  holdBelief('fish', 'fish');
                  explainOnce('fish-spear', 'Not speed.', 'The fish was never too quick. His arm was too short. A point on a stick reaches where a hand stops.', 'the reach');
                  think('it was the reach.');
                }
              }
              markDay('fish', G.learned.has('fish') ? 4 : 7,
                G.learned.has('fish') ? 'i speared a fish for my supper.' : 'i speared my first fish. it was the reach, not the speed.');
              learn('fish');
              burst(n.x, n.y, '#bfe6ea', 12, 70);
              n.uses -= 1;
              if (n.uses <= 0) { n.dead = true; n.regrowAt = G.time + regrowIn(n); }
            } else {
              G.probes.fish = G.time + 80;
              explainOnce('miss', 'A miss.', 'The shallows laugh, in their way.');
            }
          });
        } else {
          G.probes.fish = G.time + 110;
          if (!G.learned.has('fish') && beliefClaim('fish') === 'hands') holdBelief('fish', 'spear');
          explainOnce('fishless', 'Something moves under the surface.', 'A hand is not a spear. He will need to make one.');
        }
        break;

      case 'monolith':
        learn('monolith');
        if (!G.left && countLearned() >= ENDING_AT && G.day >= 2) {
          standAtDoor(n);
        } else {
          startAction(0.8, 'listening', () => {
            const left = Math.max(0, ENDING_AT - countLearned());
            const line = left > 0
              ? 'It is counting what he knows. ' + left + ' understandings still missing.'
              : 'It has stopped counting. It is only humming now, the way a friend hums.';
            note('mono-hum', 'The stone hums.', line, '', 35, 'it is counting');
            burst(n.x, n.y - 50, '#d9c98f', 12, 60);
            markDay('stone-listen', 3, 'i stood at ' + placeWord('stone', 'the stone') + ' and listened.');
            if (G.names && G.names.stone) think('back at ' + placeWord('stone', 'the stone') + '.');
          });
        }
        break;
    }
  }

  // The post is the other sailor's calendar. He cuts his own days under the
  // other man's, and the crossing stops being only awe and fear: there is a
  // count on that shore that he is part of now.
  function cutOwnMark(n) {
    if (G.isletMark || G.met.marks !== 1 || !G.onIslet) return false;
    startAction(toolTime(1.4, 'knife'), 'cutting a mark of his own', () => {
      G.isletMark = true;
      G.met.marks = 2;
      if ((G.tools.knife || 0) > 0) dullTool('knife', 0.05);
      markDay('mark', 6, 'i cut a line of my own under the other man\u2019s count.');
      explainOnce('marks-own', 'His own mark.', 'He cuts one line under the other sailor\'s groups. Whatever the man was counting, the count has him in it now.', 'his own mark');
      think('someone counted here. so will he.');
      feel('wonder', 8, 'his own mark');
      burst(n.x, n.y - 34, '#e8d9b6', 9, 46);
      saveRunSoon();
    });
    return true;
  }

  // A small thing for the other sailor. Once he knows the sum, the grave is only
  // a thing he passes, and on a quiet hour on that shore he leaves something at
  // the foot of the board. It is never a find, never a recipe and never on the
  // door's list: he does not set out for it, he is already there.
  function graveGiftReady() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan) return false;
    if (!G.onIslet || G.graveGift) return false;
    if (!G.explained['sailor-story'] || !storyReady()) return false;
    if (G.hunger < 50 || G.thirst < 45 || G.cold || G.fear > 0.5) return false;
    if (nightAmount(G.dayFrac) > 0.42) return false;
    if (G.weather.kind === 'rain' || G.weather.kind === 'storm') return false;
    return true;
  }

  // a shell, or a pale stone he does not need for his plans. If his pockets hold
  // neither, the far shore's own sand has shells, and he goes to take one.
  function graveOffering() {
    if (!graveGiftReady()) return false;
    const grave = nearestNodeOfType('grave', 4000);
    if (!grave) return false;
    let thing = null;
    if ((G.inv.shell || 0) > 0) thing = 'shell';
    else if ((G.inv.stone || 0) > 0 && !wantedKinds().has('stone')) thing = 'stone';
    if (thing) {
      say('the other sailor\u2019s grave');
      goToGrave(grave);
      return true;
    }
    if (G.time < (G.graveAt || 0) || G.time < (G.carryFullUntil || 0)) return false;
    const shell = nearestNodeOfType('shell', 4000);
    if (!shell) return false;
    G.graveAt = G.time + 30;
    say('a shell from this shore');
    goToShell(shell);
    return true;
  }

  // He sets it down at the foot of the board and stays a moment. One line, once.
  function setGraveGift(n) {
    if (G.graveGift) return;
    let thing = null;
    if ((G.inv.shell || 0) > 0) thing = 'shell';
    else if ((G.inv.stone || 0) > 0 && !wantedKinds().has('stone')) thing = 'stone';
    if (!thing) return;
    startAction(1.5, 'setting it at the foot of the board', () => {
      takeItem(thing, 1);
      G.graveGift = thing;
      const shell = thing === 'shell';
      markDay('grave-gift', 7, shell
        ? 'i left a shell at the foot of the other sailor\u2019s board.'
        : 'i left a pale stone at the foot of the other sailor\u2019s board.');
      explainOnce('grave-gift', shell ? 'A shell for the other sailor.' : 'A stone for the other sailor.',
        'He sets ' + (shell ? 'the pale shell' : 'the pale stone') + ' down at the foot of the board, in the grass, where a thing left for a man can be seen. Forty days the other sailor counted, and the sea kept him. Someone came after him and read the count, and left a small thing where the count stopped.',
        'a thing left at the other sailor\u2019s grave');
      think('someone should know he was here.');
      feel('wonder', 6, 'the other sailor');
      burst(n.x, n.y - 8, shell ? '#ecd6c0' : '#cdc9b8', 9, 44);
      sitFor(4, 'sitting by the other sailor\u2019s grave');
      saveRunSoon();
    });
  }

  function interactFire(f) {
    if (f.fuel <= 0) {
      // a fire closed down under ash is opened first, and costs no wood
      if ((f.banked || 0) > 0) {
        startAction(0.8, 'opening the fire up', () => {
          openFire(f);
          burst(f.x, f.y - 10, '#f2a65a', 12, 60);
          note('fire-open', 'The fire comes up.', 'He wakes the coals from under the ash, and they take again.', 'the fire is open again', 30);
        });
        return;
      }
      // the ashes are still his fire. A stick puts it back.
      if (woodAt() > 0) {
        sfx.work('flint');
        startAction(0.7, 'lighting the fire again', () => {
          burnWood(f, 140);
          fireKept();
          explainOnce('relight', 'The fire comes back.', 'The ashes were still there, and a stick was enough. He did not need a second fire. He needed to keep the one he had.', 'the old fire');
        });
        return;
      }
      note('ashes', 'Only ash.', 'He would have to light another fire, and he has nothing to light it with.', '', 4);
      return;
    }
    if (heldNow('fish') > 0) {
      if (!fitAfterMake({ cooked: 1 }, { fish: 1 })) { carryFull(); return; }
      startAction(1.15, 'cooking', () => {
        takeFromStore({ fish: 1 });
        takeItem('fish', 1);
        addItem('cooked', 1);
        markDay('cook', G.learned.has('cook') ? 3 : 6,
          G.learned.has('cook') ? 'i cooked a fish on the fire.' : 'i cooked my first fish on the fire.');
        learn('cook');
        burst(f.x, f.y - 12, '#f0b46a', 10, 60);
        note('cooked', 'Cooked.', 'The fire makes the fish into something gentler.', '', 8);
      });
    } else     // arriving at the light is the end of the fright, not the middle of it,
    // and it is also somewhere to get warm through before going out again
    if (G.spooked) G.huddleUntil = G.time + mr(18, 26);
    if (nightAmount(G.dayFrac) > 0.55) G.warmUntil = G.time + mr(9, 15);
    if ((G.inv.log || 0) > 0 || (G.inv.stick || 0) > 0) {
      startAction(0.5, 'feeding the fire', () => {
        if ((G.inv.log || 0) > 0) takeItem('log', 1); else takeItem('stick', 1);
        f.fuel = Math.min(f.maxFuel, f.fuel + 95);
        burst(f.x, f.y - 10, '#f2a65a', 8, 50);
        fireKept();
      });
    } else {
      explainOnce('warm', 'He warms his hands.', 'No fish to cook, no wood to burn.');
    }
  }

  // the first time it happens he learns what the fire is actually for
  function loveCooked() {
    explainOnce('raw-fish', 'His stomach turns over.', 'The fish was wet and cold and came out of the sea. His body has an opinion about that, and the opinion is strong. The fire was not only for warmth.', 'a bad belly');
    feel('worry', 9, 'a bad belly');
    think('the fire. the fire makes it better.');
  }

  function interactCrab() {
    const c = G.crab;
    if (!c.friend && (G.inv.berry || 0) > 0) {
      takeItem('berry', 1);
      c.friend = true;
      learn('kindness');
      // it will not forget this, and it does not say so for a while
      c.giftAt = G.time + 150;
      burst(c.x, c.y - 4, '#f2dd9a', 10, 50);
      toast('It accepts.', 'The crab eats the berry and then, somehow, looks grateful.');
    } else if (c.friend) {
      explainOnce('crab-friend', 'It scuttles after him.', 'Small company is still company.');
    } else {
      explainOnce('crab', 'It skitters sideways.', 'It has opinions about being approached.');
    }
  }

  // ---------------------------------------------------------------- food
  function eat(key) {
    if (!G.started) return;
    if (G.overlay || G.sleepTimer || G.action) return;
    if ((G.inv[key] || 0) <= 0) return;
    takeItem(key, 1);
    const it = ITEMS[key];
    if (key === 'berry') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      learn('berries');
      note('ate-berry', 'Berries.', 'Tart, and gone too soon.', '', 7);
    } else if (key === 'mushroom') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.spirit = clamp(G.spirit - 8, 0, 100);
      learn('notFood');
      note('ate-mushroom', 'Bitter. Very bitter.', 'His mouth is unhappy. His stomach will be unhappier.', '', 4);
      burst(G.player.x, G.player.y - 16, '#8a7a4a', 8, 40);
    } else if (key === 'fish') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      note('ate-fish', 'Raw fish.', 'It is food, technically.', '', 7);
      // one bad belly is a lesson. A second raw fish taken while his belly is
      // already turning does not start the whole thing again.
      if (Math.random() < 0.42 && !(G.sick > G.time)) {
        G.sick = G.time + 34;
        G.spirit = clamp(G.spirit - 9, 0, 100);
        G.fishWary = true;
        loveCooked();
      }
    } else if (key === 'cooked') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.spirit = clamp(G.spirit + 3, 0, 100);
      G.sick = 0;
      note('ate-cooked', 'Warm food.', 'He feels briefly, unreasonably happy.', '', 7);
    } else if (key === 'dried') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      note('ate-dried', 'Dried fish.', 'Tough, salty, and entirely his own doing. He eats it slowly, like a rich man.', '', 8);
    } else if (key === 'grain') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      note('ate-grain', 'Grain.', 'Chewy and plain. It would be better as bread, if he had all day.', '', 9);
    } else if (key === 'veg') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.spirit = clamp(G.spirit + 2, 0, 100);
      note('ate-veg', 'Greens.', 'Bitter and fresh. His body is grateful in a way it cannot spell.', '', 8);
    } else if (key === 'fig') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.thirst = clamp(G.thirst + 11, 0, 100);
      learn('prickly');
      note('ate-fig', 'Prickly pear.', 'Cool and wet inside a coat of spines. In this country that is a feast.', '', 8);
    } else if (key === 'stew') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.spirit = clamp(G.spirit + 7, 0, 100);
      G.thirst = clamp(G.thirst + 8, 0, 100);
      note('ate-stew', 'Stew.', 'Hot, thick, and made of several good decisions.', '', 9);
    } else if (key === 'bread') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.spirit = clamp(G.spirit + 6, 0, 100);
      note('ate-bread', 'Bread.', 'He made this from grass and patience. It tastes like a different life.', '', 9);
    }
    if (G.hunger > 99) note('full', 'He is full.', 'A rare and excellent problem.', '', 15);
  }

  // ---------------------------------------------------------------- sleep / cold / death
  function sleep() {
    if (G.sleepTimer) return;
    const f = G.dayFrac;
    const isNight = f > 0.75 || f < 0.18;
    if (!isNight && G.spirit > 55) {
      explainOnce('notsleepy', 'Wide awake.', 'He will sleep when the sky does.');
      return;
    }
    const bed = buildAt('bed');
    const inBed = bed && dist2(G.player.x, G.player.y, bed.x, bed.y) < 64 * 64;
    const roofed = indoorNow();
    G.sleepTimer = true;
    els.fade.classList.add('on');
    setTimeout(() => {
      closeDay();
      // the island goes through the night while he sleeps
      passNight(f);
      G.dayFrac = 0.24;
      G.day += 1;
      G.rest = null;
      G.spirit = clamp(G.spirit + (inBed ? 74 : 58) + G.comfort * 1.1, 0, 100);
      G.hunger = clamp(G.hunger - (inBed ? 4 : 7), 0, 100);
      G.thirst = clamp(G.thirst - 8, 0, 100);
      G.sleepTimer = false;
      learn('sleep');
      if (inBed) learn('comfort');
      if (roofed) learn('home');
      note('wake', 'He wakes.', 'Day ' + G.day + '. ' + (inBed
        ? 'He slept in a bed, under a roof he built himself. The morning is almost polite.'
        : 'The sky is doing its early, apologetic grey.') + nightLeft(), '', 40, 'Day ' + G.day);
      flushNightNotes();
      els.fade.classList.remove('on');
      saveRunSoon();
    }, 520);
  }

  // The night used to be one jump: the fire did not burn, the rain did not
  // fill the well, the beds did not grow, and the weather started again from
  // nothing. Now the island goes through the night in one measured pass while
  // he sleeps. The hour moves through the dark, the fire burns at its own pace,
  // the well and the puddles and the beds take what the rain gives or the dark
  // takes, the weather comes and goes, the wood on the rack dries, and the
  // ground he left behind fades a little. He learns nothing and is told nothing
  // while he sleeps. Nothing new is saved: all of it is already kept by the
  // things that change.
  const NIGHT_STEP = 1;   // seconds of island time in one step of the night
  function passNight(f) {
    // the night runs from the hour he lay down to the next morning at 0.24
    let span = ((0.24 - f) % 1 + 1) % 1;
    if (span < 0.01) span = 0.01;
    const total = span * DAY;
    G.nightNotes = [];
    G.asleep = true;
    let t = 0;
    try {
      while (t < total - 1e-6) {
        const dt = Math.min(NIGHT_STEP, total - t);
        t += dt;
        G.time += dt;
        let fr = f + t / DAY;
        if (fr >= 1) fr -= Math.floor(fr);
        G.dayFrac = fr;
        updateFires(dt);
        updateStructures(dt);
        updatePlots(dt);
        updateWeather(dt);
        updateGroundMarks(dt);
        updateWear(dt);
        updateNodes();
      }
    } finally {
      G.asleep = false;
      G.dayFrac = 0.24;
    }
  }

  // what the night left, in one short breath at the door of the morning
  function nightLeft() {
    const bits = [];
    const k = G.weather.kind;
    if (k === 'storm') bits.push('A squall is still going.');
    else if (k === 'rain') bits.push('Rain is falling.');
    const fire = G.fires.find((q) => !q.beacon && dist2(q.x, q.y, G.player.x, G.player.y) < 600 * 600);
    if (fire) bits.push(fire.fuel > 0 ? 'The fire is still going.'
      : (fire.banked || 0) > 0 ? 'The coals are still under the ash.'
        : 'There is grey ash where the fire was.');
    return bits.length ? ' ' + bits.join(' ') : '';
  }

  // the few things the night had to say are said once he is awake
  function flushNightNotes() {
    const q = G.nightNotes || [];
    G.nightNotes = [];
    for (const n of q.slice(0, 2)) note(n[0], n[1], n[2], n[3], n[4], n[5]);
  }

  function nearWarmth() {
    // a lit torch in his hand is warmth that walks with him
    if (G.time < (G.torchUntil || 0)) return true;
    const p = G.player;
    for (const s of G.structures) {
      const meta = BUILDS[s.type];
      if (!meta) continue;
      if (s.type === 'bed' || s.type === 'table' || s.type === 'chest' || s.type === 'lamp' || s.type === 'fence') continue;
      const r = meta.indoor ? meta.r : meta.fire ? meta.r : 0;
      if (r && dist2(p.x, p.y, s.x, s.y) < r * r) return true;
    }
    for (const s of G.shelters) if (dist2(p.x, p.y, s.x, s.y) < 135 * 135) return true;
    for (const f of G.fires) if (f.fuel > 0 && dist2(p.x, p.y, f.x, f.y) < 210 * 210) return true;
    return false;
  }

  // a lit torch is a small fire he can carry. On a dark night, away from any
  // fire, he lights one: it keeps the cold off and the dark at arm's length
  // while it lasts, and it burns down with use. Nothing here is saved; the
  // count of torches already is.
  const TORCH_LIFE = 55;
  function lightTorch() {
    if (!G.started || G.overlay || G.sleepTimer || G.action) return false;
    if ((G.tools.torch || 0) <= 0) return false;
    if (G.time < (G.torchUntil || 0)) return false;
    if (nightAmount(G.dayFrac) < 0.6) return false;
    const p = G.player;
    for (const f of G.fires) {
      if (f.fuel > 0 && sameLand(f.x, f.y) && dist2(f.x, f.y, p.x, p.y) < 230 * 230) return false;
    }
    useTool('torch');
    G.torchUntil = G.time + TORCH_LIFE;
    explainOnce('torch', 'A torch.', 'A stick with a flame on the end of it. The dark pulls back to arm\'s length, and it is warm as far as his hand. It will not last the night.', 'a torch');
    return true;
  }

  function collapse() {
    const p = G.player;
    G.spirit = 62;
    G.hunger = 54;
    G.thirst = 58;
    G.action = null;
    closeDay();
    G.dayFrac = 0.26;
    G.day += 1;
    G.rest = null;
    p.x = G.spawn.x;
    p.y = G.spawn.y;
    G.cam.x = p.x;
    G.cam.y = p.y;
    els.fade.classList.add('on');
    setTimeout(() => els.fade.classList.remove('on'), 620);
    explainOnce('aether-catch', 'The aether catches him.', 'It sets him down again at the waterline. Nothing is lost but time.', 'the aether took him back');
    burst(p.x, p.y - 20, '#f2dd9a', 20, 110);
  }

  // ---------------------------------------------------------------- time
  function nightAmount(f) {
    if (f < 0.18) return 1;
    if (f < 0.30) return 1 - smooth((f - 0.18) / 0.12);
    if (f < 0.72) return 0;
    if (f < 0.84) return smooth((f - 0.72) / 0.12);
    return 1;
  }

  function phaseName(f) {
    if (f < 0.18) return 'night';
    if (f < 0.30) return 'dawn';
    if (f < 0.45) return 'morning';
    if (f < 0.60) return 'midday';
    if (f < 0.72) return 'afternoon';
    if (f < 0.84) return 'dusk';
    return 'night';
  }

  function advanceTime(dt) {
    G.dayFrac += dt / DAY;
    if (G.dayFrac >= 1) { G.dayFrac -= 1; closeDay(); G.day += 1; G.rest = null; }
  }

  // The year turns under him. He has no calendar: he sees the ground change,
  // gives the change a name, and after the first one he expects the next.
  function updateSeason() {
    const s = seasonNow();
    if (G.seasonId === s.id) return;
    const first = !G.seasonId;
    G.seasonId = s.id;
    if (first) return;
    if (s.id === 'dry') {
      explainOnce('season-dry', 'The ground is going pale.', 'The leaves are dull and the soil has lost its give. The island has done this before and it will do it again. He has no word for a year, so he calls this the dry.', 'the dry');
      think('the bushes are thin. it will come back.');
      feel('worry', 5, 'the dry');
    } else if (s.id === 'wet') {
      explainOnce('season-wet', 'The rain has come to stay.', 'Grey mornings, and the ground does not dry between them. The pool is fat, the paths run with water, and the bushes are heavy again. He calls this the wet.', 'the wet');
      think('the weather has a shape to it after all.');
      feel('wonder', 6, 'the wet');
    } else {
      explainOnce('season-green', 'The bushes are carrying again.', 'Green comes back the way it left, a little at a time. The island is not being kind. It is only turning, and he is still here to see it.', 'the green');
      think('it turned, and it turned back.');
      feel('joy', 5, 'the green');
    }
    saveRunSoon();
  }

  // ---------------------------------------------------------------- the water line
  // He is not told about the tide. He is on the shore, and the shore does what it
  // does. The far shore is also what his feet say it is, so a walk across the bar
  // is the same shore as the one a raft found.
  function updateShore() {
    const p = G.player;
    const onFar = terrainAt(p.x, p.y) !== 'water' && onIsletPos(p.x, p.y);
    if (onFar !== !!G.onIslet) {
      G.onIslet = onFar;
      if (onFar) {
        G.seenIslet = true;
        explainOnce('shore-new', 'Another shore.', 'Sand, palms, and black glass underfoot. The sea had another side all along.', 'the far shore');
      }
    }

    // The sea comes back over the bar. A man caught out there is carried in to the
    // nearer shore; the island does not drown anybody.
    if (!barDry() && onSandbar(p.x, p.y) && terrainAt(p.x, p.y) === 'water') {
      const home = dist2(p.x, p.y, SANDBAR.home.x, SANDBAR.home.y) <=
        dist2(p.x, p.y, SANDBAR.far.x, SANDBAR.far.y);
      const end = home ? SANDBAR.home : SANDBAR.far;
      p.x = end.x;
      p.y = end.y;
      G.plan = null;
      G.autoPause = 0.8;
      explainOnce('tide-return', 'The water comes back.', 'It comes in along the bar faster than he walked out on it, and the path is gone behind him. He stands on the shore he can still reach and waits for the sea to make up its mind again.', 'the tide came back');
      think('it was a road for an hour.');
    }

    // the first time he sees the sea give a road
    if (!G.explained['tide-out'] && barDry() && nightAmount(G.dayFrac) < 0.4 &&
        inView(SANDBAR.mid.x, SANDBAR.mid.y, 120)) {
      explainOnce('tide-out', 'The sea has stepped back.', 'Where the water was this morning there is a line of wet sand, running out toward the far island. It was under the sea an hour ago, and it will be under it again. He did not make it and he cannot keep it.', 'a way out');
      think('it went out further than it did yesterday.');
      feel('wonder', 5, 'the low tide');
    }

    // a dry spell pulls the pool back off its own bank
    if (!G.explained['pool-low'] && poolLevel() < 0.8 && nightAmount(G.dayFrac) < 0.4 &&
        dist2(p.x, p.y, POND.x, POND.y) < 360 * 360) {
      explainOnce('pool-low', 'The pool has stepped back.', 'The water sits inside a ring of cracked mud it did not have before. Nothing feeds the pool but rain, and the rain has stopped answering.', 'the pool is low');
      think(placeWord('pool', 'it') + ' is drinking itself.');
    }
  }

  // ---------------------------------------------------------------- updates
  // What the ground under him sounds like. Sand hisses, grass takes the foot
  // with a soft thud, the high ground rings, and wet ground pulls at it.
  function stepKind(x, y) {
    for (const q of G.puddles || []) {
      if (q.wet > 0.2 && dist2(x, y, q.x, q.y) < q.r * q.r) return 'mud';
    }
    if (terrainAt(x, y) === 'sand') return 'sand';
    // the bed the pool has let go of in a dry spell is mud underfoot
    if (inPond(x, y) && terrainAt(x, y) !== 'water' && poolLevel() < 0.96) return 'mud';
    const b = biomeAt(x, y);
    if (b === 'crags') return 'stone';
    if (b === 'marsh' || G.weather.kind === 'rain' || G.weather.kind === 'storm') return 'mud';
    return 'grass';
  }

  // His own tracks. On sand and mud his steps leave small prints behind him
  // for a short way, and the rain takes them back faster than the sun does.
  const PRINTS_KEEP = 48;
  function printSurface(x, y) {
    if (terrainAt(x, y) === 'sand') return 'sand';
    for (const q of G.puddles || []) {
      if (q.wet > 0.2 && dist2(x, y, q.x, q.y) < q.r * q.r) return 'mud';
    }
    // the bed the pool has let go of in a dry spell is mud underfoot
    if (inPond(x, y) && terrainAt(x, y) !== 'water' && poolLevel() < 0.96) return 'mud';
    if (biomeAt(x, y) === 'marsh') return 'mud';
    return null;
  }

  function addPrint(x, y, ang) {
    const surface = printSurface(x, y);
    if (!surface) return;
    if (!G.footprints) G.footprints = [];
    // feet go left and right of the line he walks, so the prints pair up
    G.printSide = (G.printSide || 0) ? 0 : 1;
    const off = G.printSide ? 2.8 : -2.8;
    G.footprints.push({
      surface,
      x: x + Math.cos(ang + Math.PI / 2) * off,
      y: y + Math.sin(ang + Math.PI / 2) * off,
      fade: 1,
      seed: ang,
    });
    while (G.footprints.length > PRINTS_KEEP) G.footprints.shift();
  }

  function updatePlayer(dt) {
    const p = G.player;
    const sx = p.x, sy = p.y;
    const foggy = fogNow();
    let dirX = 0, dirY = 0;

    if (G.plan) {
      const t = G.plan.target;
      const dx = t.x - p.x, dy = t.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > Math.max(8, (G.plan.arrive || 40) * 0.6)) {
        dirX = dx / dist;
        dirY = dy / dist;
        // a worn line pulls at him. If a path already goes roughly his way he
        // takes it, because he knows it goes somewhere and the walking is easier.
        if (G.plan.kind !== 'wander' && !foggy) {
          const base = Math.atan2(dirY, dirX);
          let bestA = base, bestScore = -Infinity;
          for (const off of [0, -0.34, 0.34, -0.68, 0.68]) {
            const a = base + off;
            const wx = p.x + Math.cos(a) * 54, wy = p.y + Math.sin(a) * 54;
            if (terrainAt(wx, wy) === 'water') continue;
            const score = wearAt(wx, wy) * 1.6 + Math.cos(off) * 0.9;
            if (score > bestScore) { bestScore = score; bestA = a; }
          }
          dirX = Math.cos(bestA);
          dirY = Math.sin(bestA);
        }
        if (dirX < -0.12) p.facing = -1;
        else if (dirX > 0.12) p.facing = 1;
      }
    }

    const moving = dirX !== 0 || dirY !== 0;
    if (moving) {
      // in thick fog the worn line is not under his eyes, only his feet, so the
      // path gives nothing back and he goes slower on the grey ground
      const spd = 112 * moveFactor() * (foggy ? 0.84 : 1 + 0.16 * wearAt(p.x, p.y));
      p.exert = spd / 112;
      addWear(p.x, p.y, dt * 0.3);
      const nx = p.x + dirX * spd * dt;
      if (terrainAt(nx, p.y) !== 'water') p.x = nx;
      const ny = p.y + dirY * spd * dt;
      if (terrainAt(p.x, ny) !== 'water') p.y = ny;
      p.walk += dt;
      G.walked = (G.walked || 0) + spd * dt;
      G.trailTimer = (G.trailTimer || 0) - dt;
      if (G.trailTimer <= 0) {
        G.trailTimer = 0.65;
        const last = G.trail[G.trail.length - 1];
        if (!last || dist2(p.x, p.y, last.x, last.y) > 26 * 26) {
          G.trail.push({ x: p.x, y: p.y });
          if (G.trail.length > 170) G.trail.shift();
        }
      }
      if (G.plan && G.plan.kind === 'trail') dropTrailMark();
    }
    p.moving = moving;
    if (!moving) p.exert = 1;

    // keep him out of trunks and boulders
    const ox = p.x, oy = p.y;
    for (const n of G.nodes) {
      if (!n.solid) continue;
      const rr = n.solid + 11;
      const d2 = dist2(p.x, p.y, n.x, n.y);
      if (d2 < rr * rr && d2 > 0.001) {
        const dist = Math.sqrt(d2);
        p.x += ((p.x - n.x) / dist) * (rr - dist);
        p.y += ((p.y - n.y) / dist) * (rr - dist);
      }
    }
    if (terrainAt(p.x, p.y) === 'water') { p.x = ox; p.y = oy; }

    p.x = clamp(p.x, 40, WORLD_W - 40);
    p.y = clamp(p.y, 40, WORLD_H - 40);

    // a step every stride he actually covers, and the ground picks the sound.
    // Quick feet take shorter steps, so the sound keeps time with him, and a
    // man held by the water makes no step at all.
    if (moving) {
      const moved = Math.hypot(p.x - sx, p.y - sy);
      if (moved > 0.02) {
        p.stepGap = (p.stepGap || 0) - moved;
        if (p.stepGap <= 0) {
          p.stepGap = 44 * (p.exert > 1.25 ? 0.82 : 1);
          sfx.step(stepKind(p.x, p.y));
          addPrint(p.x, p.y, Math.atan2(p.y - sy, p.x - sx));
        }
      }
    }
  }

  // ---------------------------------------------------------------- the mind
  // Nobody steers him now. What follows is the whole of the steering: senses,
  // needs, an ambition, and the willingness to try something that may not work.

  const SOURCE = {
    berry: 'bush', stick: 'stick', log: 'tree', stone: 'rock',
    flint: 'flint', fiber: 'tuft', tinder: 'dry', fish: 'fish', mushroom: 'mushroom',
    clay: 'clay', reed: 'reed', seed: 'wheat', grain: 'wheat', shell: 'shell', obsidian: 'obsidian',
    fig: 'cactus',
  };

  // The full list: an island that gives him a mind for the sea, which is what
  // every island gave him before this pass.
  const WANTED = [
    'sharp', 'bag', 'axe', 'spear', 'fire', 'shelter', 'knife', 'hammer', 'hut', 'bed', 'hearth',
    'bucket', 'hoe', 'plot', 'well', 'rack', 'granary', 'chest', 'table', 'lamp', 'pick',
    'oven', 'fence', 'dock', 'raft', 'boat', 'sail', 'beacon',
  ];

  // Every island leans him a different way. The shape of the run rolls which
  // life this island gives him a mind for, and the lean is kept with the shape,
  // so a reloaded run wants what it wanted. A list decides what he reaches for,
  // not how the run ends: the ending still comes from what he actually built,
  // and the ruin on the next island from the life he actually lived. One island
  // wants the sea, one a garden to eat from, one a home, one small things left
  // for the place, and one only a fire and tools to walk with.
  const LEAN_WANTS = {
    boat: WANTED,
    garden: [
      'sharp', 'bag', 'axe', 'spear', 'fire', 'shelter', 'knife', 'hammer', 'hut', 'bed', 'hearth',
      'bucket', 'rod', 'hoe', 'plot', 'well', 'rack', 'granary', 'oven', 'fence',
    ],
    home: [
      'sharp', 'bag', 'axe', 'spear', 'fire', 'shelter', 'knife', 'hammer', 'hut', 'bed', 'hearth',
      'bucket', 'well', 'chest', 'table', 'lamp', 'rod',
    ],
    place: [
      'sharp', 'bag', 'axe', 'spear', 'fire', 'shelter', 'knife', 'bucket', 'torch',
    ],
    walk: [
      'sharp', 'bag', 'axe', 'spear', 'fire', 'knife', 'bucket', 'torch',
    ],
  };

  // the leaning of this run's island; an older save keeps the full list
  function leanNow() {
    const l = G.shape && G.shape.lean;
    return LEAN_WANTS[l] ? l : 'boat';
  }

  function wantedIds() {
    return LEAN_WANTS[leanNow()];
  }

  const CRAFTING_WORD = {
    sharp: 'knapping a stone',
    axe: 'hafting an axe',
    spear: 'hafting a spear',
    knife: 'hafting a knife',
    hammer: 'making a hammer',
    hoe: 'hafting a hoe',
    pick: 'hafting a pick',
    rod: 'making a fishing rod',
    torch: 'making a torch',
    bucket: 'firing a clay pot',
    plank: 'splitting planks',
    rope: 'twisting rope',
    fire: 'trying to make fire',
    shelter: 'building a lean-to',
    hut: 'raising a hut',
    bed: 'making a bed',
    hearth: 'building a hearth',
    well: 'digging a well',
    plot: 'breaking ground',
    granary: 'building a granary',
    rack: 'building a drying rack',
    oven: 'building an oven',
    chest: 'building a chest',
    table: 'making a table',
    lamp: 'setting a lamp',
    fence: 'fencing the garden',
    dock: 'building a dock',
    raft: 'lashing a raft',
    boat: 'building a boat',
    sail: 'rigging a sail',
    beacon: 'building a signal fire',
  };

  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function think(text) {
    if (G.asleep || G.thoughtCd > 0) return;
    G.thoughtCd = 6.5;
    G.thought = { text, t: 3.4 };
  }

  function say(text) {
    G.intent = text;
  }

  function isNovel(n) {
    const info = NOVELTY[n.type];
    if (!info || !info.insight) return false;
    // a find is not a curiosity he can chase: no plan ever names one. He comes
    // on it, or he does not.
    if (info.find) return false;
    // a tree stops being a question the day he has an edge to cut it with.
    // Without one he goes to find out about the trunk with his hands; with one
    // he already knows what it is for, so wondering is no longer a walk.
    if (n.type === 'tree' && (G.tools.axe || 0) > 0) return false;
    // a lesson already waiting its turn has landed in all but name. Without
    // this the question stays open while the rest settle, and he walks back to
    // the same bush or bank over and over, stacking up what he does not need.
    if (G.learnQueue.indexOf(info.insight) >= 0) return false;
    return !G.learned.has(info.insight);
  }

  function shortLabel(n) {
    const info = NOVELTY[n.type];
    return info ? info.label : 'something';
  }

  function cueHeight(n) {
    const info = NOVELTY[n.type];
    return info ? info.cue : 30;
  }

  function nodeArrive(n) {
    if (n.type === 'fish') return 112;
    return Math.max(36, (n.range || 70) * 0.62);
  }

  function onIsletPos(x, y) {
    const px = (x - ISLET.x) / ISLET.rx, py = (y - ISLET.y) / ISLET.ry;
    return Math.hypot(px, py) < 1.08;
  }

  function sameLand(x, y) {
    return onIsletPos(x, y) === !!G.onIslet;
  }

  function nearestNodeOfType(type, maxD, pred) {
    const p = G.player;
    let best = null, bd = (maxD || 900) * (maxD || 900);
    for (const n of G.nodes) {
      if (n.type !== type || n.dead) continue;
      // a stump is not a tree and not a piece of wood. Nothing is aimed at it.
      if (n.fallen === 'stump') continue;
      if (pred && !pred(n)) continue;
      if (!sameLand(n.x, n.y)) continue;
      const d = dist2(n.x, n.y, p.x, p.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function nearestDeadFire() {
    const p = G.player;
    let best = null, bd = Infinity;
    for (const f of G.fires) {
      if (f.fuel > 0 || f.beacon) continue;
      if (!sameLand(f.x, f.y)) continue;
      const d = dist2(f.x, f.y, p.x, p.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  function nearestLitFire() {
    const p = G.player;
    let best = null, bd = Infinity;
    for (const f of G.fires) {
      if (f.fuel <= 0) continue;
      if (!sameLand(f.x, f.y)) continue;
      const d = dist2(f.x, f.y, p.x, p.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  function nearestShelter() {
    const p = G.player;
    let best = null, bd = Infinity;
    for (const s of G.shelters) {
      if (!sameLand(s.x, s.y)) continue;
      const d = dist2(s.x, s.y, p.x, p.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  const wood = () => (G.inv.log || 0) + (G.inv.stick || 0);
  // the wood he can count on to burn: in his hands, and at home the chest too
  const woodAt = () => heldNow('log') + heldNow('stick');
  // what rain put in the wood he carries is never more than the wood he has
  function clampWet() { if ((G.wetWood || 0) > 0) G.wetWood = Math.min(G.wetWood, wood()); }

  // how much grain is worth carrying. Bread takes three. Past that it is only
  // weight in his hands, and grain left standing keeps better than grain
  // carried about.
  function grainLarder() {
    return buildAt('oven') ? 6 : 3;
  }
  // the grain he has to eat: in his pockets and put away in the granary
  function grainHeld() {
    return (G.inv.grain || 0) + (G.store ? storeCount('grain') : 0);
  }
  // whether the ripe field is worth bringing in: a crop he will eat before the
  // next one is ready, or one to eat today when he is hungry and has none loose
  function cropWanted() {
    if (grainHeld() < grainLarder()) return true;
    return G.hunger < 55 && (G.inv.grain || 0) <= 0;
  }
  // What he carries past what his plans ask for. This is a measure, not a lid:
  // nothing stops him from gathering more. It is only how he weighs what he
  // has against what the island gave up for it.
  const PLENTY = {
    berry: 4, fig: 4, grain: 6, veg: 4, fish: 2, cooked: 2, dried: 2, bread: 2, stew: 1,
    seed: 4, log: 4, stick: 4, fiber: 6, stone: 6, flint: 2, tinder: 2, clay: 4, reed: 2,
    shell: 2, obsidian: 2, mushroom: 2, rope: 3, plank: 3,
  };
  function hoard() {
    const want = wantedKinds();
    const out = { wood: 0, food: 0, goods: 0, kinds: 0, held: 0, heldKinds: 0 };
    for (const k in G.inv) {
      const n = G.inv[k] || 0;
      if (n <= 0) continue;
      out.held += n;
      out.heldKinds++;
      if (want.has(k)) continue;
      const keep = PLENTY[k];
      if (keep == null || n <= keep) continue;
      const x = n - keep;
      out.kinds++;
      if (k === 'log' || k === 'stick' || k === 'plank' || k === 'rope') out.wood += x;
      else if (FOOD_KINDS.has(k)) out.food += x;
      else out.goods += x;
    }
    return out;
  }

  // In a quiet hour he weighs what he has against what it took. A full store is
  // a good thing, and a man dropped with nothing may look at it and be proud.
  // But wood was trees once, and the stumps are still out there. He is not
  // stopped from gathering. He only sees the price.
  function reckonHoard() {
    if (G.onIslet || G.time < (G.moralAt || 0)) return;
    if (G.hunger < 45 || G.thirst < 40 || G.spirit < 35) return;
    const h = hoard();
    if (!h.kinds) return;
    G.moralAt = G.time + DAY;
    const cut = G.treesCut || 0;
    if ((h.wood > 0 && cut >= 2) || (cut >= 4 && h.held >= 10)) {
      if (!G.explained['n-too-much']) {
        note('too-much', 'Look at the stumps.',
          'His arms are full, and behind him the stumps stand in the grass where a stand of trees used to be. A fire and a roof are small things to want. He did not count the trees while he was cutting them. He is counting them now. There is such a thing as enough, and he means to know where it is.', '', 40);
        think(pickOne([
          'all this wood, and all those stumps. what did i take them for?',
          'look at the trees i cut down. was it worth this pile?',
        ]));
        feel('sad', 10, 'the trees he cut');
        G.spirit = clamp(G.spirit - 4, 0, 100);
      } else {
        think(pickOne([
          'more wood than he can burn, and the stumps to show for it.',
          'he has enough. he does not need another tree.',
        ]));
      }
      return;
    }
    if (h.food + h.goods >= 4 || h.kinds >= 3 || (G.bag && h.heldKinds >= 6 && h.held >= 12)) {
      if (!G.explained['n-rich']) {
        note('rich', 'Look at all this.',
          'A full pack, a home, a fire. He was dropped on a shore with nothing, and now there is more here than one man needs for a week. There is a pride in that, and a kind of peace: a full store is a wall between him and a bad day. It is good to have enough. It is only not good to take more than enough from a place that has to live here after him.', '', 40);
        think(pickOne(['look at all this. i am not poor any more.', 'enough here for a bad day. that is worth something.']));
        feel('joy', 8, 'what he has');
        G.spirit = clamp(G.spirit + 3, 0, 100);
      } else {
        think(pickOne(['he has more than he needs. good.', 'a full pack is a good feeling.']));
      }
    }
  }
  // the first food he is willing to eat. Raw fish is only for real hunger once
  // his belly has turned on it, so the berries already in his hands are not
  // skipped over while he goes out for more.
  function anyFood() {
    for (const k of ['stew', 'bread', 'cooked', 'dried', 'veg', 'grain', 'fig', 'fish', 'berry']) {
      if ((G.inv[k] || 0) <= 0) continue;
      if (k === 'fish' && G.fishWary && G.hunger > 22) continue;
      return k;
    }
    return null;
  }
  // seed is for the next bed, not for a purse. One bed takes two; he keeps that
  // much and the rest stays in the ear where it came from.
  function seedLarder() {
    return Math.max(2, G.plots.length * 2);
  }

  // what he wants next, if it is still worth wanting
  function ambitionValid(r) {
    if (!r) return false;
    if (G.putOff && G.putOff[r.id]) return false;
    if (r.gate && !G.learned.has(r.gate)) return false;
    if (!toolOk(r) || !buildOk(r)) return false;
    if (r.tool && (G.tools[r.tool] || 0) > 0) return false;
    // an edge is only worth making while a tool he means to make still needs one
    if (r.id === 'sharp') {
      if ((G.inv.sharp || 0) > 0) return false;
      return wantedIds().some((id) => {
        const q = RECIPES.find((x) => x.id === id);
        return !!(q && q.cost && q.cost.sharp && !(q.tool && (G.tools[q.tool] || 0) > 0));
      });
    }
    if (r.bag) return !G.bag;
    // two beds feed one man. Past that the garden is a job he gave himself.
    if (r.build === 'plot') return G.plots.length < 2;
    if (r.build === 'fence') return hasBuild('plot') && !hasBuild('fence');
    if (r.build) return !hasBuild(r.build);
    if (r.id === 'rope' && (G.inv.rope || 0) > 2) return false;
    if (r.id === 'plank' && (G.inv.plank || 0) > 5) return false;
    return true;
  }

  function nextAmbition() {
    for (const id of wantedIds()) {
      const r = RECIPES.find((x) => x.id === id);
      if (ambitionValid(r)) return r;
    }
    return null;
  }

  // plans that look several steps ahead: a shelter is logs, logs are an axe,
  // an axe is a sharp stone, sticks and cord
  function planStepsFor(rec, depth) {
    depth = depth || 0;
    if (!rec || depth > 6) return [];
    const out = [];
    if (rec.needsTool && (G.tools[rec.needsTool] || 0) <= 0) {
      const tr = RECIPES.find((x) => x.tool === rec.needsTool);
      if (tr) out.push(...planStepsFor(tr, depth + 1));
    }
    if (rec.needsBuild && !hasBuild(rec.needsBuild)) {
      const br = RECIPES.find((x) => x.build === rec.needsBuild);
      if (br) out.push(...planStepsFor(br, depth + 1));
    }
    for (const k in rec.cost) {
      const missing = rec.cost[k] - heldNow(k);
      if (missing > 0) out.push(...stepsForItem(k, rec.cost[k], depth + 1));
    }
    out.push({ kind: 'craft', rec });
    return out;
  }

  function stepsForItem(item, need, depth) {
    if (depth > 6) return [];
    if (item === 'sharp') {
      if (!G.learned.has('stone')) return [];
      const sharpRec = RECIPES.find((x) => x.id === 'sharp');
      const first = heldNow('stone') >= 2 ? [] : [{ kind: 'gather', type: 'rock', item: 'stone', need: 2 }];
      return first.concat([{ kind: 'craft', rec: sharpRec }]);
    }
    if (item === 'log' && (G.tools.axe || 0) <= 0) {
      const axe = RECIPES.find((x) => x.id === 'axe');
      return planStepsFor(axe, depth + 1).concat([{ kind: 'gather', type: 'tree', item: 'log', need }]);
    }
    const craftable = RECIPES.find((r) => r.out && r.out[item]);
    if (craftable) return planStepsFor(craftable, depth + 1);
    const type = SOURCE[item];
    if (!type) return [];
    return [{ kind: 'gather', type, item, need }];
  }

  function nextStepFor(rec, depth) {
    depth = depth || 0;
    if (!rec || depth > 6) return null;
    if (rec.gate && !G.learned.has(rec.gate)) return null;
    if (rec.needsTool && (G.tools[rec.needsTool] || 0) <= 0) {
      const tr = RECIPES.find((x) => x.tool === rec.needsTool);
      return tr ? (nextStepFor(tr, depth + 1) || { kind: 'craft', rec: tr }) : null;
    }
    if (rec.needsBuild && !hasBuild(rec.needsBuild)) {
      const br = RECIPES.find((x) => x.build === rec.needsBuild);
      return br ? (nextStepFor(br, depth + 1) || { kind: 'craft', rec: br }) : null;
    }
    for (const k in rec.cost) {
      if (heldNow(k) >= rec.cost[k]) continue;
      const steps = stepsForItem(k, rec.cost[k], depth + 1);
      for (const s of steps) {
        if (s.kind === 'gather') {
          if ((G.inv[s.item] || 0) < (s.need || 1)) return s;
        } else {
          return nextStepFor(s.rec, depth + 1) || s;
        }
      }
      return null;
    }
    return { kind: 'craft', rec };
  }

  function gatherNodeFor(step) {
    // a tree the wind put down is wood he can take without an edge
    if (step.type === 'tree' && (G.tools.axe || 0) <= 0) {
      return nearestNodeOfType('tree', 5000, (n) => n.fallen === 'trunk');
    }
    return nearestNodeOfType(step.type, 5000);
  }

  function goToNode(n) {
    G.plan = { kind: 'node', target: n, arrive: nodeArrive(n), t: 0, bestD: Infinity, stuck: 0 };
  }

  // a known place he means to go back to, which is not the same as a find he has
  // not met. The first meeting is still only ever by turning up.
  function goToMarks(n) {
    G.plan = { kind: 'marks', target: n, arrive: nodeArrive(n), t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToGrave(n) {
    G.plan = { kind: 'grave', target: n, arrive: nodeArrive(n), t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToShell(n) {
    G.plan = { kind: 'shell', target: n, arrive: nodeArrive(n), t: 0, bestD: Infinity, stuck: 0 };
  }

  // the bar has two ends, and one of them is on the far shore. He walks to the
  // near end first, because the sea on either side is still the sea.
  function goToBar(end, cross) {
    G.plan = { kind: 'bar', target: end, cross: !!cross, arrive: 26, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToFire(f, kind) {
    G.plan = { kind: kind || 'fire', target: f, arrive: 56, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToShelter(s) {
    G.plan = { kind: 'shelter', target: s, arrive: 54, t: 0, bestD: Infinity, stuck: 0 };
  }

  // walking home for a day of rest. It is not sleep: he only means to get
  // under his own roof and stay there.
  function goToRoof(s) {
    G.plan = { kind: 'roof', target: s, arrive: 34, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToStructure(s, kind) {
    G.plan = { kind: kind || 'structure', target: s, arrive: 46, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToPlot(pl) {
    G.plan = { kind: 'plot', target: pl, arrive: 38, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToSite(site, rec) {
    G.pendingRec = rec;
    G.plan = { kind: 'site', target: site, arrive: 26, t: 0, bestD: Infinity, stuck: 0 };
  }

  function pursue(rec) {
    // what he needs for a recipe he takes from the store when he is home.
    // Done before the walk, so a build away from home carries what it needs.
    if (rec && rec.cost && atHome() && G.store && !hasCost(rec.cost)) takeFromStore(rec.cost);
    const step = nextStepFor(rec);
    if (!step) return false;
    if (step.kind === 'craft') {
      const make = step.rec;
      G.ambition = rec;
      if (make.cost && atHome() && !hasCost(make.cost)) takeFromStore(make.cost);
      if (make.build) {
        const site = siteFor(make.build);
        if (site && !sameLand(site.x, site.y)) return false;
        if (site && Math.hypot(site.x - G.player.x, site.y - G.player.y) > 48) {
          say('finding ground for a ' + (BUILDS[make.build] || { label: 'build' }).label);
          G.pendingSite = site;
          goToSite(site, make);
          return true;
        }
      }
      say(CRAFTING_WORD[make.id] || ('making ' + make.name.toLowerCase()));
      G.autoPause = 0.4;
      craft(make);
      return true;
    }
    const node = gatherNodeFor(step);
    if (!node) return false;
    G.ambition = rec;
    say('gathering ' + ITEMS[step.item].name);
    goToNode(node);
    return true;
  }

  // a thing he holds all the pieces of, but has never put together
  function unknownRecipe() {
    for (const r of RECIPES) {
      if (!r.gate || G.learned.has(r.gate)) continue;
      if (!canPay(r.cost)) continue;
      if (G.time < (G.tries[r.id] || 0)) continue;
      // a fire is not a thing to own twice. The one he has, lit or out, is his.
      if (r.id === 'fire' && G.fires.length) continue;
      return r;
    }
    return null;
  }

  function costWords(rec) {
    return Object.keys(rec.cost).map((k) => rec.cost[k] + ' ' + ITEMS[k].name).join(' and ');
  }

  function tryRecipe(rec) {
    G.tries[rec.id] = G.time + 55;
    say('testing ' + costWords(rec));
    think('what if these go together?');
    note('try-recipe', 'He tries something.', costWords(rec) + ', arranged in a way he has not tried before.', '', 45, 'testing it');
    startAction(1.7, 'experimenting', () => {
      if (Math.random() < 0.62) {
        learn(rec.gate);
        if (canPay(rec.cost)) craft(rec);
      } else {
        think('not yet.');
      }
    });
  }

  function nearestNovel() {
    const p = G.player;
    let best = null, bd = 1250 * 1250;
    for (const n of G.nodes) {
      if (n.dead || !isNovel(n)) continue;
      // a thing that just refused him can wait. Staring at fish he cannot catch
      // is not curiosity, it is a man stuck.
      if (G.probes[n.type] && G.time < G.probes[n.type]) continue;
      if (!sameLand(n.x, n.y)) continue;
      const d = dist2(n.x, n.y, p.x, p.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function reflect() {
    // a quiet hour by the fire is when the tools get looked after
    if (mendTools()) { G.reflectNext = G.time + mr(20, 35); return; }
    // the fire is where he sits with nothing to do, and the map is in his pack.
    // This is the evening the paper gets read, if the hour is right.
    if (readOwnMap()) { G.reflectNext = G.time + mr(28, 48); return; }
    if (G.time < G.reflectNext) {
      say('sitting by the fire');
      G.autoPause = 2.2;
      return;
    }
    G.reflectNext = G.time + mr(28, 48);
    G.autoPause = mr(4.5, 7);
    say('thinking by the fire');
    const amb = G.ambition || nextAmbition();
    const lines = [];
    if (amb) lines.push('he still wants to ' + amb.name.toLowerCase() + '.');
    const spoken = placeThought();
    if (spoken) lines.push(spoken);
    const h = hoard();
    if ((G.treesCut || 0) >= 2 && h.wood > 0) {
      lines.push(pickOne([
        'he cut those trees, and here is the wood. he should remember the stumps.',
        'it is good to have enough. he is not sure this is only enough.',
      ]));
    } else if (h.kinds || h.food + h.goods >= 4) {
      lines.push(pickOne([
        'look at all this. he is not poor any more.',
        'a full pack and a fire. it is good to have enough for a bad day.',
      ]));
    } else {
      lines.push(pickOne([
        'it all fits together, somewhere.',
        'tomorrow he will need more wood.',
        'the island is not angry. it is only indifferent.',
        'he is getting better at being alive.',
      ]));
    }
    think(pickOne(lines));
  }

  function explore() {
    const p = G.player;
    for (let i = 0; i < 26; i++) {
      const a = mr(0, TAU);
      const r = mr(520, 1150);
      const x = p.x + Math.cos(a) * r;
      const y = p.y + Math.sin(a) * r;
      if (x < 90 || y < 90 || x > WORLD_W - 90 || y > WORLD_H - 90) continue;
      const t = terrainAt(x, y);
      if (t !== 'grass' && t !== 'sand') continue;
      if (!sameLand(x, y)) continue;
      say('seeing what is over there');
      G.plan = { kind: 'wander', target: { x, y }, arrive: 30, t: 0, bestD: Infinity, stuck: 0 };
      think(pickOne(['hm.', 'where now?', 'the sea is big.', 'further.']));
      return;
    }
    say('looking around');
    G.autoPause = 1.4;
  }

  // A want that will not move does not hold him for ever. If the same want is
  // still the next one after three days with nothing new learned, built, found
  // or said, he lets it go and the stone can call him again. It is not a roll:
  // it is only patience running out on a thing that will not come right, and it
  // keeps a run from standing still for ever.
  const STALL_SECS = 900;
  function progressNow() {
    let tools = 0;
    for (const k in G.tools) if ((G.tools[k] || 0) > 0) tools++;
    return {
      learn: G.learned.size, build: G.structures.length, plots: G.plots.length,
      tools: tools, bag: G.bag ? 1 : 0, names: Object.keys(G.names || {}).length,
      met: Object.keys(G.met || {}).length, told: Object.keys(G.explained || {}).length,
      marks: (G.graveGift ? 1 : 0) + (G.isletMark ? 1 : 0) + (G.self ? 1 : 0) +
        (G.crab && G.crab.friend ? 1 : 0) + (G.crabShell ? 1 : 0),
    };
  }
  function stallWatch() {
    const want = (G.ambition && ambitionValid(G.ambition)) ? G.ambition : nextAmbition();
    if (!want) { G.stall = null; return; }
    const pr = progressNow();
    if (!G.stall || G.stall.id !== want.id) { G.stall = { id: want.id, at: G.time, pr: pr }; return; }
    let moved = false;
    for (const k in pr) {
      if (pr[k] > (G.stall.pr[k] || 0)) moved = true;
      G.stall.pr[k] = pr[k];
    }
    if (moved) { G.stall.at = G.time; return; }
    if (G.time - G.stall.at < STALL_SECS) return;
    // patience has run out on this one
    if (!G.putOff) G.putOff = {};
    G.putOff[want.id] = 1;
    if (G.ambition && G.ambition.id === want.id) G.ambition = null;
    G.stall = null;
    think('that one will not come right. let it go.');
    saveRunSoon();
  }

  function deliberate() {
    const p = G.player;
    const night = nightAmount(G.dayFrac) > 0.5;
    if (G.ambition && !ambitionValid(G.ambition)) G.ambition = null;
    stallWatch();

    const fire = nearestLitFire();
    const sea = seaCraft();

    // a fire that went out is not gone. Ashes, a stick, and it is back. He goes
    // back to the one he has instead of starting another somewhere else.
    if (!fire) {
      const ash = nearestDeadFire();
      if (ash && ((ash.banked || 0) > 0 || woodAt() > 0) && ((G.inv.fish || 0) > 0 || G.cold)) {
        say((ash.banked || 0) > 0 ? 'the coals are still there' : 'the fire went out');
        return goToFire(ash, 'feed');
      }
    }

    // the body has the first word
    if (G.thirst < 50) {
      // a well that has run low is a walk with nothing at the end of it. When it
      // is getting thin he goes to the pool, and the sky can fill the well later.
      const well = buildAt('well');
      if (well && !G.onIslet && (well.water == null || well.water > 0.2)) { say('the well is closer than ' + placeWord('pool', 'the pool')); return goToStructure(well, 'structure'); }
      // warm water he has already come across is his to use. One he has not met
      // is only a shape on the ground, and he does not set out to look for it.
      const pond = nearestNodeOfType('pond', 6000) ||
        (G.met.spring ? nearestNodeOfType('spring', 6000) : null);
      if (pond) {
        const poolName = G.names && G.names.pool ? placeWord('pool', 'the pool') : '';
        say(pond.type === 'pond' && poolName ? 'a drink from ' + poolName : 'his mouth is dry');
        return goToNode(pond);
      }
    }

    let food = anyFood();

    // a rack in his own yard is for keeping fish, not for eating today. It has
    // the first word on a raw fish in his hand: one he is not hungry enough to
    // eat now goes up to dry, and a fish he went out to catch for it goes up
    // even if he got hungry on the way.
    if (rackAsk()) return;
    if (G.hunger < 70 && heldNow('fish') > 0 && fire) {
      const hearth = buildAt('hearth');
      if (hearth && heldNow('veg') > 0) { say('there is a stew in this'); return goToStructure(hearth, 'structure'); }
      say('fish, and a fire');
      return goToFire(fire);
    }
    if (G.hunger < 60 && food) {
      say(G.hunger < 30 ? 'very hungry' : 'a little hungry');
      eat(food);
      G.autoPause = 1.6;
      return;
    }
    if (G.hunger < 60 && heldNow('grain') >= 3 && buildAt('oven')) {
      say('grain, and an oven');
      return goToStructure(buildAt('oven'), 'structure');
    }
    if (G.hunger < 48 && !food) {
      // raw fish is not food to a wary belly. He fishes only when he will eat
      // what he catches, and otherwise looks for something wild he will eat.
      const willFish = !G.fishWary || G.hunger <= 22;
      if (willFish && ((G.tools.spear || 0) > 0 || (G.tools.rod || 0) > 0)) {
        const spot = nearestNodeOfType('fish', 5000);
        if (spot) { say('the shallows have fish in them'); return goToNode(spot); }
      }
      const bush = nearestNodeOfType('bush', 5000) || nearestNodeOfType('wheat', 5000);
      if (bush) { say('looking for something to eat'); return goToNode(bush); }
    }

    // nothing keeps him from what he gathers. In a quiet hour he looks at what
    // he has and weighs it against what the island gave up for it.
    reckonHoard();

    // his hands are full and the island keeps offering him things. That is the
    // moment the bag stops being an idea.
    if (!G.bag && G.time < (G.carryFullUntil || 0)) {
      const bagRec = RECIPES.find((r) => r.id === 'bag');
      if (bagRec && pursue(bagRec)) return;
    }

    // the last day he asked for: the things he made, the view he named, the
    // fire and a meal. Ordinary work can wait. New work calls the day off.
    if (lastDayRound()) return;

    // the garden asks for very little, but it does ask
    if (!G.onIslet) {
      const ripe = G.plots.find((pl) => pl.ripe);
      // grain in the field keeps. He only brings in a crop he will eat before
      // the next one is ready, which is the whole difference between a garden
      // and a habit. Grain he has put away counts as grain he has.
      if (ripe && cropWanted()) {
        say('the garden has come in'); return goToPlot(ripe);
      }
      const dead = G.plots.find((pl) => pl.failed);
      if (dead) { say('something is wrong with the garden'); return goToPlot(dead); }
      if (G.learned.has('soil')) {
        const wrong = G.plots.find((pl) => !pl.ripe && !pl.checked && soilAt(pl.x, pl.y) < SOIL_GOOD);
        if (wrong) { say('this bed is in the wrong place'); return goToPlot(wrong); }
      }
      if ((G.tools.bucket || 0) > 0) {
        const dry = G.plots.find((pl) => pl.water < 0.24 && !pl.ripe);
        if (dry) { say('watering the garden'); return goToPlot(dry); }
      }
    }

    // a quiet hour by the fire or under his own roof is when the edge goes
    // back to the pale stone
    if (mendTools()) return;

    // and when the wind has moved what he made, a quiet hour sets it right
    if (mendBroken()) return;

    // in a quiet hour at home he sets down what he is not carrying for the day
    if (stowStore()) return;

    // with the day's needs met, what is left is for the place. He does not set
    // out for it: he is already there, and the place is what asks.
    if (placeGift()) return;

    // when he is frightened he does not wander. He goes back to the light.
    // A torch in his hand is light enough, so while it burns he walks on.
    if (G.spooked && G.time >= (G.torchUntil || 0)) {
      const light = nearestLitFire();
      if (light && dist2(p.x, p.y, light.x, light.y) > 170 * 170) {
        say('not out here. back to the light.');
        return goToFire(light);
      }
      // and having got there he stays a while. A frightened man does not run out
      // into the dark again the moment he has stopped running.
      if (night && light) {
        if (light.fuel < 120 && woodAt() > 0) { say('keeping the fire up'); return goToFire(light, 'feed'); }
        say(pickOne(['sitting close to the fire', 'watching the dark from the fire side']));
        G.autoPause = mr(3, 5.5);
        return;
      }
    }

    // he has come back cold and stays until he is warm through. Going straight
    // back out is how a night turns into a treadmill.
    if (night && G.time < (G.warmUntil || 0)) {
      if (fire && fire.fuel < 120 && woodAt() > 0) { say('keeping the fire up'); return goToFire(fire, 'feed'); }
      say(pickOne(['warming his hands', 'hunched close to the fire', 'getting the cold out of him']));
      G.autoPause = mr(3.5, 6);
      return;
    }

    // then the cold
    if (G.cold) {
      if (fire) {
        const warm = dist2(fire.x, fire.y, p.x, p.y) < 200 * 200;
        if (!warm) { say('cold — back to the fire'); return goToFire(fire); }
        if (fire.fuel < 85 && woodAt() > 0) { say('keeping the fire alive'); return goToFire(fire, 'feed'); }
        if (G.spirit < 92) { say('warm enough to sleep by the fire'); return sleep(); }
        say('warming his hands');
        G.autoPause = 2.4;
        return;
      }
      const shelter = nearestShelter();
      if (shelter) { say('somewhere out of the wind'); return goToShelter(shelter); }
      // the fire he had is not gone, only out. He walks to the ashes.
      const dead = nearestDeadFire();
      if (dead && (woodAt() > 0 || (dead.banked || 0) > 0)) { say('back to the fire, and wood into it'); return goToFire(dead, 'feed'); }
      const fireRec = RECIPES.find((r) => r.id === 'fire');
      if (fireRec && pursue(fireRec)) return;
      say('cold');
    }

    // and rest, in the best bed he has
    if (night) {
      // a dry night by a lit fire, with a roof or a seat, is worth staying up
      // for: he feeds the fire, looks up at the sky, thinks back on the day.
      // The crab stays as long as he does. He goes to bed when the fire gets
      // low or the night gets late.
      if (fire && dist2(fire.x, fire.y, p.x, p.y) < 210 * 210 && nightFireStayOk(fire)) {
        if (fire.fuel < 120 && woodAt() > 0) { say('keeping the fire up'); return goToFire(fire, 'feed'); }
        if (fire.fuel < 60) {
          say('lying down by the fire');
          sleep();
          G.autoPause = 1.2;
          return;
        }
        G.sitUntil = G.time + mr(7, 11);
        say(pickOne(['sitting by the fire', 'looking up at the sky', 'thinking by the fire']));
        return reflect();
      }
      const bed = buildAt('bed');
      const shelter = nearestShelter();
      if (bed && !G.onIslet && (G.spirit < 80 || G.dayFrac > 0.87)) { say('bed, and sleep'); return goToStructure(bed, 'structure'); }
      if (shelter && !G.onIslet && (G.spirit < 72 || G.dayFrac > 0.87)) { say('sleepy'); return goToShelter(shelter); }
      // no roof yet: a fire and a dry patch are still somewhere to lie down.
      // He does not wait to be exhausted. It gets properly dark, he is warm, and
      // he lies down where he is, which is how the first people slept.
      if (fire && !G.onIslet && dist2(fire.x, fire.y, p.x, p.y) < 210 * 210 &&
          (G.spirit < 78 || nightAmount(G.dayFrac) > 0.75)) {
        say('lying down by the fire');
        sleep();
        G.autoPause = 1.2;
        return;
      }
      if (G.spirit < 30 && !G.cold) { say('he can barely keep his eyes open'); sleep(); G.autoPause = 1.2; return; }
    }

    // a grey sky is a warning he learned to read: the round before the rain
    if (skyWork()) return;

    // and once the sky has cleared, the coals he closed down come back up:
    // nothing is spent on it, and the fire he kept is his fire again
    if (!fire && !G.onIslet && G.weather.kind === 'clear') {
      const closed = G.fires.find((q) => q.fuel <= 0 && (q.banked || 0) > 0 && !q.beacon && sameLand(q.x, q.y));
      if (closed) { say('opening the fire up again'); return goToFire(closed, 'fire'); }
    }

    // once he knows what the sky means, a squall is a thing he can get out of
    if (G.learned.has('sky') && G.weather.kind === 'storm' && !G.onIslet && !indoorNow()) {
      const shelter = nearestShelter();
      if (shelter) {
        // a roof is a roof. A hut is in the same list as the lean-to, and it
        // keeps more of the weather off, so it is worth a longer walk.
        const d = dist2(p.x, p.y, shelter.x, shelter.y);
        const reach = shelter.hut ? 1500 : 1100;
        if (d > 200 * 200 && d < reach * reach) {
          say('the sky said it was coming');
          return goToShelter(shelter);
        }
      }
    }

    // the post on the far shore is the one thing he and another man have both
    // counted. He goes back to add his own mark, which is a reason to cross
    // that is not awe and not black glass.
    if (G.onIslet && G.met.marks === 1 && !G.isletMark) {
      const post = nearestNodeOfType('marks', 4000);
      if (post) { say('the post on the far shore'); return goToMarks(post); }
    }
    if (!G.onIslet && sea && G.met.marks === 1 && G.day >= 2 && G.time > (G.lastCross || 0)) {
      G.lastCross = G.time + 300;
      say('back to the other shore');
      return goToStructure(sea, 'voyage');
    }

    // The sea steps back once a day, and for that hour the far shore is a walk.
    // He takes it only when there is a reason on the other side. When he went
    // out on a raft and the tide is out, he may as well walk back with dry feet.
    if (!G.onIslet && barDry() && G.day >= 2) {
      const reason = G.seenIslet ||
        (G.learned.has('obsidian') && G.day >= 3 && (G.inv.obsidian || 0) < 2);
      if (reason && G.time > (G.lastCross || 0) &&
          dist2(p.x, p.y, SANDBAR.home.x, SANDBAR.home.y) < 1200 * 1200) {
        G.lastCross = G.time + 260;
        say('the sea has stepped back');
        return goToBar(SANDBAR.home, true);
      }
    }
    if (G.onIslet && !sea && barDry() && G.time > (G.lastCross || 0) &&
        (G.thirst < 40 || night || (G.inv.obsidian || 0) > 0)) {
      G.lastCross = G.time + 200;
      say('the tide is out');
      return goToBar(SANDBAR.far, false);
    }

    // the far shore is a question he has not answered yet
    if (sea && !G.seenIslet && !G.onIslet && G.day >= 2) {
      say('there is a shape on the horizon');
      return goToStructure(sea, 'voyage');
    }
    // on the far shore, the black glass he came across for: he breaks off the
    // seam nearest him when his hands have room for it, and turns for home
    // with what he came for
    if (G.onIslet && G.learned.has('obsidian') && (G.inv.obsidian || 0) < 2 && roomFor('obsidian')) {
      const glass = nearestNodeOfType('obsidian', 5000);
      if (glass) { say('the black glass underfoot'); return goToNode(glass); }
    }
    if (G.onIslet && sea && (G.thirst < 32 || night || (G.inv.obsidian || 0) >= 2)) {
      say('the crossing home');
      voyage();
      return;
    }
    if (G.onIslet && !sea) {
      if (G.thirst < 34) {
        const pond = nearestNodeOfType('pond', 4000);
        if (pond) { say('there is water on this shore too'); return goToNode(pond); }
      }
      if (night) { sleep(); G.autoPause = 1.2; return; }
    }

    // the other sailor's grave is only a thing he passes, until the sum is known
    // and he has a small thing to leave. Not a plan, and not a find.
    if (graveOffering()) return;

    // the crab is not on any list. If it is nearby and he is still, it may
    // wander over; if he walks at it, it leaves. That is the whole arrangement.

    // the stone, once he is worth counting. The first time the count is full he
    // goes up to see whether the door is for him. After that the stone does not
    // call him: he climbs back to it only when nothing on the island is left
    // half done, and then the door is his to answer.
    const mono = G.nodes.find((n) => n.type === 'monolith');
    if (mono && !G.left) {
      const close = dist2(mono.x, mono.y, p.x, p.y) < 1500 * 1500;
      const ready = countLearned() >= ENDING_AT && G.day >= 2;
      const wants = ready ? unfinishedBusiness(false) : [];
      // new business re-arms the one more day he is allowed to ask for, and
      // calls off a last day that has not happened yet. A recipe he could try
      // is small enough to wait: it neither calls off the day nor keeps him
      // from the door.
      if (wants.length) { G.oneMore = false; G.lastDay = null; }
      // the morning after the last day he climbs the hill and steps through
      const dawn = !!(G.lastDay && G.lastDay.morning && !wants.length && ready &&
        G.dayFrac >= 0.22 && G.dayFrac < 0.80);
      const called = ready && (dawn || (!G.lastDay &&
        (!G.stoneAsked || (!wants.length && G.time >= G.stoneCd))));
      if (called || (!G.learned.has('monolith') && countLearned() >= 5 && close)) {
        const stoneName = G.names && G.names.stone;
        say(dawn ? placeWord('stone', 'the hill') + ', and the door'
          : stoneName ? 'back to ' + placeWord('stone', 'the hill') + ', where it hums'
            : 'something on the hill is humming');
        return goToNode(mono);
      }
    }

    // a tree the wind put down will not wait for an axe. If he is short of wood
    // and a trunk is lying within reach, he takes what is on the ground.
    if (!G.onIslet && woodAt() < 3 && G.time > (G.fallTaken || 0)) {
      const trunk = nearestNodeOfType('tree', 900, (n) => n.fallen === 'trunk');
      if (trunk) {
        G.fallTaken = G.time + 140;
        say('wood on the ground');
        return goToNode(trunk);
      }
    }

    // an ambition: something he has decided he wants
    const amb = G.ambition || nextAmbition();
    if (amb && pursue(amb)) return;

    // the black glass on the far shore is for a day when nothing at home is
    // waiting to be made. His hands must have room to carry it.
    if (sea && !G.onIslet && G.day >= 3 && (G.inv.obsidian || 0) < 2 && G.learned.has('obsidian') &&
        roomFor('obsidian') && G.time > (G.lastCross || 0)) {
      G.lastCross = G.time + 260;
      say('the black glass is over there');
      return goToStructure(sea, 'voyage');
    }

    // something he can lay his hands on but has never put together
    const unknown = unknownRecipe();
    if (unknown) { tryRecipe(unknown); return; }

    // what he believes about the shallows decides what he does there. While he
    // still thinks a quick hand is enough he tries the hand; once he knows it is
    // the reach, he comes back with the point.
    const fishClaim = beliefClaim('fish');
    if (!G.learned.has('fish') && fishClaim && !night && !G.onIslet &&
        (fishClaim !== 'spear' || (G.tools.spear || 0) > 0) &&
        !(G.probes.fish && G.time < G.probes.fish)) {
      const spot = nearestNodeOfType('fish', 1600);
      if (spot) {
        say(fishClaim === 'hands' ? 'trying his hand in the shallows' : 'trying the point in the shallows');
        return goToNode(spot);
      }
    }

    // curiosity, mostly
    const strange = nearestNovel();
    if (strange) { say('wondering about ' + shortLabel(strange)); return goToNode(strange); }

    if (night && fire && dist2(fire.x, fire.y, p.x, p.y) < 230 * 230) return reflect();

    // nothing pressing and nobody needing him: he takes the walk to his view
    if (placeViewWalk()) return;

    explore();
  }

  // ---------------------------------------------------------------- working by the sky
  // Once he has watched the sky and learned its order, a grey spell gone on a
  // while is not weather to him: it is time to put things away. He does not set
  // out for any of this and none of it is on his list of wants. It is the same
  // reading he already does when a squall sends him in.
  function rainSoon() {
    if (!G.learned.has('sky') || G.asleep || G.onIslet) return false;
    const w = G.weather;
    if (!w) return false;
    if (w.kind === 'storm') return true;
    // the grey has to have gone on a while before he trusts it
    return w.kind === 'cloud' && (w.t || 0) > 14;
  }

  // The round before the rain: the fish off the rack, the dry wood into the
  // chest, and the open fire closed down. He does only what is still left out.
  function skyWork() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan) return false;
    if (!rainSoon() || G.cold || G.fear > 0.5) return false;
    if (nightAmount(G.dayFrac) > 0.55) return false;
    // one round for each grey spell: each thing is put away once, and not over
    // and over while the sky stays grey
    const spell = Math.round(G.time - (G.weather.t || 0));
    if (G.skySpell !== spell) { G.skySpell = spell; G.skyDone = {}; }
    const done = G.skyDone || (G.skyDone = {});
    const p = G.player;
    // the fish on the rack. It is in his own yard, often right beside the chest
    // he is walking to, so there is no distance to keep him from it.
    if (!done.rack) {
      const rack = buildAt('rack');
      if (rack && (rack.dried || 0) > 0 && sameLand(rack.x, rack.y) && makeRoom('dried')) {
        done.rack = 1;
        say('the fish off the rack before the rain');
        goToStructure(rack, 'sky-rack');
        return true;
      }
    }
    // the dry wood under cover
    if (!done.wood) {
      const chest = buildAt('chest');
      if (chest && sameLand(chest.x, chest.y) && wood() - (G.wetWood || 0) > 1) {
        done.wood = 1;
        say('the dry wood in, out of the wet');
        goToStructure(chest, 'sky-wood');
        return true;
      }
    }
    // the fire he left in the open, closed down
    if (!done.fire) {
      let open = null, bd = Infinity;
      for (const f of G.fires) {
        if (f.beacon || f.hearth || f.fuel <= 0) continue;
        if (roofOver(f.x, f.y) || !sameLand(f.x, f.y)) continue;
        const d = dist2(f.x, f.y, p.x, p.y);
        if (d < bd) { bd = d; open = f; }
      }
      if (open) {
        done.fire = 1;
        say('closing the fire down before the rain');
        G.plan = { kind: 'sky-fire', target: open, arrive: 56, t: 0, bestD: Infinity, stuck: 0 };
        return true;
      }
    }
    return false;
  }

  // the fish that has dried comes off the rack into his hands
  function clearRack(r) {
    const n = (r && r.dried) || 0;
    if (n <= 0) return;
    if (!makeRoom('dried')) return;
    r.dried = 0;
    addItem('dried', n);
    refreshPockets();
    saveRunSoon();
    note('rack-in', 'Off the rack.', 'He takes the dried fish down before the weather can get to it, and it goes into his hands, safe and kept.', '', 40, 'the fish is in');
  }

  // the dry wood he is not burning today goes into the chest, which keeps it
  // out of the weather. One piece stays in his hand for the fire.
  function stowDryWood(b) {
    if (!b || b.type !== 'chest') return;
    const n = Math.floor(wood() - (G.wetWood || 0)) - 1;
    if (n <= 0) return;
    startAction(1.0, 'putting the dry wood under cover', () => {
      if (!G.store) G.store = emptyStore();
      let left = Math.min(n, wood());
      let moved = 0;
      for (const k of ['stick', 'log']) {
        const q = Math.min(left, G.inv[k] || 0);
        if (q <= 0) continue;
        G.inv[k] -= q;
        G.store.chest[k] = (G.store.chest[k] || 0) + q;
        left -= q;
        moved += q;
      }
      if (!moved) return;
      clampWet();
      refreshPockets();
      refreshCraft();
      refreshJournal();
      saveRunSoon();
      note('wood-in', 'The dry wood under cover.', 'He puts the wood he is not burning today into the chest, where the rain cannot get at it. A dry stick is a whole stick.', '', 40, 'the wood is under cover');
    });
  }

  // A rack in his own yard is for keeping fish, not for eating today. What has
  // dried stays on it: it comes in only when he is hungry and has nothing else
  // to eat, so most of the time it is the grey sky that brings it in. A fish
  // he is not hungry enough to eat goes up while there is room on the rack, and
  // with the rack short and the day's eating answered, he fishes one to hang.
  function rackAsk() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan || G.onIslet || G.cold) return false;
    if (nightAmount(G.dayFrac) > 0.55) return false;
    const rack = buildAt('rack');
    if (!rack || !sameLand(rack.x, rack.y)) return false;
    // what has dried waits on the rack until he needs it: hungry, with nothing
    // else in his hands to eat
    if ((rack.dried || 0) > 0 && G.hunger < 48 && !anyFood()) {
      if (!makeRoom('dried')) return false;
      say('the fish on the rack is dry');
      goToStructure(rack, 'rack');
      return true;
    }
    if (rainSoon()) return false;
    if (G.weather.kind === 'rain' || G.weather.kind === 'storm') return false;
    // three fish is a kept larder, not a heap: no more go on the rack
    if ((rack.dried || 0) + (rack.drying || 0) >= 3) return false;
    // a raw fish in hand goes up on it: one he does not need for today's
    // supper, or one he just went out and caught for the rack
    if ((G.inv.fish || 0) > 0) {
      if (G.hunger < 60 && !(G.time < (G.rackFor || 0))) return false;
      G.rackFor = 0;
      say('hanging a fish to keep');
      goToStructure(rack, 'rack');
      return true;
    }
    // with the day's eating answered and the rack short, he fishes one to hang.
    // He remembers what the errand was for, so a long walk does not turn the
    // fish into his supper on the way back.
    if (G.hunger < 60) return false;
    if (G.time < (G.rackFishAt || 0)) return false;
    if ((G.tools.spear || 0) <= 0 && (G.tools.rod || 0) <= 0) return false;
    const spot = nearestNodeOfType('fish', 5000);
    if (!spot) return false;
    G.rackFishAt = G.time + 300;
    G.rackFor = G.time + 240;
    say('fishing for the rack');
    goToNode(spot);
    return true;
  }

  function feedFire(f) {
    // a fire closed down under ash is opened first, and costs no wood to wake
    if (f.fuel <= 0 && (f.banked || 0) > 0) {
      startAction(0.9, 'opening the fire up', () => {
        openFire(f);
        burst(f.x, f.y - 10, '#f2a65a', 10, 50);
      });
      return true;
    }
    if (woodAt() <= 0) return false;
    startAction(0.6, 'feeding the fire', () => {
      if (!burnWood(f, 95)) return;
      fireKept();
    });
    return true;
  }

  // A fire that is closed down has no flame. The coals are drawn together under
  // ash: no wind can take them and rain does not reach them, and the wood the
  // fire has not yet eaten is still in them when he opens it again.
  function openFire(f) {
    f.fuel = Math.min(f.maxFuel, f.banked || 0);
    f.banked = 0;
  }

  function bankFire(f) {
    if (!f || f.fuel <= 0 || f.beacon || f.hearth) return false;
    startAction(1.2, 'closing the fire down', () => {
      f.banked = Math.min(f.maxFuel, (f.banked || 0) + f.fuel);
      f.fuel = 0;
      burst(f.x, f.y - 6, '#9aa39c', 12, 46);
      note('fire-closed', 'The fire is closed down.', 'He draws the coals together and covers them in ash. There is no flame for the weather to find, and the heart of the fire waits under the grey until he opens it again.', 'the fire is closed down', 45);
      think('let it come.');
      saveRunSoon();
    });
    return true;
  }

  // one piece of wood into a fire: from his hands, or out of the chest when he
  // is home and his hands are empty. Wood that rain got into gives half.
  function burnWood(f, base) {
    if (wood() <= 0 && atHome() && G.store) {
      if ((G.store.chest.log || 0) > 0) takeFromStore({ log: 1 });
      else if ((G.store.chest.stick || 0) > 0) takeFromStore({ stick: 1 });
    }
    if (wood() <= 0) return false;
    const wet = (G.wetWood || 0) > 0;
    if ((G.inv.log || 0) > 0) takeItem('log', 1); else takeItem('stick', 1);
    if (wet) G.wetWood = Math.max(0, (G.wetWood || 0) - 1);
    f.fuel = Math.min(f.maxFuel, f.fuel + (wet ? Math.round(base * 0.45) : base));
    burst(f.x, f.y - 10, wet ? '#a7b4b0' : '#f2a65a', wet ? 11 : 8, 50);
    if (wet) note('wet-wood', 'Wet wood.', 'It hisses and smokes in the flames and gives half of what a dry stick gives. The rain got into the wood he was carrying.', '', 40, 'wet wood');
    return true;
  }

  // he fed one and it lived. That is the understanding.
  function fireKept() {
    if (G.learned.has('fire')) return;
    if (beliefOf('fire').claim !== 'fuel') return;
    if (!learn('fire')) return;
    toast('It comes back.', 'Wood, and attention, and the flame picks itself up. A fire is not made once. It is kept.');
    feel('joy', 7, 'the fire came back');
  }

  function finishPlan() {
    const kind = G.plan.kind;
    const target = G.plan.target;
    const cross = G.plan.cross;
    const why = G.plan.why;
    G.plan = null;
    G.autoPause = mr(0.5, 1.1);
    if (kind === 'node') interactNode(target);
    else if (kind === 'marks') cutOwnMark(target);
    else if (kind === 'grave') setGraveGift(target);
    else if (kind === 'shell') harvestNode(target, 'shell', 1, 0.35, 'collecting');
    else if (kind === 'fire') interactFire(target);
    else if (kind === 'feed') feedFire(target);
    else if (kind === 'shelter') sleep();
    else if (kind === 'roof') { /* home for the day; the rest goes on from here */ }
    else if (kind === 'structure') interactStructure(target);
    else if (kind === 'plot') interactPlot(target);
    else if (kind === 'store') stowAt(target);
    else if (kind === 'rack') interactRack(target);
    else if (kind === 'sky-rack') clearRack(target);
    else if (kind === 'sky-wood') stowDryWood(target);
    else if (kind === 'sky-fire') bankFire(target);
    else if (kind === 'mend') mendStructure(target);
    else if (kind === 'site') { const rec = G.pendingRec; G.pendingRec = null; if (rec) craft(rec); }
    else if (kind === 'voyage') voyage();
    else if (kind === 'bar') {
      // the crossing is two legs: the near end, and then the other shore. If the
      // sea came back while he walked the beach, the second leg is not there.
      if (barDry()) {
        if (cross && target === SANDBAR.home) goToBar(SANDBAR.far, true);
        else if (!cross && target === SANDBAR.far) goToBar(SANDBAR.home, false);
      }
    }
    else if (kind === 'trail') think('it knows the way home now.');
    else if (kind === 'view') {
      const view = G.names && G.names.view;
      if (view) {
        sitFor(mr(5.5, 8), 'sitting at ' + view.n.toLowerCase());
        markDay('view', 4, 'i walked out to ' + view.n.toLowerCase() + ' and sat a while.');
      }
    }
    else if (kind === 'lastview') {
      const view = G.names && G.names.view, L = G.lastDay;
      if (view && L && !L.sat) {
        L.sat = true;
        sitFor(mr(8, 11), 'sitting at ' + view.n.toLowerCase());
        think('one last look at ' + view.n.toLowerCase() + '.');
        saveRunSoon();
      }
    }
    else if (kind === 'laststop') {
      const L = G.lastDay;
      if (L && target.key && L.stops.indexOf(target.key) < 0) L.stops.push(target.key);
      const line = LAST_STOP_THOUGHT[target.key];
      if (line) think(line);
      G.autoPause = mr(2.2, 3.4);
      saveRunSoon();
    }
    else if (kind === 'wander') think(pickOne(['hm.', 'further.', 'here, maybe.']));
    else if (kind === 'look') {
      // he went where the paper said, and now he stands and looks at it. The
      // water is the one with something to say: it was that close all along.
      if (why === 'water') {
        think('it was that close the whole time.');
        feel('wonder', 8, 'the water was that close');
      } else {
        think('so that is what was on the other side.');
      }
      G.look = { x: target.x, y: target.y, until: G.time + 3 };
    }
  }

  function updateMind(dt) {
    if (G.thoughtCd > 0) G.thoughtCd -= dt;
    if (G.thought) {
      G.thought.t -= dt;
      if (G.thought.t <= 0) G.thought = null;
    }
    if (G.idea) {
      G.idea.t -= dt;
      if (G.idea.t <= 0) { think(G.idea.text); G.idea = null; }
    }

    if (!G.started || G.overlay || G.sleepTimer || G.action) return;

    // some things are worth stopping for
    if (G.time < G.sitUntil) {
      G.plan = null;
      G.autoPause = 0.4;
      return;
    }

    const p = G.player;

    // a day of rest he chose: low spirit or a turned belly, with a roof over
    // him. He stays in and takes nothing up until the next dawn, unless hunger
    // or thirst grows.
    if (restingNow()) {
      if (restOver()) {
        endRest();
      } else if (nightAmount(G.dayFrac) <= 0.5) {
        if (!G.plan) {
          if (G.autoPause > 0) { G.autoPause -= dt; return; }
          restMind();
          return;
        }
        // a short errand of the rest (walking home or to the fire) runs below
      }
      // at night the rest lets go and ordinary night business takes over
    } else if (restWanted()) {
      beginRest();
      return;
    }

    // one evening the paper says something back to him, and what it says is
    // where he goes next. It is a plan of his own, so it comes before the day's
    // small business.
    if (!G.plan && readOwnMap()) return;
    // and on a quiet evening, once he has a roof or a fire and a little peace,
    // he gives himself a name. It is never a plan and changes no choice.
    if (!G.plan && nameSelf()) return;

    if (G.plan) {
      const t = G.plan.target;
      if (G.plan.kind === 'node' && t.dead && t.type !== 'monolith') {
        G.plan = null;
        G.autoPause = 0.35;
        return;
      }
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      G.plan.t += dt;
      if (d <= G.plan.arrive) { finishPlan(); return; }
      if (d < G.plan.bestD - 6) {
        G.plan.bestD = d;
        G.plan.stuck = 0;
      } else {
        G.plan.stuck += dt;
        if (G.plan.stuck > 1.6) {
          // rather than give up, walk around whatever is in the way
          const a = Math.atan2(t.y - p.y, t.x - p.x) + (Math.random() < 0.5 ? 1 : -1) * 1.4;
          const wx = clamp(p.x + Math.cos(a) * 120, 60, WORLD_W - 60);
          const wy = clamp(p.y + Math.sin(a) * 120, 60, WORLD_H - 60);
          if (terrainAt(wx, wy) !== 'water') {
            G.plan = { kind: 'wander', target: { x: wx, y: wy }, arrive: 30, t: 0, bestD: Infinity, stuck: 0 };
          } else {
            if (G.plan.kind === 'node') G.plan.target.autoCd = G.time + 25;
            G.plan = null;
            G.autoPause = 0.6;
          }
          think('hm.');
          return;
        }
      }
      return;
    }

    if (G.autoPause > 0) {
      G.autoPause -= dt;
      return;
    }
    deliberate();
  }

  // The map has been the watcher's paper until now. On a quiet evening he reads
  // it himself, and the shape he has walked answers with a place he has not been.
  // Two shapes are worth the trouble: the water closer than he thought, and the
  // same ring of ground walked round and round. Each is read once, and the errand
  // stays on the map until his feet get there.
  function readOwnMap() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan) return false;
    if (G.time < G.sitUntil || G.time - G.startTime < 240) return false;
    if (G.day < 2 || G.cold || G.fear > 0.5) return false;
    if (G.hunger < 40 || G.thirst < 40 || G.spirit < 30) return false;
    if (!G.home || dist2(G.player.x, G.player.y, G.home.x, G.home.y) > 420 * 420) return false;
    // one read an evening. Two lessons in the same hour is not a man thinking;
    // it is the game talking.
    if (G.mapReadAt && G.time < G.mapReadAt + 180) return false;
    const f = G.dayFrac;
    if (f < 0.72 || f > 0.83) return false;

    // he has never stood on the shore, and the paper has the coast a thumb's
    // width from his door. The line he draws goes straight out to it.
    if (!G.explained['map-water'] && !G.learned.has('sea')) {
      const shore = shoreNear(G.home.x, G.home.y, 1150);
      if (shore && explainOnce('map-water', 'The water was that close.', 'He unrolls the paper by the fire and the coast is a thumb\'s width from his own door. Every day he walked the same ring of ground with the sea on the far side of it. He draws the line straight out to it, and that is the walk for tomorrow.', 'the water was close')) {
        G.mapReadAt = G.time;
        say('following the map to the water');
        G.plan = { kind: 'look', why: 'water', target: shore, arrive: 34, t: 0, bestD: Infinity, stuck: 0 };
        feel('wonder', 7, 'the map showed him the water');
        return true;
      }
    }

    // the other shape is the ring: worn ground only around the fire, and blank
    // paper in every other direction. He puts a mark out past the ridge.
    if (!G.explained['map-ring'] && (G.walked || 0) > 1400) {
      const far = unwornGround(G.home.x, G.home.y, 900, 1350);
      if (far && explainOnce('map-ring', 'The same ring of ground.', 'The lines on the paper go round the fire and come back each time, and past them there is nothing at all. He has been walking the same small circle and calling it the island. He puts a mark out past the ridge, where the paper is blank, and that is the walk for tomorrow.', 'out of the ring')) {
        G.mapReadAt = G.time;
        say('following his own line out');
        G.plan = { kind: 'look', why: 'ring', target: far, arrive: 34, t: 0, bestD: Infinity, stuck: 0 };
        feel('wonder', 6, 'the map was mostly blank');
        return true;
      }
    }
    return false;
  }

  // the closest sand with water in reach, on the ground he stands on
  function shoreNear(x, y, maxR) {
    for (let r = 140; r <= maxR; r += 20) {
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU + r * 0.001;
        const sx = x + Math.cos(a) * r;
        const sy = y + Math.sin(a) * r;
        if (terrainAt(sx, sy) !== 'sand' || !sameLand(sx, sy)) continue;
        if (nearWater(sx, sy, 90)) return { x: sx, y: sy };
      }
    }
    return null;
  }

  // ground out past the ring he already walks, with no tread on it
  function unwornGround(x, y, minR, maxR) {
    for (let i = 0; i < 40; i++) {
      const a = mr(0, TAU);
      const r = mr(minR, maxR);
      const gx = x + Math.cos(a) * r;
      const gy = y + Math.sin(a) * r;
      if (gx < 100 || gy < 100 || gx > WORLD_W - 100 || gy > WORLD_H - 100) continue;
      if (terrainAt(gx, gy) === 'water' || !sameLand(gx, gy)) continue;
      if (wearAt(gx, gy) > 0.04 || wearAt((gx + x) / 2, (gy + y) / 2) > 0.12) continue;
      return { x: gx, y: gy };
    }
    return null;
  }

  function drawQuestion(x, y, big) {
    const bob = Math.sin(G.time * 2.2 + x * 0.02) * 2.4;
    const r = big ? 11 : 8.5;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(251, 246, 233, 0.9)';
    ctx.strokeStyle = 'rgba(43, 57, 49, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a7444';
    ctx.font = '600 ' + (big ? 14 : 11.5) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 0.5);
    ctx.restore();
  }

  function drawCuriosityCues() {
    const p = G.player;
    let shown = 0;
    for (const n of G.nodes) {
      if (shown >= 3) break;
      if (n.dead || !isNovel(n)) continue;
      if (dist2(n.x, n.y, p.x, p.y) > 480 * 480) continue;
      if (G.plan && G.plan.target === n) continue;
      drawQuestion(n.x, n.y - cueHeight(n), false);
      shown++;
    }
    if (G.plan && G.plan.kind === 'node') {
      drawQuestion(G.plan.target.x, G.plan.target.y - cueHeight(G.plan.target), true);
    }
  }

  function drawThought() {
    if (!G.thought || G.action) return;
    const a = Math.min(1, G.thought.t * 1.6);
    const p = G.player;
    const text = G.thought.text;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a * 0.95));
    ctx.font = 'italic 12px "Iowan Old Style", Georgia, serif';
    const w = Math.max(34, ctx.measureText(text).width + 20);
    const x = p.x, y = p.y - 70;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 12, w, 24, 12);
    ctx.fillStyle = '#fbf5e6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43, 57, 49, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 10);
    ctx.lineTo(x + 3, y + 10);
    ctx.lineTo(x - 1, y + 17);
    ctx.closePath();
    ctx.fillStyle = '#fbf5e6';
    ctx.fill();
    ctx.fillStyle = '#5b6a5f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  // what he just picked up, said quietly over his head
  function drawLabels() {
    if (!G.labels.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 10px "Iowan Old Style", Georgia, serif';
    for (const l of G.labels) {
      const k = l.t / l.life;
      const a = k < 0.12 ? k / 0.12 : 1 - Math.max(0, (k - 0.5) / 0.5);
      if (a <= 0) continue;
      const y = l.y - k * 18;
      const w = ctx.measureText(l.text).width + 10;
      ctx.globalAlpha = Math.min(1, a) * 0.8;
      ctx.fillStyle = 'rgba(251, 246, 233, 0.92)';
      ctx.beginPath();
      ctx.roundRect(l.x - w / 2, y - 7.5, w, 15, 7.5);
      ctx.fill();
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = '#5b6a5f';
      ctx.fillText(l.text, l.x, y + 0.5);
    }
    ctx.restore();
  }

  function updateNeeds(dt) {
    // moving faster spends him faster: hunger and thirst go with the effort, and a
    // run costs spirit that a walk would not have cost him
    const ex = G.player.exert || 1;
    const air = regionAir();
    G.hunger = clamp(G.hunger - 0.23 * dt * ex, 0, 100);
    G.thirst = clamp(G.thirst - 0.34 * air.thirst * seasonNow().thirst * dt * ex, 0, 100);
    if (ex > 1.2) G.spirit = clamp(G.spirit - (ex - 1.2) * 0.9 * dt, 0, 100);

    const night = nightAmount(G.dayFrac) > 0.55;
    // warmth leaves a body slowly and comes back slowly. Without that he turns
    // round the instant he steps out of the firelight, all night long.
    const warm = nearWarmth();
    // rain soaks him through, and a soaked man is colder than a dry one. A roof
    // and a fire take it back out of him.
    const soaked = (G.weather.kind === 'rain' || G.weather.kind === 'storm') && !indoorNow();
    const dryRate = indoorNow() ? 3 : warm ? 2.2 : 0.5;
    G.wet = clamp((G.wet || 0) + (soaked ? dt / 26 : -dt * dryRate / 34), 0, 1);
    // wood he is carrying is out in the weather: rain gets into it after a few
    // seconds, and dry air, a roof or a fire dries it again. Wet wood is half a
    // stick to burn.
    if (soaked && !G.onIslet && wood() > 0) {
      G.wetT = (G.wetT || 0) + dt;
      if (G.wetT > 4 && (G.wetWood || 0) < wood()) {
        if (!(G.wetWood > 0)) think('the rain is getting into the wood.');
        G.wetWood = wood();
        saveRunSoon();
      }
    } else {
      G.wetT = 0;
      if ((G.wetWood || 0) > 0) G.wetWood = Math.max(0, G.wetWood - dt / (indoorNow() || warm ? 18 : 55));
    }
    if (!night) G.chill = 0;
    else G.chill = clamp((G.chill || 0) + (warm ? -dt / 5 : dt / (5.6 - G.wet * 2.1)), 0, 1);
    G.cold = night && G.chill > 0.52;

    let drain = 0;
    if (G.cold) drain += 0.7;
    if (G.hunger <= 0) drain += 1.2;
    if (G.thirst <= 0) drain += 1.05;

    if (G.sick > G.time) {
      // raw fish sits badly, and it keeps sitting badly for a while
      drain += 0.35;
      if (G.time > (G.sickSaid || 0)) {
        G.sickSaid = G.time + 34;
        floatWord('a bad belly');
      }
    } else if (G.sick) {
      G.sick = 0;
      note('belly-ok', 'His belly settles.', 'It passes, the way it does. He will think about the fire next time.', '', 30);
    }

    // what the air of this ground does to a person, standing out in it
    if (air.mood && !indoorNow() && !warm) G.spirit = clamp(G.spirit - air.mood * dt, 0, 100);

    if (drain > 0) {
      G.spirit = clamp(G.spirit - drain * dt, 0, 100);
    } else if (G.hunger > 30 && G.thirst > 30) {
      // daylight mends him. standing up in the dark does not.
      G.spirit = clamp(G.spirit + (night ? -0.05 : 0.55) * dt, 0, 100);
    }

    // The roof is worked out three ways: the cold of a night with no fire, rain
    // falling on him with nothing over his head, or the wind coming over a fire
    // he built in the open. A man who keeps a good fire every night can stay
    // warm through the cold and never learn the first way, and a dry spell
    // teaches him nothing by rain; the wind over the fire reaches him anyway.
    const rainedOn = !indoorNow() && G.wet > 0.6 &&
      (G.weather.kind === 'rain' || G.weather.kind === 'storm');
    const blownOn = !indoorNow() && warm && G.weather.wind > 0.42 &&
      !G.cold && !rainedOn;
    if (!G.learned.has('roof') && (G.cold || rainedOn || blownOn)) {
      const b = beliefOf('roof');
      if (!b.formed) {
        b.formed = G.time;
        if (G.cold) {
          // the first night out is a theory, and a wrong one. It is not the ground.
          startAction(1.1, 'piling dry grass', () => {
            burst(G.player.x, G.player.y - 4, '#c3ac6b', 10, 55);
          });
          explainOnce('cold-theory', 'A theory.', 'The cold is climbing up out of the earth. He piles dry grass and lies on it, off the ground, and waits to be warm.', 'a theory');
          think('not the sky. the ground.');
          feel('worry', 8, 'the cold');
        } else if (rainedOn) {
          explainOnce('rain-theory', 'It comes down.', 'The rain is on his head and running off his shoulders. He stands closer to the fire, and still it falls on him. It is coming down from above him, and he has nothing over his head.', 'the rain on his head');
          think('it is coming down on me.');
          feel('sad', 4, 'nowhere to get out of the rain');
        } else {
          explainOnce('wind-theory', 'The wind finds him.', 'The fire warms the side it is on. The wind comes over the top of it and takes the warmth away, and there is nothing between him and the open sky.', 'the wind on his back');
          think('the wind comes over the fire.');
          feel('worry', 6, 'the wind');
        }
      } else if (G.time - b.formed > 9) {
        holdBelief('roof', 'above');
        if (G.explained['cold-theory']) {
          explainOnce('cold-wrong', 'Wrong again.', 'Off the ground and still cold. It is not coming up from below. It is coming down out of the sky, and he has nothing over his head.', 'wrong again');
        } else if (G.explained['rain-theory']) {
          explainOnce('rain-wrong', 'Nowhere dry.', 'The ground is running, the leaves drip on him from above, and the rain comes straight down wherever he stands. There is no dry place on the island except one he makes himself, and he has not made one yet. He needs something over his head.', 'something over his head');
        } else {
          explainOnce('wind-wrong', 'Nowhere out of it.', 'The fire burns on, and the wind still gets past it. A fire has no roof and no walls. He needs something over his head, and something at his back.', 'nowhere out of the wind');
        }
        feel('sad', 5, 'nothing over his head');
        learn('roof');
      }
    }
    if (G.cold) {
      if (G.coldWarnedDay !== G.day) {
        G.coldWarnedDay = G.day;
        note('cold', 'The cold arrives.', 'It gets into his bones and starts asking questions.', '', 8);
      }
    }

    // a little comfort goes a long way
    G.comfort = comfortScore();
    if (drain === 0 && G.comfort > 0) G.spirit = clamp(G.spirit + 0.05 * G.comfort * dt, 0, 100);

    // a squall is not a night, but it is not nothing either
    const wet = G.weather.kind === 'storm' || G.weather.kind === 'rain';
    if (wet && !indoorNow()) {
      G.spirit = clamp(G.spirit - dt * (G.weather.kind === 'storm' ? 0.3 : 0.09), 0, 100);
    }

    // things he works out just by living here. The sea is the last of the
    // things he can be wrong about: first it is the edge of the world, then it
    // is only water, and only then is it a road.
    const onSand = !G.onIslet && terrainAt(G.player.x, G.player.y) === 'sand';
    if (!G.onIslet && !G.learned.has('sea')) {
      const sb = beliefOf('sea');
      if (sb.claim === 'wall' && onSand && G.day >= 2) {
        holdBelief('sea', 'open');
        explainOnce('sea-open', 'It goes on.', 'He stands at the waterline and looks. The sea does not stop at the island. It goes on past it, to somewhere, and there is no edge he can see.', 'the water goes on');
        sitFor(6, 'looking out at the sea');
        nameView('sea');
        think('it goes on. it actually goes on.');
      } else if (sb.claim === 'open' && G.day >= 3 && G.time - sb.formed > DAY &&
                 (onSand || G.time - sb.formed > DAY * 2)) {
        // he has looked at it before and thought about it since. What floats
        // does not have to stop where the land does, and the sea is still there
        // past every job he has, whether he is standing at it or not.
        learn('sea');
        feel('wonder', 9, 'the water goes somewhere');
        explainOnce('sea-road', 'A road with no marks on it.', 'A log floats. A few bound together would hold him. The far side is not another world, only water that has not been crossed yet. He does not need a wall taken down. He needs something that floats.', 'the crossing');
        if (onSand) { sitFor(7, 'looking out at the far water'); nameView('sea'); }
        think('the sea is a road.');
      }
    }
    if (hasBuild('hut') && night && G.spirit < 74 && !G.learned.has('comfort')) learn('comfort');
    if (hasBuild('boat') && !G.learned.has('sail') && G.weather.wind > 0.55) learn('sail');
    if (G.day >= 3 && night && G.fires.length > 0 && !G.learned.has('signal')) learn('signal');
    if (!G.learned.has('path') && (G.walked || 0) > 2200) learn('path');

    if (G.spirit <= 0) collapse();
  }

  function updateNodes() {
    for (const n of G.nodes) {
      if (n.dead && n.regrowAt && G.time >= n.regrowAt) {
        n.dead = false;
        n.uses = n.maxUses;
        n.chop = 0;
      }
    }
  }

  function updateFires(dt) {
    const wet = G.weather.kind === 'rain' || G.weather.kind === 'storm';
    for (const f of G.fires) {
      if (f.fuel > 0) {
        // a squall takes the flame sideways. Under a roof it is only an evening;
        // out in the open it eats its wood at a gale's pace, and rain alone
        // makes it burn near twice as fast. A fire closed down under ash is
        // out of the weather until he opens it.
        const open = !f.beacon && !f.hearth && !roofOver(f.x, f.y);
        if (open && wet && !G.asleep) {
          note('rain-fire', 'The rain on the fire.', 'It hisses on the open flame and the fire starts eating its wood faster. Closed down under its ash, it would wait for the weather to pass.', '', 180, 'the rain on the fire');
        }
        const burn = open && G.weather.kind === 'storm' ? 1.7 : open && wet ? 1.1 : 0.55;
        f.fuel = Math.max(0, f.fuel - dt * burn);
        if (f.fuel === 0 && !G.asleep) {
          note('firedout', 'The fire gutters out.', 'Only embers and a lesson about fuel.', '', 10);
          // the first flame was a possession. Watching it die is the lesson.
          const b = beliefOf('fire');
          if (!G.learned.has('fire') && b.claim === 'made') {
            holdBelief('fire', 'fuel');
            feel('sad', 7, 'the fire went out');
            explainOnce('fire-out', 'A fire goes out.', 'It was not a thing he had. It was eating the whole time, and it has finished the wood. He did not know it had to be fed.', 'the fire went out');
            think('it was hungry and he did not notice.');
          }
        }
        if (Math.random() < dt * 4) {
          G.particles.push({ x: f.x + mr(-8, 8), y: f.y - 16, vx: mr(-6, 6), vy: mr(-38, -20), life: mr(0.5, 1.1), max: 1.1, color: '#ffb765', size: mr(1, 2.2), grav: -12 });
        }
      } else if (Math.random() < dt * ((f.banked || 0) > 0 ? 0.4 : 0.7)) {
        G.particles.push({ x: f.x + mr(-6, 6), y: f.y - 8, vx: mr(-4, 4), vy: mr(-22, -12), life: mr(0.8, 1.6), max: 1.6, color: '#9aa39c', size: mr(1.5, 3), grav: -6 });
      }
    }
  }

  // The crab keeps out of the weather with him. These places come from the
  // friendship it already has and are never saved: in under his roof out of the
  // rain, the foot of the hill while he climbs to the stone, and beside the
  // hearth in the evening.
  function crabPost() {
    if (!G.crab || !G.crab.friend) return null;
    const p = G.player;
    const wet = G.weather.kind === 'rain' || G.weather.kind === 'storm';
    // out of the weather, under the nearest roof, close to a fire if one burns
    if (wet && !G.onIslet) {
      let roof = null, rd = 900 * 900;
      for (const s of G.shelters) {
        if (!sameLand(s.x, s.y)) continue;
        const d = dist2(s.x, s.y, p.x, p.y);
        if (d < rd) { rd = d; roof = s; }
      }
      if (roof) {
        const meta = roof.hut ? BUILDS.hut : BUILDS.shelter;
        let fire = null, fd = 300 * 300;
        for (const f of G.fires) {
          if (f.beacon || f.fuel <= 0 || !sameLand(f.x, f.y)) continue;
          const d = dist2(f.x, f.y, roof.x, roof.y);
          if (d < fd) { fd = d; fire = f; }
        }
        let x = roof.x, y = roof.y + 6;
        if (fire) {
          const dx = fire.x - roof.x, dy = fire.y - roof.y;
          const d = Math.hypot(dx, dy);
          if (d > 30) {
            const k = Math.max(18, Math.min(d, meta.r * 0.72) - 26);
            x = roof.x + (dx / d) * k;
            y = roof.y + (dy / d) * k;
          } else {
            x = roof.x + 26; y = roof.y + 10;
          }
        }
        if (terrainAt(x, y) === 'water' || inPond(x, y) || !sameLand(x, y)) { x = roof.x; y = roof.y + 6; }
        if (terrainAt(x, y) !== 'water' && !inPond(x, y)) {
          return { kind: 'roof', x, y, speed: 112, near: 12, doze: false };
        }
      }
    }
    // the foot of the hill while he climbs to the stone
    const mono = G.nodes.find((n) => n.type === 'monolith');
    if (mono && sameLand(mono.x, mono.y) && dist2(p.x, p.y, mono.x, mono.y) < 480 * 480) {
      const h = (G.home && G.home.x != null) ? G.home : { x: CX, y: CY };
      let dx = h.x - mono.x, dy = h.y - mono.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        dx /= d; dy /= d;
        for (let r = 210; r <= 430; r += 28) {
          const x = mono.x + dx * r, y = mono.y + dy * r;
          if (terrainAt(x, y) !== 'water' && !inPond(x, y) && sameLand(x, y)) {
            return { kind: 'foot', x, y, speed: 108, near: 14, doze: false };
          }
        }
      }
    }
    // in the evening, beside the hearth
    const evening = G.dayFrac >= 0.70 || G.dayFrac < 0.16;
    if (evening && !G.onIslet) {
      let hearth = null, hd = 480 * 480;
      for (const f of G.fires) {
        if (!f.hearth || !sameLand(f.x, f.y)) continue;
        const d = dist2(f.x, f.y, p.x, p.y);
        if (d < hd) { hd = d; hearth = f; }
      }
      if (hearth) {
        let x = hearth.x + 28, y = hearth.y + 8;
        if (terrainAt(x, y) === 'water' || inPond(x, y) || !sameLand(x, y)) { x = hearth.x - 28; y = hearth.y + 8; }
        if (terrainAt(x, y) !== 'water' && !inPond(x, y)) {
          return { kind: 'hearth', x, y, speed: 62, near: 10, doze: true };
        }
      }
    }
    return null;
  }

  function updateCrab(dt) {
    const c = G.crab;
    if (!c) return;
    const p = G.player;
    c.timer -= dt;
    c.doze = false;

    // how long has he stood still? a sitting man is not a threat, and a crab is
    // a curious thing. He never goes to it. It comes to him, or it does not.
    const moved = Math.hypot(p.x - (c.lx || p.x), p.y - (c.ly || p.y));
    c.lx = p.x;
    c.ly = p.y;
    c.still = moved > 0.4 ? 0 : (c.still || 0) + dt;
    const still = c.still > 2.6 && !G.plan;

    if (c.friend) {
      // a friend keeps close. With a shell in its claws it comes all the way, and
      // while he is sitting down it stays at his side and not at the edge of it.
      // Weather, the hill and the evening can call it to a place of its own.
      const post = c.carrying ? null : crabPost();
      const near = c.carrying ? 26 : (G.sitUntil > G.time ? 42 : 110);
      const d2 = dist2(c.x, c.y, p.x, p.y);
      if (post) {
        const tx = post.x - c.x, ty = post.y - c.y;
        const td = Math.hypot(tx, ty);
        if (td > post.near) {
          c.vx = (tx / td) * post.speed;
          c.vy = (ty / td) * post.speed;
        } else {
          c.vx = lerp(c.vx, 0, 0.18);
          c.vy = lerp(c.vy, 0, 0.18);
        }
        if (td <= post.near + 6) c.doze = !!post.doze;
      } else if (c.fetch) {
        // off along its own shore to look for a shell
        const fx = c.fetch.x - c.x, fy = c.fetch.y - c.y, fd = Math.hypot(fx, fy) || 1;
        if (fd < 10) {
          c.fetch = null;
          c.pick = 0.9;
          c.vx = 0; c.vy = 0;
        } else {
          c.vx = (fx / fd) * 46;
          c.vy = (fy / fd) * 46;
          c.facing = c.vx < 0 ? -1 : 1;
        }
      } else if (c.pick > 0) {
        c.vx = lerp(c.vx, 0, 0.3);
        c.vy = lerp(c.vy, 0, 0.3);
      } else if (d2 > near * near) {
        const dist = Math.sqrt(d2);
        c.vx = ((p.x - c.x) / dist) * 72;
        c.vy = ((p.y - c.y) / dist) * 72;
        c.facing = c.vx < 0 ? -1 : 1;
      } else {
        c.vx = lerp(c.vx, 0, 0.1);
        c.vy = lerp(c.vy, 0, 0.1);
      }
    } else {
      const dx = p.x - c.x, dy = p.y - c.y;
      const pd = Math.hypot(dx, dy) || 1;
      if (pd < 120 && !still) {
        // he came at it. It wants nothing to do with that.
        c.vx = (-dx / pd) * 92;
        c.vy = (-dy / pd) * 92;
        c.facing = c.vx < 0 ? -1 : 1;
        c.timer = 1.1;
        c.offer = 0;
        c.roam = null;
        if (!G.learned.has('kindness')) {
          explainOnce('crab-shy', 'It backs off sideways.', 'It has opinions about being approached.');
        }
      } else if (still && pd < 700) {
        // drawn to a man who is not moving
        if (pd > 44) {
          c.vx = (dx / pd) * 34;
          c.vy = (dy / pd) * 34;
        } else {
          c.vx = lerp(c.vx, 0, 0.25);
          c.vy = lerp(c.vy, 0, 0.25);
          c.offer = (c.offer || 0) + dt;
        }
        c.facing = c.vx < 0 ? -1 : 1;
        c.timer = 1.0;
        c.roam = null;
      } else {
        // the everyday wandering: a stretch of its own shore, walked slowly
        if (!c.roam || Math.hypot(c.roam.x - c.x, c.roam.y - c.y) < 12) {
          c.roam = null;
          if (c.timer <= 0) {
            c.timer = mr(2.2, 6);
            const home = c.home || { x: c.x, y: c.y };
            for (let i = 0; i < 20; i++) {
              const a = mr(0, TAU), rr = mr(50, 460);
              const x = home.x + Math.cos(a) * rr, y = home.y + Math.sin(a) * rr;
              if (terrainAt(x, y) === 'water' || inPond(x, y)) continue;
              c.roam = { x, y };
              break;
            }
          }
        }
        if (c.roam) {
          const rx = c.roam.x - c.x, ry = c.roam.y - c.y;
          const rd = Math.hypot(rx, ry) || 1;
          const s = 30 + Math.sin(G.time * 0.9 + (c.home.x || 0)) * 8;
          c.vx = (rx / rd) * s;
          c.vy = (ry / rd) * s;
          c.facing = c.vx < 0 ? -1 : 1;
        } else {
          c.vx = lerp(c.vx, 0, 0.14);
          c.vy = lerp(c.vy, 0, 0.14);
        }
      }
    }

    if (c.vx || c.vy) {
      c.facing = c.vx < 0 ? -1 : 1;
      c.walk += dt;
    }

    const nx = c.x + c.vx * dt;
    if (terrainAt(nx, c.y) !== 'water' && !inPond(nx, c.y)) c.x = nx; else c.vx *= -1;
    const ny = c.y + c.vy * dt;
    if (terrainAt(c.x, ny) !== 'water' && !inPond(c.x, ny)) c.y = ny; else c.vy *= -1;

    // it stays close for a while, and if he happens to be holding food, he
    // offers it. If he is not, the chance goes by.
    if (!c.friend && c.offer > 1.4 && (G.inv.berry || 0) > 0 && !G.action && !G.sleepTimer && !G.overlay) {
      c.offer = 0;
      interactCrab();
    }

    // seeing it at all is luck
    if (!G.explained['crab-seen'] && !G.learned.has('kindness') &&
        inView(c.x, c.y, 260) && dist2(c.x, c.y, p.x, p.y) < 300 * 300) {
      explainOnce('crab-seen', 'A crab.', 'It walks sideways, as if the shortest way anywhere is a diagonal. It watches him watch it.', 'a crab');
    }

    // The kindness was one berry. It pays that back once, in its own way: it
    // goes off along its own shore, finds a shell, carries it back in front of
    // it and sets it down at his feet, the way a man puts down something he
    // went and got for someone. It only starts while he is standing still, so
    // the shell lands on dry ground beside him.
    if (c.friend && !G.crabShell && !G.action && !G.sleepTimer && !G.overlay) {
      const d2 = dist2(c.x, c.y, p.x, p.y);
      if (c.pick > 0) {
        c.pick -= dt;
        if (c.pick <= 0) {
          c.pick = 0;
          c.carrying = 1;
        }
      }
      if (!c.carrying && !c.fetch && !(c.pick > 0) && !p.moving &&
          G.time > (c.giftAt || 0) && d2 < 200 * 200) {
        // a stretch of its own sand within a short walk, never across water
        for (let i = 0; i < 24; i++) {
          const a = mr(0, TAU), rr = mr(110, 320);
          const x = c.x + Math.cos(a) * rr, y = c.y + Math.sin(a) * rr;
          if (terrainAt(x, y) !== 'sand' || inPond(x, y) || !sameLand(x, y)) continue;
          c.fetch = { x, y };
          c.roam = null;
          break;
        }
      }
      if (c.carrying && !p.moving && d2 < 36 * 36) {
        let sx = p.x + 15, sy = p.y + 2;
        if (terrainAt(sx, sy) === 'water' || inPond(sx, sy)) { sx = p.x - 15; sy = p.y + 2; }
        if (terrainAt(sx, sy) === 'water' || inPond(sx, sy)) { sx = p.x; sy = p.y; }
        G.crabShell = { x: sx, y: sy, seed: Math.random() };
        c.carrying = 0;
        burst(sx, sy - 4, '#e6cdb7', 8, 34);
        explainOnce('crab-gift', 'It brings him a shell.',
          'It sets the shell down at his feet, exactly as a man would put down something he had gone to fetch, and steps back to see what he does with it. He does nothing with it. He keeps it.', 'a shell from the crab');
        think('it went and got it for him.');
        feel('joy', 10, 'a gift');
        saveRunSoon();
      }
    }

    // a friend at a view sits down with him and asks for nothing, which is more
    // than most company manages
    if (c.friend && G.sitUntil > G.time && !p.moving &&
        dist2(c.x, c.y, p.x, p.y) < 150 * 150) {
      explainOnce('crab-sits', 'It sits with him.',
        'The crab stops at his side and stays there for as long as he stays, which is longer than a crab has any reason to. He takes it as company and goes on looking.', 'sitting with the crab');
    }
  }

  // ---------------------------------------------------------------- finds
  // Places he can come upon that are not alive: a broken boat, a rib cage, a
  // ring of stones, warm water. No plan ever names one. He notices the thing
  // because his own business has carried him past it, and that is the whole
  // meeting. The monolith stays the one thing he means to reach.
  // A find has no day of its own: what keeps them apart is the wait after each
  // meeting (G.findNext). Four of them inside the first afternoon is scenery;
  // one every two days is an island that keeps some of itself back.
  const FINDS = {
    wreck: {
      sit: 4.5, label: 'the broken boat',
      title: 'A boat.',
      text: 'Half-swallowed by sand, a long way out across the pale ground, with its mast still standing. Rope still hangs off it. Whoever sailed it did not stay.',
      thought: 'someone else was here.',
    },
    bones: {
      sit: 6, label: 'the white bones',
      title: 'A rib cage.',
      text: 'White against the pale ground, too long for a goat, and half out of the sand. Something enormous lay down here and did not get up.',
      thought: 'not the first thing to live here.',
    },
    stones: {
      sit: 7, label: 'the standing stones',
      title: 'A ring of stones.',
      text: 'Stones stood on their ends in a circle, over across the grass. Hands that were not his put them there. The island has been thought about before.',
      thought: 'the island has been thought about before.',
    },
    spring: {
      sit: 5, label: 'the steaming pool',
      title: 'Steam, and no fire.',
      text: 'It comes up out of the ground a long way off, warm and white. The island is warm underneath.',
      thought: 'the island is warm underneath.',
    },
    marks: {
      sit: 5.5, label: 'the cut post',
      title: 'Someone was counting.',
      text: 'A driftwood post, stood up with two stones at its foot, cut down one side with marks in groups of five. The last group has two. Whoever made it counted his days on this shore, and the counting stopped.',
      thought: 'he counted his days here too.',
    },
    hpost: {
      sit: 5, label: 'the post on the home shore',
      title: 'A post on the home shore.',
      text: 'Driftwood stood on two stones, cut down one side with marks in groups of five: four groups and three more. Whoever made it counted his days on this island before he crossed.',
      thought: 'he counted his days here too.',
    },
    camp: {
      sit: 4, label: 'an old camp',
      title: 'An old camp.',
      text: 'A ring of stones with grey ash in the middle and a charred stick across it. Grass has grown up through the ring. Someone made camp here once, and never came back to it.',
      thought: 'someone else made camp here.',
    },
    grave: {
      sit: 7, label: 'the grave',
      title: 'A grave.',
      text: 'A low mound of stones in the grass, with a plain board of driftwood at its head and no cuts on it. The count on the post by the landing ended here.',
      thought: 'he did not go back across.',
    },
  };

  // what the other sailor left. Each one is met once, and none of it is held
  // back by the two-day wait that spaces out the old wonders.
  const STORY_FINDS = { hpost: 1, camp: 1, grave: 1 };

  function noticeFinds() {
    if (!G.started || G.overlay || G.action || G.sleepTimer) return;
    // one at a time. A new wonder on the heels of the first is only scenery.
    for (let ni = 0; ni < G.nodes.length; ni++) {
      const n = G.nodes[ni];
      const def = FINDS[n.type];
      if (!def) continue;
      // the camps are three marks and not one: each is met on its own
      if (n.type === 'camp') { if ((G.met.camps || []).indexOf(ni) >= 0) continue; }
      else if (G.met[n.type]) continue;
      if (!sameLand(n.x, n.y)) continue;
      // he has only just landed, and the first wonder waits until he has walked
      // a little. The other sailor's post stands in the first view a man has of
      // the island, so that one is already in front of him.
      if (n.type !== 'hpost' && G.time - G.startTime < 60) continue;
      // the old things keep the two-day wait between them. What the other sailor
      // left keeps its own time: each mark of his is met once, and they lie far
      // apart, so they cannot pile up.
      if (!STORY_FINDS[n.type] && G.time < G.findNext) continue;
      // the other sailor's post and his grave wait until he has stood on the
      // new shore a moment. The first thing said there is that it is a new shore.
      if ((n.type === 'marks' || n.type === 'grave') && (!G.isletAwed || G.time < G.sitUntil)) continue;
      // he only comes upon what is in front of him, and inside the frame. A
      // wonder he cannot see is not a meeting, it is a man stopping in an empty
      // field; one at the very edge is only half there.
      if (!inView(n.x, n.y, -60)) continue;
      if (n.type === 'camp') {
        const seen = G.met.camps || (G.met.camps = []);
        seen.push(ni);
        if (seen.length === 1) meetFind(n, def);
        else meetNextCamp(n, seen.length);
        return;
      }
      G.met[n.type] = 1;
      meetFind(n, def);
      return;
    }
  }

  // Where the card can stand without covering the thing it is about. On a wide
  // screen the thing keeps its half and the words take the other; on a phone the
  // card goes above or below it instead.
  function findPlace(n) {
    const sx = n.x - G.cam.x + VW / 2;
    const sy = n.y - G.cam.y + VH / 2;
    if (VW < 760) return sy > VH / 2 ? 'at-top' : 'at-bottom';
    return sx > VW / 2 ? 'at-left' : 'at-right';
  }

  function meetFind(n, def) {
    // a card from an earlier meeting can still be up when he stops, and it
    // covers the thing it was about. A meeting starts on a clear screen.
    for (const o of els.stage.querySelectorAll('.toast.at-left, .toast.at-right, .toast.at-top, .toast.at-bottom')) o.remove();
    G.findPlace = findPlace(n);
    markDay('find', 7, 'i came upon ' + (def.label || 'something old') + '.');
    explainOnce('find-' + n.type, def.title, def.text, def.label);
    // the camera leans toward the thing while he looks, so the view is not
    // wasted on the ground in front of his feet
    G.look = { x: n.x, y: n.y, until: G.time + def.sit + 1.2 };
    learn(NOVELTY[n.type].insight);
    learnGround(n.x, n.y);
    feel('wonder', 9, def.label);
    // he does not leave what he is doing for it. He stands where he is and looks,
    // which is what a find asks of a man.
    sitFor(def.sit, 'looking out at ' + def.label);
    think(def.thought);
    // two days before another old thing can stop him. One at a time, and rarely:
    // four wonders in one afternoon is only scenery. The other sailor's marks
    // keep their own time.
    if (!STORY_FINDS[n.type]) G.findNext = G.time + 600;
    // once the two posts and the grave have all been seen, the sum is done a
    // little later, when he has finished looking at the last of them
    if (storyReady() && !G.explained['sailor-story']) G.storyAt = G.time + def.sit + 9;
    saveRunSoon();
  }

  // The second and third camps are the same cold ring further along the line.
  function meetNextCamp(n, k) {
    for (const o of els.stage.querySelectorAll('.toast.at-left, .toast.at-right, .toast.at-top, .toast.at-bottom')) o.remove();
    G.findPlace = findPlace(n);
    G.look = { x: n.x, y: n.y, until: G.time + 4.2 };
    if (k === 2) {
      explainOnce('camp-2', 'Another camp.',
        'The same ring of cold stones and the same grey ash, a little further along. Two of them make a line.', 'another old camp');
    } else {
      explainOnce('camp-3', 'A third camp.',
        'The last of the camps stands near the shore where the sea steps back at low water. The old camps run in a line from the beach to the crossing.', 'the last old camp');
    }
    sitFor(3, 'looking at an old camp');
    feel('wonder', 6, 'the old camps');
    saveRunSoon();
  }

  // all three of the other sailor's marks: the two posts and the grave
  function storyReady() {
    return !!(G.met.marks && G.met.hpost && G.met.grave);
  }

  // Nothing tells the other sailor's story. He sees the camps and the posts and
  // the grave, and when he has all of it he adds it up for himself: what each
  // post counted, and where the count stopped.
  function noticeStory() {
    if (!G.started || G.overlay || G.action || G.sleepTimer) return;
    if (!G.storyAt || G.time < G.storyAt || G.time < G.sitUntil) return;
    G.storyAt = 0;
    if (G.explained['sailor-story'] || !storyReady()) return;
    G.findPlace = null;
    explainOnce('sailor-story', 'The other sailor.',
      'A post on the home shore counted twenty-three days, and a post on the far shore counted seventeen more. A low mound of stones lies beyond the second post, with a plain board at its head. He was here forty days, and the sea kept him.',
      'the other sailor');
    learn('sailor');
    sitFor(6, 'thinking about the other sailor');
    feel('wonder', 12, 'the other sailor');
    saveRunSoon();
  }

  // A few more things are worth the trouble of stopping, and none of them is a
  // place he sets out for. They happen where he already is, at the hour they
  // happen: the sun going into the water while he stands on the sand, the first
  // rain he hears from under his own roof, the stones with the low sun coming
  // through them. Each one is said once; after that the sight is his to keep.
  function noticeWonders() {
    if (!G.started || G.overlay || G.action || G.sleepTimer) return;
    if (G.time < G.sitUntil || G.time - G.startTime < 90) return;
    if (G.fear > 0.5) return;
    const p = G.player;
    const f = G.dayFrac;

    if (!G.explained.sunset && f > 0.73 && f < 0.82 &&
        terrainAt(p.x, p.y) === 'sand' && nearWater(p.x, p.y, 120)) {
      if (explainOnce('sunset', 'The sun goes into the sea.', 'The light goes long and flat, the water turns the colour of coals, and then the sun is not a thing in the sky any more but a brightness under the water, going out. He sits down on the sand and does not build anything for a while.', 'the sun going down')) {
        sitFor(8, 'watching the sun go into the sea');
        feel('wonder', 10, 'the sun going into the sea');
        nameView('sunset');
        return;
      }
    }

    const wet = G.weather.kind === 'rain' || G.weather.kind === 'storm';
    if (!G.explained['rain-roof'] && wet && indoorNow()) {
      if (explainOnce('rain-roof', 'Rain on the roof.', 'The first rain he hears from underneath. It comes down on the planks over his head and stops being weather and becomes a sound, and the hut holds it off. He sits in the dry and listens until it is over.', 'rain on the roof')) {
        sitFor(6, 'listening to the rain on the roof');
        feel('joy', 8, 'the roof holds the rain off');
        return;
      }
    }

    if (!G.explained['stones-dawn'] && f > 0.19 && f < 0.28) {
      const st = nearestNodeOfType('stones', 240);
      if (st && sameLand(st.x, st.y)) {
        if (explainOnce('stones-dawn', 'The stones at first light.', 'The ring is still wet with the night, and the low sun comes through the gaps between the stones and lies on the grass in stripes. Someone put them there for this, a long time ago. He stands in the middle of it and is in no hurry.', 'the stones at first light')) {
          sitFor(7, 'standing in the stones at first light');
          feel('wonder', 10, 'the stones at first light');
          nameView('dawn');
          return;
        }
      }
    }
  }

  // A sail on the horizon, once in a long run. It is not a thing he can reach or
  // call: it goes along the edge of the water at its own pace, and it is gone
  // again by the next day. What it leaves is the knowledge that the sea has
  // someone else on it, and a reason for the fire on the hill.
  const SAIL_LIFE = 1.5;

  function updateSail(dt) {
    if (!G.started || G.overlay || G.sleepTimer) return;
    const p = G.player;
    const now = G.day + G.dayFrac;

    if (!G.sail && !G.sailDone && !G.explained['sail-horizon'] && now >= G.sailDay) {
      // it comes up on the stretch of water nearest the place he calls home, so
      // the shore he already walks is the one it passes
      const h = (G.home && G.home.x != null) ? G.home : (G.shelters[0] || p);
      const a = Math.atan2((h.y - CY) / RY, (h.x - CX) / RX);
      // out past the waterline, the same distance out on any bearing, so it is
      // on the horizon and not at his elbow
      // the scan starts past the pool, so it finds the coast and not the pond
      let r = 1.0;
      while (r < 1.6 && terrainAt(CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r) !== 'water') r += 0.004;
      const k = r + 150 / Math.hypot(Math.cos(a) * RX, Math.sin(a) * RY);
      G.sail = { a, k, seed: Math.random() * 9, until: now + SAIL_LIFE, x: 0, y: 0 };
    }
    if (!G.sail) return;

    // it goes along the horizon, never in toward him
    G.sail.a += dt * 0.0016;
    const r = islandR(G.sail.a) * G.sail.k;
    G.sail.x = CX + Math.cos(G.sail.a) * RX * r;
    G.sail.y = CY + Math.sin(G.sail.a) * RY * r;

    if (now > G.sail.until) {
      G.sail = null;
      G.sailDone = true;
      return;
    }

    // he has to be out on the sand with the water in front of him, and the sail
    // has to be in the frame. He never sets out for it.
    const onShore = !G.onIslet && terrainAt(p.x, p.y) === 'sand' && nearWater(p.x, p.y, 130);
    if (!onShore || G.action || G.time < G.sitUntil || G.fear > 0.5) return;
    // a phone is narrow, and the sail is out past the water. It counts as seen
    // when it is in the frame or just past the edge of it, and the camera leans
    // out to it while he watches, the way it leans toward a find.
    if (!inView(G.sail.x, G.sail.y, 200)) return;

    if (!G.explained['sail-horizon']) {
      if (explainOnce('sail-horizon', 'A sail.', 'Out past the last of the water there is a sail, pale and small and going along the edge of the world. It does not turn in. He stands on the sand and watches it until it is a mark, and then not a mark. There is someone else on the sea, and they have their own errand.', 'the sail')) {
        G.look = { x: G.sail.x, y: G.sail.y, until: G.time + 9 };
        sitFor(7, 'watching the sail go by');
        feel('wonder', 10, 'a sail on the horizon');
        think('it did not come in. it was not for me.');
        saveRunSoon();
      }
      return;
    }

    // A fire on the hill is a thing to be seen by. If his beacon is burning
    // while the sail is out there, the sail answers it once, and the beacon
    // stops being hope and becomes a conversation.
    if (!G.explained['sail-answer'] && G.fires.some((f) => f.beacon && f.fuel > 0)) {
      if (explainOnce('sail-answer', 'The light answers.', 'A small light goes up out on the water, once, twice, and then the sail is only a sail again. Whoever is out there saw the fire on the hill. He built it for ships, and a ship has answered.', 'the answer')) {
        burst(G.sail.x, G.sail.y - 8, '#ffe2a0', 12, 70);
        feel('joy', 10, 'the light answered');
        think('it saw the fire.');
        saveRunSoon();
      }
    }
  }

  // ---------------------------------------------------------------- wild things
  // The weather and the hour run these small lives, and none of it is told to
  // him. Each kind keeps its own habits, and what it leaves on the ground fades.
  function wildRainy() {
    const k = G.weather.kind;
    return k === 'rain' || k === 'storm';
  }
  function wildGrey() {
    const k = G.weather.kind;
    return k === 'cloud' || k === 'rain' || k === 'storm';
  }
  function wildSunny() {
    return G.weather.kind === 'clear' && nightAmount(G.dayFrac) < 0.15;
  }
  function wildAfterRain() {
    if (wildRainy()) return false;
    return (G.puddles || []).some((q) => q.wet > 0.12);
  }

  function addWildMark(kind, x, y, ang) {
    if (!G.wildMarks) G.wildMarks = [];
    if (kind === 'form') {
      const old = G.wildMarks.find((q) => q.kind === 'form' && dist2(q.x, q.y, x, y) < 18 * 18);
      if (old) { old.fade = 1; return; }
    }
    G.wildMarks.push({ kind, x, y, fade: 1, seed: ang == null ? mr(0, TAU) : ang });
    while (G.wildMarks.length > 90) G.wildMarks.shift();
  }

  function leaveForm(c) {
    if (c.formDay === G.day) return;
    c.formDay = G.day;
    addWildMark('form', c.hx, c.hy);
  }

  function updateWilds(dt) {
    const p = G.player;
    const rainy = wildRainy();
    const grey = wildGrey();
    const sunny = wildSunny();
    const dusk = nightAmount(G.dayFrac) > 0.25;
    const afterRain = wildAfterRain();
    for (const c of G.wilds) {
      if (c.gone > 0) {
        c.gone -= dt;
        if (c.gone <= 0) {
          c.x = c.hx; c.y = c.hy; c.vx = c.vy = 0;
          c.fled = 0; c.lift = 0; c.hidden = false;
        }
        continue;
      }
      const def = WILDS[c.kind];
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      if (c.kind === 'frog' && c.air > 0) c.air = Math.max(0, c.air - dt);

      // the lizard has no love for rain: it is gone until the rain stops
      if (c.kind === 'lizard' && rainy) {
        if (!c.hidden) {
          c.hidden = true; c.bask = false; c.lift = 0;
          c.x = c.hx; c.y = c.hy; c.vx = c.vy = 0;
        }
        continue;
      }
      if (c.kind === 'lizard' && c.hidden) c.hidden = false;

      // the hare goes to ground at dusk and lies in a form in the grass until
      // the light comes back
      if (c.kind === 'hare') {
        if (dusk) {
          if (c.hidden) continue;
          c.fled = 0;
          const dh = Math.hypot(c.hx - c.x, c.hy - c.y);
          if (dh < 10) {
            c.hidden = true; c.vx = c.vy = 0;
            c.x = c.hx; c.y = c.hy;
            leaveForm(c);
          } else {
            const sp = def.rate;
            c.vx = ((c.hx - c.x) / dh) * sp;
            c.vy = ((c.hy - c.y) / dh) * sp;
            c.face = c.vx < 0 ? -1 : 1;
            c.x += c.vx * dt; c.y += c.vy * dt;
            if (terrainAt(c.x, c.y) === 'water') { c.x = c.hx; c.y = c.hy; }
            c.walk += dt;
          }
          continue;
        } else if (c.hidden) {
          c.hidden = false;
          c.x = c.hx; c.y = c.hy; c.vx = c.vy = 0;
        }
      }

      if (c.fled > 0) {
        // it leaves the way its kind leaves: the gull goes up, the rest go along
        c.fled -= dt;
        if (c.kind === 'gull') c.lift = Math.min(1, c.lift + dt * 1.9);
        // a frog gets away in springs, not strides
        if (c.kind === 'frog' && c.air <= 0) { c.airDur = 0.24; c.air = 0.24; }
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.fled <= 0) c.gone = mr(22, 58);
        continue;
      }

      if (G.started && !G.overlay && d < def.flee) {
        const sp = def.speed * 2.6;
        c.vx = ((c.x - p.x) / (d || 1)) * sp;
        c.vy = ((c.y - p.y) / (d || 1)) * sp;
        c.face = c.vx < 0 ? -1 : 1;
        c.fled = c.kind === 'gull' ? 2.6 : 1.1;
        c.peck = 0;
        c.bask = false;
        c.inland = false;
        continue;
      }

      // what each kind does with the hour and the sky
      let still = false;
      if (c.kind === 'gull') {
        if (grey) c.inland = true;
        else if (c.inland && Math.hypot(c.x - c.hx, c.y - c.hy) < 12) {
          c.inland = false; c.vx = 0; c.vy = 0;
        }
        if (c.inland) {
          // stand inland off the wet sand while the sky is grey, and keep still
          // and quiet. A squall does not come out of a clear sky.
          const tx = grey && c.ix != null ? c.ix : c.hx;
          const ty = grey && c.iy != null ? c.iy : c.hy;
          const dh = Math.hypot(tx - c.x, ty - c.y);
          if (dh > 7) {
            const sp = def.rate * 0.85;
            c.vx = ((tx - c.x) / dh) * sp;
            c.vy = ((ty - c.y) / dh) * sp;
            c.peck = 0;
          } else {
            c.vx = 0; c.vy = 0; c.peck = 1;
            still = true;
          }
        }
      } else if (c.kind === 'lizard' && sunny) {
        // out on a warm stone with the sun on its back
        c.vx = 0; c.vy = 0; c.bask = true; c.peck = 1;
        still = true;
      } else if (c.kind === 'lizard') {
        c.bask = false;
      } else if (c.kind === 'frog') {
        c.call = afterRain;
        // It does not walk. It sits, then springs: one short hop, sometimes two
        // or three, then a long sit again. The sitting is most of a frog's day.
        c.hopT = (c.hopT == null ? mr(0.4, 2) : c.hopT) - dt;
        if (c.hopT <= 0 && c.air <= 0) {
          c.hopT = mr(0.9, 3.2);
          c.hops = c.hops > 1 ? c.hops - 1 : (Math.random() < 0.55 ? (Math.random() < 0.4 ? 3 : 2) : 0);
          if (c.hops > 0) {
            // a short spring, and never far from the pool it lives at
            let a = mr(0, TAU);
            if (Math.hypot(c.x - c.hx, c.y - c.hy) > 34) a = Math.atan2(c.hy - c.y, c.hx - c.x) + mr(-0.5, 0.5);
            const rr = mr(9, 26);
            let tx = c.x + Math.cos(a) * rr, ty = c.y + Math.sin(a) * rr;
            if (terrainAt(tx, ty) === 'water' || !insideIsland(tx, ty)) { tx = c.x; ty = c.y; }
            const dd = Math.hypot(tx - c.x, ty - c.y) || 1;
            c.airDur = 0.32;
            c.air = 0.32;
            c.hopT = 0.32 + mr(0.06, 0.24);
            c.vx = ((tx - c.x) / dd) * 62;
            c.vy = ((ty - c.y) / dd) * 62;
            c.face = c.vx < 0 ? -1 : 1;
          } else {
            c.vx = 0; c.vy = 0;
          }
        } else if (c.air <= 0) {
          c.vx = 0; c.vy = 0;
        }
        still = true;
      }

      if (!still) {
        // the everyday business of an animal: a little walking, a lot of doing
        // nothing, always around the same quiet corner of its ground
        c.t -= dt;
        if (c.t <= 0) {
          c.t = mr(1.8, 4.6);
          if (Math.random() < 0.5) {
            c.vx = 0; c.vy = 0;
          } else {
            const a = mr(0, TAU), rr = mr(18, 150);
            const tx = c.hx + Math.cos(a) * rr, ty = c.hy + Math.sin(a) * rr;
            if (terrainAt(tx, ty) !== 'water') {
              const dd = Math.hypot(tx - c.x, ty - c.y) || 1;
              c.vx = ((tx - c.x) / dd) * def.rate;
              c.vy = ((ty - c.y) / dd) * def.rate;
            }
          }
        }
        c.peck -= dt;
        if (c.peck < -1.6) c.peck = mr(1.2, 3.6);
      }

      const ox = c.x, oy = c.y;
      const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
      if (terrainAt(nx, c.y) !== 'water') c.x = nx; else c.vx *= -1;
      if (terrainAt(c.x, ny) !== 'water') c.y = ny; else c.vy *= -1;
      if (c.vx || c.vy) {
        c.face = c.vx < 0 ? -1 : 1;
        c.walk += dt;
      }
      // a gull on the sand leaves webbed tracks behind it
      if (c.kind === 'gull' && !rainy && terrainAt(c.x, c.y) === 'sand') {
        c.track = (c.track || 0) + Math.hypot(c.x - ox, c.y - oy);
        if (c.track >= 16) {
          c.track = 0;
          addWildMark('tracks', c.x, c.y + 1, Math.atan2(c.vy, c.vx || c.face || 1));
        }
      }

      // seeing one is luck. The first time it is worth a sentence; after that it
      // is only itself, which is the point.
      if (!c.hidden && inView(c.x, c.y, 120) && d < 330 && !G.explained['wild-' + c.kind]) {
        explainOnce('wild-' + c.kind, def.title, def.text);
        feel(def.mood, 7, def.label);
        G.spirit = clamp(G.spirit + 2, 0, 100);
      }
    }
  }

  function drawWild(c) {
    const lift = c.lift || 0;
    const wob = Math.sin(c.walk * 15 + c.hx) * 3.2;
    // a frog's own lift: the spring of a hop, off the ground and back down
    const hop = c.kind === 'frog' && c.air > 0 && c.airDur > 0
      ? Math.sin(Math.PI * clamp(1 - c.air / c.airDur, 0, 1)) * 9 : 0;
    ctx.save();
    ctx.translate(c.x, c.y);
    if (lift) {
      ctx.globalAlpha = 1 - lift * 0.7;
      ctx.translate(0, -lift * 30);
    }
    ctx.fillStyle = 'rgba(30, 45, 40, ' + (0.16 * (1 - lift) * (hop ? 1 - hop / 22 : 1)).toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(0, 2, 10, 3.4, 0, 0, TAU); ctx.fill();
    ctx.scale(c.face, 1);

    if (c.kind === 'gull') {
      // the wings go wide when it lifts
      ctx.fillStyle = '#eef1e8';
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.quadraticCurveTo(-14, -12 - lift * 8, -20, -4 - lift * 10);
      ctx.quadraticCurveTo(-11, -5, -3, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -8);
      ctx.quadraticCurveTo(12, -12 - lift * 8, 18, -4 - lift * 10);
      ctx.quadraticCurveTo(9, -5, 2, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dfe4da';
      ctx.beginPath(); ctx.ellipse(-1, -8, 8, 5.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4f6ee';
      ctx.beginPath(); ctx.arc(6, -12, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d99a4e';
      ctx.beginPath();
      ctx.moveTo(9.4, -12); ctx.lineTo(14, -11.2); ctx.lineTo(9.4, -10.2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2c3a33';
      ctx.beginPath(); ctx.arc(7.4, -13, 0.9, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#d99a4e';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(-1, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -3); ctx.lineTo(5, 0); ctx.stroke();
    } else if (c.kind === 'hare') {
      ctx.fillStyle = '#9a7a53';
      ctx.beginPath(); ctx.ellipse(0, -7, 9, 6.4, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7, -12, 5, 4.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a6b48';
      ctx.beginPath(); ctx.ellipse(5.4, -18, 1.8, 6, -0.35, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8.6, -17.4, 1.8, 5.6, -0.1, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e6dcc8';
      ctx.beginPath(); ctx.arc(-8, -6, 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2c3a33';
      ctx.beginPath(); ctx.arc(9.6, -13, 0.9, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a6b48';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(-3 + wob * 0.4, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -2); ctx.lineTo(4 - wob * 0.4, 0); ctx.stroke();
    } else if (c.kind === 'lizard') {
      // a flat warm stone under it when it is out basking in the sun
      if (c.bask) {
        ctx.fillStyle = 'rgba(40, 46, 36, 0.14)';
        ctx.beginPath(); ctx.ellipse(0, 2, 16, 6.4, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#b8ac90';
        ctx.beginPath(); ctx.ellipse(0, -0.5, 13.5, 5.4, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(236, 222, 180, 0.55)';
        ctx.beginPath(); ctx.ellipse(-2, -2, 9, 2.6, 0, 0, TAU); ctx.fill();
      }
      // warm enough to sit apart from the grass, with a pale edge so the stone
      // country does not swallow it
      ctx.fillStyle = '#a6a86a';
      ctx.strokeStyle = '#6b6f45';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(0, -4, 8, 3.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(6, -6, 3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d6d2a0';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-5, -5.4); ctx.quadraticCurveTo(0, -6.6, 5, -5.8); ctx.stroke();
      ctx.strokeStyle = '#a6a86a';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.quadraticCurveTo(-12, -5 + wob, -17, -1 + wob);
      ctx.stroke();
      ctx.lineWidth = 1.1;
      for (const sx of [-4, 2]) {
        ctx.beginPath(); ctx.moveTo(sx, -2); ctx.lineTo(sx - 2, 1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + 2, -2); ctx.lineTo(sx + 4, 1); ctx.stroke();
      }
      ctx.fillStyle = '#2c3a33';
      ctx.beginPath(); ctx.arc(7.4, -6.6, 0.8, 0, TAU); ctx.fill();
    } else {
      // frog
      if (hop) ctx.translate(0, -hop);
      const kick = hop / 9;
      ctx.fillStyle = '#6f9a54';
      // the back legs fold up under it on the ground and go long behind it in
      // the air, which is how a frog gets anywhere
      ctx.beginPath(); ctx.ellipse(-6 - kick * 4, -2 + kick * 1.4, 3.4 + kick * 3, 2.4, kick * 0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6 - kick * 3.6, -2 + kick * 1.4, 3.4 + kick * 2.6, 2.4, -kick * 0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -5, 8, 5.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8fbb69';
      ctx.beginPath(); ctx.arc(-3.4, -9.4, 2.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(3.4, -9.4, 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2c3a33';
      ctx.beginPath(); ctx.arc(-3.4, -9.6, 1, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(3.4, -9.6, 1, 0, TAU); ctx.fill();
      // after rain it calls: the pale throat swells and falls
      if (c.call) {
        const pulse = 0.5 + 0.5 * Math.sin(G.time * 7 + c.hx);
        ctx.fillStyle = 'rgba(206, 232, 168, 0.75)';
        ctx.beginPath(); ctx.arc(0, -2.2, 2 + pulse * 2.3, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- small omens
  // The watcher can lean on the world a little. Nothing here is a command: he
  // still decides what he does with what falls.
  function watchOmen(kind) {
    if (!G.started || G.overlay || G.sleepTimer) return false;
    const cool = G.omenCool[kind] || 0;
    if (G.time < cool) return false;
    const p = G.player;
    if (kind === 'breeze') {
      G.omenCool.breeze = G.time + 22;
      G.gustUntil = G.time + 2.4;
      G.weather.wind = Math.min(1, G.weather.wind + 0.28);
      for (let i = 0; i < 16; i++) {
        const a = mr(0, TAU), rr = mr(40, 260);
        G.omens.push({
          kind: 'leaf', x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr - mr(10, 60),
          t: 0, life: mr(1.4, 3.2), rot: mr(0, TAU), spin: mr(-3, 3),
          vx: mr(60, 150), vy: mr(-30, 10), color: wrpick(['#8fbb69', '#c9b46a', '#7fae63']),
        });
      }
      G.omens.push({ kind: 'gust', t: 0, life: 1.6 });
      for (const c of G.wilds) {
        if (c.kind !== 'gull' || c.gone > 0 || c.fled > 0) continue;
        c.fled = mr(1.4, 2.2);
        c.lift = 0.15;
        c.vx = mr(30, 70);
        c.vy = mr(-30, -8);
      }
      return true;
    }
    if (kind === 'leaf') {
      G.omenCool.leaf = G.time + 14;
      const side = p.facing;
      G.omens.push({
        kind: 'leaf', x: p.x + side * mr(24, 70), y: p.y - mr(60, 95),
        t: 0, life: 5.2, rot: mr(0, TAU), spin: mr(-1.6, 1.6),
        vx: mr(-14, 14), vy: mr(8, 16), color: wrpick(['#8fbb69', '#c9b46a', '#7fae63', '#b4674f']),
      });
      return true;
    }
    if (kind === 'star') {
      if (nightAmount(G.dayFrac) < 0.4) return false;
      G.omenCool.star = G.time + 46;
      G.omens.push({ kind: 'star', t: 0, life: 2.1, x: mr(0.15, 0.8), y: mr(0.08, 0.3) });
      G.starSeen = G.time;
      return true;
    }
    return false;
  }

  function updateOmens(dt) {
    // once in a while on a clear night an old star falls by itself
    if (G.started && !G.overlay && G.time >= G.skyStarAt &&
        nightAmount(G.dayFrac) > 0.5 && skyClarity() > 0.8) {
      G.skyStarAt = G.time + mr(140, 420);
      if (Math.random() < 0.55) {
        G.omens.push({ kind: 'star', t: 0, life: 2.1, x: mr(0.15, 0.8), y: mr(0.08, 0.3) });
        G.starSeen = G.time;
      }
    }
    for (let i = G.omens.length - 1; i >= 0; i--) {
      const o = G.omens[i];
      o.t += dt;
      if (o.t >= o.life) {
        if (o.kind === 'leaf' && o.near !== false) {
          // it landed close to him. He may or may not have been looking.
          const d = Math.hypot(o.x - G.player.x, o.y - G.player.y);
          if (d < 90 && !G.action && Math.random() < 0.5) {
            think(pickOne(['a leaf. no wind in it.', 'that fell from nothing.', 'hm.']));
            feel('wonder', 4, 'a leaf out of nowhere');
          }
        }
        G.omens.splice(i, 1);
        continue;
      }
      if (o.kind === 'leaf') {
        o.vy = Math.min(24, o.vy + dt * 9);
        o.x += (o.vx + Math.sin(o.t * 2.4) * 14) * dt;
        o.y += o.vy * dt;
        o.rot += o.spin * dt;
      } else if (o.kind === 'star' && o.t > 0.5 && o.t < 0.9 && !o.thought) {
        o.thought = true;
        if (!G.overlay && nightAmount(G.dayFrac) > 0.4) {
          feel('wonder', 8, 'a star fell');
          G.spirit = clamp(G.spirit + 4, 0, 100);
          think('something crossed the sky. it did not fall on him.');
          explainOnce('star-fall', 'A star falls.', 'It draws a line over the island and is gone. He does not know what it was, and he is glad he saw it.', 'a falling star');
        }
      }
    }
  }

  function drawOmens() {
    for (const o of G.omens) {
      if (o.kind === 'leaf') {
        const a = clamp((o.life - o.t) / 1.2, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);
        ctx.fillStyle = o.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawGustLines() {
    if (G.time > G.gustUntil) return;
    const k = clamp((G.gustUntil - G.time) / 2.4, 0, 1);
    ctx.save();
    ctx.strokeStyle = 'rgba(238, 244, 230, ' + (0.16 * k).toFixed(3) + ')';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const seed = i * 131.7;
      const x = ((seed * 17 + G.time * 620) % (VW + 160)) - 80;
      const y = 60 + ((seed * 29) % (VH - 120));
      const len = 18 + (i % 4) * 14;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len * 0.5, y - 3, x + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRegionAir() {
    const air = regionAir();
    if (!air.fx) return;
    ctx.save();
    if (air.fx === 'fog') {
      const k = clamp(0.5 + 0.5 * Math.sin(G.time * 0.026 + 2.1), 0.25, 1);
      // a pale skin over everything, so the island looks further off than it is
      ctx.fillStyle = 'rgba(230, 239, 231, ' + (0.07 + 0.05 * k).toFixed(3) + ')';
      ctx.fillRect(0, 0, VW, VH);
      for (let i = 0; i < 8; i++) {
        const y = ((i * 149 + G.time * 9) % (VH + 220)) - 110;
        const x = VW * (0.5 + 0.34 * Math.sin(G.time * 0.07 + i * 1.3));
        ctx.fillStyle = 'rgba(230, 240, 232, ' + (0.12 * k).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(x, y, VW * 0.7, 58 + i * 7, 0, 0, TAU);
        ctx.fill();
      }
      // the wet ground keeps its own weather, and it closes the view in
      const g = ctx.createRadialGradient(VW / 2, VH * 0.46, Math.min(VW, VH) * 0.2, VW / 2, VH * 0.46, Math.max(VW, VH) * 0.66);
      g.addColorStop(0, 'rgba(226, 236, 228, 0)');
      g.addColorStop(1, 'rgba(226, 236, 228, ' + (0.22 + 0.24 * k).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VW, VH);
    } else if (air.fx === 'dust') {
      ctx.strokeStyle = 'rgba(232, 216, 174, 0.2)';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      for (let i = 0; i < 60; i++) {
        const seed = i * 91.3;
        const x = ((seed * 11 + G.time * 260) % (VW + 200)) - 100;
        const y = ((seed * 7 + Math.sin(G.time * 0.6 + i) * 40) % VH);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 14 + (i % 3) * 6, y + 1.5);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(222, 200, 148, 0.05)';
      ctx.fillRect(0, 0, VW, VH);
    } else if (air.fx === 'gust' || air.fx === 'spray') {
      const salt = air.fx === 'spray';
      ctx.strokeStyle = salt ? 'rgba(216, 236, 238, 0.22)' : 'rgba(226, 236, 232, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      const n = salt ? 26 : 34;
      for (let i = 0; i < n; i++) {
        const seed = i * 151.9;
        const x = ((seed * 13 + G.time * (280 + (i % 5) * 40)) % (VW + 200)) - 100;
        const y = ((seed * 31) % VH);
        const len = 22 + (i % 4) * 16;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len, y + len * 0.12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStarFall() {
    for (const o of G.omens) {
      if (o.kind !== 'star') continue;
      const f = clamp(o.t / o.life, 0, 1);
      const x0 = VW * o.x, y0 = VH * o.y;
      const x = x0 + f * VW * 0.42;
      const y = y0 + f * VH * 0.26;
      const a = Math.sin(f * Math.PI);
      ctx.save();
      ctx.strokeStyle = 'rgba(246, 244, 214, ' + (0.85 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - VW * 0.11, y - VH * 0.068);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 252, 226, ' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 2.1, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(250, 246, 210, ' + (0.2 * a).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function regionAir() {
    const b = G.onIslet ? 'islet' : (G.ground || biomeAt(G.player.x, G.player.y));
    return REGION_AIR[b] || REGION_AIR.meadow;
  }

  // The wet ground carries sea fog. It is not a weather state that comes and
  // goes over the island: it is where he is standing, and what he can see there.
  function fogNow() {
    return regionAir().fx === 'fog';
  }

  function updateParticles(dt) {
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const q = G.particles[i];
      q.life -= dt;
      if (q.life <= 0) { G.particles.splice(i, 1); continue; }
      q.vy += q.grav * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.99;
    }
  }

  function updateLabels(dt) {
    for (let i = G.labels.length - 1; i >= 0; i--) {
      const l = G.labels[i];
      l.t += dt;
      if (l.t >= l.life) G.labels.splice(i, 1);
    }
  }

  function updateCamera(dt) {
    const p = G.player;
    const k = 1 - Math.exp(-dt * 5.5);
    let tx = p.x + p.facing * 16, ty = p.y - 18;
    // while he sits over a find, the frame leans part of the way toward it. He
    // stays in the picture and the thing he is looking at is not at its edge.
    if (G.look) {
      if (G.time < G.look.until) {
        tx = lerp(tx, G.look.x, 0.42);
        ty = lerp(ty, G.look.y - 12, 0.42);
      } else {
        G.look = null;
        G.findPlace = null;
      }
    }
    G.cam.x = lerp(G.cam.x, tx, k);
    G.cam.y = lerp(G.cam.y, ty, k);
  }

  function updateUI(dt) {
    G.uiTimer -= dt;
    if (G.uiTimer > 0) return;
    G.uiTimer = 0.1;

    els.barHunger.style.width = G.hunger + '%';
    els.barThirst.style.width = G.thirst + '%';
    els.barSpirit.style.width = G.spirit + '%';
    els.barHunger.classList.toggle('low', G.hunger < 25);
    els.barThirst.classList.toggle('low', G.thirst < 25);
    els.barSpirit.classList.toggle('low', G.spirit < 25);

    els.dayLabel.textContent = 'Day ' + G.day + ' · ' + seasonNow().note;
    els.phaseLabel.textContent = phaseName(G.dayFrac);
    els.sunIcon.textContent = nightAmount(G.dayFrac) > 0.5 ? '☾' : '☀';
    if (els.weatherLabel) els.weatherLabel.textContent = weatherWord();

    const dark = nightAmount(G.dayFrac) < 0.4;
    for (const b of els.omenBtns) {
      const kind = b.dataset.omen;
      const dim = G.time < (G.omenCool[kind] || 0) || (kind === 'star' && dark);
      b.classList.toggle('cooling', dim);
    }

    const intent = G.intent || 'looking around';
    if (intent !== G.modeCache) {
      G.modeCache = intent;
      els.mindText.textContent = intent;
    }

    const amb = G.ambition ? 'aiming to ' + G.ambition.name.toLowerCase() : (G.comfort > 3 ? 'making the place comfortable' : '');
    if (amb !== G.ambCache) {
      G.ambCache = amb;
      els.ambition.textContent = amb;
    }
  }

  function update(dt) {
    G.time += dt;
    updateMind(dt);

    if (G.started) {
      G.saveTimer -= dt;
      if (G.saveTimer <= 0) {
        G.saveTimer = 4;
        saveRun();
      }
    }

    if (!G.started || G.overlay || G.sleepTimer) {
      updateParticles(dt);
      updateLabels(dt);
      updateCrab(dt);
      updateCamera(dt);
      updateUI(dt);
      return;
    }

    advanceTime(dt);
    if (G.dayFrac >= 0.80 && G.dayFrac < 1 && G.journalDay !== G.day) closeDay();
    updateSeason();
    updatePlayer(dt);
    updateWear(dt);
    updateShore();
    trackGround();
    chartAround();
    if (G.learnQueue.length && G.time >= G.nextLearnAt) learn(G.learnQueue.shift());
    updateAction(dt);
    lightTorch();
    updateNeeds(dt);
    updateFeelings(dt);
    updateNodes();
    updateFires(dt);
    updateStructures(dt);
    updatePlots(dt);
    updateWeather(dt);
    updateStormSky();
    updateGroundMarks(dt);
    updateCrab(dt);
    updateWilds(dt);
    updateSail(dt);
    noticeFinds();
    noticeStory();
    noticeNames();
    noticeBroken();
    noticeWonders();
    updateOmens(dt);
    updateParticles(dt);
    updateLabels(dt);
    updateCamera(dt);
    updateUI(dt);

    if (!G.hinted && countLearned() === 0 && G.time - G.startTime > 34) {
      G.hinted = true;
      toast('He is getting on with it.', 'Nobody is telling him anything. He will drink when he is dry, eat when he is hungry, and try things that may not work.');
    }
  }

  // ---------------------------------------------------------------- particles
  function burst(x, y, color, n, spread) {
    n = n || 9;
    spread = spread || 60;
    for (let i = 0; i < n; i++) {
      const a = mr(0, TAU);
      const s = mr(spread * 0.25, spread);
      G.particles.push({
        x: x + mr(-4, 4), y: y + mr(-4, 4),
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 34,
        life: mr(0.4, 0.95), max: 1,
        color, size: mr(1.4, 3.2), grav: 130,
      });
    }
    if (G.particles.length > 280) G.particles.splice(0, G.particles.length - 280);
  }

  // ---------------------------------------------------------------- rendering
  function skyColors() {
    const f = G.dayFrac;
    const n = nightAmount(f);
    if (n > 0.55) return ['#132840', '#1b3a4e', '#173242'];
    if (f > 0.62 && f < 0.9) return ['#5d6f90', '#417585', '#2d5d6d'];
    if (f > 0.14 && f < 0.32) return ['#93a5ae', '#4f8490', '#356b79'];
    return ['#59a0ac', '#3f8894', '#2d6b7a'];
  }

  function render() {
    if (G.started) sfx.tick();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const cols = skyColors();
    const bg = ctx.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, cols[0]);
    bg.addColorStop(0.55, cols[1]);
    bg.addColorStop(1, cols[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    ctx.translate(VW / 2 - G.cam.x, VH / 2 - G.cam.y);
    drawWater();
    drawIsland();
    drawClouds();
    drawWear();
    drawTrail();
    drawDeco();
    drawGroundMarks();
    drawRuinGround();
    drawPlots();
    drawEntities();
    drawOmens();
    drawCuriosityCues();
    drawThought();
    drawLabels();
    drawParticles();
    drawFireflies();
    drawFirelight();
    ctx.restore();

    drawBirds();
    drawRegionAir();
    drawGustLines();
    drawLighting();
    drawNightSky();
    drawStarFall();
    drawRain();
    drawStormFlash();
  }

  // ---------------------------------------------------------------- night sky
  // The open dark round the island is the night, and on a clear night it has
  // something in it: stars, a moon, one star that wanders, and now and then an
  // old star that falls. The moon keeps the same turn of the day that moves the
  // water: it climbs as the tide comes in, hangs highest at high water, and is
  // gone when the water is low. None of this is a lesson or a plan. It is only
  // a sky.
  function skyClarity() {
    if (fogNow()) return 0;
    const w = G.weather.kind;
    if (w === 'clear') return 1;
    if (w === 'cloud') return 0.32;
    if (w === 'rain') return 0.1;
    return 0.04;
  }

  function skyColAt(cols, y) {
    const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const a = rgb(cols[0]), b = rgb(cols[1]), c = rgb(cols[2]);
    const t = clamp(y / VH, 0, 1);
    let out;
    if (t <= 0.55) {
      const k = t / 0.55;
      out = a.map((v, i) => v + (b[i] - v) * k);
    } else {
      const k = (t - 0.55) / 0.45;
      out = b.map((v, i) => v + (c[i] - v) * k);
    }
    // the night has already been laid over the sky by the time this is drawn
    const n = nightAmount(G.dayFrac) * 0.7;
    const f = G.dayFrac;
    const dark = f > 0.64 && f < 0.88 ? [34, 28, 58] : f > 0.14 && f < 0.34 ? [30, 34, 62] : [12, 22, 48];
    return out.map((v, i) => Math.round(v * (1 - n) + dark[i] * n));
  }

  // stars and moon are only drawn where the island is not, so they cannot
  // shine through the ground
  function clipOpenSky() {
    ctx.beginPath();
    ctx.rect(0, 0, VW, VH);
    const ox = VW / 2 - G.cam.x, oy = VH / 2 - G.cam.y;
    for (const path of [G.outline, G.isletPath]) {
      if (!path || path.length < 3) continue;
      ctx.moveTo(path[0][0] + ox, path[0][1] + oy);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0] + ox, path[i][1] + oy);
      ctx.closePath();
    }
    ctx.clip('evenodd');
  }

  function starHash(i, k) {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function drawStars() {
    const vis = nightAmount(G.dayFrac) * skyClarity();
    if (vis < 0.02) return;
    ctx.save();
    for (let i = 0; i < 150; i++) {
      const h1 = starHash(i, 1.7), h2 = starHash(i, 5.3);
      if (vis < 0.4 && i % 3 !== 0) continue;
      const x = h1 * VW;
      const y = h2 * VH * 0.66;
      const tw = 0.5 + 0.5 * Math.sin(G.time * (0.6 + h1 * 1.3) + i * 1.9);
      const big = i % 17 === 0;
      const a = vis * (0.26 + 0.68 * tw) * (big ? 1 : 0.62);
      ctx.fillStyle = 'rgba(238, 246, 255, ' + Math.min(1, a).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, big ? 1.7 : 0.85 + h2 * 0.5, 0, TAU);
      ctx.fill();
      if (big) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 5.5);
        g.addColorStop(0, 'rgba(210, 228, 255, ' + (a * 0.26).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(210, 228, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, TAU);
        ctx.fill();
      }
    }
    // a pale river of fine stars across the rest
    for (let i = 0; i < 90; i++) {
      const h1 = starHash(i + 300, 2.3), h2 = starHash(i + 300, 8.1);
      const x = h1 * VW;
      const y = VH * (0.06 + 0.42 * (x / VW)) + (h2 - 0.5) * VH * 0.16;
      if (y < 0 || y > VH * 0.64) continue;
      const tw = 0.5 + 0.5 * Math.sin(G.time * 1.1 + i * 0.7);
      const a = vis * (0.08 + 0.18 * tw);
      ctx.fillStyle = 'rgba(200, 220, 246, ' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, 0.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // the moon's place is the tide's own turn: high water at midnight, and the
  // moon hangs highest then. It turns through its shapes over twelve days.
  function moonAt() {
    const n = nightAmount(G.dayFrac);
    const tide = tideAt();
    const nt = (G.dayFrac - 0.70 + 1) % 1; // 0 at dusk, 0.30 at midnight, 0.60 at dawn
    const up = clamp((tide - 0.42) / 0.16, 0, 1) * clamp(n * 1.4, 0, 1);
    return {
      x: VW * (0.15 + 0.7 * clamp(nt / 0.60, 0, 1)),
      y: VH * (0.46 - 0.34 * clamp((tide - 0.42) / 0.58, 0, 1)),
      r: clamp(Math.min(VW, VH) * 0.024, 10, 16),
      phase: ((G.day - 1 + G.dayFrac) / 12) % 1,
      a: up,
    };
  }

  function drawMoonRoad(m, a) {
    ctx.save();
    ctx.strokeStyle = 'rgba(228, 236, 232, ' + (0.11 * a).toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    const top = m.y + m.r * 2.2;
    const step = Math.max(8, (VH * 0.96 - top) / 14);
    for (let i = 0; i < 14; i++) {
      const yy = top + i * step;
      if (yy > VH * 0.96) break;
      const w = m.r * (0.9 + i * 0.16);
      const sway = Math.sin(G.time * 0.9 + i * 1.6) * m.r * 0.7;
      ctx.strokeStyle = 'rgba(228, 236, 232, ' + (0.13 * a * (1 - i / 20)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(m.x + sway - w, yy);
      ctx.lineTo(m.x + sway + w, yy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMoon(cols, m, a) {
    const { x, y, r, phase } = m;
    const lit = (1 - Math.cos(TAU * phase)) / 2;
    ctx.save();
    const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4.2);
    halo.addColorStop(0, 'rgba(214, 226, 240, ' + (0.24 * a * (0.3 + 0.7 * lit)).toFixed(3) + ')');
    halo.addColorStop(1, 'rgba(214, 226, 240, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, r * 4.2, 0, TAU); ctx.fill();

    // the lit face, clipped to the disc
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    ctx.fillStyle = 'rgba(240, 236, 208, ' + a.toFixed(3) + ')';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    // everything not lit is the colour of the sky behind it
    if (phase > 0.005 && phase < 0.995) {
      const sh = skyColAt(cols, y);
      ctx.fillStyle = 'rgb(' + sh[0] + ',' + sh[1] + ',' + sh[2] + ')';
      const c = Math.cos(TAU * phase);
      const rx = Math.max(0.001, r * Math.abs(c));
      const waxing = phase < 0.5;
      ctx.beginPath();
      if (waxing) {
        ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, true);
        ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, c > 0);
      } else {
        ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
        ctx.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, c < 0);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // one star that is not fixed: it slips along the sky through the night and
  // comes up in another place the next night
  function drawWanderStar(vis) {
    if (vis < 0.02) return;
    const fx = ((G.day * 0.29 + G.dayFrac) % 1 + 1) % 1;
    const fy = 0.13 + 0.15 * (0.5 + 0.5 * Math.sin(G.day * 2.1 + 0.4));
    const x = VW * (0.1 + 0.8 * fx);
    const y = VH * fy;
    const a = vis * (0.78 + 0.22 * Math.sin(G.time * 0.8));
    ctx.save();
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 9);
    glow.addColorStop(0, 'rgba(255, 238, 196, ' + (0.24 * a).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(255, 238, 196, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 214, ' + Math.min(1, a).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1.9, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 238, 196, ' + (0.5 * a).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
    ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
    ctx.stroke();
    ctx.restore();
  }

  function drawNightSky() {
    const n = nightAmount(G.dayFrac);
    if (n < 0.04 || !G.outline) return;
    const cols = skyColors();
    const cl = skyClarity();
    if (cl <= 0.001) return;
    ctx.save();
    clipOpenSky();
    drawStars();
    const m = moonAt();
    const a = m.a * cl;
    if (a > 0.03) {
      drawMoonRoad(m, a);
      drawMoon(cols, m, a);
    }
    drawWanderStar(n * cl);
    ctx.restore();
  }

  function drawClouds() {
    ctx.save();
    const wind = 6 + G.weather.wind * 22;
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 640 + G.time * wind) % (WORLD_W + 1300)) - 650;
      const cy = 260 + ((i * 421) % 1400);
      const rx = 230 + (i % 3) * 110;
      const ry = rx * 0.38;
      const a = (0.03 + G.weather.wind * 0.035) * (0.7 + 0.3 * Math.sin(G.time * 0.3 + i));
      ctx.fillStyle = 'rgba(22, 48, 42, ' + a + ')';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(cx + (k - 1) * rx * 0.4, cy + k * ry * 0.2, rx * 0.62, ry * 0.85, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function grassHash(x, y) {
    const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  // blades per ground: dry and short on the sand country, tall and dark in the
  // woods, almost nothing on bare stone
  const GRASS_STYLE = {
    meadow: ['rgba(102, 132, 78, 0.3)', 'rgba(196, 214, 148, 0.16)', 1, 0.55, 0.26],
    forest: ['rgba(58, 88, 58, 0.4)', 'rgba(108, 138, 84, 0.15)', 1.28, 0.62, 0.3],
    marsh: ['rgba(84, 112, 72, 0.34)', 'rgba(160, 184, 120, 0.14)', 1.34, 0.5, 0.22],
    dunes: ['rgba(186, 166, 108, 0.3)', 'rgba(232, 216, 166, 0.16)', 0.72, 0.72, 0.42],
    crags: ['rgba(116, 122, 104, 0.16)', 'rgba(186, 192, 172, 0.1)', 0.55, 0.9, 0.72],
  };

  function drawGrassTexture() {
    const step = 24;
    const x0 = Math.floor((G.cam.x - VW / 2 - step) / step) * step;
    const y0 = Math.floor((G.cam.y - VH / 2 - step) / step) * step;
    const x1 = G.cam.x + VW / 2 + step;
    const y1 = G.cam.y + VH / 2 + step;
    ctx.save();
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      const off = pass ? step * 0.5 : 0;
      const segs = {};
      for (let x = x0 + off; x < x1; x += step) {
        for (let y = y0 + off; y < y1; y += step) {
          if (terrainAt(x, y) !== 'grass') continue;
          const b = biomeAt(x, y);
          const st = GRASS_STYLE[b] || GRASS_STYLE.meadow;
          const h = grassHash(x + (pass ? 7 : 0), y - 3);
          if (h > (pass ? st[4] : st[3])) continue;
          const px = x + h * step;
          const py = y + grassHash(y + 2, x) * step;
          const tall = (pass ? 2.4 + h * 3 : 2.5 + h * 4.5) * st[2];
          const lean = (h - 0.5) * (pass ? 2.6 : 3.4);
          (segs[b] || (segs[b] = [])).push(px, py, px + lean, py - tall);
        }
      }
      for (const id in segs) {
        const arr = segs[id];
        const st = GRASS_STYLE[id] || GRASS_STYLE.meadow;
        ctx.strokeStyle = pass ? st[1] : st[0];
        ctx.lineWidth = pass ? 1 : 1.15;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 4) {
          ctx.moveTo(arr[i], arr[i + 1]);
          ctx.lineTo(arr[i + 2], arr[i + 3]);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // The season laid over the grass: dust and a dried-out tint in the dry, dark
  // wet earth in the wet, and a pale new green when the year turns back.
  function drawSeasonGround() {
    const m = seasonMix();
    if (m.dry < 0.01 && m.wet < 0.01 && m.fresh < 0.01) return;
    const x0 = G.cam.x - VW / 2 - 40, y0 = G.cam.y - VH / 2 - 40;
    const w = VW + 80, h = VH + 80;
    ctx.save();
    pathFromPoints(ctx, G.outlineGrass);
    ctx.clip();
    if (m.dry > 0.01) {
      ctx.fillStyle = 'rgba(214, 190, 122, ' + (0.22 * m.dry) + ')';
      ctx.fillRect(x0, y0, w, h);
      // dust flecks carried low on the wind
      const drift = (G.time * 22) % 120;
      ctx.fillStyle = 'rgba(238, 224, 178, ' + (0.42 * m.dry) + ')';
      for (let i = 0; i < 110; i++) {
        const px = x0 + ((i * 173.1 + drift * (1 + (i % 3) * 0.2)) % w);
        const py = y0 + ((i * 97.7 + Math.sin(i * 1.3) * 26 + w * 0.37) % h);
        ctx.beginPath();
        ctx.arc(px, py, 1 + (i % 3) * 0.45, 0, TAU);
        ctx.fill();
      }
    }
    if (m.wet > 0.01) {
      // dark wet earth, with darker damp patches under the grass
      ctx.fillStyle = 'rgba(32, 52, 38, ' + (0.23 * m.wet) + ')';
      ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = 'rgba(26, 44, 34, ' + (0.24 * m.wet) + ')';
      for (let i = 0; i < 90; i++) {
        const px = x0 + ((i * 211.3 + 37) % w);
        const py = y0 + ((i * 131.9 + 53) % h);
        ctx.beginPath();
        ctx.ellipse(px, py, 5 + (i % 4) * 2, 2.4 + (i % 3), i * 0.7, 0, TAU);
        ctx.fill();
      }
    }
    if (m.fresh > 0.01) {
      ctx.fillStyle = 'rgba(196, 228, 146, ' + (0.18 * m.fresh) + ')';
      ctx.fillRect(x0, y0, w, h);
    }
    ctx.restore();
  }

  function drawBirds() {
    if (nightAmount(G.dayFrac) > 0.45) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(38, 58, 54, 0.4)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const span = VW + 700;
      const x = ((G.time * (26 + i * 7) + i * 520) % span) - 350;
      const y = 90 + (i % 3) * 46 + Math.sin(G.time * 0.9 + i * 2) * 7;
      const flap = Math.sin(G.time * 7 + i) * 3.4;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + flap);
      ctx.quadraticCurveTo(x - 2, y - 2, x, y);
      ctx.quadraticCurveTo(x + 2, y - 2, x + 6, y + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRain() {
    const kind = G.weather.kind;
    if (kind !== 'rain' && kind !== 'storm') return;
    const storm = kind === 'storm';
    ctx.save();
    ctx.strokeStyle = storm ? 'rgba(206, 232, 240, 0.4)' : 'rgba(204, 230, 236, 0.3)';
    ctx.lineWidth = 1.1;
    const n = storm ? 170 : 95;
    const speed = storm ? 900 : 620;
    for (let i = 0; i < n; i++) {
      const seed = i * 97.13;
      const x = ((seed * 13 + G.time * 120) % (VW + 140)) - 70;
      const y = ((seed * 7 + G.time * speed) % (VH + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
      ctx.stroke();
    }
    ctx.restore();
  }

  // A squall throws a pale flash out over the water every so often, more often
  // at night: a jagged line in the far sky and a brief wash of pale light over
  // the top of the frame. It says nothing and changes nothing; the thunder
  // comes after a beat from the sea. Nothing here is saved.
  function drawStormFlash() {
    if (G.weather.kind !== 'storm' || G.asleep) return;
    const age = G.time - stormSky.at;
    if (age < 0 || age > 0.62) return;
    // a first stab, a dim breath, then a second shorter flare
    let k;
    if (age < 0.07) k = 1;
    else if (age < 0.15) k = 0.3;
    else if (age < 0.25) k = 0.85;
    else k = Math.max(0, 1 - (age - 0.25) / 0.37) * 0.4;
    if (k <= 0.01) return;
    const night = nightAmount(G.dayFrac);
    const dist = stormSky.dist;
    // a flash farther out is dimmer; the dark makes any of them show more
    const gl = (0.4 + 0.6 * dist) * (0.8 + 0.5 * night) * k;
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 0, VH * 0.6);
    g.addColorStop(0, 'rgba(212, 230, 255, ' + Math.min(0.4, 0.24 * gl).toFixed(3) + ')');
    g.addColorStop(0.45, 'rgba(204, 224, 250, ' + Math.min(0.2, 0.1 * gl).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(200, 220, 246, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH * 0.6);
    if (stormSky.bolt && age < 0.31) {
      const bk = age < 0.25 ? k : Math.max(0, 1 - (age - 0.25) / 0.06);
      if (bk > 0.04) {
        const rnd = (i) => {
          const v = Math.sin((stormSky.seed + i * 17) * 12.9898) * 43758.5453;
          return v - Math.floor(v);
        };
        const x0 = stormSky.x * VW;
        const yEnd = VH * (0.2 + 0.14 * (1 - dist) + rnd(1) * 0.08);
        const pts = [[x0, -8]];
        const segs = 7;
        for (let i = 1; i <= segs; i++) {
          const t = i / segs;
          pts.push([
            x0 + (rnd(i * 2) - 0.5) * (18 + 26 * t),
            -8 + (yEnd + 8) * t,
          ]);
        }
        const stroke = (p, w, a) => {
          ctx.strokeStyle = 'rgba(230, 241, 255, ' + a.toFixed(3) + ')';
          ctx.lineWidth = w;
          ctx.beginPath();
          for (let i = 0; i < p.length; i++) {
            if (i) ctx.lineTo(p[i][0], p[i][1]);
            else ctx.moveTo(p[i][0], p[i][1]);
          }
          ctx.stroke();
        };
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        stroke(pts, 5, 0.14 * bk);
        stroke(pts, 1.7, 0.8 * bk);
        // one short fork on the way down
        const fi = 3 + Math.floor(rnd(4) * 2);
        const fp = [pts[fi].slice()];
        for (let i = 1; i <= 3; i++) {
          fp.push([pts[fi][0] + (rnd(20 + i) - 0.2) * 34 * i, pts[fi][1] + 22 * i + rnd(30 + i) * 9]);
        }
        stroke(fp, 1, 0.45 * bk);
      }
    }
    ctx.restore();
  }

  function drawTrail() {
    if (G.trail.length < 3) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(126, 104, 70, 0.1)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    for (let i = 0; i < G.trail.length; i++) {
      const t = G.trail[i];
      if (i === 0) ctx.moveTo(t.x, t.y); else ctx.lineTo(t.x, t.y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(206, 186, 138, 0.16)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }

  // a stable number per cell, so the ground does not crawl as the camera moves.
  // Two builds of the same cell always get the same offset and the same grit.
  function cellNoise(ix, iy, salt) {
    let h = (ix * 374761393 + iy * 668265263 + salt * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // the ground he keeps crossing, worn pale by the crossing. He walks it because
  // it is there, and it is quicker because he walks it.
  //
  // A pad per grid cell read as a row of stamps, so the worn cells are joined
  // into chains: a chain has a direction, which is what makes the ground look
  // like a path and not a spill. Dirt at the edge, packed pale in the middle, a
  // little grit where the wear is deep.
  const WEAR_MASK = 0.4;
  let wearDirtCv = null, wearPaleCv = null;
  function wearLayer(cv) {
    const w = Math.max(2, Math.round(VW * WEAR_MASK)), h = Math.max(2, Math.round(VH * WEAR_MASK));
    if (!cv) cv = document.createElement('canvas');
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    return { cv: cv, c: c };
  }
  function drawWear() {
    const cells = [];
    for (const k in G.wear) {
      const w = G.wear[k];
      if (w < 0.14) continue;
      const parts = k.split(',');
      const ix = Number(parts[0]), iy = Number(parts[1]);
      const x = (ix + 0.5) * WEAR_CELL, y = (iy + 0.5) * WEAR_CELL;
      if (!inView(x, y, 90)) continue;
      // beach sand is bare and pale already, so the packing there is darker and
      // speckled instead of pale. On bare sand a pale band reads as a cloud.
      cells.push({ ix: ix, iy: iy, x: x, y: y, w: w, sand: terrainAt(x, y) === 'sand' });
    }
    if (!cells.length) return;

    const at = new Map();
    for (const c of cells) at.set(c.ix + ',' + c.iy, c);
    const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const used = new Set();
    const ends = [];
    const free = [];
    for (const c of cells) {
      let n = 0;
      for (const d of DIRS) if (at.has((c.ix + d[0]) + ',' + (c.iy + d[1]))) n++;
      c.n = n;
      (n <= 1 ? ends : free).push(c);
    }

    // follow a line from one end of it, always taking the least turn, so the
    // chain runs the way his feet did instead of zigzagging across the band
    const walk = (start) => {
      const chain = [start];
      used.add(start.ix + ',' + start.iy);
      let prev = null, cur = start;
      for (;;) {
        let next = null, best = -2;
        for (const d of DIRS) {
          const n = at.get((cur.ix + d[0]) + ',' + (cur.iy + d[1]));
          if (!n || used.has(n.ix + ',' + n.iy)) continue;
          let score = 0;
          if (prev) {
            const ax = cur.x - prev.x, ay = cur.y - prev.y;
            const bx = n.x - cur.x, by = n.y - cur.y;
            const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
            score = (ax * bx + ay * by) / (la * lb);
          }
          if (score > best) { best = score; next = n; }
        }
        if (!next) break;
        used.add(next.ix + ',' + next.iy);
        chain.push(next);
        prev = cur; cur = next;
      }
      return chain;
    };
    const chains = [];
    for (const c of ends) if (!used.has(c.ix + ',' + c.iy)) chains.push(walk(c));
    for (const c of free) if (!used.has(c.ix + ',' + c.iy)) chains.push(walk(c));

    // Tracks that run close together used to be a stack of separate lines, and
    // near a hut or a fire that looked like tiger stripes. So the dirt and the
    // packed pale go into two small offscreen masks instead, painted solid. Two
    // solid shapes that touch merge into one shape, so a stack of tracks becomes
    // one trodden band: no line, no stripe, but the same thickness. Each mask is
    // only 0.4 of the screen, so the stretch up to full size softens its edge.
    const dirt = wearLayer(wearDirtCv); wearDirtCv = dirt.cv;
    const pale = wearLayer(wearPaleCv); wearPaleCv = pale.cv;
    const sx = (x) => (x - G.cam.x + VW / 2) * WEAR_MASK;
    const sy = (y) => (y - G.cam.y + VH / 2) * WEAR_MASK;
    dirt.c.fillStyle = '#7a6442';
    dirt.c.strokeStyle = '#7a6442';
    dirt.c.lineCap = 'round';
    dirt.c.lineJoin = 'round';
    pale.c.fillStyle = '#c9b184';
    pale.c.strokeStyle = '#c9b184';
    pale.c.lineCap = 'round';
    pale.c.lineJoin = 'round';
    const GRASS_DIRT = '#7a6442', SAND_DIRT = '#7c6945', SAND_CORE = '#6a583a';
    for (const ch of chains) {
      let wsum = 0, nsum = 0, ssum = 0;
      for (const c of ch) { wsum += c.w; nsum += c.n; if (c.sand) ssum++; }
      const w = wsum / ch.length;
      const onSand = ssum * 2 > ch.length;
      // how many worn cells sit against each cell of this chain. A trail on its
      // own has two: the way in and the way out. A gang of tracks has more, and
      // two tracks that run 44 px apart must be drawn wider than 44 px, or the
      // bare gap between them reads as a stripe.
      const alone = nsum / ch.length;
      const crowded = alone > 2.7;
      const spread = crowded ? Math.min(20, 8 + (alone - 2.7) * 14) : 0;
      const jx = (cellNoise(ch[0].ix, ch[0].iy, 3) - 0.5) * 9;
      const jy = (cellNoise(ch[0].ix, ch[0].iy, 7) - 0.5) * 9;
      if (onSand) {
        // Bare sand shows every edge, so the cell grid shows too: a stroke from
        // cell to cell comes out as a staircase with straight sides, and one
        // smooth stroke over it reads as a soft tan cloud. So the line is drawn
        // as a curve through the cells, with a lumpy pad on each cell and a
        // darker packed core down the middle. The rim then wanders like trodden
        // sand, and the mottling and grains below give it something to be.
        const pts = ch.map((p) => [sx(p.x + jx), sy(p.y + jy)]);
        const curve = (c2) => {
          c2.beginPath();
          if (pts.length < 2) return;
          c2.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length - 1; i++) {
            c2.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
          }
          const last = pts[pts.length - 1];
          c2.lineTo(last[0], last[1]);
        };
        // Two tracks 44 px apart are one cell apart, so the chain doubles back
        // and the two passes come out as two stripes with bare sand between
        // them. When the tracks bunch, the band is widened by one cell so the
        // passes overlap, and the pads grow to meet, so the gap fills in.
        const wide = crowded ? WEAR_CELL : 0;
        dirt.c.strokeStyle = SAND_DIRT;
        dirt.c.fillStyle = SAND_DIRT;
        dirt.c.lineWidth = (20 + w * 11 + wide) * WEAR_MASK;
        curve(dirt.c); dirt.c.stroke();
        if (pts.length === 1) { dirt.c.beginPath(); dirt.c.arc(pts[0][0], pts[0][1], dirt.c.lineWidth / 2, 0, TAU); dirt.c.fill(); }
        for (const p of ch) {
          const r1 = cellNoise(p.ix, p.iy, 41), r2 = cellNoise(p.ix, p.iy, 43);
          const rr = WEAR_CELL * (crowded ? 0.5 + p.w * 0.1 : 0.28 + p.w * 0.12) * (0.8 + r1 * 0.45) * WEAR_MASK;
          dirt.c.beginPath();
          dirt.c.ellipse(sx(p.x + jx + (r1 - 0.5) * 11), sy(p.y + jy + (r2 - 0.5) * 9), rr * 1.25, rr, r1 * 3, 0, TAU);
          dirt.c.fill();
        }
        // a bunch of tracks has no one packed middle, so no dark core there
        if (!crowded) {
          dirt.c.strokeStyle = SAND_CORE;
          dirt.c.lineWidth = (9 + w * 7) * WEAR_MASK;
          curve(dirt.c); dirt.c.stroke();
        }
      } else {
        dirt.c.strokeStyle = GRASS_DIRT;
        dirt.c.beginPath();
        for (let i = 0; i < ch.length; i++) {
          const x = sx(ch[i].x + jx), y = sy(ch[i].y + jy);
          if (i === 0) dirt.c.moveTo(x, y);
          else dirt.c.lineTo(x, y);
        }
        if (ch.length === 1) dirt.c.lineTo(sx(ch[0].x + jx) + 0.01, sy(ch[0].y + jy));
        dirt.c.lineWidth = (23 + w * 13 + spread) * WEAR_MASK;
        dirt.c.stroke();
      }
      // A trail that keeps to itself keeps its pale middle line: that is what
      // reads as a path. A bunch of tracks has no one middle, so it gets patches
      // below instead of a row of pale lines. Sand gets neither: the band there
      // is packed and dark, and the grit below gives it its texture.
      if (w > 0.3 && !crowded && !onSand) {
        pale.c.beginPath();
        for (let i = 0; i < ch.length; i++) {
          const x = sx(ch[i].x + jx), y = sy(ch[i].y + jy);
          if (i === 0) pale.c.moveTo(x, y);
          else pale.c.lineTo(x, y);
        }
        if (ch.length === 1) pale.c.lineTo(sx(ch[0].x + jx) + 0.01, sy(ch[0].y + jy));
        pale.c.lineWidth = (8 + w * 9) * WEAR_MASK;
        pale.c.stroke();
      }
    }
    // bare, packed ground where tracks bunch. Patches are painted solid, so
    // touching ones join into one flat area. Stacking their alpha is what made
    // the stripes, and the size of each patch carries the depth of the wear.
    for (const c of cells) {
      if (c.sand || c.n < 3 || c.w < 0.36) continue;
      const jx = (cellNoise(c.ix, c.iy, 31) - 0.5) * 10;
      const jy = (cellNoise(c.ix, c.iy, 37) - 0.5) * 10;
      const r = WEAR_CELL * (0.46 + c.w * 0.22) * WEAR_MASK;
      pale.c.beginPath();
      pale.c.ellipse(sx(c.x + jx), sy(c.y + jy), r, r, 0, 0, TAU);
      pale.c.fill();
    }

    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 0.22;
    ctx.drawImage(dirt.cv, 0, 0, dirt.cv.width, dirt.cv.height, 0, 0, VW, VH);
    ctx.globalAlpha = 0.38;
    ctx.drawImage(pale.cv, 0, 0, pale.cv.width, pale.cv.height, 0, 0, VW, VH);
    ctx.restore();

    ctx.save();
    // grit: two specks at most per worn cell, from the cell's own number
    for (const c of cells) {
      if (c.w < 0.3) continue;
      // sand is bare, so it needs more specks than grass to look trodden: wet
      // grains turned up dark, dry grains kicked loose and pale
      const n = c.sand ? (c.w > 0.55 ? 3 : 2) : (c.w > 0.62 ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const r1 = cellNoise(c.ix, c.iy, 11 + i);
        const r2 = cellNoise(c.ix, c.iy, 19 + i);
        const r3 = cellNoise(c.ix, c.iy, 23 + i);
        const x = c.x + (r1 - 0.5) * (c.sand ? 38 : 34), y = c.y + (r2 - 0.5) * (c.sand ? 30 : 26);
        if (c.sand) ctx.fillStyle = r3 > 0.45 ? 'rgba(96, 78, 48, 0.32)' : 'rgba(240, 226, 188, 0.34)';
        else ctx.fillStyle = r3 > 0.55 ? 'rgba(96, 78, 52, 0.2)' : 'rgba(228, 212, 170, 0.26)';
        ctx.beginPath();
        ctx.ellipse(x, y, (c.sand ? 1.6 : 1.5) + r1 * 1.5, (c.sand ? 1.1 : 1) + r2 * 0.95, r1 * 3, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // the island's own ground: pale scoured patches where nothing takes, and dark
  // rich ones that everything wants to grow in. No label, no marker, no hint.
  function drawSoil() {
    for (const p of G.soilPatches || []) {
      if (!inView(p.x, p.y, p.r + 70)) continue;
      const barren = p.kind === 'barren';
      ctx.save();
      const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.12, p.x, p.y, p.r);
      if (barren) {
        grad.addColorStop(0, 'rgba(188, 169, 124, 0.88)');
        grad.addColorStop(0.5, 'rgba(194, 178, 136, 0.6)');
        grad.addColorStop(1, 'rgba(200, 192, 158, 0)');
      } else {
        grad.addColorStop(0, 'rgba(60, 96, 50, 0.4)');
        grad.addColorStop(0.6, 'rgba(64, 102, 52, 0.2)');
        grad.addColorStop(1, 'rgba(68, 108, 54, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.78, p.seed || 0, 0, TAU);
      ctx.fill();

      const n = Math.round(p.r / 9);
      for (let i = 0; i < n; i++) {
        const a = (i * 2.399 + (p.seed || 0)) % TAU;
        const rr = Math.sqrt((i + 0.5) / n) * p.r * 0.84;
        const x = p.x + Math.cos(a) * rr;
        const y = p.y + Math.sin(a) * rr * 0.78;
        if (barren) {
          ctx.strokeStyle = 'rgba(112, 96, 70, ' + (0.2 + (i % 3) * 0.08) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a * 3) * 13, y + Math.sin(a * 2) * 5);
          ctx.stroke();
          if (i % 3 === 0) {
            // a few dry stems, so the patch reads as ground that gave up
            ctx.strokeStyle = 'rgba(170, 154, 108, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 3, y + 2);
            ctx.lineTo(x + 5, y - 4);
            ctx.stroke();
          }
          if (i % 4 === 0) {
            ctx.fillStyle = 'rgba(168, 164, 150, 0.55)';
            ctx.beginPath(); ctx.ellipse(x, y, 2.4, 1.5, a, 0, TAU); ctx.fill();
          }
        } else {
          ctx.fillStyle = 'rgba(50, 82, 42, ' + (0.16 + (i % 3) * 0.06) + ')';
          ctx.beginPath(); ctx.ellipse(x, y, 4.4, 2.4, a, 0, TAU); ctx.fill();
          if (i % 5 === 0) {
            ctx.fillStyle = 'rgba(238, 230, 168, 0.5)';
            ctx.beginPath(); ctx.arc(x, y - 2, 1.3, 0, TAU); ctx.fill();
          }
        }
      }

      if (barren) {
        for (let i = 0; i < 4; i++) {
          const a = (i * 1.9 + (p.seed || 0)) % TAU;
          const rr = p.r * (0.3 + i * 0.12);
          const x = p.x + Math.cos(a) * rr;
          const y = p.y + Math.sin(a) * rr * 0.78;
          ctx.fillStyle = '#aeac9f';
          ctx.beginPath(); ctx.ellipse(x, y, 4.2, 2.8, a, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.beginPath(); ctx.ellipse(x - 1, y - 1, 2, 1.3, a, 0, TAU); ctx.fill();
        }
      } else {
        // a little wild clover, where the ground is good
        ctx.strokeStyle = 'rgba(122, 160, 98, 0.5)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
          const a = (i * 2.1 + (p.seed || 0)) % TAU;
          const rr = p.r * (0.25 + i * 0.1);
          const x = p.x + Math.cos(a) * rr;
          const y = p.y + Math.sin(a) * rr * 0.78;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 4); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // the ground around a man's fire gets worn, and there are lines between the
  // things he uses every day
  function drawYard() {
    if (!G.home) return;
    const h = G.home;
    if (!inView(h.x, h.y, 280)) return;
    ctx.save();
    const g = ctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, 190);
    g.addColorStop(0, 'rgba(198, 174, 126, 0.28)');
    g.addColorStop(0.5, 'rgba(188, 168, 124, 0.13)');
    g.addColorStop(1, 'rgba(188, 168, 124, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 196, 138, 0, 0, TAU); ctx.fill();

    const marks = [G.garden, buildAt('well'), buildAt('granary')].filter(Boolean);
    ctx.strokeStyle = 'rgba(176, 154, 112, 0.2)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    for (const m of marks) {
      ctx.beginPath();
      ctx.moveTo(h.x, h.y + 16);
      ctx.quadraticCurveTo((h.x + m.x) / 2 + 14, (h.y + m.y) / 2 + 8, m.x, m.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlots() {
    for (const pl of G.plots) {
      if (!inView(pl.x, pl.y, 120)) continue;
      const q = pl.soil == null ? 0.6 : pl.soil;
      const failed = !!pl.failed;
      const thin = q < SOIL_DEAD;
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.rotate(-0.05);
      ctx.fillStyle = 'rgba(30, 45, 40, 0.14)';
      ctx.beginPath(); ctx.ellipse(0, 2, 31, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = failed ? '#a99a7b' : thin ? '#9c8a68' : q < SOIL_GOOD ? '#7f5f3d' : '#6d5237';
      ctx.beginPath(); ctx.roundRect(-26, -15, 52, 30, 6); ctx.fill();
      ctx.strokeStyle = failed ? 'rgba(96, 84, 62, 0.62)' : 'rgba(58, 42, 26, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(96, 72, 46, 0.17)';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(-22, i * 5); ctx.lineTo(22, i * 5); ctx.stroke();
      }
      // a little clod and crumb, so it reads as earth and not as a crate
      ctx.fillStyle = failed ? 'rgba(198, 184, 150, 0.45)' : 'rgba(58, 42, 26, 0.2)';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.ellipse(-20 + ((i * 37) % 42), -10 + ((i * 23) % 22), 1.6, 1.1, i, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 238, 200, 0.09)';
      ctx.beginPath(); ctx.roundRect(-26, -15, 52, 6, 5); ctx.fill();
      if (thin || failed) {
        // grit in ground that is mostly not ground
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = 'rgba(180, 175, 158, 0.6)';
          ctx.beginPath(); ctx.ellipse(-16 + i * 8, -7 + (i % 2) * 10, 2.2, 1.4, i, 0, TAU); ctx.fill();
        }
      }
      const grow = pl.ripe ? 1 : clamp(pl.growth / 55, 0, 1);
      for (let i = 0; i < 5; i++) {
        const px = -17 + i * 8.6;
        if (failed) {
          const droop = Math.sin(G.time * 0.8 + i) * 1.1;
          ctx.strokeStyle = 'rgba(172, 158, 100, ' + (0.75 + 0.15 * Math.sin(G.time + i)) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, -4);
          ctx.quadraticCurveTo(px + 4, -7, px + 5 + droop, -10);
          ctx.stroke();
          ctx.fillStyle = 'rgba(190, 178, 116, 0.8)';
          ctx.beginPath(); ctx.ellipse(px + 5 + droop, -10, 1.8, 1.1, 0.6, 0, TAU); ctx.fill();
          continue;
        }
        const ph = 5 + grow * 21;
        ctx.strokeStyle = pl.ripe ? '#c6a659' : q < SOIL_GOOD ? '#94a862' : '#7fa055';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, -4);
        ctx.quadraticCurveTo(px + 2 + Math.sin(G.time * 1.4 + i) * 1.5, -ph * 0.6, px + Math.sin(G.time + i) * 2.4, -ph);
        ctx.stroke();
        if (pl.ripe) {
          ctx.fillStyle = '#e0bb62';
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.ellipse(px + Math.sin(G.time + i) * 2.4 + (k - 1) * 2.2, -ph + 2 + k * 1.5, 1.7, 2.6, 0.4, 0, TAU);
            ctx.fill();
          }
        } else if (grow > 0.25 && i % 2 === 0) {
          ctx.fillStyle = 'rgba(139, 173, 96, 0.85)';
          ctx.beginPath(); ctx.ellipse(px + 3, -ph * 0.6, 3.2, 1.7, -0.5, 0, TAU); ctx.fill();
        }
      }
      if (failed) {
        // sun-baked cracks in a bed that never took
        ctx.strokeStyle = 'rgba(92, 78, 56, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-18, 7); ctx.lineTo(-7, 2); ctx.lineTo(2, 7); ctx.lineTo(12, 1); ctx.lineTo(20, 6);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawWater() {
    ctx.save();
    ctx.lineCap = 'round';

    // shelves of colour, deeper as they go out
    for (let i = G.ripples.length - 1; i >= 0; i--) {
      pathFromPoints(ctx, G.ripples[i]);
      ctx.fillStyle = 'rgba(26, 92, 108, ' + (0.05 + i * 0.022) + ')';
      ctx.fill();
    }

    // glints on the open water
    for (let i = 0; i < 90; i++) {
      const a = (i * 2.399) % TAU;
      const rr = 1.06 + ((i * 0.137) % 0.55);
      const x = CX + Math.cos(a) * RX * islandR(a) * rr;
      const y = CY + Math.sin(a) * RY * islandR(a) * rr;
      if (!inView(x, y, 60)) continue;
      const tw = 0.5 + 0.5 * Math.sin(G.time * 1.5 + i * 1.7);
      ctx.strokeStyle = 'rgba(228, 250, 246, ' + (0.11 * tw) + ')';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(x, y, 6 + tw * 5, 1.6, 0, 0, TAU);
      ctx.stroke();
    }

    for (let i = 0; i < G.ripples.length; i++) {
      const a = 0.10 * (1 - i * 0.14) * (0.65 + 0.35 * Math.sin(G.time * 0.5 + i * 1.4));
      ctx.strokeStyle = 'rgba(208, 241, 236, ' + Math.max(0, a) + ')';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([64, 118]);
      ctx.lineDashOffset = G.time * (7 + i * 4);
      pathFromPoints(ctx, G.ripples[i]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    drawSail();
    drawSandbar();
  }

  // A sail on the horizon: a hull the size of a fingernail and one pale
  // triangle. It is drawn before the island, so the land is always in front.
  function drawSail() {
    const s = G.sail;
    if (!s || !s.x) return;
    if (!inView(s.x, s.y, 40)) return;
    const bob = Math.sin(G.time * 0.9 + s.seed) * 1.6;
    const x = s.x, y = s.y + bob;
    ctx.save();
    // the water it sits in
    ctx.fillStyle = 'rgba(24, 84, 100, 0.22)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 13, 3.4, 0, 0, TAU); ctx.fill();
    // hull
    ctx.strokeStyle = 'rgba(58, 52, 44, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.quadraticCurveTo(x, y + 4, x + 7, y);
    ctx.stroke();
    // the sail, pale against the water
    ctx.fillStyle = 'rgba(246, 240, 220, 0.92)';
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 1);
    ctx.lineTo(x - 1, y - 15);
    ctx.lineTo(x + 8, y - 2);
    ctx.closePath();
    ctx.fill();
    // a smaller sail forward of it
    ctx.fillStyle = 'rgba(240, 234, 214, 0.7)';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 1);
    ctx.lineTo(x - 3, y - 10);
    ctx.lineTo(x - 8, y - 2);
    ctx.closePath();
    ctx.fill();
    // its own small light at night, so it is a thing and not a smudge
    const n = nightAmount(G.dayFrac);
    if (n > 0.25) {
      ctx.fillStyle = 'rgba(255, 226, 160, ' + (0.55 * n) + ')';
      ctx.beginPath(); ctx.arc(x + 2, y - 8, 1.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // The bar is a pale line under the water all day, and a walk at low tide. It
  // goes under the island, because the island is drawn after it.
  function drawSandbar() {
    if (!inView(SANDBAR.mid.x, SANDBAR.mid.y, 700)) return;
    const dry = barDry();
    const left = [], right = [];
    for (let i = 0; i < BAR_PTS.length; i++) {
      const p = BAR_PTS[i];
      const q = BAR_PTS[Math.min(BAR_PTS.length - 1, i + 1)];
      const o = BAR_PTS[Math.max(0, i - 1)];
      const dx = q[0] - o[0], dy = q[1] - o[1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      // the edges wander, so it is a bank and not a ruler
      const w = BAR_HALF + Math.sin(i * 1.7) * 7 + Math.cos(i * 0.9) * 5;
      left.push([p[0] + nx * w, p[1] + ny * w]);
      right.push([p[0] - nx * w, p[1] - ny * w]);
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    if (dry) {
      ctx.fillStyle = '#d9c291';
      ctx.fill();
      // the darker line of a bank the water has only just left
      ctx.strokeStyle = 'rgba(158, 134, 92, 0.6)';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      // under the water it is only a paler line, and easy to miss
      ctx.fillStyle = 'rgba(206, 232, 222, 0.2)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 251, 245, 0.3)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawIsland() {
    // the far islet, small and cool on the horizon
    if (G.isletPath && inView(ISLET.x, ISLET.y, 460)) {
      ctx.save();
      pathFromPoints(ctx, G.isletPath);
      ctx.fillStyle = 'rgba(246, 240, 218, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 249, 242, 0.55)';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      pathFromPoints(ctx, G.isletPath);
      ctx.fillStyle = '#e6d3a6';
      ctx.fill();
      ctx.restore();

      ctx.save();
      pathFromPoints(ctx, G.isletGrass);
      ctx.fillStyle = seasonTone('grassB');
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 122, 70, 0.3)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const wet = ctx.createRadialGradient(CX, CY, RX * 0.86, CX, CY, RX * 1.02);
    wet.addColorStop(0, seasonTone('sandA'));
    wet.addColorStop(1, seasonTone('sandB'));
    pathFromPoints(ctx, G.outline);
    ctx.fillStyle = wet;
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 247, 238, 0.55)';
    ctx.lineWidth = 11;
    ctx.stroke();
    // the wet line the sea leaves on the sand. It goes wider as the water comes
    // up, so the tide is on the shore and not only on the bar.
    ctx.strokeStyle = 'rgba(146, 160, 132, ' + (0.07 + tideAt() * 0.1) + ')';
    ctx.lineWidth = 8 + tideAt() * 22;
    pathFromPoints(ctx, G.outline);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    pathFromPoints(ctx, G.outlineGrass);
    const grass = ctx.createRadialGradient(CX - RX * 0.2, CY - RY * 0.3, 60, CX, CY, RX);
    grass.addColorStop(0, seasonTone('grassA'));
    grass.addColorStop(0.62, seasonTone('grassB'));
    grass.addColorStop(1, seasonTone('grassC'));
    ctx.fillStyle = grass;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 102, 58, 0.34)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // a soft inner shade so the island has some volume
    ctx.save();
    pathFromPoints(ctx, G.outlineGrass);
    ctx.strokeStyle = 'rgba(58, 84, 48, 0.1)';
    ctx.lineWidth = 34;
    ctx.stroke();
    ctx.restore();

    drawBiomes();
    drawGrassTexture();
    drawSeasonGround();

    // a warm rim along the sunward shore
    ctx.save();
    pathFromPoints(ctx, G.outline);
    ctx.strokeStyle = 'rgba(255, 240, 198, 0.18)';
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.restore();

    for (const p of G.patches) {
      if (!inView(p.x, p.y, 240)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.light ? 'rgba(232, 230, 178, 0.09)' : 'rgba(58, 84, 48, 0.075)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse((i - 1) * p.rx * 0.42, (i % 2 ? 1 : -1) * p.ry * 0.3, p.rx * 0.66, p.ry * 0.7, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    drawSoil();
    drawYard();
    drawPond();

    ctx.save();
    ctx.setLineDash([22, 46]);
    ctx.lineDashOffset = -G.time * 15;
    ctx.strokeStyle = 'rgba(247, 253, 247, 0.52)';
    ctx.lineWidth = 6;
    pathFromPoints(ctx, G.outline);
    ctx.stroke();
    ctx.restore();
  }

  // the skins of the five grounds, laid over the island's base grass
  function drawBiomes() {
    const map = G.biomeMap;
    if (!map) return;
    const s = G.biomeStep;
    const pad = 48;
    const x0 = Math.max(0, G.cam.x - VW / 2 - pad);
    const y0 = Math.max(0, G.cam.y - VH / 2 - pad);
    const x1 = Math.min(WORLD_W, G.cam.x + VW / 2 + pad);
    const y1 = Math.min(WORLD_H, G.cam.y + VH / 2 + pad);
    const sx = Math.floor(x0 / s), sy = Math.floor(y0 / s);
    const sw = Math.min(map.width - sx, Math.ceil((x1 - x0) / s) + 2);
    const sh = Math.min(map.height - sy, Math.ceil((y1 - y0) / s) + 2);
    if (sw <= 0 || sh <= 0) return;
    ctx.save();
    pathFromPoints(ctx, G.outlineGrass);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(map, sx, sy, sw, sh, sx * s, sy * s, sw * s, sh * s);
    ctx.restore();
  }

  function drawPond() {
    const lv = poolLevel();
    const low = lv < 0.94;
    ctx.save();
    // The full rim is the oldest water line. When the water is back from it,
    // that ring is the bank it left: pale, drying, cracked.
    pathFromPoints(ctx, G.pondPath);
    ctx.strokeStyle = '#dcc79b';
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.fillStyle = low ? '#c9b184' : '#dcc79b';
    ctx.fill();

    if (low) {
      // the fresh wet mud the water has only just let go of, dark between the
      // pale bank and the blue
      ctx.save();
      ctx.translate(POND.x, POND.y);
      ctx.scale(lv + 0.06, lv + 0.06);
      ctx.translate(-POND.x, -POND.y);
      pathFromPoints(ctx, G.pondPath);
      ctx.fillStyle = 'rgba(96, 82, 58, 0.5)';
      ctx.fill();
      ctx.restore();
      ctx.save();
      pathFromPoints(ctx, G.pondPath);
      ctx.clip();
      ctx.strokeStyle = 'rgba(122, 100, 68, 0.5)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * TAU + grassHash(i, 4) * 0.12;
        const r0 = lv + grassHash(i, 9) * Math.max(0.02, 0.95 - lv);
        const r1 = Math.min(1.0, r0 + 0.05 + grassHash(i, 2) * 0.05);
        const w0 = pondWobble(a) * r0, w1 = pondWobble(a) * r1;
        ctx.beginPath();
        ctx.moveTo(POND.x + Math.cos(a) * POND.rx * w0, POND.y + Math.sin(a) * POND.ry * w0);
        ctx.lineTo(POND.x + Math.cos(a) * POND.rx * w1, POND.y + Math.sin(a) * POND.ry * w1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // the water at the size it is today, inside the bank it once filled
    ctx.save();
    ctx.translate(POND.x, POND.y);
    ctx.scale(lv, lv);
    ctx.translate(-POND.x, -POND.y);
    pathFromPoints(ctx, G.pondPath);
    ctx.fillStyle = seasonTone('pondA');
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y, POND.rx * 0.6, POND.ry * 0.58, 0, 0, TAU);
    ctx.fillStyle = seasonTone('pondB');
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      const ph = (G.time * 0.16 + i / 3) % 1;
      ctx.beginPath();
      ctx.ellipse(POND.x, POND.y, POND.rx * (0.22 + ph * 0.62), POND.ry * (0.22 + ph * 0.62), 0, 0, TAU);
      ctx.strokeStyle = 'rgba(212, 241, 240, ' + (0.14 * (1 - ph)) + ')';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  // What the last few days did to the ground, drawn where it happened: water
  // shrinking in the low places, and grit piled on the quiet side of a roof.
  function drawGroundMarks() {
    // his own prints on sand and mud, behind him on the way he came
    for (const q of G.footprints || []) {
      if (q.fade < 0.05 || !inView(q.x, q.y, 30)) continue;
      const a = Math.min(1, q.fade * 1.45);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(q.seed);
      if (q.surface === 'sand') {
        // a small heel-and-toe dent in the sand, packed darker by the foot
        ctx.fillStyle = 'rgba(112, 94, 62, ' + (a * 0.66).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(-1.2, 0, 3.9, 2.5, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(3.6, 0, 2.6, 2.0, 0, 0, TAU); ctx.fill();
        // a pale lip where the sand was pushed up at the edge
        ctx.strokeStyle = 'rgba(240, 228, 194, ' + (a * 0.58).toFixed(3) + ')';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(-0.6, 0, 4.8, Math.PI * 0.8, Math.PI * 1.9); ctx.stroke();
      } else {
        // a dark dent in wet mud
        ctx.fillStyle = 'rgba(38, 32, 24, ' + (a * 0.72).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(0, 0, 5.0, 3.1, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(16, 14, 11, ' + (a * 0.5).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(0.4, 0, 3.2, 1.8, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // what the wild things left: a pressed-down form in the grass, webbed
    // tracks on the sand. Both fade back into the ground.
    for (const q of G.wildMarks || []) {
      if (q.fade < 0.05 || !inView(q.x, q.y, 50)) continue;
      const a = Math.min(1, q.fade * 1.4);
      ctx.save();
      ctx.translate(q.x, q.y);
      if (q.kind === 'form') {
        ctx.rotate(q.seed);
        ctx.fillStyle = 'rgba(126, 132, 82, ' + (a * 0.42).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(0, 0, 15, 8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(168, 174, 112, ' + (a * 0.5).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(0, -1, 10, 5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(92, 104, 66, ' + (a * 0.55).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const ang = (i - 3) * 0.34;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 4.5);
          ctx.quadraticCurveTo(Math.cos(ang) * 15, Math.sin(ang) * 7 - 2, Math.cos(ang) * 20, Math.sin(ang) * 8 + 1);
          ctx.stroke();
        }
      } else {
        ctx.rotate(q.seed);
        ctx.strokeStyle = 'rgba(112, 96, 66, ' + (a * 0.5).toFixed(3) + ')';
        ctx.lineWidth = 1.1;
        ctx.lineCap = 'round';
        for (const sx of [-3.2, 3.2]) {
          const oy = sx < 0 ? -1.5 : 1.5;
          for (const da of [-0.5, 0, 0.5]) {
            ctx.beginPath();
            ctx.moveTo(sx, oy);
            ctx.lineTo(sx + Math.sin(da) * 5.5, oy + 3 + Math.cos(da) * 3.2);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    for (const q of G.wrack || []) {
      if (q.wet < 0.05 || !inView(q.x, q.y, 40)) continue;
      const a = Math.min(1, q.wet * 1.3);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(q.ang);
      // a dark line of weed and wrack, and a few pale bits of shell in it
      ctx.strokeStyle = 'rgba(74, 72, 48, ' + (a * 0.62) + ')';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-q.len / 2, 0);
      ctx.quadraticCurveTo(0, (q.seed % 5) - 2.5, q.len / 2, 0);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const k = ((q.seed * (i + 3)) % 1) - 0.5;
        ctx.fillStyle = i % 2 ? 'rgba(226, 216, 190, ' + (a * 0.7) + ')' : 'rgba(96, 92, 60, ' + (a * 0.7) + ')';
        ctx.beginPath();
        ctx.arc(k * q.len, ((q.seed + i * 1.7) % 3) - 1.5, 1.3 + (i % 2), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const q of G.puddles || []) {
      if (q.wet < 0.05 || !inView(q.x, q.y, 70)) continue;
      const wet = Math.sqrt(q.wet);
      const rx = q.r * (0.3 + 0.7 * wet);
      const a = Math.min(1, q.wet * 1.6);
      ctx.save();
      ctx.translate(q.x, q.y);
      // the damp ground around it, so the edge is not a painted line
      ctx.fillStyle = q.sand ? 'rgba(126, 108, 74, ' + (a * 0.3) + ')' : 'rgba(70, 88, 64, ' + (a * 0.3) + ')';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.55, rx * 1.05, q.seed, 0, TAU);
      ctx.fill();
      // the water itself, grey-blue with the sky in it
      ctx.fillStyle = 'rgba(92, 124, 130, ' + (a * 0.62) + ')';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.22, rx * 0.82, q.seed, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx * 0.4, rx * 0.14, rx * 0.7, rx * 0.44, q.seed + 1.1, 0, TAU);
      ctx.fill();
      // a pale rim and the glint of sky at the shallow end
      ctx.strokeStyle = 'rgba(206, 230, 228, ' + (a * 0.4) + ')';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(2, rx * 1.22 - 1.5), Math.max(2, rx * 0.82 - 1.5), q.seed, Math.PI * 0.1, Math.PI * 0.6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(226, 244, 240, ' + (a * 0.22) + ')';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.2, -rx * 0.1, rx * 0.5, rx * 0.22, q.seed + 0.4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    for (const s of G.structures) {
      if (s.type !== 'hut' && s.type !== 'shelter') continue;
      if (!s.grit || s.grit < 0.06 || !inView(s.x, s.y, 130)) continue;
      const a = Math.min(0.8, s.grit * 0.85);
      const lee = WIND_DIR + Math.PI;
      ctx.save();
      ctx.translate(s.x, s.y);
      // a pale drift against the wall, on the side the wind cannot reach
      ctx.fillStyle = 'rgba(200, 180, 128, ' + (a * 0.5) + ')';
      ctx.beginPath();
      ctx.ellipse(Math.cos(lee) * 54, 14 + Math.sin(lee) * 26, 36, 13, lee + Math.PI / 2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(214, 196, 150, ' + (a * 0.4) + ')';
      ctx.beginPath();
      ctx.ellipse(Math.cos(lee) * 58, 10 + Math.sin(lee) * 30, 22, 8, lee + Math.PI / 2, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const ang = lee + ((i / 12) - 0.5) * 1.7;
        const d = 26 + ((i * 13) % 38);
        ctx.fillStyle = 'rgba(206, 190, 146, ' + (a * (0.35 + (i % 3) * 0.24)) + ')';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * d, 12 + Math.sin(ang) * d * 0.6, 1.4 + (i % 2), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawWaterSparkle() {
    // (kept separate so the shore reads clearly under rain)
    if (nightAmount(G.dayFrac) < 0.5) return;
    ctx.save();
    ctx.fillStyle = 'rgba(219, 234, 255, 0.1)';
    for (let i = 0; i < 40; i++) {
      const x = CX + Math.cos(i * 1.7) * RX * 1.1;
      const y = CY + Math.sin(i * 2.3) * RY * 1.15;
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDeco() {
    for (const d of G.deco) {
      if (!inView(d.x, d.y, 50)) continue;
      // no wave laps a bank the tide has left dry
      if (d.type === 'wave' && barDry() && onSandbar(d.x, d.y)) continue;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      const s = d.scale;
      switch (d.type) {
        case 'blade': {
          if (d.biome === 'forest') ctx.strokeStyle = d.tint > 0.5 ? seasonTone('leafMid') : seasonTone('leafDark');
          else if (d.biome === 'marsh') ctx.strokeStyle = d.tint > 0.5 ? seasonTone('leafLight') : seasonTone('leafMid');
          else ctx.strokeStyle = d.tint > 0.66 ? seasonTone('leafLight') : d.tint > 0.33 ? seasonTone('leafMid') : seasonTone('leafMid2');
          const tall = (d.biome === 'marsh' ? 15 : 12) * s;
          ctx.lineWidth = 1.6 * s;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2 * s, -6 * s, 2 * s, -tall); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(1 * s, 0); ctx.quadraticCurveTo(4 * s, -5 * s, -1 * s, -tall * 0.85); ctx.stroke();
          break;
        }
        case 'dryblade':
          ctx.strokeStyle = d.tint > 0.5 ? '#c3ae74' : '#b09c66';
          ctx.lineWidth = 1.4 * s;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-3 * s, -4 * s, -1 * s, -9 * s); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(1 * s, 0); ctx.quadraticCurveTo(3 * s, -3 * s, 4 * s, -7 * s); ctx.stroke();
          break;
        case 'mushroomcap':
          ctx.strokeStyle = 'rgba(226, 220, 198, 0.6)';
          ctx.lineWidth = 1.2 * s;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -3 * s); ctx.stroke();
          ctx.fillStyle = d.tint > 0.5 ? '#b8794f' : '#9d6a49';
          ctx.beginPath(); ctx.ellipse(0, -3 * s, 3.4 * s, 2 * s, 0, Math.PI, TAU); ctx.fill();
          break;
        case 'flower': {
          ctx.strokeStyle = seasonTone('leafMid'); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9 * s); ctx.stroke();
          // flowers fade away in the dry
          ctx.globalAlpha = 1 - seasonMix().dry * 0.85;
          ctx.fillStyle = d.tint > 0.5 ? '#f0d384' : '#eab6c4';
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU;
            ctx.beginPath(); ctx.arc(Math.cos(a) * 2.2 * s, -10 * s + Math.sin(a) * 2.2 * s, 1.9 * s, 0, TAU); ctx.fill();
          }
          ctx.fillStyle = '#f4e7b0';
          ctx.beginPath(); ctx.arc(0, -10 * s, 1.3 * s, 0, TAU); ctx.fill();
          break;
        }
        case 'pebble':
          ctx.fillStyle = d.tint > 0.5 ? 'rgba(150, 158, 152, 0.5)' : 'rgba(126, 138, 132, 0.45)';
          ctx.beginPath(); ctx.ellipse(0, 0, 3.2 * s, 2 * s, 0, 0, TAU); ctx.fill();
          break;
        case 'leaf':
          ctx.fillStyle = 'rgba(160, 132, 80, 0.35)';
          ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 1.8 * s, 0, 0, TAU); ctx.fill();
          break;
        case 'shell':
          ctx.fillStyle = 'rgba(238, 216, 199, 0.8)';
          ctx.beginPath(); ctx.arc(0, 0, 3.4 * s, Math.PI, TAU); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(190, 150, 130, 0.5)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(-3 * s, 0); ctx.lineTo(3 * s, 0); ctx.stroke();
          break;
        case 'star':
          ctx.strokeStyle = 'rgba(226, 160, 110, 0.55)'; ctx.lineWidth = 1.6 * s;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU - Math.PI / 2;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 4 * s, Math.sin(a) * 4 * s); ctx.stroke();
          }
          break;
        case 'wave':
          ctx.strokeStyle = 'rgba(214, 244, 240, ' + (0.08 + 0.05 * Math.sin(G.time * 0.8 + d.tint * 8)) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(0, 0, 8 * s, 0.15, Math.PI - 0.15); ctx.stroke();
          break;
      }
      ctx.restore();
    }
  }

  function drawStructure(s) {
    switch (s.type) {
      case 'fire': return;
      case 'shelter': return drawShelter(s);
      case 'hut': return drawHut(s);
      case 'bed': return drawBed(s);
      case 'hearth': return drawHearth(s);
      case 'well': return drawWell(s);
      case 'rack': return drawRack(s);
      case 'oven': return drawOven(s);
      case 'chest': return drawChest(s);
      case 'table': return drawTable(s);
      case 'lamp': return drawLamp(s);
      case 'fence': return drawFence(s);
      case 'granary': return drawGranary(s);
      case 'dock': return drawDock(s);
      case 'raft': return drawSeaCraft(s, 'raft');
      case 'boat': return drawSeaCraft(s, 'boat');
      case 'sail': return drawSeaCraft(s, 'sail');
      case 'beacon': return drawBeacon(s);
      case 'cairn': return drawCairn(s);
      case 'windbreak': return drawWindbreak(s);
      case 'bench': return drawBench(s);
      case 'trailmark': return drawTrailMark(s);
      case 'sapling': return drawSapling(s);
    }
  }

  // the things he makes for the place. He is not a builder of monuments: a heap
  // of stones, a row of sticks, a slab to sit on, a stake with a pale rag.
  function drawCairn(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.22)';
    ctx.beginPath(); ctx.ellipse(2, 2, 18, 6, 0, 0, TAU); ctx.fill();
    if (s.damaged) {
      // tipped by the wind: the stones lie where they rolled, none on another
      const sc = [
        [-16, -2, 9.6, 5.6, '#8a908b', 0.4], [2, -4, 9.2, 5.2, '#939992', -0.3],
        [16, 0, 8.6, 5, '#9aa09a', 0.2], [-4, 2, 8.4, 4.8, '#878d88', -0.6],
      ];
      for (let i = 0; i < sc.length; i++) {
        const q = sc[i];
        ctx.fillStyle = q[4];
        ctx.beginPath();
        ctx.ellipse(q[0], q[1], q[2], q[3], q[5], 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(60, 70, 64, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = 'rgba(206, 212, 202, 0.3)';
        ctx.beginPath();
        ctx.ellipse(q[0] - q[2] * 0.18, q[1] - q[3] * 0.32, q[2] * 0.52, q[3] * 0.34, q[5], 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    const st = [
      [-9, -4, 10, 6.2, '#8a908b'], [7, -4, 9.4, 5.8, '#939992'], [-1, -8.4, 8.8, 6, '#9aa09a'],
      [3.4, -13.6, 7.2, 5, '#878d88'], [-2, -18, 5.6, 4.2, '#a1a7a0'], [0.6, -21.8, 3.4, 2.8, '#8f958f'],
    ];
    for (let i = 0; i < st.length; i++) {
      const q = st[i];
      const wob = Math.sin(s.seed + i * 1.7) * 1.1;
      const rot = Math.sin(s.seed * 2.1 + i) * 0.22;
      ctx.fillStyle = q[4];
      ctx.beginPath();
      ctx.ellipse(q[0] + wob, q[1], q[2], q[3], rot, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60, 70, 64, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(206, 212, 202, 0.3)';
      ctx.beginPath();
      ctx.ellipse(q[0] + wob - q[2] * 0.18, q[1] - q[3] * 0.32, q[2] * 0.52, q[3] * 0.34, rot, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWindbreak(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(40, 58, 44, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 3, 40, 10, 0, 0, TAU); ctx.fill();
    if (s.damaged) {
      // laid flat: the poles and rails lie on the sand where the wind put them
      for (let i = 0; i < 6; i++) {
        const x = -30 + i * 11.5;
        const y = 6 + Math.sin(s.seed + i * 1.9) * 5;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.12 + Math.sin(s.seed * 1.7 + i) * 0.16);
        ctx.strokeStyle = i % 2 ? '#8f6f4e' : '#a5845c';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(17, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(222, 200, 158, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-15, -0.8); ctx.lineTo(16, -0.8); ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#7d6a4d';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, 13); ctx.lineTo(20, 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, 17); ctx.lineTo(26, 15); ctx.stroke();
      ctx.restore();
      return;
    }
    // a row of poles driven into the sand, all leaning out of the wind
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = -31 + t * 62;
      const h = 30 + ((i * 37) % 11) - 5;
      const lean = 0.24 + Math.sin(s.seed + i * 2.3) * 0.06;
      const tx = x + Math.sin(lean) * h, ty = 2 - Math.cos(lean) * h;
      ctx.strokeStyle = i % 2 ? '#8f6f4e' : '#a5845c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, 2); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = 'rgba(222, 200, 158, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - 0.7, 1); ctx.lineTo(tx - 0.7, ty); ctx.stroke();
    }
    // two rails bound across the poles
    for (const yy of [-9, -19]) {
      ctx.strokeStyle = '#7d6a4d';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-33 + yy * 0.24, yy + 2);
      ctx.quadraticCurveTo(0, yy - 2, 33 + yy * 0.24, yy + 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(226, 208, 168, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-31 + yy * 0.24, yy + 0.8);
      ctx.quadraticCurveTo(0, yy - 3.2, 31 + yy * 0.24, yy + 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBench(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.2)';
    ctx.beginPath(); ctx.ellipse(2, 3, 27, 8, 0, 0, TAU); ctx.fill();
    if (s.damaged) {
      // rolled off its stones: the stones lie apart and the plank rests on the
      // sand at an angle
      for (const q of [[-19, 2, -0.4], [15, 5, 0.5]]) {
        ctx.save();
        ctx.translate(q[0], q[1]);
        ctx.rotate(q[2]);
        ctx.fillStyle = '#8b938b';
        ctx.beginPath(); ctx.roundRect(-6, -5, 12, 10, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(60, 70, 64, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(1, 1);
      ctx.rotate(0.2);
      ctx.fillStyle = '#c9a875';
      ctx.beginPath(); ctx.roundRect(-23, -4, 46, 7.5, 2.4); ctx.fill();
      ctx.strokeStyle = 'rgba(118, 86, 54, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(238, 224, 190, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-19, -2.4); ctx.lineTo(17, -2.4); ctx.stroke();
      ctx.restore();
      ctx.restore();
      return;
    }
    // two low stones holding a plank
    for (const x of [-14, 13]) {
      ctx.fillStyle = '#8b938b';
      ctx.beginPath(); ctx.roundRect(x - 6, -9, 12, 10, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(60, 70, 64, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.fillStyle = '#c9a875';
    ctx.beginPath(); ctx.roundRect(-23, -14, 46, 7.5, 2.4); ctx.fill();
    ctx.strokeStyle = 'rgba(118, 86, 54, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // pale where hands and weather have worn the seat, and one line of grain
    ctx.strokeStyle = 'rgba(238, 224, 190, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-19, -12.4);
    ctx.lineTo(17, -12.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(146, 110, 74, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-16, -9.4);
    ctx.lineTo(18, -9.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawTrailMark(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.18)';
    ctx.beginPath(); ctx.ellipse(1, 1.4, 6, 2.4, 0, 0, TAU); ctx.fill();
    ctx.rotate((s.seed - 5) * 0.05);
    ctx.strokeStyle = '#7d5f3f';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -15); ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 208, 168, 0.4)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-0.7, 0); ctx.lineTo(-0.7, -14); ctx.stroke();
    // the pale strip of fibre knotted near the top, a little ragged at the end
    ctx.fillStyle = '#efe7d2';
    ctx.beginPath();
    ctx.moveTo(-2.8, -12.4);
    ctx.lineTo(2.8, -13.8);
    ctx.lineTo(3.6, -9.4);
    ctx.lineTo(2.2, -7.6);
    ctx.lineTo(1.2, -9.2);
    ctx.lineTo(-1.8, -7.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(126, 100, 62, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  // The seed he set in the ground: turned earth at first, then a small shoot
  // with two leaves, then a young tree in the same leaves as the old ones.
  function drawSapling(s) {
    const stage = saplingStage(s);
    const sway = Math.sin(G.time * 1.1 + s.seed * 6) * 1.4;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.15)';
    ctx.beginPath(); ctx.ellipse(0, 1.4, 8.5, 3.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6f5338';
    ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(150, 118, 84, 0.55)';
    for (let i = 0; i < 3; i++) {
      const a = s.seed + i * 2.1;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 2.6, Math.sin(a) * 1.1 - 0.4, 1.5, 0.9, a, 0, TAU); ctx.fill();
    }
    if (stage === 'seed') { ctx.restore(); return; }
    if (stage === 'sprout') {
      const g = Math.min(1, ((s.age || 0) - SAPLING_SPROUT) / 140);
      const h = 5 + g * 9;
      ctx.strokeStyle = '#6e8f4f';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway * 0.4, -h * 0.5, sway, -h); ctx.stroke();
      ctx.fillStyle = seasonTone('leafLight');
      ctx.beginPath(); ctx.ellipse(sway - 3.4, -h + 2.2, 4.2, 2.2, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sway + 3.4, -h + 1.2, 4.2, 2.2, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = seasonTone('leafMid');
      ctx.beginPath(); ctx.ellipse(sway + 0.5, -h - 1.4, 2.6, 1.7, 0.2, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }
    const g = Math.min(1, ((s.age || 0) - SAPLING_TREE) / 600);
    const th = 28 + g * 12;
    ctx.fillStyle = '#8a6042';
    ctx.beginPath();
    ctx.moveTo(-2.6, 1);
    ctx.quadraticCurveTo(-1.8, -th * 0.5, sway - 1.6, -th);
    ctx.lineTo(sway + 1.6, -th);
    ctx.quadraticCurveTo(1.8, -th * 0.5, 2.6, 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 45, 35, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const blobs = [
      [sway - 7, -th - 2, 11, 8.5, 'leafDark'],
      [sway + 7, -th, 10.5, 8, 'leafMid'],
      [sway, -th - 8, 12, 9, 'leafLight'],
      [sway - 1, -th + 2, 12, 8.5, 'leafMid2'],
    ];
    for (const b of blobs) {
      ctx.beginPath();
      ctx.ellipse(b[0], b[1], b[2], b[3], 0, 0, TAU);
      ctx.fillStyle = seasonTone(b[4]);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHut(s) {
    const night = nightAmount(G.dayFrac);
    const w = 40, h = 40;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 4, 58, 17, 0, 0, TAU); ctx.fill();

    ctx.fillStyle = '#c6a675';
    ctx.beginPath(); ctx.roundRect(-w, -h, w * 2, h, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(118, 86, 54, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(146, 110, 74, 0.38)';
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-w, -h + i * (h / 6));
      ctx.lineTo(w, -h + i * (h / 6));
      ctx.stroke();
    }

    ctx.fillStyle = '#b68f4c';
    ctx.beginPath();
    ctx.moveTo(-w - 13, -h + 4);
    ctx.lineTo(0, -h - 38);
    ctx.lineTo(w + 13, -h + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 98, 50, 0.45)';
    ctx.lineWidth = 1.2;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9, -h - 32 + Math.abs(i) * 3.4);
      ctx.lineTo(i * 10, -h + 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(226, 200, 140, 0.3)';
    ctx.beginPath();
    ctx.moveTo(-w - 10, -h + 2);
    ctx.lineTo(0, -h - 36);
    ctx.lineTo(4, -h - 35);
    ctx.lineTo(-w + 4, -h + 2);
    ctx.closePath();
    ctx.fill();

    if (s.damaged) {
      // a plank lifted from the roof: a dark gap and a pale board standing up
      ctx.fillStyle = 'rgba(40, 32, 22, 0.72)';
      ctx.beginPath();
      ctx.moveTo(-18, -h + 2);
      ctx.lineTo(-9, -h - 23);
      ctx.lineTo(0, -h + 2);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(-12, -h - 10);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#8b6a3e';
      ctx.beginPath(); ctx.roundRect(-3, -22, 7, 30, 1.6); ctx.fill();
      ctx.strokeStyle = 'rgba(60, 44, 26, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#5f4128';
    ctx.beginPath(); ctx.roundRect(-11, -24, 22, 24, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(40, 28, 18, 0.5)';
    ctx.stroke();
    ctx.fillStyle = '#d8b071';
    ctx.beginPath(); ctx.arc(4, -12, 1.5, 0, TAU); ctx.fill();

    const winGlow = night > 0.35;
    ctx.fillStyle = winGlow ? 'rgba(255, 202, 112, ' + (0.6 + 0.12 * Math.sin(G.time * 2.4)) + ')' : 'rgba(118, 152, 164, 0.55)';
    ctx.beginPath(); ctx.roundRect(w - 19, -h + 9, 12, 11, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(94, 68, 40, 0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (winGlow) {
      const g = ctx.createRadialGradient(w - 13, -h + 14, 2, w - 13, -h + 14, 46);
      g.addColorStop(0, 'rgba(255, 196, 108, 0.28)');
      g.addColorStop(1, 'rgba(255, 196, 108, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(w - 13, -h + 14, 46, 0, TAU); ctx.fill();
    }
    if (G.tally && G.tally.kind === 'hut' && dist2(G.tally.x, G.tally.y, s.x, s.y) < 60 * 60) {
      drawTallyCuts(G.tally.n, -36, -34, 2, 11, 5.4, 60);
    }
    ctx.restore();
  }

  function drawBed(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 26, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a97d4e';
    ctx.beginPath(); ctx.roundRect(-23, -12, 46, 14, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(96, 66, 38, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#d9c48e';
    ctx.beginPath(); ctx.roundRect(-19, -13, 38, 7, 3); ctx.fill();
    ctx.fillStyle = '#efe6cf';
    ctx.beginPath(); ctx.roundRect(-20, -15, 14, 7, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(150, 116, 74, 0.5)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-8 + i * 7, -9); ctx.lineTo(-8 + i * 7, -2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawHearth(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 3, 34, 12, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      const r = i % 2 ? 24 : 26;
      ctx.fillStyle = i % 2 ? '#9aa19b' : '#8b938d';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r, Math.sin(a) * 9 + 1, 6.2, 4, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(40, 34, 28, 0.5)';
    ctx.beginPath(); ctx.ellipse(0, -1, 15, 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6c7370';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, -1); ctx.stroke();
    ctx.fillStyle = '#7b6a58';
    ctx.beginPath(); ctx.ellipse(0, -7, 8, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5d4c3c';
    ctx.beginPath(); ctx.ellipse(0, -9, 6.4, 2.4, 0, 0, TAU); ctx.fill();
    if (G.tally && G.tally.kind === 'hearth' && dist2(G.tally.x, G.tally.y, s.x, s.y) < 60 * 60) {
      drawTallyCuts(G.tally.n, -14, 5.4, 3, 9.4, 4.0, 30);
    }
    ctx.restore();
  }

  function drawWell(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 3, 30, 11, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ctx.fillStyle = i % 2 ? '#a3aba6' : '#8f9893';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 20, Math.sin(a) * 8, 6, 4.2, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#24404a';
    ctx.beginPath(); ctx.ellipse(0, -2, 13, 5.4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a6242';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-17, -6); ctx.lineTo(-17, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(17, -6); ctx.lineTo(17, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -33); ctx.lineTo(20, -33); ctx.stroke();
    ctx.strokeStyle = '#b8a271';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = '#9a7550';
    ctx.beginPath(); ctx.roundRect(-5, -17, 10, 8, 2); ctx.fill();
    ctx.fillStyle = '#c2a366';
    ctx.beginPath();
    ctx.moveTo(-24, -34); ctx.lineTo(0, -48); ctx.lineTo(24, -34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(130, 100, 52, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawRack(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 2, 24, 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a6242';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-14, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(14, -34); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-16, -29); ctx.lineTo(16, -29); ctx.stroke();
    const fish = Math.min(3, s.dried || 0) + Math.min(2, s.drying || 0);
    for (let i = 0; i < fish; i++) {
      const x = -12 + i * 8;
      ctx.strokeStyle = '#b7a271';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, -29); ctx.lineTo(x, -24); ctx.stroke();
      ctx.fillStyle = i < (s.dried || 0) ? '#b07f52' : '#8ab7c9';
      ctx.beginPath(); ctx.ellipse(x, -19, 3.4, 5.4, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawOven(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 3, 32, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a49c8e';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-26, -34, 0, -34);
    ctx.quadraticCurveTo(26, -34, 26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 88, 78, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36;
      ctx.strokeStyle = 'rgba(122, 112, 100, 0.4)';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 22, -6 + Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 12, -18 + Math.sin(a) * 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#3b3833';
    ctx.beginPath(); ctx.roundRect(-9, -18, 18, 17, 8); ctx.fill();
    const warm = 0.2 + 0.12 * Math.sin(G.time * 3.4);
    ctx.fillStyle = 'rgba(240, 160, 80, ' + warm + ')';
    ctx.beginPath(); ctx.roundRect(-7, -14, 14, 12, 6); ctx.fill();
    ctx.restore();
  }

  function drawChest(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 20, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a47644';
    ctx.beginPath(); ctx.roundRect(-17, -17, 34, 17, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(88, 60, 34, 0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#b98a53';
    ctx.beginPath();
    ctx.moveTo(-17, -17);
    ctx.quadraticCurveTo(0, -30, 17, -17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7d6a4a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-11, -21); ctx.lineTo(-11, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -21); ctx.lineTo(11, 0); ctx.stroke();
    ctx.fillStyle = '#d8b071';
    ctx.beginPath(); ctx.arc(0, -10, 1.8, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawTable(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 24, 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a6242';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-12, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(12, -16); ctx.stroke();
    ctx.fillStyle = '#b08a5c';
    ctx.beginPath(); ctx.roundRect(-22, -22, 44, 7, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(96, 68, 40, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#8d9591';
    ctx.beginPath(); ctx.ellipse(-5, -23, 5, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7ca959';
    ctx.beginPath(); ctx.arc(-5, -25, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawLamp(s) {
    const pulse = 0.85 + 0.15 * Math.sin(G.time * 6 + s.seed);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = '#b07f63';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -2, 5, 2.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd08a';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(3 * pulse, -8, 0, -12 * pulse);
    ctx.quadraticCurveTo(-3 * pulse, -8, 0, -4);
    ctx.fill();
    const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 38);
    g.addColorStop(0, 'rgba(255, 196, 108, 0.3)');
    g.addColorStop(1, 'rgba(255, 196, 108, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -6, 38, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFence(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.strokeStyle = '#9a7550';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 13, 0);
      ctx.lineTo(i * 13 + 1, -18 - (i % 2 ? 3 : 0));
      ctx.stroke();
    }
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-27, -11); ctx.lineTo(27, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-27, -15); ctx.lineTo(27, -16); ctx.stroke();
    ctx.restore();
  }

  function drawGranary(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 3, 30, 10, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a6242';
    ctx.lineWidth = 3;
    for (const x of [-18, -6, 6, 18]) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, -18); ctx.stroke();
    }
    ctx.fillStyle = '#c6a675';
    ctx.beginPath(); ctx.roundRect(-23, -44, 46, 27, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(118, 86, 54, 0.5)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#b68f4c';
    ctx.beginPath();
    ctx.moveTo(-28, -43); ctx.lineTo(0, -60); ctx.lineTo(28, -43);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4a2f';
    ctx.beginPath(); ctx.roundRect(-6, -34, 12, 17, 2); ctx.fill();
    ctx.restore();
  }

  function drawDock(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    const dir = s.x < CX ? 1 : -1;
    ctx.strokeStyle = '#6f4a2e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = dir * (i * 26 + 6);
      const y = 10 + i * 9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * 6, y - 20); ctx.stroke();
    }
    ctx.save();
    ctx.rotate(0.18 * dir);
    ctx.fillStyle = '#b08a5c';
    ctx.beginPath(); ctx.roundRect(-6, -12, 78 * dir, 22, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(96, 68, 40, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 108, 70, 0.5)';
    for (let i = 1; i < 7; i++) {
      ctx.beginPath(); ctx.moveTo(-4 + i * 11 * dir, -11); ctx.lineTo(-4 + i * 11 * dir, 9); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawSeaCraft(s, kind) {
    const bob = Math.sin(G.time * 1.4 + s.seed) * 1.8;
    ctx.save();
    ctx.translate(s.x + 40, s.y + 34 + bob);
    if (kind === 'raft') {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#9a7550' : '#8a6644';
        ctx.beginPath(); ctx.roundRect(-24 + i * 10, -12, 8.6, 26, 4); ctx.fill();
      }
      ctx.strokeStyle = '#b7a171';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(24, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, 8); ctx.lineTo(24, 8); ctx.stroke();
    } else {
      ctx.fillStyle = '#b08a5c';
      ctx.beginPath();
      ctx.moveTo(-30, -10);
      ctx.quadraticCurveTo(0, 16, 30, -10);
      ctx.quadraticCurveTo(0, 4, -30, -10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(88, 60, 34, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#8a6242';
      ctx.beginPath(); ctx.roundRect(-26, -14, 52, 5, 2); ctx.fill();
      ctx.strokeStyle = '#8a6242';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -52); ctx.stroke();
      if (kind === 'sail') {
        const billow = Math.sin(G.time * 2 + s.seed) * 2 + 5 + G.weather.wind * 5;
        ctx.fillStyle = '#f3ead1';
        ctx.beginPath();
        ctx.moveTo(2, -50);
        ctx.quadraticCurveTo(20 + billow, -38, 2, -22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 160, 120, 0.6)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBeacon(s) {
    const lit = G.fires.some((f) => f.beacon && f.fuel > 0);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 3, 34, 12, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.fillStyle = i % 2 ? '#a3aba6' : '#8f9893';
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 26, Math.sin(a) * 10, 6, 4, 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#6f4b31';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 4 - 2);
      ctx.lineTo(Math.cos(a) * 4, Math.sin(a) * 2 - 28);
      ctx.stroke();
    }
    if (lit) {
      ctx.fillStyle = 'rgba(180, 186, 180, 0.16)';
      for (let i = 0; i < 4; i++) {
        const drift = Math.sin(G.time * 0.8 + i) * 10;
        ctx.beginPath();
        ctx.ellipse(drift, -52 - i * 24, 12 + i * 4, 20 + i * 8, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawEntities() {
    const items = [];
    for (const n of G.nodes) if (inView(n.x, n.y, 150)) items.push({ y: n.y, draw: () => drawNode(n) });
    for (const f of G.fires) if (inView(f.x, f.y, 160)) items.push({ y: f.y, draw: () => drawFire(f) });
    for (const s of G.structures) {
      if (s.type === 'fire' || !inView(s.x, s.y, 180)) continue;
      items.push({ y: s.y, draw: () => drawStructure(s) });
    }
    for (const s of G.shelters) {
      if (G.structures.some((q) => Math.abs(q.x - s.x) < 2 && Math.abs(q.y - s.y) < 2)) continue;
      if (!inView(s.x, s.y, 160)) continue;
      items.push({ y: s.y, draw: () => drawShelter(s) });
    }
    const ru = G.shape && G.shape.ruin;
    if (ru && typeof ru.x === 'number' && ru.kind !== 'walk' && ru.kind !== 'garden' && inView(ru.x, ru.y, 140)) {
      items.push({ y: ru.y, draw: () => drawRuin(ru) });
    }
    if (G.crabShell && inView(G.crabShell.x, G.crabShell.y, 40)) items.push({ y: G.crabShell.y + 1, draw: drawKeptShell });
    if (G.crab && inView(G.crab.x, G.crab.y, 100)) items.push({ y: G.crab.y, draw: drawCrab });
    for (const w of G.wilds) {
      if (w.gone > 0 || w.hidden) continue;
      if (!inView(w.x, w.y, 90)) continue;
      items.push({ y: w.y, draw: () => drawWild(w) });
    }
    items.push({ y: G.player.y, draw: drawPlayer });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
  }

  function drawNode(n) {
    switch (n.type) {
      case 'tree': return drawTree(n);
      case 'rock': return drawRock(n);
      case 'bush': return drawBush(n);
      case 'tuft': return drawTuft(n, false);
      case 'dry': return drawTuft(n, true);
      case 'stick': return drawStick(n);
      case 'mushroom': return drawMushroom(n);
      case 'flint': return drawFlint(n);
      case 'fish': return drawFishSpot(n);
      case 'pond': return drawPondSpot(n);
      case 'monolith': return drawMonolith(n);
      case 'clay': return drawClay(n);
      case 'reed': return drawReed(n);
      case 'wheat': return drawWheat(n);
      case 'shell': return drawShells(n);
      case 'obsidian': return drawObsidian(n);
      case 'palm': return drawPalm(n);
      case 'cactus': return drawCactus(n);
      case 'spring': return drawSpring(n);
      case 'bones': return drawBones(n);
      case 'wreck': return drawWreck(n);
      case 'stones': return drawStones(n);
      case 'marks': return drawMarks(n);
      case 'hpost': return drawMarks(n);
      case 'camp': return drawCamp(n);
      case 'grave': return drawGrave(n);
    }
  }

  function drawTree(n) {
    const s = n.scale || 1;
    const sway = Math.sin(G.time * 1.1 + n.seed * 6) * 2.2;
    ctx.save();
    ctx.translate(n.x, n.y);

    // A tree the squall put down: the trunk lies where it fell, with the crown on
    // the ground at the far end and the torn root at the stump.
    if (n.fallen === 'trunk') {
      ctx.rotate(n.fallAngle || 0);
      ctx.fillStyle = 'rgba(35, 60, 45, 0.16)';
      ctx.beginPath(); ctx.ellipse(6 * s, 3, 46 * s, 7 * s, 0, 0, TAU); ctx.fill();
      // the crown, still green, lying on its side
      ctx.fillStyle = seasonTone('leafDark');
      ctx.beginPath(); ctx.ellipse(42 * s, -2, 22 * s, 15 * s, 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = seasonTone('leafLight');
      ctx.beginPath(); ctx.ellipse(48 * s, -8, 17 * s, 12 * s, -0.1, 0, TAU); ctx.fill();
      ctx.fillStyle = seasonTone('leafMid');
      ctx.beginPath(); ctx.ellipse(34 * s, -11, 16 * s, 11 * s, 0.3, 0, TAU); ctx.fill();
      // the trunk
      ctx.fillStyle = '#8a6042';
      ctx.beginPath();
      ctx.moveTo(-8 * s, -7 * s);
      ctx.lineTo(40 * s, -4 * s);
      ctx.lineTo(40 * s, 3 * s);
      ctx.lineTo(-10 * s, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(60, 45, 35, 0.3)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // the torn root end
      ctx.fillStyle = '#a98460';
      ctx.beginPath(); ctx.ellipse(-9 * s, 0, 4.5 * s, 8 * s, 0, 0, TAU); ctx.fill();
      // two broken stubs of branch
      ctx.strokeStyle = '#7a5438';
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10 * s, -5 * s); ctx.lineTo(15 * s, -15 * s);
      ctx.moveTo(24 * s, -4 * s); ctx.lineTo(26 * s, 7 * s);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = 'rgba(35, 60, 45, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 2, 26 * s, 9 * s, 0, 0, TAU); ctx.fill();

    if (n.dead || n.fallen === 'stump') {
      ctx.fillStyle = '#8a6644';
      ctx.beginPath(); ctx.ellipse(0, -5, 9 * s, 5 * s, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a98460';
      ctx.beginPath(); ctx.ellipse(0, -7, 7.5 * s, 4 * s, 0, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }

    const topY = -80 * s;
    ctx.fillStyle = '#8a6042';
    ctx.beginPath();
    ctx.moveTo(-8 * s, 2);
    ctx.quadraticCurveTo(-5 * s, -30 * s, sway - 4 * s, topY);
    ctx.lineTo(sway + 4 * s, topY);
    ctx.quadraticCurveTo(5 * s, -30 * s, 8 * s, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 45, 35, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const blobs = [
      [sway - 14 * s, -84 * s, 26 * s, 20 * s, 'leafDark'],
      [sway + 15 * s, -80 * s, 25 * s, 19 * s, 'leafMid'],
      [sway, -98 * s, 30 * s, 22 * s, 'leafLight'],
      [sway - 2 * s, -78 * s, 30 * s, 20 * s, 'leafMid2'],
    ];
    for (const b of blobs) {
      ctx.beginPath();
      ctx.ellipse(b[0], b[1], b[2], b[3], 0, 0, TAU);
      ctx.fillStyle = seasonTone(b[4]);
      ctx.fill();
    }
    ctx.fillStyle = seasonTone('leafGlint', 0.28);
    ctx.beginPath(); ctx.ellipse(sway - 8 * s, -102 * s, 14 * s, 9 * s, -0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawRock(n) {
    const s = n.scale || 1;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 2, 24 * s, 8 * s, 0, 0, TAU); ctx.fill();

    if (n.dead) {
      ctx.fillStyle = '#a6afae';
      ctx.beginPath(); ctx.ellipse(-7 * s, -3, 6 * s, 4 * s, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6 * s, -1, 5 * s, 3.4 * s, -0.2, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(-20 * s, 0);
    ctx.lineTo(-14 * s, -18 * s);
    ctx.lineTo(-2 * s, -26 * s);
    ctx.lineTo(14 * s, -21 * s);
    ctx.lineTo(21 * s, -7 * s);
    ctx.lineTo(16 * s, 1);
    ctx.closePath();
    ctx.fillStyle = '#9aa5a5';
    ctx.fill();
    ctx.strokeStyle = 'rgba(88, 100, 100, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14 * s, -18 * s);
    ctx.lineTo(-2 * s, -26 * s);
    ctx.lineTo(6 * s, -20 * s);
    ctx.lineTo(-4 * s, -14 * s);
    ctx.closePath();
    ctx.fillStyle = '#b6c0bd';
    ctx.fill();
    ctx.restore();
  }

  function drawBush(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 1, 20, 7, 0, 0, TAU); ctx.fill();

    if (n.dead) {
      ctx.strokeStyle = '#7b6647';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = -0.9 + i * 0.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a) * 8, -8, Math.cos(a) * 13, -14); ctx.stroke();
      }
      ctx.strokeStyle = '#8aa163';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, -7); ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.fillStyle = seasonTone('bushA');
    ctx.beginPath(); ctx.ellipse(-7, -10, 14, 11, -0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = seasonTone('bushB');
    ctx.beginPath(); ctx.ellipse(7, -12, 14, 11, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = seasonTone('bushC');
    ctx.beginPath(); ctx.ellipse(0, -17, 13, 10, 0, 0, TAU); ctx.fill();

    ctx.fillStyle = '#bf4a63';
    const berries = [[-8, -9], [6, -8], [1, -18], [11, -16], [-13, -15]];
    for (const b of berries) {
      ctx.beginPath(); ctx.arc(b[0], b[1], 2.4, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 226, 226, 0.55)';
    for (const b of berries) {
      ctx.beginPath(); ctx.arc(b[0] - 0.7, b[1] - 0.8, 0.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawTuft(n, dry) {
    if (n.dead) return;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    const col = dry ? (n.seed > 500 ? '#c9b374' : '#bda76a') : (n.seed > 500 ? seasonTone('leafMid') : seasonTone('leafLight'));
    ctx.strokeStyle = col;
    const h = 16 + (n.seed % 7);
    for (let i = 0; i < 5; i++) {
      const lean = -1 + i * 0.5;
      ctx.beginPath();
      ctx.moveTo(lean * 3, 0);
      ctx.quadraticCurveTo(lean * 6, -h * 0.55, lean * 10 + Math.sin(G.time + i + n.seed) * 1.6, -h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStick(n) {
    if (n.dead) return;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.seed % 3 - 1);
    ctx.strokeStyle = '#8a6242';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(12, -3); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(8, -9); ctx.stroke();
    ctx.strokeStyle = '#a67c55';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-11, -0.6); ctx.lineTo(10, -3.2); ctx.stroke();
    ctx.restore();
  }

  function drawMushroom(n) {
    if (n.dead) return;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 1, 9, 3.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8dcc2';
    ctx.beginPath();
    ctx.roundRect(-2, -12, 4, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#b8794f';
    ctx.beginPath(); ctx.ellipse(0, -13, 9, 6, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(245, 228, 200, 0.7)';
    ctx.beginPath(); ctx.arc(-3, -15, 1.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -14, 1, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawClay(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.12)';
    ctx.beginPath(); ctx.ellipse(0, 1, 14, 5, 0, 0, TAU); ctx.fill();
    if (n.dead) {
      ctx.fillStyle = '#9d7f63';
      ctx.beginPath(); ctx.ellipse(0, -1, 9, 3, 0, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#a9765a';
    ctx.beginPath(); ctx.ellipse(0, -4, 12, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#bd8a6a';
    ctx.beginPath(); ctx.ellipse(-2, -6, 8, 4.2, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(120, 82, 60, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(-2, -6, 2.4, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(3, -4, 1.6, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(226, 210, 196, 0.4)';
    ctx.beginPath(); ctx.ellipse(-4, -8, 3, 1.3, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawReed(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const lean = (i - 2.5) * 0.28;
      const h = 30 + (i % 3) * 8;
      ctx.strokeStyle = i % 2 ? '#93a862' : '#7f9655';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(lean * 3, 0);
      ctx.quadraticCurveTo(lean * 8, -h * 0.6, lean * 13 + Math.sin(G.time * 0.9 + i) * 2.4, -h);
      ctx.stroke();
      ctx.fillStyle = '#b8a56e';
      ctx.beginPath();
      ctx.ellipse(lean * 13 + Math.sin(G.time * 0.9 + i) * 2.4, -h - 2, 1.6, 3.6, lean * 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWheat(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    if (n.dead) {
      ctx.strokeStyle = '#b9a670';
      ctx.lineWidth = 1.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 3, 0); ctx.lineTo(i * 3, -5); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    for (let i = 0; i < 5; i++) {
      const lean = (i - 2) * 0.22;
      const h = 26 + (i % 2) * 6;
      ctx.strokeStyle = '#a89a58';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(lean * 4, 0);
      ctx.quadraticCurveTo(lean * 7, -h * 0.6, lean * 9, -h);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#d8bc6a' : '#cbb05f';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(lean * 9 + (k - 1) * 1.8, -h - 2 + k * 2.4, 1.6, 2.6, 0.3, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawShells(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.1)';
    ctx.beginPath(); ctx.ellipse(0, 1, 10, 4, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 6, y = -i * 1.5;
      ctx.fillStyle = i % 2 ? '#e9d6c2' : '#dcbfa8';
      ctx.beginPath(); ctx.arc(x, y, 4.4, Math.PI, TAU); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(180, 140, 118, 0.5)';
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawObsidian(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(24, 34, 34, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 1, 15, 5, 0, 0, TAU); ctx.fill();
    if (n.dead) {
      ctx.fillStyle = '#545764';
      ctx.beginPath(); ctx.ellipse(0, -2, 8, 3.4, 0, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#333542';
    ctx.beginPath();
    ctx.moveTo(-13, 0); ctx.lineTo(-6, -10); ctx.lineTo(2, -16); ctx.lineTo(8, -9); ctx.lineTo(14, -1); ctx.lineTo(3, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4d5e';
    ctx.beginPath();
    ctx.moveTo(-6, -10); ctx.lineTo(2, -16); ctx.lineTo(5, -9); ctx.lineTo(-1, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(206, 216, 235, 0.5)';
    ctx.beginPath();
    ctx.moveTo(-4, -11); ctx.lineTo(0, -14); ctx.lineTo(1, -10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawPalm(n) {
    const s = n.scale || 1;
    const sway = Math.sin(G.time * 0.8 + n.seed) * 3;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 2, 22, 7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#9a7a55';
    ctx.lineWidth = 9 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-6 * s, -34 * s, sway - 3 * s, -70 * s);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(-2 * s * (1 - t), -70 * s * t);
      ctx.lineTo(4 * s * (1 - t), -70 * s * t);
      ctx.stroke();
    }
    const top = { x: sway - 3 * s, y: -70 * s };
    const leaves = 7;
    for (let i = 0; i < leaves; i++) {
      const a = -Math.PI * 0.95 + (i / (leaves - 1)) * Math.PI * 0.9;
      const len = (34 + (i % 2) * 8) * s;
      const ex = top.x + Math.cos(a) * len;
      const ey = top.y + Math.sin(a) * len * 0.55;
      ctx.strokeStyle = i % 2 ? seasonTone('leafMid') : seasonTone('leafLight');
      ctx.lineWidth = 5.4 * s;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.quadraticCurveTo(top.x + Math.cos(a) * len * 0.55, top.y + Math.sin(a) * len * 0.4 - 9 * s, ex, ey);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a6644';
    ctx.beginPath(); ctx.arc(top.x + 3, top.y + 4, 3, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawCactus(n) {
    const s = n.scale || 1;
    const h = 44 * s;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(92, 74, 40, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 15 * s, 5 * s, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = n.dead ? '#77836a' : '#6d8a5b';
    ctx.lineWidth = 9 * s;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.moveTo(0, -h * 0.55); ctx.quadraticCurveTo(-13 * s, -h * 0.62, -13 * s, -h * 0.78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h * 0.4); ctx.quadraticCurveTo(13 * s, -h * 0.46, 13 * s, -h * 0.66); ctx.stroke();
    ctx.strokeStyle = 'rgba(228, 226, 198, 0.65)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const y = -4 - i * (h / 10);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo((i % 2 ? 4 : -4) * s, y - 2); ctx.stroke();
    }
    if (!n.dead) {
      ctx.fillStyle = '#c05d55';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc((i - 1) * 7 * s, -h - 1 + (i % 2) * 4, 3.2 * s, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSpring(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.scale(1.28, 1.28);
    ctx.fillStyle = 'rgba(90, 106, 88, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 3, 40, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8f948a';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 29, Math.sin(a) * 12, 8, 4.4, a, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#4d8a86';
    ctx.beginPath(); ctx.ellipse(0, -1, 24, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#63aaa2';
    ctx.beginPath(); ctx.ellipse(-2, -3, 16, 6.6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(240, 248, 242, 0.22)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (G.time * 0.22 + i / 3) % 1;
      const x = -9 + i * 9;
      ctx.beginPath();
      ctx.moveTo(x, -6 - ph * 22);
      ctx.quadraticCurveTo(x + Math.sin(G.time + i) * 5, -16 - ph * 24, x + Math.sin(G.time * 0.7 + i) * 7, -28 - ph * 26);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBones(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.scale(1.5, 1.5);
    ctx.fillStyle = 'rgba(120, 108, 78, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 3, 44, 12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#d8cfb4';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, -2); ctx.quadraticCurveTo(0, -10, 40, -1); ctx.stroke();
    ctx.strokeStyle = '#e4dcc4';
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const x = -28 + i * 14;
      const h = 34 + (i === 2 ? 12 : i === 3 ? 5 : 0);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x - 6, -h * 0.6, x + 3, -h);
      ctx.stroke();
    }
    ctx.fillStyle = '#e6dfc9';
    ctx.beginPath(); ctx.ellipse(43, -6, 14, 8, -0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(90, 84, 68, 0.55)';
    ctx.beginPath(); ctx.arc(37, -7, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(47, -6, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawWreck(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(70, 60, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 4, 52, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a6244';
    ctx.beginPath();
    ctx.moveTo(-46, -4); ctx.quadraticCurveTo(-30, -26, 0, -24);
    ctx.quadraticCurveTo(28, -26, 44, -2); ctx.quadraticCurveTo(18, 10, -18, 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(56, 44, 32, 0.5)';
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = '#9a7f5a';
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 14, -22); ctx.lineTo(i * 15, 6); ctx.stroke();
    }
    ctx.strokeStyle = '#8a7150';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-4, -18); ctx.quadraticCurveTo(12, -44, 34, -50); ctx.stroke();
    ctx.fillStyle = 'rgba(228, 208, 160, 0.55)';
    ctx.beginPath(); ctx.ellipse(-14, 2, 22, 7, 0.1, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawStones(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(40, 58, 44, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 4, 52, 17, 0, 0, TAU); ctx.fill();
    const spots = [[-54, -4, 30, 10], [-30, -16, 40, 12], [-4, -22, 46, 13], [24, -16, 38, 11], [46, -3, 28, 9], [12, 6, 30, 10]];
    for (let i = 0; i < spots.length; i++) {
      const x = spots[i][0], y = spots[i][1], h = spots[i][2], w = spots[i][3];
      ctx.fillStyle = i % 2 ? '#8e9490' : '#979d96';
      ctx.beginPath();
      ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.7, y - h); ctx.lineTo(x + w * 0.55, y - h * 0.92); ctx.lineTo(x + w, y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60, 70, 64, 0.45)';
      ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(206, 212, 202, 0.35)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.7, y - h); ctx.lineTo(x + w * 0.1, y - h * 0.96); ctx.lineTo(x - w * 0.2, y - h * 0.6);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // the other sailor's calendar: a driftwood post on two stones, cut down one
  // side in groups of five, a rag of sail at the top. The home post counted the
  // days before he crossed; the far one counted the days after. One pale cut of
  // his own goes under the far post's groups once he has made it.
  // his own count: pale cuts in groups of five, like the other sailor's tally,
  // drawn on the door frame of his hut, the post of his lean-to or the front
  // stones of his hearth. Nothing explains it; it is only the days going by.
  function drawTallyCuts(n, x, y, cols, colW, rowH, max) {
    const total = Math.min(n || 0, max);
    if (total <= 0) return;
    ctx.save();
    ctx.strokeStyle = '#ece0bf';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    const tall = 3.4;
    for (let g = 0; g < Math.ceil(total / 5); g++) {
      const cx = x + (g % cols) * colW;
      const cy = y + Math.floor(g / cols) * rowH;
      const k = Math.min(5, total - g * 5);
      for (let i = 0; i < Math.min(4, k); i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 2, cy);
        ctx.lineTo(cx + i * 2, cy + tall);
        ctx.stroke();
      }
      if (k === 5) {
        ctx.beginPath();
        ctx.moveTo(cx - 1, cy + tall);
        ctx.lineTo(cx + 7, cy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawMarks(n) {
    const far = n.type !== 'hpost';
    const days = far ? FAR_POST_DAYS : HOME_POST_DAYS;
    const sway = Math.sin(G.time * 0.7 + n.seed) * 0.6;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(70, 60, 44, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 3, 26, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8e948f';
    ctx.beginPath(); ctx.ellipse(-16, 1, 10, 5, 0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(15, 2, 8, 4.5, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a3917a';
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.quadraticCurveTo(-4 + sway, -32, -3 + sway * 2, -58);
    ctx.lineTo(4 + sway * 2, -58);
    ctx.quadraticCurveTo(5 + sway, -30, 6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 46, 34, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = '#5d4d3a';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    // the count: five to a group, four strokes and a slash, and the last group
    // stops where the count stopped
    const top = -50, step = 8.5, tall = 5;
    let rows = 0;
    for (let left = days, y = top; left > 0; left -= 5, y += step, rows++) {
      const k = Math.min(5, left);
      for (let i = 0; i < Math.min(4, k); i++) {
        ctx.beginPath();
        ctx.moveTo(-2 + i * 2.2 + sway, y);
        ctx.lineTo(-2 + i * 2.2 + sway, y + tall);
        ctx.stroke();
      }
      if (k === 5) {
        ctx.beginPath();
        ctx.moveTo(-3 + sway, y + tall);
        ctx.lineTo(5 + sway, y);
        ctx.stroke();
      }
    }
    if (far && G.isletMark) {
      const y = top + rows * step;
      ctx.strokeStyle = '#e8d9b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3 + sway, y + tall);
      ctx.lineTo(5 + sway, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#b9a883';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1 + sway * 2, -54);
    ctx.quadraticCurveTo(10, -52 + sway, 13, -57);
    ctx.stroke();
    ctx.fillStyle = 'rgba(226, 216, 190, 0.75)';
    ctx.beginPath();
    ctx.moveTo(11, -57);
    ctx.quadraticCurveTo(22, -55, 19, -46);
    ctx.quadraticCurveTo(13, -47, 11, -50);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // an old camp of the other sailor: a ring of cold stones, grey ash in the
  // middle, a charred stick or two, young grass through the ring, and on the
  // camps further along the fallen poles of a lean-to.
  function drawCamp(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(40, 58, 44, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 3, 30, 10, 0, 0, TAU); ctx.fill();
    if (n.variant > 0) {
      // what the weather left of a lean-to
      ctx.strokeStyle = '#8a7457';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, -15); ctx.lineTo(15, -29);
      ctx.moveTo(25, -12); ctx.lineTo(-13, -31);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(60, 48, 34, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(122, 120, 112, 0.75)';
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(86, 84, 78, 0.6)';
    ctx.beginPath(); ctx.ellipse(-3, -1, 8, 3, 0, 0, TAU); ctx.fill();
    const ring = [[-19, 2, 6, 4], [-15, -7, 5.5, 4], [-6, -11, 5, 3.6], [5, -11, 5.5, 3.8], [14, -7, 5, 3.5], [19, 1, 6, 4], [12, 8, 5.5, 3.4], [0, 10, 6, 3.6], [-12, 8, 5, 3.4]];
    for (let i = 0; i < ring.length; i++) {
      const s = ring[i];
      ctx.fillStyle = i % 2 ? '#8b918c' : '#9aa09a';
      ctx.beginPath(); ctx.ellipse(s[0], s[1], s[2], s[3], 0.1 * i, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#4e4238';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 2); ctx.lineTo(4, -4);
    ctx.moveTo(-3, -5); ctx.lineTo(7, 3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 140, 90, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(3, 2); ctx.lineTo(4, -5);
    ctx.moveTo(8, 1); ctx.lineTo(10, -4);
    ctx.moveTo(-9, 4); ctx.lineTo(-11, -1);
    ctx.stroke();
    ctx.restore();
  }

  // the other sailor's grave, where the count stopped: a low mound of pale
  // stones, grass at its foot, and a plain board at the head with no cuts on it.
  function drawGrave(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 52, 40, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 5, 38, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8d8470';
    ctx.beginPath();
    ctx.moveTo(-32, 3);
    ctx.quadraticCurveTo(-22, -13, 0, -14);
    ctx.quadraticCurveTo(22, -13, 32, 3);
    ctx.quadraticCurveTo(0, 11, -32, 3);
    ctx.closePath();
    ctx.fill();
    const st = [[-20, -2, 9, 5], [-9, -7, 9, 5.5], [3, -8, 9, 5], [14, -4, 8.5, 5], [-2, 0, 10, 5], [-14, 3, 8, 4.4], [10, 3, 9, 4.6], [22, 1, 6, 4]];
    for (let i = 0; i < st.length; i++) {
      const s = st[i];
      ctx.fillStyle = i % 2 ? '#a8a89c' : '#b5b3a4';
      ctx.beginPath(); ctx.ellipse(s[0], s[1], s[2], s[3], 0.15 * ((i % 3) - 1), 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(70, 66, 56, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(104, 134, 84, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 4); ctx.lineTo(-33, -3);
    ctx.moveTo(-26, 5); ctx.lineTo(-26, -1);
    ctx.moveTo(29, 5); ctx.lineTo(33, -1);
    ctx.moveTo(25, 6); ctx.lineTo(26, 1);
    ctx.stroke();
    // a plain board at the head, leaning a little, with no cuts on it
    ctx.fillStyle = '#8a7457';
    ctx.beginPath();
    ctx.moveTo(-2, -8);
    ctx.lineTo(0, -44);
    ctx.lineTo(6, -43);
    ctx.lineTo(4, -7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 48, 34, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // a small thing left at the foot of the board, once he has read the count
    if (G.graveGift === 'shell') {
      ctx.fillStyle = '#ecd6c0';
      ctx.strokeStyle = 'rgba(70, 62, 52, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.quadraticCurveTo(0, -10, 6, -6);
      ctx.quadraticCurveTo(5, -1, -4, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(170, 128, 104, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-2.5, -4); ctx.lineTo(-1, -7);
      ctx.moveTo(0, -4); ctx.lineTo(1.5, -7.2);
      ctx.moveTo(2.4, -3.6); ctx.lineTo(3.6, -6);
      ctx.stroke();
    } else if (G.graveGift === 'stone') {
      ctx.fillStyle = '#cdc9b8';
      ctx.strokeStyle = 'rgba(70, 64, 54, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(1, -4, 5.4, 3.8, 0.18, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 252, 238, 0.5)';
      ctx.beginPath(); ctx.ellipse(0, -5.2, 2.1, 1.1, -0.25, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // One ruin from an earlier run: never named, never explained, never a plan.
  // The worn line and the old beds lie in the grass; the other three stand up
  // in the world.
  function drawRuinGround() {
    const r = G.shape && G.shape.ruin;
    if (!r || typeof r.x !== 'number' || !inView(r.x, r.y, 120)) return;
    if (r.kind === 'walk') drawRuinTrail(r);
    else if (r.kind === 'garden') drawRuinGarden(r);
  }

  function drawRuin(r) {
    if (r.kind === 'boat') return drawRuinBoat(r);
    if (r.kind === 'home') return drawRuinHome(r);
    if (r.kind === 'place') return drawRuinCairn(r);
  }

  // a line his feet wore through the grass a long time ago, half grown over,
  // with nobody on it now
  function drawRuinTrail(r) {
    const L = r.len || 120;
    const bend = (Math.floor(r.seed) % 2 ? 1 : -1) * 13;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.ang || 0);
    ctx.lineCap = 'round';
    for (const pass of [0, 1]) {
      const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0);
      const col = pass ? '214, 196, 154' : '112, 90, 58';
      const a = pass ? 0.34 : 0.3;
      g.addColorStop(0, 'rgba(' + col + ', 0)');
      g.addColorStop(0.22, 'rgba(' + col + ', ' + a + ')');
      g.addColorStop(0.78, 'rgba(' + col + ', ' + a + ')');
      g.addColorStop(1, 'rgba(' + col + ', 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = pass ? 7.5 : 15;
      ctx.beginPath();
      ctx.moveTo(-L / 2, bend * 0.4);
      ctx.quadraticCurveTo(0, -bend, L / 2, bend * 0.5);
      ctx.stroke();
    }
    // grass standing back up through it, so it is only a line and not a road
    ctx.strokeStyle = 'rgba(104, 132, 82, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const x = -L / 2 + (i + 0.5) * (L / 7);
      const y = -bend * 0.28 + Math.sin((i + r.seed) * 1.9) * bend * 0.4;
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x + ((i % 2 ? 1 : -1) * 1.6), y - 5);
    }
    ctx.stroke();
    ctx.restore();
  }

  // the frame of a broken boat: split keel, ribs still joined to it, one strake
  // let go at the end, old cord and grass through the whole of it
  function drawRuinBoat(r) {
    const flip = Math.floor(r.seed) % 2 ? 1 : -1;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate((r.ang || 0) * 0.3);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 6, 52, 15, 0, 0, TAU); ctx.fill();
    ctx.scale(flip, 1);
    ctx.lineCap = 'round';
    // the old keel, cracked in the middle and sprung up at the bow
    ctx.strokeStyle = '#7f6a4e';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-44, -4); ctx.quadraticCurveTo(-20, 6, 2, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 1); ctx.quadraticCurveTo(28, -5, 42, -16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60, 48, 34, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-42, -2.4); ctx.quadraticCurveTo(-20, 7.4, 0, 3.4);
    ctx.moveTo(10, 2.6); ctx.quadraticCurveTo(28, -3.4, 40, -14);
    ctx.stroke();
    // ribs curving up from the keel
    ctx.strokeStyle = '#8d7860';
    ctx.lineWidth = 2.8;
    const ribs = [[-34, -2, -40, -26], [-22, 2, -26, -22], [-8, 3, -8, -30], [10, 1, 14, -25]];
    for (let i = 0; i < ribs.length; i++) {
      const q = ribs[i];
      ctx.beginPath();
      ctx.moveTo(q[0], q[1]);
      ctx.quadraticCurveTo((q[0] + q[2]) / 2 - 6, (q[1] + q[3]) / 2, q[2], q[3]);
      ctx.stroke();
    }
    // the rib that snapped, lying across the inside
    ctx.strokeStyle = '#85705a';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(24, -2); ctx.lineTo(30, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, 4); ctx.lineTo(39, 1); ctx.stroke();
    // a strake still along one side, split away at the end
    ctx.strokeStyle = 'rgba(148, 126, 94, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, -20); ctx.quadraticCurveTo(-16, -30, 8, -24);
    ctx.quadraticCurveTo(18, -22, 22, -17);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 163, 104, 0.7)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-38, -22); ctx.quadraticCurveTo(-16, -31.5, 7, -25.8); ctx.stroke();
    // old cord still tied round two ribs
    ctx.strokeStyle = '#b9a883';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-25, -17); ctx.lineTo(-19, -14);
    ctx.moveTo(-22, -18); ctx.lineTo(-21, -13);
    ctx.stroke();
    // grass through the frame
    ctx.strokeStyle = 'rgba(110, 138, 88, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-30, 8); ctx.lineTo(-32, 0);
    ctx.moveTo(-12, 9); ctx.lineTo(-11, 1);
    ctx.moveTo(6, 7); ctx.lineTo(8, -3);
    ctx.moveTo(26, 6); ctx.lineTo(25, -3);
    ctx.moveTo(40, 2); ctx.lineTo(43, -6);
    ctx.stroke();
    ctx.restore();
  }

  // old beds gone back to grass: two low rows edged with a few old stones and
  // one pale stake, the dark soil only showing faintly under the green
  function drawRuinGarden(r) {
    const L = r.len || 120;
    const W = L * 0.72;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.ang || 0);
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const y = i ? 16 : -16;
      ctx.fillStyle = 'rgba(104, 86, 58, ' + (i ? 0.22 : 0.28) + ')';
      ctx.beginPath(); ctx.ellipse(0, y, W * 0.5, 12, 0, 0, TAU); ctx.fill();
      // the worn edge of the bed, broken in the middle
      ctx.strokeStyle = 'rgba(138, 116, 87, 0.75)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-W * 0.5, y + 10); ctx.lineTo(-W * 0.18, y + 11);
      ctx.moveTo(W * 0.12, y + 11); ctx.lineTo(W * 0.48, y + 9.4);
      ctx.stroke();
      // corner stones, one fallen in
      ctx.fillStyle = '#8d938d';
      ctx.beginPath(); ctx.ellipse(-W * 0.5, y + 5.6, 4.6, 3.2, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W * 0.48, y - 2.2, 4, 2.8, -0.2, 0, TAU); ctx.fill();
      // the rows gone back to grass
      ctx.strokeStyle = 'rgba(110, 138, 88, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const gx = -W * 0.36 + j * (W * 0.18);
        ctx.moveTo(gx, y + 2); ctx.lineTo(gx + ((j + i) % 2 ? 2 : -2), y - 6);
      }
      ctx.stroke();
    }
    // one last pale stake still standing at a corner
    ctx.strokeStyle = '#8a7457';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-W * 0.52, 2); ctx.lineTo(-W * 0.53, -12); ctx.stroke();
    ctx.restore();
  }

  // a fallen roof and a cold ring beside it: the roof down in the grass with
  // the thatch gone grey, young grass through the frame, the ring kicked apart
  function drawRuinHome(r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate((r.ang || 0) * 0.3);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.16)';
    ctx.beginPath(); ctx.ellipse(-8, 5, 44, 13, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    // the two standing ends, one leaning hard
    ctx.strokeStyle = '#7f6a4e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-38, 2); ctx.lineTo(-45, -31);
    ctx.moveTo(19, 0); ctx.lineTo(23, -19);
    ctx.stroke();
    // the ridge pole down in the grass
    ctx.strokeStyle = '#8a7457';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-42, -8); ctx.quadraticCurveTo(-12, 3, 22, -5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60, 48, 34, 0.4)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-40, -6); ctx.quadraticCurveTo(-12, 5, 20, -3);
    ctx.stroke();
    // rafters fallen across it at angles
    ctx.strokeStyle = '#927b5b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, -9); ctx.lineTo(-16, -27);
    ctx.moveTo(-16, -3); ctx.lineTo(10, -16);
    ctx.moveTo(-3, -1); ctx.lineTo(18, 4);
    ctx.stroke();
    // ragged strips of old thatch caught on the frame
    ctx.strokeStyle = 'rgba(186, 163, 104, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const x = -30 + i * 10;
      ctx.moveTo(x, -12 + Math.sin(i + r.seed) * 3);
      ctx.lineTo(x + 3, -3 + Math.cos(i * 1.3 + r.seed) * 2);
    }
    ctx.stroke();
    // grass through it
    ctx.strokeStyle = 'rgba(110, 138, 88, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-26, 4); ctx.lineTo(-27, -3);
    ctx.moveTo(-14, 6); ctx.lineTo(-13, -2);
    ctx.moveTo(2, 5); ctx.lineTo(4, -2);
    ctx.moveTo(14, 6); ctx.lineTo(13, 0);
    ctx.stroke();
    // the cold ring beside the fallen roof
    ctx.save();
    ctx.translate(42, 16);
    ctx.scale(0.82, 0.82);
    drawRuinRingBody();
    ctx.restore();
    ctx.restore();
  }

  // a leaning cairn: stones piled up in a heap that has begun to slip, a couple
  // rolled off into the grass
  function drawRuinCairn(r) {
    const lean = (Math.floor(r.seed) % 2 ? 1 : -1) * 0.16;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = 'rgba(28, 44, 38, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 4, 28, 9, 0, 0, TAU); ctx.fill();
    ctx.rotate(lean);
    const stones = [[0, -2, 15, 8, 0.1, '#8d938d'], [-3, -12, 12, 6.8, -0.1, '#7f8681'], [2, -21, 9.5, 5.6, 0.2, '#979c95'], [-1, -28, 6.6, 4.2, -0.15, '#868c87']];
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      ctx.fillStyle = s[5];
      ctx.beginPath(); ctx.ellipse(s[0], s[1], s[2], s[3], s[4], 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(50, 58, 52, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 252, 238, 0.18)';
      ctx.beginPath(); ctx.ellipse(s[0] - s[2] * 0.2, s[1] - s[3] * 0.45, s[2] * 0.55, s[3] * 0.38, s[4], 0, TAU); ctx.fill();
    }
    // the stones that slipped away and lie in the grass
    ctx.fillStyle = '#868c87';
    ctx.beginPath(); ctx.ellipse(23, 4, 6, 4, 0.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(50, 58, 52, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#93988f';
    ctx.beginPath(); ctx.ellipse(31, 0, 4.6, 3.2, -0.2, 0, TAU); ctx.fill();
    ctx.stroke();
    // moss and grass at the foot
    ctx.strokeStyle = 'rgba(110, 140, 90, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-15, 5); ctx.lineTo(-17, -1);
    ctx.moveTo(-7, 6); ctx.lineTo(-6, 0);
    ctx.moveTo(9, 6); ctx.lineTo(11, 0);
    ctx.moveTo(16, 5); ctx.lineTo(15, -1);
    ctx.stroke();
    ctx.restore();
  }

  // a fire ring gone cold, one stone kicked out of the circle, grey ash and
  // young grass where the fire was
  function drawRuinRing(r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    drawRuinRingBody();
    ctx.restore();
  }

  function drawRuinRingBody() {
    ctx.fillStyle = 'rgba(40, 58, 44, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 3, 30, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(122, 120, 112, 0.6)';
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 5.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(86, 84, 78, 0.5)';
    ctx.beginPath(); ctx.ellipse(-3, -1, 7.4, 2.8, 0, 0, TAU); ctx.fill();
    const ring = [[-19, 2, 6, 4], [-15, -7, 5.5, 4], [-6, -11, 5, 3.6], [5, -11, 5.5, 3.8], [14, -7, 5, 3.5], [19, 1, 6, 4], [4, 9, 5.4, 3.4], [-12, 8, 5, 3.4]];
    for (let i = 0; i < ring.length; i++) {
      const s = ring[i];
      ctx.fillStyle = i % 2 ? '#7f8681' : '#8d938d';
      ctx.beginPath(); ctx.ellipse(s[0], s[1], s[2], s[3], 0.1 * i, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(50, 58, 52, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // the stone that was kicked away, lying off to one side
    ctx.fillStyle = '#868c87';
    ctx.beginPath(); ctx.ellipse(26, 8, 5.4, 3.4, 0.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4e4238';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(3, -3); ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 140, 90, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(3, 2); ctx.lineTo(4, -5);
    ctx.moveTo(-9, 4); ctx.lineTo(-11, -1);
    ctx.moveTo(10, 2); ctx.lineTo(12, -3);
    ctx.stroke();
  }

  function drawFlint(n) {
    if (n.dead) return;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = '#4a4f58';
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.lineTo(-4, -7); ctx.lineTo(3, -8); ctx.lineTo(8, -2); ctx.lineTo(4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6c7480';
    ctx.beginPath();
    ctx.moveTo(-4, -7); ctx.lineTo(3, -8); ctx.lineTo(0, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPondSpot(n) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.14)';
    ctx.beginPath(); ctx.ellipse(0, 1, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b9b3a4';
    ctx.beginPath(); ctx.ellipse(0, -2, 9, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#cbc6b7';
    ctx.beginPath(); ctx.ellipse(-1, -3, 6.5, 3, 0, 0, TAU); ctx.fill();
    const a = 0.18 + 0.08 * Math.sin(G.time * 1.6 + n.seed);
    ctx.strokeStyle = 'rgba(214, 243, 240, ' + a + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, 5, 14, 4.5, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawFishSpot(n) {
    const t = G.time * 0.9 + n.seed;
    ctx.save();
    ctx.translate(n.x, n.y);
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.35 + i * 0.5) % 1;
      ctx.strokeStyle = 'rgba(206, 240, 238, ' + (0.4 * (1 - ph)) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 + ph * 26, (10 + ph * 26) * 0.55, 0, 0, TAU);
      ctx.stroke();
    }
    if (!n.dead) {
      ctx.fillStyle = 'rgba(150, 196, 200, 0.45)';
      ctx.beginPath(); ctx.ellipse(-3, 0, 4.5, 2, 0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(6, -2.6); ctx.lineTo(6, 2.6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawMonolith(n) {
    const s = 1;
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 1.3);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 3, 34, 12, 0, 0, TAU); ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-18, -92);
    ctx.lineTo(-7, -112);
    ctx.lineTo(13, -108);
    ctx.lineTo(21, -84);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fillStyle = '#8d918a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(66, 74, 70, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-18, -92);
    ctx.lineTo(-7, -112);
    ctx.lineTo(4, -106);
    ctx.lineTo(-2, -88);
    ctx.closePath();
    ctx.fillStyle = '#a8aca2';
    ctx.fill();

    ctx.strokeStyle = 'rgba(84, 90, 84, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(6, -80); ctx.lineTo(9, -52); ctx.lineTo(5, -30); ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 206, 142, ' + (0.34 + pulse * 0.34) + ')';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 34; i++) {
      const a = (i / 34) * Math.PI * 3.2;
      const rr = 3 + a * 0.55;
      const x = Math.cos(a) * rr;
      const y = -64 + Math.sin(a) * rr * 0.9;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const g = ctx.createRadialGradient(0, -62, 2, 0, -62, 48);
    g.addColorStop(0, 'rgba(240, 222, 158, ' + (0.10 + pulse * 0.10) + ')');
    g.addColorStop(1, 'rgba(240, 222, 158, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -62, 48, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFire(f) {
    const lit = f.fuel > 0;
    const flick = 0.86 + Math.sin(G.time * 9 + f.seed) * 0.09 + Math.sin(G.time * 14.3 + f.seed * 2) * 0.05;
    ctx.save();
    ctx.translate(f.x, f.y);
    const sc = f.beacon ? 1.9 : f.hearth ? 1.28 : 1;
    if (sc !== 1) ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(30, 45, 40, 0.22)';
    ctx.beginPath(); ctx.ellipse(0, 3, 26, 9, 0, 0, TAU); ctx.fill();

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      ctx.fillStyle = i % 2 ? '#9aa19b' : '#8b938d';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 20, Math.sin(a) * 8 + 2, 5, 3.4, 0, 0, TAU);
      ctx.fill();
    }

    ctx.strokeStyle = '#6f4b31';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, -1); ctx.lineTo(10, -5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(9, 0); ctx.stroke();

    if (lit) {
      const h = 26 * flick;
      ctx.fillStyle = '#e8823f';
      ctx.beginPath();
      ctx.moveTo(-11, -4);
      ctx.quadraticCurveTo(-8, -16 * flick, 0, -h - 6);
      ctx.quadraticCurveTo(8, -16 * flick, 11, -4);
      ctx.quadraticCurveTo(0, 2, -11, -4);
      ctx.fill();
      ctx.fillStyle = '#f3b05a';
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.quadraticCurveTo(-5, -14 * flick, 0, -h);
      ctx.quadraticCurveTo(5, -14 * flick, 7, -4);
      ctx.quadraticCurveTo(0, 0, -7, -4);
      ctx.fill();
      ctx.fillStyle = '#ffe1a0';
      ctx.beginPath();
      ctx.moveTo(-3.5, -4);
      ctx.quadraticCurveTo(-2, -10 * flick, 0, -h * 0.6);
      ctx.quadraticCurveTo(2.5, -10 * flick, 3.5, -4);
      ctx.closePath();
      ctx.fill();
    } else if ((f.banked || 0) > 0) {
      // closed down for the weather: a low grey mound with the red of the coals
      // showing under it
      const glow = 0.34 + 0.2 * Math.sin(G.time * 1.7 + f.seed);
      ctx.fillStyle = '#746e64';
      ctx.beginPath(); ctx.ellipse(0, -3, 16, 6.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(214, 104, 52, ' + glow + ')';
      ctx.beginPath(); ctx.ellipse(0, -3, 8.6, 3.4, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#5c554d';
      ctx.beginPath(); ctx.ellipse(0, -3, 8, 3.4, 0, 0, TAU); ctx.fill();
      const a = 0.12 + 0.06 * Math.sin(G.time * 2 + f.seed);
      ctx.strokeStyle = 'rgba(120, 130, 124, ' + a + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(4, -16, -2, -24); ctx.stroke();
    }
    ctx.restore();
  }

  function drawShelter(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(30, 45, 40, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 3, 40, 12, 0, 0, TAU); ctx.fill();

    ctx.strokeStyle = '#7d5737';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-15, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(15, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -52); ctx.stroke();

    // thatch roof
    ctx.fillStyle = '#c2a366';
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(36, -30);
    ctx.quadraticCurveTo(20, -22, 0, -24);
    ctx.quadraticCurveTo(-20, -22, -36, -30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(140, 112, 64, 0.5)';
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9, -58 + Math.abs(i) * 3);
      ctx.lineTo(i * 12, -26);
      ctx.stroke();
    }

    if (s.damaged) {
      // a thatch panel lifted: a dark gap and the bundle lying askew
      ctx.fillStyle = 'rgba(40, 32, 22, 0.66)';
      ctx.beginPath();
      ctx.moveTo(8, -50);
      ctx.lineTo(30, -32);
      ctx.lineTo(16, -24);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(22, -38);
      ctx.rotate(0.55);
      ctx.fillStyle = '#c2a366';
      ctx.beginPath(); ctx.roundRect(-5, -22, 11, 26, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(140, 112, 64, 0.6)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }

    // dark doorway
    ctx.fillStyle = 'rgba(38, 52, 42, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -5, 18, 15, 0, Math.PI, TAU);
    ctx.fill();
    if (G.tally && G.tally.kind === 'shelter' && dist2(G.tally.x, G.tally.y, s.x, s.y) < 60 * 60) {
      drawTallyCuts(Math.min(G.tally.n, 25), 20, -26, 1, 0, 5.4, 25);
      if (G.tally.n > 25) drawTallyCuts(G.tally.n - 25, -28, -26, 1, 0, 5.4, 25);
    }
    ctx.restore();
  }

  function drawCrab() {
    const c = G.crab;
    if (!c) return;
    const wob = c.doze ? 0 : Math.sin(c.walk * 18) * 1.4;
    ctx.save();
    ctx.translate(c.x, c.y + (c.doze ? Math.sin(G.time * 1.4) * 0.45 : 0));
    ctx.fillStyle = 'rgba(30, 45, 40, 0.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 4, 0, 0, TAU); ctx.fill();

    ctx.strokeStyle = '#b45f43';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const off = i * 3.5;
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-12 - i * 2, 2 + off * 0.3 + wob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(12 + i * 2, 2 + off * 0.3 - wob); ctx.stroke();
    }

    ctx.fillStyle = '#c76b4b';
    ctx.beginPath(); ctx.ellipse(0, -3, 9.5, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d9886a';
    ctx.beginPath(); ctx.ellipse(-2, -5, 5, 3.4, 0, 0, TAU); ctx.fill();

    // claws
    ctx.fillStyle = '#c76b4b';
    ctx.beginPath(); ctx.ellipse(-11, -7, 4.5, 3.2, -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11, -7, 4.5, 3.2, 0.4, 0, TAU); ctx.fill();

    // eyes on stalks
    ctx.strokeStyle = '#b45f43';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(-4, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -9); ctx.lineTo(4, -14); ctx.stroke();
    if (c.doze) {
      // eyes closed, drawn in
      ctx.strokeStyle = '#2c3a33';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-5.6, -13.4); ctx.lineTo(-2.6, -13.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2.6, -13.4); ctx.lineTo(5.6, -13.4); ctx.stroke();
    } else {
      ctx.fillStyle = '#2c3a33';
      ctx.beginPath(); ctx.arc(-4, -14, 1.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -14, 1.4, 0, TAU); ctx.fill();
    }

    // the shell it went to fetch, held up in front of it like something precious
    if (c.carrying) {
      ctx.fillStyle = '#e9d6c2';
      ctx.beginPath(); ctx.arc(0, -9.5, 3.6, Math.PI, TAU); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(178, 138, 116, 0.6)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-3.4, -9.5); ctx.lineTo(3.4, -9.5); ctx.stroke();
    }
    ctx.restore();
  }

  // the shell it left with him. He put it down where he was standing, so the
  // friendship is one small thing on the ground that stays.
  function drawKeptShell() {
    const s = G.crabShell;
    if (!s) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale((s.seed || 0) > 0.5 ? -1 : 1, 1);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.12)';
    ctx.beginPath(); ctx.ellipse(0, 1, 5, 2.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e3cbb5';
    ctx.beginPath();
    ctx.moveTo(-4.6, 0);
    ctx.quadraticCurveTo(-3.6, -6.2, 0, -6.8);
    ctx.quadraticCurveTo(3.6, -6.2, 4.6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(178, 138, 116, 0.55)';
    ctx.lineWidth = 0.7;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -0.6);
      ctx.lineTo(i * 1.7, -5.6 + Math.abs(i) * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- how he looks
  // Four little fellows live on the island. The run picks one at the start, so
  // the same island can turn up a different traveller each time. They share one
  // face, one set of moods and one way of moving, and differ only in shape.
  const GUY_SKINS = ['husk', 'acorn', 'rootling', 'mossback'];
  const GUY_INK = '#3a4740';
  const GUY_CREAM = '#f7f2e4';
  const GUY_LIMB = '#eadfc8';
  const GUY_ACT = ['chopping', 'prying', 'spearing', 'gathering', 'picking'];

  function pickSkin() {
    return GUY_SKINS[(Math.random() * GUY_SKINS.length) | 0];
  }

  function guyDot(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    ctx.fill();
  }

  // a limb is a shape and not a line: dark ink under a pale fill, with a joint
  // in the middle so an arm bends and a leg steps. He reads as a body from
  // across the island, not as a face with sticks under it.
  function guyLimb(ctx, pts, w, fill) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? GUY_INK : fill;
      ctx.lineWidth = pass === 0 ? w + 2.4 : w;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
  }

  // a foot: a small rounded shoe that points the way he faces, so a walking
  // man reads as walking even at the edge of the screen.
  function guyFoot(ctx, x, y, dir, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.ellipse(dir * 1.8, 1.0, 4.7, 2.8, dir * -0.12, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = GUY_INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function guyLegs(ctx, s, spread) {
    const dir = s.facing < 0 ? -1 : 1;
    if (s.sit) {
      // folded in front of him, the way a body rests on the ground
      for (const side of [-1, 1]) {
        const kneeX = side * (spread + 3.8), kneeY = -4.6;
        const footX = side * 4.0, footY = -1.8;
        guyLimb(ctx, [[side * 3.4, -7], [kneeX, kneeY], [footX, footY]], 3.5, GUY_LIMB);
        guyFoot(ctx, footX, footY, dir, GUY_CREAM);
      }
      return;
    }
    // one leg swings forward as the other goes back, and the leading foot
    // comes a little off the ground. The shin shows under the body, so the two
    // legs read as legs and not as a pair of shoes.
    for (const side of [-1, 1]) {
      const stride = -side * s.swing;
      const hipX = side * spread * 0.66, hipY = -7.6;
      const footX = side * (spread + 0.5) + stride * 3.4;
      const footY = -0.6 - Math.max(0, stride) * 1.8;
      const kneeX = (hipX + footX) / 2 + side * 1.1;
      const kneeY = (hipY + footY) / 2 - 0.2;
      guyLimb(ctx, [[hipX, hipY], [kneeX, kneeY], [footX, footY]], 3.5, GUY_LIMB);
      guyFoot(ctx, footX, footY + 0.6, dir, GUY_CREAM);
    }
  }

  function guyArm(ctx, sx, sy, hand, w) {
    // shoulder to a bent elbow to the hand. The elbow sits out on his own side,
    // so a hand raised to work reads as an arm and not a stick.
    const dx = hand.x - sx, dy = hand.y - sy;
    const len = Math.hypot(dx, dy) || 1;
    const out = sx < 0 ? 1 : -1;
    const bend = Math.min(4.4, len * 0.32);
    const ex = sx + dx * 0.5 + (-dy / len) * bend * out;
    const ey = sy + dy * 0.5 + (dx / len) * bend * out;
    guyLimb(ctx, [[sx, sy], [ex, ey], [hand.x, hand.y]], w, GUY_LIMB);
    // the hand: a small cream mitt with an outline, the same on every body
    ctx.beginPath();
    ctx.arc(hand.x, hand.y, 3.3, 0, TAU);
    ctx.fillStyle = GUY_CREAM;
    ctx.fill();
    ctx.strokeStyle = GUY_INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // one face for every body, so a feeling always reads the same way
  function guyFace(ctx, s, o) {
    const cx = o.x || 0;
    const cy = o.y === undefined ? -20 : o.y;
    const gap = o.gap === undefined ? 4.6 : o.gap;
    const r = o.r === undefined ? 1.9 : o.r;
    const drift = s.facing * 2.1 + (s.scared ? Math.sin(s.t * 1.3) * 2.2 : 0);
    const ex = cx + drift;
    const low = s.low;
    const scared = s.scared;
    const glad = s.glad;

    if (s.blink && !scared) {
      ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - gap - 1.9, cy); ctx.lineTo(ex - gap + 1.4, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex + gap - 1.4, cy); ctx.lineTo(ex + gap + 1.9, cy); ctx.stroke();
    } else if (glad) {
      ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.75; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex - gap, cy + 0.9, 2.2, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex + gap, cy + 0.9, 2.2, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    } else {
      if (scared) {
        ctx.fillStyle = '#fbf7ec';
        guyDot(ctx, ex - gap, cy, r + 1.4, r + 1.5);
        guyDot(ctx, ex + gap, cy, r + 1.4, r + 1.5);
      }
      ctx.fillStyle = '#2c3a33';
      const ew = scared ? r * 0.7 : low ? r * 1.05 : r;
      const eh = scared ? r * 0.9 : low ? r * 0.62 : r * 1.2;
      guyDot(ctx, ex - gap, cy + (low ? 0.5 : 0), ew, eh);
      guyDot(ctx, ex + gap, cy + (low ? 0.5 : 0), ew, eh);
      if (!low) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        guyDot(ctx, ex - gap - 0.6, cy - 0.9, 0.72, 0.72);
        guyDot(ctx, ex + gap - 0.6, cy - 0.9, 0.72, 0.72);
      }
    }

    if (scared || low) {
      ctx.strokeStyle = 'rgba(44,58,51,0.65)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      const inner = low ? cy - 4.4 : cy - 5.1;
      const outer = low ? cy - 3.2 : cy - 4.7;
      ctx.beginPath(); ctx.moveTo(ex - gap - 2.7, outer); ctx.lineTo(ex - gap + 1.3, inner); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex + gap + 2.7, outer); ctx.lineTo(ex + gap - 1.3, inner); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(58,71,64,0.55)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    if (scared) {
      ctx.beginPath(); ctx.ellipse(ex, cy + 5, 1.6, 1.2, 0, 0, TAU); ctx.stroke();
    } else if (low) {
      ctx.beginPath(); ctx.arc(ex, cy + 6.6, 2.2, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke();
    } else if (glad) {
      ctx.fillStyle = '#3a4740';
      ctx.beginPath();
      ctx.moveTo(ex - 2.4, cy + 4.2);
      ctx.quadraticCurveTo(ex, cy + 7.4, ex + 2.4, cy + 4.2);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(ex, cy + 4.8, 2.1, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }

    if (o.blush !== false) {
      ctx.fillStyle = glad ? 'rgba(226, 126, 108, 0.55)' : 'rgba(226, 138, 122, 0.5)';
      guyDot(ctx, ex - gap - 3.4, cy + 3.6, 2.1, 1.3);
      guyDot(ctx, ex + gap + 3.4, cy + 3.6, 2.1, 1.3);
    }
  }

  // what he has worked out shows in leaves. It sits behind the body, so every
  // fellow wears his learning the same way.
  function guySprig(ctx, s, x, y, side) {
    const n = s.leaves;
    const droop = s.slump * 5;
    ctx.strokeStyle = '#8fae6a';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 3);
    ctx.quadraticCurveTo(x + side * 2.4, y - 3, x + side * (2 + n * 1.7), y - (n - 1) * 2.3 + droop);
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const ly = y - i * 2.2 + droop * 0.8;
      ctx.fillStyle = i % 2 === 0 ? '#7fae63' : '#6b9a54';
      ctx.beginPath();
      ctx.ellipse(x + side * (2.6 + i * 1.7), ly, 3.2, 1.8, side * (0.5 + i * 0.12) + s.slump * 0.6, 0, TAU);
      ctx.fill();
    }
  }

  // ---- Husk: the sprout grown into a hood --------------------------------
  function guyHusk(ctx, s) {
    guyLegs(ctx, s, 4.5);

    ctx.save();
    ctx.translate(0, s.hunch * 2.4 + s.slump * 2.8);
    ctx.scale(1 + s.hunch * 0.06 + s.slump * 0.04, 1 - s.hunch * 0.04 - s.slump * 0.06);

    guySprig(ctx, s, -13, -27, -1);

    const sway = Math.sin(s.t * 1.5) * 1.1;
    ctx.beginPath();
    ctx.moveTo(-13, -27);
    ctx.bezierCurveTo(-14.5, -38, -6, -45, 4 + sway * 0.5, -43.5);
    ctx.bezierCurveTo(13 + sway, -42, 17 + sway, -34, 15 + sway, -27.5);
    ctx.bezierCurveTo(9, -25.5, 2, -25.5, -13, -27);
    ctx.closePath();
    // a paler leaf than the canopy, so the hood never disappears into trees
    ctx.fillStyle = '#8cbd63';
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.9; ctx.stroke();
    ctx.strokeStyle = 'rgba(34,62,40,0.38)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-12.6, -27.4);
    ctx.quadraticCurveTo(-3, -38, 14.4 + sway, -28.4);
    ctx.stroke();
    // a rim of light along the top edge
    ctx.strokeStyle = 'rgba(230, 244, 196, 0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11.4, -29.2);
    ctx.bezierCurveTo(-12, -37, -4, -42.6, 3.4 + sway * 0.5, -42);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const px = -8 + i * 5.4;
      ctx.beginPath();
      ctx.moveTo(px, -31.6 - i * 0.4);
      ctx.lineTo(px + 2.2, -36.6 - i * 0.3);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(13.6 + sway, -28.6);
    ctx.bezierCurveTo(19 + sway, -25, 20.5 + sway, -17, 19 + sway, -12.6);
    ctx.bezierCurveTo(15.6 + sway, -17.4, 13 + sway, -23, 11.6 + sway, -27.4);
    ctx.closePath();
    ctx.fillStyle = '#a9d078';
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.bezierCurveTo(-9, -33, -13, -25, -13.4, -16);
    ctx.bezierCurveTo(-13.8, -7, -8, -5, 0, -5);
    ctx.bezierCurveTo(8, -5, 13.8, -7, 13.4, -16);
    ctx.bezierCurveTo(13, -25, 9, -33, 0, -33);
    ctx.closePath();
    ctx.fillStyle = GUY_CREAM;
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-4.4, -17, 4.4, 7.4, 0.14, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();

    guyFace(ctx, s, { y: -19.5, gap: 4.7 });

    guyArm(ctx, -11, -21, s.handL, 2.7);
    guyArm(ctx, 11, -21, s.handR, 2.7);
    ctx.restore();
  }

  // ---- Acorn: the cap that keeps sprouting --------------------------------
  function guyAcorn(ctx, s) {
    guyLegs(ctx, s, 4.4);

    ctx.save();
    ctx.translate(0, s.hunch * 2.4 + s.slump * 2.8);
    ctx.scale(1 + s.hunch * 0.06 + s.slump * 0.04, 1 - s.hunch * 0.04 - s.slump * 0.06);

    guySprig(ctx, s, -12.6, -25, -1);

    ctx.beginPath();
    ctx.moveTo(-12.6, -22);
    ctx.bezierCurveTo(-12.6, -34, -7, -35, 0, -35);
    ctx.bezierCurveTo(7, -35, 12.6, -34, 12.6, -22);
    ctx.bezierCurveTo(12.6, -10, 8, -6, 0, -6);
    ctx.bezierCurveTo(-8, -6, -12.6, -10, -12.6, -22);
    ctx.closePath();
    ctx.fillStyle = GUY_CREAM;
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-4, -22, 4.4, 6.6, 0.14, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();

    // the cap
    ctx.beginPath();
    ctx.moveTo(-13.4, -24.5);
    ctx.bezierCurveTo(-14.4, -34, -6.5, -38.6, 0, -38.6);
    ctx.bezierCurveTo(6.5, -38.6, 14.4, -34, 13.4, -24.5);
    ctx.quadraticCurveTo(0, -21.6, -13.4, -24.5);
    ctx.closePath();
    // warmer and lighter than a trunk, which is the same brown
    ctx.fillStyle = '#a06a44';
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.9; ctx.stroke();
    ctx.strokeStyle = 'rgba(58, 40, 26, 0.32)'; ctx.lineWidth = 0.9;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 2.7, -38 + Math.abs(i) * 0.55);
      ctx.lineTo(i * 3.1, -24.6);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(236, 206, 168, 0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-13.2, -25.6); ctx.quadraticCurveTo(0, -22.8, 13.2, -25.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(236, 206, 168, 0.4)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-10.4, -30.8); ctx.bezierCurveTo(-9, -36.4, -4, -38.4, 1.6, -38.2); ctx.stroke();

    // the stem, and a leaf for every few things he has worked out
    const sway = Math.sin(s.t * 1.7) * 0.9;
    ctx.strokeStyle = '#6f5033'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.5, -38); ctx.quadraticCurveTo(1.8 + sway, -42, 2.6 + sway * 1.4, -44); ctx.stroke();
    for (let i = 0; i < Math.min(3, s.leaves); i++) {
      const ly = -41.4 - i * 2.4;
      ctx.fillStyle = i % 2 === 0 ? '#7fae63' : '#6b9a54';
      ctx.beginPath();
      ctx.ellipse(4.4 + sway + i * 1.8, ly - 1.6, 3.1 - i * 0.4, 1.7, -0.32 + s.slump * 0.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.1; ctx.stroke();
    }

    guyFace(ctx, s, { y: -17.6, gap: 4.5, r: 2 });

    guyArm(ctx, -11, -19, s.handL, 2.7);
    guyArm(ctx, 11, -19, s.handR, 2.7);
    ctx.restore();
  }

  // ---- Rootling: ear-leaves and root feet --------------------------------
  function guyRootling(ctx, s) {
    // root feet, planted flat
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const fx = side * (s.sit ? 6.2 : 7.6);
      const fy = -3.4 + (s.sit ? 0 : (side < 0 ? s.swing : -s.swing) * 1.1);
      ctx.fillStyle = '#e6d9bc';
      ctx.beginPath();
      ctx.moveTo(fx - 6.2, fy - 3.4);
      ctx.bezierCurveTo(fx - 7.6, fy + 1.6, fx - 5.4, fy + 5.2, fx - 1.2, fy + 5);
      ctx.lineTo(fx + 1.6, fy + 5);
      ctx.bezierCurveTo(fx + 5.6, fy + 5.2, fx + 7.2, fy + 1.4, fx + 5.6, fy - 3.2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(58,71,64,0.5)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(fx - 0.2, fy + 1.6); ctx.lineTo(fx - 0.4, fy + 4.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + 3.4, fy + 1.2); ctx.lineTo(fx + 4.4, fy + 3.8); ctx.stroke();
      ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.9;
    }

    ctx.save();
    ctx.translate(0, s.hunch * 2.2 + s.slump * 3.4);
    ctx.scale(1 + s.hunch * 0.06 + s.slump * 0.04, 1 - s.hunch * 0.04 - s.slump * 0.06);

    // ear leaves, behind the body
    for (const side of [-1, 1]) {
      const lean = Math.sin(s.t * 1.4 + (side > 0 ? 1.1 : 0)) * 1.3 + (s.low ? side * 3.6 : 0);
      ctx.save();
      ctx.translate(side * 5.4, -28.6);
      ctx.rotate(side * (0.42 + (s.low ? 0.55 : 0)));
      const tipX = side * 1.6 + lean;
      const tipY = -14.6;
      ctx.beginPath();
      ctx.moveTo(-0.4, 1);
      ctx.bezierCurveTo(side * 5.6, -3.2, side * 5.4 + lean, -10.4, tipX, tipY);
      ctx.bezierCurveTo(side * 0.2 + lean * 0.6, -10.4, -side * 2.6, -4.2, -0.4, 1);
      ctx.closePath();
      ctx.fillStyle = side > 0 ? '#96c66c' : '#82b25c';
      ctx.fill();
      ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 246, 200, 0.55)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0.4);
      ctx.quadraticCurveTo(side * 2.4, -7, tipX * 0.9, tipY + 1.4);
      ctx.stroke();
      ctx.restore();
    }

    guySprig(ctx, s, -13.4, -22, -1);

    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.bezierCurveTo(-10, -31, -14, -24, -14, -16);
    ctx.bezierCurveTo(-14, -7.5, -8, -4, 0, -4);
    ctx.bezierCurveTo(8, -4, 14, -7.5, 14, -16);
    ctx.bezierCurveTo(14, -24, 10, -31, 0, -31);
    ctx.closePath();
    ctx.fillStyle = GUY_CREAM;
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-4.6, -17, 4.8, 7, 0.14, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fill();

    guyFace(ctx, s, { y: -18.4, gap: 5.2, r: 2.2 });

    guyArm(ctx, -12.4, -19, s.handL, 2.6);
    guyArm(ctx, 12.4, -19, s.handR, 2.6);
    ctx.restore();
  }

  // ---- Mossback: stone skin, moss on top, a mushroom ----------------
  function guyMossback(ctx, s) {
    guyLegs(ctx, s, 4.8);

    ctx.save();
    ctx.translate(0, s.hunch * 2.4 + s.slump * 2.6);
    ctx.scale(1 + s.hunch * 0.06 + s.slump * 0.04, 1 - s.hunch * 0.04 - s.slump * 0.06);

    guySprig(ctx, s, -13.6, -23, -1);

    ctx.beginPath();
    ctx.moveTo(-12.8, -18);
    ctx.bezierCurveTo(-13.4, -30, -7.4, -35, 0, -35);
    ctx.bezierCurveTo(7.4, -35, 13.4, -30, 12.8, -18);
    ctx.bezierCurveTo(12.4, -9, 7.6, -6.4, 0, -6.4);
    ctx.bezierCurveTo(-7.6, -6.4, -12.4, -9, -12.8, -18);
    ctx.closePath();
    ctx.fillStyle = '#cfd6c2';
    ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(58,71,64,0.22)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-9.6, -26); ctx.quadraticCurveTo(-5, -28.6, -2, -27.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4.4, -12.6); ctx.quadraticCurveTo(2, -15.4, 6.6, -12.8); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-4.2, -22, 4.6, 6.4, 0.14, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();

    // moss on the crown
    const wob = Math.sin(s.t * 1.3) * 0.6;
    ctx.fillStyle = '#8fc06a';
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-13.4, -28.4);
    ctx.bezierCurveTo(-15, -38.6, -7.4, -43.4, 0.4 + wob, -42.6);
    ctx.bezierCurveTo(7.8 + wob, -42, 13.8, -37.4, 13.2, -28.6);
    ctx.quadraticCurveTo(10, -25.4, 7.4, -28.6);
    ctx.quadraticCurveTo(3.6, -25.2, 0.4, -28.2);
    ctx.quadraticCurveTo(-3.6, -25, -7, -28.6);
    ctx.quadraticCurveTo(-10.6, -25.6, -13.4, -28.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(186, 219, 146, 0.8)';
    ctx.beginPath(); ctx.ellipse(-4.4, -38, 5.4, 2.4, 0.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(232, 246, 200, 0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-12, -31.6); ctx.bezierCurveTo(-12.6, -38.6, -5.4, -41.6, 2.4 + wob, -40.8); ctx.stroke();
    ctx.strokeStyle = '#a8c983'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    const shoots = 3 + Math.min(4, s.leaves);
    for (let i = -shoots; i <= shoots; i++) {
      const x = i * 2.6 - 1;
      ctx.beginPath();
      ctx.moveTo(x, -37.4 + Math.abs(i) * 0.9);
      ctx.lineTo(x - 0.6, -41.6 + Math.abs(i) * 0.9);
      ctx.stroke();
    }

    // the mushroom he keeps with him
    ctx.strokeStyle = '#f2ead6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8.2, -39.6); ctx.lineTo(8.2, -44.4); ctx.stroke();
    ctx.fillStyle = '#c76b4b';
    ctx.beginPath(); ctx.ellipse(8.2, -45.2, 3.6, 2.7, 0, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = GUY_INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#f6edda';
    guyDot(ctx, 7, -46, 0.85, 0.6);
    guyDot(ctx, 9.7, -45.6, 0.75, 0.55);

    guyFace(ctx, s, { y: -17.4, gap: 4.6, r: 1.9 });

    guyArm(ctx, -11.4, -18.6, s.handL, 2.8);
    guyArm(ctx, 11.4, -18.6, s.handR, 2.8);
    ctx.restore();
  }

  const GUY_BODIES = { husk: guyHusk, acorn: guyAcorn, rootling: guyRootling, mossback: guyMossback };

  function drawPlayer() {
    const p = G.player;
    const breathe = Math.sin(G.time * 2) * 0.8;
    const shiver = G.cold ? Math.sin(G.time * 26) * 0.7 : 0;

    // a feeling he could not name still reads in how he stands
    const moodKind = G.mood ? G.mood.kind : null;
    const scared = moodKind === 'fear' || G.fear >= 0.66;
    const tense = !scared && G.fear >= 0.46;
    const low = moodKind === 'sad';
    const glad = !scared && !low && (moodKind === 'joy' || moodKind === 'wonder');
    const hunch = scared ? 1 : tense ? 0.45 : 0;
    const slump = low ? 1 : 0;
    const tremble = scared ? Math.sin(G.time * 31) * 0.55 : 0;
    const swing = p.moving ? Math.sin(p.walk * 9) : 0;
    // a long look at a view is something he does sitting down
    const sitting = G.sitUntil > G.time && !G.action && !p.moving;

    // where his hands are: hanging, tucked up when frightened, or reaching for
    // the thing he is working on
    const drop = low ? 4.2 : 0;
    const inward = low ? 2.4 : 0;
    const lift = scared ? 4.6 : 0;
    const handL = { x: -13 + inward, y: -15 + drop - lift + swing * 2 };
    const handR = { x: 13 - inward, y: -15 + drop - lift - swing * 2 };
    let tool = null;
    if (G.action && GUY_ACT.indexOf(G.action.verb) >= 0) {
      const dir = p.facing;
      const ang = -0.9 + Math.sin(G.time * 14) * 0.5;
      const hx = Math.cos(ang) * 15 * dir;
      const hy = -19 + Math.sin(ang) * 15;
      if (dir > 0) { handR.x = hx; handR.y = hy; } else { handL.x = hx; handL.y = hy; }
      tool = { x: hx, y: hy, dir, verb: G.action.verb };
    }
    if (sitting) {
      // hands come to rest on his knees
      handL.x = -9.6; handL.y = -9.4;
      handR.x = 9.6; handR.y = -9.4;
    }

    const s = {
      t: G.time,
      mood: moodKind,
      scared,
      low,
      glad,
      blink: (G.time % 5.2) < 0.11,
      moving: p.moving,
      walk: p.walk,
      swing,
      facing: p.facing,
      hunch,
      slump,
      sit: sitting,
      handL,
      handR,
      leaves: Math.min(5, 1 + Math.floor(countLearned() / 4))
    };

    ctx.save();
    ctx.translate(p.x + shiver + tremble, p.y);
    ctx.fillStyle = 'rgba(30, 55, 45, 0.22)';
    ctx.beginPath(); ctx.ellipse(0, 1, 16, 6, 0, 0, TAU); ctx.fill();

    const glow = ctx.createRadialGradient(0, -20, 4, 0, -20, 50);
    glow.addColorStop(0, 'rgba(240, 247, 220, 0.22)');
    glow.addColorStop(1, 'rgba(240, 247, 220, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -20, 50, 0, TAU); ctx.fill();

    ctx.translate(0, -breathe);
    ctx.save();
    if (sitting) {
      // he settles onto the ground: lower, a little wider, feet tucked under
      ctx.translate(0, 1.6);
      ctx.scale(1.05, 0.92);
    }
    (GUY_BODIES[G.skin] || guyHusk)(ctx, s);
    ctx.restore();

    // what he is holding
    if (tool) {
      ctx.save();
      ctx.translate(0, hunch * 2.4 + slump * 2.8);
      if (tool.verb === 'chopping' && G.tools.axe > 0) {
        ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tool.x, tool.y); ctx.lineTo(tool.x + tool.dir * 11, tool.y - 9); ctx.stroke();
        ctx.fillStyle = '#98a2a4';
        ctx.beginPath(); ctx.arc(tool.x + tool.dir * 11, tool.y - 9, 3.4, 0, TAU); ctx.fill();
      } else if (tool.verb === 'spearing' && G.tools.spear > 0) {
        ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tool.x - tool.dir * 9, tool.y + 6); ctx.lineTo(tool.x + tool.dir * 18, tool.y - 8); ctx.stroke();
        ctx.fillStyle = '#7c8a8e';
        ctx.beginPath(); ctx.arc(tool.x + tool.dir * 18, tool.y - 8, 2.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // action progress
    if (G.action) {
      const f = clamp(G.action.t / G.action.dur, 0, 1);
      ctx.strokeStyle = 'rgba(43, 57, 49, 0.2)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -54, 9, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#c76a4a';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -54, 9, -Math.PI / 2, -Math.PI / 2 + f * TAU); ctx.stroke();
    }

    ctx.restore();
  }

  function drawParticles() {
    for (const q of G.particles) {
      const a = clamp(q.life / q.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFirelight() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of G.fires) {
      if (f.fuel <= 0) continue;
      const fl = 0.86 + Math.sin(G.time * 9 + f.seed) * 0.1 + Math.sin(G.time * 13.7) * 0.04;
      const r = 150 * fl;
      const g = ctx.createRadialGradient(f.x, f.y - 14, 6, f.x, f.y - 14, r);
      g.addColorStop(0, 'rgba(255, 176, 92, 0.24)');
      g.addColorStop(1, 'rgba(255, 176, 92, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y - 14, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function punchLight(c, x, y, r, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
    g.addColorStop(0.55, 'rgba(255,255,255,' + (a * 0.55) + ')');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  function drawFireflies() {
    const n = nightAmount(G.dayFrac);
    if (n < 0.45) return;
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const seed = i * 3.77;
      const x = 620 + ((seed * 91) % 1500) + Math.sin(G.time * 0.5 + i) * 26;
      const y = 420 + ((seed * 57) % 980) + Math.cos(G.time * 0.42 + i * 1.7) * 20;
      if (!inView(x, y, 40)) continue;
      if (terrainAt(x, y) !== 'grass') continue;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(G.time * 1.7 + i));
      ctx.fillStyle = 'rgba(236, 244, 168, ' + (0.55 * glow * n) + ')';
      ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(226, 240, 150, ' + (0.12 * glow * n) + ')';
      ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawLighting() {
    const amt = nightAmount(G.dayFrac);
    const wet = G.weather.kind === 'storm' ? 0.2 : G.weather.kind === 'rain' ? 0.11 : G.weather.kind === 'cloud' ? 0.04 : 0;
    lctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    lctx.clearRect(0, 0, VW, VH);

    if (amt > 0.01) {
      const dusk = G.dayFrac > 0.64 && G.dayFrac < 0.88;
      const col = dusk ? '34, 28, 58' : G.dayFrac > 0.14 && G.dayFrac < 0.34 ? '30, 34, 62' : '12, 22, 48';
      lctx.fillStyle = 'rgba(' + col + ',' + (0.7 * amt) + ')';
      lctx.fillRect(0, 0, VW, VH);

      lctx.globalCompositeOperation = 'destination-out';
      const px = G.player.x - G.cam.x + VW / 2;
      const py = G.player.y - G.cam.y + VH / 2;
      punchLight(lctx, px, py, 125, 0.5);
      // a smaller, stronger pool right around him, so a body in the dark still
      // has a face you can read
      punchLight(lctx, px, py - 14, 54, 0.55);
      for (const f of G.fires) {
        if (f.fuel <= 0) continue;
        const fl = 0.9 + Math.sin(G.time * 9 + f.seed) * 0.08;
        const r = f.beacon ? 340 : f.hearth ? 275 : 235;
        punchLight(lctx, f.x - G.cam.x + VW / 2, f.y - G.cam.y + VH / 2, r * fl, 0.95);
      }
      for (const s of G.structures) {
        const meta = BUILDS[s.type];
        if (!meta || !meta.light) continue;
        punchLight(lctx, s.x - G.cam.x + VW / 2, s.y - G.cam.y + VH / 2, 95, 0.5);
      }
      for (const s of G.structures) {
        if (s.type !== 'hut') continue;
        punchLight(lctx, s.x + 27 - G.cam.x + VW / 2, s.y - 31 - G.cam.y + VH / 2, 70, 0.4);
      }
      lctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.drawImage(lightCanvas, 0, 0, VW, VH);
    }

    if (wet > 0) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.fillStyle = 'rgba(54, 78, 84, ' + wet + ')';
      ctx.fillRect(0, 0, VW, VH);
    }
  }

  // ---------------------------------------------------------------- the days
  // One short entry each evening, in his own hand: the day, the sky, and the
  // one thing that mattered, taken from what he really did. Marks are left
  // during the day by the things themselves; the evening keeps the heaviest.
  const DAY_WEATHER_WORD = { clear: 'clear', cloud: 'cloud', rain: 'rain', storm: 'squall' };

  function markDay(key, rank, line) {
    if (!G.started) return;
    if (!G.dayMarks) G.dayMarks = {};
    const old = G.dayMarks[key];
    if (!old) G.dayMarks[key] = { rank: rank, line: line, seq: ++G.daySeq };
    else if (rank > old.rank) { old.rank = rank; old.line = line; }
  }

  function markSky() {
    if (!G.dayWeather) G.dayWeather = [];
    const k = G.weather && G.weather.kind;
    if (k && G.dayWeather.indexOf(k) < 0) G.dayWeather.push(k);
  }

  function daySkyWords() {
    const kinds = (G.dayWeather || []).filter((k) => DAY_WEATHER_WORD[k]);
    if (!kinds.length) return 'clear';
    const words = kinds.map((k) => DAY_WEATHER_WORD[k]);
    if (words.length === 1) return words[0];
    return words[0] + ', then ' + words[words.length - 1];
  }

  // quiet days are still days
  function quietDayLine() {
    const sid = seasonNow().id;
    const lines = sid === 'dry'
      ? ['i walked. the ground is dry and the dust follows me.', 'a quiet day. i looked for food and found the sun.']
      : sid === 'wet'
        ? ['i kept under what cover i have and listened to the rain.', 'a wet day. i walked between the showers.']
        : ['i walked the island and looked at things.', 'a quiet day. the island and i got used to each other.'];
    // a quiet day still says its own places by the names he gave them
    const mine = NAME_KEYS.filter((k) => G.names && G.names[k] && G.names[k].n).map((k) => placeWord(k, ''));
    if (mine.length) lines.push('a quiet day. i said my own names to myself: ' + mine.join(', ') + '.');
    return lines[G.day % lines.length];
  }

  // The home his count is cut into: a roof if he has one, else a hearth. If he
  // builds a new home away from the old one the count starts again there.
  function homePost() {
    const roofs = G.shelters || [];
    const hut = roofs.find((s) => s.hut);
    if (hut) return { x: hut.x, y: hut.y, kind: 'hut' };
    const lean = roofs.find((s) => !s.hut);
    if (lean) return { x: lean.x, y: lean.y, kind: 'shelter' };
    const hearth = (G.structures || []).find((s) => s.type === 'hearth');
    if (hearth) return { x: hearth.x, y: hearth.y, kind: 'hearth' };
    return null;
  }

  function cutTally() {
    if (!G.started) return;
    const post = homePost();
    if (!post) return;
    if (!G.tally || dist2(G.tally.x, G.tally.y, post.x, post.y) > 420 * 420) {
      G.tally = { n: 1, x: post.x, y: post.y, kind: post.kind };
    } else {
      G.tally.n += 1;
      G.tally.x = post.x;
      G.tally.y = post.y;
      G.tally.kind = post.kind;
    }
  }

  // The evening closes the day: it keeps the heaviest mark, or a quiet line if
  // nothing in the day stood out. The entry is kept with the run.
  function closeDay() {
    if (!G.started) return;
    if (!G.journal) G.journal = [];
    if (G.journalDay === G.day) return;
    G.journalDay = G.day;
    // the last day closes with its own line, and the next morning is the hill's
    lastDayClose();
    let best = null;
    for (const k in (G.dayMarks || {})) {
      const m = G.dayMarks[k];
      if (!best || m.rank > best.rank || (m.rank === best.rank && m.seq < best.seq)) best = m;
    }
    G.journal.push({
      d: G.day,
      s: seasonNow().note,
      w: daySkyWords(),
      t: best ? best.line : quietDayLine(),
    });
    if (G.journal.length > 60) G.journal.splice(0, G.journal.length - 60);
    G.dayMarks = {};
    G.daySeq = 0;
    G.dayWeather = [];
    markSky();
    cutTally();
    refreshJournal();
    saveRunSoon();
  }

  // ---------------------------------------------------------------- journal + endings
  function refreshJournal() {
    if (!els.journalList) return;

    const homes = [];
    for (const type of ['shelter', 'hut', 'bed', 'hearth', 'well', 'plot', 'granary', 'rack', 'oven', 'chest', 'table', 'lamp', 'fence', 'dock', 'raft', 'boat', 'sail', 'beacon', 'cairn', 'windbreak', 'bench', 'trailmark', 'sapling']) {
      if (!hasBuild(type)) continue;
      if (type === 'shelter' && hasBuild('hut')) continue;
      let label = (BUILDS[type] || {}).label || type;
      if (type === 'plot') {
        const q = G.plots.reduce((a, pl) => a + (pl.soil == null ? soilAt(pl.x, pl.y) : pl.soil), 0) / Math.max(1, G.plots.length);
        label += ' · ' + soilWord(q);
      }
      if (type === 'sapling') {
        const sg = saplingStage(buildAt('sapling'));
        label = sg === 'tree' ? 'a young tree' : sg === 'sprout' ? 'a young shoot' : 'a seed in the ground';
      }
      if (G.structures.some((s) => s.type === type && s.damaged)) label += ' · down';
      homes.push('<span class="homechip">' + esc(label) + '</span>');
    }
    if (!homes.length) homes.push('<span class="homechip dim">only what he can carry</span>');
    els.journalSub.innerHTML = countLearned() + ' of ' + INSIGHTS.length +
      ' understandings · comfort ' + G.comfort + ' · ' + seasonNow().note + ' · ' +
      weatherWord() + ' · ' + moodWord() + ' · ' + groundsWord() +
      '<span class="homes">' + homes.join('') + '</span>';

    const chapters = [
      ['the first days', INSIGHTS.filter((i) => !i.ch)],
      ['the wide island', INSIGHTS.filter((i) => i.ch === 'island')],
      ['settling in', INSIGHTS.filter((i) => i.ch === 'settling')],
      ['a life', INSIGHTS.filter((i) => i.ch === 'a life')],
    ];
    let html = '';
    // the days, newest first: one short line each evening in his own hand
    const days = (G.journal || []).slice().reverse();
    if (days.length || G.self || G.tally) {
      html += '<li class="chap"><h4>the days</h4></li>';
      if (G.self) {
        html += '<li class="selfname"><span class="dayhead">his name</span><em>' + esc(G.self) + '</em></li>';
      }
      if (G.tally) {
        const where = G.tally.kind === 'hut' ? 'on the frame of his hut'
          : G.tally.kind === 'shelter' ? 'on the post of his roof'
            : 'on the stone of his hearth';
        html += '<li class="tallycount"><span class="dayhead">his own count</span><em>' +
          G.tally.n + (G.tally.n === 1 ? ' cut ' : ' cuts ') + where + '</em></li>';
      }
      for (const e of days) {
        html += '<li class="dayentry"><div>' +
          '<span class="dayhead">day ' + e.d + ' · ' + esc(e.s || '') + ' · ' + esc(e.w || '') + '</span>' +
          '<p>' + esc(e.t) + '</p></div></li>';
      }
      html += '<li class="chap"><h4>what he knows</h4></li>';
    }
    // what he has put away in the chest and the granary
    const put = [['granary', 'in the granary'], ['chest', 'in the chest']].filter((q) => storeList(q[0]).length);
    if (put.length) {
      html += '<li class="chap"><h4>put away</h4></li>';
      for (const q of put) {
        const line = storeList(q[0]).map((e) => (ITEMS[e.k] ? ITEMS[e.k].name : e.k) + ' ' + e.n).join(', ');
        html += '<li class="tallycount"><span class="dayhead">' + esc(q[1]) + '</span><em>' + esc(line) + '</em></li>';
      }
    }
    // numbered in the order the journal reads: chapter by chapter, top to bottom
    let num = 0;
    for (const pair of chapters) {
      const title = pair[0], list = pair[1];
      if (!list.length) continue;
      html += '<li class="chap"><h4>' + esc(title) + '</h4></li>';
      for (const ins of list) {
        const known = G.learned.has(ins.id);
        num++;
        html += '<li class="' + (known ? 'known' : '') + '">' +
          '<span class="num">' + String(num).padStart(2, '0') + '</span>' +
          '<div><h3>' + (known ? esc(ins.title) : '· · ·') + '</h3>' +
          '<p>' + (known ? esc(ins.text) : esc(beliefNote(ins.id) || 'Not yet. He has to find this one himself.')) + '</p>' +
          claimHistory(ins.id) + '</div></li>';
      }
    }
    els.journalList.innerHTML = html;
    drawChart();
  }

  // ---------------------------------------------------------------- his map
  // Nobody gives him a map. He draws one, cell by cell, out of the ground he has
  // actually walked over. The edge of it is simply where he has not been yet.
  const CHART_STEP = 100;
  const CHART_INK = { m: '#b3c78a', f: '#7d9871', d: '#dbc78d', a: '#93b0a3', c: '#b2b4a4', s: '#e3d6ae', w: '#a9c7c7' };
  const BIOME_CODE = { meadow: 'm', forest: 'f', dunes: 'd', marsh: 'a', crags: 'c' };

  function chartAround() {
    if (!G.started || G.onIslet) return;
    if (G.time < (G.chartAt || 0)) return;
    G.chartAt = G.time + 0.5;
    const p = G.player;
    const gx = Math.floor(p.x / CHART_STEP), gy = Math.floor(p.y / CHART_STEP);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const x = (gx + dx + 0.5) * CHART_STEP, y = (gy + dy + 0.5) * CHART_STEP;
        if (Math.hypot(x - p.x, y - p.y) > 240) continue;
        const key = (gx + dx) + ',' + (gy + dy);
        if (G.charted[key]) continue;
        const t = terrainAt(x, y);
        if (t === 'water') G.charted[key] = 'w';
        else if (t === 'sand') G.charted[key] = 's';
        else G.charted[key] = BIOME_CODE[biomeAt(x, y)] || 'm';
      }
    }
  }

  // ---------------------------------------------------------------- names of his own
  // The journal knows what kind of ground he is on. A name is another thing: it
  // is his, it comes from what happened in a place, and it stays for the run.
  // Each place draws from a long list of names, so no two runs read the same.
  const NAME_POOLS = {
    land: [
      'First Sand', 'The Drop', 'Where He Woke', 'Aether Shore', 'The Landing',
      'Wake Beach', 'The Beginning', 'First Step', 'The Long Sand', 'Arrival',
      'New Shore', 'First Breath', 'Day One', 'The Open Hand', 'Beginning Beach',
      'The Quiet Shore', 'The First Place', 'Starting Sand', 'First Look', 'The Welcome',
      'A New Word', 'The Doorway', 'First Ground', 'The Open Beach', 'The First Name',
      'Sand of Beginnings',
    ],
    pool: [
      'First Water', 'The Long Drink', 'Sweet Water', 'The Pool That Waited', 'The Quiet Pool',
      'Clear Water', 'The Little Sea', 'Drink Deep', 'The Rain Keeper', 'The Shallow Cup',
      'The Kettle', 'Rain Pool', 'The Blue Bowl', 'The First Answer', 'The Cool Hand',
      'The Mirror', 'The Calm', 'Green Water', 'The Steady Pool', 'Fresh Rain',
      'The Round Pool', 'Water at Last', 'The Still Pool', 'The Low Water', 'The Drinking Place',
      'Good Water', 'The Kind Pool', 'The First Cup',
    ],
    stone: [
      'The Humming Stone', 'The Low Song', 'The Singer', 'Stone That Waits', 'The Hymn',
      'Old Singer', 'The Counting Stone', 'The Hum', 'Stone of Days', 'The Quiet Bell',
      'The Waiting One', 'The Tall Stone', 'The Stone That Knows', 'The Door', 'The Low Voice',
      'The Hollow Stone', 'The Song in Stone', 'The Listener', 'The First Stone', 'The Old Song',
      'The Warming Stone', 'The Deep Stone', 'The Hum on the Hill', 'The Stone on the Hill',
      'The Patient Stone', 'The Counting Hill', 'The Stone That Counts',
    ],
    view: {
      sunset: [
        'Sunfall', 'Last Light', 'The Ember Shore', 'Where the Sun Goes', 'Coal Water',
        'The Long Evening', 'Red Water', 'The Bed of the Sun', 'The End of Evening',
        'The Burning Sea', 'Copper Shore', 'The Last Warmth', 'Where Day Ends', 'Fire Water',
        'The Falling Sun', 'Dusk Point', 'The Coal Sea', 'The Evening Seat', 'The Warm Horizon',
        'The Last Red',
      ],
      dawn: [
        'Dawn Stones', 'First Light Ring', 'The Morning Ring', 'Where the Sun Rises',
        'Striped Grass', 'The Standing Morning', 'First Warmth', 'The Day Door',
        'Long Shadows', 'The Ring at Dawn', 'The First Rays', 'Morning Stones',
        'The Early Ring', 'The Sunrise Seat', 'The Bright Grass', 'The Morning Watch',
        'First Gold', 'The Dawning',
      ],
      high: [
        'The Wide Look', 'High Watch', 'The Long View', 'Top of the Island',
        'The Roof of the Island', 'Where the Land Shrinks', 'The High Place', 'Wind Top',
        'The Small Look', 'The Edge of the Map', 'The High Seat', 'The Wide World',
        'The Top of It All', 'The High Lookout', 'The Small Island', 'The Far Look',
        'The High Rest', 'The Hilltop',
      ],
      sea: [
        'The Edge of the World', 'Where the Water Starts', 'The Open', 'Where the Sea Begins',
        'The Long Water', 'The Road Begins', 'No Ending', 'The First Horizon', 'The Wide Blue',
        'The Shore of the Open', 'The Blue Frontier', 'The Far Water', 'The Sea Road',
        'The Endless Line', 'The First Sea', 'The Quiet Blue', 'The Open Horizon',
        'The Waterline', 'The Long Blue', 'The Sea That Goes On',
      ],
    },
    // the plain names a man might give himself: no places, no weather, only a
    // word for a person
    self: [
      'Adam', 'Alan', 'Alden', 'Amos', 'Ansel', 'Arlo', 'Arthur', 'Asa', 'Ben', 'Bert',
      'Bram', 'Caleb', 'Carl', 'Clem', 'Col', 'Corin', 'Dale', 'Dan', 'Dara', 'David',
      'Drew', 'Earl', 'Eli', 'Emil', 'Evan', 'Finn', 'Fred', 'Gale', 'Giles', 'Glen',
      'Gus', 'Hal', 'Hank', 'Hugh', 'Hugo', 'Ira', 'Ivan', 'Jack', 'Jake', 'Jem',
      'Jim', 'Joel', 'John', 'Jonah', 'Jude', 'Karl', 'Kit', 'Lee', 'Leon', 'Levi',
      'Liam', 'Luke', 'Mack', 'Mark', 'Martin', 'Matt', 'Miles', 'Nat', 'Ned', 'Neil',
      'Nick', 'Noah', 'Oren', 'Oscar', 'Owen', 'Paul', 'Peter', 'Pete', 'Pip', 'Ray',
      'Reed', 'Rex', 'Rob', 'Rory', 'Ross', 'Rowan', 'Roy', 'Sam', 'Saul', 'Seth',
      'Sid', 'Silas', 'Simon', 'Stan', 'Tam', 'Ted', 'Tim', 'Toby', 'Todd', 'Tom',
      'Wade', 'Walt', 'Will',
    ],
  };
  const NAME_KEYS = ['land', 'pool', 'stone', 'view'];

  // one name, picked by chance from the long list and kept with the run
  function giveName(key, pool, x, y, viewKind) {
    if (!G.names) G.names = {};
    if (G.names[key]) return false;
    const used = Object.keys(G.names).map((k) => G.names[k].n);
    const left = pool.filter((n) => used.indexOf(n) < 0);
    const name = left[Math.floor(Math.random() * left.length)];
    G.names[key] = { n: name, k: viewKind || key, x: Math.round(x), y: Math.round(y) };
    if (key === 'land') toast('A name for the shore.', 'The sand he was dropped on is ' + name + ' now, to him. The rest of the island is still only ground.');
    else if (key === 'pool') toast('A name for the water.', 'The pool he first drank from is ' + name + '. He will know where he is when he comes back to it.');
    else if (key === 'stone') toast('A name for the stone.', 'The humming stone on the hill is ' + name + ' now, in his own head.');
    else toast('A name for the view.', 'The place he sat and looked from is ' + name + '. It is his, the way a name is.');
    const nameLine = {
      land: 'i gave the shore a name: ' + name + '.',
      pool: 'i gave the pool a name: ' + name + '.',
      stone: 'i gave the hill stone a name: ' + name + '.',
      view: 'i sat at a place and gave it a name: ' + name + '.',
    };
    markDay('name:' + key, 5, nameLine[key] || ('i gave a place a name: ' + name + '.'));
    saveRunSoon();
    return true;
  }

  // On a quiet evening, once he has a roof or a fire and a little peace, he
  // gives himself a name, drawn by chance from a long list of plain ones. It is
  // his and nobody's gift, it is never a plan, and it changes no choice.
  function nameSelf() {
    if (G.self) return false;
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan) return false;
    if (G.time < G.sitUntil || G.onIslet) return false;
    if (G.cold || G.fear > 0.5) return false;
    if (G.hunger < 40 || G.thirst < 40 || G.spirit < 30) return false;
    const roof = hasBuild('hut') || G.shelters.length > 0;
    const fire = G.fires.length > 0;
    if (!roof && !fire) return false;
    if (!G.home || dist2(G.player.x, G.player.y, G.home.x, G.home.y) > 420 * 420) return false;
    const f = G.dayFrac;
    if (f < 0.72 || f > 0.84) return false;
    const names = NAME_POOLS.self;
    const name = names[Math.floor(Math.random() * names.length)];
    G.self = name;
    toast('A name.', 'The evening is quiet, and he has a fire or a roof of his own, and nothing pressing. He finds he wants a word for himself. He is ' + name + '. Nobody gave it to him.');
    G.thoughtCd = 0;
    think('i am ' + name + '.');
    markDay('self-name', 5, 'i gave myself a name: ' + name + '.');
    refreshJournal();
    saveRunSoon();
    return true;
  }

  // a view he sat at: the first one names the place it was seen from
  function nameView(kind) {
    const p = G.player;
    return giveName('view', NAME_POOLS.view[kind] || NAME_POOLS.view.sea, p.x, p.y, kind);
  }

  // A place by the name he gave it, for a line of his own. Before the name is
  // given it is only the plain word. Names already save with the run.
  function placeWord(key, plain) {
    const nm = G.names && G.names[key];
    return nm && nm.n ? nm.n.toLowerCase() : plain;
  }

  // One of his own places, said back to himself in a quiet hour. Null until he
  // has given a place a name.
  function placeThought() {
    const lines = [];
    if (G.names && G.names.pool) lines.push(pickOne([
      'the water is called ' + placeWord('pool', 'the pool') + '. i called it that.',
      placeWord('pool', 'the pool') + ' is mine. i gave it the name.',
    ]));
    if (G.names && G.names.stone) lines.push(pickOne([
      'i can hear ' + placeWord('stone', 'the stone') + ' up on the hill.',
      placeWord('stone', 'the stone') + ' is humming up there, the way it does.',
    ]));
    if (G.names && G.names.view) lines.push(pickOne([
      'when the day is good i will walk back to ' + placeWord('view', 'the view') + '.',
      'i sat once at ' + placeWord('view', 'the view') + ', and gave it a name.',
    ]));
    if (G.names && G.names.land) lines.push(pickOne([
      'i came in on the sand at ' + placeWord('land', 'the shore') + '.',
      'the shore i landed on is ' + placeWord('land', 'the shore') + ' to me now.',
    ]));
    return lines.length ? pickOne(lines) : '';
  }

  // The moments that give a place its name. None of them is a plan: he does not
  // set out to name anything. He leaves the shore he was dropped on, he drinks
  // from the pool, he stands at the stone, he sits at a view, and the name is his.
  function noticeNames() {
    if (!G.started || G.overlay || G.action || G.sleepTimer) return;
    if (!G.names) G.names = {};
    if (G.onIslet) return;
    const p = G.player;
    // the shore he landed on: the first time he steps off its sand onto the grass
    if (!G.names.land && terrainAt(p.x, p.y) === 'grass' &&
        dist2(p.x, p.y, G.landing.x, G.landing.y) < 900 * 900) {
      giveName('land', NAME_POOLS.land, G.landing.x, G.landing.y);
    }
    // the pool: the first time he comes to it for water
    if (!G.names.pool && G.learned.has('thirst') && dist2(p.x, p.y, POND.x, POND.y) < 380 * 380) {
      giveName('pool', NAME_POOLS.pool, POND.x, POND.y);
    }
    // the stone: the first time he stands at it and hears it
    if (!G.names.stone) {
      const mono = G.nodes.find((n) => n.type === 'monolith');
      if (mono && (G.monoAwed || G.learned.has('monolith')) && dist2(p.x, p.y, mono.x, mono.y) < 380 * 380) {
        giveName('stone', NAME_POOLS.stone, mono.x, mono.y - 30);
      }
    }
  }

  // He sees what the wind did to his things when he comes near them. One line,
  // said to himself. Nothing is learned, and nothing is planned here.
  function noticeBroken() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.asleep) return;
    const p = G.player;
    for (const s of G.structures) {
      if (!s.damaged || s.noticed) continue;
      if (dist2(p.x, p.y, s.x, s.y) > 170 * 170) continue;
      s.noticed = 1;
      const what = STORM_WORD[s.damaged] || 'what the wind did';
      think(s.type === 'bench' ? 'the wind got the bench.'
        : s.type === 'windbreak' ? 'the wind laid it flat.'
          : s.type === 'cairn' ? 'the wind tipped it over.'
            : 'a plank is loose on the roof.');
      note('storm-' + s.damaged, 'The wind got to it.',
        'He finds ' + what + '. The squall came over the island and found what he had made. He will set it right when the day is quiet.',
        '', 90, 'the wind got to it');
    }
  }

  function drawChart() {
    const cv = $('mapCanvas');
    if (!cv) return;
    const g = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#f4ecd8';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(122, 108, 78, 0.09)';
    g.lineWidth = 1;
    for (let y = 22; y < H; y += 22) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }

    const s = 0.086;
    const ox = W / 2 - CX * s, oy = H / 2 - CY * s;
    const cell = CHART_STEP * s;
    let land = 0;
    for (const key in G.charted) {
      const parts = key.split(',');
      const gx = Number(parts[0]), gy = Number(parts[1]);
      const code = G.charted[key];
      const x = (gx + 0.5) * CHART_STEP * s + ox;
      const y = (gy + 0.5) * CHART_STEP * s + oy;
      const nudge = (hash01(gx, gy) - 0.5) * 1.6;
      g.fillStyle = CHART_INK[code] || '#b3c78a';
      g.globalAlpha = 0.72;
      g.fillRect(x - cell * 0.58 + nudge, y - cell * 0.58 - nudge, cell * 1.16, cell * 1.16);
      if (code !== 'w') land++;
    }
    g.globalAlpha = 1;

    const m = (wx, wy) => [wx * s + ox, wy * s + oy];
    const dot = (wx, wy, r, color) => {
      const c = m(wx, wy);
      g.fillStyle = color;
      g.beginPath(); g.arc(c[0], c[1], r, 0, TAU); g.fill();
    };

    // his fire, his roof, and the two places he has actually heard of
    for (const f of G.fires) dot(f.x, f.y, 2.4, 'rgba(199, 106, 74, 0.9)');
    if (G.home) {
      const c = m(G.home.x, G.home.y);
      g.fillStyle = '#5b6a5f';
      g.beginPath();
      g.moveTo(c[0], c[1] - 5);
      g.lineTo(c[0] + 5, c[1] - 0.6);
      g.lineTo(c[0] - 5, c[1] - 0.6);
      g.closePath();
      g.fill();
      g.fillRect(c[0] - 3.2, c[1] - 0.6, 6.4, 4.4);
    }
    if (G.seenIslet) dot(ISLET.x, ISLET.y, 3, 'rgba(88, 110, 96, 0.75)');
    if (G.monoAwed || G.stoneAsked || G.left) {
      const mono = G.nodes.find((n) => n.type === 'monolith');
      if (mono) {
        const c = m(mono.x, mono.y);
        g.strokeStyle = 'rgba(70, 90, 80, 0.85)';
        g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(c[0], c[1] + 3); g.lineTo(c[0], c[1] - 5); g.stroke();
      }
    }

    // His own marks, in the same hand as the rest of the paper. A bed that
    // would not grow is crossed out where it stood, so he does not put another
    // one there; the warm pool is drawn once he has met it, with the steam that
    // is what he remembers of it; and a dashed line runs from him to the place
    // he means to go next, because a map is also a plan. Only what he has met
    // gets a mark: the rest of the paper waits to be walked over.
    for (const pl of G.plots) {
      const c = m(pl.x, pl.y);
      g.strokeStyle = pl.failed ? 'rgba(126, 92, 66, 0.7)' : 'rgba(111, 125, 99, 0.55)';
      g.lineWidth = 1.5;
      g.strokeRect(c[0] - 5.2, c[1] - 5.2, 10.4, 10.4);
      if (pl.failed) {
        g.beginPath();
        g.moveTo(c[0] - 6, c[1] - 6); g.lineTo(c[0] + 6, c[1] + 6);
        g.moveTo(c[0] + 6, c[1] - 6); g.lineTo(c[0] - 6, c[1] + 6);
        g.stroke();
      }
    }
    if (G.met.spring) {
      const sp = G.nodes.find((n) => n.type === 'spring');
      if (sp) {
        const c = m(sp.x, sp.y);
        g.strokeStyle = 'rgba(86, 118, 116, 0.8)';
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(c[0], c[1], 5.4, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(86, 118, 116, 0.8)';
        g.beginPath(); g.arc(c[0], c[1], 1.8, 0, TAU); g.fill();
        // two threads of steam: not a symbol for warm water, the thing itself
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(c[0] - 2.4, c[1] - 7);
        g.quadraticCurveTo(c[0] - 6, c[1] - 10.4, c[0] - 2, c[1] - 14);
        g.moveTo(c[0] + 2.6, c[1] - 7.4);
        g.quadraticCurveTo(c[0] + 5.6, c[1] - 10.8, c[0] + 2.4, c[1] - 14.2);
        g.stroke();
      }
    }

    // what he has made for the place: a little mound, a row of sticks, a seat,
    // and the stakes that walk home. Small marks in the same hand as the rest.
    for (const s of G.structures) {
      if (s.type !== 'cairn' && s.type !== 'windbreak' && s.type !== 'bench' && s.type !== 'trailmark' && s.type !== 'sapling') continue;
      const c = m(s.x, s.y);
      g.strokeStyle = 'rgba(70, 84, 72, 0.72)';
      g.fillStyle = 'rgba(70, 84, 72, 0.72)';
      g.lineWidth = 1.3;
      if (s.type === 'cairn') {
        g.beginPath();
        g.moveTo(c[0], c[1] - 4.6);
        g.lineTo(c[0] + 3.6, c[1] + 2);
        g.lineTo(c[0] - 3.6, c[1] + 2);
        g.closePath();
        g.fill();
      } else if (s.type === 'windbreak') {
        g.beginPath();
        g.moveTo(c[0] - 5, c[1] - 2);
        g.lineTo(c[0] + 5, c[1] - 3.6);
        g.stroke();
      } else if (s.type === 'bench') {
        g.strokeRect(c[0] - 3.6, c[1] - 2.2, 7.2, 4.4);
      } else if (s.type === 'sapling') {
        const h = saplingStage(s) === 'tree' ? 5 : 2.4;
        g.beginPath();
        g.moveTo(c[0], c[1] + 1);
        g.lineTo(c[0], c[1] - h);
        g.stroke();
        g.beginPath();
        g.arc(c[0], c[1] - h - 0.6, 1.9, 0, TAU);
        g.fill();
      } else {
        g.beginPath();
        g.arc(c[0], c[1], 1.4, 0, TAU);
        g.fill();
      }
    }

    // the places he has named. A name belongs to a place, so it is written in
    // his own hand beside the mark, and kept clear of the names already written.
    const boxes = [];
    for (const key of NAME_KEYS) {
      const nm = G.names && G.names[key];
      if (!nm) continue;
      const c = m(nm.x, nm.y);
      g.fillStyle = 'rgba(70, 84, 72, 0.7)';
      g.beginPath(); g.arc(c[0], c[1], 2, 0, TAU); g.fill();
      g.font = 'italic 600 10px ui-serif, Georgia, serif';
      g.textBaseline = 'alphabetic';
      const tw = g.measureText(nm.n).width;
      const spots = [[0, -11, 'center'], [0, 16, 'center'], [-9, 3, 'right'], [9, 3, 'left'], [0, -23, 'center'], [0, 28, 'center'], [-9, -16, 'right'], [9, 19, 'left']];
      let put = null;
      for (const s of spots) {
        const tx = c[0] + s[0], ty = c[1] + s[1];
        const x0 = s[2] === 'center' ? tx - tw / 2 : s[2] === 'right' ? tx - tw : tx;
        const box = { x0: x0, y0: ty - 9, x1: x0 + tw, y1: ty + 2 };
        if (box.x0 < 3 || box.x1 > W - 3 || box.y0 < 3 || box.y1 > H - 3) continue;
        if (boxes.some((b) => box.x0 < b.x1 + 3 && box.x1 > b.x0 - 3 && box.y0 < b.y1 + 1 && box.y1 > b.y0 - 1)) continue;
        put = { tx: tx, ty: ty, align: s[2], box: box };
        break;
      }
      if (!put) {
        const tx = c[0], ty = c[1] - 11;
        put = { tx: tx, ty: ty, align: 'center', box: { x0: tx - tw / 2, y0: ty - 9, x1: tx + tw / 2, y1: ty + 2 } };
      }
      boxes.push(put.box);
      g.textAlign = put.align;
      g.lineJoin = 'round';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(244, 236, 216, 0.86)';
      g.strokeText(nm.n, put.tx, put.ty);
      g.fillStyle = 'rgba(48, 62, 54, 0.92)';
      g.fillText(nm.n, put.tx, put.ty);
    }
    if (G.plan && G.plan.target && G.plan.kind !== 'wander' && G.plan.kind !== 'bar') {
      const a = m(G.player.x, G.player.y);
      const b = m(G.plan.target.x, G.plan.target.y);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 6) {
        g.save();
        g.setLineDash([4, 3]);
        g.strokeStyle = 'rgba(199, 106, 74, 0.55)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.quadraticCurveTo((a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.12, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.12, b[0], b[1]);
        g.stroke();
        g.restore();
      }
    }

    // where he is, right now
    const pc = m(G.player.x, G.player.y);
    g.strokeStyle = 'rgba(43, 57, 49, 0.3)';
    g.lineWidth = 1.4;
    g.beginPath(); g.arc(pc[0], pc[1], 6, 0, TAU); g.stroke();
    g.fillStyle = '#c76a4a';
    g.beginPath(); g.arc(pc[0], pc[1], 3.1, 0, TAU); g.fill();

    // a small north, because he would put one on a map
    g.fillStyle = 'rgba(70, 84, 72, 0.55)';
    g.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'right';
    g.fillText('N', W - 14, 26);
    g.strokeStyle = 'rgba(70, 84, 72, 0.4)';
    g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(W - 20, 32); g.lineTo(W - 20, 50); g.stroke();
    g.beginPath(); g.moveTo(W - 23.5, 36); g.lineTo(W - 20, 31); g.lineTo(W - 16.5, 36); g.stroke();

    g.strokeStyle = 'rgba(122, 108, 78, 0.26)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, W - 1, H - 1);

    const pct = G.landCells ? Math.round((100 * land) / G.landCells) : 0;
    if (els.mapNote) {
      let note = land < 26
        ? 'Only the sand under his feet so far. He has not drawn anything yet.'
        : pct < 34
          ? 'He draws what he walks over. ' + pct + '% of the island, so far.'
          : pct < 70
            ? 'The shape of the island is starting to come out of the paper. ' + pct + '% of it.'
            : 'Most of the island, in his own hand. ' + pct + '%, and the rest is still somewhere.';
      const named = NAME_KEYS.map((k) => G.names && G.names[k] && G.names[k].n).filter(Boolean);
      if (named.length) note += ' His own names: ' + named.join(', ') + '.';
      els.mapNote.textContent = note;
    }
  }

  function toggleJournal(force) {
    if (!G.started) return;
    const open = typeof force === 'boolean' ? force : els.journal.classList.contains('hidden');
    if (open) refreshJournal();
    els.journal.classList.toggle('hidden', !open);
  }

  // What he would be leaving half done, in his own words. Not a score and not a
  // throw of the dice: the next thing he means to make, and a thing he has all
  // the pieces for and has not tried yet. A garden is not on the list: a garden
  // is a way of living, and it would keep him here for ever. When the list is
  // empty, nothing on the island is still asking for him. A caller that asks
  // for no try leaves the small experiments out: they are not reason enough to
  // call off a last day or keep him from the door.
  function unfinishedBusiness(includeTry) {
    const out = [];
    const amb = G.ambition && ambitionValid(G.ambition) ? G.ambition : nextAmbition();
    if (amb) out.push({ key: 'amb', line: 'he still wants to ' + amb.name.toLowerCase() });
    if (includeTry !== false && unknownRecipe()) out.push({ key: 'try', line: 'there is something he could make and has not tried' });
    return out;
  }

  // ---------------------------------------------------------------- the day he asks for
  // Nothing is half done and he is still glad, so he asks the stone for one more
  // day. That day becomes a last day, and he knows it: he walks round what he
  // made, sits a while at the view he named, feeds the fire, eats, and writes
  // one line in his journal. If new work turns up the day is not the last one and
  // he stays. If nothing does, he climbs the hill the next morning and steps
  // through. Nothing here is a roll, a find or a goal.
  function lastDayActive() {
    return !!(G.lastDay && !G.lastDay.morning && G.day === G.lastDay.day);
  }

  // enough of the day left to be the last one; otherwise the next day is
  function lastDayNew(day) {
    if (day == null) day = G.dayFrac < 0.42 ? G.day : G.day + 1;
    return { day: day, morning: false, stops: [], sat: false, fed: false, ate: false, done: false };
  }

  function lastDayLine() {
    const L = G.lastDay || {};
    const view = G.names && G.names.view;
    const name = view ? view.n.toLowerCase() : '';
    const stone = placeWord('stone', 'the stone');
    const stops = (L.stops || []).length;
    // a second ask says so in its own words; the first line twice read as one
    // day written over
    if ((G.oneMoreAsks || 0) > 1) {
      if (L.sat && name) return 'i asked ' + stone + ' again for one more day. i went back to ' + name + ' and sat a while longer.';
      if (stops) return 'i asked ' + stone + ' again for one more day. i went round what i made another time.';
      return 'i asked ' + stone + ' again for one more day. it is still good to be here.';
    }
    if (L.sat && name && stops) return 'i asked ' + stone + ' for one more day. i walked round what i made, and sat a while at ' + name + '.';
    if (L.sat && name) return 'i asked ' + stone + ' for one more day. i went back to ' + name + ' and sat a while.';
    if (stops) return 'i asked ' + stone + ' for one more day. i walked round what i made and looked at all of it.';
    return 'i asked ' + stone + ' for one more day, because i am glad to be here.';
  }

  // called when the day closes: the evening keeps the line, and the next morning
  // is the one for the hill
  function lastDayClose() {
    if (!G.lastDay || G.lastDay.morning) return;
    if (G.day < G.lastDay.day) return;
    if (!G.lastDay.done) markDay('lastday', 12, lastDayLine());
    G.lastDay.done = true;
    G.lastDay.morning = true;
    G.stoneCd = 0;
  }

  // the few things he made, capped so a last day is not a job
  const LAST_STOP_THOUGHT = {
    boat: 'the boat sits where he left it. it would have gone anywhere.',
    garden: 'the beds are still growing. they do not need him.',
    home: 'the roof is still over the door. it kept the weather off.',
    well: 'the well is full. it saved him the walk.',
    cairn: 'the cairn is still standing on the high ground.',
    bench: 'the bench still faces the view.',
    windbreak: 'the windbreak is still leaning into the wind.',
  };

  function lastDayStops() {
    const out = [];
    const add = (key, s) => {
      if (!s || out.some((q) => q.key === key)) return;
      out.push({ key: key, x: s.x, y: s.y });
    };
    add('boat', buildAt('sail') || buildAt('boat') || buildAt('dock') || buildAt('raft'));
    if (G.plots.length) add('garden', G.plots[0]);
    const roof = buildAt('hut') || buildAt('shelter');
    if (roof) add('home', roof);
    else if (G.home) add('home', G.home);
    add('well', buildAt('well'));
    add('cairn', buildAt('cairn'));
    add('bench', buildAt('bench'));
    add('windbreak', buildAt('windbreak'));
    return out.slice(0, 3);
  }

  function lastDayRound() {
    if (!G.started || G.overlay || G.action || G.sleepTimer || G.plan) return false;
    if (!lastDayActive() || G.onIslet) return false;
    // new work turns up: the day is not the last one, and he stays. A recipe
    // he could try is small enough to wait; it does not call the day off.
    if (unfinishedBusiness(false).length) {
      G.lastDay = null;
      G.oneMore = false;
      G.stoneCd = G.time + 200;
      think('not yet. there is something left.');
      saveRunSoon();
      return false;
    }
    const f = G.dayFrac;
    if (G.cold || nightAmount(f) > 0.5 || f >= 0.80) return false;
    if (G.learned.has('sky') && G.weather.kind === 'storm') return false;
    // a good hour at the place he is standing in is still the place's, even on
    // the last day: after the last sit at his view the bench is set there and
    // then, before he walks back to the fire and the round is closed.
    if (placeGift()) return true;
    const L = G.lastDay;
    const p = G.player;

    // round what he made, nearest first
    const stops = lastDayStops().filter((s) => L.stops.indexOf(s.key) < 0);
    if (stops.length) {
      stops.sort((a, b) => dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y));
      const s = stops[0];
      say('walking round what he made');
      G.plan = { kind: 'laststop', target: { x: s.x, y: s.y, key: s.key }, arrive: 56, t: 0, bestD: Infinity, stuck: 0 };
      return true;
    }

    // the view he named, sat at a while
    const view = G.names && G.names.view;
    if (!L.sat && view) {
      say('one last walk to ' + view.n.toLowerCase());
      G.plan = { kind: 'lastview', target: { x: view.x, y: view.y }, arrive: 44, t: 0, bestD: Infinity, stuck: 0 };
      return true;
    }

    // the fire, fed one more time
    if (!L.fed) {
      L.fed = true;
      let best = null, bd = Infinity;
      for (const q of G.fires) {
        if (q.beacon || !sameLand(q.x, q.y)) continue;
        const d = dist2(q.x, q.y, p.x, p.y);
        if (d < bd) { bd = d; best = q; }
      }
      if (best && woodAt() > 0) {
        say('one more log on the fire');
        goToFire(best, 'feed');
        saveRunSoon();
        return true;
      }
    }

    // a meal he kept for today
    if (!L.ate) {
      L.ate = true;
      const food = anyFood();
      if (food && G.hunger < 96) {
        say('a meal on the last day');
        eat(food);
        G.autoPause = 1.6;
        saveRunSoon();
        return true;
      }
    }

    // all of it done. The evening keeps the line.
    if (!L.done) {
      L.done = true;
      markDay('lastday', 12, lastDayLine());
      saveRunSoon();
    }
    return false;
  }

  // He stands at the open door and makes up his own mind. Nothing here is rolled.
  // Unfinished business pulls him back down the hill. With none, a man who is
  // still glad to be here asks for one more day. A man who has had enough, or has
  // nowhere here he would rather be, steps through.
  function standAtDoor(n) {
    // once he has asked for one more day, only real work turns him back; a
    // recipe he could try does not keep him from the door
    const wants = unfinishedBusiness(!G.oneMore);
    const glad = G.spirit >= 55 && (G.home || G.fires.some((f) => f.fuel > 0));
    if (wants.length) {
      G.stoneAsked = true;
      G.stoneCd = G.time + 200;
      G.lastDay = null;
      startAction(0.9, 'listening', () => {
        think('not yet. ' + wants[0].line + '.');
        markDay('stone-door', 3, 'i stood before ' + placeWord('stone', 'the stone') + ' and turned back down the hill.');
        note('mono-notyet', 'Not yet.', 'The stone is open. He looks at the door, and then at the island: ' + wants[0].line + '. He turns back down the hill.', '', 30, 'not yet');
        feel('wonder', 8, 'the door');
        burst(n.x, n.y - 50, '#d9c98f', 12, 60);
        saveRunSoon();
      });
      return;
    }
    if (!G.oneMore && glad) {
      G.oneMore = true;
      G.oneMoreAsks = (G.oneMoreAsks || 0) + 1;
      G.stoneAsked = true;
      G.stoneCd = G.time + 280;
      startAction(0.9, 'listening', () => {
        G.lastDay = lastDayNew();
        think('not today. one more day.');
        markDay('stone-onemore', 3, 'i asked ' + placeWord('stone', 'the stone') + (G.oneMoreAsks > 1 ? ' again' : '') + ' for one more day.');
        note('mono-onemore', 'One more day.', 'Nothing is half done. The stone is open, and he is still glad to be here, so he asks it for one more day. He means to use it. The stone waits, politely, the way it always has.', '', 30, 'one more day');
        feel('joy', 8, 'one more day');
        burst(n.x, n.y - 50, '#d9c98f', 12, 60);
        saveRunSoon();
      });
      return;
    }
    startAction(1.1, 'standing before the open door', () => {
      G.plan = null;
      G.left = true;
      feel('wonder', 12, 'the door');
      sfx.humOpen();
      saveRun();
      openEnding();
    });
  }

  // The last words belong to the life he made. A man who built a way off the
  // island, a man who kept a garden, a man who made a home, a man who left
  // things for the place itself, and a man who only ever walked do not end in
  // the same place, so they do not get the same closing paragraph.
  const ENDING_CLOSE = {
    boat: 'He built a boat and rigged a sail, and the sea stopped being the edge of the world. He could have taken it anywhere, and he is not taking it. The boat stays tied at the dock, lifting and settling on the water, a way off the island already made. Someone who comes after him will find it and never know who built it. He steps through, and the door closes gently behind him; behind him, the little boat knocks once against the dock.',
    garden: 'He turned the bare grass into beds, and the beds do not need him to go on growing. The grain has gone to seed, the fence leans a little in the wind, and in a few days the weeds will start back through the rows. He did not come here to leave; he came here to eat from ground he had turned himself, and he did, for a while. The garden will keep on without him. He steps through, and the door closes gently behind him; the seed heads in the beds go on nodding in the wind.',
    home: 'He made a roof that kept out the weather and a fire that did not go out. The hut stays as he left it, the hearth still warm under the ash, the bed still bearing the shape of his sleep. He was not made for this island, and the island was not made for him, but for a while the two of them made a home. He steps through, and the door of the stone closes gently behind him. The door he made himself, of cut planks, stays open to the weather.',
    place: 'He did not only stay alive on the island; he made a few things for the place itself, and asked for nothing back. Small things set down in quiet hours, of no use to his dinner or his roof. They will outlast him by a season or a hundred, and whoever finds them later will never know whose hands set them down. He steps through, and the door closes gently behind him; the things he left for the island go on standing in the sun.',
    walk: 'He never built a boat, never turned a bed out of grass, never set a roof on a frame. The island was not a thing he kept; it was a place he walked. He wore paths through its grass and learned its weather by heart, and that was a life too: enough to know the place, and not so much that the place cannot close over it. The paths he wore are already fading back into the grass. He steps through, and the door closes gently behind him; there is nothing here to show that he was, but the ground that remembers his feet.',
  };

  function endingLife() {
    if (hasBuild('sail') || hasBuild('boat')) return 'boat';
    if (hasBuild('plot')) return 'garden';
    if (hasBuild('hut') || hasBuild('hearth')) return 'home';
    if (hasBuild('cairn') || hasBuild('windbreak') || hasBuild('bench') || hasBuild('trailmark') || hasBuild('sapling')) return 'place';
    return 'walk';
  }

  function openEnding() {
    // the day he steps through closes with its own line in his journal, not a
    // quiet day like any other
    const doorLine = 'i climbed the hill to ' + placeWord('stone', 'the stone') + ' and stepped through.';
    markDay('door', 20, doorLine);
    closeDay();
    if (G.journal && G.journal.length && G.journal[G.journal.length - 1].d === G.day) {
      G.journal[G.journal.length - 1].t = doorLine;
      refreshJournal();
    }
    G.overlay = 'ending';
    G.plan = null;
    els.endingEyebrow.textContent = 'the humming stone';
    els.endingTitle.innerHTML = 'He steps<br><em>through</em>';
    const kept = [];
    // a hearth keeps the fire in the look back even with the flame gone out
    if (G.fires.some((f) => f.fuel > 0) || hasBuild('hearth')) kept.push('the fire he built with his own hands');
    if (hasBuild('hut')) kept.push('the hut that holds the weather off');
    else if (G.shelters.length > 0) kept.push('the roof that leaks on one side');
    if (hasBuild('plot')) kept.push('the garden he turned out of bare grass');
    if (hasBuild('well')) kept.push('the well that saved him the walk');
    if (hasBuild('cairn')) kept.push('the cairn he raised on the high ground');
    if (hasBuild('windbreak')) kept.push('the windbreak on the beach');
    if (hasBuild('bench')) kept.push('the bench at ' + (G.names && G.names.view ? G.names.view.n.toLowerCase() : 'his view'));
    if (hasBuild('trailmark')) kept.push('the marks that lead back home');
    if (hasBuild('sapling')) kept.push(saplingStage(buildAt('sapling')) === 'tree'
      ? 'the young tree he planted near his home' : 'the seed he set in the ground near his home');
    if (hasBuild('sail')) kept.push('the boat that would have taken him anywhere');
    if (G.crab && G.crab.friend) kept.push('the crab that trusts him');
    const look = kept.length === 0 ? 'the small life he has made here'
      : kept.length === 1 ? kept[0]
      : kept.slice(0, -1).join(', ') + ' and ' + kept[kept.length - 1];
    els.endingBody.textContent = 'The stone is warm. The hum resolves, all at once, into something like a door — and he understands that he was not made for this island, and the island was not made for him. He looks back once at ' + look + '. Nothing here is half done, and nothing on the island is still asking for him.';
    // the life he made is the one word the next island's ruin is drawn from
    const life = endingLife();
    keepLastLife(life);
    els.endingLast.textContent = (G.self ? 'His name is ' + G.self + '. ' : '') + ENDING_CLOSE[life];
    els.endActions.innerHTML = '<button id="againBtn" class="primary" type="button">Start a new pluck</button>';
    $('againBtn').addEventListener('click', restartRun);
    els.ending.classList.remove('hidden');
  }

  // ---------------------------------------------------------------- input
  // There is nothing left to steer him with. The start button, the journal and
  // escape are all that remain.
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!G.started) {
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        startGame();
      }
      return;
    }
    if (k === 'j') toggleJournal();
    else if (k === 'escape') toggleJournal(false);
  });

  window.addEventListener('resize', resize);

  els.journalBtn.addEventListener('click', () => toggleJournal());
  els.journalClose.addEventListener('click', () => toggleJournal(false));
  els.resetBtn.addEventListener('click', restartRun);
  els.startBtn.addEventListener('click', startGame);

  for (const b of els.omenBtns) {
    b.addEventListener('click', () => {
      if (watchOmen(b.dataset.omen)) sfx.init();
    });
  }

  if (els.soundBtn) {
    els.soundBtn.addEventListener('click', () => {
      G.soundOn = !G.soundOn;
      try { localStorage.setItem('fp-sound', G.soundOn ? '1' : '0'); } catch (e) {}
      sfx.setOn(G.soundOn);
      els.soundBtn.classList.toggle('off', !G.soundOn);
      els.soundBtn.title = G.soundOn ? 'Sound on' : 'Sound off';
    });
    els.soundBtn.classList.toggle('off', !G.soundOn);
    els.soundBtn.title = G.soundOn ? 'Sound on' : 'Sound off';
  }

  document.addEventListener('pointerdown', () => {
    if (G.started) sfx.init();
  });

  window.addEventListener('pagehide', saveRun);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveRun();
      sfx.suspend();
    } else {
      sfx.resume();
    }
  });
  window.addEventListener('pagehide', () => sfx.suspend());
  window.addEventListener('pageshow', () => { if (G.started) sfx.resume(); });

  // ---------------------------------------------------------------- pocket ui
  const POCKET_ORDER = [
    'berry', 'mushroom', 'grain', 'veg', 'fish', 'cooked', 'dried', 'bread', 'stew',
    'stick', 'log', 'plank', 'stone', 'sharp', 'flint', 'fiber', 'rope', 'tinder',
    'clay', 'reed', 'shell', 'seed', 'obsidian',
  ];

  function refreshPockets() {
    let html = '';
    for (const key of POCKET_ORDER) {
      const n = G.inv[key] || 0;
      if (!n) continue;
      const it = ITEMS[key];
      html += '<span class="chip" title="' + it.name + '">' +
        '<i class="ico" style="--c:' + it.color + '"></i>' + esc(it.name) + '<b>' + n + '</b></span>';
    }
    for (const t in TOOL_DEF) {
      if ((G.tools[t] || 0) <= 0) continue;
      const mend = MEND_TOOLS.indexOf(t) >= 0;
      const dull = mend && toolEdge(t) < EDGE_DULL;
      const tip = TOOL_DEF[t].name + ' in his hands' + (mend ? (dull ? ' \u00b7 the edge is going' : ' \u00b7 the edge is sharp') : '');
      html += '<span class="chip tool' + (dull ? ' dull' : '') + '" title="' + tip + '">' +
        '<i class="ico"></i>' + esc(TOOL_DEF[t].name) +
        (mend ? (dull ? '<b>dull</b>' : '') : '<b>' + G.tools[t] + '</b>') + '</span>';
    }
    els.pockets.innerHTML = html || '<span class="empty">pockets: empty</span>';
    const caps = carryCaps();
    els.carryLine.innerHTML = (G.bag ? 'bag · ' : '') +
      '<b>' + carried('thing').length + '/' + caps.thing + '</b> things · ' +
      '<b>' + carried('food').length + '/' + caps.food + '</b> food';
  }

  // ---------------------------------------------------------------- keeping the run
  // The page can be reloaded from the outside: the preview panel does it, a phone
  // pull does it, a tab can be cornered into it. Losing the island every time was
  // the loudest bug in the room, so the run now keeps itself.
  const SAVE_KEY = 'freshly-plucked-v1';

  // The island a run woke up on is part of the run. A saved run keeps its shape.
  // A save from before there were shapes gets the island as it always was, so
  // its nodes stay where its pockets were. A new run rolls one.
  function shapeForBoot() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; }
    if (!data || data.v !== 6 || !data.learned) return null;
    const s = data.shape;
    if (s && typeof s.land === 'number' && s.mono && typeof s.mono.x === 'number' &&
        Array.isArray(s.finds)) return s;
    return Object.assign({}, SHAPE_DEFAULT);
  }

  function saveRun() {
    if (!G.started) return;
    try {
      const nodes = G.nodes.map((n) => (n.dead ? Math.max(1, Math.round((n.regrowAt || G.time + 30) - G.time)) : 0));
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 6,
        shape: G.shape,
        at: Date.now(),
        day: G.day, dayFrac: G.dayFrac,
        hunger: G.hunger, thirst: G.thirst, spirit: G.spirit,
        inv: G.inv, tools: G.tools, edge: G.edge, bag: G.bag ? 1 : 0,
        skin: G.skin || 'husk',
        learned: [...G.learned],
        witnessed: G.witnessed,
        explained: G.explained,
        met: G.met,
        names: G.names || {},
        self: G.self || '',
        tally: G.tally ? { n: G.tally.n, x: Math.round(G.tally.x), y: Math.round(G.tally.y), kind: G.tally.kind } : null,
        rest: G.rest && G.rest.day === G.day ? { day: G.rest.day, ended: G.rest.ended ? 1 : 0 } : null,
        journal: (G.journal || []).slice(-60),
        visited: G.visited,
        chart: G.charted,
        beliefs: G.beliefs,
        wary: G.fishWary ? 1 : 0,
        wetWood: Math.round((G.wetWood || 0) * 10) / 10,
        wear: Object.keys(G.wear || {}).map((k) => {
          const w = G.wear[k];
          if (w < 0.08) return null;
          const parts = k.split(',');
          return [Number(parts[0]), Number(parts[1]), Math.round(w * 100) / 100];
        }).filter(Boolean),
        stoneAsked: G.stoneAsked ? 1 : 0,
        putOff: Object.keys(G.putOff || {}).length ? G.putOff : null,
        oneMore: G.oneMore ? 1 : 0,
        oneMoreAsks: G.oneMoreAsks || 0,
        lastDay: G.lastDay || null,
        left: G.left ? 1 : 0,
        px: Math.round(G.player.x), py: Math.round(G.player.y), facing: G.player.facing,
        nodes,
        felled: G.nodes.map((n, i) => (n.fallen ? [i, n.fallen === 'trunk' ? 1 : 0, n.fallUses || 0, Math.round((n.fallAngle || 0) * 100) / 100] : null)).filter(Boolean),
        fires: G.fires.map((f) => ({ x: f.x, y: f.y, fuel: Math.round(f.fuel), maxFuel: f.maxFuel, seed: f.seed, banked: Math.round(f.banked || 0) })),
        shelters: G.shelters.map((s) => ({ x: s.x, y: s.y, seed: s.seed, hut: !!s.hut })),
        crabFriend: !!(G.crab && G.crab.friend),
        crabShell: G.crabShell ? [Math.round(G.crabShell.x), Math.round(G.crabShell.y), G.crabShell.seed || 0] : null,
        structures: G.structures.map((s) => ({
          type: s.type, x: s.x, y: s.y, seed: s.seed,
          drying: s.drying || 0, dried: s.dried || 0,
          readyAt: s.readyAt ? Math.max(0, Math.round(s.readyAt - G.time)) : 0,
          water: typeof s.water === 'number' ? s.water : undefined,
          grit: Math.round((s.grit || 0) * 100),
          age: s.type === 'sapling' ? Math.round(s.age || 0) : undefined,
          damaged: s.damaged || undefined,
        })),
        plots: G.plots.map((pl) => ({
          x: pl.x, y: pl.y, growth: pl.growth, water: pl.water, ripe: pl.ripe,
          failed: !!pl.failed, bad: pl.bad || 0, soil: pl.soil,
        })),
        home: G.home,
        garden: G.garden,
        onIslet: G.onIslet,
        seenIslet: G.seenIslet,
        isletMark: G.isletMark ? 1 : 0,
        graveGift: G.graveGift || null,
        store: { granary: Object.assign({}, G.store ? G.store.granary : {}), chest: Object.assign({}, G.store ? G.store.chest : {}) },
        weather: { kind: G.weather.kind, t: G.weather.t, next: G.weather.next },
        puddles: (G.puddles || []).map((q) => [
          Math.round(q.x), Math.round(q.y), Math.round(q.r),
          Math.round(q.wet * 100), Math.round((q.seed || 0) * 100) / 100,
        ]),
        wildMarks: (G.wildMarks || []).map((q) => [
          q.kind === 'form' ? 1 : 0, Math.round(q.x), Math.round(q.y),
          Math.round(q.fade * 100), Math.round((q.seed || 0) * 100) / 100,
        ]),
        prints: (G.footprints || []).map((q) => [
          q.surface === 'sand' ? 1 : 0, Math.round(q.x), Math.round(q.y),
          Math.round(q.fade * 100), Math.round((q.seed || 0) * 100) / 100,
        ]),
        wrack: (G.wrack || []).map((q) => [
          Math.round(q.x), Math.round(q.y), Math.round(q.len * 10) / 10,
          Math.round(q.ang * 100) / 100, Math.round(q.seed), Math.round(q.wet * 100),
        ]),
        walked: G.walked || 0,
        treesCut: G.treesCut || 0,
        badBeds: G.badBeds || [],
      }));
    } catch (e) {}
  }

  function loadRun() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return false; }
    if (!data || data.v !== 6 || !data.learned) return false;
    // A run is kept until its story ends, however long the watcher is away.
    // Coming back to a fresh island after a day was the same as losing the life.

    G.started = true;
    G.startTime = G.time;
    G.day = data.day || 1;
    G.dayFrac = typeof data.dayFrac === 'number' ? data.dayFrac : 0.3;
    G.hunger = typeof data.hunger === 'number' ? data.hunger : 60;
    G.thirst = typeof data.thirst === 'number' ? data.thirst : 55;
    G.spirit = typeof data.spirit === 'number' ? data.spirit : 80;
    G.inv = data.inv || {};
    G.tools = Object.assign(zeroTools(), data.tools || {});
    G.edge = zeroEdges();
    for (const t of MEND_TOOLS) {
      if (data.edge && typeof data.edge[t] === 'number') G.edge[t] = clamp(data.edge[t], EDGE_MIN, 1);
    }
    G.bag = !!data.bag;
    // the store comes back with the run; an older save opens with it empty
    G.store = cleanStore(data.store);
    // a saved run keeps the fellow it started with. A save from before there
    // were four of them gets whichever one turns up.
    G.skin = GUY_SKINS.indexOf(data.skin) >= 0 ? data.skin : pickSkin();
    G.learned = new Set(data.learned);
    G.witnessed = data.witnessed || {};
    G.explained = data.explained || {};
    G.visited = data.visited || {};
    G.charted = data.chart || {};
    G.met = data.met || {};
    G.names = data.names || {};
    G.self = typeof data.self === 'string' ? data.self : '';
    G.tally = null;
    if (data.tally && typeof data.tally.n === 'number' && data.tally.n > 0 &&
        typeof data.tally.x === 'number' && typeof data.tally.y === 'number' &&
        (data.tally.kind === 'hut' || data.tally.kind === 'shelter' || data.tally.kind === 'hearth')) {
      G.tally = { n: Math.floor(data.tally.n), x: data.tally.x, y: data.tally.y, kind: data.tally.kind };
    }
    G.chartAt = 0;
    G.learnQueue = [];
    G.beliefs = {};
    G.fishWary = !!data.wary;
    G.wetWood = Math.min(Number(data.wetWood) || 0, (G.inv.log || 0) + (G.inv.stick || 0));
    for (const k in (data.beliefs || {})) {
      const def = BELIEFS[k];
      if (!def) continue;
      const b = data.beliefs[k] || {};
      const claim = def.claims[b.claim] ? b.claim : def.start;
      const dropped = Array.isArray(b.dropped)
        ? b.dropped.filter((d) => d && def.claims[d.claim])
          .map((d) => ({ claim: d.claim, day: d.day || 1 }))
        : [];
      G.beliefs[k] = { claim, sure: typeof b.sure === 'number' ? b.sure : def.claims[claim].sure, tests: b.tests || 0, formed: 0, dropped };
    }
    // a theory he was in the middle of testing re-arms rather than resuming a
    // clock that no longer means anything
    if (G.beliefs.roof && !G.learned.has('roof')) G.beliefs.roof.formed = G.time;
    G.wear = {};
    G.wearFade = 0;
    (data.wear || []).forEach((w) => {
      if (Array.isArray(w) && w.length === 3) G.wear[w[0] + ',' + w[1]] = clamp(w[2], 0, 1);
    });
    G.left = !!data.left;
    G.oneMore = !!data.oneMore;
    G.torchUntil = 0;
    // how many times he has asked the stone for one more day: a second ask
    // keeps a line of its own. An older save with one ask counts one.
    G.oneMoreAsks = typeof data.oneMoreAsks === 'number' ? data.oneMoreAsks : (G.oneMore ? 1 : 0);
    // the last day he asked for goes with the run. An older save that was
    // already waiting on its one more day gets the last day it asked for.
    G.lastDay = null;
    if (data.lastDay && typeof data.lastDay.day === 'number') {
      G.lastDay = {
        day: data.lastDay.day,
        morning: !!data.lastDay.morning || data.lastDay.day < G.day,
        stops: Array.isArray(data.lastDay.stops) ? data.lastDay.stops.filter((s) => typeof s === 'string') : [],
        sat: !!data.lastDay.sat, fed: !!data.lastDay.fed, ate: !!data.lastDay.ate,
        done: !!data.lastDay.done,
      };
    } else if (G.oneMore && !G.left) {
      G.lastDay = lastDayNew();
    }
    // a save from the old offer has already had its word at the stone
    G.stoneAsked = !!data.stoneAsked || !!data.decided;
    // wants he has already let go stay let go; an older save has none
    G.putOff = {};
    if (data.putOff && typeof data.putOff === 'object') {
      for (const k in data.putOff) if (data.putOff[k]) G.putOff[k] = 1;
    }
    G.stall = null;
    G.stoneCd = 0;
    G.player.x = data.px; G.player.y = data.py; G.player.facing = data.facing || 1;
    G.cam.x = data.px; G.cam.y = data.py;
    G.spawn = data.px && data.py ? { x: data.px, y: data.py } : findSpawn();

    (data.nodes || []).forEach((rest, i) => {
      const n = G.nodes[i];
      if (!n || !rest) return;
      n.dead = true;
      n.uses = 0;
      n.regrowAt = G.time + rest;
    });
    // the trees the squall put down lie where it left them
    (data.felled || []).forEach((f) => {
      const n = G.nodes[f[0]];
      if (!n || n.type !== 'tree' || n.fallen) return;
      n.fallen = f[1] ? 'trunk' : 'stump';
      n.fallUses = f[2] || 0;
      n.fallAngle = f[3] || 0;
    });
    G.fires = (data.fires || []).map((f) => ({ x: f.x, y: f.y, fuel: f.fuel, maxFuel: f.maxFuel || 240, seed: f.seed || 0, banked: f.banked || 0 }));
    G.shelters = (data.shelters || []).map((s) => ({ x: s.x, y: s.y, seed: s.seed || 0, hut: !!s.hut }));
    G.structures = (data.structures || []).map((s) => ({
      type: s.type, x: s.x, y: s.y, seed: s.seed || 0,
      drying: s.drying || 0, dried: s.dried || 0,
      readyAt: s.readyAt ? G.time + s.readyAt : 0,
      water: typeof s.water === 'number' ? s.water : (s.type === 'well' ? 0.55 : undefined),
      grit: (s.grit || 0) / 100,
      age: s.type === 'sapling' ? (s.age || 0) : 0,
      damaged: s.damaged || null,
    }));
    G.plots = (data.plots || []).map((pl) => ({
      x: pl.x, y: pl.y, growth: pl.growth || 0,
      water: pl.water == null ? 0.5 : pl.water,
      ripe: !!pl.ripe, sown: 'grain', seed: 0,
      failed: !!pl.failed, bad: pl.bad || 0,
      soil: typeof pl.soil === 'number' ? pl.soil : soilAt(pl.x, pl.y),
    }));
    // an older run has no yard yet: his first roof, or his first fire, is home
    G.home = data.home || (buildAt('hut') || buildAt('shelter') || (G.fires[0] ? { x: G.fires[0].x, y: G.fires[0].y } : null));
    G.garden = data.garden || null;
    if (data.v === 1) {
      for (const s of G.shelters) G.structures.push({ type: s.hut ? 'hut' : 'shelter', x: s.x, y: s.y, seed: s.seed || 0 });
      for (const f of G.fires) G.structures.push({ type: f.hearth ? 'hearth' : 'fire', x: f.x, y: f.y - 2, seed: f.seed || 0 });
    }
    // a run saved before the base was checked can have a house or a granary with
    // its anchor on dry ground and half its body over the water. Move them onto
    // the land, and the yard with them.
    const moved = [];
    for (const s of G.structures) {
      const foot = FOOT[s.type];
      if (!foot || footOnLand(s.x, s.y, foot)) continue;
      const was = { x: s.x, y: s.y };
      const land = findFootNear(s.x, s.y, foot, s.type, s);
      s.x = land.x; s.y = land.y;
      // the same roof stands in the shelter list: the two move as one piece
      for (const h of G.shelters) {
        if (dist2(h.x, h.y, was.x, was.y) < 4) { h.x = land.x; h.y = land.y; }
      }
      moved.push({ was, now: { x: land.x, y: land.y } });
    }
    for (const s of G.shelters) {
      const foot = s.hut ? FOOT.hut : FOOT.shelter;
      if (footOnLand(s.x, s.y, foot)) continue;
      const was = { x: s.x, y: s.y };
      const land = findFootNear(s.x, s.y, foot, s.hut ? 'hut' : 'shelter', s);
      s.x = land.x; s.y = land.y;
      moved.push({ was, now: { x: land.x, y: land.y } });
    }
    // home goes with the roof it was, not to some other corner of the yard
    for (const m of moved) {
      if (G.home && dist2(G.home.x, G.home.y, m.was.x, m.was.y) < 4) G.home = { x: m.now.x, y: m.now.y };
    }
    if (G.home && !footOnLand(G.home.x, G.home.y, 30)) {
      G.home = findFootNear(G.home.x, G.home.y, 30, 'hut');
    }
    // a day of rest goes with the run; an older save opens with none taken
    G.rest = null;
    if (data.rest && typeof data.rest.day === 'number' && data.rest.day === G.day) {
      G.rest = { day: G.day, ended: !!data.rest.ended };
    }
    // his own count stays on the home it was cut into
    if (G.tally) {
      const post = homePost();
      if (post && dist2(post.x, post.y, G.tally.x, G.tally.y) < 420 * 420) {
        G.tally.x = post.x; G.tally.y = post.y; G.tally.kind = post.kind;
      }
    }
    G.onIslet = !!data.onIslet;
    G.seenIslet = !!data.seenIslet;
    G.isletMark = !!data.isletMark;
    G.graveGift = data.graveGift === 'shell' || data.graveGift === 'stone' ? data.graveGift : null;
    G.weather = Object.assign({ kind: 'clear', t: 0, next: 90, wind: 0.4 }, data.weather || {});
    // the days he has written down come back with the run; a day already
    // written is not written twice
    G.journal = Array.isArray(data.journal) ? data.journal : [];
    G.journalDay = G.journal.length && G.journal[G.journal.length - 1].d === G.day ? G.day : 0;
    G.dayMarks = {};
    G.daySeq = 0;
    G.dayWeather = [G.weather.kind];
    // the last rain is still on the ground when he comes back to it
    G.puddles = (data.puddles || []).map((q) => ({
      x: q[0], y: q[1], r: q[2] || 12, wet: (q[3] || 0) / 100,
      seed: q[4] || 0, sand: terrainAt(q[0], q[1]) === 'sand',
    })).filter((q) => q.wet > 0.04);
    // the marks the wild things left stay where they were, still fading
    G.wildMarks = (data.wildMarks || []).map((q) => ({
      kind: q[0] ? 'form' : 'tracks', x: q[1], y: q[2],
      fade: (q[3] || 0) / 100, seed: q[4] || 0,
    })).filter((q) => q.fade > 0.04);
    // his own prints stay on the sand and mud behind him, still fading
    G.footprints = (data.prints || []).map((q) => ({
      surface: q[0] ? 'sand' : 'mud', x: q[1], y: q[2],
      fade: (q[3] || 0) / 100, seed: q[4] || 0,
    })).filter((q) => q.fade > 0.04);
    G.wrack = (data.wrack || []).map((q) => ({
      x: q[0], y: q[1], len: q[2] || 20, ang: q[3] || 0,
      seed: q[4] || 0, wet: (q[5] || 0) / 100,
    })).filter((q) => q.wet > 0.04);
    G.puddleAt = 6;
    G.walked = data.walked || 0;
    G.treesCut = data.treesCut || 0;
    G.badBeds = data.badBeds || [];
    G.comfort = comfortScore();
    if (G.crab) G.crab.friend = !!data.crabFriend;
    G.crabShell = data.crabShell
      ? { x: data.crabShell[0], y: data.crabShell[1], seed: data.crabShell[2] || 0 }
      : null;

    // a run saved after the last of the other sailor's marks was seen still has
    // the sum to do
    if (storyReady() && !G.explained['sailor-story']) G.storyAt = G.time + 14;
    G.plan = null;
    G.action = null;
    G.overlay = null;
    G.autoPause = 1.2;
    G.hinted = true;
    G.modeCache = '';
    G.ambCache = '';
    els.start.classList.add('hidden');
    els.ending.classList.add('hidden');
    refreshPockets();
    refreshCraft();
    refreshJournal();
    say('looking around');
    if (G.left) { openEnding(); return true; }
    toast('He is still here.', 'The island kept his fire, his pockets and everything he worked out.');
    return true;
  }

  // a new run starts on a clean screen: no card from the last one stays behind
  function clearToasts() {
    if (els.toasts) els.toasts.innerHTML = '';
    for (const o of els.stage.querySelectorAll('.toast')) o.remove();
  }

  function restartRun() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    clearToasts();
    G.started = false;
    // a new man gets a new island
    G.shape = null;
    G.day = 1;
    G.dayFrac = 0.30;
    G.hunger = 74;
    G.thirst = 66;
    G.spirit = 100;
    G.inv = {};
    G.tools = zeroTools();
    G.edge = zeroEdges();
    G.bag = false;
    G.store = emptyStore();
    G.skin = pickSkin();
    G.carryFullUntil = 0;
    G.structures = [];
    G.plots = [];
    G.badBeds = [];
    G.home = null;
    G.garden = null;
    G.soilPatches = [];
    G.onIslet = false;
    G.seenIslet = false;
    G.voyageTimer = 0;
    G.pendingRec = null;
    G.pendingSite = null;
    G.trail = [];
    G.trailNext = 0;
    G.viewAt = 0;
    G.walked = 0;
    G.wear = {};
    G.wearFade = 0;
    G.witnessed = {};
    G.explained = {};
    G.met = {};
    G.findNext = 0;
    G.storyAt = 0;
    G.names = {};
    G.self = '';
    G.tally = null;
    G.rest = null;
    G.journal = [];
    G.journalDay = 0;
    G.dayMarks = {};
    G.daySeq = 0;
    G.dayWeather = [];
    G.seasonId = null;
    G.look = null;
    G.findPlace = null;
    G.visited = {};
    G.charted = {};
    G.chartAt = 0;
    G.wilds = [];
    G.omens = [];
    G.wet = 0;
    G.wetWood = 0;
    G.wetT = 0;
    G.rackFishAt = 0;
    G.rackFor = 0;
    G.puddles = [];
    G.puddleAt = 0;
    G.wildMarks = [];
    G.footprints = [];
    G.asleep = false;
    G.nightNotes = [];
    G.wrack = [];
    G.fallDay = 0;
    G.fallTaken = 0;
    G.stormDay = 0;
    G.sick = 0;
    G.sickSaid = 0;
    G.fishWary = false;
    G.moralAt = 0;
    G.treesCut = 0;
    G.gustUntil = 0;
    G.omenCool = { breeze: 0, leaf: 0, star: 0 };
    G.skyStarAt = 0;
    G.probes = {};
    G.ground = '';
    G.learnQueue = [];
    G.labels = [];
    G.nextLearnAt = 0;
    G.mood = null;
    G.fear = 0;
    G.sitUntil = 0;
    G.monoAwed = false;
    G.isletAwed = false;
    G.isletMark = false;
    G.graveGift = null;
    G.graveAt = 0;
    G.fearSaid = 0;
    G.spooked = false;
    G.huddleUntil = 0;
    G.warmUntil = 0;
    G.chill = 0;
    G.comfort = 0;
    G.weather = { kind: 'clear', t: 0, next: 90, wind: 0.4 };
    G.learned = new Set();
    G.beliefs = {};
    G.stoneAsked = false;
    G.oneMore = false;
    G.oneMoreAsks = 0;
    G.lastDay = null;
    G.torchUntil = 0;
    G.stoneCd = 0;
    G.left = false;
    G.hinted = false;
    G.putOff = {};
    G.stall = null;
    G.ambition = null;
    G.plan = null;
    G.action = null;
    G.overlay = null;
    G.intent = '';
    G.thought = null;
    G.idea = null;
    G.thoughtCd = 0;
    G.reflectNext = 0;
    G.autoPause = 0;
    G.cold = false;
    G.saveTimer = 4;
    G.modeCache = '';
    G.ambCache = '';
    els.fade.classList.remove('on');
    els.journal.classList.add('hidden');
    buildWorld();
    resetRun();
    refreshPockets();
    refreshCraft();
    refreshJournal();
    els.ending.classList.add('hidden');
    els.start.classList.remove('hidden');
  }

  // ---------------------------------------------------------------- boot
  function resetRun() {
    G.spawn = findSpawn();
    G.player.x = G.spawn.x;
    G.player.y = G.spawn.y;
    G.player.walk = 0;
    G.player.facing = 1;
    G.cam.x = G.spawn.x;
    G.cam.y = G.spawn.y;
  }

  function startGame() {
    if (G.started) return;
    G.started = true;
    sfx.init();
    sfx.setOn(G.soundOn);
    G.startTime = G.time;
    G.dayWeather = [G.weather.kind];
    G.plan = null;
    G.autoPause = 1.4;
    say('looking around');
    els.start.classList.add('hidden');
    clearToasts();
    refreshJournal();
    refreshCraft();
    refreshPockets();
    saveRun();
    toast('He arrives.', 'The aether leaves him on the sand and goes quiet. Nobody is going to show him anything. He will have to find it all himself.');
  }

  function bindStart() {
    // nothing else yet
  }

  // ---------------------------------------------------------------- sound
  // No files. Wind, sea and fire are filtered noise, the birds and the crickets
  // are two short tones, and the only tune is the one that plays when he
  // understands something. It starts on a click, because browsers insist.
  // the mix measured about -31 dBFS of ambience, which a phone speaker barely
  // makes a sound of. 0.9 puts the wind and the sea near -27.
  const MASTER_GAIN = 0.9;

  const sfx = {
    ac: null, master: null, windG: null, seaG: null, fireG: null,
    rainG: null, rainF: null, roofG: null,
    humG: null, humMod: null, humLfo: null, humHiG: null,
    on: true, last: 0, birdAt: 0, cricketAt: 0, gullAt: 0, frogAt: 0, noiseBuf: null, stepLast: 0, workLast: 0,
    spiritLast: -10, walkHumAt: -10, breathLast: -10, thunderAt: 0, thunderDist: 0.5,
    init() {
      if (this.ac) {
        if (this.ac.state === 'suspended') this.ac.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      this.ac = ac;
      this.master = ac.createGain();
      this.master.gain.value = this.on ? MASTER_GAIN : 0;
      this.master.connect(ac.destination);

      const len = Math.floor(ac.sampleRate * 2);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      let v = 0;
      for (let i = 0; i < len; i++) {
        v = v * 0.97 + (Math.random() * 2 - 1) * 0.03;
        d[i] = v * 22;
      }
      this.noiseBuf = buf;
      const noise = () => {
        const s = ac.createBufferSource();
        s.buffer = buf;
        s.loop = true;
        s.start();
        return s;
      };

      const windF = ac.createBiquadFilter();
      windF.type = 'lowpass';
      windF.frequency.value = 400;
      windF.Q.value = 0.9;
      this.windG = ac.createGain();
      this.windG.gain.value = 0;
      noise().connect(windF).connect(this.windG).connect(this.master);

      const seaF = ac.createBiquadFilter();
      seaF.type = 'lowpass';
      seaF.frequency.value = 800;
      this.seaG = ac.createGain();
      this.seaG.gain.value = 0;
      noise().connect(seaF).connect(this.seaG).connect(this.master);

      const fireF = ac.createBiquadFilter();
      fireF.type = 'bandpass';
      fireF.frequency.value = 1700;
      fireF.Q.value = 0.7;
      this.fireG = ac.createGain();
      this.fireG.gain.value = 0;
      noise().connect(fireF).connect(this.fireG).connect(this.master);

      // rain is a bright hiss on leaves and open ground, and a low drum when
      // it falls on a roof. Both stay under the wind and the sea.
      const rainF = ac.createBiquadFilter();
      rainF.type = 'bandpass';
      rainF.frequency.value = 3200;
      rainF.Q.value = 0.45;
      this.rainF = rainF;
      this.rainG = ac.createGain();
      this.rainG.gain.value = 0;
      noise().connect(rainF).connect(this.rainG).connect(this.master);

      const roofF = ac.createBiquadFilter();
      roofF.type = 'lowpass';
      roofF.frequency.value = 230;
      roofF.Q.value = 0.8;
      const roofMod = ac.createGain();
      roofMod.gain.value = 0.7;
      const roofLfo = ac.createOscillator();
      roofLfo.type = 'sine';
      roofLfo.frequency.value = 5.4;
      const roofDepth = ac.createGain();
      roofDepth.gain.value = 0.3;
      roofLfo.connect(roofDepth).connect(roofMod.gain);
      roofLfo.start();
      this.roofG = ac.createGain();
      this.roofG.gain.value = 0;
      noise().connect(roofF).connect(roofMod).connect(this.roofG).connect(this.master);

      // the stone on the hill hums. Close low sines beat slowly against each
      // other, a slow swell lifts and drops them, and the whole stays under
      // the wind and the sea until he is close enough to hear it.
      const humMod = ac.createGain();
      humMod.gain.value = 0.7;
      const humLfo = ac.createOscillator();
      humLfo.type = 'sine';
      humLfo.frequency.value = 0.22;
      const humDepth = ac.createGain();
      humDepth.gain.value = 0.3;
      humLfo.connect(humDepth).connect(humMod.gain);
      humLfo.start();
      this.humMod = humMod;
      this.humLfo = humLfo;
      this.humHiG = ac.createGain();
      this.humHiG.gain.value = 0.3;
      this.humG = ac.createGain();
      this.humG.gain.value = 0;
      const humVoice = (freq, type, vol, hi) => {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        const g = ac.createGain();
        g.gain.value = vol;
        if (hi) o.connect(g).connect(this.humHiG);
        else o.connect(g).connect(humMod);
        o.start();
      };
      humVoice(55, 'sine', 1, false);
      humVoice(55.5, 'sine', 0.55, false);
      humVoice(82.4, 'sine', 0.42, true);
      humVoice(110, 'triangle', 0.14, true);
      this.humHiG.connect(humMod);
      humMod.connect(this.humG).connect(this.master);

      this.last = performance.now();
      this.birdAt = G.time + mr(2, 7);
      this.cricketAt = G.time;
      this.gullAt = G.time + mr(5, 12);
      this.frogAt = G.time + mr(1, 3);
    },
    setOn(v) {
      this.on = !!v;
      if (this.master) this.master.gain.value = this.on ? MASTER_GAIN : 0;
    },
    // a phone in a pocket must go quiet. The browser keeps an audio graph alive
    // when the tab is hidden, so it is shut down here and started again on return.
    suspend() {
      if (this.ac && this.ac.state === 'running') this.ac.suspend();
    },
    resume() {
      if (this.ac && this.on && this.ac.state === 'suspended') this.ac.resume();
    },
    tone(f0, f1, dur, vol, type) {
      const ac = this.ac;
      if (!ac || !this.on) return;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(40, f0), ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), ac.currentTime + dur);
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(vol, ac.currentTime + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g).connect(this.master);
      o.start();
      o.stop(ac.currentTime + dur + 0.03);
    },
    tick() {
      if (!this.ac || !this.on) { this.thunderAt = 0; return; }
      const now = performance.now();
      const dt = Math.min(0.2, (now - this.last) / 1000 || 0);
      this.last = now;
      if (dt <= 0) return;
      const t = this.ac.currentTime;
      const night = nightAmount(G.dayFrac);
      const wet = G.weather.kind === 'storm' || G.weather.kind === 'rain';
      const wind = 0.012 + G.weather.wind * 0.04 + (G.time < G.gustUntil ? 0.055 : 0);
      this.windG.gain.setTargetAtTime(wind, t, 0.5);

      const p = G.player;
      const shore = clamp(1 - Math.abs(Math.hypot((p.x - CX) / RX, (p.y - CY) / RY) - 0.9) * 6, 0, 1);
      this.seaG.gain.setTargetAtTime(0.008 + shore * 0.05 + (wet ? 0.012 : 0), t, 0.7);

      let near = false;
      for (const f of G.fires) {
        if (f.fuel > 0 && dist2(f.x, f.y, p.x, p.y) < 260 * 260) { near = true; break; }
      }
      const crackle = near ? 0.035 + Math.random() * 0.03 : 0;
      this.fireG.gain.setTargetAtTime(crackle, t, 0.18);

      // rain: a soft hiss on leaves and open ground, harder in a squall, and a
      // low drum on the planks when he is under a roof. A roof muffles the hiss
      // and a hut muffles it further. Always under the wind and the sea.
      const kind = G.weather.kind;
      const rainAmt = kind === 'storm' ? 1.75 : kind === 'rain' ? 1 : 0;
      const roof = rainAmt > 0 && roofOver(p.x, p.y);
      let inside = false;
      if (roof) {
        for (const s of G.structures) {
          if (s.type !== 'hut') continue;
          const meta = BUILDS[s.type];
          if (dist2(p.x, p.y, s.x, s.y) < meta.r * meta.r) { inside = true; break; }
        }
      }
      let openF = terrainAt(p.x, p.y) === 'sand' ? 2900 : 3200;
      const bio = biomeAt(p.x, p.y);
      if (bio === 'forest') openF = 2450;
      else if (bio === 'crags') openF = 4000;
      else if (bio === 'marsh') openF = 2400;
      this.rainG.gain.setTargetAtTime(rainAmt * (inside ? 0.0035 : roof ? 0.008 : 0.026), t, 0.8);
      this.rainF.frequency.setTargetAtTime(inside ? 1000 : roof ? 1500 : openF, t, 0.8);
      this.roofG.gain.setTargetAtTime(rainAmt * (roof ? (inside ? 0.021 : 0.026) : 0), t, 0.8);

      // the stone hums. It is faint at the foot of the hill and plain beside
      // the stone, and gone once he walks away. The slow swell quickens a
      // little as his count fills; when nothing is left to do the hum turns
      // soft, the way a friend hums. Always under the wind and the sea.
      const stone = G.nodes.find((n) => n.type === 'monolith');
      if (stone && !G.left) {
        const stoneD = Math.hypot(p.x - stone.x, p.y - stone.y);
        const nearStone = clamp(1 - (stoneD - 110) / 380, 0, 1);
        const frac = clamp(countLearned() / ENDING_AT, 0, 1);
        const atRest = countLearned() >= ENDING_AT && unfinishedBusiness().length === 0;
        this.humLfo.frequency.setTargetAtTime(atRest ? 0.14 : 0.22 + 0.42 * frac, t, 1.2);
        this.humHiG.gain.setTargetAtTime(atRest ? 0.1 : 0.3, t, 1.0);
        this.humG.gain.setTargetAtTime(0.026 * nearStone * nearStone * (atRest ? 0.82 : 1), t, 0.9);
      } else {
        this.humG.gain.setTargetAtTime(0, t, 0.5);
      }

      if (!wet && night < 0.32 && G.time > this.birdAt) {
        this.birdAt = G.time + mr(5, 12);
        this.tone(mr(1500, 2300), mr(2100, 3200), 0.1, 0.05, 'sine');
        if (Math.random() < 0.4) setTimeout(() => this.tone(mr(2200, 2800), mr(1700, 2200), 0.09, 0.035, 'sine'), 130);
      }
      if (!wet && night > 0.6 && G.time > this.cricketAt) {
        this.cricketAt = G.time + mr(0.4, 1.5);
        this.tone(mr(3800, 4300), mr(3400, 3800), 0.045, 0.018, 'triangle');
      }
      // gulls cry over the shore while the sky is clear; under a grey sky they
      // go quiet, and the quiet is the sign of the weather that follows
      if (!wildGrey() && night < 0.35 && G.time > this.gullAt) {
        let near = null;
        for (const c of G.wilds) {
          if (c.kind !== 'gull' || c.gone > 0 || c.hidden) continue;
          if (!inView(c.x, c.y, 160) || dist2(c.x, c.y, p.x, p.y) > 420 * 420) continue;
          near = c; break;
        }
        if (near) {
          this.gullAt = G.time + mr(9, 22);
          const f = mr(1250, 1650);
          this.tone(f, f * 0.72, 0.22, 0.03, 'triangle');
          if (Math.random() < 0.5) setTimeout(() => this.tone(f * 1.06, f * 0.76, 0.18, 0.022, 'triangle'), 220);
        }
      }
      // thunder, after the flash, rolling in from the sea. A due flash that
      // went over while he slept is not played late. Never saved.
      if (this.thunderAt) {
        if (G.time > this.thunderAt + 6) this.thunderAt = 0;
        else if (G.time >= this.thunderAt) {
          const dist = this.thunderDist;
          this.thunderAt = 0;
          this.thunder(dist);
        }
      }
      // frogs call after rain, from the pool, until the ground dries
      if (wildAfterRain() && G.time > this.frogAt) {
        let near = null;
        for (const c of G.wilds) {
          if (c.kind !== 'frog' || c.gone > 0 || c.hidden) continue;
          if (dist2(c.x, c.y, p.x, p.y) > 340 * 340) continue;
          near = c; break;
        }
        if (near) {
          this.frogAt = G.time + mr(1.6, 4.5);
          const base = mr(165, 215);
          this.tone(base, base * 1.18, 0.11, 0.028, 'triangle');
          setTimeout(() => this.tone(base * 1.05, base * 1.22, 0.12, 0.022, 'triangle'), 140);
          if (Math.random() < 0.45) setTimeout(() => this.tone(base * 0.96, base * 1.12, 0.13, 0.02, 'triangle'), 310);
        }
      }
    },
    // one step. The shape of it is the ground: a hiss on sand, a soft low thud
    // on grass, a short ring on stone, and a wet pull on mud.
    step(kind) {
      const ac = this.ac;
      if (!ac || !this.on || !this.noiseBuf) return;
      const t = ac.currentTime;
      // fast feet must not stack into a hiss of their own
      if (t - this.stepLast < 0.13) return;
      this.stepLast = t;
      let freq = 760, type = 'lowpass', dur = 0.06, vol = 0.04, q = 0.7;
      if (kind === 'sand') { freq = 1900; type = 'highpass'; dur = 0.08; vol = 0.03; }
      else if (kind === 'stone') { freq = 2400; type = 'bandpass'; q = 1.8; dur = 0.035; vol = 0.05; }
      else if (kind === 'mud') { freq = 380; type = 'lowpass'; dur = 0.12; vol = 0.05; }
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = type;
      f.Q.value = q;
      f.frequency.setValueAtTime(freq * 1.2, t);
      f.frequency.exponentialRampToValueAtTime(freq * 0.8, t + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * (0.85 + Math.random() * 0.3), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(this.master);
      src.start(t, Math.random() * 1.6);
      src.stop(t + dur + 0.03);
      this.spirit('walk');
    },
    // the sound of his own work: one short low sound for each kind of work, soft
    // enough to sit under the wind and the sea. The axe bites wood, the hammer
    // knocks a plank, flint gives a small hard tick, and water comes up the well.
    work(kind) {
      const ac = this.ac;
      if (!ac || !this.on || !this.noiseBuf) return;
      const t = ac.currentTime;
      // two kinds of work in one moment must not stack into one loud noise
      if (t - this.workLast < 0.09) return;
      this.workLast = t;
      const hit = (buf, type, freq, q, dur, vol, f1) => {
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = ac.createBiquadFilter();
        f.type = type;
        f.Q.value = q;
        f.frequency.setValueAtTime(freq, t);
        if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(this.master);
        src.start(t, Math.random() * 1.6);
        src.stop(t + dur + 0.03);
      };
      if (kind === 'axe') {
        // blade into wood: a low knock with a short grain of noise
        hit(this.noiseBuf, 'bandpass', 360, 1.1, 0.1, 0.075, 180);
        this.tone(150, 62, 0.1, 0.045, 'sine');
      } else if (kind === 'hammer') {
        // hammer on a plank: a smaller, harder wooden knock, then a second tap
        hit(this.noiseBuf, 'bandpass', 820, 2.0, 0.055, 0.06, 520);
        this.tone(230, 140, 0.06, 0.032, 'triangle');
        setTimeout(() => {
          if (!this.ac || !this.on) return;
          this.tone(215, 145, 0.055, 0.022, 'triangle');
        }, 85);
      } else if (kind === 'flint') {
        // flint struck: a small bright tick, gone at once
        hit(this.noiseBuf, 'highpass', 3400, 0.8, 0.03, 0.05);
        this.tone(2500, 1700, 0.035, 0.016, 'square');
      } else if (kind === 'well') {
        // water coming up: a soft slosh in the bucket
        hit(this.noiseBuf, 'lowpass', 760, 0.9, 0.24, 0.06, 420);
        this.tone(310, 420, 0.16, 0.014, 'sine');
      }
      this.spirit(kind);
    },
    // his spirit has a sound. Glad and working or walking, a quiet low hum
    // comes from him, a few notes that change with what he does. Low, there is
    // only a breath. It stays very soft, under the wind, the sea and the work
    // itself, and the sound button turns it off with the rest.
    spirit(kind) {
      const ac = this.ac;
      if (!ac || !this.on) return;
      const t = ac.currentTime;
      if (G.spirit < 40) {
        if (t - this.breathLast < 2.6) return;
        this.breathLast = t;
        this.spiritBreath(t);
        return;
      }
      if (G.spirit < 60) return;
      if (kind === 'walk') {
        if (t - this.walkHumAt < 2.0) return;
        this.walkHumAt = t;
        const phrases = [[123.47, 146.83], [110, 130.81], [146.83, 123.47]];
        const ph = phrases[Math.floor(Math.random() * phrases.length)];
        this.spiritNote(ph[0], 0.24, 0.014, t + 0.02);
        this.spiritNote(ph[1], 0.3, 0.012, t + 0.28);
        return;
      }
      if (t - this.spiritLast < 0.5) return;
      this.spiritLast = t;
      const motifs = {
        axe: [[110, 0.22, 0], [98, 0.28, 0.24]],
        hammer: [[146.83, 0.13, 0], [164.81, 0.16, 0.12]],
        flint: [[164.81, 0.12, 0], [196, 0.16, 0.1]],
        well: [[130.81, 0.22, 0], [146.83, 0.2, 0.2], [123.47, 0.28, 0.4]],
      };
      const m = motifs[kind] || [[123.47, 0.22, 0], [146.83, 0.28, 0.24]];
      for (const n of m) this.spiritNote(n[0], n[1], 0.014, t + 0.06 + n[2]);
    },
    spiritNote(freq, dur, vol, at) {
      const ac = this.ac;
      if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq * 0.985, at);
      o.frequency.linearRampToValueAtTime(freq, at + dur * 0.4);
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 460;
      f.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.3);
      g.gain.setValueAtTime(vol, at + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(f).connect(g).connect(this.master);
      o.start(at);
      o.stop(at + dur + 0.04);
    },
    spiritBreath(at) {
      const ac = this.ac;
      if (!ac || !this.noiseBuf) return;
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.7;
      f.frequency.setValueAtTime(560, at);
      f.frequency.linearRampToValueAtTime(330, at + 0.7);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.018, at + 0.26);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.8);
      src.connect(f).connect(g).connect(this.master);
      src.start(at, Math.random() * 1.6);
      src.stop(at + 0.84);
    },
    // a low rolling thunder from the sea, after a beat from the flash. A near
    // flash is louder and sooner, with a short crack under it; a far one is
    // softer, lower and rolls longer. It stays under the wind and the sea, and
    // the sound button turns it off with the rest. Nothing here is saved.
    thunder(dist) {
      const ac = this.ac;
      if (!ac || !this.on || !this.noiseBuf) return;
      const t = ac.currentTime;
      const d = clamp(dist, 0, 1);
      const vol = lerp(0.026, 0.058, d);
      const dur = lerp(4.8, 2.7, d);
      const cut = lerp(170, 520, d);
      const rolls = d > 0.55 ? 3 : 2;
      for (let i = 0; i < rolls; i++) {
        const at = t + i * lerp(0.62, 0.3, d) + (i ? Math.random() * 0.14 : 0);
        const len = dur * (i ? 0.82 : 1);
        const src = ac.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
        const f = ac.createBiquadFilter();
        f.type = 'lowpass';
        f.Q.value = 0.7;
        f.frequency.setValueAtTime(cut * (i ? 0.75 : 1), at);
        f.frequency.exponentialRampToValueAtTime(Math.max(70, cut * (i ? 0.36 : 0.5)), at + len);
        const g = ac.createGain();
        const peak = vol * (i ? Math.max(0.35, 0.62 - i * 0.14) : 1);
        const attack = i ? 0.22 : lerp(0.09, 0.05, d);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(peak, at + attack);
        // a slow rumble in the tail, so it rolls instead of stopping
        g.gain.exponentialRampToValueAtTime(peak * 0.68, at + len * 0.3);
        g.gain.exponentialRampToValueAtTime(peak * 0.78, at + len * 0.44);
        g.gain.exponentialRampToValueAtTime(peak * 0.36, at + len * 0.68);
        g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        src.connect(f).connect(g).connect(this.master);
        src.start(at, Math.random() * 1.6);
        src.stop(at + len + 0.06);
      }
      if (d > 0.68) this.tone(lerp(56, 78, d), 32, 1.0, vol * 0.48, 'sine');
    },
    chime() {
      if (!this.ac || !this.on) return;
      const notes = [523.25, 587.33, 659.25, 783.99];
      const a = notes[Math.floor(Math.random() * notes.length)];
      this.tone(a, a, 1.1, 0.06, 'sine');
      setTimeout(() => this.tone(a * 1.5, a * 1.5, 1.0, 0.038, 'sine'), 150);
    },
    // the door. The hum stops being a hum and opens out once into a warm held
    // tone that rises out of the same low note and fades slowly behind the end.
    humOpen() {
      const ac = this.ac;
      if (!ac) return;
      const t0 = ac.currentTime;
      if (this.humG) this.humG.gain.setTargetAtTime(0, t0, 0.3);
      if (!this.on) return;
      const t = t0 + 0.35;
      const hold = (freq, vol, delay) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq * 0.96, t + delay);
        o.frequency.linearRampToValueAtTime(freq, t + delay + 1.3);
        g.gain.setValueAtTime(0.0001, t + delay);
        g.gain.linearRampToValueAtTime(vol, t + delay + 1.1);
        g.gain.setValueAtTime(vol, t + delay + 2.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 5.4);
        o.connect(g).connect(this.master);
        o.start(t + delay);
        o.stop(t + delay + 5.6);
      };
      hold(110, 0.028, 0);
      hold(164.81, 0.024, 0.15);
      hold(220, 0.02, 0.3);
      hold(277.18, 0.014, 0.5);
      hold(329.63, 0.012, 0.7);
    },
  };

  function init() {
    G.shape = shapeForBoot();
    resize();
    buildWorld();
    resetRun();
    refreshJournal();
    refreshCraft();
    refreshPockets();
    loadRun();
    bindStart();
    requestAnimationFrame(loop);
  }

  let lastTs = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;
    dt = Math.min(dt, 0.05);
    update(dt);
    render();
  }

  init();
})();
