/* Dòng thời gian: kịch bản + độ dài từng câu đọc → danh sách đoạn có thời điểm chính xác,
 * và describe(t) trả về bản mô tả thuần dữ liệu của một khung hình. */
import { model, Y, cornerPos, at, GRAY, isSolved, whiteLayerDone, yellowFaceDone, headlights } from './cube.js';
import { parseStrip, ease, DISPLAY } from './notation.js';
import { solveTaught } from './taught.js';
import { exampleState, EXAMPLE_SCRAMBLE } from './example.js';

export const PACE = {
  slow: [1.1, 0.3], normal: [0.6, 0.1], fast: [0.32, 0.04], blitz: [0.12, 0],
};
export const PAUSE_TEXT = 'Tạm dừng. Khối của bạn phải giống thế này.';
export const STEP_KEYWORDS = { 1: 'Bước 1: tầng trắng', 2: 'Bước 2: mặt vàng', 3: 'Bước 3: đổi chỗ góc' };
const GAP = 0.35, CARD = 4;
const round = (x) => Math.round(x * 1000) / 1000;
const TURNS = { y: 1, "y'": 3, y2: 2 };
const IDENTITY = model.stickers.map((_, i) => i);
const colorsOf = (perm) => perm.map((id) => model.stickers[id].face);

export const estimate = (text) => round(0.4 + 0.05 * [...String(text)].length);

export function lines(script) {
  const out = [];
  for (const ch of script.chapters) for (const sc of ch.scenes) sc.beats.forEach((b, i) => {
    if (b.say) out.push({ id: `${ch.id}.${sc.id}.${i}`, say: b.say, speak: b.speak || b.say });
  });
  return out;
}

// Tập các ô (theo mảnh, tức chỉ số ô ở khối đã giải) bị tô xám.
function maskSet(mask) {
  if (mask == null) return new Set();
  if (mask === 'top') return new Set(IDENTITY.filter((i) => model.stickers[i].pos[1] === 1));
  if (mask === 'topSides') return new Set(IDENTITY.filter((i) => model.stickers[i].pos[1] === 1 && model.stickers[i].face !== 0));
  if (typeof mask === 'object' && Array.isArray(mask.only)) {
    const keep = new Set(mask.only.flatMap((name) => at(cornerPos(name))));
    return new Set(IDENTITY.filter((i) => !keep.has(i)));
  }
  throw new Error('Lớp tô xám không hợp lệ: ' + JSON.stringify(mask));
}

// Công thức đặt trạng thái có thể chứa phép xoay cả khối (y, y', y2).
function stateMoves(alg) {
  return (String(alg).match(/\([^()]*\)(?:×\d+)?|\S+/g) || []).flatMap((tok) => (TURNS[tok] ? [Y(TURNS[tok])] : parseStrip(tok).moves));
}

function startPerm(state, prev) {
  if (state == null || state === 'solved') return IDENTITY.slice();
  if (state === 'keep') return prev.slice();
  if (state === 'example') return model.applyAlg(IDENTITY, model.parse(EXAMPLE_SCRAMBLE));
  if (typeof state === 'object' && state.undo) return model.applyAlg(IDENTITY, model.invertAlg(stateMoves(state.undo)));
  if (typeof state === 'object' && state.apply) return model.applyAlg(IDENTITY, stateMoves(state.apply));
  throw new Error('Trạng thái không hợp lệ: ' + JSON.stringify(state));
}

// Các góc tầng trên đổi chỗ sau công thức: [ô đi, ô đến, hai chiều], chỉ số ô trên mặt trên.
// Công thức có thể để tầng trên lệch một nước U; chọn cách nhìn có ít góc di chuyển nhất.
export function topArrows(alg) {
  let perm = model.applyAlg(IDENTITY, parseStrip(alg).moves), best = null;
  for (let k = 0; k < 4; k++) {
    const pairs = [];
    for (let j = 0; j < 4; j++) if (perm[j] < 4 && perm[j] !== j) pairs.push([perm[j], j]);
    if (!best || pairs.length < best.length) best = pairs;
    perm = model.apply(perm, { face: 0, turns: 1, lo: 0, hi: 0 });
  }
  const out = [];
  for (const [a, b] of best) {
    const back = best.some(([c, d]) => c === b && d === a);
    if (!back) out.push([a, b, false]);
    else if (a < b) out.push([a, b, true]);
  }
  return out;
}

export function compile(script, durations = new Map()) {
  const fps = script.fps || 30;
  const segs = [], lineList = [], chapters = [], scenes = [];
  let cur = 0, perm = IDENTITY.slice();
  const thumbColors = exampleState();

  script.chapters.forEach((ch, index) => {
    chapters.push({ id: ch.id, title: ch.title, t0: cur });
    for (const sc of ch.scenes) {
      const where = `${ch.id}.${sc.id}`;
      try {
        const view = { mask: new Set(), strip: null, done: 0, keyword: null, top: null, thumb: false, card: null, step: null };
        const apply = (set = {}) => {
          for (const key of Object.keys(set)) {
            if (key === 'state') perm = startPerm(set.state, perm);
            else if (key === 'mask') view.mask = maskSet(set.mask);
            else if (key === 'strip') { view.strip = set.strip ? parseStrip(set.strip).tokens : null; view.done = 0; }
            else if (key === 'keyword') view.keyword = set.keyword || null;
            else if (key === 'top') view.top = set.top ? { arrows: set.top.arrows ? topArrows(set.top.arrows) : [] } : null;
            else if (key === 'thumb') view.thumb = !!set.thumb;
            else throw new Error('Thuộc tính không hợp lệ: ' + key);
          }
        };
        const snap = () => {
          const stickers = perm.map((id) => (view.mask.has(id) ? GRAY : model.stickers[id].face));
          return {
            chapter: { index, title: ch.title, step: view.step ?? ch.step },
            stickers,
            motion: null,
            strip: view.strip ? { tokens: view.strip, active: -1, done: view.done } : null,
            keyword: view.keyword,
            card: view.card,
            top: view.top ? { stickers, arrows: view.top.arrows } : null,
            thumb: view.thumb ? thumbColors : null,
          };
        };
        const hold = (until) => {
          until = round(until);
          if (until > cur) { segs.push({ t0: cur, t1: until, base: snap() }); cur = until; }
        };
        const pace = (name = 'normal') => {
          if (!PACE[name]) throw new Error('Nhịp không hợp lệ: ' + name);
          return PACE[name];
        };
        const spin = (move, [dur, rest], active) => {
          const t1 = round(cur + dur);
          segs.push({ t0: cur, t1, base: snap(), move, active });
          cur = t1;
          perm = model.apply(perm, move);
          if (active >= 0) view.done = active + 1;
          hold(cur + rest);
        };
        // of/at: xoay một đoạn của công thức `of`, bắt đầu từ ô thứ `at`, dải ký hiệu vẫn là cả công thức.
        const runMoves = (alg, p, of, at = 0) => {
          const { moves } = parseStrip(alg);
          const whole = of ? parseStrip(of) : parseStrip(alg);
          const want = model.algToString(whole.moves.slice(at, at + moves.length));
          if (want !== model.algToString(moves)) throw new Error(`"${alg}" không khớp với đoạn thứ ${at} của "${of}"`);
          view.strip = whole.tokens; view.done = at;
          moves.forEach((m, i) => spin(m, p, at + i));
        };
        const act = (a) => {
          const EXTRA = { moves: ['of', 'at'], card: ['text'], replay: ['step'] };
          const main = Object.keys(EXTRA).find((k) => k in a);
          const keys = Object.keys(a).filter((k) => k !== 'pace' && !(main && EXTRA[main].includes(k)));
          if (keys.length !== 1) throw new Error('Hành động không hợp lệ: ' + JSON.stringify(a));
          const kind = keys[0];
          if (kind === 'moves') runMoves(a.moves, pace(a.pace), a.of, a.at);
          else if (kind === 'turn') {
            if (!TURNS[a.turn]) throw new Error('Xoay cả khối không hợp lệ: ' + a.turn);
            spin(Y(TURNS[a.turn]), pace(a.pace), -1);
          } else if (kind === 'wait') hold(cur + a.wait);
          else if (kind === 'set') apply(a.set);
          else if (kind === 'card') {
            if (a.card !== 'pause') throw new Error('Thẻ không hợp lệ: ' + a.card);
            view.card = { text: a.text || PAUSE_TEXT }; hold(cur + CARD); view.card = null;
          } else if (kind === 'replay') {
            const p = pace(a.pace);
            for (const g of solveTaught(colorsOf(perm)).filter((x) => a.step == null || x.step === a.step)) {
              view.step = g.step; view.keyword = STEP_KEYWORDS[g.step];
              if (g.kind === 'turn') { view.strip = null; g.moves.forEach((m) => spin(m, p, -1)); }
              else runMoves(g.kind === 'seq' ? (g.seq === 'bon' ? `${DISPLAY.bon}×${g.reps}` : DISPLAY[g.seq]) : model.algToString(g.moves), p);
              hold(cur + (p[1] ? 0.25 : 0));
            }
          } else throw new Error('Hành động không hợp lệ: ' + kind);
        };

        apply({ state: 'solved', ...(sc.set || {}) });
        const start = perm.slice();
        sc.beats.forEach((b, i) => {
          const id = `${where}.${i}`, t0 = cur;
          const narr = b.say ? (durations.has(id) ? durations.get(id) : estimate(b.speak || b.say)) : 0;
          if (b.sync && b.sync !== 'with' && b.sync !== 'after') throw new Error('sync không hợp lệ: ' + b.sync);
          if (b.say) lineList.push({ id, say: b.say, t0, t1: round(t0 + narr) });
          if (b.sync === 'after') hold(t0 + narr);
          (b.acts || []).forEach(act);
          hold(Math.max(t0 + narr, cur) + (b.gap ?? script.gap ?? GAP));
        });
        scenes.push({ where, expect: sc.expect, start, end: perm.slice() });
      } catch (e) {
        throw new Error(`${where}: ${e.message}`);
      }
    }
  });
  return { fps, duration: cur, frames: Math.ceil(cur * fps), segs, lines: lineList, chapters, scenes };
}

export function describe(tl, t) {
  t = Math.max(0, Math.min(t, tl.duration));
  let lo = 0, hi = tl.segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tl.segs[mid].t0 <= t) lo = mid; else hi = mid - 1;
  }
  const seg = tl.segs[lo];
  const d = { ...seg.base, chapter: { ...seg.base.chapter } };
  if (seg.move) {
    const m = seg.move, p = (t - seg.t0) / (seg.t1 - seg.t0);
    d.motion = { face: m.face, lo: m.lo || 0, hi: m.hi || 0, quarters: (m.turns === 3 ? -1 : m.turns) * ease(p) };
    if (d.strip) d.strip = { ...d.strip, active: seg.active };
  }
  return d;
}

const EXPECT = {
  solved: (s) => isSolved(colorsOf(s.end)),
  whiteLayer: (s) => whiteLayerDone(colorsOf(s.end)),
  yellowFace: (s) => yellowFaceDone(colorsOf(s.end)),
  sameAsStart: (s) => s.end.every((v, i) => v === s.start[i]),
};

// Kiểm cấu trúc kịch bản và mọi lời nói về khối, bằng mô phỏng. Ném lỗi kèm mã cảnh.
export function validate(script) {
  const tl = compile(script);
  for (const s of tl.scenes) {
    if (s.expect == null) continue;
    const name = typeof s.expect === 'string' ? s.expect : JSON.stringify(s.expect);
    let ok;
    if (typeof s.expect === 'object' && Number.isInteger(s.expect.headlights)) ok = headlights(colorsOf(s.end)) === s.expect.headlights;
    else if (EXPECT[s.expect]) ok = EXPECT[s.expect](s);
    else throw new Error(`${s.where}: phép kiểm không hợp lệ: ${name}`);
    if (!ok) throw new Error(`${s.where}: khối không đúng như lời nói (${name})`);
  }
  return tl;
}
