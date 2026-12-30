import test from 'node:test';
import assert from 'node:assert/strict';
import { model, isSolved } from '../lib/cube.js';
import { exampleState, exampleSolution, fitsVideo } from '../lib/example.js';

test('khối ví dụ dùng đủ ba bước và vừa một phút', () => {
  const segs = exampleSolution();
  const count = (q) => segs.filter((g) => g.seq === q).length;
  assert.ok(isSolved(model.applyAlg(exampleState(), segs.flatMap((g) => g.moves))));
  const reps = segs.filter((g) => g.seq === 'bon').map((g) => g.reps);
  assert.ok(reps.includes(1) && reps.some((r) => r >= 3), 'bước 1 có cả lần lặp ngắn và dài');
  assert.equal(count('sune'), 2);
  assert.equal(count('doi'), 1);
  const turns = segs.flatMap((g) => g.moves).length;
  assert.ok(turns >= 45 && turns <= 85, `số nước: ${turns}`);
  assert.ok(!segs.some((g, i) => g.step === 1 && g.kind === 'turn' && segs[i + 1]?.kind === 'turn'));
  assert.ok(fitsVideo(segs));
});
