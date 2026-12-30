/* Khối bị xáo cố định, xuất hiện ở giây đầu và được giải trọn vẹn ở chương "Giải lại". */
import { model } from './cube.js';
import { solveTaught } from './taught.js';

// Tìm bằng tools/find-example.js; đổi chuỗi này thì chạy lại kiểm thử.
export const EXAMPLE_SCRAMBLE = "B2 R F' U2 L' R D2 F L' R D";

export const exampleState = () => model.applyAlg(model.solved(), model.parse(EXAMPLE_SCRAMBLE));
export const exampleSolution = () => solveTaught(exampleState());

// Điều kiện để một lời giải làm ví dụ tốt: đủ ba bước, không có góc kẹt sai chỗ ở tầng dưới.
export function fitsVideo(segs) {
  const count = (q) => segs.filter((g) => g.seq === q).length;
  const reps = segs.filter((g) => g.seq === 'bon').map((g) => g.reps);
  const turns = segs.flatMap((g) => g.moves).length;
  return reps.includes(1) && reps.some((r) => r >= 3) && count('sune') === 2 && count('doi') === 1
    && turns >= 45 && turns <= 85
    && !segs.some((g, i) => g.step === 1 && g.kind === 'turn' && segs[i + 1]?.kind === 'turn');
}
