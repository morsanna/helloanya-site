(() => {
  // 1. Fill the animated wall: 5 columns of phone screens, each list doubled for a seamless loop
  const stage = document.querySelector('.stage');
  if (stage) {
    const orders = [[3,1,4,2,6,5],[4,6,2,5,3,1],[5,3,1,6,4,2],[2,4,6,1,5,3],[6,2,5,3,1,4]];
    const durs = [65.6, 76.6, 60.2, 72.2, 63.4]; // 15% slower than the original wall
    orders.forEach((order, c) => {
      const col = document.createElement('div');
      col.className = 'col ' + (c % 2 ? 'col--down' : 'col--up');
      col.style.setProperty('--dur', durs[c] + 's');
      col.setAttribute('aria-hidden', 'true');
      [...order, ...order].forEach((n) => {
        const ph = document.createElement('div'); ph.className = 'ph';
        const img = document.createElement('img'); img.src = 'case/img/s' + n + '.webp'; img.alt = ''; img.loading = 'lazy';
        ph.appendChild(img); col.appendChild(ph);
      });
      stage.appendChild(col);
    });
  }

  // 2. Before & after tabs with a gliding pill
  document.querySelectorAll('.tabs').forEach((tabs) => {
    const ind = tabs.querySelector('.tabs__indicator');
    const btns = [...tabs.querySelectorAll('.tab')];
    const move = (b) => { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`; };
    const pick = (b) => {
      btns.forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b); });
      btns.forEach((x) => document.getElementById(x.dataset.panel)?.classList.toggle('is-active', x === b));
      move(b);
    };
    btns.forEach((b) => b.addEventListener('click', () => pick(b)));
    const first = tabs.querySelector('.is-active');
    move(first); document.fonts?.ready.then(() => move(first));
    window.addEventListener('resize', () => move(tabs.querySelector('.is-active')));
  });

  // 3. Impact numbers count up from zero when they scroll into view
  const nums = document.querySelectorAll('[data-count]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (nums.length && !reduce && 'IntersectionObserver' in window) {
    const show = (el, v) => {
      const d = +(el.dataset.decimals || 0);
      el.textContent = v.toFixed(d) + (el.dataset.suffix || '');
    };
    nums.forEach((el) => show(el, 0));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const el = e.target, to = parseFloat(el.dataset.count), dur = 1600;
        const start = performance.now() + 150;
        const tick = (now) => {
          const t = Math.min(1, Math.max(0, (now - start) / dur));
          show(el, to * (1 - Math.pow(1 - t, 4))); // fast start, soft landing
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    nums.forEach((el) => io.observe(el));
  }

  // 4. Carousel: arrows, app names, keyboard and swipe
  document.querySelectorAll('.carousel').forEach((box) => {
    const track = box.querySelector('.carousel__track');
    const total = track.children.length;
    const names = [...box.querySelectorAll('.carousel__name')];
    const btns = [...box.querySelectorAll('.carousel__btn[data-dir]')];
    const count = box.querySelector('.carousel__count');
    let now = 0;
    const paint = (i) => {
      now = i;
      const text = `${i + 1} / ${total}`;
      if (count.textContent !== text) count.textContent = text;
      names.forEach((n, k) => { n.classList.toggle('is-active', k === i); n.setAttribute('aria-current', k === i); });
      btns[0].disabled = i === 0;
      btns[1].disabled = i === total - 1;
    };
    const go = (i) => {
      const to = Math.max(0, Math.min(total - 1, i));
      track.scrollTo({ left: to * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    };
    btns.forEach((b) => b.addEventListener('click', () => { setAuto(false); go(now + Number(b.dataset.dir)); }));
    names.forEach((n, i) => n.addEventListener('click', () => { setAuto(false); go(i); }));
    track.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      setAuto(false);
      go(now + (e.key === 'ArrowRight' ? 1 : -1));
    });
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== now) paint(i);
    }, { passive: true });
    paint(0);

    // Turns the pages by itself until the reader takes over; hovering only pauses it
    const toggle = box.querySelector('.carousel__auto');
    const wait = 7000;
    let auto = false, seen = false, over = false, spent = 0, last = 0, raf = 0;
    function setAuto(on) {
      if (!toggle) return;
      auto = on; spent = 0;
      box.classList.toggle('is-auto', on);
      toggle.setAttribute('aria-label', on ? 'Pause' : 'Play');
      count.setAttribute('aria-live', on ? 'off' : 'polite');
      box.style.setProperty('--spent', 0);
      run();
    }
    function run() {
      cancelAnimationFrame(raf);
      last = 0;
      if (auto && seen && !over) raf = requestAnimationFrame(tick);
    }
    function tick(t) {
      spent += last ? Math.min(t - last, 100) : 0;
      last = t;
      if (spent >= wait) {
        spent = 0;
        if (now < total - 1) go(now + 1);
        else { // from the last app back to the first: a soft fade instead of a long rewind
          track.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease' }).onfinish = () => {
            track.scrollTo({ left: 0, behavior: 'instant' });
            track.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease' });
          };
        }
      }
      box.style.setProperty('--spent', (spent / wait).toFixed(3));
      raf = requestAnimationFrame(tick);
    }
    if (toggle && 'IntersectionObserver' in window) {
      toggle.addEventListener('click', () => setAuto(!auto));
      track.addEventListener('pointerdown', () => setAuto(false));
      track.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) setAuto(false); }, { passive: true });
      box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = true; run(); } });
      box.addEventListener('pointerleave', () => { over = false; run(); });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.5 }).observe(box);
      setAuto(!reduce);
    }
  });

  // 5. Color wheels put their harmony together when they scroll into view
  const wheels = document.querySelectorAll('.wheel');
  if (wheels.length && !reduce && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
    const ease = 'cubic-bezier(0.19, 1, 0.22, 1)';
    const play = (el, frames, delay, duration) => el.animate(frames, { delay, duration, easing: ease, fill: 'backwards' });
    const build = (svg) => {
      const segs = [...svg.querySelectorAll('path:not(.wheel__line)')];
      const used = segs.slice(0, 12).filter((p) => !p.hasAttribute('opacity'));
      const tints = segs.slice(12); // monochromatic: lighter steps of one color
      const lines = [...svg.querySelectorAll('.wheel__line')];
      const dots = [...svg.querySelectorAll('circle')];
      const joined = lines.length === 1 && dots.length > 1;
      const gap = 170;
      dots.forEach((c, i) => {
        const x = 110 - c.getAttribute('cx'), y = 110 - c.getAttribute('cy');
        play(c, [{ transform: `translate(${x}px, ${y}px)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], i * gap, 1300);
      });
      used.forEach((p, i) => play(p, [{ opacity: 0.18 }, { opacity: 1 }], dots.length ? i * gap + 260 : 0, 1100));
      tints.forEach((p, i) => play(p, [{ opacity: 0 }, { opacity: p.getAttribute('opacity') }], 260 + i * gap, 1100));
      lines.forEach((l, i) => {
        l.setAttribute('pathLength', 1);
        l.style.strokeDasharray = '1 1';
        const a = play(l, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], joined ? dots.length * gap + 200 : i * gap, 1300);
        a.onfinish = () => { l.style.strokeDasharray = ''; l.removeAttribute('pathLength'); };
      });
    };
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.remove('wheel--wait');
      build(e.target);
    }), { threshold: 0.7 });
    wheels.forEach((w) => { w.classList.add('wheel--wait'); io.observe(w); });
  }

  // 6. Color proportions: circles drift slowly, lean on the edge and on each other, never overlap
  const palettes = document.querySelectorAll('.palette');
  if (palettes.length && !reduce && 'IntersectionObserver' in window) {
    const C = 279, soft = 14;
    palettes.forEach((svg, n) => {
      const texts = [...svg.querySelectorAll('text')].map((el) => ({ el, x: +el.getAttribute('x'), y: +el.getAttribute('y') - 6 }));
      const circles = [...svg.querySelectorAll('circle')].slice(1);
      const bodies = circles.map((el) => ({ x: +el.getAttribute('cx'), y: +el.getAttribute('cy'), r: +el.getAttribute('r'), els: [el] }));
      texts.forEach((t) => { // a word inside a circle travels with it, the others float on their own
        const home = bodies.find((b) => b.els[0].tagName === 'circle' && Math.hypot(b.x - t.x, b.y - t.y) < b.r);
        if (home) home.els.push(t.el);
        else bodies.push({ x: t.x, y: t.y, r: 24, els: [t.el] });
      });
      bodies.forEach((b, i) => {
        const a = i * 2.4 + n; // different directions, same on every visit
        Object.assign(b, { x0: b.x, y0: b.y, speed: b.r > 30 ? 13 : 10, turn: i * 1.7 + n });
        b.vx = Math.cos(a) * b.speed; b.vy = Math.sin(a) * b.speed;
      });
      const step = (dt, time) => {
        const cushion = (b, nx, ny, gap) => { // slows the approach a little, so the touch stays light
          if (gap < soft) { const f = 14 * (1 - Math.max(gap, 0) / soft) * dt; b.vx += nx * f; b.vy += ny * f; }
        };
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i], d = Math.hypot(b.x - C, b.y - C) || 1, ex = (C - b.x) / d, ey = (C - b.y) / d, room = C - 4 - d - b.r;
          cushion(b, ex, ey, room);
          const into = b.vx * ex + b.vy * ey;
          if (room <= 0 && into < 0) { b.vx -= 2 * into * ex; b.vy -= 2 * into * ey; }
          for (let k = i + 1; k < bodies.length; k++) {
            const o = bodies[k], dx = b.x - o.x, dy = b.y - o.y, l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l, gap = l - b.r - o.r - 2;
            const mb = b.r * b.r, mo = o.r * o.r;
            cushion(b, nx, ny, gap + soft * mb / (mb + mo)); cushion(o, -nx, -ny, gap + soft * mo / (mb + mo));
            const meet = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
            if (gap <= 0 && meet < 0) { // light bounce, the small circle gives way to the big one
              const p = 2 * meet / (mb + mo);
              b.vx -= p * mo * nx; b.vy -= p * mo * ny; o.vx += p * mb * nx; o.vy += p * mb * ny;
            }
          }
        }
        bodies.forEach((b) => {
          const w = Math.sin(time * 0.23 + b.turn) * 0.25 * dt; // a slight wander, so the path is never straight
          [b.vx, b.vy] = [b.vx - b.vy * w, b.vy + b.vx * w];
          const v = Math.hypot(b.vx, b.vy) || 1, k = 1 + (b.speed / v - 1) * Math.min(1, dt * 1.5);
          b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt;
        });
        for (let r = 0; r < 12; r++) for (let i = 0; i < bodies.length; i++) { // safety net: no overlap, ever
          const b = bodies[i];
          for (let k = i + 1; k < bodies.length; k++) {
            const o = bodies[k], dx = b.x - o.x, dy = b.y - o.y, l = Math.hypot(dx, dy) || 1, over = b.r + o.r - l;
            if (over <= 0) continue;
            const part = o.r * o.r / (b.r * b.r + o.r * o.r), e = over + 0.05;
            b.x += dx / l * e * part; b.y += dy / l * e * part;
            o.x -= dx / l * e * (1 - part); o.y -= dy / l * e * (1 - part);
          }
          const d = Math.hypot(b.x - C, b.y - C), out = d + b.r - C;
          if (out > 0) { b.x -= (b.x - C) / d * out; b.y -= (b.y - C) / d * out; }
        }
      };
      let raf = 0, last = 0, time = 0;
      const tick = (t) => {
        const dt = last ? Math.min((t - last) / 1000, 0.04) : 0;
        last = t; time += dt;
        if (dt) step(dt * Math.min(1, 0.1 + time / 2), time); // gentle start
        bodies.forEach((b) => b.els.forEach((el) => el.setAttribute('transform', `translate(${(b.x - b.x0).toFixed(2)} ${(b.y - b.y0).toFixed(2)})`)));
        raf = requestAnimationFrame(tick);
      };
      svg.moving = bodies;
      new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf); last = 0;
        if (e.isIntersecting) raf = requestAnimationFrame(tick);
      }, { threshold: 0.05 }).observe(svg);
    });
  }
})();
