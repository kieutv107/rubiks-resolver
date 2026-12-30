/* Khối 2×2 cho công cụ dựng video: nạp mô hình của trang web và thêm các phép kiểm trạng thái. */
import { createRequire } from 'node:module';
import path from 'node:path';
import { REPO_ROOT } from './paths.js';

const require = createRequire(import.meta.url);
export const NxN = require(path.join(REPO_ROOT, 'js/nxn.js'));
export const LESSONS = require(path.join(REPO_ROOT, 'js/lessons.js'));
export const model = NxN.create(2);

export const WHITE = 3, YELLOW = 0, GRAY = 6;
export const SEQ = {
  bon: "R U R' U'",
  sune: "R U R' U R U2 R'",
  doi: "R U R' F' R U R' U' R' F R2 U' R'",
};

// Xoay cả khối quanh trục dọc, cùng chiều với nước U.
export const Y = (k) => ({ face: 0, turns: ((k % 4) + 4) % 4, lo: 0, hi: 1 });

const AXIS = { U: [1, 1], D: [1, -1], R: [0, 1], L: [0, -1], F: [2, 1], B: [2, -1] };
// Vị trí và ba ô của một góc; tên là ba chữ mặt, ô đầu thuộc mặt đứng đầu tên.
export function cornerPos(name) {
  const pos = [0, 0, 0];
  for (const ch of String(name)) {
    if (!AXIS[ch]) throw new Error('Tên góc không hợp lệ: ' + name);
    pos[AXIS[ch][0]] = AXIS[ch][1];
  }
  if (String(name).length !== 3 || pos.includes(0)) throw new Error('Tên góc không hợp lệ: ' + name);
  return pos;
}
export function corner(name) {
  const pos = cornerPos(name);
  return [...name].map((ch) => {
    const n = [0, 0, 0];
    n[AXIS[ch][0]] = AXIS[ch][1];
    return model.find(pos, n);
  });
}
// Ba ô của góc tại vị trí pos, theo thứ tự: ô trên/dưới, ô trái/phải, ô trước/sau.
export const at = (pos) => [model.find(pos, [0, pos[1], 0]), model.find(pos, [pos[0], 0, 0]), model.find(pos, [0, 0, pos[2]])];

const faceIdx = (f) => [0, 1, 2, 3].map((i) => f * 4 + i);
const same = (state, idx) => idx.every((i) => state[i] === state[idx[0]]);
const SIDES = [1, 2, 4, 5];
const sideRow = (f, y) => faceIdx(f).filter((i) => model.stickers[i].pos[1] === y);

export const isSolved = (state) => [0, 1, 2, 3, 4, 5].every((f) => same(state, faceIdx(f)));
export const whiteLayerDone = (state) => faceIdx(3).every((i) => state[i] === WHITE) && SIDES.every((f) => same(state, sideRow(f, -1)));
export const yellowFaceDone = (state) => faceIdx(0).every((i) => state[i] === YELLOW);
export const headlightFaces = (state) => SIDES.filter((f) => same(state, sideRow(f, 1)));
export const headlights = (state) => headlightFaces(state).length;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function randomMoves(rand, len = 30) {
  const moves = [];
  let last = -1;
  while (moves.length < len) {
    const face = Math.floor(rand() * 6);
    if (face === last) continue;
    last = face;
    moves.push({ face, turns: 1 + Math.floor(rand() * 3), lo: 0, hi: 0 });
  }
  return moves;
}
export const randomState = (rand) => model.applyAlg(model.solved(), randomMoves(rand));
