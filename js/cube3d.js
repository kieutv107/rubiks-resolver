/* Khối 3D dựng bằng CSS transform. Cần window.Cube (cube.js). */
(function () {
  'use strict';
  const { FACES, NORMALS, STICKERS, CORNERS, applyMove } = window.Cube;

  // Trục và góc CSS cho một lần quay 90° theo chiều kim đồng hồ của từng mặt.
  const SPIN = [['Y', -90], ['X', 90], ['Z', 90], ['Y', 90], ['X', -90], ['Z', -90]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  class Cube3D {
    constructor(el, { interactive = true, full = true } = {}) {
      this.el = el;
      this.gen = 0;
      this.anims = [];
      this.stickers = new Array(24);
      this.pivots = [];
      this.rx = -26;
      this.ry = -36;
      el.classList.add('cube3d');
      this.body = document.createElement('div');
      this.body.className = 'cube3d__body';
      el.appendChild(this.body);

      CORNERS.forEach((c) => {
        const pivot = document.createElement('div');
        pivot.className = 'cube3d__pivot';
        const cubie = document.createElement('div');
        cubie.className = 'cube3d__cubie';
        cubie.style.setProperty('--x', c[0] * 0.5);
        cubie.style.setProperty('--y', -c[1] * 0.5);
        cubie.style.setProperty('--z', c[2] * 0.5);
        for (let f = 0; f < 6; f++) {
          const outer = dot(c, NORMALS[f]) === 1;
          if (!outer && !full) continue;
          const face = document.createElement('div');
          face.className = 'cube3d__face cube3d__face--' + FACES[f];
          if (outer) {
            const i = STICKERS.findIndex((s) => s.face === f && s.pos.every((v, k) => v === c[k]));
            const st = document.createElement('div');
            st.className = 'sticker';
            face.appendChild(st);
            this.stickers[i] = st;
          }
          cubie.appendChild(face);
        }
        pivot.appendChild(cubie);
        this.body.appendChild(pivot);
        this.pivots.push(pivot);
      });

      this.setState(window.Cube.solvedState());
      this._applyView();
      if (interactive) this._bindDrag();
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

    // Quay một mặt có hoạt ảnh. Trả về false nếu bị huỷ giữa chừng.
    async move(m, ms) {
      const next = applyMove(this.state, m.face, m.turns);
      const layer = this.pivots.filter((_, ci) => dot(CORNERS[ci], NORMALS[m.face]) === 1);
      if (!(ms > 0) || !layer[0].animate) {
        this.setState(next);
        return true;
      }
      const gen = this.gen;
      const [axis, deg] = SPIN[m.face];
      const angle = deg * (m.turns === 3 ? -1 : m.turns);
      const anims = layer.map((p) => p.animate(
        [{ transform: `rotate${axis}(0deg)` }, { transform: `rotate${axis}(${angle}deg)` }],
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
      el.addEventListener('pointerdown', (e) => {
        last = [e.clientX, e.clientY];
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!last) return;
        this.ry += (e.clientX - last[0]) * 0.6;
        this.rx = Math.max(-85, Math.min(85, this.rx - (e.clientY - last[1]) * 0.6));
        last = [e.clientX, e.clientY];
        this._applyView();
      });
      const end = () => { last = null; };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('dblclick', () => { this.rx = -26; this.ry = -36; this._applyView(); });
    }
  }

  window.Cube3D = Cube3D;
})();
