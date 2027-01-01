// More of My Work: lists every project except the one that is open.
// Loaded before main.js, so its typography rules cover this text too.
(() => {
  // One list for all case pages, in the same order as on the home page. A project without `href` shows "Coming soon"; add the link when its page is live.
  const projects = [
    // Center, new product: black logo
    { title: 'Mileage Reimbursement Redesign', sub: 'The app counts the miles and the amount for work trips', href: 'mileage.html', logo: 'case/img/logo-center-black.svg' },
    { title: 'Advanced Expense Filters', sub: 'Filters, funds and a spend dashboard for finance teams', href: 'expense-filters.html', logo: 'case/img/logo-center-black.svg' },
    { title: 'Expense Automation', sub: 'Fewer steps for employees, from payment to approval', href: 'expense-automation.html', logo: 'case/img/logo-center-black.svg' },
    // Center, original product: blue logo
    { title: 'Lodging Splits', sub: 'Splits a hotel bill by night and by type of cost', href: 'splits.html', logo: 'case/img/logo-center.webp' },
    { title: 'Branding Initiative', sub: 'My own initiative to refresh the look of Center’s product', href: 'branding.html', logo: 'case/img/logo-center.webp' },
    // The Covert
    { title: 'Mycelium Wallet', sub: 'A non-custodial crypto wallet for people who juggle dozens of accounts', href: 'mycelium.html', logo: 'case/img/logo-mycelium.webp' },
  ];
  const section = document.getElementById('more');
  if (!section) return;

  // The same round button as on the home page cards (.cta__btn in styles.css)
  const arrow = '<img class="cta__arrow" src="assets/arrow.svg" alt="" width="12" height="11">';
  const button = `<span class="more__go" aria-hidden="true"><span class="more__label">View case study</span><span class="cta__btn">${arrow}${arrow.replace('cta__arrow', 'cta__arrow cta__arrow--next')}</span></span>`;
  const others = projects.filter((p) => p.href !== section.dataset.current);
  const row = (p, i) => {
    const text = `<span class="more__num">${String(i + 1).padStart(2, '0')}</span>
      <span class="more__text"><span class="more__name">${p.title}</span><span class="more__sub">${p.sub}</span></span>`;
    if (!p.href) return `<div class="more__row">${text}<span class="more__soon">Coming soon</span></div>`;
    return `<a class="more__row" href="${p.href}">
      <span class="more__chip" aria-hidden="true"><img class="more__pic" src="${p.logo}" alt=""></span>
      ${text}${button}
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
