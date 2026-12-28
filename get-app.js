/* inspocult — "Get the app"
   Any element with data-getapp becomes an install button:
   - Chrome / Edge / Android: one click opens the browser's own install prompt.
   - iPhone / iPad, Mac Safari, and browsers without a prompt: a short how-to.
   Buttons hide themselves when inspocult is already running as an installed app.
   Also provides window.inspocultSaveSheet(files) — a "your file is ready" sheet
   with a Save button, used on iPhone where saving needs a fresh tap. */
(() => {
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const isMac = /Macintosh/.test(ua) && !isIOS;
  const isFirefox = /Firefox|FxiOS/.test(ua);
  const isEdge = /Edg\//.test(ua);
  const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|OPR|Android/.test(ua);
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  window.inspocultApp = { standalone, isIOS, isAndroid };

  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => { deferred = null; hideButtons(); });

  const css = `
  .ga-btn[hidden]{ display:none !important; }
  .ga-back{ position:fixed; inset:0; z-index:10000; background:rgba(10,9,6,.72); display:flex; align-items:center; justify-content:center; padding:16px; }
  .ga-card{ width:min(420px,100%); max-height:calc(100vh - 32px); overflow:auto; background:#1c1a14; color:#f6f3ec; border:1px solid #3d3826; border-radius:16px;
    box-shadow:0 30px 60px -20px rgba(0,0,0,.8); padding:22px 22px 18px; font-family:Inter, system-ui, sans-serif; }
  .ga-card h3{ margin:0 0 4px; font-family:Fraunces, Georgia, serif; font-weight:500; font-size:22px; }
  .ga-sub{ margin:0 0 16px; font-size:13px; line-height:1.5; color:#b8b19c; }
  .ga-steps{ list-style:none; margin:0 0 14px; padding:0; counter-reset:ga; }
  .ga-steps li{ position:relative; padding:10px 0 10px 40px; font-size:14px; line-height:1.45; border-top:1px solid #2c281d; counter-increment:ga; }
  .ga-steps li:first-child{ border-top:none; }
  .ga-steps li::before{ content:counter(ga); position:absolute; left:0; top:9px; width:26px; height:26px; border-radius:50%; background:#F5E3A3; color:#3a2f0b;
    font:700 13px/26px 'IBM Plex Mono', monospace; text-align:center; }
  .ga-ico{ display:inline-flex; vertical-align:-4px; width:20px; height:20px; margin:0 2px; color:#4ea1ff; }
  .ga-note{ margin:0 0 14px; padding:10px 12px; border-radius:10px; background:#2a2617; color:#e9dfba; font-size:12.5px; line-height:1.5; }
  .ga-row{ display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap; }
  .ga-b{ font:600 11.5px/1 'IBM Plex Mono', monospace; letter-spacing:.04em; text-transform:uppercase; padding:11px 16px; border-radius:8px; cursor:pointer;
    border:1px solid #3d3826; background:transparent; color:#f6f3ec; }
  .ga-b.main{ background:#F5E3A3; border-color:#F5E3A3; color:#3a2f0b; }
  .ga-b.main:hover{ background:#FCF3D3; }
  .ga-prev{ display:block; max-width:100%; max-height:260px; margin:0 auto 14px; border-radius:8px; background:#000; }
  .ga-arrow{ position:fixed; left:50%; bottom:10px; transform:translateX(-50%); z-index:10001; color:#F5E3A3; font:600 12px 'IBM Plex Mono', monospace; text-align:center;
    animation:gaBob 1.2s ease-in-out infinite; pointer-events:none; }
  @keyframes gaBob{ 50%{ transform:translate(-50%, -6px); } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const SHARE_ICO = '<svg class="ga-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  const ADD_ICO = '<svg class="ga-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const INSTALL_ICO = '<svg class="ga-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 7v6M9.5 10.5L12 13l2.5-2.5"/></svg>';

  function modal(html, onClose){
    const back = document.createElement('div'); back.className = 'ga-back';
    back.innerHTML = `<div class="ga-card" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { back.remove(); const a = document.querySelector('.ga-arrow'); if(a) a.remove(); document.removeEventListener('keydown', esc); onClose && onClose(); };
    const esc = e => { if(e.key === 'Escape') close(); };
    back.addEventListener('click', e => { if(e.target === back || e.target.closest('[data-ga-close]')) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(back);
    return { back, close };
  }

  function guideHTML(){
    const done = `<div class="ga-row"><button type="button" class="ga-b main" data-ga-close>Got it</button></div>`;
    if(isIOS){
      const inSafari = isSafari;
      return `<h3>Add inspocult to your iPhone</h3>
        <p class="ga-sub">Free, takes 10 seconds. It opens full-screen from your home screen, like any app.</p>
        <ol class="ga-steps">
          <li>Tap the <b>Share</b> button ${SHARE_ICO} ${/iPad/.test(ua) || navigator.maxTouchPoints > 1 && !/iPhone/.test(ua) ? 'at the top of the screen' : 'at the bottom of Safari'}.</li>
          <li>Scroll down and tap <b>Add to Home Screen</b> ${ADD_ICO}</li>
          <li>Tap <b>Add</b>. Now open inspocult from your home screen.</li>
        </ol>
        ${inSafari ? '' : '<p class="ga-note">Don’t see “Add to Home Screen”? Open this page in <b>Safari</b> and try again.</p>'}
        <p class="ga-note">The first time you open the app, log in once — your planner and stickers come with you.</p>${done}`;
    }
    if(isAndroid){
      return `<h3>Add inspocult to your phone</h3>
        <p class="ga-sub">Free. It opens full-screen from your home screen, like any app.</p>
        <ol class="ga-steps">
          <li>Tap the <b>⋮ menu</b> at the top right of Chrome.</li>
          <li>Tap <b>Install app</b> (or <b>Add to Home screen</b>).</li>
          <li>Tap <b>Install</b>. Open inspocult from your home screen.</li>
        </ol>
        <p class="ga-note">The first time you open the app, log in once — your planner and stickers come with you.</p>${done}`;
    }
    if(isMac && isSafari){
      return `<h3>Add inspocult to your Mac</h3>
        <p class="ga-sub">Free. It gets its own window and a Dock icon, like any app.</p>
        <ol class="ga-steps">
          <li>In the menu bar at the top, click <b>File</b>.</li>
          <li>Click <b>Add to Dock…</b></li>
          <li>Click <b>Add</b>. inspocult is now in your Dock and Launchpad.</li>
        </ol>
        <p class="ga-note">No “Add to Dock”? It needs macOS Sonoma or newer — or open this page in Chrome or Edge to install it there.</p>
        <p class="ga-note">The first time you open the app, log in once — your planner and stickers come with you.</p>${done}`;
    }
    if(isFirefox){
      return `<h3>Get the inspocult app</h3>
        <p class="ga-sub">Firefox can’t install website apps yet.</p>
        <ol class="ga-steps">
          <li>Open this page in <b>Chrome</b> or <b>Edge</b>${isMac ? ' (or Safari)' : ''}.</li>
          <li>Click <b>⬇ Get the app</b> again — it installs in one click.</li>
        </ol>${done}`;
    }
    return `<h3>Install inspocult on this computer</h3>
      <p class="ga-sub">Free. It gets its own window and shows up with your other apps.</p>
      <ol class="ga-steps">
        <li>Click the <b>install</b> icon ${INSTALL_ICO} at the right end of the address bar.</li>
        <li>No icon? Open the <b>${isEdge ? '··· menu → Apps → Install this site as an app' : '⋮ menu → Cast, save and share → Install page as app'}</b>.</li>
        <li>Click <b>Install</b>. Open inspocult from your Dock, taskbar or Start menu.</li>
      </ol>
      <p class="ga-note">Already installed? Look for inspocult with your other apps.</p>${done}`;
  }

  async function onClick(e){
    e.preventDefault();
    if(deferred){
      const ev = deferred; deferred = null;
      try{ ev.prompt(); const r = await ev.userChoice; if(r && r.outcome === 'accepted') hideButtons(); }
      catch(err){ modal(guideHTML()); }
      return;
    }
    modal(guideHTML());
    if(isIOS && !/iPad/.test(ua) && /iPhone|iPod/.test(ua)){
      const a = document.createElement('div'); a.className = 'ga-arrow'; a.innerHTML = 'the Share button is down here<br>↓';
      document.body.appendChild(a);
    }
  }

  function hideButtons(){ document.querySelectorAll('[data-getapp]').forEach(b => b.hidden = true); }
  function setup(){
    document.querySelectorAll('[data-getapp]').forEach(b => {
      b.classList.add('ga-btn');
      if(standalone){ b.hidden = true; return; }
      b.hidden = false;
      b.addEventListener('click', onClick);
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();

  // ---- "your file is ready" sheet: a fresh tap lets iPhone open its Save / Share sheet ----
  window.inspocultSaveSheet = function(files, opts){
    opts = opts || {};
    const n = files.length, f0 = files[0];
    const isImg = f0 && /^image\//.test(f0.type), isVid = f0 && /^video\//.test(f0.type);
    const url = f0 ? URL.createObjectURL(f0) : '';
    const prev = n === 1 && isImg ? `<img class="ga-prev" src="${url}" alt="">` : n === 1 && isVid ? `<video class="ga-prev" src="${url}" muted playsinline autoplay loop></video>` : '';
    const what = n > 1 ? `${n} files` : isVid ? 'your video' : 'your image';
    const m = modal(`<h3>${opts.title || 'Your file is ready ✓'}</h3>
      <p class="ga-sub">Tap <b>Save</b>, then pick <b>${n > 1 || isImg ? 'Save Image' + (n > 1 ? 's' : '') : 'Save Video'}</b> to put ${what} in Photos${isImg || isVid ? '' : ', or Save to Files'}.</p>
      ${prev}
      <div class="ga-row"><button type="button" class="ga-b" data-ga-close>Close</button><button type="button" class="ga-b main" data-ga-save>Save</button></div>`,
      () => setTimeout(() => URL.revokeObjectURL(url), 60000));
    m.back.querySelector('[data-ga-save]').onclick = async () => {
      try{
        if(navigator.canShare && navigator.canShare({ files })) await navigator.share({ files });
        else { const a = document.createElement('a'); a.href = url; a.download = f0.name; document.body.appendChild(a); a.click(); a.remove(); }
        m.close(); opts.onDone && opts.onDone(true);
      }catch(err){ if(!err || err.name !== 'AbortError'){ console.warn(err); } }
    };
  };
})();
