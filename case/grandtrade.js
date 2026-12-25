// Everything on this page plays by itself, only while it is on screen.
// With reduced motion each block stays on its first state (the search shows its results).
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

  // art direction: one example after another; a click on a small picture opens its example
  const art = document.getElementById('gt-art');
  if (art) {
    const examples = [...art.querySelectorAll('.gt-ex')];
    const buttons = [...art.querySelectorAll('.gt-art__nav button')];
    let at = 0;
    let timer = 0;
    let onScreen = false;
    const show = (i) => {
      at = i;
      [examples, buttons].forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)));
      clearTimeout(timer);
      const words = Number(examples[i].style.getPropertyValue('--n'));
      if (onScreen && !still) timer = setTimeout(() => show((at + 1) % examples.length), 2100 + words * 45 + 2600);
    };
    buttons.forEach((button, i) => button.addEventListener('click', () => show(i)));
    if (!still) {
      examples[0].classList.remove('is-on');
      whileVisible(art, () => { onScreen = true; show(at); }, () => { onScreen = false; clearTimeout(timer); }, 0.3);
    }
  }

  // UI kit wall and devices move only while they are on screen
  const kit = document.getElementById('gt-kit');
  if (kit && !still) whileVisible(kit, () => kit.classList.add('is-on'), () => kit.classList.remove('is-on'), 0.1);
  const devices = document.getElementById('gt-devs');
  if (devices && !still) {
    const run = (state) => devices.querySelectorAll('.gt-dev__screen img').forEach((img) => { img.style.animationPlayState = state; });
    whileVisible(devices, () => { devices.classList.add('is-on'); run('running'); }, () => run('paused'), 0.1);
  }

  // search for quality documents: types a word, loads, shows what was found, then a word with no results
  const search = document.getElementById('gt-search');
  if (search) {
    const $ = (selector) => search.querySelector(selector);
    const cursor = $('.gt-search__cursor');
    const caret = $('.gt-search__caret');
    const sets = [...search.querySelectorAll('.gt-search__set')];
    const words = [...search.querySelectorAll('.gt-search__typed')];
    const showSet = (name) => {
      sets.forEach((set) => set.classList.toggle('is-on', set.dataset.set === name));
      search.classList.toggle('is-found', name === 'found');
    };
    const typeTo = (word, share) => {
      const width = word ? word.firstElementChild.getBoundingClientRect().width * share : 0;
      words.forEach((item) => { item.style.width = item === word ? `${width}px` : 0; });
      caret.style.transform = `translateX(${width}px)`;
      search.classList.toggle('has-text', width > 0);
    };
    const reset = () => {
      typeTo(null, 0);
      search.classList.remove('is-focus');
      search.querySelectorAll('.is-hot').forEach((el) => el.classList.remove('is-hot'));
      showSet(still ? 'found' : 'all');
    };
    reset();

    if (!still) {
      let round = 0; // grows each time the scene starts or stops, so an old round ends by itself
      const play = async () => {
        const mine = ++round;
        const wait = (ms) => new Promise((done, stop) => setTimeout(() => (mine === round ? done() : stop()), ms));
        const moveTo = async (el, x = 0.5, y = 0.5) => {
          const box = search.getBoundingClientRect();
          const to = el.getBoundingClientRect();
          cursor.style.transform = `translate(${to.left - box.left + to.width * x}px, ${to.top - box.top + to.height * y}px)`;
          await wait(480);
        };
        const click = async () => { cursor.classList.add('is-down'); await wait(110); cursor.classList.remove('is-down'); };
        const type = async (word) => {
          const letters = Number(word.dataset.n);
          for (let i = 1; i <= letters; i += 1) { typeTo(word, i / letters); await wait(60); }
        };
        try {
          search.classList.add('is-live');
          for (;;) {
            reset();
            cursor.style.transform = `translate(${search.clientWidth * 0.55}px, ${search.clientHeight * 0.6}px)`;
            await wait(500);
            await moveTo($('.gt-search__field'), 0.2, 0.55);
            await click();
            search.classList.add('is-focus');
            await type(words[0]);
            showSet('load');
            await wait(550);
            showSet('found');
            await wait(700);
            const card = $('[data-set="found"] img:nth-child(2)');
            await moveTo(card, 0.84, 0.84);
            card.classList.add('is-hot');
            await click();
            await wait(900);
            card.classList.remove('is-hot');
            await moveTo($('.gt-search__x'));
            await click();
            typeTo(null, 0);
            await wait(150);
            await type(words[1]);
            showSet('load');
            await wait(550);
            showSet('none');
            await wait(1500);
            await moveTo($('.gt-search__x'));
            await click();
          }
        } catch { /* the block left the screen */ }
      };
      whileVisible(search, play, () => { round += 1; }, 0.35);
    }
  }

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
})();
