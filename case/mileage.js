// One drive, from the parking lot to the approval: five scenes that play by themselves while the block is on screen
(() => {
  const box = document.querySelector('.demo');
  if (!box) return;
  const phone = box.querySelector('.demo__phone');
  const app = box.querySelector('.d-app');
  const fit = () => app.style.setProperty('--k', phone.clientWidth / 393);
  fit(); window.addEventListener('resize', fit);

  const items = [...box.querySelectorAll('.demo__steps li')];
  const toggle = box.querySelector('.demo__toggle');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const time = [3400, 3400, 5200, 5800, 5000];
  let now = 4, spent = 0, last = 0, raf = 0, seen = false, playing = !still;

  // The car follows the route while the miles and the amount count up
  const go = box.querySelector('.m-go'), back = box.querySelector('.m-back'), car = box.querySelector('.m-car'), pinB = box.querySelector('.m-b');
  const miles = box.querySelector('.m-miles'), sum = box.querySelector('.m-sum');
  const len = go.getTotalLength();
  go.style.strokeDasharray = back.style.strokeDasharray = len;
  let ride = 0;
  const ease = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const place = (d) => { // d: 0 at the start, 1 at the destination, 2 back at the start
    const p = go.getPointAtLength(len * (d > 1 ? 2 - d : d));
    car.setAttribute('transform', `translate(${p.x} ${p.y})`);
    go.style.strokeDashoffset = len * (1 - Math.min(d, 1));
    back.style.strokeDashoffset = -len * (1 - Math.max(d - 1, 0));
    back.style.opacity = d > 1 ? 1 : 0;
    pinB.style.opacity = d > .97 ? 1 : 0;
    miles.textContent = (3.4 * d).toFixed(1) + ' miles';
  };
  const run2 = (wait, dur, step) => {
    cancelAnimationFrame(ride);
    if (still) { step(1); return; }
    step(0); let t0 = 0;
    const f = (t) => { t0 = t0 || t; const x = Math.min(1, Math.max(0, (t - t0 - wait) / dur)); step(ease(x)); if (x < 1) ride = requestAnimationFrame(f); };
    ride = requestAnimationFrame(f);
  };
  const scene = (i) => {
    if (i === 2) run2(700, 3000, place);
    else if (i === 3) run2(1500, 3000, (x) => place(1 + x));
    else if (i === 4) run2(500, 1400, (x) => { sum.textContent = '$' + (4.55 * x).toFixed(2); });
  };

  const show = (i) => {
    now = i; spent = 0; scene(i);
    if (i === 0) { // the message drops in again on every loop
      box.classList.add('is-reset'); box.dataset.scene = 1; app.getBoundingClientRect(); box.classList.remove('is-reset');
    } else box.dataset.scene = i + 1;
    items.forEach((li, k) => {
      li.classList.toggle('is-past', k < i); li.classList.toggle('is-now', k === i);
      li.firstElementChild.setAttribute('aria-current', k === i ? 'step' : 'false');
      li.style.setProperty('--p', playing ? 0 : 1);
    });
  };
  const tick = (t) => {
    spent += last ? Math.min(t - last, 100) : 0; last = t;
    if (spent >= time[now]) show((now + 1) % 5);
    items[now].style.setProperty('--p', Math.min(1, spent / time[now]).toFixed(3));
    raf = requestAnimationFrame(tick);
  };
  const run = () => { cancelAnimationFrame(raf); last = 0; if (playing && seen) raf = requestAnimationFrame(tick); };
  const set = (on) => {
    playing = on;
    box.classList.toggle('is-paused', !on);
    toggle.setAttribute('aria-label', on ? 'Pause the animation' : 'Play the animation');
    run();
  };
  items.forEach((li, i) => li.firstElementChild.addEventListener('click', () => { set(false); show(i); }));
  toggle.addEventListener('click', () => set(!playing));

  box.classList.add('is-live');
  if (still || !('IntersectionObserver' in window)) { set(false); show(4); return; }
  show(0);
  set(true);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.35 }).observe(box);
})();
