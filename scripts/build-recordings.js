#!/usr/bin/env node
/**
 * يبني سجل تسجيلات موحّد (data/recordings.json) من صفحة site/media.html الحالية،
 * ثم يولّد صفحة لكل تسجيل في site/recordings/<slug>.html بنفس قشرة الموقع.
 *
 * التشغيل: node scripts/build-recordings.js
 * (Cloudflare Pages ينشر site/ كما هي، فالصفحات المولّدة تُرفع في الكوميت.)
 *
 * قواعد البيانات: لا نضيف تاريخًا أو مكانًا غير موجود في المصدر.
 * المكان يُستنتج من العنوان فقط ويُعلَّم placeFromTitle: true.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://abonawessa.pages.dev';
const DATA_OUT = path.join(ROOT, 'data', 'recordings.json');
const PAGES_DIR = path.join(SITE, 'recordings');

const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
const toLatin = (s) => String(s || '').replace(/[٠-٩]/g, (d) => AR_DIGITS[d]);

function stripTags(s) {
  return String(s || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/↗/g, '').replace(/\s+/g, ' ').trim();
}
function slugify(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'recording';
}

// ---------- 1) استخراج التسجيلات من media.html ----------
function extractFromMedia(html) {
  const out = [];
  const re = /<div class="ms">([\s\S]*?)<\/div><\/div>/g;
  let m;
  let group = null;
  let lastIndex = 0;
  while ((m = re.exec(html)) !== null) {
    // آخر <h3> قبل هذا الصف (خارج ms) هو عنوان المجموعة
    const before = html.slice(0, m.index);
    const heads = [...before.matchAll(/<h3>([\s\S]*?)<\/h3>/g)];
    const candidate = heads.length ? stripTags(heads[heads.length - 1][1]) : null;
    // عناوين المجموعات في الصفحة تأتي قبل الصفوف مباشرة داخل <section>
    if (candidate) group = candidate;

    const block = m[1];
    const link = block.match(/href="(https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11}))"/);
    if (!link) continue;
    const id = link[2];
    let title = stripTags((block.match(/<a [^>]*>([\s\S]*?)<\/a>/) || [, ''])[1]);
    title = title.split(' - Channel:')[0].replace(/\s*-\s*Published:.*$/, '').replace(/\s*-\s*Duration:.*$/, '').trim();
    const meta = stripTags((block.match(/<time>([\s\S]*?)<\/time>/) || [, ''])[1]);
    const desc = stripTags((block.match(/<p>([\s\S]*?)<\/p>/) || [, ''])[1]);
    const thumb = (block.match(/src="(\/photos\/[^"]+)"/) || [, ''])[1];
    out.push({
      id: 'yt-' + id,
      youtubeId: id,
      title,
      group: group || 'تسجيلات',
      duration: meta.replace(/^يوتيوب\s*·\s*/, '').replace(/^يوتيوب/, '').trim() || null,
      description: desc || null,
      thumbnail: thumb || null,
      url: link[1],
      date: null,
      place: null,
      placeFromTitle: false,
      sourceId: null
    });
    lastIndex = m.index + m[0].length;
  }
  return out;
}

// ---------- 2) استنتاج المكان من العنوان (معلَّم) ----------
const PLACES = [
  { key: 'ديرمواس', label: 'ديرمواس' },
  { key: 'دلجا', label: 'دلجا' },
  { key: 'طنطا', label: 'طنطا' },
  { key: 'المحرق', label: 'دير المحرق' }
];
function inferPlace(rec) {
  if (rec.place) return;
  const hay = (rec.title || '') + ' ' + (rec.group || '');
  for (const p of PLACES) {
    if (hay.includes(p.key)) { rec.place = p.label; rec.placeFromTitle = true; return; }
  }
}

// ---------- 3) قشرة الصفحة من صفحة قائمة ----------
function shell(file) {
  const html = fs.readFileSync(path.join(SITE, file), 'utf8');
  const headStart = html.indexOf('<head>');
  const mainStart = html.indexOf('<main');
  const firstSection = html.indexOf('<section', mainStart);
  const mainEnd = html.indexOf('</main>');
  const footEnd = html.indexOf('</body>');
  return {
    head: html.slice(html.indexOf('<head>') + '<head>'.length, mainStart),
    header: html.slice(mainStart, html.indexOf('</header>', mainStart) + '</header>'.length),
    footer: html.slice(mainEnd + '</main>'.length, footEnd)
  };
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function recordPage(rec, all, sh) {
  const slug = rec.id;
  const url = ORIGIN + '/recordings/' + slug;
  const title = rec.title;
  const desc = rec.descriptionSource || rec.description || (title + ' — تسجيل من قنوات الناشرين على يوتيوب، محفوظ في أرشيف القمص ويصا صبحي تادرس.');
  const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const ARD = '٠١٢٣٤٥٦٧٨٩';
  const arNum = (n) => String(n).replace(/[0-9]/g, (d) => ARD[+d]);
  let publishedLabel = null;
  if (rec.publishedAt) {
    const [y, mo, d] = rec.publishedAt.split('-').map(Number);
    if (y && mo && d) publishedLabel = arNum(d) + ' ' + MONTHS[mo - 1] + ' ' + arNum(y);
  }
  const metaBits = [];
  if (rec.date) metaBits.push('<span>' + esc(rec.date) + '</span>');
  if (publishedLabel) metaBits.push('<span>نُشر على يوتيوب: ' + publishedLabel + '</span>');
  if (rec.channel) metaBits.push('<span>القناة: ' + esc(rec.channel) + '</span>');
  if (rec.place) metaBits.push('<span>' + esc(rec.place) + (rec.placeFromTitle ? ' <em class="src-note">(من العنوان)</em>' : '') + '</span>');
  if (rec.duration) metaBits.push('<span>' + esc(rec.duration) + '</span>');

  const related = all.filter(r => r.group === rec.group && r.id !== rec.id).slice(0, 4);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': url + '#video',
    name: title,
    description: desc,
    url,
    embedUrl: 'https://www.youtube-nocookie.com/embed/' + rec.youtubeId,
    contentUrl: rec.url,
    thumbnailUrl: rec.thumbnail ? ORIGIN + rec.thumbnail : undefined,
    isPartOf: { '@type': 'CollectionPage', '@id': ORIGIN + '/media#collection' },
    about: { '@id': ORIGIN + '/wissa#person' }
  };
  const bc = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'الصور والتسجيلات', item: ORIGIN + '/media' },
      { '@type': 'ListItem', position: 3, name: title, item: url }
    ]
  };

  // رأس الصفحة: نعيد استخدام القشرة ونستبدل العنوان والوصف والكانونيكال
  let head = sh.head
    .replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + ' | أرشيف القمص ويصا صبحي تادرس</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(desc.slice(0, 180)) + '">')
    .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + url + '">')
    .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*/g, '')
    .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + url + '">')
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(title) + '">')
    .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(desc.slice(0, 180)) + '">');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>${head}<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script type="application/ld+json">${JSON.stringify(bc)}</script>
</head>
<body>
<div class="arch-site">
<div class="wrap"><nav class="crumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> <span>/</span> <a href="/media">الصور والتسجيلات</a> <span>/</span> <span>${esc(title)}</span></nav></div>
<section class="block" id="rec">
  <div class="wrap">
    <p class="kicker">${esc(rec.group)}</p>
    <h1>${esc(title)}</h1>
    <div class="rec-meta">${metaBits.join('')}</div>
    <div class="player" data-yt="${esc(rec.youtubeId)}">
      ${rec.thumbnail && fs.existsSync(path.join(SITE, rec.thumbnail.replace(/^\//, ''))) ? `<img src="${esc(rec.thumbnail)}" alt="${esc(title)}" width="1280" height="720">` : ''}
      <button type="button" class="play" aria-label="تشغيل التسجيل">▶ تشغيل</button>
    </div>
    <p class="rec-desc">${esc(desc)}</p>
    ${rec.descriptionSource ? '<p class="rec-src">الوصف أعلاه بقلم الناشر على يوتيوب، ولم يُحرَّر.</p>' : ''}
    <ul class="rec-links">
      <li><a href="${esc(rec.url)}" rel="noopener">فتح التسجيل على يوتيوب ↗</a></li>
      <li><a href="/media">كل التسجيلات في الأرشيف</a></li>
    </ul>
    ${related.length ? `<h2>تسجيلات أخرى من «${esc(rec.group)}»</h2><ul class="rec-related">${related.map(r => `<li><a href="/recordings/${r.id}">${esc(r.title)}</a></li>`).join('')}</ul>` : ''}
  </div>
</section>
${sh.footer}
</div>
<script>
(function(){
  var box=document.querySelector('.player'); if(!box) return;
  var btn=box.querySelector('.play'); if(!btn) return;
  btn.addEventListener('click',function(){
    var id=box.getAttribute('data-yt');
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
    f.title='مشغل التسجيل'; f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'; f.allowFullscreen=true;
    f.setAttribute('loading','lazy'); box.innerHTML=''; box.appendChild(f); box.classList.add('playing');
  });
})();
</script>
</body></html>`;
}

// ---------- ربط صفحة كل تسجيل من قائمة media ----------
function patchMediaLinks() {
  const file = path.join(SITE, 'media.html');
  let html = fs.readFileSync(file, 'utf8');
  let added = 0;
  html = html.replace(/<div class="ms">([\s\S]*?)<\/div><\/div>/g, (row) => {
    const m = row.match(/youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/);
    if (!m) return row;
    const id = m[1];
    if (row.includes('/recordings/yt-' + id)) return row;
    const link = '<p class="rec-link"><a href="/recordings/yt-' + id + '">صفحة التسجيل ←</a></p>';
    added++;
    return row.replace(/<\/div><\/div>$/, link + '</div></div>');
  });
  if (added) fs.writeFileSync(file, html);
  return added;
}

// ---------- قسم إضافي في media للتسجيلات اللي لسه مش في القائمة ----------
function appendMissingSection(all) {
  const file = path.join(SITE, 'media.html');
  let html = fs.readFileSync(file, 'utf8');
  // أزل أي قسم مولّد سابقًا ثم أعد بناءه
  html = html.replace(/<section class="block" id="more-recordings">[\s\S]*?<\/section>\n?/, '');
  const present = new Set([...html.matchAll(/youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/g)].map(m => m[1]));
  const missing = all.filter(r => !present.has(r.youtubeId));
  if (!missing.length) return 0;
  const rows = missing.map(r => {
    const bits = [];
    if (r.publishedAt) bits.push(r.publishedAt);
    if (r.duration && /^[0-9٠-٩]+\s*(س|د|ث)/.test(r.duration)) bits.push(r.duration);
    const uniq = [...new Set(bits)];
    const thumbOk = r.thumbnail && fs.existsSync(path.join(SITE, r.thumbnail.replace(/^\//, '')));
    return '<div class="ms">' + (thumbOk ? '<img class="ms-thumb" src="' + esc(r.thumbnail) + '" alt="" loading="lazy">' : '') +
      '<div class="ms-body"><time>' + esc(uniq.join(' · ') || 'يوتيوب') + '</time>' +
      '<h3><a href="/recordings/' + esc(r.id) + '">' + esc(r.title) + '</a></h3>' +
      '<p class="rec-link"><a href="' + esc(r.url) + '" rel="noopener">على يوتيوب ↗</a></p></div></div>';
  }).join('\n');
  const section = '<section class="block" id="more-recordings"><div class="wrap">' +
    '<p class="kicker">قناة Smile Sense Photography</p><h2>تسجيلات أخرى في الأرشيف</h2>' +
    '<p>كل تسجيل له صفحة مستقلة فيها مشغله وبياناته من مصدره.</p>' + rows + '</div></section>';
  html = html.replace('</main>', section + '\n</main>');
  fs.writeFileSync(file, html);
  return missing.length;
}


// ---------- قاعة التسجيلات: كل التسجيلات مع فلتر السنة والمكان ----------
function buildHall(all) {
  const years = [...new Set(all.map(r => (r.publishedAt || '').slice(0, 4)).filter(Boolean))].sort();
  const places = [...new Set(all.map(r => r.place).filter(Boolean))];
  const chips = (list, kind, label) => list.length
    ? '<div class="hall-filter"><span class="hall-label">' + label + '</span>' +
      '<button class="hall-chip on" data-kind="' + kind + '" data-value="">الكل</button>' +
      list.map(v => '<button class="hall-chip" data-kind="' + kind + '" data-value="' + esc(v) + '">' + esc(v) + '</button>').join('') + '</div>'
    : '';
  const cards = all.map(r => {
    const y = (r.publishedAt || '').slice(0, 4);
    const meta = [];
    if (r.publishedAt) meta.push('نُشر ' + r.publishedAt);
    if (r.duration && r.duration !== r.publishedAt && !/^\d{4}-\d{2}-\d{2}$/.test(r.duration)) meta.push(r.duration);
    return '<a class="hall-card" href="/recordings/' + esc(r.id) + '" data-year="' + esc(y) + '" data-place="' + esc(r.place || '') + '">' +
      '<span class="hall-title">' + esc(r.title) + '</span>' +
      '<span class="hall-meta">' + esc(meta.join(' · ')) + (r.place ? ' · ' + esc(r.place) + (r.placeFromTitle ? ' (من العنوان)' : '') : '') + '</span>' +
      '</a>';
  }).join('\n');
  const body = '<main><div class="wrap"><nav class="crumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> <span>/</span> <span>قاعة التسجيلات</span></nav></div>' +
    '<section class="block" id="hall"><div class="wrap">' +
    '<p class="kicker">التسجيلات</p><h1>قاعة التسجيلات</h1>' +
    '<p class="lede">' + esc(String(all.length)) + ' تسجيلًا، كل واحد له صفحة مستقلة بمشغله وبياناته من مصدره. الفلترة بالسنة (سنة النشر على يوتيوب) وبالمكان لما يكون معروفًا.</p>' +
    chips(years, 'year', 'السنة') + chips(places, 'place', 'المكان') +
    '<div class="hall-grid">' + cards + '</div>' +
    '<p class="hall-empty" hidden>لا تسجيلات بهذه الفلاتر.</p>' +
    '</div></section>' + SH_FOOTER + '</div>' +
    '<script>(function(){var st={year:"",place:""};var cards=[].slice.call(document.querySelectorAll(".hall-card"));' +
    'function apply(){var n=0;cards.forEach(function(c){var ok=(!st.year||c.dataset.year===st.year)&&(!st.place||c.dataset.place===st.place);c.hidden=!ok;if(ok)n++;});' +
    'document.querySelector(".hall-empty").hidden=n>0;}' +
    'document.querySelectorAll(".hall-chip").forEach(function(b){b.addEventListener("click",function(){st[b.dataset.kind]=b.dataset.value;' +
    'document.querySelectorAll(".hall-chip").forEach(function(x){if(x.dataset.kind===b.dataset.kind)x.classList.toggle("on",x===b);});apply();});});' +
    'apply();})();</script></body></html>';
  return body;
}

// ---------- تنفيذ ----------
const mediaHtml = fs.readFileSync(path.join(SITE, 'media.html'), 'utf8');
const recs = extractFromMedia(mediaHtml);
recs.forEach(inferPlace);

const existing = fs.existsSync(DATA_OUT) ? JSON.parse(fs.readFileSync(DATA_OUT, 'utf8')) : { version: '1.0', items: [] };
const byId = new Map(existing.items.map(r => [r.id, r]));
let added = 0;
for (const r of recs) {
  const prev = byId.get(r.id);
  if (!prev) { byId.set(r.id, r); added++; continue; }
  // احتفظ بالحقول المُثراة يدويًا (تاريخ/مكان/وصف موثّق) وحدّث الباقي
  byId.set(r.id, Object.assign({}, prev, {
    title: r.title || prev.title,
    group: r.group || prev.group,
    duration: r.duration || prev.duration,
    thumbnail: r.thumbnail || prev.thumbnail,
    url: r.url || prev.url,
    description: prev.description || r.description
  }));
}
const items = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync(DATA_OUT, JSON.stringify({ version: '1.0', generated: new Date().toISOString().slice(0, 10), count: items.length, items }, null, 1) + '\n');

// الصفحات
fs.mkdirSync(PAGES_DIR, { recursive: true });
const sh = shell('about.html');
let written = 0;
for (const rec of items) {
  fs.writeFileSync(path.join(PAGES_DIR, rec.id + '.html'), recordPage(rec, items, sh));
  written++;
}
const SH_FOOTER = sh.footer;
fs.writeFileSync(path.join(PAGES_DIR, 'index.html'), `<!doctype html>
<html lang="ar" dir="rtl">
<head>${sh.head.replace(/<title>[\s\S]*?<\/title>/, '<title>قاعة التسجيلات | أرشيف القمص ويصا صبحي تادرس</title>').replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + ORIGIN + '/recordings">')}</head>
<body>
<div class="arch-site">
${buildHall(items)}`);
const linked = patchMediaLinks();
const extra = appendMissingSection(items);
console.log('سجل التسجيلات:', items.length, 'عنصر (جديد:', added, ') — صفحات مولّدة:', written, '— روابط مضافة في media:', linked, '— صفوف جديدة في media:', extra);
