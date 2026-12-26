---
project: abonawessa.pages.dev
name: أرشيف القمص ويصا صبحي تادرس
live: https://abonawessa.pages.dev/
repo: BishoElkomos/wissa-sobhy-archive
lang: ar (dir=rtl)
updated: 2026-12-26
---

# DESIGN.md — أرشيف القمص ويصا

## الشخصية
«سجل الذاكرة»: إحساس متحف رقمي وألبوم صور مطبوع، مش موقع إعلاني. ورق كريمي، أخضر جادي، ونحاسي للروابط والتفاصيل. المحتوى عربي فقط، والصور والوثائق هي البطل.

## قواعد ثابتة
- **كل حقيقة لها مصدر ظاهر** في قائمة مصادر أسفل الصفحة؛ مفيش ادعاء بلا مصدر.
- الصور بتاريخ ومكان لو معروفين؛ الصور مجهولة المناسبة تُعرض منفصلة بلا تسمية مُخمّنة.
- تباين النص ≥ 4.5:1 — الأخضر الغامق على الكريمي هو الأساس.
- الجوال أولًا؛ الألبومات تتكسر لعمود واحد.
- مفيش إيموجي ولا زخرفة زائدة؛ الفخامة من التباعد والخطوط مش من الألوان.

## التوكنز (من CSS الموقع الحالي)
```yaml
color:
  paper:  "#FBFAF6"   # --paper
  ink:    "#17332B"   # --ink
  ink2:   "#5A6E66"   # --ink2
  jade:   "#0E6A55"   # --jade
  jade-dark: "#084f43"
  mint:   "#E8F1EC"   # --mint
  sand:   "#F4EEE3"   # --sand
  copper: "#B4693A"   # --copper
  copper-ink: "#A05A2C"
  line:   "#E1E6E1"   # --line
  line-strong: "#cfd8d1"
  white:  "#fff"
radius:
  sm: 10px   # --r-sm
  md: 16px   # --r-md
  lg: 24px   # --r-lg
  circle: 50%
shadow:
  s1: "0 1px 2px rgba(21,36,32,.05)"
  s2: "0 14px 34px -18px rgba(11,107,91,.35)"
motion:
  ease: "cubic-bezier(.2,.7,.3,1)"
  duration: 180ms
type:
  ui: "'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif"
  latin: "'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif"
  reading: "'Amiri', serif"     # النصوص السردية والاقتباسات
  body_px: 15-17
```

## ممنوع
- ألوان زاهية أو متدرجات صارخة؛ اللوحة كلها ورقية/جادي/نحاسي.
- خطوط تانية غير Plex (واجهة) وAmiri (سرد).
- أي محتوى بلا مصدر أو تاريخ.
- نشر وثائق أو صور حساسة قبل مراجعة بيشوي.

## تعارضات مرصودة
- ثلاثة أخضر: `--jade #0E6A55` · `--jade-dark #084f43` · وظل `rgba(11,107,91,…)` — التالت قيمة تالتة مش متغير.
- `#fff` مكتوب 20 مرة في CSS بدل `var(--white)`.
- نحاسيين: `--copper #B4693A` و`--copper-ink #A05A2C`.

## مراجع
CSS الموقع (53 ك.ب) هو مصدر التوكنز. المشروع بيتبني من فولدر `website/` في الريبو — أي ملف جديد يتحط في مكانه الصح.
