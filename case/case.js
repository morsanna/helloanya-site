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
})();
