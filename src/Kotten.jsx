import { useId } from 'react';

// Kotten från skolappar.com – en glad orange katt som hejar på barnet.
export default function Kotten({ mood = 'glad', size = 96 }) {
  const id = useId();
  const eyes = mood === 'stjarna' ? 'star' : mood === 'hopp' ? 'wide' : mood === 'fel' ? 'sad' : 'happy';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Kotten">
      <defs>
        <radialGradient id={`${id}p`} cx="40%" cy="35%" r="80%">
          <stop offset="0%" stopColor="#ffb066" />
          <stop offset="100%" stopColor="#f08c2e" />
        </radialGradient>
      </defs>
      {/* öron */}
      <path d="M22 34 L16 8 L40 22 Z" fill="#f08c2e" />
      <path d="M78 34 L84 8 L60 22 Z" fill="#f08c2e" />
      <path d="M24 30 L20 14 L36 23 Z" fill="#ffc9a3" />
      <path d="M76 30 L80 14 L64 23 Z" fill="#ffc9a3" />
      {/* huvud */}
      <ellipse cx="50" cy="56" rx="36" ry="33" fill={`url(#${id}p)`} />
      <path d="M30 27 q4 6 0 10 M50 23 q3 6 0 11 M70 27 q-4 6 0 10" stroke="#d97316" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* ögon */}
      {eyes === 'star' ? (
        <g fill="#ffd23e" stroke="#c98a00" strokeWidth="1">
          <path d="M36 44 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" />
          <path d="M64 44 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" />
        </g>
      ) : eyes === 'sad' ? (
        <g stroke="#4a2c12" strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d="M30 50 q6 -5 12 0" />
          <path d="M58 50 q6 -5 12 0" />
        </g>
      ) : (
        <g fill="#4a2c12">
          <ellipse cx="36" cy="50" rx={eyes === 'wide' ? 6 : 4.5} ry={eyes === 'wide' ? 7 : 5.5} />
          <ellipse cx="64" cy="50" rx={eyes === 'wide' ? 6 : 4.5} ry={eyes === 'wide' ? 7 : 5.5} />
          <circle cx="37.5" cy="48" r="1.6" fill="#fff" />
          <circle cx="65.5" cy="48" r="1.6" fill="#fff" />
        </g>
      )}
      {/* nos och mun */}
      <path d="M46 60 h8 l-4 5 Z" fill="#c9502e" />
      {mood === 'fel' ? (
        <path d="M42 74 q8 -6 16 0" stroke="#4a2c12" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M40 68 q5 7 10 1 q5 6 10 -1" stroke="#4a2c12" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
      {/* morrhår */}
      <g stroke="#d97316" strokeWidth="2.5" strokeLinecap="round">
        <path d="M14 58 h14 M16 66 l12 -3" />
        <path d="M86 58 h-14 M84 66 l-12 -3" />
      </g>
      {/* kinder */}
      <circle cx="28" cy="62" r="5" fill="#ff9d76" opacity=".7" />
      <circle cx="72" cy="62" r="5" fill="#ff9d76" opacity=".7" />
    </svg>
  );
}
