(function () {
  'use strict';
  const GRAY = 6;
  const COLOR_NAMES = ['Vàng', 'Cam', 'Xanh lá', 'Trắng', 'Đỏ', 'Xanh dương'];
  const FACE_NAMES = ['Trên', 'Phải', 'Trước', 'Dưới', 'Trái', 'Sau'];
  const FACE_LETTERS = window.NxN.FACES;
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const svgEl = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Các loại khối ---------- */
  const PUZZLES = {
    p2: { id: 'p2', name: '2×2', model: window.NxN.create(2), solve: (c) => window.Cube.solveColors(c), scramble: 12, optimal: true },
    p3: { id: 'p3', name: '3×3', model: window.Solve3.model, solve: (c) => window.Solve3.solve(c), scramble: 24 },
    p4: { id: 'p4', name: '4×4', model: window.Solve4.model, solve: (c) => window.Solve4.solve(c), scramble: 40 },
    sk: { id: 'sk', name: 'Skewb', model: window.Skewb.model, solve: (c) => window.Skewb.solve(c), scramble: 12, optimal: true },
  };
  const HASH = { p2: '2x2', p3: '3x3', p4: '4x4', sk: 'skewb' };
  const TABS = ['learn', 'solve', 'drill'];

  // Bộ lọc tô xám: nhận thông tin một ô ở trạng thái đã giải, trả về true nếu cần tô xám.
  const MASKS = {
    top: (s, M) => s.pos[1] === M,
    topSides: (s, M) => s.pos[1] === M && s.face !== 0,
    cross: (s, M) => !(s.type === 'center' || (s.type === 'edge' && s.pos[1] === -M)),
    firstLayer: (s, M) => s.pos[1] !== -M && s.type !== 'center',
    twoLayers: (s, M) => s.pos[1] === M && s.type !== 'center',
    topCross: (s, M) => s.pos[1] === M && s.type !== 'center' && !(s.type === 'edge' && s.face === 0),
    topEdges: (s, M) => s.pos[1] === M && s.type === 'corner',
    topCorners: (s, M) => s.pos[1] === M && s.type === 'edge' && s.face !== 0,
    centers: (s) => s.type !== 'center',
    noCorners: (s) => s.type === 'corner',
    bottomFace: (s) => s.face !== 3,
    skLayer: (s) => s.pos[1] !== -1,
    skCorners: (s) => s.type === 'center' && s.face !== 3,
    skYellow: (s) => s.type === 'center' && s.face !== 3 && s.face !== 0,
  };
  /* Công thức có ngoặc: "(R U R' U')×2 F" → các nước đã trải phẳng, cụm của từng nước
   * (-1 nếu nước đứng riêng) và các phần để hiển thị. Mỗi lần lặp là một cụm riêng. */
  function parseAlg(model, alg) {
    const moves = [], group = [], sizes = [], parts = [];
    const re = /\(([^)]*)\)(?:×(\d+))?|(\S+)/g;
    let m;
    while ((m = re.exec(alg))) {
      if (m[3]) {
        moves.push(...model.parse(m[3]));
        group.push(-1);
        parts.push({ text: m[3] });
      } else {
        const inner = model.parse(m[1]);
        for (let k = 0; k < +(m[2] || 1); k++) {
          inner.forEach((mv) => { moves.push(mv); group.push(sizes.length); });
          sizes.push(inner.length);
        }
        parts.push({ text: m[0], key: model.algToString(inner) });
      }
    }
    return { moves, group, parts };
  }
  // Tên các cụm nước của loại khối đang xem: chuỗi nước → tên.
  function blockNames(puzzle) {
    const map = new Map();
    (window.LESSONS[puzzle.id].blocks || []).forEach((b) => map.set(puzzle.model.algToString(puzzle.model.parse(b.alg)), b.name));
    return map;
  }
  // Tên cụm cho từng nước (null nếu nước không thuộc cụm có tên).
  function groupLabels(model, parsed, names) {
    const starts = [];
    parsed.group.forEach((g, k) => { if (g >= 0 && starts[g] == null) starts[g] = k; });
    return parsed.group.map((g, k) => {
      if (g < 0) return null;
      let end = starts[g];
      while (parsed.group[end] === g) end++;
      return names.get(model.algToString(parsed.moves.slice(starts[g], end))) || null;
    });
  }
  function caseState(model, alg, mask) {
    const s = model.solved();
    if (mask) model.stickers.forEach((st, i) => { if (MASKS[mask](st, model.M)) s[i] = GRAY; });
    return model.applyAlg(s, model.invertAlg(parseAlg(model, alg).moves));
  }

  /* ---------- Trình phát trên sân khấu ---------- */
  class Player {
    constructor() {
      this.moves = [];
      this.i = 0;
      this.busy = false;
      this.playing = false;
      this.session = 0;
      this.speed = 1;
      this.chips = $('chips');
      this.btnPlay = $('btn-play');
      $('btn-reset').addEventListener('click', () => this.seek(0));
      $('btn-back').addEventListener('click', () => this.back());
      $('btn-next').addEventListener('click', () => { this.pause(); this.next(); });
      this.btnPlay.addEventListener('click', () => this.toggle());
      $('btn-speed').addEventListener('click', () => {
        const speeds = [0.5, 1, 2, 4];
        this.speed = speeds[(speeds.indexOf(this.speed) + 1) % speeds.length];
        $('btn-speed').textContent = `Tốc độ ${this.speed}×`;
      });
    }

    setPuzzle(puzzle) {
      this.pause();
      if (this.view) this.view.destroy();
      this.model = puzzle.model;
      this.view = window.createView($('cube'), puzzle.model);
      this.moves = [];
      this.start = puzzle.model.solved();
    }

    duration(m) {
      if (reduceMotion.matches) return 0;
      const base = this.model.kind === 'skewb' ? 520 : m.turns === 2 ? 620 : 440;
      return base / this.speed;
    }
    gap(ms) { return (reduceMotion.matches ? 600 : ms) / this.speed; }

    // groups (tuỳ chọn): { group: cụm của từng nước, label: tên cụm của từng nước }
    load(state, moves, caption, groups) {
      this.pause();
      this.view.cancel();
      this.start = state.slice();
      this.moves = moves || [];
      this.groups = groups && groups.group.length === this.moves.length ? groups : null;
      this.i = 0;
      this.view.setState(state);
      if (caption) {
        $('cap-title').textContent = caption.title;
        $('cap-text').textContent = caption.text;
      }
      this.chips.replaceChildren(...this.moves.map((m, k) => {
        const li = h('li');
        const g = this.groups ? this.groups.group[k] : -1;
        if (g >= 0) {
          li.className = 'chips__g chips__g--' + (g % 2 ? 'b' : 'a') + (k && this.groups.group[k - 1] === g ? '' : ' chips__g--start');
        }
        const b = h('button', 'chip', this.model.str(m));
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
      if (cur) {
        this.chips.scrollLeft = cur.offsetLeft - this.chips.clientWidth / 2;
        this.chips.scrollTop = cur.offsetTop - this.chips.clientHeight / 2;
      }
      const label = this.groups && this.i < n ? this.groups.label[this.i] : null;
      $('count').textContent = n ? `${label ? label + ' · ' : ''}${this.i} / ${n}` : '';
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
      const ok = await this.view.move(m, this.duration(m));
      this.busy = false;
      if (ok) { this.i++; this.update(); }
      return ok;
    }

    async back() {
      this.pause();
      if (this.busy || this.i <= 0) return;
      this.busy = true;
      const m = this.model.invert(this.moves[this.i - 1]);
      const ok = await this.view.move(m, this.duration(m));
      this.busy = false;
      if (ok) { this.i--; this.update(); }
    }

    seek(k) {
      this.pause();
      this.view.cancel();
      this.i = k;
      this.view.setState(this.model.applyAlg(this.start, this.moves.slice(0, k)));
      this.update();
    }

    pause() {
      this.playing = false;
      this.session++;
      if (this.view) this.update();
    }

    toggle() {
      if (this.playing) return this.pause();
      if (!this.moves.length) return;
      if (this.i >= this.moves.length) this.seek(0);
      this.play();
    }

    async play() {
      if (this.busy) await sleep(0);
      if (this.busy) return;
      const session = ++this.session;
      this.playing = true;
      this.update();
      await sleep(this.gap(250));
      while (session === this.session && this.i < this.moves.length) {
        if (!(await this.next())) break;
        await sleep(this.gap(160));
      }
      if (session === this.session) { this.playing = false; this.update(); }
    }

    // Xoay tự do một phần (dùng cho bảng ký hiệu).
    async free(m) {
      if (this.busy) return;
      this.pause();
      if (this.moves.length) this.load(this.view.state, []);
      this.busy = true;
      await this.view.move(m, this.duration(m));
      this.busy = false;
    }
  }

  /* ---------- Hình minh hoạ ---------- */
  // Nhìn từ trên xuống: mặt trên N×N và một dải ô của bốn mặt bên.
  /* Mũi tên cho hình nhìn từ trên: mảnh nào của tầng trên đi tới đâu khi làm công thức.
   * kind: 'corner', 'edge' hoặc 'all'. Thử cả bốn cách xoay U sau công thức và lấy cách
   * ít mảnh di chuyển nhất, vì nhiều công thức kết thúc lệch một nước U. Khi đếm, chỉ
   * tính loại mảnh `count` (mặc định mọi mảnh của tầng trên).
   * Trả về các cặp [ô đi, ô đến, hai chiều] tính theo chỉ số ô trên mặt trên. */
  function swapArrows(model, moves, kind, count) {
    const per = model.N * model.N;
    const is = (j, t) => (t === 'all' ? model.stickers[j].type !== 'center' : model.stickers[j].type === t);
    let st = model.applyAlg(model.stickers.map((_, i) => i), moves), best = null;
    for (let k = 0; k < 4; k++) {
      const list = [];
      let ok = true, moved = 0;
      for (let j = 0; j < per && ok; j++) {
        if (!is(j, 'all')) continue;
        const src = model.find(model.stickers[st[j]].pos, [0, 1, 0]);
        if (src == null) ok = false;
        else if (src !== j) {
          if (is(j, count || 'all')) moved++;
          if (is(j, kind)) list.push([src, j]);
        }
      }
      if (ok && (!best || moved < best.moved)) { best = list; best.moved = moved; }
      st = model.apply(st, { face: 0, turns: 1, lo: 0, hi: 0 });
    }
    const out = [];
    (best || []).forEach(([a, b]) => {
      const back = best.some(([c, d]) => c === b && d === a);
      if (!back) out.push([a, b, false]);
      else if (a < b) out.push([a, b, true]);
    });
    return out;
  }

  function topView(model, state, arrows) {
    const N = model.N, per = N * N;
    const pitch = 56 / N, cell = pitch - 2, t = 8, m = t + 3, W = 2 * m + 54;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${W}`, class: 'topview', 'aria-hidden': 'true' });
    const rect = (x, y, w, hh, i, r) => {
      const el = svgEl('rect', { x, y, width: w, height: hh, rx: r });
      el.dataset.c = state[i];
      svg.appendChild(el);
    };
    for (let k = 0; k < N; k++) {
      for (let c = 0; c < N; c++) rect(m + c * pitch, m + k * pitch, cell, cell, k * N + c, 3);
      rect(m + k * pitch, 0, cell, t, 5 * per + (N - 1 - k), 2);        // sau
      rect(m + k * pitch, m + 54 + 3, cell, t, 2 * per + k, 2);         // trước
      rect(0, m + k * pitch, t, cell, 4 * per + k, 2);                  // trái
      rect(m + 54 + 3, m + k * pitch, t, cell, per + (N - 1 - k), 2);   // phải
    }
    (arrows || []).forEach(([a, b, both]) => {
      const pt = (i) => [m + (i % N) * pitch + cell / 2, m + Math.floor(i / N) * pitch + cell / 2];
      const [ax, ay] = pt(a), [bx, by] = pt(b);
      const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
      const pad = 4.5, hd = 6, hw = 3.4;
      const x1 = ax + ux * (pad + (both ? hd : 0)), y1 = ay + uy * (pad + (both ? hd : 0));
      const x2 = bx - ux * (pad + hd), y2 = by - uy * (pad + hd);
      const head = (tx, ty, sx, sy) => `${tx},${ty} ${tx - sx * hd - sy * hw},${ty - sy * hd + sx * hw} ${tx - sx * hd + sy * hw},${ty - sy * hd - sx * hw}`;
      const g = svgEl('g', { class: 'topview__arrow' });
      g.appendChild(svgEl('line', { x1, y1, x2, y2 }));
      g.appendChild(svgEl('polygon', { points: head(bx - ux * pad, by - uy * pad, ux, uy) }));
      if (both) g.appendChild(svgEl('polygon', { points: head(ax + ux * pad, ay + uy * pad, -ux, -uy) }));
      svg.appendChild(g);
    });
    return svg;
  }

  const SK_SHAPES = ['50,0 100,50 50,100 0,50', '0,0 50,0 0,50', '50,0 100,0 100,50', '0,50 50,100 0,100', '100,50 100,100 50,100'];
  // Hình trải 6 mặt. Trả về phần tử gốc và mảng phần tử của từng ô.
  function buildNet(puzzle, { interactive, onPick }) {
    const model = puzzle.model, cells = new Array(model.n);
    const root = h('div', 'net' + (interactive ? '' : ' net--fig'));
    const per = model.n / 6;
    root.style.setProperty('--n', model.kind === 'skewb' ? 2 : model.N);
    [0, 4, 2, 1, 5, 3].forEach((f) => {
      const face = h('div', 'net__face net__face--' + FACE_LETTERS[f]);
      if (interactive) face.appendChild(h('span', 'net__label', FACE_NAMES[f]));
      let grid;
      if (model.kind === 'skewb') {
        grid = svgEl('svg', { viewBox: '-3 -3 106 106', class: 'net__svg' });
        for (let k = 0; k < 5; k++) {
          const p = svgEl('polygon', { points: SK_SHAPES[k], class: 'net__poly' });
          if (interactive) { p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); }
          cells[f * 5 + k] = p;
          grid.appendChild(p);
        }
      } else {
        grid = h('div', 'net__grid');
        for (let k = 0; k < per; k++) {
          const b = h(interactive ? 'button' : 'span', 'sticker net__cell');
          if (interactive) b.type = 'button';
          cells[f * per + k] = b;
          grid.appendChild(b);
        }
      }
      face.appendChild(grid);
      root.appendChild(face);
    });
    if (interactive) {
      cells.forEach((el, i) => {
        el.addEventListener('click', () => onPick(i));
        if (model.kind === 'skewb') {
          el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); }
          });
        }
      });
    }
    return { root, cells };
  }
  function figure(puzzle, kind, state, arrows) {
    const model = puzzle.model;
    if (kind === 'top' && model.kind === 'nxn') return topView(model, state, arrows);
    if (kind === 'net') {
      const net = buildNet(puzzle, { interactive: false });
      net.cells.forEach((el, i) => { el.dataset.c = state[i]; });
      return net.root;
    }
    const mini = h('span', 'case__mini');
    window.createView(mini, model, { interactive: false, full: false }).setState(state);
    return mini;
  }

  /* ---------- Trạng thái chung ---------- */
  const player = new Player();
  let puzzle = null;
  let tab = 'learn';
  let learnView = null;      // {state, moves, caption}
  let activeCase = null;
  const nets = {};           // màu đã nhập của từng loại khối
  const methodIdx = {};      // phương pháp đang xem của từng loại khối
  const statusEls = [];      // nhãn tiến độ trên các thẻ trường hợp: [khoá, phần tử]
  const drillOff = {};       // các bước bị bỏ chọn khi luyện tập
  let drill = null;          // trường hợp đang luyện
  let solution = null;
  let paint = 0;
  let netCells = [];
  const paletteButtons = [];

  const freeCaption = () => ({ title: 'Xoay tự do', text: 'Bấm các ký hiệu để xoay từng phần và làm quen với hướng quay, hoặc chọn một trường hợp để xem cách giải.' });

  function setActiveCase(btn) {
    if (activeCase) activeCase.setAttribute('aria-pressed', 'false');
    activeCase = btn;
    if (btn) btn.setAttribute('aria-pressed', 'true');
  }

  function badge(text, color) {
    const b = h('span', 'badge');
    const s = h('span', 'sticker', String(text));
    s.dataset.c = color;
    b.appendChild(s);
    return b;
  }

  /* ---------- Bài học ---------- */
  function currentMethod() {
    const L = window.LESSONS[puzzle.id];
    const methods = L.methods || [{ lead: L.lead, steps: L.steps }];
    const mi = methodIdx[puzzle.id] || 0;
    return { methods, mi, method: methods[mi] };
  }
  function methodSwitch(methods, method) {
    const sw = h('div', 'methods');
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', 'Phương pháp');
    methods.forEach((mt, k) => {
      const b = h('button', 'methods__btn', mt.name);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(mt === method));
      b.addEventListener('click', () => {
        if (mt === method) return;
        methodIdx[puzzle.id] = k;
        learnView = null;
        drill = null;
        buildLessons();
        buildDrill();
        showTab();
      });
      sw.appendChild(b);
    });
    return sw;
  }

  function buildLessons() {
    const L = window.LESSONS[puzzle.id], model = puzzle.model;
    const { methods, method } = currentMethod();
    statusEls.length = 0;
    $('learn-lead').textContent = method.lead;
    const root = $('lessons');
    root.replaceChildren();
    activeCase = null;
    const names = blockNames(puzzle);
    // Hiện công thức với mỗi cụm là một khối không bị ngắt dòng.
    const algEl = (parsed) => {
      const el = h('span', 'case__alg');
      parsed.parts.forEach((p, k) => {
        if (k) el.append(' ');
        const part = h('span', p.key ? 'alg__g' : 'alg__m', p.text);
        if (p.key && names.has(p.key)) part.title = names.get(p.key);
        el.appendChild(part);
      });
      return el;
    };
    const introEl = (intro) => {
      if (typeof intro === 'string') return h('p', 'step__intro', intro);
      const ul = h('ul', 'step__intro step__lines');
      intro.forEach(([label, text]) => {
        const li = h('li');
        li.append(h('b', null, label + ': '), text);
        ul.appendChild(li);
      });
      return ul;
    };
    // Hai công thức ngược nhau hoặc soi gương của nhau trong cùng một bước.
    const flip = (moves, swap) => model.algToString(moves.map((mv) => ({ ...mv, face: swap[mv.face], turns: 4 - mv.turns })));
    const relation = (a, b) => {
      if (model.kind !== 'nxn') return null;
      const target = model.algToString(b);
      if (model.algToString(model.invertAlg(a)) === target) return 'Làm ngược lại thành';
      if (flip(a, [0, 4, 2, 3, 1, 5]) === target || flip(a, [0, 2, 1, 3, 5, 4]) === target) return 'Soi gương của';
      return null;
    };
    const playCase = (btn, state, parsed, caption) => {
      setActiveCase(btn);
      learnView = { state, moves: parsed.moves, caption, groups: { group: parsed.group, label: groupLabels(model, parsed, names) } };
      player.load(state, parsed.moves, caption, learnView.groups);
      player.play();
    };
    document.querySelectorAll('#tab-learn .methods').forEach((el) => el.remove());

    if (methods.length > 1) $('learn-lead').before(methodSwitch(methods, method));

    const sec0 = h('section', 'step');
    const head0 = h('h2', 'step__title');
    head0.append(badge('?', GRAY), 'Đọc ký hiệu');
    sec0.append(head0, h('p', 'step__intro', L.note));
    const pad = h('div', 'pad');
    L.pad.forEach(([name, algs]) => {
      const row = h('div', 'pad__row');
      row.appendChild(h('span', 'pad__name', name));
      model.parse(algs).forEach((m) => {
        const b = h('button', 'chip', model.str(m));
        b.type = 'button';
        b.addEventListener('click', () => {
          setActiveCase(null);
          const c = freeCaption();
          $('cap-title').textContent = c.title;
          $('cap-text').textContent = c.text;
          learnView = null;
          player.free(m);
        });
        row.appendChild(b);
      });
      pad.appendChild(row);
    });
    sec0.appendChild(pad);
    root.appendChild(sec0);

    if (L.terms) {
      const sec = h('section', 'step');
      const head = h('h2', 'step__title');
      head.append(badge('Aa', GRAY), 'Tên các mảnh và vị trí');
      const dl = h('dl', 'terms');
      L.terms.forEach(([term, def]) => dl.append(h('dt', null, term), h('dd', null, def)));
      sec.append(head, dl);
      root.appendChild(sec);
    }

    if (L.blocks) {
      const sec = h('section', 'step');
      const head = h('h2', 'step__title');
      head.append(badge('( )', GRAY), 'Các cụm nước hay gặp');
      sec.append(head, h('p', 'step__intro', 'Nhiều công thức được ghép từ vài cụm nước giống nhau. Thuộc các cụm này trước thì mỗi công thức chỉ còn là hai ba cụm thay vì một dãy chữ dài. Trong bài, mỗi cụm được đặt trong ngoặc. Bấm vào một cụm để xem nó làm gì trên khối đã giải.'));
      const grid = h('div', 'cases');
      L.blocks.forEach((b) => {
        const parsed = parseAlg(model, '(' + b.alg + ')');
        const btn = h('button', 'case case--block');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', 'false');
        const body = h('span', 'case__body');
        body.append(h('span', 'case__name', b.name), algEl(parsed), h('span', 'case__desc', b.desc));
        btn.appendChild(body);
        btn.addEventListener('click', () => playCase(btn, model.solved(), parsed, { title: 'Cụm nước: ' + b.name, text: b.desc }));
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      root.appendChild(sec);
    }

    method.steps.forEach((step, si) => {
      const sec = h('section', 'step');
      const head = h('h2', 'step__title');
      head.append(badge(si + 1, step.color), step.title);
      sec.append(head, introEl(step.intro));
      if (step.cases.length) {
        const grid = h('div', 'cases');
        const all = step.cases.map((cs) => parseAlg(model, cs.alg));
        let lastGroup = null;
        step.cases.forEach((cs, ci) => {
          const state = caseState(model, cs.alg, cs.mask || step.mask);
          const parsed = all[ci];
          if (step.groups && cs.group !== lastGroup) {
            lastGroup = cs.group;
            const gh = h('div', 'cases__group');
            gh.append(h('h3', 'cases__gname', step.groups[cs.group].name), h('p', 'cases__cue', step.groups[cs.group].cue));
            grid.appendChild(gh);
          }
          const btn = h('button', 'case');
          btn.type = 'button';
          btn.setAttribute('aria-pressed', 'false');
          const fig = h('span', 'case__fig');
          const arrows = step.arrows && step.fig === 'top' && model.kind === 'nxn' ? swapArrows(model, parsed.moves, step.arrows, step.mask ? step.arrows : 'all') : null;
          fig.appendChild(figure(puzzle, step.fig, state, arrows));
          const body = h('span', 'case__body');
          body.append(h('span', 'case__name', cs.name), algEl(parsed), h('span', 'case__desc', cs.desc));
          step.cases.forEach((other, oi) => {
            const rel = oi !== ci && relation(parsed.moves, all[oi].moves);
            if (rel) body.appendChild(h('span', 'case__rel', `${rel}: ${other.name}`));
          });
          const status = h('span', 'case__status');
          body.appendChild(status);
          statusEls.push([caseKey(parsed), status]);
          btn.append(fig, body);
          btn.addEventListener('click', () => playCase(btn, state, parsed, { title: `Bước ${si + 1}: ${cs.name}`, text: cs.desc }));
          grid.appendChild(btn);
        });
        sec.appendChild(grid);
      }
      root.appendChild(sec);
    });
    refreshStatuses();
  }

  /* ---------- Luyện tập ----------
   * Tiến độ lưu trong trình duyệt, theo từng công thức: { box, due }.
   * box 0..4: trả lời đúng thì lên một hộp và lần ôn kế tiếp thưa dần; sai thì về hộp 0. */
  const STORE = 'rubik-progress-v1';
  const DAY = 864e5;
  const GAPS = [0, DAY, 3 * DAY, 7 * DAY, 14 * DAY];
  const STATUS_TEXT = { learning: 'Đang học', known: 'Đã thuộc' };
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { progress = {}; }
  const saveProgress = () => {
    try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) { /* trình duyệt chặn lưu trữ */ }
  };
  function caseKey(parsed) { return puzzle.id + '|' + puzzle.model.algToString(parsed.moves); }
  const statusOf = (key) => (!progress[key] ? 'new' : progress[key].box >= 3 ? 'known' : 'learning');
  function refreshStatuses() {
    statusEls.forEach(([key, el]) => {
      const st = statusOf(key);
      el.textContent = STATUS_TEXT[st] || '';
      el.dataset.s = st;
      el.hidden = st === 'new';
    });
  }

  function drillPool() {
    const { method, mi } = currentMethod();
    const seen = new Set(), pool = [];
    method.steps.forEach((step, si) => {
      if (drillOff[`${puzzle.id}|${mi}|${si}`]) return;
      step.cases.forEach((cs) => {
        const parsed = parseAlg(puzzle.model, cs.alg), key = caseKey(parsed);
        if (seen.has(key)) return;
        seen.add(key);
        pool.push({ key, cs, step, si, parsed });
      });
    });
    return pool;
  }

  // Chọn trường hợp kế tiếp: ưu tiên phần đến hạn, nhất là trường hợp vừa trả lời sai.
  function nextDrill(pool, lastKey) {
    const now = Date.now();
    const cands = pool.length > 1 ? pool.filter((c) => c.key !== lastKey) : pool;
    const due = cands.filter((c) => !progress[c.key] || progress[c.key].due <= now);
    const from = due.length ? due : cands;
    const weight = (c) => (!progress[c.key] ? 2 : progress[c.key].box === 0 ? 4 : 1);
    let r = Math.random() * from.reduce((sum, c) => sum + weight(c), 0);
    const item = from.find((c) => (r -= weight(c)) < 0) || from[from.length - 1];

    // Đổi hướng cầm khối và xoay lệch tầng trên, để không thuộc vẹt một bức hình.
    const model = puzzle.model, nxn = model.kind === 'nxn';
    const rnd = () => Math.floor(Math.random() * 4);
    let state = model.solved();
    const mask = item.cs.mask || item.step.mask;
    if (mask) model.stickers.forEach((st, i) => { if (MASKS[mask](st, model.M)) state[i] = GRAY; });
    const y = nxn ? rnd() : 0;
    if (y) state = model.apply(state, { face: 0, turns: y, lo: 0, hi: model.N - 1 });
    state = model.applyAlg(state, model.invertAlg(item.parsed.moves));
    const k = nxn && item.step.fig === 'top' ? rnd() : 0;
    const pre = k ? [{ face: 0, turns: 4 - k, lo: 0, hi: 0 }] : [];
    if (k) state = model.apply(state, { face: 0, turns: k, lo: 0, hi: 0 });

    const labels = groupLabels(model, item.parsed, blockNames(puzzle));
    drill = {
      item, state, extra: !due.length, revealed: false, hints: 0,
      moves: pre.concat(item.parsed.moves),
      groups: { group: pre.map(() => -1).concat(item.parsed.group), label: pre.map(() => null).concat(labels) },
      parts: pre.map((m) => ({ text: model.str(m), pre: true })).concat(item.parsed.parts),
    };
  }

  function gradeDrill(ok) {
    const key = drill.item.key, rec = progress[key] || { box: 0, due: 0 }, now = Date.now();
    // Luyện thêm trước hạn mà đúng thì giữ nguyên lịch; chỉ lần ôn đúng hạn mới được lên hộp.
    if (!ok || rec.due <= now) {
      rec.box = ok ? Math.min(rec.box + 1, GAPS.length - 1) : 0;
      rec.due = now + GAPS[rec.box];
    }
    progress[key] = rec;
    saveProgress();
    nextDrill(drillPool(), key);
    buildDrill();
    showDrillStage();
  }

  function showDrillStage() {
    if (!drill) {
      player.load(puzzle.model.solved(), [], { title: 'Luyện tập', text: 'Chọn ít nhất một bước có trường hợp để luyện.' });
    } else if (drill.revealed) {
      player.load(drill.state, drill.moves, { title: drill.item.cs.name, text: drill.item.cs.desc }, drill.groups);
    } else {
      player.load(drill.state, [], { title: 'Luyện tập', text: 'Nhớ lại công thức và làm trên khối của bạn rồi mới mở đáp án. Kéo khối để xem các mặt khuất.' });
    }
  }

  function buildDrill() {
    const box = $('drill'), model = puzzle.model;
    const { methods, method, mi } = currentMethod();
    box.replaceChildren();
    if (methods.length > 1) box.appendChild(methodSwitch(methods, method));
    const btn = (cls, text, fn) => {
      const b = h('button', cls, text);
      b.type = 'button';
      b.addEventListener('click', fn);
      return b;
    };

    const fs = h('fieldset', 'drill__steps');
    fs.appendChild(h('legend', null, 'Luyện các bước'));
    method.steps.forEach((step, si) => {
      if (!step.cases.length) return;
      const key = `${puzzle.id}|${mi}|${si}`;
      const label = h('label', 'drill__step');
      const input = h('input');
      input.type = 'checkbox';
      input.checked = !drillOff[key];
      input.addEventListener('change', () => {
        drillOff[key] = !input.checked;
        drill = null;
        buildDrill();
        showDrillStage();
      });
      label.append(input, ` ${si + 1}. ${step.title}`);
      fs.appendChild(label);
    });
    box.appendChild(fs);

    const pool = drillPool();
    if (!pool.length) {
      drill = null;
      box.appendChild(h('p', 'drill__sum', 'Chọn ít nhất một bước có trường hợp để luyện.'));
      return;
    }
    if (!drill || !pool.some((c) => c.key === drill.item.key)) nextDrill(pool, null);

    const now = Date.now(), n = { new: 0, learning: 0, known: 0 };
    pool.forEach((c) => { n[statusOf(c.key)]++; });
    const due = pool.filter((c) => !progress[c.key] || progress[c.key].due <= now).length;
    box.appendChild(h('p', 'drill__sum', `${pool.length} trường hợp: ${n.new} chưa luyện, ${n.learning} đang học, ${n.known} đã thuộc. ${due} cần ôn bây giờ.`));

    const { item } = drill;
    const card = h('div', 'drill__card');
    const fig = h('div', 'drill__fig');
    fig.appendChild(figure(puzzle, item.step.fig, drill.state));
    const body = h('div', 'drill__body');
    const algLine = h('p', 'case__alg drill__alg');
    const pre = drill.parts[0].pre ? 1 : 0;   // nước xoay U mở đầu đi kèm với gợi ý thứ nhất
    drill.parts.forEach((p, k) => {
      if (k) algLine.append(' ');
      const shown = drill.revealed || (drill.hints > 0 && k < drill.hints + pre);
      algLine.appendChild(h('span', (p.key ? 'alg__g' : 'alg__m') + (shown ? '' : ' alg--hidden'), shown ? p.text : '• • •'));
    });
    const actions = h('div', 'actions');
    if (!drill.revealed) {
      body.append(
        h('h2', 'drill__q', 'Đây là trường hợp nào?'),
        h('p', 'drill__note', `Bước ${item.si + 1}: ${item.step.title}. Nhớ lại tên và công thức, làm trên khối của bạn, rồi mở đáp án.`
          + (drill.extra ? ' Hôm nay bạn đã ôn hết phần đến hạn; đây là luyện thêm.' : '')),
        algLine,
      );
      const hint = btn('btn', 'Gợi ý một cụm', () => { drill.hints++; buildDrill(); });
      hint.disabled = drill.hints + pre >= drill.parts.length;
      actions.append(
        btn('btn btn--primary btn--big', 'Hiện đáp án', () => {
          drill.revealed = true;
          buildDrill();
          showDrillStage();
          player.play();
        }),
        hint,
        btn('btn btn--quiet', 'Bỏ qua', () => { nextDrill(drillPool(), item.key); buildDrill(); showDrillStage(); }),
      );
    } else {
      body.append(h('h2', 'drill__q', item.cs.name), algLine, h('p', 'drill__note', item.cs.desc));
      if (drill.parts[0].pre) body.appendChild(h('p', 'drill__note', 'Nước đầu tiên chỉ là xoay tầng trên (U) để khối giống hình trong bài học.'));
      body.appendChild(h('p', 'drill__ask', 'Bạn có tự nhớ ra được không?'));
      actions.append(
        btn('btn btn--big', 'Chưa nhớ', () => gradeDrill(false)),
        btn('btn btn--primary btn--big', 'Nhớ rồi', () => gradeDrill(true)),
      );
    }
    body.appendChild(actions);
    card.append(fig, body);
    box.appendChild(card);

    if (Object.keys(progress).some((k) => k.startsWith(puzzle.id + '|'))) {
      box.appendChild(btn('btn btn--quiet drill__reset', `Xoá tiến độ luyện tập của khối ${puzzle.name}`, () => {
        if (!window.confirm(`Xoá toàn bộ tiến độ luyện tập của khối ${puzzle.name}?`)) return;
        Object.keys(progress).forEach((k) => { if (k.startsWith(puzzle.id + '|')) delete progress[k]; });
        saveProgress();
        drill = null;
        buildDrill();
        showDrillStage();
        refreshStatuses();
      }));
    }
  }

  /* ---------- Nhập khối ---------- */
  function buildPalette() {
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
    $('btn-solve').addEventListener('click', solve);
    $('btn-scramble').addEventListener('click', () => setNet(puzzle.model.applyAlg(puzzle.model.solved(), puzzle.model.scramble(puzzle.scramble))));
    $('btn-solved').addEventListener('click', () => setNet(puzzle.model.solved()));
    $('btn-clear').addEventListener('click', () => setNet(new Array(puzzle.model.n).fill(GRAY)));
  }

  function buildSolve() {
    if (!nets[puzzle.id]) nets[puzzle.id] = puzzle.model.solved();
    solution = null;
    $('result').replaceChildren();
    const net = buildNet(puzzle, {
      interactive: true,
      onPick: (i) => {
        nets[puzzle.id][i] = paint;
        solution = null;
        $('result').replaceChildren();
        refreshSolve();
        showSolveStage();
      },
    });
    netCells = net.cells;
    $('net').replaceChildren(net.root);
    refreshSolve();
  }

  function setNet(state) {
    nets[puzzle.id] = state.slice();
    solution = null;
    $('result').replaceChildren();
    refreshSolve();
    showSolveStage();
  }

  function refreshSolve() {
    const net = nets[puzzle.id], per = puzzle.model.n / 6;
    const count = new Array(7).fill(0);
    net.forEach((c, i) => {
      count[c]++;
      netCells[i].dataset.c = c;
      netCells[i].setAttribute('aria-label',
        `Mặt ${FACE_NAMES[(i / per) | 0]}, ô ${(i % per) + 1}: ${c === GRAY ? 'chưa tô' : COLOR_NAMES[c]}`);
    });
    paletteButtons.forEach((b, c) => {
      b.setAttribute('aria-checked', String(c === paint));
      b.tabIndex = c === paint ? 0 : -1;
      b.lastChild.textContent = `${count[c]}/${per}`;
      b.classList.toggle('swatch--off', count[c] !== per);
    });
  }

  function showSolveStage() {
    const net = nets[puzzle.id];
    if (solution) {
      const only = puzzle.id === 'p2' ? ' Lời giải chỉ xoay ba mặt Trên (U), Phải (R) và Trước (F).' : '';
      player.load(net, solution, {
        title: `Lời giải: ${solution.length} bước`,
        text: 'Giữ khối đúng hướng đã nhập: mặt Trước quay về phía bạn, mặt Trên ở trên.' + only,
      });
    } else {
      player.load(net, [], {
        title: 'Khối của bạn',
        text: `Tô đủ ${puzzle.model.n} ô rồi bấm “Giải khối này”. Kéo khối để kiểm tra các mặt khuất.`,
      });
    }
  }

  function message(kind, title, text) {
    const box = h('div', 'msg msg--' + kind);
    box.append(h('strong', null, title), h('span', null, text));
    $('result').replaceChildren(box);
  }

  const ERRORS = {
    unfilled: ['Còn ô chưa tô màu.', 'Tô đủ tất cả các ô rồi bấm giải lại.'],
    corner: ['Có góc mang bộ màu không tồn tại trên khối thật.', 'Kiểm tra lại từng góc trên khối 3D, nhất là mặt Sau và mặt Dưới vì hai mặt này dễ nhập ngược.'],
    edge: ['Có cạnh mang cặp màu không tồn tại, hoặc bị trùng.', 'Mỗi cạnh có hai màu của hai mặt kề nhau và không cạnh nào lặp lại. Kiểm tra lại các ô cạnh.'],
    center: ['Các ô tâm chưa đúng.', 'Mỗi màu phải có đủ số ô tâm của nó. Kiểm tra lại các ô ở giữa mỗi mặt.'],
    twist: ['Có một góc bị xoắn tại chỗ.', 'Màu từng mảnh đều hợp lệ nhưng khối không thể giải bằng cách xoay. Kiểm tra lại các ô vừa nhập; nếu đúng với khối thật thì khối đã bị lắp lệch, hãy vặn một góc lại bằng tay.'],
    flip: ['Có một cạnh bị lật tại chỗ.', 'Khối không thể giải bằng cách xoay. Kiểm tra lại hai ô của từng cạnh; nếu đúng với khối thật thì hãy tháo cạnh đó ra lắp lại.'],
    parity: ['Có hai mảnh bị đổi chỗ cho nhau.', 'Trạng thái này không thể tạo ra bằng cách xoay. Kiểm tra lại màu vừa nhập; nếu đúng thì khối đã bị lắp sai.'],
    unsolvable: ['Không giải được trạng thái này.', 'Màu từng mảnh hợp lệ nhưng khối không thể đạt được bằng cách xoay. Kiểm tra lại các ô vừa nhập.'],
  };

  function solve() {
    solution = null;
    message('ok', 'Đang tính…', '');
    const target = puzzle;
    setTimeout(() => {
      if (puzzle !== target) return;
      const r = puzzle.solve(nets[puzzle.id]);
      if (!r.ok) {
        if (r.error === 'count') {
          const per = puzzle.model.n / 6;
          const off = r.count.map((n, c) => (n !== per ? `${COLOR_NAMES[c]} ${n} ô` : null)).filter(Boolean).join(', ');
          message('err', `Mỗi màu phải có đúng ${per} ô.`, `Đang lệch: ${off}.`);
        } else {
          const e = ERRORS[r.error] || ERRORS.unsolvable;
          message('err', e[0], e[1]);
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
      let title = `Giải được trong ${r.moves.length} bước.`;
      if (puzzle.optimal) title = `Giải được trong ${r.moves.length} bước, ngắn nhất có thể.`;
      if (r.phases) title = `Giải được trong ${r.moves.length} bước: ` + r.phases.map((p) => `${p.name} ${p.count}`).join(', ') + '.';
      message('ok', title, puzzle.model.algToString(r.moves));
      showSolveStage();
      document.querySelector('.stage').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
      player.play();
    }, 30);
  }

  /* ---------- Chuyển khối và chuyển tab ---------- */
  function syncHash() {
    history.replaceState(null, '', '#' + HASH[puzzle.id] + (tab === 'solve' ? '-giai' : tab === 'drill' ? '-luyen' : ''));
  }

  function showTab() {
    TABS.forEach((t) => {
      $('tabbtn-' + t).setAttribute('aria-selected', String(t === tab));
      $('tab-' + t).hidden = t !== tab;
    });
    if (tab === 'solve') showSolveStage();
    else if (tab === 'drill') { buildDrill(); showDrillStage(); }
    else if (learnView) player.load(learnView.state, learnView.moves, learnView.caption, learnView.groups);
    else player.load(puzzle.model.solved(), [], freeCaption());
    if (tab === 'learn') refreshStatuses();
  }

  function selectPuzzle(id) {
    puzzle = PUZZLES[id];
    Object.keys(PUZZLES).forEach((k) => $('pz-' + k).setAttribute('aria-pressed', String(k === id)));
    document.title = `Giải Rubik ${puzzle.name}`;
    $('title-name').textContent = puzzle.name;
    learnView = null;
    drill = null;
    player.setPuzzle(puzzle);
    buildLessons();
    buildSolve();
    showTab();
  }

  const nav = $('puzzles');
  Object.values(PUZZLES).forEach((p) => {
    const b = h('button', 'tabs__btn', p.name);
    b.type = 'button';
    b.id = 'pz-' + p.id;
    b.addEventListener('click', () => { selectPuzzle(p.id); syncHash(); });
    nav.appendChild(b);
  });
  TABS.forEach((t) => $('tabbtn-' + t).addEventListener('click', () => { tab = t; showTab(); syncHash(); }));
  buildPalette();

  const hash = location.hash.slice(1);
  function fromHash() {
    const hs = location.hash.slice(1);
    tab = hs.endsWith('giai') ? 'solve' : hs.endsWith('luyen') ? 'drill' : 'learn';
    selectPuzzle(Object.keys(HASH).find((k) => hs.startsWith(HASH[k])) || 'p2');
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);
  window.rubikApp = { player, puzzles: PUZZLES };

  // Mở màn: một khối bị xáo tự giải.
  if (tab === 'learn' && !hash) {
    const first = puzzle;
    setTimeout(() => {
      if (puzzle !== first || tab !== 'learn' || learnView) return;
      const state = first.model.applyAlg(first.model.solved(), first.model.scramble(first.scramble));
      const r = first.solve(state);
      if (!r.ok || !r.moves.length) return;
      learnView = {
        state, moves: r.moves,
        caption: {
          title: 'Xem khối tự giải',
          text: `Khối này vừa bị xáo và được giải trong ${r.moves.length} bước. Khối 2×2 nào cũng giải được trong tối đa 11 bước. Chọn loại khối ở trên, rồi chọn một trường hợp để học hoặc nhập khối của bạn.`,
        },
      };
      player.load(state, r.moves, learnView.caption);
      if (!reduceMotion.matches) player.play();
    }, 60);
  }
})();
