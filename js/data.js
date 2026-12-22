/* =====================================================================
   AEGIS COMMAND OS V9 — LAST BEACON LIVING OCEAN EDITION (js/data.js)
   World-per-Game Architecture • Verified Support Tiers • Oasis Priorities
   ===================================================================== */
'use strict';

window.AEGIS_DATA = (() => {
  const ASSETS = {
    building: 'assets/building-stage.jpg',
    wheel: 'assets/wheel-disc.jpg',
    shielder: 'assets/unit-shielder.jpg',
    ranger: 'assets/unit-ranger.jpg',
    rider: 'assets/unit-rider.jpg',
    // Silent video loop paths (ready to activate once .mp4/.webm files are placed in assets/loops/)
    loopsAvailable: false,
    loops: {
      building: { mp4: 'assets/loops/building-live.mp4', webm: 'assets/loops/building-live.webm' },
      rally_sync: { mp4: 'assets/loops/building-live.mp4', webm: 'assets/loops/building-live.webm' },
      joiner_heroes: { mp4: 'assets/loops/joiners-live.mp4', webm: 'assets/loops/joiners-live.webm' },
      troop_calc: { mp4: 'assets/loops/troops-live.mp4', webm: 'assets/loops/troops-live.webm' },
      hero_wheel: { mp4: 'assets/loops/wheel-live.mp4', webm: 'assets/loops/wheel-live.webm' },
      event_card: { mp4: 'assets/loops/cards-live.mp4', webm: 'assets/loops/cards-live.webm' }
    }
  };

  // Official verified Seasonal Event troop points (T1-T10)
  const VERIFIED_SEASONAL_POINTS = {
    T1: 5, T2: 7, T3: 10, T4: 16, T5: 23,
    T6: 36, T7: 50, T8: 68, T9: 90, T10: 118
  };

  const TROOP_EVENT_PRESETS = [
    { id: 'seasonal', title: 'الفعاليات الموسمية', badge: 'موثّق ✓', verified: true },
    { id: 'kots', title: 'ملك البحار', badge: 'King of the Seas', verified: false },
    { id: 'vs', title: 'مبارزة التحالف (VS)', badge: 'Alliance Duel', verified: false },
    { id: 'custom', title: 'فعالية مخصصة', badge: 'Custom', verified: false }
  ];

  // Star progression: 1,065 shards after unlock (+10 to unlock = 1,075 total for 5★ / Star 30)
  const STAR_STEPS = [
    { star: 0, label: '0★ (مغلق — قبل الفتح)', cumShards: 0, afterUnlock: 0 },
    { star: 1, label: '1★ (فتح + نجمة 1)', cumShards: 20, afterUnlock: 10 },
    { star: 2, label: '2★ (12 نجمة)', cumShards: 60, afterUnlock: 50 },
    { star: 3, label: '3★ (18 نجمة)', cumShards: 175, afterUnlock: 165 },
    { star: 4, label: '4★ (24 نجمة)', cumShards: 475, afterUnlock: 465 },
    { star: 5, label: '5★ ماكس (نجمة 30)', cumShards: 1075, afterUnlock: 1065 }
  ];

  // Support / Joiner Heroes Tier List (First Slot in Rally Support)
  const JOINER_HERO_TIERS = {
    ruleTitle: 'قاعدة اختيار مهارات الدعم في الحشد',
    ruleText: 'تُحسب مهارات أعلى 4 قادة دعم حسب مستوى المهارة أولاً (وعند التعادل تكون الأولوية للأسبق انضماماً للحشد).',
    warningText: 'تحذير حاسم: لا تضع كولين أو كايتو أو ديلان في أول خانة دعم — مهاراتهم لا تُحسب كدعم في الحشود!',
    tiers: [
      {
        id: 'S',
        label: 'S-Tier',
        badge: 'ضرر / هجوم +25%',
        color: '#F59E0B',
        summary: 'الأولوية القصوى للخانة الأولى في الدعم الهجومي (ضرر/هجوم +25%).',
        heroes: [
          { name: 'نوح', en: 'Noah', gen: 'G1', effect: '+25% ضرر/هجوم' },
          { name: 'أدريان', en: 'Adrian', gen: 'G4', effect: '+25% ضرر/هجوم' },
          { name: 'إديث', en: 'Edith', gen: 'G2', effect: '+25% ضرر/هجوم' },
          { name: 'آوي', en: 'Aoi', gen: 'G3', effect: '+25% ضرر/هجوم' },
          { name: 'نايون', en: 'Nayeon', gen: 'G4', effect: '+25% ضرر/هجوم' }
        ]
      },
      {
        id: 'A',
        label: 'A-Tier',
        badge: '+15% هجوم • +10% دفاع',
        color: '#38BDF8',
        summary: 'خيار دعم متوازن وممتاز عند عدم توفر أبطال S-Tier.',
        heroes: [
          { name: 'زوي', en: 'Zoe', gen: 'G2', effect: '+15% هجوم، +10% دفاع' }
        ]
      },
      {
        id: 'B',
        label: 'B-Tier',
        badge: 'دفاع وبقاء فقط',
        color: '#22C55E',
        summary: 'ممتاز للدفاع والحاميات والبقاء فقط بدون زيادة في الضرر الهجومي.',
        heroes: [
          { name: 'إرنست', en: 'Ernest', gen: 'G1', effect: '+25% HP (صحة)' },
          { name: 'كارينا', en: 'Karina', gen: 'G1', effect: '+10% دفاع، +15% HP' }
        ]
      },
      {
        id: 'C',
        label: 'C-Tier',
        badge: 'لا تُحسب كدعم ⛔',
        color: '#F43F5E',
        summary: 'لا تُحسب مهاراتهم في خانة الدعم الأولى — تجنّب إرسالهم كقائد أول في الدعم.',
        heroes: [
          { name: 'ديلان', en: 'Dylan', gen: 'G1', effect: 'لا يُحسب كدعم' },
          { name: 'جيسكا', en: 'Jessica', gen: 'G1', effect: 'لا تُحسب كدعم' },
          { name: 'وارن', en: 'Warren', gen: 'G2', effect: 'لا يُحسب كدعم' },
          { name: 'كولين', en: 'Colin', gen: 'G2', effect: 'لا يُحسب كدعم' },
          { name: 'مارسيلو', en: 'Marcello', gen: 'G3', effect: 'لا يُحسب كدعم' },
          { name: 'ديزي', en: 'Daisy', gen: 'G3', effect: 'لا تُحسب كدعم' },
          { name: 'كايتو', en: 'Kaito', gen: 'G3', effect: 'لا يُحسب كدعم' },
          { name: 'كلوي', en: 'Chloe', gen: 'G4', effect: 'لا تُحسب كدعم' },
          { name: 'نيكي', en: 'Niki', gen: 'G4', effect: 'لا تُحسب كدعم' }
        ]
      }
    ]
  };

  // Generation Priorities & Oasis Shop Guide
  const GEN_PRIORITIES = {
    title: 'أولويات الأجيال ومتجر الواحة',
    oasisNote: 'تتوافر شظايا أبطال G2 في متجر الواحة حول اليوم 48 من عمر المقاطعة — خطّط لعملاتك مبكراً.',
    dailyDealWarning: 'تنبيه قبل الشراء: راجع أولوياتك قبل شراء عروض كارينا وديزي اليومية، لأن انتقال الجيل يرفع قيمة أبطال G2/G3 سريعاً.',
    gens: [
      {
        gen: 'G1',
        ageRange: 'أقل من 45 يوماً',
        priority: 'نوح ← ديلان',
        note: 'نوح أساسي في S-Tier للدعم طوال اللعبة، وديلان قوي لبداية المقاطعة ومسير الفرسان.'
      },
      {
        gen: 'G2',
        ageRange: 'من 45 إلى 134 يوماً',
        priority: 'كولين ← زوي',
        note: 'توافر شظايا G2 في متجر الواحة حول اليوم 48؛ زوي تضيف قيمة عالية كـ A-Tier دعم (+15% هجوم، +10% دفاع).'
      },
      {
        gen: 'G3',
        ageRange: 'من 135 إلى 224 يوماً',
        priority: 'كايتو ← مارسيلو',
        note: 'استثمر في كايتو ومارسيلو كقادة حشد أساسيين، وانتبه قبل إنفاق الميزانية على عروض كارينا وديزي اليومية.'
      },
      {
        gen: 'G4',
        ageRange: '225 يوماً فأكثر',
        priority: 'أدريان ← كلوي / نيكي',
        note: 'أدريان ونايون يعزّزان خانة S-Tier للدعم (+25%) مع تفوّق عصر اللومن L1–L5.'
      }
    ]
  };

  // Default Editable Upgrade Reference Sheet (Lumen L1-L5 & VIP)
  const DEFAULT_UPGRADE_REF = [
    { level: 'L1 (لومن 1)', lumenCost: '320 نواة لومن', speedReq: '18 يوم', note: 'بداية ترقية ثكنات T10' },
    { level: 'L2 (لومن 2)', lumenCost: '540 نواة لومن', speedReq: '26 يوم', note: 'فتح تعزيز الهجوم البحري' },
    { level: 'L3 (لومن 3)', lumenCost: '820 نواة لومن', speedReq: '38 يوم', note: 'نقطة التحوّل لحشود المبنى' },
    { level: 'L4 (لومن 4)', lumenCost: '1,180 نواة لومن', speedReq: '52 يوم', note: 'مضاعفة صمود المدرّعين' },
    { level: 'L5 (لومن 5)', lumenCost: '1,650 نواة لومن', speedReq: '70 يوم', note: 'أقصى فئة في عصر اللومن' },
    { level: 'VIP 9 / 10', lumenCost: 'شظية ذهبية يومياً', speedReq: 'أولوية قصوى', note: 'لا تتوقف قبل VIP 10 للثبات' },
    { level: 'VIP 11 / 12', lumenCost: 'شظيتان إلى 3 يومياً', speedReq: 'متوسط–متقدم', note: 'تخفيض زمن التدريب والبناء' }
  ];

  // Estimate district age in days from District Number (when user enters only District #)
  function estimateDaysFromDistrict(districtNum) {
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    if (!Number.isFinite(n) || n <= 0) return 90;
    // Newer districts have higher numbers; older districts have lower numbers
    if (n >= 550) return 25;
    if (n >= 360) return 85;
    if (n >= 200) return 170;
    return 260;
  }

  // Exact Generation Inference Rule by District Age:
  // G1 < 45 days | G2 >= 45 days | G3 >= 135 days | G4 >= 225 days
  function inferGenFromAge(days) {
    const d = Number(days);
    if (!Number.isFinite(d) || d < 45) return 'G1';
    if (d < 135) return 'G2';
    if (d < 225) return 'G3';
    return 'G4';
  }

  function inferGenFromDistrict(districtNum, customDays = null) {
    const days = (customDays !== null && customDays !== '' && Number.isFinite(Number(customDays)))
      ? Math.max(1, Number(customDays))
      : estimateDaysFromDistrict(districtNum);
    return inferGenFromAge(days);
  }

  // Daily District Directives by Hero Generation
  const DAILY_DIRECTIVES = {
    G1: {
      save: 'احفظ تسريعات التدريب والجوهر ليوم التدريب والعتاد',
      doToday: 'ارفع نوح كأول بطل دعم S-Tier (+25%) وأغلق عتبة العجلة المضمونة',
      train: 'ركّز على رفع الثكنات وتدريب أعلى فئة متاحة'
    },
    G2: {
      save: 'احفظ عملات متجر الواحة لشظايا G2 (تتوافر حول اليوم 48)',
      doToday: 'نسّق حشود المبنى بأبطال دعم S/A-Tier وتجنّب وضع كولين في أول خانة دعم',
      train: 'ابدأ دفعة التدريب يوم 4 وأنهِها بالتسريعات يوم 5 أو 6'
    },
    G3: {
      save: 'احفظ الجواهر لعتبة 120 لفة (كايتو ← مارسيلو) وراجع عروض كارينا وديزي قبل الشراء',
      doToday: 'ارفع عتاد بطل الصف الأول وفعّل آوي/نوح في خانة الدعم الأولى',
      train: 'استثمر تسريعاتك في الترقية إلى T10 وبداية اللومن'
    },
    G4: {
      save: 'احفظ التسريعات العامة واللومن لمبارزة التحالف (VS)',
      doToday: 'فعّل أدريان / نايون في دعم S-Tier وركّز التطوير على كلوي / نيكي',
      train: 'رقّ دفعات T10 إلى L1–L5 يوم 5 أو 6 مع بوف التدريب'
    }
  };

  // World-per-Game Config (Numbers, Terminology, World Style & Transition Type)
  const GAMES_CONFIG = {
    beacon: {
      id: 'beacon',
      status: 'live',
      name: 'منارة النجاة',
      enName: 'Last Beacon: Survival',
      tag: 'LAST_BEACON_LIVING_OCEAN',
      worldStyle: 'living-ocean',
      transitionType: 'water-bubbles',
      worldBadge: 'عالم المحيط الحي — حصري',
      rgb: [56, 189, 248],
      amberRgb: [245, 158, 11],
      baseVotes: 312,
      terminology: {
        base: 'القلعة',
        basePoss: 'قلعتك',
        server: 'المقاطعة',
        alliance: 'التحالف',
        currency: 'الجواهر',
        shard: 'شظية ذهبية',
        rally: 'حشد المبنى'
      },
      troopClasses: [
        { id: 'shielder', label: 'مدرّعون / مشاة', en: 'Shielder', img: ASSETS.shielder },
        { id: 'ranger', label: 'رماة', en: 'Ranger', img: ASSETS.ranger },
        { id: 'rider', label: 'فرسان', en: 'Rider', img: ASSETS.rider }
      ],
      tiers: [
        { id: 'T1', label: 'T1', group: 'classic' },
        { id: 'T2', label: 'T2', group: 'classic' },
        { id: 'T3', label: 'T3', group: 'classic' },
        { id: 'T4', label: 'T4', group: 'classic' },
        { id: 'T5', label: 'T5', group: 'classic' },
        { id: 'T6', label: 'T6', group: 'classic' },
        { id: 'T7', label: 'T7', group: 'classic' },
        { id: 'T8', label: 'T8', group: 'classic' },
        { id: 'T9', label: 'T9', group: 'classic' },
        { id: 'T10', label: 'T10', group: 'classic' },
        { id: 'T10-L1', label: 'T10-L1', group: 'lumen' },
        { id: 'T10-L2', label: 'T10-L2', group: 'lumen' },
        { id: 'T10-L3', label: 'T10-L3', group: 'lumen' },
        { id: 'T10-L4', label: 'T10-L4', group: 'lumen' },
        { id: 'T10-L5', label: 'T10-L5', group: 'lumen' },
        { id: 'CUSTOM', label: 'مخصص', group: 'custom' }
      ],
      heroes: [
        { name: 'نوح', en: 'Noah', gen: 'G1', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', joinerTier: 'S', joinerBonus: '+25% ضرر/هجوم', note: 'أولوية G1 الأولى وأقوى دعم S-Tier (+25%) في الخانة الأولى.' },
        { name: 'ديلان', en: 'Dylan', gen: 'G1', role: 'فرسان (Rider)', roleId: 'rider', joinerTier: 'C', joinerBonus: 'لا يُحسب كدعم', note: 'قائد مسير سريع في G1؛ تحذير: لا تضعه في أول خانة دعم.' },
        { name: 'إرنست', en: 'Ernest', gen: 'G1', role: 'دفاع وحامية', roleId: 'shielder', joinerTier: 'B', joinerBonus: '+25% HP', note: 'بطل بقاء ودفاع (+25% HP) بدون زيادة ضرر هجومي.' },
        { name: 'كارينا', en: 'Karina', gen: 'G1', role: 'رماة (Ranger)', roleId: 'ranger', joinerTier: 'B', joinerBonus: '+10% دفاع، +15% HP', note: 'دعم دفاعي/بقاء فقط؛ راجع أولوياتك قبل شراء عروضها اليومية.' },
        { name: 'جيسكا', en: 'Jessica', gen: 'G1', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', joinerTier: 'C', joinerBonus: 'لا تُحسب كدعم', note: 'خط دفاع للقلعة؛ لا تُحسب مهارتها في خانة الدعم الأولى.' },
        { name: 'إديث', en: 'Edith', gen: 'G2', role: 'دعم هجومي', roleId: 'ranger', joinerTier: 'S', joinerBonus: '+25% ضرر/هجوم', note: 'خيار S-Tier ممتاز في الخانة الأولى للدعم الهجومي (+25%).' },
        { name: 'زوي', en: 'Zoe', gen: 'G2', role: 'رماة (Ranger)', roleId: 'ranger', joinerTier: 'A', joinerBonus: '+15% هجوم، +10% دفاع', note: 'أولوية G2 (مع كولين) ودعم A-Tier متوازن (+15% هجوم، +10% دفاع).' },
        { name: 'كولين', en: 'Colin', gen: 'G2', role: 'فرسان (Rider)', roleId: 'rider', joinerTier: 'C', joinerBonus: 'لا يُحسب كدعم', note: 'أولوية G2 كقائد حشد؛ تحذير: لا تضعه في أول خانة دعم!' },
        { name: 'وارن', en: 'Warren', gen: 'G2', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', joinerTier: 'C', joinerBonus: 'لا يُحسب كدعم', note: 'قائد صمود في G2؛ لا يُحسب كدعم في الخانة الأولى.' },
        { name: 'آوي', en: 'Aoi', gen: 'G3', role: 'دعم هجومي', roleId: 'ranger', joinerTier: 'S', joinerBonus: '+25% ضرر/هجوم', note: 'بطل S-Tier للخانة الأولى للدعم (+25% ضرر/هجوم).' },
        { name: 'كايتو', en: 'Kaito', gen: 'G3', role: 'رماة (Ranger)', roleId: 'ranger', joinerTier: 'C', joinerBonus: 'لا يُحسب كدعم', note: 'أولوية G3 الأولى كقائد حشد؛ تحذير: لا تضعه في أول خانة دعم!' },
        { name: 'مارسيلو', en: 'Marcello', gen: 'G3', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', joinerTier: 'C', joinerBonus: 'لا يُحسب كدعم', note: 'أولوية G3 الثانية للدفاع؛ لا يُحسب كدعم في الخانة الأولى.' },
        { name: 'ديزي', en: 'Daisy', gen: 'G3', role: 'فرسان (Rider)', roleId: 'rider', joinerTier: 'C', joinerBonus: 'لا تُحسب كدعم', note: 'انتبه قبل شراء عروضها اليومية؛ لا تُحسب كدعم في الحشود.' },
        { name: 'أدريان', en: 'Adrian', gen: 'G4', role: 'فرسان (Rider)', roleId: 'rider', joinerTier: 'S', joinerBonus: '+25% ضرر/هجوم', note: 'قائد G4 وبطل S-Tier للخانة الأولى للدعم (+25% ضرر/هجوم).' },
        { name: 'نايون', en: 'Nayeon', gen: 'G4', role: 'دعم هجومي', roleId: 'ranger', joinerTier: 'S', joinerBonus: '+25% ضرر/هجوم', note: 'بطل S-Tier للخانة الأولى للدعم (+25% ضرر/هجوم).' },
        { name: 'كلوي', en: 'Chloe', gen: 'G4', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', joinerTier: 'C', joinerBonus: 'لا تُحسب كدعم', note: 'قمة صمود عصر اللومن؛ لا تُحسب كدعم في الخانة الأولى.' },
        { name: 'نيكي', en: 'Niki', gen: 'G4', role: 'رماة (Ranger)', roleId: 'ranger', joinerTier: 'C', joinerBonus: 'لا تُحسب كدعم', note: 'قوة نارية عالية في G4؛ لا تُحسب كدعم في الخانة الأولى.' }
      ],
      defaultEvents: [
        { day: 'اليوم 1', badge: 'جمع موارد ⛏️', badgeColor: '#38BDF8', direct: 'جمع الموارد والرادار ⛏️ | احفظ تسريعات التدريب ⛔', title: 'مبارزة التحالف — المرحلة 1: جمع الموارد', tip: 'أرسل مسيرات الجمع مبكراً مع مهام الرادار؛ لا تصرف تسريعات البناء أو التدريب' },
        { day: 'اليوم 2', badge: 'بناء وأبحاث 🏗️', badgeColor: '#818CF8', direct: 'تطوير البناء والأبحاث 🏗️ | احفظ تسريعات التدريب ⛔', title: 'مبارزة التحالف — المرحلة 2: البناء والعتاد', tip: 'اصرف تسريعات البناء والأبحاث وتطوير القاعدة، وأبقِ تسريعات التدريب ليوم 5 و6' },
        { day: 'اليوم 3', badge: 'أبطال وتجنيد 🎡', badgeColor: '#22C55E', direct: 'عجلة الأبطال والشظايا 🎡 | اصرف الجواهر اليوم ✅', title: 'مبارزة التحالف — المرحلة 3: الأبطال والتجنيد', tip: 'أغلق عتبة عجلة الأبطال (70/120) واصرف شظايا الأبطال وتذاكر التجنيد اليوم' },
        { day: 'اليوم 4', badge: 'تجهيز التدريب ⏳', badgeColor: '#F59E0B', direct: 'ابدأ دفعات التدريب بدون تسريع ⏳ | أنهِها يوم 5 أو 6', title: 'مبارزة التحالف — المرحلة 4: تجهيز المعسكرات', tip: 'تكتيك ذهبي: ابدأ دفعات تدريب/ترقية طويلة يوم 4 ولا تنهِها إلا بعد دخول يوم 5 أو 6' },
        { day: 'اليوم 5', badge: 'تفجير التدريب 🔥', badgeColor: '#FB923C', direct: 'درّب ورقّ الجنود 🔥 | أنهِ دفعات يوم 4 بالتسريعات', title: 'مبارزة التحالف — المرحلة 5: تدريب الجنود', tip: 'أنهِ دفعات يوم 4 الجاهزة واصرف تسريعات التدريب والترقية مع بوف التدريب لأعلى نقاط' },
        { day: 'اليوم 6', badge: 'القتال والدرع 🛡️', badgeColor: '#F43F5E', direct: 'حرب المقاطعة والدرع 🛡️ | نسّق حشود المبنى', title: 'مبارزة التحالف — المرحلة 6: القتال الحاسم', tip: 'فعّل درع 24 ساعة قبل النوم، نسّق حشود المبنى بأبطال S-Tier، واستكمل التدريب' },
        { day: 'اليوم 7', badge: 'راحة وتجهيز 🔄', badgeColor: '#94A3B8', direct: 'احفظ الموارد والتسريعات 🔄 | تجهيز لمبارزة الأسبوع', title: 'تجهيز المخزون لمبارزة التحالف القادمة', tip: 'أرسل مسيرات جمع لتعود بعد التصفير مباشرة وجهّز مهام الرادار ليوم 1' }
      ],
      // 5 Floating Stations over the Living Ocean Scene
      stations: [
        {
          id: 'rally_sync',
          num: '01',
          en: 'RALLY_STAGE',
          shortTitle: 'مسرح الحشود',
          title: 'مسرح «المبنى» وتزامن الحشود',
          subtitle: 'زوم تكتيكي على المبنى والأبراج مع درج سفلي فوري ومحاكاة الإطلاق',
          status: 'live',
          thumb: ASSETS.building,
          loop: ASSETS.loops.rally_sync,
          focusSpot: { x: 50, y: 46 }
        },
        {
          id: 'joiner_heroes',
          num: '02',
          en: 'JOINER_TIERS',
          shortTitle: 'أبطال الدعم',
          title: 'أبطال الدعم (S/A/B/C) ومتجر الواحة',
          subtitle: 'تصنيف الخانة الأولى للدعم، قاعدة أعلى 4 مهارات، وأولويات الأجيال G1–G4',
          status: 'live',
          thumb: ASSETS.rider,
          loop: ASSETS.loops.joiner_heroes,
          focusSpot: { x: 38, y: 44 }
        },
        {
          id: 'troop_calc',
          num: '03',
          en: 'TROOP_TRAINING',
          shortTitle: 'التدريب والترقية',
          title: 'حاسبة التدريب والترقية واللومن',
          subtitle: 'فئات T1–T10 وعصر اللومن L1–L5، قوالب الفعاليات، وفارق نقاط الترقية',
          status: 'live',
          thumb: ASSETS.shielder,
          loop: ASSETS.loops.troop_calc,
          focusSpot: { x: 62, y: 44 }
        },
        {
          id: 'hero_wheel',
          num: '04',
          en: 'HERO_WHEEL',
          shortTitle: 'عجلة الأبطال',
          title: 'عجلة الأبطال وحاسبة الشظايا',
          subtitle: 'دوران فيزيائي بـ GSAP، صناديق 10/35/70/120، ومعادلة 1,065 (+10 = 1,075)',
          status: 'live',
          thumb: ASSETS.wheel,
          loop: ASSETS.loops.hero_wheel,
          focusSpot: { x: 50, y: 50 }
        },
        {
          id: 'event_card',
          num: '05',
          en: 'ALLIANCE_CARDS',
          shortTitle: 'بطاقات التحالف',
          title: 'استوديو بطاقات التحالف (4 قوالب PNG)',
          subtitle: 'جدول الفعاليات، أبطال الدعم S/A/B/C، أولويات الواحة، وورقة اللومن/VIP',
          status: 'live',
          thumb: ASSETS.ranger,
          loop: ASSETS.loops.event_card,
          focusSpot: { x: 50, y: 48 }
        }
      ]
    },
    whiteout: {
      id: 'whiteout',
      status: 'coming_soon',
      name: 'النجاة في الصقيع',
      enName: 'Whiteout Survival',
      tag: 'WHITEOUT_FROST_WORLD',
      worldStyle: 'frost-tundra',
      transitionType: 'frost-shatter',
      worldBadge: 'قريباً — ستايل خاص قيد الإعداد',
      rgb: [56, 189, 248],
      amberRgb: [186, 230, 253],
      baseVotes: 148,
      terminology: { base: 'الفرن (Furnace)', server: 'الولاية (State)', currency: 'الجواهر' },
      plannedTools: ['عالم عاصفة الصقيع الحصري', 'مسرح تزامن حشود SvS وفخ الدب', 'حاسبة بلورات النار FC1–FC8', 'بطاقات التحالف وأجيال الأبطال']
    },
    lastwar: {
      id: 'lastwar',
      status: 'coming_soon',
      name: 'Last War',
      enName: 'Last War: Survival',
      tag: 'LAST_WAR_TACTICAL_WORLD',
      worldStyle: 'tactical-grid',
      transitionType: 'radar-sweep',
      worldBadge: 'قريباً — ستايل خاص قيد الإعداد',
      rgb: [34, 197, 94],
      amberRgb: [134, 239, 172],
      baseVotes: 112,
      terminology: { base: 'القاعدة (HQ)', server: 'السيرفر', currency: 'الماس' },
      plannedTools: ['عالم الرادار العسكري الحصري', 'مسرح تزامن حشود VS Duel', 'حاسبة التطوير وتدريب T1–T10', 'بطاقات أيام VS الأسبوعية']
    },
    rok: {
      id: 'rok',
      status: 'coming_soon',
      name: 'Rise of Kingdoms',
      enName: 'Rise of Kingdoms',
      tag: 'ROK_IMPERIAL_WORLD',
      worldStyle: 'imperial-parchment',
      transitionType: 'gold-veil',
      worldBadge: 'قريباً — ستايل خاص قيد الإعداد',
      rgb: [245, 158, 11],
      amberRgb: [253, 230, 138],
      baseVotes: 96,
      terminology: { base: 'قاعة المدينة', server: 'المملكة', currency: 'الجواهر' },
      plannedTools: ['عالم الخرائط الإمبراطورية الحصري', 'مسرح تزامن حشود KvK', 'حاسبة تدريب T4/T5 ونقاط MGE', 'مخطط عجلة القادة الأسطوريين']
    }
  };

  return {
    ASSETS,
    VERIFIED_SEASONAL_POINTS,
    TROOP_EVENT_PRESETS,
    STAR_STEPS,
    JOINER_HERO_TIERS,
    GEN_PRIORITIES,
    DEFAULT_UPGRADE_REF,
    DAILY_DIRECTIVES,
    GAMES_CONFIG,
    estimateDaysFromDistrict,
    inferGenFromAge,
    inferGenFromDistrict
  };
})();
