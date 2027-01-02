/* =====================================================================
   TactikOps — Last Beacon Survival Tactical Data & Math Engine (js/data.js)
   Zero-Guess UTC Calendar • Late-2026 v2.8.0 Sync • Additive Denominator Law
   100% Original Geometric SVGs • Zero Emojis • Bilingual AR / EN
   ===================================================================== */
'use strict';

window.TACTIKOPS_DATA = (() => {
  const PRIVATE_VOTE_ENDPOINT = 'https://formsubmit.co/ajax/e5f40a45bad681d74c96ba66cb636d57';
  const ASSET_VERSION = 'tactikops27';

  // Future-ready Hero Media Slot — swap `type` to 'video' or 'glb' without touching UI code
  const HERO_MEDIA_CONFIG = {
    type: 'webgl', // 'webgl' | 'image' | 'video' | 'glb'
    src: `assets/art/vista-command.webp?v=${ASSET_VERSION}`,
    poster: `assets/art/vista-command.webp?v=${ASSET_VERSION}`,
    vistas: [
      `assets/art/vista-command.webp?v=${ASSET_VERSION}`,
      `assets/art/vista-barracks.webp?v=${ASSET_VERSION}`,
      `assets/art/vista-vault.webp?v=${ASSET_VERSION}`,
      `assets/art/vista-warroom.webp?v=${ASSET_VERSION}`
    ],
    alt: {
      ar: 'منصة قيادة ومنارة TactikOps الساحلية',
      en: 'TactikOps Coastal Command Platform & Beacon'
    },
    videoSources: [
      { src: 'assets/hero-room.webm', type: 'video/webm' },
      { src: 'assets/hero-room.mp4', type: 'video/mp4' }
    ],
    glbSrc: 'assets/hero-room.glb'
  };

  // Optional Tactical Audio Studio — STRICTLY muted & off by default (zero autoplay, zero WebAudio synth)
  const STUDIO_AUDIO_CONFIG = {
    defaultMuted: true,
    sfx: {
      click: `assets/audio/sfx-click.mp3?v=${ASSET_VERSION}`,
      whoosh: `assets/audio/sfx-whoosh.mp3?v=${ASSET_VERSION}`,
      hover: `assets/audio/sfx-hover.mp3?v=${ASSET_VERSION}`
    },
    ambient: {
      enabled: false,
      src: '' // Optional local MP3 slot — disabled by default so zero 404 requests occur
    }
  };

  function activeLang(lang) {
    if (lang === 'en' || lang === 'ar') return lang;
    return (window.TACTIKOPS_I18N && window.TACTIKOPS_I18N.getLang()) || 'ar';
  }

  const HERO_GENERATIONS = [
    {
      gen: 'G1',
      ageRange: { min: 0, max: 44 },
      eraTag: { ar: '<45ي', en: '<45d' },
      stageTitle: { ar: 'الجيل G1', en: 'Gen 1 (G1)' },
      tip: {
        ar: 'احفظ التسريعات لأيام 4–6 • بلا هدر.',
        en: 'Hold speedups for Days 4–6 • zero waste.'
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
        ar: ['أبطال G1', 'مبارزة التحالف'],
        en: ['G1 Heroes', 'Alliance Duel']
      }
    },
    {
      gen: 'G2',
      ageRange: { min: 45, max: 134 },
      eraTag: { ar: '45–134ي', en: '45–134d' },
      stageTitle: { ar: 'الجيل G2', en: 'Gen 2 (G2)' },
      tip: {
        ar: 'طابق سفن الشحن وحرب الواحة مع المبارزة.',
        en: 'Sync Cargo Ships & Oasis War with Duel.'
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
        ar: ['أبطال G2', 'أمواج التجارة', 'حرب الواحة'],
        en: ['G2 Heroes', 'Trade Waves', 'Oasis War']
      }
    },
    {
      gen: 'G3',
      ageRange: { min: 135, max: 224 },
      eraTag: { ar: '135–224ي • اللومن', en: '135–224d • Lumen' },
      stageTitle: { ar: 'الجيل G3 — اللومن', en: 'Gen 3 (G3) — Lumen' },
      tip: {
        ar: 'طابق الدفعات مع SvS • إسعاف 100%.',
        en: 'Sync batches with SvS • 100% relief.'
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
        ar: ['أبطال G3', 'اللومن', 'عتاد حصري', 'SvS + إسعاف 100%'],
        en: ['G3 Heroes', 'Lumen Era', 'Exclusive Gear', 'SvS + 100% Relief']
      }
    },
    {
      gen: 'G4',
      ageRange: { min: 225, max: 9999 },
      eraTag: { ar: '≥225ي • نخبة', en: '≥225d • Endgame' },
      stageTitle: { ar: 'الجيل G4 — النخبة', en: 'Gen 4 (G4) — Endgame' },
      tip: {
        ar: 'توقيت SvS + نواة كمومية + عتاد حصري.',
        en: 'SvS timing + Quantum Core + Exclusive Gear.'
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
        ar: ['أبطال G4', 'اللومن', 'عتاد حصري', 'SvS + نواة كمومية'],
        en: ['G4 Heroes', 'Lumen Era', 'Exclusive Gear', 'SvS + Quantum Core']
      }
    }
  ];

  // ===================================================================
  // v24 3-TIER SERVER / COHORT / ALLIANCE SCHEDULE ARCHITECTURE
  // Tier 1: GLOBAL_EVENT_RULES (Game-wide constants & durations)
  // Tier 2: SERVER_COHORT_PRESETS (Selectable/editable cohort schedules)
  // Tier 3: ALLIANCE_TIMERS (Alliance-specific Leviathan Trap & Pirates)
  // ===================================================================
  const DEFAULT_DUEL_START_WEEKDAY = 1;

  // Tier 1: Unified global mechanics independent of server cohort
  const GLOBAL_EVENT_RULES = {
    resetServerTime: {
      hour: 0,
      minute: 0,
      second: 0,
      timeStr: '00:00:00',
      label: { ar: 'الريسيت 00:00 بتوقيت السيرفر', en: 'Reset 00:00 Server Time' }
    },
    defaultServerOffsetHours: 0, // UTC+0 default — explicitly labeled estimable/editable
    serverOffsetNote: {
      ar: 'توقيت السيرفر الافتراضي (قابل للتعديل)',
      en: 'Default Server Time (editable)'
    },
    leviathanTrap: {
      durationMin: 30,
      cadenceCalendarDays: 2,
      cadenceHours: 48,
      label: { ar: '30د / كل يومين تقويميين', en: '30m / every 2 calendar days' }
    },
    oasisWar: {
      durationMin: 45,
      minLegion1Active: 20,
      label: { ar: '45د / 20+ في الفيلق 1', en: '45m / 20+ in Legion 1' }
    },
    goldWar: {
      windowsServerTime: ['06:00', '18:00'],
      label: { ar: 'نوافذ 06:00 و 18:00 بتوقيت السيرفر', en: '06:00 & 18:00 Server Time windows' }
    },
    trainingTables: {
      allianceDuel: { T5: 6, T6: 9, T7: 12, T8: 17, T9: 22, T10: 30 },
      supremeSeaKing: { T5: 10, T6: 17, T7: 24, T8: 35, T9: 45, T10: 58 },
      t9BaseSec: 131,
      t9BreakevenPct: 118.3
    }
  };

  // Tier 2: Server Cohort Presets (Replaces blanket "Mon–Sat every week" assumption)
  // Mandatory 3-tier verification: 'verified' (مؤكَّد بلقطة) | 'expected' (متوقَّع) | 'needs_confirm' (يحتاج تأكيداً)
  const SERVER_COHORT_PRESETS = [
    {
      id: 'cohort_41',
      serverNum: '41',
      allianceExample: '[RIP]',
      name: { ar: 'قالب سيرفر #41', en: 'Server #41 Template' },
      summary: {
        ar: 'الجمعة 01/01 غير نشطة • البداية المسجّلة الإثنين 01/04 (لا تعميم أسبوعي تلقائي).',
        en: 'Fri 01/01 inactive • Recorded start Mon 01/04 (no blanket weekly Mon–Sat).'
      },
      observedInactiveDates: ['01/01'],
      recordedStartDate: '01/04',
      recordedStartIso: '2027-01-04',
      duelStartWeekday: 1,
      assumeWeeklyMonSat: false,
      defaultVerification: 'expected'
    },
    {
      id: 'cohort_generic',
      serverNum: '',
      allianceExample: '',
      name: { ar: 'سيرفر آخر (تأكيد يدوي)', en: 'Other Server (Manual Verify)' },
      summary: {
        ar: 'لا يفترض نشاط المبارزة تلقائياً — يحتاج تأكيداً من شاشة الفعاليات.',
        en: 'Does not assume Duel active — requires in-game confirmation.'
      },
      observedInactiveDates: [],
      recordedStartDate: '',
      recordedStartIso: '',
      duelStartWeekday: 1,
      assumeWeeklyMonSat: false,
      defaultVerification: 'needs_confirm'
    },
    {
      id: 'cohort_weekly_mon_sat',
      serverNum: '',
      allianceExample: '',
      name: { ar: 'تكرار الإثنين–السبت (يحتاج تأكيداً)', en: 'Weekly Mon–Sat (Needs Confirm)' },
      summary: {
        ar: 'خيار اختياري لدورة الإثنين–السبت — يبقى بوسم "يحتاج تأكيداً" حتى تؤكده بنقرة.',
        en: 'Opt-in Mon–Sat weekly cycle — stays "Needs Confirmation" until 1-click confirmed.'
      },
      observedInactiveDates: [],
      recordedStartDate: '',
      recordedStartIso: '',
      duelStartWeekday: 1,
      assumeWeeklyMonSat: true,
      defaultVerification: 'needs_confirm'
    },
    {
      id: 'cohort_custom',
      serverNum: '',
      allianceExample: '',
      name: { ar: 'جدول سيرفر مخصّص', en: 'Custom Server Schedule' },
      summary: {
        ar: 'حدّد يوم البداية أو اليوم الحالي لسيرفرك مع تأكيد محلي فوري.',
        en: 'Set your server start weekday or active day with local confirmation.'
      },
      observedInactiveDates: [],
      recordedStartDate: '',
      recordedStartIso: '',
      duelStartWeekday: 1,
      assumeWeeklyMonSat: false,
      defaultVerification: 'needs_confirm'
    }
  ];

  // Tier 3: Alliance-Specific Editable Timers (Neutral by default — #41 stays opt-in template only)
  const ALLIANCE_TIMERS = {
    serverOffsetHours: 0, // Estimated default (0) until player selects their server offset
    allianceTag: '',
    serverLabel: '',
    leviathanTrap: {
      anchorDate: '',
      serverTime: '',
      cadenceCalendarDays: 2,
      durationMin: 30,
      verification: 'needs_confirm'
    },
    pirateSiege: {
      weekday: 3,
      serverTime: '',
      waves: 20,
      verification: 'needs_confirm'
    }
  };

  const OFFICIAL_EVENTS = [
    { id: 'alliance_duel', name: { ar: 'مبارزة التحالف', en: 'Alliance Duel' }, cadence: { ar: 'حسب قالب السيرفر', en: 'Per server cohort' }, verification: 'expected', activeWeekdays: [], nextStartWeekday: 1 },
    { id: 'leviathan_trap', name: { ar: 'فخ ليفياثان', en: 'Leviathan Trap' }, cadence: { ar: '30د / كل يومين تقويميين', en: '30m / every 2 calendar days' }, verification: 'verified', activeWeekdays: [0, 1, 2, 3, 4, 5, 6], nextStartWeekday: 1 },
    { id: 'mine_battle', name: { ar: 'معركة المناجم', en: 'Mine Battle' }, cadence: { ar: 'حرب الذهب 06:00 / 18:00', en: 'Gold War 06:00 / 18:00' }, verification: 'expected', activeWeekdays: [2, 4, 6], nextStartWeekday: 2 },
    { id: 'wandering_beast', name: { ar: 'الوحش الهائم', en: 'Wandering Beast' }, cadence: { ar: 'دوري', en: 'Periodic' }, verification: 'expected', activeWeekdays: [1, 3, 5], nextStartWeekday: 1 },
    { id: 'alliance_showdown', name: { ar: 'مواجهة التحالف', en: 'Alliance Showdown' }, cadence: { ar: 'موسمي', en: 'Seasonal' }, verification: 'needs_confirm', activeWeekdays: [], nextStartWeekday: 1 },
    { id: 'oasis_war', name: { ar: 'حرب الواحة', en: 'Oasis War' }, cadence: { ar: '45د / 20+ في الفيلق 1', en: '45m / 20+ in Legion 1' }, verification: 'expected', activeWeekdays: [6, 0], nextStartWeekday: 6 },
    { id: 'trade_waves', name: { ar: 'أمواج التجارة', en: 'Trade Waves' }, cadence: { ar: 'أيام 1–3', en: 'Days 1–3' }, verification: 'verified', activeWeekdays: [1, 2, 3], nextStartWeekday: 1 },
    { id: 'sea_king', name: { ar: 'ملك البحار الأعظم', en: 'Supreme Sea King' }, cadence: { ar: '7 أيام • تسريع 45/د', en: '7d • Speedups 45/m' }, verification: 'verified', activeWeekdays: [1, 2, 3, 4, 5, 6, 0], nextStartWeekday: 1 },
    { id: 'interstellar_journey', name: { ar: 'رحلة بين النجوم', en: 'Interstellar Journey' }, cadence: { ar: 'فعالية خاصة', en: 'Special' }, verification: 'needs_confirm', activeWeekdays: [], nextStartWeekday: 1 },
    { id: 'undersea_adventure', name: { ar: 'مغامرة تحت البحر', en: 'Undersea Adventure' }, cadence: { ar: 'فعالية خاصة', en: 'Special' }, verification: 'needs_confirm', activeWeekdays: [], nextStartWeekday: 1 },
    { id: 'colosseum', name: { ar: 'الكولوسيوم', en: 'Colosseum' }, cadence: { ar: 'يومي', en: 'Daily' }, verification: 'verified', activeWeekdays: [0, 1, 2, 3, 4, 5, 6], nextStartWeekday: 1 }
  ];

  // -------------------------------------------------------------------
  // v21/v23 SURGICAL EVENT SCORING PROFILES (Synced to Late-2026 v2.8.0)
  // -------------------------------------------------------------------
  const EVENT_SCORING_PROFILES = {
    alliance_duel: {
      id: 'alliance_duel',
      name: { ar: 'مبارزة التحالف', en: 'Alliance Duel' },
      verification: 'verified',
      noRubies: true,
      trainingDays: [4],
      speedupDays: [1, 5, 6],
      speedupPtsPerMin: 0,
      troopPoints: {
        T1: 1, T2: 2, T3: 3, T4: 4, T5: 6,
        T6: 9, T7: 12, T8: 17, T9: 22, T10: 30
      }
    },
    supreme_sea_king: {
      id: 'supreme_sea_king',
      name: { ar: 'ملك البحار الأعظم (7 أيام)', en: 'Supreme King of the Seas (7d)' },
      verification: 'verified',
      noRubies: true,
      speedupDays: [1, 2, 5, 7],
      speedupPtsPerMin: 45,
      trainingDays: [4, 6],
      troopPoints: {
        T1: 1, T2: 3, T3: 5, T4: 7, T5: 10,
        T6: 17, T7: 24, T8: 35, T9: 45, T10: 58
      },
      days: [
        { day: 1, mode: 'speedup', ar: 'يوم 1: تسريعات (45/د بلا ياقوت)', en: 'Day 1: Speedups (45/m no Rubies)' },
        { day: 2, mode: 'speedup', ar: 'يوم 2: تسريعات (45/د بلا ياقوت) + أبطال', en: 'Day 2: Speedups (45/m no Rubies) + Heroes' },
        { day: 3, mode: 'materials', ar: 'يوم 3: مواد ونواة كمومية وعتاد حصري', en: 'Day 3: Materials, Quantum Core & Exclusive Gear' },
        { day: 4, mode: 'training', ar: 'يوم 4: تدريب الجنود (T1=1…T9=45•T10=58)', en: 'Day 4: Troop Training (T1=1…T9=45•T10=58)' },
        { day: 5, mode: 'speedup', ar: 'يوم 5: تسريعات (45/د بلا ياقوت)', en: 'Day 5: Speedups (45/m no Rubies)' },
        { day: 6, mode: 'training', ar: 'يوم 6: تدريب الجنود (T1–T10) + مواد', en: 'Day 6: Troop Training (T1–T10) + Materials' },
        { day: 7, mode: 'speedup', ar: 'يوم 7: تسريعات شاملة (45/د بلا ياقوت)', en: 'Day 7: All Speedups (45/m no Rubies)' }
      ],
      materials: [
        { id: 'quantum_core', pts: 60000, ar: 'نواة كمومية', en: 'Quantum Core' },
        { id: 'exclusive_gear', pts: 12000, ar: 'عتاد حصري', en: 'Exclusive Gear' },
        { id: 'treasure_spin', pts: 12000, ar: 'عجلة الكنز', en: 'Treasure Spin' },
        { id: 'gene_sequence', pts: 7000, ar: 'تسلسل جيني', en: 'Gene Sequence' },
        { id: 'smart_core', pts: 6000, ar: 'نواة ذكية', en: 'Smart Core' },
        { id: 'hero_shard_orange', pts: 4500, ar: 'شظية برتقالي', en: 'Orange Shard' },
        { id: 'lumen', pts: 3000, ar: 'لومن', en: 'Lumen' },
        { id: 'hero_shard_purple', pts: 1800, ar: 'شظية بنفسجي', en: 'Purple Shard' },
        { id: 'hero_shard_blue', pts: 530, ar: 'شظية أزرق', en: 'Blue Shard' },
        { id: 'drone_chip', pts: 100, ar: 'شريحة درون', en: 'Drone Chip' },
        { id: 'parts', pts: 50, ar: 'أجزاء', en: 'Parts' }
      ]
    }
  };

  // 1-Click Non-Weekly Event Toggles (Synced to Late-2026 v2.8.0)
  const NON_WEEKLY_EVENTS = [
    {
      id: 'supreme_sea_king',
      hasDayPicker: true,
      name: { ar: 'ملك البحار الأعظم', en: 'Supreme Sea King' },
      tag: { ar: '7 أيام • 45/د', en: '7d • 45/m' },
      rule: {
        ar: 'تسريعات أيام 1/2/5/7 = 45/د (بلا ياقوت) • تدريب 4 و6 (T9=45, T10=58).',
        en: 'Speedups D1/2/5/7 = 45/m (no Rubies) • Training D4 & D6 (T9=45, T10=58).'
      },
      verification: 'verified'
    },
    {
      id: 'gold_war',
      name: { ar: 'حرب الذهب', en: 'Gold War' },
      tag: { ar: '06:00 / 18:00 سيرفر', en: '06:00 / 18:00 Server' },
      rule: {
        ar: 'نوافذ 06:00 و 18:00 بتوقيت السيرفر • احتفظ بالتسريعات لأيام التدريب/التسريع المؤكّدة.',
        en: '06:00 & 18:00 Server Time windows • hold speedups for confirmed Training/Speedup days.'
      },
      verification: 'expected'
    },
    {
      id: 'oasis_war',
      name: { ar: 'الواحة', en: 'Oasis War' },
      tag: { ar: '45د / 20+ فيلق 1', en: '45m / 20+ Legion 1' },
      rule: {
        ar: '45 دقيقة قتال متواصل • سجّل 20+ نشطاً في الفيلق 1 وتنقلات سريعة.',
        en: '45m active battle • lock 20+ actives in Legion 1 with rapid TPs.'
      },
      verification: 'verified'
    },
    {
      id: 'pirates',
      name: { ar: 'القراصنة', en: 'Pirates' },
      tag: { ar: '20 موجة', en: '20 Waves' },
      rule: {
        ar: '20 موجة متصاعدة • أرسل تعزيزات الحامية للمدن المستهدفة (موجات 7/14/17/20).',
        en: '20 escalating waves • reinforce targeted cities (Waves 7/14/17/20).'
      },
      verification: 'verified'
    },
    {
      id: 'power_surge',
      name: { ar: 'طفرة القوة', en: 'Power Surge' },
      tag: { ar: 'قوة صافية', en: 'Net Power' },
      rule: {
        ar: 'طابق طفرة القوة مع يوم 4/6 • لا تصرف تسريعات منفردة.',
        en: 'Overlap Power Surge with D4/6 • never burn speedups solo.'
      },
      verification: 'expected'
    },
    {
      id: 'alliance_mobilization',
      name: { ar: 'تعبئة التحالف', en: 'Alliance Mobilization' },
      tag: { ar: 'مهام نقاط', en: 'Task Board' },
      rule: {
        ar: 'اختر مهام النقاط العالية المتقاطعة مع المبارزة (شظايا/تسريعات).',
        en: 'Pick high-pt tasks overlapping Duel (shards/speedups).'
      },
      verification: 'expected'
    },
    {
      id: 'ark',
      name: { ar: 'الفُلك', en: 'Ark' },
      tag: { ar: 'تكتيك فُلك', en: 'Ark Ops' },
      rule: {
        ar: 'تثبيت المسارات وتوزيع حامية Jessica/Ernest على النقاط المحورية.',
        en: 'Hold lanes & assign Jessica/Ernest garrison on key nodes.'
      },
      verification: 'needs_confirm'
    }
  ];

  // Zero-Typing Speed Presets (+50% / +120% / +200% / +280%)
  const SPEED_PRESETS = [
    { id: 'starter', pct: 50, ar: 'بداية +50%', en: 'Starter +50%' },
    { id: 'mid', pct: 120, ar: 'متوسط +120%', en: 'Mid +120%' },
    { id: 'advanced', pct: 200, ar: 'متقدم +200%', en: 'Advanced +200%' },
    { id: 'elite', pct: 280, ar: 'نخبة +280%', en: 'Elite +280%' }
  ];

  // Leviathan Trap Joiner Checker (Slot 1) vs War/Defense Garrison Roster
  const HERO_COMBAT_TIERS = {
    leviathan: {
      S: ['Noah', 'Adrian', 'Edith', 'Aoi', 'Na-yeon'],
      A: ['Zoey'],
      B: ['Karina', 'Ernest']
    },
    defense: {
      primary: ['Jessica', 'Ernest']
    }
  };

  // Late-2026 Last Beacon: Survival v2.8.0 — 6 Alliance Duel Phases + Relief/Rest Day
  const DUEL_DAY_OPTIONS = [
    { day: 1, short: { ar: 'يوم 1', en: 'Day 1' }, name: { ar: 'التوسع السريع', en: 'Rapid Expansion' } },
    { day: 2, short: { ar: 'يوم 2', en: 'Day 2' }, name: { ar: 'نمو الأبطال', en: 'Hero Growth' } },
    { day: 3, short: { ar: 'يوم 3', en: 'Day 3' }, name: { ar: 'تنظيف التهديدات', en: 'Threat Cleanup' } },
    { day: 4, short: { ar: 'يوم 4', en: 'Day 4' }, name: { ar: 'تدريب الجنود', en: 'Troop Training' } },
    { day: 5, short: { ar: 'يوم 5', en: 'Day 5' }, name: { ar: 'الاستعداد الكامل', en: 'Full Readiness' } },
    { day: 6, short: { ar: 'يوم 6', en: 'Day 6' }, name: { ar: 'تصاعد القوة / SvS', en: 'Power Surge / SvS' } },
    { day: 0, short: { ar: 'إسعاف / راحة', en: 'Relief / Off' }, name: { ar: 'إسعاف ساحة المعركة / راحة', en: 'Battlefield Relief / Rest' } }
  ];

  const ALLIANCE_DUEL_STAGES = [
    {
      day: 1,
      title: { ar: 'اليوم 1 — التوسع السريع', en: 'Day 1 — Rapid Expansion' },
      tasksList: [
        { ar: 'سفن الشحن', en: 'Cargo Ships', requires: 'cargoShips' },
        { ar: 'تسريعات البناء والأبحاث', en: 'Build & Research Speedups' },
        { ar: 'الياقوت', en: 'Rubies' }
      ]
    },
    {
      day: 2,
      title: { ar: 'اليوم 2 — نمو الأبطال', en: 'Day 2 — Hero Growth' },
      tasksList: [
        { ar: 'شظايا الأبطال (برتقالي/بنفسجي/أزرق)', en: 'Hero Shards (Orange/Purple/Blue)' },
        { ar: 'سفن الشحن', en: 'Cargo Ships', requires: 'cargoShips' }
      ]
    },
    {
      day: 3,
      title: { ar: 'اليوم 3 — تنظيف التهديدات', en: 'Day 3 — Threat Cleanup' },
      tasksList: [
        { ar: 'وحوش + قراصنة مسلحون', en: 'Beasts + Armed Pirates' },
        { ar: 'سفن الشحن', en: 'Cargo Ships', requires: 'cargoShips' }
      ]
    },
    {
      day: 4,
      title: { ar: 'اليوم 4 — تدريب الجنود', en: 'Day 4 — Troop Training' },
      tasksList: [
        { ar: 'تدريب وترقية الوحدات T1–T10 نفسها', en: 'Train & Promote T1–T10 Units' },
        { ar: 'شظايا العتاد الحصري', en: 'Exclusive Gear Shards', requires: 'exclusiveGear' },
        { ar: 'النوى الذكية', en: 'Smart Cores' }
      ]
    },
    {
      day: 5,
      title: { ar: 'اليوم 5 — الاستعداد الكامل', en: 'Day 5 — Full Readiness' },
      tasksList: [
        { ar: 'تسريعات التدريب والبناء والأبحاث', en: 'Training, Build & Research Speedups' },
        { ar: 'مهام الاستخبارات + الدرون', en: 'Intel Missions + Drone' }
      ]
    },
    {
      day: 6,
      title: { ar: 'اليوم 6 — تصاعد القوة', en: 'Day 6 — Power Surge' },
      svsTitle: { ar: 'اليوم 6 — تصاعد القوة / يوم الحرب SvS', en: 'Day 6 — Power Surge / Alliance Raid (SvS)' },
      tasksList: [
        { ar: 'كل التسريعات + شظايا الأبطال', en: 'All Speedups + Hero Shards' },
        { ar: 'شظايا العتاد الحصري', en: 'Exclusive Gear Shards', requires: 'exclusiveGear' },
        { ar: 'يتبعه يوم إسعاف ساحة المعركة (استعادة 100% من الجرحى مجاناً)', en: 'Followed by Battlefield Relief Day (100% Free Wounded Recovery)', requires: 'svsRaid' }
      ]
    }
  ];

  // 100% Original 4:3 SVG Country Flags (Crisp 2px Radius, 1px Hairline, Zero Emojis)
  const COUNTRY_FLAGS = {
    SA: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect width="28" height="21" fill="#006C35"/>
      <path d="M6.5 6.8H11M12.5 6.8H18M19.5 6.8H21.5M7.5 9.4H13.5M15 9.4H20.5M9 5.2V6.8M14 4.8V6.8M18.5 5.2V6.8" stroke="#FFFFFF" stroke-width="1.15" stroke-linecap="square"/>
      <path d="M7.5 14H19.5M19.5 12.8V15.2M20.8 14H22" stroke="#FFFFFF" stroke-width="1.25" stroke-linecap="square"/>
    </svg>`,
    AE: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect x="7" y="0" width="21" height="7" fill="#00732F"/>
      <rect x="7" y="7" width="21" height="7" fill="#FFFFFF"/>
      <rect x="7" y="14" width="21" height="7" fill="#111317"/>
      <rect x="0" y="0" width="7" height="21" fill="#C8102E"/>
    </svg>`,
    KW: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect y="0" width="28" height="7" fill="#007A3D"/>
      <rect y="7" width="28" height="7" fill="#FFFFFF"/>
      <rect y="14" width="28" height="7" fill="#CE1126"/>
      <polygon points="0,0 7.5,7 7.5,14 0,21" fill="#111317"/>
    </svg>`,
    US: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect width="28" height="21" fill="#FFFFFF"/>
      <rect y="0" width="28" height="1.62" fill="#B22234"/>
      <rect y="3.23" width="28" height="1.62" fill="#B22234"/>
      <rect y="6.46" width="28" height="1.62" fill="#B22234"/>
      <rect y="9.69" width="28" height="1.62" fill="#B22234"/>
      <rect y="12.92" width="28" height="1.62" fill="#B22234"/>
      <rect y="16.15" width="28" height="1.62" fill="#B22234"/>
      <rect y="19.38" width="28" height="1.62" fill="#B22234"/>
      <rect width="12.5" height="11.31" fill="#3C3B6E"/>
      <g fill="#FFFFFF">
        <circle cx="2.2" cy="2.1" r="0.65"/><circle cx="5.0" cy="2.1" r="0.65"/><circle cx="7.8" cy="2.1" r="0.65"/><circle cx="10.6" cy="2.1" r="0.65"/>
        <circle cx="3.6" cy="4.0" r="0.65"/><circle cx="6.4" cy="4.0" r="0.65"/><circle cx="9.2" cy="4.0" r="0.65"/>
        <circle cx="2.2" cy="5.9" r="0.65"/><circle cx="5.0" cy="5.9" r="0.65"/><circle cx="7.8" cy="5.9" r="0.65"/><circle cx="10.6" cy="5.9" r="0.65"/>
        <circle cx="3.6" cy="7.8" r="0.65"/><circle cx="6.4" cy="7.8" r="0.65"/><circle cx="9.2" cy="7.8" r="0.65"/>
        <circle cx="2.2" cy="9.6" r="0.65"/><circle cx="5.0" cy="9.6" r="0.65"/><circle cx="7.8" cy="9.6" r="0.65"/><circle cx="10.6" cy="9.6" r="0.65"/>
      </g>
    </svg>`,
    EU: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect width="28" height="21" fill="#003399"/>
      <g fill="#FFCC00">
        <circle cx="14" cy="4.3" r="0.95"/><circle cx="17.1" cy="5.13" r="0.95"/><circle cx="19.37" cy="7.4" r="0.95"/>
        <circle cx="20.2" cy="10.5" r="0.95"/><circle cx="19.37" cy="13.6" r="0.95"/><circle cx="17.1" cy="15.87" r="0.95"/>
        <circle cx="14" cy="16.7" r="0.95"/><circle cx="10.9" cy="15.87" r="0.95"/><circle cx="8.63" cy="13.6" r="0.95"/>
        <circle cx="7.8" cy="10.5" r="0.95"/><circle cx="8.63" cy="7.4" r="0.95"/><circle cx="10.9" cy="5.13" r="0.95"/>
      </g>
    </svg>`,
    EG: `<svg viewBox="0 0 28 21" fill="none" xmlns="http://www.w3.org/2000/svg" class="flag-svg" aria-hidden="true">
      <rect y="0" width="28" height="7" fill="#CE1126"/>
      <rect y="7" width="28" height="7" fill="#FFFFFF"/>
      <rect y="14" width="28" height="7" fill="#111317"/>
      <path d="M14 7.8L15.1 9H16.8L15.9 11.4L15.1 11.1V12.8H12.9V11.1L12.1 11.4L11.2 9H12.9L14 7.8Z" fill="#C09300"/>
    </svg>`
  };

  // 100% Original Sharp Geometric Tactical Emblems (Zero Glow Boxes, Inherit currentColor)
  const TACTICAL_SVGS = {
    shielder: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-badge-svg" aria-hidden="true">
      <polygon points="12,2 20,5 20,13 12,22 4,13 4,5" stroke="currentColor" stroke-width="1.8" fill="none"/>
      <path d="M12 7.5V15.5M9 11H15" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    ranger: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-badge-svg" aria-hidden="true">
      <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" stroke-width="1.6" stroke-opacity="0.7" fill="none"/>
      <path d="M12 1V5M12 19V23M1 12H5M19 12H23" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
      <rect x="10.7" y="10.7" width="2.6" height="2.6" fill="currentColor"/>
    </svg>`,

    rider: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="unit-badge-svg" aria-hidden="true">
      <path d="M4 20L19 5M13 5H19V11" stroke="currentColor" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M8 12L12 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    mode_count: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" stroke="currentColor" stroke-width="1.8"/>
      <rect x="14" y="3" width="7" height="7" stroke="currentColor" stroke-width="1.8"/>
      <rect x="3" y="14" width="7" height="7" stroke="currentColor" stroke-width="1.8"/>
      <path d="M17.5 14V21M14 17.5H21" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    mode_speedups: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <path d="M5 6L11 12L5 18" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M12 6L18 12L12 18" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M20 6V18" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-opacity="0.65"/>
    </svg>`,

    mode_points: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <polygon points="12,2 21,8 18,20 6,20 3,8" stroke="currentColor" stroke-width="1.8" fill="none"/>
      <path d="M3 9H21M12 9V14" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <rect x="10.5" y="12.5" width="3" height="3" fill="currentColor"/>
    </svg>`,

    device_ios: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="1.5" stroke="currentColor" stroke-width="1.8"/>
      <path d="M10 5H14M10 19H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <polygon points="12,8.5 15,14.5 9,14.5" stroke="currentColor" stroke-width="1.5" fill="none"/>
    </svg>`,

    device_android: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="1" stroke="currentColor" stroke-width="1.8"/>
      <polygon points="10,8.5 16,12 10,15.5" stroke="currentColor" stroke-width="1.6" fill="none"/>
      <path d="M9 18.5H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
    </svg>`,

    device_huawei: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" stroke="currentColor" stroke-width="1.8" fill="none"/>
      <path d="M8.5 11.5C8.5 13.8 10 15.5 12 15.5C14 15.5 15.5 13.8 15.5 11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
      <path d="M8.5 8.5H15.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
    </svg>`,

    device_pc: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="4" width="19" height="13" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 8H21.5M8 20H16M12 17V20" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    card_mada: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 9.5H21.5" stroke="currentColor" stroke-width="1.6"/>
      <path d="M6 14.5H10.5M14.5 14.5L16.2 16.2L19 13" stroke="currentColor" stroke-width="1.7" stroke-linecap="square"/>
    </svg>`,

    radar_icon: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="10" cy="10" r="3.5" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.7"/>
      <path d="M10 10L15.3 4.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="square"/>
      <rect x="9.1" y="9.1" width="1.8" height="1.8" fill="currentColor"/>
    </svg>`,

    card_gamer: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 9.5H21.5" stroke="currentColor" stroke-width="1.6"/>
      <path d="M14.5 15.5L16.5 13.5L18.5 15.5M16.5 13.5V17" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <path d="M6 14.5H10" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    card_travel: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.8"/>
      <path d="M3.5 12H20.5M12 3.5C14.5 6.2 14.5 17.8 12 20.5M12 3.5C9.5 6.2 9.5 17.8 12 20.5" stroke="currentColor" stroke-width="1.4"/>
    </svg>`,

    card_standard: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" stroke="currentColor" stroke-width="1.8"/>
      <path d="M2.5 9.5H21.5M6 14.5H11" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/>
    </svg>`,

    card_custom: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="choice-icon-svg" aria-hidden="true">
      <path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <rect x="7" y="5" width="3.5" height="4" fill="#0B0D10" stroke="currentColor" stroke-width="1.6"/>
      <rect x="13.5" y="10" width="3.5" height="4" fill="#0B0D10" stroke="currentColor" stroke-width="1.6"/>
      <rect x="9" y="15" width="3.5" height="4" fill="#0B0D10" stroke="currentColor" stroke-width="1.6"/>
    </svg>`,

    currency_usd: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <rect x="1.5" y="3" width="17" height="14" rx="2" stroke="currentColor" stroke-width="1.6"/>
      <path d="M10 5.5V14.5M12.2 8.2C12.2 7.3 11.2 6.8 10 6.8C8.8 6.8 7.8 7.4 7.8 8.3C7.8 9.2 8.7 9.6 10 9.9C11.3 10.2 12.2 10.7 12.2 11.7C12.2 12.6 11.2 13.2 10 13.2C8.7 13.2 7.8 12.6 7.8 11.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
    </svg>`,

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

    pro_vision_scan: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 48H320M160 0V96M80 0V96M240 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <path d="M96 20H114M96 20V38M224 20H206M224 20V38M96 76H114M96 76V58M224 76H206M224 76V58" stroke="#FF6B1A" stroke-width="2" stroke-linecap="square"/>
      <rect x="114" y="30" width="92" height="36" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" fill="#0B0D10"/>
      <path d="M104 48H216" stroke="#FF6B1A" stroke-width="1.4" stroke-dasharray="4 3"/>
      <rect x="124" y="38" width="38" height="5" fill="#FF6B1A"/>
      <rect x="124" y="48" width="66" height="3.5" fill="rgba(255,255,255,0.28)"/>
      <rect x="124" y="56" width="50" height="3.5" fill="rgba(255,255,255,0.16)"/>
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
    </svg>`,

    profile_tune: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" aria-hidden="true">
      <path d="M3 5.5H17M3 10H17M3 14.5H17" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
      <rect x="5.5" y="3.8" width="3" height="3.4" fill="#0B0D10" stroke="currentColor" stroke-width="1.5"/>
      <rect x="11.5" y="8.3" width="3" height="3.4" fill="#0B0D10" stroke="currentColor" stroke-width="1.5"/>
      <rect x="7.5" y="12.8" width="3" height="3.4" fill="#0B0D10" stroke="currentColor" stroke-width="1.5"/>
    </svg>`,

    calendar_ics: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <rect x="2.5" y="4" width="15" height="13.5" stroke="currentColor" stroke-width="1.6"/>
      <path d="M2.5 8H17.5M6.5 2V5M13.5 2V5M10 11V14.5M8.2 12.8L10 14.6L11.8 12.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
    </svg>`,

    weekly_card: `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <polygon points="3,3 14.5,3 17,5.5 17,17 3,17" stroke="currentColor" stroke-width="1.6" fill="none"/>
      <path d="M6 7.5H14M6 10.5H14M6 13.5H11" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
    </svg>`,

    alliance_war_room: `<svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg" class="upcoming-svg" aria-hidden="true">
      <rect width="320" height="96" fill="#080A0D"/>
      <path d="M0 32H320M0 64H320M64 0V96M128 0V96M192 0V96M256 0V96" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
      <rect x="148" y="36" width="24" height="24" stroke="#FF6B1A" stroke-width="2" fill="#12151A"/>
      <rect x="156" y="44" width="8" height="8" fill="#FF6B1A"/>
      <rect x="152" y="14" width="16" height="16" stroke="#FF6B1A" stroke-width="1.5" fill="#0B0D10"/>
      <rect x="152" y="66" width="16" height="16" stroke="#FF6B1A" stroke-width="1.5" fill="#0B0D10"/>
      <rect x="122" y="40" width="16" height="16" stroke="#FF6B1A" stroke-width="1.5" fill="#0B0D10"/>
      <rect x="182" y="40" width="16" height="16" stroke="#FF6B1A" stroke-width="1.5" fill="#0B0D10"/>
      <rect x="96" y="18" width="14" height="14" stroke="#8A919E" stroke-width="1.2" fill="#0B0D10"/>
      <rect x="210" y="18" width="14" height="14" stroke="#8A919E" stroke-width="1.2" fill="#0B0D10"/>
      <rect x="96" y="64" width="14" height="14" stroke="#8A919E" stroke-width="1.2" fill="#0B0D10"/>
      <rect x="210" y="64" width="14" height="14" stroke="#8A919E" stroke-width="1.2" fill="#0B0D10"/>
      <path d="M103 25L148 44M217 25L172 44M103 71L148 52M217 71L172 52" stroke="#8A919E" stroke-width="1.1" stroke-dasharray="3 3"/>
    </svg>`
  };

  // Verified real game default T1-T10 seasonal points table (calibratable)
  // Confirmed values: T5=6, T6=9, T7=12, T8=17, T9=22, T10=30
  const VERIFIED_SEASONAL_POINTS = {
    T1: 1, T2: 2, T3: 3, T4: 4, T5: 6,
    T6: 9, T7: 12, T8: 17, T9: 22, T10: 30
  };

  // Verified T9 base training time at 0% speed buff: 1d 07:41:41 (114,101s) / 871 troops = 131s/troop
  const T9_VERIFIED_BASE_TIME_SEC = 131;

  // Strictly monotonic base training time weights per troop (seconds at 0% speed buff; T9 verified = 131s)
  const TIER_BASE_TIME_WEIGHT = {
    T1: 11, T2: 16, T3: 22, T4: 31, T5: 44,
    T6: 60, T7: 80, T8: 103, T9: 131, T10: 166
  };

  const TROOP_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];

  const TROOP_CLASSES = [
    {
      id: 'shielder',
      label: { ar: 'مشاة', en: 'Infantry' },
      img: `assets/art/unit-infantry.webp?v=${ASSET_VERSION}`,
      alt: { ar: 'مجسم المشاة الثقيل — TactikOps', en: 'Heavy Infantry 3D Unit — TactikOps' },
      svg: TACTICAL_SVGS.shielder
    },
    {
      id: 'ranger',
      label: { ar: 'رماة', en: 'Marksman' },
      img: `assets/art/unit-archer.webp?v=${ASSET_VERSION}`,
      alt: { ar: 'مجسم الرامي التكتيكي — TactikOps', en: 'Tactical Marksman 3D Unit — TactikOps' },
      svg: TACTICAL_SVGS.ranger
    },
    {
      id: 'rider',
      label: { ar: 'فرسان', en: 'Cavalry' },
      img: `assets/art/unit-cavalry.webp?v=${ASSET_VERSION}`,
      alt: { ar: 'مجسم الفارس الهجومي — TactikOps', en: 'Assault Cavalry 3D Unit — TactikOps' },
      svg: TACTICAL_SVGS.rider
    }
  ];

  // AAA Tactical Unit Catalog (Full-Body 3:4 Portraits + Live T5–T10 Inspector Simulator)
  const STUDIO_UNITS = [
    {
      id: 'infantry',
      category: 'infantry',
      troopClass: 'shielder',
      code: 'UNIT-01',
      name: { ar: 'مشاة ثقيل', en: 'Heavy Infantry' },
      role: { ar: 'خط أول • درع باليستي', en: 'Frontline • Ballistic Shield' },
      portrait: `assets/art/unit-infantry.webp?v=${ASSET_VERSION}`,
      summary: {
        ar: 'خط أول • درع الدفاع.',
        en: 'Frontline • shield hold.'
      },
      doctrine: {
        ar: '40–50% دفاع • ترقية اليوم 4.',
        en: '40–50% garrison • promote Day 4.'
      },
      metrics: { defense: 96, firepower: 72, mobility: 64 }
    },
    {
      id: 'archer',
      category: 'archer',
      troopClass: 'ranger',
      code: 'UNIT-02',
      name: { ar: 'رامي تكتيكي', en: 'Tactical Marksman' },
      role: { ar: 'صف خلفي • ضرر مركز', en: 'Backline • Precision DPS' },
      portrait: `assets/art/unit-archer.webp?v=${ASSET_VERSION}`,
      summary: {
        ar: 'أعلى ضرر ضد فخ ليفياثان.',
        en: 'Top DPS for Leviathan Trap.'
      },
      doctrine: {
        ar: 'رقِّ الرماة أولاً • أعلى ضرر.',
        en: 'Upgrade first • peak DPS.'
      },
      metrics: { defense: 62, firepower: 98, mobility: 78 }
    },
    {
      id: 'cavalry',
      category: 'cavalry',
      troopClass: 'rider',
      code: 'UNIT-03',
      name: { ar: 'فارس هجوم سريع', en: 'Assault Cavalry' },
      role: { ar: 'اختراق • مناورة خاطفة', en: 'Flank • Rapid Strike' },
      portrait: `assets/art/unit-cavalry.webp?v=${ASSET_VERSION}`,
      summary: {
        ar: 'اختراق سريع • مناورة عالية.',
        en: 'Fast flank • high tempo.'
      },
      doctrine: {
        ar: 'دفعات ترقية سريعة قبل SvS.',
        en: 'Fast promotion batches pre-SvS.'
      },
      metrics: { defense: 74, firepower: 88, mobility: 97 }
    },
    {
      id: 'commander',
      category: 'commander',
      troopClass: 'shielder',
      code: 'CMD-R4/R5',
      name: { ar: 'قائد عمليات R4/R5', en: 'R4/R5 Operations Lead' },
      role: { ar: 'قيادة الحشد • تخطيط الفخ', en: 'Rally Command • Trap Hive' },
      portrait: `assets/art/unit-commander.webp?v=${ASSET_VERSION}`,
      summary: {
        ar: 'فخ ليفياثان • MQS 0–100.',
        en: 'Leviathan Trap • MQS 0–100.'
      },
      doctrine: {
        ar: 'أوامر الأسبوع قبل اليوم 4 • بلا ياقوت.',
        en: 'Orders pre-Day 4 • no Rubies.'
      },
      metrics: { defense: 88, firepower: 85, mobility: 92 }
    }
  ];

  // 4 Editorial Chapters Mapped 1:1 to WebGL Vistas & MegaMenu
  const STUDIO_CHAPTERS = [
    {
      index: 0,
      num: '01',
      id: 'chapter-command',
      vista: `assets/art/vista-command.webp?v=${ASSET_VERSION}`,
      status: 'LIVE',
      title: { ar: 'بوابة العمليات', en: 'Command Portal' },
      subtitle: { ar: 'UTC • قرار اليوم • الفعاليات', en: 'UTC • Daily Action • Events' },
      desc: {
        ar: 'الريسيت + قرار اليوم + حالة مبارزة التحالف.',
        en: 'UTC reset + daily directive + Duel status.'
      }
    },
    {
      index: 1,
      num: '02',
      id: 'chapter-barracks',
      vista: `assets/art/vista-barracks.webp?v=${ASSET_VERSION}`,
      status: 'LIVE',
      title: { ar: 'حاسبة التدريب', en: 'Training Calc' },
      subtitle: { ar: 'T5–T10 • المقام التراكمي', en: 'T5–T10 • Additive Law' },
      desc: {
        ar: 'T9 = 131 ث • نقاط وتسريعات وبوف الوزارة +50%.',
        en: 'T9 = 131s • points, speedups & +50% Ministry.'
      }
    },
    {
      index: 2,
      num: '03',
      id: 'chapter-units',
      vista: `assets/art/vista-vault.webp?v=${ASSET_VERSION}`,
      status: 'LIVE',
      title: { ar: 'معرض الوحدات', en: 'Unit Gallery' },
      subtitle: { ar: 'محاكي T5–T10', en: 'T5–T10 Simulator' },
      desc: {
        ar: 'نقاط كل فئة + زمن الدفعة بسرعة ثكنتك.',
        en: 'Tier points + buffed batch duration.'
      }
    },
    {
      index: 3,
      num: '04',
      id: 'chapter-ops',
      vista: `assets/art/vista-warroom.webp?v=${ASSET_VERSION}`,
      status: 'LAB',
      title: { ar: 'الفعاليات والمختبرات', en: 'Events & Labs' },
      subtitle: { ar: 'مبارزة التحالف • 11 فعالية • QA', en: 'Alliance Duel • 11 Events • QA' },
      desc: {
        ar: 'حالة الفعاليات الـ 11 + بوابات الشحن والفخ وPro.',
        en: '11 literal events + Top-Up, War Room & Pro.'
      }
    }
  ];

  const CALC_MODES = [
    {
      id: 'by_count',
      num: '01',
      svg: TACTICAL_SVGS.mode_count,
      title: { ar: 'حسب العدد', en: 'By Count' },
      desc: {
        ar: 'تسريعات ونقاط عدد محدد.',
        en: 'Speedups & points for troop count.'
      },
      short: { ar: 'العدد', en: 'Count' }
    },
    {
      id: 'by_speedups',
      num: '02',
      svg: TACTICAL_SVGS.mode_speedups,
      title: { ar: 'حسب التسريعات', en: 'By Speedups' },
      desc: {
        ar: 'كم جندي يجيبها رصيدك.',
        en: 'Troops & points from speedups.'
      },
      short: { ar: 'التسريعات', en: 'Speedups' }
    },
    {
      id: 'by_target_points',
      num: '03',
      svg: TACTICAL_SVGS.mode_points,
      title: { ar: 'هدف الصندوق', en: 'Chest Target' },
      desc: {
        ar: 'أقل جنود لإغلاق النقاط.',
        en: 'Minimum troops to lock chest.'
      },
      short: { ar: 'هدف الصندوق', en: 'Chest Goal' }
    }
  ];

  const TROOP_EVENT_PRESETS = [
    {
      id: 'seasonal',
      profileId: 'alliance_duel',
      title: { ar: 'مبارزة التحالف (VS)', en: 'Alliance Duel (VS)' },
      badge: { ar: 'T5=6…T10=30 • مؤكَّد', en: 'T5=6…T10=30 • Verified' },
      verified: true
    },
    {
      id: 'kots',
      profileId: 'supreme_sea_king',
      title: { ar: 'ملك البحار الأعظم (7ي)', en: 'Supreme Sea King (7d)' },
      badge: { ar: 'T1=1…T10=58 • 45/د', en: 'T1=1…T10=58 • 45/m' },
      verified: true
    },
    {
      id: 'both',
      profileId: 'both',
      title: { ar: 'الاثنين معاً (مبارزة + ملك البحار)', en: 'Both Combined (Duel + Sea King)' },
      badge: { ar: 'نقاط مبارزة التحالف + ملك البحار', en: 'Alliance Duel + Sea King points' },
      verified: true
    },
    {
      id: 'vs',
      profileId: 'alliance_duel',
      title: { ar: 'مواجهة التحالف / اللومن', en: 'Alliance Showdown / Lumen' },
      badge: { ar: 'T5=6…T10=30 • معايرة', en: 'T5=6…T10=30 • Calibratable' },
      verified: true
    },
    {
      id: 'custom',
      profileId: null,
      title: { ar: 'فعالية مخصصة', en: 'Custom Event' },
      badge: { ar: 'يدوي', en: 'Manual' },
      verified: false
    }
  ];

  const UPCOMING_TOOLS = [
    {
      id: 'alliance_war_room',
      soonBadge: true,
      interestBtn: true,
      title: {
        ar: 'فخ ليفياثان — 100 عضو',
        en: 'Leviathan Trap — 100 Seats'
      },
      subtitle: {
        ar: 'تقييم العضو • خريطة 100/140 • أقل نقلات.',
        en: 'Member Score • 100/140 grid • fewest teleports.'
      },
      svg: TACTICAL_SVGS.alliance_war_room
    },
    {
      id: 'pro_vision_scan',
      soonBadge: true,
      title: {
        ar: 'ماسح الصور — Pro',
        en: 'Vision Scanner — Pro'
      },
      subtitle: {
        ar: 'ثانيتان • صفر تخزين (RAM فقط).',
        en: '2s scan • Zero-Retention (RAM).'
      },
      svg: TACTICAL_SVGS.pro_vision_scan
    },
    {
      id: 'rally_sync',
      title: { ar: 'تزامن الحشود', en: 'Rally Sync' },
      subtitle: {
        ar: 'وصول متزامن بدقة الثانية.',
        en: 'Second-accurate landing sync.'
      },
      svg: TACTICAL_SVGS.rally_sync
    }
  ];

  // -------------------------------------------------------------------
  // PURE MATHEMATICAL ENGINE (Additive Denominator Law + Promotion Guard)
  // -------------------------------------------------------------------
  const MINISTRY_BUFF_PCT = 50;

  function clampFinite(val, fallback, min = 0, max = 1e12) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function parseOptionalPositiveNumber(val) {
    if (val === null || val === undefined) return null;
    const str = String(val).trim();
    if (!str) return null;
    const n = Number(str);
    if (!Number.isFinite(n) || n < 0) return null;
    return n;
  }

  function getTierIndexSafe(tierId) {
    const idx = TROOP_TIERS.indexOf(tierId);
    return idx >= 0 ? idx : 0;
  }

  function sanitizePromotionTiers(fromTier, toTier) {
    let fromIdx = getTierIndexSafe(fromTier);
    let toIdx = getTierIndexSafe(toTier);
    if (fromIdx >= TROOP_TIERS.length - 1) fromIdx = TROOP_TIERS.length - 2;
    if (toIdx <= fromIdx) toIdx = Math.min(TROOP_TIERS.length - 1, fromIdx + 1);
    return {
      fromTier: TROOP_TIERS[fromIdx],
      toTier: TROOP_TIERS[toIdx],
      fromIdx,
      toIdx,
      wasAdjusted: (TROOP_TIERS[fromIdx] !== fromTier || TROOP_TIERS[toIdx] !== toTier)
    };
  }

  /**
   * Automatic Training Speed Deduction from Default (0%-buff) vs Actual (shown) time:
   *   speedRatio = (defaultTime / actualTime) - 1
   *   speedPct = speedRatio * 100
   */
  function deduceTrainingSpeed(defaultTimeSec, actualTimeSec) {
    const defSec = clampFinite(defaultTimeSec, 0, 0, 1e12);
    const actSec = clampFinite(actualTimeSec, 0, 0, 1e12);
    if (defSec <= 0 || actSec <= 0) {
      return { speedRatio: 0, speedPct: 0 };
    }
    const speedRatio = Math.max(0, (defSec / actSec) - 1);
    return {
      speedRatio,
      speedPct: Number((speedRatio * 100).toFixed(2))
    };
  }

  /**
   * Additive Denominator Law (True 4X Training Time Formula):
   *   ActualTime = BaseTime / (1 + currentSpeedBuff + ministryBuff + tempOrderBuff)
   */
  function computeAdditiveTime(baseTimeSec, currentSpeedBuffPct = 0, ministryBuffPct = 0, tempOrderBuffPct = 0) {
    const safeBase = clampFinite(baseTimeSec, 0, 0, 1e12);
    const cur = clampFinite(currentSpeedBuffPct, 0, 0, 10000) / 100;
    const min = clampFinite(ministryBuffPct, 0, 0, 10000) / 100;
    const tmp = clampFinite(tempOrderBuffPct, 0, 0, 10000) / 100;
    const denom = Math.max(1, 1 + cur + min + tmp);
    return safeBase / denom;
  }

  function computeRealBuffSavingsPct(baseDenom, boostedDenom) {
    const d0 = Math.max(1, clampFinite(baseDenom, 1, 1, 1e6));
    const d1 = Math.max(d0, clampFinite(boostedDenom, d0, d0, 1e6));
    if (d1 <= d0) return 0;
    return (1 - d0 / d1) * 100;
  }

  function resolveCalibrationAndSpeed(params) {
    const troopMode = params.troopMode === 'promote' ? 'promote' : 'new';
    const safeTier = TROOP_TIERS.includes(params.troopTier) ? params.troopTier : 'T9';
    const promo = sanitizePromotionTiers(params.promoteFromTier || 'T8', params.promoteToTier || 'T9');
    const targetTier = troopMode === 'promote' ? promo.toTier : safeTier;

    const calCfg = params.calibration || {};
    const autoDefaultSec = parseOptionalPositiveNumber(params.defaultTimeSec ?? calCfg.defaultTimeSec);
    const autoActualSec = parseOptionalPositiveNumber(params.actualTimeSec ?? calCfg.actualTimeSec);
    const deducedSpeed = (autoDefaultSec !== null && autoDefaultSec > 0 && autoActualSec !== null && autoActualSec > 0)
      ? deduceTrainingSpeed(autoDefaultSec, autoActualSec)
      : null;

    const currentSpeedBuffPct = (params.currentSpeedBuffPct === undefined || params.currentSpeedBuffPct === null || params.autoDeduceSpeed) && deducedSpeed
      ? deducedSpeed.speedPct
      : clampFinite(params.currentSpeedBuffPct, 0, 0, 5000);
    const tb = params.tempBuffs || {};
    const ministryActive = Boolean(tb.ministry50 || tb.speed50);
    const ministryBuffPct = ministryActive ? MINISTRY_BUFF_PCT : 0;
    const tempOrderBuffPct = (tb.speed10 ? 10 : 0) + (tb.speed20 ? 20 : 0);
    const totalAddedSpeedBuffPct = ministryBuffPct + tempOrderBuffPct;
    const capMultiplier = tb.cap200 ? 3 : 1;

    const baseDenom = 1 + currentSpeedBuffPct / 100;
    const noMinistryDenom = 1 + (currentSpeedBuffPct + tempOrderBuffPct) / 100;
    const withMinistryDenom = 1 + (currentSpeedBuffPct + tempOrderBuffPct + MINISTRY_BUFF_PCT) / 100;
    const actualDenom = 1 + (currentSpeedBuffPct + ministryBuffPct + tempOrderBuffPct) / 100;

    // Standard Step 3 barracks batch inputs (shown at currentSpeedBuffPct, before temp/ministry)
    const step3BatchSize = Math.max(1, Math.floor(clampFinite(params.batchSize, 1000, 1, 1e7)));
    const step3Hours = Math.max(0, Math.floor(clampFinite(params.batchHours, 8, 0, 9999)));
    const step3Mins = Math.max(0, Math.floor(clampFinite(params.batchMins, 0, 0, 59)));
    const step3BatchSec = Math.max(60, step3Hours * 3600 + step3Mins * 60);

    // Optional Barracks Calibration Override (inside Advanced Settings)
    const ovSize = parseOptionalPositiveNumber(calCfg.barracksBatchSize);
    const ovH = parseOptionalPositiveNumber(calCfg.barracksHours) || 0;
    const ovM = parseOptionalPositiveNumber(calCfg.barracksMins) || 0;
    const ovS = parseOptionalPositiveNumber(calCfg.barracksSecs) || 0;
    const ovTotalSec = Math.round(ovH * 3600 + ovM * 60 + ovS);
    const isBarracksCalibrated = Boolean(
      calCfg.barracksEnabled && ovSize !== null && ovSize >= 1 && ovTotalSec >= 1
    );
    const barracksTimeMode = calCfg.barracksTimeMode === 'base' ? 'base' : 'shown';

    const wFrom = TIER_BASE_TIME_WEIGHT[promo.fromTier] || 103;
    const wTo = TIER_BASE_TIME_WEIGHT[targetTier] || T9_VERIFIED_BASE_TIME_SEC;
    const wPromo = Math.max(1, wTo - wFrom);

    let baseBatchSize = step3BatchSize;
    let baseSecFreshTarget = 0;
    let baseSecFromTier = 0;
    let baseSecPromo = 0;
    let baseSecPerTroop = 0;

    if (isBarracksCalibrated) {
      baseBatchSize = Math.max(1, Math.floor(ovSize));
      const calSecPerTroop = ovTotalSec / baseBatchSize;
      // Infer true 0%-buff BaseTime(TargetTier) to 100.00% precision
      baseSecFreshTarget = barracksTimeMode === 'base'
        ? calSecPerTroop
        : calSecPerTroop * baseDenom;
      baseSecFromTier = baseSecFreshTarget * (wFrom / wTo);
      baseSecPromo = Math.max(0.0001, baseSecFreshTarget - baseSecFromTier);
      baseSecPerTroop = troopMode === 'promote' ? baseSecPromo : baseSecFreshTarget;
    } else {
      const shownSecPerTroop = step3BatchSec / step3BatchSize;
      const inferredOpBaseSec = shownSecPerTroop * baseDenom;
      if (troopMode === 'promote') {
        baseSecPromo = inferredOpBaseSec;
        baseSecFreshTarget = inferredOpBaseSec * (wTo / wPromo);
        baseSecFromTier = Math.max(0, baseSecFreshTarget - baseSecPromo);
        baseSecPerTroop = baseSecPromo;
      } else {
        baseSecFreshTarget = inferredOpBaseSec;
        const prevIdx = Math.max(0, getTierIndexSafe(targetTier) - 1);
        const wPrev = TIER_BASE_TIME_WEIGHT[TROOP_TIERS[prevIdx]] || 12;
        baseSecFromTier = baseSecFreshTarget * (wPrev / wTo);
        baseSecPromo = Math.max(0.0001, baseSecFreshTarget - baseSecFromTier);
        baseSecPerTroop = baseSecFreshTarget;
      }
    }

    // Enforce Additive Denominator Law across every derived time metric
    const shownSecAtCurrent = baseSecPerTroop / baseDenom;
    const secPerTroopWithoutMinistry = baseSecPerTroop / noMinistryDenom;
    const secPerTroopWithMinistry = baseSecPerTroop / withMinistryDenom;
    const effectiveSecPerTroop = baseSecPerTroop / actualDenom;

    const effectiveBatchSize = baseBatchSize * capMultiplier;
    const baseBatchSec = baseBatchSize * shownSecAtCurrent;
    const effectiveBatchSec = effectiveBatchSize * effectiveSecPerTroop;

    const realMinistryTimeSavedPct = computeRealBuffSavingsPct(noMinistryDenom, withMinistryDenom);
    const realTotalBuffTimeSavedPct = computeRealBuffSavingsPct(baseDenom, actualDenom);

    return {
      troopMode,
      targetTier,
      fromTier: promo.fromTier,
      toTier: promo.toTier,
      promoAdjusted: promo.wasAdjusted,

      currentSpeedBuffPct,
      ministryActive,
      ministryBuffPct,
      tempOrderBuffPct,
      speedBuffPct: totalAddedSpeedBuffPct,
      capMultiplier,

      baseDenom,
      noMinistryDenom,
      withMinistryDenom,
      actualDenom,

      baseBatchSize,
      baseBatchSec,
      baseSecPerTroop,
      baseSecFreshTarget,
      baseSecFromTier,
      baseSecPromo,

      shownSecAtCurrent,
      secPerTroopWithoutMinistry,
      secPerTroopWithMinistry,
      effectiveSecPerTroop,
      effectiveBatchSize,
      effectiveBatchSec,

      realMinistryTimeSavedPct,
      realTotalBuffTimeSavedPct,
      isBarracksCalibrated,
      barracksTimeMode
    };
  }

  function resolveEventPoints(params) {
    const presetId = params.troopEventPreset || 'seasonal';
    const preset = TROOP_EVENT_PRESETS.find(p => p.id === presetId) || TROOP_EVENT_PRESETS[0];
    const isBoth = preset.profileId === 'both';
    const profile = !isBoth && preset.profileId && EVENT_SCORING_PROFILES[preset.profileId]
      ? EVENT_SCORING_PROFILES[preset.profileId]
      : null;
    const baseTable = (profile && profile.troopPoints) || VERIFIED_SEASONAL_POINTS;
    const kotsTable = EVENT_SCORING_PROFILES.supreme_sea_king.troopPoints;
    const troopMode = params.troopMode === 'promote' ? 'promote' : 'new';
    const safeTier = TROOP_TIERS.includes(params.troopTier) ? params.troopTier : 'T9';
    const promo = sanitizePromotionTiers(params.promoteFromTier || 'T8', params.promoteToTier || 'T9');
    const targetTier = troopMode === 'promote' ? promo.toTier : safeTier;

    const overrides = (params.calibration && params.calibration.pointsOverrides) || {};
    const ovTo = parseOptionalPositiveNumber(overrides[targetTier]);
    const ovFrom = troopMode === 'promote' ? parseOptionalPositiveNumber(overrides[promo.fromTier]) : null;
    const hasPointsOverride = ovTo !== null || ovFrom !== null;

    if (isBoth && !hasPointsOverride) {
      const duelTo = VERIFIED_SEASONAL_POINTS[targetTier] || 0;
      const duelFrom = troopMode === 'promote' ? (VERIFIED_SEASONAL_POINTS[promo.fromTier] || 0) : 0;
      const kotsTo = kotsTable[targetTier] || 0;
      const kotsFrom = troopMode === 'promote' ? (kotsTable[promo.fromTier] || 0) : 0;
      const duelPts = troopMode === 'promote' ? Math.max(0, duelTo - duelFrom) : duelTo;
      const kotsPts = troopMode === 'promote' ? Math.max(0, kotsTo - kotsFrom) : kotsTo;
      return {
        preset,
        profile: null,
        isBoth: true,
        duelTroopPts: duelPts,
        kotsTroopPts: kotsPts,
        hasTroopPts: true,
        troopPts: duelPts + kotsPts,
        freshTargetPts: duelTo + kotsTo,
        fromPts: duelFrom + kotsFrom,
        toPts: duelTo + kotsTo,
        speedupPtsPerMin: 0,
        isPointsCalibrated: false
      };
    }

    const defaultToPts = baseTable[targetTier] || 0;
    const defaultFromPts = troopMode === 'promote' ? (baseTable[promo.fromTier] || 0) : 0;

    // For Supreme Sea King: speedup days 1/2/5/7 grant 45/min (no Rubies); training days 4/6 grant troop points
    const seaKingDay = Math.max(1, Math.min(7, parseInt(params.seaKingDay, 10) || 4));
    const isKotsSpeedupDay = preset.profileId === 'supreme_sea_king' && EVENT_SCORING_PROFILES.supreme_sea_king.speedupDays.includes(seaKingDay);
    const defaultSpeedupPtsPerMin = isKotsSpeedupDay ? EVENT_SCORING_PROFILES.supreme_sea_king.speedupPtsPerMin : 0;

    // If user explicitly calibrated tier points in Advanced Settings, apply exact Points(Target) - Points(From)
    if (hasPointsOverride) {
      const toPts = ovTo !== null ? ovTo : defaultToPts;
      const fromPts = troopMode === 'promote'
        ? (ovFrom !== null ? ovFrom : defaultFromPts)
        : 0;
      const troopPts = troopMode === 'promote' ? Math.max(0, toPts - fromPts) : toPts;
      const cfg = (params.customEventConfig && params.customEventConfig[presetId]) || {};
      const speedupPtsPerMin = parseOptionalPositiveNumber(cfg.speedupPtsPerMin) ?? defaultSpeedupPtsPerMin;
      return {
        preset,
        profile,
        hasTroopPts: true,
        troopPts,
        freshTargetPts: toPts,
        fromPts,
        toPts,
        speedupPtsPerMin,
        isPointsCalibrated: true
      };
    }

    if (preset.verified) {
      const cfg = (params.customEventConfig && params.customEventConfig[presetId]) || {};
      const speedupPtsPerMin = parseOptionalPositiveNumber(cfg.speedupPtsPerMin) ?? defaultSpeedupPtsPerMin;
      if (troopMode === 'promote') {
        const diffPts = Math.max(0, defaultToPts - defaultFromPts);
        return {
          preset,
          profile,
          hasTroopPts: true,
          troopPts: diffPts,
          freshTargetPts: defaultToPts,
          fromPts: defaultFromPts,
          toPts: defaultToPts,
          speedupPtsPerMin,
          isPointsCalibrated: false
        };
      }
      return {
        preset,
        profile,
        hasTroopPts: true,
        troopPts: defaultToPts,
        freshTargetPts: defaultToPts,
        fromPts: 0,
        toPts: defaultToPts,
        speedupPtsPerMin,
        isPointsCalibrated: false
      };
    }

    // Custom event inputs
    const cfg = (params.customEventConfig && params.customEventConfig[presetId]) || {};
    const troopPtsVal = parseOptionalPositiveNumber(cfg.troopPts);
    const speedupPtsPerMin = parseOptionalPositiveNumber(cfg.speedupPtsPerMin) || 0;

    let freshTargetPts = troopPtsVal !== null ? troopPtsVal : 0;
    let fromPts = 0;
    let toPts = troopPtsVal !== null ? troopPtsVal : 0;
    if (troopMode === 'promote' && troopPtsVal !== null) {
      const vDiff = Math.max(1, defaultToPts - defaultFromPts);
      freshTargetPts = troopPtsVal * (defaultToPts / vDiff);
      fromPts = Math.max(0, freshTargetPts - troopPtsVal);
      toPts = freshTargetPts;
    }

    return {
      preset,
      profile,
      hasTroopPts: troopPtsVal !== null,
      troopPts: troopPtsVal !== null ? troopPtsVal : 0,
      freshTargetPts,
      fromPts,
      toPts,
      speedupPtsPerMin,
      isPointsCalibrated: troopPtsVal !== null
    };
  }

  function computeTrainingPlan(params) {
    const cal = resolveCalibrationAndSpeed(params);
    const ev = resolveEventPoints(params);
    const mode = ['by_count', 'by_speedups', 'by_target_points'].includes(params.calcMode)
      ? params.calcMode
      : 'by_count';

    let troops = 0;
    let totalSec = 0;
    let batches = 0;
    let troopPointsTotal = 0;
    let speedupPointsTotal = 0;
    let totalPoints = 0;
    let unusedSec = 0;
    let availSec = 0;
    const pointsReady = ev.hasTroopPts || ev.speedupPtsPerMin > 0;

    if (mode === 'by_count') {
      troops = Math.max(0, Math.floor(clampFinite(params.targetTroopCount, 0, 0, 1e9)));
      totalSec = troops * cal.effectiveSecPerTroop;
      batches = troops > 0 ? troops / cal.effectiveBatchSize : 0;
      troopPointsTotal = troops * ev.troopPts;
      speedupPointsTotal = Math.floor(totalSec / 60) * ev.speedupPtsPerMin;
      totalPoints = troopPointsTotal + speedupPointsTotal;
    } else if (mode === 'by_speedups') {
      const d = Math.max(0, Math.floor(clampFinite(params.speedDays, 0, 0, 9999)));
      const h = Math.max(0, Math.floor(clampFinite(params.speedHours, 0, 0, 23)));
      const m = Math.max(0, Math.floor(clampFinite(params.speedMins, 0, 0, 59)));
      availSec = d * 86400 + h * 3600 + m * 60;
      troops = (availSec > 0 && cal.effectiveSecPerTroop > 0)
        ? Math.floor(availSec / cal.effectiveSecPerTroop)
        : 0;
      totalSec = troops * cal.effectiveSecPerTroop;
      unusedSec = Math.max(0, availSec - totalSec);
      batches = troops > 0 ? troops / cal.effectiveBatchSize : 0;
      troopPointsTotal = troops * ev.troopPts;
      speedupPointsTotal = Math.floor(availSec / 60) * ev.speedupPtsPerMin;
      totalPoints = troopPointsTotal + speedupPointsTotal;
    } else {
      const goal = Math.max(0, Math.floor(clampFinite(params.targetPoints, 0, 0, 1e12)));
      const ptsPerTroopCombined = ev.troopPts + (cal.effectiveSecPerTroop / 60) * ev.speedupPtsPerMin;
      if (goal > 0 && ptsPerTroopCombined > 0) {
        troops = Math.ceil(goal / ptsPerTroopCombined);
        totalSec = troops * cal.effectiveSecPerTroop;
        batches = troops / cal.effectiveBatchSize;
        troopPointsTotal = troops * ev.troopPts;
        speedupPointsTotal = Math.floor(totalSec / 60) * ev.speedupPtsPerMin;
        totalPoints = troopPointsTotal + speedupPointsTotal;
      }
    }

    const totalSecAtCurrentSpeed = troops * cal.shownSecAtCurrent;
    const timeSavedByBuffsSec = Math.max(0, totalSecAtCurrentSpeed - totalSec);
    const ptsPerHour = (pointsReady && totalSec > 0) ? (totalPoints / (totalSec / 3600)) : 0;

    // Ministry Buff Comparison (Additive Denominator Law: noMinistryDenom -> withMinistryDenom)
    let minTimeWithoutSec = troops * cal.secPerTroopWithoutMinistry;
    let minTimeWithSec = troops * cal.secPerTroopWithMinistry;
    let minTroopsWithout = troops;
    let minTroopsWith = troops;
    let minExtraPoints = 0;

    if (mode === 'by_speedups') {
      minTroopsWithout = (availSec > 0 && cal.secPerTroopWithoutMinistry > 0)
        ? Math.floor(availSec / cal.secPerTroopWithoutMinistry)
        : 0;
      minTroopsWith = (availSec > 0 && cal.secPerTroopWithMinistry > 0)
        ? Math.floor(availSec / cal.secPerTroopWithMinistry)
        : 0;
      minTimeWithoutSec = minTroopsWith * cal.secPerTroopWithoutMinistry;
      minTimeWithSec = minTroopsWith * cal.secPerTroopWithMinistry;
      minExtraPoints = Math.max(0, minTroopsWith - minTroopsWithout) * ev.troopPts;
    } else if (mode === 'by_target_points' && pointsReady) {
      const goal = Math.max(0, Math.floor(clampFinite(params.targetPoints, 0, 0, 1e12)));
      const pNo = ev.troopPts + (cal.secPerTroopWithoutMinistry / 60) * ev.speedupPtsPerMin;
      const pWi = ev.troopPts + (cal.secPerTroopWithMinistry / 60) * ev.speedupPtsPerMin;
      minTroopsWithout = (goal > 0 && pNo > 0) ? Math.ceil(goal / pNo) : 0;
      minTroopsWith = (goal > 0 && pWi > 0) ? Math.ceil(goal / pWi) : 0;
      minTimeWithoutSec = minTroopsWithout * cal.secPerTroopWithoutMinistry;
      minTimeWithSec = minTroopsWith * cal.secPerTroopWithMinistry;
    }

    const ministryComparison = {
      active: cal.ministryActive,
      rawBuffPct: MINISTRY_BUFF_PCT,
      currentSpeedBuffPct: cal.currentSpeedBuffPct,
      tempOrderBuffPct: cal.tempOrderBuffPct,
      withoutDenom: cal.noMinistryDenom,
      withDenom: cal.withMinistryDenom,
      realTimeSavedPct: cal.realMinistryTimeSavedPct,
      timeWithoutSec: Math.max(0, minTimeWithoutSec),
      timeWithSec: Math.max(0, minTimeWithSec),
      timeSavedSec: Math.max(0, minTimeWithoutSec - minTimeWithSec),
      troopsWithout: minTroopsWithout,
      troopsWith: minTroopsWith,
      extraTroops: Math.max(0, minTroopsWith - minTroopsWithout),
      extraPoints: Math.max(0, minExtraPoints)
    };

    // Promotion vs New Training Comparison
    let comparison = null;
    if (cal.troopMode === 'promote') {
      const compareSec = totalSec > 0 ? totalSec : cal.effectiveBatchSec;
      const promoSecPerTroop = Math.max(0.0001, cal.baseSecPromo / cal.actualDenom);
      const freshSecPerTroop = Math.max(0.0001, cal.baseSecFreshTarget / cal.actualDenom);

      const promoTroops = Math.floor(compareSec / promoSecPerTroop);
      const freshTroops = Math.floor(compareSec / freshSecPerTroop);

      const speedPtsSame = Math.floor(compareSec / 60) * ev.speedupPtsPerMin;
      const promoTotalPts = promoTroops * ev.troopPts + speedPtsSame;
      const freshTotalPts = freshTroops * ev.freshTargetPts + speedPtsSame;

      const hoursUsed = Math.max(1 / 60, compareSec / 3600);
      const promoPtsPerHour = promoTotalPts / hoursUsed;
      const freshPtsPerHour = freshTotalPts / hoursUsed;
      const pctDiff = freshPtsPerHour > 0
        ? ((promoPtsPerHour - freshPtsPerHour) / freshPtsPerHour) * 100
        : 0;

      comparison = {
        fromTier: cal.fromTier,
        toTier: cal.toTier,
        compareSec,
        promoTroops,
        freshTroops,
        promoTotalPts,
        freshTotalPts,
        promoPtsPerHour,
        freshPtsPerHour,
        pctDiff: Number.isFinite(pctDiff) ? pctDiff : 0,
        pointsReady: ev.hasTroopPts
      };
    }

    // Reference Promotion Efficiency check even in 'new' mode (for T2..T10) for Smart Radar
    let promoEfficiencyHint = null;
    if (cal.troopMode === 'promote' && comparison && comparison.pointsReady) {
      promoEfficiencyHint = {
        fromTier: cal.fromTier,
        toTier: cal.toTier,
        pctDiff: comparison.pctDiff,
        requiredStock: troops > 0 ? troops : comparison.promoTroops,
        isCurrentPromote: true
      };
    } else if (cal.troopMode === 'new' && ev.hasTroopPts) {
      const tIdx = getTierIndexSafe(cal.targetTier);
      if (tIdx >= 1) {
        const prevTier = TROOP_TIERS[tIdx - 1];
        const overrides = (params.calibration && params.calibration.pointsOverrides) || {};
        const prevPts = parseOptionalPositiveNumber(overrides[prevTier]) ?? (VERIFIED_SEASONAL_POINTS[prevTier] || 0);
        const curPts = ev.freshTargetPts;
        const promoPts = Math.max(0, curPts - prevPts);
        const wPrev = TIER_BASE_TIME_WEIGHT[prevTier] || 12;
        const wCur = TIER_BASE_TIME_WEIGHT[cal.targetTier] || 17;
        const wDiff = Math.max(1, wCur - wPrev);
        const freshRate = wCur > 0 ? curPts / wCur : 0;
        const promoRate = wDiff > 0 ? promoPts / wDiff : 0;
        const pctDiff = freshRate > 0 ? ((promoRate - freshRate) / freshRate) * 100 : 0;
        if (Number.isFinite(pctDiff) && pctDiff > 0 && (ev.preset.verified || ev.isPointsCalibrated)) {
          promoEfficiencyHint = {
            fromTier: prevTier,
            toTier: cal.targetTier,
            pctDiff,
            requiredStock: troops,
            isCurrentPromote: false
          };
        }
      }
    }

    return {
      cal,
      ev,
      mode,
      troops,
      totalSec,
      batches,
      troopPointsTotal,
      speedupPointsTotal,
      totalPoints,
      unusedSec,
      ptsPerHour,
      timeSavedByBuffsSec,
      pointsReady,
      isCalibrated: cal.isBarracksCalibrated || ev.isPointsCalibrated,
      ministryComparison,
      comparison,
      promoEfficiencyHint
    };
  }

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
        stageLabel: L === 'en' ? 'Select current Alliance Duel day (1–6 or Relief/Off)' : 'اختر يوم مبارزة التحالف الحالي (1–6 أو إسعاف/راحة)',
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
          ? 'Battlefield Relief Day: 100% free wounded recovery after SvS'
          : 'Off-Cycle: Rest & prep before next duel cycle';
        return {
          configured: true, day: 0, isRestDay: true,
          shortLabel: hasSvs ? 'Battlefield Relief' : 'Off-Cycle',
          stageLabel: restDetail, detailLabel: restDetail
        };
      }
      const restDetailAr = hasSvs
        ? 'يوم إسعاف ساحة المعركة: استعادة 100% من الجرحى مجاناً بعد SvS'
        : 'خارج الجولة: راحة واستعداد للدورة القادمة';
      return {
        configured: true, day: 0, isRestDay: true,
        shortLabel: hasSvs ? 'إسعاف ساحة المعركة' : 'خارج الجولة',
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

  /**
   * Auto-resolve Hero Generation from Server Age (days):
   *   G1 < 45 | G2 45–134 | G3 135–224 | G4 >= 225
   */
  function resolveGenFromServerAge(ageDays) {
    const d = Math.max(0, Math.floor(Number(ageDays) || 0));
    if (d < 45) return 'G1';
    if (d <= 134) return 'G2';
    if (d <= 224) return 'G3';
    return 'G4';
  }

  /**
   * Server-Epoch derivation from optional YYYY-MM-DD server start date:
   * Maps elapsed UTC days into 7-day Alliance Duel cycle (Days 1..6 + Day 0 Relief/Rest)
   * and auto-resolves G1..G4 generation.
   */
  function computeServerEpochFromStartDate(startDateStr, nowDate = new Date()) {
    const s = String(startDateStr || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const startUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
    if (!Number.isFinite(startUtcMs)) return null;
    const todayUtcMs = getUtcDayStartMs(nowDate);
    const ageDays = Math.max(0, Math.floor((todayUtcMs - startUtcMs) / 86400000));
    const cycleMod = ageDays % 7;
    // Day 0 of server = Duel Day 1, ..., Day 5 = Duel Day 6, Day 6 = Relief/Off (0)
    const duelDay = cycleMod === 6 ? 0 : (cycleMod + 1);
    const serverAgeDays = ageDays + 1;
    return {
      startUtcMs,
      todayUtcMs,
      serverAgeDays,
      autoGen: resolveGenFromServerAge(serverAgeDays),
      duelDay
    };
  }

  const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function getVerificationBadge(level, lang) {
    const L = activeLang(lang);
    if (level === 'verified') {
      return { id: 'verified', label: L === 'en' ? 'Screenshot Verified' : 'مؤكَّد بلقطة', cls: 'is-verified' };
    }
    if (level === 'expected') {
      return { id: 'expected', label: L === 'en' ? 'Expected' : 'متوقَّع', cls: 'is-expected' };
    }
    return { id: 'needs_confirm', label: L === 'en' ? 'Needs Confirmation' : 'يحتاج تأكيداً', cls: 'is-confirm' };
  }

  function getNextWeekdayDateLabel(targetWeekday, nowDate = new Date()) {
    const target = ((Math.floor(Number(targetWeekday)) % 7) + 7) % 7;
    const utcDay = nowDate.getUTCDay();
    let delta = (target - utcDay + 7) % 7;
    if (delta === 0) delta = 7;
    const nextMs = getUtcDayStartMs(nowDate) + delta * 86400000;
    const dt = new Date(nextMs);
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${mm}/${dd}`;
  }

  function formatOffsetLabel(offsetHours = 0, lang) {
    const L = activeLang(lang);
    const off = Math.max(-12, Math.min(14, Number(offsetHours) || 0));
    if (off === 0) {
      return L === 'en' ? 'Server Time' : 'توقيت السيرفر';
    }
    const sign = off > 0 ? '+' : '-';
    const abs = Math.abs(off);
    const whole = Math.floor(abs);
    const mins = Math.round((abs - whole) * 60);
    const suffix = mins > 0 ? `${sign}${whole}:${String(mins).padStart(2, '0')}` : `${sign}${whole}`;
    return L === 'en' ? `Server ${suffix}` : `توقيت السيرفر ${suffix}`;
  }

  /**
   * Tier 1 + 3 Live Server Clock & Local Conversion (UTC-Epoch safe — zero DST drift)
   */
  function getServerClockInfo(nowDate = new Date(), serverOffsetHours = 0) {
    const offH = Math.max(-12, Math.min(14, Number(serverOffsetHours) || 0));
    const offMs = Math.round(offH * 3600000);
    const nowMs = nowDate.getTime();
    const shifted = new Date(nowMs + offMs);

    const sy = shifted.getUTCFullYear();
    const sm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const sd = String(shifted.getUTCDate()).padStart(2, '0');
    const sh = String(shifted.getUTCHours()).padStart(2, '0');
    const smin = String(shifted.getUTCMinutes()).padStart(2, '0');
    const ssec = String(shifted.getUTCSeconds()).padStart(2, '0');

    // Next 00:00:00 Server Time in exact UTC epoch ms
    const nextResetShiftedMs = Date.UTC(sy, shifted.getUTCMonth(), shifted.getUTCDate() + 1, 0, 0, 0, 0);
    const nextResetUtcMs = nextResetShiftedMs - offMs;
    const resetRemainingSec = Math.max(0, Math.floor((nextResetUtcMs - nowMs) / 1000));

    const rh = String(Math.floor(resetRemainingSec / 3600)).padStart(2, '0');
    const rm = String(Math.floor((resetRemainingSec % 3600) / 60)).padStart(2, '0');
    const rs = String(resetRemainingSec % 60).padStart(2, '0');

    const localNowH = String(nowDate.getHours()).padStart(2, '0');
    const localNowM = String(nowDate.getMinutes()).padStart(2, '0');
    const localNowS = String(nowDate.getSeconds()).padStart(2, '0');

    const resetLocalDt = new Date(nextResetUtcMs);
    const resetLocalStr = `${String(resetLocalDt.getHours()).padStart(2, '0')}:${String(resetLocalDt.getMinutes()).padStart(2, '0')}`;

    return {
      offsetHours: offH,
      offsetLabel: formatOffsetLabel(offH),
      serverDateKey: `${sy}-${sm}-${sd}`,
      serverDateShort: `${sm}/${sd}`,
      serverDateDash: `${sm}-${sd}`,
      serverWeekday: shifted.getUTCDay(),
      serverTimeStr: `${sh}:${smin}:${ssec}`,
      localTimeStr: `${localNowH}:${localNowM}:${localNowS}`,
      nextResetUtcMs,
      resetRemainingSec,
      resetCountdownStr: `${rh}:${rm}:${rs}`,
      resetLocalStr
    };
  }

  function formatHmsClock(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }

  function parseHmsParts(timeStr, fallback = [19, 0, 0]) {
    const m = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return fallback;
    const hh = Math.max(0, Math.min(23, parseInt(m[1], 10) || 0));
    const mm = Math.max(0, Math.min(59, parseInt(m[2], 10) || 0));
    const ss = Math.max(0, Math.min(59, parseInt(m[3] || '0', 10) || 0));
    return [hh, mm, ss];
  }

  /**
   * Tier 3: Alliance Leviathan Trap Schedule Calculator
   * Example: #41/[RIP] 19:00:00 Server Time on 2027-01-02 (01-02), repeating every 2 calendar days, 30m window.
   */
  function computeAllianceLeviathanTrap(nowDate = new Date(), timerCfg = null, serverOffsetHours = 0) {
    const def = ALLIANCE_TIMERS.leviathanTrap;
    const cfg = timerCfg && typeof timerCfg === 'object' ? { ...def, ...timerCfg } : { ...def };
    if (!String(cfg.serverTime || '').trim()) {
      return null;
    }
    const offH = Math.max(-12, Math.min(14, Number(serverOffsetHours) || 0));
    const offMs = Math.round(offH * 3600000);
    const cadenceDays = Math.max(1, Math.min(7, parseInt(cfg.cadenceCalendarDays, 10) || 2));
    const durationMin = Math.max(5, Math.min(180, parseInt(cfg.durationMin, 10) || 30));
    const PERIOD_MS = cadenceDays * 86400000;
    const WINDOW_MS = durationMin * 60000;

    const [hh, mm, ss] = parseHmsParts(cfg.serverTime, [19, 0, 0]);
    const cleanTimeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

    const anchorStr = String(cfg.anchorDate || '').trim();
    const fallbackNow = new Date(nowDate.getTime() + offMs);
    let ay = fallbackNow.getUTCFullYear(); let am = fallbackNow.getUTCMonth() + 1; let ad = fallbackNow.getUTCDate();
    if (/^\d{4}-\d{2}-\d{2}$/.test(anchorStr)) {
      const parts = anchorStr.split('-').map(Number);
      ay = parts[0]; am = parts[1]; ad = parts[2];
    }

    // Exact UTC epoch of anchor occurrence in Server Time
    const anchorUtcMs = Date.UTC(ay, am - 1, ad, hh, mm, ss, 0) - offMs;
    const nowMs = nowDate.getTime();
    const cycles = Math.floor((nowMs - anchorUtcMs) / PERIOD_MS);
    const currentStartUtcMs = anchorUtcMs + cycles * PERIOD_MS;
    const isActiveWindow = nowMs >= currentStartUtcMs && nowMs < (currentStartUtcMs + WINDOW_MS);
    const nextStartUtcMs = isActiveWindow ? currentStartUtcMs : (currentStartUtcMs + PERIOD_MS);
    const remainingSec = isActiveWindow
      ? Math.max(0, Math.floor(((currentStartUtcMs + WINDOW_MS) - nowMs) / 1000))
      : Math.max(0, Math.floor((nextStartUtcMs - nowMs) / 1000));

    const nextServerDt = new Date(nextStartUtcMs + offMs);
    const nextServerDateDash = `${String(nextServerDt.getUTCMonth() + 1).padStart(2, '0')}-${String(nextServerDt.getUTCDate()).padStart(2, '0')}`;
    const nextLocalDt = new Date(nextStartUtcMs);
    const nextLocalTimeStr = `${String(nextLocalDt.getHours()).padStart(2, '0')}:${String(nextLocalDt.getMinutes()).padStart(2, '0')}`;
    const nextLocalDateDash = `${String(nextLocalDt.getMonth() + 1).padStart(2, '0')}-${String(nextLocalDt.getDate()).padStart(2, '0')}`;

    return {
      isActiveWindow,
      remainingSec,
      countdownStr: formatHmsClock(remainingSec),
      anchorUtcMs,
      nextStartUtcMs,
      serverTimeStr: cleanTimeStr,
      nextServerDateDash,
      nextLocalTimeStr,
      nextLocalDateDash,
      windowMinutes: durationMin,
      cadenceCalendarDays: cadenceDays,
      cadenceHours: cadenceDays * 24,
      verification: cfg.verification || 'verified'
    };
  }

  /**
   * Tier 3: Alliance Pirate Siege Next Occurrence
   */
  function computeNextPirateSiege(nowDate = new Date(), pirateCfg = null, serverOffsetHours = 0) {
    const def = ALLIANCE_TIMERS.pirateSiege;
    const cfg = pirateCfg && typeof pirateCfg === 'object' ? { ...def, ...pirateCfg } : { ...def };
    const offH = Math.max(-12, Math.min(14, Number(serverOffsetHours) || 0));
    const offMs = Math.round(offH * 3600000);
    const targetDow = Number.isInteger(Number(cfg.weekday)) ? (((Number(cfg.weekday) % 7) + 7) % 7) : 3;
    const [hh, mm, ss] = parseHmsParts(cfg.serverTime, [20, 0, 0]);
    const serverTimeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

    const nowMs = nowDate.getTime();
    const shiftedNow = new Date(nowMs + offMs);
    const curDow = shiftedNow.getUTCDay();
    let deltaDays = (targetDow - curDow + 7) % 7;

    let candShiftedMs = Date.UTC(
      shiftedNow.getUTCFullYear(),
      shiftedNow.getUTCMonth(),
      shiftedNow.getUTCDate() + deltaDays,
      hh, mm, ss, 0
    );
    if (candShiftedMs - offMs <= nowMs) {
      candShiftedMs += 7 * 86400000;
    }
    const nextStartUtcMs = candShiftedMs - offMs;
    const remainingSec = Math.max(0, Math.floor((nextStartUtcMs - nowMs) / 1000));
    const localDt = new Date(nextStartUtcMs);
    const nextLocalTimeStr = `${String(localDt.getHours()).padStart(2, '0')}:${String(localDt.getMinutes()).padStart(2, '0')}`;

    return {
      weekday: targetDow,
      serverTimeStr,
      nextStartUtcMs,
      remainingSec,
      countdownStr: formatHmsClock(remainingSec),
      nextLocalTimeStr,
      waves: cfg.waves || 20,
      verification: cfg.verification || 'needs_confirm'
    };
  }

  /**
   * Tier 2: Cohort-Aware Alliance Duel Status (Zero Blanket Mon-Sat Assumption)
   * Supports #41 observed preset (Fri 01/01 inactive, recorded start Mon 01/04),
   * Generic/Other server (needs_confirm), Opt-in Weekly Mon-Sat (needs_confirm until confirmed),
   * and Custom server schedules, plus local 1-click confirmation map.
   */
  function resolveCohortDuelSchedule(cohortId = 'cohort_41', opts = {}, nowDate = new Date(), lang) {
    const L = activeLang(lang);
    const days = L === 'en' ? WEEKDAYS_EN : WEEKDAYS_AR;
    const preset = SERVER_COHORT_PRESETS.find(p => p.id === cohortId) || SERVER_COHORT_PRESETS[0];
    const serverOffsetHours = Number(opts.serverOffsetHours) || 0;
    const clk = getServerClockInfo(nowDate, serverOffsetHours);
    const confirmedMap = (opts.confirmedEvents && typeof opts.confirmedEvents === 'object') ? opts.confirmedEvents : {};
    const duelConfirmed = Boolean(confirmedMap.alliance_duel);
    const tracked = opts.tracked || null;

    const startDay = Number.isInteger(Number(opts.startWeekday))
      ? (((Number(opts.startWeekday) % 7) + 7) % 7)
      : preset.duelStartWeekday;
    const startName = days[startDay];
    const nextStartDate = getNextWeekdayDateLabel(startDay, new Date(nowDate.getTime() + Math.round(serverOffsetHours * 3600000)));

    // 1. Explicit user-tracked active/rest day (configured via Setup/Calendar)
    if (tracked && tracked.configured) {
      if (tracked.isRestDay) {
        return {
          cohortId: preset.id,
          preset,
          isActive: false,
          day: 0,
          nextStartDay: startName,
          nextStartWeekday: startDay,
          nextStartDate,
          statusText: L === 'en'
            ? `Inactive now — next ${startName} (${nextStartDate})`
            : `غير نشط الآن — القادم ${startName} (${nextStartDate})`,
          verification: 'verified',
          badge: getVerificationBadge('verified', L)
        };
      }
      if (tracked.day >= 1 && tracked.day <= 6) {
        const ver = duelConfirmed ? 'verified' : (preset.defaultVerification === 'needs_confirm' ? 'needs_confirm' : 'verified');
        return {
          cohortId: preset.id,
          preset,
          isActive: true,
          day: tracked.day,
          nextStartDay: null,
          nextStartWeekday: startDay,
          nextStartDate,
          statusText: L === 'en'
            ? `Active — ${tracked.shortLabel}`
            : `نشط — ${tracked.shortLabel}`,
          verification: ver,
          badge: getVerificationBadge(ver, L)
        };
      }
    }

    // 2. Cohort #41 Recorded Observations (Fri 01/01 inactive, recorded start Mon 01/04)
    if (preset.id === 'cohort_41') {
      const todayMmDd = clk.serverDateShort; // e.g. '01/01' or '01/02'
      if (preset.observedInactiveDates.includes(todayMmDd)) {
        return {
          cohortId: preset.id,
          preset,
          isActive: false,
          day: 0,
          nextStartDay: startName,
          nextStartWeekday: startDay,
          nextStartDate: preset.recordedStartDate || nextStartDate,
          statusText: L === 'en'
            ? `Inactive (${todayMmDd}) — recorded start ${startName} (${preset.recordedStartDate})`
            : `غير نشط (${todayMmDd}) — البداية المسجّلة ${startName} (${preset.recordedStartDate})`,
          verification: 'verified',
          badge: getVerificationBadge('verified', L)
        };
      }

      // Between 01/01 and recorded start 01/04 -> inactive until Mon 01/04
      if (clk.serverDateKey < preset.recordedStartIso) {
        const ver = duelConfirmed ? 'verified' : 'expected';
        return {
          cohortId: preset.id,
          preset,
          isActive: false,
          day: 0,
          nextStartDay: startName,
          nextStartWeekday: startDay,
          nextStartDate: preset.recordedStartDate,
          statusText: L === 'en'
            ? `Inactive now — recorded start ${startName} (${preset.recordedStartDate})`
            : `غير نشط الآن — البداية المسجّلة ${startName} (${preset.recordedStartDate})`,
          verification: ver,
          badge: getVerificationBadge(ver, L)
        };
      }

      // On the exact recorded start week (01/04..01/09) -> expected/verified; subsequent weeks need confirmation (no blanket weekly assumption!)
      const recStartMs = Date.UTC(2027, 0, 4, 0, 0, 0, 0);
      const curDayMs = Date.UTC(
        parseInt(clk.serverDateKey.slice(0, 4), 10),
        parseInt(clk.serverDateKey.slice(5, 7), 10) - 1,
        parseInt(clk.serverDateKey.slice(8, 10), 10)
      );
      const daysSinceStart = Math.floor((curDayMs - recStartMs) / 86400000);
      if (daysSinceStart >= 0 && daysSinceStart <= 5) {
        const duelDay = daysSinceStart + 1;
        const ver = duelConfirmed ? 'verified' : 'expected';
        return {
          cohortId: preset.id,
          preset,
          isActive: true,
          day: duelDay,
          nextStartDay: null,
          nextStartWeekday: startDay,
          nextStartDate,
          statusText: L === 'en'
            ? `Recorded cycle — Day ${duelDay}`
            : `الدورة المسجّلة — اليوم ${duelDay}`,
          verification: ver,
          badge: getVerificationBadge(ver, L)
        };
      }

      // Later weeks beyond 01/04..01/09: do NOT assume weekly Mon-Sat automatically
      const ver = duelConfirmed ? 'verified' : 'needs_confirm';
      const rel = (clk.serverWeekday - startDay + 7) % 7;
      const isPause = rel === 6;
      return {
        cohortId: preset.id,
        preset,
        isActive: duelConfirmed && !isPause,
        day: isPause ? 0 : (rel + 1),
        nextStartDay: startName,
        nextStartWeekday: startDay,
        nextStartDate,
        statusText: duelConfirmed
          ? (isPause
              ? (L === 'en' ? `Off-day — next ${startName} (${nextStartDate})` : `يوم راحة — القادم ${startName} (${nextStartDate})`)
              : (L === 'en' ? `Confirmed active — Day ${rel + 1}` : `مؤكَّد نشط — اليوم ${rel + 1}`))
          : (L === 'en'
              ? `Unconfirmed week (#41) — check in-game (next ${startName} ${nextStartDate})`
              : `أسبوع غير مؤكَّد (#41) — تحقّق داخل اللعبة (القادم ${startName} ${nextStartDate})`),
        verification: ver,
        badge: getVerificationBadge(ver, L)
      };
    }

    // 3. Opt-in Weekly Mon–Sat Preset (Strictly 'needs_confirm' until user 1-click confirms)
    if (preset.id === 'cohort_weekly_mon_sat') {
      const rel = (clk.serverWeekday - startDay + 7) % 7;
      const isPause = rel === 6;
      const ver = duelConfirmed ? 'verified' : 'needs_confirm';
      return {
        cohortId: preset.id,
        preset,
        isActive: !isPause,
        day: isPause ? 0 : (rel + 1),
        nextStartDay: startName,
        nextStartWeekday: startDay,
        nextStartDate,
        statusText: isPause
          ? (L === 'en' ? `Off-day — next ${startName} (${nextStartDate})` : `يوم راحة — يبدأ ${startName} (${nextStartDate})`)
          : (L === 'en'
              ? `Mon–Sat option — Day ${rel + 1}`
              : `خيار الإثنين–السبت — اليوم ${rel + 1}`),
        verification: ver,
        badge: getVerificationBadge(ver, L)
      };
    }

    // 4. Generic / Custom Server Preset (Always 'needs_confirm' until confirmed)
    const ver = duelConfirmed ? 'verified' : 'needs_confirm';
    return {
      cohortId: preset.id,
      preset,
      isActive: false,
      day: null,
      nextStartDay: startName,
      nextStartWeekday: startDay,
      nextStartDate,
      statusText: duelConfirmed
        ? (L === 'en' ? `Confirmed — starts ${startName} (${nextStartDate})` : `مؤكَّد — يبدأ ${startName} (${nextStartDate})`)
        : (L === 'en' ? `Confirm Duel status in-game (est. ${startName} ${nextStartDate})` : `أكّد حالة المبارزة داخل اللعبة (تقديري ${startName} ${nextStartDate})`),
      verification: ver,
      badge: getVerificationBadge(ver, L)
    };
  }

  /**
   * Backwards-compatible wrapper used by existing panels
   */
  function getDuelRealStatus(tracked, nowDate = new Date(), lang, startWeekday = DEFAULT_DUEL_START_WEEKDAY, cohortOpts = null) {
    const opts = cohortOpts && typeof cohortOpts === 'object' ? cohortOpts : {};
    return resolveCohortDuelSchedule(
      opts.cohortId || 'cohort_41',
      {
        tracked,
        startWeekday,
        serverOffsetHours: opts.serverOffsetHours || 0,
        confirmedEvents: opts.confirmedEvents || {}
      },
      nowDate,
      lang
    );
  }

  /**
   * T9 (131s) Breakeven Equation (Supreme King of the Seas):
   *   Breakeven = 131 / 60 - 1 = +118.33% (+118.3%)
   *   Example: at +204.4% -> 45 / (131 / 3.044) * 60 = 62.74 (~62.7 pts/min)
   */
  function computeT9Breakeven(speedBuffPct = 150, troopPts = 45, speedupPtsPerMin = 45, baseSec = T9_VERIFIED_BASE_TIME_SEC, lang) {
    const L = activeLang(lang);
    const safeSpeed = clampFinite(speedBuffPct, 0, 0, 5000);
    const safeBase = Math.max(1, clampFinite(baseSec, T9_VERIFIED_BASE_TIME_SEC, 1, 10000));
    const safeTroopPts = Math.max(1, clampFinite(troopPts, 45, 1, 100000));
    const safeSpeedupPts = Math.max(1, clampFinite(speedupPtsPerMin, 45, 1, 100000));

    const breakevenRatio = (safeBase / 60) * (safeSpeedupPts / safeTroopPts) - 1;
    const breakevenPctExact = breakevenRatio * 100;
    const breakevenPct = Number(breakevenPctExact.toFixed(1)); // 118.3 for 131s & 45/45

    const effSec = safeBase / (1 + safeSpeed / 100);
    const trainingPtsPerMin = Number(((safeTroopPts / effSec) * 60).toFixed(1));
    const exampleSpeedPct = 204.4;
    const examplePtsPerMin = Number(((safeTroopPts / (safeBase / (1 + exampleSpeedPct / 100))) * 60).toFixed(1)); // 62.7

    const burnOnTrainingDay = safeSpeed > breakevenPctExact;
    const verdict = burnOnTrainingDay ? 'training_day' : 'speedup_day';

    const verdictLine = L === 'en'
      ? (burnOnTrainingDay
          ? `Above +${breakevenPct}%: burn speedups on Sea King Training days (D4/D6) for highest points (~${trainingPtsPerMin} vs ${safeSpeedupPts} pts/min).`
          : `Below +${breakevenPct}%: burn speedups on Sea King Speedup days (D1/2/5/7) for highest points (${safeSpeedupPts} vs ${trainingPtsPerMin} pts/min).`)
      : (burnOnTrainingDay
          ? `سرعتك فوق +${breakevenPct}%: احرق التسريعات في يوم تدريب ملك البحار (4 أو 6) لأعلى نقاط (${trainingPtsPerMin} مقابل ${safeSpeedupPts} نقطة/دقيقة).`
          : `سرعتك تحت +${breakevenPct}%: احرق التسريعات في أيام التسريع (1 أو 2 أو 5 أو 7) لأعلى نقاط (${safeSpeedupPts} مقابل ${trainingPtsPerMin} نقطة/دقيقة).`);

    const exampleLine = L === 'en'
      ? `Ref: ${safeBase}/60 - 1 = +${breakevenPct}% • Ex: +${exampleSpeedPct}% ≈ ${examplePtsPerMin} pts/min`
      : `المعادلة: ${safeBase}/60 - 1 = +${breakevenPct}% • مثال: +${exampleSpeedPct}% ≈ ${examplePtsPerMin} نقطة/دقيقة`;

    return {
      baseSec: safeBase,
      breakevenPct,
      breakevenPctExact: Number(breakevenPctExact.toFixed(4)),
      currentSpeedPct: safeSpeed,
      trainingPtsPerMin,
      speedupPtsPerMin: safeSpeedupPts,
      exampleSpeedPct,
      examplePtsPerMin,
      verdict,
      verdictLine,
      exampleLine
    };
  }

  /**
   * Leviathan Trap Joiner Checker (S/A/B + Top-4 Level Order Warning)
   */
  function evaluateLeviathanJoiners(selectedHeroes = [], lang) {
    const L = activeLang(lang);
    const list = Array.isArray(selectedHeroes) ? selectedHeroes : [];
    const tiers = HERO_COMBAT_TIERS.leviathan;
    const classified = list.map(name => {
      if (tiers.S.includes(name)) return { name, tier: 'S' };
      if (tiers.A.includes(name)) return { name, tier: 'A' };
      if (tiers.B.includes(name)) return { name, tier: 'B' };
      return { name, tier: 'X' };
    });
    const sCount = classified.filter(x => x.tier === 'S').length;
    const aCount = classified.filter(x => x.tier === 'A').length;
    const bCount = classified.filter(x => x.tier === 'B').length;
    const overLimit = classified.length > 4;
    const warning = L === 'en'
      ? 'Only top 4 joiner Slot-1 skills count — sort by highest hero level & skill.'
      : 'تُحسب أعلى 4 مهارات منضمة بالخانة 1 فقط — رتّب الأبطال حسب أعلى مستوى ومهارة.';
    const status = classified.length === 0
      ? (L === 'en' ? 'Pick Slot-1 joiners (S: Noah/Adrian/Edith/Aoi/Na-yeon)' : 'اختر أبطال الخانة 1 (S: Noah/Adrian/Edith/Aoi/Na-yeon)')
      : (bCount > 0
          ? (L === 'en' ? `Upgrade B-tier joiners (${bCount}) to S/A for max trap DPS.` : `بدّل أبطال B (${bCount}) إلى S أو A لأعلى ضرر بالفخ.`)
          : (L === 'en' ? `Optimal Trap Joiners: ${sCount} S • ${aCount} A` : `تشكيلة فخ مثالية: ${sCount} فئة S • ${aCount} فئة A`));

    return { classified, sCount, aCount, bCount, overLimit, warning, status };
  }

  /**
   * War / Defense Mode: Garrison Defender Calculator (Battle Tech + Hero + Hero Gear)
   */
  function computeGarrisonDefenderScore(input = {}) {
    const battleTech = clampFinite(input.battleTech, 0, 0, 100000);
    const hero = clampFinite(input.hero, 0, 0, 100000);
    const heroGear = clampFinite(input.heroGear, 0, 0, 100000);
    const total = Number((battleTech + hero + heroGear).toFixed(1));
    return { battleTech, hero, heroGear, total };
  }

  function compareGarrisonDefenders(candA, candB, lang) {
    const L = activeLang(lang);
    const a = computeGarrisonDefenderScore(candA);
    const b = computeGarrisonDefenderScore(candB);
    const delta = Number((a.total - b.total).toFixed(1));
    const winner = delta > 0 ? 'A' : (delta < 0 ? 'B' : 'tie');
    const summary = winner === 'tie'
      ? (L === 'en' ? `Tie (${a.total}) — assign Jessica/Ernest highest march cap.` : `تعادل (${a.total}) — عيّن الأعلى بسعة المسيرة (Jessica/Ernest).`)
      : (L === 'en'
          ? `Defender ${winner} leads by +${Math.abs(delta)} (${Math.max(a.total, b.total)} vs ${Math.min(a.total, b.total)}).`
          : `المدافع ${winner} الأقوى بفارق +${Math.abs(delta)} (${Math.max(a.total, b.total)} مقابل ${Math.min(a.total, b.total)}).`);
    return { a, b, delta, winner, summary };
  }

  /**
   * Bento Quick-HUD Command Bar Parser:
   * Understands: "T9 871", "871 T9", "T8->T9 2000", "+6h", "+1d", "-1h", "+6س", "+1ي", "-1س", "+200%", "T10", "5000"
   */
  function parseQuickCommand(rawText) {
    const normalized = String(rawText ?? '')
      .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
      .replace(/,/g, '')
      .trim();
    if (!normalized) return { ok: false, raw: normalized };

    // 1. Promotion command: "T8->T9 2000" or "T8>T9 2000"
    const promoMatch = normalized.match(/^T([1-9]|10)\s*(?:->|>|→|to)\s*T([1-9]|10)(?:\s+(\d+))?$/i);
    if (promoMatch) {
      const promo = sanitizePromotionTiers(`T${promoMatch[1]}`, `T${promoMatch[2]}`);
      const count = promoMatch[3] ? Math.max(0, parseInt(promoMatch[3], 10)) : null;
      return { ok: true, type: 'promote', fromTier: promo.fromTier, toTier: promo.toTier, count };
    }

    // 2. Tier + Count: "T9 871" or "T9:871" or "871 T9"
    const tierCountMatch = normalized.match(/^T([1-9]|10)\s*[:x×\s]\s*(\d+)$/i)
      || normalized.match(/^(\d+)\s+T([1-9]|10)$/i);
    if (tierCountMatch) {
      const isTierFirst = /^T/i.test(normalized);
      const tierNum = isTierFirst ? tierCountMatch[1] : tierCountMatch[2];
      const count = Math.max(0, parseInt(isTierFirst ? tierCountMatch[2] : tierCountMatch[1], 10));
      return { ok: true, type: 'troops', tier: `T${tierNum}`, count };
    }

    // 3. Speedup tank delta: "+6h", "-1h", "+1d", "+30m", "+6س", "+1ي", "-1س", "+30د"
    const deltaMatch = normalized.match(/^([+-]?)\s*(\d+(?:\.\d+)?)\s*(d|day|days|ي|يوم|h|hr|hrs|س|ساعة|m|min|mins|د|دقيقة)$/i);
    if (deltaMatch) {
      const sign = deltaMatch[1] === '-' ? -1 : 1;
      const val = parseFloat(deltaMatch[2]);
      const unit = deltaMatch[3].toLowerCase();
      let hours = val;
      if (unit === 'd' || unit === 'day' || unit === 'days' || unit === 'ي' || unit === 'يوم') hours = val * 24;
      else if (unit === 'm' || unit === 'min' || unit === 'mins' || unit === 'د' || unit === 'دقيقة') hours = val / 60;
      const deltaHours = Number((sign * hours).toFixed(2));
      return { ok: true, type: 'speedup_delta', deltaHours, raw: normalized };
    }

    // 4. Speed buff percentage: "+200%" or "200%"
    const speedMatch = normalized.match(/^\+?\s*(\d+(?:\.\d+)?)\s*%$/);
    if (speedMatch) {
      const speedPct = clampFinite(parseFloat(speedMatch[1]), 0, 0, 5000);
      return { ok: true, type: 'speed_buff', speedPct };
    }

    // 5. Tier only: "T10"
    const tierOnly = normalized.match(/^T([1-9]|10)$/i);
    if (tierOnly) {
      return { ok: true, type: 'tier', tier: `T${tierOnly[1]}` };
    }

    // 6. Plain positive integer count: "871" or "10000"
    if (/^\d{1,8}$/.test(normalized)) {
      return { ok: true, type: 'count', count: parseInt(normalized, 10) };
    }

    return { ok: false, raw: normalized };
  }

  /**
   * Next Leviathan Trap Countdown (Delegates to Tier 3 Alliance Timers when anchor omitted)
   */
  function computeNextLeviathanTrap(nowDate = new Date(), anchorUtcMs = null) {
    if (Number.isFinite(Number(anchorUtcMs)) && Number(anchorUtcMs) > 0) {
      const PERIOD_MS = 48 * 3600 * 1000;
      const WINDOW_MS = 30 * 60 * 1000;
      const nowMs = nowDate.getTime();
      const baseAnchor = Number(anchorUtcMs);
      const diff = nowMs - baseAnchor;
      const cycles = Math.floor(diff / PERIOD_MS);
      const currentStart = baseAnchor + cycles * PERIOD_MS;
      const isActiveWindow = nowMs >= currentStart && nowMs < (currentStart + WINDOW_MS);
      const nextStart = isActiveWindow ? currentStart : (currentStart + PERIOD_MS);
      const remainingSec = isActiveWindow
        ? Math.max(0, Math.floor(((currentStart + WINDOW_MS) - nowMs) / 1000))
        : Math.max(0, Math.floor((nextStart - nowMs) / 1000));
      return {
        isActiveWindow,
        remainingSec,
        nextStartMs: nextStart,
        windowMinutes: 30,
        cadenceHours: 48
      };
    }
    const res = computeAllianceLeviathanTrap(nowDate, ALLIANCE_TIMERS.leviathanTrap, ALLIANCE_TIMERS.serverOffsetHours);
    if (!res) return null;
    return {
      isActiveWindow: res.isActiveWindow,
      remainingSec: res.remainingSec,
      nextStartMs: res.nextStartUtcMs,
      windowMinutes: res.windowMinutes,
      cadenceHours: res.cadenceHours
    };
  }

  /**
   * Strict Safety Guard for 3-Tier Reliability:
   * Any event/schedule tagged 'needs_confirm' MUST NEVER display assertive "اصرف الآن!" / "SPEND" commands.
   * Instead returns a cautious verification prompt with needsConfirmation=true for 1-click confirmation chip.
   */
  function getSafeDuelDecision(day, verification = 'verified', lang) {
    const L = activeLang(lang);
    if (verification === 'needs_confirm') {
      return {
        tone: 'confirm',
        blockedAssertiveSpend: true,
        needsConfirmation: true,
        word: L === 'en' ? 'Check calendar' : 'تحقّق من التقويم',
        short: L === 'en' ? 'Check calendar first' : 'تحقّق من التقويم أولاً',
        detail: L === 'en'
          ? 'Needs confirmation — verify in-game before spending speedups.'
          : 'يحتاج تأكيداً — تحقّق داخل اللعبة قبل صرف التسريعات.'
      };
    }
    const base = getDuelDecisionForDay(day, L);
    return {
      ...base,
      blockedAssertiveSpend: false,
      needsConfirmation: false
    };
  }

  /**
   * Single clear actionable decision for each Alliance Duel day (AR / EN)
   * Concise: Action + 2-word reason
   */
  function getDuelDecisionForDay(day, lang) {
    const L = activeLang(lang);
    if (day === 1 || day === 2 || day === 3) {
      return {
        tone: 'hold',
        word: L === 'en' ? 'SAVE' : 'وفّر',
        short: L === 'en' ? 'Hold speedups' : 'وفّر التسريعات',
        detail: L === 'en'
          ? 'Hold speedups — wait D4–6.'
          : 'وفّر التسريعات — انتظر يوم 4–6.'
      };
    }
    if (day === 4) {
      return {
        tone: 'train',
        word: L === 'en' ? 'TRAIN' : 'درّب',
        short: L === 'en' ? 'Finish troops' : 'خرّج الجنود',
        detail: L === 'en'
          ? 'Finish troops — D4 troop points.'
          : 'خرّج الجنود — نقاط التدريب اليوم.'
      };
    }
    if (day === 5 || day === 6) {
      return {
        tone: 'spend',
        word: L === 'en' ? 'SPEND' : 'اصرف',
        short: L === 'en' ? 'Speedups only (no Rubies)' : 'تسريعات فقط (بلا ياقوت)',
        detail: L === 'en'
          ? 'Spend speedups — zero Rubies.'
          : 'اصرف التسريعات — بلا ياقوت.'
      };
    }
    if (day === 0) {
      return {
        tone: 'rest',
        word: L === 'en' ? 'WAIT' : 'توقّف',
        short: L === 'en' ? 'Hold & pre-start' : 'وفّر وجهّز دفعة',
        detail: L === 'en'
          ? 'Duel paused — queue pre-start.'
          : 'مبارزة متوقفة — جهّز دفعة مسبقة.'
      };
    }
    return {
      tone: 'unset',
      word: L === 'en' ? 'SAVE' : 'وفّر',
      short: L === 'en' ? 'Hold speedups' : 'وفّر التسريعات',
      detail: L === 'en'
        ? 'Hold speedups — confirm cycle day.'
        : 'وفّر التسريعات — أكّد يوم الجولة.'
    };
  }

  return {
    PRIVATE_VOTE_ENDPOINT,
    ASSET_VERSION,
    HERO_MEDIA_CONFIG,
    STUDIO_AUDIO_CONFIG,
    STUDIO_UNITS,
    STUDIO_CHAPTERS,
    OFFICIAL_EVENTS,
    GLOBAL_EVENT_RULES,
    SERVER_COHORT_PRESETS,
    ALLIANCE_TIMERS,
    DEFAULT_DUEL_START_WEEKDAY,
    EVENT_SCORING_PROFILES,
    NON_WEEKLY_EVENTS,
    SPEED_PRESETS,
    HERO_COMBAT_TIERS,
    WEEKDAYS_AR,
    WEEKDAYS_EN,
    MINISTRY_BUFF_PCT,
    HERO_GENERATIONS,
    DUEL_DAY_OPTIONS,
    ALLIANCE_DUEL_STAGES,
    COUNTRY_FLAGS,
    TACTICAL_SVGS,
    VERIFIED_SEASONAL_POINTS,
    T9_VERIFIED_BASE_TIME_SEC,
    TIER_BASE_TIME_WEIGHT,
    TROOP_TIERS,
    TROOP_CLASSES,
    CALC_MODES,
    TROOP_EVENT_PRESETS,
    UPCOMING_TOOLS,
    sanitizePromotionTiers,
    deduceTrainingSpeed,
    computeAdditiveTime,
    computeRealBuffSavingsPct,
    resolveCalibrationAndSpeed,
    resolveEventPoints,
    computeTrainingPlan,
    getUtcDayStartMs,
    resolveDistrictProfile,
    resolveGenFromServerAge,
    getTrackedAllianceDuelDay,
    getFilteredAllianceDuelStages,
    computeServerEpochFromStartDate,
    getVerificationBadge,
    getNextWeekdayDateLabel,
    formatOffsetLabel,
    getServerClockInfo,
    computeAllianceLeviathanTrap,
    computeNextPirateSiege,
    resolveCohortDuelSchedule,
    getDuelRealStatus,
    getSafeDuelDecision,
    getDuelDecisionForDay,
    computeT9Breakeven,
    evaluateLeviathanJoiners,
    computeGarrisonDefenderScore,
    compareGarrisonDefenders,
    parseQuickCommand,
    computeNextLeviathanTrap
  };
})();
