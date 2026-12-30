import test from 'node:test';
import assert from 'node:assert/strict';
import { model, SEQ } from '../lib/cube.js';
import { parseStrip } from '../lib/notation.js';
import { validate, compile, lines, estimate } from '../lib/timeline.js';
import script from '../script/script.js';

const est = () => compile(script, new Map(lines(script).map((l) => [l.id, estimate(l.speak)])));
const scenes = script.chapters.flatMap((c) => c.scenes.map((s) => ({ ...s, chapter: c.id })));
const acts = (sc) => sc.beats.flatMap((b) => b.acts || []);

test('kịch bản hợp lệ và mọi lời nói về khối đều đúng', () => { validate(script); });
test('đủ tám chương đúng thứ tự', () => assert.deepEqual(script.chapters.map((c) => c.id),
  ['mo-dau', 'lo-trinh', 'lam-quen', 'buoc-1', 'buoc-2', 'buoc-3', 'giai-lai', 'ket']));
test('các chương dạy chỉ dùng ba chuỗi nước và nước U lẻ', () => {
  const str = (a) => model.algToString(model.parse(a));
  const seqs = [SEQ.doi, SEQ.sune, SEQ.bon].map(str);
  for (const sc of scenes.filter((s) => /^buoc-/.test(s.chapter))) for (const a of acts(sc).filter((x) => x.moves)) {
    let rest = model.algToString(parseStrip(a.of || a.moves).moves) + ' ';
    for (let guard = 0; rest.trim() && guard < 50; guard++) {
      const hit = seqs.find((q) => rest.startsWith(q + ' ')) || (/^U['2]? /.exec(rest) || [])[0]?.trim();
      assert.ok(hit, `${sc.chapter}.${sc.id}: "${a.of || a.moves}" có nước ngoài ba chuỗi: ${rest}`);
      rest = rest.slice(hit.length + 1);
    }
  }
});
test('lời đọc không chứa ký hiệu', () => {
  for (const l of lines(script)) assert.doesNotMatch(l.speak, /(^|[\s,.])[RUFDLB]['2]?([\s,.]|$)/, l.id);
});
test('nước xoay đầu tiên trong 3 giây đầu', () => {
  const first = est().segs.find((s) => s.move);
  assert.ok(first.t0 <= 3, String(first.t0));
});
test('mỗi bước có một thẻ tạm dừng, và có đủ sáu cảnh lỗi hay gặp', () => {
  for (const id of ['lam-quen', 'buoc-1', 'buoc-2', 'buoc-3']) {
    const n = scenes.filter((s) => s.chapter === id).flatMap(acts).filter((a) => a.card).length;
    assert.equal(n, 1, id);
  }
  assert.equal(scenes.filter((s) => s.id.startsWith('loi-')).length, 6);
});
test('khối ví dụ thu nhỏ hiện suốt từ lộ trình tới hết bước 3', () => {
  for (const sc of scenes) {
    const want = ['lo-trinh', 'lam-quen', 'buoc-1', 'buoc-2', 'buoc-3'].includes(sc.chapter);
    assert.equal(!!(sc.set && sc.set.thumb), want, `${sc.chapter}.${sc.id}`);
  }
});
test('mọi cảnh có chạy nước xoay đều có phép kiểm cuối cảnh', () => {
  for (const sc of scenes) if (acts(sc).some((a) => a.moves || a.replay || a.turn)) assert.ok(sc.expect, `${sc.chapter}.${sc.id}`);
});
test('lời kết có địa chỉ trang web trên màn hình và trong phụ đề', () => {
  const ket = scenes.filter((s) => s.chapter === 'ket');
  assert.ok(ket.some((s) => s.beats.some((b) => /rubiks-resolver\.vercel\.app/.test(b.say || ''))));
  assert.ok(ket.some((s) => acts(s).some((a) => a.set && a.set.keyword === 'rubiks-resolver.vercel.app') || (s.set && s.set.keyword === 'rubiks-resolver.vercel.app')));
});
test('ước tính thời lượng nằm trong 9–12 phút', () => {
  const tl = est();
  assert.ok(tl.duration >= 540 && tl.duration <= 720, `${(tl.duration / 60).toFixed(2)} phút`);
});
