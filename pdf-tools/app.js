/* ابزار کامل PDF — منطق اصلی برنامه */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
const fa = v => String(v).replace(/\d/g, d => FA[d]);
const toEn = s => String(s).replace(/[۰-۹]/g, d => FA.indexOf(d)).replace(/[٠-٩]/g, d => AR.indexOf(d));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};
const size = b => b < 1024 ? fa(b) + ' بایت' : b < 1048576 ? fa((b / 1024).toFixed(0)) + ' کیلوبایت' : fa((b / 1048576).toFixed(b < 10485760 ? 2 : 1)) + ' مگابایت';
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const norm = a => ((Math.round(a / 90) * 90) % 360 + 360) % 360;
let uidN = 0; const uid = () => ++uidN;
const baseName = n => (n || 'file').replace(/\.(pdf|jpe?g|png|webp|gif|bmp|avif)$/i, '') || 'file';
const cleanName = s => String(s).replace(/[\u200c\u200d]/g, '-').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim().slice(0, 120) || 'file';
class UErr extends Error { constructor(m, silent) { super(m); this.user = true; this.silent = !!silent; } }

const IC = {
  merge: '<path d="M7 3h7l4 4v8H7z"/><path d="M3 9v12h11"/><path d="M14 3v4h4"/>',
  organize: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="9" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><path d="M17.5 15v6M14.5 18l3 3 3-3"/>',
  img2pdf: '<rect x="3" y="4" width="13" height="11" rx="1.5"/><circle cx="7.5" cy="8" r="1.5"/><path d="M16 12l-4-3-8 6"/><path d="M14 13h6v8h-8v-4"/>',
  protect: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.5"/>',
  unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.6-1.7"/>',
  watermark: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
  numbers: '<path d="M6 3h12v18H6z"/><path d="M10 17h4M11 7l1.5-1v5"/>',
  sign: '<path d="M3 17c3-1 4-9 7-9s-1 9 2 9 3-4 5-4 2 2 4 2"/><path d="M3 21h18"/>',
  forms: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8"/><rect x="8" y="15" width="3" height="3"/>',
  addtext: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  compress: '<path d="M8 3H5v3M16 3h3v3M8 21H5v-3M16 21h3v-3"/><path d="M9 9l-4-4M15 9l4-4M9 15l-4 4M15 15l4 4"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  pdf2img: '<path d="M6 3h8l4 4v6"/><path d="M6 3v8"/><rect x="9" y="13" width="12" height="8" rx="1.5"/><path d="M21 19l-3-3-5 5"/>',
  meta: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  rl: '<path d="M4 4v6h6"/><path d="M5.5 15a7 7 0 1 0 1.7-7.3L4 10"/>',
  rr: '<path d="M20 4v6h-6"/><path d="M18.5 15a7 7 0 1 1-1.7-7.3L20 10"/>',
  del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  grip: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  resize: '<path d="M15 4h5v5M9 20H4v-5M20 4l-7 7M4 20l7-7"/>', move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  file: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/>',
};
const svg = (k, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

/* ابزارها */
const GROUPS = ['صفحه‌ها و تبدیل', 'ویرایش و امضا', 'امنیت و حجم'];
const TOOLS = [
  { id: 'merge', g: 0, t: 'ادغام PDF', d: 'چند PDF و عکس را یکی کن و همان‌جا صفحه‌ها را مرتب کن.', acc: 'pdfimg', multi: true, main: 'grid', sfx: 'ادغام', e: 'PDFها (و اگر خواستی عکس‌ها) را انتخاب کن', b: 'انتخاب فایل‌ها' },
  { id: 'organize', g: 0, t: 'چرخش، حذف و ترتیب صفحه‌ها', d: 'صفحه‌ها را با پیش‌نمایش بچرخان، حذف کن یا با کشیدن جابه‌جا کن.', acc: 'pdfimg', multi: true, main: 'grid', sfx: 'مرتب', e: 'یک PDF انتخاب کن', b: 'انتخاب PDF' },
  { id: 'img2pdf', g: 0, t: 'عکس به PDF', d: 'چند عکس را به یک PDF مرتب تبدیل کن.', acc: 'img', multi: true, main: 'grid', sfx: 'از-عکس', e: 'عکس‌ها را انتخاب کن', b: 'انتخاب عکس‌ها' },
  { id: 'pdf2img', g: 0, t: 'PDF به عکس', d: 'هر صفحه یک PNG یا JPG، یکجا در ZIP.', acc: 'pdf', main: 'grid', sfx: 'عکس' },
  { id: 'sign', g: 1, t: 'امضا', d: 'امضا را بکش، تایپ کن یا عکسش را بده و روی صفحه بگذار.', acc: 'pdf', main: 'viewer', sfx: 'امضاشده' },
  { id: 'forms', g: 1, t: 'پر کردن فرم', d: 'فیلدهای فرم PDF را پر کن؛ با امکان یکپارچه‌سازی.', acc: 'pdf', main: 'viewer', sfx: 'پرشده' },
  { id: 'addtext', g: 1, t: 'افزودن متن', d: 'هر جای صفحه کلیک کن و بنویس؛ برای PDFهای بدون فرم.', acc: 'pdf', main: 'viewer', sfx: 'با-متن' },
  { id: 'watermark', g: 1, t: 'واترمارک', d: 'متن فارسی یا لوگو، با شفافیت، چرخش و حالت کاشی.', acc: 'pdf', main: 'preview', sfx: 'واترمارک' },
  { id: 'numbers', g: 1, t: 'شماره صفحه', d: 'شماره‌ی فارسی یا انگلیسی، «صفحه ۱ از ۱۰»، سرصفحه و پاصفحه.', acc: 'pdf', main: 'preview', sfx: 'با-شماره' },
  { id: 'compress', g: 2, t: 'کاهش حجم', d: 'فشرده‌سازی عکس‌ها، تبدیل به عکس یا بهینه‌سازی بی‌افت.', acc: 'pdf', main: 'info', sfx: 'فشرده' },
  { id: 'protect', g: 2, t: 'رمز گذاشتن', d: 'قفل با رمز AES-256 و محدود کردن چاپ و کپی.', acc: 'pdf', main: 'info', sfx: 'رمزدار' },
  { id: 'unlock', g: 2, t: 'برداشتن رمز', d: 'رمز فایلی را که رمزش را می‌دانی برای همیشه بردار.', acc: 'pdf', main: 'info', sfx: 'بدون-رمز' },
  { id: 'meta', g: 2, t: 'ویژگی‌های سند', d: 'عنوان و نویسنده را ویرایش یا همه‌ی اطلاعات پنهان را پاک کن.', acc: 'pdf', main: 'info', sfx: 'ویژگی' },
];
const TB = Object.fromEntries(TOOLS.map(t => [t.id, t]));
const ACCEPT = { pdf: 'application/pdf,.pdf', img: 'image/*', pdfimg: 'application/pdf,.pdf,image/*' };

/* ---------------- کتابخانه‌ها ---------------- */
function bytesOf(id) {
  const el = document.getElementById(id), bin = atob(el.textContent.trim()), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function loadLib(id) {
  return new Promise((ok, no) => {
    const sc = document.createElement('script');
    sc.src = URL.createObjectURL(new Blob([bytesOf(id)], { type: 'text/javascript' }));
    sc.onload = ok; sc.onerror = () => no(new Error('lib ' + id)); document.head.appendChild(sc);
    document.getElementById(id).textContent = '';
  });
}
let L = null, ready = false;
const libs = (async () => {
  const wk = bytesOf('L2'); document.getElementById('L2').textContent = '';
  await Promise.all(['L1', 'L3', 'L4', 'L5'].map(loadLib));
  pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([wk], { type: 'text/javascript' }));
  L = window.PDFLib; ready = true;
  $('#boot').textContent = 'آماده است.';
})().catch(e => { console.error(e); $('#boot').textContent = 'بارگذاری ابزار ناموفق بود؛ صفحه را دوباره باز کن.'; throw e; });
const FONTS = {};
const fontBytes = b => FONTS[b] || (FONTS[b] = bytesOf(b ? 'FB' : 'FR'));
async function embedFa(doc, bold) {
  doc.registerFontkit(window.fontkit);
  const f = await doc.embedFont(fontBytes(bold ? 1 : 0), { subset: true });
  TextShape.install(f);
  return f;
}
const loadDoc = bytes => L.PDFDocument.load(bytes, { updateMetadata: false });
const pdfjsOpen = bytes => pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false, enableXfa: false }).promise;

/* ---------------- پیام‌ها ---------------- */
let toastT;
function toast(m, err) { const t = $('#toast'); t.textContent = m; t.classList.toggle('err', !!err); t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), err ? 5200 : 3400); }
function errText(e) {
  if (e && e.user) return e.message;
  const m = String((e && e.message) || e || '');
  if (/allocation|out of memory|Invalid array length|Array buffer|Invalid typed array length/i.test(m)) return 'حافظه‌ی مرورگر برای این فایل کافی نیست. فایل کوچک‌تر یا مرورگر دیگری را امتحان کن.';
  if (e && e.name === 'EncryptedPDFError') return 'این PDF رمز دارد و باز نشد.';
  if (/WinAnsi|cannot encode/i.test(m)) return 'نوشتن این نویسه‌ها در فایل ممکن نشد.';
  if (/parse|Expected|invalid|Unexpected|Unknown|MissingPDFHeader|PDFObject|xref|trailer/i.test(m)) return 'ساختار این PDF خراب یا غیرعادی است و این کار روی آن انجام نشد.';
  return 'خطایی پیش آمد: ' + m;
}
function fail(e) { if (e && e.silent) return; if (!(e && e.user)) console.warn(e); toast(errText(e), true); }

const busy = {
  cancel: false,
  async on(msg, cancellable) { this.cancel = false; $('#busyT').textContent = msg; $('#busyS').textContent = ''; $('#busyP').classList.add('hide'); $('#busyX').classList.toggle('hide', !cancellable); $('#busy').classList.remove('hide'); await frame(); },
  set(msg, p, sub) { if (msg) $('#busyT').textContent = msg; if (p != null) { $('#busyP').classList.remove('hide'); $('#busyP i').style.width = Math.round(p * 100) + '%'; } if (sub != null) $('#busyS').textContent = sub; },
  check() { if (this.cancel) throw new UErr('لغو شد.', false); },
  off() { $('#busy').classList.add('hide'); },
};
$('#busyX').onclick = () => { busy.cancel = true; $('#busyT').textContent = 'در حال لغو…'; };

/* دیالوگ رمز */
function askPassword(name, wrong) {
  return new Promise(res => {
    const d = $('#pwDlg'), inp = $('#pwIn');
    $('#pwFor').textContent = `برای باز کردن «${name}» رمزش را وارد کن.`;
    $('#pwErr').classList.toggle('hide', !wrong);
    inp.value = ''; inp.type = 'password';
    d.classList.remove('hide'); busy.off(); setTimeout(() => inp.focus(), 30);
    const done = v => { d.classList.add('hide'); $('#pwForm').onsubmit = null; $('#pwCancel').onclick = null; res(v); };
    $('#pwForm').onsubmit = e => { e.preventDefault(); done(inp.value); };
    $('#pwCancel').onclick = () => done(null);
    d.onkeydown = e => { if (e.key === 'Escape') done(null); };
  });
}
document.addEventListener('click', e => { const b = e.target.closest('.eye'); if (!b) return; const i = document.getElementById(b.dataset.t); i.type = i.type === 'password' ? 'text' : 'password'; });

/* ---------------- بارگذاری فایل ---------------- */
const COLORS = ['#2347c5', '#d9480f', '#2b8a3e', '#ae3ec9', '#c92a2a', '#1098ad', '#e67700', '#5f3dc4'];
const S = { tool: null, files: [], carry: null, results: [] };
let colorN = 0;
function isPdf(b) { const n = Math.min(b.length - 4, 1024); for (let i = 0; i < n; i++) if (b[i] === 37 && b[i + 1] === 80 && b[i + 2] === 68 && b[i + 3] === 70) return true; return false; }
function imgType(b) {
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return 'image/webp';
  if (b[0] === 0x42 && b[1] === 0x4D) return 'image/bmp';
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && b[8] === 0x61 && b[9] === 0x76) return 'image/avif';
  return null;
}
function exifOrientation(b) {
  try {
    let p = 2;
    while (p < b.length - 4) {
      if (b[p] !== 0xFF) return 1;
      const m = b[p + 1], len = b[p + 2] << 8 | b[p + 3];
      if (m === 0xE1 && b[p + 4] === 0x45 && b[p + 5] === 0x78 && b[p + 6] === 0x69 && b[p + 7] === 0x66) {
        const t = p + 10, le = b[t] === 0x49;
        const u16 = o => le ? b[o] | b[o + 1] << 8 : b[o] << 8 | b[o + 1];
        const u32 = o => le ? (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0 : (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
        const ifd = t + u32(t + 4), n = u16(ifd);
        for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (u16(e) === 0x0112) return u16(e + 8); }
        return 1;
      }
      if (m === 0xDA) return 1;
      p += 2 + len;
    }
  } catch (e) { }
  return 1;
}
async function loadOne(file, acc) {
  const name = file.name || 'file';
  let buf;
  try { buf = new Uint8Array(await file.arrayBuffer()); } catch (e) { throw new UErr(`«${name}» خوانده نشد (ممکن است خیلی بزرگ باشد).`); }
  if (!buf.length) throw new UErr(`«${name}» خالی است.`);
  const it = imgType(buf);
  if (it) {
    if (acc === 'pdf') throw new UErr(`این ابزار فقط PDF می‌گیرد؛ «${name}» عکس است.`);
    let bmp;
    try { bmp = await createImageBitmap(new Blob([buf], { type: it })); } catch (e) { throw new UErr(`عکس «${name}» باز نشد؛ قالبش پشتیبانی نمی‌شود.`); }
    return { id: uid(), name, base: baseName(name), size: buf.length, kind: 'img', mime: it, bytes: buf, bmp, w: bmp.width, h: bmp.height, ori: it === 'image/jpeg' ? exifOrientation(buf) : 1, n: 1, color: COLORS[colorN++ % COLORS.length] };
  }
  if (!isPdf(buf)) throw new UErr(`«${name}» فایل PDF ${acc === 'pdf' ? '' : 'یا عکس '}نیست.`);
  if (acc === 'img') throw new UErr(`این ابزار فقط عکس می‌گیرد؛ «${name}» PDF است.`);
  let plain = buf, enc = null;
  if (PdfCrypt.hasEncryptToken(buf)) {
    let pw = '', r = null;
    for (;;) {
      try { r = await PdfCrypt.openPdf(buf, { password: pw }); break; }
      catch (e) {
        if (e.code === 'NEED_PASSWORD' || e.code === 'BAD_PASSWORD') {
          const v = await askPassword(name, e.code === 'BAD_PASSWORD');
          if (v === null) throw new UErr('باز کردن «' + name + '» لغو شد.', true);
          pw = v; await busy.on('در حال باز کردن قفل…'); continue;
        }
        if (e.code === 'UNSUPPORTED') throw new UErr(`«${name}» با روشی قفل شده که پشتیبانی نمی‌شود (مثلاً گواهی دیجیتال).`);
        console.warn(e);
        throw new UErr(`«${name}» باز نشد؛ فایل خراب است یا ساختارش پشتیبانی نمی‌شود.`);
      }
    }
    if (r.encrypted) {
      enc = { owner: r.owner, userPw: !!pw && !r.owner, P: r.info.P, R: r.info.R, hadPw: !!pw };
      plain = await r.doc.save({ useObjectStreams: false, updateFieldAppearances: false, addDefaultPage: false });
    }
  }
  let pdf;
  try { pdf = await pdfjsOpen(plain); }
  catch (e) {
    if (e && e.name === 'PasswordException') throw new UErr(`«${name}» رمز دارد و باز نشد.`);
    throw new UErr(`«${name}» باز نشد؛ فایل خراب است یا PDF معتبری نیست.`);
  }
  if (!pdf.numPages) throw new UErr(`«${name}» هیچ صفحه‌ای ندارد.`);
  const ver = (new TextDecoder('latin1').decode(buf.subarray(0, 1024)).match(/%PDF-(\d\.\d)/) || [])[1];
  return { id: uid(), name, base: baseName(name), size: buf.length, kind: 'pdf', bytes: plain, origSize: buf.length, enc, pdf, n: pdf.numPages, ver, color: COLORS[colorN++ % COLORS.length] };
}
function dropFile(f) { try { if (f.pdf) f.pdf.destroy(); if (f.bmp && f.bmp.close) f.bmp.close(); } catch (e) { } }

async function addFiles(list) {
  const t = TB[S.tool]; if (!t || !list.length) return;
  await libs.catch(() => { throw new UErr('ابزار هنوز آماده نیست.'); });
  list = [...list];
  if (!t.multi && list.length > 1) { toast('این ابزار یک فایل می‌گیرد؛ فقط اولی باز شد.'); list = list.slice(0, 1); }
  const big = list.reduce((a, f) => a + (f.size || 0), 0);
  await busy.on(list.length > 1 ? 'در حال باز کردن فایل‌ها…' : 'در حال باز کردن فایل…');
  if (big > 300 * 1048576) busy.set(null, null, 'فایل بزرگ است؛ ممکن است کمی طول بکشد.');
  const ok = [];
  for (let i = 0; i < list.length; i++) {
    if (list.length > 1) busy.set(`در حال باز کردن ${fa(i + 1)} از ${fa(list.length)}…`, i / list.length);
    try { ok.push(await loadOne(list[i], t.acc)); } catch (e) { busy.off(); fail(e); if (list.length > 1) await busy.on('ادامه…'); }
  }
  busy.off();
  if (!ok.length) return;
  if (!t.multi) { S.files.forEach(dropFile); S.files = []; clearResults(); }
  S.files.push(...ok);
  $('#empty').classList.add('hide');
  $$('.mp').forEach(m => m.classList.toggle('hide', m.dataset.m !== t.main));
  try { await HANDLERS[S.tool].loaded(ok); } catch (e) { fail(e); }
  renderFileBox();
}
function renderFileBox() {
  const t = TB[S.tool], box = $('#fileBox');
  if (!S.files.length) { box.innerHTML = ''; return; }
  const multi = t.multi;
  box.innerHTML = (multi ? `<label>فایل‌ها <span class="v">${fa(S.files.length)}</span></label>` : '') + '<div class="fl">' + S.files.map((f, i) => `<div class="fi" data-id="${f.id}"><i style="background:${f.color}"></i><div><b dir="auto"></b>${f.kind === 'img' ? 'عکس · ' + fa(f.w) + '×' + fa(f.h) : fa(f.n) + ' صفحه'} · ${size(f.size)}${f.enc ? ' · قفل باز شد' : ''}</div>${multi && S.files.length > 1 ? `<button data-fa="up" aria-label="بالا" ${i ? '' : 'disabled'}>${svg('up')}</button><button data-fa="down" aria-label="پایین" ${i < S.files.length - 1 ? '' : 'disabled'}>${svg('down')}</button>` : ''}<button data-fa="rm" aria-label="${multi ? 'حذف فایل' : 'بستن فایل'}">${svg('x')}</button></div>`).join('') + '</div>' + `<button class="sbtn" id="fbAdd">${multi ? svg('merge') + 'افزودن فایل' : 'فایل دیگر…'}</button>`;
  $$('.fi b', box).forEach((b, i) => { b.textContent = S.files[i].name; b.title = S.files[i].name; });
  $('#fbAdd').onclick = pick;
}
$('#fileBox').addEventListener('click', e => {
  const b = e.target.closest('[data-fa]'); if (!b) return;
  const id = +b.closest('.fi').dataset.id, i = S.files.findIndex(f => f.id === id), f = S.files[i];
  if (b.dataset.fa === 'rm') {
    S.files.splice(i, 1); dropFile(f);
    if (HANDLERS[S.tool].removed) HANDLERS[S.tool].removed(f);
    if (!S.files.length) showEmpty();
  } else {
    const j = b.dataset.fa === 'up' ? i - 1 : i + 1; [S.files[i], S.files[j]] = [S.files[j], S.files[i]];
    if (HANDLERS[S.tool].reordered) HANDLERS[S.tool].reordered();
  }
  renderFileBox();
});
function pick() { const t = TB[S.tool]; const fi = $('#fileIn'); fi.accept = ACCEPT[t.acc]; fi.multiple = !!t.multi; fi.click(); }
$('#fileIn').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) addFiles(fs).catch(fail); };
$('#emptyPick').onclick = pick;

/* ---------------- رندر صفحه‌ها ---------------- */
const RQ = {
  q: [], n: 0,
  add(fn, pri) { return new Promise((ok, no) => { (pri ? this.q.unshift.bind(this.q) : this.q.push.bind(this.q))([fn, ok, no]); this.pump(); }); },
  pump() { while (this.n < 2 && this.q.length) { const [fn, ok, no] = this.q.shift(); this.n++; Promise.resolve().then(fn).then(ok, no).finally(() => { this.n--; this.pump(); }); } },
  clear() { this.q.forEach(([, , no]) => no(new UErr('cancel', true))); this.q = []; },
};
async function renderPage(f, i, pxW, opts = {}) {
  const page = await f.pdf.getPage(i + 1), v1 = page.getViewport({ scale: 1 });
  let sc = pxW / v1.width;
  const maxPx = opts.maxPx || 16e6;
  if (v1.width * sc * v1.height * sc > maxPx) sc = Math.sqrt(maxPx / (v1.width * v1.height));
  const vp = page.getViewport({ scale: sc }), cv = opts.canvas || document.createElement('canvas');
  cv.width = Math.max(1, Math.round(vp.width)); cv.height = Math.max(1, Math.round(vp.height));
  const ctx = cv.getContext('2d', { alpha: false });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  await page.render({ canvasContext: ctx, viewport: vp, intent: opts.print ? 'print' : 'display', annotationMode: opts.annot === false ? pdfjsLib.AnnotationMode.DISABLE : pdfjsLib.AnnotationMode.ENABLE }).promise;
  page.cleanup();
  return cv;
}
function imgCanvas(f, pxW) {
  const sc = Math.min(1, pxW / f.w), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(f.w * sc)); cv.height = Math.max(1, Math.round(f.h * sc));
  const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(f.bmp, 0, 0, cv.width, cv.height);
  return cv;
}

/* ---------------- بازه‌ی صفحه‌ها ---------------- */
function parseRange(text, N) {
  let t = toEn(text || '').toLowerCase().replace(/[–—−~_]/g, '-').replace(/\s*تا\s*/g, '-').replace(/(آخر|انتها|end|last)/g, ' ' + N + ' ').replace(/(اول|first)/g, ' 1 ').replace(/\s*-\s*/g, '-').trim();
  if (!t || /^(همه|all|\*)$/.test(t)) return { pages: [...Array(N).keys()] };
  const out = new Set();
  for (const p of t.split(/[,،;؛\s]+/).filter(Boolean)) {
    if (/^(فرد|فردها|odd)$/.test(p)) { for (let i = 0; i < N; i += 2) out.add(i); continue; }
    if (/^(زوج|زوجها|even)$/.test(p)) { for (let i = 1; i < N; i += 2) out.add(i); continue; }
    if (/^(همه|all|\*)$/.test(p)) { for (let i = 0; i < N; i++) out.add(i); continue; }
    let m = p.match(/^(\d*)-(\d*)$/);
    if (m && (m[1] || m[2])) {
      let a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : N;
      for (const x of [a, b]) if (x < 1 || x > N) return { err: `صفحه‌ی ${fa(x)} وجود ندارد؛ این فایل ${fa(N)} صفحه است.` };
      if (a > b) [a, b] = [b, a];
      for (let i = a; i <= b; i++) out.add(i - 1); continue;
    }
    if (/^\d+$/.test(p)) { const a = +p; if (a < 1 || a > N) return { err: `صفحه‌ی ${fa(a)} وجود ندارد؛ این فایل ${fa(N)} صفحه است.` }; out.add(a - 1); continue; }
    return { err: `«${p}» را نفهمیدم. مثل «۱ تا ۳، ۵» بنویس.` };
  }
  return { pages: [...out].sort((a, b) => a - b) };
}

/* ---------------- هندسه‌ی صفحه ---------------- */
/* مختصات «دیداری»: همان‌طور که صفحه دیده می‌شود (با چرخش)، مبدأ پایین-چپ و y رو به بالا */
function geom(page) {
  const cb = page.getCropBox(), x0 = cb.x, y0 = cb.y, x1 = cb.x + cb.width, y1 = cb.y + cb.height;
  const R = norm(page.getRotation().angle), odd = R % 180 !== 0;
  const W = odd ? cb.height : cb.width, H = odd ? cb.width : cb.height;
  const toUser = (u, v) => R === 0 ? { x: x0 + u, y: y0 + v } : R === 90 ? { x: x1 - v, y: y0 + u } : R === 180 ? { x: x1 - u, y: y1 - v } : { x: x0 + v, y: y1 - u };
  const toVis = (x, y) => R === 0 ? { u: x - x0, v: y - y0 } : R === 90 ? { u: y - y0, v: x1 - x } : R === 180 ? { u: x1 - x, v: y1 - y } : { u: y1 - y, v: x - x0 };
  return { W, H, R, toUser, toVis };
}
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return L.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

/* ---------------- نتیجه‌ها ---------------- */
function clearResults() { $('#res').innerHTML = ''; S.results = []; }
function download(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000); }
function addResult({ data, name, mime = 'application/pdf', before, note, auto = true }) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const r = { blob, name, mime }; S.results.unshift(r);
  const el = document.createElement('div'); el.className = 'rc';
  const isPdfOut = mime === 'application/pdf';
  let cmp = '';
  if (before) { const ratio = blob.size / before, pct = Math.round((1 - ratio) * 100); cmp = `<div class="cmp"><span>${size(before)}</span><div class="bar"><i style="width:${Math.max(2, Math.min(100, ratio * 100))}%;${ratio >= 1 ? 'background:var(--warn)' : ''}"></i></div><span>${size(blob.size)}</span></div><div class="note ${pct > 0 ? 'o' : 'w'}">${pct > 0 ? fa(pct) + '٪ کم‌حجم‌تر شد.' : 'این روش حجم را کم نکرد؛ بهتر است فایل اصلی را نگه داری' + (S.tool === 'compress' ? ' یا روش دیگری را امتحان کنی' : '') + '.'}</div>`; }
  el.innerHTML = `<div class="rn">${svg('ok', 2.2)}<div><b dir="auto"></b>${size(blob.size)}</div></div>${cmp}${note ? `<div class="hint">${note}</div>` : ''}<div class="rb"><button class="sbtn dl">دانلود</button>${isPdfOut ? '<button class="sbtn ch">ادامه با ابزار دیگر</button>' : ''}</div>`;
  $('b', el).textContent = name; $('b', el).title = name;
  $('.dl', el).onclick = () => download(blob, name);
  if (isPdfOut) $('.ch', el).onclick = () => { S.carry = [new File([blob], name, { type: mime })]; location.hash = ''; };
  const res = $('#res'); res.prepend(el); while (res.children.length > 4) res.lastChild.remove();
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (auto && !(before && blob.size >= before)) download(blob, name);
  return r;
}
const outName = (f, sfx, ext = 'pdf') => cleanName(`${(f && f.base) || 'file'}-${sfx}`) + '.' + ext;

/* ---------------- کنترل‌های عمومی ---------------- */
function seg(id, val, on) {
  const el = $('#' + id);
  const set = v => $$('button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !el.contains(b)) return; set(b.dataset.v); on(b.dataset.v); });
  set(val); return set;
}
const SW = ['#17181b', '#c92a2a', '#2347c5', '#1d7a4c', '#868e96', '#e67700'];
function swatches(id, val, on) {
  const el = $('#' + id);
  el.innerHTML = SW.map(c => `<button style="background:${c}" data-v="${c}" aria-label="رنگ ${c}"></button>`).join('') + `<input type="color" aria-label="رنگ دلخواه" value="${val}">`;
  const set = v => { $$('button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('input', el).value = v; };
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.v); on(b.dataset.v); });
  $('input', el).addEventListener('input', e => { set(e.target.value); on(e.target.value); });
  set(val); return set;
}
function range(id, val, fmt, on) {
  const el = $('#' + id), out = $('#' + id + 'V');
  const show = () => { if (out) out.textContent = fmt(+el.value); };
  el.value = val; show();
  el.addEventListener('input', () => { show(); on(+el.value); });
  return v => { el.value = v; show(); };
}

/* ======================================================================
   شبکه‌ی صفحه‌ها (ادغام، مرتب‌سازی، عکس به PDF، PDF به عکس)
   ====================================================================== */
const G = { items: [], sel: new Set(), cards: new Map(), last: null, hist: [], mode: 'org' };
const grid = $('#grid');
const gio = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { gio.unobserve(e.target); thumbCard(e.target); } }, { rootMargin: '600px' });
function fitCanvas(el, a, rot) {
  const odd = (rot / 90) % 2 !== 0, va = odd ? 1 / a : a;
  let vw, vh; if (va > 100 / 125) { vw = 100; vh = 100 / va; } else { vh = 125; vw = 125 * va; }
  const cw = odd ? vh : vw, ch = odd ? vw : vh;
  el.style.width = cw + '%'; el.style.height = (ch / 125 * 100) + '%'; el.style.setProperty('--r', rot + 'deg');
}
function gReset(mode) {
  gio.disconnect(); RQ.clear();
  G.items = []; G.sel.clear(); G.cards.clear(); G.last = null; G.hist = []; G.mode = mode;
  grid.innerHTML = ''; grid.classList.toggle('dr', mode === 'org');
  $$('#gBar .og').forEach(b => b.classList.toggle('hide', mode !== 'org'));
  $('#gAddT').textContent = S.tool === 'img2pdf' ? 'افزودن عکس' : mode === 'org' ? 'افزودن فایل' : 'فایل دیگر';
}
function gAddFile(f) {
  if (f.kind === 'img') G.items.push({ id: uid(), f, i: 0, rot: 0 });
  else for (let i = 0; i < f.n; i++) G.items.push({ id: uid(), f, i, rot: 0 });
  if (G.mode === 'pick') G.items.forEach(it => G.sel.add(it.id));
}
function gCard(it) {
  let c = G.cards.get(it.id);
  if (c) return c;
  c = document.createElement('div'); c.className = 'pc'; c.dataset.id = it.id; c.tabIndex = 0;
  c.setAttribute('role', 'checkbox');
  c.innerHTML = `<div class="pv"><div class="ph"></div></div><div class="pf"><i></i><span class="pn"></span><small></small></div>` +
    (G.mode === 'org' ? `<div class="pa"><button data-a="rl" title="چرخش به چپ" aria-label="چرخش به چپ">${svg('rl')}</button><button data-a="rr" title="چرخش به راست" aria-label="چرخش به راست">${svg('rr')}</button><button data-a="del" title="حذف" aria-label="حذف صفحه">${svg('del')}</button></div><span class="grip" aria-hidden="true">${svg('grip')}</span>` : '') +
    `<span class="ck">${svg('check', 3)}</span>`;
  const ph = $('.ph', c);
  if (it.blank) { ph.style.cssText = 'animation:none;background:#fff;display:grid;place-items:center;font-size:11px;color:#999'; ph.textContent = 'خالی'; fitCanvas(ph, it.w / it.h, it.rot); }
  else { fitCanvas(ph, it.f.kind === 'img' ? it.f.w / it.f.h : 0.707, it.rot); gio.observe(c); }
  G.cards.set(it.id, c);
  return c;
}
async function thumbCard(c) {
  const it = G.items.find(x => x.id === +c.dataset.id); if (!it || it.blank) return;
  const w = Math.min(560, Math.round(Math.max(140, c.clientWidth) * (devicePixelRatio || 1) * 1.15));
  try {
    const cv = it.f.kind === 'img' ? imgCanvas(it.f, w) : await RQ.add(() => renderPage(it.f, it.i, w, { maxPx: 1.2e6 }));
    if (!c.isConnected && !G.cards.has(it.id)) return;
    const old = $('.pv > *', c); cv.dataset.ar = cv.width / cv.height;
    fitCanvas(cv, cv.width / cv.height, it.rot); old.replaceWith(cv);
  } catch (e) { if (!(e && e.silent)) { const ph = $('.ph', c); if (ph) { ph.style.animation = 'none'; ph.style.background = '#fdeaea'; } } }
}
function gRender() {
  const seen = new Set(), multi = new Set(G.items.map(i => i.f && i.f.id)).size > 1 || S.files.length > 1;
  const fileIdx = new Map(S.files.map((f, i) => [f.id, i]));
  G.items.forEach((it, k) => {
    const c = gCard(it); seen.add(it.id);
    if (grid.children[k] !== c) grid.insertBefore(c, grid.children[k] || null);
    $('.pn', c).textContent = fa(k + 1);
    $('.pf i', c).style.background = it.blank ? '#ccc' : it.f.color;
    $('.pf small', c).textContent = it.blank ? 'خالی' : it.f.kind === 'img' ? (multi ? '· عکس ' + fa(fileIdx.get(it.f.id) + 1) : '') : (multi ? `· ف${fa(fileIdx.get(it.f.id) + 1)} ص${fa(it.i + 1)}` : (it.i !== k ? `· ص${fa(it.i + 1)}` : ''));
    const on = G.sel.has(it.id);
    c.classList.toggle('on', on); c.setAttribute('aria-checked', on);
    c.classList.toggle('off', G.mode === 'pick' && !on);
    c.setAttribute('aria-label', `صفحه ${fa(k + 1)}`);
    const cv = $('.pv > *', c); if (cv) fitCanvas(cv, cv.dataset.ar ? +cv.dataset.ar : it.blank ? it.w / it.h : it.f.kind === 'img' ? it.f.w / it.f.h : 0.707, it.rot);
  });
  for (const [id, c] of G.cards) if (!seen.has(id)) { c.remove(); G.cards.delete(id); }
  const n = G.items.length, s = G.sel.size;
  $('#gCnt').textContent = G.mode === 'pick' ? `${fa(s)} از ${fa(n)} صفحه انتخاب شده` : `${fa(n)} صفحه` + (s ? ` · ${fa(s)} انتخاب‌شده` : '');
  const none = !s;
  $('#gBar [data-g=del]').disabled = none;
  $('#gBar [data-g=rl]').title = none ? 'چرخش همه به چپ' : 'چرخش انتخاب‌شده‌ها به چپ';
  $('#gBar [data-g=rr]').title = none ? 'چرخش همه به راست' : 'چرخش انتخاب‌شده‌ها به راست';
  $('#gBar [data-g=undo]').disabled = !G.hist.length;
  if (HANDLERS[S.tool] && HANDLERS[S.tool].gridChanged) HANDLERS[S.tool].gridChanged();
}
function gSnap() { G.hist.push(G.items.map(x => ({ ...x }))); if (G.hist.length > 60) G.hist.shift(); }
function gAct(a, ids) {
  if (a === 'undo') { if (!G.hist.length) return; const prev = G.hist.pop(); G.items = prev; G.sel = new Set([...G.sel].filter(id => prev.some(x => x.id === id))); gRender(); return; }
  if (a === 'all') { G.items.forEach(x => G.sel.add(x.id)); gRender(); return; }
  if (a === 'none') { G.sel.clear(); gRender(); return; }
  if (a === 'add') { pick(); return; }
  ids = ids || [...G.sel];
  if (a === 'rl' || a === 'rr') {
    if (!ids.length) ids = G.items.map(x => x.id);
    gSnap(); for (const it of G.items) if (ids.includes(it.id)) it.rot = (it.rot + (a === 'rr' ? 90 : 270)) % 360;
  } else if (a === 'del') {
    if (!ids.length) return;
    if (ids.length >= G.items.length) { toast('حداقل یک صفحه باید بماند.'); return; }
    gSnap(); G.items = G.items.filter(x => !ids.includes(x.id)); ids.forEach(id => G.sel.delete(id));
  } else if (a === 'blank') {
    gSnap();
    const k = ids.length ? Math.max(...ids.map(id => G.items.findIndex(x => x.id === id))) : G.items.length - 1;
    const ref = G.items[Math.max(0, k)];
    let w = 595.28, h = 841.89;
    if (ref && !ref.blank && ref.f.kind === 'pdf') { const cv = $('.pv canvas', G.cards.get(ref.id)); if (cv && cv.dataset.ar) { const a2 = +cv.dataset.ar; if (a2 > 1) [w, h] = [h, w]; } }
    else if (ref && ref.blank) { w = ref.w; h = ref.h; }
    G.items.splice(k + 1, 0, { id: uid(), blank: true, w, h, rot: 0, f: null });
  } else if (a === 'rev') { gSnap(); G.items.reverse(); }
  gRender();
}
$('#gBar').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b && !b.disabled) gAct(b.dataset.g); });
$('#gZoom').value = store.get('pdft-zoom', 150); grid.style.setProperty('--tw', $('#gZoom').value + 'px');
$('#gZoom').oninput = e => { grid.style.setProperty('--tw', e.target.value + 'px'); store.set('pdft-zoom', +e.target.value); };

let justDragged = false;
grid.addEventListener('click', e => {
  if (justDragged) { justDragged = false; return; }
  const c = e.target.closest('.pc'); if (!c) return;
  const id = +c.dataset.id, a = e.target.closest('button[data-a]');
  if (a) { gAct(a.dataset.a, [id]); return; }
  gToggle(id, e.shiftKey);
});
function gToggle(id, shift) {
  const k = G.items.findIndex(x => x.id === id);
  if (shift && G.last != null) {
    const j = G.items.findIndex(x => x.id === G.last); const want = !G.sel.has(id);
    if (j >= 0) for (let i = Math.min(j, k); i <= Math.max(j, k); i++) want ? G.sel.add(G.items[i].id) : G.sel.delete(G.items[i].id);
  } else G.sel.has(id) ? G.sel.delete(id) : G.sel.add(id);
  G.last = id; gRender();
}
grid.addEventListener('keydown', e => { const c = e.target.closest('.pc'); if (c && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); gToggle(+c.dataset.id, e.shiftKey); } });

/* کشیدن و رها کردن */
let drag = null;
grid.addEventListener('pointerdown', e => {
  if (G.mode !== 'org' || e.button > 0) return;
  const c = e.target.closest('.pc'); if (!c || e.target.closest('button')) return;
  if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return;
  drag = { c, id: +c.dataset.id, x: e.clientX, y: e.clientY, on: false, pid: e.pointerId };
  if (e.target.closest('.grip')) e.preventDefault();
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    drag.on = true;
    drag.ids = G.sel.has(drag.id) ? G.items.filter(x => G.sel.has(x.id)).map(x => x.id) : [drag.id];
    const r = drag.c.getBoundingClientRect();
    drag.g = drag.c.cloneNode(true); drag.g.classList.add('ghost'); drag.g.style.width = r.width + 'px';
    const oc = $('.pv canvas', drag.c), gc = $('.pv canvas', drag.g); if (oc && gc) gc.getContext('2d').drawImage(oc, 0, 0);
    if (drag.ids.length > 1) { const b = document.createElement('span'); b.className = 'ck'; b.style.display = 'grid'; b.textContent = fa(drag.ids.length); $('.ck', drag.g).replaceWith(b); }
    drag.ox = e.clientX - r.left; drag.oy = e.clientY - r.top;
    document.body.appendChild(drag.g);
    drag.ids.forEach(id => G.cards.get(id).classList.add('dragging'));
  }
  e.preventDefault();
  drag.g.style.left = (e.clientX - drag.ox) + 'px'; drag.g.style.top = (e.clientY - drag.oy) + 'px';
  const t = document.elementFromPoint(e.clientX, e.clientY), tc = t && t.closest('.pc');
  $$('.pc.ib,.pc.ia', grid).forEach(x => x.classList.remove('ib', 'ia'));
  drag.t = null;
  if (tc && grid.contains(tc) && !drag.ids.includes(+tc.dataset.id)) {
    const r = tc.getBoundingClientRect(), rtl = getComputedStyle(grid).direction === 'rtl';
    const before = rtl ? e.clientX > r.left + r.width / 2 : e.clientX < r.left + r.width / 2;
    tc.classList.add(before ? 'ib' : 'ia'); drag.t = { id: +tc.dataset.id, before };
  }
  const m = 70; if (e.clientY < m + 60) scrollBy(0, -14); else if (e.clientY > innerHeight - m) scrollBy(0, 14);
}, { passive: false });
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.on) return;
  justDragged = true; setTimeout(() => justDragged = false, 50);
  d.g.remove(); d.ids.forEach(id => { const c = G.cards.get(id); if (c) c.classList.remove('dragging'); });
  $$('.pc.ib,.pc.ia', grid).forEach(x => x.classList.remove('ib', 'ia'));
  if (!d.t) return;
  gSnap();
  const moving = G.items.filter(x => d.ids.includes(x.id)), rest = G.items.filter(x => !d.ids.includes(x.id));
  let k = rest.findIndex(x => x.id === d.t.id); if (!d.t.before) k++;
  rest.splice(k, 0, ...moving); G.items = rest; gRender();
}
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
grid.addEventListener('touchmove', e => { if (drag && drag.on) e.preventDefault(); }, { passive: false });

/* ======================================================================
   نمایشگر صفحه‌ها (امضا، افزودن متن، فرم)
   ====================================================================== */
const V = { f: null, pages: [], items: [], sel: null, tok: 0 };
const vw = $('#vw');
const vio = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) vRender(V.pages[+e.target.dataset.i]); }, { rootMargin: '400px' });
let BASE = 1.0; // فاصله‌ی خط پایه از بالای سطر نسبت به اندازه‌ی قلم (با line-height 1.5)
async function measureBase() {
  try { await document.fonts.load('100px Vazir'); } catch (e) { }
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;font:100px/1.5 Vazir;white-space:pre';
  d.innerHTML = '<span style="display:inline-block;width:0;height:0;vertical-align:baseline"></span>سلام';
  document.body.appendChild(d); BASE = d.firstChild.offsetTop / 100; d.remove();
}
async function vOpen(f) {
  vio.disconnect(); V.tok++; V.f = f; V.items = []; V.sel = null; vw.innerHTML = ''; V.pages = [];
  const p1 = await f.pdf.getPage(1), v1 = p1.getViewport({ scale: 1 });
  const frag = document.createDocumentFragment();
  for (let i = 0; i < f.n; i++) {
    const el = document.createElement('div'); el.className = 'vp'; el.dataset.i = i; el.style.aspectRatio = v1.width / v1.height;
    el.innerHTML = `<canvas></canvas><div class="ol"></div><span class="vn">${fa(i + 1)} / ${fa(f.n)}</span>`;
    frag.appendChild(el);
    V.pages.push({ i, el, ol: $('.ol', el), W: v1.width, H: v1.height, rw: 0, known: i === 0 });
  }
  vw.appendChild(frag);
  V.pages.forEach(p => { vScale(p); vio.observe(p.el); });
}
function vScale(p) { p.el.style.setProperty('--s', p.el.clientWidth / p.W); }
async function vRender(p, force) {
  if (!p || p.busy) return;
  const tok = V.tok, f = V.f;
  if (!p.known) { const pg = await f.pdf.getPage(p.i + 1), v = pg.getViewport({ scale: 1 }); if (tok !== V.tok) return; p.W = v.width; p.H = v.height; p.known = true; p.el.style.aspectRatio = v.width / v.height; vScale(p); }
  const px = Math.min(2600, Math.round(p.el.clientWidth * (devicePixelRatio || 1)));
  if (!force && Math.abs(px - p.rw) < 24) return;
  p.busy = true;
  try {
    const cv = await RQ.add(() => renderPage(f, p.i, px, { annot: S.tool !== 'forms', maxPx: 8e6 }));
    if (tok !== V.tok) return;
    $('canvas', p.el).replaceWith(cv); p.rw = px;
  } catch (e) { } finally { p.busy = false; }
}
new ResizeObserver(() => { V.pages.forEach(vScale); clearTimeout(V.rt); V.rt = setTimeout(() => V.pages.forEach(p => { const r = p.el.getBoundingClientRect(); if (r.bottom > -400 && r.top < innerHeight + 400) vRender(p); }), 250); }).observe(vw);

function vPlace(it) {
  const el = it.el, p = V.pages[it.page];
  if (el.parentNode !== p.ol) p.ol.appendChild(el);
  el.style.left = (it.x * 100) + '%'; el.style.top = (it.y * 100) + '%';
  if (it.kind === 'sig') { el.style.width = (it.w * 100) + '%'; el.style.height = (it.h * 100) + '%'; }
}
function vSelect(it) {
  V.sel = it; V.items.forEach(x => x.el.classList.toggle('sel', x === it));
  if (S.tool === 'addtext' && it) AT.syncPanel(it);
}
function vRemove(it) { it.el.remove(); V.items = V.items.filter(x => x !== it); if (V.sel === it) V.sel = null; HANDLERS[S.tool].itemsChanged && HANDLERS[S.tool].itemsChanged(); }
/* جابه‌جایی و تغییر اندازه */
let vdrag = null;
vw.addEventListener('pointerdown', e => {
  const el = e.target.closest('.it'); if (!el) return;
  const it = V.items.find(x => x.el === el); if (!it) return;
  const h = e.target.closest('.h');
  if (h && h.classList.contains('x')) { e.preventDefault(); vRemove(it); return; }
  if (h && h.classList.contains('cp')) { e.preventDefault(); SG.copyAll(it); return; }
  if (it.kind === 'txt' && !h && e.target.closest('.te')) { vSelect(it); return; }
  e.preventDefault(); e.stopPropagation();
  vSelect(it);
  const r = V.pages[it.page].el.getBoundingClientRect();
  vdrag = { it, mode: h && h.classList.contains('rs') ? 'rs' : 'mv', x: e.clientX, y: e.clientY, ox: it.x, oy: it.y, ow: it.w, oh: it.h, pw: r.width, ph: r.height, pid: e.pointerId, moved: false };
  try { el.setPointerCapture(e.pointerId); } catch (er) { }
});
vw.addEventListener('pointermove', e => {
  if (!vdrag || e.pointerId !== vdrag.pid) return;
  const d = vdrag, it = d.it, dx = (e.clientX - d.x) / d.pw, dy = (e.clientY - d.y) / d.ph;
  if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 2) d.moved = true;
  if (d.mode === 'mv') {
    // انتقال به صفحه‌ی دیگر
    it.el.style.pointerEvents = 'none';
    const t = document.elementFromPoint(e.clientX, e.clientY); it.el.style.pointerEvents = '';
    const pe = t && t.closest('.vp');
    if (pe && +pe.dataset.i !== it.page) {
      const np = V.pages[+pe.dataset.i], r = pe.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      const op = V.pages[it.page];
      if (it.kind === 'sig') it.h = it.h * (op.H / op.W) * (np.W / np.H);
      const ew = it.kind === 'sig' ? it.w : it.el.offsetWidth / r.width, eh = it.kind === 'sig' ? it.h : it.el.offsetHeight / r.height;
      it.page = np.i; d.pw = r.width; d.ph = r.height; d.x = e.clientX; d.y = e.clientY; d.ox = it.x = fx - ew / 2; d.oy = it.y = fy - eh / 2;
    } else {
      const ew = it.el.offsetWidth / d.pw, eh = it.el.offsetHeight / d.ph;
      it.x = Math.max(-ew * 0.5, Math.min(1 - ew * 0.5, d.ox + dx)); it.y = Math.max(0, Math.min(1 - Math.min(eh, 1) * 0.3, d.oy + dy));
    }
  } else {
    const ar = d.oh / d.ow; // نسبت در واحد کسری؛ دستگیره در گوشه‌ی پایین-راست است
    let nw = Math.max(0.03, Math.min(d.ow + Math.max(dx, dy / ar), 1.2));
    it.w = nw; it.h = nw * ar;
  }
  vPlace(it);
});
const vEnd = e => { if (vdrag && e.pointerId === vdrag.pid) { vdrag = null; } };
vw.addEventListener('pointerup', vEnd); vw.addEventListener('pointercancel', vEnd);
vw.addEventListener('click', e => {
  if (e.target.closest('.it') || e.target.closest('.fw')) return;
  const pe = e.target.closest('.vp'); if (!pe) return;
  const r = pe.getBoundingClientRect(), p = V.pages[+pe.dataset.i];
  const h = HANDLERS[S.tool]; if (h.pageClick) h.pageClick(p, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});

/* ======================================================================
   پیش‌نمایش دقیق (واترمارک و شماره صفحه)
   ====================================================================== */
const PV = { i: 0, tok: 0, t: 0, src: null, srcFor: null };
function pvTarget() { const f = S.files[0]; const r = parseRange(S.tool === 'watermark' ? WM.pages : '', f.n); return r; }
function pvSchedule(now) { if (S.tool !== 'watermark' && S.tool !== 'numbers') return; clearTimeout(PV.t); PV.t = setTimeout(pvRender, now ? 0 : 160); }
async function baseDoc(f) { if (PV.srcFor !== f) { PV.src = await loadDoc(f.bytes); PV.srcFor = f; } return PV.src; }
async function pvRender() {
  const f = S.files[0]; if (!f || f.kind !== 'pdf') return;
  const tok = ++PV.tok; $('#pvS').classList.remove('hide');
  $('#pvT').textContent = `صفحه‌ی ${fa(PV.i + 1)} از ${fa(f.n)}`;
  $('#pvPrev').disabled = PV.i <= 0; $('#pvNext').disabled = PV.i >= f.n - 1;
  try {
    const src = await baseDoc(f);
    const d = await L.PDFDocument.create({ updateMetadata: false });
    const [p] = await d.copyPages(src, [PV.i]); d.addPage(p);
    if (S.tool === 'watermark') { const r = pvTarget(); if (!r.err && r.pages.includes(PV.i)) await applyWatermark(d, [0], WM); }
    else await applyNumbers(d, [0], NM, { real: [PV.i], total: f.n });
    if (tok !== PV.tok) return;
    const bytes = await d.save({ useObjectStreams: false });
    if (tok !== PV.tok) return;
    const doc = await pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
    try {
      const pg = await doc.getPage(1), v1 = pg.getViewport({ scale: 1 });
      const st = $('#stage'), maxW = Math.min(st.clientWidth - 32, 1000), maxH = Math.max(320, innerHeight - 190);
      const css = Math.min(maxW / v1.width, maxH / v1.height), dpr = devicePixelRatio || 1;
      const vp = pg.getViewport({ scale: css * dpr }), cv = document.createElement('canvas');
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: ctx, viewport: vp }).promise;
      if (tok !== PV.tok) return;
      cv.id = 'pvC'; cv.style.width = Math.round(vp.width / dpr) + 'px';
      $('#pvC').replaceWith(cv);
    } finally { doc.destroy(); }
  } catch (e) { if (tok === PV.tok) { console.warn(e); toast(errText(e), true); } }
  finally { if (tok === PV.tok) $('#pvS').classList.add('hide'); }
}
$('#pvPrev').onclick = () => { if (PV.i > 0) { PV.i--; pvSchedule(true); } };
$('#pvNext').onclick = () => { const f = S.files[0]; if (f && PV.i < f.n - 1) { PV.i++; pvSchedule(true); } };

/* ---------------- واترمارک ---------------- */
const WM = Object.assign({ type: 'text', text: 'محرمانه', bold: 1, color: '#c92a2a', size: 64, op: 22, rot: 45, pos: 'cc', tile: false, scale: 30, pages: '' }, store.get('pdft-wm', {}), { img: null });
const wmSave = () => { const { img, ...rest } = WM; store.set('pdft-wm', rest); pvSchedule(); };
function posGrid(id, keys, val, on) {
  const el = $('#' + id);
  el.innerHTML = keys.map(k => `<button data-v="${k}" aria-label="${posName(k)}" title="${posName(k)}"><i></i></button>`).join('');
  return seg(id, val, on);
}
const posName = k => ({ t: 'بالا', c: 'وسط', b: 'پایین' }[k[0]]) + ' ' + ({ r: 'راست', c: 'وسط', l: 'چپ' }[k[1]]);
async function applyWatermark(doc, idxs, o) {
  let font, img;
  if (o.type === 'text') { if (!o.text.trim()) return; font = await embedFa(doc, +o.bold); }
  else { if (!o.img) return; img = o.img.png ? await doc.embedPng(o.img.bytes) : await doc.embedJpg(o.img.bytes); }
  const th = o.rot * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), op = o.op / 100;
  const text = (o.text || '').trim(), color = font ? hexRgb(o.color) : null;
  for (const ix of idxs) {
    const page = doc.getPage(ix), g = geom(page);
    let w, h, lx, ly, size = o.size;
    if (font) w = font.widthOfTextAtSize(text, size), h = size;
    else { w = o.scale / 100 * g.W; h = w * img.height / img.width; }
    let bw = Math.abs(w * c) + Math.abs(h * s), bh = Math.abs(w * s) + Math.abs(h * c);
    // اگر بزرگ‌تر از صفحه است، کوچکش کن تا جا شود
    const fit = Math.min(1, g.W * 0.9 / bw, g.H * 0.9 / bh);
    if (fit < 1) { w *= fit; h *= fit; size *= fit; bw *= fit; bh *= fit; }
    if (font) { lx = -w / 2; ly = -size * 0.3; } else { lx = -w / 2; ly = -h / 2; }
    const pts = [];
    if (o.tile) {
      const gx = Math.max(30, Math.min(bw, bh) * 0.6, (font ? size : h) * 0.8), sx = bw + gx, sy = bh + gx;
      for (let y = g.H + sy, row = 0; y > -sy && pts.length < 600; y -= sy, row++)
        for (let x = (row % 2 ? sx / 2 : 0) - sx; x < g.W + sx; x += sx) pts.push([x + sx / 2, y - sy / 2]);
    } else {
      const m = Math.min(g.W, g.H) * 0.05;
      const cx = o.pos[1] === 'l' ? m + bw / 2 : o.pos[1] === 'r' ? g.W - m - bw / 2 : g.W / 2;
      const cy = o.pos[0] === 't' ? g.H - m - bh / 2 : o.pos[0] === 'b' ? m + bh / 2 : g.H / 2;
      pts.push([cx, cy]);
    }
    for (const [cx, cy] of pts) {
      const P = g.toUser(cx + lx * c - ly * s, cy + lx * s + ly * c), rotate = L.degrees(g.R + o.rot);
      if (font) page.drawText(text, { x: P.x, y: P.y, size, font, color, opacity: op, rotate });
      else page.drawImage(img, { x: P.x, y: P.y, width: w, height: h, opacity: op, rotate });
    }
  }
}

/* ---------------- شماره صفحه ---------------- */
const NM = Object.assign({ tpl: '{n}', dig: 'fa', pos: 'bc', size: 11, mar: 28, start: 1, skip: false, color: '#17181b', head: '' }, store.get('pdft-nm', {}));
const nmSave = () => { store.set('pdft-nm', NM); pvSchedule(); };
async function applyNumbers(doc, idxs, o, ctx) {
  const N = ctx.total, startN = Math.max(0, o.start | 0);
  const numbered = N - (o.skip ? 1 : 0), total = startN + numbered - 1;
  const dg = v => o.dig === 'fa' ? fa(v) : String(v);
  const needBold = false, font = await embedFa(doc, needBold), color = hexRgb(o.color);
  const head = (o.head || '').trim();
  idxs.forEach((ix, k) => {
    const real = ctx.real ? ctx.real[k] : ix;
    const page = doc.getPage(ix), g = geom(page), sz = o.size, m = o.mar;
    const put = (txt, pos) => {
      const w = font.widthOfTextAtSize(txt, sz);
      const u = pos[1] === 'l' ? m : pos[1] === 'r' ? g.W - m - w : (g.W - w) / 2;
      const v = pos[0] === 'b' ? m : g.H - m - sz * 0.75;
      const P = g.toUser(u, v);
      page.drawText(txt, { x: P.x, y: P.y, size: sz, font, color, rotate: L.degrees(g.R) });
    };
    if (!(o.skip && real === 0)) {
      const n = startN + real - (o.skip ? 1 : 0);
      const txt = (o.tpl || '{n}').replace(/\{n\}/g, dg(n)).replace(/\{total\}/g, dg(total));
      if (txt.trim()) put(txt, o.pos);
    }
    if (head && !(o.skip && real === 0)) put(head, (o.pos[0] === 'b' ? 't' : 'b') + 'c');
  });
}

/* ---------------- امضا ---------------- */
const SG = {
  list: store.get('pdft-sigs', []).filter(s => typeof s === 'string' && s.startsWith('data:image/png')),
  cur: null, temp: [],
  all() { return [...this.list, ...this.temp]; },
  render() {
    const el = $('#sigList'), all = this.all();
    if (this.cur && !all.includes(this.cur)) this.cur = null;
    if (!this.cur && all.length) this.cur = all[0];
    el.innerHTML = all.map((u, i) => `<div class="sg" role="button" tabindex="0" data-i="${i}" aria-pressed="${u === this.cur}" aria-label="امضای ${fa(i + 1)}"><img alt="" src="${u}"><button class="x" data-del="${i}" aria-label="حذف این امضا">×</button></div>`).join('') || '<p class="hint" style="grid-column:1/-1">هنوز امضایی نساخته‌ای.</p>';
    vw.classList.toggle('place', !!this.cur && S.tool === 'sign');
  },
  pageClick(p, fx, fy) {
    if (!this.cur) { toast('اول یک امضا بساز یا انتخاب کن.'); openSigDlg(); return; }
    const img = new Image(); img.src = this.cur;
    const go = () => {
      const w = 0.24, h = w * (img.naturalHeight / img.naturalWidth) * (p.W / p.H);
      this.add({ page: p.i, x: Math.max(0, Math.min(1 - w, fx - w / 2)), y: Math.max(0, Math.min(1 - h, fy - h / 2)), w, h, url: this.cur });
    };
    img.complete ? go() : (img.onload = go);
  },
  add(o) {
    const el = document.createElement('div'); el.className = 'it sig';
    el.innerHTML = `<img alt="امضا" src="${o.url}"><button class="h x" aria-label="حذف">${svg('x', 3)}</button><button class="h rs" aria-label="تغییر اندازه">${svg('resize', 2.4)}</button><button class="h cp" title="گذاشتن روی همه‌ی صفحه‌ها" aria-label="گذاشتن روی همه‌ی صفحه‌ها">${svg('copy', 2.2)}</button>`;
    const it = { ...o, kind: 'sig', el };
    V.items.push(it); vPlace(it); vSelect(it); this.itemsChanged();
    return it;
  },
  copyAll(it) {
    let n = 0;
    V.pages.forEach(p => { if (p.i === it.page || V.items.some(x => x.kind === 'sig' && x.page === p.i && x.url === it.url)) return; const src = V.pages[it.page]; this.add({ page: p.i, x: it.x, y: it.y, w: it.w, h: it.h * (src.H / src.W) * (p.W / p.H), url: it.url }); n++; });
    vSelect(it); toast(n ? `امضا روی ${fa(n)} صفحه‌ی دیگر هم گذاشته شد.` : 'همه‌ی صفحه‌ها این امضا را دارند.');
  },
  itemsChanged() {
    const n = V.items.length, el = $('#sigItems');
    el.classList.toggle('hide', !n);
    if (n) { const pages = [...new Set(V.items.map(x => x.page + 1))].sort((a, b) => a - b); el.innerHTML = `<div class="hint">${fa(n)} امضا روی صفحه‌ی ${fa(pages.join('، '))}</div><button class="sbtn danger" id="sigRmAll">برداشتن همه</button>`; $('#sigRmAll').onclick = () => { [...V.items].forEach(vRemove); }; }
  },
};
$('#sigList').addEventListener('click', e => {
  const d = e.target.closest('[data-del]');
  const all = SG.all();
  if (d) { const u = all[+d.dataset.del]; SG.list = SG.list.filter(x => x !== u); SG.temp = SG.temp.filter(x => x !== u); store.set('pdft-sigs', SG.list); SG.render(); return; }
  const s = e.target.closest('.sg'); if (s) { SG.cur = all[+s.dataset.i]; SG.render(); toast('حالا روی صفحه کلیک کن.'); }
});
$('#sigNew').onclick = () => openSigDlg();

/* دیالوگ ساخت امضا */
const SD = { tab: store.get('pdft-sigtab', 'draw'), color: '#1a2a6c', w: 3.5, strokes: [], cur: null, style: '0', img: null };
function trimCanvas(cv, pad) {
  const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data;
  let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(cv.width - 1, x1 + pad); y1 = Math.min(cv.height - 1, y1 + pad);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
function sigSize() { const cv = $('#sigCv'), r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); drawStrokes(cv, cv.width / r.width); }
function drawStrokes(cv, sc) {
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of SD.strokes) {
    c.strokeStyle = s.color; c.fillStyle = s.color; c.lineWidth = s.w * sc;
    const p = s.pts;
    if (p.length === 1) { c.beginPath(); c.arc(p[0][0] * sc, p[0][1] * sc, s.w * sc / 2, 0, 7); c.fill(); continue; }
    c.beginPath(); c.moveTo(p[0][0] * sc, p[0][1] * sc);
    for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0] * sc, p[i][1] * sc, (p[i][0] + p[i + 1][0]) / 2 * sc, (p[i][1] + p[i + 1][1]) / 2 * sc);
    c.lineTo(p[p.length - 1][0] * sc, p[p.length - 1][1] * sc); c.stroke();
  }
}
const pad = $('#sigCv');
pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); const r = pad.getBoundingClientRect(); SD.cur = { color: SD.color, w: SD.w, pts: [[e.clientX - r.left, e.clientY - r.top]] }; SD.strokes.push(SD.cur); drawStrokes(pad, pad.width / r.width); });
pad.addEventListener('pointermove', e => { if (!SD.cur) return; const r = pad.getBoundingClientRect(); const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of evs) SD.cur.pts.push([ev.clientX - r.left, ev.clientY - r.top]); drawStrokes(pad, pad.width / r.width); });
const padEnd = () => { SD.cur = null; };
pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);
$('#sigUndo').onclick = () => { SD.strokes.pop(); sigSize(); };
$('#sigClear').onclick = () => { SD.strokes = []; sigSize(); };
$('#sigColor').innerHTML = ['#111111', '#1a2a6c', '#0b5ed7', '#b02a37'].map(c => `<button style="background:${c}" data-v="${c}" aria-label="رنگ"></button>`).join('');
const sigColorSet = v => $$('#sigColor button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
$('#sigColor').onclick = e => { const b = e.target.closest('button'); if (b) { SD.color = b.dataset.v; sigColorSet(SD.color); drawTyped(); recolorImg(); } };
sigColorSet(SD.color);
seg('sigW', SD.w, v => { SD.w = +v; });
function drawTyped() {
  const cv = $('#sigTypeCv'), name = $('#sigName').value.trim() || 'امضای من';
  const st = SD.style, fs = 110;
  const font = (st === '1' ? '800 ' : st === '3' ? '200 ' : '500 ') + fs + 'px Vazir';
  const c0 = cv.getContext('2d'); c0.font = font;
  const w = Math.ceil(c0.measureText(name).width * (st === '3' ? 1.25 : 1)) + 120;
  cv.width = w; cv.height = 230;
  const c = cv.getContext('2d'); c.font = font; c.fillStyle = SD.color; c.textBaseline = 'alphabetic'; c.direction = 'rtl'; c.textAlign = 'center';
  c.save(); c.translate(w / 2, 150);
  if (st === '2') c.transform(1, 0, -0.28, 1, 0, 0);
  if (st === '3') c.scale(1.25, 1);
  c.fillText(name, 0, 0); c.restore();
}
$('#sigName').addEventListener('input', drawTyped);
seg('sigStyle', SD.style, v => { SD.style = v; drawTyped(); });
$('#sigImgPick').onclick = () => { $('#imgIn').dataset.for = 'sig'; $('#imgIn').click(); };
function recolorImg() {
  const cv = $('#sigImgCv'); if (!SD.img) { cv.width = 10; cv.height = 4; return; }
  const im = SD.img, sc = Math.min(1, 1400 / Math.max(im.width, im.height));
  cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
  const c = cv.getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);
  if ($('#sigKey').checked) {
    const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      const a = l >= 215 ? 0 : l <= 150 ? 255 : Math.round((215 - l) / 65 * 255);
      p[i + 3] = Math.min(p[i + 3], a);
    }
    c.putImageData(d, 0, 0);
  }
}
$('#sigKey').onchange = recolorImg;
function sigTab(v) {
  SD.tab = v; store.set('pdft-sigtab', v);
  $('#sigDraw').classList.toggle('hide', v !== 'draw'); $('#sigType').classList.toggle('hide', v !== 'type'); $('#sigImg').classList.toggle('hide', v !== 'image');
  if (v === 'draw') requestAnimationFrame(sigSize); if (v === 'type') drawTyped();
}
const sigTabSet = seg('sigTab', SD.tab, sigTab);
function openSigDlg() { $('#sigDlg').classList.remove('hide'); sigTabSet(SD.tab); sigTab(SD.tab); }
const closeSigDlg = () => $('#sigDlg').classList.add('hide');
$('#sigCancel').onclick = closeSigDlg;
$('#sigOk').onclick = () => {
  let src;
  if (SD.tab === 'draw') {
    if (!SD.strokes.length) { toast('اول امضا را بکش.'); return; }
    const r = pad.getBoundingClientRect(), cv = document.createElement('canvas'), k = 3;
    cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); drawStrokes(cv, k); src = cv;
  } else if (SD.tab === 'type') { if (!$('#sigName').value.trim()) { toast('نامت را بنویس.'); return; } drawTyped(); src = $('#sigTypeCv'); }
  else { if (!SD.img) { toast('اول عکس امضا را انتخاب کن.'); return; } src = $('#sigImgCv'); }
  const t = trimCanvas(src, 6); if (!t) { toast('چیزی برای امضا پیدا نشد.'); return; }
  let out = t; if (t.width > 1600) { out = document.createElement('canvas'); out.width = 1600; out.height = Math.round(t.height * 1600 / t.width); out.getContext('2d').drawImage(t, 0, 0, out.width, out.height); }
  const url = out.toDataURL('image/png');
  if ($('#sigSave').checked) { SG.list = [url, ...SG.list.filter(x => x !== url)].slice(0, 8); if (!store.set('pdft-sigs', SG.list)) { SG.list.shift(); SG.temp.unshift(url); toast('حافظه‌ی مرورگر اجازه‌ی ذخیره نداد؛ فقط همین بار استفاده می‌شود.'); } }
  else SG.temp.unshift(url);
  SG.cur = url; SG.render(); closeSigDlg();
  SD.strokes = [];
  toast('حالا روی صفحه کلیک کن تا امضا آن‌جا بنشیند.');
};

/* ---------------- افزودن متن ---------------- */
const AT = Object.assign({ size: 14, color: '#17181b', bold: '0', bg: false }, store.get('pdft-at', {}));
AT.save = () => store.set('pdft-at', { size: AT.size, color: AT.color, bold: AT.bold, bg: AT.bg });
AT.apply = it => {
  const te = $('.te', it.el);
  te.style.fontSize = `calc(var(--s) * ${it.size}px)`; te.style.color = it.color; te.style.fontWeight = it.bold === '1' ? 700 : 400;
  it.el.classList.toggle('bg', !!it.bg);
};
AT.syncPanel = it => { atSize(it.size); atColor(it.color); atBold(it.bold); $('#atBg').checked = !!it.bg; };
AT.edit = (k, v) => { AT[k] = v; AT.save(); if (V.sel && V.sel.kind === 'txt') { V.sel[k] = v; AT.apply(V.sel); } };
AT.add = (p, fx, fy) => {
  const el = document.createElement('div'); el.className = 'it txt';
  el.innerHTML = `<div class="te" dir="auto" contenteditable="true" spellcheck="false"></div><button class="h mv" aria-label="جابه‌جایی">${svg('move', 2.2)}</button><button class="h x" aria-label="حذف">${svg('x', 3)}</button>`;
  const it = { kind: 'txt', el, page: p.i, x: fx, y: Math.max(0, fy - (AT.size * 1.5 / p.H) / 2), size: AT.size, color: AT.color, bold: AT.bold, bg: AT.bg };
  V.items.push(it); vPlace(it); AT.apply(it); vSelect(it);
  const te = $('.te', el);
  te.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
  te.addEventListener('keydown', e => { if (e.key === 'Escape') te.blur(); });
  te.addEventListener('blur', () => setTimeout(() => { if (!te.innerText.trim() && document.activeElement !== te && V.items.includes(it)) vRemove(it); }, 150));
  te.addEventListener('input', () => AT.count());
  setTimeout(() => te.focus(), 0);
  AT.count();
  return it;
};
AT.count = () => { const n = V.items.filter(x => x.kind === 'txt' && $('.te', x.el).innerText.trim()).length; $('#atCount').textContent = n ? `${fa(n)} نوشته روی صفحه‌ها` : 'هنوز چیزی ننوشته‌ای.'; };
const atSize = range('atSize', AT.size, v => fa(v) + ' pt', v => AT.edit('size', v));
const atColor = swatches('atColor', AT.color, v => AT.edit('color', v));
const atBold = seg('atBold', AT.bold, v => AT.edit('bold', v));
$('#atBg').checked = AT.bg; $('#atBg').onchange = e => AT.edit('bg', e.target.checked);
async function drawTextItems(doc, items) {
  const fonts = {};
  for (const it of items) {
    const raw = $('.te', it.el).innerText.replace(/ /g, ' ').replace(/\n$/, '');
    if (!raw.trim()) continue;
    const font = fonts[it.bold] || (fonts[it.bold] = await embedFa(doc, it.bold === '1'));
    const page = doc.getPage(it.page), g = geom(page), p = V.pages[it.page];
    const s = p.el.clientWidth / p.W, sz = it.size, lh = 1.5 * sz;
    const lines = raw.split('\n'), rtl = TextShape.firstStrong(raw) === 'rtl';
    const boxW = $('.te', it.el).offsetWidth / s, left = it.x * g.W, top = it.y * g.H;
    if (it.bg) {
      const P = g.toUser(left - 1, g.H - (top + lines.length * lh) - 1);
      page.drawRectangle({ x: P.x, y: P.y, width: boxW + 2, height: lines.length * lh + 2, color: L.rgb(1, 1, 1), rotate: L.degrees(g.R) });
    }
    // مثل مرورگر: جهت کل کادر از اولین حرف قوی متن می‌آید و برای همه‌ی سطرها یکسان است
    font.__base = rtl ? 'rtl' : 'ltr';
    lines.forEach((ln, k) => {
      if (!ln.trim()) return;
      const w = font.widthOfTextAtSize(ln, sz);
      const u = rtl ? left + boxW - w : left, base = top + k * lh + BASE * sz;
      const P = g.toUser(u, g.H - base);
      page.drawText(ln, { x: P.x, y: P.y, size: sz, font, color: hexRgb(it.color), rotate: L.degrees(g.R) });
    });
    font.__base = undefined;
  }
}

/* ---------------- فرم ---------------- */
const FM = { fields: [], xfa: false };
function fieldType(fl) {
  if (fl instanceof L.PDFTextField) return 'text';
  if (fl instanceof L.PDFCheckBox) return 'check';
  if (fl instanceof L.PDFRadioGroup) return 'radio';
  if (fl instanceof L.PDFDropdown) return 'combo';
  if (fl instanceof L.PDFOptionList) return 'list';
  if (fl instanceof L.PDFSignature) return 'sig';
  return 'button';
}
const TYPE_FA = { text: 'متن', check: 'تیک', radio: 'گزینه‌ای', combo: 'فهرست کشویی', list: 'فهرست', sig: 'امضای دیجیتال', button: 'دکمه' };
async function formsInit(f) {
  FM.fields = [];
  const doc = await loadDoc(f.bytes);
  let fields = [];
  try { const form = doc.getForm(); fields = form.getFields(); FM.xfa = !!form.acroForm.dict.lookup(L.PDFName.of('XFA')); } catch (e) { console.warn(e); }
  const pmap = new Map(), pages = doc.getPages();
  pages.forEach((p, i) => { const an = p.node.Annots(); if (an) for (let k = 0; k < an.size(); k++) { const d = an.lookup(k); if (d) pmap.set(d, i); } });
  for (const fl of fields) {
    const type = fieldType(fl), st = { name: fl.getName(), type, ro: fl.isReadOnly(), widgets: [], els: [] };
    try {
      if (type === 'text') { st.value = fl.getText() || ''; st.multi = fl.isMultiline(); st.max = fl.getMaxLength(); }
      else if (type === 'check') st.value = fl.isChecked();
      else if (type === 'radio') { st.value = fl.getSelected() || ''; }
      else if (type === 'combo') { st.options = fl.getOptions(); st.value = fl.getSelected()[0] || ''; st.edit = fl.isEditable(); }
      else if (type === 'list') { st.options = fl.getOptions(); st.value = fl.getSelected(); st.multiSel = fl.isMultiselect(); }
    } catch (e) { st.value = ''; }
    st.init = JSON.stringify(st.value);
    const ws = fl.acroField.getWidgets();
    ws.forEach(w => {
      let pi = pmap.get(w.dict);
      if (pi === undefined) { const pr = w.P(); if (pr) pi = pages.findIndex(p => p.ref === pr); }
      if (pi === undefined || pi < 0) return;
      const r = w.getRectangle(), g = geom(pages[pi]);
      const a = g.toVis(r.x, r.y), b = g.toVis(r.x + r.width, r.y + r.height);
      const u0 = Math.min(a.u, b.u), u1 = Math.max(a.u, b.u), v0 = Math.min(a.v, b.v), v1 = Math.max(a.v, b.v);
      let on = null; if (type === 'radio' || type === 'check') { try { const ov = w.getOnValue(); on = ov ? ov.decodeText() : null; } catch (e) { } }
      st.widgets.push({ page: pi, x: u0 / g.W, y: 1 - v1 / g.H, w: (u1 - u0) / g.W, h: (v1 - v0) / g.H, hpt: v1 - v0, on });
    });
    FM.fields.push(st);
  }
  formsUI();
}
function formsUI() {
  const n = FM.fields.length, usable = FM.fields.filter(x => x.type !== 'button' && x.type !== 'sig');
  $('#fmInfo').className = 'note' + (usable.length ? '' : ' w');
  $('#fmInfo').innerHTML = usable.length ? `${fa(usable.length)} فیلد قابل پر کردن پیدا شد. روی خود صفحه پرشان کن یا از فهرست زیر انتخاب کن.` + (FM.xfa ? '<br>این فرم XFA هم دارد که هنگام ذخیره حذف می‌شود تا فیلدهای استاندارد نمایش داده شوند.' : '') : (n ? 'فیلدهای این فایل قابل پر کردن نیستند (فقط دکمه یا امضای دیجیتال).' : 'این PDF فرم قابل پر کردن ندارد.') + ' برای نوشتن روی صفحه از <a href="#addtext" id="fmToText">ابزار «افزودن متن»</a> استفاده کن.';
  const tt = $('#fmToText'); if (tt) tt.onclick = e => { e.preventDefault(); const f = S.files[0]; S.carry = f ? [new File([f.bytes], f.name, { type: 'application/pdf' })] : null; location.hash = 'addtext'; };
  $('#fmGo').disabled = !usable.length; $('#fmReset').disabled = !usable.length;
  $('#fmList').innerHTML = usable.slice(0, 300).map(st => `<button class="fi" data-n="${esc(st.name)}" style="text-align:start"><i style="background:var(--acc)"></i><div><b dir="auto">${esc(st.name)}</b>${TYPE_FA[st.type]}${st.ro ? ' · فقط‌خواندنی' : ''}${st.widgets.length ? ' · صفحه‌ی ' + fa(st.widgets[0].page + 1) : ''}</div></button>`).join('');
  // کنترل‌ها روی صفحه
  FM.fields.forEach((st, si) => {
    st.els = [];
    st.widgets.forEach((w, wi) => {
      if (st.type === 'button' || st.type === 'sig') return;
      const el = document.createElement('div'); el.className = 'fw' + (st.ro ? ' ro' : ''); el.dataset.si = si;
      el.style.cssText = `left:${w.x * 100}%;top:${w.y * 100}%;width:${w.w * 100}%;height:${w.h * 100}%`;
      const fs = `calc(var(--s) * ${Math.max(6, Math.min(st.multi ? 11 : w.hpt * 0.62, 13)).toFixed(1)}px)`;
      let c;
      if (st.type === 'text') {
        c = document.createElement(st.multi ? 'textarea' : 'input'); c.dir = 'auto'; c.value = st.value; if (st.max) c.maxLength = st.max;
        c.oninput = () => { st.value = c.value; st.els.forEach(x => { if (x !== c) x.value = c.value; }); };
      } else if (st.type === 'check') {
        c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!st.value;
        c.onchange = () => { st.value = c.checked; st.els.forEach(x => { if (x !== c) x.checked = c.checked; }); };
      } else if (st.type === 'radio') {
        c = document.createElement('input'); c.type = 'radio'; c.name = 'fmr' + si; c.value = w.on || String(wi); c.checked = st.value && st.value === w.on;
        c.onchange = () => { if (c.checked) st.value = w.on || ''; };
        c.onclick = () => { if (st.last === c && st.value) { c.checked = false; st.value = ''; st.last = null; } else st.last = c; };
      } else {
        c = document.createElement('select'); if (st.type === 'list' && st.multiSel) c.multiple = true;
        c.innerHTML = (st.type === 'combo' ? '<option value="">—</option>' : '') + st.options.map(o => `<option>${esc(o)}</option>`).join('');
        if (st.type === 'combo' && st.value && !st.options.includes(st.value)) c.insertAdjacentHTML('beforeend', `<option>${esc(st.value)}</option>`);
        if (st.type === 'combo') c.value = st.value; else [...c.options].forEach(o => o.selected = st.value.includes(o.value));
        c.onchange = () => { st.value = st.type === 'combo' ? c.value : [...c.selectedOptions].map(o => o.value); };
      }
      c.style.fontSize = fs; c.disabled = st.ro; c.setAttribute('aria-label', st.name); c.title = st.name;
      if (c.type === 'checkbox' || c.type === 'radio') { c.style.width = '100%'; c.style.height = '100%'; }
      el.appendChild(c); st.els.push(c);
      V.pages[w.page].ol.appendChild(el);
    });
  });
}
$('#fmList').addEventListener('click', e => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  const st = FM.fields.find(x => x.name === b.dataset.n); if (!st || !st.els.length) return;
  const el = st.els[0].closest('.fw'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => st.els[0].focus({ preventScroll: true }), 400);
});
$('#fmReset').onclick = () => { FM.fields.forEach(st => { if (st.ro) return; st.value = st.type === 'check' ? false : st.type === 'list' ? [] : ''; st.els.forEach(c => { if (c.type === 'checkbox' || c.type === 'radio') c.checked = false; else if (c.multiple) [...c.options].forEach(o => o.selected = false); else c.value = ''; }); }); toast('همه‌ی فیلدها خالی شد.'); };

/* ======================================================================
   فشرده‌سازی
   ====================================================================== */
const CM = Object.assign({ mode: 'smart', preset: 'mid', dpi: 120, q: 60, gray: false, strip: false }, store.get('pdft-cm', {}));
const PRESETS = { smart: { low: [96, 45], mid: [144, 60], high: [200, 78] }, raster: { low: [72, 45], mid: [110, 60], high: [150, 72] } };
function cmParams() { if (CM.preset === 'custom') return [CM.dpi, CM.q]; return PRESETS[CM.mode === 'raster' ? 'raster' : 'smart'][CM.preset]; }
function unpredict(data, w, h, comps, pred) {
  if (pred < 10) return pred === 1 ? data : null;
  const row = w * comps, out = new Uint8Array(row * h);
  let p = 0;
  for (let y = 0; y < h; y++) {
    if (p >= data.length) return null;
    const ft = data[p++], o = y * row, pr = o - row;
    for (let x = 0; x < row; x++) {
      const raw = data[p++] || 0, a = x >= comps ? out[o + x - comps] : 0, b = y ? out[pr + x] : 0, c = (y && x >= comps) ? out[pr + x - comps] : 0;
      let v;
      switch (ft) {
        case 0: v = raw; break; case 1: v = raw + a; break; case 2: v = raw + b; break; case 3: v = raw + ((a + b) >> 1); break;
        case 4: { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); break; }
        default: return null;
      }
      out[o + x] = v & 255;
    }
  }
  return out;
}
function csComps(ctx, cs) {
  cs = ctx.lookup(cs);
  if (cs instanceof L.PDFName) { const n = cs.asString(); return n === '/DeviceRGB' || n === '/CalRGB' ? 3 : n === '/DeviceGray' || n === '/CalGray' ? 1 : 0; }
  if (cs instanceof L.PDFArray && cs.size()) {
    const k = cs.lookup(0); const kn = k && k.asString ? k.asString() : '';
    if (kn === '/ICCBased') { const st = cs.lookup(1); const nn = st && st.dict && st.dict.lookup(L.PDFName.of('N')); const n = nn && nn.asNumber ? nn.asNumber() : 0; return n === 3 || n === 1 ? n : 0; }
    if (kn === '/CalRGB') return 3; if (kn === '/CalGray') return 1;
  }
  return 0;
}
const toBlobP = (cv, type, q) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), type, q));
async function recompressImages(doc, dpi, q, gray) {
  const ctx = doc.context, N = k => L.PDFName.of(k);
  const masks = new Set(), cands = [];
  let maxSide = 0; doc.getPages().forEach(p => { const { width, height } = p.getSize(); maxSide = Math.max(maxSide, width, height); });
  const maxDim = Math.max(64, Math.round(maxSide / 72 * dpi));
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof L.PDFRawStream)) continue;
    const d = obj.dict; if (d.lookup(N('Subtype')) !== N('Image')) continue;
    const sm = d.get(N('SMask')), mk = d.get(N('Mask'));
    if (sm instanceof L.PDFRef) masks.add(sm.tag); if (mk instanceof L.PDFRef) masks.add(mk.tag);
    cands.push([ref, obj]);
  }
  let done = 0, saved = 0, changed = 0;
  for (const [ref, obj] of cands) {
    busy.check(); busy.set(`فشرده‌سازی عکس‌ها: ${fa(++done)} از ${fa(cands.length)}`, done / cands.length);
    if (masks.has(ref.tag) || obj.contents.length < 12000) continue;
    const d = obj.dict;
    const im = d.lookup(N('ImageMask')); if (im && im.asBoolean && im.asBoolean()) continue;
    if (d.lookup(N('Decode')) || d.lookup(N('Mask')) instanceof L.PDFArray) continue;
    const bpc = d.lookup(N('BitsPerComponent')), W = d.lookup(N('Width')), H = d.lookup(N('Height'));
    if (!bpc || bpc.asNumber() !== 8 || !W || !H) continue;
    const w = W.asNumber(), h = H.asNumber(); if (w < 48 || h < 48 || w * h > 60e6) continue;
    const comps = csComps(ctx, d.get(N('ColorSpace'))); if (!comps) continue;
    let flt = d.lookup(N('Filter')), fl = [];
    if (flt instanceof L.PDFName) fl = [flt.asString()]; else if (flt instanceof L.PDFArray) for (let i = 0; i < flt.size(); i++) fl.push(flt.lookup(i).asString());
    let src = null;
    const DEC = ['/FlateDecode', '/LZWDecode', '/ASCII85Decode', '/ASCIIHexDecode', '/RunLengthDecode'];
    try {
      if (fl.length && fl[fl.length - 1] === '/DCTDecode' && fl.slice(0, -1).every(x => DEC.includes(x))) {
        let jpg = obj.contents;
        if (fl.length > 1) jpg = L.decodePDFRawStream({ dict: ctx.obj({ Filter: fl.slice(0, -1).map(x => L.PDFName.of(x.slice(1))) }), contents: obj.contents }).decode();
        src = await createImageBitmap(new Blob([jpg], { type: 'image/jpeg' }));
      } else if (fl.every(x => DEC.includes(x))) {
        let raw = fl.length ? L.decodePDFRawStream(obj).decode() : obj.contents;
        let dp = d.lookup(N('DecodeParms'));
        if (dp instanceof L.PDFArray) { let q = null; for (let i = 0; i < dp.size(); i++) { const x = dp.lookup(i); if (x instanceof L.PDFDict) q = x; } dp = q; }
        const pr = dp instanceof L.PDFDict ? dp.lookup(N('Predictor')) : null;
        if (pr && pr.asNumber() > 1) raw = unpredict(raw, w, h, comps, pr.asNumber());
        if (!raw || raw.length < w * h * comps) continue;
        const id = new ImageData(w, h), px = id.data;
        for (let i = 0, j = 0; i < w * h; i++, j += comps) { const o = i * 4; if (comps === 3) { px[o] = raw[j]; px[o + 1] = raw[j + 1]; px[o + 2] = raw[j + 2]; } else { px[o] = px[o + 1] = px[o + 2] = raw[j]; } px[o + 3] = 255; }
        src = await createImageBitmap(id);
      } else continue;
    } catch (e) { continue; }
    const sc = Math.min(1, maxDim / Math.max(w, h)), tw = Math.max(1, Math.round(w * sc)), th = Math.max(1, Math.round(h * sc));
    const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
    if (gray) c.filter = 'grayscale(1)';
    c.drawImage(src, 0, 0, tw, th); if (src.close) src.close();
    let out;
    try { out = new Uint8Array(await (await toBlobP(cv, 'image/jpeg', q / 100)).arrayBuffer()); } catch (e) { continue; }
    cv.width = cv.height = 0;
    if (out.length >= obj.contents.length * 0.92) continue;
    const nd = ctx.obj({});
    for (const [k, v] of d.entries()) { const kn = k.asString(); if (!['/Filter', '/DecodeParms', '/Length', '/Width', '/Height', '/BitsPerComponent', '/ColorSpace'].includes(kn)) nd.set(k, v); }
    nd.set(N('Width'), L.PDFNumber.of(tw)); nd.set(N('Height'), L.PDFNumber.of(th)); nd.set(N('BitsPerComponent'), L.PDFNumber.of(8));
    nd.set(N('ColorSpace'), comps === 3 && !gray ? d.get(N('ColorSpace')) : N('DeviceRGB'));
    nd.set(N('Filter'), N('DCTDecode'));
    ctx.assign(ref, L.PDFRawStream.of(nd, out));
    saved += obj.contents.length - out.length; changed++;
    if (changed % 4 === 0) await frame();
  }
  return { images: cands.length, changed, saved };
}
function stripMeta(doc) {
  const ctx = doc.context, N = k => L.PDFName.of(k);
  delete ctx.trailerInfo.Info;
  doc.catalog.delete(N('Metadata')); doc.catalog.delete(N('PieceInfo'));
  doc.getPages().forEach(p => { p.node.delete(N('Metadata')); p.node.delete(N('PieceInfo')); p.node.delete(N('Thumb')); });
}
async function deflate(bytes) {
  const cs = new CompressionStream('deflate'); const w = cs.writable.getWriter(); w.write(bytes); w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}
async function optimizeStructure(doc) {
  const ctx = doc.context, keep = new Set(), stack = [ctx.trailerInfo.Root, ctx.trailerInfo.Info, ctx.trailerInfo.Encrypt].filter(Boolean);
  while (stack.length) {
    const o = stack.pop();
    if (o instanceof L.PDFRef) { if (keep.has(o.tag)) continue; keep.add(o.tag); const t = ctx.lookup(o); if (t) stack.push(t); }
    else if (o instanceof L.PDFDict) { for (const [, v] of o.entries()) stack.push(v); }
    else if (o instanceof L.PDFArray) { for (let i = 0; i < o.size(); i++) stack.push(o.get(i)); }
    else if (o instanceof L.PDFStream) stack.push(o.dict);
  }
  let removed = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!keep.has(ref.tag)) { ctx.delete(ref); removed++; }
  if (typeof CompressionStream !== 'undefined') {
    for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
      if (!(obj instanceof L.PDFRawStream) || obj.dict.get(L.PDFName.of('Filter')) || obj.contents.length < 200) continue;
      const t = obj.dict.lookup(L.PDFName.of('Type')); if (t === L.PDFName.of('XRef') || t === L.PDFName.of('Metadata')) continue;
      try { const c = await deflate(obj.contents); if (c.length < obj.contents.length * 0.9) { obj.dict.set(L.PDFName.of('Filter'), L.PDFName.of('FlateDecode')); obj.dict.delete(L.PDFName.of('DecodeParms')); ctx.assign(ref, L.PDFRawStream.of(obj.dict, c)); } } catch (e) { }
    }
  }
  return removed;
}
async function rasterize(f, dpi, q, gray) {
  const out = await L.PDFDocument.create({ updateMetadata: false });
  for (let i = 0; i < f.n; i++) {
    busy.check(); busy.set(`تبدیل صفحه‌ی ${fa(i + 1)} از ${fa(f.n)}`, i / f.n);
    const page = await f.pdf.getPage(i + 1), v1 = page.getViewport({ scale: 1 });
    const cv = await renderPage(f, i, v1.width * dpi / 72, { maxPx: 30e6, print: true });
    if (gray) { const c = cv.getContext('2d'); c.filter = 'grayscale(1)'; c.drawImage(cv, 0, 0); c.filter = 'none'; }
    const jpg = new Uint8Array(await (await toBlobP(cv, 'image/jpeg', q / 100)).arrayBuffer());
    cv.width = cv.height = 0;
    const img = await out.embedJpg(jpg), p = out.addPage([v1.width, v1.height]);
    p.drawImage(img, { x: 0, y: 0, width: v1.width, height: v1.height });
    if (i % 3 === 2) await frame();
  }
  return out;
}

/* ======================================================================
   کارت اطلاعات فایل
   ====================================================================== */
async function infoCard(f, extra = '') {
  const box = $('#info');
  box.innerHTML = `<div class="fcard"><div><canvas width="10" height="14"></canvas></div><div><h3 dir="auto"></h3><dl class="kv" id="kv"></dl></div></div>${extra}`;
  $('h3', box).textContent = f.name;
  const kv = [['صفحه‌ها', fa(f.n)], ['حجم', size(f.origSize || f.size)]];
  if (f.ver) kv.push(['نسخه‌ی PDF', fa(f.ver)]);
  kv.push(['رمز', f.enc ? (f.enc.hadPw ? 'داشت؛ با رمز ' + (f.enc.owner ? 'مالک' : 'کاربر') + ' باز شد' : 'رمز باز کردن نداشت ولی محدودیت داشت') : 'ندارد']);
  try {
    const md = await f.pdf.getMetadata(); const i = md.info || {};
    if (i.Title) kv.push(['عنوان', i.Title]); if (i.Author) kv.push(['نویسنده', i.Author]); if (i.Producer) kv.push(['تولیدکننده', i.Producer]);
    if (i.IsAcroFormPresent) kv.push(['فرم', 'دارد']);
  } catch (e) { }
  $('#kv').innerHTML = kv.map(([k, v]) => `<dt>${k}</dt><dd dir="auto">${esc(v)}</dd>`).join('');
  try { const cv = await renderPage(f, 0, 320); cv.style.width = '100%'; $('.fcard canvas', box).replaceWith(cv); } catch (e) { }
}

/* ======================================================================
   هندلرهای ابزارها
   ====================================================================== */
const ORG = Object.assign({ size: 'a4', margin: '18' }, store.get('pdft-org', {}));
seg('imgSize', ORG.size, v => { ORG.size = v; store.set('pdft-org', ORG); });
seg('imgMargin', ORG.margin, v => { ORG.margin = v; store.set('pdft-org', ORG); });
async function embedImage(out, f) {
  if (f.mime === 'image/jpeg' && f.ori <= 1) { try { return await out.embedJpg(f.bytes); } catch (e) { } }
  if (f.mime === 'image/png') { try { return await out.embedPng(f.bytes); } catch (e) { } }
  const cv = document.createElement('canvas'); cv.width = f.w; cv.height = f.h;
  const c = cv.getContext('2d');
  if (f.mime === 'image/jpeg') { c.fillStyle = '#fff'; c.fillRect(0, 0, f.w, f.h); }
  c.drawImage(f.bmp, 0, 0);
  const jpg = f.mime === 'image/jpeg' || f.mime === 'image/avif';
  const b = new Uint8Array(await (await toBlobP(cv, jpg ? 'image/jpeg' : 'image/png', 0.92)).arrayBuffer());
  cv.width = cv.height = 0;
  return jpg ? out.embedJpg(b) : out.embedPng(b);
}
async function addImagePage(out, f) {
  const img = await embedImage(out, f), m = +ORG.margin;
  let pw, ph;
  if (ORG.size === 'fit') { let k = 0.75; const mx = Math.max(f.w, f.h) * k; if (mx > 5000) k *= 5000 / mx; pw = f.w * k + 2 * m; ph = f.h * k + 2 * m; }
  else { [pw, ph] = ORG.size === 'letter' ? [612, 792] : [595.28, 841.89]; if (f.w > f.h) [pw, ph] = [ph, pw]; }
  const p = out.addPage([pw, ph]), aw = pw - 2 * m, ah = ph - 2 * m, sc = Math.min(aw / f.w, ah / f.h), w = f.w * sc, h = f.h * sc;
  p.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  return p;
}
const orgUpdate = () => {
  const imgs = S.files.some(f => f.kind === 'img');
  $('#imgOpts').classList.toggle('hide', !imgs);
  const t = S.tool;
  $('#orgGoT').textContent = t === 'merge' ? 'ادغام و دانلود' : t === 'img2pdf' ? 'ساخت PDF' : 'ذخیره‌ی PDF';
  const f = S.files[0]; if (f && !$('#orgName').dataset.touched) $('#orgName').value = `${f.base}-${TB[t].sfx}`;
};
$('#orgName').oninput = e => { e.target.dataset.touched = 1; };
const orgHandler = {
  enter() { gReset('org'); orgUpdate(); $('#orgName').value = ''; delete $('#orgName').dataset.touched; },
  async loaded(fs) { fs.forEach(gAddFile); gRender(); orgUpdate(); },
  removed(f) { G.items = G.items.filter(x => x.f !== f); G.items.forEach(x => G.sel.delete(x.id)); gRender(); orgUpdate(); },
  reordered() { gSnap(); const order = new Map(S.files.map((f, i) => [f.id, i])); const blanks = []; G.items = G.items.filter(x => x.blank ? (blanks.push(x), false) : true).sort((a, b) => order.get(a.f.id) - order.get(b.f.id) || 0); G.items.push(...blanks); gRender(); },
};
$('#orgGo').onclick = async () => {
  if (!G.items.length) { toast('صفحه‌ای برای ساخت نیست.'); return; }
  await busy.on('در حال ساخت PDF…', true);
  try {
    const out = await L.PDFDocument.create({ updateMetadata: false });
    const need = new Map();
    for (const it of G.items) if (!it.blank && it.f.kind === 'pdf') { if (!need.has(it.f)) need.set(it.f, new Set()); need.get(it.f).add(it.i); }
    const copied = new Map(), srcs = new Map();
    let k = 0;
    for (const [f, set] of need) {
      busy.check(); busy.set(`خواندن «${f.name}»`, k++ / (need.size + 1));
      let src; try { src = await loadDoc(f.bytes); } catch (e) { throw new UErr(`«${f.name}» ساختار غیرعادی دارد و صفحه‌هایش کپی نشد.`); }
      srcs.set(f, src);
      const idx = [...set].sort((a, b) => a - b), pages = await out.copyPages(src, idx);
      idx.forEach((ix, j) => copied.set(f.id + ':' + ix, pages[j]));
      await frame();
    }
    const used = new Set();
    for (let j = 0; j < G.items.length; j++) {
      busy.check(); if (j % 20 === 0) { busy.set(`چیدن صفحه‌ها ${fa(j + 1)} از ${fa(G.items.length)}`, 0.5 + j / G.items.length / 2); await frame(); }
      const it = G.items[j];
      let p;
      if (it.blank) p = out.addPage([it.w, it.h]);
      else if (it.f.kind === 'img') p = await addImagePage(out, it.f);
      else {
        const key = it.f.id + ':' + it.i;
        p = copied.get(key);
        if (used.has(key)) [p] = await out.copyPages(srcs.get(it.f), [it.i]);
        used.add(key); out.addPage(p);
      }
      if (it.rot) p.setRotation(L.degrees(norm(p.getRotation().angle + it.rot)));
    }
    const first = S.files.find(f => f.kind === 'pdf');
    if (first && srcs.get(first)) { const t = srcs.get(first).getTitle(); if (t && S.tool !== 'merge') out.setTitle(t); }
    busy.set('ذخیره…', 1);
    const bytes = await out.save({ useObjectStreams: true, addDefaultPage: false });
    busy.off();
    addResult({ data: bytes, name: cleanName(toEn($('#orgName').value) || `${S.files[0].base}-${TB[S.tool].sfx}`) + '.pdf', note: `${fa(G.items.length)} صفحه` });
  } catch (e) { busy.off(); fail(e); }
};

const HANDLERS = {
  merge: orgHandler, organize: orgHandler, img2pdf: orgHandler,

  pdf2img: {
    enter() { gReset('pick'); },
    async loaded(fs) { gReset('pick'); gAddFile(fs[0]); gRender(); },
    gridChanged() { const n = G.sel.size; $('#piCount').textContent = n ? `${fa(n)} صفحه ← ${n > 1 ? 'یک فایل ZIP' : 'یک عکس'}` : 'هیچ صفحه‌ای انتخاب نشده.'; $('#piGo').disabled = !n; },
  },

  compress: {
    async loaded(fs) { await infoCard(fs[0], '<div id="cmCmp"></div>'); },
  },

  protect: {
    async loaded(fs) { await infoCard(fs[0]); if (fs[0].enc) toast('قفل قبلی برداشته شد؛ رمز تازه جایگزینش می‌شود.'); },
  },

  unlock: {
    async loaded(fs) {
      const f = fs[0]; await infoCard(f);
      const el = $('#ulInfo');
      if (!f.enc) { el.className = 'note o'; el.textContent = 'این فایل رمز ندارد و قفل نیست؛ نیازی به برداشتن رمز نیست.'; $('#ulGo').disabled = true; }
      else { el.className = 'note'; el.textContent = f.enc.hadPw ? `قفل با رمز ${f.enc.owner ? 'مالک' : 'کاربر'} باز شد. با ذخیره، فایل بدون رمز و بدون محدودیت ذخیره می‌شود.` : 'این فایل رمز باز کردن نداشت ولی محدودیت (مثل منع چاپ، کپی یا ویرایش) داشت. با ذخیره، محدودیت‌ها برداشته می‌شود.'; $('#ulGo').disabled = false; }
    },
  },

  meta: {
    async loaded(fs) {
      const f = fs[0]; await infoCard(f);
      const doc = await loadDoc(f.bytes);
      const g = k => { try { return doc['get' + k]() || ''; } catch (e) { return ''; } };
      const dt = d => d ? fa(d.toLocaleString('fa-IR-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })) : '—';
      const F = [['Title', 'عنوان'], ['Author', 'نویسنده'], ['Subject', 'موضوع'], ['Keywords', 'کلیدواژه‌ها'], ['Creator', 'برنامه‌ی سازنده'], ['Producer', 'تولیدکننده']];
      $('#mtFields').innerHTML = F.map(([k, n]) => `<label for="mt${k}">${n}</label><input class="in" id="mt${k}" data-k="${k}" dir="auto" autocomplete="off">`).join('') + `<p class="hint">ساخت: ${dt(g('CreationDate'))} · آخرین تغییر: ${dt(g('ModificationDate'))}</p>`;
      F.forEach(([k]) => { $('#mt' + k).value = g(k); });
      $('#mtXmp').classList.toggle('hide', !doc.catalog.get(L.PDFName.of('Metadata')));
    },
  },

  watermark: {
    async loaded(fs) { PV.i = 0; PV.srcFor = null; wmPagesHint(); pvSchedule(true); },
  },
  numbers: {
    async loaded(fs) { PV.i = 0; PV.srcFor = null; pvSchedule(true); },
  },

  sign: {
    enter() { SG.render(); SG.itemsChanged(); },
    async loaded(fs) { await vOpen(fs[0]); SG.render(); SG.itemsChanged(); if (!SG.all().length) setTimeout(openSigDlg, 300); },
    pageClick: (p, x, y) => SG.pageClick(p, x, y),
    itemsChanged: () => SG.itemsChanged(),
  },
  addtext: {
    enter() { AT.count(); },
    async loaded(fs) { await vOpen(fs[0]); AT.count(); },
    pageClick(p, x, y) {
      const a = document.activeElement;
      if (a && a.classList && a.classList.contains('te')) { a.blur(); vSelect(null); return; }
      AT.add(p, x, y);
    },
    itemsChanged: () => AT.count(),
  },
  forms: {
    async loaded(fs) { await vOpen(fs[0]); await formsInit(fs[0]); },
  },
};

/* ---------- اجرای ابزارها ---------- */
// PDF به عکس
const PI = Object.assign({ fmt: 'png', dpi: '150', q: 85 }, store.get('pdft-pi', {}));
const piSave = () => { store.set('pdft-pi', PI); $('#piQBox').classList.toggle('hide', PI.fmt !== 'jpg'); };
seg('piFmt', PI.fmt, v => { PI.fmt = v; piSave(); });
seg('piDpi', PI.dpi, v => { PI.dpi = v; piSave(); });
range('piQ', PI.q, v => fa(v) + '٪', v => { PI.q = v; piSave(); }); piSave();
$('#piGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  const sel = G.items.filter(x => G.sel.has(x.id));
  if (!sel.length) { toast('هیچ صفحه‌ای انتخاب نشده.'); return; }
  await busy.on('در حال ساخت عکس‌ها…', true);
  try {
    const ext = PI.fmt === 'jpg' ? 'jpg' : 'png', mime = PI.fmt === 'jpg' ? 'image/jpeg' : 'image/png', outs = [];
    let capped = false;
    for (let k = 0; k < sel.length; k++) {
      busy.check(); busy.set(`صفحه‌ی ${fa(sel[k].i + 1)} (${fa(k + 1)} از ${fa(sel.length)})`, k / sel.length);
      const page = await f.pdf.getPage(sel[k].i + 1), v1 = page.getViewport({ scale: 1 }), want = v1.width * (+PI.dpi) / 72;
      const cv = await renderPage(f, sel[k].i, want, { maxPx: 40e6, print: true });
      if (cv.width < want - 2) capped = true;
      const b = await toBlobP(cv, mime, PI.q / 100); cv.width = cv.height = 0;
      outs.push({ name: `${cleanName(f.base)}-p${String(sel[k].i + 1).padStart(String(f.n).length, '0')}.${ext}`, b });
      await frame();
    }
    const note = capped ? 'بعضی صفحه‌ها خیلی بزرگ بودند و با وضوح کمتری ساخته شدند تا حافظه پر نشود.' : '';
    if (outs.length === 1) { busy.off(); addResult({ data: outs[0].b, name: outs[0].name, mime, note }); return; }
    busy.set('ساخت ZIP…', 1);
    const zip = new JSZip(); outs.forEach(o => zip.file(o.name, o.b));
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    busy.off(); addResult({ data: blob, name: outName(f, 'تصاویر', 'zip'), mime: 'application/zip', note: `${fa(outs.length)} عکس ${ext.toUpperCase()}` + (note ? ' · ' + note : '') });
  } catch (e) { busy.off(); fail(e); }
};

// کاهش حجم
const cmSave = () => {
  store.set('pdft-cm', CM);
  $('#cmQ').classList.toggle('hide', CM.mode === 'lossless');
  $('#cmCustom').classList.toggle('hide', CM.preset !== 'custom');
  $('#cmWarn').classList.toggle('hide', CM.mode !== 'raster');
};
seg('cmMode', CM.mode, v => { CM.mode = v; cmSave(); });
seg('cmPreset', CM.preset, v => { CM.preset = v; cmSave(); });
range('cmDpi', CM.dpi, v => fa(v) + ' dpi', v => { CM.dpi = v; cmSave(); });
range('cmQual', CM.q, v => fa(v) + '٪', v => { CM.q = v; cmSave(); });
$('#cmGray').checked = CM.gray; $('#cmGray').onchange = e => { CM.gray = e.target.checked; cmSave(); };
$('#cmStrip').checked = CM.strip; $('#cmStrip').onchange = e => { CM.strip = e.target.checked; cmSave(); };
cmSave();
$('#cmGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  await busy.on('در حال کاهش حجم…', true);
  try {
    const [dpi, q] = cmParams();
    let doc, note = '';
    if (CM.mode === 'raster') {
      doc = await rasterize(f, dpi, q, CM.gray);
      note = `صفحه‌ها با ${fa(dpi)} dpi و کیفیت ${fa(q)}٪ به عکس تبدیل شدند.`;
    } else {
      busy.set('خواندن فایل…');
      doc = await loadDoc(f.bytes);
      if (CM.mode === 'smart') {
        const r = await recompressImages(doc, dpi, q, CM.gray);
        note = r.images ? `${fa(r.changed)} عکس از ${fa(r.images)} عکس فشرده شد.` : 'این PDF عکسی نداشت؛ فقط ساختار بهینه شد.';
      }
      busy.set('بهینه‌سازی ساختار…', null);
      const rm = await optimizeStructure(doc);
      if (CM.mode === 'lossless') note = rm ? `${fa(rm)} شیء بی‌استفاده حذف شد.` : 'ساختار فشرده‌تر بازنویسی شد.';
    }
    if (CM.strip) stripMeta(doc);
    busy.set('ذخیره…', null);
    const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
    busy.off();
    const before = f.origSize || f.size;
    addResult({ data: bytes, name: outName(f, 'فشرده'), before, note });
    // مقایسه‌ی دیداری
    const box = $('#cmCmp');
    if (box) {
      box.innerHTML = `<div class="compare"><figure><div class="cv" id="cmA"></div><figcaption>قبل · ${size(before)}</figcaption></figure><figure><div class="cv" id="cmB"></div><figcaption>بعد · ${size(bytes.length)}</figcaption></figure></div><p class="hint" style="text-align:center">بخشی از صفحه‌ی اول با بزرگ‌نمایی، برای مقایسه‌ی کیفیت</p>`;
      const nf = { pdf: await pdfjsOpen(bytes), n: 1 };
      for (const [id, ff] of [['#cmA', f], ['#cmB', nf]]) {
        const cv = await renderPage(ff, 0, 1100, { maxPx: 4e6 }); const el = $(id);
        if (!el) break; el.appendChild(cv);
        const k = el.clientWidth / (cv.width * 0.45); cv.style.transform = `scale(${k}) translate(${-cv.width * 0.25}px,${-cv.height * 0.12}px)`;
      }
      nf.pdf.destroy();
    }
  } catch (e) { busy.off(); fail(e); }
};

// رمز گذاشتن
function pwStrength(p) {
  let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  if (p.length < 6) s = Math.min(s, 1);
  return s;
}
$('#pw1').oninput = () => {
  const p = $('#pw1').value, s = pwStrength(p), m = $('#pwM');
  m.style.width = p ? (20 + s * 16) + '%' : '0'; m.style.background = s <= 1 ? 'var(--red)' : s <= 3 ? 'var(--warn)' : 'var(--ok)';
  $('#pwMT').textContent = !p ? 'رمز را وارد کن.' : s <= 1 ? 'ضعیف؛ دست‌کم ۸ نویسه با عدد و حرف بهتر است.' : s <= 3 ? 'متوسط' : 'قوی';
};
$('#prGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  const p1 = $('#pw1').value, p2 = $('#pw2').value;
  if (!p1) { toast('رمز را وارد کن.', true); $('#pw1').focus(); return; }
  if (p1 !== p2) { toast('رمز و تکرارش یکی نیستند.', true); $('#pw2').focus(); return; }
  if (new TextEncoder().encode(p1).length > 127) { toast('رمز خیلی بلند است.', true); return; }
  const perms = { print: $('#pPrint').checked, copy: $('#pCopy').checked, modify: $('#pModify').checked, annotate: $('#pAnnot').checked, fill: $('#pAnnot').checked, assemble: $('#pAssemble').checked };
  const restricted = Object.values(perms).some(v => !v);
  let owner = $('#pwO').value;
  if (owner && owner === p1 && restricted) { toast('رمز مالک باید با رمز باز کردن فرق کند تا محدودیت‌ها معنی داشته باشند.', true); return; }
  if (!owner) owner = restricted ? Array.from(crypto.getRandomValues(new Uint8Array(18)), b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('') : p1;
  await busy.on('در حال رمزگذاری…');
  try {
    const doc = await loadDoc(f.bytes);
    const bytes = await PdfCrypt.saveEncrypted(doc, p1, owner, perms);
    busy.set('بررسی خروجی…');
    const chk = await PdfCrypt.openPdf(bytes, { password: p1 });
    if (!chk.encrypted || chk.doc.getPageCount() !== f.n) throw new Error('verify');
    busy.off();
    addResult({ data: bytes, name: outName(f, 'رمزدار'), note: 'AES-256 · بررسی شد که با همین رمز باز می‌شود' + (restricted ? ' · با محدودیت' : '') });
    $('#pw1').value = $('#pw2').value = ''; $('#pw1').oninput();
  } catch (e) { busy.off(); fail(e.message === 'verify' ? new UErr('بررسی خروجی ناموفق بود؛ فایل ذخیره نشد.') : e); }
};

// برداشتن رمز
$('#ulGo').onclick = async () => {
  const f = S.files[0]; if (!f || !f.enc) return;
  await busy.on('در حال ذخیره…');
  try {
    const doc = await loadDoc(f.bytes);
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off(); addResult({ data: bytes, name: outName(f, 'بدون-رمز'), note: 'بدون رمز و بدون محدودیت' });
  } catch (e) { busy.off(); fail(e); }
};

// ویژگی‌ها
async function metaSave(clear) {
  const f = S.files[0]; if (!f) return;
  await busy.on('در حال ذخیره…');
  try {
    const doc = await loadDoc(f.bytes), N = k => L.PDFName.of(k);
    if (clear) stripMeta(doc);
    else {
      const info = doc.getInfoDict();
      $$('#mtFields [data-k]').forEach(i => { const v = i.value.trim(); if (v) info.set(N(i.dataset.k), L.PDFHexString.fromText(v)); else info.delete(N(i.dataset.k)); });
      doc.setModificationDate(new Date());
      doc.catalog.delete(N('Metadata'));
    }
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off(); addResult({ data: bytes, name: outName(f, clear ? 'بدون-اطلاعات' : 'ویژگی'), note: clear ? 'همه‌ی اطلاعات سند حذف شد.' : 'ویژگی‌ها ذخیره شد.' });
  } catch (e) { busy.off(); fail(e); }
}
$('#mtGo').onclick = () => metaSave(false);
$('#mtClear').onclick = () => metaSave(true);

// واترمارک
seg('wmType', WM.type, v => { WM.type = v; wmUI(); wmSave(); });
$('#wmText').value = WM.text; $('#wmText').oninput = e => { WM.text = e.target.value; wmSave(); };
swatches('wmColor', WM.color, v => { WM.color = v; wmSave(); });
seg('wmBold', String(WM.bold), v => { WM.bold = +v; wmSave(); });
range('wmSize', WM.size, v => fa(v) + ' pt', v => { WM.size = v; wmSave(); });
range('wmScale', WM.scale, v => fa(v) + '٪', v => { WM.scale = v; wmSave(); });
range('wmOp', WM.op, v => fa(v) + '٪', v => { WM.op = v; wmSave(); });
range('wmRot', WM.rot, v => fa(Math.abs(v)) + '°' + (v > 0 ? ' پادساعتگرد' : v < 0 ? ' ساعتگرد' : ''), v => { WM.rot = v; wmSave(); });
posGrid('wmPos', ['tr', 'tc', 'tl', 'cr', 'cc', 'cl', 'br', 'bc', 'bl'], WM.pos, v => { WM.pos = v; wmSave(); });
$('#wmTile').checked = WM.tile; $('#wmTile').onchange = e => { WM.tile = e.target.checked; $('#wmPos').style.opacity = WM.tile ? .4 : 1; wmSave(); };
$('#wmPos').style.opacity = WM.tile ? .4 : 1;
function wmPagesHint() { const f = S.files[0]; if (!f) return; const r = parseRange(WM.pages, f.n), h = $('#wmPagesH'); h.textContent = r.err || (WM.pages.trim() ? `${fa(r.pages.length)} صفحه` : `همه‌ی ${fa(f.n)} صفحه`); h.style.color = r.err ? 'var(--red)' : ''; }
$('#wmPages').value = WM.pages; $('#wmPages').oninput = e => { WM.pages = e.target.value; wmPagesHint(); wmSave(); };
function wmUI() { $('#wmTextBox').classList.toggle('hide', WM.type !== 'text'); $('#wmImgBox').classList.toggle('hide', WM.type !== 'image'); }
wmUI();
$('#wmImgPick').onclick = () => { $('#imgIn').dataset.for = 'wm'; $('#imgIn').click(); };
$('#imgIn').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const buf = new Uint8Array(await file.arrayBuffer()), t = imgType(buf);
  if (!t) { toast('این فایل عکس نیست.', true); return; }
  let bmp; try { bmp = await createImageBitmap(new Blob([buf], { type: t })); } catch (er) { toast('این عکس باز نشد.', true); return; }
  if (e.target.dataset.for === 'sig') { SD.img = bmp; recolorImg(); return; }
  let bytes = buf, png = t === 'image/png';
  if (!(t === 'image/png' || (t === 'image/jpeg' && exifOrientation(buf) <= 1))) {
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0);
    bytes = new Uint8Array(await (await toBlobP(cv, 'image/png')).arrayBuffer()); png = true;
  }
  WM.img = { bytes, png }; $('#wmImgName').textContent = file.name; pvSchedule(true);
};
$('#wmGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  if (WM.type === 'text' && !WM.text.trim()) { toast('متن واترمارک خالی است.', true); return; }
  if (WM.type === 'image' && !WM.img) { toast('اول عکس واترمارک را انتخاب کن.', true); return; }
  const r = parseRange(WM.pages, f.n); if (r.err) { toast(r.err, true); return; }
  await busy.on('در حال افزودن واترمارک…');
  try {
    const doc = await loadDoc(f.bytes);
    await applyWatermark(doc, r.pages, WM);
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off(); addResult({ data: bytes, name: outName(f, 'واترمارک'), note: `روی ${fa(r.pages.length)} صفحه` });
  } catch (e) { busy.off(); fail(e); }
};

// شماره صفحه
seg('nmFmt', NM.tpl, v => { NM.tpl = v; $('#nmTpl').value = v; nmSave(); });
$('#nmTpl').value = NM.tpl; $('#nmTpl').oninput = e => { NM.tpl = e.target.value; $$('#nmFmt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === NM.tpl)); nmSave(); };
seg('nmDig', NM.dig, v => { NM.dig = v; nmSave(); });
posGrid('nmPos', ['tr', 'tc', 'tl', 'br', 'bc', 'bl'], NM.pos, v => { NM.pos = v; nmSave(); });
range('nmSize', NM.size, v => fa(v) + ' pt', v => { NM.size = v; nmSave(); });
range('nmMar', NM.mar, v => fa(v) + ' pt', v => { NM.mar = v; nmSave(); });
swatches('nmColor', NM.color, v => { NM.color = v; nmSave(); });
$('#nmStart').value = fa(NM.start); $('#nmStart').oninput = e => { const v = parseInt(toEn(e.target.value), 10); if (!isNaN(v) && v >= 0 && v < 1e6) { NM.start = v; nmSave(); } };
$('#nmSkip').checked = NM.skip; $('#nmSkip').onchange = e => { NM.skip = e.target.checked; nmSave(); };
$('#nmHead').value = NM.head; $('#nmHead').oninput = e => { NM.head = e.target.value; nmSave(); };
$('#nmGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  await busy.on('در حال شماره‌گذاری…');
  try {
    const doc = await loadDoc(f.bytes), idx = [...Array(f.n).keys()];
    await applyNumbers(doc, idx, NM, { total: f.n });
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off(); addResult({ data: bytes, name: outName(f, 'با-شماره') });
  } catch (e) { busy.off(); fail(e); }
};

// امضا
$('#sgGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  const items = V.items.filter(x => x.kind === 'sig');
  if (!items.length) { toast('هنوز امضایی روی صفحه نگذاشته‌ای.', true); return; }
  await busy.on('در حال افزودن امضا…');
  try {
    const doc = await loadDoc(f.bytes), cache = new Map();
    for (const it of items) {
      let img = cache.get(it.url);
      if (!img) { const b = Uint8Array.from(atob(it.url.split(',')[1]), c => c.charCodeAt(0)); img = await doc.embedPng(b); cache.set(it.url, img); }
      const page = doc.getPage(it.page), g = geom(page);
      const w = it.w * g.W, h = it.h * g.H, P = g.toUser(it.x * g.W, g.H - it.y * g.H - h);
      page.drawImage(img, { x: P.x, y: P.y, width: w, height: h, rotate: L.degrees(g.R) });
    }
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off(); addResult({ data: bytes, name: outName(f, 'امضاشده'), note: `${fa(items.length)} امضا` });
  } catch (e) { busy.off(); fail(e); }
};

// افزودن متن
$('#atGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  const items = V.items.filter(x => x.kind === 'txt' && $('.te', x.el).innerText.trim());
  if (!items.length) { toast('هنوز چیزی ننوشته‌ای؛ روی صفحه کلیک کن و بنویس.', true); return; }
  await busy.on('در حال ذخیره…');
  try {
    const doc = await loadDoc(f.bytes);
    await drawTextItems(doc, items);
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off(); addResult({ data: bytes, name: outName(f, 'با-متن'), note: `${fa(items.length)} نوشته` });
  } catch (e) { busy.off(); fail(e); }
};

// فرم
$('#fmGo').onclick = async () => {
  const f = S.files[0]; if (!f) return;
  await busy.on('در حال ذخیره‌ی فرم…');
  const warn = [];
  try {
    const doc = await loadDoc(f.bytes), form = doc.getForm(), flat = $('#fmFlat').checked;
    if (FM.xfa) try { form.deleteXFA(); } catch (e) { }
    const font = await embedFa(doc, false);
    let changed = 0;
    for (const st of FM.fields) {
      if (st.type === 'button' || st.type === 'sig') continue;
      const dirty = JSON.stringify(st.value) !== st.init;
      if (!dirty && !flat) continue;
      let fl; try { fl = form.getField(st.name); } catch (e) { continue; }
      try {
        if (st.type === 'text') {
          let v = st.value || ''; const mx = fl.getMaxLength(); if (mx && v.length > mx) v = v.slice(0, mx);
          fl.setText(v);
          if (v && TextShape.firstStrong(v) === 'rtl' && fl.getAlignment() === L.TextAlignment.Left) fl.setAlignment(L.TextAlignment.Right);
        } else if (st.type === 'check') st.value ? fl.check() : fl.uncheck();
        else if (st.type === 'radio') st.value ? fl.select(st.value) : fl.clear();
        else if (st.type === 'combo') st.value ? fl.select(st.value) : fl.clear();
        else if (st.type === 'list') st.value.length ? fl.select(st.value) : fl.clear();
        if (dirty) changed++;
      } catch (e) { console.warn(e); warn.push(st.name); }
    }
    try { form.updateFieldAppearances(font); } catch (e) { console.warn(e); }
    if (flat) form.flatten({ updateFieldAppearances: false });
    const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    busy.off();
    addResult({ data: bytes, name: outName(f, 'پرشده'), note: `${fa(changed)} فیلد تغییر کرد` + (flat ? ' · یکپارچه شد' : '') + (warn.length ? ` · ${fa(warn.length)} فیلد ذخیره نشد: ${esc(warn.slice(0, 3).join('، '))}` : '') });
  } catch (e) { busy.off(); fail(e); }
};

/* ======================================================================
   مسیریابی و صفحه‌ی اصلی
   ====================================================================== */
function buildHome() {
  $('#groups').innerHTML = GROUPS.map((g, gi) => `<div class="grp"><h2>${g}</h2><div class="cards">${TOOLS.filter(t => t.g === gi).map(t => `<a class="tc" href="#${t.id}" data-t="${t.id}" style="text-decoration:none;color:inherit"><span class="ic">${svg(t.id, 1.9)}</span><span><b>${t.t}</b><small>${t.d}</small></span></a>`).join('')}</div></div>`).join('');
}
function showEmpty() {
  const t = TB[S.tool];
  $('#empty').classList.remove('hide'); $$('.mp').forEach(m => m.classList.add('hide'));
  $('#emptyI').innerHTML = svg(t.id, 1.9);
  $('#emptyT').textContent = t.e || (t.acc === 'img' ? 'عکس‌ها را انتخاب کن' : 'یک PDF انتخاب کن');
  $('#emptyD').textContent = t.d;
  $('#emptyB').textContent = t.b || 'انتخاب PDF';
  clearResults();
}
function leaveTool() {
  if (!S.tool) return;
  S.files.forEach(f => { if (!S.carry || !S.carry.includes(f)) dropFile(f); }); S.files = [];
  gio.disconnect(); vio.disconnect(); RQ.clear(); V.tok++; PV.tok++; PV.src = null; PV.srcFor = null;
  grid.innerHTML = ''; G.cards.clear(); G.items = []; vw.innerHTML = ''; V.items = []; V.pages = [];
  $('#info').innerHTML = ''; clearResults();
  S.tool = null;
}
function enterTool(id) {
  leaveTool();
  const t = TB[id]; S.tool = id;
  document.body.classList.add('intool');
  $('#home').classList.add('hide'); $('#tool').classList.remove('hide');
  $('#back').classList.remove('hide'); $('#tt').classList.remove('hide');
  $('#ttI').innerHTML = svg(id, 2); $('#ttN').textContent = t.t; document.title = t.t + ' · ابزار کامل PDF';
  $$('.pane').forEach(p => p.classList.toggle('hide', !p.dataset.p.split(' ').includes(id)));
  $('#fileBox').innerHTML = '';
  if (id === 'unlock') { $('#ulInfo').className = 'note'; $('#ulInfo').textContent = 'PDF رمزدار را باز کن. رمز را همان موقع می‌پرسم.'; $('#ulGo').disabled = true; }
  vw.classList.remove('place');
  showEmpty();
  const h = HANDLERS[id]; if (h.enter) h.enter();
  scrollTo(0, 0);
  if (S.carry) { const c = S.carry; S.carry = null; carryUI(); addFiles(c).catch(fail); }
}
function enterHome() {
  leaveTool();
  document.body.classList.remove('intool');
  $('#home').classList.remove('hide'); $('#tool').classList.add('hide');
  $('#back').classList.add('hide'); $('#tt').classList.add('hide'); document.title = 'ابزار کامل PDF';
  carryUI();
}
function carryUI() {
  const c = S.carry, el = $('#carry');
  $$('.tc').forEach(x => x.classList.remove('hl'));
  if (!c || !c.length) { el.classList.add('hide'); return; }
  const imgs = c.filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name)).length, pdfs = c.length - imgs;
  $('#carryT').textContent = c.length === 1 ? `«${c[0].name}» آماده است؛ حالا ابزار را انتخاب کن.` : `${fa(c.length)} فایل آماده است؛ حالا ابزار را انتخاب کن.`;
  el.classList.remove('hide');
  const hl = imgs && !pdfs ? ['img2pdf', 'merge'] : c.length > 1 ? ['merge'] : [];
  hl.forEach(id => { const x = $(`.tc[data-t=${id}]`); if (x) x.classList.add('hl'); });
}
$('#carryX').onclick = () => { S.carry = null; carryUI(); };
function route() { const id = decodeURIComponent(location.hash.slice(1)); if (TB[id]) { if (S.tool !== id) enterTool(id); } else if (S.tool || !$('#tool').classList.contains('hide')) enterHome(); }
addEventListener('hashchange', route);
$('#back').onclick = () => { location.hash = ''; };
$('#logo').onclick = () => { location.hash = ''; };
$('#hpick').onclick = () => { const fi = $('#fileIn'); fi.accept = ACCEPT.pdfimg; fi.multiple = true; fi.dataset.home = 1; fi.click(); };
const origFileChange = $('#fileIn').onchange;
$('#fileIn').onchange = e => {
  if (!S.tool) { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) { S.carry = fs; carryUI(); } return; }
  origFileChange(e);
};

/* کشیدن فایل */
let dc = 0;
addEventListener('dragenter', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { dc++; document.body.classList.add('drag'); } });
addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; document.body.classList.remove('drag'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault(); dc = 0; document.body.classList.remove('drag');
  const fs = [...e.dataTransfer.files]; if (!fs.length) return;
  if (S.tool) addFiles(fs).catch(fail);
  else { S.carry = fs; carryUI(); }
});

/* میانبرها */
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
  if (e.key === 'Escape') {
    if (!$('#sigDlg').classList.contains('hide')) { closeSigDlg(); return; }
    if (V.sel && !typing) { vSelect(null); return; }
  }
  if (typing || !$('#busy').classList.contains('hide')) return;
  const t = S.tool && TB[S.tool];
  if (t && t.main === 'grid' && G.items.length) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); gAct('all'); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && G.mode === 'org') { e.preventDefault(); gAct('undo'); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && G.mode === 'org' && G.sel.size) { e.preventDefault(); gAct('del'); }
    else if (e.key.toLowerCase() === 'r' && G.mode === 'org' && !e.ctrlKey && !e.metaKey) gAct(e.shiftKey ? 'rl' : 'rr');
    else if (e.key === 'Escape') gAct('none');
  }
  if (t && t.main === 'viewer' && V.sel && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); vRemove(V.sel); }
});
addEventListener('unhandledrejection', e => { if (e.reason && e.reason.silent) e.preventDefault(); });

/* شروع */
buildHome();
SG.render();
libs.then(() => measureBase()).catch(() => { });
window.__pdft = { S, G, V, FM, WM, NM, AT, CM, SG, PV, libs, parseRange, geom, get BASE() { return BASE; } };
route();
}
