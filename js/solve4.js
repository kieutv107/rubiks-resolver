/* Bộ giải 4×4 theo phương pháp rút gọn, đúng trình tự người học làm:
 *   1. gom tâm  2. ghép cạnh  3. giải như 3×3 (kèm xử lý parity).
 * Lời giải không ngắn nhất nhưng luôn đúng và chia thành từng giai đoạn. */
(function (root) {
  'use strict';
  const NxN = root.NxN || require('./nxn.js');
  const Cube = root.Cube || require('./cube.js');
  const Solve3 = root.Solve3 || require('./solve3.js');
  const m4 = NxN.create(4);
  const S = m4.stickers;

  /* ---------- Tâm ---------- */
  const cIdx = [];
  S.forEach((s, i) => { if (s.type === 'center') cIdx.push(i); });
  const cOf = new Map(cIdx.map((i, a) => [i, a]));
  const MOVES = [];
  for (let f = 0; f < 6; f++) for (let w = 0; w < 2; w++) for (let t = 1; t <= 3; t++) MOVES.push({ face: f, turns: t, lo: 0, hi: w });
  const TAB = MOVES.map((m) => {
    const src = m4.srcOf(m);
    const dst = new Array(24);
    cIdx.forEach((j, b) => { dst[cOf.get(src[j])] = b; });
    return [0, 1, 2].map((byte) => {
      const t = new Int32Array(256);
      for (let v = 0; v < 256; v++) {
        let out = 0;
        for (let k = 0; k < 8; k++) if (v & (1 << k)) out |= 1 << dst[byte * 8 + k];
        t[v] = out;
      }
      return t;
    });
  });
  const moveMask = (id, mask) => TAB[id][0][mask & 255] | TAB[id][1][(mask >> 8) & 255] | TAB[id][2][mask >>> 16];
  const ids = (pred) => MOVES.map((m, i) => (pred(m) ? i : -1)).filter((i) => i >= 0);
  const STAGES = [
    { colors: [0, 3], faces: [0, 3], moves: ids(() => true) },
    { colors: [1, 4], faces: [1, 4], moves: ids((m) => !m.hi || m.face % 3 === 0 || m.turns === 2) },
    { colors: [0, 1, 2], faces: [0, 1, 2], moves: ids((m) => !m.hi || m.turns === 2) },
  ];
  let dist = null, queue = null;

  function solveCenters(state) {
    if (!dist) { dist = new Uint8Array(1 << 24); queue = new Int32Array(800000); }
    const out = [];
    for (const st of STAGES) {
      let goal = 0, mask = 0;
      cIdx.forEach((i, a) => {
        if (st.faces.includes(S[i].face)) goal |= 1 << a;
        if (st.colors.includes(state[i])) mask |= 1 << a;
      });
      dist.fill(255);
      let head = 0, tail = 0;
      dist[goal] = 0;
      queue[tail++] = goal;
      while (head < tail && dist[mask] === 255) {
        const cur = queue[head++], d = dist[cur] + 1;
        for (const id of st.moves) {
          const nx = moveMask(id, cur);
          if (dist[nx] === 255) { dist[nx] = d; queue[tail++] = nx; }
        }
      }
      // BFS đi ngược từ đích nên phải dùng nước nghịch đảo khi đi xuôi; tập nước đóng với nghịch đảo.
      let d = dist[mask];
      if (d === 255) return null;
      while (d > 0) {
        let moved = false;
        for (const id of st.moves) {
          const nx = moveMask(id, mask);
          if (dist[nx] === d - 1) {
            out.push(MOVES[id]);
            state = m4.apply(state, MOVES[id]);
            mask = nx; d--; moved = true;
            break;
          }
        }
        if (!moved) return null;
      }
    }
    return { state, moves: out };
  }

  /* ---------- Cạnh ---------- */
  const slotKey = (p) => p.join(',');
  const slots = [];
  const slotOf = new Map();
  S.forEach((s, i) => {
    if (s.type !== 'edge') return;
    const k = slotKey(s.pos);
    if (!slotOf.has(k)) { slotOf.set(k, slots.length); slots.push({ pos: s.pos, st: [] }); }
    slots[slotOf.get(k)].st.push(i);
  });
  const stickerSlot = new Map();
  slots.forEach((sl, a) => sl.st.forEach((i) => stickerSlot.set(i, a)));
  const MATE = slots.map((sl) => slotOf.get(slotKey(sl.pos.map((v) => (Math.abs(v) === 1 ? -v : v)))));
  // Thứ tự chuẩn của hai ô trong một cánh (bất biến khi xoay khối).
  slots.forEach((sl) => {
    const [i1, i2] = sl.st;
    const n1 = S[i1].normal, n2 = S[i2].normal;
    const cross = [n1[1] * n2[2] - n1[2] * n2[1], n1[2] * n2[0] - n1[0] * n2[2], n1[0] * n2[1] - n1[1] * n2[0]];
    const d = sl.pos.map((v) => (Math.abs(v) === 1 ? v : 0));
    if (cross[0] * d[0] + cross[1] * d[1] + cross[2] * d[2] < 0) sl.st = [i2, i1];
  });
  function slotPerm(moves) {
    let st = Array.from({ length: m4.n }, (_, i) => i);
    st = m4.applyAlg(st, moves);
    const dst = new Array(24);
    st.forEach((i, j) => { if (stickerSlot.has(i) && i === slots[stickerSlot.get(i)].st[0]) dst[stickerSlot.get(i)] = stickerSlot.get(j); });
    return dst;
  }
  const OUTER = [];
  for (let f = 0; f < 6; f++) for (let t = 1; t <= 3; t++) OUTER.push({ face: f, turns: t, lo: 0, hi: 0 });
  const OUTER_PERM = OUTER.map((m) => slotPerm([m]));
  const PAIR_ALG = m4.parse("Uw' R U R' F R' F' R Uw");
  const PAIR_PERM = slotPerm(PAIR_ALG);
  const GOAL = new Set();
  for (let p = 0; p < 24; p++) for (let q = 0; q < 24; q++) {
    if (p !== q && MATE[p] !== q && MATE[PAIR_PERM[p]] === PAIR_PERM[q]) GOAL.add(p * 24 + q);
  }

  function isPaired(state, a) {
    const b = MATE[a];
    return slots[a].st.every((i) => {
      const j = slots[b].st.find((x) => S[x].face === S[i].face);
      return state[i] === state[j];
    });
  }
  const wingKey = (state, a) => slots[a].st.map((i) => state[i]).sort().join('');

  // BFS trên (vị trí cánh a, vị trí cánh b) với các nước lớp ngoài.
  function findSetup(pa, pb, maxLen) {
    const start = pa * 24 + pb;
    if (GOAL.has(start)) return [];
    const prev = new Map([[start, null]]);
    let frontier = [start];
    for (let depth = 1; depth <= maxLen && frontier.length; depth++) {
      const next = [];
      for (const cur of frontier) {
        const p = (cur / 24) | 0, q = cur % 24;
        for (let m = 0; m < 18; m++) {
          const nx = OUTER_PERM[m][p] * 24 + OUTER_PERM[m][q];
          if (prev.has(nx)) continue;
          prev.set(nx, { from: cur, m });
          if (GOAL.has(nx)) {
            const setup = [];
            for (let c = nx; prev.get(c); c = prev.get(c).from) setup.unshift(OUTER[prev.get(c).m]);
            return setup;
          }
          next.push(nx);
        }
      }
      frontier = next;
    }
    return null;
  }

  function pairEdges(state) {
    const out = [];
    for (let guard = 0; guard < 40; guard++) {
      const open = [];
      for (let a = 0; a < 24; a++) if (!isPaired(state, a)) open.push(a);
      if (!open.length) return { state, moves: out };
      // Thử mọi cánh chưa ghép, chọn cặp cần ít nước chuẩn bị nhất.
      let setup = null;
      for (const pa of open) {
        const k = wingKey(state, pa);
        const pb = open.find((a) => a !== pa && wingKey(state, a) === k);
        if (pb === undefined) return null;
        const s = findSetup(pa, pb, setup ? setup.length - 1 : 99);
        if (s) setup = s;
      }
      if (!setup) return null;
      const seq = setup.concat(PAIR_ALG);
      state = m4.applyAlg(state, seq);
      out.push(...seq);
    }
    return null;
  }

  /* ---------- Giai đoạn 3×3 ---------- */
  const OLL_PARITY = m4.parse("2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2");
  const PLL_PARITY = m4.parse('2R2 U2 2R2 Uw2 2R2 2U2');
  const R3 = [0, 1, 3];
  function to3(state) {
    const out = [];
    for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(state[f * 16 + R3[r] * 4 + R3[c]]);
    return out;
  }
  function finish3(state) {
    const out = [];
    let parity = 0;
    for (let guard = 0; guard < 4; guard++) {
      const r = Solve3.solve(to3(state));
      if (r.ok) return { moves: out.concat(r.moves), parity };
      const fix = r.error === 'flip' ? OLL_PARITY : r.error === 'parity' ? PLL_PARITY : null;
      if (!fix) return null;
      state = m4.applyAlg(state, fix);
      out.push(...fix);
      parity += fix.length;
    }
    return null;
  }

  function validate(colors) {
    const count = new Array(6).fill(0);
    for (const c of colors) {
      if (!(c >= 0 && c < 6)) return { ok: false, error: 'unfilled' };
      count[c]++;
    }
    if (count.some((n) => n !== 16)) return { ok: false, error: 'count', count };
    const corner = [];
    for (let f = 0; f < 6; f++) for (const r of [0, 3]) for (const c of [0, 3]) corner.push(colors[f * 16 + r * 4 + c]);
    const a = Cube.analyze(corner);
    if (!a.ok) return { ok: false, error: a.error === 'count' ? 'corner' : a.error };
    const L = colors.map((c) => a.map[c]);
    const cc = new Array(6).fill(0);
    cIdx.forEach((i) => cc[L[i]]++);
    if (cc.some((n) => n !== 4)) return { ok: false, error: 'center' };
    const seen = new Set();
    for (const sl of slots) {
      const x = L[sl.st[0]], y = L[sl.st[1]];
      if (x === y || x % 3 === y % 3 || seen.has(x * 6 + y)) return { ok: false, error: 'edge' };
      seen.add(x * 6 + y);
    }
    return { ok: true, letters: L };
  }

  function solve(colors) {
    const v = validate(colors);
    if (!v.ok) return v;
    const c = solveCenters(v.letters);
    if (!c) return { ok: false, error: 'unsolvable' };
    const e = pairEdges(c.state);
    if (!e) return { ok: false, error: 'unsolvable' };
    const f = finish3(e.state);
    if (!f) return { ok: false, error: 'unsolvable' };
    const parts = [m4.simplify(c.moves), m4.simplify(e.moves), m4.simplify(f.moves)];
    const moves = m4.simplify(parts[0].concat(parts[1], parts[2]));
    if (!m4.isSolved(m4.applyAlg(colors, moves))) return { ok: false, error: 'unsolvable' };
    return {
      ok: true, moves,
      phases: [
        { name: 'gom tâm', count: parts[0].length },
        { name: 'ghép cạnh', count: parts[1].length },
        { name: f.parity ? 'giải như 3×3, có sửa parity' : 'giải như 3×3', count: parts[2].length },
      ],
    };
  }

  const api = { model: m4, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Solve4 = api;
})(typeof window !== 'undefined' ? window : globalThis);
