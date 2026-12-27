# Weltkarte in winkeltreuer Mercator-Projektion: Satellitenbild (NASA) plus scharfe Küsten (Natural Earth).
import json,math,sys,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
H=os.path.dirname(os.path.abspath(__file__)); O=sys.argv[1]; EARTH=sys.argv[2]; RINGS=sys.argv[3]
Image.MAX_IMAGE_PIXELS=None
src=np.asarray(ImageEnhance.Color(ImageEnhance.Brightness(Image.open(EARTH).convert('RGB')).enhance(1.4)).enhance(.8)).astype(np.float32); sh,sw,_=src.shape
topo=np.asarray(Image.open(os.path.dirname(EARTH)+'/earth-topology.png').convert('L').resize((sw,sh),Image.BICUBIC)).astype(np.float32)
merc=lambda la: math.degrees(math.log(math.tan(math.pi/4+math.radians(la)/2)))
def samp(a,lon,lat):
    x=(lon+180)/360*sw-.5; y=(90-lat)/180*sh-.5; x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); fx=x-x0; fy=y-y0
    g=lambda i,j:a[np.clip(j,0,sh-1),i%sw]
    if a.ndim==3: fx=fx[...,None]; fy=fy[...,None]
    return (g(x0,y0)*(1-fx)+g(x0+1,y0)*fx)*(1-fy)+(g(x0,y0+1)*(1-fx)+g(x0+1,y0+1)*fx)*fy
def make(name,lo0,lo1,la1,la0,w,res,line):
    y1,y0=merc(la1),merc(la0); h=round(w*(y1-y0)/(lo1-lo0)); X=lo0+(np.arange(w)+.5)/w*(lo1-lo0); Y=y1-(np.arange(h)+.5)/h*(y1-y0)
    lat=np.degrees(2*np.arctan(np.exp(np.radians(Y)))-math.pi/2); lon,lt=np.meshgrid(X,lat); im=samp(src,lon,lt)
    SS=2; m=Image.new('L',(w*SS,h*SS)); d=ImageDraw.Draw(m); L=Image.new('L',(w*SS,h*SS)); dl=ImageDraw.Draw(L)
    P=lambda q:((q[0]-lo0)/(lo1-lo0)*w*SS,(y1-merc(max(-80,min(84,q[1]))))/(y1-y0)*h*SS)
    for poly in json.load(open(f'{RINGS}/rings-{res}.json')):
        for k,r in enumerate(poly):
            if max(q[1] for q in r)<-60: continue
            u=[list(r[0])]
            for q in r[1:]:
                x=q[0]
                while x-u[-1][0]>180: x-=360
                while x-u[-1][0]<-180: x+=360
                u.append([x,q[1]])
            for o in(-360,0,360):
                if max(q[0] for q in u)+o<lo0 or min(q[0] for q in u)+o>lo1: continue
                pts=[P((q[0]+o,q[1])) for q in u]; d.polygon(pts,fill=0 if k else 255); dl.line(pts,fill=255,width=line*SS,joint='curve')
    m=m.resize((w,h),Image.LANCZOS); L=L.resize((w,h),Image.LANCZOS); M=np.asarray(m).astype(np.float32)[...,None]/255; C=np.asarray(L).astype(np.float32)[...,None]/255
    # Meer: ruhiges Blau mit hellem Schelf, Land: Satellitenfarben mit Relief
    k=w/2000; near=np.asarray(m.filter(ImageFilter.GaussianBlur(16*k))).astype(np.float32)[...,None]/255; wide=np.asarray(m.filter(ImageFilter.GaussianBlur(70*k))).astype(np.float32)[...,None]/255
    lum=np.asarray(Image.fromarray(np.clip(im,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32).mean(2,keepdims=True)
    sea=np.array([16,50,78],np.float32)+np.array([34,62,66],np.float32)*(near*.9+wide*.7)+np.clip(lum-30,-20,40)*.35
    t=samp(topo,lon,lt); gy,gx=np.gradient(t); rel=np.clip((gx+gy)*(2.2 if w<3000 else 4),-38,38)[...,None]
    fill=np.asarray(Image.fromarray(np.clip(im,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6*k))).astype(np.float32)
    # Küstenpixel, die im Satellitenbild noch Wasser zeigen, mit Landfarbe füllen
    water=(im[...,2:3]>im[...,0:1]*1.12)&(im[...,2:3]>im[...,1:2]*1.02); lw=(~water).astype(np.float32)
    bl=lambda a:np.asarray(Image.fromarray(np.clip(a,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14*k))).astype(np.float32)
    den=bl((lw[...,0]*255))[...,None]/255+.02; f2=(bl(im*lw)+np.array([80,86,50])*.02)/den; land=np.where(water,f2,im)
    land=land*.86+np.array([44,36,20])*.6+rel
    out=land*M+sea*(1-M); out=out*(1-C*.5)+np.array([244,226,186])*C*.5
    Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(f'{O}/{name}.jpg',quality=82,optimize=True,progressive=True); print(name,w,h,os.path.getsize(f'{O}/{name}.jpg')//1024,'KB')
make('world',-112,124,67,-42,2400,'50m',1)
make('europe',-28,48,60,30,1800,'10m',1)
