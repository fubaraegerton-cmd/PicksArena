/* Mazigan Group: page motion (progress bar, staggered reveals, counters, tilt, page transitions, back to top). */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ico = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';

  // scroll progress + back to top
  const bar = document.createElement('div'); bar.className = 'mz-progress'; document.body.appendChild(bar);
  const top = document.createElement('button'); top.className = 'mz-top'; top.setAttribute('aria-label', 'Back to top'); top.innerHTML = ico;
  document.body.appendChild(top);
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
      top.classList.toggle('show', scrollY > 600);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (!('IntersectionObserver' in window)) return;

  // once an element has revealed, drop its stagger delay so hover effects respond instantly
  document.querySelectorAll('.rv').forEach(el => el.addEventListener('transitionend', ev => {
    if (ev.propertyName === 'opacity' && el.classList.contains('in')) el.style.transitionDelay = '';
  }));

  // staggered card grids
  document.querySelectorAll('.grid').forEach(g => {
    [...g.children].forEach((c, i) => { c.style.transitionDelay = (i % 5) * 90 + 'ms'; });
  });

  // "why" list: items slide in one after another
  const wio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    [...e.target.children].forEach((li, i) => { li.style.transitionDelay = i * 110 + 'ms'; });
    e.target.classList.add('in'); wio.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.wl').forEach(el => wio.observe(el));

  // count up numbers inside .facts ("14 business divisions")
  const countUp = el => {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent));
    if (!node) return;
    const m = node.textContent.match(/(\d+)/); const end = +m[1];
    if (reduce) return;
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      node.textContent = node.textContent.replace(/\d+/, v);
      if (p < 1) requestAnimationFrame(step);
    };
    node.textContent = node.textContent.replace(/\d+/, 0);
    setTimeout(() => requestAnimationFrame(step), 900);
  };
  document.querySelectorAll('.facts span').forEach(countUp);

  // gentle 3D tilt on division cards (mouse only)
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.card').forEach(c => {
      c.addEventListener('mousemove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = `perspective(800px) translateY(-8px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
      });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; });
    });
  }

  // fade out before moving to another page of the site
  if (!reduce) document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = a.href; }, 260);
  });
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });
})();
