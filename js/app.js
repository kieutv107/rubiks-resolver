(function () {
  'use strict';
  const C = window.Cube;
  const GRAY = 6;
  const COLOR_NAMES = ['Vàng', 'Cam', 'Xanh lá', 'Trắng', 'Đỏ', 'Xanh dương'];
  const FACE_NAMES = ['Trên', 'Phải', 'Trước', 'Dưới', 'Trái', 'Sau'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Trình phát trên sân khấu ---------- */
  class Player {
    constructor() {
      this.cube = new window.Cube3D($('cube'));
      this.moves = [];
      this.start = C.solvedState();
      this.i = 0;
      this.busy = false;
      this.playing = false;
      this.session = 0;
      this.chips = $('chips');
      this.btnPlay = $('btn-play');
      $('btn-reset').addEventListener('click', () => this.seek(0));
      $('btn-back').addEventListener('click', () => this.back());
      $('btn-next').addEventListener('click', () => { this.pause(); this.next(); });
      this.btnPlay.addEventListener('click', () => this.toggle());
    }

    duration(m) {
      if (reduceMotion.matches) return 0;
      return m.turns === 2 ? 620 : 440;
    }

    load(state, moves, caption) {
      this.pause();
      this.cube.cancel();
      this.start = state.slice();
      this.moves = moves || [];
      this.i = 0;
      this.cube.setState(state);
      if (caption) {
        $('cap-title').textContent = caption.title;
        $('cap-text').textContent = caption.text;
      }
      this.chips.replaceChildren(...this.moves.map((m, k) => {
        const li = h('li');
        const b = h('button', 'chip', C.moveToString(m));
        b.type = 'button';
        b.title = 'Nhảy tới sau bước ' + (k + 1);
        b.addEventListener('click', () => this.seek(k + 1));
        li.appendChild(b);
        return li;
      }));
      this.update();
    }

    update() {
      const n = this.moves.length;
      [...this.chips.children].forEach((li, k) => {
        const b = li.firstChild;
        b.classList.toggle('chip--done', k < this.i);
        b.classList.toggle('chip--next', k === this.i);
        if (k === this.i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      const cur = this.chips.children[Math.min(this.i, n - 1)];
      if (cur && this.chips.scrollWidth > this.chips.clientWidth) {
        this.chips.scrollLeft = cur.offsetLeft - this.chips.clientWidth / 2;
      }
      $('count').textContent = n ? `${this.i} / ${n}` : '';
      this.btnPlay.textContent = this.playing ? 'Dừng' : (n && this.i >= n ? 'Xem lại' : 'Chạy');
      this.btnPlay.disabled = !n;
      $('btn-next').disabled = !n || this.i >= n;
      $('btn-back').disabled = !n || this.i <= 0;
      $('btn-reset').disabled = !n || this.i <= 0;
      document.querySelector('.stage').classList.toggle('stage--empty', !n);
    }

    async next() {
      if (this.busy || this.i >= this.moves.length) return false;
      this.busy = true;
      const m = this.moves[this.i];
      const ok = await this.cube.move(m, this.duration(m));
      this.busy = false;
      if (ok) { this.i++; this.update(); }
      return ok;
    }

    async back() {
      this.pause();
      if (this.busy || this.i <= 0) return;
      this.busy = true;
      const m = C.invertMove(this.moves[this.i - 1]);
      const ok = await this.cube.move(m, this.duration(m));
      this.busy = false;
      if (ok) { this.i--; this.update(); }
    }

    seek(k) {
      this.pause();
      this.cube.cancel();
      this.i = k;
      this.cube.setState(C.applyAlg(this.start, this.moves.slice(0, k)));
      this.update();
    }

    pause() {
      this.playing = false;
      this.session++;
      this.update();
    }

    toggle() {
      if (this.playing) return this.pause();
      if (!this.moves.length) return;
      if (this.i >= this.moves.length) this.seek(0);
      this.play();
    }

    async play() {
      if (this.busy) return;
      const session = ++this.session;
      this.playing = true;
      this.update();
      await sleep(reduceMotion.matches ? 500 : 250);
      while (session === this.session && this.i < this.moves.length) {
        if (!(await this.next())) break;
        await sleep(reduceMotion.matches ? 600 : 160);
      }
      if (session === this.session) { this.playing = false; this.update(); }
    }

    // Xoay tự do một mặt (dùng cho bảng ký hiệu).
    async free(m) {
      if (this.busy) return;
      this.pause();
      if (this.moves.length) this.load(this.cube.state, []);
      this.busy = true;
      await this.cube.move(m, this.duration(m));
      this.busy = false;
    }
  }

  /* ---------- Hình nhìn từ trên xuống ---------- */
  function topView(state) {
    const NS = 'http://www.w3.org/2000/svg';
    const cell = 26, pitch = 28, t = 8, m = t + 3, W = 2 * m + 54;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${W}`);
    svg.setAttribute('class', 'topview');
    svg.setAttribute('aria-hidden', 'true');
    const rect = (x, y, w, hh, i, r) => {
      const el = document.createElementNS(NS, 'rect');
      el.setAttribute('x', x); el.setAttribute('y', y);
      el.setAttribute('width', w); el.setAttribute('height', hh);
      el.setAttribute('rx', r);
      el.dataset.c = state[i];
      svg.appendChild(el);
    };
    [0, 1, 2, 3].forEach((i) => rect(m + (i % 2) * pitch, m + (i >> 1) * pitch, cell, cell, i, 4));
    [21, 20].forEach((i, k) => rect(m + k * pitch, 0, cell, t, i, 2.5));           // sau
    [8, 9].forEach((i, k) => rect(m + k * pitch, m + 54 + 3, cell, t, i, 2.5));    // trước
    [16, 17].forEach((i, k) => rect(0, m + k * pitch, t, cell, i, 2.5));           // trái
    [5, 4].forEach((i, k) => rect(m + 54 + 3, m + k * pitch, t, cell, i, 2.5));    // phải
    return svg;
  }

  /* ---------- Nội dung bài học ---------- */
  const LESSONS = [
    {
      n: 1, color: 3, title: 'Xếp tầng trắng',
      intro: 'Đặt mặt trắng xuống dưới. Chọn một góc trắng làm mốc, rồi tìm góc trắng có màu bên khớp với nó. Xoay tầng trên (U) để góc đó nằm ngay phía trên chỗ trống ở trước-phải. Ô trắng đang hướng về đâu thì dùng cách tương ứng. Xong một góc, xoay cả khối để làm góc kế tiếp.',
      mask: 'layer1', fig: 'cube',
      cases: [
        { name: 'Trắng hướng sang phải', alg: "R U R'", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt phải.' },
        { name: 'Trắng hướng về phía bạn', alg: "F' U' F", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt trước.' },
        { name: 'Trắng hướng lên trên', alg: "R U2 R' U' R U R'", desc: 'Góc nằm trên chỗ trống, ô trắng ở mặt trên. Ba nước đầu lật ô trắng sang bên, phần còn lại là cách thứ nhất.' },
        { name: 'Góc đúng chỗ nhưng bị xoắn', alg: "R U R' U' R U R' U'", desc: 'Góc đã ở tầng dưới nhưng ô trắng chưa quay xuống. Lặp R U R\' U\' hai lần; nếu vẫn chưa được thì làm thêm hai lần nữa.' },
      ],
    },
    {
      n: 2, color: 0, title: 'Làm vàng mặt trên',
      intro: 'Giữ mặt trắng ở dưới và nhìn mặt trên: đếm số ô vàng rồi xoay tầng trên (U) cho đến khi giống một trong bảy hình. Hình vẽ nhìn từ trên xuống, các thanh mỏng là ô ở mặt bên. Chỉ cần quan tâm màu vàng.',
      mask: 'oll', fig: 'top',
      cases: [
        { name: 'Sune', alg: "R U R' U R U2 R'", desc: 'Một ô vàng ở góc trước-trái. Ô vàng của góc trước-phải hướng về phía bạn.' },
        { name: 'Sune ngược', alg: "R U2 R' U' R U' R'", desc: 'Một ô vàng ở góc sau-phải. Ô vàng của góc trước-phải hướng sang phải.' },
        { name: 'Chữ H', alg: 'R2 U2 R U2 R2', desc: 'Không có ô vàng nào ở trên. Hai ô vàng hướng ra trước, hai ô hướng ra sau.' },
        { name: 'Chữ Pi', alg: 'R U2 R2 U\' R2 U\' R2 U2 R', desc: 'Không có ô vàng nào ở trên. Hai ô vàng cùng hướng sang trái, hai ô kia hướng ra trước và ra sau.' },
        { name: 'Đèn pha', alg: "F R U R' U' F'", desc: 'Hai ô vàng nằm bên phải. Hai ô vàng còn lại cùng hướng sang trái.' },
        { name: 'Chữ T', alg: "R U R' U' R' F R F'", desc: 'Hai ô vàng nằm bên phải. Hai ô vàng còn lại hướng ra trước và ra sau.' },
        { name: 'Đường chéo', alg: "F R U' R' U' R U R' F'", desc: 'Hai ô vàng nằm chéo nhau: sau-trái và trước-phải. Ô vàng của góc trước-trái hướng về phía bạn.' },
      ],
    },
    {
      n: 3, color: 5, title: 'Đưa các góc tầng trên về đúng chỗ',
      intro: 'Mặt trên đã vàng. Giờ nhìn bốn mặt bên của tầng trên và tìm mặt có hai ô cùng màu. Nếu cả bốn mặt đều cùng màu thì bỏ qua công thức. Cuối cùng xoay tầng trên (U) cho khớp màu với tầng dưới là xong.',
      mask: null, fig: 'top',
      cases: [
        { name: 'Đổi hai góc kề nhau', alg: "R U R' F' R U R' U' R' F R2 U' R'", desc: 'Đúng một mặt bên có hai ô cùng màu. Xoay tầng trên để cặp đó nằm bên trái rồi làm công thức.' },
        { name: 'Đổi hai góc chéo nhau', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", desc: 'Không mặt bên nào có hai ô cùng màu. Cầm hướng nào cũng được.' },
      ],
    },
  ];

  function caseState(alg, mask) {
    const s = C.solvedState();
    C.STICKERS.forEach((st, i) => {
      if (st.pos[1] !== 1) return;
      if (mask === 'layer1' || (mask === 'oll' && st.face !== 0)) s[i] = GRAY;
    });
    return C.applyAlg(s, C.invertAlg(C.parseAlg(alg)));
  }

  const player = new Player();
  let learnView = null;   // {state, moves, caption}
  let activeCase = null;

  function showLearn(view) {
    learnView = view;
    player.load(view.state, view.moves, view.caption);
  }

  function badge(n, color) {
    const b = h('span', 'badge');
    const s = h('span', 'sticker', String(n));
    s.dataset.c = color;
    b.appendChild(s);
    return b;
  }

  function buildLessons() {
    const root = $('lessons');

    // Ký hiệu
    const sec0 = h('section', 'step');
    const head0 = h('h2', 'step__title');
    head0.append(badge('?', GRAY), 'Đọc ký hiệu');
    sec0.append(head0, h('p', 'step__intro',
      'Mỗi chữ là một mặt, quay 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó. Thêm dấu \' là quay ngược lại, thêm số 2 là quay nửa vòng. Bấm thử để thấy mặt nào chuyển động.'));
    const pad = h('div', 'pad');
    [[1, 'Phải'], [4, 'Trái'], [0, 'Trên'], [3, 'Dưới'], [2, 'Trước'], [5, 'Sau']].forEach(([f, name]) => {
      const row = h('div', 'pad__row');
      row.appendChild(h('span', 'pad__name', name));
      [1, 3, 2].forEach((turns) => {
        const m = { face: f, turns };
        const b = h('button', 'chip', C.moveToString(m));
        b.type = 'button';
        b.addEventListener('click', () => {
          setActiveCase(null);
          $('cap-title').textContent = 'Xoay tự do';
          $('cap-text').textContent = 'Bấm các ký hiệu để xoay từng mặt và làm quen với hướng quay.';
          learnView = null;
          player.free(m);
        });
        row.appendChild(b);
      });
      pad.appendChild(row);
    });
    sec0.appendChild(pad);
    root.appendChild(sec0);

    LESSONS.forEach((L) => {
      const sec = h('section', 'step');
      const head = h('h2', 'step__title');
      head.append(badge(L.n, L.color), L.title);
      sec.append(head, h('p', 'step__intro', L.intro));
      const grid = h('div', 'cases cases--' + L.fig);
      L.cases.forEach((cs) => {
        const state = caseState(cs.alg, L.mask);
        const moves = C.parseAlg(cs.alg);
        const btn = h('button', 'case');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', 'false');
        const fig = h('span', 'case__fig');
        if (L.fig === 'top') fig.appendChild(topView(state));
        else {
          const mini = h('span', 'case__mini');
          new window.Cube3D(mini, { interactive: false, full: false }).setState(state);
          fig.appendChild(mini);
        }
        const body = h('span', 'case__body');
        body.append(h('span', 'case__name', cs.name), h('span', 'case__alg', cs.alg), h('span', 'case__desc', cs.desc));
        btn.append(fig, body);
        btn.addEventListener('click', () => {
          setActiveCase(btn);
          showLearn({ state, moves, caption: { title: `Bước ${L.n}: ${cs.name}`, text: cs.desc } });
        });
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      root.appendChild(sec);
    });
  }

  function setActiveCase(btn) {
    if (activeCase) activeCase.setAttribute('aria-pressed', 'false');
    activeCase = btn;
    if (btn) btn.setAttribute('aria-pressed', 'true');
  }

  /* ---------- Nhập khối ---------- */
  let net = C.solvedState();
  let paint = 0;
  let solution = null;
  const netButtons = [];
  const paletteButtons = [];

  function buildSolve() {
    const pal = $('palette');
    COLOR_NAMES.forEach((name, c) => {
      const b = h('button', 'swatch');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      const st = h('span', 'sticker');
      st.dataset.c = c;
      b.append(st, h('span', 'swatch__name', name), h('span', 'swatch__count'));
      b.addEventListener('click', () => { paint = c; refreshSolve(); });
      pal.appendChild(b);
      paletteButtons.push(b);
    });

    const netEl = $('net');
    [0, 4, 2, 1, 5, 3].forEach((f) => {
      const face = h('div', 'net__face net__face--' + C.FACES[f]);
      face.appendChild(h('span', 'net__label', FACE_NAMES[f]));
      const grid = h('div', 'net__grid');
      for (let k = 0; k < 4; k++) {
        const i = f * 4 + k;
        const b = h('button', 'sticker net__cell');
        b.type = 'button';
        b.addEventListener('click', () => {
          net[i] = paint;
          solution = null;
          $('result').replaceChildren();
          refreshSolve();
          showSolveStage();
        });
        netButtons[i] = b;
        grid.appendChild(b);
      }
      face.appendChild(grid);
      netEl.appendChild(face);
    });

    $('btn-solve').addEventListener('click', solve);
    $('btn-scramble').addEventListener('click', () => setNet(C.applyAlg(C.solvedState(), C.randomScramble(14))));
    $('btn-solved').addEventListener('click', () => setNet(C.solvedState()));
    $('btn-clear').addEventListener('click', () => setNet(new Array(24).fill(GRAY)));
    refreshSolve();
  }

  function setNet(state) {
    net = state.slice();
    solution = null;
    $('result').replaceChildren();
    refreshSolve();
    showSolveStage();
  }

  function refreshSolve() {
    const count = new Array(7).fill(0);
    net.forEach((c, i) => {
      count[c]++;
      netButtons[i].dataset.c = c;
      const f = (i / 4) | 0;
      netButtons[i].setAttribute('aria-label',
        `Mặt ${FACE_NAMES[f]}, ô ${(i % 4) + 1}: ${c === GRAY ? 'chưa tô' : COLOR_NAMES[c]}`);
    });
    paletteButtons.forEach((b, c) => {
      b.setAttribute('aria-checked', String(c === paint));
      b.tabIndex = c === paint ? 0 : -1;
      b.lastChild.textContent = `${count[c]}/4`;
      b.classList.toggle('swatch--off', count[c] !== 4);
    });
  }

  function showSolveStage() {
    if (solution) {
      player.load(net, solution, {
        title: `Lời giải: ${solution.length} bước`,
        text: 'Giữ khối đúng hướng đã nhập: mặt Trước quay về phía bạn, mặt Trên ở trên. Lời giải chỉ xoay ba mặt Trên (U), Phải (R) và Trước (F).',
      });
    } else {
      player.load(net, [], {
        title: 'Khối của bạn',
        text: 'Tô đủ 24 ô rồi bấm “Giải khối này”. Kéo khối để kiểm tra các mặt khuất.',
      });
    }
  }

  function message(kind, title, text) {
    const box = h('div', 'msg msg--' + kind);
    box.append(h('strong', null, title), h('span', null, text));
    $('result').replaceChildren(box);
  }

  function solve() {
    const r = C.solveColors(net);
    solution = null;
    if (!r.ok) {
      if (r.error === 'unfilled') {
        message('err', 'Còn ô chưa tô màu.', 'Tô đủ 24 ô rồi bấm giải lại.');
      } else if (r.error === 'count') {
        const off = r.count.map((n, c) => (n !== 4 ? `${COLOR_NAMES[c]} ${n} ô` : null)).filter(Boolean).join(', ');
        message('err', 'Mỗi màu phải có đúng 4 ô.', `Đang lệch: ${off}.`);
      } else if (r.error === 'twist') {
        message('err', 'Có một góc bị xoắn tại chỗ.', 'Màu từng góc đều hợp lệ nhưng khối không thể giải bằng cách xoay. Kiểm tra lại các ô vừa nhập; nếu đúng với khối thật thì khối đã bị lắp lệch, hãy vặn một góc lại bằng tay.');
      } else {
        message('err', 'Có góc mang bộ màu không tồn tại trên khối thật.', 'Kiểm tra lại từng góc trên khối 3D, nhất là mặt Sau và mặt Dưới vì hai mặt này dễ nhập ngược.');
      }
      showSolveStage();
      return;
    }
    if (!r.moves.length) {
      message('ok', 'Khối này đã giải xong rồi.', 'Bấm “Xáo ngẫu nhiên” để thử.');
      showSolveStage();
      return;
    }
    solution = r.moves;
    message('ok', `Giải được trong ${r.moves.length} bước, ngắn nhất có thể.`, C.algToString(r.moves));
    showSolveStage();
    document.querySelector('.stage').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
    player.play();
  }

  /* ---------- Tab ---------- */
  function selectTab(name) {
    ['learn', 'solve'].forEach((t) => {
      $('tabbtn-' + t).setAttribute('aria-selected', String(t === name));
      $('tab-' + t).hidden = t !== name;
    });
    if (name === 'solve') showSolveStage();
    else if (learnView) player.load(learnView.state, learnView.moves, learnView.caption);
    else player.load(C.solvedState(), [], { title: 'Xoay tự do', text: 'Bấm các ký hiệu để xoay từng mặt, hoặc chọn một trường hợp để xem cách giải.' });
  }
  $('tabbtn-learn').addEventListener('click', () => selectTab('learn'));
  $('tabbtn-solve').addEventListener('click', () => selectTab('solve'));

  buildLessons();
  buildSolve();

  // Mở màn: một khối bị xáo tự giải.
  player.load(C.solvedState(), [], { title: 'Giải Rubik 2×2', text: '' });
  if (location.hash === '#giai') selectTab('solve');
  setTimeout(() => {
    const state = C.applyAlg(C.solvedState(), C.randomScramble(12));
    const moves = C.solveColors(state).moves;
    if (learnView || !$('tab-solve').hidden || !moves.length) return;
    showLearn({
      state, moves,
      caption: {
        title: 'Xem khối tự giải',
        text: `Khối này vừa bị xáo và được giải trong ${moves.length} bước. Khối 2×2 nào cũng giải được trong tối đa 11 bước. Chọn một trường hợp để học, hoặc nhập khối của bạn.`,
      },
    });
    if (!reduceMotion.matches) player.play();
  }, 60);
})();
