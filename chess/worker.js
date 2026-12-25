// Search worker: keeps the board responsive while the engine thinks.
import { parseFEN, legalMoves } from './engine.js';
import { think, LEVELS } from './ai.js';
import { botConfig } from './bots.js';
import { analyzeMove } from './coach.js';

self.onmessage = (ev) => {
  const { id, type, fen, level, style, move } = ev.data || {};
  try {
    const st = parseFEN(fen);
    if (type === 'ai') {
      const cfg = botConfig({ level: level || 3, style: style || '' });
      const r = think(st, cfg);
      self.postMessage({ id, move: r.move, score: r.score });
    } else if (type === 'coach') {
      const mv = legalMoves(st).find((m) => m.from === move.from && m.to === move.to && (m.promo || '') === (move.promo || ''));
      if (!mv) { self.postMessage({ id, facts: null }); return; }
      const facts = analyzeMove(st, mv, { depth: 3 });
      self.postMessage({ id, facts });
    }
  } catch (e) {
    self.postMessage({ id, error: String(e && e.message || e) });
  }
};
