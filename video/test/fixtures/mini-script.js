// Kịch bản nhỏ cho kiểm thử: dùng mỗi loại hành động ít nhất một lần.
export default {
  fps: 30,
  chapters: [
    { id: 'a', title: 'Chương A', step: 0, scenes: [
      { id: 'mo', set: { state: 'example', keyword: 'Ba bước' }, beats: [
        { say: 'Xin chào các bạn.', acts: [{ replay: 'example', pace: 'blitz' }] },
      ], expect: 'solved' },
      { id: 'tap', set: { state: 'solved', thumb: true, mask: { only: ['DFR', 'UFR'] } }, beats: [
        { say: 'Phải lên, trên sang trái.', sync: 'after', acts: [{ moves: "(R U R' U')×6", pace: 'fast' }] },
        { acts: [{ card: 'pause' }] },
      ], expect: 'sameAsStart' },
    ] },
    { id: 'b', title: 'Chương B', step: 2, scenes: [
      { id: 'vang', set: { state: { undo: "R U R' U R U2 R'" }, mask: 'topSides', top: { arrows: null } }, beats: [
        { say: 'Bây giờ làm theo mình.', gap: 0.5, acts: [
          { set: { keyword: 'Sune' } }, { wait: 0.5 }, { turn: 'y', pace: 'normal' }, { turn: "y'", pace: 'normal' },
          { moves: "(R U R') U (R U2 R')", pace: 'slow' },
        ] },
      ], expect: 'yellowFace' },
    ] },
  ],
};
