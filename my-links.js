/* "My links" editor. Shares the Planner's login (same Supabase project, same browser session).
   The preview is the real public page (/me/#preview), so what you see is what visitors get.
   Pictures stay in the page as data: URLs until Save, then go to the public link-images bucket. */
(() => {
'use strict';
const SUPABASE_URL = 'https://tpjvspalsxdbutjqhovo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Ql_qLrRQV5zc4cSZoZ0gOw_-qhPTvDv';
const BUCKET = 'link-images', DRAFT = 'inspocult-links-draft';
const $ = id => document.getElementById(id);
const uid = () => 'l' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pageUrl = name => location.origin + '/me/?u=' + name;

const T = (name, bg1, bg2, pattern, patColor, text, btn, btnText, shape, btnStyle, fontH, fontB) => ({ name, bg1, bg2, pattern, patColor, text, btn, btnText, shape, btnStyle, fontH, fontB });
const THEMES = [
  T('Butter',    '#FCF3D3','#F5E3A3','',       '#E8D48A','#292217','#292217','#FCF3D3','pill','fill','Fraunces','Inter'),
  T('Picnic',    '#FFF8F2','#FFF8F2','gingham','#F6B8B4','#5B1F1C','#FFFFFF','#5B1F1C','round','shadow','Chewy','Josefin Sans'),
  T('Scrapbook', '#F4EBDD','#F4EBDD','grid',   '#DCCBB2','#3D3024','#FFFDF7','#3D3024','square','shadow','Caveat','Courier Prime'),
  T('Coquette',  '#FFE4EB','#FFC9D7','dots',   '#FFFFFF','#6B2138','#FFFFFF','#6B2138','pill','fill','Great Vibes','Josefin Sans'),
  T('Y2K',       '#C9D6FF','#F3C6FF','checks', '#D9CCFF','#2B1B6B','#2B1B6B','#E9FF70','round','fill','Press Start 2P','Space Grotesk'),
  T('Matcha',    '#E4EBD5','#BFD0A4','',       '#CDDBB6','#27351C','#3F5A2B','#F3F7EA','round','fill','DM Serif Display','Inter'),
  T('Notebook',  '#FDFDFB','#FDFDFB','lines',  '#C9DDF2','#1F3A63','#1F3A63','#FFFFFF','round','outline','Permanent Marker','Patrick Hand'),
  T('Cocoa',     '#2A1B14','#4A2F22','',       '#5A3D2E','#F7E6D3','#F7E6D3','#2A1B14','pill','fill','Abril Fatface','Inter'),
  T('Night sky', '#0E1433','#3A2A6B','dots',   '#5C63B8','#F3EFFF','#C7B8FF','#FFFFFF','pill','glass','Playfair Display','Space Grotesk'),
  T('Film',      '#EDEDED','#EDEDED','',       '#CFCFCF','#141414','#141414','#FFFFFF','square','outline','Bebas Neue','Courier Prime')
];
const FONTS = ['Fraunces','Inter','Playfair Display','DM Serif Display','Abril Fatface','Bebas Neue','Anton','Archivo Black','Space Grotesk','Josefin Sans','Fredoka','Chewy','Pacifico','Lobster','Yellowtail','Caveat','Dancing Script','Great Vibes','Italianno','Patrick Hand','Kalam','Permanent Marker','Courier Prime','VT323','Press Start 2P'];
const OPTS = {
  avatarShape:['avatar', { circle:'Circle', square:'Square', arch:'Arch', heart:'Heart' }],
  pattern:['pattern', { '':'Plain', dots:'Dots', grid:'Grid', lines:'Lines', gingham:'Gingham', checks:'Checks' }],
  shape:['shape', { pill:'Pill', round:'Rounded', square:'Square' }],
  btnStyle:['btnStyle', { fill:'Filled', outline:'Outline', shadow:'Hard shadow', glass:'Glass' }]
};
const COLORS = { bg1:'Background', bg2:'Fades to', patColor:'Pattern', text:'Text', btn:'Buttons', btnText:'Button text' };
const SOCIAL = { instagram:['Instagram','https://instagram.com/'], tiktok:['TikTok','https://tiktok.com/@'], youtube:['YouTube','https://youtube.com/@'], pinterest:['Pinterest','https://pinterest.com/'],
  facebook:['Facebook','https://facebook.com/'], x:['X','https://x.com/'], spotify:['Spotify',''], whatsapp:['WhatsApp','https://wa.me/'], email:['Email','mailto:'], shop:['Shop',''], website:['Website',''] };
const EMOJI = ['🎀','🌸','🌼','🍓','🍒','🍋','🦋','🐚','⭐','✨','🌙','☁️','💌','💋','🪩','🧸','☕','🍄','🌿','🐈','📎','📷','🎧','❤️'];

const styleOf = t => { const { name, ...s } = t; return { ...s, avatar:'circle', bgImg:'', dim:.25, theme:name }; };
const blank = () => ({ name:'', bio:'', avatar:'', style:styleOf(THEMES[0]), socials:[], stickers:[],
  links:[{ id:uid(), type:'link', label:'My latest post', url:'' }, { id:uid(), type:'link', label:'My shop', url:'' }] });
let D = blank(), me = null, savedName = '', dirty = false, afterLogin = null, sb = null, pageLoaded = false;

// ---------- preview, draft ----------
const frame = $('pv');
function preview(){ const w = frame.contentWindow; if(w && w.renderPage) w.renderPage(D); }
frame.addEventListener('load', preview); preview();
window.onStickerMoved = (id, x, y) => { const s = D.stickers.find(k => k.id === id); if(s){ s.x = x; s.y = y; changed(false); } };
let draftT;
function changed(redraw = true){ dirty = true; $('status').textContent = 'Not saved yet'; if(redraw) preview();
  clearTimeout(draftT); draftT = setTimeout(() => { try{ localStorage.setItem(DRAFT, JSON.stringify({ owner:me ? me.id : null, name:$('uname').value, data:D })); }catch(e){ /* too many pictures for the draft: Save still works */ } }, 500); }
addEventListener('beforeunload', e => { if(dirty) e.preventDefault(); });

// ---------- drawing the controls ----------
function drawAll(){
  $('pName').value = D.name; $('pBio').value = D.bio; drawAvatar(); drawLinks(); drawSocials(); drawLook(); drawStickers(); preview();
}
function drawAvatar(){ const b = $('avatarBtn'); b.classList.toggle('has', !!D.avatar); b.style.backgroundImage = D.avatar ? `url("${D.avatar}")` : ''; b.setAttribute('aria-label', D.avatar ? 'Change photo' : 'Add photo'); }
const acts = (i, n, off) => `<div class="acts"><button type="button" data-a="up" title="Move up" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button type="button" data-a="off" title="${off ? 'Show' : 'Hide'}" aria-label="${off ? 'Show' : 'Hide'}">${off ? '◌' : '◉'}</button><button type="button" data-a="down" title="Move down" aria-label="Move down" ${i < n - 1 ? '' : 'disabled'}>↓</button><button type="button" data-a="del" title="Delete" aria-label="Delete">✕</button></div>`;
function drawLinks(){
  $('links').innerHTML = D.links.map((l, i) => {
    const text = `<input data-k="label" maxlength="90" aria-label="${l.type === 'title' ? 'Heading' : 'Link text'}" placeholder="${l.type === 'title' ? 'Heading' : 'What it says'}" value="${esc(l.label)}">`;
    const url = l.type === 'title' ? '' : `<input data-k="url" inputmode="url" autocapitalize="none" aria-label="Link address" placeholder="Paste the link" value="${esc(l.url)}">`;
    const body = l.type === 'card' ? `<div class="withpic"><button type="button" class="pic ${l.img ? 'has' : ''}" data-a="img" aria-label="Choose picture" ${l.img ? `style="background-image:url('${esc(l.img)}')"` : ''}><span>Add picture</span></button><div class="fields grow">${text}${url}</div></div>` : `<div class="fields">${text}${url}</div>`;
    return `<div class="item ${l.off ? 'off' : ''}" data-id="${esc(l.id)}">${body}${acts(i, D.links.length, l.off)}</div>`; }).join('');
}
function drawSocials(){
  $('socials').innerHTML = D.socials.map(s => `<div class="item" data-id="${esc(s.id)}"><label class="f" style="margin:0">${SOCIAL[s.k][0]}<input data-k="url" inputmode="url" autocapitalize="none" placeholder="${s.k === 'email' ? 'you@email.com' : SOCIAL[s.k][1] ? '@yourname, or paste the link' : 'Paste the link'}" value="${esc(s.url)}"></label><div class="acts" style="grid-template-columns:34px;align-content:end"><button type="button" data-a="del" aria-label="Remove ${SOCIAL[s.k][0]}">✕</button></div></div>`).join('');
  $('socialAdd').innerHTML = Object.keys(SOCIAL).filter(k => !D.socials.some(s => s.k === k)).map(k => `<button type="button" data-k="${k}">+ ${SOCIAL[k][0]}</button>`).join('');
}
const RAD = { pill:'99px', round:'4px', square:'0' };
$('themes').innerHTML = THEMES.map((t, i) => { const line = t.btnStyle === 'outline';
  return `<button type="button" data-i="${i}"><i style="background:linear-gradient(170deg,${t.bg1},${t.bg2});color:${t.text};font-family:'${t.fontH}',serif">Aa<b style="background:${line ? 'none' : t.btn};border:1.5px solid ${line || t.btnStyle === 'shadow' ? t.text : t.btn};border-radius:${RAD[t.shape]}"></b></i>${t.name}</button>`; }).join('');
$('colors').innerHTML = Object.entries(COLORS).map(([k, n]) => `<label><input type="color" data-k="${k}">${n}</label>`).join('');
$('emoji').innerHTML = EMOJI.map(e => `<button type="button" aria-label="Add ${e}">${e}</button>`).join('');
['fontH','fontB'].forEach(k => { $(k).innerHTML = FONTS.map(f => `<option>${f}</option>`).join(''); });
{ // the theme cards show their own title font: load just the letters they need
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + [...new Set(THEMES.map(t => t.fontH))].map(f => 'family=' + f.replace(/ /g, '+')).join('&') + '&text=Aa&display=swap'; document.head.append(l); }
function drawLook(){ const s = D.style;
  for(const id in OPTS){ const [k, o] = OPTS[id]; $(id).innerHTML = Object.entries(o).map(([v, n]) => `<button type="button" data-v="${v}" class="${(s[k] || '') === v ? 'on' : ''}" aria-pressed="${(s[k] || '') === v}">${n}</button>`).join(''); }
  $('colors').querySelectorAll('input').forEach(i => { i.value = s[i.dataset.k]; });
  $('themes').querySelectorAll('button').forEach(b => b.classList.toggle('on', THEMES[b.dataset.i].name === s.theme));
  $('fontH').value = s.fontH; $('fontB').value = s.fontB; $('bgClear').hidden = $('dimRow').hidden = !s.bgImg; $('dim').value = s.dim; $('dimOut').textContent = Math.round(s.dim * 100) + '%'; }
function drawStickers(){ $('stickers').innerHTML = D.stickers.map(s => `<div class="stkrow" data-id="${esc(s.id)}"><span>${s.img ? `<img alt="" src="${esc(s.img)}">` : esc(s.emoji)}</span><label class="range">Size <input type="range" data-k="size" min="24" max="240" value="${+s.size}"><output>${+s.size}</output></label><label class="range">Tilt <input type="range" data-k="rot" min="-180" max="180" value="${+s.rot}"><output>${+s.rot}°</output></label><button type="button" class="ghost" data-a="del">Remove</button></div>`).join(''); }

// ---------- editing ----------
const itemOf = (e, arr) => { const r = e.target.closest('[data-id]'); return r && arr.find(x => x.id === r.dataset.id); };
$('pName').oninput = e => { D.name = e.target.value; changed(); };
$('pBio').oninput = e => { D.bio = e.target.value; changed(); };
$('published').onchange = () => changed(false);
$('avatarBtn').onclick = () => pick(480, 'jpeg', u => { D.avatar = u; drawAvatar(); });
document.querySelector('[data-add=link]').parentNode.onclick = e => { const type = e.target.dataset.add; if(!type) return; if(D.links.length >= 60) return say('That’s the maximum: 60 links.');
  D.links.push({ id:uid(), type, label:'', url:'' }); drawLinks(); changed(); $('links').lastElementChild.querySelector('input').focus(); };
$('links').oninput = e => { const l = itemOf(e, D.links); if(l && e.target.dataset.k){ l[e.target.dataset.k] = e.target.value; changed(); } };
$('links').onclick = e => { const b = e.target.closest('[data-a]'), l = itemOf(e, D.links); if(!b || !l) return; const i = D.links.indexOf(l), a = b.dataset.a;
  if(a === 'img') return pick(800, 'jpeg', u => { l.img = u; drawLinks(); });
  if(a === 'del') D.links.splice(i, 1); else if(a === 'off') l.off = !l.off; else { const j = a === 'up' ? i - 1 : i + 1; [D.links[i], D.links[j]] = [D.links[j], D.links[i]]; }
  drawLinks(); changed(); };
$('socialAdd').onclick = e => { const k = e.target.dataset.k; if(!k) return; D.socials.push({ id:uid(), k, url:'' }); drawSocials(); changed(); $('socials').lastElementChild.querySelector('input').focus(); };
$('socials').oninput = e => { const s = itemOf(e, D.socials); if(s){ s.url = e.target.value; changed(); } };
$('socials').onclick = e => { const s = itemOf(e, D.socials); if(s && e.target.closest('[data-a]')){ D.socials.splice(D.socials.indexOf(s), 1); drawSocials(); changed(); } };
$('themes').onclick = e => { const b = e.target.closest('button'); if(!b) return; const { avatar, bgImg, dim } = D.style; D.style = { ...styleOf(THEMES[b.dataset.i]), avatar, bgImg, dim }; drawLook(); changed(); };
for(const id in OPTS) $(id).onclick = e => { const v = e.target.dataset.v; if(v === undefined) return; D.style[OPTS[id][0]] = v; drawLook(); changed(); };
$('colors').oninput = e => { D.style[e.target.dataset.k] = e.target.value; changed(); };
['fontH','fontB'].forEach(k => { $(k).onchange = e => { D.style[k] = e.target.value; changed(); }; });
$('bgBtn').onclick = () => pick(1400, 'jpeg', u => { D.style.bgImg = u; drawLook(); });
$('bgClear').onclick = () => { D.style.bgImg = ''; drawLook(); changed(); };
$('dim').oninput = e => { D.style.dim = +e.target.value; $('dimOut').textContent = Math.round(D.style.dim * 100) + '%'; changed(); };
function addSticker(o){ if(D.stickers.length >= 30) return say('That’s the maximum: 30 stickers.'); const n = D.stickers.length; D.stickers.push({ id:uid(), x:[16, 84, 24, 76][n % 4], y:60 + (n % 5) * 34, size:o.img ? 110 : 54, rot:[-12, 10, 6, -8][n % 4], ...o }); drawStickers(); changed(); }
$('emoji').onclick = e => { if(e.target.closest('button')) addSticker({ emoji:e.target.textContent }); };
$('stkUpload').onclick = () => pick(420, 'png', u => addSticker({ img:u }));
$('stickers').oninput = e => { const s = itemOf(e, D.stickers); if(!s) return; s[e.target.dataset.k] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value + (e.target.dataset.k === 'rot' ? '°' : ''); changed(); };
$('stickers').onclick = e => { const s = itemOf(e, D.stickers); if(s && e.target.dataset.a){ D.stickers.splice(D.stickers.indexOf(s), 1); drawStickers(); changed(); } };
$('stkMine').onclick = () => needLogin(async () => { const box = $('mine'); box.textContent = 'Loading…';
  try{ const { data, error } = await sb.from('planner_posts').select('data').eq('data->>kind', 'sticker').limit(40); if(error) throw error;
    const paths = data.map(r => r.data.slides && r.data.slides[0] && r.data.slides[0].previewPath).filter(Boolean);
    box.textContent = paths.length ? '' : 'No stickers yet. Make one in the Studio with “✂ Make a cutout sticker”.';
    await Promise.all(paths.map(async p => { const r = await sb.storage.from('previews').download(p); if(r.error) return; const u = await shrink(r.data, 420, 'png'); const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Add this sticker'); b.innerHTML = `<img alt="" src="${u}">`; b.onclick = () => addSticker({ img:u }); box.append(b); }));
  }catch(ex){ console.warn(ex); box.textContent = 'Couldn’t load your stickers. Try again.'; } });

// ---------- pictures ----------
let onPick = null;
function pick(max, type, done){ onPick = async f => { try{ done(await shrink(f, max, type)); changed(); }catch(e){ say('That picture couldn’t be opened. Try a JPG or PNG.'); } }; $('file').value = ''; $('file').click(); }
$('file').onchange = e => { const f = e.target.files[0]; if(f && onPick) onPick(f); };
async function shrink(blob, max, type){ const url = URL.createObjectURL(blob); try{ const im = new Image(); im.src = url; await im.decode();
  for(let m = max, q = .85; ; m *= .8, q -= .07){ const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const u = c.toDataURL('image/' + type, q); if(u.length < 900000 || m < 120) return u; } } finally{ URL.revokeObjectURL(url); } }

// ---------- links people type ----------
function fixUrl(u){ u = u.trim(); if(!u) return ''; if(/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u; if(/^[^\s@\/]+@[^\s@]+\.[^\s@]+$/.test(u)) return 'mailto:' + u; return 'https://' + u; }
function fixSocial(k, u){ u = u.trim(); if(!u) return ''; const base = SOCIAL[k][1];
  if(k === 'whatsapp' && /^[+\d\s()-]+$/.test(u)) return base + u.replace(/\D/g, '').replace(/^00/, '');
  if(base && k !== 'email' && !/[\/:]/.test(u) && (u[0] === '@' || !u.includes('.') || !/\.(com|net|org|pt|co|me|tv)$/i.test(u))) return base + encodeURIComponent(u.replace(/^@/, '')); return fixUrl(u); }
const okUrl = u => { try{ const x = new URL(u); return x.protocol === 'mailto:' || x.protocol === 'tel:' || /\.[a-z0-9-]{2,}$/i.test(x.hostname); }catch(e){ return false; } };

// ---------- name ----------
$('addrHost').textContent = location.host + '/me/?u=';
let nameT;
$('uname').oninput = e => { const v = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''); if(v !== e.target.value) e.target.value = v; changed(false); clearTimeout(nameT); nameMsg('3 to 30 letters or numbers. You can use - and _ in the middle.'); if(v.length > 2) nameT = setTimeout(checkName, 450); };
function nameMsg(t, c){ $('nameMsg').textContent = t; $('nameMsg').className = 'hint ' + (c || ''); }
async function checkName(){ const v = $('uname').value; if(!me || !v) return; const { data, error } = await sb.rpc('check_link_name', { p_name:v }); if(error || v !== $('uname').value) return;
  if(data === 'free') nameMsg(v === savedName ? 'This is your link.' : savedName ? 'It’s free. If you change it, your old link stops working.' : 'It’s free!', 'ok'); else nameMsg(data === 'taken' ? 'Someone already has this name. Try another.' : 'This name can’t be used. Try another.', 'bad'); }

// ---------- saving ----------
const say = t => { $('status').textContent = t; };
const pics = () => [[D,'avatar'],[D.style,'bgImg'],...D.links.map(l => [l,'img']),...D.stickers.map(s => [s,'img'])];
$('saveBtn').onclick = () => {
  if(!/^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$/.test($('uname').value)){ nameMsg('Pick a name for your link first: 3 to 30 letters or numbers.', 'bad'); $('uname').focus(); return say('Your link needs a name'); }
  D.links.forEach(l => { if(l.type !== 'title') l.url = fixUrl(l.url || ''); }); D.socials.forEach(s => { s.url = fixSocial(s.k, s.url || ''); }); drawLinks(); drawSocials();
  const bad = [...D.links.filter(l => l.type !== 'title'), ...D.socials].find(l => l.url && !okUrl(l.url));
  if(bad){ document.querySelector(`[data-id="${bad.id}"] [data-k=url]`).focus(); return say('One link address doesn’t look right'); }
  needLogin(save); };
async function save(){ if(!pageLoaded) return say('Couldn’t load your saved page, so nothing was changed. Reload to try again.'); const btn = $('saveBtn'); btn.disabled = true; say('Saving…'); const name = $('uname').value;
  try{ const up = sb.storage.from(BUCKET), done = {};
    for(const [o, k] of pics()){ const u = o[k]; if(!u || !u.startsWith('data:')) continue;
      if(!done[u]){ const blob = await (await fetch(u)).blob(), path = `${me.id}/${uid()}.${blob.type === 'image/png' ? 'png' : 'jpg'}`; const { error } = await up.upload(path, blob, { contentType:blob.type, cacheControl:'31536000' }); if(error) throw error; done[u] = up.getPublicUrl(path).data.publicUrl; }
      o[k] = done[u]; }
    const { error } = await sb.rpc('save_link_page', { p_name:name, p_data:D, p_published:$('published').checked }); if(error) throw error;
    savedName = name; dirty = false; clearTimeout(draftT); localStorage.removeItem(DRAFT); drawAll(); $('copyBtn').hidden = false; checkName();
    const empty = D.links.filter(l => l.type !== 'title' && !l.off && !l.url).length;
    say(!$('published').checked ? 'Saved. Your page is hidden for now.' : empty ? `Saved ✓ ${empty === 1 ? '1 link has' : empty + ' links have'} no address, so visitors won’t see ${empty === 1 ? 'it' : 'them'}.` : 'Saved ✓ Your page is live');
    try{ const { data:files } = await up.list(me.id, { limit:200 }); const used = pics().map(([o, k]) => o[k] || ''); const old = (files || []).filter(f => !used.some(u => u.endsWith('/' + f.name))).map(f => `${me.id}/${f.name}`); if(old.length) await up.remove(old); }catch(e){ console.warn('tidy pictures', e); }
  }catch(ex){ console.error(ex); const m = (ex && ex.message) || ''; dirty = true;
    if(/NAME_TAKEN/.test(m)){ nameMsg('Someone already has this name. Try another.', 'bad'); say('That name is taken'); $('uname').focus(); }
    else if(/NAME_BAD/.test(m)){ nameMsg('This name can’t be used. Try another.', 'bad'); say('Try another name'); $('uname').focus(); }
    else say(/fetch|network/i.test(m) ? 'Not saved: check your internet and try again' : 'Not saved: something went wrong, try again'); }
  btn.disabled = false; }
$('copyBtn').onclick = async () => { try{ await navigator.clipboard.writeText(pageUrl(savedName)); say('Link copied ✓ Paste it in your bio'); }catch(e){ prompt('Copy your link:', pageUrl(savedName)); } };
$('pvToggle').onclick = () => { $('pvToggle').textContent = $('aside').classList.toggle('open') ? 'Edit' : 'Preview'; };

// ---------- visits ----------
async function loadStats(){ const from = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10); const { data, error } = await sb.from('link_stats').select('item,n').gte('day', from); if(error) return;
  const sum = {}; data.forEach(r => { sum[r.item] = (sum[r.item] || 0) + r.n; }); const rows = [['Page visits', sum.view || 0], ...D.links.filter(l => l.type !== 'title').map(l => [l.label || l.url || 'Link', sum[l.id] || 0]), ...D.socials.map(s => [SOCIAL[s.k][0], sum[s.id] || 0])];
  const top = Math.max(1, ...rows.map(r => r[1])); $('stats').innerHTML = rows.map(([n, v]) => `<div class="stat" style="--w:${v / top * 100}%"><span>${esc(n)}</span><b>${v}</b></div>`).join(''); $('statsBox').hidden = false; }

// ---------- login ----------
let signup = false;
function needLogin(then){ if(me) return then(); afterLogin = then; if(!sb) return say('Can’t reach the login service. Check your internet and reload.'); $('loginErr').textContent = ''; $('login').showModal(); }
$('loginSwap').onclick = () => { signup = !signup; $('loginTitle').textContent = signup ? 'Create your free account' : 'Log in to save'; $('loginGo').textContent = signup ? 'Create account' : 'Log in'; $('loginSwap').textContent = signup ? 'Already have an account? Log in' : 'New here? Create an account'; $('pw').autocomplete = signup ? 'new-password' : 'current-password'; };
$('loginClose').onclick = () => { afterLogin = null; $('login').close(); };
$('login').addEventListener('cancel', () => { afterLogin = null; });
$('loginForm').onsubmit = async e => { e.preventDefault(); const c = { email:$('email').value.trim(), password:$('pw').value }; $('loginGo').disabled = true; $('loginErr').textContent = '';
  try{ const { data, error } = signup ? await sb.auth.signUp(c) : await sb.auth.signInWithPassword(c); if(error) throw error;
    if(!data.session){ $('loginErr').textContent = 'Check your email to confirm your account, then log in.'; }
    else { $('pw').value = ''; $('login').close(); const next = afterLogin; afterLogin = null; await signedIn(data.session.user, !!next); if(next) next(); }
  }catch(ex){ const m = ex.message || ''; $('loginErr').textContent = /Invalid login/i.test(m) ? 'Wrong email or password.' : /already/i.test(m) ? 'There’s already an account with this email. Log in instead.' : /fetch|network/i.test(m) ? 'Can’t reach the server. Check your internet.' : m; }
  $('loginGo').disabled = false; };
function drawAcct(){ $('authBtn').hidden = !!me; $('acctBtn').hidden = !me; if(me){ $('acctLetter').textContent = (me.email || '?')[0].toUpperCase(); $('acctEmail').textContent = me.email || ''; $('acctBtn').title = me.email || ''; } }
function acctMenu(open){ $('acctMenu').hidden = !open; $('acctBtn').setAttribute('aria-expanded', open); }
$('authBtn').onclick = () => needLogin(() => {});
$('acctBtn').onclick = () => acctMenu($('acctMenu').hidden);
document.addEventListener('click', e => { if(!$('acct').contains(e.target)) acctMenu(false); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('acctMenu').hidden){ acctMenu(false); $('acctBtn').focus(); } });
$('logoutBtn').onclick = async () => { acctMenu(false); if(dirty && !confirm('Your changes aren’t saved. Log out anyway?')) return; await sb.auth.signOut({ scope:'local' }); dirty = false; localStorage.removeItem(DRAFT); location.reload(); };
// keepEdits: they were designing before logging in, so their work wins over the saved page
async function signedIn(user, keepEdits){ me = user; drawAcct();
  const { data, error } = await sb.from('link_pages').select('username,data,published').maybeSingle();
  if(error){ console.warn(error); say('Couldn’t load your page. Reload to try again.'); return; }
  pageLoaded = true;
  if(data){ savedName = data.username; $('copyBtn').hidden = false;
    if(!keepEdits || !dirty || confirm('You already have a saved page. Replace it with the one you just made?')){ if(!keepEdits || !dirty){ use(data.data); $('uname').value = data.username; $('published').checked = data.published; dirty = false; say(''); } }
    else { afterLogin = null; use(data.data); $('uname').value = data.username; $('published').checked = data.published; dirty = false; say('Your saved page is open'); }
    loadStats(); }
  if($('uname').value) checkName(); }
function use(d){ const b = blank(); D = { ...b, ...d, style:{ ...b.style, ...(d.style || {}) } }; ['links','socials','stickers'].forEach(k => { if(!Array.isArray(D[k])) D[k] = []; }); D.socials = D.socials.filter(s => SOCIAL[s.k]); drawAll(); }

(async () => {
  drawAll();
  let draft = null; try{ draft = JSON.parse(localStorage.getItem(DRAFT)); }catch(e){}
  if(window.supabase){ sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:false } });
    try{ const { data:{ session } } = await sb.auth.getSession(); if(session) await signedIn(session.user, false); }catch(e){ console.warn(e); } }
  drawAcct();
  if(draft && draft.data && (!draft.owner || (me && draft.owner === me.id))){ use(draft.data); if(draft.name) $('uname').value = draft.name; dirty = true; say('Your unsaved changes are back'); if(me) checkName(); }
})();
})();
