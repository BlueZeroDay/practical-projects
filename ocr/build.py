import base64, gzip
nm = 'libs/node_modules/'  # مسیر node_modules
def b64(d): return base64.b64encode(d).decode()
def gz(p): return b64(gzip.compress(open(p, 'rb').read(), 9, mtime=0))  # کتابخانه‌ها فشرده می‌شوند و در مرورگر با DecompressionStream باز می‌شوند
t = open('source.template.html', encoding='utf-8').read()
for k, v in [
    ('__FONT__', b64(open(nm + 'vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2', 'rb').read())),
    ('__PDFJS__', gz(nm + 'pdfjs-dist/build/pdf.min.js')),
    ('__PDFWORKER__', gz(nm + 'pdfjs-dist/build/pdf.worker.min.js')),
    ('__JSZIP__', gz(nm + 'jszip/dist/jszip.min.js')),
    ('__PDFLIB__', gz(nm + 'pdf-lib/dist/pdf-lib.min.js')),
    ('__TESS__', gz(nm + 'tesseract.js/dist/tesseract.min.js')),
    ('__TWORKER__', gz(nm + 'tesseract.js/dist/worker.min.js')),
    ('__TCORE__', gz(nm + 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js')),
    ('__FAS__', b64(open(nm + '@tesseract.js-data/fas/4.0.0_best_int/fas.traineddata.gz', 'rb').read())),
    ('__ENG__', b64(open('data/eng.traineddata.gz', 'rb').read())),  # tessdata_fast
]:
    assert k in t, k
    t = t.replace(k, v)
open('index.html', 'w', encoding='utf-8').write(t)
print('index.html', round(len(t.encode()) / 1048576, 2), 'MB')
