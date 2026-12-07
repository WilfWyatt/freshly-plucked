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

  // ---------------------------------------------------------------- world constants
  const CX = 1400, CY = 1000, RX = 1200, RY = 820;
  const WORLD_W = 2800, WORLD_H = 2000;
  const POND = { x: 990, y: 1320, rx: 190, ry: 130 };
  const MONO = { x: 2085, y: 585 };
  const DAY = 300;          // seconds in a full day
  const ENDING_AT = 12;     // understandings needed for the stone to open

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
  };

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
  };

  const RECIPES = [
    { id: 'sharp',   name: 'Knap a sharp stone', cost: { stone: 2 },               out: { sharp: 1 }, gate: 'stone' },
    { id: 'axe',     name: 'Haft an axe',        cost: { sharp: 1, stick: 2, fiber: 1 }, tool: 'axe', dur: 9,  gate: 'cord' },
    { id: 'spear',   name: 'Haft a spear',       cost: { sharp: 1, stick: 1, fiber: 1 }, tool: 'spear', dur: 7, gate: 'cord' },
    { id: 'fire',    name: 'Make a fire',        cost: { stick: 2, tinder: 1, flint: 1 }, place: 'fire', gate: 'tinder' },
    { id: 'shelter', name: 'Build a shelter',    cost: { log: 3, stick: 2, fiber: 2 }, place: 'shelter', gate: 'roof' },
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
    tools: { axe: 0, spear: 0 },
    learned: new Set(),
    nodes: [],
    fires: [],
    shelters: [],
    deco: [],
    patches: [],
    particles: [],
    player: { x: 0, y: 0, walk: 0, facing: 1, moving: false },
    cam: { x: 0, y: 0 },
    spawn: { x: 0, y: 0 },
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
    decided: false,
    thought: null,
    thoughtCd: 0,
    modeCache: '',
    ambCache: '',
    outline: null,
    outlineGrass: null,
    pondPath: null,
    ripples: [],
  };

  // ---------------------------------------------------------------- dom + canvas
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');
  const els = {
    vitals: $('vitals'),
    barHunger: $('barHunger'), barThirst: $('barThirst'), barSpirit: $('barSpirit'),
    pockets: $('pockets'), craftList: $('craftList'),
    toasts: $('toasts'), journal: $('journal'), journalList: $('journalList'), journalSub: $('journalSub'),
    journalBtn: $('journalBtn'), journalClose: $('journalClose'),
    dayLabel: $('dayLabel'), phaseLabel: $('phaseLabel'), sunIcon: $('sunIcon'),
    mindText: $('mindText'), ambition: $('ambition'), resetBtn: $('resetBtn'),
    start: $('start'), startBtn: $('startBtn'),
    ending: $('ending'), endingEyebrow: $('endingEyebrow'), endingTitle: $('endingTitle'),
    endingBody: $('endingBody'), endActions: $('endActions'),
    fade: $('fade'),
  };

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

  function terrainAt(x, y) {
    const dx = (x - CX) / RX, dy = (y - CY) / RY;
    const a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) / islandR(a);
    if (r > 1) return 'water';
    const px = (x - POND.x) / POND.rx, py = (y - POND.y) / POND.ry;
    const pa = Math.atan2(py, px);
    const pd = Math.hypot(px, py) / pondWobble(pa);
    if (pd < 1) return 'water';
    return r > 0.855 ? 'sand' : 'grass';
  }

  function inView(x, y, pad) {
    pad = pad || 0;
    return x > G.cam.x - VW / 2 - pad && x < G.cam.x + VW / 2 + pad &&
           y > G.cam.y - VH / 2 - pad && y < G.cam.y + VH / 2 + pad;
  }

  function buildOutline(scale, steps) {
    steps = steps || 200;
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU;
      const r = islandR(a) * scale;
      pts.push([CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r]);
    }
    return pts;
  }

  function buildPondPath() {
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU;
      const w = pondWobble(a);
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
      default:         return base;
    }
  }

  function sampleSpot(kind, spacing, gapPond) {
    for (let i = 0; i < 900; i++) {
      const a = wr(0, TAU);
      let rr;
      if (kind === 'sand') rr = wr(0.875, 0.985);
      else if (kind === 'water') rr = wr(1.015, 1.055);
      else rr = Math.sqrt(wrng()) * 0.8;
      const r = islandR(a) * rr;
      const x = CX + Math.cos(a) * RX * r;
      const y = CY + Math.sin(a) * RY * r;
      const t = terrainAt(x, y);
      if (kind === 'water') { if (t !== 'water') continue; }
      else if (t !== kind) continue;
      if (kind !== 'water') {
        if (gapPond && Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry) < gapPond) continue;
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

  function addScatter(type, count, kind, spacing, gapPond) {
    for (let i = 0; i < count; i++) {
      const s = sampleSpot(kind, spacing, gapPond);
      if (s) G.nodes.push(makeNode(type, s.x, s.y));
    }
  }

  function buildWorld() {
    G.nodes = [];
    G.fires = [];
    G.shelters = [];
    G.deco = [];
    G.patches = [];
    G.particles = [];

    G.outline = buildOutline(1.0);
    G.outlineGrass = buildOutline(0.855);
    G.pondPath = buildPondPath();
    G.ripples = [1.02, 1.065, 1.12, 1.19, 1.28].map((s) => buildOutline(s));

    G.nodes.push(makeNode('monolith', MONO.x, MONO.y));

    addScatter('tree', 46, 'grass', 132, 1.5);
    addScatter('rock', 20, 'grass', 122, 1.4);
    addScatter('bush', 16, 'grass', 112, 1.5);
    addScatter('tuft', 34, 'grass', 46, 1.2);
    addScatter('dry', 22, 'grass', 52, 1.35);
    addScatter('stick', 20, 'grass', 62, 1.2);
    addScatter('mushroom', 10, 'grass', 92, 1.5);
    addScatter('flint', 9, 'sand', 72, 0);
    addScatter('fish', 8, 'water', 150, 0);

    // drinking spots around the pool
    [0.5, 2.0, 3.7, 5.2].forEach((a) => {
      const x = POND.x + Math.cos(a) * POND.rx * 1.3;
      const y = POND.y + Math.sin(a) * POND.ry * 1.3;
      if (terrainAt(x, y) !== 'water') G.nodes.push(makeNode('pond', x, y));
    });

    // soft ground variation
    for (let i = 0; i < 30; i++) {
      const s = sampleSpot('grass', 0, 0);
      if (s) G.patches.push({ x: s.x, y: s.y, rx: wr(70, 190), ry: wr(50, 120), rot: wr(0, TAU), light: wrng() > 0.45 });
    }

    // small bits of scenery
    for (let i = 0; i < 560; i++) {
      const a = wr(0, TAU);
      const rr = Math.sqrt(wrng()) * 0.985;
      const r = islandR(a) * rr;
      const x = CX + Math.cos(a) * RX * r;
      const y = CY + Math.sin(a) * RY * r;
      if (inPond(x, y)) continue;
      const t = terrainAt(x, y);
      let type;
      if (t === 'water') {
        if (wrng() > 0.55) continue;
        type = 'wave';
      } else if (t === 'sand') {
        type = wrpick(['pebble', 'shell', 'shell', 'star', 'pebble']);
      } else {
        type = wrpick(['blade', 'blade', 'blade', 'flower', 'pebble', 'leaf']);
      }
      G.deco.push({ type, x, y, rot: wr(0, TAU), scale: wr(0.7, 1.35), tint: wrng() });
    }

    G.crab = { x: 0, y: 0, vx: 0, vy: 0, timer: 0, friend: false, walk: 0, facing: 1 };
    const cs = sampleSpot('sand', 20, 0);
    if (cs) { G.crab.x = cs.x; G.crab.y = cs.y; } else { G.crab.x = CX; G.crab.y = CY + RY * 0.9; }
  }

  function inPond(x, y) {
    const px = (x - POND.x) / POND.rx, py = (y - POND.y) / POND.ry;
    return Math.hypot(px, py) / pondWobble(Math.atan2(py, px)) < 1;
  }

  function findSpawn() {
    for (let r = 0.99; r > 0.5; r -= 0.01) {
      const y = CY + RY * r;
      const t = terrainAt(CX, y);
      if (t !== 'water') return { x: CX, y };
    }
    return { x: CX, y: CY };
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
    refreshPockets();
    refreshCraft();
  }

  function hasCost(cost) {
    return Object.keys(cost).every((k) => (G.inv[k] || 0) >= cost[k]);
  }

  function spend(cost) {
    for (const k in cost) G.inv[k] = Math.max(0, (G.inv[k] || 0) - cost[k]);
  }

  function useTool(tool) {
    if (!G.tools[tool]) return;
    G.tools[tool] -= 1;
    if (G.tools[tool] <= 0) {
      G.tools[tool] = 0;
      note('broke-' + tool, 'The ' + tool + ' gives out.', 'It was good while it lasted.', '', 4);
    }
    refreshPockets();
    refreshCraft();
  }

  // ---------------------------------------------------------------- knowledge
  function learn(id) {
    if (!id || G.learned.has(id)) return;
    const ins = INSIGHTS.find((i) => i.id === id);
    if (!ins) return;
    G.learned.add(id);
    toast('Understanding · ' + ins.title, ins.text, 'insight');
    burst(G.player.x, G.player.y - 22, '#f2dd9a', 16, 90);
    refreshJournal();
    refreshCraft();
    if (IDEAS[id]) G.idea = { text: IDEAS[id], t: 7 };
    think('oh!');
  }

  function toast(title, text, kind) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.innerHTML = '<b>' + esc(title) + '</b>' + (text ? '<span>' + esc(text) + '</span>' : '');
    els.toasts.appendChild(el);
    while (els.toasts.children.length > 3) els.toasts.removeChild(els.toasts.firstChild);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 550);
    }, 4600);
  }

  const noteTimes = {};
  function note(key, title, text, kind, cooldown) {
    const now = performance.now() / 1000;
    if (noteTimes[key] && now - noteTimes[key] < (cooldown || 5)) return;
    noteTimes[key] = now;
    toast(title, text, kind);
  }

  function countLearned() { return G.learned.size; }

  // ---------------------------------------------------------------- crafting
  function refreshCraft() {
    G.visibleRecipes = RECIPES.filter((r) => !r.gate || G.learned.has(r.gate));
    if (!G.visibleRecipes.length) {
      els.craftList.innerHTML = '<p class="empty">Nothing yet. He is still looking at things.</p>';
      return;
    }
    els.craftList.innerHTML = G.visibleRecipes.map((r) => {
      const affordable = hasCost(r.cost);
      const cost = Object.keys(r.cost).map((k) => {
        const have = G.inv[k] || 0;
        return r.cost[k] + ' ' + ITEMS[k].name + (have < r.cost[k] ? ' (' + have + ')' : '');
      }).join(' · ');
      return '<div class="recipe wish' + (affordable ? ' ready' : '') + '">' +
        '<span class="rtext"><span class="rname">' + esc(r.name) + '</span>' +
        '<span class="rcost' + (affordable ? '' : ' missing') + '">' + esc(cost) + '</span></span></div>';
    }).join('');
  }

  function craft(rec) {
    if (!rec || !G.started) return;
    if (G.overlay || G.sleepTimer || G.action) return;
    if (rec.gate && !G.learned.has(rec.gate)) return;
    if (!hasCost(rec.cost)) {
      note('missing', 'Not enough yet.', 'He needs to gather a little more.', '', 3);
      return;
    }
    const p = G.player;
    if (rec.place && terrainAt(p.x, p.y) === 'water') {
      note('wet', 'Not in the water.', 'Fire and water disagree.', '', 3);
      return;
    }
    startAction(1.05, rec.place === 'shelter' ? 'building' : 'making', () => {
      spend(rec.cost);
      if (rec.place === 'fire') {
        G.fires.push({ x: p.x, y: p.y + 2, fuel: 160, maxFuel: 240, seed: Math.random() * 10 });
        burst(p.x, p.y, '#f2a65a', 16, 100);
        learn('fire');
        toast('Fire.', 'He made fire. It is small, and it is his.');
      } else if (rec.place === 'shelter') {
        G.shelters.push({ x: p.x, y: p.y, seed: Math.random() * 10 });
        toast('A roof.', 'Three logs, some cord, and a great deal of optimism.');
      } else if (rec.tool) {
        G.tools[rec.tool] = (G.tools[rec.tool] || 0) + rec.dur;
        if (rec.id === 'axe') learn('haft');
        if (rec.id === 'spear') learn('haft');
        toast(rec.tool === 'axe' ? 'An axe.' : 'A spear.', rec.tool === 'axe' ? 'Stone, stick, and cord. Wood is in trouble.' : 'Stone on a stick. The shallows are in trouble.');
      } else if (rec.out) {
        for (const k in rec.out) addItem(k, rec.out[k]);
        if (rec.id === 'sharp') learn('knap');
      }
      refreshPockets();
      refreshCraft();
    });
  }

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
    startAction(dur, verb, () => {
      addItem(item, count);
      burst(n.x, n.y - 8, ITEMS[item].color, 8, 60);
      n.uses -= 1;
      if (n.uses <= 0) {
        n.dead = true;
        n.regrowAt = G.time + (n.regrow || 90);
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
          note('drink', 'Water.', 'Cold, clean, unmistakable. How did he ever not know this?', '', 8);
        });
        break;

      case 'tree':
        if (G.tools.axe > 0) {
          startAction(0.95, 'chopping', () => {
            useTool('axe');
            addItem('log', 2);
            burst(n.x, n.y - 22, '#c49a6c', 11, 80);
            n.uses -= 1;
            if (n.uses <= 0) { n.dead = true; n.regrowAt = G.time + n.regrow; }
          });
        } else {
          learn('hands');
          burst(n.x, n.y - 14, '#c49a6c', 5, 40);
          note('punch', 'The trunk does not care.', 'Bare hands and wood have never been friends.', '', 6);
        }
        break;

      case 'rock':
        harvestNode(n, 'stone', Math.random() < 0.35 ? 2 : 1, 0.8, 'prying', () => {
          learn('stone');
          note('rock', 'Stone.', 'It comes loose with a grunt. Some are sharper than others.', '', 9);
        });
        break;

      case 'bush':
        harvestNode(n, 'berry', 2, 0.55, 'picking', () => {
          learn('berries');
          note('berry', 'Berries.', 'Tart. He approves of them enormously.', '', 9);
        });
        break;

      case 'tuft':
        harvestNode(n, 'fiber', 2, 0.45, 'gathering', () => {
          learn('cord');
          note('cord', 'Cord.', 'Twisted grass holds a knot. That feels important.', '', 8);
        });
        break;

      case 'dry':
        harvestNode(n, 'tinder', 2, 0.45, 'gathering', () => {
          learn('tinder');
          note('tinder', 'Tinder.', 'Dry straw would catch a spark, if he had one.', '', 8);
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
          note('flint', 'Flint.', 'Dark, hard, and strangely warm from the sun.', '', 8);
        });
        break;

      case 'fish':
        if (G.tools.spear > 0) {
          startAction(1.0, 'spearing', () => {
            useTool('spear');
            if (Math.random() < 0.78) {
              addItem('fish', 1);
              learn('fish');
              burst(n.x, n.y, '#bfe6ea', 12, 70);
              note('fish', 'A fish.', 'It is furious about the whole arrangement.', '', 8);
              n.uses -= 1;
              if (n.uses <= 0) { n.dead = true; n.regrowAt = G.time + n.regrow; }
            } else {
              note('miss', 'A miss.', 'The shallows laugh, in their way.', '', 3);
            }
          });
        } else {
          note('fishless', 'Something moves under the surface.', 'A hand is not a spear. He will need to make one.', '', 7);
        }
        break;

      case 'monolith':
        learn('monolith');
        if (!G.decided && countLearned() >= ENDING_AT) {
          openEnding();
        } else {
          startAction(0.8, 'listening', () => {
            const left = Math.max(0, ENDING_AT - countLearned());
            const line = left > 0
              ? 'It is counting what he knows. ' + left + ' understandings still missing.'
              : 'It has stopped counting. It is only humming now, the way a friend hums.';
            toast('The stone hums.', line);
            burst(n.x, n.y - 50, '#d9c98f', 12, 60);
          });
        }
        break;
    }
  }

  function interactFire(f) {
    if (f.fuel <= 0) {
      note('ashes', 'Only ash.', 'He would have to light another fire.', '', 4);
      return;
    }
    if ((G.inv.fish || 0) > 0) {
      startAction(1.15, 'cooking', () => {
        takeItem('fish', 1);
        addItem('cooked', 1);
        learn('cook');
        burst(f.x, f.y - 12, '#f0b46a', 10, 60);
        note('cooked', 'Cooked.', 'The fire makes the fish into something gentler.', '', 8);
      });
    } else if ((G.inv.log || 0) > 0 || (G.inv.stick || 0) > 0) {
      startAction(0.5, 'feeding the fire', () => {
        if ((G.inv.log || 0) > 0) takeItem('log', 1); else takeItem('stick', 1);
        f.fuel = Math.min(f.maxFuel, f.fuel + 95);
        burst(f.x, f.y - 10, '#f2a65a', 8, 50);
      });
    } else {
      note('warm', 'He warms his hands.', 'No fish to cook, no wood to burn.', '', 6);
    }
  }

  function interactCrab() {
    const c = G.crab;
    if (!c.friend && (G.inv.berry || 0) > 0) {
      takeItem('berry', 1);
      c.friend = true;
      learn('kindness');
      burst(c.x, c.y - 4, '#f2dd9a', 10, 50);
      toast('It accepts.', 'The crab eats the berry and then, somehow, looks grateful.');
    } else if (c.friend) {
      note('crab-friend', 'It scuttles after him.', 'Small company is still company.', '', 9);
    } else {
      note('crab', 'It skitters sideways.', 'It has opinions about being approached.', '', 9);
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
    } else if (key === 'cooked') {
      G.hunger = clamp(G.hunger + it.food, 0, 100);
      G.spirit = clamp(G.spirit + 3, 0, 100);
      note('ate-cooked', 'Warm food.', 'He feels briefly, unreasonably happy.', '', 7);
    }
    if (G.hunger > 99) note('full', 'He is full.', 'A rare and excellent problem.', '', 15);
  }

  // ---------------------------------------------------------------- sleep / cold / death
  function sleep() {
    if (G.sleepTimer) return;
    const f = G.dayFrac;
    const isNight = f > 0.75 || f < 0.18;
    if (!isNight && G.spirit > 55) {
      note('notsleepy', 'Wide awake.', 'He will sleep when the sky does.', '', 5);
      return;
    }
    G.sleepTimer = true;
    els.fade.classList.add('on');
    setTimeout(() => {
      G.dayFrac = 0.24;
      G.day += 1;
      G.spirit = clamp(G.spirit + 58, 0, 100);
      G.hunger = clamp(G.hunger - 6, 0, 100);
      G.thirst = clamp(G.thirst - 8, 0, 100);
      G.sleepTimer = false;
      learn('sleep');
      toast('He wakes.', 'Day ' + G.day + '. The sky is doing its early, apologetic grey.');
      els.fade.classList.remove('on');
    }, 520);
  }

  function nearWarmth() {
    const p = G.player;
    for (const s of G.shelters) if (dist2(p.x, p.y, s.x, s.y) < 135 * 135) return true;
    for (const f of G.fires) if (f.fuel > 0 && dist2(p.x, p.y, f.x, f.y) < 210 * 210) return true;
    return false;
  }

  function collapse() {
    const p = G.player;
    G.spirit = 62;
    G.hunger = 54;
    G.thirst = 58;
    G.action = null;
    G.dayFrac = 0.26;
    G.day += 1;
    p.x = G.spawn.x;
    p.y = G.spawn.y;
    G.cam.x = p.x;
    G.cam.y = p.y;
    els.fade.classList.add('on');
    setTimeout(() => els.fade.classList.remove('on'), 620);
    toast('The aether catches him.', 'It sets him down again at the waterline. Nothing is lost but time.');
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
    if (G.dayFrac >= 1) { G.dayFrac -= 1; G.day += 1; }
  }

  // ---------------------------------------------------------------- updates
  function updatePlayer(dt) {
    const p = G.player;
    let dirX = 0, dirY = 0;

    if (G.plan) {
      const t = G.plan.target;
      const dx = t.x - p.x, dy = t.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > Math.max(8, (G.plan.arrive || 40) * 0.6)) {
        dirX = dx / dist;
        dirY = dy / dist;
        if (dirX < -0.12) p.facing = -1;
        else if (dirX > 0.12) p.facing = 1;
      }
    }

    const moving = dirX !== 0 || dirY !== 0;
    if (moving) {
      const spd = 104;
      const nx = p.x + dirX * spd * dt;
      if (terrainAt(nx, p.y) !== 'water') p.x = nx;
      const ny = p.y + dirY * spd * dt;
      if (terrainAt(p.x, ny) !== 'water') p.y = ny;
      p.walk += dt;
    }
    p.moving = moving;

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
  }

  // ---------------------------------------------------------------- the mind
  // Nobody steers him now. What follows is the whole of the steering: senses,
  // needs, an ambition, and the willingness to try something that may not work.

  const SOURCE = {
    berry: 'bush', stick: 'stick', log: 'tree', stone: 'rock',
    flint: 'flint', fiber: 'tuft', tinder: 'dry', fish: 'fish', mushroom: 'mushroom',
  };

  const WANTED = ['fire', 'shelter', 'axe', 'spear', 'sharp'];

  const CRAFTING_WORD = {
    sharp: 'knapping a stone',
    axe: 'hafting an axe',
    spear: 'hafting a spear',
    fire: 'trying to make fire',
    shelter: 'building a shelter',
  };

  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function think(text) {
    if (G.thoughtCd > 0) return;
    G.thoughtCd = 6.5;
    G.thought = { text, t: 3.4 };
  }

  function say(text) {
    G.intent = text;
  }

  function isNovel(n) {
    const info = NOVELTY[n.type];
    if (!info || !info.insight) return false;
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

  function nearestNodeOfType(type, maxD) {
    const p = G.player;
    let best = null, bd = (maxD || 900) * (maxD || 900);
    for (const n of G.nodes) {
      if (n.type !== type || n.dead) continue;
      const d = dist2(n.x, n.y, p.x, p.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function nearestLitFire() {
    const p = G.player;
    let best = null, bd = Infinity;
    for (const f of G.fires) {
      if (f.fuel <= 0) continue;
      const d = dist2(f.x, f.y, p.x, p.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  function nearestShelter() {
    const p = G.player;
    let best = null, bd = Infinity;
    for (const s of G.shelters) {
      const d = dist2(s.x, s.y, p.x, p.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  const wood = () => (G.inv.log || 0) + (G.inv.stick || 0);
  const anyFood = () => ['cooked', 'fish', 'berry'].find((k) => (G.inv[k] || 0) > 0) || null;

  // what he wants next, if it is still worth wanting
  function ambitionValid(r) {
    if (!r) return false;
    if (r.gate && !G.learned.has(r.gate)) return false;
    if (r.tool && (G.tools[r.tool] || 0) > 0) return false;
    if (r.id === 'sharp' && (G.inv.sharp || 0) > 0) return false;
    if (r.id === 'fire' && G.fires.some((f) => f.fuel > 0)) return false;
    if (r.id === 'shelter' && G.shelters.length > 0) return false;
    return true;
  }

  function nextAmbition() {
    for (const id of WANTED) {
      const r = RECIPES.find((x) => x.id === id);
      if (ambitionValid(r)) return r;
    }
    return null;
  }

  // plans that look several steps ahead: a shelter is logs, logs are an axe,
  // an axe is a sharp stone, sticks and cord
  function planStepsFor(rec, depth) {
    depth = depth || 0;
    if (!rec || depth > 4) return [];
    const out = [];
    for (const k in rec.cost) {
      const missing = rec.cost[k] - (G.inv[k] || 0);
      if (missing > 0) out.push(...stepsForItem(k, missing, depth));
    }
    out.push({ kind: 'craft', rec });
    return out;
  }

  function stepsForItem(item, need, depth) {
    if (depth > 4) return [];
    if (item === 'sharp') {
      if (!G.learned.has('stone')) return [];
      const sharpRec = RECIPES.find((x) => x.id === 'sharp');
      const first = (G.inv.stone || 0) >= 2 ? [] : [{ kind: 'gather', type: 'rock', item: 'stone', need: 2 }];
      return first.concat([{ kind: 'craft', rec: sharpRec }]);
    }
    if (item === 'log' && (G.tools.axe || 0) <= 0) {
      const axe = RECIPES.find((x) => x.id === 'axe');
      return planStepsFor(axe, depth + 1).concat([{ kind: 'gather', type: 'tree', item: 'log', need }]);
    }
    const type = SOURCE[item];
    if (!type) return [];
    return [{ kind: 'gather', type, item, need }];
  }

  function nextStepFor(rec) {
    for (const s of planStepsFor(rec)) {
      if (s.kind === 'gather') {
        if ((G.inv[s.item] || 0) < (s.need || 1)) return s;
      } else if (s.kind === 'craft') {
        if (s.rec.gate && !G.learned.has(s.rec.gate)) return null;
        return hasCost(s.rec.cost) ? s : null;
      }
    }
    return null;
  }

  function gatherNodeFor(step) {
    if (step.type === 'tree' && (G.tools.axe || 0) <= 0) return null;
    return nearestNodeOfType(step.type, 5000);
  }

  function goToNode(n) {
    G.plan = { kind: 'node', target: n, arrive: nodeArrive(n), t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToFire(f, kind) {
    G.plan = { kind: kind || 'fire', target: f, arrive: 56, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToShelter(s) {
    G.plan = { kind: 'shelter', target: s, arrive: 54, t: 0, bestD: Infinity, stuck: 0 };
  }

  function goToCrab() {
    G.plan = { kind: 'crab', target: G.crab, arrive: 56, t: 0, bestD: Infinity, stuck: 0 };
  }

  function pursue(rec) {
    const step = nextStepFor(rec);
    if (!step) return false;
    if (step.kind === 'craft') {
      const make = step.rec;
      G.ambition = rec;
      say(CRAFTING_WORD[make.id] || make.name.toLowerCase());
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
      if (!hasCost(r.cost)) continue;
      if (G.time < (G.tries[r.id] || 0)) continue;
      if (r.id === 'fire' && G.fires.some((f) => f.fuel > 0)) continue;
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
    toast('He tries something.', costWords(rec) + ', arranged in a way he has not tried before.');
    startAction(1.7, 'experimenting', () => {
      if (Math.random() < 0.62) {
        learn(rec.gate);
        if (hasCost(rec.cost)) craft(rec);
      } else {
        think('not yet.');
      }
    });
  }

  function nearestNovel() {
    const p = G.player;
    let best = null, bd = 950 * 950;
    for (const n of G.nodes) {
      if (n.dead || !isNovel(n)) continue;
      const d = dist2(n.x, n.y, p.x, p.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function reflect() {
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
    lines.push(pickOne([
      'it all fits together, somewhere.',
      'tomorrow he will need more wood.',
      'the island is not angry. it is only indifferent.',
      'he is getting better at being alive.',
    ]));
    think(pickOne(lines));
  }

  function explore() {
    const p = G.player;
    for (let i = 0; i < 26; i++) {
      const a = mr(0, TAU);
      const r = mr(420, 780);
      const x = p.x + Math.cos(a) * r;
      const y = p.y + Math.sin(a) * r;
      if (x < 90 || y < 90 || x > WORLD_W - 90 || y > WORLD_H - 90) continue;
      const t = terrainAt(x, y);
      if (t !== 'grass' && t !== 'sand') continue;
      say('seeing what is over there');
      G.plan = { kind: 'wander', target: { x, y }, arrive: 30, t: 0, bestD: Infinity, stuck: 0 };
      think(pickOne(['hm.', 'where now?', 'the sea is big.', 'further.']));
      return;
    }
    say('looking around');
    G.autoPause = 1.4;
  }

  function deliberate() {
    const p = G.player;
    const night = nightAmount(G.dayFrac) > 0.5;
    if (G.ambition && !ambitionValid(G.ambition)) G.ambition = null;

    // the body has the first word
    if (G.thirst < 46) {
      const pond = nearestNodeOfType('pond', 5000);
      if (pond) { say('his mouth is dry'); return goToNode(pond); }
    }

    const food = anyFood();
    const fire = nearestLitFire();

    if (G.hunger < 68 && (G.inv.fish || 0) > 0 && fire) {
      say('fish, and a fire');
      return goToFire(fire);
    }
    if (G.hunger < 58 && food) {
      say(G.hunger < 30 ? 'very hungry' : 'a little hungry');
      eat(food);
      G.autoPause = 1.6;
      return;
    }
    if (G.hunger < 46 && !food) {
      if ((G.tools.spear || 0) > 0) {
        const spot = nearestNodeOfType('fish', 5000);
        if (spot) { say('the shallows have fish in them'); return goToNode(spot); }
      }
      const bush = nearestNodeOfType('bush', 5000);
      if (bush) { say('looking for something to eat'); return goToNode(bush); }
    }

    // then the cold
    if (G.cold) {
      if (fire) {
        const warm = dist2(fire.x, fire.y, p.x, p.y) < 200 * 200;
        if (!warm) { say('cold — back to the fire'); return goToFire(fire); }
        if (fire.fuel < 85 && wood() > 0) { say('keeping the fire alive'); return goToFire(fire, 'feed'); }
        if (G.spirit < 92) { say('warm enough to sleep by the fire'); return sleep(); }
        say('warming his hands');
        G.autoPause = 2.4;
        return;
      }
      const shelter = nearestShelter();
      if (shelter) { say('somewhere out of the wind'); return goToShelter(shelter); }
      const fireRec = RECIPES.find((r) => r.id === 'fire');
      if (pursue(fireRec)) return;
      say('cold');
    }

    // and rest
    if (night) {
      const shelter = nearestShelter();
      if (shelter && (G.spirit < 72 || G.dayFrac > 0.87)) { say('sleepy'); return goToShelter(shelter); }
      if (G.spirit < 30 && !G.cold) { say('he can barely keep his eyes open'); sleep(); G.autoPause = 1.2; return; }
    }

    // the crab keeps watching him
    if (G.crab && !G.crab.friend && (G.inv.berry || 0) > 0 && !G.learned.has('kindness')) {
      if (dist2(G.crab.x, G.crab.y, p.x, p.y) < 1200 * 1200) {
        say('the crab keeps watching him');
        return goToCrab();
      }
    }

    // the stone, once he is worth counting
    const mono = G.nodes.find((n) => n.type === 'monolith');
    if (mono && !G.decided) {
      const close = dist2(mono.x, mono.y, p.x, p.y) < 1500 * 1500;
      const ready = countLearned() >= ENDING_AT && G.day >= 2;
      if (ready || (!G.learned.has('monolith') && countLearned() >= 5 && close)) {
        say('something on the hill is humming');
        return goToNode(mono);
      }
    }

    // an ambition: something he has decided he wants
    const amb = G.ambition || nextAmbition();
    if (amb && pursue(amb)) return;

    // something he can lay his hands on but has never put together
    const unknown = unknownRecipe();
    if (unknown) { tryRecipe(unknown); return; }

    // curiosity, mostly
    const strange = nearestNovel();
    if (strange) { say('wondering about ' + shortLabel(strange)); return goToNode(strange); }

    if (night && fire && dist2(fire.x, fire.y, p.x, p.y) < 230 * 230) return reflect();

    explore();
  }

  function feedFire(f) {
    if (wood() <= 0) return false;
    startAction(0.6, 'feeding the fire', () => {
      if ((G.inv.log || 0) > 0) takeItem('log', 1); else takeItem('stick', 1);
      f.fuel = Math.min(f.maxFuel, f.fuel + 95);
      burst(f.x, f.y - 10, '#f2a65a', 8, 50);
    });
    return true;
  }

  function finishPlan() {
    const kind = G.plan.kind;
    const target = G.plan.target;
    G.plan = null;
    G.autoPause = mr(0.5, 1.1);
    if (kind === 'node') interactNode(target);
    else if (kind === 'fire') interactFire(target);
    else if (kind === 'feed') feedFire(target);
    else if (kind === 'shelter') sleep();
    else if (kind === 'crab') interactCrab();
    else if (kind === 'wander') think(pickOne(['hm.', 'further.', 'here, maybe.']));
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

    const p = G.player;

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

  function updateNeeds(dt) {
    G.hunger = clamp(G.hunger - 0.20 * dt, 0, 100);
    G.thirst = clamp(G.thirst - 0.30 * dt, 0, 100);

    const night = nightAmount(G.dayFrac) > 0.55;
    G.cold = night && !nearWarmth();

    let drain = 0;
    if (G.cold) drain += 0.55;
    if (G.hunger <= 0) drain += 1.2;
    if (G.thirst <= 0) drain += 1.05;

    if (drain > 0) {
      G.spirit = clamp(G.spirit - drain * dt, 0, 100);
    } else if (G.hunger > 30 && G.thirst > 30) {
      G.spirit = clamp(G.spirit + 0.55 * dt, 0, 100);
    }

    if (G.cold) {
      if (!G.learned.has('roof') && G.spirit < 97) learn('roof');
      if (G.coldWarnedDay !== G.day) {
        G.coldWarnedDay = G.day;
        note('cold', 'The cold arrives.', 'It gets into his bones and starts asking questions.', '', 8);
      }
    }

    if (G.spirit <= 0) collapse();
  }

  function updateNodes() {
    for (const n of G.nodes) {
      if (n.dead && n.regrowAt && G.time >= n.regrowAt) {
        n.dead = false;
        n.uses = n.maxUses;
      }
    }
  }

  function updateFires(dt) {
    for (const f of G.fires) {
      if (f.fuel > 0) {
        f.fuel = Math.max(0, f.fuel - dt * 0.55);
        if (f.fuel === 0) note('firedout', 'The fire gutters out.', 'Only embers and a lesson about fuel.', '', 10);
        if (Math.random() < dt * 4) {
          G.particles.push({ x: f.x + mr(-8, 8), y: f.y - 16, vx: mr(-6, 6), vy: mr(-38, -20), life: mr(0.5, 1.1), max: 1.1, color: '#ffb765', size: mr(1, 2.2), grav: -12 });
        }
      } else if (Math.random() < dt * 0.7) {
        G.particles.push({ x: f.x + mr(-6, 6), y: f.y - 8, vx: mr(-4, 4), vy: mr(-22, -12), life: mr(0.8, 1.6), max: 1.6, color: '#9aa39c', size: mr(1.5, 3), grav: -6 });
      }
    }
  }

  function updateCrab(dt) {
    const c = G.crab;
    if (!c) return;
    const p = G.player;
    c.timer -= dt;

    if (c.friend) {
      const d2 = dist2(c.x, c.y, p.x, p.y);
      if (d2 > 110 * 110) {
        const dist = Math.sqrt(d2);
        c.vx = ((p.x - c.x) / dist) * 72;
        c.vy = ((p.y - c.y) / dist) * 72;
        c.facing = c.vx < 0 ? -1 : 1;
      } else {
        c.vx = lerp(c.vx, 0, 0.1);
        c.vy = lerp(c.vy, 0, 0.1);
      }
    } else if (c.timer <= 0) {
      c.timer = mr(1.2, 3.2);
      if (Math.random() < 0.65) {
        const a = mr(0, TAU);
        const s = mr(16, 34);
        c.vx = Math.cos(a) * s;
        c.vy = Math.sin(a) * s;
      } else {
        c.vx = 0; c.vy = 0;
      }
    }

    if (c.vx || c.vy) {
      c.facing = c.vx < 0 ? -1 : 1;
      c.walk += dt;
    }

    const nx = c.x + c.vx * dt;
    if (terrainAt(nx, c.y) !== 'water') c.x = nx; else c.vx *= -1;
    const ny = c.y + c.vy * dt;
    if (terrainAt(c.x, ny) !== 'water') c.y = ny; else c.vy *= -1;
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

  function updateCamera(dt) {
    const p = G.player;
    const k = 1 - Math.exp(-dt * 5.5);
    G.cam.x = lerp(G.cam.x, p.x + p.facing * 16, k);
    G.cam.y = lerp(G.cam.y, p.y - 18, k);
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

    els.dayLabel.textContent = 'Day ' + G.day;
    els.phaseLabel.textContent = phaseName(G.dayFrac);
    els.sunIcon.textContent = nightAmount(G.dayFrac) > 0.5 ? '☾' : '☀';

    const intent = G.intent || 'looking around';
    if (intent !== G.modeCache) {
      G.modeCache = intent;
      els.mindText.textContent = intent;
    }

    const amb = G.ambition ? 'aiming to ' + G.ambition.name.toLowerCase() : '';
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
      updateCrab(dt);
      updateCamera(dt);
      updateUI(dt);
      return;
    }

    advanceTime(dt);
    updatePlayer(dt);
    updateAction(dt);
    updateNeeds(dt);
    updateNodes();
    updateFires(dt);
    updateCrab(dt);
    updateParticles(dt);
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
  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const bg = ctx.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, '#3d838f');
    bg.addColorStop(1, '#2d6877');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    ctx.translate(VW / 2 - G.cam.x, VH / 2 - G.cam.y);
    drawWater();
    drawIsland();
    drawDeco();
    drawEntities();
    drawCuriosityCues();
    drawThought();
    drawParticles();
    drawFirelight();
    ctx.restore();

    drawLighting();
  }

  function drawWater() {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < G.ripples.length; i++) {
      const a = 0.10 * (1 - i * 0.14) * (0.65 + 0.35 * Math.sin(G.time * 0.5 + i * 1.4));
      ctx.strokeStyle = 'rgba(208, 241, 236, ' + Math.max(0, a) + ')';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([64, 118]);
      ctx.lineDashOffset = G.time * (7 + i * 4);
      pathFromPoints(ctx, G.ripples[i]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawIsland() {
    ctx.save();
    pathFromPoints(ctx, G.outline);
    ctx.fillStyle = '#e9d6aa';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 247, 238, 0.5)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    pathFromPoints(ctx, G.outlineGrass);
    ctx.fillStyle = '#8fab69';
    ctx.fill();
    ctx.strokeStyle = 'rgba(94, 124, 72, 0.32)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    for (const p of G.patches) {
      if (!inView(p.x, p.y, 240)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, TAU);
      ctx.fillStyle = p.light ? 'rgba(242, 236, 202, 0.16)' : 'rgba(68, 97, 58, 0.12)';
      ctx.fill();
      ctx.restore();
    }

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

  function drawPond() {
    ctx.save();
    pathFromPoints(ctx, G.pondPath);
    ctx.strokeStyle = '#dcc79b';
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.fillStyle = '#4c8e99';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y, POND.rx * 0.6, POND.ry * 0.58, 0, 0, TAU);
    ctx.fillStyle = '#43818d';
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
  }

  function drawDeco() {
    for (const d of G.deco) {
      if (!inView(d.x, d.y, 50)) continue;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      const s = d.scale;
      switch (d.type) {
        case 'blade':
          ctx.strokeStyle = d.tint > 0.66 ? '#a4bf7c' : d.tint > 0.33 ? '#8ba867' : '#7a9a5b';
          ctx.lineWidth = 1.6 * s;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2 * s, -6 * s, 2 * s, -12 * s); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(1 * s, 0); ctx.quadraticCurveTo(4 * s, -5 * s, -1 * s, -10 * s); ctx.stroke();
          break;
        case 'flower': {
          ctx.strokeStyle = '#7d9a5f'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9 * s); ctx.stroke();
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

  function drawEntities() {
    const items = [];
    for (const n of G.nodes) if (inView(n.x, n.y, 150)) items.push({ y: n.y, draw: () => drawNode(n) });
    for (const f of G.fires) if (inView(f.x, f.y, 160)) items.push({ y: f.y, draw: () => drawFire(f) });
    for (const s of G.shelters) if (inView(s.x, s.y, 160)) items.push({ y: s.y, draw: () => drawShelter(s) });
    if (G.crab && inView(G.crab.x, G.crab.y, 100)) items.push({ y: G.crab.y, draw: drawCrab });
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
    }
  }

  function drawTree(n) {
    const s = n.scale || 1;
    const sway = Math.sin(G.time * 1.1 + n.seed * 6) * 2.2;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = 'rgba(35, 60, 45, 0.16)';
    ctx.beginPath(); ctx.ellipse(0, 2, 26 * s, 9 * s, 0, 0, TAU); ctx.fill();

    if (n.dead) {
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
      [sway - 14 * s, -84 * s, 26 * s, 20 * s, '#5f8a52'],
      [sway + 15 * s, -80 * s, 25 * s, 19 * s, '#67925a'],
      [sway, -98 * s, 30 * s, 22 * s, '#78a468'],
      [sway - 2 * s, -78 * s, 30 * s, 20 * s, '#6f9a5e'],
    ];
    for (const b of blobs) {
      ctx.beginPath();
      ctx.ellipse(b[0], b[1], b[2], b[3], 0, 0, TAU);
      ctx.fillStyle = b[4];
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(214, 234, 170, 0.28)';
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

    ctx.fillStyle = '#5d8351';
    ctx.beginPath(); ctx.ellipse(-7, -10, 14, 11, -0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6c955c';
    ctx.beginPath(); ctx.ellipse(7, -12, 14, 11, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7ba768';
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
    const col = dry ? (n.seed > 500 ? '#c9b374' : '#bda76a') : (n.seed > 500 ? '#7f9f5f' : '#8fae6c');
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

    // dark doorway
    ctx.fillStyle = 'rgba(38, 52, 42, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -5, 18, 15, 0, Math.PI, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawCrab() {
    const c = G.crab;
    if (!c) return;
    const wob = Math.sin(c.walk * 18) * 1.4;
    ctx.save();
    ctx.translate(c.x, c.y);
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
    ctx.fillStyle = '#2c3a33';
    ctx.beginPath(); ctx.arc(-4, -14, 1.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -14, 1.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawPlayer() {
    const p = G.player;
    const moving = p.moving;
    const swing = moving ? Math.sin(p.walk * 9) : 0;
    const breathe = Math.sin(G.time * 2) * 0.8;
    const shiver = G.cold ? Math.sin(G.time * 26) * 0.7 : 0;

    ctx.save();
    ctx.translate(p.x + shiver, p.y);
    ctx.fillStyle = 'rgba(30, 55, 45, 0.22)';
    ctx.beginPath(); ctx.ellipse(0, 1, 16, 6, 0, 0, TAU); ctx.fill();

    const glow = ctx.createRadialGradient(0, -20, 4, 0, -20, 50);
    glow.addColorStop(0, 'rgba(240, 247, 220, 0.22)');
    glow.addColorStop(1, 'rgba(240, 247, 220, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -20, 50, 0, TAU); ctx.fill();

    ctx.translate(0, -breathe);

    // legs
    ctx.strokeStyle = '#39463f';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4.5, -7); ctx.lineTo(-5.5 + swing * 3, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4.5, -7); ctx.lineTo(5.5 - swing * 3, 0); ctx.stroke();

    // body
    ctx.beginPath();
    ctx.ellipse(0, -19, 12.5, 14.5, 0, 0, TAU);
    ctx.fillStyle = '#f7f2e4';
    ctx.fill();
    ctx.strokeStyle = '#3a4740';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-3.5, -16, 4.8, 6.5, 0.15, 0, TAU);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fill();

    // eyes
    const ex = p.facing * 2.1;
    ctx.fillStyle = '#2c3a33';
    const blink = (G.time % 5.2) < 0.11;
    if (blink) {
      ctx.strokeStyle = '#2c3a33';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ex - 6.2, -20.5); ctx.lineTo(ex - 3, -20.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex + 3, -20.5); ctx.lineTo(ex + 6.2, -20.5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(ex - 4.6, -20, 1.9, 2.3, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(ex + 4.6, -20, 1.9, 2.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath(); ctx.arc(ex - 5.2, -20.9, 0.7, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 4, -20.9, 0.7, 0, TAU); ctx.fill();
    }

    // mouth
    ctx.strokeStyle = 'rgba(58, 71, 64, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(ex, -15.3, 2.1, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    // arms
    ctx.strokeStyle = '#3a4740';
    ctx.lineWidth = 2.8;
    if (G.action && (G.action.verb === 'chopping' || G.action.verb === 'prying' || G.action.verb === 'spearing' || G.action.verb === 'gathering' || G.action.verb === 'picking')) {
      const dir = p.facing;
      const ang = -0.9 + Math.sin(G.time * 14) * 0.5;
      const hx = Math.cos(ang) * 15 * dir;
      const hy = -19 + Math.sin(ang) * 15;
      ctx.beginPath(); ctx.moveTo(dir * 9, -21); ctx.lineTo(hx, hy); ctx.stroke();
      if (G.action.verb === 'chopping' && G.tools.axe > 0) {
        ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dir * 11, hy - 9); ctx.stroke();
        ctx.fillStyle = '#98a2a4';
        ctx.beginPath(); ctx.arc(hx + dir * 11, hy - 9, 3.4, 0, TAU); ctx.fill();
      } else if (G.action.verb === 'spearing' && G.tools.spear > 0) {
        ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(hx - dir * 9, hy + 6); ctx.lineTo(hx + dir * 18, hy - 8); ctx.stroke();
        ctx.fillStyle = '#7c8a8e';
        ctx.beginPath(); ctx.arc(hx + dir * 18, hy - 8, 2.6, 0, TAU); ctx.fill();
      }
    } else {
      ctx.beginPath(); ctx.moveTo(-9, -21); ctx.lineTo(-13, -15 + swing * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, -21); ctx.lineTo(13, -15 - swing * 2); ctx.stroke();
    }

    // sprout of understanding
    const leaves = Math.min(5, 1 + Math.floor(countLearned() / 4));
    ctx.strokeStyle = '#5f8a52';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.quadraticCurveTo(1.5, -38, 2.5, -43);
    ctx.stroke();
    for (let i = 0; i < leaves; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const y = -34 - i * 2.4;
      ctx.fillStyle = i % 2 === 0 ? '#7fae63' : '#6b9a54';
      ctx.beginPath();
      ctx.ellipse(2.5 + side * 3.4, y, 3.4, 1.9, side * 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#a8c983';
    ctx.beginPath(); ctx.ellipse(2.7, -44, 2.2, 1.4, 0.4, 0, TAU); ctx.fill();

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

  function drawLighting() {
    const amt = nightAmount(G.dayFrac);
    if (amt <= 0.01) return;
    lctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    lctx.clearRect(0, 0, VW, VH);
    const dusk = G.dayFrac > 0.64 && G.dayFrac < 0.88;
    const col = dusk ? '34, 28, 58' : G.dayFrac > 0.14 && G.dayFrac < 0.34 ? '30, 34, 62' : '12, 22, 48';
    lctx.fillStyle = 'rgba(' + col + ',' + (0.68 * amt) + ')';
    lctx.fillRect(0, 0, VW, VH);

    lctx.globalCompositeOperation = 'destination-out';
    const px = G.player.x - G.cam.x + VW / 2;
    const py = G.player.y - G.cam.y + VH / 2;
    punchLight(lctx, px, py, 120, 0.5);
    for (const f of G.fires) {
      if (f.fuel <= 0) continue;
      const fl = 0.9 + Math.sin(G.time * 9 + f.seed) * 0.08;
      punchLight(lctx, f.x - G.cam.x + VW / 2, f.y - G.cam.y + VH / 2, 235 * fl, 0.95);
    }
    for (const s of G.shelters) {
      punchLight(lctx, s.x - G.cam.x + VW / 2, s.y - G.cam.y + VH / 2, 110, 0.35);
    }
    lctx.globalCompositeOperation = 'source-over';

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(lightCanvas, 0, 0, VW, VH);
  }

  // ---------------------------------------------------------------- journal + endings
  function refreshJournal() {
    if (!els.journalList) return;
    els.journalSub.textContent = countLearned() + ' of ' + INSIGHTS.length +
      ' understandings. The stone on the hill hums a little louder with each one.';
    els.journalList.innerHTML = INSIGHTS.map((ins, i) => {
      const known = G.learned.has(ins.id);
      return '<li class="' + (known ? 'known' : '') + '">' +
        '<span class="num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div><h3>' + (known ? esc(ins.title) : '· · ·') + '</h3>' +
        '<p>' + (known ? esc(ins.text) : 'Not yet. He has to find this one himself.') + '</p></div></li>';
    }).join('');
  }

  function toggleJournal(force) {
    if (!G.started) return;
    const open = typeof force === 'boolean' ? force : els.journal.classList.contains('hidden');
    if (open) refreshJournal();
    els.journal.classList.toggle('hidden', !open);
  }

  function openEnding() {
    G.overlay = 'offer';
    G.plan = null;
    els.endingEyebrow.textContent = 'the humming stone';
    els.endingTitle.innerHTML = 'It has been<br><em>counting</em>';
    const kept = [];
    if (G.fires.some((f) => f.fuel > 0)) kept.push('the fire he built with his own hands');
    if (G.shelters.length > 0) kept.push('the roof that leaks on one side');
    if (G.crab && G.crab.friend) kept.push('the crab that trusts him');
    const look = kept.length === 0 ? 'the small life he has made here'
      : kept.length === 1 ? kept[0]
      : kept.slice(0, -1).join(', ') + ' and ' + kept[kept.length - 1];
    els.endingBody.textContent = 'The stone is warm. The hum resolves, all at once, into something like a door — and he understands that he was not made for this island, and the island was not made for him. He could step through. He looks back at ' + look + ', and he decides to stay. The stone waits, politely, and goes on humming.';
    els.endActions.innerHTML = '<button id="stayBtn" class="primary" type="button">Keep watching him</button>';
    $('stayBtn').addEventListener('click', () => {
      G.overlay = null;
      G.decided = true;
      G.autoPause = 1.2;
      els.ending.classList.add('hidden');
      toast('He stays.', 'There is still fish to catch, and the roof leaks on one side.');
    });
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

  window.addEventListener('pagehide', saveRun);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveRun();
  });

  // ---------------------------------------------------------------- pocket ui
  const POCKET_ORDER = ['berry', 'mushroom', 'stick', 'log', 'stone', 'sharp', 'flint', 'fiber', 'tinder', 'fish', 'cooked'];

  function refreshPockets() {
    let html = '';
    for (const key of POCKET_ORDER) {
      const n = G.inv[key] || 0;
      if (!n) continue;
      const it = ITEMS[key];
      html += '<span class="chip" title="' + it.name + '">' +
        '<i class="ico" style="--c:' + it.color + '"></i>' + esc(it.name) + '<b>' + n + '</b></span>';
    }
    if (G.tools.axe > 0) html += '<span class="chip tool"><i class="ico"></i>axe<b>' + G.tools.axe + '</b></span>';
    if (G.tools.spear > 0) html += '<span class="chip tool"><i class="ico"></i>spear<b>' + G.tools.spear + '</b></span>';
    els.pockets.innerHTML = html || '<span class="empty">pockets: empty</span>';
  }

  // ---------------------------------------------------------------- keeping the run
  // The page can be reloaded from the outside: the preview panel does it, a phone
  // pull does it, a tab can be cornered into it. Losing the island every time was
  // the loudest bug in the room, so the run now keeps itself.
  const SAVE_KEY = 'freshly-plucked-v1';

  function saveRun() {
    if (!G.started) return;
    try {
      const nodes = G.nodes.map((n) => (n.dead ? Math.max(1, Math.round((n.regrowAt || G.time + 30) - G.time)) : 0));
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        at: Date.now(),
        day: G.day, dayFrac: G.dayFrac,
        hunger: G.hunger, thirst: G.thirst, spirit: G.spirit,
        inv: G.inv, tools: G.tools,
        learned: [...G.learned],
        decided: G.decided,
        px: Math.round(G.player.x), py: Math.round(G.player.y), facing: G.player.facing,
        nodes,
        fires: G.fires.map((f) => ({ x: f.x, y: f.y, fuel: Math.round(f.fuel), maxFuel: f.maxFuel, seed: f.seed })),
        shelters: G.shelters.map((s) => ({ x: s.x, y: s.y, seed: s.seed })),
        crabFriend: !!(G.crab && G.crab.friend),
      }));
    } catch (e) {}
  }

  function loadRun() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return false; }
    if (!data || data.v !== 1 || !data.learned) return false;
    if (Date.now() - (data.at || 0) > 1000 * 60 * 60 * 24) return false;

    G.started = true;
    G.startTime = G.time;
    G.day = data.day || 1;
    G.dayFrac = typeof data.dayFrac === 'number' ? data.dayFrac : 0.3;
    G.hunger = typeof data.hunger === 'number' ? data.hunger : 60;
    G.thirst = typeof data.thirst === 'number' ? data.thirst : 55;
    G.spirit = typeof data.spirit === 'number' ? data.spirit : 80;
    G.inv = data.inv || {};
    G.tools = Object.assign({ axe: 0, spear: 0 }, data.tools || {});
    G.learned = new Set(data.learned);
    G.decided = !!data.decided;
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
    G.fires = (data.fires || []).map((f) => ({ x: f.x, y: f.y, fuel: f.fuel, maxFuel: f.maxFuel || 240, seed: f.seed || 0 }));
    G.shelters = (data.shelters || []).map((s) => ({ x: s.x, y: s.y, seed: s.seed || 0 }));
    if (G.crab) G.crab.friend = !!data.crabFriend;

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
    toast('He is still here.', 'The island kept his fire, his pockets and everything he worked out.');
    return true;
  }

  function restartRun() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    G.started = false;
    G.day = 1;
    G.dayFrac = 0.30;
    G.hunger = 74;
    G.thirst = 66;
    G.spirit = 100;
    G.inv = {};
    G.tools = { axe: 0, spear: 0 };
    G.learned = new Set();
    G.decided = false;
    G.hinted = false;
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
    G.startTime = G.time;
    G.plan = null;
    G.autoPause = 1.4;
    say('looking around');
    els.start.classList.add('hidden');
    refreshJournal();
    refreshCraft();
    refreshPockets();
    saveRun();
    toast('He arrives.', 'The aether leaves him on the sand and goes quiet. Nobody is going to show him anything. He will have to find it all himself.');
  }

  function bindStart() {
    // nothing else yet
  }

  function init() {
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
