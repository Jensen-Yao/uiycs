/* uiycs landing page.
   Every list below is filled from files that really exist in this repository, through one small
   generated file (assets/site-data.json, built by tools/build_site_data.py from the manifests and the
   demo packs). Nothing on the page is typed in twice, so the page cannot drift from what is on disk. */
(function () {
  'use strict';

  /* ---------- nav: folds on a phone; Escape closes; the label says what it will do ---------- */
  var nav = document.getElementById('nav'), toggle = nav.querySelector('.nav__toggle');
  var barIcon = nav.querySelector('.nav__toggle path');
  var ICON_OPEN = 'M2 5h14M2 9h14M2 13h14', ICON_CLOSE = 'M4 4l10 10M14 4L4 14';
  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? toggle.getAttribute('data-close-label') : '打开菜单');
    barIcon.setAttribute('d', open ? ICON_CLOSE : ICON_OPEN);
  }
  toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
  nav.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); toggle.focus(); } });
  nav.querySelectorAll('.nav__links a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });

  /* ---------- the hero screenshot opens at full size ---------- */
  // A desktop screenshot is 390px wide on a phone and its text cannot be read there. Tapping it opens the
  // same file in a native dialog at full width; Escape, the close button, or a tap on the backdrop closes it.
  // A native dialog traps focus while open but does not hand it back: without the line below, a keyboard
  // visitor who closes the picture loses their place and starts the page again from the top.
  (function () {
    var open = document.getElementById('hero-shot'), dlg = document.getElementById('shot-dialog');
    if (!open || !dlg || typeof dlg.showModal !== 'function') return;
    open.addEventListener('click', function () { dlg.showModal(); });
    document.getElementById('shot-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { open.focus({ preventScroll: true }); });
  })();

  /* ---------- turn: hovering or focusing a line opens its one explanatory sentence ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll('.turn-item'));
  items.forEach(function (li) {
    var open = function (on) { li.classList.toggle('is-on', on); };
    li.addEventListener('mouseenter', function () { open(true); });
    li.addEventListener('mouseleave', function () { open(false); });
    li.addEventListener('focus', function () { open(true); });
    li.addEventListener('blur', function () { open(false); });
    li.addEventListener('click', function () { open(!li.classList.contains('is-on')); });   // touch
  });

  /* ---------- tabs: click, and the arrow keys per the tab pattern ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.frame[role="tabpanel"]'));
  var onLoad = [function () {}, loadMaterials, loadRecord];
  function selectTab(i, focus) {
    tabs.forEach(function (t, j) {
      var on = j === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
      if (on && focus) t.focus();
    });
    if (data) onLoad[i]();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(i, false); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- the materials panel: the eight real files, the five real SVGs, a real Lottie ---------- */
  var materialsLoaded = false;
  function loadMaterials() {
    if (materialsLoaded) return; materialsLoaded = true;
    var ul = document.getElementById('font-files');
    data.font.files.forEach(function (f) {
      var li = document.createElement('li');
      li.className = f.italic ? 'i' : '';
      li.innerHTML = '<i aria-hidden="true"></i><span>' + f.file + '</span>';
      li.title = '字重 ' + f.weight + (f.italic ? '，斜体' : '');
      ul.appendChild(li);
    });
    var row = document.getElementById('icon-row');
    data.icons.forEach(function (ic) {
      fetch(ic.file).then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); }).then(function (svg) {
        var fig = document.createElement('figure');
        var box = document.createElement('div'); box.className = 'ic'; box.innerHTML = svg;
        var cap = document.createElement('figcaption'); cap.textContent = ic.label;
        fig.appendChild(box); fig.appendChild(cap); row.appendChild(fig);
      }).catch(function () { /* a missing icon leaves a gap rather than a wrong picture */ });
    });
    // the Lottie is the real file the library returns, played by lottie-web (the reference player, MIT).
    // It plays only when asked; under reduced motion it shows one still frame and says so.
    var anim = null, playing = false, btn = document.getElementById('lottie-play'), host = document.getElementById('lottie');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var say = function (key) { return (PLAYER && PLAYER[key] != null) ? PLAYER[key] : btn.textContent; };
    btn.addEventListener('click', function () {
      if (anim && playing) { anim.pause(); playing = false; btn.textContent = say('play'); return; }
      if (anim) { anim.play(); playing = true; btn.textContent = say('pause'); return; }
      if (!window.bodymovin) { btn.disabled = true; btn.textContent = say('noPlayer'); return; }
      anim = window.bodymovin.loadAnimation({ container: host, renderer: 'svg', loop: true, autoplay: false, path: 'assets/lottie/success.json' });
      anim.addEventListener('DOMLoaded', function () {
        if (reduceMotion) {
          // the visitor asked for less motion: show the finished frame and say why, rather than animate
          anim.goToAndStop((PLAYER && PLAYER.stillFrame) || 12, true);
          btn.disabled = true; btn.textContent = say('still'); return;
        }
        anim.play(); playing = true; btn.textContent = say('pause');
      });
      anim.addEventListener('data_failed', function () { btn.disabled = true; btn.textContent = say('noFile'); });
    });
  }

  /* ---------- the record panel: one pack, as the pack itself says ---------- */
  var recordLoaded = false;
  function loadRecord() {
    if (recordLoaded) return; recordLoaded = true;
    var d = data.detail;
    document.getElementById('detail-name').textContent = d.name;
    var sw = document.getElementById('detail-swatches');
    d.palette.forEach(function (hex) {
      var li = document.createElement('li'); li.title = hex;
      li.innerHTML = '<span class="sw" style="background:' + hex + '" aria-hidden="true"></span><span class="mono">' + hex + '</span>';
      sw.appendChild(li);
    });
    var ty = document.getElementById('detail-type');
    d.typography.forEach(function (t) {
      var li = document.createElement('li');
      li.innerHTML = '<span>' + t.role + '</span><span>' + t.family + '</span><span class="mono">' + t.size + 'px / ' + t.weight + '</span>';
      ty.appendChild(li);
    });
    var chips = document.getElementById('detail-patterns');
    d.patterns.forEach(function (p) { var s = document.createElement('span'); s.className = 'chip'; s.textContent = p; chips.appendChild(s); });
    var vw = document.getElementById('detail-views');
    d.views.forEach(function (v) { var img = document.createElement('img'); img.src = v.file; img.alt = v.label; img.loading = 'lazy'; vw.appendChild(img); });
  }

  /* ---------- install: the steps and their code; the sources table; the four-step flow ---------- */
  var steps = [], stepsBox = document.getElementById('install-steps');
  // what the copy button says, in both states: the page's words until the copy file loads, then its
  var SAY = { idle: '复制', done: '已复制', fail: '请手动选择复制' };
  var PLAYER = null;   // the play button's words and the still frame it shows under reduced motion
  function selectStep(i, focus) {
    if (!steps.length) return;
    Array.prototype.forEach.call(stepsBox.children, function (b, j) {
      var on = j === i; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus();
    });
    document.getElementById('code-name').textContent = 'step-' + (i + 1);
    document.getElementById('code-pre').textContent = steps[i].code;
    var cb = document.getElementById('copy-btn'); cb.dataset.done = 'false'; cb.textContent = SAY.idle;
  }
  var copyBtn = document.getElementById('copy-btn');
  copyBtn.addEventListener('click', function () {
    var text = document.getElementById('code-pre').textContent, btn = this;
    var done = function () { btn.dataset.done = 'true'; btn.textContent = SAY.done; setTimeout(function () { btn.dataset.done = 'false'; btn.textContent = SAY.idle; }, 1600); };
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      btn.dataset.done = 'true'; btn.textContent = ok ? SAY.done : SAY.fail;
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  });

  /* ---------- one fetch for the copy and one for the data ---------- */
  var data = null, copy = null, listsBuilt = false;
  function buildLists() {
    if (!copy || listsBuilt) return;
    listsBuilt = true;   // copy and data each call this on arrival: build once, never append twice
    steps = copy.installSteps;
    if (copy.copied) SAY.done = copy.copied;
    if (copy.copyFail) SAY.fail = copy.copyFail;
    PLAYER = copy.player || PLAYER;
    steps.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'step-' + i;
      b.setAttribute('aria-selected', String(i === 0)); b.tabIndex = i === 0 ? 0 : -1;
      b.innerHTML = '<span class="n">0' + (i + 1) + '</span><span>' + s.h + '</span>';
      b.addEventListener('click', function () { selectStep(i, false); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % steps.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + steps.length) % steps.length;
        else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = steps.length - 1;
        if (n !== null) { e.preventDefault(); selectStep(n, true); }
      });
      stepsBox.appendChild(b);
    });
    selectStep(0, false);
    var body = document.getElementById('src-body');
    copy.sources.forEach(function (row) {
      var tr = document.createElement('tr'); row.forEach(function (cell) { var td = document.createElement('td'); td.textContent = cell; tr.appendChild(td); }); body.appendChild(tr);
    });
    var flow = document.getElementById('flow');
    copy.skillSteps.forEach(function (w, i) {
      var li = document.createElement('li'), s = document.createElement('span'); s.className = 'w'; s.textContent = w; li.appendChild(s); flow.appendChild(li);
      if (i < copy.skillSteps.length - 1) { var a = document.createElement('li'), ar = document.createElement('span'); ar.className = 'a'; ar.textContent = '→'; ar.setAttribute('aria-hidden', 'true'); a.appendChild(ar); flow.appendChild(a); }
    });
  }
  function ready() { if (data) { buildLists(); onLoad[tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }) || 0](); } }
  fetch('copy.zh-CN.json').then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (c) { copy = c; buildLists(); }).catch(function () { document.getElementById('install').setAttribute('data-failed', 'copy'); });
  fetch('assets/site-data.json').then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (d) { data = d; ready(); }).catch(function () { document.getElementById('tools').setAttribute('data-failed', 'data'); });

  /* ---------- reveal: once, 16px, and never if the visitor asked for less motion ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var targets = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) { document.documentElement.classList.add('no-io'); }
  else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    targets.forEach(function (t) { io.observe(t); });
  }
})();
