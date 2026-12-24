// More of My Work: lists every project except the one that is open.
// Loaded before main.js, so its typography rules cover this text too.
(() => {
  // One list for all case pages. A project without `href` shows "Coming soon"; add the link when its page is live.
  const projects = [
    { title: 'Mycelium Wallet', sub: 'A non-custodial crypto wallet for people who juggle dozens of accounts', href: 'mycelium.html', logo: 'case/img/logo-mycelium.webp' },
    { title: 'Lodging Splits', sub: 'Splits a hotel bill by night and by type of cost', href: 'splits.html', letter: 'C', color: '#0e2a5a' },
    { title: 'Next Gen Platform', sub: 'Corporate expense management system reimagined', letter: 'C', color: '#0e2a5a' },
    { title: 'Branding Initiative', sub: 'My own initiative to refresh the look of Center’s product', letter: 'C', color: '#0e2a5a' },
  ];
  const section = document.getElementById('more');
  if (!section) return;

  const arrow = '<svg class="more__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 15V9H9"/><path d="m9 15 6-6"/><rect x="3" y="3" width="18" height="18" rx="2"/></svg>';
  const others = projects.filter((p) => p.href !== section.dataset.current);
  // A logo picture fills the whole tile; a letter stands in until there is one
  const logo = (p) => (p.logo ? `<img class="more__pic" src="${p.logo}" alt="">` : `<span class="more__logo" style="background:${p.color}">${p.letter}</span>`);
  const row = (p, i) => {
    const text = `<span class="more__num">${String(i + 1).padStart(2, '0')}</span>
      <span class="more__text"><span class="more__name">${p.title}</span><span class="more__sub">${p.sub}</span></span>`;
    if (!p.href) return `<div class="more__row">${text}<span class="more__soon">Coming soon</span></div>`;
    return `<a class="more__row" href="${p.href}">
      <span class="more__chip" aria-hidden="true">${logo(p)}</span>
      ${text}${arrow}
      <span class="more__cta" aria-hidden="true"><span>View Case Study ${arrow.replace(' class="more__icon"', '')}</span></span>
    </a>`;
  };
  section.innerHTML = `<h2 class="more__title"><span>More of My Work</span></h2><div class="more__list">` +
    others.map((p, i) => `<div class="more__line" style="transition-delay:${i * 90}ms"></div>
      <div class="more__item" style="transition-delay:${120 + i * 90}ms">${row(p, i)}</div>`).join('') +
    `<div class="more__line" style="transition-delay:${others.length * 90}ms"></div></div>`;

  if (!('IntersectionObserver' in window)) { section.classList.add('is-in'); return; }
  new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) { section.classList.add('is-in'); io.disconnect(); }
  }, { threshold: 0.2 }).observe(section);
})();
