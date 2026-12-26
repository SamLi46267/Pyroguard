/* =========================================================
   PyroGuard Forest Bot — 6-Stage 3D Cutaway + Canvas 2D FX
   Drives the Blender Cycles cutaway robot over the Cycles
   woodland floor with dynamic camera zooms, sub-pixel anchor
   aligned FX (scan cone, route spline, brush sweep, shredder
   blades, pressurized water mist, parabolic pulp discharge),
   autoplay (>= 0.2 visible), looping, Pause/Replay, hidden-tab
   pause, and prefers-reduced-motion fallbacks.
   ========================================================= */
(function () {
  'use strict';

  var demo = document.getElementById('process-demo');
  if (!demo) return;

  var cameraEl = demo.querySelector('[data-process-camera]');
  var botWrap = demo.querySelector('[data-process-bot]');
  var canvas = demo.querySelector('[data-process-fx]');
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

  /* Exact normalized anchors projected from Blender OrthoCam (process_anchors.json) */
  var ANCHORS = {
    sensor: { x: 0.1823, y: 0.3000 },
    brushUpper: { x: 0.1226, y: 0.4774 },
    brushLower: { x: 0.1226, y: 0.6323 },
    intake: { x: 0.1581, y: 0.5903 },
    bladeLeft: { x: 0.3581, y: 0.5194 },
    bladeRight: { x: 0.4419, y: 0.5194 },
    chamberTL: { x: 0.2484, y: 0.3968 },
    chamberBR: { x: 0.7129, y: 0.6161 },
    nozzles: [
      { x: 0.5258, y: 0.4871 },
      { x: 0.5903, y: 0.4871 },
      { x: 0.6548, y: 0.4871 }
    ],
    chuteExit: { x: 0.9065, y: 0.5710 },
    trackBottom: { x: 0.4677, y: 0.7310 }
  };

  var BOT_START_LEFT = 55; /* % of scene width */
  var BOT_END_LEFT = 11;   /* % of scene width */

  var timeline = [
    {
      stage: 'identify',
      label: 'Identify',
      duration: 1900,
      spec: 'YOLOv11 optical scan · leaf pile detection',
      desc: 'PyroGuard scans the forest floor with its onboard vision sensor to separate dry leaf piles from terrain.'
    },
    {
      stage: 'plan',
      label: 'Plan',
      duration: 1450,
      spec: 'Autonomous route plotting · 30° slope-aware',
      desc: 'The navigation module plots a direct, slope-aware approach path toward the detected leaf accumulation.'
    },
    {
      stage: 'collect',
      label: 'Collect',
      duration: 2750,
      spec: 'Stiff rotary brush · front intake sweep',
      desc: 'Dual tank tracks advance to the pile while the twin white rotary brushes sweep dry leaves cleanly into the intake.'
    },
    {
      stage: 'shred',
      label: 'Shred',
      duration: 1850,
      spec: 'Dual 8-tooth blades · dry leaf maceration',
      desc: 'Inside the sealed cutaway chamber, counter-rotating steel blades shred collected flammable leaves into fine fragments.'
    },
    {
      stage: 'pulp',
      label: 'Pulp',
      duration: 1850,
      spec: 'Pressurized water mist · fire-retardant slurry',
      desc: 'Three brass nozzles spray pressurized water mist over the shredded debris, transforming dry fuel into dense wet pulp.'
    },
    {
      stage: 'discharge',
      label: 'Discharge',
      duration: 2400,
      spec: 'On-site pulp ejection · organic compost',
      desc: 'The rear chute returns moist leaf pulp directly to the forest floor, cutting ignition risk and speeding composting.'
    }
  ];

  var totalDuration = timeline.reduce(function (acc, item) {
    return acc + item.duration;
  }, 0);
  var loopHoldMs = 1600;

  var stageIndex = 0;
  var stageElapsed = 0;
  var lastFrameTime = 0;
  var holdElapsed = 0;
  var finishedHold = false;
  var playing = false;
  var userPaused = false;
  var inView = false;
  var rafId = 0;

  var cw = 1280;
  var ch = 540;
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  /* Persistent procedural particle pools */
  var intakeLeaves = [];
  var chamberShreds = [];
  var dustPuffs = [];
  var mistDrops = [];
  var pulpDrops = [];
  var i;

  var LEAF_COLORS = ['#b55d1c', '#d87e2e', '#8f4419', '#e5a344', '#6e3716'];
  for (i = 0; i < 36; i++) {
    intakeLeaves.push({
      seed: i * 0.37,
      offsetX: (Math.random() - 0.5) * 0.11,
      offsetY: (Math.random() - 0.5) * 0.05,
      size: 4 + Math.random() * 6,
      spin: (Math.random() - 0.5) * 8,
      color: LEAF_COLORS[i % LEAF_COLORS.length]
    });
  }
  for (i = 0; i < 44; i++) {
    chamberShreds.push({
      angle: Math.random() * Math.PI * 2,
      radius: 0.18 + Math.random() * 0.78,
      speed: 2.2 + Math.random() * 3.8,
      size: 2.5 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
      color: LEAF_COLORS[i % LEAF_COLORS.length]
    });
  }
  for (i = 0; i < 18; i++) {
    dustPuffs.push({
      phase: i / 18,
      driftY: Math.random() * 0.04,
      size: 5 + Math.random() * 11
    });
  }
  for (i = 0; i < 42; i++) {
    mistDrops.push({
      nozzle: i % 3,
      phase: Math.random(),
      spread: (Math.random() - 0.5) * 0.85,
      speed: 1.4 + Math.random() * 1.1,
      size: 1.5 + Math.random() * 2.5
    });
  }
  for (i = 0; i < 50; i++) {
    pulpDrops.push({
      phase: i / 50,
      vxFactor: 0.76 + Math.random() * 0.56,
      vyFactor: 0.78 + Math.random() * 0.44,
      size: 3 + Math.random() * 5.2,
      shade: Math.random()
    });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }
  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }
  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function lerpHexColor(rgbA, rgbB, t) {
    var r = Math.round(lerp(rgbA[0], rgbB[0], t));
    var g = Math.round(lerp(rgbA[1], rgbB[1], t));
    var b = Math.round(lerp(rgbA[2], rgbB[2], t));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function cumulativeBefore(idx) {
    var sum = 0;
    for (var k = 0; k < idx; k++) sum += timeline[k].duration;
    return sum;
  }

  function resizeCanvas() {
    if (!cameraEl || !canvas || !ctx) return;
    var rect = cameraEl.getBoundingClientRect();
    /* Use unscaled layout dimensions so FX stay pixel-locked through CSS camera zooms */
    var w = Math.max(1, cameraEl.offsetWidth || Math.round(rect.width) || 960);
    var h = Math.max(1, cameraEl.offsetHeight || Math.round(rect.height) || 405);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = w;
    ch = h;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* Compute exact robot box inside unscaled .process__camera coordinates */
  function getBotRect(leftPct, yOffsetPx) {
    var bw = botWrap ? botWrap.offsetWidth : cw * 0.38;
    var bh = bw * 0.5;
    var bottomPct = 0.06;
    var bx = (leftPct / 100) * cw;
    var by = ch - ch * bottomPct - bh + (yOffsetPx || 0);
    return { x: bx, y: by, w: bw, h: bh };
  }

  function pt(bot, anchor) {
    return {
      x: bot.x + anchor.x * bot.w,
      y: bot.y + anchor.y * bot.h
    };
  }

  var lastCamKey = '';

  function applyCamera(stage, bot) {
    if (!cameraEl) return;
    if (reducedMotion) {
      if (lastCamKey !== 'reduced') {
        lastCamKey = 'reduced';
        cameraEl.style.setProperty('--cam-tx', '0%');
        cameraEl.style.setProperty('--cam-ty', '0%');
        cameraEl.style.setProperty('--cam-s', '1');
      }
      return;
    }
    var isCompact = cw < 560;
    var camKey = stage + '|' + (isCompact ? 'm' : 'd') + '|' + Math.round(cw / 20);
    if (camKey === lastCamKey) return;
    lastCamKey = camKey;

    var scale = 1.0;
    var fx = 0.5;
    var fy = 0.55;
    var endBot = getBotRect(BOT_END_LEFT, 0);
    var chCenterFx = (endBot.x + (ANCHORS.chamberTL.x + ANCHORS.chamberBR.x) * 0.5 * endBot.w) / cw;
    var chCenterFy = (endBot.y + (ANCHORS.chamberTL.y + ANCHORS.chamberBR.y) * 0.5 * endBot.h) / ch;

    if (stage === 'identify') {
      scale = 1.0;
      fx = 0.5;
      fy = 0.5;
    } else if (stage === 'plan') {
      scale = 1.06;
      fx = 0.35;
      fy = 0.66;
    } else if (stage === 'collect') {
      scale = isCompact ? 1.12 : 1.16;
      fx = 0.34;
      fy = 0.68;
    } else if (stage === 'shred') {
      scale = isCompact ? 1.38 : 1.54;
      fx = clamp(chCenterFx, 0.18, 0.65);
      fy = clamp(chCenterFy, 0.45, 0.82);
    } else if (stage === 'pulp') {
      scale = isCompact ? 1.44 : 1.62;
      fx = clamp(chCenterFx + 0.04, 0.20, 0.68);
      fy = clamp(chCenterFy, 0.45, 0.82);
    } else if (stage === 'discharge') {
      scale = 1.05;
      fx = 0.52;
      fy = 0.68;
    }

    var txPct = clamp(50 - fx * 100 * scale, (1 - scale) * 100, 0);
    var tyPct = clamp(50 - fy * 100 * scale, (1 - scale) * 100, 0);

    cameraEl.style.setProperty('--cam-tx', txPct.toFixed(2) + '%');
    cameraEl.style.setProperty('--cam-ty', tyPct.toFixed(2) + '%');
    cameraEl.style.setProperty('--cam-s', scale.toFixed(3));
  }

  function updateProgressUI() {
    var ratio = finishedHold ? 1 : (cumulativeBefore(stageIndex) + stageElapsed) / totalDuration;
    demo.style.setProperty('--process-progress', clamp(ratio, 0, 1).toFixed(4));
  }

  function setButtonLabel() {
    if (!playBtn) return;
    if (playing) {
      playBtn.textContent = 'Pause animation';
    } else if (finishedHold) {
      playBtn.textContent = 'Play again';
    } else if (stageIndex > 0 || stageElapsed > 0) {
      playBtn.textContent = 'Resume animation';
    } else {
      playBtn.textContent = 'Play animation';
    }
  }

  function drawCornerBrackets(x, y, w, h, len, color, alpha, scalePulse) {
    var cx = x + w * 0.5;
    var cy = y + h * 0.5;
    var hw = (w * 0.5) * (scalePulse || 1);
    var hh = (h * 0.5) * (scalePulse || 1);
    var x0 = cx - hw;
    var x1 = cx + hw;
    var y0 = cy - hh;
    var y1 = cy + hh;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.8, cw * 0.0022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0 + len); ctx.lineTo(x0, y0); ctx.lineTo(x0 + len, y0);
    ctx.moveTo(x1 - len, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + len);
    ctx.moveTo(x1, y1 - len); ctx.lineTo(x1, y1); ctx.lineTo(x1 - len, y1);
    ctx.moveTo(x0 + len, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - len);
    ctx.stroke();
    ctx.restore();
  }

  function drawSpinBlur(cx, cy, r, t, speed, bladeCount, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * speed);
    for (var k = 0; k < bladeCount; k++) {
      var a0 = (k / bladeCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a0 + 0.52);
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * (k % 2 === 0 ? 1 : 0.65);
      ctx.lineWidth = Math.max(2, r * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlurryPool(bot, progress, greenMix) {
    var tl = pt(bot, ANCHORS.chamberTL);
    var br = pt(bot, ANCHORS.chamberBR);
    var x = tl.x + 2;
    var w = Math.max(10, br.x - tl.x - 4);
    var maxH = Math.max(8, (br.y - tl.y) * 0.44);
    var poolH = maxH * clamp(progress, 0.08, 1);
    var baseY = br.y - 2;
    var fill = lerpHexColor([142, 81, 34], [116, 156, 70], greenMix);
    var topHi = lerpHexColor([214, 146, 72], [186, 222, 122], greenMix);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    for (var sx = 0; sx <= 16; sx++) {
      var u = sx / 16;
      var wx = x + u * w;
      var wave = Math.sin(u * Math.PI * 4 + stageElapsed * 0.008) * (greenMix > 0.1 ? 3.0 : 1.4);
      ctx.lineTo(wx, baseY - poolH + wave);
    }
    ctx.lineTo(x + w, baseY);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = topHi;
    ctx.globalAlpha = 0.72;
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);

    var item = timeline[stageIndex];
    var p = clamp(stageElapsed / item.duration, 0, 1);
    var sec = stageElapsed / 1000;

    var leftPct = BOT_END_LEFT;
    var yOff = 0;
    var rotDeg = 0;

    if (item.stage === 'identify' || item.stage === 'plan') {
      leftPct = BOT_START_LEFT;
    } else if (item.stage === 'collect') {
      var moveP = easeInOut(clamp(p / 0.74, 0, 1));
      leftPct = lerp(BOT_START_LEFT, BOT_END_LEFT, moveP);
      if (p < 0.74 && !reducedMotion) {
        yOff = Math.sin(sec * 24) * 1.6;
        rotDeg = -0.6 + Math.sin(sec * 12) * 0.4;
      }
    } else if (item.stage === 'shred' && !reducedMotion) {
      yOff = Math.sin(sec * 65) * 0.85;
    } else if (item.stage === 'pulp' && !reducedMotion) {
      yOff = Math.sin(sec * 42) * 0.45;
    }

    if (botWrap) {
      botWrap.style.setProperty('--bot-left', leftPct.toFixed(2) + '%');
      botWrap.style.setProperty('--bot-y', yOff.toFixed(2) + 'px');
      botWrap.style.setProperty('--bot-rot', rotDeg.toFixed(2) + 'deg');
    }

    var bot = getBotRect(leftPct, yOff);
    applyCamera(item.stage, bot);

    var sensor = pt(bot, ANCHORS.sensor);
    var brushU = pt(bot, ANCHORS.brushUpper);
    var brushL = pt(bot, ANCHORS.brushLower);
    var intake = pt(bot, ANCHORS.intake);
    var bladeL = pt(bot, ANCHORS.bladeLeft);
    var bladeR = pt(bot, ANCHORS.bladeRight);
    var chTL = pt(bot, ANCHORS.chamberTL);
    var chBR = pt(bot, ANCHORS.chamberBR);
    var chute = pt(bot, ANCHORS.chuteExit);
    var trackB = pt(bot, ANCHORS.trackBottom);

    /* Leaf pile zone on the left forest floor */
    var pileX = cw * 0.015;
    var pileW = cw * 0.19;
    var pileY = ch * 0.65;
    var pileH = ch * 0.21;

    /* ---- STAGE 01: IDENTIFY ---- */
    if (item.stage === 'identify') {
      var sweep = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(sec * 4.2);
      var grad = ctx.createLinearGradient(sensor.x, sensor.y, pileX + pileW * 0.5, pileY + pileH);
      grad.addColorStop(0, 'rgba(233, 231, 120, 0.48)');
      grad.addColorStop(0.65, 'rgba(233, 231, 120, 0.16)');
      grad.addColorStop(1, 'rgba(220, 80, 0, 0.08)');
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sensor.x, sensor.y);
      ctx.lineTo(pileX + pileW * 0.04, pileY + pileH * (0.1 + sweep * 0.15));
      ctx.lineTo(pileX + pileW * 1.02, pileY + pileH * 1.02);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      /* Sweeping laser scanline */
      var scanT = reducedMotion ? 0.55 : (sec * 0.9) % 1;
      var sx1 = lerp(sensor.x, pileX + pileW * 0.04, scanT);
      var sy1 = lerp(sensor.y, pileY + pileH * 0.18, scanT);
      var sx2 = lerp(sensor.x, pileX + pileW * 1.02, scanT);
      var sy2 = lerp(sensor.y, pileY + pileH * 1.02, scanT);
      ctx.strokeStyle = 'rgba(233, 231, 120, 0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();

      /* Sensor eye flare */
      ctx.fillStyle = 'rgba(233, 231, 120, 0.95)';
      ctx.beginPath();
      ctx.arc(sensor.x, sensor.y, Math.max(3, bot.w * 0.011), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p > 0.25 || reducedMotion) {
        var lockA = reducedMotion ? 1 : clamp((p - 0.25) / 0.25, 0, 1);
        var lockS = reducedMotion ? 1 : lerp(1.22, 1.0, easeOutCubic(lockA));
        drawCornerBrackets(pileX, pileY, pileW, pileH, Math.max(12, cw * 0.018), '#dc5000', lockA, lockS);

        var tagFont = Math.max(9.5, Math.round(cw * 0.01));
        ctx.save();
        ctx.font = '600 ' + tagFont + 'px "JetBrains Mono", ui-monospace, monospace';
        var label = 'LEAF PILE · 94%';
        var tw = ctx.measureText(label).width;
        var lx = pileX + 4;
        var ly = pileY - tagFont - 12;
        ctx.globalAlpha = lockA;
        ctx.fillStyle = 'rgba(16, 9, 4, 0.90)';
        ctx.fillRect(lx, ly, tw + 14, tagFont + 8);
        ctx.fillStyle = '#e9e778';
        ctx.fillText(label, lx + 7, ly + tagFont + 1);
        ctx.restore();
      }
    }

    /* ---- STAGE 02: PLAN ---- */
    if (item.stage === 'plan') {
      drawCornerBrackets(pileX, pileY, pileW, pileH, Math.max(12, cw * 0.018), '#e9e778', 0.65, 1.0);
      var routeStartX = bot.x + bot.w * 0.08;
      var routeEndX = pileX + pileW * 0.86;
      var routeY = ch * 0.86;
      var prog = reducedMotion ? 1 : easeOutCubic(clamp(p / 0.72, 0, 1));
      var curEndX = lerp(routeStartX, routeEndX, prog);

      ctx.save();
      ctx.strokeStyle = 'rgba(233, 231, 120, 0.92)';
      ctx.lineWidth = Math.max(2.2, cw * 0.0024);
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = reducedMotion ? 0 : sec * 32;
      ctx.beginPath();
      ctx.moveTo(routeStartX, routeY);
      ctx.lineTo(curEndX, routeY);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Travelling chevrons & waypoints */
      for (var w = 0; w < 3; w++) {
        var wpX = lerp(routeStartX, routeEndX, (w + 1) / 3.5);
        if (wpX <= curEndX) {
          ctx.fillStyle = '#100904';
          ctx.strokeStyle = '#e9e778';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(wpX, routeY, Math.max(4, cw * 0.0055), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      if (prog > 0.15) {
        var chv = (sec * 1.4) % 1;
        var chvX = lerp(routeStartX, routeEndX, chv);
        ctx.strokeStyle = '#dc5000';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(chvX + 7, routeY - 7);
        ctx.lineTo(chvX - 3, routeY);
        ctx.lineTo(chvX + 7, routeY + 7);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Responsive particle scale so 320-375px mobile looks crisp, not oversized */
    var pScale = clamp(cw / 960, 0.38, 1.25);

    /* ---- STAGE 03: COLLECT ---- */
    if (item.stage === 'collect') {
      var driving = p < 0.78;
      if (driving && !reducedMotion) {
        /* Dust puffs behind moving tank treads */
        ctx.save();
        for (var d = 0; d < dustPuffs.length; d++) {
          var dp = dustPuffs[d];
          var age = (sec * 1.8 + dp.phase) % 1;
          var dx = bot.x + bot.w * 0.86 + age * bot.w * 0.34;
          var dy = trackB.y - age * ch * dp.driftY;
          ctx.fillStyle = 'rgba(182, 134, 82, ' + ((1 - age) * 0.28).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(dx, dy, dp.size * pScale * (0.6 + age * 1.1), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      /* Twin front rotary brush motion-blur rings */
      if (!reducedMotion) {
        var brR = bot.h * 0.11;
        drawSpinBlur(brushU.x, brushU.y, brR, sec, -18, 4, '#ffffff', 0.42);
        drawSpinBlur(brushL.x, brushL.y, brR, sec, 18, 4, '#ffffff', 0.42);
      }

      /* Swirling autumn leaf particles vacuumed straight into front intake */
      var sweepStart = 0.56;
      ctx.save();
      for (var li = 0; li < intakeLeaves.length; li++) {
        var lf = intakeLeaves[li];
        var lp = reducedMotion
          ? 0.5
          : clamp((p - sweepStart + (li / intakeLeaves.length) * 0.22) / 0.34, 0, 1);
        var startX = pileX + pileW * 0.5 + lf.offsetX * cw;
        var startY = ch * 0.81 + lf.offsetY * ch;
        var lx = lerp(startX, intake.x, easeInOut(lp));
        var ly = lerp(startY, intake.y - Math.sin(lp * Math.PI) * bot.h * 0.18, lp);
        var lAlpha = lp >= 0.99 ? 0 : (1 - lp * 0.55);
        if (lAlpha > 0.02) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(lf.seed + lp * lf.spin * 2);
          ctx.globalAlpha = lAlpha;
          ctx.fillStyle = lf.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, lf.size * pScale * (1 - lp * 0.4), lf.size * pScale * 0.48 * (1 - lp * 0.4), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    /* ---- STAGE 04: SHRED ---- */
    if (item.stage === 'shred') {
      drawSlurryPool(bot, lerp(0.18, 0.72, p), 0.0);

      var bRad = bot.h * 0.105;
      if (!reducedMotion) {
        drawSpinBlur(bladeL.x, bladeL.y, bRad, sec, 20, 5, '#ffedd7', 0.48);
        drawSpinBlur(bladeR.x, bladeR.y, bRad, sec, -20, 5, '#e9e778', 0.42);
      }

      /* 44 swirling shredded dry leaf fragments inside the exact cutaway chamber */
      var cMidX = lerp(bladeL.x, chBR.x - bot.w * 0.06, 0.35);
      var cMidY = (chTL.y + chBR.y) * 0.5;
      var rx = (chBR.x - chTL.x) * 0.44;
      var ry = (chBR.y - chTL.y) * 0.38;
      ctx.save();
      for (var si = 0; si < chamberShreds.length; si++) {
        var sh = chamberShreds[si];
        var ang = sh.angle + (reducedMotion ? 0 : sec * sh.speed);
        var sx = cMidX + Math.cos(ang) * rx * sh.radius * 0.72;
        var sy = cMidY + Math.sin(ang * 1.3 + sh.phase) * ry * sh.radius * 0.85;
        var sSz = Math.max(1.6, sh.size * pScale);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang * 2);
        ctx.fillStyle = sh.color;
        ctx.globalAlpha = 0.92;
        ctx.fillRect(-sSz * 0.5, -sSz * 0.25, sSz, sSz * 0.5);
        ctx.restore();
      }
      ctx.restore();
    }

    /* ---- STAGE 05: PULP ---- */
    if (item.stage === 'pulp') {
      var greenMix = reducedMotion ? 0.85 : easeOutCubic(clamp(p / 0.82, 0, 1));
      drawSlurryPool(bot, 0.82, greenMix);

      if (!reducedMotion) {
        drawSpinBlur(bladeL.x, bladeL.y, bot.h * 0.095, sec, 5.5, 4, '#d9dfda', 0.22);
        drawSpinBlur(bladeR.x, bladeR.y, bot.h * 0.095, sec, -5.5, 4, '#d9dfda', 0.22);
      }

      /* 3 pressurized cyan-white water mist jets from exact brass nozzle tips */
      var floorY = chBR.y - 4;
      ctx.save();
      for (var ni = 0; ni < ANCHORS.nozzles.length; ni++) {
        var nz = pt(bot, ANCHORS.nozzles[ni]);
        var coneW = bot.w * 0.044;
        var mGrad = ctx.createLinearGradient(nz.x, nz.y, nz.x, floorY);
        mGrad.addColorStop(0, 'rgba(205, 244, 255, 0.78)');
        mGrad.addColorStop(0.65, 'rgba(138, 224, 250, 0.30)');
        mGrad.addColorStop(1, 'rgba(138, 224, 250, 0.02)');
        ctx.beginPath();
        ctx.moveTo(nz.x - 1.5, nz.y);
        ctx.lineTo(nz.x - coneW, floorY);
        ctx.lineTo(nz.x + coneW, floorY);
        ctx.lineTo(nz.x + 1.5, nz.y);
        ctx.closePath();
        ctx.fillStyle = mGrad;
        ctx.fill();
      }
      for (var mi = 0; mi < mistDrops.length; mi++) {
        var md = mistDrops[mi];
        var mnz = pt(bot, ANCHORS.nozzles[md.nozzle]);
        var mp = reducedMotion ? md.phase : (sec * md.speed + md.phase) % 1;
        var mx = mnz.x + md.spread * bot.w * 0.046 * mp;
        var my = lerp(mnz.y, floorY, mp);
        ctx.fillStyle = 'rgba(220, 248, 255, ' + ((1 - mp * 0.7) * 0.85).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(0.9, md.size * pScale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* ---- STAGE 06: DISCHARGE ---- */
    if (item.stage === 'discharge') {
      drawSlurryPool(bot, lerp(0.82, 0.24, p), 1.0);

      var groundY = ch * 0.86;
      var moundBuild = reducedMotion ? 1 : easeOutCubic(clamp(p / 0.85, 0, 1));
      var moundCX = chute.x + cw * 0.14;
      var moundRX = cw * (0.04 + 0.072 * moundBuild);
      var moundRY = ch * (0.015 + 0.036 * moundBuild);

      /* Organic textured moss-green compost mound with contact shadow & wet pulp flecks */
      ctx.save();
      ctx.fillStyle = 'rgba(8, 12, 4, 0.50)';
      ctx.beginPath();
      ctx.ellipse(moundCX, groundY + 4, moundRX * 1.12, moundRY * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      var mg = ctx.createRadialGradient(moundCX - moundRX * 0.18, groundY - moundRY * 0.72, 2, moundCX, groundY, moundRX * 1.15);
      mg.addColorStop(0, '#a3c66c');
      mg.addColorStop(0.45, '#688a3c');
      mg.addColorStop(1, '#364921');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(moundCX - moundRX, groundY + 3);
      ctx.bezierCurveTo(
        moundCX - moundRX * 0.78, groundY - moundRY * 0.65,
        moundCX - moundRX * 0.42, groundY - moundRY * 1.08,
        moundCX - moundRX * 0.12, groundY - moundRY * 0.96
      );
      ctx.bezierCurveTo(
        moundCX + moundRX * 0.12, groundY - moundRY * 1.24,
        moundCX + moundRX * 0.48, groundY - moundRY * 0.88,
        moundCX + moundRX * 0.72, groundY - moundRY * 0.45
      );
      ctx.quadraticCurveTo(moundCX + moundRX * 0.92, groundY - moundRY * 0.12, moundCX + moundRX, groundY + 3);
      ctx.quadraticCurveTo(moundCX, groundY + moundRY * 0.34, moundCX - moundRX, groundY + 3);
      ctx.closePath();
      ctx.fill();

      for (var fi = 0; fi < 28; fi++) {
        var fu = (fi / 27) * 2 - 1;
        var fx = moundCX + fu * moundRX * 0.78;
        var fh = Math.max(0.15, 1 - fu * fu);
        var fy = groundY - fh * moundRY * (0.22 + ((fi * 17) % 10) * 0.065);
        var fr = Math.max(1.2, (2.2 + (fi % 4) * 1.1) * pScale);
        ctx.fillStyle = fi % 3 === 0 ? 'rgba(182, 214, 122, 0.72)' : (fi % 2 === 0 ? 'rgba(72, 92, 38, 0.85)' : 'rgba(116, 78, 38, 0.48)');
        ctx.beginPath();
        ctx.ellipse(fx, fy, fr * 1.3, fr * 0.65, (fi % 5 - 2) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      /* Parabolic stream of 50 responsive moist compost pulp droplets from rear chute */
      ctx.save();
      for (var pi = 0; pi < pulpDrops.length; pi++) {
        var pd = pulpDrops[pi];
        var pp = reducedMotion ? pd.phase : (sec * 1.35 + pd.phase) % 1;
        var vx = cw * 0.18 * pd.vxFactor;
        var vy = -ch * 0.10 * pd.vyFactor;
        var grav = ch * 0.64;
        var px = chute.x + vx * pp;
        var py = chute.y + vy * pp + 0.5 * grav * pp * pp;
        if (py > groundY + 3) continue;
        var dSz = Math.max(1.4, pd.size * pScale);
        ctx.fillStyle = pd.shade > 0.45 ? '#8eb456' : '#5f823a';
        ctx.globalAlpha = 0.90 - pp * 0.18;
        ctx.beginPath();
        ctx.ellipse(px, py, dSz * 1.2, dSz * 0.72, 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function applyStageMeta(index, initialProgress) {
    stageIndex = index;
    var item = timeline[index];
    stageElapsed = Math.round(item.duration * (initialProgress || 0));
    finishedHold = false;
    holdElapsed = 0;
    demo.dataset.stage = item.stage;

    if (counterEl) {
      counterEl.textContent = 'STAGE ' + pad2(index + 1) + ' / ' + pad2(timeline.length) + ' · ' + item.label.toUpperCase();
    }
    if (specEl) specEl.textContent = item.spec;
    if (titleEl) {
      titleEl.innerHTML = '<span>' + pad2(index + 1) + ' / ' + pad2(timeline.length) + '</span>' + item.label;
    }
    if (summaryEl) summaryEl.textContent = reducedMotion && fullSummary ? fullSummary : item.desc;

    stepButtons.forEach(function (btn, idx) {
      if (idx === index) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
    updateProgressUI();
    drawFrame();
  }

  function tick(now) {
    rafId = 0;
    if (!playing) return;
    var dt = lastFrameTime ? Math.min(64, now - lastFrameTime) : 16;
    lastFrameTime = now;

    if (finishedHold) {
      holdElapsed += dt;
      updateProgressUI();
      drawFrame();
      if (holdElapsed >= loopHoldMs) {
        if (!userPaused && inView && !document.hidden && !reducedMotion) {
          applyStageMeta(0, 0);
        } else {
          playing = false;
          setButtonLabel();
          return;
        }
      }
    } else {
      stageElapsed += dt;
      if (stageElapsed >= timeline[stageIndex].duration) {
        if (stageIndex === timeline.length - 1) {
          stageElapsed = timeline[stageIndex].duration;
          finishedHold = true;
          holdElapsed = 0;
        } else {
          applyStageMeta(stageIndex + 1, 0);
        }
      }
      updateProgressUI();
      drawFrame();
    }

    rafId = requestAnimationFrame(tick);
  }

  function pausePlayback(markUserPaused) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    playing = false;
    lastFrameTime = 0;
    if (markUserPaused) userPaused = true;
    setButtonLabel();
    updateProgressUI();
  }

  function startPlayback(fromBeginning) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (fromBeginning || finishedHold) {
      applyStageMeta(0, 0);
    }
    playing = true;
    lastFrameTime = performance.now();
    setButtonLabel();
    rafId = requestAnimationFrame(tick);
  }

  if (playBtn) {
    playBtn.hidden = false;
    playBtn.addEventListener('click', function () {
      if (playing) pausePlayback(true);
      else {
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
      applyStageMeta(idx, (!playing || reducedMotion) ? 0.68 : 0);
      if (playing) {
        lastFrameTime = performance.now();
        if (!rafId) rafId = requestAnimationFrame(tick);
      } else {
        setButtonLabel();
      }
    });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (playing) pausePlayback(false);
    } else if (!reducedMotion && inView && !userPaused && !playing) {
      startPlayback(finishedHold);
    }
  });

  resizeCanvas();
  window.addEventListener('resize', function () {
    resizeCanvas();
    drawFrame();
  }, { passive: true });
  if ('ResizeObserver' in window && cameraEl) {
    new ResizeObserver(function () {
      resizeCanvas();
      drawFrame();
    }).observe(cameraEl);
  }

  applyStageMeta(0, reducedMotion ? 0.68 : 0);
  setButtonLabel();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) {
          resizeCanvas();
          if (!reducedMotion && !userPaused && !playing && !document.hidden) {
            startPlayback(finishedHold);
          } else {
            drawFrame();
          }
        } else if (playing) {
          pausePlayback(false);
        }
      },
      { threshold: 0.2 }
    ).observe(demo);
  } else if (!reducedMotion) {
    inView = true;
    startPlayback(true);
  }
})();
