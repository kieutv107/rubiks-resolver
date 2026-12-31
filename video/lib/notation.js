/* Ký hiệu trên màn hình: tách công thức có ngoặc thành từng ô của dải ký hiệu,
 * chữ chỉ hướng tiếng Việt cho từng nước, và đường cong chuyển động của một nước xoay. */
import { model, LESSONS } from './cube.js';

export const WORDS = {
  R: 'phải lên', "R'": 'phải xuống', R2: 'phải nửa vòng',
  U: 'trên sang trái', "U'": 'trên sang phải', U2: 'trên nửa vòng',
  F: 'trước xuôi kim', "F'": 'trước ngược kim', F2: 'trước nửa vòng',
};

// Cách chia cụm khi chiếu ba chuỗi nước của video.
export const DISPLAY = {
  bon: "(R U R' U')",
  sune: "(R U R' U R U2 R')",
  doi: "(R U R') F' (R U R' U') R' F R2 U' R'",
};

const BLOCKS = new Map(LESSONS.p2.blocks.map((b) => [model.algToString(model.parse(b.alg)), b.name]));

// "(R U R' U')×3 U2" → các nước đã trải phẳng và một ô cho mỗi nước.
export function parseStrip(alg) {
  const moves = [], tokens = [];
  let group = 0;
  const add = (part, g, block) => model.parse(part).forEach((m) => {
    moves.push(m);
    const text = model.str(m);
    tokens.push({ text, word: WORDS[text] || '', group: g, block });
  });
  const rest = String(alg).replace(/\(([^()]*)\)(?:×(\d+))?|([^\s()]+)/g, (all, inner, times, single) => {
    if (single != null) add(single, -1, null);
    else {
      const block = BLOCKS.get(model.algToString(model.parse(inner))) || null;
      for (let i = 0; i < (times ? +times : 1); i++) add(inner, group++, block);
    }
    return '';
  });
  if (rest.trim()) throw new Error('Công thức không hợp lệ: ' + alg);
  return { moves, tokens };
}

// cubic-bezier(.45, 0, .25, 1), cùng đường cong với js/view3d.js.
const X1 = 0.45, Y1 = 0, X2 = 0.25, Y2 = 1;
const bez = (t, a, b) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
export function ease(p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (bez(mid, X1, X2) < p) lo = mid; else hi = mid;
  }
  return bez((lo + hi) / 2, Y1, Y2);
}
