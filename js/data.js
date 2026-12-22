/* =====================================================================
   AEGIS COMMAND OS V10 — REAL-TIME 3D VISTA ENGINE (js/data.js)
   25 Documented Heroes Encyclopedia • Verified Seasonal Table • Shards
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
    { id: 'kots', title: 'ملك البحار', badge: 'أدخل من لعبتك', verified: false },
    { id: 'vs', title: 'مبارزة التحالف (VS)', badge: 'أدخل من لعبتك', verified: false },
    { id: 'custom', title: 'فعالية مخصصة', badge: 'مخصص', verified: false }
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

  const FACTION_BONUS_NOTE = 'تذكير بونص الفصيل: وضع 3 أبطال أو أكثر من نفس الفصيل (مدرّع / رامي / فارس) يمنح تعزيز فصيل يصل حتى +35%!';

  // Complete Documented 25 Heroes Encyclopedia (G1–G4 Legendary + 8 Epic + 4 Rare)
  const HEROES_25 = [
    // --- G1 (4 Legendary) ---
    {
      id: 'noah', name: 'نوح', en: 'Noah', gen: 'G1', rarity: 'أسطوري',
      faction: 'shielder', factionLabel: 'مدرّع', rankInGen: '#1 في G1',
      joinerTier: 'S', categories: ['support_sa', 'rally_lead'],
      shortBadge: 'قائد + دعم S (+25%)',
      skills: 'مهارة Lead from Front تمنح +5% إلى +25% ضرر مضمون للجميع.',
      whereUsed: 'أولوية G1 الأولى: قائد حشد ممتاز + أفضل بطل دعم في الخانة الأولى طوال اللعبة.',
      joinerWarning: 'ممتاز في الخانة الأولى للدعم الهجومي (S-Tier +25% ضرر مضمون).',
      shardPriority: 'أولوية قصوى في G1 — استثمر فيه بثقة لأنه يخدمك طوال عمر المقاطعة.'
    },
    {
      id: 'dylan', name: 'ديلان', en: 'Dylan', gen: 'G1', rarity: 'أسطوري',
      faction: 'shielder', factionLabel: 'مدرّع', rankInGen: '#2 في G1',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'تشكيلة فقط (40% تقليل ضرر)',
      skills: 'احتمال 40% لتقليل الضرر المتلقى بنسبة 50% (مهارة احتمالية).',
      whereUsed: 'تشكيلة أساسية / ساحة ومسيرات G1 فقط.',
      joinerWarning: 'تحذير الخانة الأولى: لا تضعه في أول خانة دعم! مهارته لا تُحسب كدعم في الحشود.',
      shardPriority: 'أولوية ثانية في G1 بعد نوح، ولا تستنزف شظاياك فيه مع اقتراب G2.'
    },
    {
      id: 'jessica', name: 'جيسكا', en: 'Jessica', gen: 'G1', rarity: 'أسطوري',
      faction: 'rider', factionLabel: 'فارس', rankInGen: '#3 في G1',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'تشكيلة فقط (40% تقليل ضرر)',
      skills: 'احتمال 40% لتقليل الضرر المتلقى بنسبة 50%.',
      whereUsed: 'تشكيلة فرسان ومواجهات فردية في G1 فقط.',
      joinerWarning: 'تحذير الخانة الأولى: لا تُحسب كدعم في الحشود (C-Tier).',
      shardPriority: 'أولوية منخفضة مقارنة بنوح — ادّخر شظاياك لجيل G2.'
    },
    {
      id: 'karina', name: 'كارينا', en: 'Karina', gen: 'G1', rarity: 'أسطوري',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: 'رامي / بناء',
      joinerTier: 'B', categories: ['shelter'],
      shortBadge: 'دعم دفاعي B + سرعة بناء ★6',
      skills: 'دفاع +10% وصحة +15% + سرعة بناء إضافية عند الوصول لنجمة 6.',
      whereUsed: 'دعم دفاعي وحامية (B-Tier) + تعزيز سرعة البناء في المأوى.',
      joinerWarning: 'دعم دفاعي وبقاء فقط (لا تزيد الضرر الهجومي) + تحذير عروض يومية: لا تنفق ميزانيتك على عروضها اليومية قبل مراجعة G2/G3.',
      shardPriority: 'كافية عند نجمة 6 لسرعة البناء؛ تجنّب إنفاق الشظايا العامة أو العروض اليومية عليها.'
    },

    // --- G2 (3 Legendary — Oasis Shop around Day 48) ---
    {
      id: 'colin', name: 'كولين', en: 'Colin', gen: 'G2', rarity: 'أسطوري',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: '#1 في G2',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'قائد حشد خارق (ليس للدعم!)',
      skills: 'قائد حشد خارق + احتمال 40% لمنح +50% ضرر مضاعف.',
      whereUsed: 'قائد الحشد الرئيسي في G2 (متوافر في متجر الواحة حول اليوم 48).',
      joinerWarning: 'تحذير حاسم: ليس للدعم نهائياً! لا تضع كولين في الخانة الأولى لدعم حشد غيرك.',
      shardPriority: 'أولوية G2 الأولى (#1) — خطّط لعملات متجر الواحة حول اليوم 48.'
    },
    {
      id: 'zoe', name: 'زوي', en: 'Zoe', gen: 'G2', rarity: 'أسطوري',
      faction: 'rider', factionLabel: 'فارس', rankInGen: '#2 في G2',
      joinerTier: 'A', categories: ['support_sa', 'rally_lead'],
      shortBadge: 'دعم A (+15% هجوم / +10% دفاع)',
      skills: '+15% هجوم و+10% دفاع مضمون (ثابت بدون عشوائية).',
      whereUsed: 'قائدة فرسان G2 + خيار دعم A-Tier متوازن ومضمون عند عدم توفر S-Tier.',
      joinerWarning: 'مسموحة وممتازة في الخانة الأولى للدعم (A-Tier مضمون).',
      shardPriority: 'أولوية G2 الثانية بعد كولين (متجر الواحة حول اليوم 48).'
    },
    {
      id: 'warren', name: 'وارن', en: 'Warren', gen: 'G2', rarity: 'أسطوري',
      faction: 'shielder', factionLabel: 'مدرّع', rankInGen: '#3 في G2',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'تشكيلة مدرّعين (20% ضرر مستمر)',
      skills: 'احتمال 20% لإلحاق ضرر مستمر بالعدو.',
      whereUsed: 'صف أمامي للمدرّعين في G2 فقط.',
      joinerWarning: 'تحذير الخانة الأولى: ليس للدعم (C-Tier).',
      shardPriority: 'أولوية ثالثة في G2 — ركّز على كولين ثم زوي أولاً.'
    },

    // --- G3 (3 Legendary) ---
    {
      id: 'kaito', name: 'كايتو', en: 'Kaito', gen: 'G3', rarity: 'أسطوري',
      faction: 'rider', factionLabel: 'فارس', rankInGen: '#1 في G3',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'قائد حشد خارق (50% ← +50% ضرر)',
      skills: 'قائد حشد خارق باحتمال 50% لزيادة الضرر +50%.',
      whereUsed: 'أقوى قائد حشد هجومي في G3.',
      joinerWarning: 'تحذير حاسم: ليس للدعم نهائياً! لا تضعه في الخانة الأولى عند الانضمام لحشد.',
      shardPriority: 'أولوية G3 الأولى (#1) — احفظ الجواهر والشظايا له.'
    },
    {
      id: 'marcello', name: 'مارسيلو', en: 'Marcello', gen: 'G3', rarity: 'أسطوري',
      faction: 'shielder', factionLabel: 'مدرّع', rankInGen: '#2 في G3',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'صف أمامي (-20% هجوم العدو)',
      skills: 'يخفض هجوم العدو بنسبة -20% لتعزيز صمود الصف الأمامي.',
      whereUsed: 'قائد حامية وصف أمامي مدرّع في G3.',
      joinerWarning: 'تحذير الخانة الأولى: ليس للدعم في الحشود (C-Tier).',
      shardPriority: 'أولوية G3 الثانية (#2) بعد كايتو.'
    },
    {
      id: 'daisy', name: 'ديزي', en: 'Daisy', gen: 'G3', rarity: 'أسطوري',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: '#3 في G3',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'احتمال 20% فقط (تحذير عروض)',
      skills: 'نسبة تفعيل احتمالية 20% فقط — غير مستقرة مقارنة ببدائلها.',
      whereUsed: 'استخدام ثانوي فقط لمن يملك شظاياها مجاناً.',
      joinerWarning: 'ليس للدعم (C-Tier) + تحذير عروض يومية: لا تشترِ عروضها اليومية ووجّه ميزانيتك لكايتو/مارسيلو أو G4.',
      shardPriority: 'أولوية منخفضة جداً — لا تنفق الشظايا العامة عليها.'
    },

    // --- G4 (3 Legendary) ---
    {
      id: 'adrian', name: 'أدريان', en: 'Adrian', gen: 'G4', rarity: 'أسطوري',
      faction: 'rider', factionLabel: 'فارس', rankInGen: 'G4 دعم S',
      joinerTier: 'S', categories: ['support_sa', 'rally_lead'],
      shortBadge: 'دعم S مضمون (+25%)',
      skills: 'تعزيز مضمون +25% ضرر/هجوم في القتال والدعم.',
      whereUsed: 'قائد فرسان G4 + بطل أساسي في الخانة الأولى للدعم (S-Tier).',
      joinerWarning: 'من نخبة الخانة الأولى للدعم الهجومي (S-Tier مضمون +25%).',
      shardPriority: 'أولوية عالية في G4 بفضل الجمع بين قوة الجيل ودعم S-Tier.'
    },
    {
      id: 'chloe', name: 'كلوي', en: 'Chloe', gen: 'G4', rarity: 'أسطوري',
      faction: 'shielder', factionLabel: 'مدرّع', rankInGen: 'G4 مدرّع',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'قائدة صمود G4 (ليست للدعم)',
      skills: 'صف أمامي مدرّع متقدم لعصر اللومن L1–L5.',
      whereUsed: 'قائدة حشد/حامية مدرّعة في G4.',
      joinerWarning: 'تحذير الخانة الأولى: لا تُحسب كدعم (C-Tier).',
      shardPriority: 'خيار ممتاز لمدرّعي G4 بعد تأمين أدريان.'
    },
    {
      id: 'niki', name: 'نيكي', en: 'Niki', gen: 'G4', rarity: 'أسطوري',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: 'G4 رامي',
      joinerTier: 'C', categories: ['rally_lead'],
      shortBadge: 'قوة نارية G4 (ليست للدعم)',
      skills: 'إخراج ضرر عالٍ للرماة في تشكيلات G4.',
      whereUsed: 'قائدة حشد رماة في G4.',
      joinerWarning: 'تحذير الخانة الأولى: لا تُحسب كدعم (C-Tier).',
      shardPriority: 'خيار ممتاز للرماة في G4.'
    },

    // --- 8 Epic Heroes (الملحميون) ---
    {
      id: 'edith', name: 'إديث', en: 'Edith', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'rider', factionLabel: 'فارس', rankInGen: 'ملحمي • دعم S',
      joinerTier: 'S', categories: ['support_sa'],
      shortBadge: 'دعم S مضمون (+25%)',
      skills: '+25% ضرر/هجوم مضمون كبطل دعم في الحشود.',
      whereUsed: 'الخانة الأولى لدعم الحشود الهجومية (أساسية لكل لاعب مجاني ومدفوع).',
      joinerWarning: 'بطلة S-Tier أساسية للخانة الأولى — ارفع مهارتها للحد الأقصى أولاً.',
      shardPriority: 'أولوية قصوى من الشظايا الملحمية (البنفسجية).'
    },
    {
      id: 'aoi', name: 'آوي', en: 'Aoi', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: 'ملحمي • دعم S',
      joinerTier: 'S', categories: ['support_sa', 'shelter'],
      shortBadge: 'دعم S (+25% هجوم) + علاج 50% ★6',
      skills: '+25% هجوم في الدعم + 50% سرعة علاج في المأوى عند نجمة 6.',
      whereUsed: 'الخانة الأولى لدعم الحشود (S-Tier) + تسريع علاج الجرحى في الحروب.',
      joinerWarning: 'بطلة S-Tier أساسية في الخانة الأولى للدعم الهجومي.',
      shardPriority: 'أولوية قصوى من الشظايا الملحمية (قيمة مزدوجة: دعم + علاج).'
    },
    {
      id: 'nayeon', name: 'نايون', en: 'Nayeon', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: 'ملحمي • دعم S',
      joinerTier: 'S', categories: ['support_sa', 'shelter'],
      shortBadge: 'دعم S (+25% ضرر) + أبحاث 15% ★6',
      skills: '+25% ضرر في الدعم + 15% سرعة أبحاث عند نجمة 6.',
      whereUsed: 'الخانة الأولى لدعم الحشود (S-Tier) + تسريع أبحاث الأكاديمية.',
      joinerWarning: 'بطلة S-Tier أساسية في الخانة الأولى للدعم الهجومي.',
      shardPriority: 'أولوية قصوى من الشظايا الملحمية (دعم S + سرعة أبحاث).'
    },
    {
      id: 'ernest', name: 'إرنست', en: 'Ernest', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'rider', factionLabel: 'فارس', rankInGen: 'ملحمي • دعم B',
      joinerTier: 'B', categories: ['shelter'],
      shortBadge: 'دعم بقاء ودفاع B (+25% HP)',
      skills: '+25% صحة (HP) فقط لتعزيز البقاء والدفاع.',
      whereUsed: 'دعم الحاميات والدفاع عن المبنى/الأبراج عند الحاجة للصمود فقط.',
      joinerWarning: 'دعم دفاعي فقط (B-Tier) — لا تضعه في حشود الهجوم إذا كان لديك S-Tier.',
      shardPriority: 'أولوية متوسطة من الشظايا الملحمية بعد إديث وآوي ونايون.'
    },
    {
      id: 'michelle', name: 'ميشيل', en: 'Michelle', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: 'ملحمي • صيد وحوش',
      joinerTier: 'PVE', categories: ['shelter'],
      shortBadge: 'صيد وحوش (-20% طاقة +100% سرعة)',
      skills: 'تخفيض استهلاك الطاقة -20% + زيادة سرعة مسير الصيد +100%.',
      whereUsed: 'صيد الوحوش والزعماء اليوميين وتوفير الطاقة.',
      joinerWarning: 'مخصصة لصيد الوحوش (PvE) وليست لدعم حشود اللاعبين.',
      shardPriority: 'مهمة يومياً لتوفير الطاقة — ارفعها بالشظايا الملحمية الفائضة.'
    },
    {
      id: 'tariq', name: 'طارق', en: 'Tariq', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'rider', factionLabel: 'فارس', rankInGen: 'ملحمي • صيد وحوش',
      joinerTier: 'PVE', categories: ['shelter'],
      shortBadge: 'صيد (-20% ضرر العدو +75% سرعة)',
      skills: 'يخفض ضرر الوحش/العدو -20% + يرفع سرعة المسير +75%.',
      whereUsed: 'مسيرات صيد الوحوش والحشود السريعة ضد الوحوش.',
      joinerWarning: 'مخصص لصيد الوحوش (PvE) وليس لخانة دعم حشود PvP.',
      shardPriority: 'يرفع بالشظايا الملحمية بعد أبطال دعم S-Tier.'
    },
    {
      id: 'vera', name: 'فيرا', en: 'Vera', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'ranger', factionLabel: 'رامي', rankInGen: 'ملحمي • رامي',
      joinerTier: 'PVE', categories: ['shelter'],
      shortBadge: 'رامي ملحمي (بدايات ومأوى)',
      skills: 'بطلة رماة ملحمية للمراحل المبكرة وتكميل الفصيل.',
      whereUsed: 'تشكيلات البداية وتكميل بونص فصيل الرماة (3+).',
      joinerWarning: 'ليست من أولويات خانة الدعم الأولى مقارنة بـ S-Tier.',
      shardPriority: 'أولوية منخفضة — لا تستثمر فيها قبل إديث وآوي ونايون.'
    },
    {
      id: 'nicholas', name: 'نيكولاس', en: 'Nicholas', gen: 'ملحمي', rarity: 'ملحمي',
      faction: 'shielder', factionLabel: 'مدرّع', rankInGen: 'ملحمي • مدرّع',
      joinerTier: 'PVE', categories: ['shelter'],
      shortBadge: 'مدرّع ملحمي (دفاع وحامية)',
      skills: 'بطل مدرّع ملحمي للخط الأمامي في البدايات وتكميل فصيل المدرّعين.',
      whereUsed: 'تشكيلة بداية وتكميل بونص فصيل المدرّعين (3+).',
      joinerWarning: 'ليس لدعم الحشود الهجومية.',
      shardPriority: 'أولوية منخفضة بعد أبطال دعم S-Tier.'
    },

    // --- 4 Rare Heroes (النادرون — موارد عند نجمة 6: +25% إنتاج +25% جمع) ---
    {
      id: 'allen', name: 'ألن', en: 'Allen', gen: 'نادر', rarity: 'نادر',
      faction: 'shielder', factionLabel: 'موارد • خشب', rankInGen: 'نادر • خشب',
      joinerTier: 'RES', categories: ['shelter'],
      shortBadge: 'خشب: +25% إنتاج +25% جمع (★6)',
      skills: 'عند نجمة 6: +25% إنتاج خشب داخل المأوى + +25% سرعة جمع خشب.',
      whereUsed: 'مسيرات جمع الخشب وإدارة موارد المأوى.',
      joinerWarning: 'مخصص للموارد فقط — لا يُرسل في حشود القتال.',
      shardPriority: 'ارفع نجومه إلى نجمة 6 بالشظايا الزرقاء لتفعيل كامل البونص.'
    },
    {
      id: 'lief', name: 'ليف', en: 'Lief', gen: 'نادر', rarity: 'نادر',
      faction: 'ranger', factionLabel: 'موارد • طعام', rankInGen: 'نادر • طعام',
      joinerTier: 'RES', categories: ['shelter'],
      shortBadge: 'طعام: +25% إنتاج +25% جمع (★6)',
      skills: 'عند نجمة 6: +25% إنتاج طعام داخل المأوى + +25% سرعة جمع طعام.',
      whereUsed: 'مسيرات جمع الطعام وإدارة موارد المأوى.',
      joinerWarning: 'مخصص للموارد فقط — لا يُرسل في حشود القتال.',
      shardPriority: 'ارفع نجومه إلى نجمة 6 بالشظايا الزرقاء.'
    },
    {
      id: 'luke', name: 'لوك', en: 'Luke', gen: 'نادر', rarity: 'نادر',
      faction: 'rider', factionLabel: 'موارد • نفط', rankInGen: 'نادر • نفط',
      joinerTier: 'RES', categories: ['shelter'],
      shortBadge: 'نفط: +25% إنتاج +25% جمع (★6)',
      skills: 'عند نجمة 6: +25% إنتاج نفط داخل المأوى + +25% سرعة جمع نفط.',
      whereUsed: 'مسيرات جمع النفط وإدارة موارد المأوى.',
      joinerWarning: 'مخصص للموارد فقط — لا يُرسل في حشود القتال.',
      shardPriority: 'ارفع نجومه إلى نجمة 6 بالشظايا الزرقاء.'
    },
    {
      id: 'wade', name: 'وايد', en: 'Wade', gen: 'نادر', rarity: 'نادر',
      faction: 'shielder', factionLabel: 'موارد • حديد', rankInGen: 'نادر • حديد',
      joinerTier: 'RES', categories: ['shelter'],
      shortBadge: 'حديد: +25% إنتاج +25% جمع (★6)',
      skills: 'عند نجمة 6: +25% إنتاج حديد داخل المأوى + +25% سرعة جمع حديد.',
      whereUsed: 'مسيرات جمع الحديد وإدارة موارد المأوى.',
      joinerWarning: 'مخصص للموارد فقط — لا يُرسل في حشود القتال.',
      shardPriority: 'ارفع نجومه إلى نجمة 6 بالشظايا الزرقاء.'
    }
  ];

  // Support / Joiner Heroes Tier Summary (Synced with HEROES_25 & Card Studio PNG)
  const JOINER_HERO_TIERS = {
    ruleTitle: 'قاعدة اختيار مهارات الدعم في الحشد',
    ruleText: 'تُحسب مهارات أعلى 4 قادة دعم حسب مستوى المهارة أولاً (وعند التعادل تكون الأولوية للأسبق انضماماً للحشد).',
    warningText: 'تحذير حاسم: لا تضع كولين أو كايتو أو ديلان في أول خانة دعم — مهاراتهم لا تُحسب كدعم في الحشود!',
    tiers: [
      {
        id: 'S',
        label: 'S-Tier',
        badge: 'ضرر / هجوم +25% مضمون',
        color: '#F59E0B',
        summary: 'الأولوية القصوى للخانة الأولى في الدعم الهجومي (ضرر/هجوم +25%).',
        heroes: [
          { name: 'نوح', en: 'Noah', gen: 'G1', effect: '+25% ضرر' },
          { name: 'أدريان', en: 'Adrian', gen: 'G4', effect: '+25% ضرر' },
          { name: 'إديث', en: 'Edith', gen: 'ملحمي', effect: '+25% ضرر' },
          { name: 'آوي', en: 'Aoi', gen: 'ملحمي', effect: '+25% هجوم' },
          { name: 'نايون', en: 'Nayeon', gen: 'ملحمي', effect: '+25% ضرر' }
        ]
      },
      {
        id: 'A',
        label: 'A-Tier',
        badge: '+15% هجوم • +10% دفاع',
        color: '#38BDF8',
        summary: 'خيار دعم متوازن ومضمون عند عدم توفر أبطال S-Tier.',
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
          { name: 'إرنست', en: 'Ernest', gen: 'ملحمي', effect: '+25% HP' },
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
          { name: 'ديلان', en: 'Dylan', gen: 'G1', effect: 'لا يُحسب' },
          { name: 'جيسكا', en: 'Jessica', gen: 'G1', effect: 'لا تُحسب' },
          { name: 'كولين', en: 'Colin', gen: 'G2', effect: 'لا يُحسب' },
          { name: 'وارن', en: 'Warren', gen: 'G2', effect: 'لا يُحسب' },
          { name: 'كايتو', en: 'Kaito', gen: 'G3', effect: 'لا يُحسب' },
          { name: 'مارسيلو', en: 'Marcello', gen: 'G3', effect: 'لا يُحسب' },
          { name: 'ديزي', en: 'Daisy', gen: 'G3', effect: 'لا تُحسب' },
          { name: 'كلوي', en: 'Chloe', gen: 'G4', effect: 'لا تُحسب' },
          { name: 'نيكي', en: 'Niki', gen: 'G4', effect: 'لا تُحسب' }
        ]
      }
    ]
  };

  // Generation Priorities & Oasis Shop Guide
  const GEN_PRIORITIES = {
    title: 'أولويات الأجيال ومتجر الواحة',
    oasisNote: 'تتوافر شظايا أبطال G2 في متجر الواحة حول اليوم 48 من عمر المقاطعة — خطّط لعملاتك مبكراً.',
    dailyDealWarning: 'تنبيه العروض اليومية: راجع أولوياتك قبل شراء عروض كارينا وديزي اليومية، لأن انتقال الجيل يرفع قيمة أبطال G2/G3 سريعاً.',
    gens: [
      {
        gen: 'G1',
        ageRange: 'أقل من 45 يوماً',
        priority: 'نوح ← ديلان',
        note: 'نوح (#1 مدرّع) أساسي في دعم S-Tier طوال اللعبة، وديلان (#2 مدرّع) لتشكيلة البداية فقط.'
      },
      {
        gen: 'G2',
        ageRange: '45–134 يوماً',
        priority: 'كولين ← زوي',
        note: 'متجر الواحة حول اليوم 48: كولين (#1 رامي) قائد حشد خارق (ليس للدعم)، وزوي (#2 فارس) دعم A-Tier مضمون.'
      },
      {
        gen: 'G3',
        ageRange: '135–224 يوماً',
        priority: 'كايتو ← مارسيلو',
        note: 'كايتو (#1 فارس) قائد حشد خارق ومارسيلو (#2 مدرّع) يخفض هجوم العدو -20%؛ تجنّب عروض ديزي اليومية.'
      },
      {
        gen: 'G4',
        ageRange: '225+ يوماً',
        priority: 'أدريان ← كلوي / نيكي',
        note: 'أدريان يعزّز دعم S-Tier (+25% مضمون) مع كلوي للمدرّعين ونيكي للرماة في عصر اللومن.'
      }
    ]
  };

  const DEFAULT_UPGRADE_REF = [
    { level: 'L1 (لومن 1)', lumenCost: '320 نواة لومن', speedReq: '18 يوم', note: 'بداية ترقية ثكنات T10' },
    { level: 'L2 (لومن 2)', lumenCost: '540 نواة لومن', speedReq: '26 يوم', note: 'فتح تعزيز الهجوم البحري' },
    { level: 'L3 (لومن 3)', lumenCost: '820 نواة لومن', speedReq: '38 يوم', note: 'نقطة التحوّل لحشود المبنى' },
    { level: 'L4 (لومن 4)', lumenCost: '1,180 نواة لومن', speedReq: '52 يوم', note: 'مضاعفة صمود المدرّعين' },
    { level: 'L5 (لومن 5)', lumenCost: '1,650 نواة لومن', speedReq: '70 يوم', note: 'أقصى فئة في عصر اللومن' },
    { level: 'VIP 9 / 10', lumenCost: 'شظية ذهبية يومياً', speedReq: 'أولوية قصوى', note: 'لا تتوقف قبل VIP 10 للثبات' },
    { level: 'VIP 11 / 12', lumenCost: 'شظيتان إلى 3 يومياً', speedReq: 'متوسط–متقدم', note: 'تخفيض زمن التدريب والبناء' }
  ];

  function estimateDaysFromDistrict(districtNum) {
    const n = parseInt(String(districtNum || '').replace(/\D/g, ''), 10);
    if (!Number.isFinite(n) || n <= 0) return 90;
    if (n >= 550) return 25;
    if (n >= 360) return 85;
    if (n >= 200) return 170;
    return 260;
  }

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

  const DAILY_DIRECTIVES = {
    G1: { doToday: 'ارفع نوح كأول بطل دعم S-Tier (+25%) وأغلق عتبة العجلة المضمونة' },
    G2: { doToday: 'ادّخر عملات الواحة لكولين وزوي (اليوم 48) ولا تضع كولين في أول خانة دعم' },
    G3: { doToday: 'احفظ الجواهر لكايتو ومارسيلو وفعّل إديث/آوي/نايون في الدعم' },
    G4: { doToday: 'فعّل أدريان في دعم S-Tier ورقّ دفعات T10 إلى عصر اللومن L1–L5' }
  };

  const GAMES_CONFIG = {
    beacon: {
      id: 'beacon',
      status: 'live',
      name: 'منارة النجاة',
      enName: 'Last Beacon: Survival',
      tag: 'LAST_BEACON_3D_VISTA',
      worldStyle: 'living-ocean-3d',
      worldBadge: 'عالم 3D حي — حصري لمنارة النجاة',
      baseVotes: 312,
      troopClasses: [
        { id: 'shielder', label: 'مدرّعون', en: 'Shielder', img: ASSETS.shielder },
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
      defaultEvents: [
        { day: 'اليوم 1', badge: 'جمع موارد ⛏️', badgeColor: '#38BDF8', direct: 'جمع الموارد والرادار ⛏️ | احفظ تسريعات التدريب ⛔', title: 'مبارزة التحالف — المرحلة 1: جمع الموارد', tip: 'أرسل مسيرات الجمع مبكراً مع مهام الرادار؛ لا تصرف تسريعات البناء أو التدريب' },
        { day: 'اليوم 2', badge: 'بناء وأبحاث 🏗️', badgeColor: '#818CF8', direct: 'تطوير البناء والأبحاث 🏗️ | احفظ تسريعات التدريب ⛔', title: 'مبارزة التحالف — المرحلة 2: البناء والعتاد', tip: 'اصرف تسريعات البناء والأبحاث وتطوير القاعدة، وأبقِ تسريعات التدريب ليوم 5 و6' },
        { day: 'اليوم 3', badge: 'أبطال وتجنيد 🎡', badgeColor: '#22C55E', direct: 'عجلة الأبطال والشظايا 🎡 | اصرف الجواهر اليوم ✅', title: 'مبارزة التحالف — المرحلة 3: الأبطال والتجنيد', tip: 'أغلق عتبة عجلة الأبطال (70/120) واصرف شظايا الأبطال وتذاكر التجنيد اليوم' },
        { day: 'اليوم 4', badge: 'تجهيز التدريب ⏳', badgeColor: '#F59E0B', direct: 'ابدأ دفعات التدريب بدون تسريع ⏳ | أنهِها يوم 5 أو 6', title: 'مبارزة التحالف — المرحلة 4: تجهيز المعسكرات', tip: 'ابدأ دفعات تدريب/ترقية طويلة يوم 4 ولا تنهِها إلا بعد دخول يوم 5 أو 6' },
        { day: 'اليوم 5', badge: 'تفجير التدريب 🔥', badgeColor: '#FB923C', direct: 'درّب ورقّ الجنود 🔥 | أنهِ دفعات يوم 4 بالتسريعات', title: 'مبارزة التحالف — المرحلة 5: تدريب الجنود', tip: 'أنهِ دفعات يوم 4 الجاهزة واصرف تسريعات التدريب والترقية مع بوف التدريب لأعلى نقاط' },
        { day: 'اليوم 6', badge: 'القتال والدرع 🛡️', badgeColor: '#F43F5E', direct: 'حرب المقاطعة والدرع 🛡️ | نسّق حشود المبنى', title: 'مبارزة التحالف — المرحلة 6: القتال الحاسم', tip: 'فعّل درع 24 ساعة قبل النوم، نسّق حشود المبنى بأبطال S-Tier، واستكمل التدريب' },
        { day: 'اليوم 7', badge: 'راحة وتجهيز 🔄', badgeColor: '#94A3B8', direct: 'احفظ الموارد والتسريعات 🔄 | تجهيز لمبارزة الأسبوع', title: 'تجهيز المخزون لمبارزة التحالف القادمة', tip: 'أرسل مسيرات جمع لتعود بعد التصفير مباشرة وجهّز مهام الرادار ليوم 1' }
      ],
      stations: [
        { id: 'rally_sync', num: '01', icon: '🎯', shortTitle: 'مسرح الحشود', title: 'مسرح الحشود ثلاثي الأبعاد' },
        { id: 'joiner_heroes', num: '02', icon: '🛡️', shortTitle: 'الأبطال (25)', title: 'موسوعة الـ 25 بطل والدعم' },
        { id: 'troop_calc', num: '03', icon: '⚔️', shortTitle: 'التدريب والترقية', title: 'حاسبة التدريب والترقية' },
        { id: 'hero_wheel', num: '04', icon: '🎡', shortTitle: 'عجلة الأبطال', title: 'عجلة الأبطال والشظايا' },
        { id: 'event_card', num: '05', icon: '🖼️', shortTitle: 'بطاقات التحالف', title: 'بطاقات ديسكورد (4 قوالب PNG)' }
      ]
    },
    whiteout: {
      id: 'whiteout', status: 'coming_soon', name: 'النجاة في الصقيع', enName: 'Whiteout Survival',
      tag: 'WHITEOUT_FROST_WORLD', worldStyle: 'frost-tundra', worldBadge: 'قريباً — عالم مستقل خاص',
      baseVotes: 148,
      plannedTools: ['عالم عاصفة الصقيع الحصري', 'مسرح تزامن حشود SvS وفخ الدب', 'حاسبة بلورات النار FC1–FC8', 'بطاقات التحالف وأجيال الأبطال']
    },
    lastwar: {
      id: 'lastwar', status: 'coming_soon', name: 'Last War', enName: 'Last War: Survival',
      tag: 'LAST_WAR_TACTICAL_WORLD', worldStyle: 'tactical-grid', worldBadge: 'قريباً — عالم مستقل خاص',
      baseVotes: 112,
      plannedTools: ['عالم الرادار العسكري الحصري', 'مسرح تزامن حشود VS Duel', 'حاسبة التطوير وتدريب T1–T10', 'بطاقات أيام VS الأسبوعية']
    },
    rok: {
      id: 'rok', status: 'coming_soon', name: 'Rise of Kingdoms', enName: 'Rise of Kingdoms',
      tag: 'ROK_IMPERIAL_WORLD', worldStyle: 'imperial-parchment', worldBadge: 'قريباً — عالم مستقل خاص',
      baseVotes: 96,
      plannedTools: ['عالم الخرائط الإمبراطورية الحصري', 'مسرح تزامن حشود KvK', 'حاسبة تدريب T4/T5 ونقاط MGE', 'مخطط عجلة القادة الأسطوريين']
    }
  };

  return {
    ASSETS,
    VERIFIED_SEASONAL_POINTS,
    TROOP_EVENT_PRESETS,
    STAR_STEPS,
    FACTION_BONUS_NOTE,
    HEROES_25,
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
