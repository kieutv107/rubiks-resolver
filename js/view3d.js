/* Hiển thị 3D bằng CSS transform: CubeView cho khối N×N, SkewbView cho Skewb.
 * Cả hai có chung giao diện: state, setState(), move() (có hoạt ảnh), cancel(). */
(function () {
  'use strict';
  const { FACES, NORMALS, RIGHT, DOWN } = window.NxN;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const div = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  // Trục và góc CSS cho 1/4 vòng theo chiều kim đồng hồ của từng mặt.
  const SPIN = [['Y', -90], ['X', 90], ['Z', 90], ['Y', 90], ['X', -90], ['Z', -90]];

  class View {
    constructor(el, model, opts) {
      this.el = el;
      this.model = model;
      this.gen = 0;
      this.anims = [];
      this.stickers = new Array(model.n);
      this.rx = opts.rx == null ? -26 : opts.rx;
      this.ry = opts.ry == null ? -36 : opts.ry;
      this.home = [this.rx, this.ry];
      el.replaceChildren();
      el.className = el.className.replace(/\b(cube3d|skewb3d)\S*/g, '').trim();
      el.classList.add('cube3d');
      this.body = div('cube3d__body');
      el.appendChild(this.body);
      this._applyView();
      if (opts.interactive !== false) this._bindDrag();
    }

    setState(state) {
      this.state = state.slice();
      this.stickers.forEach((el, i) => { el.dataset.c = this.state[i]; });
    }

    cancel() {
      this.gen++;
      this.anims.forEach((a) => a.cancel());
      this.anims = [];
    }

    async _animate(pivots, transformTo, transformFrom, next, ms) {
      if (!(ms > 0) || !pivots.length || !pivots[0].animate) { this.setState(next); return true; }
      const gen = this.gen;
      const anims = pivots.map((p) => p.animate(
        [{ transform: transformFrom }, { transform: transformTo }],
        { duration: ms, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }
      ));
      this.anims = anims;
      try {
        await Promise.all(anims.map((a) => a.finished));
      } catch (e) {
        return false;
      }
      if (gen !== this.gen) return false;
      this.setState(next);
      anims.forEach((a) => a.cancel());
      this.anims = [];
      return true;
    }

    _applyView() {
      this.body.style.transform = `rotateX(${this.rx}deg) rotateY(${this.ry}deg)`;
    }

    _bindDrag() {
      const el = this.el;
      let last = null;
      el.classList.add('cube3d--drag');
      const on = (type, fn) => {
        el.addEventListener(type, fn);
        (this._off = this._off || []).push(() => el.removeEventListener(type, fn));
      };
      on('pointerdown', (e) => { last = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
      on('pointermove', (e) => {
        if (!last) return;
        this.ry += (e.clientX - last[0]) * 0.6;
        this.rx = Math.max(-85, Math.min(85, this.rx - (e.clientY - last[1]) * 0.6));
        last = [e.clientX, e.clientY];
        this._applyView();
      });
      on('pointerup', () => { last = null; });
      on('pointercancel', () => { last = null; });
      on('dblclick', () => { [this.rx, this.ry] = this.home; this._applyView(); });
    }

    destroy() {
      this.cancel();
      (this._off || []).forEach((f) => f());
      this.el.classList.remove('cube3d--drag');
      this.el.replaceChildren();
    }
  }

  /* ---------- Khối N×N ---------- */
  class CubeView extends View {
    constructor(el, model, opts = {}) {
      super(el, model, opts);
      const M = model.M;
      el.style.setProperty('--n', model.N);
      this.cubies = [];
      for (let x = -M; x <= M; x += 2) for (let y = -M; y <= M; y += 2) for (let z = -M; z <= M; z += 2) {
        const pos = [x, y, z];
        if (!pos.some((v) => Math.abs(v) === M)) continue;
        const pivot = div('cube3d__pivot');
        const cubie = div('cube3d__cubie');
        cubie.style.setProperty('--x', x / 2);
        cubie.style.setProperty('--y', -y / 2);
        cubie.style.setProperty('--z', z / 2);
        for (let f = 0; f < 6; f++) {
          const outer = dot(pos, NORMALS[f]) === M;
          if (!outer && opts.full === false) continue;
          const face = div('cube3d__face cube3d__face--' + FACES[f]);
          if (outer) {
            const st = div('sticker');
            face.appendChild(st);
            this.stickers[model.find(pos, NORMALS[f])] = st;
          }
          cubie.appendChild(face);
        }
        pivot.appendChild(cubie);
        this.body.appendChild(pivot);
        this.cubies.push({ pos, pivot });
      }
      this.setState(model.solved());
    }

    move(m, ms) {
      const M = this.model.M, lo = m.lo || 0, hi = m.hi || 0;
      const layer = this.cubies.filter((c) => {
        const l = (M - dot(c.pos, NORMALS[m.face])) / 2;
        return l >= lo && l <= hi;
      }).map((c) => c.pivot);
      const [axis, deg] = SPIN[m.face];
      const angle = deg * (m.turns === 3 ? -1 : m.turns);
      return this._animate(layer, `rotate${axis}(${angle}deg)`, `rotate${axis}(0deg)`, this.model.apply(this.state, m), ms);
    }
  }

  /* ---------- Skewb ---------- */
  const css = (v) => [v[0], -v[1], v[2]];
  const SHAPES = [
    [[50, 0], [100, 50], [50, 100], [0, 50]],
    [[0, 0], [50, 0], [0, 50]],
    [[50, 0], [100, 0], [100, 50]],
    [[0, 50], [50, 100], [0, 100]],
    [[100, 50], [100, 100], [50, 100]],
  ];
  const poly = (pts) => 'polygon(' + pts.map((p) => `${p[0].toFixed(2)}% ${p[1].toFixed(2)}%`).join(',') + ')';
  function inset(pts, by) {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    return pts.map((p) => {
      const dx = cx - p[0], dy = cy - p[1], len = Math.hypot(dx, dy);
      return [p[0] + (dx / len) * by, p[1] + (dy / len) * by];
    });
  }
  const mat = (u, w, n, t) => `matrix3d(${u[0]},${u[1]},${u[2]},0,${w[0]},${w[1]},${w[2]},0,${n[0]},${n[1]},${n[2]},0,${t[0]},${t[1]},${t[2]},1)`;

  class SkewbView extends View {
    constructor(el, model, opts = {}) {
      super(el, model, opts);
      el.classList.add('skewb3d');
      this.scale = div('skewb3d__scale');
      this.body.appendChild(this.scale);
      this.pivots = [];
      // Mỗi mảnh là một hộp vừa khít (tâm: hình vuông xoay 45°, góc: hộp 50×50 cắt chéo)
      // để các lớp 3D không chồng lên nhau và trình duyệt sắp xếp chiều sâu đúng.
      const A = 50 * Math.SQRT2;
      model.stickers.forEach((s, i) => {
        const f = s.face;
        const u = css(RIGHT[f]), w = css(DOWN[f]), n = css(NORMALS[f]);
        const pivot = div('cube3d__pivot');
        const piece = div('skewb3d__piece');
        const st = div('sticker');
        // Mặt trong màu đen, chỉ thấy khi nhìn vào ruột khối lúc một nửa đang quay.
        const back = opts.full === false ? null : div('skewb3d__piece');
        if (back) {
          back.style.width = back.style.height = (s.k === 0 ? A : 50) + 'px';
          pivot.appendChild(back);
        }
        if (s.k === 0) {
          const u2 = [0, 1, 2].map((k) => (u[k] + w[k]) / Math.SQRT2);
          const w2 = [0, 1, 2].map((k) => (w[k] - u[k]) / Math.SQRT2);
          piece.style.width = piece.style.height = A + 'px';
          const t = [0, 1, 2].map((k) => 50 * n[k] - 50 * w[k]);
          piece.style.transform = mat(u2, w2, n, t);
          st.style.inset = '5.5%';
          st.style.borderRadius = '6%';
          if (back) back.style.transform = mat(w2, u2, n.map((x) => -x), t);
        } else {
          const ox = (s.k - 1) & 1 ? 50 : 0, oy = (s.k - 1) >> 1 ? 50 : 0;
          const shape = SHAPES[s.k].map((p) => [(p[0] - ox) * 2, (p[1] - oy) * 2]);
          piece.style.width = piece.style.height = '50px';
          const t = [0, 1, 2].map((k) => 50 * n[k] + (ox - 50) * u[k] + (oy - 50) * w[k]);
          piece.style.transform = mat(u, w, n, t);
          piece.style.clipPath = poly(shape);
          if (back) {
            back.style.transform = mat(w, u, n.map((x) => -x), t);
            back.style.clipPath = poly(shape.map((q) => [q[1], q[0]]));
          }
          st.style.clipPath = poly(inset(shape, 11));
        }
        piece.appendChild(st);
        pivot.appendChild(piece);
        this.scale.appendChild(pivot);
        this.pivots.push(pivot);
        this.stickers[i] = st;
      });
      this.setState(model.solved());
    }

    move(m, ms) {
      const v = this.model.AXES[m.axis];
      const group = this.pivots.filter((_, i) => dot(this.model.stickers[i].pos, v) > 0);
      const a = css(v), angle = m.turns === 1 ? 120 : -120;
      return this._animate(group, `rotate3d(${a[0]},${a[1]},${a[2]},${angle}deg)`, `rotate3d(${a[0]},${a[1]},${a[2]},0deg)`,
        this.model.apply(this.state, m), ms);
    }
  }

  window.createView = (el, model, opts) => (model.kind === 'skewb' ? new SkewbView(el, model, opts || {}) : new CubeView(el, model, opts || {}));
})();
