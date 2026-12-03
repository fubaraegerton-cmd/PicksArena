/* Mazigan Group site script: menu, search, reveal animations, contact form. */
(() => {
  const base = document.body.dataset.base || '';
  const hdr = document.querySelector('header.site');
  const burger = document.getElementById('burger');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // header shadow + mobile menu
  const onScroll = () => hdr.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.addEventListener('click', () => {
    const open = hdr.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });

  // reveal on scroll
  const rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((el, i) => { el.style.transitionDelay = (i % 5) * 60 + 'ms'; io.observe(el); });
  } else rv.forEach(el => el.classList.add('in'));

  // search
  const ov = document.getElementById('ov'), sq = document.getElementById('sq'), sres = document.getElementById('sres');
  const openS = () => { ov.hidden = false; sq.value = ''; sres.innerHTML = ''; sq.focus(); };
  const closeS = () => { ov.hidden = true; };
  document.getElementById('sbtn').addEventListener('click', openS);
  document.getElementById('sx').addEventListener('click', closeS);
  ov.addEventListener('click', e => { if (e.target === ov) closeS(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeS(); hdr.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openS(); }
  });
  sq.addEventListener('input', () => {
    const q = sq.value.trim().toLowerCase(), idx = window.MZ_SEARCH || [];
    if (!q) { sres.innerHTML = ''; return; }
    const a = idx.filter(e => e.t.toLowerCase().includes(q));
    const b = idx.filter(e => !a.includes(e) && (e.x || '').toLowerCase().includes(q));
    const r = a.concat(b).slice(0, 14);
    sres.innerHTML = r.length ? r.map(e => `<a href="${base}${esc(e.h)}">${esc(e.t)}<small>${esc(e.s)}</small></a>`).join('')
      : `<p>No matches for &ldquo;${esc(sq.value)}&rdquo;.</p>`;
  });

  // contact form
  const cf = document.getElementById('cf');
  if (cf) {
    const area = new URLSearchParams(location.search).get('area');
    const sel = document.getElementById('f-area');
    if (area && sel.querySelector(`option[value="${CSS.escape(area)}"]`)) sel.value = area;
    cf.addEventListener('submit', e => {
      e.preventDefault();
      const v = id => document.getElementById(id).value.trim(), st = document.getElementById('cfs');
      const name = v('f-name'), email = v('f-email'), msg = v('f-msg');
      const miss = [[name, 'f-name'], [email, 'f-email'], [msg, 'f-msg']].find(([x]) => !x);
      if (miss) { st.className = 'status err'; st.textContent = 'Please fill in your name, email address and message.'; document.getElementById(miss[1]).focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { st.className = 'status err'; st.textContent = 'Please enter a valid email address.'; document.getElementById('f-email').focus(); return; }
      const areaName = sel.value ? sel.options[sel.selectedIndex].text : 'General enquiry';
      const to = cf.dataset.to;
      const subj = `Enquiry: ${areaName} (${name})`;
      const body = `Name: ${name}\nOrganisation: ${v('f-org') || '-'}\nEmail: ${email}\nPhone: ${v('f-phone') || '-'}\nArea of interest: ${areaName}\n\n${msg}`;
      location.href = `mailto:${to}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
      st.className = 'status ok';
      st.textContent = `Your email app should now open with this enquiry addressed to ${to}. Press send there to deliver it. If nothing opened, email us directly at ${to}.`;
    });
  }
})();
