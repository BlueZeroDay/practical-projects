/* textshape.js — چیدمان دوسویه (bidi) برای متن فارسی/انگلیسی در pdf-lib
   fontkit حروف عربی/فارسی را می‌چسباند، ولی کل رشته را یکجا برعکس می‌کند و عددها
   و کلمه‌های لاتین وسط متن فارسی را هم وارونه می‌کند. این‌جا متن به بخش‌های هم‌جهت
   تقسیم و هر بخش جداگانه چیده می‌شود (نسخه‌ی ساده‌شده‌ی الگوریتم یونیکد UAX#9). */
(function (G) {
'use strict';
const isR = c => (c >= 0x0590 && c <= 0x08FF && !(c >= 0x0660 && c <= 0x0669) && !(c >= 0x06F0 && c <= 0x06F9) && c !== 0x060C && c !== 0x066A && c !== 0x066B && c !== 0x066C) || (c >= 0xFB1D && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFF);
const isNum = c => (c >= 48 && c <= 57) || (c >= 0x0660 && c <= 0x0669) || (c >= 0x06F0 && c <= 0x06F9);
const isSep = c => c === 46 || c === 44 || c === 47 || c === 58 || c === 0x066B || c === 0x066C || c === 0x060C;
const isET = c => c === 37 || c === 0x066A || c === 0x2030 || c === 35 || c === 36 || c === 0x20AC || c === 0xA3 || c === 43 || c === 45 || c === 0x2212 || c === 0xB0;
const ZW = new Set([0x200C, 0x200D, 0x200E, 0x200F, 0xFEFF]);
const isL = c => !isR(c) && !isNum(c) && /[\p{L}\p{M}]/u.test(String.fromCodePoint(c));
const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«' };

function firstStrong(text) {
  for (const ch of text) { const c = ch.codePointAt(0); if (isR(c)) return 'rtl'; if (isL(c)) return 'ltr'; }
  return null;
}

/* خروجی: بخش‌ها به ترتیب دیداری (چپ به راست) با جهت هرکدام */
function runs(text, base) {
  const ch = Array.from(text), n = ch.length, cp = ch.map(c => c.codePointAt(0));
  base = base || firstStrong(text) || 'ltr';
  const b = base === 'rtl' ? 1 : 0;
  // نوع هر نویسه: R، L، N (عدد)، W (خنثی)
  const t = cp.map(c => isR(c) ? 'R' : isNum(c) ? 'N' : isL(c) ? 'L' : 'W');
  // جداکننده‌ی تکی بین دو رقم جزو عدد است
  for (let i = 1; i < n - 1; i++) if (t[i] === 'W' && isSep(cp[i]) && t[i - 1] === 'N' && t[i + 1] === 'N') t[i] = 'N';
  // درصد، واحد پول و علامت کنار عدد جزو عدد است
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) if (t[i] === 'W' && isET(cp[i]) && (t[i - 1] === 'N' || t[i + 1] === 'N')) t[i] = 'N';
  // عدد بعد از L مثل L رفتار می‌کند
  let prev = b ? 'R' : 'L';
  const d = t.map(x => { if (x === 'R' || x === 'L') { prev = x; return x; } if (x === 'N') return prev === 'L' ? 'L' : 'N'; return 'W'; });
  // خنثی‌ها: اگر دو طرف هم‌جهت‌اند همان، وگرنه جهت پایه
  const dirOf = x => x === 'N' ? 'R' : x;
  for (let i = 0; i < n;) {
    if (d[i] !== 'W') { i++; continue; }
    let j = i; while (j < n && d[j] === 'W') j++;
    const a = i > 0 ? dirOf(d[i - 1]) : (b ? 'R' : 'L'), z = j < n ? dirOf(d[j]) : (b ? 'R' : 'L');
    const r = a === z ? a : (b ? 'R' : 'L');
    for (let k = i; k < j; k++) d[k] = 'w' + r;
    i = j;
  }
  // سطح‌ها
  const lv = d.map(x => {
    if (x === 'R' || x === 'wR') return 1;
    if (x === 'L' || x === 'wL') return b ? 2 : 0;
    return 2; // عدد در بافت راست‌به‌چپ
  });
  // گروه‌بندی
  let rs = [];
  for (let i = 0; i < n;) { let j = i; while (j < n && lv[j] === lv[i]) j++; rs.push({ text: ch.slice(i, j).join(''), level: lv[i] }); i = j; }
  // بازچینی L2
  const max = Math.max(0, ...rs.map(r => r.level));
  for (let l = max; l >= 1; l--) {
    for (let i = 0; i < rs.length;) {
      if (rs[i].level < l) { i++; continue; }
      let j = i; while (j < rs.length && rs[j].level >= l) j++;
      const part = rs.slice(i, j).reverse(); rs.splice(i, j - i, ...part);
      i = j;
    }
  }
  return rs.map(r => {
    const rtl = r.level % 2 === 1;
    return { text: rtl ? Array.from(r.text, c => MIRROR[c] || c).join('') : r.text, rtl };
  });
}

/* نصب روی یک فونت pdf-lib (PDFFont) */
function install(pdfFont, defaultBase) {
  const fk = pdfFont.embedder && pdfFont.embedder.font;
  if (!fk || fk.__bidi) return pdfFont;
  const orig = fk.layout.bind(fk);
  fk.layout = function (text, features, script, language, direction) {
    if (typeof text !== 'string') return orig(text, features, script, language, direction);
    const base = pdfFont.__base || firstStrong(text) || defaultBase || 'ltr';
    const glyphs = [], positions = [];
    let adv = 0;
    for (const r of runs(text, base)) {
      // نیم‌فاصله: بخش را همان‌جا می‌شکنیم تا حروف دو طرف به هم نچسبند و خودش جایی نگیرد
      let segs = r.text.replace(/[\u200D\u200E\u200F\uFEFF]/g, '').split('\u200C').filter(x => x.length);
      if (r.rtl) segs = segs.reverse();
      for (const sg of segs) {
        const res = orig(sg, features, undefined, undefined, r.rtl ? 'rtl' : 'ltr');
        for (let i = 0; i < res.glyphs.length; i++) { glyphs.push(res.glyphs[i]); positions.push(res.positions[i]); adv += res.glyphs[i].advanceWidth; }
      }
    }
    return { glyphs, positions, advanceWidth: adv };
  };
  fk.__bidi = true;
  return pdfFont;
}

G.TextShape = { runs, install, firstStrong };
})(typeof window !== 'undefined' ? window : globalThis);
