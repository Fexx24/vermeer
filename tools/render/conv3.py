# Ortsbilder und Pflanzung aus out/ nach public/img übernehmen.
from PIL import Image
import os,glob
H=os.path.dirname(os.path.abspath(__file__)); O=H+'/../../public/img/'
for p in glob.glob(H+'/out/ort_*.png')+glob.glob(H+'/out/gut*.png')+[H+'/out/erde.png']: Image.open(p).convert('RGB').save(O+os.path.basename(p)[:-4]+'.jpg',quality=82,optimize=True,progressive=True)
for p in glob.glob(H+'/out/p_*.png'):
    m=Image.open(p).convert('RGBA'); n=os.path.basename(p)[2:-4]; m.save(O+f'p_{n}.webp',quality=86)
    if n not in('young','arbeiter'): q=m.crop((0,0,m.width//4,m.height)); q=q.crop(q.getchannel('A').point(lambda v:255*(v>150)).getbbox()); q.thumbnail((96,96)); q.save(O+f'i_{n}.webp',quality=88)
