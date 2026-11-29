// Brädet (vit ask med hål) och små bitbilder av sammansatta kulor.
const U = 40;

function Ball({ x, y, r, color, locked }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} stroke="rgba(0,0,0,.28)" strokeWidth="1.5" />
      <circle cx={x - r * .3} cy={y - r * .35} r={r * .28} fill="#fff" opacity=".55" />
      {locked && <circle cx={x} cy={y} r={r * .45} fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="2" strokeDasharray="3 3" />}
    </g>
  );
}

function Links({ cells, idOf, colorOf, u, r }) {
  const lines = [];
  for (const [x, y] of cells) {
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const nx = x + dx, ny = y + dy;
      if (cells.some(([a, b]) => a === nx && b === ny) && idOf(x, y) === idOf(nx, ny)) {
        lines.push(
          <line key={`${x},${y},${dx}`} x1={(x + .5) * u} y1={(y + .5) * u}
            x2={(nx + .5) * u} y2={(ny + .5) * u}
            stroke={colorOf(x, y)} strokeWidth={r * .8} strokeLinecap="round" opacity=".9" />
        );
      }
    }
  }
  return lines;
}

export function Board({ cells, hint, flash, onTap, W, H, cur, onCursor, onPlace }) {
  const filled = cells.map((c, i) => (c ? [i % W, Math.floor(i / W)] : null)).filter(Boolean);
  const idOf = (x, y) => cells[y * W + x]?.id;
  const colorOf = (x, y) => cells[y * W + x]?.color;
  const keys = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  };
  return (
    <svg className="board" viewBox={`-8 -8 ${W * U + 16} ${H * U + 16}`} role="application"
      aria-label={`Pusselbrädet. Piltangenter flyttar markören, Enter lägger den valda biten på ${cur ? `rad ${cur.y + 1}, kolumn ${cur.x + 1}` : 'markören'}.`}
      tabIndex={0}
      onKeyDown={e => {
        if (keys[e.key]) { e.preventDefault(); onCursor(keys[e.key][0], keys[e.key][1]); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlace(); }
      }}>
      <rect x="-8" y="-8" width={W * U + 16} height={H * U + 16} rx="22" className="tray" />
      {Array.from({ length: W * H }, (_, i) => {
        const x = (i % W + .5) * U, y = (Math.floor(i / W) + .5) * U;
        return <circle key={i} cx={x} cy={y} r="15" className="hole" />;
      })}
      <Links cells={filled} idOf={idOf} colorOf={colorOf} u={U} r={16} />
      {filled.map(([x, y]) => {
        const c = cells[y * W + x];
        return <Ball key={`${x},${y}`} x={(x + .5) * U} y={(y + .5) * U} r={16.5} color={c.color} locked={c.locked} />;
      })}
      {cur && (
        <rect x={cur.x * U + 2} y={cur.y * U + 2} width={U - 4} height={U - 4} rx="10"
          fill="none" stroke="#f08c2e" strokeWidth="3" strokeDasharray="6 4" />
      )}
      {[...hint].map(i => (
        <circle key={i} cx={(i % W + .5) * U} cy={(Math.floor(i / W) + .5) * U} r="17" className="hint-ring" />
      ))}
      {flash != null && (
        <circle cx={(flash % W + .5) * U} cy={(Math.floor(flash / W) + .5) * U} r="17" className="flash-ring" />
      )}
      {Array.from({ length: W * H }, (_, i) => (
        <rect key={i} x={(i % W) * U} y={Math.floor(i / W) * U} width={U} height={U}
          fill="transparent" onClick={() => onTap(i % W, Math.floor(i / W))} />
      ))}
    </svg>
  );
}

export function PieceBalls({ cells, color, u = 22 }) {
  const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
  const r = u * .42;
  return (
    <svg width={w * u} height={h * u} viewBox={`0 0 ${w * u} ${h * u}`} aria-hidden="true">
      <Links cells={cells} idOf={() => 1} colorOf={() => color} u={u} r={r} />
      {cells.map(([x, y]) => (
        <Ball key={`${x},${y}`} x={(x + .5) * u} y={(y + .5) * u} r={r} color={color} />
      ))}
    </svg>
  );
}
