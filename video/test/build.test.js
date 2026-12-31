import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { checkDuration } from '../build.js';
import { encode, openScene, probe } from '../lib/capture.js';
import { compile, describe, lines, estimate } from '../lib/timeline.js';
import { VIDEO_ROOT } from '../lib/paths.js';
import mini from './fixtures/mini-script.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const run = (args) => promisify(execFile)(process.execPath, args, { cwd: VIDEO_ROOT, maxBuffer: 1 << 24 });

test('thời lượng ngoài 9–12 phút bị từ chối', () => {
  assert.throws(() => checkDuration(539), /9/);
  assert.throws(() => checkDuration(721), /12/);
  checkDuration(600);
  checkDuration(30, { draft: true });
});
test('dựng nháp kịch bản mẫu ra tệp mp4 đúng độ dài, không để lại tệp dở', async () => {
  await run(['build.js', '--draft', '--script', 'test/fixtures/mini-script.js', '--out', tmp]);
  const tl = compile(mini, new Map(lines(mini).map((l) => [l.id, estimate(l.speak)])));
  const info = await probe(path.join(tmp, 'rubik-2x2-draft.mp4'));
  assert.ok(Math.abs(info.duration - tl.duration) < 0.1, `${info.duration} so với ${tl.duration}`);
  assert.deepEqual([info.width, info.height, info.fps], [1920, 1080, 30]);
  assert.ok(info.audio, 'có rãnh âm thanh');
  assert.deepEqual(fs.readdirSync(tmp).filter((f) => f.endsWith('.part')), []);
  assert.match(fs.readFileSync(path.join(tmp, 'rubik-2x2-draft.srt'), 'utf8'), /^1\n00:00:00,000 --> /);
});
test('--frames ghi đúng các khung được yêu cầu, hai lần cho cùng tệp', async () => {
  const args = ['build.js', '--draft', '--script', 'test/fixtures/mini-script.js', '--out', tmp, '--frames', '2,10.5'];
  await run(args);
  const read = () => fs.readdirSync(path.join(tmp, 'frames')).sort().map((f) => [f, fs.readFileSync(path.join(tmp, 'frames', f)).toString('base64').length]);
  const first = read();
  assert.deepEqual(first.map((x) => x[0]), ['0002.000.png', '0010.500.png']);
  const bytes = first.map((x) => fs.readFileSync(path.join(tmp, 'frames', x[0])));
  await run(args);
  first.forEach((x, i) => assert.ok(bytes[i].equals(fs.readFileSync(path.join(tmp, 'frames', x[0])))));
});
test('ffmpeg lỗi thì không còn tệp .part và không có tệp mp4', async () => {
  const outPath = path.join(tmp, 'broken.mp4');
  const tl = compile({ fps: 30, chapters: [{ id: 'c', title: 'C', step: 0, scenes: [{ id: 's', beats: [{ acts: [{ wait: 0.2 }] }] }] }] });
  const scene = await openScene();
  try {
    await assert.rejects(encode({ timeline: tl, describe, scene, audioPath: '/khong/co.wav', outPath }));
  } finally { await scene.close(); }
  assert.equal(fs.existsSync(outPath), false);
  assert.equal(fs.existsSync(outPath + '.part'), false);
});
test('trang cảnh quay báo lỗi thì không ra tệp mp4', async () => {
  const outPath = path.join(tmp, 'page-error.mp4'), wav = path.join(tmp, 'sil.wav');
  const { writeWav } = await import('../lib/narration.js');
  writeWav(wav, new Int16Array(48000));
  const tl = compile({ fps: 30, chapters: [{ id: 'c', title: 'C', step: 0, scenes: [{ id: 's', beats: [{ acts: [{ wait: 0.2 }] }] }] }] });
  const real = await openScene();
  try {
    const scene = { shot: (d) => real.shot(d), errors: () => ['ReferenceError: hỏng'] };
    await assert.rejects(encode({ timeline: tl, describe, scene, audioPath: wav, outPath }), /hỏng/);
  } finally { await real.close(); }
  assert.equal(fs.existsSync(outPath), false);
  assert.equal(fs.existsSync(outPath + '.part'), false);
});
test('video được gắn nhãn màu BT.709', async () => {
  assert.equal((await probe(path.join(tmp, 'rubik-2x2-draft.mp4'))).bt709, true);
});
test('dựng bị ngắt (SIGTERM) thì không để lại tệp .part', async () => {
  const dir = path.join(tmp, 'killed');
  const { spawn } = await import('node:child_process');
  const child = spawn(process.execPath, ['build.js', '--draft', '--script', 'test/fixtures/mini-script.js', '--out', dir], { cwd: VIDEO_ROOT, stdio: 'ignore' });
  const part = path.join(dir, 'rubik-2x2-draft.mp4.part');
  for (let i = 0; i < 200 && !fs.existsSync(part); i++) await new Promise((r) => setTimeout(r, 100));
  assert.ok(fs.existsSync(part), 'tệp .part phải xuất hiện trong lúc dựng');
  child.kill('SIGTERM');
  await new Promise((r) => child.on('close', r));
  assert.deepEqual(fs.readdirSync(dir).filter((f) => /\.mp4/.test(f)), []);
});
