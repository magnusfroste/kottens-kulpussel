import { useEffect, useRef, useState } from 'react';
import {
  W, H, PIECES, pieceById, makePuzzle, tryPlace, rotate, mirror, FLIP_LEVEL,
  loadSave, writeSave, rightSound, wrongSound, winSound, tone, playLine, setVoice, stopVoice, track,
} from './game.js';
import { Board, PieceBalls } from './Board.jsx';
import Kotten from './Kotten.jsx';

const HOWTO = 'Dra bitarna till den vita asken med fingret. Tryck på en bit för att vrida den. Fyll alla hål!';
const FLIP_TIP = 'Håll fingret kvar på en bit för att vända den.';

export default function App() {
  const [save, setSave] = useState(loadSave);
  const [screen, setScreen] = useState('start');
  const [puzzle, setPuzzle] = useState(null);
  const [placed, setPlaced] = useState({});   // id -> absoluta rutor
  const [shapes, setShapes] = useState({});   // id -> vrid form i fickan
  const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState({ text: '', kind: '' });
  const [hint, setHint] = useState(new Set());
  const [flash, setFlash] = useState(null);
  const [mood, setMood] = useState('glad');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [drag, setDrag] = useState(null);     // {id, x, y, cell} – biten som följer fingret
  const [holding, setHolding] = useState(null);
  const [cur, setCur] = useState(null);       // tangentbordsmarkör på brädet
  const fails = useRef(0);
  const timers = useRef({});
  const dragRef = useRef(null);
  const boardRef = useRef(null);

  const later = (name, fn, ms) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(fn, ms);
  };
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  useEffect(() => setVoice(save.sound), [save.sound]);

  const say = (text, kind = '') => {
    setMsg({ text, kind });
    later('msg', () => setMsg({ text: '', kind: '' }), 3000);
  };

  function startGame(level) {
    const p = makePuzzle(level);
    setPuzzle(p);
    setPlaced({});
    setShapes(Object.fromEntries(p.hidden.map(id => [id, pieceById[id].cells])));
    setSel(null); setHint(new Set()); setFlash(null); setDrag(null); setHolding(null);
    setHintsUsed(0); fails.current = 0; setMood('glad');
    setMsg({
      text: level === FLIP_LEVEL
        ? 'Nu kan du vända bitar! Håll fingret kvar på en bit. ⇄'
        : 'De prickade bitarna sitter fast. Dra resten till asken!',
      kind: '',
    });
    setScreen('play');
    track('level', level);
    track('round_start');
    later('line', () => playLine(level === FLIP_LEVEL ? 'flip-ny' : 'start'), 350);
  }

  const allowFlip = !!puzzle?.allowFlip;
  const lockedIds = puzzle ? PIECES.filter(p => !puzzle.hidden.includes(p.id)).map(p => p.id) : [];
  const cells = Array(W * H).fill(null);
  if (puzzle) {
    for (const id of lockedIds)
      for (const [x, y] of puzzle.solution[id]) cells[y * W + x] = { id, color: pieceById[id].color, locked: true };
    for (const [id, abs] of Object.entries(placed))
      for (const [x, y] of abs) cells[y * W + x] = { id, color: pieceById[id].color, locked: false };
  }
  const remaining = puzzle ? puzzle.hidden.filter(id => !placed[id]) : [];

  function showHint(id, free = false) {
    if (!id || !puzzle) return;
    setHint(new Set(puzzle.solution[id].map(([x, y]) => y * W + x)));
    if (!free) setHintsUsed(h => h + 1);
    if (!free) track('hint');
    later('hint', () => setHint(new Set()), 2600);
  }

  // Skärmkoordinater -> brädruta (tar hänsyn för SVG:ns viewBox och letterboxing).
  function boardCellAt(cx, cy) {
    const svg = boardRef.current?.querySelector('svg');
    if (!svg) return { x: null, y: null, scale: 1 };
    const r = svg.getBoundingClientRect();
    const vw = W * 40 + 16, vh = H * 40 + 16;
    const scale = Math.min(r.width / vw, r.height / vh) || 1;
    const ox = r.left + (r.width - vw * scale) / 2 + 8 * scale;
    const oy = r.top + (r.height - vh * scale) / 2 + 8 * scale;
    const x = Math.floor((cx - ox) / (40 * scale)), y = Math.floor((cy - oy) / (40 * scale));
    return { x: x >= 0 && x < W ? x : null, y: y >= 0 && y < H ? y : null, scale };
  }

  function onTap(x, y, id = sel) {
    const i = y * W + x, c = cells[i];
    if (c) {
      if (c.locked) { say('Den biten sitter fast – bygg runt den!', ''); playLine('fast'); tone([[330, .1]], save.sound); return; }
      setPlaced(p => { const n = { ...p }; delete n[c.id]; return n; });
      setSel(c.id);
      tone([[440, .08]], save.sound);
      say('Biten är tillbaka i fickan.', '');
      playLine('tillbaka');
      return;
    }
    if (!id) { say('Dra en bit till asken – eller tryck på en bit och sen på asken.', ''); playLine('hjalp'); return; }
    const occupied = new Set(cells.map((v, j) => (v ? j : -1)).filter(j => j >= 0));
    const abs = tryPlace(shapes[id], x, y, occupied);
    if (!abs) {
      fails.current++;
      wrongSound(save.sound);
      setFlash(i); later('flash', () => setFlash(null), 600);
      setMood('fel'); later('mood', () => setMood('glad'), 1200);
      say('Nästan! ✗ Tryck på biten för att vrida ↻' + (allowFlip ? ', eller håll kvar för att vända ⇄.' : '.'), 'bad');
      playLine(allowFlip ? 'fel-vand' : 'fel');
      if (fails.current % 3 === 0) showHint(id, true);
      return;
    }
    const next = { ...placed, [id]: abs };
    setPlaced(next);
    setSel(null);
    rightSound(save.sound);
    setMood('hopp'); later('mood', () => setMood('glad'), 900);
    if (Object.keys(next).length === puzzle.hidden.length) {
      const stars = Math.max(1, 3 - hintsUsed);
      const s = { ...save, stars: save.stars + stars };
      setSave(s); writeSave(s);
      winSound(save.sound);
      later('win', () => setScreen('win'), 700);
      say('Alla kulor på plats! ✓', 'good');
      playLine('klart');
      track('round_done', 100);
    } else {
      say(`Snyggt! ✓ ${puzzle.hidden.length - Object.keys(next).length} bitar kvar.`, 'good');
      playLine('bra');
    }
  }

  // ---- dra med fingret: tryck = vrid, håll kvar = vänd, dra = lägg ----
  function onPieceDown(e, id) {
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, flipped: false };
    setSel(id);
    setHolding(id);
    later('hold', () => {
      const d = dragRef.current;
      if (!d || d.id !== id || d.moved) return;
      d.flipped = true;
      setHolding(null);
      if (allowFlip) {
        setShapes(s => ({ ...s, [id]: mirror(s[id]) }));
        tone([[500, .08], [400, .08]], save.sound);
        say('Vänd! ⇄', 'good');
        playLine('van');
      } else {
        tone([[330, .1]], save.sound);
        say(`Vänd ⇄ låses upp på pussel ${FLIP_LEVEL}. Just nu: vrid genom att tryck!`, '');
        playLine('van-las');
      }
    }, 450);
  }
  function onPieceMove(e) {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 10) {
      d.moved = true;
      clearTimeout(timers.current.hold);
      setHolding(null);
    }
    if (d.moved) {
      const { scale } = boardCellAt(e.clientX, e.clientY);
      setDrag({ id: d.id, x: e.clientX, y: e.clientY, cell: 40 * scale });
    }
  }
  function endDrag(e, cancelled) {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    clearTimeout(timers.current.hold);
    dragRef.current = null;
    setHolding(null); setDrag(null);
    if (cancelled || d.flipped) return;
    if (d.moved) {
      const { x, y } = boardCellAt(e.clientX, e.clientY);
      if (x == null || y == null) { say('Släpp biten på den vita asken!', ''); playLine('vart'); return; }
      onTap(x, y, d.id);
    } else {
      setShapes(s => ({ ...s, [d.id]: rotate(s[d.id]) }));
      tone([[520, .06]], save.sound);
    }
  }

  const toggleSound = () => {
    const s = { ...save, sound: !save.sound };
    setSave(s); writeSave(s);
    if (s.sound) tone([[660, .1]], true); else track('sound_off');
  };
  const levelName = n => (n > 9 ? `Mästarpussel ${n - 9}` : `Pussel ${n}`);
  const starsWin = Math.max(1, 3 - hintsUsed);
  const helpText = HOWTO + (save.level >= FLIP_LEVEL ? ' ' + FLIP_TIP : '');

  if (screen === 'start') return (
    <main className="game center">
      <h1>Kottens kulpussel</h1>
      <p className="intro">Lägg alla kulbitar i den vita asken. Klurigt – och kul!</p>
      <button className="big" onClick={() => startGame(save.level)}>▶ Spela {levelName(save.level)}</button>
      <div className="row">
        <span className="starcount">⭐ {save.stars}</span>
        <button className="chip" onClick={toggleSound} aria-label="Ljud på eller av">{save.sound ? '🔊 Ljud på' : '🔇 Ljud av'}</button>
      </div>
      <p className="howto">
        {helpText}
        <button className="chip" onClick={() => playLine(save.level >= FLIP_LEVEL ? 'hjalp' : 'hur')} aria-label="Läs upp instruktionen">🗣️</button>
      </p>
      <p className="rostkredit"><a href="larare.html#rosten">Röst: OmniVoice · CC BY-NC</a> · <a href="https://www.skolappar.org/app/kottens-kulpussel">Skolappar</a></p>
    </main>
  );

  if (screen === 'win') return (
    <main className="game center">
      <Kotten size={72} />
      <h1>Du klarade pusslet!</h1>
      <div className="winstars" aria-label={`${starsWin} stjärnor`}>
        {[1, 2, 3].map(n => <span key={n} className={n <= starsWin ? 'on' : ''}>★</span>)}
      </div>
      <p className="intro">Kotten är stolt över dig!</p>
      <button className="big" onClick={() => { const s = { ...save, level: save.level + 1 }; setSave(s); writeSave(s); startGame(s.level); }}>
        Nästa pussel →
      </button>
      <div className="row">
        <button className="chip" onClick={() => startGame(save.level)}>↻ Ett nytt likadant</button>
        <button className="chip" onClick={() => { stopVoice(); setScreen('start'); }}>🏠 Hem</button>
      </div>
    </main>
  );

  const ghost = drag && (() => {
    const cs = shapes[drag.id];
    const w = (Math.max(...cs.map(c => c[0])) + 1) * drag.cell;
    const h = (Math.max(...cs.map(c => c[1])) + 1) * drag.cell;
    return (
      <div className="ghost" style={{ left: drag.x - w / 2, top: drag.y - h / 2 - drag.cell * .6, width: w, height: h }}>
        <PieceBalls cells={cs} color={pieceById[drag.id].color} u={drag.cell} />
      </div>
    );
  })();

  return (
    <main className="game play">
      <header className="top">
        <div className="status">
          <strong>{levelName(puzzle.level)}</strong>
          <span>Kvar: {remaining.length} bitar</span>
        </div>
        <button className="chip" onClick={() => { const id = sel || remaining[0]; setSel(id); showHint(id); say('Titta – där kan biten ligga!', ''); playLine('hint'); }}>💡 Ledtråd</button>
        <button className="chip" onClick={toggleSound} aria-label="Ljud på eller av">{save.sound ? '🔊' : '🔇'}</button>
        <button className="chip" onClick={() => { stopVoice(); setScreen('start'); }} aria-label="Till startsidan">🏠</button>
      </header>
      <div className="area">
        <div className="boardwrap" ref={boardRef}>
          <Board cells={cells} hint={hint} flash={flash} onTap={onTap} W={W} H={H}
            cur={cur}
            onCursor={(dx, dy) => setCur(c => {
              const p = c || { x: 0, y: 0 };
              return { x: Math.min(W - 1, Math.max(0, p.x + dx)), y: Math.min(H - 1, Math.max(0, p.y + dy)) };
            })}
            onPlace={() => { const p = cur || { x: 0, y: 0 }; setCur(p); onTap(p.x, p.y); }} />
        </div>
        <div className="side">
          <div className="controls">
            <span className="tip">👆 Tryck = vrid ↻{allowFlip ? ' · Håll kvar = vänd ⇄' : ''}</span>
            <button className="chip" onClick={() => playLine(allowFlip ? 'hjalp' : 'hur')} aria-label="Läs upp hjälpen">🗣️</button>
          </div>
          <div className="traybox" role="group" aria-label="Bitar att lägga">
            {remaining.map(id => (
              <button key={id} aria-pressed={sel === id}
                aria-label={`Bit ${id}: dra till asken, tryck för att vrida${allowFlip ? ', håll kvar för att vända' : ''}`}
                className={`piece ${sel === id ? 'sel' : ''} ${drag?.id === id ? 'dragging' : ''} ${holding === id ? 'holding' : ''}`}
                onPointerDown={e => onPieceDown(e, id)}
                onPointerMove={onPieceMove}
                onPointerUp={e => endDrag(e, false)}
                onPointerCancel={e => endDrag(e, true)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSel(id);
                    setShapes(s => ({ ...s, [id]: rotate(s[id]) }));
                    tone([[520, .06]], save.sound);
                  } else if ((e.key === 'f' || e.key === 'F') && allowFlip) {
                    e.preventDefault();
                    setSel(id);
                    setShapes(s => ({ ...s, [id]: mirror(s[id]) }));
                    tone([[500, .08], [400, .08]], save.sound);
                  }
                }}
                onContextMenu={e => e.preventDefault()}>
                <PieceBalls cells={shapes[id]} color={pieceById[id].color} />
              </button>
            ))}
            {remaining.length === 0 && <p className="intro">Alla bitar ligger i asken!</p>}
          </div>
        </div>
      </div>
      <p className={`msg ${msg.kind}`} aria-live="polite">{msg.text || ' '}</p>
      {ghost}
    </main>
  );
}
