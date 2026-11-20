/* Mô hình khối Rubik 2x2 + bộ giải tối ưu.
 * Chạy được cả trên trình duyệt (window.Cube) lẫn Node (module.exports).
 *
 * Trạng thái = mảng 24 ô (sticker). Thứ tự mặt: U R F D L B, mỗi mặt 4 ô
 * đánh số theo hàng (trái-trên, phải-trên, trái-dưới, phải-dưới) khi nhìn
 * vào mặt đó trên hình trải:
 *        U
 *      L F R B
 *        D
 * Trục toạ độ: x sang phải (R), y lên trên (U), z hướng về người nhìn (F).
 */
(function (root) {
  'use strict';

  const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
  const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  const FACE_POS = [
    [[-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1]],       // U
    [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1]],       // R
    [[-1, 1, 1], [1, 1, 1], [-1, -1, 1], [1, -1, 1]],       // F
    [[-1, -1, 1], [1, -1, 1], [-1, -1, -1], [1, -1, -1]],   // D
    [[-1, 1, -1], [-1, 1, 1], [-1, -1, -1], [-1, -1, 1]],   // L
    [[1, 1, -1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1]],   // B
  ];
  // Quay 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt tương ứng.
  const ROT = [
    ([x, y, z]) => [-z, y, x],   // U
    ([x, y, z]) => [x, z, -y],   // R
    ([x, y, z]) => [y, -x, z],   // F
    ([x, y, z]) => [z, y, -x],   // D
    ([x, y, z]) => [x, -z, y],   // L
    ([x, y, z]) => [-y, x, z],   // B
  ];

  const STICKERS = [];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) STICKERS.push({ face: f, pos: FACE_POS[f][k], normal: NORMALS[f] });
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const key = (p, n) => p.map(Number).map((v) => v + 0).join(',') + '|' + n.map((v) => v + 0).join(',');
  const lookup = new Map(STICKERS.map((s, i) => [key(s.pos, s.normal), i]));

  // SRC[f][j] = i: sau khi quay mặt f, ô j chứa màu trước đó ở ô i.
  const SRC = FACES.map((_, f) => {
    const src = Array.from({ length: 24 }, (_, i) => i);
    STICKERS.forEach((s, i) => {
      if (dot(s.pos, NORMALS[f]) !== 1) return;
      src[lookup.get(key(ROT[f](s.pos), ROT[f](s.normal)))] = i;
    });
    return src;
  });

  const solvedState = () => STICKERS.map((s) => s.face);

  function applyMove(state, face, turns) {
    let s = state;
    for (let t = 0; t < turns; t++) s = SRC[face].map((i) => s[i]);
    return s;
  }
  function applyAlg(state, moves) {
    return moves.reduce((s, m) => applyMove(s, m.face, m.turns), state);
  }
  function parseAlg(str) {
    return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
      const m = /^([URFDLB])(2|'|’)?$/.exec(tok);
      if (!m) throw new Error('Nước đi không hợp lệ: ' + tok);
      return { face: FACES.indexOf(m[1]), turns: m[2] === '2' ? 2 : m[2] ? 3 : 1 };
    });
  }
  const moveToString = (m) => FACES[m.face] + (m.turns === 2 ? '2' : m.turns === 3 ? "'" : '');
  const algToString = (moves) => moves.map(moveToString).join(' ');
  const invertMove = (m) => ({ face: m.face, turns: 4 - m.turns });
  const invertAlg = (moves) => moves.slice().reverse().map(invertMove);

  /* ---------- Biểu diễn theo 8 viên góc ---------- */
  // Vị trí góc; DBL đứng cuối vì bộ giải giữ nó cố định (chỉ dùng U, R, F).
  const CORNERS = [
    [1, 1, 1], [-1, 1, 1], [-1, 1, -1], [1, 1, -1],
    [1, -1, 1], [-1, -1, 1], [1, -1, -1], [-1, -1, -1],
  ];
  // 3 ô của mỗi góc: ô U/D trước, rồi theo chiều kim đồng hồ.
  const CORNER_FACELETS = CORNERS.map((c) => {
    const fy = lookup.get(key(c, [0, c[1], 0]));
    const fx = lookup.get(key(c, [c[0], 0, 0]));
    const fz = lookup.get(key(c, [0, 0, c[2]]));
    return c[0] * c[1] * c[2] > 0 ? [fy, fx, fz] : [fy, fz, fx];
  });
  const CORNER_HOME = CORNER_FACELETS.map((fs) => fs.map((f) => STICKERS[f].face));

  // letters: 24 chỉ số mặt (0..5). Trả về {cp, co} hoặc {error}.
  function toCubies(letters) {
    const cp = [], co = [];
    const seen = new Set();
    for (let p = 0; p < 8; p++) {
      const cols = CORNER_FACELETS[p].map((f) => letters[f]);
      const ks = [0, 1, 2].filter((k) => cols[k] === 0 || cols[k] === 3);
      if (ks.length !== 1) return { error: 'corner' };
      const k = ks[0];
      const triple = [cols[k], cols[(k + 1) % 3], cols[(k + 2) % 3]];
      const q = CORNER_HOME.findIndex((h) => h[0] === triple[0] && h[1] === triple[1] && h[2] === triple[2]);
      if (q < 0 || seen.has(q)) return { error: 'corner' };
      seen.add(q);
      cp.push(q);
      co.push(k);
    }
    if (co.reduce((a, b) => a + b, 0) % 3 !== 0) return { error: 'twist' };
    return { cp, co };
  }

  // Nước đi ở mức viên góc cho U, R, F (suy ra từ hoán vị ô).
  const CUBIE_MOVES = [0, 1, 2].map((f) => {
    const dst = new Array(24);
    SRC[f].forEach((i, j) => { dst[i] = j; });
    const to = [], tw = [];
    for (let p = 0; p < 8; p++) {
      const j = dst[CORNER_FACELETS[p][0]];
      const q = CORNER_FACELETS.findIndex((fs) => fs.includes(j));
      to.push(q);
      tw.push(CORNER_FACELETS[q].indexOf(j));
    }
    return { to, tw };
  });
  function cubieMove(c, f) {
    const { to, tw } = CUBIE_MOVES[f];
    const cp = new Array(8), co = new Array(8);
    for (let p = 0; p < 8; p++) {
      cp[to[p]] = c.cp[p];
      co[to[p]] = (c.co[p] + tw[p]) % 3;
    }
    return { cp, co };
  }

  const FACT = [1, 1, 2, 6, 24, 120, 720];
  function permIndex(cp) {
    let idx = 0;
    for (let i = 0; i < 7; i++) {
      let n = 0;
      for (let j = i + 1; j < 7; j++) if (cp[j] < cp[i]) n++;
      idx += n * FACT[6 - i];
    }
    return idx;
  }
  function permFromIndex(idx) {
    const pool = [0, 1, 2, 3, 4, 5, 6], cp = [];
    for (let i = 0; i < 7; i++) {
      const n = Math.floor(idx / FACT[6 - i]);
      idx %= FACT[6 - i];
      cp.push(pool.splice(n, 1)[0]);
    }
    cp.push(7);
    return cp;
  }
  function oriIndex(co) {
    let idx = 0;
    for (let i = 0; i < 6; i++) idx = idx * 3 + co[i];
    return idx;
  }
  function oriFromIndex(idx) {
    const co = new Array(8).fill(0);
    let sum = 0;
    for (let i = 5; i >= 0; i--) { co[i] = idx % 3; sum += co[i]; idx = Math.floor(idx / 3); }
    co[6] = (3 - (sum % 3)) % 3;
    return co;
  }

  const NP = 5040, NO = 729;
  let tables = null;
  function buildTables() {
    if (tables) return tables;
    const pm = [], om = [];
    for (let f = 0; f < 3; f++) {
      for (let t = 1; t <= 3; t++) {
        const p = new Uint16Array(NP), o = new Uint16Array(NO);
        for (let i = 0; i < NP; i++) {
          let c = { cp: permFromIndex(i), co: new Array(8).fill(0) };
          for (let k = 0; k < t; k++) c = cubieMove(c, f);
          p[i] = permIndex(c.cp);
        }
        for (let i = 0; i < NO; i++) {
          let c = { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: oriFromIndex(i) };
          for (let k = 0; k < t; k++) c = cubieMove(c, f);
          o[i] = oriIndex(c.co);
        }
        pm.push(p);
        om.push(o);
      }
    }
    // BFS toàn bộ 3.674.160 trạng thái từ trạng thái đã giải.
    const dist = new Uint8Array(NP * NO).fill(255);
    const queue = new Int32Array(NP * NO);
    let head = 0, tail = 0;
    dist[0] = 0;
    queue[tail++] = 0;
    while (head < tail) {
      const cur = queue[head++];
      const p = (cur / NO) | 0, o = cur % NO, d = dist[cur] + 1;
      for (let m = 0; m < 9; m++) {
        const nxt = pm[m][p] * NO + om[m][o];
        if (dist[nxt] === 255) { dist[nxt] = d; queue[tail++] = nxt; }
      }
    }
    tables = { pm, om, dist };
    return tables;
  }

  function solveCubies(c) {
    if (c.cp[7] !== 7 || c.co[7] !== 0) throw new Error('Góc DBL phải ở đúng chỗ');
    const { pm, om, dist } = buildTables();
    let p = permIndex(c.cp), o = oriIndex(c.co);
    const moves = [];
    let d = dist[p * NO + o];
    if (d === 255) return null;
    while (d > 0) {
      for (let m = 0; m < 9; m++) {
        const np = pm[m][p], no = om[m][o];
        if (dist[np * NO + no] === d - 1) {
          moves.push({ face: (m / 3) | 0, turns: (m % 3) + 1 });
          p = np; o = no; d--;
          break;
        }
      }
    }
    return moves;
  }

  /* Giải từ 24 màu bất kỳ (mã màu 0..5). Khối được cầm thế nào cũng được:
   * góc dưới-sau-trái được coi là mốc, lời giải chỉ dùng U, R, F. */
  // Kiểm tra 24 ô góc và suy ra bảng màu (màu -> mặt) từ góc dưới-sau-trái.
  function analyze(colors) {
    const count = new Array(6).fill(0);
    for (const c of colors) {
      if (!(c >= 0 && c < 6)) return { ok: false, error: 'unfilled' };
      count[c]++;
    }
    if (count.some((n) => n !== 4)) return { ok: false, error: 'count', count };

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
    const [cD, cB, cL] = CORNER_FACELETS[7].map((f) => colors[f]);
    const map = new Array(6).fill(-1);
    map[cD] = 3; map[opposite[cD]] = 0;
    map[cL] = 4; map[opposite[cL]] = 1;
    map[cB] = 5; map[opposite[cB]] = 2;
    if (map.includes(-1)) return { ok: false, error: 'corner' };

    const cubies = toCubies(colors.map((c) => map[c]));
    if (cubies.error) return { ok: false, error: cubies.error };
    return { ok: true, map, cubies };
  }

  function solveColors(colors) {
    const a = analyze(colors);
    if (!a.ok) return a;
    const moves = solveCubies(a.cubies);
    if (!moves) return { ok: false, error: 'corner' };
    return { ok: true, moves };
  }

  function isSolved(state) {
    for (let f = 0; f < 6; f++) {
      for (let k = 1; k < 4; k++) if (state[f * 4 + k] !== state[f * 4]) return false;
    }
    return true;
  }

  function randomScramble(n) {
    const moves = [];
    let last = -1;
    while (moves.length < n) {
      const face = Math.floor(Math.random() * 3); // U, R, F là đủ để tới mọi trạng thái
      if (face === last) continue;
      last = face;
      moves.push({ face, turns: 1 + Math.floor(Math.random() * 3) });
    }
    return moves;
  }

  const api = {
    FACES, NORMALS, STICKERS, CORNERS, CORNER_FACELETS,
    solvedState, applyMove, applyAlg, parseAlg, moveToString, algToString,
    invertMove, invertAlg, analyze, solveColors, isSolved, randomScramble, buildTables,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Cube = api;
})(typeof window !== 'undefined' ? window : globalThis);
