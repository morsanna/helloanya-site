// The five banner palettes from the Grandtrade file: background, highlight, badge.
// They take turns on the sample banner while it is on screen.
(() => {
  const root = document.getElementById('gt-pal');
  if (!root) return;
  const palettes = [
    ['Sage', '#dfecc8', '#edfdd4', '#578159'],
    ['Dusty rose', '#ebd2c9', '#fdede6', '#815757'],
    ['Wheat', '#f6e3ae', '#fff0c7', '#947a5a'],
    ['Sky', '#cce6f3', '#e3f7fe', '#5a7894'],
    ['Lavender', '#d5d4df', '#eeedef', '#777582'],
  ];
  const list = root.querySelector('.gt-pal__list');
  list.innerHTML = palettes.map(([name, ...tones]) =>
    `<li>${name}<span class="gt-pal__tones">${tones.map((c) => `<i style="background:${c}"></i>`).join('')}</span></li>`).join('');
  const rows = [...list.children];
  let at = 0;
  const show = (i) => {
    at = i;
    ['--bg', '--hi', '--badge'].forEach((v, k) => root.style.setProperty(v, palettes[i][k + 1]));
    rows.forEach((row, k) => row.classList.toggle('is-on', k === i));
  };
  show(0);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  let timer = 0;
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    if (entry.isIntersecting) timer = setInterval(() => show((at + 1) % palettes.length), 2600);
  }, { threshold: 0.4 }).observe(root);
})();
