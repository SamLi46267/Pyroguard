/* =====================================================================
   PyroGuard Forest Bot — Bilingual EN / 简体中文 Switcher (English Default)
   Snapshot-reversible DOM localization preserving all motion & flipper wrappers.
   Note: PyroGuard team member Romanized names are preserved verbatim in ZH mode
   because Chinese character names are not verified in the repository.
   ===================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'pyroguard-lang';
  var stored = '';
  try { stored = window.localStorage.getItem(STORAGE_KEY) || ''; } catch (_) { stored = ''; }
  var initialLang = stored === 'zh' ? 'zh' : 'en';
  window.__PG_LANG = initialLang;

  var origText = new Map();
  var origHtml = new Map();
  var origAttr = new Map();

  function rememberText(el) {
    if (el && !origText.has(el)) origText.set(el, el.textContent);
  }
  function rememberHtml(el) {
    if (el && !origHtml.has(el)) origHtml.set(el, el.innerHTML);
  }
  function rememberAttr(el, name) {
    if (!el) return;
    var map = origAttr.get(el);
    if (!map) { map = {}; origAttr.set(el, map); }
    if (!(name in map)) map[name] = el.getAttribute(name);
  }

  function setText(sel, val, isZh) {
    var el = document.querySelector(sel);
    if (!el) return;
    rememberText(el);
    el.textContent = isZh ? val : origText.get(el);
  }
  function setHtml(sel, val, isZh) {
    var el = document.querySelector(sel);
    if (!el) return;
    rememberHtml(el);
    el.innerHTML = isZh ? val : origHtml.get(el);
  }
  function setAllText(sel, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      rememberText(els[i]);
      els[i].textContent = isZh ? list[i] : origText.get(els[i]);
    }
  }
  function setAllHtml(sel, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      rememberHtml(els[i]);
      els[i].innerHTML = isZh ? list[i] : origHtml.get(els[i]);
    }
  }
  function setAttr(sel, attr, val, isZh) {
    var el = document.querySelector(sel);
    if (!el) return;
    rememberAttr(el, attr);
    el.setAttribute(attr, isZh ? val : origAttr.get(el)[attr]);
  }
  function setAllAttr(sel, attr, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      rememberAttr(els[i], attr);
      els[i].setAttribute(attr, isZh ? list[i] : origAttr.get(els[i])[attr]);
    }
  }

  /* Safely update [data-flip] nodes whether called before or after main.js wraps them */
  function setFlipEl(el, zhText, isZh) {
    if (!el) return;
    if (!el.hasAttribute('data-orig-flip')) {
      var sr = el.querySelector('.sr-only');
      el.setAttribute('data-orig-flip', sr ? sr.textContent.trim() : el.textContent.trim());
    }
    var txt = isZh ? zhText : el.getAttribute('data-orig-flip');
    var srOnly = el.querySelector('.sr-only');
    var spans = el.querySelectorAll('.flipper__track > span');
    if (srOnly && spans.length >= 2) {
      srOnly.textContent = txt;
      spans[0].textContent = txt;
      spans[1].textContent = txt;
    } else {
      el.textContent = txt;
    }
  }
  function setFlipSel(sel, zhText, isZh) {
    setFlipEl(document.querySelector(sel), zhText, isZh);
  }
  function setAllFlip(sel, list, isZh) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length && i < list.length; i++) {
      setFlipEl(els[i], list[i], isZh);
    }
  }

  var ORIG_TITLE = document.title;
  var ZH_TITLE = 'PyroGuard 森林卫士 | 自主森林地表枯叶处理机器人原型';

  function applyLang(lang, emitEvent) {
    var isZh = lang === 'zh';
    window.__PG_LANG = lang;
    document.documentElement.lang = isZh ? 'zh-CN' : 'en';
    document.title = isZh ? ZH_TITLE : ORIG_TITLE;

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      var active = btn.getAttribute('data-lang-btn') === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    /* Header, skip link, aria labels & mobile drawer */
    setText('.skip-link', '跳至主要内容', isZh);
    setAttr('.brand', 'aria-label', 'PyroGuard 森林卫士首页', isZh);
    setAttr('.hdr__nav', 'aria-label', '主导航', isZh);
    setAllFlip('.hdr__nav .hdr__link', [
      '使命', '硬件', '流程', '历程', '影片', '荣誉', '媒体', '团队'
    ], isZh);
    setFlipSel('.hdr__cta', '联系我们', isZh);
    setAttr('#burger', 'aria-label', '打开导航菜单', isZh);
    setAttr('#drawer', 'aria-label', '站点导航', isZh);
    setAttr('#drawer-close', 'aria-label', '关闭导航菜单', isZh);
    setAttr('.drawer__links', 'aria-label', '移动端导航', isZh);
    setAllHtml('.drawer__links a', [
      '总览 <span>01</span>',
      '使命与背景 <span>02</span>',
      '硬件架构 <span>03</span>',
      '2D 剖面流程 <span>04</span>',
      '研发历程 <span>05</span>',
      '实地影片与验证 <span>06</span>',
      '荣誉与知识产权 <span>07</span>',
      '媒体报道 <span>08</span>',
      '研发团队 <span>09</span>',
      '联系我们 <span>10</span>'
    ], isZh);
    setText('.drawer__meta span', '中国 · 广东 · 广州', isZh);

    /* 01. Hero */
    setText('.hero__eyebrow', 'Maker Faire Guangzhou 2026 · 杰出创客奖', isZh);
    setAllText('.hero__h1 .line-mask > span', ['PYROGUARD', '森林卫士'], isZh);
    setAllText('.hero__tagline > span:last-child', ['守护青绿，护佑生命'], isZh);
    setText(
      '.hero__lead',
      '一款面向林地地表的自主履带式机器人原型，可在现场完成干燥枯叶的识别、收集、粉碎、喷雾润湿与底部排料——在人工难以抵达的区域削减局部地表可燃物堆积。',
      isZh
    );
    setFlipSel('.hero__actions .btn--primary', '探索 2D 剖面演示', isZh);
    setFlipSel('.hero__actions .btn--outline-dark', '查看硬件架构', isZh);
    setFlipSel('.hero__actions .btn--ghost-link', '荣誉与专利 →', isZh);
    setAttr('[data-hero-play]', 'aria-label', '跳转并播放 PyroGuard 户外实地演示影片', isZh);
    setHtml(
      '.hero__film-badge',
      '<span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>实地影片 · 4:59',
      isZh
    );
    setAttr('.hero__rail', 'aria-label', '系统目标与原型概览', isZh);
    setAllText('.hero__rail-item strong', ['~US$135', '双层履带', 'YOLOv11', '30° / 2h+'], isZh);
    setAllText('.hero__rail-item span', [
      '记录的原型造价估算*',
      '对称防倾覆底盘',
      '汇报评估目标 >90%',
      '爬坡与太阳能设计目标'
    ], isZh);
    setAttr('.hero__scroll-cue', 'aria-label', '向下滚动至使命背景', isZh);
    setText('.hero__scroll-cue > span:last-child', '向下滚动', isZh);

    /* 02. Mission & Wildfire Context */
    setText('#about .sec-eyebrow', '02 · 问题与使命', isZh);
    setAllHtml('#about-title .line-mask > span', ['在起火之前', '<em>削减地表干燥可燃物</em>'], isZh);
    setText(
      '#about .sec-lead',
      '堆积的干燥落叶与木质碎屑在林地表面及林缘交界带形成易燃层。PyroGuard 选择在现场直接进行机械处理，无需将枯叶运出陡峭地形。',
      isZh
    );
    setAttr('.wf-stats', 'aria-label', '经核实的山火统计数据', isZh);
    setAllText('.wf-stat strong', ['670 万公顷', '>37,000 英亩'], isZh);
    setAllText('.wf-stat span', [
      '2024 年全球热带原始森林损失创纪录——火灾史上首次贡献了接近 50% 的损失面积。',
      '2025 年 1 月洛杉矶县帕利塞兹与伊顿山火合计过火面积（造成 31 人遇难，>11,600 栋房屋损毁）。'
    ], isZh);
    setText(
      '.source-caption',
      '数据来源：世界资源研究所（WRI）/ 马里兰大学全球森林观察（2025 年 5 月）；加州州审计长报告 2025-114 及 CAL FIRE（2025 年 1 月山火，1 月 31 日控制）。早期草稿曾误引为 2024 年 / 60,000 英亩，此处已更正。',
      isZh
    );
    setText(
      '#about .mission-copy > p:not(.source-caption)',
      '极端大风、干旱、高温及人为火源共同驱动大型山火。PyroGuard 并不宣称单靠清叶即可杜绝所有山火，而是聚焦于一项明确的预防任务：在人力难以抵达的林地收集松散干燥叶堆，内部粉碎后混入水雾，再将湿润叶泥排回林地表面。',
      isZh
    );
    setHtml(
      '.scope-note',
      '<strong>生态说明：</strong>润湿粉碎后的干枯落叶可立即降低清理带上的松散干燥表面可燃物。至于通过加速自然腐解将其转化为堆肥，目前仍属于<strong>需要多季节实地验证的设计目标</strong>，而非已证实的成品堆肥结果。',
      isZh
    );
    setAllText('#about .diptych .media-tag', ['实地实拍照片', '工作室实拍照片'], isZh);
    setAllText('#about .diptych figcaption', [
      '采用全高白色滚刷的对称履带原型行驶于林地干燥落叶层上。',
      'FIRST 机器人竞赛（FRC）学生团队在工作室内联调视觉与硬件。'
    ], isZh);
    setAttr('.mission-spec-card', 'aria-label', '现场三阶段可燃物转化流程', isZh);
    setText('.mission-spec-card__eyebrow', '可燃物转化流程', isZh);
    setText('.mission-spec-card__badge', '现场原型循环', isZh);
    setAllText('.fuel-flow__step strong', ['干燥落叶层', '粉碎 + 三喷嘴水雾', '底部湿润叶泥'], isZh);
    setAllText('.fuel-flow__step small', ['松散表面可燃物', '双刀盘与雾化润湿', '贴地后下排料'], isZh);
    setAttr('.mission-spec-chips', 'aria-label', '已核实的原型硬件特征', isZh);
    setAllText('.mission-spec-chip', ['6061-T6 铝合金底盘', '全高双侧滚刷', '后下部底排料'], isZh);

    /* Kinetic Marquee (BOTH duplicate groups!) */
    var marqueeSpans = ['YOLOv11 视觉', '太阳能辅助', '底盘叶泥排料'];
    var marqueeEms = ['30° 爬坡履带', '6061 铝合金底盘', '守护青绿'];
    document.querySelectorAll('.marquee__group').forEach(function (grp) {
      var sp = grp.querySelectorAll('span');
      var em = grp.querySelectorAll('em');
      for (var i = 0; i < sp.length && i < marqueeSpans.length; i++) {
        rememberText(sp[i]);
        sp[i].textContent = isZh ? marqueeSpans[i] : origText.get(sp[i]);
      }
      for (var j = 0; j < em.length && j < marqueeEms.length; j++) {
        rememberText(em[j]);
        em[j].textContent = isZh ? marqueeEms[j] : origText.get(em[j]);
      }
    });

    /* 03. Hardware Dossier */
    setText('#advantages .sec-eyebrow', '03 · 硬件架构', isZh);
    setAllHtml('#hw-title .line-mask > span', ['四大集成', '<em>工程模块</em>'], isZh);
    setText(
      '#advantages .sec-lead',
      '点击各子系统查看其 Blender Cycles 三维渲染图（支持鼠标 3D 倾斜），并了解当前原型已实现部分与设计目标、待批专利之间的区别。',
      isZh
    );
    setAttr('.dossier__list', 'aria-label', 'PyroGuard 硬件子系统', isZh);
    setAllText('.dossier__num', [
      '01 · 移动底盘', '02 · 环境感知', '03 · 能源系统', '04 · 遥测架构'
    ], isZh);
    setAllHtml('.dossier__chip', [
      '<span class="dossier__chip-dot" aria-hidden="true"></span>30° 目标',
      '<span class="dossier__chip-dot" aria-hidden="true"></span>YOLOv11',
      '<span class="dossier__chip-dot" aria-hidden="true"></span>2h+ 太阳能',
      '<span class="dossier__chip-dot" aria-hidden="true"></span>北斗物联网'
    ], isZh);
    setAllText('.dossier__title', [
      '双层对称坦克履带',
      'YOLOv11 视觉与路径规划',
      '太阳能充电与雨天休眠',
      '北斗与物联网集群构想'
    ], isZh);
    setAllText('.dossier__desc', [
      '对称结构支持陡坡倾覆后双向行驶；目标爬坡角度达 30°（设计目标）。',
      '采用 YOLOv11 目标检测识别干燥叶堆，并将位置输入局部路径规划器。',
      '离网太阳能辅助供电概念，目标续航 2 小时以上并支持雨天低功耗休眠。',
      '规划中的物联网（IoT）平台，面向未来集群集成北斗定位与故障告警。'
    ], isZh);
    setAllAttr('[data-dossier-tab]', 'data-dossier-label-zh', [
      '模块 01 · 移动底盘',
      '模块 02 · 环境感知',
      '模块 03 · 能源系统',
      '模块 04 · 遥测架构'
    ], isZh);
    setText('.dossier__stage-head > span:last-child', '悬停倾斜 · 3D Cycles 渲染', isZh);
    setAllText('.dossier__card3d .media-tag', [
      '3D CAD / Cycles 渲染', '3D CAD / Cycles 渲染', '3D CAD / Cycles 渲染', '3D CAD / Cycles 渲染'
    ], isZh);
    setAllHtml('#ppanel-tracks .dossier__cap span', [
      '状态：<b>原型已演示 · 30° 耐久待测</b>',
      '知识产权：<b>实用新型专利申请中</b>'
    ], isZh);
    setAllHtml('#ppanel-vision .dossier__cap span', [
      '评估：<b>汇报目标 >90%（原始日志待补）</b>',
      '知识产权：<b>软件著作权申请中</b>'
    ], isZh);
    setAllHtml('#ppanel-solar .dossier__cap span', [
      '状态：<b>设计目标（多气象测试待进行）</b>',
      '续航：<b>太阳能辅助目标 2h+</b>'
    ], isZh);
    setAllHtml('#ppanel-iot .dossier__cap span', [
      '状态：<b>拟议的多机协同架构</b>',
      '目前已制成单机原型；集群尚未部署'
    ], isZh);

    /* 04. Flagship 6-Stage 2D Engineering Cutaway */
    setText('#how-it-works .sec-eyebrow', '04 · 交互式 2D 工程剖面演示', isZh);
    setAllHtml('#proc-title .line-mask > span', ['六个阶段连贯', '<em>一次作业循环</em>'], isZh);
    setText(
      '#how-it-works .sec-lead',
      '依据实际原型比例绘制——明亮的 6061 铝合金机身、前后全高对称白色滚刷与紫色支架、小型前置相机，以及无外置尾管的后下部底排湿润叶泥出口。',
      isZh
    );
    setAttr('#pg-demo', 'aria-label', 'PyroGuard 六阶段示意性处理剖面演示', isZh);
    setText('.pg-topbar__tag', '示意性工程剖面 · 模拟循环', isZh);

    /* SVG text labels inside #pg-demo */
    setText('#pg-demo .pg-add-scale text:last-of-type', '近似比例', isZh);
    setAllText('#pg-before-after text', ['已清理干带', '湿润叶泥层（前后对比）'], isZh);
    setText('#pg-detect-box text', '干燥枯叶堆 · 模拟', isZh);
    setText('#pg-route-dist', '短距离接近路线', isZh);
    setAllText('#pg-minimap text', ['概念路径小地图', '模拟局部路线'], isZh);
    setText('#pg-robot > text', '6061 铝合金腔体', isZh);
    setText('#pg-outer-cover text:last-of-type', '6061-T6 铝合金外壳', isZh);
    setText('.pg-svg > text', '底盘下部排料 · 无外置尾管', isZh);

    setText('#pg-replay', '重播', isZh);
    setAttr('.pg-steps', 'aria-label', '跳转至处理阶段', isZh);
    setAllText('.pg-step__lbl', ['识别', '规划', '收集', '粉碎', '润浆', '排料'], isZh);
    setText('label[for="pg-scrubber"]', '拖动剖面处理时间轴', isZh);
    setAllText('.pg-static__item strong', ['识别', '规划', '收集', '粉碎', '润浆', '排料'], isZh);
    setAllText('.pg-static__item p', [
      '前置光学相机框选机器人前方的干燥枯叶堆积区域。',
      '概念小地图规划出从前部滚刷到叶堆的短距离接近路线。',
      '全高双白色滚刷行驶接触叶堆后，将干叶扫入进料口。',
      '双 8 齿对转刀盘在明亮铝合金腔体内粉碎干燥枯叶。',
      '顶部三个雾化喷嘴将碎屑润湿为橄榄绿色叶泥。',
      '湿润叶泥从车体后下部排落至深棕色土壤（无外置尾管）。'
    ], isZh);
    setText('.pg-foot-note > span', '示意原型机械流程的概念剖面——加速腐解仍属于需经实地验证的设计目标。', isZh);
    setFlipSel('.pg-foot-note a', '观看户外实地演示原片 (4:59) →', isZh);

    /* 05. Engineering Journey */
    setText('#journey .sec-eyebrow', '05 · 研发历程', isZh);
    setAllHtml('#pj-title .line-mask > span', ['从早期构想到', '<em>林地规模化现实</em>'], isZh);
    setText(
      '#journey .sec-lead',
      'PyroGuard 的研发过程揭示了在崎岖林地中面对地形通过性、感知测试及硬件规模化成本时的现实权衡。',
      isZh
    );
    setAllText('.journey-item__step', ['阶段 01', '阶段 02', '阶段 03', '阶段 04', '阶段 05'], isZh);
    setAllText('.journey-item h3', [
      '空中方案与地面架构的取舍',
      '地形通过性与对称进料设计',
      '用于检测与路径规划的虚拟环境',
      '崎岖林地实地测试与结构改进',
      '商业化与规模化部署挑战'
    ], isZh);
    setAllText('.journey-item > div > p', [
      '早期头脑风暴曾考虑以空中方案扫描林地。由于茂密树冠阻碍飞行路径，且空中平台难以搭载机械粉碎与喷雾载荷，团队最终转向紧凑型地面森林机器人。',
      '崎岖树根、松软泥土与坡道促使团队选用双层对称坦克履带结构，并配前后全高滚刷，使机器人在陡坡倾覆后仍能继续运行。',
      '在进行户外实机测试前，团队先搭建虚拟测试环境，在可控障碍条件下探索干燥枯叶目标检测与路径规划行为。',
      '在天然落叶层上的实地测试验证了进料几何结构、底盘刚度及后下部湿润叶泥排料，为后续硬件迭代与展会筹备提供依据。',
      '尽管机器人已可有效处理小面积局部地段，团队很快意识到真实的部署约束：即使单机成本极低，要在广袤山地森林全覆盖投放仍需针对高风险林缘隔离带进行重点部署，而非盲目铺满整片森林。'
    ], isZh);
    setHtml(
      '.cost-callout',
      '<strong>*成本背景：</strong>团队记录的单台原型建造估算约 <strong>US$135</strong>——<strong>并非商业产品售价</strong>。',
      isZh
    );
    setAllText('.journey-item figcaption', [
      '实拍照片 · 地面履带底盘',
      '实拍照片 · 对称履带总成',
      '实拍照片 · 软件与仿真实验室',
      '实拍照片 · 原型改进与展会',
      '实拍照片 · 架构与成本评审'
    ], isZh);

    /* 06. Field Film & Validation Matrix */
    setText('#film .sec-eyebrow', '06 · 实地影片与验证', isZh);
    setAllHtml('#film-title .line-mask > span', ['实拍演示与', '<em>设计目标对比</em>'], isZh);
    setText(
      '#film .sec-lead',
      '观看户外原型演示影片，并对照诚实的工程验证矩阵，清晰区分目前已被演示的能力与尚待正式测试的设计目标。',
      isZh
    );
    setAttr('#play', 'aria-label', '播放 PyroGuard 实地演示影片', isZh);
    setText('.theater__play-lbl', '播放实地影片 · 4:59', isZh);
    setHtml('.theater__bar > span:first-child', '<strong>户外原型实拍录像</strong> — 履带林地运行与团队讲解（中文旁白）。', isZh);
    setText('.theater__meta', 'MP4 · 4:59 · 不自动播放音频', isZh);
    setAllText('.val-table th', ['能力 / 声明', '证据状态', '已演示内容与待验证项'], isZh);
    setAllText('.val-table tbody tr td:first-child', [
      '双层履带机动与滚刷进料',
      '现场粉碎、润湿与排料',
      'YOLOv11 枯叶检测（>90% 准确/召回率）',
      '每日 2,000 m² 清理覆盖率',
      '2h+ 太阳能续航与雨天休眠',
      '北斗与多机物联网集群协同'
    ], isZh);
    setAllText('.val-pill', [
      '影片中已演示', '原型演示', '汇报评估', '设计目标', '设计目标', '拟议未来能力'
    ], isZh);
    setAllText('.val-table tbody tr td:last-child', [
      '已展示在起伏落叶林地行驶并启用前滚刷扫入。连续 30° 爬坡与多次倾覆耐久测试尚未开展基准测试。',
      '已在原型尺度下演示粉碎、水雾润湿与底部叶泥排出。长期腐解速率与火势减缓效果仍需多季节实地研究。',
      '引自项目展板与团队材料。完整数据集划分、光照条件与混淆矩阵日志尚待公开。',
      '工程估算与目标值；尚无独立的全天林地作业日志验证。',
      '面向多变离网气候的子系统设计概念；仍需持续户外日照与防护等级测试。',
      '目前仅建成单台机器人原型；山地多机协同集群部署属于拟议的未来架构。'
    ], isZh);

    /* 07. Awards & IP */
    setText('#awards .sec-eyebrow', '07 · 荣誉与知识产权', isZh);
    setAllHtml('#aw-title .line-mask > span', ['展会荣誉与', '<em>待批申请</em>'], isZh);
    setText(
      '#awards .sec-lead',
      '与媒体活动报道严格区分。点击任意展会照片可查看大图。',
      isZh
    );
    setText('.award-card__kicker', '2026 年 10 月 · 广州黄埔区图书馆', isZh);
    setText('.award-card h3', '2026 Maker Faire Guangzhou 国际创客嘉年华', isZh);
    setText('.award-card__badge', '杰出创客奖 · 科技服务与支持赛道', isZh);
    setText(
      '.award-card > p',
      'PyroGuard 在为期两天的创客嘉年华现场展示了实体机器人原型与项目展板，呈现识别—收集—粉碎—润浆—排料全流程，并与评委和观众探讨了森林防火的工程权衡。',
      isZh
    );
    setAllText('.award-facts dt', ['奖项', '赛道', '日期', '证书扫描件'], isZh);
    setAllText('.award-facts dd', ['杰出创客奖', '科技服务与支持', '2026 年 10 月', '待上传脱敏扫描件'], isZh);
    setAttr('.ip-box', 'aria-label', 'PyroGuard 知识产权申请情况', isZh);
    setText('.ip-box > h3', '知识产权状态', isZh);
    setText('.ip-box > p', '状态依据 2026 Maker Faire Guangzhou 展板信息；仅在收到正式授权通知后更新。', isZh);
    setAllText('.ip-row strong', ['实用新型专利', '软件著作权'], isZh);
    setAllText('.ip-row .media-tag', ['申请中', '申请中'], isZh);
    setAllText('.ip-row p', [
      '双层对称坦克履带清理机器人结构相关申请。',
      '枯叶堆积检测与控制系统软件相关申请。'
    ], isZh);
    setText('.ip-box__exhibit-cta', '查看展会展板大图 →', isZh);
    setAllText('.exhibit-btn > span', [
      '展位现场讲解 · 查看 →',
      '观众交流问答 · 查看 →',
      '展会主展厅 · 查看 →',
      '项目展示海报 · 查看 →'
    ], isZh);
    setAllAttr('.exhibit-btn', 'data-lb-cap', [
      'Yanfeng Li 在 2026 Maker Faire Guangzhou 现场讲解 PyroGuard 处理流程与原型权衡。',
      '于广州黄埔区图书馆实体展位旁演示机械设计要点。',
      '2026 年 10 月，广州黄埔区图书馆 Maker Faire 展厅。',
      '为 2026 Maker Faire Guangzhou 准备的项目展板，列示各子系统与待批知识产权状态。'
    ], isZh);

    /* 08. Event Media Coverage */
    setText('#press .sec-eyebrow', '08 · 活动媒体报道', isZh);
    setAllHtml('#press-title .line-mask > span', ['Maker Faire 广州 2026', '<em>相关媒体报道</em>'], isZh);
    setText('#press .sec-lead', '2026 年 10 月黄埔区图书馆国际创客嘉年华期间发布的公开报道。', isZh);
    setHtml(
      '.press-note',
      '<strong>编辑说明：</strong>以下链接报道对象为 2026 Maker Faire Guangzhou 国际创客嘉年华整体活动，并不构成对 PyroGuard 的独立技术验证或产品背书。',
      isZh
    );
    setText('.press-summary-bar > span:last-child', '7 篇已核实活动报道 · 2026 年 10 月 19–20 日 · 黄埔区图书馆', isZh);
    setAllText('.press-row h3', [
      '科技与书香两日同行：2026 Maker Faire Guangzhou 国际创客嘉年华闭幕',
      '2026 Maker Faire Guangzhou 国际创客嘉年华盛大举行',
      '2026 Maker Faire Guangzhou 国际创客嘉年华圆满收官',
      '2026 Maker Faire Guangzhou 国际创客嘉年华盛大举行',
      '2026 Maker Faire Guangzhou 国际创客嘉年华盛大举行',
      '2026 Maker Faire Guangzhou 国际创客嘉年华顺利闭幕',
      '2026 Maker Faire Guangzhou 国际创客嘉年华盛大开幕'
    ], isZh);
    setAllText('.press-row__tag', [
      '国家级英文媒体', '省级日报', '主流门户', '新闻聚合平台', '资讯门户', '国家级门户', '全球华文媒体'
    ], isZh);

    /* 09. Team (keep Romanized member names verbatim; Chinese names are not verified in repo) */
    setText('#team .sec-eyebrow', '09 · 研发团队', isZh);
    setAllHtml('#team-title .line-mask > span', ['五名通过 FRC 相识的', '<em>学生工程师</em>'], isZh);
    setText(
      '#team .sec-lead',
      '四名同校队友与一位在 FIRST 机器人竞赛（FRC）社区结识的伙伴携手完成机械硬件、视觉软件与成本分析原型。',
      isZh
    );
    setAllText('.team-group figcaption span', ['PyroGuard 核心团队 · 中国广州', '团队实拍合影'], isZh);
    setAllText('.member__role', [
      '项目负责人 · CEO',
      '架构与视觉 · CTO',
      '传感与数据 · CDO',
      '成本与财务 · CFO',
      '定位与传播 · CMO'
    ], isZh);
    setAllText('.member__txt', [
      '统筹整体产品周期、机械原型推进与展会筹备工作。',
      '主导机器人系统架构、YOLOv11 实时检测优化及软硬件联调。',
      '负责传感集成、数据集准备与实地数据测试流程。',
      '完成原型造价估算（约 US$135）、规模化约束建模与风险假设分析。',
      '支持对外展示物料、林业推广沟通及展会叙事呈现。'
    ], isZh);

    /* 10. Contact & Footer */
    setText('#contact .sec-eyebrow', '10 · 联系我们', isZh);
    setAllHtml('#contact .sec-title .line-mask > span', ['守护青绿，', '<em>护佑生命。</em>'], isZh);
    setText('#contact .sec-lead', '欢迎就技术交流、工程建议或林业试点探索与团队联系。', isZh);
    setFlipSel('#contact .btn--primary', '发送邮件给团队', isZh);
    setFlipSel('#contact .btn--outline-dark', '重播 2D 剖面演示', isZh);
    setText('.copy-url', '复制 pyroguard.tech 链接', isZh);
    setAllText('.contact-row > span', ['邮箱', '电话', '地点'], isZh);
    setText('.contact-row strong', '中国 · 广东省广州市', isZh);
    setHtml(
      '.footer-bar > span',
      '© <span id="year">2026</span> PyroGuard 森林卫士 · 2026 Maker Faire Guangzhou 杰出创客奖',
      isZh
    );
    setAttr('.footer-links', 'aria-label', '页脚导航', isZh);
    setAllText('.footer-links a', [
      '使命', '硬件', '剖面', '历程', '影片', '荣誉与专利', '媒体', '团队', 'pyroguard.tech'
    ], isZh);
    setText('.portfolio-bridge__kicker', '姊妹机器人项目', isZh);
    setText('.portfolio-bridge__title', 'AquaSentry 自动水上救援系统', isZh);
    setFlipSel('.portfolio-bridge__link', '访问 AquaSentry →', isZh);

    /* Lightbox aria labels */
    setAttr('#lightbox', 'aria-label', '展会照片查看器', isZh);
    setAttr('#lb-close', 'aria-label', '关闭照片查看器', isZh);
    setAttr('#lb-prev', 'aria-label', '上一张照片', isZh);
    setAttr('#lb-next', 'aria-label', '下一张照片', isZh);

    if (emitEvent) {
      window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
    }
  }

  function setLang(lang) {
    var next = lang === 'zh' ? 'zh' : 'en';
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    applyLang(next, true);
  }

  document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-lang-btn');
      if (target && target !== window.__PG_LANG) setLang(target);
    });
  });

  window.__PG_SET_LANG = setLang;
  applyLang(initialLang, false);
})();
