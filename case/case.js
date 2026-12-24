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
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    const ind = tabs.querySelector('.tabs__indicator');
    const btns = [...tabs.querySelectorAll('.tab')];
    const move = (b) => { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`; };
    const pick = (b) => {
      btns.forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b); });
      document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('is-active', p.id === b.dataset.panel));
      move(b);
    };
    btns.forEach((b) => b.addEventListener('click', () => pick(b)));
    const first = tabs.querySelector('.is-active');
    move(first); document.fonts?.ready.then(() => move(first));
    window.addEventListener('resize', () => move(tabs.querySelector('.is-active')));
  }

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
    const btns = [...box.querySelectorAll('.carousel__btn')];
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
    btns.forEach((b) => b.addEventListener('click', () => go(now + Number(b.dataset.dir))));
    names.forEach((n, i) => n.addEventListener('click', () => go(i)));
    track.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      go(now + (e.key === 'ArrowRight' ? 1 : -1));
    });
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== now) paint(i);
    }, { passive: true });
    paint(0);
  });
})();
