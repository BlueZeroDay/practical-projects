import base64
nm='libs/node_modules/'  # مسیر node_modules
def b(p):
    d=open(nm+p,'rb').read()
    if p.endswith('pdf.worker.min.js'):
        a=b'saveLastChar(d)&&u.str.push(" ");u.str.push(d);'
        assert d.count(a)==1
        d=d.replace(a,b'saveLastChar(d)&&u.str.push(" ");u.str.push(d.length>1&&/[\\u0590-\\u08ff\\ufb1d-\\ufdff\\ufe70-\\ufeff]/.test(d)?[...d].reverse().join(""):d);')
    return base64.b64encode(d).decode()
t=open('source.template.html',encoding='utf-8').read()
for k,p in [('__PDFJS__','pdfjs-dist/build/pdf.min.js'),('__WORKER__','pdfjs-dist/build/pdf.worker.min.js'),('__JSZIP__','jszip/dist/jszip.min.js'),('__FONT__','vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2')]:
    assert k in t; t=t.replace(k,b(p))
open('index.html','w',encoding='utf-8').write(t)
