/* =====================================================================
   AEGIS COMMAND OS V8 — DATA & GAME CARTRIDGES (js/data.js)
   ===================================================================== */
'use strict';

window.AEGIS_DATA = (() => {
  const ASSETS = {
    building: 'assets/building-stage.jpg',
    wheel: 'assets/wheel-disc.jpg',
    shielder: 'assets/unit-shielder.jpg',
    ranger: 'assets/unit-ranger.jpg',
    rider: 'assets/unit-rider.jpg'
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

  // Star progression (0★ -> 5★ = 1,065 shards)
  const STAR_STEPS = [
    { star: 0, label: '0★ (غير مفتوح)', cumShards: 0 },
    { star: 1, label: '1★', cumShards: 10 },
    { star: 2, label: '2★', cumShards: 50 },
    { star: 3, label: '3★', cumShards: 165 },
    { star: 4, label: '4★', cumShards: 465 },
    { star: 5, label: '5★ (ماكس)', cumShards: 1065 }
  ];

  // Infer Hero Generation (G1-G4) from District/Server number (with manual override supported)
  function inferGenFromDistrict(districtNum) {
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    if (!Number.isFinite(n) || n <= 0) return 'G2';
    if (n <= 180) return 'G4';
    if (n <= 340) return 'G3';
    if (n <= 520) return 'G2';
    return 'G1';
  }

  // Daily District Directives by Hero Generation
  const DAILY_DIRECTIVES = {
    G1: {
      save: 'احفظ تسريعات التدريب والجوهر ليوم التدريب والعتاد',
      doToday: 'أغلق عتبة عجلة كارينا / جيسكا (35 أو 70 لفة)',
      train: 'ركّز على رفع الثكنات وتدريب أعلى فئة متاحة'
    },
    G2: {
      save: 'احفظ الشظايا الذهبية لوارن وزوي وتجنّب التشتيت',
      doToday: 'نسّق حشود المبنى وفعّل درع 24 ساعة قبل النوم',
      train: 'ابدأ دفعة التدريب يوم 4 وأنهِها بالتسريعات يوم 5 أو 6'
    },
    G3: {
      save: 'احفظ الجواهر لعتبة 120 لفة (مارسيلو / كايتو)',
      doToday: 'ارفع عتاد بطل الصف الأول وراقب متجر الواحة',
      train: 'استثمر تسريعاتك في الترقية إلى T10 وبداية اللومن'
    },
    G4: {
      save: 'احفظ التسريعات العامة واللومن لمبارزة التحالف (VS)',
      doToday: 'ركّز التطوير على كلوي / نيكي وعتاد الحشد الأساسي',
      train: 'رقّ دفعات T10 إلى L1–L5 يوم 5 أو 6 مع بوف التدريب'
    }
  };

  const GAMES_CONFIG = {
    beacon: {
      id: 'beacon',
      status: 'live',
      name: 'منارة النجاة',
      enName: 'Last Beacon: Survival',
      tag: 'LAST_BEACON_SURVIVAL',
      rgb: [255, 107, 26],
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
        { name: 'نوح', en: 'Noah', gen: 'G1', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', source: 'التجنيد / الفعاليات', tier: 'S+', note: '#1 في G1 • قائد + دعم S مضمون (+25% ضرر للجميع)؛ ممتاز للخانة الأولى طوال اللعبة.' },
        { name: 'ديلان', en: 'Dylan', gen: 'G1', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', source: 'قاعة الأساطير / التجنيد', tier: 'A', note: '#2 في G1 • تشكيلة فقط (40% لتقليل الضرر 50%) — تحذير: لا يُوضع في أول خانة دعم (C-Tier).' },
        { name: 'جيسكا', en: 'Jessica', gen: 'G1', role: 'فرسان (Rider)', roleId: 'rider', source: 'عجلة الأبطال', tier: 'A', note: '#3 في G1 • تشكيلة فرسان ومواجهات فردية — تحذير: لا تُحسب كدعم في الحشود (C-Tier).' },
        { name: 'كارينا', en: 'Karina', gen: 'G1', role: 'رماة (Ranger)', roleId: 'ranger', source: 'عجلة الأبطال', tier: 'B', note: 'دعم دفاعي B (+10% دفاع / +15% صحة) + سرعة بناء عند ★6؛ تجنّب العروض اليومية.' },
        { name: 'كولين', en: 'Colin', gen: 'G2', role: 'رماة (Ranger)', roleId: 'ranger', source: 'متجر الواحة (~يوم 48)', tier: 'S+', note: '#1 في G2 • قائد حشد خارق (+50% ضرر مضاعف باحتمال 40%) — تحذير حاسم: ليس للدعم!' },
        { name: 'زوي', en: 'Zoe', gen: 'G2', role: 'فرسان (Rider)', roleId: 'rider', source: 'متجر الواحة (~يوم 48)', tier: 'S', note: '#2 في G2 • قائدة فرسان + دعم A مضمون (+15% هجوم / +10% دفاع ثابت بدون عشوائية).' },
        { name: 'وارن', en: 'Warren', gen: 'G2', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', source: 'عجلة الأبطال', tier: 'A', note: '#3 في G2 • صف أمامي للمدرّعين (20% ضرر مستمر) — ليس للخانة الأولى للدعم (C-Tier).' },
        { name: 'كايتو', en: 'Kaito', gen: 'G3', role: 'فرسان (Rider)', roleId: 'rider', source: 'عجلة الأبطال', tier: 'S+', note: '#1 في G3 • أقوى قائد حشد هجومي (50% ← +50% ضرر) — تحذير حاسم: ليس للدعم!' },
        { name: 'مارسيلو', en: 'Marcello', gen: 'G3', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', source: 'عجلة الأبطال', tier: 'S', note: '#2 في G3 • صف أمامي وحامية (يخفض هجوم العدو -20%) — ليس للدعم في الحشود (C-Tier).' },
        { name: 'ديزي', en: 'Daisy', gen: 'G3', role: 'رماة (Ranger)', roleId: 'ranger', source: 'قاعة الأساطير', tier: 'B', note: '#3 في G3 • نسبة تفعيل 20% فقط — ليست للدعم، وتجنّب شراء عروضها اليومية.' },
        { name: 'أدريان', en: 'Adrian', gen: 'G4', role: 'فرسان (Rider)', roleId: 'rider', source: 'عجلة الأبطال', tier: 'S+', note: 'قائد فرسان G4 + دعم S مضمون (+25% ضرر/هجوم)؛ من نخبة الخانة الأولى للدعم.' },
        { name: 'كلوي', en: 'Chloe', gen: 'G4', role: 'مدرّعون / مشاة (Shielder)', roleId: 'shielder', source: 'عجلة الأبطال', tier: 'S+', note: 'قائدة صمود G4 لعصر اللومن L1–L5 — ليست للخانة الأولى للدعم (C-Tier).' },
        { name: 'نيكي', en: 'Niki', gen: 'G4', role: 'رماة (Ranger)', roleId: 'ranger', source: 'عجلة الأبطال', tier: 'S+', note: 'قوة نارية فائقة للرماة في حروب المقاطعات المتقدمة وعصر اللومن.' }
      ],
      defaultEvents: [
        { day: 'اليوم 1', icon: 'chest', badge: 'جمع موارد ⛏️', badgeColor: '#38BDF8', direct: 'جمع الموارد والرادار ⛏️ | احفظ تسريعات التدريب ⛔', title: 'مبارزة التحالف — المرحلة 1: جمع الموارد', time: 'الإثنين', tip: 'أرسل مسيرات الجمع مبكراً مع مهام الرادار؛ لا تصرف تسريعات البناء أو التدريب' },
        { day: 'اليوم 2', icon: 'gem', badge: 'بناء وأبحاث 🏗️', badgeColor: '#A855F7', direct: 'تطوير البناء والأبحاث 🏗️ | احفظ تسريعات التدريب ⛔', title: 'مبارزة التحالف — المرحلة 2: البناء والعتاد', time: 'الثلاثاء', tip: 'اصرف تسريعات البناء والأبحاث وتطوير القاعدة، وأبقِ تسريعات التدريب ليوم 5 و6' },
        { day: 'اليوم 3', icon: 'wheel', badge: 'أبطال وتجنيد 🎡', badgeColor: '#22C55E', direct: 'عجلة الأبطال والشظايا 🎡 | اصرف الجواهر اليوم ✅', title: 'مبارزة التحالف — المرحلة 3: الأبطال والتجنيد', time: 'الأربعاء', tip: 'أغلق عتبة عجلة الأبطال (70/120) واصرف شظايا الأبطال وتذاكر التجنيد اليوم' },
        { day: 'اليوم 4', icon: 'troop', badge: 'تجهيز التدريب ⏳', badgeColor: '#F59E0B', direct: 'ابدأ دفعات التدريب بدون تسريع ⏳ | أنهِها يوم 5 أو 6', title: 'مبارزة التحالف — المرحلة 4: تجهيز المعسكرات', time: 'الخميس', tip: 'تكتيك ذهبي: ابدأ دفعات تدريب/ترقية طويلة يوم 4 ولا تنهِها إلا بعد دخول يوم 5 أو 6' },
        { day: 'اليوم 5', icon: 'troop', badge: 'تفجير التدريب 🔥', badgeColor: '#FF6B1A', direct: 'درّب ورقّ الجنود 🔥 | أنهِ دفعات يوم 4 بالتسريعات', title: 'مبارزة التحالف — المرحلة 5: تدريب الجنود', time: 'الجمعة', tip: 'أنهِ دفعات يوم 4 الجاهزة واصرف تسريعات التدريب والترقية مع بوف التدريب لأعلى نقاط' },
        { day: 'اليوم 6', icon: 'shield', badge: 'القتال والدرع 🛡️', badgeColor: '#EF4444', direct: 'حرب المقاطعة والدرع 🛡️ | نسّق حشود المبنى', title: 'مبارزة التحالف — المرحلة 6: القتال الحاسم', time: 'السبت', tip: 'فعّل درع 24 ساعة قبل النوم، نسّق حشود المبنى، واستكمل أي تدريب متبقٍ للنقاط' },
        { day: 'اليوم 7', icon: 'sword', badge: 'راحة وتجهيز 🔄', badgeColor: '#64748B', direct: 'احفظ الموارد والتسريعات 🔄 | تجهيز لمبارزة الأسبوع', title: 'تجهيز المخزون لمبارزة التحالف القادمة', time: 'الأحد', tip: 'أرسل مسيرات جمع لتعود بعد التصفير مباشرة وجهّز مهام الرادار ليوم 1' }
      ],
      modules: [
        {
          id: 'rally_sync',
          num: '01 / 08',
          en: 'BUILDING_RALLY_STAGE',
          title: 'مسرح «المبنى» وتزامن الحشود',
          subtitle: 'مسرح بحري بتركيز سينمائي، اختيار الهدف، ومحاكاة الانطلاق والاصطدام بـ GSAP',
          status: 'live',
          thumb: ASSETS.building
        },
        {
          id: 'troop_calc',
          num: '02 / 08',
          en: 'TROOP_TRAINING_PRO',
          title: 'حاسبة تدريب وتطوير الجنود',
          subtitle: 'بطاقات الوحدات الحقيقية، T1–T10 وعصر اللومن L1–L5، الترقية وقوالب الفعاليات',
          status: 'live',
          thumb: ASSETS.shielder
        },
        {
          id: 'hero_wheel',
          num: '03 / 08',
          en: 'HERO_WHEEL_STUDIO',
          title: 'مجسم عجلة الأبطال (G1–G4)',
          subtitle: 'قرص عجلة حقيقي يدور بفيزياء GSAP، صناديق 10/35/70/120، ومعادلة 1065 شظية',
          status: 'live',
          thumb: ASSETS.wheel
        },
        {
          id: 'event_card',
          num: '04 / 08',
          en: 'EVENT_CARD_STUDIO',
          title: 'مولّد بطاقات الفعاليات (PNG)',
          subtitle: 'أوضح من جداول ديسكورد — 3 أنماط عرض ومراحل مبارزة التحالف الـ 6 بدقة عالية',
          status: 'live',
          thumb: ASSETS.ranger
        },
        {
          id: 'voice_guard',
          num: '05 / 08',
          en: 'ANTI_ZERO_VOICE_GUARD',
          title: 'صفارة الإنذار الهاتفية',
          subtitle: 'مكالمة طوارئ حقيقية تخترق وضع الصامت قبل انتهاء درع القلعة',
          status: 'soon',
          baseVotes: 184,
          etaNote: 'تتطلب ربط خادم اتصالات صوتية (VoIP) ومراقب دروع سحابي 24/7.'
        },
        {
          id: 'account_clinic',
          num: '06 / 08',
          en: 'SMART_TECH_CLINIC',
          title: 'عيادة الحساب التقنية الذكية',
          subtitle: 'تحليل تقني ذكي لكشف نزيف القوة وأولويات ترقية العتاد والأبطال',
          status: 'soon',
          baseVotes: 162,
          etaNote: 'تتطلب محرك فحص تقني ذكي سحابي لقراءة لقطات الشاشة وتقارير المعارك بدقة.'
        },
        {
          id: 'code_sniper',
          num: '07 / 08',
          en: 'AUTO_CODE_SNIPER',
          title: 'قنّاص الأكواد التلقائي',
          subtitle: 'رصد وتفعيل أكواد الهدايا تلقائياً لجميع أعضاء التحالف بالمعرّف',
          status: 'soon',
          baseVotes: 209,
          etaNote: 'تتطلب خادم خلفي يعمل 24/7 لمتابعة قنوات الأكواد الرسمية وإرسالها للـ UID.'
        },
        {
          id: 'prestige_studio',
          num: '08 / 08',
          en: 'AUTO_PRESTIGE_STUDIO',
          title: 'استوديو الهيبة الآلي',
          subtitle: 'توليد فيديوهات انتصار 30 ثانية وشعارات فخر للتحالف تلقائياً',
          status: 'soon',
          baseVotes: 127,
          etaNote: 'تتطلب خادم رندر فيديو سحابي لإنتاج مقاطع 1080p آلياً.'
        }
      ]
    },
    whiteout: {
      id: 'whiteout', status: 'coming_soon', name: 'النجاة في الصقيع', enName: 'Whiteout Survival', tag: 'WHITEOUT_SURVIVAL',
      rgb: [56, 189, 248], baseVotes: 148,
      terminology: { base: 'الفرن (Furnace)', server: 'الولاية (State)', currency: 'الجواهر' },
      troopClasses: ['مشاة', 'رماة', 'رماحة'],
      plannedTools: ['مسرح تزامن حشود SvS وفخ الدب', 'حاسبة بلورات النار FC1–FC8', 'مولّد بطاقة فعاليات الولاية', 'عجلة الحظ وأجيال الأبطال (Gen 1–8)']
    },
    lastwar: {
      id: 'lastwar', status: 'coming_soon', name: 'Last War', enName: 'Last War: Survival', tag: 'LAST_WAR_SURVIVAL',
      rgb: [34, 197, 94], baseVotes: 112,
      terminology: { base: 'القاعدة (HQ)', server: 'السيرفر', currency: 'الماس' },
      troopClasses: ['دبابات', 'طائرات', 'صواريخ'],
      plannedTools: ['مسرح تزامن حشود VS Duel', 'حاسبة التطوير وتدريب T1–T10', 'مولّد بطاقة أيام VS الأسبوعية', 'مخطط أبطال UR وتشكيلات الفرق']
    },
    rok: {
      id: 'rok', status: 'coming_soon', name: 'Rise of Kingdoms', enName: 'Rise of Kingdoms', tag: 'RISE_OF_KINGDOMS',
      rgb: [245, 158, 11], baseVotes: 96,
      terminology: { base: 'قاعة المدينة', server: 'المملكة', currency: 'الجواهر' },
      troopClasses: ['مشاة', 'فرسان', 'رماة', 'حصار'],
      plannedTools: ['مسرح تزامن حشود KvK', 'حاسبة تدريب T4/T5 ونقاط MGE', 'مولّد بطاقة فعاليات المملكة', 'مخطط عجلة القادة الأسطوريين']
    }
  };

  return {
    ASSETS,
    VERIFIED_SEASONAL_POINTS,
    TROOP_EVENT_PRESETS,
    STAR_STEPS,
    DAILY_DIRECTIVES,
    GAMES_CONFIG,
    inferGenFromDistrict
  };
})();
