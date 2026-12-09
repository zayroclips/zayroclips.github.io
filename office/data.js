/* ZAYRO CLIPS — Virtual Office · seed data
   الأسماء والأدوار من ذاكرة المالك (WhatsApp, 8–9 ديسمبر 2026).
   كل عنصر معلّم sample:true هو عيّنة قابلة للحذف من الإعدادات. */
window.OFFICE_SEED = {
  meta: {
    company: 'Zayro Clips',
    tagline: 'Unleash the Game',
    ownerName: 'المالك',
    lang: 'ar',
    version: '1.0.0',
    builtAt: '2026-12-09'
  },
  settings: {
    showLeads: true,
    viewMode: '3d',
    role: 'owner',
    teamMemberId: '',
    clientProjectId: 'zayro'
  },
  departments: [
    { id: 'mgmt',    name: 'الإدارة',            nameEn: 'Management',       color: '#68e4ed' },
    { id: 'content', name: 'الإنتاج والمحتوى',   nameEn: 'Content',          color: '#ff4d9d' },
    { id: 'dev',     name: 'التطوير',            nameEn: 'Development',      color: '#8b7bff' },
    { id: 'publish', name: 'النشر والتوزيع',     nameEn: 'Publishing',       color: '#ff936d' },
    { id: 'qa',      name: 'الجودة والمراجعة',   nameEn: 'QA & Review',      color: '#ffd166' },
    { id: 'legal',   name: 'المخاطر والقانوني',  nameEn: 'Risk & Legal',     color: '#7ee787' },
    { id: 'sales',   name: 'المبيعات والعملاء',  nameEn: 'Sales & Clients',  color: '#4dd0e1' },
    { id: 'language', name: 'التدقيق اللغوي والعلاقات العامة', nameEn: 'Language & PR', color: '#ff9ecb' }
  ],
  people: [
    {
      id: 'p-owner', name: 'المالك', title: 'المالك / Owner', dept: 'mgmt',
      type: 'owner', availability: 'available', sample: false, color: '#68e4ed',
      resp: ['القرارات النهائية والموافقة على النشر', 'الفلوس والاشتراكات والعروض', 'أي إرسال باسمه'],
      delivers: { to: '—', what: 'قرارات وموافقات' },
      lastUpdate: 'البيانات من ذاكرة المالك (9 ديسمبر)'
    },
    {
      id: 'p-admin', name: 'الوكيل — الإدارة', title: 'إدارة وتوزيع الشغل / Operations', dept: 'mgmt',
      type: 'ai', availability: 'available', sample: false, color: '#68e4ed',
      resp: ['توزيع الشغل على الفريق ومتابعة التسليم', 'التقرير اليومي والأسبوعي', 'تجهيز المسودات قبل موافقة المالك'],
      delivers: { to: 'المالك', what: 'تقرير موحّد + مسودات جاهزة' },
      lastUpdate: 'آخر تقرير صبح 9 ديسمبر'
    },
    {
      id: 'p-mahmoud', name: 'محمود', title: 'مراجعة الجودة / QA gate', dept: 'qa',
      type: 'virtual', availability: 'available', sample: false, color: '#ffd166',
      resp: ['تدقيق كل تسليم على اللايف قبل ما يتحسب خلص', 'قايمة عيوب بالأسماء ولينك كل صفحة', 'البوابة الأخيرة قبل النشر'],
      delivers: { to: 'الإدارة', what: 'قرار: يتنشر / يرجع للتعديل' },
      lastUpdate: 'تدقيق الموقع: 10 عيوب اتسلّمت (8 ديسمبر)'
    },
    {
      id: 'p-sameh', name: 'سامح', title: 'تطوير اللعبة / Game dev lead', dept: 'dev',
      type: 'virtual', availability: 'busy', sample: false, color: '#8b7bff',
      resp: ['لعبة Cairo Taxi من أول سطر لآخر build', '7 تيمات تحته: مهام، صوت، أداء، واجهة، اختبار آلي، اختبار لعب، نشر', 'مفيش دفع على main غير بإيده'],
      delivers: { to: 'محمود', what: 'build على لينك + تقرير أرقام' },
      lastUpdate: 'اللعبة b323 لايف (9 ديسمبر)'
    },
    {
      id: 'p-speed', name: 'سبيد', title: 'يوتيوب وتيك توك / YouTube & TikTok', dept: 'publish',
      type: 'virtual', availability: 'available', sample: false, color: '#ff936d',
      resp: ['رفع وجدولة الفيديوهات على يوتيوب وتيك توك', 'الأغلفة والأوصاف والثامبنيل', 'متابعة أرقام كل فيديو بعد النشر'],
      delivers: { to: 'الإدارة', what: 'جدول منشور + تقرير أرقام' },
      lastUpdate: '19 فيديو علني، الجدول لحد 12/12 (8 ديسمبر)'
    },
    {
      id: 'p-youssef', name: 'يوسف', title: 'المحتوى والموقع / Content & Web', dept: 'content',
      type: 'virtual', availability: 'busy', sample: false, color: '#ff4d9d',
      resp: ['أي تحديث أو قسم جديد على الموقع', 'النصوص والترجمات والفوتر', 'إكس وتليجرام والربط التلقائي مع يوتيوب'],
      delivers: { to: 'محمود', what: 'تحديث لايف + لينك الصفحة' },
      lastUpdate: 'تعديل سطر الفوتر (9 ديسمبر)'
    },
    {
      id: 'p-sophia', name: 'صوفيا', title: 'التدقيق اللغوي والعلاقات العامة / Language & PR', dept: 'language',
      type: 'virtual', availability: 'available', sample: false, color: '#ff9ecb',
      resp: ['تدقيق كل نص بينشر عربي وإنجليزي', 'صوت الشركة وملفها على المنصات', 'التواصل مع المنشئين والشركاء'],
      delivers: { to: 'المالك', what: 'نسخة مدقّقة قبل النشر' },
      lastUpdate: 'دليل صوت Zayro Clips — شغال عليه (9 ديسمبر)'
    },
    {
      id: 'p-mortada', name: 'مرتضى', title: 'المخاطر والقانوني / Risk & Legal', dept: 'legal',
      type: 'virtual', availability: 'available', sample: false, color: '#7ee787',
      resp: ['مراجعة الحقوق والإفصاح قبل النشر', 'أسماء العملاء والأرقام والشهادات', 'أعلى مدقق قانوني فوق كل الباحثين'],
      delivers: { to: 'الإدارة', what: 'قرار: موافق / تعديل / مرفوض' },
      lastUpdate: 'مراجعة حقوق الثامبنيل (9 ديسمبر)'
    },
    {
      id: 'p-shaer', name: 'الشاعر', title: 'Upwork والمبيعات / Upwork & Sales', dept: 'sales',
      type: 'virtual', availability: 'away', sample: false, color: '#4dd0e1',
      resp: ['بروفايل Upwork والعروض والتقديم', 'ملفات المراجعة للعميل', 'متابعة العملاء المحتملين'],
      delivers: { to: 'المالك', what: 'عرض جاهز للإرسال + قرارات مطلوبة' },
      lastUpdate: 'ملف Upwork v5 خلص (8 ديسمبر)'
    },
    {
      id: 'p-refaat', name: 'رفعت', title: 'تخطيط المشاريع / Planning', dept: 'mgmt',
      type: 'virtual', availability: 'busy', sample: false, color: '#68e4ed',
      resp: ['خطط المشاريع الطويلة من الكتابة للتسليم', 'تنسيق مع سبيد ويوسف ومحمود', 'تقرير شامل الساعة 9 الصبح'],
      delivers: { to: 'المالك', what: 'خطة PDF + خطوات بتواريخ' },
      lastUpdate: 'خطة الفيديوهات الطويلة 17 صفحة (9 ديسمبر)'
    }
  ],
  projects: [
    { id: 'zayro',  name: 'قناة Zayro Clips', nameEn: 'Zayro Clips channel' },
    { id: 'site',   name: 'الموقع', nameEn: 'Website' },
    { id: 'cairo',  name: 'لعبة Cairo Taxi', nameEn: 'Cairo Taxi game' },
    { id: 'amazon', name: 'كتب الأطفال — أمازون', nameEn: 'Amazon kids books' },
    { id: 'upwork', name: 'خدمة Upwork', nameEn: 'Upwork service' },
    { id: 'office', name: 'المكتب الافتراضي', nameEn: 'Virtual office' }
  ],
  tasks: [
    {
      id: 't-1', title: 'إصلاح سطر الفوتر في الموقع', project: 'site', dept: 'content', owner: 'p-youssef',
      due: '2026-12-09', status: 'review', output: 'فوتر عام يغطي كل الناشرين', sample: true,
      createdAt: '2026-12-09T08:10:00+02:00',
      history: [{ at: '2026-12-09T08:10:00+02:00', from: 'content', to: 'qa', by: 'p-youssef', what: 'التعديل جاهز والرفع شغال', next: 'p-mahmoud' }]
    },
    {
      id: 't-2', title: 'تدقيق الموقع على اللايف', project: 'site', dept: 'qa', owner: 'p-mahmoud',
      due: '2026-12-09', status: 'doing', output: 'قايمة عيوب بالأسماء + لينك كل صفحة', sample: true,
      createdAt: '2026-12-08T16:00:00+02:00', history: []
    },
    {
      id: 't-3', title: 'جدولة فورتنايت #02', project: 'zayro', dept: 'publish', owner: 'p-speed',
      due: '2026-12-08', status: 'done', output: 'فيديو مجدول 11:00م', sample: true,
      createdAt: '2026-12-07T20:00:00+02:00',
      history: [{ at: '2026-12-08T21:40:00+02:00', from: 'publish', to: 'publish', by: 'p-speed', what: 'اتنشر في ميعاده', next: '' }]
    },
    {
      id: 't-4', title: 'لعبة Cairo Taxi — نسخة b323', project: 'cairo', dept: 'dev', owner: 'p-sameh',
      due: '2026-12-10', status: 'review', output: 'build على لينك + تقرير أرقام', sample: true,
      createdAt: '2026-12-09T09:00:00+02:00',
      history: [{ at: '2026-12-09T09:40:00+02:00', from: 'dev', to: 'qa', by: 'p-sameh', what: 'b323 لايف على الفرع', next: 'p-mahmoud' }]
    },
    {
      id: 't-5', title: 'مراجعة حقوق الثامبنيل', project: 'zayro', dept: 'legal', owner: 'p-mortada',
      due: '2026-12-10', status: 'doing', output: 'قرار موافق/تعديل لكل ثامبنيل', sample: true,
      createdAt: '2026-12-09T09:30:00+02:00', history: []
    },
    {
      id: 't-6', title: 'ملف Upwork v5', project: 'upwork', dept: 'sales', owner: 'p-shaer',
      due: '2026-12-09', status: 'review', output: '30 صفحة + 10 قرارات', sample: true,
      createdAt: '2026-12-08T14:00:00+02:00', history: []
    },
    {
      id: 't-7', title: 'خطة الفيديوهات الطويلة', project: 'zayro', dept: 'mgmt', owner: 'p-refaat',
      due: '2026-12-09', status: 'done', output: 'PDF 17 صفحة + 5 قرارات', sample: true,
      createdAt: '2026-12-08T18:00:00+02:00',
      history: [{ at: '2026-12-09T08:58:00+02:00', from: 'mgmt', to: 'mgmt', by: 'p-refaat', what: 'الخطة اتسلّمت', next: '' }]
    },
    {
      id: 't-8', title: 'إضافة 5 لغات للموقع', project: 'site', dept: 'content', owner: 'p-youssef',
      due: '2026-12-11', status: 'new', output: '44 نسخة صفحة + hreflang', sample: true,
      createdAt: '2026-12-08T14:00:00+02:00', history: []
    },
    {
      id: 't-9', title: 'تسليم 30 شورت مجدول', project: 'zayro', dept: 'publish', owner: 'p-speed',
      due: '2026-12-10', status: 'new', output: '30 فيديو على الجدول + تايتلات', sample: true,
      createdAt: '2026-12-08T20:00:00+02:00', history: []
    },
    {
      id: 't-10', title: 'مراجعة سعر كتب الأطفال', project: 'amazon', dept: 'sales', owner: 'p-shaer',
      due: '2026-12-12', status: 'new', output: 'سعر مقترح + مقارنة 3 منافسين', sample: true,
      createdAt: '2026-12-09T10:00:00+02:00', history: []
    }
  ],
  leads: [
    { id: 'l-1', name: 'عميل Upwork — لعبة موبايل', stage: 'عرض مرسل', lastContact: '2026-12-08', nextAction: 'متابعة بعد 3 أيام', nextDate: '2026-12-11', owner: 'p-shaer', sample: true },
    { id: 'l-2', name: 'ناشر كتب — توزيع', stage: 'أول تواصل', lastContact: '2026-12-07', nextAction: 'إرسال ملف التعريف', nextDate: '2026-12-10', owner: 'p-shaer', sample: true },
    { id: 'l-3', name: 'قناة جيمنج — تعاون', stage: 'تفاوض', lastContact: '2026-12-09', nextAction: 'تحديد سعر التعاون', nextDate: '2026-12-12', owner: 'p-owner', sample: true }
  ],
  meetings: [
    { id: 'm-1', title: 'اجتماع الفريق اليومي', at: '2026-12-10T09:00', notes: '', sample: true }
  ],
  activity: []
};
