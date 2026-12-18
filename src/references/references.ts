// مكتبة المراجع العلمية — كل قاعدة في محرك الحسابات تشير إلى مرجع هنا.
// لا يُضاف مرجع دون معرفة الفئة العمرية التي تنطبق عليها توصياته.

export type AgeScope = 'adult' | 'child_adolescent' | 'all'

export interface Reference {
  id: string
  title: string
  authority: string
  url: string
  publishedAt: string | null // null = غير محدد / يُحدَّث دوريًا
  reviewedAt: string // تاريخ مراجعتنا للمرجع
  reviewDueAt: string | null // متى يجب إعادة مراجعته
  ageScope: AgeScope
  ageRange: string
  recommendationType: string
  scope: string
  evidenceLimits: string
  extracted: string
}

export const REFERENCES: Record<string, Reference> = {
  who_bmi_adult: {
    id: 'who_bmi_adult',
    title: 'Obesity and overweight — Fact sheet',
    authority: 'World Health Organization (WHO)',
    url: 'https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight',
    publishedAt: null,
    reviewedAt: '2026-12-18',
    reviewDueAt: '2027-12-18',
    ageScope: 'adult',
    ageRange: '18 سنة فأكثر',
    recommendationType: 'تصنيف مؤشر كتلة الجسم',
    scope: 'تصنيف سكاني لمؤشر كتلة الجسم للبالغين',
    evidenceLimits:
      'مؤشر كتلة الجسم لا يميّز بين الدهون والعضلات، ولا يعكس توزيع الدهون. ليس تشخيصًا فرديًا.',
    extracted: 'BMI = الوزن(كجم) ÷ الطول(م)². زيادة وزن ≥ 25، سمنة ≥ 30. ونقص الوزن < 18.5.',
  },
  who_growth_5_19: {
    id: 'who_growth_5_19',
    title: 'Growth reference data for 5–19 years',
    authority: 'World Health Organization (WHO) — de Onis et al.',
    url: 'https://www.who.int/tools/growth-reference-data-for-5to19-years',
    publishedAt: '2007',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2027-12-18',
    ageScope: 'child_adolescent',
    ageRange: '5–19 سنة',
    recommendationType: 'مؤشر كتلة الجسم حسب العمر والجنس',
    scope: 'تقييم النمو للأطفال والمراهقين بمنحنيات مرجعية',
    evidenceLimits:
      'يتطلب جداول LMS حسب العمر بالشهر والجنس. أداة فحص وليست تشخيصًا؛ القرار لمختص.',
    extracted:
      'لا تُطبَّق حدود البالغين (25/30) على من هم دون 18. التقييم بالانحراف المعياري (z-score) حسب العمر والجنس.',
  },
  ashwell_whtr_2012: {
    id: 'ashwell_whtr_2012',
    title:
      'Waist-to-height ratio is a better screening tool than waist circumference and BMI for adult cardiometabolic risk factors: systematic review and meta-analysis',
    authority: 'Ashwell M, Gunn P, Gibson S — Obesity Reviews',
    url: 'https://doi.org/10.1111/j.1467-789X.2011.00952.x',
    publishedAt: '2012',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2028-12-18',
    ageScope: 'adult',
    ageRange: 'بالغون',
    recommendationType: 'نسبة الخصر إلى الطول',
    scope: 'فحص مبدئي لخطر توزيع الدهون في منطقة البطن',
    evidenceLimits: 'مؤشر فحص سكاني؛ يعتمد على دقة قياس الخصر. لا يقدّر نسبة الدهون.',
    extracted: 'WHtR = الخصر(سم) ÷ الطول(سم). القيمة 0.5 فأكثر تشير لارتفاع الخطر.',
  },
  acsm_progression_2009: {
    id: 'acsm_progression_2009',
    title: 'Progression Models in Resistance Training for Healthy Adults (Position Stand)',
    authority: 'American College of Sports Medicine (ACSM) — Med Sci Sports Exerc 41(3):687–708',
    url: 'https://doi.org/10.1249/MSS.0b013e3181915670',
    publishedAt: '2009',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2027-12-18',
    ageScope: 'adult',
    ageRange: 'بالغون أصحاء',
    recommendationType: 'المجموعات والتكرارات والراحة وزيادة الحمل',
    scope: 'تصميم برامج المقاومة للمبتدئ والمتوسط والمتقدم',
    evidenceLimits: 'توصيات عامة لبالغين أصحاء؛ لا تراعي الإصابات أو الأمراض. الاستجابة الفردية تختلف.',
    extracted:
      'المبتدئ: 1–3 مجموعات × 8–12 تكرارًا. المتوسط فأعلى: مجموعات متعددة. الراحة 2–3 دقائق للتمارين المركبة الثقيلة و1–2 دقيقة للأخرى. زيادة الحمل 2–10% عندما يتجاوز المتدرب التكرارات المستهدفة.',
  },
  schoenfeld_volume_2017: {
    id: 'schoenfeld_volume_2017',
    title: 'Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis',
    authority: 'Schoenfeld BJ, Ogborn D, Krieger JW — J Sports Sci 35(11):1073–1082',
    url: 'https://doi.org/10.1080/02640414.2016.1210197',
    publishedAt: '2017',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2028-12-18',
    ageScope: 'adult',
    ageRange: 'بالغون',
    recommendationType: 'الحجم الأسبوعي لكل عضلة',
    scope: 'العلاقة بين عدد المجموعات الأسبوعية وتضخم العضلات',
    evidenceLimits: 'تحليل لدراسات قصيرة المدى غالبًا على متدربين شباب؛ الأرقام اتجاهات لا حدود دقيقة.',
    extracted: 'زيادة المجموعات الأسبوعية ترتبط بزيادة أكبر في الحجم العضلي؛ 10 مجموعات فأكثر أسبوعيًا لكل عضلة أفضل من أقل من 5.',
  },
  faigenbaum_youth_2009: {
    id: 'faigenbaum_youth_2009',
    title: 'Youth Resistance Training: Updated Position Statement Paper from the National Strength and Conditioning Association',
    authority: 'Faigenbaum AD et al. — NSCA, J Strength Cond Res 23(5 Suppl):S60–S79',
    url: 'https://doi.org/10.1519/JSC.0b013e31819df407',
    publishedAt: '2009',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2027-12-18',
    ageScope: 'child_adolescent',
    ageRange: 'الأطفال والمراهقون',
    recommendationType: 'تدريب المقاومة للناشئين',
    scope: 'السلامة والجرعة والتدرج في تدريب المقاومة لمن هم دون 18',
    evidenceLimits: 'يشترط إشرافًا مؤهلًا وأسلوب أداء صحيح. لا يغني عن تقييم طبي عند وجود حالة صحية.',
    extracted:
      'البداية: 1–2 مجموعة × 10–15 تكرارًا بحمل خفيف إلى متوسط مع التركيز على الأسلوب، ثم التدرج إلى 1–3 مجموعات × 6–15 تكرارًا. زيادة الحمل تدريجيًا 5–10% عند إتقان الأداء. 2–3 جلسات أسبوعيًا في أيام غير متتالية.',
  },
  who_pa_2020: {
    id: 'who_pa_2020',
    title: 'WHO guidelines on physical activity and sedentary behaviour',
    authority: 'World Health Organization (WHO) — Bull FC et al., Br J Sports Med 54:1451–1462',
    url: 'https://doi.org/10.1136/bjsports-2020-102955',
    publishedAt: '2020',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2027-12-18',
    ageScope: 'all',
    ageRange: '5–17 سنة والبالغون',
    recommendationType: 'النشاط البدني الأسبوعي',
    scope: 'الحد الأدنى من النشاط الهوائي وتقوية العضلات للصحة العامة',
    evidenceLimits: 'توصيات صحية عامة على مستوى السكان، لا خطة تدريب فردية.',
    extracted:
      'البالغون: 150–300 دقيقة نشاط متوسط أسبوعيًا + تقوية العضلات يومين أو أكثر. 5–17 سنة: متوسط 60 دقيقة يوميًا + تقوية العضلات والعظام 3 أيام أسبوعيًا.',
  },
  acsm_guidelines_flex: {
    id: 'acsm_guidelines_flex',
    title: 'Quantity and Quality of Exercise for Developing and Maintaining Cardiorespiratory, Musculoskeletal, and Neuromotor Fitness in Apparently Healthy Adults (Position Stand)',
    authority: 'ACSM — Garber CE et al., Med Sci Sports Exerc 43(7):1334–1359',
    url: 'https://doi.org/10.1249/MSS.0b013e318213fefb',
    publishedAt: '2011',
    reviewedAt: '2026-12-18',
    reviewDueAt: '2027-12-18',
    ageScope: 'adult',
    ageRange: 'بالغون',
    recommendationType: 'تمارين المرونة',
    scope: 'الإطالة الثابتة للعضلات الرئيسية',
    evidenceLimits: 'توصية عامة؛ الإطالة لا تمنع الإصابات بالضرورة.',
    extracted: 'إطالة ثابتة 10–30 ثانية لكل عضلة حتى شد خفيف دون ألم، يومين إلى 3 أيام أسبوعيًا على الأقل.',
  },
  mifflin_1990: {
    id: 'mifflin_1990',
    title: 'A new predictive equation for resting energy expenditure in healthy individuals',
    authority: 'Mifflin MD, St Jeor ST et al. — Am J Clin Nutr 51(2):241–247',
    url: 'https://doi.org/10.1093/ajcn/51.2.241',
    publishedAt: '1990', reviewedAt: '2026-12-18', reviewDueAt: '2028-12-18',
    ageScope: 'adult', ageRange: '19–78 سنة (عينة الدراسة)',
    recommendationType: 'معدل الأيض أثناء الراحة',
    scope: 'تقدير الطاقة أثناء الراحة للبالغين الأصحاء',
    evidenceLimits: 'تقدير سكاني؛ الخطأ الفردي قد يتجاوز ±10%. أقل دقة مع الكتلة العضلية العالية جدًا أو السمنة الشديدة.',
    extracted: 'ذكر: 10×الوزن + 6.25×الطول − 5×العمر + 5. أنثى: 10×الوزن + 6.25×الطول − 5×العمر − 161.',
  },
  iom_dri_energy_2005: {
    id: 'iom_dri_energy_2005',
    title: 'Dietary Reference Intakes for Energy, Carbohydrate, Fiber, Fat, Fatty Acids, Cholesterol, Protein, and Amino Acids',
    authority: 'Institute of Medicine (National Academies) — 2005',
    url: 'https://doi.org/10.17226/10490',
    publishedAt: '2005', reviewedAt: '2026-12-18', reviewDueAt: '2027-12-18',
    ageScope: 'all', ageRange: 'كل الأعمار (معادلات منفصلة حسب العمر)',
    recommendationType: 'الطاقة (EER)، مستوى النشاط PAL، نطاقات المغذيات (AMDR)، احتياج البروتين (RDA)',
    scope: 'المرجع الغذائي الأساسي للطاقة والمغذيات الكبرى',
    evidenceLimits: 'معادلات EER للأطفال مبنية على وزن صحي؛ قد تبالغ في التقدير لذوي الوزن الزائد. القيم للأفراد الأصحاء.',
    extracted: 'EER 9–18 ذكر: 88.5 − 61.9×العمر + PA×(26.7×الوزن + 903×الطول م) + 25؛ أنثى: 135.3 − 30.8×العمر + PA×(10×الوزن + 934×الطول) + 25 (3–8 سنوات: +20). PA ذكر 1.00/1.13/1.26/1.42، أنثى 1.00/1.16/1.31/1.56. PAL: خامل 1.0–1.4، قليل النشاط 1.4–1.6، نشيط 1.6–1.9، نشيط جدًا 1.9–2.5. AMDR بالغين: كربوهيدرات 45–65%، دهون 20–35%، بروتين 10–35%. 4–18 سنة: دهون 25–35%، بروتين 10–30%. RDA بروتين: 0.95 جم/كجم (4–13)، 0.85 (14–18)، 0.8 (بالغ).',
  },
  issn_protein_2017: {
    id: 'issn_protein_2017',
    title: 'International Society of Sports Nutrition Position Stand: protein and exercise',
    authority: 'Jäger R et al. — ISSN, J Int Soc Sports Nutr 14:20',
    url: 'https://doi.org/10.1186/s12970-017-0177-8',
    publishedAt: '2017', reviewedAt: '2026-12-18', reviewDueAt: '2027-12-18',
    ageScope: 'adult', ageRange: 'بالغون يمارسون الرياضة',
    recommendationType: 'البروتين اليومي',
    scope: 'احتياج البروتين للأشخاص النشيطين وبناء العضلات',
    evidenceLimits: 'الدراسات غالبًا على بالغين أصحاء؛ لا ينطبق على أمراض الكلى. أعلى من الحاجة أثناء العجز في السعرات قد يكون مفيدًا.',
    extracted: '1.4–2.0 جم/كجم يوميًا كافٍ لمعظم الممارسين، موزعة على وجبات كل 3–4 ساعات (0.25 جم/كجم أو 20–40 جم لكل وجبة).',
  },
  morton_protein_2018: {
    id: 'morton_protein_2018',
    title: 'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults',
    authority: 'Morton RW et al. — Br J Sports Med 52:376–384',
    url: 'https://doi.org/10.1136/bjsports-2017-097608',
    publishedAt: '2018', reviewedAt: '2026-12-18', reviewDueAt: '2028-12-18',
    ageScope: 'adult', ageRange: 'بالغون أصحاء',
    recommendationType: 'البروتين لبناء العضلات',
    scope: 'أثر البروتين مع تمارين المقاومة',
    evidenceLimits: 'النقطة 1.6 جم/كجم تقدير متوسط؛ فاصل الثقة يمتد حتى ~2.2 جم/كجم.',
    extracted: 'الفائدة للكتلة العضلية تتوقف تقريبًا عند ~1.6 جم/كجم/يوم (حتى 2.2 كحد أعلى معقول).',
  },
  helms_cut_2014: {
    id: 'helms_cut_2014',
    title: 'Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation',
    authority: 'Helms ER, Aragon AA, Fitschen PJ — J Int Soc Sports Nutr 11:20',
    url: 'https://doi.org/10.1186/1550-2783-11-20',
    publishedAt: '2014', reviewedAt: '2026-12-18', reviewDueAt: '2028-12-18',
    ageScope: 'adult', ageRange: 'بالغون متدربون',
    recommendationType: 'معدل خسارة الوزن والبروتين أثناء التنشيف',
    scope: 'التنشيف مع الحفاظ على الكتلة العضلية',
    evidenceLimits: 'موجّه لمتدربين متقدمين؛ الأدلة من دراسات صغيرة.',
    extracted: 'معدل خسارة 0.5–1% من وزن الجسم أسبوعيًا للحفاظ على العضلات؛ بروتين 2.3–3.1 جم/كجم من الكتلة الخالية من الدهون.',
  },
  iraki_bulk_2019: {
    id: 'iraki_bulk_2019',
    title: 'Nutrition Recommendations for Bodybuilders in the Off-Season: A Narrative Review',
    authority: 'Iraki J et al. — Sports 7(7):154',
    url: 'https://doi.org/10.3390/sports7070154',
    publishedAt: '2019', reviewedAt: '2026-12-18', reviewDueAt: '2028-12-18',
    ageScope: 'adult', ageRange: 'بالغون متدربون',
    recommendationType: 'فائض السعرات لبناء العضلات',
    scope: 'مرحلة زيادة الكتلة العضلية',
    evidenceLimits: 'مراجعة سردية؛ المعدل الأمثل يختلف حسب الخبرة.',
    extracted: 'زيادة الوزن 0.25–0.5% أسبوعيًا مع فائض معتدل لتقليل تراكم الدهون.',
  },
  hall_energy_2008: {
    id: 'hall_energy_2008',
    title: 'What is the required energy deficit per unit weight loss?',
    authority: 'Hall KD — Int J Obes 32:573–576',
    url: 'https://doi.org/10.1038/sj.ijo.0803720',
    publishedAt: '2008', reviewedAt: '2026-12-18', reviewDueAt: '2028-12-18',
    ageScope: 'adult', ageRange: 'بالغون',
    recommendationType: 'تحويل فرق السعرات إلى تغير الوزن',
    scope: 'حدود قاعدة 7700 سعرة لكل كيلو',
    evidenceLimits: 'قاعدة 7700 تقريب ثابت؛ التغير الفعلي يتباطأ مع الوقت لتكيّف الجسم.',
    extracted: '~7700 سعرة لكل كجم تقدير تقريبي مقبول للمدى القصير فقط؛ لذا يجب مراجعة الخطة دوريًا حسب الوزن الفعلي.',
  },
  usda_fdc: {
    id: 'usda_fdc',
    title: 'FoodData Central — SR Legacy',
    authority: 'U.S. Department of Agriculture, Agricultural Research Service',
    url: 'https://fdc.nal.usda.gov/',
    publishedAt: '2018', reviewedAt: '2026-12-18', reviewDueAt: '2027-12-18',
    ageScope: 'all', ageRange: 'كل الأعمار',
    recommendationType: 'القيم الغذائية للأطعمة',
    scope: 'السعرات والمغذيات لكل 100 جم',
    evidenceLimits: 'قيم مرجعية متوسطة؛ الطبخ والمنتج والتحضير تغيّر القيم.',
    extracted: 'القيم لكل 100 جم (أُخذت عبر مجموعة TempoLife المفتوحة CC-BY-4.0 من الصفوف ذات المصدر USDA SR Legacy فقط).',
  },
}

export function getReference(id: string): Reference {
  const r = REFERENCES[id]
  if (!r) throw new Error(`Unknown reference: ${id}`)
  return r
}
