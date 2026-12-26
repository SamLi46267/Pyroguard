/* =========================================================
   PyroGuard Forest Bot — 6-Stage Field Process Controller
   Autoplays when >= 25% visible, loops seamlessly with a
   1400ms end-of-cycle hold, supports step jumping, Pause,
   Replay, visibility pausing, and prefers-reduced-motion.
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
      duration: 1737,
      spec: 'YOLOv11 optical scan · leaf pile detection',
      desc: 'PyroGuard scans the forest floor with its onboard vision sensor to separate dry leaf piles from terrain.'
    },
    {
      stage: 'plan',
      label: 'Plan',
      duration: 1320,
      spec: 'Autonomous route plotting · 30° slope-aware',
      desc: 'The navigation module plots a direct, slope-aware approach path toward the detected leaf accumulation.'
    },
    {
      stage: 'collect',
      label: 'Collect',
      duration: 2639,
      spec: 'Stiff rotary brush · front intake sweep',
      desc: 'Dual tank tracks climb to the pile while the rotating stiff brush sweeps dry leaves cleanly into the front intake.'
    },
    {
      stage: 'shred',
      label: 'Shred',
      duration: 1320,
      spec: 'Internal dual blades · dry leaf maceration',
      desc: 'Inside the sealed chamber, high-torque blades shred collected flammable leaves into fine fragments.'
    },
    {
      stage: 'pulp',
      label: 'Pulp',
      duration: 1320,
      spec: 'Internal water mist · fire-retardant slurry',
      desc: 'An internal water spray moistens the shredded debris and compresses it into dense, non-flammable pulp.'
    },
    {
      stage: 'discharge',
      label: 'Discharge',
      duration: 2083,
      spec: 'On-site pulp ejection · organic compost',
      desc: 'The robot returns processed leaf pulp directly to the forest floor, cutting fire fuel and accelerating composting.'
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

  function showStage(index, forceRestartCss) {
    stageIndex = index;
    var item = timeline[index];
    stageStartElapsed = cumulativeBefore(index);
    remaining = item.duration;
    finishedHold = false;

    if (forceRestartCss) {
      demo.classList.remove('is-animated');
      void demo.offsetWidth;
    }
    demo.dataset.stage = item.stage;
    if (!reducedMotion) demo.classList.add('is-animated');

    if (counterEl) {
      counterEl.textContent = 'STAGE ' + pad2(index + 1) + ' / ' + pad2(timeline.length) + ' · ' + item.label.toUpperCase();
    }
    if (specEl) {
      specEl.textContent = item.spec;
    }
    if (titleEl) {
      titleEl.innerHTML = '<span>' + pad2(index + 1) + ' / ' + pad2(timeline.length) + '</span>' + item.label;
    }
    if (summaryEl) {
      summaryEl.textContent = item.desc;
    }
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
              showStage(0, true);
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
      showStage(stageIndex + 1, false);
      scheduleStage();
    }, remaining);
  }

  function startPlayback(fromBeginning) {
    stopTimers();
    if (fromBeginning || finishedHold) {
      showStage(0, true);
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
      showStage(idx, true);
      if (playing) {
        demo.classList.remove('is-paused');
        scheduleStage();
        restartProgressRaf();
      } else {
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

  showStage(0, false);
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
      { threshold: 0.25 }
    ).observe(demo);
  } else if (!reducedMotion) {
    inView = true;
    startPlayback(true);
  }
})();
