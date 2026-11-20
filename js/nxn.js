/* Mô hình khối lập phương N×N×N tổng quát (dùng cho 2×2, 3×3, 4×4).
 * Thứ tự mặt U R F D L B; mỗi mặt N×N ô đánh số theo hàng trên hình trải
 *        U
 *      L F R B
 *        D
 * Toạ độ viên: mỗi trục nhận giá trị -(N-1), ..., N-1 (bước 2).
 * Nước đi: {face, turns, lo, hi} — quay các lớp lo..hi tính từ mặt `face`
 * (0 = lớp ngoài). Ký hiệu: R, R', R2, Rw (hai lớp), 2R (chỉ lớp trong).
 */
(function (root) {
  'use strict';

  const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
  const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  const RIGHT = [[1, 0, 0], [0, 0, -1], [1, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  const DOWN = [[0, 0, 1], [0, -1, 0], [0, -1, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
  const ROT = [
    ([x, y, z]) => [-z, y, x],
    ([x, y, z]) => [x, z, -y],
    ([x, y, z]) => [y, -x, z],
    ([x, y, z]) => [z, y, -x],
    ([x, y, z]) => [x, -z, y],
    ([x, y, z]) => [-y, x, z],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const key = (p, n) => p.map((v) => v + 0).join(',') + '|' + n.map((v) => v + 0).join(',');

  function create(N) {
    const M = N - 1;
    const stickers = [];
    for (let f = 0; f < 6; f++) {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const pos = [0, 1, 2].map((k) => NORMALS[f][k] * M + RIGHT[f][k] * (2 * c - M) + DOWN[f][k] * (2 * r - M));
          const ext = pos.filter((v) => Math.abs(v) === M).length;
          stickers.push({ face: f, r, c, pos, normal: NORMALS[f], type: ext === 3 ? 'corner' : ext === 2 ? 'edge' : 'center' });
        }
      }
    }
    const n = stickers.length;
    const lookup = new Map(stickers.map((s, i) => [key(s.pos, s.normal), i]));
    const find = (pos, normal) => lookup.get(key(pos, normal));

    // Hoán vị cho 1/4 vòng của một lớp: src[j] = i.
    const layerSrc = FACES.map((_, f) => Array.from({ length: N }, (_, layer) => {
      const src = Array.from({ length: n }, (_, i) => i);
      stickers.forEach((s, i) => {
        if (dot(s.pos, NORMALS[f]) !== M - 2 * layer) return;
        src[find(ROT[f](s.pos), ROT[f](s.normal))] = i;
      });
      return src;
    }));
    const cache = new Map();
    function srcOf(m) {
      const lo = m.lo || 0, hi = m.hi || 0;
      const k = ((m.face * N + lo) * N + hi) * 4 + m.turns;
      let src = cache.get(k);
      if (!src) {
        src = Array.from({ length: n }, (_, i) => i);
        for (let t = 0; t < m.turns; t++) {
          for (let l = lo; l <= hi; l++) {
            const q = layerSrc[m.face][l];
            src = q.map((i) => src[i]);
          }
        }
        cache.set(k, src);
      }
      return src;
    }
    const apply = (state, m) => srcOf(m).map((i) => state[i]);
    const applyAlg = (state, moves) => moves.reduce(apply, state);
    const solved = () => stickers.map((s) => s.face);

    function parse(str) {
      return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
        const m = /^(\d)?([URFDLB])(w)?(2|'|’)?$/.exec(tok);
        if (!m) throw new Error('Nước đi không hợp lệ: ' + tok);
        const turns = m[4] === '2' ? 2 : m[4] ? 3 : 1;
        const face = FACES.indexOf(m[2]);
        if (m[3]) return { face, turns, lo: 0, hi: 1 };
        const l = m[1] ? +m[1] - 1 : 0;
        return { face, turns, lo: l, hi: l };
      });
    }
    function str(m) {
      const lo = m.lo || 0, hi = m.hi || 0;
      const suffix = m.turns === 2 ? '2' : m.turns === 3 ? "'" : '';
      if (hi > lo) return FACES[m.face] + 'w' + suffix;
      return (lo ? String(lo + 1) : '') + FACES[m.face] + suffix;
    }
    const invert = (m) => ({ face: m.face, turns: 4 - m.turns, lo: m.lo || 0, hi: m.hi || 0 });
    const invertAlg = (moves) => moves.slice().reverse().map(invert);
    const sameLayer = (a, b) => a.face === b.face && (a.lo || 0) === (b.lo || 0) && (a.hi || 0) === (b.hi || 0);

    // Gộp các nước liền nhau trên cùng một lớp.
    function simplify(moves) {
      const out = [];
      for (const m of moves) {
        const last = out[out.length - 1];
        if (last && sameLayer(last, m)) {
          const t = (last.turns + m.turns) % 4;
          out.pop();
          if (t) out.push({ face: m.face, turns: t, lo: m.lo || 0, hi: m.hi || 0 });
        } else if (m.turns % 4) {
          out.push({ face: m.face, turns: m.turns % 4, lo: m.lo || 0, hi: m.hi || 0 });
        }
      }
      return out;
    }

    function isSolved(state) {
      const per = N * N;
      for (let f = 0; f < 6; f++) {
        for (let k = 1; k < per; k++) if (state[f * per + k] !== state[f * per]) return false;
      }
      return true;
    }

    function scramble(len) {
      const moves = [];
      let last = -1;
      while (moves.length < len) {
        const face = Math.floor(Math.random() * 6);
        if (face === last) continue;
        last = face;
        const wide = N >= 4 && Math.random() < 0.4;
        moves.push({ face, turns: 1 + Math.floor(Math.random() * 3), lo: 0, hi: wide ? 1 : 0 });
      }
      return moves;
    }

    return {
      kind: 'nxn', N, M, n, stickers, find, apply, applyAlg, solved, parse, str,
      algToString: (moves) => moves.map(str).join(' '),
      invert, invertAlg, simplify, isSolved, scramble, srcOf,
    };
  }

  const api = { FACES, NORMALS, RIGHT, DOWN, create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NxN = api;
})(typeof window !== 'undefined' ? window : globalThis);
