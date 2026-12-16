/* Mazigan Group: applies content saved in the admin dashboard (text, photos, buttons, contact details,
   added sections, new pages). Inside the dashboard preview (?mz-edit) it also turns on click-to-edit. */
(() => {
  const html = document.documentElement;
  const body = document.body;
  const PAGE = body.dataset.page || 'index';
  const EDIT = new URLSearchParams(location.search).has('mz-edit') && window.parent !== window;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => { u = String(u || '').trim(); return /^(https?:|mailto:|tel:|\/|#|\.\.?\/|[\w-]+\.html)/i.test(u) && !/^javascript:/i.test(u) ? u : '#'; };
  const done = () => html.classList.remove('mz-wait');
  let C = null; // current content

  /* ---------- small text formatter: blank line = new paragraph, **bold**, [label](link) ---------- */
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, l, u) => `<a href="${esc(safeUrl(u))}">${l}</a>`).replace(/\n/g, '<br>');
  const paras = s => String(s || '').trim().split(/\n\s*\n/).filter(Boolean).map(p => /^- /.test(p)
    ? '<ul class="checks">' + p.split('\n').map(l => `<li>${inline(l.replace(/^- /, ''))}</li>`).join('') + '</ul>'
    : `<p>${inline(p)}</p>`).join('');

  const arrow = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const videoEmbed = (url, title) => {
    url = String(url || '').trim(); if (!url) return '';
    let m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) return `<div class="mz-video"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="${esc(title || 'Video')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return `<div class="mz-video"><iframe src="https://player.vimeo.com/video/${m[1]}" title="${esc(title || 'Video')}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>`;
    return `<div class="mz-video"><video src="${esc(safeUrl(url))}" controls playsinline preload="metadata"></video></div>`;
  };
  const button = b => b && b.label ? `<div class="acts"><a class="btn btn-gold" href="${esc(safeUrl(b.href))}">${esc(b.label)} ${arrow}</a></div>` : '';

  function renderSection(s) {
    const style = s.style === 'navy' ? 'band navyband' : s.style === 'alt' ? 'band alt' : 'band';
    const head = s.title ? `<h2>${esc(s.title)}</h2>` : '';
    const items = (s.items || []).filter(i => i && i.url);
    let inner = '';
    switch (s.type) {
      case 'imagetext': {
        const img = items[0] ? `<figure class="mz-fig"><img src="${esc(items[0].url)}" alt="${esc(items[0].alt || s.title || '')}" loading="lazy"></figure>` : '';
        inner = `<div class="wrap mz-split ${s.side === 'right' ? 'mz-right' : ''}">${img}<div class="mz-copy">${head}${paras(s.text)}${button(s.button)}</div></div>`;
        break;
      }
      case 'gallery':
        inner = `<div class="wrap">${head || s.text ? `<div class="ttl">${head}${s.text ? `<p>${inline(s.text)}</p>` : ''}</div>` : ''}<div class="mz-gal">${items.map(i =>
          `<figure><a href="${esc(i.url)}" class="mz-zoom"><img src="${esc(i.url)}" alt="${esc(i.alt || '')}" loading="lazy"></a>${i.alt ? `<figcaption>${esc(i.alt)}</figcaption>` : ''}</figure>`).join('')}</div>${button(s.button)}</div>`;
        break;
      case 'video':
        inner = `<div class="wrap narrow mz-center">${head}${paras(s.text)}${videoEmbed(s.video || (items[0] && items[0].url), s.title)}${button(s.button)}</div>`;
        break;
      case 'cta':
        inner = `<div class="wrap narrow mz-center">${head}${paras(s.text)}${button(s.button)}</div>`;
        break;
      case 'cards':
        inner = `<div class="wrap">${head ? `<div class="ttl">${head}</div>` : ''}${paras(s.text)}<div class="mz-cards">${(s.cards || []).map(c =>
          `<div class="mz-card">${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy">` : ''}<div><h3>${esc(c.title)}</h3><p>${inline(c.text)}</p></div></div>`).join('')}</div>${button(s.button)}</div>`;
        break;
      default:
        inner = `<div class="wrap narrow">${head}${paras(s.text)}${button(s.button)}</div>`;
    }
    const el = document.createElement('section');
    el.className = `${style} mz-sec mz-rv mz-t-${s.type || 'text'}`;
    el.dataset.mz = s.id;
    el.innerHTML = inner;
    return el;
  }

  /* ---------- apply saved content ---------- */
  const setText = (el, txt) => {
    const nodes = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (nodes.length) nodes[nodes.length - 1].textContent = txt; else el.append(txt);
  };

  function applySettings(st) {
    st = st || {};
    if (st.email) document.querySelectorAll('[data-b="email"]').forEach(a => { a.href = 'mailto:' + st.email; if (/@/.test(a.textContent)) setText(a, st.email); });
    const to = st.formTo || st.email; const f = document.querySelector('[data-b="form-to"]'); if (to && f) f.dataset.to = to;
    if (st.location) document.querySelectorAll('[data-b="location"]').forEach(el => setText(el, st.location));
    ['linkedin', 'youtube', 'x'].forEach(k => { if (st[k]) document.querySelectorAll(`[data-b="${k}"]`).forEach(a => { a.href = safeUrl(st[k]); a.target = '_blank'; }); });
    const so = document.querySelector('footer .so');
    const icons = {
      facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v6h4v-6h3l1-4h-4V8z"/>',
      instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
      whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/>',
    };
    if (so) so.querySelectorAll('.mz-so').forEach(n => n.remove());
    const wa = st.whatsapp ? 'https://wa.me/' + String(st.whatsapp).replace(/\D/g, '') : '';
    if (so) [['facebook', st.facebook], ['instagram', st.instagram], ['whatsapp', wa]].forEach(([k, u]) => {
      if (!u) return; const a = document.createElement('a'); a.className = 'mz-so'; a.href = safeUrl(u); a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', k);
      a.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`; so.appendChild(a);
    });
    // phone / WhatsApp / address on the contact page and in the footer
    document.querySelectorAll('.mz-extra').forEach(n => n.remove());
    const ci = document.querySelector('.ci'), fb = document.querySelector('footer .fb');
    const phoneIco = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
    const pinIco = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>';
    const rows = [];
    if (st.phone) rows.push(['Phone', `<a href="tel:${esc(st.phone.replace(/[^\d+]/g, ''))}">${esc(st.phone)}</a>`, phoneIco]);
    if (wa) rows.push(['WhatsApp', `<a href="${esc(wa)}" target="_blank" rel="noopener">${esc(st.whatsapp)}</a>`, phoneIco]);
    if (st.address) rows.push(['Office address', `<strong>${esc(st.address)}</strong>`, pinIco]);
    if (ci) rows.forEach(([l, v, ic]) => { const li = document.createElement('li'); li.className = 'mz-extra'; li.innerHTML = `${ic}<div><small>${l}</small>${v}</div>`; ci.appendChild(li); });
    if (fb && st.phone) { const sp = document.createElement('span'); sp.className = 'mz-extra'; sp.innerHTML = `${phoneIco}<a href="tel:${esc(st.phone.replace(/[^\d+]/g, ''))}">${esc(st.phone)}</a>`; fb.insertBefore(sp, fb.children[1] || null); }
  }

  function applyNav(custom) {
    document.querySelectorAll('.mz-nav').forEach(n => n.remove());
    const pages = (custom || []).filter(p => p.nav && p.slug && p.title);
    if (!pages.length) return;
    const mk = p => { const a = document.createElement('a'); a.className = 'mz-nav'; a.href = '/p/' + encodeURIComponent(p.slug); a.textContent = p.title;
      if (PAGE === 'custom' && location.pathname.replace(/\/$/, '').endsWith('/p/' + p.slug)) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); } return a; };
    const nav = document.querySelector('nav.main'), fl = document.querySelector('footer .fl');
    [nav, fl].forEach(box => { if (!box) return; const contact = [...box.children].find(a => /contact/i.test(a.getAttribute('href') || ''));
      pages.forEach(p => box.insertBefore(mk(p), contact || null)); });
  }

  function placeSections(pg) {
    document.querySelectorAll('main .mz-sec, main .mz-addend').forEach(n => n.remove());
    const main = document.querySelector('main'); if (!main) return;
    const list = (pg && pg.sections) || [];
    const lastOf = {}; // anchor -> last element placed after it
    list.forEach(s => {
      const el = renderSection(s);
      const anchorKey = s.after || 'end';
      const ref = lastOf[anchorKey] || (anchorKey !== 'end' && main.querySelector(`:scope > [data-s="${anchorKey}"]`));
      if (ref) ref.after(el);
      else main.insertBefore(el, main.querySelector(':scope > nav.pn')); // end of page, before the next/previous division links
      lastOf[anchorKey] = el;
    });
    observe();
  }

  function applyPage(pg) {
    pg = pg || {};
    Object.entries(pg.t || {}).forEach(([k, v]) => { const el = document.querySelector(`[data-e="${k}"]`); if (el && el !== document.activeElement) el.innerHTML = v; });
    Object.entries(pg.i || {}).forEach(([k, v]) => { const el = document.querySelector(`[data-i="${k}"]`); if (el && v) { el.removeAttribute('srcset'); el.src = v; } });
    Object.entries(pg.l || {}).forEach(([k, v]) => { const el = document.querySelector(`[data-l="${k}"]`); if (!el || !v) return; if (v.label) setText(el, v.label + ' '); if (v.href) el.href = safeUrl(v.href); });
    const hidden = new Set(pg.hide || []);
    document.querySelectorAll('main > [data-s]').forEach(s => s.classList.toggle('mz-hidden', hidden.has(s.dataset.s)));
    placeSections(pg);
  }

  function renderCustom(c) {
    const slug = decodeURIComponent((location.pathname.match(/\/p\/([^/?#]+)/) || [])[1] || new URLSearchParams(location.search).get('slug') || '');
    const p = (c.custom || []).find(x => x.slug === slug);
    const main = document.querySelector('main');
    if (!p) { document.title = 'Page not found | Mazigan Group'; main.innerHTML = '<section class="band"><div class="wrap"><div class="empty"><h1>Page not found</h1><p>The page you are looking for has moved or no longer exists.</p><div class="acts center"><a class="btn btn-navy" href="/">Go to home</a></div></div></div></section>'; return; }
    document.title = `${p.title} | Mazigan Group`;
    const banner = p.banner || '/assets/img/hero-skyline.jpg';
    main.innerHTML = `<section class="phead" data-s="s0"><img src="${esc(banner)}" alt=""><div class="wrap"><p class="crumb"><a href="/">Home</a> / ${esc(p.title)}</p><h1>${esc(p.title)}</h1>${p.intro ? `<p>${inline(p.intro)}</p>` : ''}</div></section>`;
    placeSections({ sections: (p.sections || []).map(s => ({ ...s, after: 'end' })) });
  }

  function apply(c) {
    C = c || { settings: {}, pages: {}, custom: [] };
    try {
      if (PAGE === 'custom') renderCustom(C); else applyPage(C.pages && C.pages[PAGE]);
      applySettings(C.settings); applyNav(C.custom);
    } catch (e) { console.error('content', e); }
    if (EDIT) decorate();
    done();
  }

  /* ---------- reveal + gallery zoom for added sections ---------- */
  let io;
  function observe() {
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('.mz-rv').forEach(e => e.classList.add('in')); return; }
    io = io || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.mz-rv:not(.in)').forEach(e => io.observe(e));
  }
  document.addEventListener('click', e => {
    const z = e.target.closest('.mz-zoom'); if (!z || EDIT) return;
    e.preventDefault();
    const box = document.createElement('div'); box.className = 'mz-lb'; box.innerHTML = `<img src="${esc(z.href)}" alt=""><button aria-label="Close">&times;</button>`;
    box.addEventListener('click', () => box.remove()); document.body.appendChild(box);
  });

  /* ---------- edit mode (only inside the dashboard preview) ---------- */
  const post = m => window.parent.postMessage({ ...m, page: PAGE }, location.origin);
  function decorate() {
    html.classList.add('mz-editing');
    document.querySelectorAll('[data-e]').forEach(el => { if (!el.isContentEditable) el.contentEditable = 'true'; });
    document.querySelectorAll('.mz-bar, .mz-addend').forEach(n => n.remove());
    const main = document.querySelector('main');
    const bar = (sec, builtin) => {
      const b = document.createElement('div'); b.className = 'mz-bar';
      const imgs = [...sec.querySelectorAll('img[data-i]')].map(i => i.dataset.i);
      if (builtin) {
        const hidden = sec.classList.contains('mz-hidden');
        b.innerHTML = `<button data-a="add">+ Add section below</button>${imgs.length ? `<button data-a="photos">Change photo${imgs.length > 1 ? 's' : ''}</button>` : ''}${PAGE !== 'custom' ? `<button data-a="toggle">${hidden ? 'Show section' : 'Hide section'}</button>` : ''}`;
      } else b.innerHTML = '<button data-a="edit">Edit section</button><button data-a="up" title="Move up">&uarr;</button><button data-a="down" title="Move down">&darr;</button><button data-a="add">+ Add below</button><button data-a="del" class="mz-danger">Delete</button>';
      b.addEventListener('click', e => {
        const a = e.target.closest('button'); if (!a) return; e.preventDefault(); e.stopPropagation();
        const key = sec.dataset.s, id = sec.dataset.mz;
        post({ type: 'mz-section', action: a.dataset.a, key, id, images: imgs });
      });
      sec.prepend(b);
    };
    main.querySelectorAll(':scope > [data-s]').forEach(s => bar(s, true));
    main.querySelectorAll(':scope > .mz-sec').forEach(s => bar(s, false));
    const end = document.createElement('div'); end.className = 'mz-addend wrap';
    end.innerHTML = '<button>+ Add a new section at the end of this page</button>';
    end.querySelector('button').onclick = () => post({ type: 'mz-section', action: 'add', key: 'end' });
    const tail = main.querySelector(':scope > nav.pn'); main.insertBefore(end, tail || null);
  }

  if (EDIT) {
    let timer = {};
    document.addEventListener('input', e => {
      const el = e.target.closest('[data-e]'); if (!el) return;
      clearTimeout(timer[el.dataset.e]);
      timer[el.dataset.e] = setTimeout(() => post({ type: 'mz-text', key: el.dataset.e, html: el.innerHTML.trim() }), 250);
    });
    document.addEventListener('paste', e => {
      if (!e.target.closest('[data-e]')) return;
      e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
    });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-e]') && !/^(P|LI)$/.test(e.target.closest('[data-e]').tagName)) e.preventDefault(); });
    document.addEventListener('click', e => {
      if (e.target.closest('.mz-bar, .mz-addend')) return;
      const img = e.target.closest('img[data-i]');
      if (img) { e.preventDefault(); post({ type: 'mz-image', key: img.dataset.i, src: img.src }); return; }
      const btn = e.target.closest('a[data-l]');
      if (btn) { e.preventDefault(); post({ type: 'mz-link', key: btn.dataset.l, label: btn.textContent.trim(), href: btn.getAttribute('href') }); return; }
      const sec = e.target.closest('.mz-sec');
      if (sec && !e.target.closest('[data-e]')) { e.preventDefault(); post({ type: 'mz-section', action: 'edit', id: sec.dataset.mz }); return; }
      if (e.target.closest('a')) e.preventDefault(); // stay on this page while editing
    }, true);
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data) return;
      if (e.data.type === 'mz-draft') { const y = scrollY; apply(e.data.content); scrollTo(0, y); }
      if (e.data.type === 'mz-scroll-to') { const t = document.querySelector(`[data-mz="${e.data.id}"]`); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
    post({ type: 'mz-ready', title: document.title });
    return;
  }

  fetch('/api/content', { headers: { accept: 'application/json' } })
    .then(r => r.ok ? r.json() : null).then(apply).catch(() => apply(null));
})();
