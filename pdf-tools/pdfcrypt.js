/* pdfcrypt.js — رمزگذاری و رمزگشایی PDF (Standard Security Handler) برای pdf-lib
   رمزگشایی: R2، R3، R4 (RC4 و AES-128)، R5 و R6 (AES-256)
   رمزگذاری: AES-256 (V5 / R6) مطابق ISO 32000-2
   همه‌چیز محلی است؛ SHA-2 از WebCrypto و AES/RC4/MD5 با کد خود همین فایل. */
(function (G) {
'use strict';

/* ---------------- MD5 ---------------- */
const MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
const MD5_K = new Int32Array(64);
for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
function md5(data) {
  const n = data.length, padLen = ((n + 8) >> 6) + 1 << 6;
  const buf = new Uint8Array(padLen);
  buf.set(data); buf[n] = 0x80;
  const bits = n * 8;
  buf[padLen - 8] = bits & 255; buf[padLen - 7] = (bits >>> 8) & 255; buf[padLen - 6] = (bits >>> 16) & 255; buf[padLen - 5] = (bits >>> 24) & 255;
  buf[padLen - 4] = Math.floor(n / 536870912) & 255;
  let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
  const M = new Int32Array(16);
  for (let off = 0; off < padLen; off += 64) {
    for (let j = 0; j < 16; j++) { const p = off + j * 4; M[j] = buf[p] | buf[p + 1] << 8 | buf[p + 2] << 16 | buf[p + 3] << 24; }
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) & 15; }
      else { F = C ^ (B | ~D); g = (7 * i) & 15; }
      F = (F + A + MD5_K[i] + M[g]) | 0;
      A = D; D = C; C = B;
      B = (B + ((F << MD5_S[i]) | (F >>> (32 - MD5_S[i])))) | 0;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = new Uint8Array(16);
  [a0, b0, c0, d0].forEach((v, i) => { out[i * 4] = v & 255; out[i * 4 + 1] = (v >>> 8) & 255; out[i * 4 + 2] = (v >>> 16) & 255; out[i * 4 + 3] = (v >>> 24) & 255; });
  return out;
}

/* ---------------- RC4 ---------------- */
function rc4(key, data) {
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) s[i] = i;
  for (let i = 0, j = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; const t = s[i]; s[i] = s[j]; s[j] = t; }
  const out = new Uint8Array(data.length);
  for (let k = 0, i = 0, j = 0; k < data.length; k++) {
    i = (i + 1) & 255; j = (j + s[i]) & 255;
    const t = s[i]; s[i] = s[j]; s[j] = t;
    out[k] = data[k] ^ s[(s[i] + s[j]) & 255];
  }
  return out;
}

/* ---------------- AES (جدول‌محور) ---------------- */
const T = [[[], [], [], [], []], [[], [], [], [], []]];
(function () {
  const enc = T[0], dec = T[1], sbox = enc[4], sinv = dec[4], d = [], th = [];
  let x, xi, x2, x4, x8, s, te, td;
  for (let i = 0; i < 256; i++) th[(d[i] = i << 1 ^ (i >> 7) * 283) ^ i] = i;
  for (x = xi = 0; !sbox[x]; x ^= x2 || 1, xi = th[xi] || 1) {
    s = xi ^ xi << 1 ^ xi << 2 ^ xi << 3 ^ xi << 4; s = s >> 8 ^ s & 255 ^ 99;
    sbox[x] = s; sinv[s] = x;
    x8 = d[x4 = d[x2 = d[x]]];
    td = x8 * 0x1010101 ^ x4 * 0x10001 ^ x2 * 0x101 ^ x * 0x1010100;
    te = d[s] * 0x101 ^ s * 0x1010100;
    for (let i = 0; i < 4; i++) { enc[i][x] = te = te << 24 ^ te >>> 8; dec[i][s] = td = td << 24 ^ td >>> 8; }
  }
  for (let i = 0; i < 5; i++) { T[0][i] = Int32Array.from(T[0][i]); T[1][i] = Int32Array.from(T[1][i]); }
})();
function aesKey(keyBytes) {
  const kl = keyBytes.length / 4, sbox = T[0][4], dt = T[1];
  if (kl !== 4 && kl !== 6 && kl !== 8) throw new Error('bad AES key');
  const ek = [], dk = [];
  for (let i = 0; i < kl; i++) ek[i] = keyBytes[4 * i] << 24 | keyBytes[4 * i + 1] << 16 | keyBytes[4 * i + 2] << 8 | keyBytes[4 * i + 3];
  let i, rcon = 1;
  for (i = kl; i < 4 * kl + 28; i++) {
    let t = ek[i - 1];
    if (i % kl === 0 || (kl === 8 && i % kl === 4)) {
      t = sbox[t >>> 24] << 24 ^ sbox[t >> 16 & 255] << 16 ^ sbox[t >> 8 & 255] << 8 ^ sbox[t & 255];
      if (i % kl === 0) { t = t << 8 ^ t >>> 24 ^ rcon << 24; rcon = rcon << 1 ^ (rcon >> 7) * 283; }
    }
    ek[i] = ek[i - kl] ^ t;
  }
  for (let j = 0; i; j++, i--) {
    const t = ek[j & 3 ? i : i - 4];
    dk[j] = (i <= 4 || j < 4) ? t : dt[0][sbox[t >>> 24]] ^ dt[1][sbox[t >> 16 & 255]] ^ dt[2][sbox[t >> 8 & 255]] ^ dt[3][sbox[t & 255]];
  }
  return [Int32Array.from(ek), Int32Array.from(dk)];
}
function aesBlock(key, inp, dir, out) {
  const k = key[dir], tb = T[dir], t0 = tb[0], t1 = tb[1], t2 = tb[2], t3 = tb[3], sb = tb[4];
  let a = inp[0] ^ k[0], b = inp[dir ? 3 : 1] ^ k[1], c = inp[2] ^ k[2], d = inp[dir ? 1 : 3] ^ k[3];
  const nr = k.length / 4 - 2;
  let ki = 4, a2, b2, c2;
  for (let i = 0; i < nr; i++) {
    a2 = t0[a >>> 24] ^ t1[b >> 16 & 255] ^ t2[c >> 8 & 255] ^ t3[d & 255] ^ k[ki];
    b2 = t0[b >>> 24] ^ t1[c >> 16 & 255] ^ t2[d >> 8 & 255] ^ t3[a & 255] ^ k[ki + 1];
    c2 = t0[c >>> 24] ^ t1[d >> 16 & 255] ^ t2[a >> 8 & 255] ^ t3[b & 255] ^ k[ki + 2];
    d = t0[d >>> 24] ^ t1[a >> 16 & 255] ^ t2[b >> 8 & 255] ^ t3[c & 255] ^ k[ki + 3];
    ki += 4; a = a2; b = b2; c = c2;
  }
  for (let i = 0; i < 4; i++) {
    out[dir ? 3 & -i : i] = sb[a >>> 24] << 24 ^ sb[b >> 16 & 255] << 16 ^ sb[c >> 8 & 255] << 8 ^ sb[d & 255] ^ k[ki++];
    a2 = a; a = b; b = c; c = d; d = a2;
  }
}
const rd32 = (b, o) => b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3];
function wr32(b, o, v) { b[o] = v >>> 24; b[o + 1] = v >>> 16 & 255; b[o + 2] = v >>> 8 & 255; b[o + 3] = v & 255; }
/* CBC بدون padding؛ طول داده باید مضرب ۱۶ باشد */
function cbcEncryptRaw(keyBytes, iv, data) {
  const key = aesKey(keyBytes), out = new Uint8Array(data.length), w = new Int32Array(4), o = new Int32Array(4);
  let p0 = rd32(iv, 0), p1 = rd32(iv, 4), p2 = rd32(iv, 8), p3 = rd32(iv, 12);
  for (let i = 0; i < data.length; i += 16) {
    w[0] = rd32(data, i) ^ p0; w[1] = rd32(data, i + 4) ^ p1; w[2] = rd32(data, i + 8) ^ p2; w[3] = rd32(data, i + 12) ^ p3;
    aesBlock(key, w, 0, o);
    p0 = o[0]; p1 = o[1]; p2 = o[2]; p3 = o[3];
    wr32(out, i, p0); wr32(out, i + 4, p1); wr32(out, i + 8, p2); wr32(out, i + 12, p3);
  }
  return out;
}
function cbcDecryptRaw(keyBytes, iv, data, off) {
  off = off || 0;
  const n = (data.length - off) & ~15, key = aesKey(keyBytes), out = new Uint8Array(n), w = new Int32Array(4), o = new Int32Array(4);
  let p0 = rd32(iv, 0), p1 = rd32(iv, 4), p2 = rd32(iv, 8), p3 = rd32(iv, 12);
  for (let i = 0; i < n; i += 16) {
    const s = off + i;
    w[0] = rd32(data, s); w[1] = rd32(data, s + 4); w[2] = rd32(data, s + 8); w[3] = rd32(data, s + 12);
    aesBlock(key, w, 1, o);
    wr32(out, i, o[0] ^ p0); wr32(out, i + 4, o[1] ^ p1); wr32(out, i + 8, o[2] ^ p2); wr32(out, i + 12, o[3] ^ p3);
    p0 = w[0]; p1 = w[1]; p2 = w[2]; p3 = w[3];
  }
  return out;
}
/* قالب PDF: ۱۶ بایت IV و بعد متن رمز با PKCS#7 */
function aesDecryptPdf(keyBytes, data) {
  if (data.length < 32) return data.length === 16 ? new Uint8Array(0) : data.length < 16 ? new Uint8Array(0) : cbcDecryptRaw(keyBytes, data.subarray(0, 16), data, 16);
  const out = cbcDecryptRaw(keyBytes, data.subarray(0, 16), data, 16);
  const p = out[out.length - 1];
  if (p >= 1 && p <= 16) { let ok = true; for (let i = 1; i <= p; i++) if (out[out.length - i] !== p) { ok = false; break; } if (ok) return out.subarray(0, out.length - p); }
  return out;
}
function aesEncryptPdf(keyBytes, data) {
  const iv = rand(16), p = 16 - (data.length % 16), buf = new Uint8Array(data.length + p);
  buf.set(data); buf.fill(p, data.length);
  const c = cbcEncryptRaw(keyBytes, iv, buf), out = new Uint8Array(16 + c.length);
  out.set(iv); out.set(c, 16);
  return out;
}

/* ---------------- ابزارهای کمکی ---------------- */
function rand(n) { const b = new Uint8Array(n); (G.crypto || globalThis.crypto).getRandomValues(b); return b; }
function cat(...a) { let n = 0; a.forEach(x => n += x.length); const o = new Uint8Array(n); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; }
const eq = (a, b, n) => { for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true; };
const hex = b => Array.from(b, x => (x < 16 ? '0' : '') + x.toString(16)).join('');
async function sha(alg, data) { return new Uint8Array(await (G.crypto || globalThis.crypto).subtle.digest(alg, data)); }
const PAD = Uint8Array.from([0x28,0xBF,0x4E,0x5E,0x4E,0x75,0x8A,0x41,0x64,0x00,0x4E,0x56,0xFF,0xFA,0x01,0x08,0x2E,0x2E,0x00,0xB6,0xD0,0x68,0x3E,0x80,0x2F,0x0C,0xA9,0xFE,0x64,0x53,0x69,0x7A]);
function pad32(pw) { const o = new Uint8Array(32); const n = Math.min(32, pw.length); o.set(pw.subarray(0, n)); o.set(PAD.subarray(0, 32 - n), n); return o; }

/* الگوریتم 2.B (R6) */
async function hash6(pw, salt, udata) {
  let K = await sha('SHA-256', cat(pw, salt, udata));
  for (let round = 0; ; round++) {
    const one = cat(pw, K, udata), K1 = new Uint8Array(one.length * 64);
    for (let i = 0; i < 64; i++) K1.set(one, i * one.length);
    const E = cbcEncryptRaw(K.subarray(0, 16), K.subarray(16, 32), K1);
    let m = 0; for (let i = 0; i < 16; i++) m += E[i];
    K = await sha(['SHA-256', 'SHA-384', 'SHA-512'][m % 3], E);
    if (round >= 63 && E[E.length - 1] <= round - 31) break;
  }
  return K.subarray(0, 32);
}

/* رمزها به چند شکل امتحان می‌شوند (لاتین / UTF-8) */
function pwCandidates(pw, R) {
  const utf = new TextEncoder().encode((pw || '').normalize ? pw.normalize('NFKC') : pw).subarray(0, 127);
  if (R >= 5) return [utf];
  const out = [];
  if (/^[\x00-\xff]*$/.test(pw)) out.push(Uint8Array.from(pw, c => c.charCodeAt(0)));
  out.push(utf);
  return out;
}

/* ---------------- محاسبه‌ی کلید رمزگشایی ---------------- */
function strBytes(o) { if (!o) return new Uint8Array(0); return o.asBytes ? o.asBytes() : new Uint8Array(0); }
function nameOf(o) { return o && o.asString ? o.asString().replace(/^\//, '') : (o && o.encodedName ? o.encodedName.replace(/^\//, '') : null); }

async function computeKey(enc, id0, password) {
  const L = G.PDFLib, N = k => L.PDFName.of(k);
  const num = k => { const v = enc.lookup(N(k)); return v && v.asNumber ? v.asNumber() : undefined; };
  const filter = nameOf(enc.lookup(N('Filter')));
  if (filter !== 'Standard') return { unsupported: 'filter:' + filter };
  const V = num('V') || 0, R = num('R') || 2, P = num('P') | 0;
  const O = strBytes(enc.lookup(N('O'))), U = strBytes(enc.lookup(N('U')));
  const em = enc.lookup(N('EncryptMetadata')); const encryptMetadata = !(em && em.asBoolean && em.asBoolean() === false) && !(em && String(em) === 'false');
  let stm = 'RC4', str = 'RC4', len = 5;
  if (V === 1) len = 5;
  else if (V === 2 || V === 3) len = (num('Length') || 40) / 8;
  else if (V === 4 || V === 5) {
    const cf = enc.lookup(N('CF'));
    const method = fname => {
      if (!fname || fname === 'Identity') return 'Identity';
      const f = cf && cf.lookup(N(fname)); if (!f) return 'Identity';
      const c = nameOf(f.lookup(N('CFM'))) || 'None';
      return c === 'V2' ? 'RC4' : c === 'AESV2' ? 'AESV2' : c === 'AESV3' ? 'AESV3' : 'Identity';
    };
    stm = method(nameOf(enc.lookup(N('StmF'))) || 'Identity');
    str = method(nameOf(enc.lookup(N('StrF'))) || 'Identity');
    len = V === 5 ? 32 : 16;
    if (V === 4) { const f = cf && cf.lookup(N(nameOf(enc.lookup(N('StmF'))) || 'StdCF')); const l = f && f.lookup(N('Length')); if (l && l.asNumber) { const x = l.asNumber(); if (x === 5 || x === 40) len = 5; } }
  } else return { unsupported: 'V' + V };
  if (len < 5 || len > 16) len = Math.max(5, Math.min(16, len | 0));
  const base = { V, R, P, stm, str, encryptMetadata };

  if (R >= 5) {
    const OE = strBytes(enc.lookup(N('OE'))), UE = strBytes(enc.lookup(N('UE')));
    const h = R === 5 ? async (pw, salt, ud) => sha('SHA-256', cat(pw, salt, ud)) : hash6;
    for (const pw of pwCandidates(password, R)) {
      const U48 = U.subarray(0, 48);
      // رمز مالک
      if (eq(await h(pw, O.subarray(32, 40), U48), O, 32)) {
        const k = await h(pw, O.subarray(40, 48), U48);
        return Object.assign(base, { key: cbcDecryptRaw(k, new Uint8Array(16), OE).subarray(0, 32), owner: true });
      }
      if (eq(await h(pw, U.subarray(32, 40), new Uint8Array(0)), U, 32)) {
        const k = await h(pw, U.subarray(40, 48), new Uint8Array(0));
        return Object.assign(base, { key: cbcDecryptRaw(k, new Uint8Array(16), UE).subarray(0, 32), owner: false });
      }
    }
    return Object.assign(base, { key: null });
  }

  const Pb = Uint8Array.of(P & 255, (P >>> 8) & 255, (P >>> 16) & 255, (P >>> 24) & 255);
  const userKey = pw => {
    let h = md5(cat(pad32(pw), O.subarray(0, 32), Pb, id0, (R >= 4 && !encryptMetadata) ? Uint8Array.of(255, 255, 255, 255) : new Uint8Array(0)));
    if (R >= 3) for (let i = 0; i < 50; i++) h = md5(h.subarray(0, len));
    const key = h.slice(0, len);
    let ok;
    if (R === 2) ok = eq(rc4(key, PAD), U, 32);
    else {
      let x = rc4(key, md5(cat(PAD, id0)));
      for (let i = 1; i <= 19; i++) x = rc4(key.map(b => b ^ i), x);
      ok = eq(x, U, 16);
    }
    return ok ? key : null;
  };
  for (const pw of pwCandidates(password, R)) {
    let k = userKey(pw);
    if (k) return Object.assign(base, { key: k, owner: false });
    // رمز مالک → رمز کاربر
    let h = md5(pad32(pw));
    if (R >= 3) for (let i = 0; i < 50; i++) h = md5(h);
    const ok = h.subarray(0, len);
    let u = O.subarray(0, 32);
    if (R === 2) u = rc4(ok, u);
    else for (let i = 19; i >= 0; i--) u = rc4(ok.map(b => b ^ i), u);
    k = userKey(u);
    if (k) return Object.assign(base, { key: k, owner: true });
  }
  return Object.assign(base, { key: null });
}

function objKey(info, ref, aes) {
  const k = info.key;
  const b = cat(k, Uint8Array.of(ref.objectNumber & 255, (ref.objectNumber >> 8) & 255, (ref.objectNumber >> 16) & 255, ref.generationNumber & 255, (ref.generationNumber >> 8) & 255), aes ? Uint8Array.of(0x73, 0x41, 0x6C, 0x54) : new Uint8Array(0));
  return md5(b).subarray(0, Math.min(16, k.length + 5));
}
function decryptData(info, method, ref, data) {
  if (method === 'Identity') return data;
  if (method === 'AESV3') return aesDecryptPdf(info.key, data);
  if (method === 'AESV2') return aesDecryptPdf(objKey(info, ref, true), data);
  return rc4(objKey(info, ref, false), data);
}

/* پیمایش رشته‌ها در یک شیء (با جلوگیری از پردازش تکراری) */
function mapStrings(obj, fn, seen) {
  const L = G.PDFLib;
  if (!obj || seen.has(obj)) return obj;
  if (obj instanceof L.PDFString || obj instanceof L.PDFHexString) return fn(obj);
  if (obj instanceof L.PDFDict) {
    seen.add(obj);
    for (const [k, v] of obj.entries()) { const nv = mapStrings(v, fn, seen); if (nv !== v) obj.set(k, nv); }
  } else if (obj instanceof L.PDFArray) {
    seen.add(obj);
    for (let i = 0; i < obj.size(); i++) { const v = obj.get(i), nv = mapStrings(v, fn, seen); if (nv !== v) obj.set(i, nv); }
  } else if (obj instanceof L.PDFStream) {
    mapStrings(obj.dict, fn, seen);
  }
  return obj;
}

/* ---------------- بازکردن PDF (با یا بدون رمز) ---------------- */
function hasEncryptToken(bytes) {
  const pat = [47, 69, 110, 99, 114, 121, 112, 116]; // /Encrypt
  outer: for (let i = 0, n = bytes.length - 8; i < n; i++) {
    if (bytes[i] !== 47) continue;
    for (let j = 1; j < 8; j++) if (bytes[i + j] !== pat[j]) continue outer;
    return true;
  }
  return false;
}

class PdfPasswordError extends Error { constructor(code) { super(code); this.code = code; } }

/* opts: {password, speed}. خروجی: {doc, encrypted, owner, info} */
async function openPdf(bytes, opts) {
  opts = opts || {};
  const L = G.PDFLib;
  if (!hasEncryptToken(bytes)) {
    const doc = await L.PDFDocument.load(bytes, { updateMetadata: false, parseSpeed: opts.speed || L.ParseSpeeds.Fast });
    return { doc, encrypted: false };
  }
  const parser = L.PDFParser.forBytesWithOptions(bytes, opts.speed || L.ParseSpeeds.Fast, false, false);
  const ctx = parser.context;
  let expectHeader = false, expectObj = false, cur = null, seq = 0;
  const deferred = [], direct = new Map();
  const DEF = L.PDFName.of('XObjStmDeferred'), TYPE = L.PDFName.of('Type');
  const oPIO = parser.parseIndirectObject, oHdr = parser.parseIndirectObjectHeader, oObj = parser.parseObject, oAsg = ctx.assign;
  parser.parseIndirectObject = function () { expectHeader = true; return oPIO.call(this); };
  parser.parseIndirectObjectHeader = function () { const r = oHdr.call(this); if (expectHeader) { expectHeader = false; cur = r; expectObj = true; } return r; };
  parser.parseObject = function () {
    const top = expectObj; expectObj = false;
    const o = oObj.call(this);
    if (top && o instanceof L.PDFRawStream && o.dict.lookup(TYPE) === L.PDFName.of('ObjStm')) { o.dict.set(TYPE, DEF); deferred.push({ ref: cur, stream: o, seq: seq++ }); }
    return o;
  };
  ctx.assign = function (ref, obj) { direct.set(ref.tag, seq++); return oAsg.call(this, ref, obj); };
  await parser.parseDocument();
  ctx.assign = oAsg;

  const encRaw = ctx.trailerInfo.Encrypt, enc = encRaw && ctx.lookup(encRaw);
  let info = null;
  if (enc instanceof L.PDFDict) {
    const idArr = ctx.lookup(ctx.trailerInfo.ID);
    const id0 = idArr instanceof L.PDFArray && idArr.size() ? strBytes(idArr.lookup(0)) : new Uint8Array(0);
    info = await computeKey(enc, id0, opts.password || '');
    if (info.unsupported) throw new PdfPasswordError('UNSUPPORTED');
    if (!info.key) throw new PdfPasswordError(opts.password ? 'BAD_PASSWORD' : 'NEED_PASSWORD');
    const XREF = L.PDFName.of('XRef'), META = L.PDFName.of('Metadata');
    const sAES = info.str !== 'RC4' && info.str !== 'Identity';
    for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
      if (encRaw instanceof L.PDFRef && ref === encRaw) continue;
      if (obj === enc) continue;
      if (obj instanceof L.PDFRawStream) {
        const t = obj.dict.lookup(TYPE);
        let skip = t === XREF || (t === META && !info.encryptMetadata);
        const f = obj.dict.lookup(L.PDFName.of('Filter'));
        if (f === L.PDFName.of('Crypt') || (f instanceof L.PDFArray && f.size() && f.lookup(0) === L.PDFName.of('Crypt'))) skip = true;
        if (!skip) obj.contents = decryptData(info, info.stm, ref, obj.contents);
      }
      mapStrings(obj, s => {
        const b = strBytes(s); if (!b.length) return s;
        const d = decryptData(info, info.str, ref, b);
        return L.PDFHexString.of(hex(d));
      }, new Set());
      void sAES;
    }
  }
  // باز کردن object streamها
  for (const d of deferred) {
    d.stream.dict.set(TYPE, L.PDFName.of('ObjStm'));
    const keep = new Map();
    ctx.assign = function (ref, obj) {
      const s = direct.get(ref.tag);
      if (s !== undefined && s > d.seq && keep.get(ref.tag) !== true) return;
      keep.set(ref.tag, true);
      return oAsg.call(this, ref, obj);
    };
    try { await L.PDFObjectStreamParser.forStream(d.stream, () => false).parseIntoContext(); }
    catch (e) { /* object stream خراب؛ رد می‌شود */ }
    finally { ctx.assign = oAsg; }
    ctx.delete(d.ref);
  }
  if (info) {
    delete ctx.trailerInfo.Encrypt;
    if (encRaw instanceof L.PDFRef) ctx.delete(encRaw);
  }
  const doc = new L.PDFDocument(ctx, false, false);
  return { doc, encrypted: !!info, owner: info && info.owner, info };
}

/* ---------------- رمزگذاری AES-256 ---------------- */
/* perms: {print, modify, copy, annotate, fill, assemble, printHigh} */
function permBits(perms) {
  let P = 0xFFFFF0C0 | 0;
  const b = n => { P |= 1 << (n - 1); };
  b(10);
  if (!perms || perms.print) { b(3); b(12); }
  if (!perms || perms.modify) b(4);
  if (!perms || perms.copy) b(5);
  if (!perms || perms.annotate) b(6);
  if (!perms || perms.fill) b(9);
  if (!perms || perms.assemble) b(11);
  return P | 0;
}
async function saveEncrypted(doc, userPassword, ownerPassword, perms) {
  const L = G.PDFLib, ctx = doc.context;
  await doc.flush();
  const up = pwCandidates(userPassword || '', 6)[0], op = pwCandidates(ownerPassword || userPassword || '', 6)[0];
  const fileKey = rand(32), P = permBits(perms), Z = new Uint8Array(16), E0 = new Uint8Array(0);
  const uvs = rand(8), uks = rand(8), ovs = rand(8), oks = rand(8);
  const U = cat(await hash6(up, uvs, E0), uvs, uks);
  const UE = cbcEncryptRaw(await hash6(up, uks, E0), Z, fileKey);
  const O = cat(await hash6(op, ovs, U), ovs, oks);
  const OE = cbcEncryptRaw(await hash6(op, oks, U), Z, fileKey);
  const pb = new Uint8Array(16);
  pb[0] = P & 255; pb[1] = (P >>> 8) & 255; pb[2] = (P >>> 16) & 255; pb[3] = (P >>> 24) & 255;
  pb.fill(255, 4, 8); pb[8] = 0x54; pb[9] = 0x61; pb[10] = 0x64; pb[11] = 0x62; pb.set(rand(4), 12);
  const Perms = cbcEncryptRaw(fileKey, Z, pb);

  // حذف رمزگذاری قبلی اگر مانده باشد
  if (ctx.trailerInfo.Encrypt) { const e = ctx.trailerInfo.Encrypt; delete ctx.trailerInfo.Encrypt; if (e instanceof L.PDFRef) ctx.delete(e); }
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof L.PDFStream) {
      const t = obj.dict.lookup(L.PDFName.of('Type'));
      if (t === L.PDFName.of('XRef')) { ctx.delete(ref); continue; }
      const contents = obj instanceof L.PDFRawStream ? obj.contents : obj.getContents();
      mapStrings(obj.dict, s => L.PDFHexString.of(hex(aesEncryptPdf(fileKey, strBytes(s)))), new Set());
      ctx.assign(ref, L.PDFRawStream.of(obj.dict, aesEncryptPdf(fileKey, contents)));
    } else {
      mapStrings(obj, s => L.PDFHexString.of(hex(aesEncryptPdf(fileKey, strBytes(s)))), new Set());
    }
  }
  const H = b => L.PDFHexString.of(hex(b));
  const encDict = ctx.obj({
    Filter: 'Standard', V: 5, R: 6, Length: 256, P,
    CF: { StdCF: { AuthEvent: 'DocOpen', CFM: 'AESV3', Length: 32 } }, StmF: 'StdCF', StrF: 'StdCF',
  });
  encDict.set(L.PDFName.of('O'), H(O)); encDict.set(L.PDFName.of('U'), H(U));
  encDict.set(L.PDFName.of('OE'), H(OE)); encDict.set(L.PDFName.of('UE'), H(UE));
  encDict.set(L.PDFName.of('Perms'), H(Perms));
  ctx.trailerInfo.Encrypt = ctx.register(encDict);
  const id = H(rand(16));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
  ctx.header = L.PDFHeader.forVersion(1, 7);
  const cat0 = doc.catalog;
  cat0.set(L.PDFName.of('Extensions'), ctx.obj({ ADBE: { BaseVersion: L.PDFName.of('1.7'), ExtensionLevel: 8 } }));
  return L.PDFWriter.forContext(ctx, 50).serializeToBuffer();
}

G.PdfCrypt = { openPdf, saveEncrypted, PdfPasswordError, hasEncryptToken, _t: { md5, rc4, cbcEncryptRaw, cbcDecryptRaw, aesEncryptPdf, aesDecryptPdf, hash6 } };
})(typeof window !== 'undefined' ? window : globalThis);
