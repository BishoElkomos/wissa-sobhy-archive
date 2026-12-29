#!/usr/bin/env node
/**
 * البناء الرسمي: site/ هو المصدر الوحيد، و dist/ نسخة حرفية منه.
 * مفيش أي تعديل على الصفحات وقت البناء.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const DIST = path.join(ROOT, 'dist');
if (!fs.existsSync(SITE)) { console.error('❌ مجلد site/ مش موجود'); process.exit(1); }
fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(SITE, DIST, { recursive: true });
const count = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .reduce((n, e) => n + (e.isDirectory() ? count(path.join(dir, e.name)) : 1), 0);
console.log(`✅ نُسخ site/ إلى dist/ — ${count(DIST)} ملف، ${count(SITE)} في المصدر.`);
