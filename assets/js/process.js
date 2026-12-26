/* =========================================================
   PyroGuard Forest Bot — 6-Stage 2D Lines & Shapes Controller
   Restored & upgraded from v1 (5551517): autoplays when >=35%
   visible, seamless 1400ms hold loop, Pause/Resume/Replay,
   paused mid-action snapshots, tab pause, reduced motion.
   ========================================================= */
(function () {
  'use strict';

  var demo = document.getElementById('process-demo');
  if (!demo) return;

  var playBtn = demo.querySelector('[data-process-play]');
  var replayBtn = demo.querySelector('[data-process-replay]');
  var stepButtons = [].slice.call(demo.querySelectorAll('[data-process-step]'));
  var counterEl = demo.querySelector('[data-process-counter]');
  var specEl = demo.querySelector('[data-process-spec]');
  var titleEl = demo.querySelector('[data-process-stage-title]');
  var summaryEl = document.getElementById('process-summary');
  var fullSummary = summaryEl ? summaryEl.textContent : '';

  var reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var timeline = [
    {
      stage: 'identify',
      label: 'Identify',
      duration: 1850,
      spec: 'YOLOv11 optical scan · leaf pile detection',
      desc: 'The onboard optical sensor sweeps the ground line to isolate dry, flammable leaf buildup with >90% accuracy.'
    },
    {
      stage: 'plan',
      label: 'Plan',
      duration: 1380,
      spec: 'Autonomous route plotting · 30° slope-aware',
      desc: 'The navigation module plots a direct dashed approach path with slope-aware waypoints toward the target pile.'
    },
    {
      stage: 'collect',
      label: 'Collect',
      duration: 2650,
      spec: 'Dual-side stiff brushes · front intake sweep',
      desc: 'Symmetric tank tracks drive forward while twin white rotary brushes in anodized violet brackets sweep leaves into the intake.'
    },
    {
      stage: 'shred',
      label: 'Shred',
      duration: 1650,
      spec: 'Dual 8-tooth alloy blades · dry leaf shredding',
      desc: 'Inside the bright 6061 aluminum-alloy chamber, counter-rotating 8-tooth blades shred dry leaves into fine fragments.'
    },
    {
      stage: 'pulp',
      label: 'Pulp',
      duration: 1650,
      spec: 'Overhead mist rail · moist olive leaf puree',
      desc: 'Three brass nozzles mix a rich water mist into the shredded leaves, creating a moist, fluid olive-green leaf puree.'
    },
    {
      stage: 'discharge',
      label: 'Discharge',
      duration: 2250,
      spec: 'Underbody hatch · moist leaf puree pour',
      desc: 'Moist leaf puree flows directly from an opening beneath PyroGuard onto the forest floor, returning organic moisture to the soil.'
    }
  ];

  var totalDuration = timeline.reduce(function (acc, item) {
    return acc + item.duration;
  }, 0);
  var loopHoldMs = 1400;

  var stageIndex = 0;
  var stageStartElapsed = 0;
  var remaining = timeline[0].duration;
  var deadline = 0;
  var stageTimer = null;
  var loopTimer = null;
  var rafId = 0;
  var playing = false;
  var userPaused = false;
  var inView = false;
  var finishedHold = false;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function cumulativeBefore(idx) {
    var sum = 0;
    for (var i = 0; i < idx; i++) sum += timeline[i].duration;
    return sum;
  }

  function updateProgressBar() {
    var stageDur = timeline[stageIndex].duration;
    var used = playing
      ? Math.max(0, Math.min(stageDur, stageDur - Math.max(0, deadline - performance.now())))
      : stageDur - remaining;
    var ratio = finishedHold ? 1 : (stageStartElapsed + used) / totalDuration;
    demo.style.setProperty('--process-progress', Math.max(0, Math.min(1, ratio)).toFixed(4));
  }

  function tickProgress() {
    if (!playing) {
      rafId = 0;
      return;
    }
    updateProgressBar();
    rafId = requestAnimationFrame(tickProgress);
  }

  function restartProgressRaf() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tickProgress);
  }

  function stopTimers() {
    if (stageTimer) {
      clearTimeout(stageTimer);
      stageTimer = null;
    }
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function setButtonLabel() {
    if (!playBtn) return;
    if (playing) {
      playBtn.textContent = 'Pause animation';
    } else if (finishedHold) {
      playBtn.textContent = 'Play again';
    } else if (stageIndex > 0 || remaining < timeline[stageIndex].duration) {
      playBtn.textContent = 'Resume animation';
    } else {
      playBtn.textContent = 'Play animation';
    }
  }

  function showStage(index, forceRestartCss, asSnapshot) {
    stageIndex = index;
    var item = timeline[index];
    stageStartElapsed = cumulativeBefore(index);
    remaining = asSnapshot ? Math.round(item.duration * 0.32) : item.duration;
    finishedHold = false;

    if (forceRestartCss) {
      demo.classList.remove('is-animated');
      void demo.offsetWidth;
    }
    demo.dataset.stage = item.stage;
    demo.classList.toggle('is-snapshot', Boolean(asSnapshot));
    if (!reducedMotion) demo.classList.add('is-animated');

    if (counterEl) {
      counterEl.textContent = 'STAGE ' + pad2(index + 1) + ' / ' + pad2(timeline.length) + ' · ' + item.label.toUpperCase();
    }
    if (specEl) specEl.textContent = item.spec;
    if (titleEl) {
      titleEl.innerHTML = '<span>' + pad2(index + 1) + ' / ' + pad2(timeline.length) + '</span>' + item.label;
    }
    if (summaryEl) summaryEl.textContent = item.desc;

    stepButtons.forEach(function (btn, i) {
      if (i === index) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });

    updateProgressBar();
  }

  function pausePlayback(markUserPaused) {
    if (playing && !finishedHold) {
      remaining = Math.max(0, deadline - performance.now());
    }
    stopTimers();
    playing = false;
    if (markUserPaused) userPaused = true;
    demo.classList.add('is-paused');
    setButtonLabel();
    updateProgressBar();
  }

  function scheduleStage() {
    deadline = performance.now() + remaining;
    stageTimer = setTimeout(function () {
      stageTimer = null;
      if (!playing) return;
      if (stageIndex === timeline.length - 1) {
        finishedHold = true;
        updateProgressBar();
        if (!userPaused && inView && !document.hidden && !reducedMotion) {
          loopTimer = setTimeout(function () {
            loopTimer = null;
            if (!userPaused && inView && !document.hidden && !reducedMotion) {
              showStage(0, true, false);
              scheduleStage();
              restartProgressRaf();
            }
          }, loopHoldMs);
        } else {
          playing = false;
          stopTimers();
          setButtonLabel();
        }
        return;
      }
      showStage(stageIndex + 1, false, false);
      scheduleStage();
    }, remaining);
  }

  function startPlayback(fromBeginning) {
    stopTimers();
    demo.classList.remove('is-snapshot');
    if (fromBeginning || finishedHold) {
      showStage(0, true, false);
    } else {
      demo.classList.add('is-animated');
      demo.classList.remove('is-paused');
    }
    demo.classList.remove('is-paused');
    playing = true;
    setButtonLabel();
    scheduleStage();
    restartProgressRaf();
  }

  if (playBtn) {
    playBtn.hidden = false;
    playBtn.addEventListener('click', function () {
      if (playing) {
        pausePlayback(true);
      } else {
        userPaused = false;
        startPlayback(finishedHold);
      }
    });
  }

  if (replayBtn) {
    replayBtn.hidden = false;
    replayBtn.addEventListener('click', function () {
      userPaused = false;
      startPlayback(true);
    });
  }

  stepButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      stopTimers();
      if (playing) {
        showStage(idx, true, false);
        demo.classList.remove('is-paused');
        scheduleStage();
        restartProgressRaf();
      } else {
        showStage(idx, true, true);
        demo.classList.add('is-paused');
        setButtonLabel();
      }
    });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (playing || loopTimer) pausePlayback(false);
    } else if (!reducedMotion && inView && !userPaused && !playing) {
      startPlayback(finishedHold);
    }
  });

  if (summaryEl && fullSummary && reducedMotion) {
    summaryEl.textContent = fullSummary;
  }

  showStage(0, false, reducedMotion);
  setButtonLabel();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) {
          if (!reducedMotion && !userPaused && !playing && !document.hidden) {
            startPlayback(finishedHold);
          }
        } else if (playing || loopTimer) {
          pausePlayback(false);
        }
      },
      { threshold: 0.35 }
    ).observe(demo);
  } else if (!reducedMotion) {
    inView = true;
    startPlayback(true);
  }
})();
