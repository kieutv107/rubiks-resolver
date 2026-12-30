import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { openScene } from '../lib/capture.js';
import { compile, describe } from '../lib/timeline.js';
import mini from './fixtures/mini-script.js';

const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex');
const one = (beat, set = {}) => ({ fps: 30, chapters: [{ id: 'c', title: 'C', step: 1, scenes: [{ id: 's', set, beats: [beat] }] }] });

test('cùng một bản mô tả cho ra cùng một ảnh, ảnh đúng kích thước', async () => {
  const scene = await openScene();
  try {
    const tl = compile(mini, new Map());
    const d = describe(tl, 2.0);
    const a = await scene.shot(d);
    await scene.shot(describe(tl, tl.duration - 3));
    const b = await scene.shot(d);
    assert.equal(sha(a), sha(b));
    assert.equal(a.toString('latin1', 1, 4), 'PNG');
    assert.deepEqual([a.readUInt32BE(16), a.readUInt32BE(20)], [1920, 1080]);
  } finally { await scene.close(); }
});
test('khung giữa nước xoay khác khung trước và sau nước đó', async () => {
  const scene = await openScene();
  try {
    const tl = compile(one({ acts: [{ wait: 0.5 }, { moves: 'R', pace: 'slow' }] }), new Map());
    const shots = [];
    for (const t of [0.2, 1.05, 1.9]) shots.push(sha(await scene.shot(describe(tl, t))));
    assert.equal(new Set(shots).size, 3);
  } finally { await scene.close(); }
});
test('trang cảnh quay không báo lỗi nào khi vẽ mọi loại khung', async () => {
  const scene = await openScene();
  try {
    const tl = compile(mini, new Map());
    for (let t = 0; t < tl.duration; t += 1.7) await scene.shot(describe(tl, t));
    assert.deepEqual(scene.errors(), []);
  } finally { await scene.close(); }
});
test('Chrome chết giữa chừng thì tự mở lại và chụp tiếp, ảnh không đổi', async () => {
  const scene = await openScene();
  try {
    const d = describe(compile(mini, new Map()), 2.0);
    const a = sha(await scene.shot(d));
    scene.crash();
    assert.equal(sha(await scene.shot(d)), a);
    assert.equal(scene.restarts(), 1);
  } finally { await scene.close(); }
});
test('thiếu phông chữ thì dừng ngay, không dựng bằng phông dự phòng', async () => {
  await assert.rejects(openScene({ font: 'Phông Không Có Thật' }), /Phông Không Có Thật/);
});
