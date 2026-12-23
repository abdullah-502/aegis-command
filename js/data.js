/* =====================================================================
   TactikOps — Last Beacon Survival Tactical Data (js/data.js)
   Zero-Guess UTC Calendar • 100% Original Geometric SVGs • Zero Emojis
   Bilingual AR / EN • Verified Seasonal Points • 3 Wizard Modes
   ===================================================================== */
'use strict';

window.TACTIKOPS_DATA = (() => {
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';

  function activeLang(lang) {
    if (lang === 'en' || lang === 'ar') return lang;
    return (window.TACTIKOPS_I18N && window.TACTIKOPS_I18N.getLang()) || 'ar';
  }

  const HERO_GENERATIONS = [
    {
      gen: 'G1',
      stageTitle: { ar: 'الجيل الأول (G1)', en: 'Generation 1 (G1)' },
      tip: {
        ar: 'احفظ التسريعات لأيام مبارزة التحالف ولا تصرفها خارج الحدث.',
        en: 'Hold speedups for Alliance Duel days — zero off-day waste.'
      },
      features: {
        baseSystems: true,
        cargoShips: false,
        oasisShop: false,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false
      },
      unlocks: {
        ar: ['أبطال G1', 'الأنظمة الأساسية ومبارزة التحالف'],
        en: ['G1 Heroes', 'Core Systems & Alliance Duel']
      }
    },
    {
      gen: 'G2',
      stageTitle: { ar: 'الجيل الثاني (G2)', en: 'Generation 2 (G2)' },
      tip: {
        ar: 'نسّق سفن الشحن ومتجر الواحة مع مراحل مبارزة التحالف.',
        en: 'Align Cargo Ships and Oasis Shop with Alliance Duel stages.'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: false,
        exclusiveGear: false,
        svsRaid: false
      },
      unlocks: {
        ar: ['أبطال G2', 'سفن الشحن (أيام 1–3)', 'متجر الواحة'],
        en: ['G2 Heroes', 'Cargo Ships (Days 1–3)', 'Oasis Shop']
      }
    },
    {
      gen: 'G3',
      stageTitle: { ar: 'الجيل الثالث (G3)', en: 'Generation 3 (G3)' },
      tip: {
        ar: 'طابق دفعات التدريب والعتاد الحصري مع SvS (الإغاثة الميدانية 100%).',
        en: 'Sync training batches & Exclusive Gear with SvS (100% Field Relief).'
      },
      features: {
        baseSystems: true,
        cargoShips: true,
        oasisShop: true,
        lumenEra: true,
        exclusiveGear: true,
        svsRaid: true
      },
      unlocks: {
        ar: ['أبطال G3', 'سفن الشحن والواحة', 'عصر اللومن والعتاد الحصري', 'غارة SvS + إغاثة 100%'],
        en: ['G3 Heroes', 'Cargo & Oasis', 'Lumen Era & Exclusive Gear', 'SvS Raid + 100% Relief']
      }
    }
  ];

  const DUEL_DAY_OPTIONS = [
    { day: 1, short: { ar: 'يوم 1', en: 'Day 1' }, name: { ar: 'توسّع سريع', en: 'Expansion' } },
    { day: 2, short: { ar: 'يوم 2', en: 'Day 2' }, name: { ar: 'نمو الأبطال', en: 'Hero Growth' } },
    { day: 3, short: { ar: 'يوم 3', en: 'Day 3' }, name: { ar: 'تطهير التهديدات', en: 'Threats' } },
    { day: 4, short: { ar: 'يوم 4', en: 'Day 4' }, name: { ar: 'تدريب الجنود', en: 'Training' } },
    { day: 5, short: { ar: 'يوم 5', en: 'Day 5' }, name: { ar: 'جاهزية كاملة', en: 'Readiness' } },
    { day: 6, short: { ar: 'يوم 6', en: 'Day 6' }, name: { ar: 'طفرة القوة', en: 'Power Surge' } },
    { day: 0, short: { ar: 'خارج الجولة', en: 'Off-Cycle' }, name: { ar: 'راحة / بين الجولات', en: 'Rest Day' } }
  ];

  const ALLIANCE_DUEL_STAGES = [
    {
      day: 1,
      title: { ar: 'المرحلة 1 — توسّع سريع', en: 'Stage 1 — Rapid Expansion' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'تسريعات بناء/أبحاث (بدون ياقوت)', en: 'Build/Tech Speedups (no gems)' }
      ]
    },
    {
      day: 2,
      title: { ar: 'المرحلة 2 — نمو الأبطال', en: 'Stage 2 — Hero Growth' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'نجوم الأبطال (برتقالي/بنفسجي/أزرق)', en: 'Hero Stars (Orange/Purple/Blue)' }
      ]
    },
    {
      day: 3,
      title: { ar: 'المرحلة 3 — تطهير التهديدات', en: 'Stage 3 — Threat Elimination' },
      tasksList: [
        { ar: 'سفن الشحن (Tides of Trade)', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'وحوش Lv.1-40 + حشود قراصنة Lv.1-7', en: 'Beasts Lv.1-40 + Pirate Rallies Lv.1-7' }
      ]
    },
    {
      day: 4,
      title: { ar: 'المرحلة 4 — تدريب الجنود', en: 'Stage 4 — Troop Training' },
      tasksList: [
        { ar: 'تدريب الجنود T1-T10', en: 'Train Troops T1–T10' },
        { ar: 'نوى ذكية', en: 'Smart Cores' },
        { ar: 'عتاد حصري', en: 'Exclusive Gear', requires: 'exclusiveGear' }
      ]
    },
    {
      day: 5,
      title: { ar: 'المرحلة 5 — جاهزية كاملة', en: 'Stage 5 — Full Readiness' },
      tasksList: [
        { ar: 'استخبارات + أجزاء الدرون + تسريعات (بناء/أبحاث/تدريب)', en: 'Intel + Drone Parts + Speedups (Build/Tech/Train)' }
      ]
    },
    {
      day: 6,
      title: { ar: 'المرحلة 6 — طفرة القوة', en: 'Stage 6 — Power Surge' },
      svsTitle: { ar: 'المرحلة 6 — طفرة القوة / غارة SvS', en: 'Stage 6 — Power Surge / SvS Raid' },
      tasksList: [
        { ar: 'تسريعات (بناء/أبحاث/تدريب) + شظايا برتقالية', en: 'Speedups + Orange Hero Shards' },
        { ar: 'عتاد حصري', en: 'Exclusive Gear', requires: 'exclusiveGear' },
        { ar: 'غارة SvS + إغاثة ميدانية 100%', en: 'SvS Raid + 100% Field Relief', requires: 'svsRaid' }
      ]
    }
  ];

  // 100% Original Sharp Geometric Tactical Emblems (Zero Glow Boxes, Inherit currentColor)
  const TACTICAL_SVGS = {
    // Infantry / Shielder: Angular beveled tactical shield chevron
    shielder: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-svg" aria-hidden="true">
      <polygon points="24,4 40,10 40,26 24,44 8,26 8,10" stroke="currentColor" stroke-width="2" fill="none"/>
      <polygon points="24,11 33,14.5 33,24.5 24,35 15,24.5 15,14.5" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.5" fill="none"/>
      <path d="M24 15V31M18 22H30" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>
    </svg>`,

    // Ranger: Precision tactical reticle & vector arrow
    ranger: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-svg" aria-hidden="true">
      <polygon points="24,6 42,24 24,42 6,24" stroke="currentColor" stroke-width="1.8" stroke-opacity="0.65" fill="none"/>
      <path d="M24 2V11M24 37V46M2 24H11M37 24H46" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>
      <path d="M17 31L31 17M23 17H31V25" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
      <rect x="22.5" y="22.5" width="3" height="3" fill="currentColor"/>
    </svg>`,

    // Rider: Twin forward thrust chevrons (spearhead velocity)
    rider: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-svg" aria-hidden="true">
      <polygon points="8,36 22,12 27,21 40,8 35,34 24,27" stroke="currentColor" stroke-width="2" stroke-linejoin="miter" fill="none"/>
      <path d="M10 41H38" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-opacity="0.7"/>
      <path d="M31 12H40V21" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>
    </svg>`,

    // Top-Up Route Geometric Emblems
    route_web: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <rect x="3" y="4" width="22" height="16" stroke="currentColor" stroke-width="1.8"/>
      <path d="M3 9H25M9 24H19M14 20V24" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
      <path d="M11 14L13 16L17 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    route_voucher: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <polygon points="3,7 25,7 25,11 22,14 25,17 25,21 3,21 3,17 6,14 3,11" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter"/>
      <path d="M11 11V17M15 12H20M15 16H19" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    route_inapp: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <rect x="7" y="3" width="14" height="22" stroke="currentColor" stroke-width="1.8"/>
      <path d="M7 8H21M7 20H21M12.5 22.5H15.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <path d="M11 14H17M14 11V17" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
    </svg>`,

    route_baseline: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" class="route-emblem" aria-hidden="true">
      <rect x="4" y="6" width="20" height="16" stroke="currentColor" stroke-width="1.6" stroke-opacity="0.7"/>
      <path d="M4 11H24M8 16H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
    </svg>`,

    rally_sync: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 48H320M160 0V96M80 0V96M240 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <polygon points="160,16 192,48 160,80 128,48" stroke="#FF6B1A" stroke-width="1.6" fill="none"/>
      <polygon points="160,28 180,48 160,68 140,48" stroke="#8A919E" stroke-width="1.2" fill="none"/>
      <rect x="157" y="45" width="6" height="6" fill="#FF6B1A"/>
      <path d="M48 24L136 44M48 72L136 52M272 24L184 44M272 72L184 52" stroke="#8A919E" stroke-width="1.4" stroke-dasharray="4 4"/>
      <rect x="44" y="20" width="8" height="8" stroke="#FF6B1A" stroke-width="1.5"/>
      <rect x="44" y="68" width="8" height="8" stroke="#8A919E" stroke-width="1.5"/>
      <rect x="268" y="20" width="8" height="8" stroke="#8A919E" stroke-width="1.5"/>
      <rect x="268" y="68" width="8" height="8" stroke="#FF6B1A" stroke-width="1.5"/>
    </svg>`,

    alliance_codex: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 48H320M160 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <polygon points="68,16 244,16 256,28 256,80 68,80" stroke="rgba(255,255,255,0.16)" stroke-width="1.4" fill="#0B0D10"/>
      <polygon points="104,30 120,36 120,54 104,66 88,54 88,36" stroke="#FF6B1A" stroke-width="1.8" fill="none"/>
      <rect x="102" y="45" width="4" height="4" fill="#FF6B1A"/>
      <rect x="138" y="34" width="94" height="6" fill="#FF6B1A"/>
      <rect x="138" y="48" width="72" height="4" fill="rgba(255,255,255,0.22)"/>
      <rect x="138" y="58" width="84" height="4" fill="rgba(255,255,255,0.12)"/>
    </svg>`
  };

  const VERIFIED_SEASONAL_POINTS = {
    T1: 5, T2: 7, T3: 10, T4: 15, T5: 22,
    T6: 32, T7: 46, T8: 64, T9: 88, T10: 118
  };

  const TIER_BASE_TIME_WEIGHT = {
    T1: 12, T2: 17, T3: 24, T4: 34, T5: 48,
    T6: 66, T7: 88, T8: 114, T9: 146, T10: 184
  };

  const TROOP_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];

  const TROOP_CLASSES = [
    { id: 'shielder', label: { ar: 'مشاة', en: 'Infantry' }, svg: TACTICAL_SVGS.shielder },
    { id: 'ranger', label: { ar: 'رماة', en: 'Ranger' }, svg: TACTICAL_SVGS.ranger },
    { id: 'rider', label: { ar: 'فرسان', en: 'Rider' }, svg: TACTICAL_SVGS.rider }
  ];

  const CALC_MODES = [
    {
      id: 'by_count',
      num: '01',
      title: { ar: 'حسب العدد', en: 'By Count' },
      desc: {
        ar: 'كم تسريع ونقطة لعدد محدد من الجنود.',
        en: 'Exact speedups, batches, and points for a troop count.'
      },
      short: { ar: 'العدد', en: 'Count' }
    },
    {
      id: 'by_speedups',
      num: '02',
      title: { ar: 'حسب التسريعات', en: 'By Speedups' },
      desc: {
        ar: 'كم جندي ونقطة يجيبها رصيد تسريعاتك.',
        en: 'Exact troops and points from your speedup balance.'
      },
      short: { ar: 'التسريعات', en: 'Speedups' }
    },
    {
      id: 'by_target_points',
      num: '03',
      title: { ar: 'هدف النقاط', en: 'Target Points' },
      desc: {
        ar: 'أقل عدد جنود وتسريعات لإغلاق الصندوق.',
        en: 'Minimum troops & speedups to lock your chest goal.'
      },
      short: { ar: 'هدف النقاط', en: 'Target Pts' }
    }
  ];

  const TROOP_EVENT_PRESETS = [
    {
      id: 'seasonal',
      title: { ar: 'الموسمية', en: 'Seasonal' },
      badge: { ar: 'موثّق 100%', en: 'Verified' },
      verified: true
    },
    {
      id: 'vs',
      title: { ar: 'مبارزة VS', en: 'Alliance VS' },
      badge: { ar: 'قيم سيرفرك', en: 'Custom' },
      verified: false
    },
    {
      id: 'kots',
      title: { ar: 'ملك البحار', en: 'King of Seas' },
      badge: { ar: 'قيم سيرفرك', en: 'Custom' },
      verified: false
    },
    {
      id: 'custom',
      title: { ar: 'مخصصة', en: 'Custom' },
      badge: { ar: 'يدوي', en: 'Manual' },
      verified: false
    }
  ];

  const UPCOMING_TOOLS = [
    {
      id: 'rally_sync',
      title: { ar: 'تزامن الحشود والمبنى', en: 'Rally Sync Timer' },
      subtitle: {
        ar: 'توقيت وصول الحشود بدقة الثانية.',
        en: 'Second-accurate multi-rally landing sync.'
      },
      svg: TACTICAL_SVGS.rally_sync
    },
    {
      id: 'alliance_codex',
      title: { ar: 'بطاقات التحالف والأبطال', en: 'Alliance Cards & Codex' },
      subtitle: {
        ar: 'تصدير بطاقات ديسكورد + مرجع دعم الحشد.',
        en: 'Discord PNG cards + rally support codex.'
      },
      svg: TACTICAL_SVGS.alliance_codex
    }
  ];

  function getUtcDayStartMs(dateObj = new Date()) {
    return Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate(), 0, 0, 0, 0);
  }

  function resolveDistrictProfile(districtNum, heroGen, lang) {
    const L = activeLang(lang);
    const cleaned = String(districtNum || '').replace(/\D/g, '').slice(0, 8);
    const hasDistrict = cleaned.length > 0;
    const validGen = HERO_GENERATIONS.find(g => g.gen === heroGen) || null;

    if (!validGen) {
      return {
        hasDistrict,
        districtNum: cleaned,
        hasGen: false,
        gen: '',
        stageTitle: L === 'en' ? 'Gen Unset' : 'الجيل غير محدد',
        tip: L === 'en'
          ? 'Set your current duel day once — auto-tracks at 00:00 UTC.'
          : 'حدّد يوم جولتك مرة واحدة للمتابعة التلقائية بـ UTC.',
        features: {
          baseSystems: true,
          cargoShips: false,
          oasisShop: false,
          lumenEra: false,
          exclusiveGear: false,
          svsRaid: false
        },
        unlocks: []
      };
    }

    return {
      hasDistrict,
      districtNum: cleaned,
      hasGen: true,
      gen: validGen.gen,
      stageTitle: validGen.stageTitle[L],
      tip: validGen.tip[L],
      features: { ...validGen.features },
      unlocks: [...validGen.unlocks[L]]
    };
  }

  function getTrackedAllianceDuelDay(anchorDayValue, anchorUtcMs, districtProfile, nowDate = new Date(), lang) {
    const L = activeLang(lang);
    const hasAnchor = Number.isInteger(anchorDayValue)
      && anchorDayValue >= 0
      && anchorDayValue <= 6
      && Number.isFinite(anchorUtcMs);

    if (!hasAnchor) {
      return {
        configured: false,
        day: null,
        isRestDay: false,
        shortLabel: L === 'en' ? 'Day Unset' : 'ضبط اليوم',
        stageLabel: L === 'en' ? 'Select current Alliance Duel day (1–6 or Off-Cycle)' : 'اختر يوم مبارزة التحالف الحالي (1–6 أو خارج الجولة)',
        detailLabel: L === 'en' ? 'Not set — pick current day once for UTC tracking' : 'غير محدد — اختر يومك الحالي للمتابعة بتوقيت UTC'
      };
    }

    const todayUtcMs = getUtcDayStartMs(nowDate);
    const deltaDays = Math.round((todayUtcMs - anchorUtcMs) / 86400000);
    const currentDay = (((anchorDayValue + deltaDays) % 7) + 7) % 7;
    const hasSvs = Boolean(districtProfile?.features?.svsRaid);

    if (currentDay === 0) {
      if (L === 'en') {
        const restDetail = hasSvs
          ? 'Off-Cycle: SvS Field Relief (up to 100% wounded recovery)'
          : 'Off-Cycle: Rest & prep before next duel cycle';
        return {
          configured: true, day: 0, isRestDay: true,
          shortLabel: hasSvs ? 'SvS Relief' : 'Off-Cycle',
          stageLabel: restDetail, detailLabel: restDetail
        };
      }
      const restDetailAr = hasSvs
        ? 'خارج الجولة: إغاثة ميدانية بعد SvS (حتى 100%)'
        : 'خارج الجولة: راحة واستعداد للدورة القادمة';
      return {
        configured: true, day: 0, isRestDay: true,
        shortLabel: hasSvs ? 'إغاثة SvS' : 'خارج الجولة',
        stageLabel: restDetailAr, detailLabel: restDetailAr
      };
    }

    const stage = ALLIANCE_DUEL_STAGES.find(s => s.day === currentDay) || ALLIANCE_DUEL_STAGES[0];
    const stageName = (currentDay === 6 && hasSvs && stage.svsTitle) ? stage.svsTitle[L] : stage.title[L];

    if (L === 'en') {
      return {
        configured: true, day: currentDay, isRestDay: false,
        shortLabel: `Day ${currentDay}`,
        stageLabel: stageName,
        detailLabel: `UTC: ${stageName}`
      };
    }
    return {
      configured: true, day: currentDay, isRestDay: false,
      shortLabel: `اليوم ${currentDay}`,
      stageLabel: stageName,
      detailLabel: `UTC: ${stageName}`
    };
  }

  function getFilteredAllianceDuelStages(districtProfile, lang) {
    const L = activeLang(lang);
    const features = districtProfile?.features || HERO_GENERATIONS[0].features;
    return ALLIANCE_DUEL_STAGES.map(st => {
      const title = (st.day === 6 && features.svsRaid && st.svsTitle) ? st.svsTitle[L] : st.title[L];
      const tasks = st.tasksList
        .filter(item => !item.requires || Boolean(features[item.requires]))
        .map(item => item[L])
        .join(' + ');
      return { day: st.day, title, tasks };
    });
  }

  return {
    PRIVATE_VOTE_ENDPOINT,
    HERO_GENERATIONS,
    DUEL_DAY_OPTIONS,
    ALLIANCE_DUEL_STAGES,
    TACTICAL_SVGS,
    VERIFIED_SEASONAL_POINTS,
    TIER_BASE_TIME_WEIGHT,
    TROOP_TIERS,
    TROOP_CLASSES,
    CALC_MODES,
    TROOP_EVENT_PRESETS,
    UPCOMING_TOOLS,
    getUtcDayStartMs,
    resolveDistrictProfile,
    getTrackedAllianceDuelDay,
    getFilteredAllianceDuelStages
  };
})();
