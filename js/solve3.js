/* Bộ giải 3×3 hai pha (kiểu Kociemba). Mọi bảng được suy ra từ mô hình
 * hình học trong nxn.js nên không phụ thuộc bảng tra chép tay. */
(function (root) {
  'use strict';
  const NxN = root.NxN || require('./nxn.js');
  const m3 = NxN.create(3);

  const CPOS = [[1, 1, 1], [-1, 1, 1], [-1, 1, -1], [1, 1, -1], [1, -1, 1], [-1, -1, 1], [-1, -1, -1], [1, -1, -1]];
  // UR UF UL UB DR DF DL DB FR FL BL BR
  const EPOS = [[1, 1, 0], [0, 1, 1], [-1, 1, 0], [0, 1, -1], [1, -1, 0], [0, -1, 1], [-1, -1, 0], [0, -1, -1],
    [1, 0, 1], [-1, 0, 1], [-1, 0, -1], [1, 0, -1]];
  const P = (c) => c.map((v) => v * 2);
  const CF = CPOS.map((c) => {
    const fy = m3.find(P(c), [0, c[1], 0]), fx = m3.find(P(c), [c[0], 0, 0]), fz = m3.find(P(c), [0, 0, c[2]]);
    return c[0] * c[1] * c[2] > 0 ? [fy, fx, fz] : [fy, fz, fx];
  });
  const EF = EPOS.map((e) => {
    const fs = [];
    if (e[1]) fs.push(m3.find(P(e), [0, e[1], 0]));
    if (e[2]) fs.push(m3.find(P(e), [0, 0, e[2]]));
    if (e[0]) fs.push(m3.find(P(e), [e[0], 0, 0]));
    return fs;
  });
  const CHOME = CF.map((fs) => fs.map((f) => m3.stickers[f].face));
  const EHOME = EF.map((fs) => fs.map((f) => m3.stickers[f].face));

  // Nước đi mức viên cho 6 mặt (1/4 vòng).
  const CM = [], EM = [];
  for (let f = 0; f < 6; f++) {
    const src = m3.srcOf({ face: f, turns: 1 });
    const dst = new Array(54);
    src.forEach((i, j) => { dst[i] = j; });
    const cto = [], ctw = [], eto = [], efl = [];
    for (let p = 0; p < 8; p++) {
      const j = dst[CF[p][0]];
      const q = CF.findIndex((fs) => fs.includes(j));
      cto.push(q); ctw.push(CF[q].indexOf(j));
    }
    for (let p = 0; p < 12; p++) {
      const j = dst[EF[p][0]];
      const q = EF.findIndex((fs) => fs.includes(j));
      eto.push(q); efl.push(EF[q].indexOf(j));
    }
    CM.push({ to: cto, tw: ctw });
    EM.push({ to: eto, fl: efl });
  }
  function moveCubie(c, f) {
    const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
    const a = CM[f], b = EM[f];
    for (let p = 0; p < 8; p++) { cp[a.to[p]] = c.cp[p]; co[a.to[p]] = (c.co[p] + a.tw[p]) % 3; }
    for (let p = 0; p < 12; p++) { ep[b.to[p]] = c.ep[p]; eo[b.to[p]] = c.eo[p] ^ b.fl[p]; }
    return { cp, co, ep, eo };
  }
  const identity = () => ({
    cp: [0, 1, 2, 3, 4, 5, 6, 7], co: new Array(8).fill(0),
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: new Array(12).fill(0),
  });

  /* ---------- Toạ độ ---------- */
  const fact = [1];
  for (let i = 1; i <= 12; i++) fact[i] = fact[i - 1] * i;
  const binom = (n, k) => {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
    return Math.round(r);
  };
  function permRank(a, n) {
    let idx = 0;
    for (let i = 0; i < n; i++) {
      let c = 0;
      for (let j = i + 1; j < n; j++) if (a[j] < a[i]) c++;
      idx += c * fact[n - 1 - i];
    }
    return idx;
  }
  function permUnrank(idx, n) {
    const pool = Array.from({ length: n }, (_, i) => i), out = [];
    for (let i = 0; i < n; i++) {
      const f = fact[n - 1 - i];
      out.push(pool.splice(Math.floor(idx / f), 1)[0]);
      idx %= f;
    }
    return out;
  }
  const getTwist = (c) => { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + c.co[i]; return t; };
  const getFlip = (c) => { let t = 0; for (let i = 0; i < 11; i++) t = t * 2 + c.eo[i]; return t; };
  function getSlice(c) {
    let idx = 0, k = 0;
    for (let p = 0; p < 12; p++) if (c.ep[p] >= 8) { k++; idx += binom(p, k); }
    return idx;
  }
  const getCP = (c) => permRank(c.cp, 8);
  const getEP = (c) => permRank(c.ep, 8);
  const getSP = (c) => permRank(c.ep.slice(8).map((v) => v - 8), 4);
  function setTwist(c, t) {
    let s = 0;
    for (let i = 6; i >= 0; i--) { c.co[i] = t % 3; s += c.co[i]; t = Math.floor(t / 3); }
    c.co[7] = (3 - (s % 3)) % 3;
  }
  function setFlip(c, t) {
    let s = 0;
    for (let i = 10; i >= 0; i--) { c.eo[i] = t & 1; s += c.eo[i]; t >>= 1; }
    c.eo[11] = s & 1;
  }
  function setSlice(c, idx) {
    let k = 4, a = 8, b = 0;
    for (let p = 11; p >= 0; p--) {
      if (k > 0 && idx >= binom(p, k)) { idx -= binom(p, k); k--; c.ep[p] = a++; } else c.ep[p] = b++;
    }
  }

  const N_TW = 2187, N_FL = 2048, N_SL = 495, N_P = 40320, N_SP = 24;
  const P2MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16]; // U* D* R2 L2 F2 B2
  let T = null;

  function buildMove(size, setter, getter, moves) {
    const tbl = moves.map(() => new Uint16Array(size));
    for (let i = 0; i < size; i++) {
      const base = identity();
      setter(base, i);
      for (let f = 0; f < 6; f++) {
        let c = base;
        for (let t = 0; t < 3; t++) {
          c = moveCubie(c, f);
          const k = moves.indexOf(f * 3 + t);
          if (k >= 0) tbl[k][i] = getter(c);
        }
      }
    }
    return tbl;
  }
  function buildPrune(n1, n2, mv1, mv2, start1, start2) {
    const tbl = new Int8Array(n1 * n2).fill(-1);
    const queue = new Int32Array(n1 * n2);
    let head = 0, tail = 0;
    tbl[start1 * n2 + start2] = 0;
    queue[tail++] = start1 * n2 + start2;
    const nm = mv1.length;
    while (head < tail) {
      const cur = queue[head++];
      const a = (cur / n2) | 0, b = cur % n2, d = tbl[cur] + 1;
      for (let m = 0; m < nm; m++) {
        const nxt = mv1[m][a] * n2 + mv2[m][b];
        if (tbl[nxt] < 0) { tbl[nxt] = d; queue[tail++] = nxt; }
      }
    }
    return tbl;
  }

  function init() {
    if (T) return T;
    const all = Array.from({ length: 18 }, (_, i) => i);
    const twM = buildMove(N_TW, setTwist, getTwist, all);
    const flM = buildMove(N_FL, setFlip, getFlip, all);
    const slM = buildMove(N_SL, setSlice, getSlice, all);
    const cpM = buildMove(N_P, (c, i) => { c.cp = permUnrank(i, 8); }, getCP, P2MOVES);
    const epM = buildMove(N_P, (c, i) => { c.ep = permUnrank(i, 8).concat([8, 9, 10, 11]); }, getEP, P2MOVES);
    const spM = buildMove(N_SP, (c, i) => { c.ep = [0, 1, 2, 3, 4, 5, 6, 7].concat(permUnrank(i, 4).map((v) => v + 8)); }, getSP, P2MOVES);
    const SL0 = getSlice(identity());
    T = {
      twM, flM, slM, cpM, epM, spM, SL0,
      prTS: buildPrune(N_TW, N_SL, twM, slM, 0, SL0),
      prFS: buildPrune(N_FL, N_SL, flM, slM, 0, SL0),
      prCS: buildPrune(N_P, N_SP, cpM, spM, 0, 0),
      prES: buildPrune(N_P, N_SP, epM, spM, 0, 0),
    };
    return T;
  }

  function solveCubie(start, budgetMs) {
    const t = init();
    const deadline = Date.now() + (budgetMs || 350);
    let best = null, stop = false, nodes = 0;
    const path = [];

    function phase2(d1) {
      let c = start;
      for (const m of path) for (let k = 0; k <= m % 3; k++) c = moveCubie(c, (m / 3) | 0);
      const cp0 = getCP(c), ep0 = getEP(c), sp0 = getSP(c);
      const limit = best ? best.length - 1 - d1 : 18;
      const h0 = Math.max(t.prCS[cp0 * N_SP + sp0], t.prES[ep0 * N_SP + sp0]);
      if (h0 > limit) return;
      const p2 = [];
      const lastP1 = path.length ? (path[path.length - 1] / 3) | 0 : -1;
      function dfs(cp, ep, sp, depth, last) {
        if (depth === 0) return cp === 0 && ep === 0 && sp === 0;
        if (Math.max(t.prCS[cp * N_SP + sp], t.prES[ep * N_SP + sp]) > depth) return false;
        for (let k = 0; k < 10; k++) {
          const f = (P2MOVES[k] / 3) | 0;
          if (f === last || (f % 3 === last % 3 && f < last)) continue;
          p2.push(P2MOVES[k]);
          if (dfs(t.cpM[k][cp], t.epM[k][ep], t.spM[k][sp], depth - 1, f)) return true;
          p2.pop();
        }
        return false;
      }
      for (let d = h0; d <= limit; d++) {
        if (dfs(cp0, ep0, sp0, d, lastP1)) { best = path.concat(p2); return; }
      }
    }

    function phase1(tw, fl, sl, depth, last) {
      if (stop) return;
      if (depth === 0) {
        if (tw === 0 && fl === 0 && sl === t.SL0) {
          phase2(path.length);
          if (best && (best.length <= 21 || Date.now() > deadline)) stop = true;
        }
        return;
      }
      if (Math.max(t.prTS[tw * N_SL + sl], t.prFS[fl * N_SL + sl]) > depth) return;
      if ((++nodes & 4095) === 0 && best && Date.now() > deadline) { stop = true; return; }
      for (let m = 0; m < 18; m++) {
        const f = (m / 3) | 0;
        if (f === last || (f % 3 === last % 3 && f < last)) continue;
        path.push(m);
        phase1(t.twM[m][tw], t.flM[m][fl], t.slM[m][sl], depth - 1, f);
        path.pop();
        if (stop) return;
      }
    }

    const tw0 = getTwist(start), fl0 = getFlip(start), sl0 = getSlice(start);
    for (let d1 = 0; d1 <= 20 && !stop; d1++) {
      if (best && d1 >= best.length) break;
      phase1(tw0, fl0, sl0, d1, -1);
    }
    return best.map((m) => ({ face: (m / 3) | 0, turns: (m % 3) + 1, lo: 0, hi: 0 }));
  }

  const parity = (a) => {
    let p = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[j] < a[i]) p ^= 1;
    return p;
  };

  // colors: 54 mã màu (0..5). Tâm quyết định bảng màu.
  function solve(colors, budgetMs) {
    const count = new Array(6).fill(0);
    for (const c of colors) {
      if (!(c >= 0 && c < 6)) return { ok: false, error: 'unfilled' };
      count[c]++;
    }
    if (count.some((n) => n !== 9)) return { ok: false, error: 'count', count };
    const map = new Array(6).fill(-1);
    for (let f = 0; f < 6; f++) map[colors[f * 9 + 4]] = f;
    if (map.includes(-1)) return { ok: false, error: 'center' };
    const L = colors.map((c) => map[c]);

    const c = identity();
    const seenC = new Set(), seenE = new Set();
    for (let p = 0; p < 8; p++) {
      const cols = CF[p].map((f) => L[f]);
      const ks = [0, 1, 2].filter((k) => cols[k] === 0 || cols[k] === 3);
      if (ks.length !== 1) return { ok: false, error: 'corner' };
      const k = ks[0];
      const q = CHOME.findIndex((h) => h[0] === cols[k] && h[1] === cols[(k + 1) % 3] && h[2] === cols[(k + 2) % 3]);
      if (q < 0 || seenC.has(q)) return { ok: false, error: 'corner' };
      seenC.add(q); c.cp[p] = q; c.co[p] = k;
    }
    for (let p = 0; p < 12; p++) {
      const a = L[EF[p][0]], b = L[EF[p][1]];
      let q = EHOME.findIndex((h) => h[0] === a && h[1] === b), o = 0;
      if (q < 0) { q = EHOME.findIndex((h) => h[0] === b && h[1] === a); o = 1; }
      if (q < 0 || seenE.has(q)) return { ok: false, error: 'edge' };
      seenE.add(q); c.ep[p] = q; c.eo[p] = o;
    }
    if (c.co.reduce((x, y) => x + y, 0) % 3) return { ok: false, error: 'twist' };
    if (c.eo.reduce((x, y) => x + y, 0) % 2) return { ok: false, error: 'flip' };
    if (parity(c.cp) !== parity(c.ep)) return { ok: false, error: 'parity' };
    return { ok: true, moves: solveCubie(c, budgetMs) };
  }

  const api = { model: m3, solve, init };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Solve3 = api;
})(typeof window !== 'undefined' ? window : globalThis);
