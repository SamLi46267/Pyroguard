/* =====================================================================
   PyroGuard Forest Bot — Deterministic 6-Stage 2D Engineering Cutaway
   Timeline: 0.0s – 14.0s · Continuous material flow · NO rear tube
   Pure renderAt(t): backward scrubbing & Replay reset 100% of state.
   ===================================================================== */
(function () {
  'use strict';

  var card = document.getElementById('pg-demo');
  if (!card) return;

  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) card.classList.add('is-reduced');

  var TOTAL = 14.0;
  var HOLD_END = 1.6;

  var STAGES = [
    {
      id: 'identify',
      label: 'Identify',
      start: 0.0,
      end: 2.2,
      snap: 1.4,
      status: 'STAGE 01 / 06 · IDENTIFY',
      title: 'Detect dry surface leaf accumulation',
      desc: 'The small front optical camera sweeps the woodland floor to isolate patches of accumulated dry leaves ahead of the robot.',
      lbl: 'Subsystem · Vision (Simulated)',
      val: 'YOLOv11 detection target (>90% reported project evaluation; outdoor lighting protocols awaiting full publication).'
    },
    {
      id: 'plan',
      label: 'Plan',
      start: 2.2,
      end: 4.2,
      snap: 3.4,
      status: 'STAGE 02 / 06 · PLAN',
      title: 'Select a short approach route',
      desc: 'A dashed path connects the front of the robot directly to the leaf pile while the conceptual overhead map illustrates picking a short route around obstacles.',
      lbl: 'Subsystem · Path Planning',
      val: 'Illustrative local route planning (conceptual mini-map; not live GPS/BeiDou fleet telemetry).'
    },
    {
      id: 'collect',
      label: 'Collect',
      start: 4.2,
      end: 6.8,
      snap: 5.7,
      status: 'STAGE 03 / 06 · COLLECT',
      title: 'Full-height dual rotary brushes sweep leaves inward',
      desc: 'Tracked treads roll smoothly into the pile as twin full-height white rotary brushes in violet brackets draw dry leaves through the front intake while the side panel opens to reveal the interior.',
      lbl: 'Subsystem · Tracked Intake',
      val: 'Dual-layer symmetric tracks + full-height front/rear brush assemblies drawn to prototype proportions.'
    },
    {
      id: 'shred',
      label: 'Shred',
      start: 6.8,
      end: 9.2,
      snap: 8.2,
      status: 'STAGE 04 / 06 · SHRED',
      title: 'Interior cutaway: dual 8-tooth shredding chamber',
      desc: 'Dry amber leaves fed through the intake pass between counter-rotating dual 8-tooth alloy blades inside the bright 6061 aluminum chamber, breaking into smaller dry fragments.',
      lbl: 'Subsystem · Shredding Chamber',
      val: 'Cutaway reveals continuous transfer of the same collected leaf material—no disappearing objects.'
    },
    {
      id: 'pulp',
      label: 'Pulp',
      start: 9.2,
      end: 11.4,
      snap: 10.5,
      status: 'STAGE 05 / 06 · PULP',
      title: 'Overhead 3-nozzle mist moistens shredded leaves',
      desc: 'Three fine water-mist nozzles blend moisture into the dry shredded fragments, shifting the material visually from dry amber shreds into cohesive moist olive-green leaf puree.',
      lbl: 'Subsystem · Moisture Blending',
      val: 'Accelerated decomposition of moistened puree is an engineering objective requiring multi-season field validation.'
    },
    {
      id: 'discharge',
      label: 'Discharge',
      start: 11.4,
      end: 14.0,
      snap: 13.1,
      status: 'STAGE 06 / 06 · DISCHARGE',
      title: 'Rear-bottom underbody puree discharge',
      desc: 'Moist olive-green puree pours continuously from beneath the rear section of the chassis onto the loamy brown forest floor—no external rear tube—leaving a clear before-and-after strip.',
      lbl: 'Outcome · Objective Only',
      val: 'Reduces loose dry surface fuel on the cleared path. Not finished compost and does not guarantee prevention of all wildfires.'
    }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $('pg-status');
  var titleEl = $('pg-stage-title');
  var descEl = $('pg-desc');
  var calloutLbl = $('pg-callout-lbl');
  var calloutVal = $('pg-callout-val');
  var playBtn = $('pg-play');
  var replayBtn = $('pg-replay');
  var scrubber = $('pg-scrubber');
  var timeEl = $('pg-time');
  var stepBtns = [].slice.call(card.querySelectorAll('[data-pg-step]'));

  /* SVG refs */
  var robot = $('pg-robot');
  var scanCone = $('pg-scan-cone');
  var detectBox = $('pg-detect-box');
  var routeLine = $('pg-route-line');
  var routeDist = $('pg-route-dist');
  var miniMap = $('pg-minimap');
  var miniDot = $('pg-mini-dot');
  var outerCover = $('pg-outer-cover');
  var pileDry = $('pg-pile-dry');
  var intakeStream = $('pg-intake-stream');
  var bladeA = $('pg-blade-a');
  var bladeB = $('pg-blade-b');
  var dryShreds = $('pg-dry-shreds');
  var mistRail = $('pg-mist-cones');
  var wetPulpPool = $('pg-wet-pulp');
  var underPour = $('pg-under-pour');
  var groundAfter = $('pg-ground-after');
  var groundCleared = $('pg-ground-cleared');
  var treadTop = $('pg-tread-top');
  var treadBot = $('pg-tread-bot');
  var brushes = [].slice.call(card.querySelectorAll('[data-pg-brush]'));
  var beforeAfterTag = $('pg-before-after');

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function easeOut(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }
  function easeIO(x) {
    x = clamp(x, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }
  function fmtTime(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  var t = 0;
  var playing = false;
  var userPaused = false;
  var inView = false;
  var holdTimer = 0;
  var rafId = 0;
  var lastTs = 0;
  var currentIdx = -1;

  function stageIdxAt(time) {
    for (var i = STAGES.length - 1; i >= 0; i--) {
      if (time >= STAGES[i].start) return i;
    }
    return 0;
  }

  function updateStageCopy(idx) {
    if (idx === currentIdx) return;
    currentIdx = idx;
    var s = STAGES[idx];
    card.dataset.stage = s.id;
    if (statusEl) statusEl.textContent = s.status;
    if (titleEl) titleEl.innerHTML = '<span>0' + (idx + 1) + ' / 06</span>' + s.title;
    if (descEl) descEl.textContent = s.desc;
    if (calloutLbl) calloutLbl.textContent = s.lbl;
    if (calloutVal) calloutVal.textContent = s.val;
    stepBtns.forEach(function (b, i) {
      if (i === idx) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  }

  function renderAt(time) {
    t = clamp(time, 0, TOTAL);
    var idx = stageIdxAt(t);
    updateStageCopy(idx);

    if (scrubber) {
      scrubber.value = t.toFixed(2);
      scrubber.setAttribute('aria-valuetext', STAGES[idx].label + ', ' + fmtTime(t) + ' of ' + fmtTime(TOTAL));
    }
    if (timeEl) timeEl.textContent = fmtTime(t) + ' / ' + fmtTime(TOTAL);

    /* Robot horizontal translation (faces LEFT toward leaf pile on left):
       0.0 – 4.2s: parked at x = 0 (front brush edge at x ≈ 512, leaf pile center ≈ 215)
       4.2 – 6.8s (Collect): rolls LEFT from x = 0 to x = -225 into the pile
       6.8 – 11.4s (Shred/Pulp): creeps slightly left (-225 -> -255)
       11.4 – 14.0s (Discharge): rolls further left (-255 -> -335) leaving moist band behind rear-bottom hatch! */
    var collectP = easeIO((t - 4.2) / 2.6);
    var midP = easeIO((t - 6.8) / 4.6);
    var disP = easeIO((t - 11.4) / 2.2);
    var robX = -(collectP * 225 + midP * 30 + disP * 85);

    if (robot) robot.setAttribute('transform', 'translate(' + robX.toFixed(1) + ',0)');

    /* Tread lug motion strictly proportional to robot displacement */
    var treadShift = (-robX * 1.4) % 24;
    if (treadTop) treadTop.setAttribute('transform', 'translate(' + treadShift.toFixed(1) + ',0)');
    if (treadBot) treadBot.setAttribute('transform', 'translate(' + (-treadShift).toFixed(1) + ',0)');

    /* Brush rotation (active during Collect & slowly turning while rolling) */
    var brushAngle = 0;
    if (t >= 4.0) {
      brushAngle = ((t - 4.0) * 320) % 360;
    }
    brushes.forEach(function (g, i) {
      var dir = i % 2 === 0 ? -1 : 1;
      var cx = g.getAttribute('data-cx');
      var cy = g.getAttribute('data-cy');
      g.setAttribute('transform', 'rotate(' + (brushAngle * dir).toFixed(1) + ' ' + cx + ' ' + cy + ')');
    });

    /* Stage 01: Identify scan cone & box (0.0 – 2.2s, fades softly by 4.6s) */
    var scanOp = t < 2.4 ? easeOut(t / 0.55) : (t < 4.5 ? Math.max(0, 1 - (t - 2.4) / 1.8) * 0.7 : 0);
    if (scanCone) {
      scanCone.setAttribute('opacity', scanOp.toFixed(3));
      scanCone.setAttribute('transform', 'translate(' + robX.toFixed(1) + ',0)');
    }
    if (detectBox) {
      var boxOp = (t >= 0.45 && t < 4.6) ? easeOut((t - 0.45) / 0.4) * (t < 4.0 ? 1 : 1 - (t - 4.0) / 0.6) : 0;
      detectBox.setAttribute('opacity', boxOp.toFixed(3));
    }

    /* Stage 02: Route line connecting FRONT of robot directly to actual leaf pile + conceptual mini-map */
    var routeOp = (t >= 2.2 && t < 5.3) ? easeOut((t - 2.2) / 0.4) * (t < 4.4 ? 1 : 1 - (t - 4.4) / 0.9) : 0;
    var frontEdgeX = 508 + robX;
    if (routeLine) {
      routeLine.setAttribute('x1', frontEdgeX.toFixed(1));
      routeLine.setAttribute('x2', '275');
      routeLine.setAttribute('stroke-dashoffset', String(((t * -42) % 24).toFixed(1)));
      routeLine.setAttribute('opacity', routeOp.toFixed(3));
    }
    if (routeDist) {
      routeDist.setAttribute('x', ((frontEdgeX + 275) / 2).toFixed(1));
      routeDist.setAttribute('opacity', routeOp.toFixed(3));
    }
    if (miniMap) {
      var mmOp = (t >= 2.2 && t < 4.8) ? easeOut((t - 2.2) / 0.35) * (t < 4.2 ? 1 : 1 - (t - 4.2) / 0.6) : 0;
      miniMap.setAttribute('opacity', mmOp.toFixed(3));
      if (miniDot) {
        var mp = easeIO((t - 2.5) / 1.4);
        miniDot.setAttribute('cx', (118 - mp * 78).toFixed(1));
        miniDot.setAttribute('cy', (64 - Math.sin(mp * Math.PI) * 14).toFixed(1));
      }
    }

    /* Smooth exterior-to-cutaway transition: closed in 01–02, opens smoothly across 03 Collect */
    var cutawayP = easeIO((t - 4.35) / 1.25);
    if (outerCover) {
      outerCover.setAttribute('opacity', (1 - cutawayP).toFixed(3));
      outerCover.setAttribute('transform', 'translate(0,' + (-cutawayP * 28).toFixed(1) + ')');
    }

    /* Shrinking dry leaf pile on the ground (never disappears abruptly) */
    var pileRemain = 1 - easeIO((t - 4.6) / 2.2) * 0.92;
    if (pileDry) {
      pileDry.setAttribute('transform', 'translate(215,342) scale(' + Math.max(0.08, pileRemain).toFixed(3) + ',' + Math.max(0.08, pileRemain).toFixed(3) + ') translate(-215,-342)');
      pileDry.setAttribute('opacity', (pileRemain > 0.12 ? 1 : pileRemain * 7).toFixed(3));
    }

    /* Intake leaf stream flowing into front brushes (4.5 – 7.4s) */
    var intakeOp = (t >= 4.45 && t < 7.5) ? easeOut((t - 4.45) / 0.35) * (t < 6.8 ? 1 : 1 - (t - 6.8) / 0.7) : 0;
    if (intakeStream) {
      intakeStream.setAttribute('opacity', intakeOp.toFixed(3));
      intakeStream.setAttribute('transform', 'translate(' + (((t * 58) % 28) - 10).toFixed(1) + ',0)');
    }

    /* Counter-rotating dual 8-tooth shredder blades inside bright aluminum chamber */
    var bladeSpin = t >= 6.4 ? ((t - 6.4) * 180) % 360 : 0;
    if (bladeA) bladeA.setAttribute('transform', 'rotate(' + bladeSpin.toFixed(1) + ' 595 268)');
    if (bladeB) bladeB.setAttribute('transform', 'rotate(' + (-bladeSpin * 1.05 + 18).toFixed(1) + ' 643 268)');

    /* Dry shredded amber fragments inside chamber (6.5 – 10.6s, tint fades as mist saturates them) */
    var dryShredOp = 0;
    if (t >= 6.2 && t < 10.8) {
      dryShredOp = easeOut((t - 6.2) / 0.5);
      if (t > 9.4) dryShredOp *= Math.max(0, 1 - (t - 9.4) / 1.3);
    }
    if (dryShreds) {
      dryShreds.setAttribute('opacity', dryShredOp.toFixed(3));
      dryShreds.setAttribute('transform', 'translate(' + (Math.sin(t * 7) * 3).toFixed(1) + ',' + (Math.cos(t * 9) * 2.5).toFixed(1) + ')');
    }

    /* Overhead 3-nozzle water mist cones (9.1 – 11.6s) */
    var mistOp = (t >= 9.05 && t < 11.6) ? easeOut((t - 9.05) / 0.35) * (t < 11.0 ? 1 : 1 - (t - 11.0) / 0.6) : 0;
    if (mistRail) mistRail.setAttribute('opacity', mistOp.toFixed(3));

    /* Cohesive moist olive-green leaf puree pool inside chamber (9.3 – 14.0s, settles slightly as pouring) */
    var pulpFill = easeOut((t - 9.3) / 1.2);
    var pulpDrain = easeIO((t - 11.6) / 2.2) * 0.42;
    if (wetPulpPool) {
      var scaleY = Math.max(0, pulpFill - pulpDrain);
      wetPulpPool.setAttribute('opacity', (scaleY > 0.02 ? 1 : 0).toFixed(3));
      wetPulpPool.setAttribute('transform', 'translate(658,314) scale(1,' + Math.max(0.05, scaleY).toFixed(3) + ') translate(-658,-314)');
    }

    /* Continuous rear-bottom underbody puree pour (NO rear tube, flush from chassis underside to soil!) */
    var pourP = (t >= 11.35) ? easeOut((t - 11.35) / 0.35) : 0;
    if (underPour) {
      underPour.setAttribute('opacity', pourP.toFixed(3));
      var pulseW = 1 + Math.sin(t * 14) * 0.08;
      underPour.setAttribute('transform', 'translate(690,320) scale(' + pulseW.toFixed(3) + ',1) translate(-690,-320)');
    }

    /* Ground before-and-after strip behind the robot as it moves left */
    var clearedW = Math.max(0, collectP * 190 + midP * 30);
    if (groundCleared) {
      groundCleared.setAttribute('x', (485 - clearedW).toFixed(1));
      groundCleared.setAttribute('width', clearedW.toFixed(1));
      groundCleared.setAttribute('opacity', (clearedW > 6 ? 1 : 0).toFixed(3));
    }

    var afterLen = easeOut((t - 11.45) / 2.1) * 145;
    if (groundAfter) {
      groundAfter.setAttribute('x', (692 + robX).toFixed(1));
      groundAfter.setAttribute('width', afterLen.toFixed(1));
      groundAfter.setAttribute('opacity', (afterLen > 4 ? 0.96 : 0).toFixed(3));
    }

    if (beforeAfterTag) {
      beforeAfterTag.setAttribute('opacity', (t >= 11.9 ? easeOut((t - 11.9) / 0.5) : 0).toFixed(3));
    }
  }

  function setPlayLabel() {
    if (!playBtn) return;
    if (playing) playBtn.textContent = 'Pause animation';
    else if (t >= TOTAL - 0.05) playBtn.textContent = 'Play again';
    else if (t > 0.05) playBtn.textContent = 'Resume animation';
    else playBtn.textContent = 'Play animation';
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; }
    playing = false;
    lastTs = 0;
    setPlayLabel();
  }

  function tick(ts) {
    if (!playing) { rafId = 0; return; }
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    var next = t + dt;
    if (next >= TOTAL) {
      renderAt(TOTAL);
      rafId = 0;
      lastTs = 0;
      if (!userPaused && inView && !document.hidden && !reducedMotion) {
        holdTimer = setTimeout(function () {
          holdTimer = 0;
          if (!userPaused && inView && !document.hidden && !reducedMotion) {
            renderAt(0);
            rafId = requestAnimationFrame(tick);
          }
        }, HOLD_END * 1000);
      } else {
        playing = false;
        setPlayLabel();
      }
      return;
    }
    renderAt(next);
    rafId = requestAnimationFrame(tick);
  }

  function start(fromStart) {
    stopLoop();
    if (fromStart || t >= TOTAL - 0.05) renderAt(0);
    playing = true;
    lastTs = 0;
    setPlayLabel();
    rafId = requestAnimationFrame(tick);
  }

  if (playBtn) {
    playBtn.addEventListener('click', function () {
      if (playing) { userPaused = true; stopLoop(); }
      else { userPaused = false; start(t >= TOTAL - 0.05); }
    });
  }
  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      userPaused = false;
      start(true);
    });
  }
  if (scrubber) {
    scrubber.addEventListener('input', function () {
      userPaused = true;
      stopLoop();
      renderAt(parseFloat(scrubber.value) || 0);
    });
  }
  stepBtns.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      if (playing) {
        stopLoop();
        renderAt(STAGES[idx].start);
        playing = true;
        lastTs = 0;
        setPlayLabel();
        rafId = requestAnimationFrame(tick);
      } else {
        renderAt(STAGES[idx].snap);
        setPlayLabel();
      }
    });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (playing || holdTimer) stopLoop();
    } else if (!reducedMotion && inView && !userPaused && !playing) {
      start(false);
    }
  });

  renderAt(reducedMotion ? 13.0 : 1.35);
  setPlayLabel();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) {
        if (!reducedMotion && !userPaused && !playing && !document.hidden) {
          if (t >= 1.3 && t < 1.4) renderAt(0);
          start(false);
        }
      } else if (playing || holdTimer) {
        stopLoop();
      }
    }, { threshold: 0.25 }).observe(card);
  }
})();
