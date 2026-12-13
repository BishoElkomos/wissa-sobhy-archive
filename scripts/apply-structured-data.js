#!/usr/bin/env node
/**
 * يحقن بيانات منظمة (JSON-LD) في صفحات site/ الثابتة.
 * التشغيل: node scripts/apply-structured-data.js
 *
 * ملاحظة: Cloudflare Pages بينشر site/ كما هي (cp -r site/. dist/)، فالصفحات
 * لازم تحتوي البيانات جاهزة في الملف نفسه — السكربت ده أداة تحرير تُشغَّل يدويًا
 * ثم تُرفع النتيجة في الكوميت.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const SITE = path.join(__dirname, '..', 'site');
const ORIGIN = 'https://abonawessa.pages.dev';
const START = '<!-- sd:start (مولّد بواسطة scripts/apply-structured-data.js) -->';
const END = '<!-- sd:end -->';

function read(p) { return fs.readFileSync(p, 'utf8'); }

function stripTags(s) {
  return s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function canonical(html) {
  const m = html.match(/<link rel="canonical" href="([^"]+)"/);
  return m ? m[1] : null;
}

function h1Of(html) {
  const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  return m ? stripTags(m[1]) : null;
}

function description(html) {
  const m = html.match(/<meta name="description" content="([^"]*)"/);
  return m ? m[1] : null;
}

// ---------- Person ----------
function personNode(html, url) {
  const img = html.match(/<img[^>]+src="(\/photos\/[^"]*portrait[^"]*)"/i);
  const node = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': ORIGIN + '/wissa#person',
    name: 'القمص ويصا صبحي تادرس',
    alternateName: ['سمير صبحي إبراهيم تادرس', 'القمص ويصا صبحي'],
    birthDate: '1956-12-04',
    birthPlace: { '@type': 'Place', name: 'طنطا، محافظة الغربية، مصر' },
    jobTitle: 'كاهن قبطي أرثوذكسي (قمص)',
    description: description(html) || undefined,
    url,
    image: img ? ORIGIN + img[1] : undefined,
    knowsLanguage: ['ar'],
    memberOf: { '@type': 'Organization', name: 'الكنيسة القبطية الأرثوذكسية' }
  };
  Object.keys(node).forEach(k => node[k] === undefined && delete node[k]);
  return node;
}

// ---------- Breadcrumbs ----------
function breadcrumbNode(html, url) {
  const h1 = h1Of(html);
  const items = [{ name: 'الرئيسية', item: ORIGIN + '/' }];
  if (url !== ORIGIN + '/' && h1) items.push({ name: h1, item: url });
  if (items.length < 2) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.item
    }))
  };
}

// ---------- VideoObject (سجلات يوتيوب على صفحة الصور والتسجيلات) ----------
function videoNodes(html) {
  const out = [];
  const re = /<div class="ms">([\s\S]*?)<\/div><\/div>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const block = m[1];
    const link = block.match(/href="(https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11}))"/);
    if (!link) continue;
    const id = link[2];
    const title = block.match(/<a [^>]*>([\s\S]*?)<\/a>/);
    const thumb = block.match(/<img[^>]+src="(\/photos\/[^"]+)"/);
    const meta = block.match(/<time>([\s\S]*?)<\/time>/);
    const node = {
      '@type': 'VideoObject',
      '@id': ORIGIN + '/media#' + id,
      name: title ? stripTags(title[1]).replace(/↗/g, '').trim() : null,
      description: (title ? stripTags(title[1]).replace(/↗/g, '').trim() : 'تسجيل') +
        (meta ? ' — ' + stripTags(meta[1]) : ''),
      url: link[1],
      embedUrl: 'https://www.youtube.com/embed/' + id,
      thumbnailUrl: thumb ? ORIGIN + thumb[1] : null,
      isPartOf: { '@type': 'CollectionPage', '@id': ORIGIN + '/media#collection' }
    };
    Object.keys(node).forEach(k => node[k] === null && delete node[k]);
    out.push(node);
  }
  return out;
}

const PAGES = fs.readdirSync(SITE).filter(f => f.endsWith('.html'));
let touched = 0, nodes = 0;

for (const file of PAGES) {
  const p = path.join(SITE, file);
  let html = read(p);
  // نظّف أي بلوك قديم
  html = html.replace(new RegExp('\\n?' + START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?' + END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '');

  const url = canonical(html);
  if (!url) { console.log('skip (no canonical):', file); continue; }

  const graph = [];
  const bc = breadcrumbNode(html, url);
  if (bc) graph.push(bc);
  if (file === 'wissa.html') graph.push(personNode(html, url));
  if (file === 'media.html') {
    const vids = videoNodes(html);
    graph.push(...vids);
    if (vids.length) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': ORIGIN + '/media#collection',
        name: 'الصور والتسجيلات',
        url,
        about: { '@id': ORIGIN + '/wissa#person' }
      });
    }
    nodes += vids.length;
  }
  if (!graph.length) { console.log('skip (no nodes):', file); continue; }

  const block = '\n' + START + '\n' +
    graph.map(n => '<script type="application/ld+json">' + JSON.stringify(n, null, 1) + '</script>').join('\n') +
    '\n' + END + '\n';

  if (!html.includes('</head>')) { console.log('skip (no </head>):', file); continue; }
  html = html.replace('</head>', block + '</head>');
  fs.writeFileSync(p, html);
  touched++;
  console.log('ok', file, '→', graph.length, 'node(s)');
}

console.log(`\nصفحات معدّلة: ${touched} — عناصر VideoObject: ${nodes}`);
