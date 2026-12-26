/* =========================================================
   PyroGuard Forest Bot — 6-Stage 3/4 Perspective 3D Cutaway
   Synced to exact perspective anchors projected from Blender
   Cycles (process_anchors.json). Renders 3D-extruded spinning
   8-tooth shredder blades inside the bright aluminum cavity,
   matte fibrous non-liquid leaf puree & compost pellets,
   dynamic clamped camera zooms, autoplay (>= 0.35 visible),
   looping, Pause/Replay, hidden-tab pause, and reduced-motion.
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

  /* Exact normalized 3/4 perspective anchors projected from Blender PerspCutCam */
  var ANCHORS = {
    sensor: { x: 0.2332, y: 0.2979 },
    brushUpper: { x: 0.1575, y: 0.4676 },
    brushLower: { x: 0.1605, y: 0.6018 },
    brushRear: { x: 0.7808, y: 0.5864 },
    intake: { x: 0.1949, y: 0.5629 },
    bladeLeft: { x: 0.3580, y: 0.5107 },
    bladeRight: { x: 0.4480, y: 0.5184 },
    bladeRx: 0.0447,
    bladeRy: 0.0920,
    chamberPoly: [
      { x: 0.2213, y: 0.4338 },
      { x: 0.6741, y: 0.4677 },
      { x: 0.6716, y: 0.6905 },
      { x: 0.2251, y: 0.6416 }
    ],
    nozzles: [
      { x: 0.5115, y: 0.4975 },
      { x: 0.5704, y: 0.5023 },
      { x: 0.6304, y: 0.5071 }
    ],
    chuteExit: { x: 0.9353, y: 0.5983 },
    trackBottom: { x: 0.4215, y: 0.7859 }
  };

  var BOT_START_LEFT = 54; /* % of scene width */
  var BOT_END_LEFT = 10;   /* % of scene width */

  var timeline = [
    {
      stage: 'identify',
      label: 'Identify',
      duration: 1950,
      spec: 'YOLOv11 optical scan · leaf pile detection',
      desc: 'PyroGuard scans the sunlit forest floor with its onboard vision sensor to separate golden dry leaf piles from terrain.'
    },
    {
      stage: 'plan',
      label: 'Plan',
      duration: 1500,
      spec: 'Autonomous route plotting · 30° slope-aware',
      desc: 'The navigation module plots a direct, slope-aware approach path toward the detected leaf accumulation.'
    },
    {
      stage: 'collect',
      label: 'Collect',
      duration: 2800,
      spec: 'Dual-side rotary brushes · front intake sweep',
      desc: 'Dual tank tracks climb to the pile while the symmetric stiff white rotary brushes sweep dry yellow leaves into the intake.'
    },
    {
      stage: 'shred',
      label: 'Shred',
      duration: 2050,
      spec: 'Dual 8-tooth alloy blades · dry leaf shredding',
      desc: 'Inside the bright aluminum-alloy chamber, counter-rotating 8-tooth blades shred dry flammable leaves into fine fragments.'
    },
    {
      stage: 'pulp',
      label: 'Pulp',
      duration: 2000,
      spec: 'Light water mist · dense fibrous leaf puree',
      desc: 'Three brass nozzles mist the shredded leaves just enough to bind them into thick, matte, non-liquid fibrous compost mash.'
    },
    {
      stage: 'discharge',
      label: 'Discharge',
      duration: 2450,
      spec: 'Extruded compost pellets · on-site return',
      desc: 'The rear chute ejects solid extruded leaf-puree clumps directly to the forest floor, removing ignition fuel and feeding the soil.'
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
  var pulpClumps = [];
  var mashFlecks = [];
  var i;

  var GOLD_LEAVES = ['#d49c1a', '#e3b82b', '#b87612', '#f0cb42', '#9e5e0c'];
  for (i = 0; i < 36; i++) {
    intakeLeaves.push({
      seed: i * 0.37,
      offsetX: (Math.random() - 0.5) * 0.11,
      offsetY: (Math.random() - 0.5) * 0.05,
      size: 4.5 + Math.random() * 6,
      spin: (Math.random() - 0.5) * 8,
      color: GOLD_LEAVES[i % GOLD_LEAVES.length]
    });
  }
  for (i = 0; i < 46; i++) {
    chamberShreds.push({
      angle: Math.random() * Math.PI * 2,
      radius: 0.16 + Math.random() * 0.80,
      speed: 2.8 + Math.random() * 4.4,
      size: 2.8 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
      color: GOLD_LEAVES[i % GOLD_LEAVES.length]
    });
  }
  for (i = 0; i < 18; i++) {
    dustPuffs.push({
      phase: i / 18,
      driftY: Math.random() * 0.04,
      size: 5 + Math.random() * 10
    });
  }
  for (i = 0; i < 42; i++) {
    mistDrops.push({
      nozzle: i % 3,
      phase: Math.random(),
      spread: (Math.random() - 0.5) * 0.82,
      speed: 1.5 + Math.random() * 1.1,
      size: 1.2 + Math.random() * 2.0
    });
  }
  for (i = 0; i < 38; i++) {
    pulpClumps.push({
      phase: i / 38,
      vxFactor: 0.72 + Math.random() * 0.58,
      vyFactor: 0.82 + Math.random() * 0.42,
      size: 3.4 + Math.random() * 4.6,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 7,
      shade: Math.random()
    });
  }
  for (i = 0; i < 48; i++) {
    mashFlecks.push({
      u: 0.04 + Math.random() * 0.92,
      v: Math.random(),
      w: 2.2 + Math.random() * 4.2,
      h: 1.1 + Math.random() * 2.0,
      ang: (Math.random() - 0.5) * 1.6,
      tone: i % 3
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
  function lerpRgb(rgbA, rgbB, t) {
    return (
      'rgb(' +
      Math.round(lerp(rgbA[0], rgbB[0], t)) + ',' +
      Math.round(lerp(rgbA[1], rgbB[1], t)) + ',' +
      Math.round(lerp(rgbA[2], rgbB[2], t)) + ')'
    );
  }

  function cumulativeBefore(idx) {
    var sum = 0;
    for (var k = 0; k < idx; k++) sum += timeline[k].duration;
    return sum;
  }

  function resizeCanvas() {
    if (!cameraEl || !canvas || !ctx) return;
    var w = Math.max(1, cameraEl.offsetWidth || 960);
    var h = Math.max(1, cameraEl.offsetHeight || 405);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = w;
    ch = h;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastCamKey = '';
  }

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

  function traceChamberQuad(bot) {
    var cp = ANCHORS.chamberPoly;
    var p0 = pt(bot, cp[0]);
    var p1 = pt(bot, cp[1]);
    var p2 = pt(bot, cp[2]);
    var p3 = pt(bot, cp[3]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    return [p0, p1, p2, p3];
  }

  var lastCamKey = '';

  function applyCamera(stage) {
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
    var cp = ANCHORS.chamberPoly;
    var chCenterFx = (endBot.x + (cp[0].x + cp[1].x + cp[2].x + cp[3].x) * 0.25 * endBot.w) / cw;
    var chCenterFy = (endBot.y + (cp[0].y + cp[1].y + cp[2].y + cp[3].y) * 0.25 * endBot.h) / ch;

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
      fx = clamp(chCenterFx, 0.16, 0.65);
      fy = clamp(chCenterFy, 0.45, 0.84);
    } else if (stage === 'pulp') {
      scale = isCompact ? 1.44 : 1.60;
      fx = clamp(chCenterFx + 0.04, 0.18, 0.68);
      fy = clamp(chCenterFy, 0.45, 0.84);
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
    if (playing) playBtn.textContent = 'Pause animation';
    else if (finishedHold) playBtn.textContent = 'Play again';
    else if (stageIndex > 0 || stageElapsed > 0) playBtn.textContent = 'Resume animation';
    else playBtn.textContent = 'Play animation';
  }

  /* 3D-extruded machined 8-tooth shredder blade foreshortened to match 3/4 perspective */
  function drawBlade3D(cx, cy, rx, ry, angle, spinFast) {
    var teeth = 8;
    var rIn = 0.72;
    var rOut = 1.04;
    var depthX = Math.max(2.5, rx * 0.18);
    var depthY = Math.max(1.0, ry * 0.04);

    function traceGear(ox, oy) {
      ctx.beginPath();
      for (var k = 0; k < teeth; k++) {
        var baseA = angle + (k / teeth) * Math.PI * 2;
        var step = (Math.PI * 2) / teeth;
        var a0 = baseA;
        var a1 = baseA + step * 0.24;
        var a2 = baseA + step * 0.44;
        var a3 = baseA + step * 0.62;
        var x0 = ox + Math.cos(a0) * rx * rIn;
        var y0 = oy + Math.sin(a0) * ry * rIn;
        var x1 = ox + Math.cos(a1) * rx * rOut;
        var y1 = oy + Math.sin(a1) * ry * rOut;
        var x2 = ox + Math.cos(a2) * rx * rOut * 0.96;
        var y2 = oy + Math.sin(a2) * ry * rOut * 0.96;
        var x3 = ox + Math.cos(a3) * rx * rIn;
        var y3 = oy + Math.sin(a3) * ry * rIn;
        if (k === 0) ctx.moveTo(x0, y0);
        else ctx.lineTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
      }
      ctx.closePath();
    }

    ctx.save();
    /* Extruded rear metallic bevel */
    traceGear(cx - depthX, cy - depthY);
    ctx.fillStyle = '#47505a';
    ctx.fill();

    /* Bright brushed-aluminum alloy front face */
    traceGear(cx, cy);
    var grad = ctx.createRadialGradient(cx - rx * 0.22, cy - ry * 0.25, 1, cx, cy, ry * 1.15);
    grad.addColorStop(0, '#f4f7fb');
    grad.addColorStop(0.55, '#c2cbd4');
    grad.addColorStop(1, '#79838e');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(1.0, rx * 0.045);
    ctx.strokeStyle = '#333b44';
    ctx.stroke();

    /* Fast-spin metallic highlight arcs during Shred stage */
    if (spinFast && !reducedMotion) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / Math.max(0.01, rx));
      ctx.rotate(angle * 1.6);
      for (var s = 0; s < 4; s++) {
        var sa = (s / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, rx * 0.98, sa, sa + 0.56);
        ctx.strokeStyle = s % 2 === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(233, 231, 120, 0.55)';
        ctx.lineWidth = Math.max(1.8, rx * 0.14);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Central drive collar & retaining bolt */
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.30, ry * 0.30, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2d343c';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#e5ebf2';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.13, ry * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#eef2f6';
    ctx.fill();
    ctx.restore();
  }

  /* Dense matte fibrous non-liquid leaf mash mound clipped strictly inside angled 3D chamber */
  function drawFibrousPuree(bot, fillLevel, greenMix) {
    var cp = ANCHORS.chamberPoly;
    var p0 = pt(bot, cp[0]);
    var p1 = pt(bot, cp[1]);
    var p2 = pt(bot, cp[2]);
    var p3 = pt(bot, cp[3]);
    var level = clamp(fillLevel, 0.08, 0.62);

    var baseCol = lerpRgb([184, 134, 30], [92, 124, 52], greenMix);
    var ridgeCol = lerpRgb([218, 174, 56], [124, 156, 70], greenMix);
    var darkFleck = lerpRgb([118, 76, 16], [58, 78, 30], greenMix);
    var lightFleck = lerpRgb([238, 206, 98], [164, 186, 96], greenMix);

    ctx.save();
    traceChamberQuad(bot);
    ctx.clip();

    var segs = 14;
    ctx.beginPath();
    ctx.moveTo(p3.x - 2, p3.y + 4);
    for (var s = 0; s <= segs; s++) {
      var u = s / segs;
      var bx = lerp(p3.x, p2.x, u);
      var by = lerp(p3.y, p2.y, u);
      var topX = lerp(p0.x, p1.x, u);
      var topY = lerp(p0.y, p1.y, u);
      /* Coarse bumpy organic silhouette — zero glossy sine-wave liquid ripples */
      var bump = 0.78 + 0.22 * Math.sin(u * 13.7 + 0.8) + 0.14 * Math.cos(u * 23.1);
      var hFrac = level * bump * (0.72 + 0.28 * Math.sin(u * Math.PI));
      var px = lerp(bx, topX, hFrac);
      var py = lerp(by, topY, hFrac);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(p2.x + 2, p2.y + 4);
    ctx.closePath();
    ctx.fillStyle = baseCol;
    ctx.fill();

    /* Matte shaded upper ridge crest */
    ctx.lineWidth = Math.max(1.2, bot.h * 0.012);
    ctx.strokeStyle = ridgeCol;
    ctx.stroke();

    /* Organic fibrous crumb flecks across the mash body */
    for (var f = 0; f < mashFlecks.length; f++) {
      var fl = mashFlecks[f];
      var fx = lerp(p3.x, p2.x, fl.u);
      var fyBot = lerp(p3.y, p2.y, fl.u);
      var fyTop = lerp(p0.y, p1.y, fl.u);
      var fy = lerp(fyBot, fyTop, fl.v * level * 0.82);
      var sc = clamp(cw / 960, 0.45, 1.15);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(fl.ang);
      ctx.fillStyle = fl.tone === 0 ? darkFleck : (fl.tone === 1 ? lightFleck : '#7a5a26');
      ctx.globalAlpha = fl.tone === 2 ? 0.45 : 0.78;
      ctx.fillRect(-fl.w * sc * 0.5, -fl.h * sc * 0.5, fl.w * sc, fl.h * sc);
      ctx.restore();
    }
    ctx.restore();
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

  function drawBrushBlur(cx, cy, rx, ry, t, speed, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(0.01, rx));
    ctx.rotate(t * speed);
    for (var k = 0; k < 4; k++) {
      var a0 = (k / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, rx, a0, a0 + 0.52);
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * (k % 2 === 0 ? 1 : 0.6);
      ctx.lineWidth = Math.max(1.6, rx * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Irregular matte compost pellet/clump polygon (non-liquid extruded fiber) */
  function drawClump(x, y, sz, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-sz * 0.9, -sz * 0.35);
    ctx.lineTo(-sz * 0.25, -sz * 0.72);
    ctx.lineTo(sz * 0.78, -sz * 0.45);
    ctx.lineTo(sz * 0.95, sz * 0.22);
    ctx.lineTo(sz * 0.18, sz * 0.68);
    ctx.lineTo(-sz * 0.72, sz * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFrame() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);

    var item = timeline[stageIndex];
    var p = clamp(stageElapsed / item.duration, 0, 1);
    var sec = stageElapsed / 1000;
    var pScale = clamp(cw / 960, 0.40, 1.25);

    var leftPct = BOT_END_LEFT;
    var yOff = 0;
    var rotDeg = 0;

    if (item.stage === 'identify' || item.stage === 'plan') {
      leftPct = BOT_START_LEFT;
    } else if (item.stage === 'collect') {
      var moveP = easeInOut(clamp(p / 0.74, 0, 1));
      leftPct = lerp(BOT_START_LEFT, BOT_END_LEFT, moveP);
      if (p < 0.74 && !reducedMotion) {
        yOff = Math.sin(sec * 24) * 1.5;
        rotDeg = -0.55 + Math.sin(sec * 12) * 0.35;
      }
    } else if (item.stage === 'shred' && !reducedMotion) {
      yOff = Math.sin(sec * 62) * 0.8;
    } else if (item.stage === 'pulp' && !reducedMotion) {
      yOff = Math.sin(sec * 38) * 0.4;
    }

    if (botWrap) {
      botWrap.style.setProperty('--bot-left', leftPct.toFixed(2) + '%');
      botWrap.style.setProperty('--bot-y', yOff.toFixed(2) + 'px');
      botWrap.style.setProperty('--bot-rot', rotDeg.toFixed(2) + 'deg');
    }

    var bot = getBotRect(leftPct, yOff);
    applyCamera(item.stage);

    var sensor = pt(bot, ANCHORS.sensor);
    var brushU = pt(bot, ANCHORS.brushUpper);
    var brushL = pt(bot, ANCHORS.brushLower);
    var intake = pt(bot, ANCHORS.intake);
    var bladeL = pt(bot, ANCHORS.bladeLeft);
    var bladeR = pt(bot, ANCHORS.bladeRight);
    var bRx = ANCHORS.bladeRx * bot.w;
    var bRy = ANCHORS.bladeRy * bot.h;
    var chute = pt(bot, ANCHORS.chuteExit);
    var trackB = pt(bot, ANCHORS.trackBottom);

    /* Leaf pile zone on the golden forest floor */
    var pileX = cw * 0.015;
    var pileW = cw * 0.19;
    var pileY = ch * 0.63;
    var pileH = ch * 0.22;

    /* ---- Always render crisp 3D-extruded 8-tooth blades on the bright Blender axles ---- */
    var bladeSpeed = item.stage === 'shred' ? 14.5 : (item.stage === 'pulp' ? 3.5 : 1.15);
    var bladeSpin = reducedMotion ? 0.35 : sec * bladeSpeed;
    ctx.save();
    traceChamberQuad(bot);
    ctx.clip();
    drawBlade3D(bladeL.x, bladeL.y, bRx, bRy, bladeSpin, item.stage === 'shred');
    drawBlade3D(bladeR.x, bladeR.y, bRx, bRy, -bladeSpin + 0.39, item.stage === 'shred');
    ctx.restore();

    /* ---- STAGE 01: IDENTIFY ---- */
    if (item.stage === 'identify') {
      var sweep = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(sec * 4.2);
      var grad = ctx.createLinearGradient(sensor.x, sensor.y, pileX + pileW * 0.5, pileY + pileH);
      grad.addColorStop(0, 'rgba(233, 231, 120, 0.55)');
      grad.addColorStop(0.65, 'rgba(233, 231, 120, 0.22)');
      grad.addColorStop(1, 'rgba(220, 80, 0, 0.10)');
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sensor.x, sensor.y);
      ctx.lineTo(pileX + pileW * 0.04, pileY + pileH * (0.1 + sweep * 0.15));
      ctx.lineTo(pileX + pileW * 1.02, pileY + pileH * 1.02);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      var scanT = reducedMotion ? 0.55 : (sec * 0.9) % 1;
      ctx.strokeStyle = 'rgba(233, 231, 120, 0.96)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lerp(sensor.x, pileX + pileW * 0.04, scanT), lerp(sensor.y, pileY + pileH * 0.18, scanT));
      ctx.lineTo(lerp(sensor.x, pileX + pileW * 1.02, scanT), lerp(sensor.y, pileY + pileH * 1.02, scanT));
      ctx.stroke();

      ctx.fillStyle = '#e9e778';
      ctx.beginPath();
      ctx.arc(sensor.x, sensor.y, Math.max(3, bot.w * 0.011), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p > 0.22 || reducedMotion) {
        var lockA = reducedMotion ? 1 : clamp((p - 0.22) / 0.24, 0, 1);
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
        ctx.fillStyle = 'rgba(16, 9, 4, 0.88)';
        ctx.fillRect(lx, ly, tw + 14, tagFont + 8);
        ctx.fillStyle = '#e9e778';
        ctx.fillText(label, lx + 7, ly + tagFont + 1);
        ctx.restore();
      }
    }

    /* ---- STAGE 02: PLAN ---- */
    if (item.stage === 'plan') {
      drawCornerBrackets(pileX, pileY, pileW, pileH, Math.max(12, cw * 0.018), '#e9e778', 0.85, 1.0);
      var routeStartX = bot.x + bot.w * 0.14;
      var routeEndX = pileX + pileW * 0.86;
      var routeY = ch * 0.87;
      var prog = reducedMotion ? 1 : easeOutCubic(clamp(p / 0.72, 0, 1));
      var curEndX = lerp(routeStartX, routeEndX, prog);

      ctx.save();
      ctx.strokeStyle = '#dc5000';
      ctx.lineWidth = Math.max(2.6, cw * 0.0028);
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = reducedMotion ? 0 : sec * 34;
      ctx.beginPath();
      ctx.moveTo(routeStartX, routeY);
      ctx.lineTo(curEndX, routeY);
      ctx.stroke();
      ctx.setLineDash([]);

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
      ctx.restore();
    }

    /* ---- STAGE 03: COLLECT ---- */
    if (item.stage === 'collect') {
      if (p < 0.78 && !reducedMotion) {
        ctx.save();
        for (var d = 0; d < dustPuffs.length; d++) {
          var dp = dustPuffs[d];
          var age = (sec * 1.8 + dp.phase) % 1;
          var dx = bot.x + bot.w * 0.80 + age * bot.w * 0.28;
          var dy = trackB.y - age * ch * dp.driftY;
          ctx.fillStyle = 'rgba(202, 168, 92, ' + ((1 - age) * 0.26).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(dx, dy, dp.size * pScale * (0.6 + age * 1.1), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!reducedMotion) {
        drawBrushBlur(brushU.x, brushU.y, bot.w * 0.045, bot.h * 0.11, sec, -18, '#ffffff', 0.48);
        drawBrushBlur(brushL.x, brushL.y, bot.w * 0.045, bot.h * 0.11, sec, 18, '#ffffff', 0.48);
      }

      ctx.save();
      for (var li = 0; li < intakeLeaves.length; li++) {
        var lf = intakeLeaves[li];
        var lp = reducedMotion
          ? 0.5
          : clamp((p - 0.54 + (li / intakeLeaves.length) * 0.24) / 0.34, 0, 1);
        var startX = pileX + pileW * 0.5 + lf.offsetX * cw;
        var startY = ch * 0.81 + lf.offsetY * ch;
        var lx = lerp(startX, intake.x, easeInOut(lp));
        var ly = lerp(startY, intake.y - Math.sin(lp * Math.PI) * bot.h * 0.16, lp);
        var lAlpha = lp >= 0.99 ? 0 : (1 - lp * 0.5);
        if (lAlpha > 0.02) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(lf.seed + lp * lf.spin * 2);
          ctx.globalAlpha = lAlpha;
          ctx.fillStyle = lf.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, lf.size * pScale * (1 - lp * 0.38), lf.size * pScale * 0.46 * (1 - lp * 0.38), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    /* ---- STAGE 04: SHRED ---- */
    if (item.stage === 'shred') {
      drawFibrousPuree(bot, lerp(0.14, 0.46, p), 0.0);

      /* Redraw blades crisp over rising dry shred bed so teeth read clearly */
      ctx.save();
      traceChamberQuad(bot);
      ctx.clip();
      drawBlade3D(bladeL.x, bladeL.y, bRx, bRy, bladeSpin, true);
      drawBlade3D(bladeR.x, bladeR.y, bRx, bRy, -bladeSpin + 0.39, true);

      var cp = ANCHORS.chamberPoly;
      var cMidX = lerp(bladeL.x, pt(bot, cp[1]).x, 0.24);
      var cMidY = (bladeL.y + bladeR.y) * 0.5;
      var rx = (pt(bot, cp[1]).x - pt(bot, cp[0]).x) * 0.40;
      var ry = (pt(bot, cp[3]).y - pt(bot, cp[0]).y) * 0.42;
      for (var si = 0; si < chamberShreds.length; si++) {
        var sh = chamberShreds[si];
        var ang = sh.angle + (reducedMotion ? 0 : sec * sh.speed);
        var sx = cMidX + Math.cos(ang) * rx * sh.radius * 0.72;
        var sy = cMidY + Math.sin(ang * 1.3 + sh.phase) * ry * sh.radius * 0.85;
        var sSz = Math.max(1.8, sh.size * pScale);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang * 2);
        ctx.fillStyle = sh.color;
        ctx.globalAlpha = 0.94;
        ctx.fillRect(-sSz * 0.55, -sSz * 0.24, sSz * 1.1, sSz * 0.48);
        ctx.restore();
      }
      ctx.restore();
    }

    /* ---- STAGE 05: PULP (Light Mist -> Thick Matte Non-Liquid Fibrous Mash) ---- */
    if (item.stage === 'pulp') {
      var greenMix = reducedMotion ? 0.88 : easeOutCubic(clamp(p / 0.84, 0, 1));
      drawFibrousPuree(bot, 0.48, greenMix);

      ctx.save();
      traceChamberQuad(bot);
      ctx.clip();
      var floorY = lerp(pt(bot, ANCHORS.chamberPoly[3]).y, pt(bot, ANCHORS.chamberPoly[2]).y, 0.72) - 4;
      for (var ni = 0; ni < ANCHORS.nozzles.length; ni++) {
        var nz = pt(bot, ANCHORS.nozzles[ni]);
        var coneW = bot.w * 0.036;
        var mGrad = ctx.createLinearGradient(nz.x, nz.y, nz.x, floorY);
        mGrad.addColorStop(0, 'rgba(195, 238, 252, 0.65)');
        mGrad.addColorStop(0.65, 'rgba(155, 224, 245, 0.22)');
        mGrad.addColorStop(1, 'rgba(155, 224, 245, 0.02)');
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
        var mx = mnz.x + md.spread * bot.w * 0.038 * mp;
        var my = lerp(mnz.y, floorY, mp);
        ctx.fillStyle = 'rgba(225, 248, 255, ' + ((1 - mp * 0.72) * 0.76).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(0.8, md.size * pScale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* ---- STAGE 06: DISCHARGE (Solid Extruded Fibrous Compost Clumps & Matte Pile) ---- */
    if (item.stage === 'discharge') {
      drawFibrousPuree(bot, lerp(0.48, 0.16, p), 1.0);

      var groundY = ch * 0.87;
      var moundBuild = reducedMotion ? 1 : easeOutCubic(clamp(p / 0.85, 0, 1));
      var moundCX = chute.x + cw * 0.14;
      var moundRX = cw * (0.042 + 0.072 * moundBuild);
      var moundRY = ch * (0.018 + 0.044 * moundBuild);

      /* Matte coarse textured compost mound with ground contact shadow & fiber crumbs */
      ctx.save();
      ctx.fillStyle = 'rgba(18, 14, 6, 0.36)';
      ctx.beginPath();
      ctx.ellipse(moundCX, groundY + 4, moundRX * 1.12, moundRY * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      var mg = ctx.createLinearGradient(moundCX, groundY - moundRY * 1.2, moundCX, groundY + 4);
      mg.addColorStop(0, '#789b44');
      mg.addColorStop(0.55, '#597834');
      mg.addColorStop(1, '#394c22');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(moundCX - moundRX, groundY + 3);
      ctx.bezierCurveTo(
        moundCX - moundRX * 0.76, groundY - moundRY * 0.68,
        moundCX - moundRX * 0.40, groundY - moundRY * 1.14,
        moundCX - moundRX * 0.10, groundY - moundRY * 0.96
      );
      ctx.bezierCurveTo(
        moundCX + moundRX * 0.14, groundY - moundRY * 1.28,
        moundCX + moundRX * 0.50, groundY - moundRY * 0.90,
        moundCX + moundRX * 0.74, groundY - moundRY * 0.46
      );
      ctx.quadraticCurveTo(moundCX + moundRX * 0.92, groundY - moundRY * 0.14, moundCX + moundRX, groundY + 3);
      ctx.quadraticCurveTo(moundCX, groundY + moundRY * 0.30, moundCX - moundRX, groundY + 3);
      ctx.closePath();
      ctx.fill();

      for (var fi = 0; fi < 36; fi++) {
        var fu = (fi / 35) * 2 - 1;
        var fx = moundCX + fu * moundRX * 0.80;
        var fh = Math.max(0.14, 1 - fu * fu);
        var fy = groundY - fh * moundRY * (0.20 + ((fi * 17) % 10) * 0.072);
        var fr = Math.max(1.4, (2.2 + (fi % 4) * 1.0) * pScale);
        var fcol = fi % 4 === 0 ? '#a1be64' : (fi % 3 === 0 ? '#415524' : (fi % 2 === 0 ? '#7c622c' : '#65853b'));
        drawClump(fx, fy, fr, (fi % 5 - 2) * 0.4, fcol);
      }
      ctx.restore();

      /* Parabolic stream of solid extruded fibrous compost pellets tumbling from chute */
      for (var pi = 0; pi < pulpClumps.length; pi++) {
        var pc = pulpClumps[pi];
        var pp = reducedMotion ? pc.phase : (sec * 1.25 + pc.phase) % 1;
        var vx = cw * 0.175 * pc.vxFactor;
        var vy = -ch * 0.08 * pc.vyFactor;
        var grav = ch * 0.62;
        var px = chute.x + vx * pp;
        var py = chute.y + vy * pp + 0.5 * grav * pp * pp;
        if (py > groundY + 2) continue;
        var cSz = Math.max(1.6, pc.size * pScale);
        var cCol = pc.shade > 0.62 ? '#7ea046' : (pc.shade > 0.30 ? '#5c7c34' : '#7a622e');
        drawClump(px, py, cSz, pc.rot + pp * pc.spin, cCol);
      }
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
      { threshold: 0.35 }
    ).observe(demo);
  } else if (!reducedMotion) {
    inView = true;
    startPlayback(true);
  }
})();
