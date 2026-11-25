import { useEffect, useRef, useState } from 'react';
import {
  W, H, PIECES, pieceById, makePuzzle, tryPlace, rotate, mirror,
  loadSave, writeSave, rightSound, wrongSound, winSound, tone, speak,
} from './game.js';
import { Board, PieceBalls } from './Board.jsx';
import Kotten from './Kotten.jsx';

const HOWTO = 'Tryck på en bit, vrid eller vänd om du vill, och tryck på asken där biten ska ligga. Fyll alla hål!';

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
  const fails = useRef(0);
  const timers = useRef({});

  const later = (name, fn, ms) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(fn, ms);
  };
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const say = (text, kind = '') => {
    setMsg({ text, kind });
    later('msg', () => setMsg({ text: '', kind: '' }), 3000);
  };

  function startGame(level) {
    const p = makePuzzle(level);
    setPuzzle(p);
    setPlaced({});
    setShapes(Object.fromEntries(p.hidden.map(id => [id, pieceById[id].cells])));
    setSel(null); setHint(new Set()); setFlash(null);
    setHintsUsed(0); fails.current = 0; setMood('glad');
    setMsg({ text: 'De prickade bitarna sitter fast. Lägg resten själv!', kind: '' });
    setScreen('play');
  }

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
    later('hint', () => setHint(new Set()), 2600);
  }

  function onTap(x, y) {
    const i = y * W + x, c = cells[i];
    if (c) {
      if (c.locked) { say('Den biten sitter fast – bygg runt den!', ''); tone([[330, .1]], save.sound); return; }
      setPlaced(p => { const n = { ...p }; delete n[c.id]; return n; });
      setSel(c.id);
      tone([[440, .08]], save.sound);
      say('Biten är tillbaka i fickan.', '');
      return;
    }
    if (!sel) { say('Välj en bit först – tryck på den under asken.', ''); return; }
    const occupied = new Set(cells.map((v, j) => (v ? j : -1)).filter(j => j >= 0));
    const abs = tryPlace(shapes[sel], x, y, occupied);
    if (!abs) {
      fails.current++;
      wrongSound(save.sound);
      setFlash(i); later('flash', () => setFlash(null), 600);
      setMood('fel'); later('mood', () => setMood('glad'), 1200);
      say('Nästan! ✗ Prova att vrida ↻ eller vända ⇄ på biten.', 'bad');
      if (fails.current % 3 === 0) showHint(sel, true);
      return;
    }
    const next = { ...placed, [sel]: abs };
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
    } else {
      say(`Snyggt! ✓ ${puzzle.hidden.length - Object.keys(next).length} bitar kvar.`, 'good');
    }
  }

  const toggleSound = () => {
    const s = { ...save, sound: !save.sound };
    setSave(s); writeSave(s);
    if (s.sound) tone([[660, .1]], true);
  };
  const levelName = n => (n > 9 ? `Mästarpussel ${n - 9}` : `Pussel ${n}`);
  const starsWin = Math.max(1, 3 - hintsUsed);

  if (screen === 'start') return (
    <main className="game center">
      <Kotten mood="glad" size={130} />
      <h1>Kottens kulpussel</h1>
      <p className="intro">Lägg alla kulbitar i den vita asken. Klurigt – och kul!</p>
      <button className="big" onClick={() => startGame(save.level)}>▶ Spela {levelName(save.level)}</button>
      <div className="row">
        <span className="starcount">⭐ {save.stars}</span>
        <button className="chip" onClick={toggleSound} aria-label="Ljud på eller av">{save.sound ? '🔊 Ljud på' : '🔇 Ljud av'}</button>
      </div>
      <p className="howto">
        {HOWTO}
        <button className="chip" onClick={() => speak(HOWTO)} aria-label="Läs upp instruktionen">🗣️</button>
      </p>
    </main>
  );

  if (screen === 'win') return (
    <main className="game center">
      <Kotten mood="stjarna" size={150} />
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
        <button className="chip" onClick={() => setScreen('start')}>🏠 Hem</button>
      </div>
    </main>
  );

  return (
    <main className="game play">
      <header className="top">
        <Kotten mood={mood} size={48} />
        <div className="status">
          <strong>{levelName(puzzle.level)}</strong>
          <span>Kvar: {remaining.length} bitar</span>
        </div>
        <button className="chip" onClick={() => { showHint(sel || remaining[0]); say('Titta – där kan en bit ligga!', ''); }}>💡 Ledtråd</button>
        <button className="chip" onClick={toggleSound} aria-label="Ljud på eller av">{save.sound ? '🔊' : '🔇'}</button>
        <button className="chip" onClick={() => setScreen('start')} aria-label="Till startsidan">🏠</button>
      </header>
      <div className="area">
        <div className="boardwrap">
          <Board cells={cells} hint={hint} flash={flash} onTap={onTap} W={W} H={H} />
        </div>
        <div className="side">
          <div className="controls">
            <button className="chip" disabled={!sel} onClick={() => setShapes(s => ({ ...s, [sel]: rotate(s[sel]) }))}>↻ Vrid</button>
            <button className="chip" disabled={!sel} onClick={() => setShapes(s => ({ ...s, [sel]: mirror(s[sel]) }))}>⇄ Vänd</button>
            <button className="chip" onClick={() => speak('Välj en bit och tryck på asken där den ska ligga. Använd vrid och vänd om det behövs.')} aria-label="Läs upp hjälpen">🗣️</button>
          </div>
          <div className="traybox" role="listbox" aria-label="Bitar att lägga">
            {remaining.map(id => (
              <button key={id} role="option" aria-selected={sel === id}
                className={`piece ${sel === id ? 'sel' : ''}`}
                onClick={() => { setSel(id); tone([[520, .06]], save.sound); }}>
                <PieceBalls cells={shapes[id]} color={pieceById[id].color} />
              </button>
            ))}
            {remaining.length === 0 && <p className="intro">Alla bitar ligger i asken!</p>}
          </div>
        </div>
      </div>
      <p className={`msg ${msg.kind}`} aria-live="polite">{msg.text || ' '}</p>
    </main>
  );
}
