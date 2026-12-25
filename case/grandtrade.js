// Everything on this page plays by itself, only while it is on screen.
// With reduced motion each block stays on its first state (art direction shows the final picture).
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);

  const whileVisible = (el, start, stop, threshold = 0.35) =>
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { threshold }).observe(el);

  // calls step() every `ms` while the block is on screen
  const cycle = (el, ms, step) => {
    if (still) return;
    let timer = 0;
    whileVisible(el, () => { clearInterval(timer); timer = setInterval(step, ms); }, () => clearInterval(timer));
  };

  // shows one item of a list at a time; returns a function that moves to the next one
  const turns = (items, onShow = () => {}) => {
    let at = 0;
    const show = (i) => {
      at = i;
      items.forEach((item, k) => item.classList.toggle('is-on', k === i));
      onShow(i);
    };
    show(0);
    return () => show((at + 1) % items.length);
  };

  document.querySelectorAll('.gt-states').forEach((el) => cycle(el, Number(el.dataset.cycle), turns([...el.children])));

  // whole pages scroll behind their windows; the first time a wall is seen it starts from the top
  document.querySelectorAll('.gt-wall').forEach((wall) => {
    if (still) return;
    const run = (state) => wall.querySelectorAll('img').forEach((img) => { img.style.animationPlayState = state; });
    whileVisible(wall, () => { wall.classList.add('is-on'); run('running'); }, () => run('paused'), 0.2);
  });

  // art direction: the first version is wiped away by the final one, one picture after another
  document.querySelectorAll('[data-ad]').forEach((el, i) => {
    if (still) { el.classList.add('is-after'); return; }
    let timer = 0;
    const flip = () => {
      const after = el.classList.toggle('is-after');
      timer = setTimeout(flip, after ? 4200 : 2600);
    };
    whileVisible(el, () => { clearTimeout(timer); timer = setTimeout(flip, 1400 + i * 350); }, () => clearTimeout(timer));
  });

  const pal = document.getElementById('gt-pal');
  if (pal) {
    const palettes = [
      ['Sage', '#dfecc8', '#edfdd4', '#578159'],
      ['Dusty rose', '#ebd2c9', '#fdede6', '#815757'],
      ['Wheat', '#f6e3ae', '#fff0c7', '#947a5a'],
      ['Sky', '#cce6f3', '#e3f7fe', '#5a7894'],
      ['Lavender', '#d5d4df', '#eeedef', '#777582'],
    ];
    const list = pal.querySelector('.gt-pal__list');
    list.innerHTML = palettes.map(([name, ...tones]) =>
      `<li><span class="gt-pal__tones">${tones.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${name}</li>`).join('');
    const rows = [...list.children];
    cycle(pal, 2600, turns([...pal.querySelectorAll('.gt-pal__stage img')], (i) =>
      rows.forEach((row, k) => row.classList.toggle('is-on', k === i))));
  }

  const fit = document.getElementById('gt-fit');
  if (fit) {
    const rule = fit.querySelector('.gt-fit__rule');
    const label = rule.querySelector('span');
    const shots = [...fit.querySelectorAll('.gt-fit__stage img')];
    cycle(fit, 2400, turns(shots, (i) => {
      rule.style.setProperty('--w', shots[i].style.getPropertyValue('--w'));
      label.textContent = shots[i].dataset.size;
    }));
  }
})();
