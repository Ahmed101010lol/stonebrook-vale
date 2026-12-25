// Chess piece art, drawn from scratch as SVG. viewBox 0 0 100 100.
// White: light stone with a dark outline. Black: dark stone with a light rim.

const BASE = 'M14 93 h72 a7 7 0 0 0 0 -12 h-8 c-4 -3 -7 -6 -10 -9 h-36 c-3 3 -6 6 -10 9 h-8 a7 7 0 0 0 0 12 z';

const shapes = {
  p: `
    <circle cx="50" cy="26" r="12.5"/>
    <path d="M41 36 c0 10 -3 22 -7 36 h32 c-4 -14 -7 -26 -7 -36 z"/>`,
  r: `
    <path d="M21 13 h13 v8 h11 v-8 h10 v8 h11 v-8 h13 v22 h-58 z"/>
    <path d="M26 35 h48 l-4 28 h-40 z"/>
    <path d="M23 63 h54 l3 9 h-60 z"/>`,
  n: `
    <path d="M34 82 c-1 -12 2 -22 8 -30 c-8 -2 -15 -8 -17 -15 c-2 -4 0 -7 4 -8 c3 -1 7 0 10 2
             c-1 -6 0 -12 4 -17 l-2 -8 c5 3 7 7 8 11 l6 -7 c1 8 0 14 -3 19 c8 4 14 13 16 23 l2 30 z"/>
    <path d="M43 33 c5 -3 10 -3 14 0" fill="none"/>
    <circle cx="34" cy="38" r="2.6" stroke="none"/>`,
  b: `
    <circle cx="50" cy="12" r="5.5"/>
    <path d="M50 17 c12 9 20 20 20 30 c0 10 -9 16 -20 16 c-11 0 -20 -6 -20 -16 c0 -10 8 -21 20 -30 z"/>
    <path d="M35 63 h30 c2 5 3 9 4 10 h-38 c1 -1 2 -5 4 -10 z"/>`,
  q: `
    <circle cx="20" cy="24" r="5.5"/><circle cx="35" cy="17" r="5.5"/><circle cx="50" cy="14" r="6"/>
    <circle cx="65" cy="17" r="5.5"/><circle cx="80" cy="24" r="5.5"/>
    <path d="M20 30 l8 24 h44 l8 -24 l-14 12 l-7 -20 l-9 20 l-9 -20 l-7 20 z"/>
    <path d="M28 54 h44 c2 5 3 11 4 18 h-52 c1 -7 2 -13 4 -18 z"/>`,
  k: `
    <path d="M45 4 h10 v8 h8 v10 h-8 v8 h-10 v-8 h-8 v-10 h8 z"/>
    <path d="M50 30 c-10 2 -18 8 -22 16 c5 5 8 11 9 16 h26 c1 -5 4 -11 9 -16 c-4 -8 -12 -14 -22 -16 z"/>
    <path d="M30 62 h40 c2 4 3 6 4 10 h-48 c1 -4 2 -6 4 -10 z"/>`,
};

export function pieceInner(type, color) {
  const t = type.toLowerCase();
  const white = color === 'w';
  const fill = white ? '#f8f7f4' : '#3a3936';
  const stroke = white ? '#2f2e2a' : '#100f0e';
  const detail = white ? '#6a675d' : '#9a978c';
  const extra = {
    n: '<path d="M42 40 c5 -4 11 -5 16 -3"/><circle cx="36" cy="42" r="2.6" fill="currentColor"/>',
    b: '<path d="M50 26 l6 18"/>',
  }[t] || '';
  return `<g fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="${BASE}"/>
    ${shapes[t]}
  </g>
  <g fill="none" stroke="${detail}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" opacity=".9" style="color:${detail}">
    ${extra}
  </g>`;
}

export function pieceSVG(type, color, cls = '') {
  const white = color === 'w';
  return `<svg class="pc ${white ? 'pc-w' : 'pc-b'} ${cls}" viewBox="0 0 100 100" aria-hidden="true">${pieceInner(type, color)}</svg>`;
}

export const PIECE_ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
