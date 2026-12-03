// Kottens kulpussel – spelmotor utan React (går att testa i node).
export const W = 10, H = 5;

// 12 bitar av sammansatta kulor, 50 bollar totalt (10×5-bräde).
export const PIECES = [
  { id: 'stav',   color: '#e5484d', cells: [[0,0],[1,0],[2,0],[3,0]] },          // stången
  { id: 'L',      color: '#f76b15', cells: [[0,0],[0,1],[0,2],[1,2]] },          // L:et
  { id: 'trappa', color: '#ffc53d', cells: [[1,0],[2,0],[0,1],[1,1]] },          // trappan
  { id: 'T',      color: '#30a46c', cells: [[0,0],[1,0],[2,0],[1,1]] },
  { id: 'ruta',   color: '#12a594', cells: [[0,0],[1,0],[0,1],[1,1]] },
  { id: 'Z',      color: '#0091ff', cells: [[0,0],[1,0],[1,1],[2,1]] },
  { id: 'liten',  color: '#6e56cf', cells: [[0,0],[1,0],[2,0]] },
  { id: 'krok',   color: '#ab4aba', cells: [[0,0],[0,1],[1,1]] },
  { id: 'steg',   color: '#e93d82', cells: [[0,0],[0,1],[1,1],[1,2],[2,2]] },    // stora trappan
  { id: 'knatte', color: '#8d6708', cells: [[0,0],[1,0],[0,1],[1,1],[0,2]] },
  { id: 'U',      color: '#3e9b4f', cells: [[0,0],[2,0],[0,1],[1,1],[2,1]] },
  { id: 'pil',    color: '#889096', cells: [[1,0],[0,1],[1,1],[1,2],[1,3]] },
];
export const pieceById = Object.fromEntries(PIECES.map(p => [p.id, p]));

const key = cs => cs.map(c => c.join(',')).sort().join(';');
const norm = cs => {
  const mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1]));
  return cs.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const rot = cs => cs.map(([x, y]) => [-y, x]);
const flip = cs => cs.map(([x, y]) => [-x, y]);

// Alla unika vridningar och speglingar per bit, läskordning först.
export const ORIENTS = {};
for (const p of PIECES) {
  const seen = new Set(), list = [];
  let cur = p.cells;
  for (let f = 0; f < 2; f++) {
    for (let r = 0; r < 4; r++) {
      const n = norm(cur), k = key(n);
      if (!seen.has(k)) { seen.add(k); list.push(n); }
      cur = rot(cur);
    }
    cur = flip(p.cells);
  }
  ORIENTS[p.id] = list;
}
export const rotate = cs => norm(rot(cs));
export const mirror = cs => norm(flip(cs));

// Bara vridningar (ingen spegling) – används på de första nivåerna.
export const ROT_ONLY = {};
for (const p of PIECES) {
  const seen = new Set(), list = [];
  let cur = p.cells;
  for (let r = 0; r < 4; r++) {
    const n = norm(cur), k = key(n);
    if (!seen.has(k)) { seen.add(k); list.push(n); }
    cur = rot(cur);
  }
  ROT_ONLY[p.id] = list;
}
export const FLIP_LEVEL = 4; // vänd ⇄ låses upp här
export const rotReachable = (id, absCells) => {
  const k = key(norm(absCells));
  return ROT_ONLY[id].some(o => key(o) === k);
};

function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Slumpmässig men garanterat lösbar full täckning av brädet (backtracking).
export function solve(rnd = Math.random, cap = 25000) {
  const grid = new Array(W * H).fill(null);
  let nodes = 0;
  function rec(used) {
    if (++nodes > cap) return false;
    const first = grid.indexOf(null);
    if (first === -1) return true;
    const fx = first % W, fy = Math.floor(first / W);
    for (const p of shuffle([...PIECES], rnd)) {
      if (used.has(p.id)) continue;
      for (const o of shuffle([...ORIENTS[p.id]], rnd)) {
        const [ax, ay] = o[0]; // bitens första ruta måste hamna på första tomma
        const abs = o.map(([x, y]) => [fx + x - ax, fy + y - ay]);
        if (abs.some(([x, y]) => x < 0 || x >= W || y < 0 || y >= H || grid[y * W + x] !== null)) continue;
        for (const [x, y] of abs) grid[y * W + x] = p.id;
        used.add(p.id);
        if (rec(used)) return true;
        used.delete(p.id);
        for (const [x, y] of abs) grid[y * W + x] = null;
      }
    }
    return false;
  }
  return rec(new Set()) ? grid : null;
}

// Nivå: antal bitar barnet lägger själv växer 4 → 12, sedan alltid 12.
export const hiddenCount = level => Math.min(3 + level, PIECES.length);

export function makePuzzle(level, rnd = Math.random) {
  const allowFlip = level >= FLIP_LEVEL;
  for (let tries = 0; tries < 60; tries++) {
    const grid = solve(rnd);
    if (!grid) continue;
    const solution = {}; // id -> absoluta rutor
    grid.forEach((id, i) => (solution[id] ||= []).push([i % W, Math.floor(i / W)]));
    // utan vänd: bara bitar vars lösningsläge nås med enbart vridning får bli gömda
    const pool = PIECES.filter(p => allowFlip || rotReachable(p.id, solution[p.id])).map(p => p.id);
    if (pool.length < hiddenCount(level)) continue;
    const hidden = new Set(shuffle(pool, rnd).slice(0, hiddenCount(level)));
    return { solution, hidden: [...hidden], level, allowFlip };
  }
  throw new Error('Kunde inte skapa pussel');
}

// Kan biten ligga med någon av sina kulor på rutan (rx,ry)?
export function tryPlace(cells, rx, ry, occupied) {
  for (const [ax, ay] of cells) {
    const abs = cells.map(([x, y]) => [rx + x - ax, ry + y - ay]);
    if (abs.every(([x, y]) => x >= 0 && x < W && y >= 0 && y < H && !occupied.has(y * W + x))) return abs;
  }
  return null;
}

// ---- sparande, ljud och uppläsning ----
const KEY = 'kottens-kulpussel';
export function loadSave() {
  try { return { level: 1, stars: 0, sound: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { level: 1, stars: 0, sound: true }; }
}
export function writeSave(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

let ctx;
export function tone(notes, on = true) {
  if (!on || typeof window === 'undefined') return;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  let at = ctx.currentTime;
  for (const [hz, s] of notes) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.15, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + s);
    o.connect(g).connect(ctx.destination);
    o.start(at); o.stop(at + s); at += s * 0.8;
  }
}
export const rightSound = on => tone([[660, .12], [880, .2]], on);
export const wrongSound = on => tone([[220, .25]], on);
export const winSound = on => tone([[523, .12], [659, .12], [784, .12], [1047, .35]], on);

// Anonym räkning av hur appen används (kotten.js på skolappar.org).
export function track(name, value) {
  try { window.skolappar?.event(name, value); } catch {}
}

// Inspelade svenska repliker (public/ljud/<id>.mp3). Ingen talsyntes – inte ens som reserv:
// saknas filen blir repliken helt enkelt inte uppläst, texten står på skärmen.
// Kö: en replik klipps aldrig av. Kommer en ny medan en hörs väntar den på sin tur; högst 2
// väntar (den äldsta släpps) och samma replik ställs inte i kö två gånger i rad. stopVoice()
// (hem, ljud av) stoppar och tömmer kön.
let currentAudio = null;
let currentId = null;
let startedAt = 0;
let queue = [];
let voiceOn = true;
export function stopVoice() {
  queue = [];
  if (currentAudio) { try { currentAudio.pause(); } catch {} }
  currentAudio = null; currentId = null;
}
export function setVoice(on) {
  voiceOn = on;
  if (!on) stopVoice();
}
function idle() {
  const a = currentAudio;
  return !a || a.ended || (a.paused && Date.now() - startedAt > 1000);
}
function startLine(id) {
  const base = (import.meta.env && import.meta.env.BASE_URL) || './';
  try {
    const a = new Audio(`${base}ljud/${id}.mp3`);
    currentAudio = a; currentId = id; startedAt = Date.now();
    const next = () => {
      if (currentAudio !== a) return;
      currentAudio = null; currentId = null;
      const n = queue.shift();
      if (n) startLine(n);
    };
    a.addEventListener('ended', next);
    a.addEventListener('error', next);
    a.play().catch(() => setTimeout(next, 0));
  } catch { /* ingen uppläsning: texten finns kvar */ }
}
export function playLine(id) {
  if (typeof window === 'undefined' || !voiceOn || !id) return;
  if (idle()) { queue = []; startLine(id); return; }
  const last = queue.length ? queue[queue.length - 1] : currentId;
  if (last === id) return;
  queue.push(id);
  if (queue.length > 2) queue.shift();
}
