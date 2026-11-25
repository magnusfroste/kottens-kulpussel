import { useId } from 'react';

// Kotten från skolappar.com – en glad liten kotte med kottfjäll och en grodd på toppen.
const ROWS = [
  [34, [42, 60, 78]],
  [50, [33, 51, 69, 87]],
  [66, [30, 48, 66, 84]],
  [82, [33, 51, 69, 87]],
  [98, [42, 60, 78]],
  [112, [51, 69]],
];
const BODY = 'M60 16 C86 16 100 44 100 72 C100 100 83 120 60 120 C37 120 20 100 20 72 C20 44 34 16 60 16 Z';

export default function Kotten({ mood = 'glad', size = 96, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const clip = `kotte-body-${uid}`, grad = `kotte-grad-${uid}`;
  const open = mood === 'hopp' || mood === 'stjarna';
  return (
    <svg viewBox="0 0 120 140" width={size} height={(size * 140) / 120}
      className={`kotten-svg mood-${mood} ${className}`} role="img"
      aria-label="Kotten, en glad liten kotte">
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b07a4f" />
          <stop offset="1" stopColor="#8a5a37" />
        </linearGradient>
        <clipPath id={clip}><path d={BODY} /></clipPath>
      </defs>
      {/* fötter och ben */}
      <g>
        <rect x="42" y="112" width="11" height="20" rx="5.5" fill="#7c4f31" />
        <rect x="67" y="112" width="11" height="20" rx="5.5" fill="#7c4f31" />
        <ellipse cx="47" cy="132" rx="9" ry="5" fill="#6b4227" />
        <ellipse cx="73" cy="132" rx="9" ry="5" fill="#6b4227" />
      </g>
      {/* armar */}
      <g fill="#8a5a37">
        <ellipse className="arm arm-left" cx="20" cy="82" rx="9" ry="6" />
        <ellipse className="arm arm-right" cx="100" cy="82" rx="9" ry="6" />
      </g>
      {/* kropp */}
      <path d={BODY} fill={`url(#${grad})`} />
      {/* kottfjäll */}
      <g clipPath={`url(#${clip})`} fill="#a9714b" stroke="#7c4f31" strokeWidth="2">
        {ROWS.flatMap(([y, xs]) => xs.map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="11" />))}
      </g>
      {/* grodd */}
      <g>
        <path d="M60 18 C60 10 58 6 54 2" stroke="#5f8f4e" strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="49" cy="4" rx="8" ry="4.5" fill="#7fb069" transform="rotate(-24 49 4)" />
        <ellipse cx="63" cy="6" rx="7" ry="4" fill="#94c47d" transform="rotate(18 63 6)" />
      </g>
      {/* ansikte */}
      <g>
        {mood === 'stjarna' ? (
          <g stroke="#3d2817" strokeWidth="4" fill="none" strokeLinecap="round">
            <path d="M38 58 Q46 50 54 58" />
            <path d="M66 58 Q74 50 82 58" />
          </g>
        ) : (
          <g>
            <circle cx="46" cy="58" r="12" fill="#fffdf7" />
            <circle cx="74" cy="58" r="12" fill="#fffdf7" />
            <circle cx={mood === 'fel' ? 44 : 47} cy="60" r="6" fill="#3d2817" />
            <circle cx={mood === 'fel' ? 72 : 75} cy="60" r="6" fill="#3d2817" />
            <circle cx="49" cy="57" r="2.2" fill="#fff" />
            <circle cx="77" cy="57" r="2.2" fill="#fff" />
          </g>
        )}
        <ellipse cx="33" cy="74" rx="7" ry="5" fill="#e8a087" opacity=".55" />
        <ellipse cx="87" cy="74" rx="7" ry="5" fill="#e8a087" opacity=".55" />
        {mood === 'fel'
          ? <path d="M50 84 Q60 79 70 84" stroke="#3d2817" strokeWidth="4" fill="none" strokeLinecap="round" />
          : open
            ? <path d="M46 78 Q60 96 74 78 Z" fill="#3d2817" />
            : <path d="M48 78 Q60 90 72 78" stroke="#3d2817" strokeWidth="4" fill="none" strokeLinecap="round" />}
      </g>
    </svg>
  );
}