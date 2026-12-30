import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { clipPath, missing, forget, readWav, writeWav, checkClip, durations, mix, srt, chapters } from '../lib/narration.js';

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'narr-'));
test.after(() => fs.rmSync(work, { recursive: true, force: true }));
const tone = (sec, rate = 48000) => ({ rate, samples: Int16Array.from({ length: Math.round(sec * rate) }, (_, i) => Math.round(8000 * Math.sin(i / 20))) });
const silence = (sec) => ({ rate: 48000, samples: new Int16Array(Math.round(sec * 48000)) });
const writeTone = (file, sec) => writeWav(file, tone(sec).samples);

test('đổi một chữ trong câu đọc thì chỉ câu đó bị coi là thiếu', () => {
  const a = [{ id: '1', speak: 'Xin chào' }, { id: '2', speak: 'Phải lên' }];
  a.forEach((l) => writeTone(clipPath(work, 'Hải Đăng', l.speak), 1.0));
  assert.deepEqual(missing(work, 'Hải Đăng', a), []);
  const b = [a[0], { id: '2', speak: 'Phải xuống' }];
  assert.deepEqual(missing(work, 'Hải Đăng', b).map((l) => l.id), ['2']);
  assert.equal(missing(work, 'Mai Anh', a).length, 2);
});
test('tệp im lặng hoặc quá ngắn làm dừng dựng và nêu tên câu', () => {
  assert.throws(() => checkClip({ id: 'b1.s2.3', say: 'Phải lên' }, silence(2.0)), /b1\.s2\.3.*Phải lên/);
  assert.throws(() => checkClip({ id: 'b1.s2.3', say: 'Phải lên' }, tone(0.1)), /b1\.s2\.3/);
  checkClip({ id: 'x', say: 'y' }, tone(1.0));
});
test('durations đo từng câu và từ chối câu hỏng', () => {
  const ls = [{ id: 'a', say: 'Một', speak: 'Một' }, { id: 'b', say: 'Hai', speak: 'Hai' }];
  writeTone(clipPath(work, 'V', 'Một'), 1.25); writeTone(clipPath(work, 'V', 'Hai'), 2.0);
  assert.deepEqual([...durations(work, 'V', ls)], [['a', 1.25], ['b', 2]]);
  writeWav(clipPath(work, 'V', 'Hai'), silence(2).samples);
  assert.throws(() => durations(work, 'V', ls), /b.*Hai/);
});
test('readWav từ chối sai định dạng', () => {
  const f = path.join(work, 'bad.wav');
  writeWav(f, tone(0.5, 24000).samples, 24000);
  assert.throws(() => readWav(f), /48/);
  writeWav(f, tone(0.5).samples, 48000, 2);
  assert.throws(() => readWav(f), /mono/);
  fs.writeFileSync(f, 'không phải wav');
  assert.throws(() => readWav(f), /WAV/);
});
test('mix đặt từng câu đúng chỗ và dài đúng bằng video', () => {
  const clip = path.join(work, 'one.wav'), out = path.join(work, 'mix.wav');
  writeTone(clip, 1.0);
  const tl = { duration: 6, lines: [{ id: 'a', t0: 1, t1: 2 }, { id: 'b', t0: 4, t1: 5 }, { id: 'c', t0: 5.5, t1: 5.9 }] };
  mix(tl, new Map([['a', clip], ['b', clip]]), out);
  const w = readWav(out);
  assert.equal(w.samples.length, 6 * 48000);
  assert.equal(w.samples[0.5 * 48000], 0);
  assert.notEqual(w.samples[(1.5 * 48000) | 0], 0);
  assert.equal(w.samples[3.5 * 48000], 0);
  assert.notEqual(w.samples[(4.5 * 48000) | 0], 0);
  assert.equal(w.samples[5.7 * 48000 | 0], 0);
});
test('srt và danh sách chương', () => {
  assert.equal(srt({ lines: [{ say: 'Xin chào', t0: 1, t1: 2.5 }] }), '1\n00:00:01,000 --> 00:00:02,500\nXin chào\n');
  assert.equal(srt({ lines: [{ say: 'A', t0: 0, t1: 1 }, { say: 'B', t0: 3661.25, t1: 3662 }] }),
    '1\n00:00:00,000 --> 00:00:01,000\nA\n\n2\n01:01:01,250 --> 01:01:02,000\nB\n');
  assert.equal(chapters({ chapters: [{ title: 'Mở đầu', t0: 0 }, { title: 'Bước 1', t0: 100.4 }] }), '0:00 Mở đầu\n1:40 Bước 1\n');
});
test('câu hỏng bị xoá khỏi bộ nhớ đệm để lần dựng sau tạo lại, và lỗi nêu đường dẫn', () => {
  const ls = [{ id: 'z', say: 'Ba', speak: 'Ba' }];
  const file = clipPath(work, 'V', 'Ba');
  writeWav(file, silence(2).samples);
  assert.throws(() => durations(work, 'V', ls), new RegExp(file.replace(/[.\\/]/g, '\\$&')));
  assert.deepEqual(missing(work, 'V', ls).map((l) => l.id), ['z']);
});
test('forget xoá đúng các câu được nêu để tạo lại', () => {
  const ls = [{ id: 'k1', say: 'Bốn', speak: 'Bốn' }, { id: 'k2', say: 'Năm', speak: 'Năm' }];
  ls.forEach((l) => writeTone(clipPath(work, 'V', l.speak), 1));
  forget(work, 'V', ls, ['k2']);
  assert.deepEqual(missing(work, 'V', ls).map((l) => l.id), ['k2']);
  assert.throws(() => forget(work, 'V', ls, ['khong-co']), /khong-co/);
});
