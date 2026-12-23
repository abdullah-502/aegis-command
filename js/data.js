/* =====================================================================
   TactikOps | تاكتيك أوبس — أدوات وحاسبة منارة النجاة (js/data.js)
   Verified Seasonal Points • 3 Wizard Modes • 2 Upcoming Tools
   Private Silent Voting Endpoint (Secret Token — Zero Email in Code)
   ===================================================================== */
'use strict';

window.TACTIKOPS_DATA = (() => {
  // Private FormSubmit AJAX endpoint (secret token — zero personal email in code, zero public counters)
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';

  // Server Timeline & Feature Unlock Engine Configuration (Calibrated Anchors + Overrides)
  // Add any verified server opening date in `overrides` as: '31': '2026-10-19T00:00:00Z'
  const SERVER_TIMELINE_CONFIG = {
    anchors: [
      { server: 1,  openedUtc: '2026-05-15T00:00:00Z' },
      { server: 23, openedUtc: '2026-10-04T00:00:00Z' },
      { server: 31, openedUtc: '2026-10-19T00:00:00Z' },
      { server: 48, openedUtc: '2026-11-18T00:00:00Z' },
      { server: 50, openedUtc: '2026-11-18T00:00:00Z' },
      { server: 72, openedUtc: '2026-12-22T00:00:00Z' }
    ],
    defaultDaysPerServer: 1.6,
    minAgeDays: 1,
    overrides: {}
  };

  // Feature unlock milestones by server age (in UTC days)
  const SERVER_MILESTONES = [
    {
      gen: 'G1',
      minDay: 1,
      maxDay: 44,
      ageRangeLabel: 'يوم 1 – 44',
      stageTitle: 'مرحلة البداية (G1)',
      tip: 'ركّز شظاياك على نوح، واحفظ تسريعاتك لأيام مبارزة التحالف بدلاً من صرفها فوراً.',
      features: {
        baseSystems: true,
        cargoShips: false,
        oasisShop: false,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false,
        advancedSystems: false
      },
      unlocks: [
        'الأنظمة الأساسية',
        'مبارزة التحالف الأساسية (بدون سفن الشحن وبدون SvS)'
      ]
    },
    {
      gen: 'G2',
      minDay: 45,
      maxDay: 84,
      ageRangeLabel: 'يوم 45 – 84',
      stageTitle: 'التوسّع والواحة (G2)',
      tip: 'متجر الواحة يفتح حول اليوم 48 لشظايا G2 مجاناً — أولوية التطوير: كولين ثم زوي (الهيبة قريباً).',
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false,
        advancedSystems: false
      },
      unlocks: [
        'الجيل الثاني (G2)',
        'سفن الشحن (Tides of Trade) في الأيام 1–3',
        'متجر الواحة (يفتح حول يوم 48+)',
        'الهيبة / عصر اللومن قريباً (يوم 85+)'
      ]
    },
    {
      gen: 'G3',
      minDay: 85,
      maxDay: 169,
      ageRangeLabel: 'يوم 85 – 169',
      stageTitle: 'عصر اللومن والغارات (G3)',
      tip: 'أولوية التطوير: كايتو ثم مارسيلو — استعد لغارة التحالف (SvS) وتذكّر الإغاثة الميدانية 100%.',
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: true,
        exclusiveGear: true,
        svsRaid: true,
        advancedSystems: false
      },
      unlocks: [
        'الجيل الثالث (G3)',
        'سفن الشحن (Tides of Trade) ومتجر الواحة',
        'الهيبة / عصر اللومن (Lumen Era) والعتاد الحصري',
        'غارة التحالف (SvS) + الإغاثة الميدانية 100%'
      ]
    },
    {
      gen: 'G4',
      minDay: 170,
      maxDay: null,
      ageRangeLabel: 'يوم 170+',
      stageTitle: 'الأنظمة المتقدمة الكاملة (G4)',
      tip: 'أدريان دعم S مضمون (+25%) — وزّع دفعات التدريب بين يوم التدريب وأيام التسريع لتحصيل مزدوج.',
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: true,
        exclusiveGear: true,
        svsRaid: true,
        advancedSystems: true
      },
      unlocks: [
        'الجيل الرابع (G4)',
        'سفن الشحن (Tides of Trade) ومتجر الواحة',
        'الهيبة / عصر اللومن والعتاد الحصري',
        'غارة التحالف (SvS) + الإغاثة الميدانية 100%',
        'كامل الأنظمة المتقدمة'
      ]
    }
  ];

  // Server Generation quick lookup (derived from milestones)
  const SERVER_GENS = SERVER_MILESTONES.map(m => ({
    id: m.gen,
    label: m.gen,
    ageLabel: m.ageRangeLabel,
    tip: m.tip
  }));

  // Verified 6-stage Alliance Duel (VS) reference table with feature gates (no guessed point numbers)
  const ALLIANCE_DUEL_STAGES = [
    {
      day: 1,
      title: 'المرحلة 1 (توسّع سريع)',
      tasksList: [
        { text: 'سفن الشحن (Tides of Trade)', requires: 'cargoShips' },
        { text: 'تسريعات بناء/أبحاث (بدون ياقوت)' }
      ]
    },
    {
      day: 2,
      title: 'المرحلة 2 (نمو الأبطال)',
      tasksList: [
        { text: 'سفن الشحن (Tides of Trade)', requires: 'cargoShips' },
        { text: 'نجوم الأبطال (برتقالي/بنفسجي/أزرق)' }
      ]
    },
    {
      day: 3,
      title: 'المرحلة 3 (تطهير التهديدات)',
      tasksList: [
        { text: 'سفن الشحن (Tides of Trade)', requires: 'cargoShips' },
        { text: 'وحوش Lv.1-40 + حشود قراصنة Lv.1-7' }
      ]
    },
    {
      day: 4,
      title: 'المرحلة 4 (تدريب الجنود)',
      tasksList: [
        { text: 'تدريب الجنود T1-T10' },
        { text: 'نوى ذكية' },
        { text: 'عتاد حصري', requires: 'exclusiveGear' }
      ]
    },
    {
      day: 5,
      title: 'المرحلة 5 (جاهزية كاملة)',
      tasksList: [
        { text: 'مهام استخبارات + أجزاء الدرون + تسريعات (بناء/أبحاث/تدريب — بدون ياقوت)' }
      ]
    },
    {
      day: 6,
      title: 'المرحلة 6 (طفرة القوة)',
      svsTitle: 'المرحلة 6 (طفرة القوة / غارة SvS)',
      tasksList: [
        { text: 'تسريعات (بناء/أبحاث/تدريب) + شظايا أبطال برتقالية' },
        { text: 'عتاد حصري', requires: 'exclusiveGear' },
        { text: 'غارة التحالف (SvS) + الإغاثة الميدانية 100%', requires: 'svsRaid' }
      ]
    }
  ];

  const ASSETS = {
    building: 'assets/building-stage.jpg',
    wheel: 'assets/wheel-disc.jpg',
    shielder: 'assets/unit-shielder.jpg',
    ranger: 'assets/unit-ranger.jpg',
    rider: 'assets/unit-rider.jpg'
  };

  // Official verified Seasonal Event troop points (T1-T10)
  const VERIFIED_SEASONAL_POINTS = {
    T1: 5,
    T2: 7,
    T3: 10,
    T4: 15,
    T5: 22,
    T6: 32,
    T7: 46,
    T8: 64,
    T9: 88,
    T10: 118
  };

  // Relative base training time weights for Promotion vs Fresh comparison
  const TIER_BASE_TIME_WEIGHT = {
    T1: 12,
    T2: 17,
    T3: 24,
    T4: 34,
    T5: 48,
    T6: 66,
    T7: 88,
    T8: 114,
    T9: 146,
    T10: 184
  };

  const TROOP_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];

  const TROOP_CLASSES = [
    { id: 'shielder', label: 'مدرّعون', en: 'Shielder', img: ASSETS.shielder },
    { id: 'ranger', label: 'رماة', en: 'Ranger', img: ASSETS.ranger },
    { id: 'rider', label: 'فرسان', en: 'Rider', img: ASSETS.rider }
  ];

  const CALC_MODES = [
    {
      id: 'by_count',
      num: '01',
      title: 'تدريب أو ترقية عدد معيّن',
      desc: 'أدخل عدد الجنود المطلوب لتعرف التسريعات والدفعات والنقاط بالضبط.',
      tag: 'حسب العدد'
    },
    {
      id: 'by_speedups',
      num: '02',
      title: 'عندي تسريعات وأبي أعرف كم تجيب',
      desc: 'أدخل رصيد التسريعات المتاح لديك لنحسب لك عدد الجنود والنقاط.',
      tag: 'حسب التسريعات'
    },
    {
      id: 'by_target_points',
      num: '03',
      title: 'عندي هدف نقاط صندوق',
      desc: 'أدخل هدف النقاط المطلوب لتعرف أقل عدد جنود وتسريعات بدون هدر.',
      tag: 'هدف النقاط'
    }
  ];

  const TROOP_EVENT_PRESETS = [
    { id: 'seasonal', title: 'الفعالية الموسمية', badge: 'موثّق 100% ✓', verified: true },
    { id: 'vs', title: 'مبارزة التحالف (VS)', badge: 'خانتان محفوظتان', verified: false },
    { id: 'kots', title: 'ملك البحار', badge: 'خانتان محفوظتان', verified: false },
    { id: 'custom', title: 'فعالية مخصصة', badge: 'خانتان محفوظتان', verified: false }
  ];

  // Exactly 2 upcoming tools for quiet private voting (zero public counters)
  const UPCOMING_TOOLS = [
    {
      id: 'rally_sync',
      title: 'مسرح الحشود وتزامن المبنى',
      subtitle: 'تنسيق وصول الحشود على المبنى والأبراج بدقة الثانية.',
      thumb: ASSETS.building
    },
    {
      id: 'alliance_codex',
      title: 'مولّد بطاقات التحالف وموسوعة الأبطال',
      subtitle: 'بطاقات PNG جاهزة لديسكورد + دليل الـ 25 بطل ودعم الحشد.',
      thumb: ASSETS.wheel
    }
  ];

  // Compute server opening UTC timestamp from SERVER_TIMELINE_CONFIG (anchors + overrides)
  function estimateServerOpenedMs(serverNum) {
    const key = String(serverNum);
    if (SERVER_TIMELINE_CONFIG.overrides && SERVER_TIMELINE_CONFIG.overrides[key]) {
      const ovMs = Date.parse(SERVER_TIMELINE_CONFIG.overrides[key]);
      if (Number.isFinite(ovMs)) return ovMs;
    }

    const anchors = SERVER_TIMELINE_CONFIG.anchors;
    if (!anchors || anchors.length === 0) return Date.now();

    if (serverNum <= anchors[0].server) {
      const firstMs = Date.parse(anchors[0].openedUtc);
      const diff = anchors[0].server - serverNum;
      return firstMs - diff * SERVER_TIMELINE_CONFIG.defaultDaysPerServer * 86400000;
    }

    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (serverNum >= a.server && serverNum <= b.server) {
        const aMs = Date.parse(a.openedUtc);
        const bMs = Date.parse(b.openedUtc);
        const ratio = (serverNum - a.server) / Math.max(1, b.server - a.server);
        return aMs + ratio * (bMs - aMs);
      }
    }

    const last = anchors[anchors.length - 1];
    const lastMs = Date.parse(last.openedUtc);
    const extra = serverNum - last.server;
    return lastMs + extra * SERVER_TIMELINE_CONFIG.defaultDaysPerServer * 86400000;
  }

  // Evaluate full server profile (age in UTC days, Gen G1-G4, unlocked features, tip)
  function resolveServerProfile(districtNum, nowDate = new Date()) {
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    const hasServer = Number.isFinite(n) && n > 0;

    if (!hasServer) {
      const fallback = SERVER_MILESTONES[1]; // Default G2 when no server number entered
      return {
        hasServer: false,
        serverNum: '',
        ageDays: null,
        gen: fallback.gen,
        ageRangeLabel: fallback.ageRangeLabel,
        stageTitle: fallback.stageTitle,
        tip: fallback.tip,
        features: { ...fallback.features },
        unlocks: [...fallback.unlocks]
      };
    }

    const openedMs = estimateServerOpenedMs(n);
    const rawDays = Math.floor((nowDate.getTime() - openedMs) / 86400000);
    const ageDays = Math.max(SERVER_TIMELINE_CONFIG.minAgeDays || 1, rawDays);

    let milestone = SERVER_MILESTONES[0];
    for (const m of SERVER_MILESTONES) {
      if (ageDays >= m.minDay && (m.maxDay === null || ageDays <= m.maxDay)) {
        milestone = m;
        break;
      }
    }

    const features = {
      ...milestone.features,
      oasisShop: ageDays >= 48
    };

    const unlocks = milestone.unlocks.map(u =>
      u.includes('متجر الواحة') && milestone.gen === 'G2'
        ? (ageDays >= 48 ? 'متجر الواحة (مفتوح الآن)' : 'متجر الواحة (يفتح حول يوم 48)')
        : u
    );

    return {
      hasServer: true,
      serverNum: String(n),
      ageDays,
      gen: milestone.gen,
      ageRangeLabel: milestone.ageRangeLabel,
      stageTitle: milestone.stageTitle,
      tip: milestone.tip,
      features,
      unlocks
    };
  }

  // Automatic Alliance Duel day from current UTC day (Mon=1..Sat=6, Sun=0 Rest/Recovery)
  function getAutoAllianceDuelDay(serverProfile, nowDate = new Date()) {
    const utcDay = nowDate.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
    if (utcDay === 0) {
      const hasSvs = Boolean(serverProfile?.features?.svsRaid);
      return {
        day: 0,
        isRestDay: true,
        shortLabel: hasSvs ? 'الأحد: راحة / إغاثة SvS' : 'الأحد: يوم راحة',
        detailLabel: hasSvs
          ? 'الأحد: يوم راحة وإغاثة ميدانية بعد غارة SvS (تعيد حتى 100% من الجرحى)'
          : 'الأحد: يوم راحة واستعداد لبداية دورة مبارزة التحالف (الإثنين)'
      };
    }
    const stage = ALLIANCE_DUEL_STAGES.find(s => s.day === utcDay) || ALLIANCE_DUEL_STAGES[0];
    const hasSvs = Boolean(serverProfile?.features?.svsRaid);
    const stageName = (utcDay === 6 && hasSvs && stage.svsTitle) ? stage.svsTitle : stage.title;
    return {
      day: utcDay,
      isRestDay: false,
      shortLabel: `اليوم: المرحلة ${utcDay}`,
      detailLabel: `اليوم (UTC): ${stageName}`
    };
  }

  // Filter 6-stage Alliance Duel tasks dynamically by unlocked features for this server
  function getFilteredAllianceDuelStages(serverProfile) {
    const features = serverProfile?.features || SERVER_MILESTONES[1].features;
    return ALLIANCE_DUEL_STAGES.map(st => {
      const title = (st.day === 6 && features.svsRaid && st.svsTitle) ? st.svsTitle : st.title;
      const tasks = st.tasksList
        .filter(item => !item.requires || Boolean(features[item.requires]))
        .map(item => item.text)
        .join(' + ') + '.';
      return {
        day: st.day,
        title,
        tasks
      };
    });
  }

  // Infer Hero Generation (G1-G4) from District/Server number using timeline engine
  function inferGenFromDistrict(districtNum) {
    return resolveServerProfile(districtNum).gen;
  }

  return {
    PRIVATE_VOTE_ENDPOINT,
    SERVER_TIMELINE_CONFIG,
    SERVER_MILESTONES,
    SERVER_GENS,
    ALLIANCE_DUEL_STAGES,
    ASSETS,
    VERIFIED_SEASONAL_POINTS,
    TIER_BASE_TIME_WEIGHT,
    TROOP_TIERS,
    TROOP_CLASSES,
    CALC_MODES,
    TROOP_EVENT_PRESETS,
    UPCOMING_TOOLS,
    resolveServerProfile,
    getAutoAllianceDuelDay,
    getFilteredAllianceDuelStages,
    inferGenFromDistrict
  };
})();
