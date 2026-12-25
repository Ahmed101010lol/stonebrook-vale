// Animated board: DOM pieces that slide, captures that fade, a check flash.
// Same API shape as before, so lessons, puzzles and the game all use it.
import { parseFEN, colorOf, legalMoves, moveToSAN, makeMove, toFEN, sqName, inCheck, kingSquare } from './engine.js';
import { pieceSVG } from './pieces.js';

const FILES = 'abcdefgh';
let uid = 0;

export function mountBoard(host, cfg) {
  const state = {
    fen: cfg.fen,
    sel: -1,
    moves: [],
    last: cfg.last || null,
    hintSq: -1,
    ids: new Array(64).fill(-1),
    els: new Map(),
    check: !!cfg.showCheck,
    verdict: null,
  };

  const flip = !!cfg.flip;
  const ranks = flip ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = flip ? FILES.split('').reverse() : FILES.split('');
  const rankTxt = ranks.map((n) => `<span>${n}</span>`).join('');
  const fileTxt = files.map((c) => `<span>${c}</span>`).join('');
  host.innerHTML = `<div class="bd-outer">
    <div class="bd"><div class="bd-layer bd-sq"></div><div class="bd-layer bd-hl"></div><div class="bd-layer bd-pieces"></div><div class="bd-layer bd-fx"></div></div>
    <div class="bd-ranks">${rankTxt}</div><div class="bd-files">${fileTxt}</div>
  </div>`;
  const root = host.querySelector('.bd');
  const sqLayer = root.querySelector('.bd-sq');
  const hlLayer = root.querySelector('.bd-hl');
  const pcLayer = root.querySelector('.bd-pieces');
  const fxLayer = root.querySelector('.bd-fx');

  // static squares
  let sqHTML = '';
  for (let sq = 0; sq < 64; sq++) {
    const r = sq >> 3, f = sq & 7;
    const light = (r + f) % 2 === 0;
    const col = flip ? 7 - f : f;
    const row = flip ? 7 - r : r;
    sqHTML += `<div class="sq ${light ? 'l' : 'd'}" data-sq="${sq}" style="left:${col * 12.5}%;top:${row * 12.5}%"></div>`;
  }
  sqLayer.innerHTML = sqHTML;

  const st = () => parseFEN(state.fen);
  // which colour this player is allowed to pick up: his own, always
  const only = cfg.only || (cfg.mode === 'moves' ? st().turn : null);
  const xy = (sq) => {
    const f = sq & 7;
    const r = sq >> 3;
    return { x: (flip ? 7 - f : f) * 12.5, y: (flip ? 7 - r : r) * 12.5 };
  };

  function makePiece(sq, type, color, id) {
    const d = document.createElement('div');
    d.className = 'bd-pc ' + (color === 'w' ? 'w' : 'b');
    d.dataset.id = id;
    d.innerHTML = pieceSVG(type, color);
    const { x, y } = xy(sq);
    d.style.transform = `translate(${x * 8}%, ${y * 8}%)`;
    pcLayer.appendChild(d);
    state.els.set(id, d);
    return d;
  }

  function place(el, sq, animate) {
    const { x, y } = xy(sq);
    if (!animate) el.style.transition = 'none';
    el.style.transform = `translate(${x * 8}%, ${y * 8}%)`;
    if (!animate) { void el.offsetWidth; el.style.transition = ''; }
  }

  function rebuild() {
    pcLayer.innerHTML = '';
    state.els.clear();
    state.ids.fill(-1);
    const s = st();
    for (let sq = 0; sq < 64; sq++) {
      const p = s.board[sq];
      if (!p) continue;
      const id = ++uid;
      state.ids[sq] = id;
      makePiece(sq, p.toLowerCase(), colorOf(p), id);
    }
    paintHL();
  }

  function paintHL() {
    const s = st();
    let html = '';
    if (state.last) {
      for (const sq of state.last) {
        const { x, y } = xy(sq);
        html += `<div class="hl last" style="left:${x}%;top:${y}%"></div>`;
      }
    }
    if (state.sel >= 0) {
      const { x, y } = xy(state.sel);
      html += `<div class="hl sel" style="left:${x}%;top:${y}%"></div>`;
    }
    for (const m of state.moves) {
      const { x, y } = xy(m.to);
      html += m.cap ? `<div class="hl cap" style="left:${x}%;top:${y}%"></div>` : `<div class="hl dot" style="left:${x}%;top:${y}%"></div>`;
    }
    if (state.hintSq >= 0) {
      const { x, y } = xy(state.hintSq);
      html += `<div class="hl hint" style="left:${x}%;top:${y}%"></div>`;
    }
    if (state.verdict) {
      const v = state.verdict;
      for (const sq of [v.from, v.to]) {
        const { x, y } = xy(sq);
        html += `<div class="hl vd ${v.label}" style="left:${x}%;top:${y}%;--vc:${v.color}"></div>`;
      }
      const t2 = xy(v.to);
      html += `<div class="vbadge" style="left:${t2.x}%;top:${t2.y}%"><span style="background:${v.color}">${v.icon}</span></div>`;
    }
    if (state.check && inCheck(s)) {
      const k = kingSquare(s, s.turn);
      if (k >= 0) { const { x, y } = xy(k); html += `<div class="hl check" style="left:${x}%;top:${y}%"></div>`; }
    }
    hlLayer.innerHTML = html;
  }

  function fadeCapture(id) {
    const el = state.els.get(id);
    if (!el) return;
    state.els.delete(id);
    el.classList.add('captured');
    setTimeout(() => el.remove(), 240);
  }

  function swapPiece(el, type, color) {
    el.innerHTML = pieceSVG(type, color);
    el.classList.remove('promoted');
    void el.offsetWidth;
    el.classList.add('promoted');
  }

  // Play a move's animation on the existing pieces, then commit the new fen.
  function applyMove(move, newFen) {
    const s = st();
    const us = s.turn;
    const ids = state.ids.slice();
    const movedId = ids[move.from];
    if (movedId < 0) return false;
    const movingEl = state.els.get(movedId);
    if (!movingEl) return false;
    let capSq = -1;
    if (move.flag === 'ep') capSq = us === 'w' ? move.to + 8 : move.to - 8;
    else if (s.board[move.to]) capSq = move.to;
    if (capSq >= 0 && ids[capSq] >= 0) { fadeCapture(ids[capSq]); ids[capSq] = -1; }
    ids[move.from] = -1;
    ids[move.to] = movedId;
    if (move.flag === 'castleK' || move.flag === 'castleQ') {
      const rookFrom = move.flag === 'castleK' ? (us === 'w' ? 63 : 7) : (us === 'w' ? 56 : 0);
      const rookTo = move.flag === 'castleK' ? (us === 'w' ? 61 : 5) : (us === 'w' ? 59 : 3);
      const rid = ids[rookFrom];
      if (rid >= 0) {
        ids[rookFrom] = -1;
        ids[rookTo] = rid;
        const rel = state.els.get(rid);
        if (rel) place(rel, rookTo, true);
      }
    }
    place(movingEl, move.to, true);
    state.ids = ids;
    state.fen = newFen;
    state.last = [move.from, move.to];
    state.sel = -1;
    state.moves = [];
    state.hintSq = -1;
    if (move.promo) {
      setTimeout(() => {
        const el = state.els.get(movedId);
        if (el) swapPiece(el, move.promo.toLowerCase(), colorOf(move.promo));
      }, 150);
    }
    setTimeout(paintHL, 12);
    if (state.check) setTimeout(paintHL, 200);
    return true;
  }

  function setFen(fen, last, move) {
    if (fen === state.fen) {
      if (last) { state.last = last; paintHL(); }
      return;
    }
    const ok = move && fen !== state.fen && applyMove(move, fen);
    if (!ok) { state.fen = fen; state.last = last || null; state.sel = -1; state.moves = []; state.hintSq = -1; rebuild(); }
    if (last) { state.last = last; setTimeout(paintHL, 12); }
  }

  function squareAtPoint(clientX, clientY) {
    const b = root.getBoundingClientRect();
    if (!b.width) return -1;
    const f = Math.floor(((clientX - b.left) / b.width) * 8);
    const r = Math.floor(((clientY - b.top) / b.height) * 8);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 8 + f;
  }

  function select(sq) {
    const s = st();
    const p = s.board[sq];
    if (p && colorOf(p) === s.turn) {
      state.sel = sq;
      state.moves = legalMoves(s).filter((m) => m.from === sq);
      paintHL();
      return true;
    }
    return false;
  }

  function commit(m) {
    const s = st();
    const san = moveToSAN(s, m);
    const nf = toFEN(makeMove(s, m));
    applyMove(m, nf);
    cfg.onMove && cfg.onMove(m, san, nf);
  }

  function tryMove(to) {
    const cands = state.moves.filter((m) => m.to === to);
    if (!cands.length) return false;
    if (cands.length > 1 && cands[0].promo) {
      cfg.onPromote ? cfg.onPromote(st().turn, (piece) => {
        const m = cands.find((x) => x.promo.toUpperCase() === piece);
        if (m) commit(m);
      }) : commit(cands[0]);
      return true;
    }
    commit(cands[0]);
    return true;
  }

  let drag = null;
  const interactive = cfg.mode !== 'off';

  root.addEventListener('pointerdown', (e) => {
    if (!interactive) return;
    const sq = squareAtPoint(e.clientX, e.clientY);
    if (sq < 0) return;
    if (cfg.mode === 'name') { cfg.onSquare && cfg.onSquare(sqName(sq)); return; }
    const s = st();
    if (state.sel >= 0 && state.moves.some((m) => m.to === sq)) { tryMove(sq); return; }
    if (only && s.board[sq] && colorOf(s.board[sq]) !== only) { state.sel = -1; state.moves = []; paintHL(); return; }
    if (s.board[sq] && colorOf(s.board[sq]) === s.turn) {
      select(sq);
      const id = state.ids[sq];
      const el = state.els.get(id);
      if (!el) return;
      const b = root.getBoundingClientRect();
      drag = { from: sq, id, el, x0: e.clientX, y0: e.clientY, moved: false, size: b.width / 8, rect: b };
      el.classList.add('lift');
      return;
    }
    state.sel = -1; state.moves = []; paintHL();
  });

  root.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
    drag.moved = true;
    drag.el.classList.add('drag');
    const x = e.clientX - drag.rect.left - drag.size / 2;
    const y = e.clientY - drag.rect.top - drag.size / 2;
    drag.el.style.transform = `translate(${x}px, ${y}px)`;
  });

  const endDrag = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    d.el.classList.remove('drag', 'lift');
    const to = squareAtPoint(e.clientX, e.clientY);
    if (d.moved && to >= 0 && state.moves.some((m) => m.to === to)) { tryMove(to); return; }
    place(d.el, d.from, true);
    if (!d.moved) return;
    state.sel = -1; state.moves = []; paintHL();
  };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);

  rebuild();

  return {
    setFen,
    reset(fen) { state.fen = fen || cfg.fen; state.last = null; rebuild(); },
    hint(sq) { state.hintSq = sq; paintHL(); },
    setVerdict(label, from, to, color, icon) {
      state.verdict = label ? { label, from, to, color, icon } : null;
      paintHL();
    },
    clearHint() { state.hintSq = -1; paintHL(); },
    flash(sq) {
      const { x, y } = xy(sq);
      fxLayer.innerHTML = `<div class="hl flash" style="left:${x}%;top:${y}%"></div>`;
      setTimeout(() => { fxLayer.innerHTML = ''; }, 620);
    },
    getFen() { return state.fen; },
    repaint: paintHL,
    root,
  };
}
