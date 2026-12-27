from PIL import Image,ImageEnhance
import os
H=os.path.dirname(os.path.abspath(__file__)); O=H+'/../../public/img/'
m=Image.open(H+'/earth-blue-marble.jpg').convert('RGB'); w,h=m.size; m=m.crop((int(w*30/360),0,int(w*330/360),int(h*150/180))).resize((2040,1800),Image.LANCZOS); m=ImageEnhance.Brightness(m).enhance(1.35); m=ImageEnhance.Color(m).enhance(.85); m.save(O+'world.jpg',quality=82)
for n in 'desk ship train warehouse bank hall gallery wood paper dry lush water'.split():
    p=f'{H}/out/{n}.png'
    if os.path.exists(p): Image.open(p).convert('RGB').save(O+n+'.jpg',quality=84,optimize=True)
for n in 'kaffee tee kakao tabak baumwolle young frame'.split():
    m=Image.open(f'{H}/out/{n}.png'); m.save(O+n+'.webp',quality=88)
# Wasser: feine Wellen und Tiefe
import random,math
from PIL import ImageFilter,ImageChops
random.seed(2); base=Image.open(f'{H}/out/water.png').convert('RGB'); base=ImageEnhance.Brightness(ImageEnhance.Color(base).enhance(.7)).enhance(1.25)
def noise(cx,cy):
    n=Image.new('L',(cx,cy)); n.putdata([random.randrange(256) for _ in range(cx*cy)]); return n.resize(base.size,Image.BICUBIC)
r=ImageChops.difference(noise(70,150),noise(90,190)).point(lambda v:max(0,60-v*3)).filter(ImageFilter.GaussianBlur(.8)); d=noise(14,10).point(lambda v:v//9)
base=ImageChops.subtract(base,Image.merge('RGB',(d,d,d))); base=ImageChops.add(base,Image.merge('RGB',(r.point(lambda v:int(v*.7)),r.point(lambda v:int(v*.9)),r))); base.save(O+'water.jpg',quality=84)
