/* Mazigan Group website admin */
import { upload } from './blob-client.js?v=1797462029';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const isVideo = u => /\.(mp4|webm|mov)(\?|$)/i.test(u);
const isImage = u => /\.(jpe?g|png|webp|gif|svg|avif)(\?|$)/i.test(u);
const ic = {
  page: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  desk: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  tab: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/></svg>',
  mob: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>',
  team: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
};

const MAIN = [['index', 'Home'], ['about', 'About us'], ['divisions', 'Our divisions'], ['leadership', 'Our leadership'], ['partnerships', 'Partnerships'], ['news', 'News & updates'], ['contact', 'Contact us']];
const DIVS = [['diplomacy', 'Diplomacy, International Relations and Government Affairs'], ['market-entry', 'International Business Development and Market Entry'], ['investment', 'Strategic Investment, Commercial Partnerships'], ['corporate-consultancy', 'Corporate Administration, Management Consultancy'], ['project-management', 'Project Management and Development'], ['engineering', 'Engineering, Construction and Infrastructure'], ['oil-gas-energy', 'Oil, Gas, Petroleum and Energy Services'], ['international-trade', 'International Trade, Importation, Exportation and General Merchandise'], ['procurement-logistics', 'Procurement, Supply Chain and Logistics Management'], ['education-training', 'Education, Training and Human Capacity Development'], ['information-technology', 'Information Technology, Telecommunications'], ['environmental-management', 'Environmental Management and Waste Control Services'], ['electrical-technical', 'Electrical, Electronics and Technical Installation'], ['printing-publishing', 'Printing, Publishing, Office and Business Supplies']].map(([k, v]) => ['divisions/' + k, v]);
const LABEL = Object.fromEntries([...MAIN, ...DIVS]);
const urlOf = pid => pid === 'index' ? '/' : '/' + pid;

let saved = null, draft = null, view = { name: 'page', page: 'index' }, media = null;

/* ---------- api ---------- */
async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && !/^\/api\/(login|setup|accept)/.test(path)) { showLogin({}); throw new Error('Please sign in again.'); }
  if (!r.ok) throw new Error(j.error || 'Something went wrong.');
  return j;
}
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : ''); clearTimeout(t._h); t._h = setTimeout(() => t.className = 'toast', 3200); }

/* ---------- draft state ---------- */
const norm = c => ({ version: 1, settings: {}, pages: {}, custom: [], ...(c || {}) });
function dirty() { return JSON.stringify(draft) !== JSON.stringify(saved); }
function touch(resend = true) {
  const d = dirty(); const st = $('#state');
  st.textContent = d ? 'Unpublished changes' : 'All changes published'; st.className = 'state' + (d ? ' dirty' : '');
  $('#publish').disabled = !d;
  if (resend) sendDraft();
}
function pg(pid) { const p = draft.pages[pid] ||= {}; p.t ||= {}; p.i ||= {}; p.l ||= {}; p.hide ||= []; p.sections ||= []; return p; }
function customBySlug(slug) { return draft.custom.find(c => c.slug === slug); }
function sectionsFor(page) { return page.startsWith('p/') ? (customBySlug(page.slice(2)) || { sections: [] }).sections ||= [] : pg(page).sections; }

/* ---------- accounts ---------- */
let me = null;
const initials = n => String(n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
async function boot() {
  let info;
  try { info = await api('/api/me'); } catch (e) { info = { admin: false }; }
  if (!info.admin) return showLogin(info);
  me = info.user;
  history.replaceState(null, '', location.pathname);
  $('#login').hidden = true; $('#app').hidden = false;
  $('#logout').textContent = initials(me.name); $('#logout').title = me.name + ' (' + me.email + ')';
  try { saved = norm(await api('/api/content?fresh=1')); } catch (e) { saved = norm(); toast(e.message, true); }
  delete saved.updatedAt; delete saved.updatedBy;
  draft = clone(saved);
  renderSide(); go(view); touch(false);
}
let mode = 'login', inviteToken = '';
function setMode(m, info = {}) {
  mode = m;
  const show = { code: m === 'setup', name: m !== 'login', email: true, password: true, confirm: m !== 'login', pwhint: m !== 'login' };
  $$('#lform [data-f]').forEach(el => el.hidden = !show[el.dataset.f]);
  $('#f-password').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('#ltitle').textContent = m === 'setup' ? 'Create the owner account' : m === 'invite' ? 'Join the Mazigan admin team' : 'Sign in';
  $('#lsub').textContent = m === 'setup' ? 'This is the first account. Enter the setup code you were given, then choose your email and password.'
    : m === 'invite' ? (info.invitedBy ? `${info.invitedBy} invited you. ` : '') + 'Choose your name, email and password.' : 'Use the email and password of your admin account.';
  $('#lbtn').textContent = m === 'login' ? 'Sign in' : 'Create account';
  const s = $('#setup'); s.hidden = !info.note; s.innerHTML = info.note || '';
}
async function showLogin(info = {}) {
  $('#app').hidden = true; $('#login').hidden = false; $('#lerr').textContent = '';
  inviteToken = (location.hash.match(/invite=([\w-]+)/) || [])[1] || '';
  if (info.storage === false) setMode('login', { note: '<b>Storage is not connected yet.</b> Connect a Blob store to this project in Vercel.' });
  else if (info.setupNeeded) setMode('setup', { note: info.setupCodeSet ? '' : '<b>No setup code is set on this site yet.</b> Ask your web developer for it.' });
  else if (inviteToken) {
    const r = await api('/api/accept?token=' + encodeURIComponent(inviteToken)).catch(() => ({ valid: false }));
    if (r.valid) setMode('invite', r); else { setMode('login', { note: 'This invite link has expired or was already used. Ask an admin for a new one, or sign in below.' }); inviteToken = ''; }
  } else setMode('login');
  setTimeout(() => $(mode === 'setup' ? '#f-code' : mode === 'invite' ? '#f-name' : '#f-email').focus(), 50);
}
$('#lform').addEventListener('submit', async e => {
  e.preventDefault(); const err = $('#lerr'); err.textContent = '';
  const v = id => $('#f-' + id).value;
  if (mode !== 'login') {
    if (!v('name').trim()) return err.textContent = 'Enter your name.';
    if (v('password').length < 10) return err.textContent = 'Use a password of at least 10 characters.';
    if (v('password') !== v('confirm')) return err.textContent = 'The two passwords do not match.';
  }
  const btn = $('#lbtn'); btn.disabled = true;
  try {
    if (mode === 'login') await api('/api/login', { method: 'POST', body: JSON.stringify({ email: v('email'), password: v('password') }) });
    else if (mode === 'setup') await api('/api/setup', { method: 'POST', body: JSON.stringify({ code: v('code'), name: v('name'), email: v('email'), password: v('password') }) });
    else await api('/api/accept', { method: 'POST', body: JSON.stringify({ token: inviteToken, name: v('name'), email: v('email'), password: v('password') }) });
    $$('#lform input').forEach(i => i.value = '');
    boot();
  } catch (x) { err.textContent = x.message; }
  btn.disabled = false;
});
$('#logout').onclick = e => {
  e.stopPropagation();
  let m = $('#acct'); if (m) return m.remove();
  m = document.createElement('div'); m.id = 'acct'; m.className = 'acct';
  m.innerHTML = `<b>${esc(me.name)}</b><small>${esc(me.email)} · ${me.role === 'owner' ? 'Owner' : 'Admin'}</small><button data-a="team">Team & my account</button><button data-a="out">Sign out</button>`;
  document.body.appendChild(m);
  m.onclick = async ev => {
    const a = ev.target.closest('button'); if (!a) return; m.remove();
    if (a.dataset.a === 'team') return go({ name: 'team' });
    if (dirty() && !confirm('You have changes that are not published. Sign out anyway?')) return;
    await api('/api/logout', { method: 'POST' }).catch(() => {}); location.reload();
  };
};
document.addEventListener('click', e => { const m = $('#acct'); if (m && !m.contains(e.target)) m.remove(); });
$('#publish').onclick = async () => {
  const b = $('#publish'); b.disabled = true; const st = $('#state'); st.textContent = 'Publishing…'; st.className = 'state busy';
  try { await api('/api/content', { method: 'PUT', body: JSON.stringify(draft) }); saved = clone(draft); toast(`Published by ${me.name}. The live site updates within a few seconds.`); }
  catch (e) { toast(e.message, true); }
  touch(false);
};
addEventListener('beforeunload', e => { if (draft && dirty()) { e.preventDefault(); e.returnValue = ''; } });
$('#menu').onclick = () => $('#side').classList.toggle('open');

/* ---------- sidebar ---------- */
function renderSide() {
  const nv = (v, label, icon = ic.page, extra = '') => `<button class="nv" data-v='${esc(JSON.stringify(v))}'>${icon}<span>${esc(label)}</span>${extra}</button>`;
  const edited = pid => { const p = draft.pages[pid]; return p && (Object.keys(p.t || {}).length + Object.keys(p.i || {}).length + Object.keys(p.l || {}).length + (p.hide || []).length + (p.sections || []).length) ? '<i class="dot" title="Has changes"></i>' : ''; };
  $('#side').innerHTML = `
   <button class="b b-gold new" id="newpage">${ic.plus} New page</button>
   <h4>Website pages</h4>${MAIN.map(([k, l]) => nv({ name: 'page', page: k }, l, ic.page, edited(k))).join('')}
   <details ${String(view.page || '').startsWith('divisions/') ? 'open' : ''}><summary><span class="nv" style="display:flex">${ic.chev}<span>Division pages (14)</span></span></summary><div class="sub">
   ${DIVS.map(([k, l]) => nv({ name: 'page', page: k }, l.split(',')[0], '', edited(k))).join('')}</div></details>
   <h4>Your new pages</h4>
   ${draft.custom.map(c => nv({ name: 'page', page: 'p/' + c.slug }, c.title, ic.page)).join('') || '<p class="hint-side">No new pages yet.</p>'}
   <h4>Settings</h4>
   ${nv({ name: 'contact' }, 'Contact details & social', ic.phone)}
   ${nv({ name: 'media' }, 'Photos & videos', ic.img)}
   ${nv({ name: 'backups' }, 'Backups & history', ic.clock)}
   ${nv({ name: 'team' }, 'Team & admins', ic.team)}
   <div class="foot">Mazigan Group · Website admin</div>`;
  $$('.tabs button').forEach(t => { t.classList.toggle('on', t.dataset.tab === view.name || (t.dataset.tab === 'page' && view.name === 'page')); t.onclick = () => go(t.dataset.tab === 'page' ? { name: 'page', page: view.page && view.name === 'page' ? view.page : 'index' } : { name: t.dataset.tab }); });
  $$('#side button.nv[data-v]').forEach(b => {
    const v = JSON.parse(b.dataset.v);
    if (v.name === view.name && (v.page || '') === (view.page || '')) b.classList.add('on');
    b.onclick = () => { go(v); $('#side').classList.remove('open'); };
  });
  $('#newpage').onclick = () => pageSettings(null);
}

/* ---------- views ---------- */
function go(v) {
  view = v; renderSide();
  const w = $('#work');
  if (v.name === 'page') return pageEditor(v.page);
  if (v.name === 'contact') return contactView(w);
  if (v.name === 'media') return mediaView(w);
  if (v.name === 'backups') return backupsView(w);
  if (v.name === 'team') return teamView(w);
}

let frame = null;
function pageEditor(page) {
  const custom = page.startsWith('p/');
  const cp = custom && customBySlug(page.slice(2));
  if (custom && !cp) return go({ name: 'page', page: 'index' });
  const title = custom ? cp.title : LABEL[page];
  const src = (custom ? '/p/' + encodeURIComponent(cp.slug) : urlOf(page)) + '?mz-edit=1';
  $('#viewlive').href = custom ? '/p/' + cp.slug : urlOf(page);
  $('#work').innerHTML = `<div class="ed"><div class="edbar"><h1>${esc(title)}</h1>
    <span class="tip">Click text to type over it · click a photo or button to change it · hover a section for more options</span>
    ${custom ? '<button class="b b-line b-sm" id="psettings">Page settings</button>' : ''}
    <div class="devs" role="group" aria-label="Preview size"><button data-d="" class="on" title="Computer">${ic.desk}</button><button data-d="tab" title="Tablet">${ic.tab}</button><button data-d="mob" title="Phone">${ic.mob}</button></div></div>
    <div class="frame" id="fr"><iframe title="Page preview" src="${esc(src)}"></iframe></div></div>`;
  frame = $('#fr iframe');
  $$('.devs button').forEach(b => b.onclick = () => { $$('.devs button').forEach(x => x.classList.toggle('on', x === b)); $('#fr').className = 'frame ' + b.dataset.d; });
  if (custom) $('#psettings').onclick = () => pageSettings(cp);
}
function sendDraft() { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ type: 'mz-draft', content: draft }, location.origin); }

/* messages from the page preview */
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || !frame || e.source !== frame.contentWindow) return;
  const m = e.data, page = m.page === 'custom' ? 'p/' + decodeURIComponent((frame.contentWindow.location.pathname.match(/\/p\/([^/?#]+)/) || [])[1] || '') : m.page;
  if (m.type === 'mz-ready') return sendDraft();
  if (m.type === 'mz-text') { pg(page).t[m.key] = m.html; touch(false); renderSideSoon(); return; }
  if (m.type === 'mz-image') return pickMedia({ kind: 'image', title: 'Choose a new photo' }).then(sel => { if (sel[0]) { pg(page).i[m.key] = sel[0].url; touch(); renderSideSoon(); } });
  if (m.type === 'mz-link') return editLink(page, m);
  if (m.type === 'mz-section') return sectionAction(page, m);
});
let sideT; const renderSideSoon = () => { clearTimeout(sideT); sideT = setTimeout(renderSide, 600); };

function sectionAction(page, m) {
  const list = sectionsFor(page);
  const idx = m.id ? list.findIndex(s => s.id === m.id) : -1;
  if (m.action === 'add') {
    const after = idx >= 0 ? list[idx].after : (m.key || 'end');
    return editSection(page, null, { after, insertAt: idx >= 0 ? idx + 1 : null });
  }
  if (m.action === 'edit' && idx >= 0) return editSection(page, list[idx]);
  if (m.action === 'del' && idx >= 0) { if (confirm('Delete this section?')) { list.splice(idx, 1); touch(); } return; }
  if ((m.action === 'up' || m.action === 'down') && idx >= 0) {
    const j = m.action === 'up' ? idx - 1 : idx + 1; if (j < 0 || j >= list.length) return;
    [list[idx], list[j]] = [list[j], list[idx]];
    if (list[idx].after !== list[j].after) { const a = list[idx].after; list[idx].after = list[j].after; list[j].after = a; }
    return touch();
  }
  if (m.action === 'toggle') { const h = pg(page).hide; const i = h.indexOf(m.key); i >= 0 ? h.splice(i, 1) : h.push(m.key); touch(); renderSideSoon(); return; }
  if (m.action === 'photos') return choosePhotoInSection(page, m.images || []);
}

function choosePhotoInSection(page, keys) {
  const doc = frame.contentDocument;
  const one = key => pickMedia({ kind: 'image', title: 'Choose a new photo' }).then(sel => { if (sel[0]) { pg(page).i[key] = sel[0].url; touch(); renderSideSoon(); } });
  if (keys.length === 1) return one(keys[0]);
  modal('Which photo do you want to change?', `<div class="picks">${keys.map(k => { const im = doc.querySelector(`[data-i="${k}"]`); return `<button class="addpk" style="padding:0;overflow:hidden;border-style:solid" data-k="${k}"><img src="${esc(im ? im.src : '')}" alt="" style="width:100%;height:100%;object-fit:cover"></button>`; }).join('')}</div>`, '<button class="b b-line" data-close>Cancel</button>');
  $$('#mbody [data-k]').forEach(b => b.onclick = () => { closeModal(); one(b.dataset.k); });
}

/* ---------- modal helpers ---------- */
let onClose = null;
function modal(title, body, foot, wide, closeFn) {
  onClose = closeFn || null;
  $('#mtitle').textContent = title; $('#mbody').innerHTML = body; $('#mfoot').innerHTML = foot || '';
  $('.mbox').classList.toggle('wide', !!wide); $('#modal').hidden = false;
  $$('#mfoot [data-close]').forEach(b => b.onclick = closeModal);
  setTimeout(() => { const f = $('#mbody input:not([type=radio]):not([type=checkbox]),#mbody textarea'); if (f) f.focus(); }, 60);
}
function closeModal() { $('#modal').hidden = true; const f = onClose; onClose = null; if (f) f(); }
$('#mclose').onclick = closeModal;
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ---------- button / link editor ---------- */
const linkOptions = () => [...MAIN.map(([k, l]) => [urlOf(k), l]), ...DIVS.map(([k, l]) => [urlOf(k), l]), ...draft.custom.map(c => ['/p/' + c.slug, c.title + ' (new page)'])];
const linkField = (val = '') => `<label>Where should it go?<select class="lsel"><option value="">Type a web address below…</option>${linkOptions().map(([u, l]) => `<option value="${esc(u)}" ${u === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
  <label>Web address<input class="lurl" value="${esc(val)}" placeholder="https://… or /contact"><small>You can also use mailto:name@email.com or tel:+234…</small></label>`;
function wireLink(root) { const s = $('.lsel', root), u = $('.lurl', root); s.onchange = () => { if (s.value) u.value = s.value; }; }
function editLink(page, m) {
  const cur = pg(page).l[m.key] || {};
  modal('Edit button', `<label>Button text<input id="lb" value="${esc(cur.label || m.label)}"></label>${linkField(cur.href || m.href)}`,
    '<button class="b b-ghost left" id="lreset">Reset to original</button><button class="b b-line" data-close>Cancel</button><button class="b b-navy" id="lok">Save button</button>');
  wireLink($('#mbody'));
  $('#lreset').onclick = () => { delete pg(page).l[m.key]; closeModal(); touch(); frame.contentWindow.location.reload(); };
  $('#lok').onclick = () => { pg(page).l[m.key] = { label: $('#lb').value.trim(), href: $('#mbody .lurl').value.trim() }; closeModal(); touch(); };
}

/* ---------- section editor ---------- */
const TYPES = [['text', 'Text', 'Heading and paragraphs'], ['imagetext', 'Photo + text', 'A photo beside text'], ['gallery', 'Photo gallery', 'A grid of photos'], ['video', 'Video', 'Upload or YouTube link'], ['cards', 'Cards', 'Boxes with title and text'], ['cta', 'Call to action', 'Short message + button']];
function editSection(page, sec, pos = {}) {
  const isNew = !sec;
  const s = clone(sec || { id: uid(), type: 'text', style: 'white', title: '', text: '', items: [], cards: [], button: { label: '', href: '' }, side: 'left', video: '' });
  s.items ||= []; s.cards ||= []; s.button ||= { label: '', href: '' };
  const draw = () => {
    const showImgs = s.type === 'imagetext' || s.type === 'gallery';
    modal(isNew ? 'Add a new section' : 'Edit section', `
     <fieldset><legend>Section type</legend><div class="types">${TYPES.map(([v, l, d]) => `<label><input type="radio" name="ty" value="${v}" ${s.type === v ? 'checked' : ''}><b>${l}</b><span>${d}</span></label>`).join('')}</div></fieldset>
     <div class="row"><b style="font:700 14.5px Montserrat;color:var(--navy)">Background</b><div class="seg">${[['white', 'White'], ['alt', 'Light blue'], ['navy', 'Navy']].map(([v, l]) => `<label><input type="radio" name="st" value="${v}" ${s.style === v ? 'checked' : ''}>${l}</label>`).join('')}</div>
     ${s.type === 'imagetext' ? `<b style="font:700 14.5px Montserrat;color:var(--navy);margin-left:12px">Photo on the</b><div class="seg">${[['left', 'Left'], ['right', 'Right']].map(([v, l]) => `<label><input type="radio" name="sd" value="${v}" ${s.side === v ? 'checked' : ''}>${l}</label>`).join('')}</div>` : ''}</div>
     <label>Heading<input id="sTitle" value="${esc(s.title)}"></label>
     <label>Text<textarea id="sText" rows="6">${esc(s.text)}</textarea><small>Leave an empty line to start a new paragraph. Start lines with "- " for a ticked list. **bold**, [link text](https://…)</small></label>
     ${showImgs ? `<fieldset><legend>${s.type === 'gallery' ? 'Photos (type a caption under each if you like)' : 'Photo'}</legend><div class="picks" id="pk">${s.items.map((it, i) => `<div class="pk"><img src="${esc(it.url)}" alt=""><button class="x" data-rm="${i}" aria-label="Remove">×</button>${s.type === 'gallery' ? `<input data-cap="${i}" value="${esc(it.alt || '')}" placeholder="Caption">` : ''}</div>`).join('')}
       ${s.type === 'gallery' || !s.items.length ? '<button class="addpk" id="addimg">+ Add photo</button>' : '<button class="addpk" id="addimg">Change photo</button>'}</div></fieldset>` : ''}
     ${s.type === 'video' ? `<fieldset><legend>Video</legend><div class="row"><button class="b b-line" id="pickvid">${ic.play} Choose an uploaded video</button></div>
       <label>…or paste a YouTube / Vimeo link (or any video address)<input id="sVideo" value="${esc(s.video)}" placeholder="https://www.youtube.com/watch?v=…"></label></fieldset>` : ''}
     ${s.type === 'cards' ? `<fieldset><legend>Cards</legend><div class="list" id="cards">${s.cards.map((c, i) => `<div class="cardrow"><div>${c.image ? `<img src="${esc(c.image)}" style="width:120px;height:80px;object-fit:cover;border-radius:10px">` : ''}<button class="b b-line b-sm" data-cimg="${i}" style="margin-top:6px">${c.image ? 'Change' : 'Add'} photo</button></div><div class="list"><input data-ct="${i}" value="${esc(c.title)}" placeholder="Card title"><textarea data-cx="${i}" rows="3" style="min-height:80px" placeholder="Card text">${esc(c.text)}</textarea></div><button class="ib" data-crm="${i}" aria-label="Remove card">×</button></div>`).join('')}</div>
       <div><button class="b b-line b-sm" id="addcard">${ic.plus} Add a card</button></div></fieldset>` : ''}
     <fieldset><legend>Button (optional)</legend><div class="grid2"><label>Button text<input id="bLabel" value="${esc(s.button.label)}" placeholder="e.g. Contact us"></label><div>${linkField(s.button.href)}</div></div></fieldset>`,
     `${isNew ? '' : '<button class="b b-red left" id="sdel">Delete section</button>'}<button class="b b-line" data-close>Cancel</button><button class="b b-navy" id="sok">${isNew ? 'Add section' : 'Save section'}</button>`, true);
    const read = () => {
      s.title = $('#sTitle').value; s.text = $('#sText').value;
      s.button = { label: $('#bLabel').value.trim(), href: $('#mbody .lurl').value.trim() };
      if ($('#sVideo')) s.video = $('#sVideo').value.trim();
      $$('[data-cap]').forEach(i => s.items[+i.dataset.cap].alt = i.value);
      $$('[data-ct]').forEach(i => s.cards[+i.dataset.ct].title = i.value);
      $$('[data-cx]').forEach(i => s.cards[+i.dataset.cx].text = i.value);
    };
    wireLink($('#mbody'));
    $$('input[name=ty]').forEach(r => r.onchange = () => { read(); s.type = r.value; draw(); });
    $$('input[name=st]').forEach(r => r.onchange = () => s.style = r.value);
    $$('input[name=sd]').forEach(r => r.onchange = () => s.side = r.value);
    const sub = fn => { read(); fn().then(draw); };
    if ($('#addimg')) $('#addimg').onclick = () => sub(() => pickMedia({ kind: 'image', multi: s.type === 'gallery', title: 'Choose photos' }).then(sel => {
      if (!sel.length) return; s.items = s.type === 'gallery' ? [...s.items, ...sel.map(x => ({ url: x.url, alt: '' }))] : [{ url: sel[0].url, alt: '' }]; }));
    $$('[data-rm]').forEach(b => b.onclick = () => { read(); s.items.splice(+b.dataset.rm, 1); draw(); });
    if ($('#pickvid')) $('#pickvid').onclick = () => sub(() => pickMedia({ kind: 'video', title: 'Choose a video' }).then(sel => { if (sel[0]) s.video = sel[0].url; }));
    if ($('#addcard')) $('#addcard').onclick = () => { read(); s.cards.push({ title: '', text: '', image: '' }); draw(); };
    $$('[data-crm]').forEach(b => b.onclick = () => { read(); s.cards.splice(+b.dataset.crm, 1); draw(); });
    $$('[data-cimg]').forEach(b => b.onclick = () => sub(() => pickMedia({ kind: 'image', title: 'Choose a photo' }).then(sel => { if (sel[0]) s.cards[+b.dataset.cimg].image = sel[0].url; })));
    if ($('#sdel')) $('#sdel').onclick = () => { if (!confirm('Delete this section?')) return; const l = sectionsFor(page); l.splice(l.findIndex(x => x.id === s.id), 1); closeModal(); touch(); };
    $('#sok').onclick = () => {
      read();
      const list = sectionsFor(page);
      if (isNew) { s.after = pos.after || 'end'; if (pos.insertAt != null) list.splice(pos.insertAt, 0, s); else list.push(s); }
      else list[list.findIndex(x => x.id === s.id)] = s;
      closeModal(); touch(); renderSideSoon();
      setTimeout(() => frame && frame.contentWindow.postMessage({ type: 'mz-scroll-to', id: s.id }, location.origin), 250);
    };
  };
  draw();
}

/* ---------- media library ---------- */
async function loadMedia(force) { if (!media || force) media = (await api('/api/media')).items; return media; }
const kindOf = u => isVideo(u) ? 'video' : isImage(u) ? 'image' : 'file';
const thumb = m => kindOf(m.url) === 'video' ? `<div class="th"><video src="${esc(m.url)}#t=0.5" muted preload="metadata"></video></div>` : kindOf(m.url) === 'image' ? `<div class="th" style="background-image:url('${esc(m.url)}')"></div>` : '<div class="th">PDF</div>';

async function shrink(file) {
  if (!/^image\/(jpeg|webp)$/.test(file.type) || file.size < 1.5e6) return file;
  try {
    const bmp = await createImageBitmap(file); const max = 2400; const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : file;
  } catch { return file; }
}
async function uploadFiles(files, list) {
  const out = [];
  for (const f0 of files) {
    const row = document.createElement('div'); row.className = 'up'; row.innerHTML = `${esc(f0.name)} <div class="bar"><i></i></div>`; list.appendChild(row);
    try {
      const f = await shrink(f0);
      const name = 'media/' + (slugify(f.name.replace(/\.\w+$/, '')) || 'file') + (f.name.match(/\.\w+$/) || [''])[0].toLowerCase();
      const r = await upload(name, f, { access: 'public', handleUploadUrl: '/api/upload', multipart: f.size > 40e6, onUploadProgress: p => { row.querySelector('i').style.width = p.percentage + '%'; } });
      row.querySelector('i').style.width = '100%'; row.style.opacity = .6; out.push({ url: r.url, name: r.pathname });
    } catch (e) { row.innerHTML = `${esc(f0.name)}: <b style="color:var(--red)">${esc(e.message || 'upload failed')}</b>`; }
  }
  await loadMedia(true);
  return out;
}
function dropzone(el, input, onFiles) {
  el.onclick = () => input.click();
  input.onchange = () => { if (input.files.length) onFiles([...input.files]); input.value = ''; };
  el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
  el.ondragleave = () => el.classList.remove('over');
  el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]); };
}
const dropHTML = accept => `<div class="drop" id="drop"><strong>Drop photos or videos here, or click to choose</strong><span class="hint">JPG, PNG, WebP, GIF, MP4, WebM or MOV · large photos are resized automatically</span><input type="file" id="file" multiple accept="${accept}" hidden></div><div class="ups" id="ups"></div>`;

async function mediaView(w) {
  w.innerHTML = `<div class="pane"><h1>Photos & videos</h1><p class="lead">Everything you upload is stored here and can be used on any page.</p>${dropHTML('image/*,video/*,application/pdf')}<div id="mg" class="mgrid"></div></div>`;
  const draw = async () => {
    const items = await loadMedia().catch(e => (toast(e.message, true), []));
    $('#mg').innerHTML = items.length ? items.map((m, i) => `<div class="mi" data-i="${i}">${thumb(m)}<div class="nm" title="${esc(m.name)}">${esc(m.name)}</div><div class="tools"><button class="b b-line b-sm" data-copy="${i}">Copy link</button><button class="b b-red b-sm" data-del="${i}">Delete</button></div></div>`).join('') : '<div class="empty" style="grid-column:1/-1">No photos or videos yet.</div>';
    $$('[data-copy]').forEach(b => b.onclick = async e => { e.stopPropagation(); await navigator.clipboard.writeText(items[+b.dataset.copy].url); toast('Link copied'); });
    $$('[data-del]').forEach(b => b.onclick = async e => {
      e.stopPropagation(); const m = items[+b.dataset.del];
      if (JSON.stringify(draft).includes(m.url) && !confirm('This file is used on the website. Delete it anyway?')) return;
      if (!confirm('Delete ' + m.name + '?')) return;
      await api('/api/media?url=' + encodeURIComponent(m.url), { method: 'DELETE' }).then(() => toast('Deleted')).catch(err => toast(err.message, true));
      await loadMedia(true); draw();
    });
  };
  dropzone($('#drop'), $('#file'), async files => { await uploadFiles(files, $('#ups')); draw(); });
  draw();
}

function pickMedia({ kind = 'image', multi = false, title = 'Choose' } = {}) {
  return new Promise(resolve => {
    let picked = [];
    modal(title, `${dropHTML(kind === 'video' ? 'video/*' : 'image/*')}<div id="mg" class="mgrid"><div class="empty" style="grid-column:1/-1">Loading…</div></div>`,
      `<button class="b b-line" data-close>Cancel</button><button class="b b-navy" id="use" disabled>${multi ? 'Use selected' : 'Use this'}</button>`, true, () => resolve([]));
    const draw = async () => {
      const items = (await loadMedia().catch(() => [])).filter(m => kindOf(m.url) === kind);
      $('#mg').innerHTML = items.length ? items.map((m, i) => `<div class="mi" data-i="${i}">${thumb(m)}<div class="nm">${esc(m.name)}</div></div>`).join('') : `<div class="empty" style="grid-column:1/-1">No ${kind === 'video' ? 'videos' : 'photos'} yet. Upload one above.</div>`;
      $$('#mg .mi').forEach(el => el.onclick = () => {
        const m = items[+el.dataset.i];
        if (multi) { const k = picked.findIndex(p => p.url === m.url); k >= 0 ? picked.splice(k, 1) : picked.push(m); }
        else picked = [m];
        $$('#mg .mi').forEach(x => x.classList.toggle('sel', picked.some(p => p.url === items[+x.dataset.i].url)));
        $('#use').disabled = !picked.length;
      });
      $$('#mg .mi').forEach(x => x.classList.toggle('sel', picked.some(p => p.url === items[+x.dataset.i].url)));
    };
    dropzone($('#drop'), $('#file'), async files => {
      const up = await uploadFiles(files, $('#ups'));
      const fresh = up.filter(u => kindOf(u.url) === kind);
      picked = multi ? [...picked, ...fresh] : fresh.slice(-1).length ? fresh.slice(-1) : picked;
      $('#use').disabled = !picked.length; draw();
    });
    $('#use').onclick = () => { onClose = null; $('#modal').hidden = true; resolve(picked); };
    draw();
  });
}

/* ---------- contact & social ---------- */
const FIELDS = [['email', 'Main email address', 'Shown in the footer and on the Contact page'], ['formTo', 'Enquiry form sends to', 'Leave empty to use the main email'], ['phone', 'Phone number', 'e.g. +234 800 000 0000'], ['whatsapp', 'WhatsApp number', 'With country code, e.g. +234 800 000 0000'], ['address', 'Office address', 'Shown on the Contact page'], ['location', 'Location (short)', 'e.g. Lagos, Nigeria'], ['linkedin', 'LinkedIn page link', ''], ['youtube', 'YouTube channel link', ''], ['x', 'X (Twitter) link', ''], ['facebook', 'Facebook page link', ''], ['instagram', 'Instagram link', '']];
function contactView(w) {
  const st = draft.settings ||= {};
  w.innerHTML = `<div class="pane"><h1>Contact details & social</h1><p class="lead">These update the footer on every page and the Contact page. Empty fields keep what the site shows now.</p>
   <div class="card"><div class="grid2">${FIELDS.map(([k, l, h]) => `<label>${l}<input data-k="${k}" value="${esc(st[k] || '')}" placeholder="${k === 'email' ? 'info@mazigangroup.com' : k === 'location' ? 'Nigeria' : ''}">${h ? `<small>${h}</small>` : ''}</label>`).join('')}</div></div>
   <div class="row"><button class="b b-line" id="seeC">Preview the Contact page</button></div></div>`;
  $$('[data-k]').forEach(i => i.oninput = () => { const v = i.value.trim(); if (v) st[i.dataset.k] = v; else delete st[i.dataset.k]; touch(false); });
  $('#seeC').onclick = () => go({ name: 'page', page: 'contact' });
}

/* ---------- new pages ---------- */
function pageSettings(cp) {
  const isNew = !cp; const p = clone(cp || { slug: '', title: '', intro: '', banner: '', nav: true, sections: [] });
  const draw = () => {
    modal(isNew ? 'Create a new page' : 'Page settings', `
      <label>Page title<input id="pt" value="${esc(p.title)}" placeholder="e.g. Our projects"></label>
      <label>Page address<input id="ps" value="${esc(p.slug)}" placeholder="our-projects"><small id="purl">www.mazigangroup.com/p/${esc(p.slug || '…')}</small></label>
      <label>Short introduction (shown in the banner)<textarea id="pi" rows="3" style="min-height:80px">${esc(p.intro)}</textarea></label>
      <fieldset><legend>Banner photo</legend><div class="picks">${p.banner ? `<div class="pk"><img src="${esc(p.banner)}" alt=""><button class="x" id="brm" aria-label="Remove">×</button></div>` : ''}<button class="addpk" id="bpick">${p.banner ? 'Change' : '+ Choose'} photo</button></div><small class="hint">If empty, the city skyline photo is used.</small></fieldset>
      <label class="chk"><input type="checkbox" id="pn" ${p.nav ? 'checked' : ''}> Show this page in the top menu and footer</label>`,
      `${isNew ? '' : '<button class="b b-red left" id="pdel">Delete page</button>'}<button class="b b-line" data-close>Cancel</button><button class="b b-navy" id="pok">${isNew ? 'Create page' : 'Save settings'}</button>`);
    let slugTouched = !isNew;
    const read = () => { p.title = $('#pt').value.trim(); p.slug = slugify($('#ps').value) || slugify(p.title); p.intro = $('#pi').value; p.nav = $('#pn').checked; };
    $('#pt').oninput = () => { if (!slugTouched) { $('#ps').value = slugify($('#pt').value); } $('#purl').textContent = 'www.mazigangroup.com/p/' + (slugify($('#ps').value) || '…'); };
    $('#ps').oninput = () => { slugTouched = true; $('#purl').textContent = 'www.mazigangroup.com/p/' + (slugify($('#ps').value) || '…'); };
    $('#bpick').onclick = () => { read(); pickMedia({ kind: 'image', title: 'Choose a banner photo' }).then(sel => { if (sel[0]) p.banner = sel[0].url; draw(); }); };
    if ($('#brm')) $('#brm').onclick = () => { read(); p.banner = ''; draw(); };
    if ($('#pdel')) $('#pdel').onclick = () => { if (!confirm(`Delete the page "${cp.title}"? You can still restore it from Backups until you publish.`)) return; draft.custom.splice(draft.custom.indexOf(cp), 1); closeModal(); touch(false); go({ name: 'page', page: 'index' }); };
    $('#pok').onclick = () => {
      read();
      if (!p.title) return toast('Give the page a title.', true);
      if (!p.slug) return toast('Give the page an address.', true);
      if (draft.custom.some(c => c.slug === p.slug && c !== cp)) return toast('Another page already uses that address.', true);
      if (isNew) draft.custom.push(p); else Object.assign(cp, p);
      closeModal(); touch(false); go({ name: 'page', page: 'p/' + p.slug });
      if (isNew) toast('Page created. Add sections with the button at the bottom of the page.');
    };
  };
  draw();
}

/* ---------- backups ---------- */
async function backupsView(w) {
  w.innerHTML = `<div class="pane"><h1>Backups & history</h1><p class="lead">Every time you publish, a copy is saved. Load an older version, check it, then press <b>Publish changes</b> to put it back live.</p><div class="list" id="bl"><div class="empty">Loading…</div></div></div>`;
  try {
    const { items } = await api('/api/backups');
    $('#bl').innerHTML = items.length ? items.map((b, i) => `<div class="li"><div class="grow"><b>${new Date(b.savedAt).toLocaleString()}</b><small>${i === 0 ? 'Current live version' : 'Earlier version'}</small></div><button class="b b-line b-sm" data-u="${esc(b.url)}">Load this version</button></div>`).join('') : '<div class="empty">No backups yet. One is made each time you publish.</div>';
    $$('[data-u]').forEach(b => b.onclick = async () => {
      if (dirty() && !confirm('This replaces your unpublished changes. Continue?')) return;
      const r = await fetch(b.dataset.u + '?v=' + Date.now()); draft = norm(await r.json()); delete draft.updatedAt;
      touch(false); renderSide(); toast('Version loaded. Check the pages, then press Publish changes.');
    });
  } catch (e) { $('#bl').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}

/* ---------- team & my account ---------- */
async function teamView(w) {
  w.innerHTML = `<div class="pane"><h1>Team & admins</h1><p class="lead">Up to 3 people can manage the website. Each person signs in with their own email and password.</p><div id="tm"><div class="empty">Loading…</div></div></div>`;
  let t;
  const draw = () => {
    const seats = t.users.length + t.invites.length, owner = t.me.role === 'owner';
    $('#tm').innerHTML = `
     <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Admins (${t.users.length} of ${t.max})</h2>
       <button class="b b-gold" id="inv" ${seats >= t.max ? 'disabled title="The team is full"' : ''}>${ic.plus} Invite an admin</button></div>
       <div id="newlink"></div>
       <div class="list" style="margin-top:14px">${t.users.map(u => `<div class="li"><span class="avatar sm">${esc(initials(u.name))}</span><div class="grow"><b>${esc(u.name)}</b>${u.id === t.me.id ? ' <span class="tag">You</span>' : ''} <span class="tag">${u.role === 'owner' ? 'Owner' : 'Admin'}</span><small>${esc(u.email)} · last signed in ${u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'never'}</small></div>
         ${owner && u.role !== 'owner' ? `<button class="b b-red b-sm" data-rm="${u.id}">Remove</button>` : ''}</div>`).join('')}
       ${t.invites.map(i => `<div class="li"><span class="avatar sm ghost">?</span><div class="grow"><b>Invite waiting to be used</b><small>Created by ${esc(i.byName)} · expires ${new Date(i.expires).toLocaleDateString()}</small></div><button class="b b-line b-sm" data-cx="${i.id}">Cancel invite</button></div>`).join('')}</div></div>
     <div class="card"><h2>My account</h2><div class="grid2"><label>Your name<input id="my-name" value="${esc(t.me.name)}"></label><label>Email<input value="${esc(t.me.email)}" disabled></label></div>
       <div class="row" style="margin-top:12px"><button class="b b-line" id="saveName">Save name</button></div></div>
     <div class="card"><h2>Change my password</h2><div class="grid2"><label>Current password<input id="pw-cur" type="password" autocomplete="current-password"></label><label>New password<input id="pw-new" type="password" autocomplete="new-password"><small>At least 10 characters. This signs you out on your other devices.</small></label></div>
       <div class="row" style="margin-top:12px"><button class="b b-navy" id="savePw">Change password</button></div></div>`;
    $('#inv').onclick = async () => {
      try {
        const r = await api('/api/team', { method: 'POST', body: JSON.stringify({ action: 'invite' }) });
        t = r; draw();
        const link = `${location.origin}/admin#invite=${r.token}`;
        $('#newlink').innerHTML = `<div class="note" style="margin-top:14px"><b>Send this link to the new admin.</b> It works once and expires in 7 days. For safety it is only shown now.<div class="row" style="margin-top:10px"><input id="lnk" value="${esc(link)}" readonly style="flex:1"><button class="b b-navy b-sm" id="cp">Copy link</button></div></div>`;
        $('#cp').onclick = async () => { await navigator.clipboard.writeText(link).catch(() => { $('#lnk').select(); document.execCommand('copy'); }); toast('Invite link copied'); };
      } catch (e) { toast(e.message, true); }
    };
    $$('[data-rm]').forEach(b => b.onclick = async () => {
      const u = t.users.find(x => x.id === b.dataset.rm);
      if (!confirm(`Remove ${u.name}? They will be signed out and cannot sign in again.`)) return;
      try { t = await api('/api/team', { method: 'POST', body: JSON.stringify({ action: 'remove', id: u.id }) }); draw(); toast(u.name + ' removed'); } catch (e) { toast(e.message, true); }
    });
    $$('[data-cx]').forEach(b => b.onclick = async () => { try { t = await api('/api/team', { method: 'POST', body: JSON.stringify({ action: 'cancel-invite', id: b.dataset.cx }) }); draw(); toast('Invite cancelled'); } catch (e) { toast(e.message, true); } });
    $('#saveName').onclick = async () => { try { t = await api('/api/team', { method: 'POST', body: JSON.stringify({ action: 'profile', name: $('#my-name').value }) }); me = t.me; $('#logout').textContent = initials(me.name); draw(); toast('Name saved'); } catch (e) { toast(e.message, true); } };
    $('#savePw').onclick = async () => { try { t = await api('/api/team', { method: 'POST', body: JSON.stringify({ action: 'password', current: $('#pw-cur').value, next: $('#pw-new').value }) }); draw(); toast('Password changed'); } catch (e) { toast(e.message, true); } };
  };
  try { t = await api('/api/team'); draw(); } catch (e) { $('#tm').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}

boot();
