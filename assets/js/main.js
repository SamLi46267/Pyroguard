/* =====================================================================
   PyroGuard Forest Bot — Main Site Interactions
   Adaptive header · Dossier tabs · Simulated Allocation Visualizer ·
   Film theater · Exhibition Lightbox (Prev/Next/Escape) · Copy URL
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) root.classList.add('js-motion');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  /* ---------- 1. Adaptive 3-Theme Header & Scroll Progress ---------- */
  var hdr = $('#hdr');
  var navLinks = $$('.hdr__link');
  var themeBands = $$('[data-nav-theme]');
  var heroImg = $('.hero__media img');

  function updateScroll() {
    var y = window.scrollY || 0;
    var vh = window.innerHeight || 800;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    root.style.setProperty('--page-progress', clamp(y / maxScroll, 0, 1).toFixed(4));

    if (!reducedMotion && heroImg && y < vh * 1.2) {
      heroImg.style.setProperty('--hero-img-y', (y * 0.14).toFixed(1) + 'px');
    }

    if (hdr && themeBands.length) {
      var probe = 48;
      var active = themeBands[0];
      for (var i = 0; i < themeBands.length; i++) {
        var r = themeBands[i].getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          active = themeBands[i];
          break;
        }
      }
      var theme = active.getAttribute('data-nav-theme') || 'dark';
      hdr.classList.toggle('theme-light', theme === 'light');
      hdr.classList.toggle('theme-forest', theme === 'forest');
      var aid = active.id;
      navLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + aid);
      });
    }

    revealNearViewport(vh);
  }

  var rafPending = false;
  function onScroll() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(function () {
        rafPending = false;
        updateScroll();
      });
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* ---------- 2. Mobile Navigation Drawer ---------- */
  var burger = $('#burger');
  var drawer = $('#drawer');
  var drawerClose = $('#drawer-close');

  function setDrawer(open) {
    if (!drawer || !burger) return;
    drawer.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && drawerClose) drawerClose.focus();
    else if (!open) burger.focus();
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () { setDrawer(drawer.hidden); });
    if (drawerClose) drawerClose.addEventListener('click', function () { setDrawer(false); });
    $$('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () { setDrawer(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) setDrawer(false);
    });
  }

  /* ---------- 3. Progressive Scroll Reveals ---------- */
  var reveals = $$('.reveal');
  function revealNearViewport(vh) {
    if (reducedMotion) return;
    var atBottom = (window.scrollY + vh) >= (document.documentElement.scrollHeight - 24);
    var cutoff = atBottom ? vh + 240 : vh * 0.92;
    reveals.forEach(function (el) {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-in');
      }
    });
  }
  if (!reducedMotion && 'IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          ro.unobserve(entry.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 4. Hardware Dossier Tabs ---------- */
  var tabs = $$('[data-dossier-tab]');
  var panels = $$('[data-dossier-panel]');
  function selectTab(idx) {
    tabs.forEach(function (t, i) {
      var on = i === idx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    panels.forEach(function (p, i) {
      var on = i === idx;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
    });
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(i); });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        var n = (i + 1) % tabs.length;
        selectTab(n);
        tabs[n].focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var p = (i - 1 + tabs.length) % tabs.length;
        selectTab(p);
        tabs[p].focus();
      }
    });
  });

  /* ---------- 5. Simulated Educational Budget Allocation Visualizer ---------- */
  var budgetSlider = $('#alloc-budget');
  var noiseSlider = $('#alloc-noise');
  var budgetVal = $('#alloc-budget-val');
  var noiseVal = $('#alloc-noise-val');
  var allocBars = $('#alloc-bars');

  if (budgetSlider && noiseSlider && allocBars) {
    var zones = [
      { name: 'Zone A · High Timber Value', severity: 0.72, econ: 0.90, reliability: 0.92 },
      { name: 'Zone B · Steep Dry Ridge', severity: 0.95, econ: 0.55, reliability: 0.58 },
      { name: 'Zone C · Urban-Wildland Edge', severity: 0.80, econ: 0.96, reliability: 0.86 }
    ];
    var renderAlloc = function () {
      var total = parseInt(budgetSlider.value, 10) || 12;
      var trustW = (parseInt(noiseSlider.value, 10) || 50) / 100;
      if (budgetVal) budgetVal.textContent = total + ' units';
      if (noiseVal) noiseVal.textContent = trustW < 0.35 ? 'Low' : (trustW < 0.7 ? 'Moderate' : 'High');

      var scores = zones.map(function (z) {
        var base = z.severity * 0.55 + z.econ * 0.45;
        return base * (1 - trustW * 0.55 + trustW * 0.55 * z.reliability);
      });
      var sum = scores.reduce(function (a, b) { return a + b; }, 0);
      var rawAlloc = scores.map(function (s) { return (s / sum) * total; });
      var floored = rawAlloc.map(function (v) { return Math.floor(v); });
      var rem = total - floored.reduce(function (a, b) { return a + b; }, 0);
      var order = rawAlloc.map(function (v, i) { return { i: i, frac: v - floored[i] }; })
        .sort(function (a, b) { return b.frac - a.frac; });
      for (var k = 0; k < rem; k++) floored[order[k].i] += 1;

      var equalEach = total / zones.length;
      allocBars.innerHTML = zones.map(function (z, i) {
        var pctOpt = Math.round((floored[i] / total) * 100);
        var pctEq = Math.round((equalEach / total) * 100);
        return (
          '<div class="alloc-zone">' +
            '<div class="alloc-zone__top">' +
              '<span>' + z.name + '</span>' +
              '<span>' + floored[i] + ' units (' + pctOpt + '%) · equal: ' + equalEach.toFixed(1) + '</span>' +
            '</div>' +
            '<div class="alloc-bar-track" aria-hidden="true">' +
              '<div class="alloc-bar-fill" style="width:' + pctOpt + '%"></div>' +
            '</div>' +
            '<div class="alloc-bar-track" style="height:6px" aria-hidden="true">' +
              '<div class="alloc-bar-fill alloc-bar-fill--equal" style="width:' + pctEq + '%"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    };
    budgetSlider.addEventListener('input', renderAlloc);
    noiseSlider.addEventListener('input', renderAlloc);
    renderAlloc();
  }

  /* ---------- 6. Field Film Theater & Hero Quick-Play ---------- */
  var theater = $('#film-theater');
  var video = $('#promo');
  var playBtn = $('#play');
  var heroPlay = $('[data-hero-play]');

  function playFilm() {
    if (!video) return;
    video.setAttribute('controls', 'controls');
    var p = video.play();
    if (p && typeof p.catch === 'function') p.catch(function () {});
    if (theater) theater.classList.add('is-playing');
  }
  if (video) {
    if (playBtn) playBtn.addEventListener('click', playFilm);
    video.addEventListener('play', function () { if (theater) theater.classList.add('is-playing'); });
    video.addEventListener('ended', function () { if (theater) theater.classList.remove('is-playing'); });
  }
  if (heroPlay) {
    heroPlay.addEventListener('click', function () {
      var target = $('#film');
      if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(playFilm, reducedMotion ? 50 : 420);
    });
  }

  /* ---------- 7. Exhibition Photo Lightbox (Prev / Next / Escape) ---------- */
  var lb = $('#lightbox');
  var lbImg = $('#lb-img');
  var lbCap = $('#lb-cap');
  var lbClose = $('#lb-close');
  var lbPrev = $('#lb-prev');
  var lbNext = $('#lb-next');
  var triggers = $$('[data-lb-idx]');
  var lbIndex = 0;
  var lbLastFocus = null;

  function showLb(i) {
    if (!lb || !triggers.length) return;
    lbIndex = (i + triggers.length) % triggers.length;
    var el = triggers[lbIndex];
    lbImg.src = el.getAttribute('data-lb-src');
    lbImg.alt = el.getAttribute('data-lb-alt') || '';
    lbCap.textContent = (lbIndex + 1) + ' / ' + triggers.length + ' · ' + (el.getAttribute('data-lb-cap') || '');
  }
  function closeLb() {
    if (!lb) return;
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lbLastFocus) lbLastFocus.focus();
  }
  triggers.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      lbLastFocus = btn;
      showLb(idx);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    });
  });
  if (lbClose) lbClose.addEventListener('click', closeLb);
  if (lbPrev) lbPrev.addEventListener('click', function () { showLb(lbIndex - 1); });
  if (lbNext) lbNext.addEventListener('click', function () { showLb(lbIndex + 1); });
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    else if (e.key === 'ArrowRight') showLb(lbIndex + 1);
  });

  /* ---------- 8. Copy URL Button ---------- */
  var copyBtn = $('[data-copy-url]');
  if (copyBtn) {
    var defTxt = copyBtn.textContent.trim();
    copyBtn.addEventListener('click', function () {
      var url = copyBtn.getAttribute('data-copy-url') || 'https://pyroguard.tech';
      var done = function () {
        copyBtn.textContent = 'Copied URL';
        copyBtn.classList.add('is-copied');
        setTimeout(function () {
          copyBtn.textContent = defTxt;
          copyBtn.classList.remove('is-copied');
        }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(done);
      } else {
        done();
      }
    });
  }

  var yr = $('#year');
  if (yr) yr.textContent = String(new Date().getFullYear());
  updateScroll();
})();
