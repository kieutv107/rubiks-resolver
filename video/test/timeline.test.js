import test from 'node:test';
import assert from 'node:assert/strict';
import { model, SEQ, isSolved } from '../lib/cube.js';
import { ease, parseStrip, WORDS } from '../lib/notation.js';
import { validate, compile, describe, lines, estimate } from '../lib/timeline.js';
import mini from './fixtures/mini-script.js';

const script = (beat = {}, set = {}, expect) => ({ fps: 30, chapters: [{ id: 'c', title: 'C', step: 0, scenes: [{ id: 's', set, beats: [beat], expect }] }] });

test('nhịp dài bằng cái dài hơn giữa lời đọc và hành động, cộng khoảng nghỉ', () => {
  const tl = compile(script({ say: 'a', acts: [{ wait: 3 }] }), new Map([['c.s.0', 1]]));
  assert.equal(tl.duration, 3.35);
  const tl2 = compile(script({ say: 'a', acts: [{ wait: 1 }] }), new Map([['c.s.0', 5]]));
  assert.equal(tl2.duration, 5.35);
  assert.deepEqual(tl2.lines, [{ id: 'c.s.0', say: 'a', t0: 0, t1: 5 }]);
});
test("sync 'after' xếp hành động sau lời đọc", () => {
  const tl = compile(script({ say: 'a', sync: 'after', acts: [{ wait: 2 }] }), new Map([['c.s.0', 1.5]]));
  assert.equal(tl.duration, 3.85);
});
test('giữa một nước, ô chưa đổi và góc xoay là nửa đường', () => {
  const tl = compile(script({ acts: [{ moves: 'R', pace: 'slow' }] }), new Map());
  const d = describe(tl, 0.55);
  assert.deepEqual(d.stickers, model.solved());
  assert.deepEqual([d.motion.face, d.motion.lo, d.motion.hi], [1, 0, 0]);
  assert.ok(Math.abs(d.motion.quarters - ease(0.5)) < 1e-9);
  assert.equal(d.strip.active, 0);
  assert.deepEqual(describe(tl, 1.2).stickers, model.apply(model.solved(), model.parse('R')[0]));
  assert.equal(describe(tl, 1.2).motion, null);
  assert.equal(describe(tl, 1.2).strip.done, 1);
});
test('nước ngược chiều có quarters âm, nước nửa vòng đi tới 2', () => {
  const q = (alg) => describe(compile(script({ acts: [{ moves: alg, pace: 'slow' }] }), new Map()), 1.0999).motion.quarters;
  assert.ok(q("R'") < -0.99 && q('R2') > 1.98);
});
test('xoay cả khối là chuyển động của cả hai lớp', () => {
  const tl = compile(script({ acts: [{ turn: "y'", pace: 'normal' }] }), new Map());
  const m = describe(tl, 0.3).motion;
  assert.deepEqual([m.face, m.lo, m.hi], [0, 0, 1]);
  assert.ok(m.quarters < 0);
  assert.ok(isSolved(describe(tl, 0.65).stickers));
});
test('lớp xám đi theo mảnh', () => {
  const tl = compile(script({ acts: [{ moves: 'R', pace: 'blitz' }] }, { mask: { only: ['UFR'] } }), new Map());
  const before = describe(tl, 0).stickers, after = describe(tl, 1).stickers;
  assert.equal(before.filter((c) => c !== 6).length, 3);
  assert.equal(after.filter((c) => c !== 6).length, 3);
  assert.notDeepEqual(before, after);
});
test('thẻ tạm dừng đứng hình đúng 4 giây', () => {
  const tl = compile(script({ acts: [{ card: 'pause' }] }), new Map());
  assert.equal(describe(tl, 3.9).card.text, 'Tạm dừng. Khối của bạn phải giống thế này.');
  assert.equal(describe(tl, 4.1).card, null);
  assert.equal(tl.duration, 4.35);
});
test('describe là hàm thuần: gọi hai lần cho cùng kết quả, và không chứa thời điểm', () => {
  const tl = compile(mini, new Map());
  for (let f = 0; f < tl.frames; f += 7) assert.deepEqual(describe(tl, f / 30), describe(tl, f / 30));
  assert.ok(!('t' in describe(tl, 1)));
  assert.equal(tl.frames, Math.ceil(tl.duration * 30));
});
test('replay giải xong khối ví dụ và báo đúng bước đang làm', () => {
  const tl = compile(script({ acts: [{ replay: 'example', pace: 'fast' }] }, { state: 'example' }), new Map());
  assert.ok(isSolved(describe(tl, tl.duration).stickers));
  assert.equal(describe(tl, 0.1).chapter.step, 1);
  assert.equal(describe(tl, tl.duration - 0.5).chapter.step, 3);
});
test('mũi tên của công thức đổi góc chỉ đúng một cặp góc đổi chỗ', () => {
  const tl = compile(script({}, { top: { arrows: SEQ.doi } }), new Map());
  const arrows = describe(tl, 0).top.arrows;
  assert.equal(arrows.length, 1); assert.equal(arrows[0][2], true);
});
test('khối ví dụ thu nhỏ và chương', () => {
  const tl = compile(mini, new Map());
  const first = describe(tl, 0), last = describe(tl, tl.duration);
  assert.equal(first.thumb, null);
  assert.deepEqual([first.chapter.index, first.chapter.title], [0, 'Chương A']);
  assert.deepEqual([last.chapter.index, last.chapter.step], [1, 2]);
  assert.equal(tl.chapters.length, 2); assert.equal(tl.chapters[0].t0, 0);
  const tap = describe(tl, tl.chapters[1].t0 - 1);
  assert.equal(tap.thumb.length, 24); assert.ok(!isSolved(tap.thumb));
});
test('lines đánh mã theo chương, cảnh, nhịp; speak mặc định bằng say', () => {
  const s = script({ say: 'Vào trang web', speak: 'vào trang quép' });
  assert.deepEqual(lines(s), [{ id: 'c.s.0', say: 'Vào trang web', speak: 'vào trang quép' }]);
  assert.equal(lines(script({ say: 'a' }))[0].speak, 'a');
  assert.equal(lines(script({}))[0], undefined);
  assert.equal(estimate('1234567890'), 0.9);
});
test('dải ký hiệu: cụm, lặp, tên cụm, chữ chỉ hướng', () => {
  const { moves, tokens } = parseStrip("(R U R' U')×2 U2");
  assert.equal(moves.length, 9);
  assert.deepEqual(tokens.map((t) => t.group), [0, 0, 0, 0, 1, 1, 1, 1, -1]);
  assert.equal(tokens[0].block, 'Bộ bốn phải'); assert.equal(tokens[8].block, null);
  assert.deepEqual([tokens[0].text, tokens[0].word, tokens[2].word, tokens[8].word], ['R', 'phải lên', 'phải xuống', 'trên nửa vòng']);
  assert.equal(WORDS["F'"], 'trước ngược kim');
  assert.ok(Math.abs(ease(0)) < 1e-9 && Math.abs(ease(1) - 1) < 1e-9 && ease(0.5) > 0.5 && ease(0.25) < 0.25);
});
test('validate báo lỗi kèm mã cảnh', () => {
  const bad = (patch, re) => assert.throws(() => validate(script(patch.beat || {}, patch.set || {})), re);
  bad({ beat: { acts: [{ moves: 'R X' }] } }, /c\.s.*X/);
  bad({ set: { mask: { only: ['UFX'] } } }, /c\.s.*UFX/);
  bad({ set: { mask: 'nope' } }, /c\.s.*nope/);
  bad({ beat: { acts: [{ moves: 'R', pace: 'warp' }] } }, /c\.s.*warp/);
  bad({ beat: { acts: [{ fly: 1 }] } }, /c\.s/);
  bad({ set: { state: 'liquid' } }, /c\.s.*liquid/);
});
test('validate bắt lời nói sai về khối', () => {
  assert.throws(() => validate(script({ acts: [{ moves: "R U R' U'" }] }, {}, 'sameAsStart')), /c\.s.*sameAsStart/);
  assert.throws(() => validate(script({}, {}, 'tidy')), /c\.s.*tidy/);
  validate(mini);
});

/* ---- Những thứ kịch bản thật cần thêm ---- */
test('trạng thái đầu cảnh nhận cả phép xoay cả khối', () => {
  const tl = compile(script({ acts: [{ turn: 'y', pace: 'blitz' }, { moves: "U2 (R U R' U')", pace: 'blitz' }] }, { state: { undo: "y U2 (R U R' U')" } }), new Map());
  assert.deepEqual(describe(tl, tl.duration).stickers, model.solved());
  assert.notDeepEqual(describe(tl, 0).stickers, model.solved());
});
test('thẻ tạm dừng nhận lời riêng', () => {
  const tl = compile(script({ acts: [{ card: 'pause', text: 'Tạm dừng. Thử sáu lần.' }] }), new Map());
  assert.equal(describe(tl, 1).card.text, 'Tạm dừng. Thử sáu lần.');
});
test('một nhịp xoay một đoạn của công thức nhưng dải ký hiệu vẫn là cả công thức', () => {
  const of = "(R U R') U (R U2 R')";
  const tl = compile(script({ acts: [{ moves: "R U2 R'", of, at: 4, pace: 'slow' }] }, { state: { undo: "R U2 R'" } }), new Map());
  const d = describe(tl, 0.5);
  assert.equal(d.strip.tokens.length, 7);
  assert.equal(d.strip.active, 4); assert.equal(d.strip.done, 4);
  assert.deepEqual(describe(tl, tl.duration).stickers, model.solved());
  assert.throws(() => compile(script({ acts: [{ moves: 'R U', of, at: 4 }] }), new Map()), /c\.s.*không khớp/);
});
test('replay từng bước một', () => {
  const beat = { acts: [{ replay: 'example', step: 1, pace: 'blitz' }] };
  const tl = compile(script(beat, { state: 'example' }), new Map());
  const end = describe(tl, tl.duration).stickers;
  assert.ok(!isSolved(end));
  assert.ok([12, 13, 14, 15].every((i) => end[i] === 3));
  const all = compile(script({ acts: [1, 2, 3].map((step) => ({ replay: 'example', step, pace: 'blitz' })) }, { state: 'example' }), new Map());
  assert.ok(isSolved(describe(all, all.duration).stickers));
});
test('khoảng nghỉ mặc định của cả kịch bản', () => {
  const s = script({ acts: [{ wait: 1 }] });
  s.gap = 0.6;
  assert.equal(compile(s, new Map()).duration, 1.6);
});
