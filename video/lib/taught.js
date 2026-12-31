/* Giải khối 2×2 đúng theo cách video dạy: bộ bốn cho tầng trắng, Sune kèm quy tắc đặt góc
 * trước-trái cho mặt vàng, một công thức đổi góc với đèn pha bên trái.
 * Mọi vòng lặp có giới hạn: lời dạy sai sẽ thành lỗi chứ không thành vòng lặp vô tận. */
import { model, SEQ, Y, at, WHITE, YELLOW, isSolved, yellowFaceDone, headlightFaces } from './cube.js';

const U = (k) => ({ face: 0, turns: k, lo: 0, hi: 0 });
const ALG = Object.fromEntries(Object.entries(SEQ).map(([k, v]) => [k, model.parse(v)]));
const OPP = { 1: 4, 4: 1, 2: 5, 5: 2 };
const DFR = [1, -1, 1], UFR = [1, 1, 1], UFL = [-1, 1, 1];
const CORNERS = [];
for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) CORNERS.push([x, y, z]);
const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

export function solveTaught(start) {
  let state = start.slice();
  let ids = model.stickers.map((_, i) => i);
  const segs = [];
  const fail = (why) => { throw new Error(`Cách dạy không giải được (${why}): ${start.join('')}`); };
  // Xoay cả khối giữa các chỗ được gom lại, và chỉ ghi ra khi chỗ kế tiếp thật sự cần làm gì.
  let pending = 0;
  const lookAhead = () => { state = model.apply(state, Y(1)); ids = model.apply(ids, Y(1)); pending++; };
  const settle = (keep) => {
    if (pending % 4 && keep) segs.push({ step: 1, kind: 'turn', moves: [Y(pending)] });
    else if (pending % 4) { state = model.apply(state, Y(4 - pending)); ids = model.apply(ids, Y(4 - pending)); }
    pending = 0;
  };
  const push = (step, kind, moves, extra) => {
    if (!moves.length) return;
    settle(true);
    state = model.applyAlg(state, moves);
    ids = model.applyAlg(ids, moves);
    segs.push({ step, kind, moves, ...extra });
  };
  const colors = (pos) => at(pos).map((i) => state[i]);
  const repeat = (step, seq, done, cap) => {
    let reps = 0, s = state;
    while (!done(s)) {
      if (++reps > cap) fail(`${seq} quá ${cap} lần`);
      s = model.applyAlg(s, ALG[seq]);
    }
    if (reps) push(step, 'seq', Array(reps).fill(ALG[seq]).flat(), { seq, reps });
  };
  // Số lần xoay (0..3) nhỏ nhất để điều kiện đúng.
  const turnsUntil = (move, ok) => {
    let s = state;
    for (let k = 0; k < 4; k++) {
      if (ok(s)) return k;
      s = model.apply(s, move(1));
    }
    return -1;
  };

  /* ---- Bước 1: tầng trắng ---- */
  const whiteDown = (s, pos) => s[at(pos)[0]] === WHITE;
  if (!CORNERS.some((p) => p[1] === -1 && whiteDown(state, p))) {
    const p = CORNERS.find((c) => c[1] === -1 && colors(c).includes(WHITE)) || CORNERS.find((c) => colors(c).includes(WHITE));
    const id = ids[at(p)[0]];
    const target = p[1] === 1 ? UFR : DFR;
    const here = (s2) => s2[at(target)[0]] === id;
    let k = 0, t = ids;
    while (!here(t)) { if (++k > 3) fail('không đưa được góc mốc tới chỗ'); t = model.apply(t, p[1] === 1 ? U(1) : Y(1)); }
    if (k) push(1, p[1] === 1 ? 'u' : 'turn', [p[1] === 1 ? U(k) : Y(k)]);
    repeat(1, 'bon', (s) => whiteDown(s, DFR), 5);
  }
  const anchorPos = CORNERS.find((p) => p[1] === -1 && whiteDown(state, p));
  const anchorId = ids[at(anchorPos)[0]];
  // Màu của mặt trước và mặt phải, suy từ hai màu bên của góc mốc.
  const frame = () => {
    const p = CORNERS.find((c) => ids[at(c)[0]] === anchorId);
    const [, cx, cz] = colors(p);
    return { right: p[0] === 1 ? cx : OPP[cx], front: p[2] === 1 ? cz : OPP[cz] };
  };
  // Đưa góc mốc về trước-trái, rồi xếp ba chỗ còn lại: mỗi lần là chỗ trước-phải,
  // ngay bên phải một góc trắng đã xong, đúng như lời dạy.
  const DFL = [-1, -1, 1];
  for (let k = 0; ids[at(DFL)[0]] !== anchorId; k++) { if (k > 3) fail('không đưa được góc mốc về trước-trái'); lookAhead(); }
  for (let slot = 0; slot < 3; slot++) {
    if (slot) lookAhead();
    const { right, front } = frame();
    const solved = (s) => { const [d, r, f] = at(DFR).map((i) => s[i]); return d === WHITE && r === right && f === front; };
    const want = [WHITE, right, front].sort().join();
    for (let guard = 0; !solved(state); guard++) {
      if (guard > 2) fail('không xếp được một góc trắng');
      const p = CORNERS.find((c) => colors(c).sort().join() === want);
      if (!p) fail('không tìm thấy góc cần xếp');
      if (p[1] === 1) {
        const id = ids[at(p)[0]];
        let k = 0, t = ids;
        while (t[at(UFR)[0]] !== id) { k++; t = model.apply(t, U(1)); }
        if (k) push(1, 'u', [U(k)]);
        repeat(1, 'bon', solved, 5);
      } else if (eq(p, DFR)) {
        repeat(1, 'bon', solved, 5);
      } else {
        const id = ids[at(p)[0]];
        let k = 0, t = ids;
        while (t[at(DFR)[0]] !== id) { k++; t = model.apply(t, Y(1)); }
        push(1, 'turn', [Y(k)]);
        push(1, 'seq', ALG.bon.slice(), { seq: 'bon', reps: 1, eject: true });   // đẩy góc kẹt sai chỗ lên tầng trên
        push(1, 'turn', [Y(4 - k)]);
      }
    }
  }

  settle(false);

  /* ---- Bước 2: mặt vàng ---- */
  const [uflTop, uflLeft, uflFront] = at(UFL);
  for (let n = 0; !yellowFaceDone(state); n++) {
    if (n >= 4) fail('Sune quá 4 lần');
    const up = CORNERS.filter((p) => p[1] === 1 && state[at(p)[0]] === YELLOW).length;
    const spot = up === 1 ? uflTop : up === 0 ? uflLeft : up === 2 ? uflFront : -1;
    const k = spot < 0 ? -1 : turnsUntil(U, (s) => s[spot] === YELLOW);
    if (k < 0) fail(`không đặt được góc trước-trái khi có ${up} ô vàng`);
    if (k) push(2, 'u', [U(k)]);
    push(2, 'seq', ALG.sune.slice(), { seq: 'sune', reps: 1 });
  }

  /* ---- Bước 3: đưa góc về đúng chỗ ---- */
  for (let n = 0; headlightFaces(state).length < 4; n++) {
    if (n >= 3) fail('đổi góc quá 3 lần');
    const count = headlightFaces(state).length;
    if (count === 1) {
      const k = turnsUntil(U, (s) => headlightFaces(s)[0] === 4);
      if (k) push(3, 'u', [U(k)]);
    } else if (count !== 0) fail(`${count} mặt có đèn pha`);
    push(3, 'seq', ALG.doi.slice(), { seq: 'doi', reps: 1 });
  }
  const k = turnsUntil(U, isSolved);
  if (k < 0) fail('không khớp được tầng trên');
  if (k) push(3, 'u', [U(k)]);
  return segs;
}
