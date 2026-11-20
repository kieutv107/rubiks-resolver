/* Mô hình và bộ giải Skewb.
 * 30 ô: mỗi mặt (U R F D L B) có 5 ô: [tâm, góc trái-trên, phải-trên,
 * trái-dưới, phải-dưới] trên hình trải. Nước đi (ký hiệu WCA): quay 120°
 * theo chiều kim đồng hồ quanh một góc — R (dưới-phải-sau), U (trên-trái-sau),
 * L (dưới-trái-trước), B (dưới-trái-sau). Góc trên-trước-phải luôn đứng yên.
 */
(function (root) {
  'use strict';
  const NxN = root.NxN || require('./nxn.js');
  const { NORMALS, RIGHT, DOWN } = NxN;

  const AXES = [[1, -1, -1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]];
  const NAMES = ['R', 'U', 'L', 'B'];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const key = (p, n) => p.map((v) => v + 0).join(',') + '|' + n.join(',');

  const stickers = [];
  for (let f = 0; f < 6; f++) {
    stickers.push({ face: f, k: 0, pos: NORMALS[f], normal: NORMALS[f], type: 'center' });
    for (let k = 1; k <= 4; k++) {
      const r = (k - 1) >> 1, c = (k - 1) & 1;
      const pos = [0, 1, 2].map((i) => NORMALS[f][i] + RIGHT[f][i] * (2 * c - 1) + DOWN[f][i] * (2 * r - 1));
      stickers.push({ face: f, k, pos, normal: NORMALS[f], type: 'corner' });
    }
  }
  const n = stickers.length;
  const lookup = new Map(stickers.map((s, i) => [key(s.pos, s.normal), i]));
  const find = (pos, normal) => lookup.get(key(pos, normal));

  // Quay 120° theo chiều kim đồng hồ (nhìn từ ngoài vào góc v).
  function rot(v, p) {
    const q = [v[0] * p[0], v[1] * p[1], v[2] * p[2]];
    const r = v[0] * v[1] * v[2] > 0 ? [q[1], q[2], q[0]] : [q[2], q[0], q[1]];
    return [v[0] * r[0], v[1] * r[1], v[2] * r[2]];
  }
  function srcFor(v) {
    const src = Array.from({ length: n }, (_, i) => i);
    stickers.forEach((s, i) => {
      if (dot(s.pos, v) <= 0) return;
      src[find(rot(v, s.pos), rot(v, s.normal))] = i;
    });
    return src;
  }
  // SRC[axis][turns-1]
  const SRC = AXES.map((v) => {
    const a = srcFor(v);
    return [a, a.map((i) => a[i])];
  });

  const apply = (state, m) => SRC[m.axis][m.turns - 1].map((i) => state[i]);
  const applyAlg = (state, moves) => moves.reduce(apply, state);
  const solved = () => stickers.map((s) => s.face);
  function parse(str) {
    return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
      const m = /^([RULB])('|’)?$/.exec(tok);
      if (!m) throw new Error('Nước đi không hợp lệ: ' + tok);
      return { axis: NAMES.indexOf(m[1]), turns: m[2] ? 2 : 1 };
    });
  }
  const str = (m) => NAMES[m.axis] + (m.turns === 2 ? "'" : '');
  const invert = (m) => ({ axis: m.axis, turns: 3 - m.turns });
  const invertAlg = (moves) => moves.slice().reverse().map(invert);
  function isSolved(state) {
    for (let f = 0; f < 6; f++) for (let k = 1; k < 5; k++) if (state[f * 5 + k] !== state[f * 5]) return false;
    return true;
  }
  function scramble(len) {
    const moves = [];
    let last = -1;
    while (moves.length < len) {
      const axis = Math.floor(Math.random() * 4);
      if (axis === last) continue;
      last = axis;
      moves.push({ axis, turns: 1 + Math.floor(Math.random() * 2) });
    }
    return moves;
  }

  /* ---------- Bộ giải: tìm kiếm hai chiều, luôn cho lời giải ngắn nhất ---------- */
  const ALL = [];
  for (let a = 0; a < 4; a++) for (let t = 1; t <= 2; t++) ALL.push({ axis: a, turns: t });
  const enc = (s) => s.join('');
  const BACK_DEPTH = 6;
  let back = null;
  function buildBack() {
    if (back) return back;
    back = new Map();
    let frontier = [solved()];
    back.set(enc(frontier[0]), 0);
    for (let d = 1; d <= BACK_DEPTH; d++) {
      const next = [];
      for (const s of frontier) {
        for (const m of ALL) {
          const t = apply(s, m), k = enc(t);
          if (!back.has(k)) { back.set(k, d); next.push(t); }
        }
      }
      frontier = next;
    }
    return back;
  }

  function solveLetters(start) {
    const tbl = buildBack();
    const finish = (s, prefix) => {
      const moves = prefix.slice();
      let d = tbl.get(enc(s));
      while (d > 0) {
        for (const m of ALL) {
          const t = apply(s, m);
          if (tbl.get(enc(t)) === d - 1) { moves.push(m); s = t; d--; break; }
        }
      }
      return moves;
    };
    const seen = new Set([enc(start)]);
    let frontier = [{ s: start, path: [] }];
    for (let f = 0; f <= 5; f++) {
      let best = null;
      for (const node of frontier) {
        const b = tbl.get(enc(node.s));
        if (b !== undefined && (!best || b < best.b)) best = { node, b };
      }
      if (best) return finish(best.node.s, best.node.path);
      const next = [];
      for (const node of frontier) {
        for (const m of ALL) {
          const t = apply(node.s, m), k = enc(t);
          if (!seen.has(k)) { seen.add(k); next.push({ s: t, path: node.path.concat([m]) }); }
        }
      }
      frontier = next;
    }
    return null;
  }

  const CORNERS = [[1, 1, 1], [-1, 1, 1], [-1, 1, -1], [1, 1, -1], [1, -1, 1], [-1, -1, 1], [-1, -1, -1], [1, -1, -1]];
  const CORNER_FACELETS = CORNERS.map((c) => {
    const fy = find(c, [0, c[1], 0]), fx = find(c, [c[0], 0, 0]), fz = find(c, [0, 0, c[2]]);
    return c[0] * c[1] * c[2] > 0 ? [fy, fx, fz] : [fy, fz, fx];
  });

  function solve(colors) {
    const count = new Array(6).fill(0);
    for (const c of colors) {
      if (!(c >= 0 && c < 6)) return { ok: false, error: 'unfilled' };
      count[c]++;
    }
    if (count.some((x) => x !== 5)) return { ok: false, error: 'count', count };
    for (let c = 0; c < 6; c++) {
      if (!colors.some((x, i) => x === c && stickers[i].type === 'center')) return { ok: false, error: 'center' };
    }
    const adj = Array.from({ length: 6 }, () => new Set());
    for (const fs of CORNER_FACELETS) {
      const cs = fs.map((f) => colors[f]);
      if (new Set(cs).size !== 3) return { ok: false, error: 'corner' };
      for (const a of cs) for (const b of cs) if (a !== b) adj[a].add(b);
    }
    const opposite = [];
    for (let c = 0; c < 6; c++) {
      const rest = [0, 1, 2, 3, 4, 5].filter((x) => x !== c && !adj[c].has(x));
      if (rest.length !== 1) return { ok: false, error: 'corner' };
      opposite[c] = rest[0];
    }
    const [cU, cR, cF] = CORNER_FACELETS[0].map((f) => colors[f]);
    const map = new Array(6).fill(-1);
    map[cU] = 0; map[opposite[cU]] = 3;
    map[cR] = 1; map[opposite[cR]] = 4;
    map[cF] = 2; map[opposite[cF]] = 5;
    if (map.includes(-1)) return { ok: false, error: 'corner' };
    const moves = solveLetters(colors.map((c) => map[c]));
    if (!moves) return { ok: false, error: 'unsolvable' };
    return { ok: true, moves };
  }

  const model = {
    kind: 'skewb', n, stickers, find, apply, applyAlg, solved, parse, str,
    algToString: (moves) => moves.map(str).join(' '),
    invert, invertAlg, simplify: (m) => m, isSolved, scramble, AXES, NAMES, ALL,
  };
  const api = { model, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Skewb = api;
})(typeof window !== 'undefined' ? window : globalThis);
