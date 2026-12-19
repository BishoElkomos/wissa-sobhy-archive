#!/usr/bin/env node
/**
 * build-archive-v2.js — يبني صفحات التسجيلات وقاعة التسجيلات وصفحات الأشخاص والأماكن والفترات
 * وفهرس البحث search.json وخريطة الموقع sitemap.xml من مصدر واحد: data/recordings.json.
 * التشغيل: node scripts/build-archive-v2.js
 * قواعد: لا يُحذف محتوى قائم، وكل صفحة تسجيل تحتفظ بعنوانها ووصفها كما نشره صاحب القناة.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://abonawessa.pages.dev';

const AR_D = '٠١٢٣٤٥٦٧٨٩';
const arNum = (s) => String(s == null ? '' : s).replace(/[0-9]/g, (d) => AR_D[+d]);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripTags = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const GROUP_META = {
  'قداس سيامة القمص ويصا — ١٩٩١': { kind: 'liturgy', note: 'قداس سيامة القمص ويصا صبحي، منشور على يوتيوب في ثلاث أجزاء.' },
  'قداسات الأعياد': { kind: 'liturgy', note: 'قداسات عيد الميلاد والغطاس وغيرها من الأعياد كما نشرها أصحاب القنوات.' },
  'صلوات القسمة': { kind: 'prayer', note: 'صلوات القسمة التي يقولها الكاهن في القداس، وبعضها بصحبة الدياكون زكريا حكيم.' },
  'اعتراف الأب الكاهن': { kind: 'prayer', note: 'اعتراف الأب الكاهن داخل القداس الإلهي.' },
  'أسبوع الآلام': { kind: 'liturgy', note: 'صلوات أسبوع الآلام: البصخة، والجمعة العظيمة، وأحد الشعانين.' },
  'سبت لعازر والقيامة': { kind: 'liturgy', note: 'قداسات سبت لعازر وتمثيلية القيامة.' },
  'المطرانية والإيبارشية': { kind: 'event', note: 'مناسبات المطرانية والإيبارشية: اليوبيل، والأوبريت، والدفنة، واستقبال الجثمان.' },
  'ظهور إعلامي وإهداءات': { kind: 'media', note: 'مداخلات إعلامية وإهداءات نشرت باسم القمص ويصا.' },
  'الأنبا بقطر': { kind: 'event', note: 'مناسبات مرتبطة بالأنبا بقطر أسقف الإيبارشية الحالي.' },
  'مناسبات وحفلات': { kind: 'event', note: 'كلمات في حفلات ومناسبات.' },
  'ملوي': { kind: 'event', note: 'تسجيل من ملوي (معصرة البلكية)؛ المناسبة (عيد أبي سفين) مذكورة في عنوان التسجيل.' },
  'قراءة السنكسار': { kind: 'prayer', note: 'قراءات السنكسار داخل الكنيسة، مسجّلة في مكانها وتاريخها.' }
};

const PLACES = {
  'tanta': {
    name: 'طنطا', aliases: ['طنطا', 'الحكمة', 'الغربية', 'الملاك ميخائيل', 'tanta'],
    intro: [
      'وُلد القمص ويصا صبحي تادرس — باسم سمير صبحي — في ٤ ديسمبر ١٩٥٦ في منطقة الحكمة بمدينة طنطا، ونشأ في كنيسة الملاك ميخائيل على يد القس سوريال عبده.',
      'أتم تعليمه الثانوي في طنطا، ثم حصل على بكالوريوس التجارة من جامعة طنطا عام ١٩٨٠.',
      'من طنطا أيضًا كان الأنبا أغابيوس، أبوه الروحي ومعلمه؛ فقد انتقلت أسرة الأنبا أغابيوس إلى طنطا وارتبطت بكنيسة السيدة العذراء بالصاغة.',
      'وفي كاتدرائية الملاك ميخائيل بطنطا أُقيم يوبيل القمص ويصا عام ٢٠١٦ بحضور محبيه وآباء إيبارشية طنطا.'
    ],
    related: [['/wissa', 'سيرة القمص ويصا'], ['/agabius', 'الأنبا أغابيوس'], ['/periods/1956-1980', '١٩٥٦–١٩٨٠: النشأة والتعليم']]
  },
  'deir-mawas': {
    name: 'ديرمواس', aliases: ['ديرمواس', 'دير مواس', 'السيدة العذراء مريم', 'deir mawas', 'deirmawas'],
    intro: [
      'ارتبط القمص ويصا بديرمواس منذ عام ١٩٨٨، حين انتقل إليها مع أبيه الروحي ومعلمه الأنبا أغابيوس تمهيدًا للرسامة، وفي العام نفسه سيم الأنبا أغابيوس أسقفًا للإيبارشية.',
      'سُيم كاهنًا في ١١ فبراير ١٩٩١، وبدأ خدمته في الإيبارشية في ٢١ مارس ١٩٩١ بعد أربعين يومًا بدير المحرق.',
      'هو قمص كنيسة السيدة العذراء مريم بديرمواس، وفيها أقيمت مراسم تجليس الأنبا بقطر في ١٩ يونيو ٢٠٢٥، وفيها رسم الأنبا بقطر ستة من آباء الإيبارشية قمامصة في ٢ أغسطس ٢٠٢٥.',
      'ومن ٢٢ يونيو ١٩٩٧ إلى ٥ فبراير ٢٠٢٥ خدم وكيلًا لمطرانية ديرمواس ودلجا.'
    ],
    related: [['/wissa', 'سيرة القمص ويصا'], ['/diocese', 'تاريخ الإيبارشية'], ['/boktor', 'الأنبا بقطر'], ['/periods/1997-2025', '١٩٩٧–٢٠٢٥: القمصية والوكالة']]
  },
  'khatatba': {
    name: 'الخطاطبة',
    aliases: ['الخطاطبة', 'الخطاطبه', 'khatatba', 'khatatbah', 'السادات'],
    intro: [
      'الخطاطبة مدينة في محافظة المنوفية، وتتبع مركز السادات. وفيها دير الشهيد العظيم مارجرجس الروماني (دير مارجرجس العامر بالخطاطبة).',
      'في ١٧ ديسمبر ٢٠٢٦ سُجّل في الدير تسجيل للقمص ويصا صبحي تادرس وهو يقرأ سنكسار ٨ كيهك ١٧٤٣، والتسجيل محفوظ في الأرشيف بصفحته.'
    ],
    related: [['/wissa', 'سيرة القمص ويصا'], ['/recordings/', 'قاعة التسجيلات'], ['/places/', 'كل الأماكن']]
  },
  'dalga': {
    name: 'دلجا', aliases: ['دلجا', 'دلجة', 'dalga'],
    intro: [
      'دلجا هي الشطر الثاني في اسم الإيبارشية؛ تعود جذورها إلى عصور قديمة، وذُكرت في كتب الجغرافيين والمؤرخين، وكانت مع ديرمواس مرتبطة بكرسي ديروط وصنبو وقسقام قبل تقسيمه.',
      'تأسست الإيبارشية المستقلة عام ١٩٨٦، وسيم الأنبا أغابيوس أسقفًا عليها في ١٣ نوفمبر ١٩٨٨.',
      'خدم القمص ويصا في الإيبارشية التي تضم دلجا وقراها، وترتبط بها مناسبات كنسية موثقة مثل عيد الأنبا أبرآم بدلجا.'
    ],
    related: [['/diocese', 'تاريخ الإيبارشية'], ['/periods/1988-1991', '١٩٨٨–١٩٩١: الانتقال إلى ديرمواس']]
  },
  'mallawi': {
    name: 'ملوي', aliases: ['ملوي', 'ملوى', 'البلكية', 'المعصرة', 'mallawi'],
    intro: [
      'ملوي مدينة في محافظة المنيا. التسجيل الوحيد المرتبط بها في الأرشيف هو عشية عيد الشهيد أبي سفين من كنيسته بمعصرة ملوي، نشره صاحب القناة في ١٤ ديسمبر ٢٠١٩، وعنوانه يذكر القمص ويصا صبحي.',
      'العنوان يذكر المناسبة (عيد أبي سفين) والمكان (كنيسته بمعصرة ملوي)، ولا يذكر الوصف المنشور تفاصيل أخرى عن الزيارة؛ فلم تُضف الصفحة شيئًا غير ذلك.'
    ],
    related: [['/wissa', 'سيرة القمص ويصا'], ['/periods/1997-2025', '١٩٩٧–٢٠٢٥: القمصية ووكالة المطرانية']]
  },
  'muharraq': {
    name: 'دير المحرق', aliases: ['المحرق', 'دير المحرق', 'دير السيدة العذراء بالمحرق', 'muharraq'],
    intro: [
      'بعد سيامته الكهنوتية في ١١ فبراير ١٩٩١ قضى القمص ويصا فترة روحية بدير السيدة العذراء بالمحرق.',
      'وفي ١ مارس ١٩٩١ ترأس هناك قداس استلام الذبيحة، ثم عاد في ٢١ مارس ١٩٩١ ليبدأ خدمته في ديرمواس ودلجا.'
    ],
    related: [['/wissa', 'سيرة القمص ويصا'], ['/periods/1991-1997', '١٩٩١–١٩٩٧: الكهنوت الأول']]
  }
};

const PLACE_TIMELINE = {
  'tanta': [
    ['٤ ديسمبر ١٩٥٦', 'ميلاد سمير صبحي في منطقة الحكمة بمدينة طنطا، في تذكار استشهاد القديس مرقوريوس أبي سيفين.'],
    ['الطفولة والصبا', 'النشأة في كنيسة الملاك ميخائيل بطنطا على يد القس سوريال عبده.'],
    ['١٩٨٠', 'التخرج في كلية التجارة بجامعة طنطا.'],
    ['٢٠١٦', 'يوبيله في كاتدرائية الملاك ميخائيل بطنطا بحضور محبيه وآباء إيبارشية طنطا.']
  ],
  'deir-mawas': [
    ['١٩٨٨', 'الانتقال إلى ديرمواس مع الأنبا أغابيوس تمهيدًا للرسامة، وفي العام نفسه سيم الأنبا أغابيوس أسقفًا للإيبارشية.'],
    ['١١ فبراير ١٩٩١', 'السيامة الكهنوتية بكنيسة السيدة العذراء مريم بديرمواس.'],
    ['٢١ مارس ١٩٩١', 'بداية الخدمة في الإيبارشية بعد أربعين يومًا بدير المحرق.'],
    ['٢٢ يونيو ١٩٩٧', 'الترقية إلى رتبة القمص وبداية وكالة المطرانية.'],
    ['٥ فبراير ٢٠٢٥', 'انتهاء الوكالة بعد نياحة الأنبا أغابيوس.'],
    ['١٩ يونيو ٢٠٢٥', 'تجليس الأنبا بقطر أسقفًا للإيبارشية بكنيسة السيدة العذراء مريم بديرمواس.'],
    ['٢ أغسطس ٢٠٢٥', 'رسم الأنبا بقطر ستة من آباء الإيبارشية قمامصة.']
  ],
  'dalga': [
    ['١٩٨٦', 'تأسيس الإيبارشية المستقلة.'],
    ['١٣ نوفمبر ١٩٨٨', 'سيامة الأنبا أغابيوس أسقفًا على الإيبارشية.'],
    ['خدمة اليوم', 'دلجا شطر الإيبارشية الثاني، وترتبط بها مناسبات كنسية موثقة مثل عيد الأنبا أبرآم بدلجا.']
  ],
  'mallawi': [
    ['١٤ ديسمبر ٢٠١٩', 'نشر تسجيل عشية عيد أبي سفين من كنيسته بمعصرة ملوي على قناة Smile Sense Photography، والعنوان يذكر القمص ويصا صبحي.']
  ],
  'muharraq': [
    ['بعد ١١ فبراير ١٩٩١', 'فترة روحية بدير السيدة العذراء بالمحرق بعد السيامة الكهنوتية.'],
    ['١ مارس ١٩٩١', 'قداس استلام الذبيحة بدير المحرق.'],
    ['٢١ مارس ١٩٩١', 'العودة إلى ديرمواس ودلجا لبداية الخدمة.']
  ]
};

const PERIODS = [
  { slug: '1956-1980', name: '١٩٥٦–١٩٨٠: النشأة والتعليم في طنطا', from: 1956, to: 1980,
    facts: ['وُلد سمير صبحي في ٤ ديسمبر ١٩٥٦ في منطقة الحكمة بطنطا، في تذكار استشهاد القديس مرقوريوس أبي سيفين.',
            'نشأ في كنيسة الملاك ميخائيل بطنطا على يد القس سوريال عبده.',
            'أتم تعليمه الثانوي في طنطا، وتخرج في كلية التجارة بجامعة طنطا عام ١٩٨٠.'],
    related: [['/places/tanta', 'طنطا'], ['/wissa', 'السيرة الكاملة']] },
  { slug: '1980-1988', name: '١٩٨٠–١٩٨٨: بين التخرج والخدمة', from: 1980, to: 1988,
    facts: ['بعد التخرج ارتبط بالخدمة والتربية الكنسية والافتقاد والخلوات قبل السيامة.'],
    related: [['/wissa', 'السيرة الكاملة'], ['/periods/1988-1991', '١٩٨٨–١٩٩١: الانتقال إلى ديرمواس']] },
  { slug: '1988-1991', name: '١٩٨٨–١٩٩١: الانتقال إلى ديرمواس والاستعداد للكهنوت', from: 1988, to: 1991,
    facts: ['في ١٩٨٨ انتقل إلى ديرمواس ليخدم مع معلمه الأنبا أغابيوس تمهيدًا للرسامة، وفي العام نفسه سيم الأنبا أغابيوس أسقفًا للإيبارشية.',
            'في ٣ يناير ١٩٩١ تمت خطوبته من كارولين مكرم غالي، وفي ١٠ فبراير ١٩٩١ تزوجا.',
            'في ١١ فبراير ١٩٩١ رُسم كاهنًا باسم القس ويصا صبحي بوضع يد الأنبا أغابيوس والأنبا توماس مطران القوصية.'],
    related: [['/places/deir-mawas', 'ديرمواس'], ['/agabius', 'الأنبا أغابيوس']] },
  { slug: '1991-1997', name: '١٩٩١–١٩٩٧: الكهنوت الأول', from: 1991, to: 1997,
    facts: ['في ١ مارس ١٩٩١ ترأس قداس استلام الذبيحة بدير السيدة العذراء بالمحرق، وفي ٢١ مارس ١٩٩١ عاد ليبدأ خدمته في ديرمواس ودلجا.',
            'تنسب صدى البلد (٢٠٢٦) إلى خدمته تأسيس مكتب التوثيق والزواج بالمطرانية.',
            'في ٢٢ يونيو ١٩٩٧ رُقي إلى رتبة القمص، ويبدأ من هذا التاريخ تاريخ وكالة المطرانية.'],
    related: [['/places/muharraq', 'دير المحرق'], ['/places/deir-mawas', 'ديرمواس']] },
  { slug: '1997-2025', name: '١٩٩٧–٢٠٢٥: القمصية ووكالة المطرانية', from: 1997, to: 2025,
    facts: ['خدم وكيلًا لمطرانية ديرمواس ودلجا من ٢٢ يونيو ١٩٩٧ إلى ٥ فبراير ٢٠٢٥، أي ثمانية وعشرين عامًا.',
            'في ٢٠١٦ أُقيم يوبيله في كاتدرائية الملاك ميخائيل بطنطا بحضور محبيه وآباء إيبارشية طنطا.',
            'رقد الأنبا أغابيوس في الرب في ٤ فبراير ٢٠٢٥، وانتهت الوكالة في ٥ فبراير ٢٠٢٥.'],
    related: [['/agabius', 'الأنبا أغابيوس'], ['/diocese', 'تاريخ الإيبارشية'], ['/places/tanta', 'طنطا']] },
  { slug: '2025-now', name: '٢٠٢٥–الآن: بعد نياحة الأنبا أغابيوس', from: 2025, to: 2100,
    facts: ['في ١ يونيو ٢٠٢٥ سام قداسة البابا تواضروس الثاني الأنبا بقطر أسقفًا لإيبارشية ديرمواس ودلجا.',
            'في ١٩ يونيو ٢٠٢٥ ترأس الأنبا ديمتريوس صلوات التجليس بكنيسة السيدة العذراء مريم بديرمواس، وفي ٢ أغسطس ٢٠٢٥ رسم الأنبا بقطر ستة من آباء الإيبارشية قمامصة.',
            'في ٥ أكتوبر ٢٠٢٥ شارك القمص ويصا في استقبال وفد المنظمة العالمية لخريجي الأزهر بالمنيا بالمطرانية.',
            'في أبريل ٢٠٢٦ احتفلت مطرانية ديرمواس بمرور ٣٥ عامًا على سيامته.'],
    related: [['/boktor', 'الأنبا بقطر'], ['/diocese', 'تاريخ الإيبارشية']] }
];

const PEOPLE = {
  'wissa': { name: 'القمص ويصا صبحي تادرس', url: '/wissa', role: 'صاحب الأرشيف — قمص كنيسة السيدة العذراء مريم بديرمواس',
    aliases: ['القمص ويصا', 'ابونا ويصا', 'أبونا ويصا', 'سمير صبحي', 'ويصا صبحي', 'ويصا صبحي تادرس', 'القمص ويصا صبحي', 'ويصا صبحى', 'وِيصا',
      'wissa sobhy', 'wissa sobhi', 'wessa sobhy', 'wisa sobhy', 'abouna wissa', 'fr wissa', 'father wissa', 'wissa sobhy tadros', 'bishoy elkomos archive'] },
  'agabius': { name: 'المتنيح الأنبا أغابيوس', url: '/agabius', role: 'أسقف ثم مطران ديرمواس ودلجا ١٩٨٨–٢٠٢٥، وأبو القمص ويصا الروحي',
    aliases: ['الأنبا أغابيوس', 'اغابيوس', 'أغابيوس', 'ميشيل نصيف', 'مطران ديرمواس', 'anba agapios', 'agapios', 'abba agapios'] },
  'boktor': { name: 'الأنبا بقطر', url: '/boktor', role: 'أسقف إيبارشية ديرمواس ودلجا منذ ١ يونيو ٢٠٢٥',
    aliases: ['بقطر', 'دانيال الجورجي', 'أسقف ديرمواس', 'anba boktor', 'boktor'] },
  'tomas': { name: 'الأنبا توماس', url: null, role: 'مطران القوصية ومير، شارك الأنبا أغابيوس في وضع اليد عند سيامة القمص ويصا كاهنًا في ١١ فبراير ١٩٩١',
    aliases: ['الأنبا توماس', 'انبا توماس', 'مطران القوصية', 'الأنبا توماس مطران القوصية ومير', 'anba thomas', 'thomas qusiya'] },
  'zakaria': { name: 'الدياكون زكريا حكيم', url: null, role: 'دياكون يظهر مع القمص ويصا في صلوات القسمة والرشومات',
    aliases: ['زكريا حكيم', 'الدياكون زكريا', 'zakaria hakim'] }
};

// ---------- تجهيز السجل ----------
const AR2LAT = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String(AR_D.indexOf(d)));
const PLACE_KEYS = [['الخطاطبة', 'khatatba'], ['ديرمواس', 'deir-mawas'], ['دلجا', 'dalga'], ['طنطا', 'tanta'], ['ملوي', 'mallawi'], ['ملوى', 'mallawi'], ['المحرق', 'muharraq']];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function enrich(r) {
  const t = r.title || '';
  const g = GROUP_META[r.group] || { kind: 'event', note: '' };
  const out = Object.assign({}, r);
  out.kind = g.kind;
  out.groupNote = g.note;
  // سنة المناسبة من العنوان أو من اسم المجموعة
  let ev = null;
  const m = AR2LAT(t).match(/(19\d{2}|20\d{2})/);
  if (m) ev = +m[1];
  else { const gm = AR2LAT(r.group || '').match(/(19\d{2}|20\d{2})/); if (gm) ev = +gm[1]; }
  out.eventYear = ev;
  out.yearFromTitle = !!m;
  out.year = ev || (r.publishedAt ? +r.publishedAt.slice(0, 4) : null);
  // المكان من العنوان فقط
  let place = null;
  for (const [key, slug] of PLACE_KEYS) if (t.indexOf(key) > -1) { place = slug; break; }
  out.placeSlug = place;
  out.place = place ? PLACES[place].name : null;
  out.placeFromTitle = !!place;
  // الأشخاص
  const ppl = ['wissa'];
  const scan = t + ' ' + String(r.descriptionSource || r.description || '').split('## Transcript')[0];
  if (/أغابيوس|اغابيوس/.test(scan)) ppl.push('agabius');
  if (/بقطر/.test(scan)) ppl.push('boktor');
  if (/توماس/.test(scan)) ppl.push('tomas');
  if (/زكريا/.test(scan)) ppl.push('zakaria');
  out.people = ppl;
  // الفترة
  const per = out.year ? PERIODS.find((p) => out.year >= p.from && out.year < p.to) : null;
  out.periodSlug = per ? per.slug : null;
  // التاريخ المعروض
  if (r.publishedAt) {
    const [y, mo, d] = r.publishedAt.split('-').map(Number);
    if (y && mo && d) out.publishedLabel = arNum(d) + ' ' + MONTHS[mo - 1] + ' ' + arNum(y);
  }
  return out;
}

// ---------- قشرة الموقع ----------
function shell() {
  const html = fs.readFileSync(path.join(SITE, 'about.html'), 'utf8');
  const mainStart = html.indexOf('<main');
  const mainEnd = html.indexOf('</main>');
  const navStart = html.indexOf('<header class="top">');
  const menuStart = html.indexOf('<div class="menu"');
  const navEnd = menuStart > -1 ? html.indexOf('</div>', menuStart) + 6 : html.indexOf('</header>', navStart) + 9;
  return {
    head: html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>')),
    header: html.slice(navStart, navEnd),
    footer: html.slice(mainEnd + 7, html.indexOf('</body>'))
  };
}
const plural = (n) => (n === 1 ? 'تسجيل واحد' : n === 2 ? 'تسجيلين' : (n >= 3 && n <= 10 ? 'تسجيلات' : 'تسجيلًا'));
const clip = (s, n) => { const t = String(s || ''); if (t.length <= n) return t; const c = t.slice(0, n); const k = c.lastIndexOf(' '); return (k > n * 0.6 ? c.slice(0, k) : c) + '…'; };

function headFor(sh, o) {
  let head = sh.head
    .replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(o.title) + ' | أرشيف القمص ويصا صبحي تادرس</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(o.desc) + '">')
    .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + o.url + '">')
    .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*/g, '')
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(o.title) + '">')
    .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(o.desc) + '">');
  if (!/og:url/.test(head)) head += '<meta property="og:url" content="' + o.url + '">';
  else head = head.replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + o.url + '">');
  head = head.replace(/<!-- sd:start[\s\S]*?<!-- sd:end -->\s*/, '');
  return head;
}

function page(sh, o) {
  const pth = String(o.url || '').replace(ORIGIN, '') || '/';
  const header = sh.header.replace(/ class="on"/g, '').replace(new RegExp('<a href="' + pth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'), '<a href="' + pth + '" class="on"');
  const ld = o.ld ? o.ld.map((x) => '<script type="application/ld+json">' + JSON.stringify(x) + '</script>').join('\n') : '';
  return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>' + headFor(sh, o) + ld + '\n</head>\n<body>\n<div class="arch-site" dir="rtl" lang="ar">\n'
    + header + '\n<main>' + o.main + '</main>' + sh.footer + '\n<script src="/js/site.js"></script>\n</div>\n</body></html>\n';
}

function crumbs(items) {
  return '<div class="wrap"><nav class="crumbs" aria-label="مسار الصفحة">' +
    items.map((x, i) => (i === items.length - 1 ? '<span>' + esc(x[0]) + '</span>' : '<a href="' + x[1] + '">' + esc(x[0]) + '</a> <span>/</span> ')).join('') +
    '</nav></div>';
}

// ---------- صفحة تسجيل ----------
function recPage(rec, all, sh) {
  const url = ORIGIN + '/recordings/' + rec.id;
  const cleanDesc = (t) => String(t || '').split('## Transcript')[0].split('Transcript')[0].replace(/\s+/g, ' ').trim();
  const desc = clip(cleanDesc(rec.descriptionSource || rec.description) || (rec.title + ' — تسجيل من قنوات الناشرين على يوتيوب، محفوظ في أرشيف القمص ويصا صبحي تادرس.'), 600);
  const meta = [];
  if (rec.eventYear && !rec.hideEventYear) meta.push('<span>سنة المناسبة: ' + arNum(rec.eventYear) + (rec.yearFromTitle ? '' : ' <em class="src-note">(من اسم المجموعة)</em>') + '</span>');
  if (rec.publishedLabel) meta.push('<span>نُشر على يوتيوب: ' + rec.publishedLabel + '</span>');
  if (rec.date) { const [dy, dm, dd] = String(rec.date).split('-').map(Number); if (dy && dm && dd) meta.push('<span>تاريخ التسجيل: ' + arNum(dd) + ' ' + MONTHS[dm - 1] + ' ' + arNum(dy) + '</span>'); }
  if (rec.channel) meta.push('<span>القناة: ' + esc(rec.channel) + '</span>');
  if (rec.church) meta.push('<span>المكان: <a href="/places/' + rec.placeSlug + '">' + esc(rec.church) + '</a></span>');
  else if (rec.place) meta.push('<span>المكان: <a href="/places/' + rec.placeSlug + '">' + esc(rec.place) + '</a>' + (rec.placeFromTitle && rec.placeSource !== 'provided' ? ' <em class="src-note">(من العنوان)</em>' : '') + '</span>');
  if (rec.duration) meta.push('<span>' + esc(rec.duration) + '</span>');

  const links = [];
  for (const p of rec.people) { const P = PEOPLE[p]; if (P) links.push('<li>' + (P.url ? '<a href="' + P.url + '">' + esc(P.name) + '</a>' : '<span>' + esc(P.name) + '</span>') + ' — ' + esc(P.role) + '</li>'); }
  if (rec.placeSlug) links.push('<li><a href="/places/' + rec.placeSlug + '">' + esc(rec.place) + '</a> — مكان مرتبط بهذا التسجيل</li>');
  if (rec.periodSlug) { const P = PERIODS.find((x) => x.slug === rec.periodSlug); if (P) links.push('<li><a href="/periods/' + P.slug + '">' + esc(P.name) + '</a> — الفترة التي يقع فيها</li>'); }
  links.push('<li><a href="/recordings?group=' + encodeURIComponent(rec.group) + '">' + esc(rec.group) + '</a> — كل تسجيلات هذه المجموعة</li>');

  const related = all.filter((r) => r.group === rec.group && r.id !== rec.id).slice(0, 5);
  const thumbOk = rec.thumbnail && fs.existsSync(path.join(SITE, rec.thumbnail.replace(/^\//, '')));

  const main = crumbs([['الرئيسية', '/'], ['الصور والتسجيلات', '/media'], ['قاعة التسجيلات', '/recordings/'], [rec.title, null]]) +
    '<section class="block" id="rec"><div class="wrap">' +
    '<p class="kicker"><a href="/recordings?group=' + encodeURIComponent(rec.group) + '">' + esc(rec.group) + '</a></p>' +
    '<h1>' + esc(rec.title) + '</h1>' +
    '<div class="rec-meta">' + meta.join('') + '</div>' +
    (rec.provider === 'drive'
      ? '<div class="player" style="max-width:420px;aspect-ratio:9/16"><iframe src="https://drive.google.com/file/d/' + esc(rec.driveId) + '/preview" title="' + esc(rec.title) + '" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>'
      : '<div class="player" data-yt="' + esc(rec.youtubeId) + '">' +
        (thumbOk ? '<img src="' + esc(rec.thumbnail) + '" alt="' + esc(rec.title) + '" width="1280" height="720">' : '') +
        '<button type="button" class="play" aria-label="تشغيل التسجيل">▶ تشغيل</button></div>') +
    '<p class="rec-desc">' + esc(desc) + '</p>' +
    (rec.descriptionSource ? '<p class="rec-src">الوصف أعلاه بقلم الناشر على يوتيوب، ولم يُحرَّر.</p>' : '') +
    ((rec.copies && rec.copies.length) ? '<h2>نسخ أخرى من نفس التسجيل</h2><ul class="rec-related">' + rec.copies.map(function (c) { return '<li><a href="' + esc(c.url) + '" rel="noopener">نسخة على قناة ' + esc(c.channel) + ' ↗</a></li>'; }).join('') + '</ul>' : '') +
    '<ul class="rec-links"><li><a href="' + esc(rec.url) + '" rel="noopener">' + (rec.provider === 'drive' ? 'فتح التسجيل على درايف ↗' : 'فتح التسجيل على يوتيوب ↗') + '</a></li>' +
    '<li><a href="/recordings/">قاعة التسجيلات</a></li><li><a href="/media">الصور والتسجيلات</a></li></ul>' +
    '<h2>مرتبط في الأرشيف</h2><ul class="rec-related">' + links.join('') + '</ul>' +
    (rec.parts && rec.parts.length ? '<h2>أجزاء هذا القداس</h2><p class="src-note">هذا هو التسجيل الكامل في ملف واحد. الأجزاء الثلاثة منشورة منفصلة كما نشرها صاحب القناة في ٢٠١٧، وكل جزء محفوظ في الأرشيف بصفحته.</p><ul class="rec-related">' +
      rec.parts.map((pid) => { const pr = all.find((x) => x.id === pid); return pr ? '<li><a href="/recordings/' + pr.id + '">' + esc(pr.title) + '</a></li>' : ''; }).join('') + '</ul>' : '') +
    (rec.fullVersion ? '<h2>النسخة الكاملة</h2><p class="src-note">هذا جزء من قداس منشور في الأرشيف أيضًا بنسخة كاملة واحدة.</p><ul class="rec-related"><li><a href="/recordings/' + esc(rec.fullVersion) + '">التسجيل الكامل لقداس السيامة</a></li></ul>' : '') +
    (related.length ? '<h2>تسجيلات أخرى من «' + esc(rec.group) + '»</h2><ul class="rec-related">' + related.map((r) => '<li><a href="/recordings/' + r.id + '">' + esc(r.title) + '</a></li>').join('') + '</ul>' : '') +
    '</div></section>';

  const ld = [{
    '@context': 'https://schema.org', '@type': 'VideoObject', '@id': url + '#video', name: rec.title, description: desc,
    url, embedUrl: rec.provider === 'drive' ? 'https://drive.google.com/file/d/' + rec.driveId + '/preview' : 'https://www.youtube-nocookie.com/embed/' + rec.youtubeId, contentUrl: rec.url,
    thumbnailUrl: rec.thumbnail ? ORIGIN + rec.thumbnail : undefined,
    uploadDate: rec.date || rec.publishedAt || undefined,
    isPartOf: { '@type': 'CollectionPage', '@id': ORIGIN + '/recordings/#collection' },
    about: { '@id': ORIGIN + '/wissa#person' }
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'قاعة التسجيلات', item: ORIGIN + '/recordings' },
      { '@type': 'ListItem', position: 3, name: rec.title, item: url }]
  }];
  return page(sh, { title: rec.title, desc: desc.slice(0, 180), url, main, ld });
}

// فهرس بالمناسبات: كل مجموعة وعددها ورابطها المفلتر
function indexBlock(recs) {
  const byGroup = {};
  recs.forEach((r) => { byGroup[r.group] = (byGroup[r.group] || 0) + 1; });
  const rows = Object.keys(byGroup).sort((a, b) => byGroup[b] - byGroup[a] || a.localeCompare(b))
    .map((g) => '<li><a href="/recordings?group=' + encodeURIComponent(g) + '">' + esc(g) + '</a> <span class="src-note">' + arNum(byGroup[g]) + ' ' + plural(byGroup[g]) + '</span></li>').join('');
  return '<h2>فهرس بالمناسبات</h2><p class="src-note">التسجيلات مجمّعة كما صنّفها ناشرها، والعدد أمام كل مجموعة.</p><ul class="rec-related">' + rows + '</ul>';
}

// ---------- قاعة التسجيلات ----------
function hall(recs, sh) {
  const years = [...new Set(recs.map((r) => r.year).filter(Boolean))].sort((a, b) => b - a);
  const places = [...new Set(recs.map((r) => r.placeSlug).filter(Boolean))];
  const people = [...new Set(recs.flatMap((r) => r.people))].filter((p) => PEOPLE[p]);
  const kinds = [['liturgy', 'قداسات'], ['prayer', 'صلوات وقسمة'], ['event', 'مناسبات'], ['media', 'إعلام']];
  const chip = (kind, value, label, on) => '<button class="hall-chip' + (on ? ' on' : '') + '" data-kind="' + kind + '" data-value="' + esc(value) + '">' + esc(label) + '</button>';
  const row = (kind, label, list) => list.length ? '<div class="hall-filter"><span class="hall-label">' + label + '</span>' + chip(kind, '', 'الكل', true) + list.join('') + '</div>' : '';
  const cards = recs.map((r) => {
    const bits = [];
    if (r.year) bits.push(arNum(r.year));
    if (r.place) bits.push(r.place);
    if (r.duration) bits.push(r.duration);
    return '<a class="hall-card" href="/recordings/' + esc(r.id) + '" data-year="' + esc(r.year || '') + '" data-place="' + esc(r.placeSlug || '') +
      '" data-person="' + esc(r.people.join(' ')) + '" data-kindv="' + esc(r.kind) + '" data-group="' + esc(r.group) + '">' +
      '<span class="hall-title">' + esc(r.title) + '</span><span class="hall-meta">' + esc(bits.join(' · ')) + '</span></a>';
  }).join('\n');

  const main = crumbs([['الرئيسية', '/'], ['قاعة التسجيلات', null]]) +
    '<section class="block" id="hall"><div class="wrap"><p class="kicker">التسجيلات</p><h1>قاعة التسجيلات</h1>' +
    '<p class="lede">' + arNum(recs.length) + ' تسجيلًا، كل واحد له صفحة مستقلة بمشغله وبياناته من مصدره. الفلترة بالسنة والمكان والشخص ونوع التسجيل، والحساب يبدأ من سنة المناسبة كما وردت في العنوان.</p>' +
    row('year', 'السنة', years.map((y) => chip('year', String(y), arNum(y), false))) +
    row('place', 'المكان', places.map((p) => chip('place', p, PLACES[p].name, false))) +
    row('person', 'الشخص', people.map((p) => chip('person', p, PEOPLE[p].name, false))) +
    row('kindv', 'النوع', kinds.map((k) => chip('kindv', k[0], k[1], false))) +
    '<div class="hall-grid">' + cards + '</div><p class="hall-empty" hidden>لا تسجيلات بهذه الفلاتر.</p>' +
    indexBlock(recs) +
    '<h2>خرائط الأرشيف</h2><ul class="rec-related"><li><a href="/people">الأشخاص</a> — من يظهر في الأرشيف ومن له صفحة فيه</li>' +
    '<li><a href="/places/">الأماكن</a> — طنطا وديرمواس ودلجا ودير المحرق</li>' +
    '<li><a href="/periods/">الفترات</a> — ست فترات من ١٩٥٦ إلى اليوم</li></ul>' +
    '</div></section>';

  const js = '<script>(function(){var st={year:"",place:"",person:"",kindv:""};' +
    'var cards=[].slice.call(document.querySelectorAll(".hall-card"));var q=new URLSearchParams(location.search);' +
    '["year","place","person","kindv"].forEach(function(k){var v=q.get(k);if(!v)return;st[k]=v;' +
    'document.querySelectorAll(".hall-chip").forEach(function(x){if(x.dataset.kind===k&&x.dataset.value===v)x.classList.add("on");});});' +
    'if(q.get("group")){cards.forEach(function(c){c.dataset.groupq=c.dataset.group;});}' +
    'function apply(){var n=0;cards.forEach(function(c){var ok=(!st.year||c.dataset.year===st.year)&&(!st.place||c.dataset.place===st.place)&&' +
    '(!st.person||(" "+c.dataset.person+" ").indexOf(" "+st.person+" ")>-1)&&(!st.kindv||c.dataset.kindv===st.kindv);c.hidden=!ok;if(ok)n++;});' +
    'var e=document.querySelector(".hall-empty");if(e)e.hidden=n>0;}' +
    'document.querySelectorAll(".hall-chip").forEach(function(b){b.addEventListener("click",function(){st[b.dataset.kind]=b.dataset.value;' +
    'document.querySelectorAll(".hall-chip").forEach(function(x){if(x.dataset.kind===b.dataset.kind)x.classList.toggle("on",x===b);});apply();});});' +
    'var g=q.get("group");if(g){document.querySelectorAll(".hall-chip").forEach(function(x){if(x.dataset.kind==="year")x.classList.remove("on");});' +
    'cards.forEach(function(c){c.hidden=c.dataset.group!==g;});var e=document.querySelector(".hall-empty");if(e)e.hidden=true;}' +
    'else{apply();}})();</script>';

  const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': ORIGIN + '/recordings/#collection',
    name: 'قاعة التسجيلات', url: ORIGIN + '/recordings/', inLanguage: 'ar',
    about: { '@id': ORIGIN + '/wissa#person' },
    hasPart: recs.map((r) => ({ '@type': 'VideoObject', name: r.title, url: ORIGIN + '/recordings/' + r.id })) }];
  return page(sh, { title: 'قاعة التسجيلات', desc: 'كل تسجيلات القمص ويصا صبحي في الأرشيف: ' + arNum(recs.length) + ' تسجيلًا، كل واحد بصفحة ومشغل وبيانات من مصدره، مع فلترة بالسنة والمكان والشخص.',
    url: ORIGIN + '/recordings/', main: main + js, ld });
}

// ---------- صفحات الأشخاص ----------
function peopleHub(recs, sh) {
  const cards = Object.keys(PEOPLE).map((k) => {
    const P = PEOPLE[k];
    const mine = recs.filter((r) => r.people.indexOf(k) > -1);
    const n = mine.length;
    const few = mine.slice(0, 4).map((r) => '<li><a href="/recordings/' + r.id + '">' + esc(r.title) + '</a>' +
      (r.year ? ' <span class="src-note">' + arNum(r.year) + '</span>' : '') + '</li>').join('');
    return '<article class="rel-card"><h3>' + (P.url ? '<a href="' + P.url + '">' + esc(P.name) + '</a>' : esc(P.name)) + '</h3>' +
      '<p>' + esc(P.role) + '</p><p class="src-note">' + (n ? 'يظهر في ' + arNum(n) + ' ' + plural(n) + ' في الأرشيف' : 'لا تسجيل باسمه في الأرشيف بعد') + '</p>' +
      (n ? '<ul class="rec-related">' + few + '</ul>' : '') +
      (n ? '<p class="src-note"><a href="/recordings/?person=' + k + '">' + (n > 4 ? 'و' + arNum(n - 4) + ' غيرها — ' : '') + 'كل التسجيلات المرتبطة به</a></p>' : '') +
      '</article>';
  }).join('');
  const main = crumbs([['الرئيسية', '/'], ['الأشخاص', null]]) +
    '<section class="block"><div class="wrap"><p class="kicker">خرائط الأرشيف</p><h1>الأشخاص</h1>' +
    '<p class="lede">لكل شخص في الأرشيف صفحة تجمع ما وُثق عنه وما يرتبط به من تسجيلات وصور. هذه هي الصفحات المتاحة الآن، ومن يظهر في التسجيلات بلا صفحة مستقلة يُذكر باسمه في صفحة التسجيل.</p>' +
    '<div class="rel-grid">' + cards + '</div>' +
    '<h2>الأماكن والفترات</h2><ul class="rec-related"><li><a href="/places/">الأماكن</a></li><li><a href="/periods/">الفترات</a></li><li><a href="/recordings/">قاعة التسجيلات</a></li></ul>' +
    '</div></section>';
  return page(sh, { title: 'الأشخاص', desc: 'الأشخاص الذين يحفظ الأرشيف سيرتهم وما يرتبط بهم من تسجيلات: القمص ويصا صبحي، والأنبا أغابيوس، والأنبا بقطر.',
    url: ORIGIN + '/people', main });
}

// ---------- صفحات الأماكن ----------
function placePage(slug, recs, sh) {
  const P = PLACES[slug];
  const rs = recs.filter((r) => r.placeSlug === slug);
  const card = (r) => '<a class="hall-card" href="/recordings/' + r.id + '"><span class="hall-title">' + esc(r.title) + '</span><span class="hall-meta">' + esc([r.year ? arNum(r.year) : '', r.place || '', r.duration || ''].filter(Boolean).join(' · ')) + '</span></a>';
  const list = rs.length
    ? '<div class="hall-grid">' + rs.map(card).join('') + '</div>'
    : '<p>لا تسجيل في الأرشيف يحمل هذا المكان في عنوانه بعد.</p>';
  const words = [P.name].concat(P.aliases || []);
  const descRs = recs.filter((r) => {
    if (r.placeSlug === slug) return false;
    const scan = [r.title, String(r.descriptionSource || r.description || '').split('## Transcript')[0]].join(' ');
    return words.some((w) => w.length > 2 && scan.indexOf(w) > -1);
  }).slice(0, 10);
  const descList = descRs.length
    ? '<p class="src-note">تسجيلات لا يحمل عنوانها اسم المكان، لكن وصف الناشر على يوتيوب يذكره. النسبة هنا لوصف الناشر، لا لاستنتاج من الأرشيف.</p><div class="hall-grid">' + descRs.map(card).join('') + '</div>'
    : '';
  const tl = (PLACE_TIMELINE[slug] || []).map((x) => '<div class="tl"><span class="tl-date">' + esc(x[0]) + '</span><div><p class="tl-note">' + esc(x[1]) + '</p></div></div>').join('');
  const main = crumbs([['الرئيسية', '/'], ['الأماكن', '/places/'], [P.name, null]]) +
    '<section class="block"><div class="wrap"><p class="kicker">مكان في الأرشيف</p><h1>' + esc(P.name) + '</h1>' +
    P.intro.map((p) => '<p>' + esc(p) + '</p>').join('') +
    (tl ? '<h2>محطات في هذا المكان</h2><div class="timeline">' + tl + '</div>' : '') +
    '<h2>التسجيلات المرتبطة</h2>' + list +
    (rs.length ? '<p class="src-note"><a href="/recordings/?place=' + slug + '">كل تسجيلات المكان في القاعة</a></p>' : '') +
    (descList ? '<h2>يذكرها وصف الناشر</h2>' + descList : '') +
    '<h2>صفحات مرتبطة</h2><ul class="rec-related">' + P.related.map((x) => '<li><a href="' + x[0] + '">' + esc(x[1]) + '</a></li>').join('') + '</ul>' +
    '<h2>مصادر هذه الصفحة</h2><ul class="src-list"><li>صفحة السيرة في هذا الأرشيف — <a href="/wissa">/wissa</a></li><li>صفحة تاريخ الإيبارشية — <a href="/diocese">/diocese</a></li><li>قائمة المراجع الكاملة — <a href="/sources">/sources</a></li></ul>' +
    '</div></section>';
  return page(sh, { title: P.name, desc: P.name + ' في أرشيف القمص ويصا صبحي تادرس: ما وثقه الأرشيف عن هذا المكان والتسجيلات المرتبطة به.',
    url: ORIGIN + '/places/' + slug, main });
}

function placesHub(recs, sh) {
  const cards = Object.keys(PLACES).map((k) => {
    const P = PLACES[k];
    const n = recs.filter((r) => r.placeSlug === k).length;
    return '<article class="rel-card"><h3><a href="/places/' + k + '">' + esc(P.name) + '</a></h3><p>' + esc(P.intro[0].slice(0, 150)) + '…</p>' +
      '<p class="src-note">' + (n ? arNum(n) + ' ' + plural(n) + ' مرتبطة بهذا المكان' : 'لا تسجيل مرتبط بعد') + '</p>' +
      (n ? '<p class="src-note"><a href="/recordings/?place=' + k + '">تسجيلات المكان في القاعة</a></p>' : '') + '</article>';
  }).join('');
  const main = crumbs([['الرئيسية', '/'], ['الأماكن', null]]) +
    '<section class="block"><div class="wrap"><p class="kicker">خرائط الأرشيف</p><h1>الأماكن</h1>' +
    '<p class="lede">الأماكن التي تحمل جزءًا من السيرة: طنطا المولد والنشأة، وديرمواس الخدمة والوكالة، ودلجا شطر الإيبارشية الثاني، ودير المحرق حيث بدأ الكهنوت.</p>' +
    '<div class="rel-grid">' + cards + '</div></div></section>';
  return page(sh, { title: 'الأماكن', desc: 'أماكن الأرشيف: طنطا، ديرمواس، دلجا، دير المحرق — وما يرتبط بكل مكان من تسجيلات ووثائق.',
    url: ORIGIN + '/places/', main });
}

// ---------- صفحات الفترات ----------
function periodPage(p, recs, sh) {
  const rs = recs.filter((r) => r.periodSlug === p.slug);
  const list = rs.length
    ? '<div class="hall-grid">' + rs.map((r) => '<a class="hall-card" href="/recordings/' + r.id + '"><span class="hall-title">' + esc(r.title) + '</span><span class="hall-meta">' + esc([r.year ? arNum(r.year) : '', r.place || '', r.duration || ''].filter(Boolean).join(' · ')) + '</span></a>').join('') + '</div>'
    : '<p>لا تسجيل في الأرشيف يقع في هذه الفترة بعد؛ تُضاف التسجيلات حين يُعرف تاريخها من مصدرها.</p>';
  const main = crumbs([['الرئيسية', '/'], ['الفترات', '/periods/'], [p.name, null]]) +
    '<section class="block"><div class="wrap"><p class="kicker">فترة من السيرة</p><h1>' + esc(p.name) + '</h1>' +
    '<ul class="src-list">' + p.facts.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
    '<h2>التسجيلات في هذه الفترة</h2>' + list +
    '<h2>صفحات مرتبطة</h2><ul class="rec-related">' + p.related.map((x) => '<li><a href="' + x[0] + '">' + esc(x[1]) + '</a></li>').join('') + '</ul>' +
    '<h2>مصادر هذه الصفحة</h2><ul class="src-list"><li>صفحة السيرة في هذا الأرشيف — <a href="/wissa">/wissa</a></li><li>قائمة المراجع الكاملة — <a href="/sources">/sources</a></li></ul>' +
    '</div></section>';
  return page(sh, { title: p.name, desc: p.name + ' — من فترات سيرة القمص ويصا صبحي في أرشيفه الرقمي.',
    url: ORIGIN + '/periods/' + p.slug, main });
}

function periodsHub(recs, sh) {
  const rows = PERIODS.map((p) => {
    const n = recs.filter((r) => r.periodSlug === p.slug).length;
    return '<div class="tl"><span class="tl-date">' + esc(p.name.split(':')[0]) + '</span><div><p class="tl-title"><a href="/periods/' + p.slug + '">' + esc(p.name.split(':').slice(1).join(':').trim()) + '</a></p>' +
      '<p class="tl-note">' + (n ? arNum(n) + ' ' + plural(n) + ' في هذه الفترة' : 'لا تسجيلات بعد') + '</p></div></div>';
  }).join('');
  const main = crumbs([['الرئيسية', '/'], ['الفترات', null]]) +
    '<section class="block"><div class="wrap"><p class="kicker">خرائط الأرشيف</p><h1>الفترات</h1>' +
    '<p class="lede">ست فترات تقرأ بها السيرة والتسجيلات معًا: من الميلاد في طنطا ١٩٥٦ إلى خدمة اليوم. كل تسجيل يُنسب إلى فترته من سنة المناسبة في عنوانه.</p>' +
    '<div class="timeline">' + rows + '</div></div></section>';
  return page(sh, { title: 'الفترات', desc: 'فترات سيرة القمص ويصا صبحي الست، وما يرتبط بكل فترة من تسجيلات وصور ووثائق.',
    url: ORIGIN + '/periods/', main });
}

// ---------- مفاتيح البحث: أسماء وأماكن ومناسبات وسنوات ----------
const GROUP_KEYS = {
  'قداسات الأعياد': 'قداس قداسات عيد الأعياد الميلاد المجيد الغطاس الختان عرس قانا الجليل الصلح ليتورجية القداس الإلهي الغريغوري الباسيلي',
  'صلوات القسمة': 'قسمة القسمة صلوات قسمة للآب قسمة للأبن الرشومات طلبة الصوم الكبير يونان صوم الميلاد',
  'اعتراف الأب الكاهن': 'اعتراف الأب الكاهن الإيمان قانون الإيمان داخل القداس',
  'أسبوع الآلام': 'أسبوع الآلام البصخة الجمعة العظيمة قطع الساعات الشعانين الزيتونة',
  'سبت لعازر والقيامة': 'سبت لعازر سبت الفرح القيامة تمثيلية قصة سوسنة العفيفة',
  'المطرانية والإيبارشية': 'مطرانية إيبارشية يوبيل أوبريت دفنة تجليس حكاية إيبارشية الكرسي',
  'ظهور إعلامي وإهداءات': 'مداخلة إعلام قناة لوجوس ترنيمة إهداء ظهور تلفزيون',
  'مناسبات وحفلات': 'حفلة مناسبة كلمة مؤتمر خريجين أسرة',
  'قداس سيامة القمص ويصا — ١٩٩١': 'سيامة رسامة كهنوت قداس السيامة وضع اليد ١٩٩١',
  'الأنبا بقطر': 'تجليس أسقف إيبارشية الأنبا بقطر'
};
const GLOBAL_KEYS = 'تسجيل تسجيلات فيديو فيلم مقطع مشاهدة يوتيوب قناة قداس ليتورجية عظة موعظة كلمة تأمل تعليم ترنيمة مديح تسبحة قسمة سيامة رسامة كهنوت قمصية وكيل مطرانية يوبيل عيد فضة كاهن قمص دياكون';
const FEAST_KEYS = [
  ['الميلاد', 'عيد الميلاد المجيد الكريسماس'], ['الغطاس', 'عيد الغطاس أبيفانيا'], ['الختان', 'عيد الختان'],
  ['قيامة', 'عيد القيامة الفصح'], ['الصعود', 'عيد الصعود'], ['العنصرة', 'عيد العنصرة'], ['الشعانين', 'أحد الشعانين'],
  ['الجمعة العظيمة', 'الجمعة العظيمة الصلب'], ['البصخة', 'البصخة'], ['يونان', 'صوم يونان'], ['الصوم الكبير', 'الصوم الكبير الأربعين'],
  ['صوم الميلاد', 'صوم الميلاد'], ['قانا', 'عرس قانا الجليل'], ['لعازر', 'سبت لعازر'], ['سوسنة', 'سوسنة العفيفة'],
  ['تجليس', 'تجليس'], ['يوبيل', 'يوبيل عيد فضة'], ['سيامة', 'سيامة رسامة'], ['القيامة', 'تمثيلية القيامة']
];
const EXTRA_PLACE_WORDS = [
  ['حدائق القبة', 'حدائق القبه القبة الملاك البحري'], ['المنيا', 'المنيا المنياوي مغاغة بني مزار'], ['القوصية', 'القوصية قوصية مير'],
  ['القاهرة', 'القاهرة القاهره العاصمة'], ['أسيوط', 'اسيوط أسيوط'], ['ديروط', 'ديروط'], ['سانت ماري', 'سانت ماري مدرسة'],
  ['العباسية', 'العباسية العباسيه'], ['المقطم', 'المقطم']
];
// ---------- فهرس البحث ----------
const ALIASES = {
  '/wissa': 'القمص ويصا صبحي تادرس سمير صبحي ابونا ويصا القمص ويصا ويسا كاهن ديرمواس wissa sobhy tadros',
  '/agabius': 'الأنبا أغابيوس اغابيوس ميشيل نصيف عبدالله أسقف مطران ديرمواس agapios',
  '/boktor': 'الأنبا بقطر بقطر دانيال الجورجي أسقف ديرمواس boktor',
  '/diocese': 'ايبارشية ديرمواس ودلجا مطرانية الكرسي ديروط صنبو قسقام تاريخ',
  '/media': 'صور تسجيلات البوم فيديو ألبومات',
  '/documents': 'وثائق مستندات سيامة قمصية يوبيل',
  '/recordings': 'تسجيلات قاعة فيديو يوتيوب قداسات عظات قسمة',
  '/people': 'أشخاص خرائط',
  '/places': 'أماكن خرائط',
  '/periods': 'فترات زمنية خط زمني',
  '/people': 'أشخاص خرائط القمص ويصا الأنبا أغابيوس الأنبا بقطر الدياكون زكريا حكيم الأنبا توماس people'
};
function norm(s) {
  return String(s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(AR_D.indexOf(d)))
    .replace(/\s+/g, ' ').trim().toLowerCase();
}
function cleanUrl(file) {
  let u = '/' + file.replace(/\\/g, '/');
  if (u === '/index.html') u = '/';
  else if (u.endsWith('/index.html')) u = u.slice(0, -11) + '/';
  else if (u.endsWith('.html')) u = u.slice(0, -5);
  return u;
}
function parsePage(file, rel) {
  const html = fs.readFileSync(path.join(SITE, rel), 'utf8');
  const out = [];
  const isEn = rel.startsWith('en/');
  const tm = html.match(/<title>([\s\S]*?)<\/title>/);
  const ms = html.indexOf('<main');
  const me = html.indexOf('</main>');
  const main = ms > -1 && me > ms ? html.slice(ms, me) : '';
  const url = cleanUrl(rel);
  const alias = ALIASES[url] || '';
  const h1m = main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const pageTitle = h1m ? stripTags(h1m[1]) : (tm ? stripTags(tm[1]).split('|')[0].replace(/\s*—\s*The Father Wissa Archive\s*/,'').trim() : cleanUrl(rel));
  const lede = main.match(/<p class="lede"[^>]*>([\s\S]*?)<\/p>/);
  out.push({ t: pageTitle, p: url, a: '', k: 'page', x: stripTags((lede ? lede[1] : '') || (h1m ? h1m[1] : '')).slice(0, 300),
    n: norm([pageTitle, h1m ? stripTags(h1m[1]) : '', stripTags(main).slice(0, 1400), alias].join(' ')), y: '', pl: '' });
  const h2s = [...main.matchAll(/<h2([^>]*)>([\s\S]*?)<\/h2>/g)];
  h2s.forEach((m, i) => {
    const idm = m[1].match(/id="([^"]+)"/);
    const start = m.index + m[0].length;
    const end = i + 1 < h2s.length ? h2s[i + 1].index : main.length;
    const body = stripTags(main.slice(start, end)).slice(0, 420);
    const head = stripTags(m[2]);
    if (!body && !head) return;
    out.push({ t: pageTitle + ' — ' + head, p: url, a: idm ? idm[1] : '', k: 'page', x: body,
      n: norm(head + ' ' + body + ' ' + alias), y: '', pl: '' });
  });
  return out;
}
function parsePhotos() {
  const html = fs.readFileSync(path.join(SITE, 'media.html'), 'utf8');
  const out = [];
  const re = /<figure[^>]*>([\s\S]*?)<\/figure>/g;
  let m;
  while ((m = re.exec(html))) {
    const img = m[1].match(/<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)"/);
    const cap = m[1].match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/);
    if (!img) continue;
    const t = stripTags(cap ? cap[1] : '') || stripTags(img[2]) || 'صورة من الأرشيف';
    out.push({ t: 'صورة: ' + t, p: '/media', a: '', k: 'photo', x: stripTags(img[2]) || '', n: norm(t + ' ' + stripTags(img[2]) + ' صورة ألبوم photos'), y: '', pl: '' });
  }
  return out;
}
function parseDocs() {
  const html = fs.readFileSync(path.join(SITE, 'documents.html'), 'utf8');
  const out = [];
  const re = /<article class="doc">([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(html))) {
    const h = m[1].match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
    const p = m[1].match(/<p[^>]*>([\s\S]*?)<\/p>/);
    if (!h) continue;
    const t = stripTags(h[1]);
    out.push({ t: 'وثيقة: ' + t, p: '/documents', a: 'docs', k: 'doc', x: stripTags(p ? p[1] : ''), n: norm(t + ' ' + stripTags(p ? p[1] : '') + ' وثيقة مستند'), y: '', pl: '' });
  }
  return out;
}
function buildSearch(recs) {
  const idx = [];
  const arFiles = fs.readdirSync(SITE).filter((f) => f.endsWith('.html') && f !== '404.html');
  for (const f of arFiles) idx.push(...parsePage(f, f));
  const enFiles = fs.readdirSync(path.join(SITE, 'en')).filter((f) => f.endsWith('.html'));
  for (const f of enFiles) idx.push(...parsePage(f, 'en/' + f));
  for (const sub of ['recordings/index.html', 'places/index.html', 'periods/index.html']) {
    if (fs.existsSync(path.join(SITE, sub))) idx.push(...parsePage(sub, sub));
  }
  idx.push(...parsePhotos());
  idx.push(...parseDocs());
  for (const r of recs) {
    const scanT = [r.title, String(r.descriptionSource || r.description || '').split('## Transcript')[0]].join(' ');
    const feast = FEAST_KEYS.filter((f) => scanT.indexOf(f[0]) > -1).map((f) => f[1]).join(' ');
    const extraPlaces = EXTRA_PLACE_WORDS.filter((f) => scanT.indexOf(f[0]) > -1).map((f) => f[1]).join(' ');
    const peopleWords = r.people.map((p) => PEOPLE[p] ? PEOPLE[p].name + ' ' + (PEOPLE[p].aliases || []).join(' ') : '').join(' ');
    const descExcerpt = stripTags(String(r.descriptionSource || r.description || '').split('## Transcript')[0]).slice(0, 320);
    const keys = [r.title, r.group, r.place || '', r.eventYear || '', r.publishedAt || '', r.duration || '',
      r.channel || '', r.people.join(' '), peopleWords, GROUP_KEYS[r.group] || '', feast, extraPlaces, descExcerpt, 'تسجيل فيديو يوتيوب'];
    const xline = [r.group, r.place, r.eventYear ? String(r.eventYear) : '', r.duration || ''].filter(Boolean).join(' · ');
    const entry = { t: r.title, p: '/recordings/' + r.id, a: '', k: 'rec', x: xline,
      n: norm(keys.join(' ')), y: r.year ? String(r.year) : '', pl: r.placeSlug || '', pe: r.people };
    idx.push(entry);
    // مدخل إنجليزي: العناوين عربية، لكن الأسماء والمفاتيح اللاتينية تجعله يُوجد من بحث /en/search
    idx.push(Object.assign({}, entry, { l: 'en',
      n: norm([keys.join(' '), 'recording video youtube liturgy mass sermon hymn archive coptic church deir mawas'].join(' ')) }));
  }
  for (const k of Object.keys(PLACES)) if (fs.existsSync(path.join(SITE, 'places', k + '.html'))) idx.push(...parsePage('places/' + k + '.html', 'places/' + k + '.html'));
  for (const pp of PERIODS) if (fs.existsSync(path.join(SITE, 'periods', pp.slug + '.html'))) idx.push(...parsePage('periods/' + pp.slug + '.html', 'periods/' + pp.slug + '.html'));
  idx.push(...parsePage('people.html', 'people.html'));
  fs.writeFileSync(path.join(SITE, 'search.json'), JSON.stringify(idx));
  return idx.length;
}

// ---------- خريطة الموقع ----------
function buildSitemap() {
  const urls = [];
  const walk = (dir, prefix) => {
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isDirectory()) { if (f !== 'photos' && f !== 'css' && f !== 'js' && f !== 'fonts') walk(full, prefix + f + '/'); continue; }
      if (!f.endsWith('.html') || f === '404.html') continue;
      urls.push(cleanUrl(prefix + f));
    }
  };
  walk(SITE, '');
  const today = new Date().toISOString().slice(0, 10);
  const body = urls.sort().map((u) => '  <url><loc>' + ORIGIN + (u === '/' ? '/' : u) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n');
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + '\n</urlset>\n');
  return urls.length;
}

// ---------- تذييل الصفحات: روابط الخرائط ----------
function dedupeFooter(html) {
  return html.replace(/<h4>([^<]+)<\/h4>([\s\S]*?)(<\/div>)/g, (m, head, body, close) => {
    const seen = new Set();
    const cleaned = body.replace(/<a href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g, (a, href) => {
      if (seen.has(href)) return '';
      seen.add(href);
      return a;
    });
    return '<h4>' + head + '</h4>' + cleaned + close;
  });
}
function patchFooters() {
  let n = 0;
  const patch = (file) => {
    let html = fs.readFileSync(file, 'utf8');
    const before = html;
    html = dedupeFooter(html);
    html = html.replace(/(<h4>الأشخاص<\/h4>)([\s\S]*?)(<\/div>)/, (m, a, b, c) => {
      if (b.indexOf('href="/people"') > -1) return m;
      return a + b + '<a href="/people">كل الأشخاص</a>' + c;
    });
    html = html.replace(/(<h4>الغرف<\/h4>)([\s\S]*?)(<\/div>)/, (m, a, b, c) => {
      if (b.indexOf('href="/recordings/"') > -1) return m;
      return a + b + '<a href="/recordings/">قاعة التسجيلات</a>' + c;
    });
    html = html.replace(/(<h4>المراجع<\/h4>)([\s\S]*?)(<\/div>)/, (m, a, b, c) => {
      let extra = '';
      if (b.indexOf('href="/places/"') === -1) extra += '<a href="/places/">الأماكن</a>';
      if (b.indexOf('href="/periods/"') === -1) extra += '<a href="/periods/">الفترات</a>';
      return a + b + extra + c;
    });
    if (html !== before) { fs.writeFileSync(file, html); n++; }
  };
  for (const f of fs.readdirSync(SITE)) if (f.endsWith('.html')) patch(path.join(SITE, f));
  for (const f of fs.readdirSync(path.join(SITE, 'recordings'))) if (f.endsWith('.html')) patch(path.join(SITE, 'recordings', f));
  return n;
}

// ---------- إشعار القاعة على صفحة الصور والتسجيلات ----------
function patchMediaNote(recs) {
  const n = recs.length;
  const ar = '<p id="rec-hall-note">وفي <a href="/recordings/">قاعة التسجيلات</a> اليوم ' + arNum(n) + ' تسجيلًا، كل واحد بصفحة مستقلة ومشغله وبياناته من مصدره.</p>';
  const en = '<p id="rec-hall-note">The <a href="/recordings/">recordings hall</a> now holds ' + n + ' recordings, each with its own page, player and source data.</p>';
  const patch = (file, note, marker) => {
    if (!fs.existsSync(file)) return 0;
    let html = fs.readFileSync(file, 'utf8');
    const before = html;
    if (html.indexOf('id="rec-hall-note"') > -1) {
      html = html.replace(/<p id="rec-hall-note">[\s\S]*?<\/p>/, note);
    } else {
      const i = html.indexOf(marker);
      if (i === -1) return 0;
      const end = html.indexOf('</p>', i);
      if (end === -1) return 0;
      html = html.slice(0, end + 4) + '\n' + note + html.slice(end + 4);
    }
    if (html !== before) { fs.writeFileSync(file, html); return 1; }
    return 0;
  };
  return patch(path.join(SITE, 'media.html'), ar, 'ما يغطيه القسم') + patch(path.join(SITE, 'media.html'), ar, 'ما يغطيه هذا القسم') +
         patch(path.join(SITE, 'en', 'media.html'), en, 'What this section covers');
}

// ---------- تنفيذ ----------
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'recordings.json'), 'utf8'));
const recs = raw.items.map(enrich).sort((a, b) => (b.year || 0) - (a.year || 0) || a.title.localeCompare(b.title));
fs.writeFileSync(path.join(ROOT, 'data', 'recordings.json'),
  JSON.stringify({ version: raw.version || '2.0', generated: new Date().toISOString().slice(0, 10), count: recs.length, items: raw.items }, null, 1) + '\n');

const patched = patchFooters() + patchMediaNote(recs);
const sh = shell();
fs.mkdirSync(path.join(SITE, 'recordings'), { recursive: true });
for (const r of recs) fs.writeFileSync(path.join(SITE, 'recordings', r.id + '.html'), recPage(r, recs, sh));
fs.writeFileSync(path.join(SITE, 'recordings', 'index.html'), hall(recs, sh));

fs.mkdirSync(path.join(SITE, 'places'), { recursive: true });
fs.mkdirSync(path.join(SITE, 'periods'), { recursive: true });
fs.writeFileSync(path.join(SITE, 'people.html'), peopleHub(recs, sh));
fs.writeFileSync(path.join(SITE, 'places', 'index.html'), placesHub(recs, sh));
fs.writeFileSync(path.join(SITE, 'periods', 'index.html'), periodsHub(recs, sh));
for (const k of Object.keys(PLACES)) fs.writeFileSync(path.join(SITE, 'places', k + '.html'), placePage(k, recs, sh));
for (const p of PERIODS) fs.writeFileSync(path.join(SITE, 'periods', p.slug + '.html'), periodPage(p, recs, sh));

const nSearch = buildSearch(recs);
const nUrls = buildSitemap();
console.log('تسجيلات:', recs.length, '| صفحات تسجيل مكتوبة:', recs.length, '| صفحات أماكن:', Object.keys(PLACES).length, '| فترات:', PERIODS.length,
  '| تذييلات معدّلة:', patched, '| مدخلات البحث:', nSearch, '| روابط الخريطة:', nUrls);
