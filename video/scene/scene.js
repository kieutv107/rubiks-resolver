/* Trang cảnh quay: renderFrame(desc) vẽ đúng một khung hình từ bản mô tả, không dùng đồng hồ. */
(function () {
  'use strict';
  const { NORMALS } = window.NxN;
  const model = window.NxN.create(2);
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const svgEl = (tag, attrs) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Trục và góc CSS cho 1/4 vòng theo chiều kim đồng hồ của từng mặt (giống js/view3d.js).
  const SPIN = [['Y', -90], ['X', 90], ['Z', 90], ['Y', 90], ['X', -90], ['Z', -90]];
  const STEPS = ['Trắng', 'Vàng', 'Đổi chỗ'];

  const cube = window.createView($('cube'), model, { interactive: false });
  const thumb = window.createView($('thumb-cube'), model, { interactive: false });
  STEPS.forEach((name, i) => $('steps').appendChild(el('li', '', `${i + 1}. ${name}`)));

  // Hình nhìn từ trên xuống, kèm dải mỏng của bốn mặt bên (bản riêng của topView trong js/app.js).
  function topView(state, arrows) {
    const N = 2, per = 4, pitch = 56 / N, cell = pitch - 2, t = 8, m = t + 3, W = 2 * m + 54;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${W}`, class: 'topview' });
    const rect = (x, y, w, h, i, r) => {
      const e = svgEl('rect', { x, y, width: w, height: h, rx: r });
      e.dataset.c = state[i];
      svg.appendChild(e);
    };
    for (let k = 0; k < N; k++) {
      for (let c = 0; c < N; c++) rect(m + c * pitch, m + k * pitch, cell, cell, k * N + c, 3);
      rect(m + k * pitch, 0, cell, t, 5 * per + (N - 1 - k), 2);
      rect(m + k * pitch, m + 54 + 3, cell, t, 2 * per + k, 2);
      rect(0, m + k * pitch, t, cell, 4 * per + k, 2);
      rect(m + 54 + 3, m + k * pitch, t, cell, per + (N - 1 - k), 2);
    }
    arrows.forEach(([a, b, both]) => {
      const pt = (i) => [m + (i % N) * pitch + cell / 2, m + Math.floor(i / N) * pitch + cell / 2];
      const [ax, ay] = pt(a), [bx, by] = pt(b);
      const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
      const pad = 4.5, hd = 6, hw = 3.4;
      const head = (tx, ty, sx, sy) => `${tx},${ty} ${tx - sx * hd - sy * hw},${ty - sy * hd + sx * hw} ${tx - sx * hd + sy * hw},${ty - sy * hd - sx * hw}`;
      const g = svgEl('g', { class: 'topview__arrow' });
      g.appendChild(svgEl('line', {
        x1: ax + ux * (pad + (both ? hd : 0)), y1: ay + uy * (pad + (both ? hd : 0)),
        x2: bx - ux * (pad + hd), y2: by - uy * (pad + hd),
      }));
      g.appendChild(svgEl('polygon', { points: head(bx - ux * pad, by - uy * pad, ux, uy) }));
      if (both) g.appendChild(svgEl('polygon', { points: head(ax + ux * pad, ay + uy * pad, -ux, -uy) }));
      svg.appendChild(g);
    });
    return svg;
  }

  function drawStrip(strip) {
    const root = $('strip'), now = $('now');
    root.replaceChildren();
    now.replaceChildren();
    if (!strip) return;
    root.className = 'strip' + (strip.tokens.length > 14 ? ' strip--tight' : '');
    let group = null, last = -2;
    strip.tokens.forEach((tok, i) => {
      const box = el('div', 'tok' + (i === strip.active ? ' is-now' : i < strip.done ? ' is-done' : ''), tok.text);
      if (tok.group < 0) { root.appendChild(box); last = -2; return; }
      if (tok.group !== last) {
        group = el('div', 'strip__group');
        group.appendChild(el('div', 'strip__row'));
        if (tok.block) group.appendChild(el('div', 'strip__name', tok.block));
        root.appendChild(group);
        last = tok.group;
      }
      group.firstChild.appendChild(box);
    });
    const active = strip.tokens[strip.active];
    if (active) { now.appendChild(el('b', '', active.text)); now.appendChild(document.createTextNode(active.word)); }
  }

  window.renderFrame = function (d) {
    $('title').textContent = d.chapter.title;
    [...$('steps').children].forEach((li, i) => {
      li.className = d.chapter.step === i + 1 ? 'is-now' : d.chapter.step > i + 1 ? 'is-done' : '';
    });
    cube.setState(d.stickers);
    cube.cubies.forEach((c) => {
      let tf = '';
      if (d.motion) {
        const layer = (model.M - dot(c.pos, NORMALS[d.motion.face])) / 2;
        if (layer >= d.motion.lo && layer <= d.motion.hi) tf = `rotate${SPIN[d.motion.face][0]}(${SPIN[d.motion.face][1] * d.motion.quarters}deg)`;
      }
      c.pivot.style.transform = tf;
    });
    $('thumb').hidden = !d.thumb;
    if (d.thumb) thumb.setState(d.thumb);
    $('keyword').textContent = d.keyword || '';
    $('keyword').classList.toggle('keyword--url', !!d.keyword && !/\s/.test(d.keyword) && d.keyword.length > 16);
    $('side').classList.toggle('side--thumb', !!d.thumb);
    const top = $('top');
    top.replaceChildren();
    if (d.top) { top.appendChild(el('div', 'topbox__label', 'Nhìn từ trên xuống')); top.appendChild(topView(d.top.stickers, d.top.arrows)); }
    $('card').hidden = !d.card;
    $('card-text').textContent = d.card ? d.card.text : '';
    drawStrip(d.strip);
  };

  // Nạp mọi tập con của phông chữ trước khung đầu tiên; nếu không, khung đầu có thể vẽ bằng phông dự phòng.
  window.sceneReady = Promise.all([...document.fonts].map((f) => f.load().catch(() => null)))
    .then(() => document.fonts.ready)
    .then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
})();
