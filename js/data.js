/* =====================================================================
   TactikOps — Last Beacon Survival Tactical Data (js/data.js)
   Bilingual AR / EN • Verified Seasonal Points • 3 Wizard Modes
   2 Upcoming Tools • Private Silent Voting Endpoint (Zero Email)
   ===================================================================== */
'use strict';

window.TACTIKOPS_DATA = (() => {
  // Private FormSubmit AJAX endpoint (secret token — zero personal email in code, zero public counters)
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';

  function activeLang(lang) {
    if (lang === 'en' || lang === 'ar') return lang;
    return (window.TACTIKOPS_I18N && window.TACTIKOPS_I18N.getLang()) || 'ar';
  }

  // Server Timeline & Feature Unlock Engine Configuration (Calibrated Anchors + Overrides)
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

  // Feature unlock milestones by server age (in UTC days) — Bilingual AR / EN
  const SERVER_MILESTONES = [
    {
      gen: 'G1',
      minDay: 1,
      maxDay: 44,
      ageRangeLabel: { ar: 'يوم 1 – 44', en: 'Day 1 – 44' },
      stageTitle: { ar: 'مرحلة البداية (G1)', en: 'Early Stage (G1)' },
      tip: {
        ar: 'ركّز شظاياك على نوح، واحفظ تسريعاتك لأيام مبارزة التحالف بدلاً من صرفها فوراً.',
        en: 'Focus shards on Noah, and save your speedups for Alliance Duel days instead of spending them immediately.'
      },
      features: {
        baseSystems: true,
        cargoShips: false,
        oasisShop: false,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false,
        advancedSystems: false
      },
      unlocks: {
        ar: [
          'الأنظمة الأساسية',
          'مبارزة التحالف الأساسية (بدون سفن الشحن وبدون SvS)'
        ],
        en: [
          'Core Game Systems',
          'Standard Alliance Duel (No Cargo Ships / No SvS yet)'
        ]
      }
    },
    {
      gen: 'G2',
      minDay: 45,
      maxDay: 84,
      ageRangeLabel: { ar: 'يوم 45 – 84', en: 'Day 45 – 84' },
      stageTitle: { ar: 'التوسّع والواحة (G2)', en: 'Expansion & Oasis (G2)' },
      tip: {
        ar: 'متجر الواحة يفتح حول اليوم 48 لشظايا G2 مجاناً — أولوية التطوير: كولين ثم زوي (الهيبة قريباً).',
        en: 'Oasis Shop opens around Day 48 for free G2 shards — upgrade priority: Colin then Zoe (Lumen Era soon).'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false,
        advancedSystems: false
      },
      unlocks: {
        ar: [
          'الجيل الثاني (G2)',
          'سفن الشحن (Tides of Trade) في الأيام 1–3',
          'متجر الواحة (يفتح حول يوم 48+)',
          'الهيبة / عصر اللومن قريباً (يوم 85+)'
        ],
        en: [
          'Generation 2 (G2)',
          'Cargo Ships (Tides of Trade) on Days 1–3',
          'Oasis Shop (opens around Day 48+)',
          'Prestige / Lumen Era coming soon (Day 85+)'
        ]
      }
    },
    {
      gen: 'G3',
      minDay: 85,
      maxDay: 169,
      ageRangeLabel: { ar: 'يوم 85 – 169', en: 'Day 85 – 169' },
      stageTitle: { ar: 'عصر اللومن والغارات (G3)', en: 'Lumen Era & Raids (G3)' },
      tip: {
        ar: 'أولوية التطوير: كايتو ثم مارسيلو — استعد لغارة التحالف (SvS) وتذكّر الإغاثة الميدانية 100%.',
        en: 'Upgrade priority: Kaito then Marcelo — prepare for SvS Raid and remember 100% Field Relief recovery.'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: true,
        exclusiveGear: true,
        svsRaid: true,
        advancedSystems: false
      },
      unlocks: {
        ar: [
          'الجيل الثالث (G3)',
          'سفن الشحن (Tides of Trade) ومتجر الواحة',
          'الهيبة / عصر اللومن (Lumen Era) والعتاد الحصري',
          'غارة التحالف (SvS) + الإغاثة الميدانية 100%'
        ],
        en: [
          'Generation 3 (G3)',
          'Cargo Ships (Tides of Trade) & Oasis Shop',
          'Prestige / Lumen Era & Exclusive Gear',
          'SvS Alliance Raid + 100% Field Relief'
        ]
      }
    },
    {
      gen: 'G4',
      minDay: 170,
      maxDay: null,
      ageRangeLabel: { ar: 'يوم 170+', en: 'Day 170+' },
      stageTitle: { ar: 'الأنظمة المتقدمة الكاملة (G4)', en: 'Full Advanced Systems (G4)' },
      tip: {
        ar: 'أدريان دعم S مضمون (+25%) — وزّع دفعات التدريب بين يوم التدريب وأيام التسريع لتحصيل مزدوج.',
        en: 'Adrian is S-tier support (+25%) — split training batches between Training Day and Speedup Days to double-dip.'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: true,
        exclusiveGear: true,
        svsRaid: true,
        advancedSystems: true
      },
      unlocks: {
        ar: [
          'الجيل الرابع (G4)',
          'سفن الشحن (Tides of Trade) ومتجر الواحة',
          'الهيبة / عصر اللومن والعتاد الحصري',
          'غارة التحالف (SvS) + الإغاثة الميدانية 100%',
          'كامل الأنظمة المتقدمة'
        ],
        en: [
          'Generation 4 (G4)',
          'Cargo Ships (Tides of Trade) & Oasis Shop',
          'Prestige / Lumen Era & Exclusive Gear',
          'SvS Alliance Raid + 100% Field Relief',
          'All Advanced Systems Unlocked'
        ]
      }
    }
  ];

  const SERVER_GENS = SERVER_MILESTONES.map(m => ({
    id: m.gen,
    label: m.gen,
    ageLabel: m.ageRangeLabel,
    tip: m.tip
  }));

  // Verified 6-stage Alliance Duel (VS) reference table with feature gates — Bilingual AR / EN
  const ALLIANCE_DUEL_STAGES = [
    {
      day: 1,
      title: { ar: 'المرحلة 1 (توسّع سريع)', en: 'Stage 1 (Rapid Expansion)' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships (Tides of Trade)', requires: 'cargoShips' },
        { ar: 'تسريعات بناء/أبحاث (بدون ياقوت)', en: 'Construction/Research Speedups (no gems)' }
      ]
    },
    {
      day: 2,
      title: { ar: 'المرحلة 2 (نمو الأبطال)', en: 'Stage 2 (Hero Growth)' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships (Tides of Trade)', requires: 'cargoShips' },
        { ar: 'نجوم الأبطال (برتقالي/بنفسجي/أزرق)', en: 'Hero Stars (Orange / Purple / Blue)' }
      ]
    },
    {
      day: 3,
      title: { ar: 'المرحلة 3 (تطهير التهديدات)', en: 'Stage 3 (Threat Elimination)' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships (Tides of Trade)', requires: 'cargoShips' },
        { ar: 'وحوش Lv.1-40 + حشود قراصنة Lv.1-7', en: 'Beasts Lv.1-40 + Pirate Rallies Lv.1-7' }
      ]
    },
    {
      day: 4,
      title: { ar: 'المرحلة 4 (تدريب الجنود)', en: 'Stage 4 (Troop Training)' },
      tasksList: [
        { ar: 'تدريب الجنود T1-T10', en: 'Train Troops T1–T10' },
        { ar: 'نوى ذكية', en: 'Smart Cores' },
        { ar: 'عتاد حصري', en: 'Exclusive Gear', requires: 'exclusiveGear' }
      ]
    },
    {
      day: 5,
      title: { ar: 'المرحلة 5 (جاهزية كاملة)', en: 'Stage 5 (Full Readiness)' },
      tasksList: [
        { ar: 'مهام استخبارات + أجزاء الدرون + تسريعات (بناء/أبحاث/تدريب — بدون ياقوت)', en: 'Intel Missions + Drone Parts + Speedups (Build/Tech/Train — no gems)' }
      ]
    },
    {
      day: 6,
      title: { ar: 'المرحلة 6 (طفرة القوة)', en: 'Stage 6 (Power Surge)' },
      svsTitle: { ar: 'المرحلة 6 (طفرة القوة / غارة SvS)', en: 'Stage 6 (Power Surge / SvS Raid)' },
      tasksList: [
        { ar: 'تسريعات (بناء/أبحاث/تدريب) + شظايا أبطال برتقالية', en: 'Speedups (Build/Tech/Train) + Orange Hero Shards' },
        { ar: 'عتاد حصري', en: 'Exclusive Gear', requires: 'exclusiveGear' },
        { ar: 'غارة التحالف (SvS) + الإغاثة الميدانية 100%', en: 'SvS Alliance Raid + 100% Field Relief', requires: 'svsRaid' }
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
    { id: 'shielder', label: { ar: 'مدرّعون', en: 'Shielder' }, img: ASSETS.shielder },
    { id: 'ranger', label: { ar: 'رماة', en: 'Ranger' }, img: ASSETS.ranger },
    { id: 'rider', label: { ar: 'فرسان', en: 'Rider' }, img: ASSETS.rider }
  ];

  const CALC_MODES = [
    {
      id: 'by_count',
      num: '01',
      title: { ar: 'تدريب أو ترقية عدد معيّن', en: 'Train or Promote a Set Count' },
      desc: {
        ar: 'أدخل عدد الجنود المطلوب لتعرف التسريعات والدفعات والنقاط بالضبط.',
        en: 'Enter your target troop count to get exact speedups, batches, and event points.'
      },
      tag: { ar: 'حسب العدد', en: 'By Count' }
    },
    {
      id: 'by_speedups',
      num: '02',
      title: { ar: 'عندي تسريعات وأبي أعرف كم تجيب', en: 'I Have Speedups — What Do I Get?' },
      desc: {
        ar: 'أدخل رصيد التسريعات المتاح لديك لنحسب لك عدد الجنود والنقاط.',
        en: 'Enter your available speedup balance to compute total troops and points.'
      },
      tag: { ar: 'حسب التسريعات', en: 'By Speedups' }
    },
    {
      id: 'by_target_points',
      num: '03',
      title: { ar: 'عندي هدف نقاط صندوق', en: 'Hit a Target Chest Points Goal' },
      desc: {
        ar: 'أدخل هدف النقاط المطلوب لتعرف أقل عدد جنود وتسريعات بدون هدر.',
        en: 'Enter your chest points target to find the minimum troops and speedups needed.'
      },
      tag: { ar: 'هدف النقاط', en: 'Target Points' }
    }
  ];

  const TROOP_EVENT_PRESETS = [
    {
      id: 'seasonal',
      title: { ar: 'الفعالية الموسمية', en: 'Seasonal Event' },
      badge: { ar: 'موثّق 100% ✓', en: '100% Verified ✓' },
      verified: true
    },
    {
      id: 'vs',
      title: { ar: 'مبارزة التحالف (VS)', en: 'Alliance Duel (VS)' },
      badge: { ar: 'خانتان محفوظتان', en: '2 Saved Inputs' },
      verified: false
    },
    {
      id: 'kots',
      title: { ar: 'ملك البحار', en: 'King of the Seas' },
      badge: { ar: 'خانتان محفوظتان', en: '2 Saved Inputs' },
      verified: false
    },
    {
      id: 'custom',
      title: { ar: 'فعالية مخصصة', en: 'Custom Event' },
      badge: { ar: 'خانتان محفوظتان', en: '2 Saved Inputs' },
      verified: false
    }
  ];

  // Exactly 2 upcoming tools for quiet private voting (zero public counters)
  const UPCOMING_TOOLS = [
    {
      id: 'rally_sync',
      title: { ar: 'مسرح الحشود وتزامن المبنى', en: 'Rally Sync & Building Timer' },
      subtitle: {
        ar: 'تنسيق وصول الحشود على المبنى والأبراج بدقة الثانية.',
        en: 'Synchronize rally landings on towers and beacons down to the exact second.'
      },
      thumb: ASSETS.building
    },
    {
      id: 'alliance_codex',
      title: { ar: 'مولّد بطاقات التحالف وموسوعة الأبطال', en: 'Alliance Card Generator & Hero Codex' },
      subtitle: {
        ar: 'بطاقات PNG جاهزة لديسكورد + دليل الـ 25 بطل ودعم الحشد.',
        en: 'Discord-ready PNG cards + complete 25-hero & rally support guide.'
      },
      thumb: ASSETS.wheel
    }
  ];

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

  function resolveServerProfile(districtNum, nowDate = new Date(), lang) {
    const L = activeLang(lang);
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    const hasServer = Number.isFinite(n) && n > 0;

    if (!hasServer) {
      const fallback = SERVER_MILESTONES[1]; // Default G2 when no server number entered
      return {
        hasServer: false,
        serverNum: '',
        ageDays: null,
        gen: fallback.gen,
        ageRangeLabel: fallback.ageRangeLabel[L],
        stageTitle: fallback.stageTitle[L],
        tip: fallback.tip[L],
        features: { ...fallback.features },
        unlocks: [...fallback.unlocks[L]]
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

    const unlocks = milestone.unlocks[L].map(u => {
      if (milestone.gen === 'G2' && (u.includes('متجر الواحة') || u.includes('Oasis Shop'))) {
        if (L === 'en') {
          return ageDays >= 48 ? 'Oasis Shop (Unlocked Now)' : 'Oasis Shop (Opens around Day 48)';
        }
        return ageDays >= 48 ? 'متجر الواحة (مفتوح الآن)' : 'متجر الواحة (يفتح حول يوم 48)';
      }
      return u;
    });

    return {
      hasServer: true,
      serverNum: String(n),
      ageDays,
      gen: milestone.gen,
      ageRangeLabel: milestone.ageRangeLabel[L],
      stageTitle: milestone.stageTitle[L],
      tip: milestone.tip[L],
      features,
      unlocks
    };
  }

  function getAutoAllianceDuelDay(serverProfile, nowDate = new Date(), lang) {
    const L = activeLang(lang);
    const utcDay = nowDate.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
    const hasSvs = Boolean(serverProfile?.features?.svsRaid);

    if (utcDay === 0) {
      if (L === 'en') {
        const sundayDetail = hasSvs
          ? 'Sunday: Rest & Field Relief Day after SvS Raid (recovers up to 100% wounded)'
          : 'Sunday: Rest Day & preparation for the next Alliance Duel cycle (Monday)';
        return {
          day: 0,
          isRestDay: true,
          shortLabel: hasSvs ? 'Sun: Rest / SvS Relief' : 'Sun: Rest Day',
          stageLabel: sundayDetail,
          detailLabel: sundayDetail
        };
      }
      const sundayDetailAr = hasSvs
        ? 'الأحد: يوم راحة وإغاثة ميدانية بعد غارة SvS (تعيد حتى 100% من الجرحى)'
        : 'الأحد: يوم راحة واستعداد لبداية دورة مبارزة التحالف (الإثنين)';
      return {
        day: 0,
        isRestDay: true,
        shortLabel: hasSvs ? 'الأحد: راحة / إغاثة SvS' : 'الأحد: يوم راحة',
        stageLabel: sundayDetailAr,
        detailLabel: sundayDetailAr
      };
    }

    const stage = ALLIANCE_DUEL_STAGES.find(s => s.day === utcDay) || ALLIANCE_DUEL_STAGES[0];
    const stageName = (utcDay === 6 && hasSvs && stage.svsTitle) ? stage.svsTitle[L] : stage.title[L];

    if (L === 'en') {
      return {
        day: utcDay,
        isRestDay: false,
        shortLabel: `Today: Stage ${utcDay}`,
        stageLabel: stageName,
        detailLabel: `Today (UTC): ${stageName}`
      };
    }
    return {
      day: utcDay,
      isRestDay: false,
      shortLabel: `اليوم: المرحلة ${utcDay}`,
      stageLabel: stageName,
      detailLabel: `اليوم (UTC): ${stageName}`
    };
  }

  function getFilteredAllianceDuelStages(serverProfile, lang) {
    const L = activeLang(lang);
    const features = serverProfile?.features || SERVER_MILESTONES[1].features;
    return ALLIANCE_DUEL_STAGES.map(st => {
      const title = (st.day === 6 && features.svsRaid && st.svsTitle) ? st.svsTitle[L] : st.title[L];
      const tasks = st.tasksList
        .filter(item => !item.requires || Boolean(features[item.requires]))
        .map(item => item[L])
        .join(' + ') + '.';
      return {
        day: st.day,
        title,
        tasks
      };
    });
  }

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
