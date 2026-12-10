import base64,io,json,random
from PIL import Image
U='/mnt/user-data/uploads/'
def enc(f,w=420):
    im=Image.open(U+f).convert('RGB'); im.thumbnail((w,w*2))
    b=io.BytesIO(); im.save(b,'WEBP',quality=78); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
imgs={'hero':enc('images__4_.jfif'),'sneak':enc('sneaky-santa-claus-showing-silence-sign-tip-toeing-carrying-gifts-sack-60847476.webp',300),
 'shh':enc('christmas-portrait-friendly-smiling-santa-claus-red-hat-mitten-holding-his-index-finger-to-lips-shh-silence-secret-487129402.webp',300),
 'glove':enc('images__5_.jfif',300),'banner':enc('images__6_.jfif',300)}
import openpyxl
names=[r[0].strip() for r in openpyxl.load_workbook(U+'SECRET_SANTA.xlsx').active.iter_rows(values_only=True) if r[0]]
names+=['Zuhra Shariff','Brian Gatana','Chief Mentor001','Alamin Juma']
rng=random.SystemRandom(); order=names[:]; rng.shuffle(order)
pairs={order[i]:order[(i+1)%len(order)] for i in range(len(order))}
# light obfuscation so recipients aren't readable in page source
pairs={k:base64.b64encode(v[::-1].encode()).decode() for k,v in pairs.items()}
html=open('tpl.html').read().replace('__IMGS__',json.dumps(imgs)).replace('__PAIRS__',json.dumps(pairs)).replace('__N__',str(len(names)))
open('/mnt/user-data/outputs/secret-santa.html','w').write(html); print(len(names),len(html))
