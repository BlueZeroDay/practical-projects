import base64
nm='libs/'
def b(p): return base64.b64encode(open(nm+p,'rb').read()).decode()
t=open('source.template.html',encoding='utf-8').read()
for k,p in [('__JSZIP__','jszip/dist/jszip.min.js'),('__PDFLIB__','pdf-lib/dist/pdf-lib.min.js'),('__FONT__','vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2')]:
    assert k in t,k; t=t.replace(k,b(p))
open('index.html','w',encoding='utf-8').write(t)
print(len(t)//1024,'KB')
