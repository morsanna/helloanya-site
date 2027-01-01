{
  // Animated product screens on the Lodging Splits page. Each screen is assembled from pieces
  // of the real screenshots; the still image in the HTML stays for people without scripts.
  const V = new URL(document.currentScript.src).search;
  const url = (name) => `url(case/img/splits/${name}${V})`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const STOP = Symbol('stop');

  // One clock per demo. It ticks only while the demo is on screen and not paused.
  class Clock {
    constructor(el) {
      this.seen = false; this.paused = false; this.run = 0;
      new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }, { threshold: 0.35 }).observe(el);
    }
    // calls step(0..1) until ms have passed
    tween(ms, step = () => {}) {
      const run = this.run;
      return new Promise((done, fail) => {
        let spent = 0, last = performance.now();
        const tick = (now) => {
          if (run !== this.run) return fail(STOP);
          if (this.seen && !this.paused) spent += Math.min(50, Math.max(0, now - last));
          last = now;
          const t = Math.min(1, spent / ms);
          step(t);
          if (t < 1) requestAnimationFrame(tick); else done();
        };
        requestAnimationFrame(tick);
      });
    }
    wait(ms) { return this.tween(ms); }
    async loop(scene) {
      const run = ++this.run;
      try { while (run === this.run) await scene(); } catch (e) { if (e !== STOP) throw e; }
    }
  }

  const box = (cls, x, y, w, h, parent) => {
    const el = document.createElement('div');
    el.className = cls;
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    parent.append(el);
    return el;
  };
  // a rectangle cut out of a screenshot, placed where it stood
  const piece = (src, [x, y, w, h], parent, cls = 'move') => {
    const el = box(`piece ${cls}`, x, y, w, h, parent);
    el.style.backgroundImage = `${url(src)}`;
    el.style.backgroundPosition = `${-x}px ${-y}px`;
    return el;
  };
  const stage = (el, width) => {
    const cam = $('.anim__cam', el);
    cam.style.width = `${width}px`;
    let view = { x: 0, y: 0, zoom: 1 };
    const draw = () => {
      const k = el.clientWidth / width;
      cam.style.transform = `scale(${k * view.zoom}) translate(${-view.x}px, ${-view.y}px)`;
    };
    new ResizeObserver(() => { el.classList.add('is-still'); draw(); requestAnimationFrame(() => el.classList.remove('is-still')); }).observe(el);
    return { cam, look: (v) => { view = { x: 0, y: 0, zoom: 1, ...v }; draw(); } };
  };

  const CURSOR = `<i class="c-tap"></i>
    <svg class="c-arrow" viewBox="0 0 24 24"><path d="M1 1v17.2l4.5-4.1 2.8 6.5 3.1-1.3-2.8-6.4h6.2z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>
    <svg class="c-hand" viewBox="8 2 24 24"><path d="M13.6 12.9V5.2a1.7 1.7 0 0 1 3.4 0v5.3l.1-.9a1.6 1.6 0 0 1 3.2.2v.9a1.6 1.6 0 0 1 3.1.4v.8a1.5 1.5 0 0 1 2.9.5v4.4c0 4.2-2.3 6.7-6.2 6.7-3.300 0-4.700-1.200-6.200-3.800l-3.200-5.400c-.9-1.600 1.200-2.900 2.400-1.600z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>
    <svg class="c-text" viewBox="4 4 24 24"><path d="M1 -4c2 0 3 .6 3 2v12c0 1.400-1 2-3 2M7 -4c-2 0-3 .6-3 2M7 12c-2 0-3-.6-3-2M2.500 4.500h3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M1 -4c2 0 3 .6 3 2v12c0 1.400-1 2-3 2M7 -4c-2 0-3 .6-3 2M7 12c-2 0-3-.6-3-2M2.500 4.500h3" fill="none" stroke="#111" stroke-width="1.300" stroke-linecap="round"/></svg>`;

  // A hand on a mouse: curved path, slow start and stop, longer way takes longer
  class Cursor {
    constructor(clock, cam) {
      this.clock = clock; this.el = box('cursor is-hidden', 0, 0, 84, 84, cam);
      this.el.innerHTML = CURSOR; this.shape('arrow'); this.put(0, 0);
    }
    shape(s) { this.el.dataset.shape = s; }
    put(x, y) { this.x = x; this.y = y; this.el.style.transform = `translate(${x}px, ${y}px)`; }
    show(on) { this.el.classList.toggle('is-hidden', !on); }
    async to(x, y, shape = 'arrow') {
      const { x: x0, y: y0 } = this, dx = x - x0, dy = y - y0, far = Math.hypot(dx, dy);
      const bend = 0.09, cx = x0 + dx / 2 - dy * bend, cy = y0 + dy / 2 + dx * bend;
      await this.clock.tween(Math.min(1150, 380 + far * 0.42), (p) => {
        const t = p ** 3 * (10 - 15 * p + 6 * p * p), q = 1 - t;
        this.put(q * q * x0 + 2 * q * t * cx + t * t * x, q * q * y0 + 2 * q * t * cy + t * t * y);
        this.shape(p > 0.86 ? shape : p > 0.1 ? 'arrow' : this.el.dataset.shape);
      });
    }
    async click(target) {
      target?.classList.add('is-hover');
      await this.clock.wait(170);
      this.el.classList.add('is-down'); target?.classList.add('is-down');
      await this.clock.wait(200);
      this.el.classList.remove('is-down'); target?.classList.remove('is-down');
    }
  }

  const pauseButton = (panel, clock) => {
    if (still) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pause';
    const draw = () => {
      b.setAttribute('aria-label', clock.paused ? 'Play animation' : 'Pause animation');
      b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${clock.paused ? 'M5 3.2v9.6l8-4.8z' : 'M4 3h2.8v10H4zM9.2 3H12v10H9.2z'}"/></svg>`;
    };
    b.addEventListener('click', () => { clock.paused = !clock.paused; draw(); });
    draw(); panel.append(b);
  };

  // Clears the still image and waits until every piece is loaded, so nothing blinks
  const prepare = async (el, files) => {
    el.classList.add('is-loading');
    await Promise.all(files.map((f) => { const i = new Image(); i.src = `case/img/splits/${f}${V}`; return i.decode(); }));
    const cam = document.createElement('div');
    cam.className = 'anim__cam';
    el.replaceChildren(cam);
    el.classList.remove('is-loading');
  };

  /* ---------- A traveler copies the receipt into the form ---------- */
  const traveler = async (panel) => {
    const el = $('.anim', panel);
    await prepare(el, ['anim/form.webp', 'anim/result.webp', 'anim/t1.webp', 'anim/t2.webp', 'anim/digits.png']);
    const phone = $('.showcase__phone', panel), clock = new Clock(el), { cam, look } = stage(el, 3360);
    const G = { $: [0, 19], 5: [23, 20], 0: [47, 22], '.': [100, 7], 6: [111, 20], 4: [135, 22], 2: [161, 17], 8: [182, 24] };
    piece('anim/form.webp', [0, 0, 3360, 2352], cam, '');
    const balance = box('digits', 1585, 2070, 300, 38, cam);
    const setBalance = (text) => {
      balance.replaceChildren(...[...text].map((c) => {
        const s = document.createElement('i'), [x, w] = G[c];
        s.style.cssText = `width:${w}px;height:38px;background:${url('anim/digits.png')} ${-x}px 0`;
        return s;
      }));
      balance.classList.toggle('is-zero', text === '$0.00');
    };
    const field = (src, x, y, w, stops, top) => ({
      stops, x, focus: box('focus', 126, top, 403, 73, cam),
      cover: Object.assign(box('', 138, top + 6, 260, 60, cam), { hidden: true }),
      text: Object.assign(piece(src, [0, 0, w, 55], cam, ''), {}), caret: box('caret', x, y + 13, 3, 32, cam), y,
    });
    const room = field('anim/t1.webp', 150, 1336, 101, [12, 33, 53, 59, 78, 98], 1327);
    const taxes = field('anim/t2.webp', 151, 1480, 73, [18, 35, 50, 70], 1471);
    for (const f of [room, taxes]) { f.cover.style.background = '#fff'; f.text.style.left = `${f.x}px`; f.text.style.top = `${f.y}px`; }
    const typed = (f, n) => {
      const at = n ? f.stops[n - 1] : 0;
      f.cover.hidden = !n;
      f.text.style.clipPath = `inset(0 calc(100% - ${at}px) 0 0)`;
      f.caret.style.left = `${f.x + at + 1}px`;
    };
    const focus = (f) => [room, taxes].forEach((x) => { x.focus.classList.toggle('is-on', x === f); x.caret.classList.toggle('is-on', x === f); });
    const type = async (f, keys, sums) => {
      for (let i = 0; i < keys.length; i++) {
        await clock.wait(keys[i]);
        typed(f, i + 1);
        if (sums[i]) setBalance(sums[i]);
      }
    };
    const finalize = box('press', 128, 1911, 299, 80, cam);
    const markRoom = box('mark', 2076, 1091, 1222, 24, cam), markTax = box('mark', 2076, 1116, 1222, 74, cam);
    const result = box('anim__layer', 0, 0, 3360, 2352, cam);
    const blank = box('move', 80, 1020, 1856, 1332, result);
    blank.style.cssText += 'background:#f8f8fa;border:solid #eeeef2;border-width:0 2px';
    const rows = [];
    for (let day = 0; day < 3; day++) for (const [a, b] of [[0, 74], [74, 224], [224, 376], [376, 496]]) {
      const y = 1040 + day * 496 + a;
      if (y < 2352) rows.push(piece('anim/result.webp', [84, y, 1848, Math.min(b - a, 2352 - y)], result));
    }
    const showResult = (on) => {
      blank.classList.toggle('is-hidden', !on);
      rows.forEach((r, i) => { r.style.transitionDelay = on ? `${120 + i * 60}ms` : '0ms'; r.style.transform = on ? '' : 'translateY(36px)'; r.classList.toggle('is-hidden', !on); });
    };
    const cursor = new Cursor(clock, cam);
    const reset = () => {
      look({}); setBalance('$504.64'); typed(room, 0); typed(taxes, 0); focus(null); showResult(false);
      markRoom.classList.remove('is-on'); markTax.classList.remove('is-on'); finalize.classList.remove('is-hover');
      phone.classList.remove('is-in'); cursor.put(2500, 1960); cursor.shape('arrow'); cursor.show(false);
    };
    reset();
    if (still) { typed(room, 6); typed(taxes, 4); setBalance('$0.00'); phone.classList.add('is-in'); }
    else clock.loop(async () => {
      reset();
      await clock.wait(700);
      cursor.show(true);
      // reads the receipt: the room, then the three taxes
      await cursor.to(3150, 1108); markRoom.classList.add('is-on');
      await clock.wait(650);
      await cursor.to(3140, 1160); markTax.classList.add('is-on');
      await clock.wait(850);
      // goes to the form
      look({ x: 0, y: 840, zoom: 1.68 });
      await cursor.to(300, 1364, 'text');
      await cursor.click(); focus(room);
      await clock.wait(260);
      await type(room, [120, 170, 130, 240, 110, 95], ['$500.64', '$464.64', '$88.64']);
      await clock.wait(420);
      await cursor.to(330, 1508, 'text');
      await cursor.click(); focus(taxes);
      await clock.wait(320);
      await type(taxes, [130, 120, 260, 170, 150], ['$80.64', '$0.64', '$0.24', '$0.00']);
      await clock.wait(900);
      await cursor.to(330, 1958, 'hand');
      focus(null);
      await cursor.click(finalize);
      await clock.wait(120);
      markRoom.classList.remove('is-on'); markTax.classList.remove('is-on');
      showResult(true);
      await clock.wait(500);
      look({});
      cursor.shape('arrow');
      await cursor.to(1180, 2140); cursor.show(false);
      await clock.wait(500);
      phone.classList.add('is-in');
      await clock.wait(4200);
    });
    pauseButton(panel, clock);
  };

  /* ---------- An admin sets the company rules ---------- */
  const admin = async (panel) => {
    const el = $('.anim', panel);
    await prepare(el, ['rules.webp', 'anim/modal.webp', 'anim/modal-empty.webp']);
    const clock = new Clock(el), { cam, look } = stage(el, 3360);
    look({});
    piece('rules.webp', [0, 0, 3360, 2100], cam, '');
    box('', 560, 740, 2800, 1360, cam).style.background = '#fff';
    const X = 570, W = 2730;
    const rule = piece('rules.webp', [X, 740, W, 112], cam), rest = piece('rules.webp', [X, 852, W, 648], cam);
    const f1 = piece('rules.webp', [X, 1500, W, 112], cam), f2 = piece('rules.webp', [X, 1612, W, 112], cam);
    const more = piece('rules.webp', [X, 1740, 260, 100], cam);
    const glow = [rule, f1, f2].map((p) => { const g = box('glow', 0, 0, W, 110, p); g.style.position = 'absolute'; return g; });
    const newRule = box('press', 3058, 360, 222, 80, cam), addField = box('press press--dark', 10, 16, 214, 64, more);
    addField.style.position = 'absolute';
    const dim = box('dim', 0, 0, 3360, 2100, cam);
    const modal = box('modal', 740, 560, 1880, 824, cam);
    modal.style.background = `${url('anim/modal-empty.webp')}`;
    const filled = box('', 0, 0, 1880, 824, modal); filled.style.position = 'absolute'; filled.style.background = `${url('anim/modal.webp')}`;
    const save = box('press', 1704, 712, 112, 64, modal); save.style.position = 'absolute';
    const fill = (right) => { filled.style.clipPath = `inset(0 ${right}% 0 0)`; };
    const open = (on) => { dim.classList.toggle('is-hidden', !on); modal.classList.toggle('is-hidden', !on); };
    const set = (r, n) => {
      const up = r ? 0 : -112, y = (d) => `translateY(${d}px)`;
      rule.classList.toggle('is-hidden', !r); rule.style.transform = y(r ? 0 : -50);
      rest.style.transform = y(up);
      [f1, f2].forEach((f, i) => { const on = n > i; f.classList.toggle('is-hidden', !on); f.style.transform = y(on ? up : up - 50); });
      more.style.transform = y(up - 112 * (2 - n));
    };
    const flash = async (i) => { glow[i].classList.add('is-on'); await clock.wait(260); glow[i].classList.remove('is-on'); };
    const cursor = new Cursor(clock, cam);
    set(false, 0); open(false); fill(100);
    if (still) set(true, 2);
    else clock.loop(async () => {
      set(false, 0); open(false); fill(100);
      [newRule, addField, save].forEach((b) => b.classList.remove('is-hover'));
      cursor.put(2300, 1500); cursor.shape('arrow'); cursor.show(false);
      await clock.wait(900);
      cursor.show(true);
      await cursor.to(3190, 412, 'hand'); await cursor.click(newRule);
      open(true); newRule.classList.remove('is-hover');
      await clock.wait(500);
      await cursor.to(1280, 902, 'hand'); await cursor.click(); fill(38.4);
      await clock.wait(350);
      await cursor.to(2200, 906, 'hand'); await cursor.click(); fill(0);
      await clock.wait(500);
      await cursor.to(2505, 1310, 'hand'); await cursor.click(save);
      open(false); await clock.wait(160);
      set(true, 0); await flash(0);
      await clock.wait(600);
      await cursor.to(690, 1572, 'hand'); await cursor.click(addField);
      set(true, 1); await flash(1);
      await clock.wait(250);
      await cursor.to(700, 1688, 'hand'); await cursor.click(addField);
      set(true, 2); await flash(2);
      addField.classList.remove('is-hover');
      cursor.shape('arrow'); await cursor.to(1500, 1880); cursor.show(false);
      await clock.wait(2800);
    });
    pauseButton(panel, clock);
  };

  // if a picture fails to load, the still screenshot simply stays
  const start = (panel, scene) => panel && scene(panel).catch(() => $('.anim', panel).classList.remove('is-loading'));
  start($('.showcase'), traveler);
  start($('.anim.rules')?.closest('.shot'), admin);
}
