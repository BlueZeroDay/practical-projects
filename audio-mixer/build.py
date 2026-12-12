import base64
nm='libs/node_modules/'  # مسیر node_modules
def b(p): return base64.b64encode(open(nm+p,'rb').read()).decode()
t=open('source.template.html',encoding='utf-8').read()
for k,p in [('__LAME__','lamejs/lame.min.js'),('__FONT__','vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2')]:
    assert k in t; t=t.replace(k,b(p))
open('index.html','w',encoding='utf-8').write(t)
