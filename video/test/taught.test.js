import test from 'node:test';
import assert from 'node:assert/strict';
import { model, SEQ, isSolved, whiteLayerDone, yellowFaceDone, headlights, rng, randomState, corner, Y } from '../lib/cube.js';
import { solveTaught } from '../lib/taught.js';

const states = Array.from({ length: 3000 }, ((r) => () => randomState(r))(rng(20261230)));
const run = (s, segs) => model.applyAlg(s, segs.flatMap((g) => g.moves));

test('giải được mọi khối trong 3000 khối ngẫu nhiên', () => {
  for (const s of states) assert.ok(isSolved(run(s, solveTaught(s))));
});
test('bước 1 chỉ dùng bộ bốn, mỗi lần lặp từ 1 đến 5', () => {
  for (const s of states) for (const g of solveTaught(s).filter((g) => g.step === 1 && g.kind === 'seq')) {
    assert.equal(g.seq, 'bon'); assert.ok(g.reps >= 1 && g.reps <= 5);
  }
});
test('góc trắng ở trên chỗ của nó cần 1, 3 hoặc 5 lần; góc xoắn tại chỗ cần 2 hoặc 4', () => {
  for (const [undo, need] of [[5, 1], [3, 3], [1, 5], [4, 2], [2, 4]]) {
    const s = model.applyAlg(model.solved(), model.parse(Array(undo).fill(SEQ.bon).join(' ')));
    const segs = solveTaught(s).filter((g) => g.step === 1 && g.kind === 'seq');
    assert.equal(segs.length, 1); assert.equal(segs[0].reps, need);
  }
});
test('sau bước 1 tầng trắng xong, sau bước 2 mặt vàng xong', () => {
  for (const s of states.slice(0, 500)) {
    const segs = solveTaught(s);
    assert.ok(whiteLayerDone(run(s, segs.filter((g) => g.step === 1))));
    assert.ok(yellowFaceDone(run(s, segs.filter((g) => g.step <= 2))));
  }
});
test('bước 2 cần nhiều nhất 3 lần Sune, bước 3 cần nhiều nhất 2 lần đổi góc', () => {
  for (const s of states) {
    const segs = solveTaught(s);
    assert.ok(segs.filter((g) => g.seq === 'sune').length <= 3);
    assert.ok(segs.filter((g) => g.seq === 'doi').length <= 2);
  }
});
test('bộ bốn lặp sáu lần thì khối trở lại như cũ', () => {
  const s = states[0];
  assert.deepEqual(model.applyAlg(s, model.parse(Array(6).fill(SEQ.bon).join(' '))), s);
});
test('không có đèn pha: làm đổi góc một lần thì có đúng một mặt có đèn pha', () => {
  const s = states.map((x) => run(x, solveTaught(x).filter((g) => g.step <= 2))).find((x) => headlights(x) === 0);
  assert.equal(headlights(model.applyAlg(s, model.parse(SEQ.doi))), 1);
});
test('tên góc và phép xoay cả khối', () => {
  const s = model.solved();
  assert.deepEqual(corner('UFR').map((i) => s[i]), [0, 2, 1]);
  assert.deepEqual(corner('DBL').map((i) => s[i]), [3, 5, 4]);
  assert.throws(() => corner('UFX'), /UFX/);
  assert.ok(isSolved(model.apply(s, Y(1))));
  assert.notDeepEqual(model.apply(s, Y(1)), s);
});
test('góc mốc được đưa về trước-trái trước khi xếp góc trắng đầu tiên', () => {
  const DFL_DOWN = corner('DFL')[0], bottom = ['DFR', 'DFL', 'DBR', 'DBL'].map((n) => corner(n)[0]);
  let checked = 0;
  for (const s0 of states.slice(0, 800)) {
    if (!bottom.some((i) => s0[i] === 3)) continue;   // chưa có góc mốc: bộ bốn đầu tiên là để tạo góc mốc
    let s = s0;
    const segs = solveTaught(s0);
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i];
      if (g.step === 1 && g.kind === 'seq') {
        // khi đẩy một góc kẹt sai chỗ lên, khối tạm quay đi nên không kiểm
        if (!g.eject) { assert.equal(s[DFL_DOWN], 3, 'góc trước-trái phải là góc trắng đã xong'); checked++; }
        break;
      }
      s = model.applyAlg(s, g.moves);
    }
  }
  assert.ok(checked > 300);
});
