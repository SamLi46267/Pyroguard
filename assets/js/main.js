/* =====================================================================
   PyroGuard Forest Bot — Kinetic Floema × Oryzo Motion & Interaction Engine
   - Site-wide theme-adaptive flowing autumn leaves + mouse hover spotlight & swirl
   - Scroll-velocity kinetic rolling marquee banner
   - Floema opening hero curtain, pointer parallax & scroll aperture
   - Masked line reveals, clip-path curtains, opposing parallax, chapter numerals
   - 3D pointer-tilt hardware dossier with specular sheen & scanner sweep
   - Magnetic CTAs, kinetic flipper text, cursor spotlight cards, velocity skew
   - Field film scroll zoom, exhibition lightbox (Prev/Next/Escape), copy URL
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!reducedMotion) root.classList.add('js-motion');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  /* ---------- 1. Kinetic Flipper Text (Oryzo AI Signature) ---------- */
  if (!reducedMotion && finePointer) {
    $$('[data-flip]').forEach(function (el) {
      if (el.querySelector('.flipper')) return;
      var text = (el.textContent || '').trim();
      if (!text) return;
      el.innerHTML =
        '<span class="sr-only">' + text + '</span>' +
        '<span class="flipper" aria-hidden="true">' +
          '<span class="flipper__track">' +
            '<span>' + text + '</span>' +
            '<span>' + text + '</span>' +
          '</span>' +
        '</span>';
    });
  }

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

  /* ---------- 3. Adaptive 3-Theme Header & Fixed Editorial Chapter Rail ---------- */
  var hdr = $('#hdr');
  var navLinks = $$('.hdr__link');
  var themeBands = $$('[data-nav-theme]');
  var chapterRail = $('[data-chapter-rail]');
  var chapterLabel = $('[data-chapter-label]');
  var chapterMeta = {
    top: '01 · HERO',
    about: '02 · MISSION',
    advantages: '03 · HARDWARE',
    'how-it-works': '04 · CUTAWAY',
    journey: '05 · JOURNEY',
    film: '06 · FIELD FILM',
    awards: '07 · AWARDS & IP',
    press: '08 · MEDIA',
    team: '09 · TEAM',
    contact: '10 · CONTACT'
  };

  /* ---------- 4. Hardware Dossier Interactive 3D Stage (Tilt + Sheen + Sweep) ---------- */
  var dossier = $('[data-dossier]');
  if (dossier) {
    var tabs = $$('[data-dossier-tab]', dossier);
    var panels = $$('[data-dossier-panel]', dossier);
    var stage = $('[data-dossier-stage]', dossier);
    var activeTag = $('[data-dossier-active-tag]', dossier);
    var activeIdx = 0;

    var triggerSweep = function (panel) {
      if (reducedMotion || !panel) return;
      panel.classList.remove('is-sweeping');
      void panel.offsetWidth;
      panel.classList.add('is-sweeping');
    };

    var selectModule = function (index, skipSweep) {
      activeIdx = index;
      tabs.forEach(function (t, i) {
        var on = i === index;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      panels.forEach(function (p, i) {
        var on = i === index;
        p.classList.toggle('is-active', on);
        p.setAttribute('aria-hidden', String(!on));
        if (on && !skipSweep) triggerSweep(p);
      });
      if (activeTag && tabs[index]) {
        activeTag.textContent = tabs[index].getAttribute('data-dossier-label') || ('MODULE 0' + (index + 1));
      }
      if (stage) {
        stage.style.setProperty('--rx', '0deg');
        stage.style.setProperty('--ry', '0deg');
      }
    };

    if (stage && finePointer && !reducedMotion) {
      stage.addEventListener('pointermove', function (e) {
        var vp = panels[activeIdx] && panels[activeIdx].querySelector('[data-dossier-viewport]');
        if (!vp) return;
        var r = vp.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = clamp((e.clientX - r.left) / r.width, 0, 1);
        var py = clamp((e.clientY - r.top) / r.height, 0, 1);
        var ry = (px - 0.5) * 14;
        var rx = (0.5 - py) * 11;
        stage.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        stage.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        stage.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        stage.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      stage.addEventListener('pointerleave', function () {
        stage.style.setProperty('--rx', '0deg');
        stage.style.setProperty('--ry', '0deg');
        stage.style.setProperty('--gx', '50%');
        stage.style.setProperty('--gy', '45%');
      });
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        if (i !== activeIdx) selectModule(i, false);
      });
      tab.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          var next = (i + 1) % tabs.length;
          selectModule(next, false);
          tabs[next].focus();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var prev = (i - 1 + tabs.length) % tabs.length;
          selectModule(prev, false);
          tabs[prev].focus();
        }
      });
    });

    selectModule(0, true);
  }

  /* ---------- 5. Reveals, Line Masks & Floema Curtains ---------- */
  var revealTargets = $$('.reveal, [data-line-reveal], [data-curtain], [data-chapter-reveal]');
  function revealNearViewport(vh) {
    if (reducedMotion) return;
    var docH = document.documentElement.scrollHeight;
    var atBottom = (window.scrollY + vh) >= (docH - 20);
    var cutoff = atBottom ? vh + 260 : vh * 0.88;
    revealTargets.forEach(function (el) {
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
    }, { threshold: 0.04, rootMargin: '0px 0px -10% 0px' });
    revealTargets.forEach(function (el) { ro.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Trigger cinematic Floema opening curtain & hero reveals cleanly on first paint */
  var heroEl = $('#top');
  requestAnimationFrame(function () {
    if (heroEl) heroEl.classList.add('is-ready');
    $$('[data-hero-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  });
  if (heroEl) {
    setTimeout(function () {
      heroEl.classList.add('is-settled');
    }, reducedMotion ? 0 : 1150);
  }

  /* ---------- 6. Field Film Theater & Hero Quick-Play ---------- */
  var filmStage = $('[data-film-stage]');
  var filmZoom = $('[data-film-zoom]');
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
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting && !video.paused) video.pause();
      }, { threshold: 0.15 }).observe(video);
    }
  }
  if (heroPlay) {
    heroPlay.addEventListener('click', function () {
      var target = $('#film');
      if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(playFilm, reducedMotion ? 50 : 460);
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
  var posterLbBtn = $('[data-open-poster-lb]');
  if (posterLbBtn && lb && triggers.length > 3) {
    posterLbBtn.addEventListener('click', function () {
      lbLastFocus = posterLbBtn;
      showLb(3);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    });
  }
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
  var copyResetTimer = 0;
  if (copyBtn) {
    var getCopyDefault = function () {
      return window.__PG_LANG === 'zh' ? '复制 pyroguard.tech 链接' : 'Copy pyroguard.tech URL';
    };
    copyBtn.addEventListener('click', function () {
      var url = copyBtn.getAttribute('data-copy-url') || 'https://pyroguard.tech';
      var done = function () {
        if (copyResetTimer) clearTimeout(copyResetTimer);
        copyBtn.textContent = window.__PG_LANG === 'zh' ? '已复制！' : 'COPIED!';
        copyBtn.classList.add('is-copied');
        copyResetTimer = setTimeout(function () {
          copyResetTimer = 0;
          copyBtn.textContent = getCopyDefault();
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

  /* Sync dynamic JS strings when switching EN ↔ 中文 */
  var chapterMetaEn = {
    top: '01 · HERO',
    about: '02 · MISSION',
    advantages: '03 · HARDWARE',
    'how-it-works': '04 · CUTAWAY',
    journey: '05 · JOURNEY',
    film: '06 · FIELD FILM',
    awards: '07 · AWARDS & IP',
    press: '08 · MEDIA',
    team: '09 · TEAM',
    contact: '10 · CONTACT'
  };
  var chapterMetaZh = {
    top: '01 · 首页',
    about: '02 · 使命背景',
    advantages: '03 · 硬件架构',
    'how-it-works': '04 · 剖面演示',
    journey: '05 · 研发历程',
    film: '06 · 实地影片',
    awards: '07 · 荣誉与专利',
    press: '08 · 媒体报道',
    team: '09 · 研发团队',
    contact: '10 · 联系我们'
  };
  function syncLangUI() {
    var isZh = window.__PG_LANG === 'zh';
    chapterMeta = isZh ? chapterMetaZh : chapterMetaEn;
    if (dossier) {
      var activeTagEl = $('[data-dossier-active-tag]', dossier);
      var activeTab = $('.dossier__tab.is-active', dossier);
      if (activeTagEl && activeTab) {
        var lbl = isZh ? activeTab.getAttribute('data-dossier-label-zh') : activeTab.getAttribute('data-dossier-label');
        if (lbl) activeTagEl.textContent = lbl;
      }
    }
    if (copyBtn && !copyBtn.classList.contains('is-copied')) {
      copyBtn.textContent = isZh ? '复制 pyroguard.tech 链接' : 'Copy pyroguard.tech URL';
    }
    if (lb && !lb.hidden) showLb(lbIndex);
    if (typeof updateScroll === 'function') updateScroll();
  }
  window.addEventListener('langchange', syncLangUI);
  if (window.__PG_LANG === 'zh') {
    chapterMeta = chapterMetaZh;
    if (dossier) {
      var initTag = $('[data-dossier-active-tag]', dossier);
      var initTab = $('.dossier__tab.is-active', dossier);
      if (initTag && initTab && initTab.getAttribute('data-dossier-label-zh')) {
        initTag.textContent = initTab.getAttribute('data-dossier-label-zh');
      }
    }
  }

  /* ---------- 9. Lerp-Damped Scroll Choreography Engine (Velocity + Parallax + Numerals + Zoom) ---------- */
  var paraA = $('[data-parallax="a"]');
  var paraB = $('[data-parallax="b"]');
  var bgNums = $$('[data-bg-num]');
  var velSkewEls = $$('[data-vel-skew]');
  var journeyList = $('.journey-list');
  var journeyItems = $$('.journey-item');
  var currentAmbientTheme = 'dark';
  var smoothY = window.scrollY || 0;
  var lastScrollY = window.scrollY || 0;
  var scrollVel = 0;
  var rafId = 0;

  var updateScroll = function () {
    rafId = 0;
    var targetY = window.scrollY || 0;
    var delta = targetY - smoothY;
    var instVel = targetY - lastScrollY;
    lastScrollY = targetY;
    scrollVel = reducedMotion ? 0 : scrollVel * 0.80 + instVel * 0.24;
    if (Math.abs(scrollVel) < 0.08) scrollVel = 0;
    smoothY = Math.abs(delta) < 0.6 || reducedMotion ? targetY : smoothY + delta * 0.18;

    var vh = window.innerHeight || 800;
    var vw = window.innerWidth || 1280;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    var pageProg = clamp(targetY / maxScroll, 0, 1);

    root.style.setProperty('--page-progress', pageProg.toFixed(4));

    if (hdr && themeBands.length) {
      var probeY = 44;
      var midY = vh * 0.45;
      var activeSection = themeBands[0];
      var ambientSection = themeBands[0];
      for (var i = 0; i < themeBands.length; i++) {
        var sr = themeBands[i].getBoundingClientRect();
        if (sr.top <= probeY && sr.bottom > probeY) activeSection = themeBands[i];
        if (sr.top <= midY && sr.bottom > midY) ambientSection = themeBands[i];
      }
      var theme = activeSection.getAttribute('data-nav-theme') || 'dark';
      currentAmbientTheme = ambientSection.getAttribute('data-nav-theme') || theme;
      hdr.classList.toggle('is-scrolled', targetY > 24);
      hdr.classList.toggle('theme-light', theme === 'light');
      hdr.classList.toggle('theme-forest', theme === 'forest');

      var activeId = activeSection.id;
      navLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + activeId);
      });
      if (chapterRail && chapterLabel) {
        chapterRail.classList.toggle('is-on-light', theme === 'light');
        chapterRail.classList.toggle('is-at-hero', targetY < vh * 0.28);
        chapterLabel.textContent = chapterMeta[activeId] || 'PYROGUARD';
      }
    }

    if (journeyList) {
      if (reducedMotion) {
        journeyList.style.setProperty('--journey-p', '1');
        journeyItems.forEach(function (item) { item.classList.add('is-reached'); });
      } else {
        var jr = journeyList.getBoundingClientRect();
        var jp = clamp((vh * 0.65 - jr.top) / Math.max(1, jr.height), 0, 1);
        journeyList.style.setProperty('--journey-p', jp.toFixed(4));
        journeyItems.forEach(function (item) {
          var ir = item.getBoundingClientRect();
          item.classList.toggle('is-reached', ir.top <= vh * 0.65);
        });
      }
    }

    if (!reducedMotion) {
      revealNearViewport(vh);

      // Hero gentle scroll aperture
      if (heroEl) {
        var hr = heroEl.getBoundingClientRect();
        var hp = clamp(-hr.top / Math.max(1, hr.height * 0.85), 0, 1);
        heroEl.style.setProperty('--hero-p', hp.toFixed(4));
      }

      // Mission diptych opposing vertical parallax (desktop)
      if (paraA && paraB) {
        if (vw > 960) {
          var ar = paraA.getBoundingClientRect();
          var shift = clamp((vh * 0.5 - (ar.top + ar.height * 0.5)) / vh, -1, 1);
          paraA.style.setProperty('--para-a', (shift * -38).toFixed(1) + 'px');
          paraB.style.setProperty('--para-b', (shift * 38).toFixed(1) + 'px');
        } else {
          paraA.style.setProperty('--para-a', '0px');
          paraB.style.setProperty('--para-b', '0px');
        }
      }

      // Oversized drifting editorial chapter numerals
      if (bgNums.length && vw > 640) {
        for (var ni = 0; ni < bgNums.length; ni++) {
          var bn = bgNums[ni];
          var sec = bn.parentElement;
          if (!sec) continue;
          var br = sec.getBoundingClientRect();
          if (br.bottom < -120 || br.top > vh + 120) continue;
          var nShift = clamp((vh * 0.5 - (br.top + Math.min(br.height, vh) * 0.4)) / vh, -1, 1);
          bn.style.setProperty('--num-y', (nShift * 72).toFixed(1) + 'px');
        }
      }

      // Inertial velocity skew on showcase grids (desktop)
      var skewDeg = vw > 960 ? clamp(scrollVel * 0.045, -2.4, 2.4) : 0;
      for (var si = 0; si < velSkewEls.length; si++) {
        velSkewEls[si].style.setProperty('--vel-skew', skewDeg.toFixed(2) + 'deg');
      }

      // Floema widescreen Field Film scroll zoom (0.84 -> 1.0)
      if (filmStage && filmZoom) {
        var fr = filmStage.getBoundingClientRect();
        var fp = clamp((vh * 0.88 - fr.top) / (vh * 0.58), 0, 1);
        var fe = 1 - Math.pow(1 - fp, 3);
        filmStage.style.setProperty('--film-p', fe.toFixed(4));
      }
    } else if (filmStage) {
      filmStage.style.setProperty('--film-p', '1');
    }

    if (Math.abs(targetY - smoothY) >= 0.6 || Math.abs(scrollVel) >= 0.08) {
      rafId = requestAnimationFrame(updateScroll);
    }
  };

  var reqScroll = function () {
    if (!rafId) rafId = requestAnimationFrame(updateScroll);
  };

  updateScroll();
  window.addEventListener('scroll', reqScroll, { passive: true });
  window.addEventListener('resize', reqScroll, { passive: true });

  /* ---------- 9b. Hero Pointer Parallax (Desktop Fine Pointers) ---------- */
  if (heroEl && finePointer && !reducedMotion) {
    heroEl.addEventListener('pointermove', function (e) {
      var hr = heroEl.getBoundingClientRect();
      if (!hr.width || !hr.height) return;
      var nx = clamp((e.clientX - hr.left) / hr.width - 0.5, -0.5, 0.5);
      var ny = clamp((e.clientY - hr.top) / hr.height - 0.5, -0.5, 0.5);
      heroEl.style.setProperty('--hero-mx', (-nx * 24).toFixed(1) + 'px');
      heroEl.style.setProperty('--hero-my', (-ny * 18).toFixed(1) + 'px');
    });
    heroEl.addEventListener('pointerleave', function () {
      heroEl.style.setProperty('--hero-mx', '0px');
      heroEl.style.setProperty('--hero-my', '0px');
    });
  }

  /* ---------- 10. Site-Wide Theme-Adaptive Flowing Leaves & Mouse Hover Spotlight ---------- */
  var canvas = $('[data-ambient-canvas]');
  if (canvas && !reducedMotion && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var cw = 0;
    var ch = 0;
    var particles = [];
    var pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    var glowPos = { x: 0, y: 0, alpha: 0 };
    var pRaf = 0;

    var PALETTES = {
      dark: {
        leafA: [116, 152, 92],
        leafB: [233, 231, 120],
        ember: [220, 92, 24],
        glowA: [220, 80, 0],
        glowB: [233, 231, 120],
        glowAlpha: 0.22,
        leafAlpha: 0.26,
        emberBoost: 1.0
      },
      light: {
        leafA: [96, 124, 62],
        leafB: [198, 148, 36],
        ember: [196, 118, 28],
        glowA: [220, 120, 24],
        glowB: [233, 206, 98],
        glowAlpha: 0.11,
        leafAlpha: 0.18,
        emberBoost: 0.58
      },
      forest: {
        leafA: [92, 168, 96],
        leafB: [233, 231, 120],
        ember: [222, 178, 72],
        glowA: [233, 231, 120],
        glowB: [120, 198, 118],
        glowAlpha: 0.16,
        leafAlpha: 0.26,
        emberBoost: 0.75
      }
    };

    var curPal = {
      leafA: PALETTES.dark.leafA.slice(),
      leafB: PALETTES.dark.leafB.slice(),
      ember: PALETTES.dark.ember.slice(),
      glowA: PALETTES.dark.glowA.slice(),
      glowB: PALETTES.dark.glowB.slice(),
      glowAlpha: PALETTES.dark.glowAlpha,
      leafAlpha: PALETTES.dark.leafAlpha,
      emberBoost: PALETTES.dark.emberBoost
    };

    var lerpArr = function (a, b, f) {
      a[0] += (b[0] - a[0]) * f;
      a[1] += (b[1] - a[1]) * f;
      a[2] += (b[2] - a[2]) * f;
    };
    var rgbStr = function (a, alpha) {
      return 'rgba(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ',' + alpha.toFixed(3) + ')';
    };

    var initParticles = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
      ch = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 800);
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = cw < 640 ? 24 : 58;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * cw,
          y: Math.random() * ch,
          vx: 0.18 + Math.random() * 0.36,
          vy: -0.18 - Math.random() * 0.38,
          ox: 0,
          oy: 0,
          r: 3.6 + Math.random() * 7.2,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.018,
          alphaVar: 0.58 + Math.random() * 0.72,
          kind: Math.random() > 0.34 ? 'leaf' : 'ember'
        });
      }
      if (glowPos.x === 0 && glowPos.y === 0) {
        glowPos.x = cw * 0.5;
        glowPos.y = ch * 0.5;
      }
    };

    var denseCards = $$('.pg-card, .award-card, .ip-box');

    var drawParticles = function () {
      pRaf = 0;
      if (document.hidden) return;
      ctx.clearRect(0, 0, cw, ch);

      var targetPal = PALETTES[currentAmbientTheme] || PALETTES.dark;
      lerpArr(curPal.leafA, targetPal.leafA, 0.06);
      lerpArr(curPal.leafB, targetPal.leafB, 0.06);
      lerpArr(curPal.ember, targetPal.ember, 0.06);
      lerpArr(curPal.glowA, targetPal.glowA, 0.06);
      lerpArr(curPal.glowB, targetPal.glowB, 0.06);
      curPal.glowAlpha += (targetPal.glowAlpha - curPal.glowAlpha) * 0.06;
      curPal.leafAlpha += (targetPal.leafAlpha - curPal.leafAlpha) * 0.06;
      curPal.emberBoost += (targetPal.emberBoost - curPal.emberBoost) * 0.06;

      var targetGlowOn = pointer.active ? 1 : 0;
      glowPos.alpha += (targetGlowOn - glowPos.alpha) * 0.08;
      if (pointer.active) {
        glowPos.x += (pointer.x - glowPos.x) * 0.13;
        glowPos.y += (pointer.y - glowPos.y) * 0.13;
      }
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      if (glowPos.alpha > 0.01) {
        var glow = ctx.createRadialGradient(glowPos.x, glowPos.y, 16, glowPos.x, glowPos.y, 290);
        glow.addColorStop(0, rgbStr(curPal.glowA, curPal.glowAlpha * glowPos.alpha));
        glow.addColorStop(0.55, rgbStr(curPal.glowB, curPal.glowAlpha * 0.36 * glowPos.alpha));
        glow.addColorStop(1, 'rgba(16, 9, 4, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, cw, ch);
      }

      var denseRects = [];
      for (var di = 0; di < denseCards.length; di++) {
        var dr = denseCards[di].getBoundingClientRect();
        if (dr.bottom > 0 && dr.top < ch && dr.right > 0 && dr.left < cw) {
          denseRects.push(dr);
        }
      }

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var near = 0;
        if (glowPos.alpha > 0.04) {
          var dx = p.x - glowPos.x;
          var dy = p.y - glowPos.y;
          var d = Math.hypot(dx, dy) || 1;
          if (d < 250) {
            near = clamp(1 - d / 250, 0, 1) * glowPos.alpha;
            // Gentle interactive mouse-hover wind deflection + wake swirl
            var push = near * 0.55;
            p.ox += (dx / d) * push + pointer.vx * near * 0.025;
            p.oy += (dy / d) * push + pointer.vy * near * 0.025;
            p.angle += near * 0.032;
          }
        }

        p.ox *= 0.93;
        p.oy *= 0.93;
        p.x += p.vx + p.ox;
        p.y += p.vy + p.oy;
        p.angle += p.spin;
        if (p.x > cw + 26) p.x = -26;
        if (p.x < -26) p.x = cw + 26;
        if (p.y < -26) p.y = ch + 26;
        if (p.y > ch + 26) p.y = -26;

        // Soft central alpha attenuation across dense card regions; full vibrancy on cursor wake
        var cardAtten = 1;
        if (denseRects.length) {
          var minFade = 1;
          for (var ri = 0; ri < denseRects.length; ri++) {
            var dr2 = denseRects[ri];
            if (p.x >= dr2.left && p.x <= dr2.right && p.y >= dr2.top && p.y <= dr2.bottom) {
              var edge = Math.min(p.x - dr2.left, dr2.right - p.x, p.y - dr2.top, dr2.bottom - p.y);
              var feather = clamp(edge / 42, 0, 1);
              minFade = Math.min(minFade, 1 - feather * 0.78);
            }
          }
          cardAtten = minFade + (1 - minFade) * clamp(near * 1.4, 0, 1);
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        if (p.kind === 'leaf') {
          var la = clamp((curPal.leafAlpha * p.alphaVar + near * 0.44) * cardAtten, 0.02, 0.76);
          ctx.fillStyle = near > 0.2 ? rgbStr(curPal.leafB, la) : rgbStr(curPal.leafA, la);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.48, p.r * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          var ea = clamp(((curPal.leafAlpha * 0.85 * curPal.emberBoost) * p.alphaVar + near * 0.46) * cardAtten, 0.02, 0.74);
          ctx.fillStyle = rgbStr(curPal.ember, ea);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 0.92, p.r * 0.54, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      pRaf = requestAnimationFrame(drawParticles);
    };

    initParticles();
    window.addEventListener('resize', initParticles, { passive: true });
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        if (pointer.active) {
          pointer.vx = clamp(e.clientX - pointer.x, -45, 45);
          pointer.vy = clamp(e.clientY - pointer.y, -45, 45);
        }
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      }, { passive: true });
      document.addEventListener('pointerleave', function () {
        pointer.active = false;
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && pRaf) {
        cancelAnimationFrame(pRaf);
        pRaf = 0;
      } else if (!document.hidden && !pRaf) {
        pRaf = requestAnimationFrame(drawParticles);
      }
    });

    pRaf = requestAnimationFrame(drawParticles);
  }

  /* ---------- 10b. Scroll-Velocity Kinetic Rolling Marquee Banner ---------- */
  var marquee = $('[data-marquee]');
  var mqTrack = $('[data-marquee-track]');
  var mqGroup = $('[data-marquee-group]');
  if (marquee && mqTrack && mqGroup && !reducedMotion) {
    var mqX = 0;
    var mqVisible = true;
    var mqRaf = 0;
    var mqSkew = 0;

    var stepMarquee = function () {
      mqRaf = 0;
      if (!mqVisible || document.hidden) return;
      var gw = mqGroup.offsetWidth || 800;
      var speed = 0.75 + clamp(scrollVel * 0.45, -9.5, 9.5);
      mqX -= speed;
      if (mqX <= -gw) mqX += gw;
      if (mqX > 0) mqX -= gw;
      mqSkew = mqSkew * 0.84 + clamp(-scrollVel * 0.17, -6.5, 6.5) * 0.16;
      marquee.style.setProperty('--mq-x', mqX.toFixed(1) + 'px');
      marquee.style.setProperty('--mq-skew', mqSkew.toFixed(2) + 'deg');
      mqRaf = requestAnimationFrame(stepMarquee);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        mqVisible = entries[0].isIntersecting;
        if (mqVisible && !mqRaf && !document.hidden) mqRaf = requestAnimationFrame(stepMarquee);
      }, { rootMargin: '140px 0px' }).observe(marquee);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && mqRaf) {
        cancelAnimationFrame(mqRaf);
        mqRaf = 0;
      } else if (!document.hidden && mqVisible && !mqRaf) {
        mqRaf = requestAnimationFrame(stepMarquee);
      }
    });
    mqRaf = requestAnimationFrame(stepMarquee);
  }

  /* ---------- 10c. Magnetic Spring CTAs & Cursor-Tracking Spotlight Cards ---------- */
  if (finePointer && !reducedMotion) {
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var mx = clamp((e.clientX - (r.left + r.width * 0.5)) * 0.22, -10, 10);
        var my = clamp((e.clientY - (r.top + r.height * 0.5)) * 0.22, -10, 10);
        el.style.setProperty('--mag-x', mx.toFixed(1) + 'px');
        el.style.setProperty('--mag-y', my.toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
      });
    });

    $$('[data-spotlight]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - r.left).toFixed(1) + 'px');
        el.style.setProperty('--sy', (e.clientY - r.top).toFixed(1) + 'px');
      }, { passive: true });
    });
  }

  /* ---------- 11. Footer Year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
