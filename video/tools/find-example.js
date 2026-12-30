// In ra chuỗi xáo đầu tiên có lời giải (theo cách video dạy) hợp làm ví dụ.
import { model, rng, randomMoves } from '../lib/cube.js';
import { solveTaught } from '../lib/taught.js';
import { fitsVideo } from '../lib/example.js';

for (let seed = 1; seed < 100000; seed++) {
  const moves = randomMoves(rng(seed), 11);
  const segs = solveTaught(model.applyAlg(model.solved(), moves));
  if (!fitsVideo(segs)) continue;
  // Ưu tiên lời giải ngắn và đa dạng: ba góc trắng cần số lần lặp khác nhau.
  const reps = segs.filter((g) => g.seq === 'bon').map((g) => g.reps);
  if (new Set(reps).size < 3 || reps.length !== 3 || segs.flatMap((g) => g.moves).length > 68) continue;
  console.log(`seed ${seed}: ${model.algToString(moves)}`);
  console.log(segs.map((g) => `${g.step}:${g.kind}${g.seq ? ':' + g.seq + '×' + g.reps : ''}(${model.algToString(g.moves)})`).join('\n'));
  break;
}
