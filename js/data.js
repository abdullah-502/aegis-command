/* =====================================================================
   TactikOps — Last Beacon Survival Tactical Data (js/data.js)
   Zero-Guess Architecture • UTC Calendar Anchor • 100% Original SVGs
   Bilingual AR / EN • Verified Seasonal Points • 3 Wizard Modes
   ===================================================================== */
'use strict';

window.TACTIKOPS_DATA = (() => {
  // Private FormSubmit AJAX endpoint (secret token — zero personal email in code, zero public counters)
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';

  function activeLang(lang) {
    if (lang === 'en' || lang === 'ar') return lang;
    return (window.TACTIKOPS_I18N && window.TACTIKOPS_I18N.getLang()) || 'ar';
  }

  // Hero Generations (G1 / G2 / G3) — User-Selected Only (Zero Server-Age Guessing)
  const HERO_GENERATIONS = [
    {
      gen: 'G1',
      stageTitle: { ar: 'الجيل الأول (G1)', en: 'Generation 1 (G1)' },
      tip: {
        ar: 'ركّز شظاياك الأساسية واحفظ تسريعاتك لأيام مبارزة التحالف بدلاً من صرفها فوراً.',
        en: 'Focus your core hero shards and save speedups for Alliance Duel days instead of spending them immediately.'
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
        ar: [
          'أبطال الجيل الأول (G1)',
          'الأنظمة الأساسية ومبارزة التحالف الأساسية'
        ],
        en: [
          'Generation 1 Heroes (G1)',
          'Core Systems & Standard Alliance Duel'
        ]
      }
    },
    {
      gen: 'G2',
      stageTitle: { ar: 'الجيل الثاني (G2)', en: 'Generation 2 (G2)' },
      tip: {
        ar: 'استفد من سفن الشحن ومتجر الواحة ووزّع تسريعاتك على مراحل مبارزة التحالف بدون هدر.',
        en: 'Leverage Cargo Ships and Oasis Shop, and time your speedups across Alliance Duel stages with zero waste.'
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
        ar: [
          'أبطال الجيل الثاني (G2)',
          'سفن الشحن (Tides of Trade) في الأيام 1–3',
          'متجر الواحة'
        ],
        en: [
          'Generation 2 Heroes (G2)',
          'Cargo Ships (Tides of Trade) on Days 1–3',
          'Oasis Shop'
        ]
      }
    },
    {
      gen: 'G3',
      stageTitle: { ar: 'الجيل الثالث (G3)', en: 'Generation 3 (G3)' },
      tip: {
        ar: 'نسّق دفعات التدريب والعتاد الحصري مع مراحل مبارزة التحالف وغارة SvS (الإغاثة الميدانية 100%).',
        en: 'Align training batches and Exclusive Gear with Alliance Duel stages and SvS Raid (100% Field Relief).'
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
        ar: [
          'أبطال الجيل الثالث (G3)',
          'سفن الشحن ومتجر الواحة',
          'عصر اللومن والعتاد الحصري',
          'غارة التحالف (SvS) + الإغاثة الميدانية 100%'
        ],
        en: [
          'Generation 3 Heroes (G3)',
          'Cargo Ships & Oasis Shop',
          'Lumen Era & Exclusive Gear',
          'SvS Alliance Raid + 100% Field Relief'
        ]
      }
    }
  ];

  // 1-Click Alliance Duel Day Options (Days 1–6 + Off-Cycle)
  const DUEL_DAY_OPTIONS = [
    { day: 1, short: { ar: 'يوم 1', en: 'Day 1' }, name: { ar: 'توسّع سريع', en: 'Rapid Expansion' } },
    { day: 2, short: { ar: 'يوم 2', en: 'Day 2' }, name: { ar: 'نمو الأبطال', en: 'Hero Growth' } },
    { day: 3, short: { ar: 'يوم 3', en: 'Day 3' }, name: { ar: 'تطهير التهديدات', en: 'Threat Elimination' } },
    { day: 4, short: { ar: 'يوم 4', en: 'Day 4' }, name: { ar: 'تدريب الجنود', en: 'Troop Training' } },
    { day: 5, short: { ar: 'يوم 5', en: 'Day 5' }, name: { ar: 'جاهزية كاملة', en: 'Full Readiness' } },
    { day: 6, short: { ar: 'يوم 6', en: 'Day 6' }, name: { ar: 'طفرة القوة', en: 'Power Surge' } },
    { day: 0, short: { ar: 'خارج الجولة', en: 'Off-Cycle' }, name: { ar: 'راحة / بين الجولات', en: 'Rest / Between Cycles' } }
  ];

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

  // 100% Original Tactical Vector SVGs (Zero Game Assets or Derived Images)
  const TACTICAL_SVGS = {
    shielder: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-svg" aria-hidden="true">
      <defs>
        <linearGradient id="sh-grad" x1="12" y1="8" x2="68" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFB067"/>
          <stop offset="100%" stop-color="#FF6B1A"/>
        </linearGradient>
      </defs>
      <path d="M40 8L64 17V39C64 55 53.5 66.5 40 72C26.5 66.5 16 55 16 39V17L40 8Z" fill="rgba(255,107,26,0.12)" stroke="url(#sh-grad)" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M40 16L56 22.5V38.5C56 50.2 48.6 58.6 40 63C31.4 58.6 24 50.2 24 38.5V22.5L40 16Z" fill="rgba(5,6,8,0.65)" stroke="rgba(255,176,103,0.45)" stroke-width="1.5"/>
      <path d="M40 25V55M29 36H51" stroke="url(#sh-grad)" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="40" cy="36" r="4" fill="#FFB067"/>
    </svg>`,

    ranger: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-svg" aria-hidden="true">
      <defs>
        <linearGradient id="rn-grad" x1="10" y1="10" x2="70" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFB067"/>
          <stop offset="100%" stop-color="#FF6B1A"/>
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="24" fill="rgba(255,107,26,0.1)" stroke="url(#rn-grad)" stroke-width="2.4"/>
      <circle cx="40" cy="40" r="13" stroke="rgba(255,176,103,0.55)" stroke-width="1.6" stroke-dasharray="4 3"/>
      <path d="M40 8V22M40 58V72M8 40H22M58 40H72" stroke="url(#rn-grad)" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M29 51L51 29M43 29H51V37" stroke="#FFB067" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="40" cy="40" r="3.5" fill="#FF6B1A"/>
    </svg>`,

    rider: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-svg" aria-hidden="true">
      <defs>
        <linearGradient id="rd-grad" x1="12" y1="14" x2="68" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFB067"/>
          <stop offset="100%" stop-color="#FF6B1A"/>
        </linearGradient>
      </defs>
      <path d="M16 54L36 22L44 34L64 16L54 58L40 48L16 54Z" fill="rgba(255,107,26,0.13)" stroke="url(#rd-grad)" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M22 62H58" stroke="rgba(255,176,103,0.55)" stroke-width="2" stroke-linecap="round"/>
      <path d="M28 67H52" stroke="rgba(255,107,26,0.45)" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M48 26L64 16L60 33" stroke="#FFB067" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    rally_sync: `<svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <defs>
        <linearGradient id="rs-bg" x1="0" y1="0" x2="320" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#141720"/>
          <stop offset="100%" stop-color="#07090E"/>
        </linearGradient>
        <linearGradient id="rs-acc" x1="110" y1="15" x2="210" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFB067"/>
          <stop offset="100%" stop-color="#FF6B1A"/>
        </linearGradient>
      </defs>
      <rect width="320" height="120" rx="14" fill="url(#rs-bg)"/>
      <path d="M0 60H320M160 0V120" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
      <circle cx="160" cy="60" r="44" stroke="rgba(255,107,26,0.22)" stroke-width="1.5" stroke-dasharray="5 5"/>
      <circle cx="160" cy="60" r="28" fill="rgba(255,107,26,0.08)" stroke="url(#rs-acc)" stroke-width="2"/>
      <circle cx="160" cy="60" r="10" stroke="#FFB067" stroke-width="1.8"/>
      <circle cx="160" cy="60" r="3.5" fill="#FF6B1A"/>
      <path d="M56 30L132 52M56 90L132 68M264 30L188 52M264 90L188 68" stroke="url(#rs-acc)" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 4"/>
      <circle cx="56" cy="30" r="5" fill="#FF6B1A"/>
      <circle cx="56" cy="90" r="5" fill="#FFB067"/>
      <circle cx="264" cy="30" r="5" fill="#FFB067"/>
      <circle cx="264" cy="90" r="5" fill="#FF6B1A"/>
    </svg>`,

    alliance_codex: `<svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <defs>
        <linearGradient id="ac-bg" x1="0" y1="0" x2="320" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#141720"/>
          <stop offset="100%" stop-color="#07090E"/>
        </linearGradient>
        <linearGradient id="ac-acc" x1="70" y1="20" x2="250" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFB067"/>
          <stop offset="100%" stop-color="#FF6B1A"/>
        </linearGradient>
      </defs>
      <rect width="320" height="120" rx="14" fill="url(#ac-bg)"/>
      <rect x="64" y="18" width="192" height="84" rx="12" fill="rgba(255,255,255,0.03)" stroke="rgba(255,107,26,0.38)" stroke-width="1.6"/>
      <path d="M108 36L128 44V62C128 74 119 82 108 86C97 82 88 74 88 62V44L108 36Z" fill="rgba(255,107,26,0.16)" stroke="url(#ac-acc)" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="108" cy="59" r="5" fill="#FFB067"/>
      <rect x="144" y="38" width="90" height="10" rx="5" fill="url(#ac-acc)"/>
      <rect x="144" y="56" width="70" height="7" rx="3.5" fill="rgba(255,255,255,0.22)"/>
      <rect x="144" y="70" width="84" height="7" rx="3.5" fill="rgba(255,255,255,0.14)"/>
      <circle cx="232" cy="84" r="6" stroke="#FFB067" stroke-width="1.8"/>
    </svg>`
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
    { id: 'shielder', label: { ar: 'مدرّعون', en: 'Shielder' }, svg: TACTICAL_SVGS.shielder },
    { id: 'ranger', label: { ar: 'رماة', en: 'Ranger' }, svg: TACTICAL_SVGS.ranger },
    { id: 'rider', label: { ar: 'فرسان', en: 'Rider' }, svg: TACTICAL_SVGS.rider }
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

  // Exactly 2 upcoming tools for quiet private voting (zero public counters, 100% original SVG art)
  const UPCOMING_TOOLS = [
    {
      id: 'rally_sync',
      title: { ar: 'مسرح الحشود وتزامن المبنى', en: 'Rally Sync & Building Timer' },
      subtitle: {
        ar: 'تنسيق وصول الحشود على المبنى والأبراج بدقة الثانية.',
        en: 'Synchronize rally landings on towers and beacons down to the exact second.'
      },
      svg: TACTICAL_SVGS.rally_sync
    },
    {
      id: 'alliance_codex',
      title: { ar: 'مولّد بطاقات التحالف وموسوعة الأبطال', en: 'Alliance Card Generator & Hero Codex' },
      subtitle: {
        ar: 'بطاقات PNG جاهزة لديسكورد + دليل الأبطال ودعم الحشد.',
        en: 'Discord-ready PNG cards + complete hero & rally support guide.'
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
        stageTitle: L === 'en' ? 'Generation Not Selected' : 'الجيل غير محدد',
        tip: L === 'en'
          ? 'District schedules vary by server — pick your current day once and we\'ll track your calendar automatically in UTC.'
          : 'جداول المقاطعات تختلف حسب السيرفر — اختر يومك الحالي مرة واحدة وسنتابع تقويمك تلقائياً بتوقيت UTC.',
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
        shortLabel: L === 'en' ? 'Set Duel Day' : 'حدّد يوم الجولة',
        stageLabel: L === 'en' ? 'Select your current Alliance Duel day (1–6 or Off-Cycle)' : 'اختر يوم مبارزة التحالف الحالي في مقاطعتك (1–6 أو خارج الجولة)',
        detailLabel: L === 'en' ? 'Not set yet — pick your current day once for automatic UTC tracking' : 'لم يُحدد بعد — اختر يومك الحالي مرة واحدة للمتابعة التلقائية بتوقيت UTC'
      };
    }

    const todayUtcMs = getUtcDayStartMs(nowDate);
    const deltaDays = Math.round((todayUtcMs - anchorUtcMs) / 86400000);
    const currentDay = (((anchorDayValue + deltaDays) % 7) + 7) % 7;
    const hasSvs = Boolean(districtProfile?.features?.svsRaid);

    if (currentDay === 0) {
      if (L === 'en') {
        const restDetail = hasSvs
          ? 'Off-Cycle: Rest & Field Relief Day after SvS Raid (recovers up to 100% wounded)'
          : 'Off-Cycle: Rest Day & preparation for the next Alliance Duel cycle';
        return {
          configured: true,
          day: 0,
          isRestDay: true,
          shortLabel: hasSvs ? 'Off-Cycle / SvS Relief' : 'Off-Cycle (Rest)',
          stageLabel: restDetail,
          detailLabel: restDetail
        };
      }
      const restDetailAr = hasSvs
        ? 'خارج الجولة: يوم راحة وإغاثة ميدانية بعد غارة SvS (تعيد حتى 100% من الجرحى)'
        : 'خارج الجولة: يوم راحة واستعداد لبداية دورة مبارزة التحالف القادمة';
      return {
        configured: true,
        day: 0,
        isRestDay: true,
        shortLabel: hasSvs ? 'خارج الجولة / إغاثة SvS' : 'خارج الجولة (راحة)',
        stageLabel: restDetailAr,
        detailLabel: restDetailAr
      };
    }

    const stage = ALLIANCE_DUEL_STAGES.find(s => s.day === currentDay) || ALLIANCE_DUEL_STAGES[0];
    const stageName = (currentDay === 6 && hasSvs && stage.svsTitle) ? stage.svsTitle[L] : stage.title[L];

    if (L === 'en') {
      return {
        configured: true,
        day: currentDay,
        isRestDay: false,
        shortLabel: `Today: Day ${currentDay}`,
        stageLabel: stageName,
        detailLabel: `Today (UTC): ${stageName}`
      };
    }
    return {
      configured: true,
      day: currentDay,
      isRestDay: false,
      shortLabel: `اليوم: المرحلة ${currentDay}`,
      stageLabel: stageName,
      detailLabel: `اليوم (UTC): ${stageName}`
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
        .join(' + ') + '.';
      return {
        day: st.day,
        title,
        tasks
      };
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
