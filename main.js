(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Typography: a line never ends with "I", "my", an article, a conjunction or a preposition.
  // Such a word is tied to the next one with a non-breaking space, on every page.
  const SHORT = new Set(('a an the i my your his her its our their and or but nor so yet as if than that at by for from in into of off on onto out over per to up via ' +
    'with within without about above across after against along among around before behind below beneath beside between beyond down ' +
    'during except inside like near outside past since through throughout toward towards under until upon while').split(' '));
  const isShort = (w) => SHORT.has(w.replace(/^[(“"‘]+/, '').toLowerCase());
  const tie = (text) => text.replace(/(\S+)[ \t\r\n]+/g, (all, w) => (isShort(w) ? w + '\u00a0' : all));
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode;
    if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(node.parentElement.tagName)) continue;
    const tied = tie(node.data);
    if (tied !== node.data) node.data = tied;
  }

  // 1. Split the big heading into words so each one can rise in turn
  document.querySelectorAll('[data-split]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w, i) => `<span class="word"><span style="--i:${i}">${w}</span></span>` + (isShort(w) ? '\u00a0' : ' '))
      .join('').trim();
  });

  // 2. Stagger the load-in elements (header, pill, lead text)
  const order = ['.logo', '.nav', '.pill', '.hero__lead'];
  const delays = [0, 60, 120, 180];
  order.forEach((sel, i) => {
    const el = document.querySelector(sel);
    if (el) el.style.setProperty('--d', delays[i] + 'ms');
  });
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('is-loaded')));

  // 3. Reveal blocks as they scroll into view
  const reveals = document.querySelectorAll('.reveal');
  // small stagger for siblings that appear together
  document.querySelectorAll('.about__copy, .footer__cta').forEach((group) => {
    group.querySelectorAll(':scope > .reveal').forEach((el, i) => el.style.setProperty('--d', i * 60 + 'ms'));
  });
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  }

  // 3b. Footer heading: rises out of a mask, then the verb rolls through words
  const title = document.querySelector('.footer__title');
  const swap = title && title.querySelector('.swap');
  if (title && swap) {
    const words = ['create', 'design', 'build', 'make'];
    let idx = 0, timer = 0;
    const measure = (w) => {
      const m = document.createElement('span');
      m.textContent = w; m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      swap.parentNode.appendChild(m); const width = m.getBoundingClientRect().width; m.remove();
      return width;
    };
    swap.style.width = measure(words[0]) + 'px';
    const next = () => {
      idx = (idx + 1) % words.length;
      const cur = swap.querySelector('.swap__word:not(.is-out)');
      const nw = document.createElement('span');
      nw.className = 'swap__word is-next'; nw.textContent = words[idx];
      swap.appendChild(nw);
      swap.style.width = measure(words[idx]) + 'px';
      nw.getBoundingClientRect();
      cur.classList.add('is-out'); nw.style.transform = 'translateY(0)';
      setTimeout(() => { cur.remove(); nw.classList.remove('is-next'); nw.style.transform = ''; }, 500);
    };
    const start = () => { if (!reduce && !timer) timer = setInterval(next, 2000); };
    if (reduce || !('IntersectionObserver' in window)) { title.classList.add('is-visible'); }
    else {
      new IntersectionObserver((entries, obs) => {
        if (entries[0].isIntersecting) { title.classList.add('is-visible'); setTimeout(start, 900); obs.disconnect(); }
      }, { threshold: 0.4 }).observe(title);
    }
    window.addEventListener('resize', () => { swap.style.width = measure(words[idx]) + 'px'; });
  }

  // 3c. Copy email button
  document.querySelectorAll('.copy').forEach((btn) => {
    let t = 0;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try { await navigator.clipboard.writeText(text); }
      catch (e) {
        const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
        ta.select(); document.execCommand('copy'); ta.remove();
      }
      btn.classList.add('is-copied'); clearTimeout(t);
      t = setTimeout(() => btn.classList.remove('is-copied'), 1800);
    });
  });

  // 3d. Whole project card opens its case study; links inside keep their own targets
  document.querySelectorAll('.card--link').forEach((card) => {
    const cta = card.querySelector('.cta');
    if (!cta) return;
    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      if (window.getSelection().toString()) return; // let people select text
      if (e.metaKey || e.ctrlKey) window.open(cta.href, '_blank'); else window.location.href = cta.href;
    });
  });

  // 3e. Work: big cards or a list of rows. The choice is kept while the tab is open,
  // so coming back from a case study shows the same view
  const projects = document.getElementById('projects');
  if (projects) {
    const buttons = [...document.querySelectorAll('.views [data-view]')];
    const show = (view) => {
      projects.classList.toggle('is-list', view === 'list');
      buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
    };
    let saved = null;
    try { saved = sessionStorage.getItem('work-view'); } catch (e) { /* storage is blocked */ }
    if (saved === 'list') show('list');
    [...projects.children].forEach((card, i) => {
      card.style.viewTransitionName = 'project-' + i;
      if (card.matches('.card')) card.style.viewTransitionClass = 'card';
    });
    buttons.forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      const run = () => { projects.classList.add('is-set'); show(b.dataset.view); };
      if (reduce || !document.startViewTransition) run(); else document.startViewTransition(run);
      try { sessionStorage.setItem('work-view', b.dataset.view); } catch (e) { /* storage is blocked */ }
    }));
  }

  // 4. Header gets a frosted background after scrolling
  const header = document.querySelector('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 5. Nav: a pill that glides to the hovered / active item
  // phone: About and Resume stay in the header, because the full menu is hidden there (.nav--phone in styles.css)
  const about = document.querySelector('.nav a[href$="#about"]'), cv = document.querySelector('.footer a[href*=".pdf"]');
  if (about && cv) {
    const short = document.createElement('nav');
    short.className = 'nav--phone';
    short.setAttribute('aria-label', 'Main');
    const link = (from, text, name) => { const a = from.cloneNode(); a.className = name; a.textContent = text; short.append(a); };
    link(about, 'About', 'nav--phone__link');
    link(cv, 'Resume', 'nav--phone__cv');
    document.querySelector('.header__row').append(short);
  }

  const nav = document.querySelector('.nav');
  const indicator = nav.querySelector('.nav__indicator');
  const items = [...nav.querySelectorAll('.nav__item')];
  let active = nav.querySelector('.is-active');
  const moveTo = (el, hover) => {
    indicator.style.width = el.offsetWidth + 'px';
    indicator.style.transform = `translateX(${el.offsetLeft}px)`;
    indicator.classList.toggle('is-hover', !!hover && el !== active);
  };
  const setActive = (el) => {
    items.forEach((i) => i.classList.toggle('is-active', i === el));
    active = el; moveTo(el);
  };
  document.fonts?.ready.then(() => moveTo(active));
  moveTo(active);
  // hover only changes the text colour (see styles.css), the pill stays on the active item
  window.addEventListener('resize', () => moveTo(active));

  // highlight the section you're looking at
  const map = { work: 0, about: 1, contact: 3 };
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(items[map[e.target.id]]); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['work', 'about', 'contact'].forEach((id) => { const s = document.getElementById(id); if (s) so.observe(s); });
  }

})();
