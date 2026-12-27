/* =====================================================================
   PyroGuard Forest Bot — Deterministic 6-Stage 2D Engineering Cutaway
   Timeline: 0.0s – 14.0s · Contact-Locked Leaf Sweeping · NO rear tube
   Pure renderAt(t): leaves are NEVER absorbed before the front rotary
   brushes physically reach the leaf pile; backward scrubbing & Replay
   reset 100% of state cleanly.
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

  /* Geometry constants matching index.html SVG coordinates:
     - Leaf pile spans x = 126 (left edge) .. 304 (right edge)
     - Robot front white brushes centered at cx = 520, radius = 28
       => front brush contact tip at rest (robX = 0) is x = 492 */
  var BRUSH_REST_TIP_X = 492;
  var PILE_RIGHT_X = 304;
  var PILE_LEFT_X = 126;

  var STAGES_EN = [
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
      end: 7.4,
      snap: 6.15,
      status: 'STAGE 03 / 06 · COLLECT',
      title: 'Drive into contact & sweep leaves inward',
      desc: 'Tracked treads carry the robot all the way to the pile first — leaves stay intact on the ground until the spinning full-height front white brushes reach them and lift them into the intake.',
      lbl: 'Subsystem · Tracked Intake',
      val: 'Dual-layer symmetric tracks + full-height front/rear brush assemblies; intake activates strictly upon brush contact.'
    },
    {
      id: 'shred',
      label: 'Shred',
      start: 7.4,
      end: 9.6,
      snap: 8.5,
      status: 'STAGE 04 / 06 · SHRED',
      title: 'Interior cutaway: dual 8-tooth shredding chamber',
      desc: 'Dry amber leaves swept through the intake pass between counter-rotating dual 8-tooth alloy blades inside the bright 6061 aluminum chamber, breaking into smaller dry fragments.',
      lbl: 'Subsystem · Shredding Chamber',
      val: 'Cutaway reveals continuous transfer of collected leaf material into the counter-rotating blade chamber.'
    },
    {
      id: 'pulp',
      label: 'Pulp',
      start: 9.6,
      end: 11.6,
      snap: 10.6,
      status: 'STAGE 05 / 06 · PULP',
      title: 'Overhead 3-nozzle mist moistens shredded leaves',
      desc: 'Three fine water-mist nozzles blend moisture into the dry shredded fragments, shifting the material visually from dry amber shreds into cohesive moist olive-green leaf puree.',
      lbl: 'Subsystem · Moisture Blending',
      val: 'Accelerated decomposition of moistened puree is an engineering objective requiring multi-season field validation.'
    },
    {
      id: 'discharge',
      label: 'Discharge',
      start: 11.6,
      end: 14.0,
      snap: 13.1,
      status: 'STAGE 06 / 06 · DISCHARGE',
      title: 'Rear-bottom underbody puree discharge',
      desc: 'Moist olive-green puree pours continuously from beneath the rear section of the chassis onto the loamy brown forest floor—no external rear tube—leaving a clear before-and-after strip.',
      lbl: 'Outcome · Objective Only',
      val: 'Reduces loose dry surface fuel on the cleared path. Not finished compost and does not guarantee prevention of all wildfires.'
    }
  ];

  var STAGES_ZH = [
    {
      id: 'identify',
      label: '识别',
      start: 0.0,
      end: 2.2,
      snap: 1.4,
      status: '阶段 01 / 06 · 识别',
      title: '识别林地表面干燥枯叶堆积',
      desc: '前置小型光学相机扫描林地表面，框选机器人前方堆积的干燥枯叶区域。',
      lbl: '子系统 · 视觉识别（模拟）',
      val: 'YOLOv11 检测目标（项目汇报评估 >90%；户外光照测试方案待完整公布）。'
    },
    {
      id: 'plan',
      label: '规划',
      start: 2.2,
      end: 4.2,
      snap: 3.4,
      status: '阶段 02 / 06 · 规划',
      title: '规划短距离接近路线',
      desc: '虚线从机器人前部滚刷直接连接至枯叶堆边缘；左上角概念小地图示意在障碍间选择较短路径。',
      lbl: '子系统 · 路径规划',
      val: '示意性局部路径规划（概念小地图；并非实时 GPS/北斗集群遥测）。'
    },
    {
      id: 'collect',
      label: '收集',
      start: 4.2,
      end: 7.4,
      snap: 6.15,
      status: '阶段 03 / 06 · 收集',
      title: '行驶接触后将枯叶扫入机体',
      desc: '履带首先将机器人稳步送至叶堆前——在全高前置白色滚刷物理接触叶堆之前，枯叶保持原位不被提前吸入。',
      lbl: '子系统 · 履带与滚刷吸入',
      val: '双层对称履带 + 前后全高滚刷机构；仅在滚刷真正触碰叶堆时启动扫入。'
    },
    {
      id: 'shred',
      label: '粉碎',
      start: 7.4,
      end: 9.6,
      snap: 8.5,
      status: '阶段 04 / 06 · 粉碎',
      title: '内部剖面：双 8 齿粉碎腔',
      desc: '扫入的干燥琥珀色枯叶进入明亮的 6061 铝合金腔体，经双 8 齿对转合金刀盘切割为细小干碎屑。',
      lbl: '子系统 · 粉碎腔体',
      val: '剖面动画展示收集到的枯叶如何连续送入对转刀盘粉碎腔。'
    },
    {
      id: 'pulp',
      label: '润浆',
      start: 9.6,
      end: 11.6,
      snap: 10.6,
      status: '阶段 05 / 06 · 润浆',
      title: '顶部三喷嘴水雾润湿碎屑',
      desc: '顶部三个细雾喷嘴向干燥碎屑均匀混入水分，使物料从干琥珀色碎屑转化为粘合的湿润橄榄绿叶泥。',
      lbl: '子系统 · 喷雾润湿',
      val: '加速湿润叶泥自然腐解属于工程目标，仍需多季节实地验证。'
    },
    {
      id: 'discharge',
      label: '排料',
      start: 11.6,
      end: 14.0,
      snap: 13.1,
      status: '阶段 06 / 06 · 排料',
      title: '车体后下部底排湿润叶泥',
      desc: '湿润橄榄绿叶泥从底盘后部下方直接排落至深棕色林地土壤上——无外置尾管——形成清晰的前后对比带。',
      lbl: '结果 · 仅作目标说明',
      val: '可减少清理路径上的松散干燥可燃物。并非成品堆肥，亦不能保证预防所有山火。'
    }
  ];

  var I18N_PG = {
    en: {
      pause: 'Pause animation',
      playAgain: 'Play again',
      resume: 'Resume animation',
      play: 'Play animation',
      of: ' of '
    },
    zh: {
      pause: '暂停动画',
      playAgain: '再看一遍',
      resume: '继续动画',
      play: '播放动画',
      of: ' / '
    }
  };

  function getLang() { return window.__PG_LANG === 'zh' ? 'zh' : 'en'; }
  var STAGES = getLang() === 'zh' ? STAGES_ZH : STAGES_EN;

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
  var pileClipRect = $('pg-pile-clip-rect');
  var pileLeaves = [].slice.call(card.querySelectorAll('[data-pile-leaf]')).map(function (el) {
    return {
      el: el,
      x: parseFloat(el.getAttribute('data-lx')) || 215,
      y: parseFloat(el.getAttribute('data-ly')) || 325
    };
  });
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
  var topoParallax = $('pg-topo-parallax');
  var scanBeam = $('pg-scan-beam');
  var mistDrops = $('pg-mist-drops');

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function easeOut(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }
  function easeIn(x) { var c = clamp(x, 0, 1); return c * c; }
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
    if (!reducedMotion && titleEl && descEl) {
      titleEl.classList.remove('pg-copy-enter');
      descEl.classList.remove('pg-copy-enter');
      void titleEl.offsetWidth;
      titleEl.classList.add('pg-copy-enter');
      descEl.classList.add('pg-copy-enter');
    }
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
      scrubber.setAttribute('aria-valuetext', STAGES[idx].label + ', ' + fmtTime(t) + I18N_PG[getLang()].of + fmtTime(TOTAL));
    }
    if (timeEl) timeEl.textContent = fmtTime(t) + ' / ' + fmtTime(TOTAL);

    /* Robot horizontal translation (faces LEFT toward leaf pile on left):
       - 0.00 – 4.20s (Identify & Plan): parked at robX = 0 (brushTipX = 492)
       - 4.20 – 5.25s (Approach): rolls LEFT from 0 -> -188 (brushTipX: 492 -> 304, exact pile right edge!)
       - 5.25 – 7.40s (Sweep through pile): rolls LEFT from -188 -> -366 (brushTipX: 304 -> 126, entire pile!)
       - 7.40 – 11.60s (Shred & Pulp): gentle creep -366 -> -376
       - 11.60 – 14.00s (Discharge): rolls further left -376 -> -416, laying moist olive-green band behind rear hatch */
    var approachP = easeIO((t - 4.2) / 1.05);
    var sweepP = easeIO((t - 5.25) / 2.15);
    var midP = easeIO((t - 7.4) / 4.2);
    var disP = easeIO((t - 11.6) / 2.2);
    var robX = -(approachP * 188 + sweepP * 178 + midP * 10 + disP * 40);
    var brushTipX = BRUSH_REST_TIP_X + robX;

    if (robot) robot.setAttribute('transform', 'translate(' + robX.toFixed(1) + ',0)');

    /* Tread lug motion strictly proportional to robot displacement */
    var treadShift = (-robX * 1.45) % 24;
    if (treadTop) treadTop.setAttribute('transform', 'translate(' + treadShift.toFixed(1) + ',0)');
    if (treadBot) treadBot.setAttribute('transform', 'translate(' + (-treadShift).toFixed(1) + ',0)');

    /* Brush rotation (spins up as robot begins driving into the pile) */
    var brushAngle = 0;
    if (t >= 4.2) {
      brushAngle = ((t - 4.2) * 340) % 360;
    }
    brushes.forEach(function (g, i) {
      var dir = i % 2 === 0 ? -1 : 1;
      var cx = g.getAttribute('data-cx');
      var cy = g.getAttribute('data-cy');
      g.setAttribute('transform', 'rotate(' + (brushAngle * dir).toFixed(1) + ' ' + cx + ' ' + cy + ')');
    });

    /* Stage 01: Identify scan cone & box (0.0 – 2.2s, fades softly before contact) */
    var scanOp = t < 2.4 ? easeOut(t / 0.55) : (t < 4.5 ? Math.max(0, 1 - (t - 2.4) / 1.8) * 0.7 : 0);
    if (scanCone) {
      scanCone.setAttribute('opacity', scanOp.toFixed(3));
      scanCone.setAttribute('transform', 'translate(' + robX.toFixed(1) + ',0)');
    }
    if (detectBox) {
      var boxOp = (t >= 0.45 && t < 5.25) ? easeOut((t - 0.45) / 0.4) * (t < 4.55 ? 1 : Math.max(0, 1 - (t - 4.55) / 0.7)) : 0;
      detectBox.setAttribute('opacity', boxOp.toFixed(3));
    }

    /* Stage 02: Route line connects FRONT brush tip directly to leaf pile right edge, shortening cleanly on approach */
    var routeGap = Math.max(0, brushTipX - 298);
    var routeOp = (t >= 2.2 && routeGap > 10)
      ? easeOut((t - 2.2) / 0.4) * clamp((routeGap - 10) / 36, 0, 1)
      : 0;
    if (routeLine) {
      routeLine.setAttribute('x1', brushTipX.toFixed(1));
      routeLine.setAttribute('x2', '298');
      routeLine.setAttribute('stroke-dashoffset', String(((t * -44) % 24).toFixed(1)));
      routeLine.setAttribute('opacity', routeOp.toFixed(3));
    }
    if (routeDist) {
      routeDist.setAttribute('x', ((brushTipX + 298) / 2).toFixed(1));
      routeDist.setAttribute('opacity', (routeOp * clamp((routeGap - 45) / 40, 0, 1)).toFixed(3));
    }
    if (miniMap) {
      var mmOp = (t >= 2.2 && t < 5.2) ? easeOut((t - 2.2) / 0.35) * (t < 4.4 ? 1 : Math.max(0, 1 - (t - 4.4) / 0.8)) : 0;
      miniMap.setAttribute('opacity', mmOp.toFixed(3));
      if (miniDot) {
        var mp = easeIO((t - 2.5) / 1.4);
        miniDot.setAttribute('cx', (118 - mp * 78).toFixed(1));
        miniDot.setAttribute('cy', (64 - Math.sin(mp * Math.PI) * 14).toFixed(1));
      }
    }

    /* CONTACT-LOCKED LEAF PILE ABSORPTION:
       1) Base mound clip stays full width (x: 115..315) until brushTipX reaches the pile.
          Once the brush enters the pile, the clip seam tucks cleanly behind the opaque white brush center (+20px)! */
    if (pileClipRect) {
      var clipRight = clamp(brushTipX + 20, 115, 315);
      var clipW = Math.max(0, clipRight - 115);
      pileClipRect.setAttribute('width', clipW.toFixed(1));
    }

    /* 2) Each individual autumn leaf remains 100% motionless on the ground until brushTipX reaches (leaf.x + 12).
          Only upon real contact does that leaf lift into the spinning front white brushes and enter the intake! */
    for (var li = 0; li < pileLeaves.length; li++) {
      var lf = pileLeaves[li];
      var contactDist = (lf.x + 12) - brushTipX;
      if (contactDist <= 0) {
        lf.el.setAttribute('transform', '');
        lf.el.setAttribute('opacity', '1');
      } else {
        var lp = clamp(contactDist / 44, 0, 1);
        var liftX = lp * 40;
        var liftY = -Math.sin(lp * Math.PI * 0.72) * 32 - lp * 22;
        var rot = lp * -55;
        var lop = Math.max(0, 1 - easeIn((lp - 0.18) / 0.82));
        lf.el.setAttribute(
          'transform',
          'translate(' + liftX.toFixed(1) + ',' + liftY.toFixed(1) + ') rotate(' + rot.toFixed(1) + ' ' + lf.x + ' ' + lf.y + ')'
        );
        lf.el.setAttribute('opacity', lop.toFixed(3));
      }
    }

    /* 3) Robot-attached intake sweeping stream ONLY appears while the front brush is actively sweeping through the pile! */
    var inPile = brushTipX <= PILE_RIGHT_X + 2 && brushTipX >= PILE_LEFT_X - 18;
    var intakeEnv = 0;
    if (inPile) {
      var enterF = clamp((PILE_RIGHT_X + 2 - brushTipX) / 22, 0, 1);
      var exitF = clamp((brushTipX - (PILE_LEFT_X - 18)) / 24, 0, 1);
      intakeEnv = Math.min(enterF, exitF);
    }
    if (intakeStream) {
      intakeStream.setAttribute('opacity', intakeEnv.toFixed(3));
      var flow = ((t * 48) % 24) - 8;
      intakeStream.setAttribute('transform', 'translate(' + flow.toFixed(1) + ',' + (-flow * 0.45).toFixed(1) + ')');
    }

    /* Smooth exterior-to-cutaway transition: stays closed during approach, glides open once leaves enter intake */
    var cutawayP = easeIO((t - 5.45) / 1.2);
    if (outerCover) {
      outerCover.setAttribute('opacity', (1 - cutawayP).toFixed(3));
      outerCover.setAttribute('transform', 'translate(0,' + (-cutawayP * 28).toFixed(1) + ')');
    }

    /* Counter-rotating dual 8-tooth shredder blades inside bright aluminum chamber */
    var bladeSpin = t >= 6.4 ? ((t - 6.4) * 195) % 360 : 0;
    if (bladeA) bladeA.setAttribute('transform', 'rotate(' + bladeSpin.toFixed(1) + ' 595 268)');
    if (bladeB) bladeB.setAttribute('transform', 'rotate(' + (-bladeSpin * 1.05 + 18).toFixed(1) + ' 643 268)');

    /* Dry shredded amber fragments inside chamber (only appear AFTER leaves have been collected inside!) */
    var dryShredOp = 0;
    if (t >= 6.8 && t < 11.0) {
      dryShredOp = easeOut((t - 6.8) / 0.55);
      if (t > 9.7) dryShredOp *= Math.max(0, 1 - (t - 9.7) / 1.25);
    }
    if (dryShreds) {
      dryShreds.setAttribute('opacity', dryShredOp.toFixed(3));
      dryShreds.setAttribute('transform', 'translate(' + (Math.sin(t * 7) * 3).toFixed(1) + ',' + (Math.cos(t * 9) * 2.5).toFixed(1) + ')');
    }

    /* Overhead 3-nozzle water mist cones (9.5 – 11.8s) */
    var mistOp = (t >= 9.5 && t < 11.8) ? easeOut((t - 9.5) / 0.35) * (t < 11.2 ? 1 : Math.max(0, 1 - (t - 11.2) / 0.6)) : 0;
    if (mistRail) mistRail.setAttribute('opacity', mistOp.toFixed(3));

    /* Cohesive moist olive-green leaf puree pool inside chamber (9.7 – 14.0s) */
    var pulpFill = easeOut((t - 9.7) / 1.1);
    var pulpDrain = easeIO((t - 11.8) / 2.2) * 0.24;
    if (wetPulpPool) {
      var scaleY = Math.max(0, pulpFill - pulpDrain);
      wetPulpPool.setAttribute('opacity', (scaleY > 0.02 ? 1 : 0).toFixed(3));
      wetPulpPool.setAttribute('transform', 'translate(658,314) scale(1,' + Math.max(0.05, scaleY).toFixed(3) + ') translate(-658,-314)');
    }

    /* Continuous rear-bottom underbody puree pour (NO rear tube, flush from chassis underside to soil!) */
    var pourP = (t >= 11.55) ? easeOut((t - 11.55) / 0.35) : 0;
    if (underPour) {
      underPour.setAttribute('opacity', pourP.toFixed(3));
      var pulseW = 1 + Math.sin(t * 14) * 0.06;
      underPour.setAttribute('transform', 'translate(696,324) scale(' + pulseW.toFixed(3) + ',1) translate(-696,-324)');
    }

    /* Ground cleared dry strip grows STRICTLY behind the front brush as it sweeps across x = 304 -> 126 */
    var clearedLeft = clamp(brushTipX, PILE_LEFT_X - 4, PILE_RIGHT_X);
    var clearedW = Math.max(0, PILE_RIGHT_X - clearedLeft);
    if (groundCleared) {
      groundCleared.setAttribute('x', clearedLeft.toFixed(1));
      groundCleared.setAttribute('width', clearedW.toFixed(1));
      groundCleared.setAttribute('opacity', (clearedW > 6 ? 1 : 0).toFixed(3));
    }

    /* Ground moist puree strip trails behind rear-bottom underbody pour slot (x = 690 + robX) */
    var pourX = 692 + robX;
    var afterLen = easeOut((t - 11.65) / 2.1) * 165;
    if (groundAfter) {
      groundAfter.setAttribute('x', pourX.toFixed(1));
      groundAfter.setAttribute('width', afterLen.toFixed(1));
      groundAfter.setAttribute('opacity', (afterLen > 4 ? 0.98 : 0).toFixed(3));
    }

    if (beforeAfterTag) {
      beforeAfterTag.setAttribute('opacity', (t >= 12.0 ? easeOut((t - 12.0) / 0.5) : 0).toFixed(3));
    }

    /* Additive 2.5D backdrop parallax (distant topo & conifer layer trails robot motion) */
    if (topoParallax && !reducedMotion) {
      topoParallax.setAttribute('transform', 'translate(' + (-robX * 0.08).toFixed(2) + ',0)');
    }

    /* Additive Stage 01 sweeping optical scan beam (0.0 – 2.2s) */
    if (scanBeam) {
      if (t >= 0.0 && t <= 2.25 && !reducedMotion) {
        var bp = 0.5 - 0.5 * Math.cos(((t / 1.1) % 2) * Math.PI);
        var bx = 292 - bp * 166;
        var by = 340 - bp * 58;
        var bOp = Math.min(1, t / 0.25) * (t > 1.9 ? clamp((2.25 - t) / 0.35, 0, 1) : 1) * 0.9;
        scanBeam.setAttribute('x1', (534 + robX).toFixed(1));
        scanBeam.setAttribute('y1', '218');
        scanBeam.setAttribute('x2', bx.toFixed(1));
        scanBeam.setAttribute('y2', by.toFixed(1));
        scanBeam.setAttribute('opacity', bOp.toFixed(3));
      } else {
        scanBeam.setAttribute('opacity', '0');
      }
    }

    /* Additive Stage 05 falling mist droplets drifting beneath the 3 nozzles (9.5 – 11.8s) */
    if (mistDrops) {
      if (t >= 9.5 && t < 11.8 && mistOp > 0.01) {
        mistDrops.setAttribute('opacity', (mistOp * 0.95).toFixed(3));
        var dropChildren = mistDrops.children;
        for (var mi = 0; mi < dropChildren.length; mi++) {
          var phase = ((t - 9.5) * 1.85 + mi * 0.27) % 1;
          var dy = reducedMotion ? (mi % 3) * 14 : phase * 52;
          var dop = reducedMotion ? 0.65 : Math.sin(phase * Math.PI);
          dropChildren[mi].setAttribute('transform', 'translate(0,' + dy.toFixed(1) + ')');
          dropChildren[mi].setAttribute('opacity', dop.toFixed(3));
        }
      } else {
        mistDrops.setAttribute('opacity', '0');
      }
    }
  }

  function setPlayLabel() {
    if (!playBtn) return;
    var dict = I18N_PG[getLang()];
    if (playing) playBtn.textContent = dict.pause;
    else if (t >= TOTAL - 0.05) playBtn.textContent = dict.playAgain;
    else if (t > 0.05) playBtn.textContent = dict.resume;
    else playBtn.textContent = dict.play;
  }

  window.addEventListener('langchange', function () {
    STAGES = getLang() === 'zh' ? STAGES_ZH : STAGES_EN;
    currentIdx = -1;
    setPlayLabel();
    renderAt(t);
  });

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

  renderAt(reducedMotion ? STAGES[5].snap : STAGES[0].snap);

  if ('IntersectionObserver' in window && !reducedMotion) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView && !userPaused && !playing && !document.hidden) {
        start(t >= TOTAL - 0.05);
      } else if (!inView && (playing || holdTimer)) {
        stopLoop();
      }
    }, { threshold: 0.2 }).observe(card);
  }
})();
