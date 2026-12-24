/* Kopman Builders — site behaviour */
(function () {
  'use strict';

  /* Header shadow on scroll */
  var header = document.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile drawer */
  var toggle = document.querySelector('.menu-toggle');
  var drawer = document.getElementById('mobile-menu');
  function setMenu(open) {
    if (!toggle || !drawer) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('menu-open', open);
  }
  if (toggle && drawer) {
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) setMenu(false); });
  }

  /* Gallery filter (category + neighbourhood) */
  var gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    var items = Array.prototype.slice.call(gallery.querySelectorAll('.project-card'));
    var catBtns = Array.prototype.slice.call(document.querySelectorAll('[data-filter-cat]'));
    var hoodSel = document.querySelector('[data-filter-hood]');
    var empty = document.querySelector('.gallery-empty');
    var state = { cat: 'all', hood: 'all' };
    var apply = function () {
      var shown = 0;
      items.forEach(function (it) {
        var okCat = state.cat === 'all' || (it.dataset.cat || '').split(/\s+/).includes(state.cat); /* data-cat may list several categories */
        var okHood = state.hood === 'all' || it.dataset.hood === state.hood;
        it.hidden = !(okCat && okHood);
        if (!it.hidden) shown++;
      });
      if (empty) empty.classList.toggle('show', shown === 0);
      var countEl = document.querySelector('[data-gallery-count]');
      if (countEl) countEl.textContent = 'Showing ' + shown + (shown === 1 ? ' project' : ' projects');
      catBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.filterCat === state.cat ? 'true' : 'false'); });
    };
    catBtns.forEach(function (b) { b.addEventListener('click', function () { state.cat = b.dataset.filterCat; apply(); }); });
    if (hoodSel) hoodSel.addEventListener('change', function () { state.hood = hoodSel.value; apply(); });
    apply();
  }

  /* Lightbox: each project opens on its own. Multi-photo projects browse only that project's photos. */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var lbTitle = lb.querySelector('.lb-title');
    var lbHood = lb.querySelector('.lb-hood');
    var lbCount = lb.querySelector('.lb-count');
    var lbThumbs = lb.querySelector('.lb-thumbs');
    var btnPrev = lb.querySelector('.lb-prev');
    var btnNext = lb.querySelector('.lb-next');
    var photos = [];
    var meta = { hood: '', name: '' };
    var idx = 0;
    var lastFocus = null;
    var cache = {};

    var photosOf = function (card) {
      var list = null;
      if (card.dataset.photos) {
        try { list = JSON.parse(card.dataset.photos); } catch (e) { list = null; }
      }
      if (!Array.isArray(list) || !list.length) {
        var im = card.querySelector('img');
        list = [{ src: card.dataset.full || (im ? im.getAttribute('src') : ''), caption: card.dataset.title || '', alt: im ? im.alt : '' }];
      }
      return list;
    };
    var preload = function (src) {
      if (!src || cache[src]) return;
      var im = new Image(); im.src = src; cache[src] = im;
    };
    var buildThumbs = function () {
      if (!lbThumbs) return;
      lbThumbs.innerHTML = '';
      if (photos.length < 2) { lbThumbs.hidden = true; return; }
      lbThumbs.hidden = false;
      photos.forEach(function (p, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'lb-thumb';
        b.setAttribute('aria-label', 'Show photo ' + (i + 1) + ' of ' + photos.length);
        var im = document.createElement('img');
        im.src = p.thumb || p.src; im.alt = ''; im.loading = 'lazy';
        b.appendChild(im);
        b.addEventListener('click', function () { go(i); });
        lbThumbs.appendChild(b);
      });
    };
    var render = function () {
      var p = photos[idx];
      if (!p) return;
      var multi = photos.length > 1;
      lbImg.src = p.src;
      lbImg.alt = p.alt || p.caption || '';
      lbTitle.textContent = p.caption || meta.name || '';
      lbHood.textContent = meta.hood + (multi ? ' \u00b7 Photo ' + (idx + 1) + ' of ' + photos.length : '');
      lbCount.textContent = multi ? (idx + 1) + ' / ' + photos.length : '';
      lbCount.hidden = !multi;
      btnPrev.hidden = btnNext.hidden = !multi;
      lb.classList.toggle('multi', multi);
      if (lbThumbs) {
        Array.prototype.forEach.call(lbThumbs.children, function (b, i) {
          b.classList.toggle('active', i === idx);
          if (i === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        });
      }
      if (multi) {
        preload(photos[(idx + 1) % photos.length].src);
        preload(photos[(idx - 1 + photos.length) % photos.length].src);
      }
    };
    var go = function (i) {
      if (photos.length < 2) return;
      idx = (i + photos.length) % photos.length;
      render();
    };
    var step = function (d) { go(idx + d); };
    var open = function (card) {
      photos = photosOf(card);
      idx = 0;
      var nameEl = card.querySelector('.project-meta .title');
      meta = { hood: card.dataset.hoodLabel || '', name: nameEl ? nameEl.textContent : '' };
      lastFocus = card;
      buildThumbs();
      render();
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      lb.querySelector('.lb-close').focus();
    };
    var close = function () {
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };
    // Tell screen readers how many photos a multi-photo project holds
    Array.prototype.forEach.call(document.querySelectorAll('.project-card[data-photos]'), function (card) {
      var n = photosOf(card).length;
      var nameEl = card.querySelector('.project-meta .title');
      if (n > 1 && nameEl) card.setAttribute('aria-label', nameEl.textContent + ', view ' + n + ' photos');
    });
    document.addEventListener('click', function (e) {
      var card = e.target.closest('.project-card');
      if (card && card.closest('[data-lightbox-group]')) { e.preventDefault(); open(card); }
    });
    lb.querySelector('.lb-close').addEventListener('click', close);
    btnPrev.addEventListener('click', function () { step(-1); });
    btnNext.addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.tagName === 'FIGURE') close();
    });
    document.addEventListener('keydown', function (e) {
      if (lb.classList.contains('open')) {
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'Tab') {
          var f = Array.prototype.slice.call(lb.querySelectorAll('button:not([hidden])')).filter(function (b) { return !b.closest('[hidden]'); });
          if (!f.length) return;
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          else if (f.indexOf(document.activeElement) === -1) { e.preventDefault(); first.focus(); }
        }
      } else if (e.key === 'Escape') {
        setMenu(false);
      }
    });
    /* touch swipe (horizontal only) */
    var sx = null, sy = null;
    lb.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { sx = null; return; }
      sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
      sx = sy = null;
    }, { passive: true });
  }

  /* Consultation form */
  var form = document.getElementById('consult-form');
  if (form) {
    var status = form.querySelector('.form-status');

    var validators = {
      name: function (v) { return v.trim().length >= 2 || 'Please enter your name.'; },
      phone: function (v) { return v.replace(/\D/g, '').length >= 10 || 'Please enter a valid phone number, including area code.'; },
      email: function (v) { return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address.'; },
      neighbourhood: function (v) { return v.trim().length >= 2 || 'Please tell us your neighbourhood or area.'; },
      project_type: function (v) { return !!v || 'Please choose a project type.'; },
      details: function (v) { return v.trim().length >= 10 || 'Please tell us a little about your project.'; }
    };
    var setFieldState = function (input, result) {
      var field = input.closest('.field');
      if (!field) return;
      var ok = result === true;
      field.classList.toggle('invalid', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      var err = field.querySelector('.error');
      if (err && !ok) err.textContent = result;
    };
    var validateField = function (input) {
      var fn = validators[input.name];
      if (!fn) return true;
      var res = fn(input.value);
      setFieldState(input, res);
      return res === true;
    };
    Object.keys(validators).forEach(function (n) {
      var input = form.elements[n];
      if (!input) return;
      input.addEventListener('blur', function () { validateField(input); });
      input.addEventListener('input', function () { if (input.closest('.field').classList.contains('invalid')) validateField(input); });
      input.addEventListener('change', function () { if (input.closest('.field').classList.contains('invalid')) validateField(input); });
    });

  /* Photo attachments */
  var photoInput = document.getElementById('photos');
  var getPhotos = function () { return []; };
  var photosReady = function () { return Promise.resolve(); };
  var totalPhotoBytes = function () { return 0; };
  var setPhotoMsg = function () {};
  var MAX_TOTAL_BYTES = Math.round(9.5 * 1024 * 1024);
  if (form && photoInput) {
    var MAX_PHOTOS = 6;
    var COMPRESS_OVER = Math.round(1.5 * 1024 * 1024);
    var MAX_SIDE = 1600;
    var JPEG_QUALITY = 0.82;
    var drop = document.getElementById('photo-drop');
    var list = document.getElementById('photo-previews');
    var msg = document.getElementById('photo-msg');
    var countEl = document.getElementById('photo-count');
    var chosen = [];
    var jobs = [];
    var canSync = typeof DataTransfer === 'function';
    getPhotos = function () { return chosen.slice(); };
    totalPhotoBytes = function () { return chosen.reduce(function (t, f) { return t + f.size; }, 0); };

    var fmtSize = function (b) {
      if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + ' MB';
      return Math.max(1, Math.round(b / 1024)) + ' KB';
    };
    var ext = function (name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; };
    var isImage = function (f) {
      if (f.type && f.type.indexOf('image/') === 0) return true;
      return ['jpg','jpeg','png','heic','heif','webp','gif'].indexOf(ext(f.name)) !== -1;
    };
    var isHeic = function (f) { return /^(heic|heif)$/.test(ext(f.name)) || !!(f.type && /hei[cf]/.test(f.type)); };
    var compressible = function (f) {
      if (isHeic(f)) return false;
      var t = (f.type || '').toLowerCase();
      if (/^image\/(jpeg|jpg|png|webp)$/.test(t)) return true;
      return !t && ['jpg','jpeg','png','webp'].indexOf(ext(f.name)) !== -1;
    };
    var same = function (a, b) {
      if (a === b) return true;
      if (a._kbOrig && a._kbOrig === b._kbOrig) return true;
      var an = a._kbOrigName || a.name, bn = b._kbOrigName || b.name;
      var as = a._kbOrigSize || a.size, bs = b._kbOrigSize || b.size;
      return an === bn && as === bs && a.lastModified === b.lastModified;
    };
    var setMsg = function (text, kind) {
      msg.textContent = text || '';
      msg.classList.toggle('show', !!text);
      msg.classList.toggle('is-info', kind === 'info');
    };
    setPhotoMsg = setMsg;
    var syncInput = function () {
      if (!canSync) return;
      try {
        var dt = new DataTransfer();
        chosen.forEach(function (f) { dt.items.add(f); });
        photoInput.files = dt.files;
      } catch (e) { canSync = false; }
    };
    var overLimitText = function () {
      return 'Your photos total ' + fmtSize(totalPhotoBytes()) + ', which is over the 10 MB total limit. Please remove a photo or two, or text them to (613) 581-5914 or email them to info@kopmanbuilders.ca.';
    };
    var checkTotal = function () {
      if (totalPhotoBytes() > MAX_TOTAL_BYTES) { setMsg(overLimitText()); return false; }
      return true;
    };

    /* Client-side resize/compress for large JPEG/PNG/WebP photos */
    var compress = function (f) {
      return new Promise(function (resolve) {
        if (!compressible(f) || f.size <= COMPRESS_OVER || typeof HTMLCanvasElement === 'undefined') return resolve(f);
        var done = false;
        var finish = function (out) { if (!done) { done = true; resolve(out || f); } };
        var draw = function (source, w, h, release) {
          try {
            var scale = Math.min(1, MAX_SIDE / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
            var canvas = document.createElement('canvas');
            canvas.width = cw; canvas.height = ch;
            var ctx = canvas.getContext('2d');
            if (!ctx || !canvas.toBlob) { if (release) release(); return finish(f); }
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, cw, ch);
            ctx.drawImage(source, 0, 0, cw, ch);
            if (release) release();
            canvas.toBlob(function (blob) {
              if (!blob || blob.size >= f.size) return finish(f);
              try {
                var base = (f.name || 'photo').replace(/\.[^.]+$/, '');
                var out = new File([blob], base + '.jpg', { type: 'image/jpeg', lastModified: f.lastModified });
                out._kbOrigName = f._kbOrigName || f.name;
                out._kbOrigSize = f._kbOrigSize || f.size;
                out._kbOrig = f;
                finish(out);
              } catch (e) { finish(f); }
            }, 'image/jpeg', JPEG_QUALITY);
          } catch (e) { if (release) release(); finish(f); }
        };
        if (window.createImageBitmap) {
          createImageBitmap(f, { imageOrientation: 'from-image' }).then(function (bmp) {
            draw(bmp, bmp.width, bmp.height, function () { if (bmp.close) bmp.close(); });
          }).catch(function () { viaImg(); });
        } else { viaImg(); }
        function viaImg() {
          if (!window.URL || !URL.createObjectURL) return finish(f);
          var url = URL.createObjectURL(f);
          var img = new Image();
          img.onload = function () { draw(img, img.naturalWidth, img.naturalHeight, function () { URL.revokeObjectURL(url); }); };
          img.onerror = function () { URL.revokeObjectURL(url); finish(f); };
          img.src = url;
        }
      });
    };
    photosReady = function () { return Promise.all(jobs.slice()).then(function () {}); };

    var render = function () {
      list.innerHTML = '';
      chosen.forEach(function (f, i) {
        var li = document.createElement('li');
        li.className = 'photo-item';
        var thumb = document.createElement('div');
        thumb.className = 'photo-thumb';
        var e = ext(f.name);
        var previewable = !isHeic(f);
        if (previewable && window.URL && URL.createObjectURL) {
          var img = document.createElement('img');
          img.alt = '';
          var url = URL.createObjectURL(f);
          img.onload = function () { URL.revokeObjectURL(url); };
          img.onerror = function () {
            URL.revokeObjectURL(url);
            if (img.parentNode === thumb) thumb.removeChild(img);
            var ph = document.createElement('span'); ph.className = 'photo-ext'; ph.textContent = (e || 'image').toUpperCase();
            thumb.appendChild(ph);
          };
          img.src = url;
          thumb.appendChild(img);
        } else {
          var ph2 = document.createElement('span'); ph2.className = 'photo-ext'; ph2.textContent = (e || 'image').toUpperCase();
          thumb.appendChild(ph2);
        }
        var rm = document.createElement('button');
        rm.type = 'button'; rm.className = 'photo-remove'; rm.innerHTML = '&times;';
        rm.setAttribute('aria-label', 'Remove ' + f.name);
        rm.addEventListener('click', function () {
          var at = chosen.indexOf(f);
          if (at !== -1) chosen.splice(at, 1);
          syncInput(); render(); setMsg(''); checkTotal();
          photoInput.focus({ preventScroll: true });
        });
        thumb.appendChild(rm);
        var info = document.createElement('div');
        info.className = 'photo-info';
        var nm = document.createElement('span'); nm.className = 'photo-name'; nm.textContent = f.name; nm.title = f.name;
        var sz = document.createElement('span'); sz.className = 'photo-size'; sz.textContent = fmtSize(f.size);
        info.appendChild(nm); info.appendChild(sz);
        li.appendChild(thumb); li.appendChild(info);
        list.appendChild(li);
      });
      var n = chosen.length;
      countEl.textContent = n ? n + ' of ' + MAX_PHOTOS + ' photos attached \u00b7 ' + fmtSize(totalPhotoBytes()) + ' of 10 MB total' + (n >= MAX_PHOTOS ? ' (maximum reached)' : '') : '';
      drop.classList.toggle('is-full', n >= MAX_PHOTOS);
    };
    var addFiles = function (files) {
      var problems = [];
      var notImg = [], over = 0;
      var added = [];
      Array.prototype.forEach.call(files, function (f) {
        if (!isImage(f)) { notImg.push(f.name); return; }
        if (chosen.some(function (c) { return same(c, f); }) || added.indexOf(f) !== -1) { return; }
        if (chosen.length >= MAX_PHOTOS) { over++; return; }
        chosen.push(f);
        added.push(f);
      });
      if (notImg.length) problems.push((notImg.length > 1 ? 'These files are not photos: ' : 'This file is not a photo: ') + notImg.join(', ') + '.');
      if (over) problems.push('You can attach up to ' + MAX_PHOTOS + ' photos, so ' + over + ' photo' + (over > 1 ? 's were' : ' was') + ' not added.');
      setMsg(problems.join(' '));
      syncInput();
      render();
      if (!added.length) { checkTotal(); return; }

      var pending = added.filter(function (f) { return compressible(f) && f.size > COMPRESS_OVER; }).length;
      if (pending) setMsg('Optimizing photo' + (pending > 1 ? 's' : '') + '\u2026', 'info');
      var job = Promise.all(added.map(function (f) {
        return compress(f).then(function (out) {
          var at = chosen.indexOf(f);
          if (out !== f && at !== -1) chosen[at] = out; /* still attached? replace in place */
        });
      })).then(function () {
        jobs = jobs.filter(function (j) { return j !== job; });
        syncInput();
        render();
        if (pending && !problems.length) setMsg('');
        if (!checkTotal() && problems.length) setMsg(problems.join(' ') + ' ' + overLimitText());
      });
      jobs.push(job);
    };

    photoInput.addEventListener('change', function () {
      /* Copy first: syncing replaces input.files */
      var picked = Array.prototype.slice.call(photoInput.files || []);
      if (picked.length) addFiles(picked);
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); drop.classList.add('is-drag'); });
    });
    ['dragleave', 'dragend'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-drag'); });
    });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); e.stopPropagation();
      drop.classList.remove('is-drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });
    /* Stop dropped files outside the zone from navigating away */
    ['dragover', 'drop'].forEach(function (ev) {
      window.addEventListener(ev, function (e) {
        if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) e.preventDefault();
      });
    });
  }

    /* Forminit: AJAX multipart POST (no interstitial page, no captcha), then redirect to thanks.html */
    var FORMINIT_ENDPOINT = 'https://forminit.com/f/yvocbx48s9k';
    var btn = form.querySelector('button[type="submit"]');
    var btnLabel = btn ? btn.textContent : '';
    var resetButton = function () {
      if (btn) { btn.disabled = false; btn.textContent = btnLabel; }
      form.removeAttribute('aria-busy');
    };
    window.addEventListener('pageshow', function (e) { if (e.persisted) resetButton(); });

    var val = function (n) { var el = form.elements[n]; return el && typeof el.value === 'string' ? el.value.trim() : ''; };

    /* Normalize North American numbers to E.164 (+1XXXXXXXXXX). Anything else is kept as typed in fi-text-phone. */
    var normalizePhone = function (raw) {
      var d = (raw || '').replace(/\D/g, '');
      if (d.length === 10) return '+1' + d;
      if (d.length === 11 && d.charAt(0) === '1') return '+' + d;
      if (/^\+1[\s().-]*\d/.test(raw || '') && d.length === 11) return '+' + d;
      return null;
    };

    var buildFormData = function () {
      var fd = new FormData();
      /* Forminit rejects names containing characters other than letters, spaces, - ' . (and digits);
         send a cleaned sender name and keep the name exactly as typed in fi-text-name. */
      var rawName = val('name');
      var cleanName = rawName.replace(/[^\p{L}\p{M}0-9 \-'\u2019.]/gu, ' ').replace(/\s+/g, ' ').trim();
      if (!/[\p{L}0-9]/u.test(cleanName)) cleanName = 'Website Visitor';
      fd.append('fi-sender-fullName', cleanName);
      if (cleanName !== rawName) fd.append('fi-text-name', rawName);
      var rawPhone = val('phone');
      var e164 = normalizePhone(rawPhone);
      if (e164) {
        fd.append('fi-sender-phone', e164);
      } else if (rawPhone) {
        fd.append('fi-text-phone', rawPhone);
      }
      var email = val('email');
      if (email) fd.append('fi-sender-email', email);
      fd.append('fi-text-neighbourhood', val('neighbourhood'));
      fd.append('fi-text-projectType', val('project_type'));
      var timeline = val('timeline');
      if (timeline) fd.append('fi-text-timeline', timeline);
      fd.append('fi-text-message', val('details'));

      var photos = getPhotos();
      if (!photos.length && photoInput && photoInput.files && photoInput.files.length) {
        /* Older browser without DataTransfer support */
        photos = Array.prototype.slice.call(photoInput.files);
      }
      photos.forEach(function (f) { fd.append('fi-file-photos[]', f, f.name || 'photo.jpg'); });

      var hp = form.elements['_gotcha'];
      fd.append('_gotcha', hp ? hp.value : '');
      return fd;
    };

    var SEND_ERROR = 'Sorry, your request could not be sent. Please call (613) 581-5914 or email info@kopmanbuilders.ca.';
    var showSendError = function () {
      sending = false;
      resetButton();
      status.className = 'form-status error';
      status.textContent = SEND_ERROR;
      if (status.scrollIntoView) status.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    var sendToForminit = function () {
      var fd;
      try { fd = buildFormData(); } catch (e) { showSendError(); return; }
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 60000) : null;
      fetch(FORMINIT_ENDPOINT, {
        method: 'POST',
        body: fd,
        headers: { 'Accept': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.text().then(function (text) {
          var data = null;
          try { data = JSON.parse(text); } catch (e) { data = null; }
          return { ok: res.ok, status: res.status, data: data };
        });
      }).then(function (r) {
        if (timer) clearTimeout(timer);
        var d = r.data;
        var good = r.ok && d && !d.error && d.success !== false &&
          (d.success === true || (d.submission && d.submission.hashId));
        if (good) {
          window.location.href = 'thanks.html';
          return;
        }
        showSendError();
      }).catch(function () {
        if (timer) clearTimeout(timer);
        showSendError();
      });
    };

    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault(); /* validation, photo optimization, then AJAX submit to Forminit */
      if (sending) return;
      status.className = 'form-status';
      var firstBad = null;
      Object.keys(validators).forEach(function (n) {
        var input = form.elements[n];
        if (input && !validateField(input) && !firstBad) firstBad = input;
      });
      if (firstBad) { firstBad.focus(); return; }

      sending = true;
      if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
      form.setAttribute('aria-busy', 'true');
      photosReady().then(function () {
        if (totalPhotoBytes() > MAX_TOTAL_BYTES) {
          sending = false; resetButton();
          setPhotoMsg('Your photos total ' + (totalPhotoBytes() / (1024 * 1024)).toFixed(1) + ' MB, which is over the 10 MB total limit. Please remove a photo or two, or text them to (613) 581-5914 or email them to info@kopmanbuilders.ca.');
          var pf = document.querySelector('.photo-field');
          if (pf) pf.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        sendToForminit();
      }).catch(function () {
        showSendError();
      });
    });
  }

  /* Current year */

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
