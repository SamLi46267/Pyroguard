/* =========================================================
   PyroGuard Forest Bot — Direction B Choreography Engine
   Vanilla JS · zero external CDNs · reduced-motion aware
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    root.classList.add('js-motion');
  }

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };

  /* ---------- 1. Oryzo .is-flipper Kinetic Nav/CTA Text ---------- */
  if (!reducedMotion) {
    $$('[data-flip]').forEach(function (el) {
      var text = (el.textContent || '').trim();
      if (!text) return;
      el.setAttribute('aria-label', text);
      el.innerHTML =
        '<span class="flipper" aria-hidden="true">' +
          '<span class="flipper__track">' +
            '<span>' + text + '</span>' +
            '<span>' + text + '</span>' +
          '</span>' +
        '</span>';
    });
  }

  /* ---------- 2. Mobile Drawer ---------- */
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

  /* ---------- 3. Adaptive 3-Theme Header & Fixed Chapter Rail ---------- */
  var hdr = $('#hdr');
  var navLinks = $$('.hdr__link');
  var chapterRail = $('[data-chapter-rail]');
  var chapterLabel = $('[data-chapter-label]');
  var themeSections = $$('[data-nav-theme]');
  var chapterMeta = {
    top: '01 · HERO',
    about: '02 · MISSION',
    advantages: '03 · HARDWARE',
    'how-it-works': '04 · PROCESS',
    film: '05 · FIELD FILM',
    press: '06 · PRESS',
    team: '07 · TEAM',
    contact: '08 · CONTACT'
  };

  /* ---------- 4. Hardware Dossier Interactive 3D Stage (Tilt + Sheen + Sweep) ---------- */
  var finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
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

  /* ---------- 5. Reveals & Floema Curtains (Later In-View Timing + Bottom Safeguard) ---------- */
  var revealTargets = $$('.reveal, [data-line-reveal], [data-curtain], [data-chapter-reveal]');
  var revealNearViewport = function (vh) {
    var docH = document.documentElement.scrollHeight;
    var atBottom = window.scrollY + vh >= docH - 16;
    var cutoff = atBottom ? vh + 240 : vh * 0.86;
    revealTargets.forEach(function (el) {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-in');
      }
    });
  };

  if (!reducedMotion && 'IntersectionObserver' in window) {
    var ro = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            ro.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -14% 0px' }
    );
    revealTargets.forEach(function (el) { ro.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Ensure above-the-fold hero opening curtain & headline reveal smoothly on load */
  var heroSection = $('#top');
  requestAnimationFrame(function () {
    if (heroSection) heroSection.classList.add('is-ready');
    $$('[data-hero-reveal]').forEach(function (el) {
      el.classList.add('is-in');
    });
  });
  if (heroSection) {
    setTimeout(function () {
      heroSection.classList.add('is-settled');
    }, reducedMotion ? 0 : 1200);
  }

  /* ---------- 6. Animated Hardware Telemetry Counters ---------- */
  var counters = $$('[data-count]');
  var runCount = function (el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    if (reducedMotion) {
      el.textContent = Math.round(target).toLocaleString('en-US');
      return;
    }
    var dur = 1050;
    var start = performance.now();
    var step = function (now) {
      var p = clamp((now - start) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (counters.length && 'IntersectionObserver' in window) {
    var co = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCount(entry.target);
            co.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -14% 0px' }
    );
    counters.forEach(function (c) { co.observe(c); });
  } else {
    counters.forEach(runCount);
  }

  /* ---------- 7. Field Film Player & Hero Quick-Play Card ---------- */
  var filmStage = $('[data-film-stage]');
  var filmZoom = $('[data-film-zoom]');
  var video = $('#promo');
  var playBtn = $('#play');
  var heroFilmBtn = $('[data-hero-play]');

  var loadVideo = function () {
    if (!video) return;
    var src = video.getAttribute('data-src');
    if (src && !video.src) {
      video.src = src;
      video.load();
    }
  };
  var playFilm = function () {
    if (!video) return;
    loadVideo();
    video.setAttribute('controls', 'controls');
    var p = video.play();
    if (p && typeof p.catch === 'function') p.catch(function () {});
    if (filmStage) filmStage.classList.add('is-playing');
  };

  if (video) {
    if (playBtn) playBtn.addEventListener('click', playFilm);
    video.addEventListener('play', function () {
      if (filmStage) filmStage.classList.add('is-playing');
    });
    video.addEventListener('pause', function () {
      if (filmStage && video.currentTime === 0) filmStage.classList.remove('is-playing');
    });
    video.addEventListener('ended', function () {
      if (filmStage) filmStage.classList.remove('is-playing');
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) loadVideo();
          else if (!video.paused) video.pause();
        },
        { rootMargin: '250px 0px' }
      ).observe(video);
    }
  }

  if (heroFilmBtn) {
    heroFilmBtn.addEventListener('click', function () {
      var target = $('#film');
      if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      setTimeout(playFilm, reducedMotion ? 50 : 480);
    });
  }

  /* ---------- 8. Copy URL Button (Oryzo Dashed Share Box) ---------- */
  var copyBtn = $('[data-copy-url]');
  if (copyBtn) {
    var defaultCopyLabel = copyBtn.textContent.trim();
    var copyTimer = 0;
    copyBtn.addEventListener('click', function () {
      var url = copyBtn.getAttribute('data-copy-url') || 'https://pyroguard.tech';
      var done = function () {
        copyBtn.textContent = 'COPIED!';
        copyBtn.classList.add('is-copied');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyBtn.textContent = defaultCopyLabel;
          copyBtn.classList.remove('is-copied');
        }, 2400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(done);
      } else {
        try {
          var ta = document.createElement('textarea');
          ta.value = url;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (err) {}
        done();
      }
    });
  }

  /* ---------- 9. Lerp-Damped Scroll Choreography Engine (v4 Velocity + Parallax + Numerals) ---------- */
  var heroEl = $('#top');
  var paraA = $('[data-parallax="a"]');
  var paraB = $('[data-parallax="b"]');
  var bgNums = $$('[data-bg-num]');
  var velSkewEls = $$('[data-vel-skew]');
  var currentAmbientTheme = 'dark';
  var smoothY = window.scrollY;
  var lastScrollY = window.scrollY;
  var scrollVel = 0;
  var rafId = 0;

  var updateScroll = function () {
    rafId = 0;
    var targetY = window.scrollY;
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

    // Adaptive 3-theme header + chapter indicator + ambient canvas theme
    if (hdr && themeSections.length) {
      var probeY = 40;
      var midY = vh * 0.45;
      var activeSection = themeSections[0];
      var ambientSection = themeSections[0];
      for (var i = 0; i < themeSections.length; i++) {
        var sr = themeSections[i].getBoundingClientRect();
        if (sr.top <= probeY && sr.bottom > probeY) {
          activeSection = themeSections[i];
        }
        if (sr.top <= midY && sr.bottom > midY) {
          ambientSection = themeSections[i];
        }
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
        chapterLabel.textContent = chapterMeta[activeId] || 'PYROGUARD';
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

      // About diptych opposing parallax (stronger desktop depth)
      if (paraA && paraB) {
        if (vw > 960) {
          var ar = paraA.getBoundingClientRect();
          var shift = clamp((vh * 0.5 - (ar.top + ar.height * 0.5)) / vh, -1, 1);
          paraA.style.setProperty('--para-a', (shift * -44).toFixed(1) + 'px');
          paraB.style.setProperty('--para-b', (shift * 44).toFixed(1) + 'px');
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

      // Floema deep widescreen Field Film scroll zoom (0.74 -> 1.0)
      if (filmStage && filmZoom) {
        var fr = filmStage.getBoundingClientRect();
        var fp = clamp((vh * 0.84 - fr.top) / (vh * 0.62), 0, 1);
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

  /* ---------- 9b. Subtle Hero Pointer Parallax (Desktop Fine Pointers) ---------- */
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

  /* ---------- 10. Site-Wide Theme-Adaptive Flowing Leaves & Hover Spotlight ---------- */
  var canvas = $('[data-ambient-canvas]');
  if (canvas && !reducedMotion && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var cw = 0;
    var ch = 0;
    var particles = [];
    var pointer = { x: -9999, y: -9999, active: false };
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
        leafAlpha: 0.24,
        emberBoost: 1.0
      },
      light: {
        leafA: [96, 124, 62],
        leafB: [198, 148, 36],
        ember: [196, 118, 28],
        glowA: [220, 120, 24],
        glowB: [233, 206, 98],
        glowAlpha: 0.10,
        leafAlpha: 0.16,
        emberBoost: 0.55
      },
      forest: {
        leafA: [92, 168, 96],
        leafB: [233, 231, 120],
        ember: [222, 178, 72],
        glowA: [233, 231, 120],
        glowB: [120, 198, 118],
        glowAlpha: 0.15,
        leafAlpha: 0.24,
        emberBoost: 0.72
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

    var lerpArr = function (a, b, t) {
      a[0] += (b[0] - a[0]) * t;
      a[1] += (b[1] - a[1]) * t;
      a[2] += (b[2] - a[2]) * t;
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

      var count = cw < 640 ? 24 : 56;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * cw,
          y: Math.random() * ch,
          vx: 0.16 + Math.random() * 0.34,
          vy: -0.18 - Math.random() * 0.38,
          r: 3.4 + Math.random() * 7.2,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.015,
          alphaVar: 0.55 + Math.random() * 0.75,
          kind: Math.random() > 0.36 ? 'leaf' : 'ember'
        });
      }
      if (glowPos.x === 0 && glowPos.y === 0) {
        glowPos.x = cw * 0.5;
        glowPos.y = ch * 0.5;
      }
    };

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
        glowPos.x += (pointer.x - glowPos.x) * 0.12;
        glowPos.y += (pointer.y - glowPos.y) * 0.12;
      }
      if (glowPos.alpha > 0.01) {
        var glow = ctx.createRadialGradient(glowPos.x, glowPos.y, 16, glowPos.x, glowPos.y, 280);
        glow.addColorStop(0, rgbStr(curPal.glowA, curPal.glowAlpha * glowPos.alpha));
        glow.addColorStop(0.55, rgbStr(curPal.glowB, curPal.glowAlpha * 0.34 * glowPos.alpha));
        glow.addColorStop(1, 'rgba(16, 9, 4, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, cw, ch);
      }

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.x > cw + 24) p.x = -24;
        if (p.y < -24) p.y = ch + 24;

        var near = 0;
        if (glowPos.alpha > 0.05) {
          var d = Math.hypot(p.x - glowPos.x, p.y - glowPos.y);
          near = clamp(1 - d / 260, 0, 1) * glowPos.alpha;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        if (p.kind === 'leaf') {
          var la = clamp(curPal.leafAlpha * p.alphaVar + near * 0.42, 0.04, 0.72);
          ctx.fillStyle = near > 0.22 ? rgbStr(curPal.leafB, la) : rgbStr(curPal.leafA, la);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.45, p.r * 0.60, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          var ea = clamp((curPal.leafAlpha * 0.85 * curPal.emberBoost) * p.alphaVar + near * 0.46, 0.03, 0.72);
          ctx.fillStyle = rgbStr(curPal.ember, ea);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 0.90, p.r * 0.54, 0, 0, Math.PI * 2);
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

  /* ---------- 10b. Scroll-Velocity Kinetic Marquee (Oryzo AI Signature) ---------- */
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
      var speed = 0.65 + clamp(scrollVel * 0.42, -9.0, 9.0);
      mqX -= speed;
      if (mqX <= -gw) mqX += gw;
      if (mqX > 0) mqX -= gw;
      mqSkew = mqSkew * 0.85 + clamp(-scrollVel * 0.16, -6.0, 6.0) * 0.15;
      marquee.style.setProperty('--mq-x', mqX.toFixed(1) + 'px');
      marquee.style.setProperty('--mq-skew', mqSkew.toFixed(2) + 'deg');
      mqRaf = requestAnimationFrame(stepMarquee);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        mqVisible = entries[0].isIntersecting;
        if (mqVisible && !mqRaf && !document.hidden) mqRaf = requestAnimationFrame(stepMarquee);
      }, { rootMargin: '120px 0px' }).observe(marquee);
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

  /* ---------- 10c. Magnetic Spring CTAs (Desktop Fine Pointers) ---------- */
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

    /* ---------- 10d. Cursor-Tracking Spotlight Cards & Rows ---------- */
    $$('[data-spotlight]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - r.left).toFixed(1) + 'px');
        el.style.setProperty('--sy', (e.clientY - r.top).toFixed(1) + 'px');
      }, { passive: true });
    });
  }

  /* ---------- 11. Year ---------- */
  var yEl = $('#year');
  if (yEl) yEl.textContent = String(new Date().getFullYear());
})();
