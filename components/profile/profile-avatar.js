/* ============================================================
   AUREX — Profile Photo Module (pure add-on)
   ------------------------------------------------------------
   Menempel pada avatar yang SUDAH ADA tanpa mengubah satu baris
   pun kode lama:
     • Header kanan atas ......... #user-chip .avatar
     • Halaman Account Profile ... .profile-hero .avatar-xl
     • User popover .............. .pop.umenu .u-head .avatar (mirror)
   MutationObserver menjaga foto & tombol edit tetap terpasang
   setiap router me-render ulang halaman.

   Penyimpanan memakai mekanisme yang sudah dipakai website
   (StorageService / localStorage), keyed per-username.
   Modul ini TIDAK menyentuh login, autentikasi, session,
   routing, ataupun data akun.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));

  const MAX_BYTES = 10 * 1024 * 1024;               /* 10 MB */
  const TYPES = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1 };
  const EXT_OK = /\.(jpe?g|png|webp)$/i;

  const CANVAS = 320;                                /* editor canvas (css px) */
  const CENTER = CANVAS / 2;
  const DIAM = 280;                                  /* crop circle diameter */
  const EXPORT_SIZE = 256;

  const PROC_STAGES = [
    { t: 'Uploading Image...', p: 14 },
    { t: 'Optimizing Image...', p: 36 },
    { t: 'Compressing...', p: 58 },
    { t: 'Saving Profile...', p: 80 },
    { t: 'Updating Avatar...', p: 100 }
  ];
  const PROC_WEIGHT = [0.2, 0.2, 0.22, 0.19, 0.19];

  const SVG = {
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h2.4l1.7-2.4A1.5 1.5 0 019.3 5h5.4a1.5 1.5 0 011.2.6L17.6 8H20a1.5 1.5 0 011.5 1.5V18a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 18V9.5A1.5 1.5 0 014 8z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    cameraHead: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h2.4l1.7-2.4A1.5 1.5 0 019.3 5h5.4a1.5 1.5 0 011.2.6L17.6 8H20a1.5 1.5 0 011.5 1.5V18a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 18V9.5A1.5 1.5 0 014 8z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    x: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    zoomIn: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6M11 8v6"/></svg>',
    zoomOut: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/></svg>',
    rotate: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.94-6.18"/><path d="M20 3v5h-5"/></svg>',
    reset: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 102.94-6.18"/><path d="M4 21v-5h5"/></svg>',
    save: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

  let photo = null;          /* dataURL tersimpan (cache memori) */
  let processing = false;
  let editor = null;         /* state editor aktif */
  let inputEl = null;

  /* ------------------------------ identity ------------------------------ */
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  function storageKey() { return 'profile.photo.' + username(); }

  /* ------------------------------ paint avatars ------------------------------ */
  function paint(el) {
    if (!el || el.nodeType !== 1) return;
    if (photo) {
      el.style.backgroundImage = 'url("' + photo + '")';
      el.classList.add('pav-photo-on');
    } else {
      el.style.backgroundImage = '';
      el.classList.remove('pav-photo-on');
    }
  }
  function paintAll() {
    qa('#user-chip .avatar, .profile-hero .avatar-xl, .pop.umenu .u-head .avatar').forEach(paint);
  }

  /* pasang tombol edit (idempotent) */
  function mount(el, big) {
    if (!el || el.nodeType !== 1) return;
    paint(el);
    if (el.dataset.pav) return;
    el.dataset.pav = '1';
    el.classList.add('pav-host');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pav-edit' + (big ? ' big' : '');
    btn.title = 'Change profile photo';
    btn.setAttribute('aria-label', 'Change profile photo');
    btn.innerHTML = SVG.camera;
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openPicker();
    });
    el.appendChild(btn);
  }

  function scan() {
    qa('#user-chip .avatar').forEach((el) => mount(el, false));
    qa('.profile-hero .avatar-xl').forEach((el) => mount(el, true));
    qa('.pop.umenu .u-head .avatar').forEach(paint);
  }

  let scanTimer = null;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => { scanTimer = null; scan(); }, 60);
  }

  /* ------------------------------ file picker ------------------------------ */
  function openPicker() {
    if (processing) return;
    if (!inputEl) {
      inputEl = document.createElement('input');
      inputEl.type = 'file';
      inputEl.accept = '.jpg,.jpeg,.png,.webp';
      inputEl.style.display = 'none';
      document.body.appendChild(inputEl);
      inputEl.addEventListener('change', () => {
        const f = inputEl.files && inputEl.files[0];
        inputEl.value = '';
        if (f) acceptFile(f);
      });
    }
    inputEl.click();
  }

  function acceptFile(file) {
    if (processing) return;
    const typeOk = file && (TYPES[file.type] || EXT_OK.test(file.name || ''));
    if (!typeOk) {
      global.Toast.error('Format gambar tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.', 'Invalid Format');
      return;
    }
    if (file.size > MAX_BYTES) {
      global.Toast.error('Ukuran foto maksimal 10 MB. Pilih file yang lebih kecil.', 'File Too Large');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => global.Toast.error('File gambar tidak dapat dibaca.', 'Read Error');
    reader.onload = () => {
      const img = new Image();
      img.onload = () => openEditor(String(reader.result), img, file);
      img.onerror = () => global.Toast.error('File bukan gambar yang valid.', 'Read Error');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  /* ------------------------------ overlay core ------------------------------ */
  function mkOverlay(extra) {
    const root = document.createElement('div');
    root.className = 'rw-ovx pav-overlay ' + (extra || '');
    root.innerHTML = '<div class="pav-scrim"></div><div class="pav-oc"></div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    return {
      root,
      oc: root.querySelector('.pav-oc'),
      close() {
        root.classList.remove('on');
        setTimeout(() => root.remove(), 300);
      }
    };
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || processing) return;
    const ovs = document.querySelectorAll('.pav-overlay');
    const last = ovs[ovs.length - 1];
    if (last) {
      last.classList.remove('on');
      setTimeout(() => last.remove(), 260);
      editor = null;
    }
  });

  /* ------------------------------ crop math ------------------------------ */
  function dims(S) {
    const swap = S.rot % 180 !== 0;
    return { w: swap ? S.ih : S.iw, h: swap ? S.iw : S.ih };
  }
  function coverScale(S) {
    const d = dims(S);
    return Math.max(DIAM / d.w, DIAM / d.h);
  }
  function clampOffsets(S) {
    const d = dims(S);
    const mx = Math.max(0, (d.w * S.scale - DIAM) / 2);
    const my = Math.max(0, (d.h * S.scale - DIAM) / 2);
    S.x = Math.min(mx, Math.max(-mx, S.x));
    S.y = Math.min(my, Math.max(-my, S.y));
  }

  function draw(S) {
    const ctx = S.ctx;
    if (!ctx || !ctx.clearRect) return;
    try {
      ctx.clearRect(0, 0, CANVAS, CANVAS);
      ctx.save();
      ctx.beginPath();
      ctx.arc(CENTER, CENTER, DIAM / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(CENTER + S.x, CENTER + S.y);
      ctx.rotate(S.rot * Math.PI / 180);
      ctx.scale(S.scale, S.scale);
      ctx.drawImage(S.img, -S.iw / 2, -S.ih / 2);
      ctx.restore();
      /* dim di luar lingkaran crop */
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, CANVAS, CANVAS);
      ctx.arc(CENTER, CENTER, DIAM / 2 + 0.5, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(5,8,16,.64)';
      try { ctx.fill('evenodd'); } catch (e) { ctx.fill(); }
      ctx.restore();
      /* ring crop */
      ctx.save();
      ctx.beginPath();
      ctx.arc(CENTER, CENTER, DIAM / 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56,189,248,.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(CENTER, CENTER, DIAM / 2 + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(148,163,184,.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    } catch (e) { /* headless / older canvas */ }
  }

  function syncSlider(S) {
    if (!S.range) return;
    const v = (S.scale - S.min) / Math.max(0.000001, S.max - S.min);
    S.range.value = String(Math.round(v * 1000));
    S.range.style.setProperty('--fill', (v * 100).toFixed(1) + '%');
  }

  function setZoom(S, next) {
    S.scale = Math.min(S.max, Math.max(S.min, next));
    clampOffsets(S);
    syncSlider(S);
    draw(S);
  }

  function exportPhoto(S) {
    try {
      const out = document.createElement('canvas');
      out.width = EXPORT_SIZE;
      out.height = EXPORT_SIZE;
      const ctx = out.getContext('2d');
      const k = EXPORT_SIZE / CANVAS;
      ctx.save();
      ctx.beginPath();
      ctx.arc(EXPORT_SIZE / 2, EXPORT_SIZE / 2, EXPORT_SIZE / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(EXPORT_SIZE / 2 + S.x * k, EXPORT_SIZE / 2 + S.y * k);
      ctx.rotate(S.rot * Math.PI / 180);
      ctx.scale(S.scale * k, S.scale * k);
      ctx.drawImage(S.img, -S.iw / 2, -S.ih / 2);
      ctx.restore();
      return out.toDataURL('image/jpeg', 0.88);
    } catch (e) {
      return null;
    }
  }

  /* ------------------------------ editor modal ------------------------------ */
  function openEditor(url, img, file) {
    const ov = mkOverlay('pav-ov-editor');
    const S = {
      img, iw: img.naturalWidth || img.width || 1, ih: img.naturalHeight || img.height || 1,
      rot: 0, x: 0, y: 0, scale: 1, min: 1, max: 4, ctx: null, range: null, canvas: null,
      fileName: (file && file.name) || 'photo', overlay: ov
    };
    S.min = coverScale(S);
    S.max = S.min * 4;
    S.scale = S.min;
    editor = S;

    ov.oc.innerHTML =
      '<div class="pav-modal">' +
      '<div class="pav-head"><h3>' + SVG.cameraHead + ' Edit Profile Photo</h3>' +
      '<button class="pav-x" id="pav-close" aria-label="Close">' + SVG.x + '</button></div>' +
      '<div class="pav-sub">' + (S.fileName.length > 34 ? S.fileName.slice(0, 31) + '…' : S.fileName) +
      ' · geser untuk memposisikan, scroll atau slider untuk zoom · crop lingkaran diterapkan otomatis.</div>' +
      '<div class="pav-stage"><canvas class="pav-canvas" id="pav-canvas" width="' + CANVAS + '" height="' + CANVAS + '" tabindex="0"></canvas>' +
      '<div class="pav-draghint" id="pav-hint">Drag to reposition</div></div>' +
      '<div class="pav-zoomrow">' +
      '<button class="pav-tbtn ripple" id="pav-zout" aria-label="Zoom out">' + SVG.zoomOut + '</button>' +
      '<input type="range" class="pav-range" id="pav-range" min="0" max="1000" value="0" aria-label="Zoom level">' +
      '<button class="pav-tbtn ripple" id="pav-zin" aria-label="Zoom in">' + SVG.zoomIn + '</button>' +
      '</div>' +
      '<div class="pav-toolrow">' +
      '<button class="btn btn-ghost ripple" id="pav-rotate">' + SVG.rotate + ' Rotate 90°</button>' +
      '<button class="btn btn-ghost ripple" id="pav-reset">' + SVG.reset + ' Reset</button>' +
      '</div>' +
      '<div class="pav-foot">' +
      '<button class="btn btn-ghost ripple" id="pav-cancel">Cancel</button>' +
      '<button class="btn btn-primary ripple" id="pav-save">' + SVG.save + ' Save Photo</button>' +
      '</div></div>';

    const canvas = q('#pav-canvas', ov.root);
    S.canvas = canvas;
    S.range = q('#pav-range', ov.root);
    S.ctx = canvas.getContext('2d');
    clampOffsets(S);
    syncSlider(S);
    draw(S);
    setTimeout(() => canvas.focus(), 250);

    /* --- drag to pan --- */
    let drag = null;
    const factor = () => {
      const r = canvas.getBoundingClientRect();
      return r && r.width ? CANVAS / r.width : 1;
    };
    canvas.addEventListener('pointerdown', (e) => {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      drag = { px: e.clientX || 0, py: e.clientY || 0, x: S.x, y: S.y };
      q('#pav-hint', ov.root).classList.add('hide');
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const k = factor();
      S.x = drag.x + ((e.clientX || 0) - drag.px) * k;
      S.y = drag.y + ((e.clientY || 0) - drag.py) * k;
      clampOffsets(S);
      draw(S);
    });
    ['pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, () => { drag = null; }));

    /* --- wheel zoom --- */
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      setZoom(S, S.scale * Math.exp(-(e.deltaY || 0) * 0.0016));
      q('#pav-hint', ov.root).classList.add('hide');
    }, { passive: false });

    /* --- keyboard nudge --- */
    canvas.addEventListener('keydown', (e) => {
      const step = 6;
      let used = true;
      if (e.key === 'ArrowUp') S.y -= step;
      else if (e.key === 'ArrowDown') S.y += step;
      else if (e.key === 'ArrowLeft') S.x -= step;
      else if (e.key === 'ArrowRight') S.x += step;
      else if (e.key === '+' || e.key === '=') setZoom(S, S.scale * 1.08);
      else if (e.key === '-') setZoom(S, S.scale / 1.08);
      else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); clampOffsets(S); draw(S); }
    });

    /* --- tools --- */
    S.range.addEventListener('input', () => {
      const v = (+S.range.value || 0) / 1000;
      setZoom(S, S.min + (S.max - S.min) * v);
    });
    q('#pav-zin', ov.root).addEventListener('click', () => setZoom(S, S.scale * 1.28));
    q('#pav-zout', ov.root).addEventListener('click', () => setZoom(S, S.scale / 1.28));
    q('#pav-rotate', ov.root).addEventListener('click', () => {
      const prevMin = S.min;
      S.rot = (S.rot + 90) % 360;
      S.min = coverScale(S);
      S.max = S.min * 4;
      setZoom(S, S.min * (S.scale / prevMin));
    });
    q('#pav-reset', ov.root).addEventListener('click', () => {
      S.rot = 0;
      S.min = coverScale(S);
      S.max = S.min * 4;
      S.x = 0; S.y = 0;
      setZoom(S, S.min);
      global.Toast.info('Posisi & zoom dikembalikan ke awal.', 'Editor');
    });

    /* --- footer --- */
    const dismiss = () => { if (!processing) { editor = null; ov.close(); } };
    q('#pav-close', ov.root).addEventListener('click', dismiss);
    q('#pav-cancel', ov.root).addEventListener('click', dismiss);
    ov.root.querySelector('.pav-scrim').addEventListener('click', dismiss);
    q('#pav-save', ov.root).addEventListener('click', () => saveFlow(S, ov));
  }

  /* ------------------------------ processing ------------------------------ */
  function procOverlay() {
    const ov = mkOverlay('pav-ov-proc');
    ov.oc.innerHTML =
      '<div class="pav-proc" role="status">' +
      '<div class="pav-proc-ring"></div>' +
      '<div class="pav-proc-title">Saving Your Photo</div>' +
      '<div class="pav-proc-stage" id="pav-stage"></div>' +
      '<div class="pav-bar"><i id="pav-bar-i"></i></div>' +
      '<div class="pav-pct" id="pav-pct">0<small>%</small></div>' +
      '</div>';
    const stageEl = q('#pav-stage', ov.root), barEl = q('#pav-bar-i', ov.root), pctEl = q('#pav-pct', ov.root);
    return {
      stage(s) {
        stageEl.classList.remove('pop');
        void stageEl.offsetWidth;
        stageEl.textContent = s.t;
        stageEl.classList.add('pop');
        barEl.style.width = s.p + '%';
        pctEl.innerHTML = s.p + '<small>%</small>';
      },
      close: ov.close
    };
  }

  function saveFlow(S, editorOv) {
    if (processing) return;
    const dataUrl = exportPhoto(S);
    if (!dataUrl || dataUrl.length < 32) {
      global.Toast.error('Gagal memproses gambar. Coba foto lain.', 'Processing Error');
      return;
    }
    processing = true;
    const saveBtn = q('#pav-save', editorOv.root);
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.classList.add('btn-loading');
      saveBtn.innerHTML = '<span class="spinner"></span> Processing...';
    }

    editor = null;
    editorOv.close();
    const proc = procOverlay();

    const total = 2300 + Math.random() * 500; /* ≈ 2.3 – 2.8 detik (sesuai 2–3 s) */
    let acc = 220;
    PROC_STAGES.forEach((s, i) => {
      setTimeout(() => proc.stage(s), acc);
      acc += total * PROC_WEIGHT[i];
    });
    setTimeout(() => {
      let persisted = false;
      try {
        global.StorageService.set(storageKey(), dataUrl);
        persisted = true;
      } catch (e) { persisted = false; }
      proc.close();
      processing = false;
      if (!persisted) {
        global.Toast.error('Penyimpanan lokal penuh. Coba foto dengan resolusi lebih kecil.', 'Storage Full');
        return;
      }
      photo = dataUrl;
      paintAll();
      /* kilau singkat pada avatar yang baru diganti */
      qa('#user-chip .avatar, .profile-hero .avatar-xl').forEach((el) => {
        el.classList.remove('pav-flash');
        void el.offsetWidth;
        el.classList.add('pav-flash');
      });
      global.Toast.success('Profile photo updated successfully.', 'Profile');
      try {
        document.dispatchEvent(new CustomEvent('aurex:avatar-updated', { detail: { user: username() } }));
      } catch (e) { /* noop */ }
    }, acc + 160);
  }

  /* ------------------------------ boot ------------------------------ */
  function init() {
    /* hanya aktif di area dashboard (butuh session aktif) */
    if (!global.SessionService || !global.StorageService || !global.Toast) return;
    if (!username()) return;

    try { photo = global.StorageService.get(storageKey(), null); } catch (e) { photo = null; }
    scan();

    const mo = new MutationObserver(scheduleScan);
    mo.observe(document.body, { childList: true, subtree: true });

    /* accent switch dsb. tidak memengaruhi foto, tapi amankan paint ulang */
    document.addEventListener('aurex:repaint-avatar', paintAll);
  }

  global.ProfileAvatar = {
    refresh: scan,
    acceptFile,
    openPicker,
    hasPhoto() { return !!photo; },
    debug() {
      return {
        photo: !!photo,
        mounted: document.querySelectorAll('.avatar[data-pav]').length,
        processing,
        editor: editor ? {
          scale: +editor.scale.toFixed(4),
          min: +editor.min.toFixed(4),
          rot: editor.rot, x: +editor.x.toFixed(1), y: +editor.y.toFixed(1)
        } : null
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
