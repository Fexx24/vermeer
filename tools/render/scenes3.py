# Ortsbilder mit antippbaren Gebäuden und die räumliche Pflanzung.
from kit import *
import kit,scenes,json,bmesh
from scenes import leaves
from bpy_extras.object_utils import world_to_camera_view
M={}
def mm(k,*a,**w):
    if k not in M: M[k]=mat(k,*a,**w)
    return M[k]
def group(objs,loc=(0,0,0),rot=0,s=1):
    e=bpy.data.objects.new('e',None); coll().objects.link(e)
    for o in objs:
        if o.parent is None: o.parent=e
    e.location=loc; e.rotation_euler=(0,0,R(rot)); e.scale=(s,s,s); return e
def grab(fn,skip):
    """Baut ein vorhandenes Modell (Dampfer, Lok) ohne dessen Kulisse in die Szene ein."""
    old=set(bpy.data.objects); keep={k:getattr(scenes,k) for k in('reset','render','world','sun','cam')}
    for k in keep: setattr(scenes,k,lambda *a,**w:None)
    try: fn()
    finally:
        for k,v in keep.items(): setattr(scenes,k,v)
    new=[o for o in bpy.data.objects if o not in old]; out=[]
    bad=[o for o in new if skip(o)]; b=set(bad); out=[o for o in new if o not in b]; bpy.data.batch_remove(bad); return out
def shrink(old,k=.68,y0=10,dx=0):
    bpy.context.view_layer.update(); L=[]
    for o in bpy.data.objects:
        if o in old or o.parent or o.type=='EMPTY' or o.location.z<-50: continue
        c=sum((o.matrix_world@Vector(q) for q in o.bound_box),Vector())/8
        if c.y>20.5: L.append(o)
    group(L,(dx,y0*(1-k),0),0,k)
def text(t,c,size,m,rot=(90,0,0),ext=.04):
    d=bpy.data.curves.new('t','FONT'); d.body=t; d.size=size; d.align_x='CENTER'; d.align_y='CENTER'; d.extrude=ext; o=bpy.data.objects.new('t',d); o.location=c; o.rotation_euler=[R(x) for x in rot]; d.materials.append(m); coll().objects.link(o); return o
WIN=lambda: mm('wi',(1,.62,.26),.3,emit=2.2)
DARK=lambda: mm('dw',(.03,.045,.065),.08)
STONE=lambda: mm('stone',(.5,.45,.36),.75,0,(.62,.57,.47),.15,5)
GOLD=lambda: mm('gold',(.8,.5,.14),.28,1)
IRON=lambda: mm('iron',(.02,.02,.022),.45,.6)
_w={}
def window(x,y,z,w,h,lit,frame=None,arch=False):
    key=(round(w,2),round(h,2),lit,(frame or STONE()).name,arch)
    if key not in _w:
        fr=frame or STONE(); g=WIN() if lit else DARK(); P=[cube((0,0,0),(w+.22,.1,h+.22),fr),cube((0,-.06,0),(w,.04,h),g),cube((0,-.09,0),(.05,.04,h),fr),cube((0,-.09,h*.12),(w,.04,.05),fr),cube((0,-.12,-h/2-.12),(w+.4,.28,.1),fr)]
        if arch: P+=[cyl((0,0,h/2),w/2+.11,.1,fr,(R(90),0,0),v=32),cyl((0,-.06,h/2),w/2,.04,g,(R(90),0,0),v=32)]
        bm=bmesh.new(); d=bpy.data.meshes.new('w'); mats=[]; bpy.context.view_layer.update()
        for p in P:
            t=p.data.copy(); t.transform(p.matrix_basis); q=p.data.materials[0]
            if q not in mats: mats.append(q)
            n=len(bm.faces); bm.from_mesh(t); bm.faces.ensure_lookup_table()
            for f in bm.faces[n:]: f.material_index=mats.index(q)
        bm.to_mesh(d); bm.free(); [d.materials.append(q) for q in mats]; bpy.data.batch_remove(P); o=bpy.data.objects.new('w',d); coll().objects.link(o); o.location=(0,0,-90); _w[key]=o
    return copy(_w[key],(x,y,z))
def rows(x,w,y,z0,fh,fl,n,ww,wh,p=.45,frame=None,arch=False,skip=()):
    for f in range(fl):
        for k in range(n):
            if (f,k) in skip: continue
            window(x-w/2+w*(k+.5)/n,y-.05,z0+f*fh,ww,wh,random.random()<p,frame,arch)
def mans(x,y,z,w,d,h,m,i=.8):
    return mesh('ma',[(x-w/2,y,z),(x+w/2,y,z),(x+w/2,y+d,z),(x-w/2,y+d,z),(x-w/2+i,y+i,z+h),(x+w/2-i,y+i,z+h),(x+w/2-i,y+d-i,z+h),(x-w/2+i,y+d-i,z+h)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],m)
def gab(x,y,z,w,d,h,m,side=None):
    """Satteldach, First in die Tiefe."""
    o=mesh('ga',[(x-w/2,y,z),(x+w/2,y,z),(x,y,z+h),(x-w/2,y+d,z),(x+w/2,y+d,z),(x,y+d,z+h)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],m)
    if side: o.data.materials.append(side); o.data.polygons[0].material_index=1; o.data.polygons[1].material_index=1
    return o
def dome(x,y,z,r,m,k=1.15,ribs=None):
    o=ball((x,y,z),r,m,(1,1,k),48)
    if ribs:
        for a in range(8): t=tor((x,y,z),r*1.005,r*.025,ribs,(R(90),0,a*math.pi/8)); t.scale=(1,k,1)
    return o
SP={}
def spot(id,x0,x1,z0,z1,y): SP[id]=[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]
def save(name,w,h):
    bpy.context.scene.render.resolution_x=w; bpy.context.scene.render.resolution_y=h; bpy.context.view_layer.update(); c=bpy.context.scene.camera; out={}
    for k,v in SP.items(): out[k]=[[round(q.x*w),round((1-q.y)*h)] for q in(world_to_camera_view(bpy.context.scene,c,Vector(p)) for p in v)]
    f=HERE+'/out/spots_'+name+'.json'; d={}
    try: d=json.load(open(f))
    except Exception: pass
    d[name]=out; json.dump(d,open(f,'w')); print(name,out)
# ---------- Gebäude, Front bei y=0 ----------
def hotel(x):
    w=8.6; m=mm('hfa',(.42,.27,.13),.85,0,(.52,.35,.18),.15,7); cube((x,3.5,5.6),(w,7,11.2),m); cube((x,-.05,3.0),(w+.3,.5,.25),STONE()); cube((x,-.1,11.2),(w+.6,.8,.4),STONE(),bevel=.04)
    rows(x,w,0,4.6,2.55,3,5,.9,1.6,.55); rows(x,w,0,1.5,2,1,5,1.1,1.9,1,skip=((0,2),)); mans(x,0,11.4,w,7,2.4,mm('hro',(.07,.085,.1),.55,0,(.12,.14,.16),.2,6))
    for k in(-2,0,2): cube((x+k*1.4,.35,12.4),(1.0,.9,1.4),STONE()); window(x+k*1.4,-.12,12.4,.6,.9,k!=0)
    red=mm('hred',(.42,.02,.02),.7); cube((x,-1.15,3.2),(3,2.3,.14),red); cube((x,-2.3,3.02),(3,.06,.42),red); [cyl((x+s*1.35,-2.1,1.55),.05,3.1,GOLD()) for s in(-1,1)]; cube((x,-1.6,.02),(1.5,3.4,.03),red); cube((x,-.08,1.35),(1.5,.12,2.5),WIN()); cube((x,-.16,1.35),(.08,.06,2.5),GOLD())
    for s in(-1,1): cyl((x+s*1.5,-.7,.4),.32,.7,STONE(),r2=.4); ball((x+s*1.5,-.7,1.25),.55,mm('bus',(.02,.06,.015),.8,0,(.05,.12,.03),.9,16),(1,1,1.2))
    text('HOTEL',(x,-.1,14.7),1.7,mm('neon',(1,.55,.16),.4,emit=4.5),ext=.09); cube((x,.05,13.9),(6,.08,.08),IRON()); spot('hotel',x-w/2,x+w/2,0,15.4,0)
def bank(x):
    w=9.6; st=mm('bst',(.55,.52,.46),.6,0,(.66,.62,.55),.12,4); cube((x,5.2,4.4),(w,7,8.8),st)
    for k in range(4): cube((x,-.2+k*.42,.15+k*.28),(w+1.6-k*.3,3.6-k*.5,.3),st)
    for k in range(6):
        cx=x-w/2+.75+k*(w-1.5)/5; cyl((cx,.35,4.2),.4,5.9,st,r2=.34,v=24); cube((cx,.35,1.3),(1,1,.3),st); cube((cx,.35,7.25),(1.05,1.05,.32),st,bevel=.04)
    cube((x,.5,7.95),(w+.4,1.7,1.1),st,bevel=.03); gab(x,-.45,8.5,w+.9,8.6,2.1,st); cube((x,1.6,2.7),(1.9,.2,3.6),mm('bdo',(.05,.13,.09),.35,.6)); cyl((x,-.52,9.25),.62,.1,GOLD(),(R(90),0,0)); 
    for k in(-3,-1.65,1.65,3): window(x+k,1.6,4.2,.8,2.6,True)
    text('BANK',(x,-.42,7.95),.95,GOLD(),ext=.05); point((x,-1,3.5),160,(1,.7,.4),.4); spot('bank',x-w/2-.4,x+w/2+.4,0,10.7,-.4)
def auktion(x):
    w=9; m=mm('afa',(.36,.11,.075),.85,0,(.45,.15,.1),.2,9); cube((x,3.5,4.9),(w,7,9.8),m); cube((x,-.1,9.9),(w+.6,.9,.45),STONE(),bevel=.04); cube((x,-.06,3.95),(w+.2,.4,.22),STONE())
    for k in(-1,1): cube((x+k*(w/2-.2),-.08,4.9),(.5,.3,9.8),STONE())
    rows(x,w-1,0,6.1,2,1,5,.95,2.2,.8,arch=True); rows(x,w-1,0,1.75,2,1,5,.95,1.7,.8,arch=True,skip=((0,2),)); cube((x,-.15,1.5),(2.1,.3,3),STONE()); cube((x,-.32,1.35),(1.5,.1,2.7),WOOD())
    mans(x,0,10.1,w,7,1.7,mm('aro',(.08,.17,.13),.6,0,(.13,.25,.19),.2,6),1.4); r=mm('ared',(.45,.015,.02),.7)
    for k in(-1,1): cube((x+k*1.6,-.3,6.1),(.75,.06,3.4),r); cube((x+k*1.6,-.34,7.0),(.45,.04,.45),GOLD(),(0,R(45),0))
    cube((x,-.3,4.75),(6.2,.12,.8),mm('asi',(.035,.02,.012),.4)); text('AUKTIONEN',(x,-.4,4.75),.68,GOLD()); point((x,-1.5,3.4),90,(1,.7,.4),.3); spot('auktion',x-w/2,x+w/2,0,11.8,0)
def speicher(x):
    w=8; b=mm('sbr',(.26,.085,.05),.9,0,(.36,.13,.08),.5,11,stretch=(1,1,4)); cube((x,4.5,4.5),(w,9,9),b); gab(x,0,9,w,9,3.3,mm('sro',(.06,.05,.05),.8,0,(.11,.09,.085),.4,10),b); g=mm('sgr',(.04,.13,.1),.6)
    for f in range(4):
        z=1.45+f*2.35; cube((x,-.05,z),(1.7,.16,1.9),STONE() if f else WOOD()); cube((x,-.12,z),(1.45,.1,1.75),g if f%2 else WIN())
        for k in(-1,1): window(x+k*2.6,-.05,z+.1,1.0,1.25,random.random()<.4)
    cube((x,-1,11.4),(.22,2.6,.26),WOOD()); cyl((x,-2,9.4),.03,3.9,IRON(),v=8); cr=WOOD(); cube((x,-2,7.2),(1.0,1.0,.85),cr,(0,0,R(20)),.03)
    cube((x,-.2,2.75),(5.2,.1,.75),mm('ssi',(.03,.075,.06),.5)); text('SPEICHER',(x,-.28,2.75),.66,GOLD()); sk=mm('sack',(.36,.26,.14),.95,0,(.46,.35,.2),.6,18)
    for q in((-3.2,-1.2,.45),(-2.3,-1.5,.45),(-2.8,-1.3,1.3),(2.6,-1.1,.45),(3.4,-1.5,.45)): cube((x+q[0],q[1],q[2]),(.86,.86,.84),cr,(0,0,R(random.uniform(-15,15))),.03)
    for q in((1.5,-1.5,.3),(1.9,-1.0,.3),(1.6,-1.2,.78)): ball((x+q[0],q[1],q[2]),.55,sk,(1,.75,.6))
    spot('handel',x-w/2,x+w/2,0,12.3,0)
def akademie(x):
    w=10; st=mm('kst',(.6,.52,.37),.75,0,(.7,.62,.46),.15,5); cube((x,4,4.2),(w,8,8.4),st); cube((x,-.1,8.5),(w+.7,1,.5),STONE(),bevel=.04); rows(x,w,0,6.2,2,1,5,1,1.7,.6); rows(x,w,0,2.2,2,1,5,1.1,2.0,.75,arch=True,skip=((0,2),))
    for k in range(6): cyl((x-w/2+.1+k*(w-.2)/5,-.25,4.3),.24,8,STONE(),v=16)
    cyl((x,4,9.6),2.9,2.2,st,v=48); [cube((x+2.9*math.sin(a),4-2.9*math.cos(a),9.7),(.5,.2,1.4),WIN(),(0,0,a)) for a in(-.9,-.45,0,.45,.9)]; dome(x,4,10.7,2.85,mm('kdo',(.1,.25,.2),.5,0,(.16,.34,.27),.15,6),1); cyl((x,4,14),.4,1.2,GOLD()); ball((x,4,14.8),.35,GOLD())
    cube((x,-.12,1.7),(1.8,.24,3.4),STONE()); cube((x,-.26,1.6),(1.4,.1,3),WOOD()); cube((x,-.45,4.35),(5.8,.12,.8),mm('ksi',(.03,.04,.08),.5)); text('AKADEMIE',(x,-.55,4.35),.7,GOLD()); spot('akademie',x-w/2,x+w/2,0,13,0)
# ---------- Wahrzeichen ----------
def block(x,y,w,d,h,c,n=4):
    m=mm('bl%d'%c,*[((.3,.22,.15),.9),((.24,.13,.09),.9),((.38,.33,.26),.9),((.2,.19,.19),.9),((.33,.17,.1),.9)][c]); cube((x,y+d/2,h/2),(w,d,h),m); fl=max(2,int(h/2.6))
    rows(x,w,y,1.8,2.5,fl-1 if fl>2 else fl,n,.8,1.3,.4)
    r=mm('br%d'%(c%2),*(((.07,.06,.06),.8) if c%2 else ((.17,.06,.035),.85))); (mans(x,y,h,w,d,1.8,r) if c%2 else gab(x,y,h,w,d,2.6,r,m))
def skyline(seed,y=11,h=(8,11.5),span=36):
    random.seed(seed); x=-span
    while x<span: w=random.uniform(5,7.5); block(x+w/2,y+random.uniform(0,2),w-.05,6,random.uniform(*h),random.randrange(5)); x+=w
def hamburg():
    skyline(3); b=mm('hbr',(.25,.09,.055),.9); g=mm('hcu',(.13,.33,.26),.5,0,(.2,.42,.33),.2,3); cube((-1.6,32,11),(7,7,22),b); cyl((-1.6,32,23.4),3.4,2.8,g,v=24); [cyl((-1.6+2.6*math.cos(a*.785),32+2.6*math.sin(a*.785),26.6),.3,4,g,v=10) for a in range(8)]; dome(-1.6,32,28.6,3.1,g,.8); cyl((-1.6,32,33.5),1,7,g,r2=.05,v=16); cyl((-1.6,28.4,17),2.0,.2,GOLD(),(R(90),0,0)); cyl((-1.6,28.3,17),1.8,.2,DARK(),(R(90),0,0))
    for x,y,h in((14,38,25),(-21,40,24)): cube((x,y,h/2),(4,4,h),b); cyl((x,y,h+6.5),2.7,13,g,r2=.03,v=8)
def london():
    skyline(5,h=(7.5,10)); s=mm('lst',(.4,.3,.16),.8,0,(.5,.39,.22),.3,4); y=30; x=-1.4; cube((x,y,12),(4.6,4.6,24),s); [cube((x+a*2.1,y-2.35,12),(.35,.2,24),s) for a in(-1,-.33,.33,1)]; cube((x,y,26),(5.4,5.4,4.6),s,bevel=.1); cyl((x,y-2.75,26),1.95,.15,mm('zif',(.95,.85,.6),.5,emit=1.3),(R(90),0,0)); tor((x,y-2.8,26),2,.12,GOLD(),(R(90),0,0)); cube((x,y-2.9,26.6),(.14,.06,1.4),IRON()); cube((x+.5,y-2.9,26),(1.1,.06,.12),IRON(),(0,R(20),0)); g=mm('lro',(.07,.09,.09),.6); cyl((x,y,30.2),3.7,3.8,g,(0,0,R(45)),r2=1.9,v=4); cube((x,y,32.8),(2.3,2.3,1.6),s); cyl((x,y,36.2),1.7,5.2,g,(0,0,R(45)),r2=.03,v=4)
    cube((19,42,6),(18,12,14),s); cyl((19,42,17),6,8,s); [cyl((19+6.3*math.cos(a*.314),42+6.3*math.sin(a*.314),17),.35,7,STONE(),v=8) for a in range(20)]; dome(19,42,21,5.8,mm('lku',(.22,.26,.27),.5),1.1); cyl((19,42,29),.9,3,s); cyl((19,42,31.6),.7,2.4,GOLD(),r2=.02)
def newyork():
    NW=[cube((0,0,-90),(.62,.06,1.1),m) for m in(DARK(),WIN())]
    random.seed(8); st=[mm('ny%d'%k,c,.85) for k,c in enumerate([(.42,.34,.25),(.3,.2,.14),(.5,.45,.38),(.25,.23,.22)])]
    for x,y,w,h in((-24,22,8,22),(-15,30,8,32),(-7,24,7,24),(1.5,36,9,42),(9.5,26,7,25),(17,32,8,34),(26,24,9,21),(-32,34,9,28),(34,36,9,30)):
        m=random.choice(st); zz=0; ww=w
        for f,q in((.55,1),(.28,.76),(.17,.5)):
            hh=h*f; cube((x,y+w/2,zz+hh/2),(ww,ww,hh),m); n=max(2,int(ww/1.35)); 
            for j in range(int(hh/1.9)):
                for i in range(n): copy(NW[random.random()<.42],(x-ww/2+ww*(i+.5)/n,y+w/2-ww/2-.02,zz+1+j*1.9))
            cube((x,y+w/2,zz+hh),(ww+.4,ww+.4,.35),STONE()); zz+=hh; ww=w*(.76 if q==1 else .5)
        cyl((x,y+w/2,zz+2),ww*.6,4,mm('nyr',(.1,.25,.2),.5),(0,0,R(45)),r2=.05,v=4)
    skyline(6,y=10,h=(8,11))
def paris():
    skyline(7,h=(8,9.6)); i=mm('eif',(.13,.075,.045),.6,.3); x0,y0,k=-1.6,44,1.0
    pr=lambda z:7.6*math.exp(-z/13.5)+.35
    Z=[0,3,6,9,11.5,14,17,20,23,26.5,30,34,38,42]
    def beam(a,b,r): d=Vector(b)-Vector(a); c=cyl((Vector(a)+Vector(b))/2,r,d.length,i,v=6); c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for sx in(-1,1):
        for sy in(-1,1):
            for a,b in zip(Z,Z[1:]):
                p,q=pr(a),pr(b); t=max(.35,1.5-a*.05); A=(x0+sx*p,y0+sy*p,a);B=(x0+sx*q,y0+sy*q,b); beam(A,B,.2)
                if a<14: 
                    A2=(x0+sx*max(0,p-2.3),y0+sy*p,a);B2=(x0+sx*max(0,q-2.0),y0+sy*q,b); beam(A2,B2,.17); beam(A,B2,.09); beam(A2,B,.09)
    for a,b in zip(Z[5:],Z[6:]):
        p,q=pr(a),pr(b)
        for sy in(-1,1): beam((x0-p,y0+sy*p,a),(x0+q,y0+sy*q,b),.09); beam((x0+p,y0+sy*p,a),(x0-q,y0+sy*q,b),.09); beam((x0-q,y0+sy*q,b),(x0+q,y0+sy*q,b),.1)
    for z,t in((9,.9),(20,.7),(40,.6)): cube((x0,y0,z),(2*pr(z)+1.2,2*pr(z)+1.2,t),i)
    a=tor((x0,y0-pr(4),2.6),4.9,.25,i,(R(90),0,0)); cyl((x0,y0,44),.35,5,i,r2=.03)
    st=STONE(); cube((22,38,6),(15,9,12),st); dome(22,38,13,4,mm('pdo',(.2,.24,.25),.5),1.1); cyl((22,38,18.6),.5,3,GOLD(),r2=.03)
def wien():
    skyline(9,h=(8,10)); i=mm('rad',(.33,.05,.035),.5,.2); x,y,z=-1.6,34,15.5; [tor((x,y+s,z),11.5,.17,i,(R(90),0,0)) for s in(-.8,.8)]; [tor((x,y+s,z),8.5,.08,i,(R(90),0,0)) for s in(-.8,.8)]
    for k in range(15):
        a=k*math.pi*2/15
        for s in(-.8,.8): cyl((x+5.75*math.cos(a),y+s,z+5.75*math.sin(a)),.06,11.5,i,(0,math.pi/2-a,0),v=6)
        cube((x+12.4*math.cos(a),y,z+12.4*math.sin(a)-.4),(1.7,1.5,1.35),mm('gon',(.5,.06,.04),.5),bevel=.08); cube((x+12.4*math.cos(a),y-.78,z+12.4*math.sin(a)-.3),(1.3,.05,.55),WIN())
    for s in(-1,1): cyl((x+s*3,y+1.6,7.5),.3,16,IRON(),(0,R(-s*21),0)); cyl((x+s*3,y-1.6,7.5),.3,16,IRON(),(0,R(-s*21),0))
    cyl((x,y,z),.9,4,IRON(),(R(90),0,0)); s=mm('wst',(.35,.31,.25),.85,0,(.45,.4,.32),.4,3); cube((19,40,11),(4.8,4.8,22),s); cyl((19,40,30),3.3,17,s,r2=.04,v=8); [cyl((19+a*2.2,40+b*2.2,23.5),.5,5,s,r2=.02,v=6) for a in(-1,1) for b in(-1,1)]; gab(28,34,12,9,14,11,mm('wda',(.25,.2,.06),.6,0,(.07,.13,.08),0,1.5)); cube((28,41,6),(9,14,12),s)
def florenz():
    skyline(12,h=(7,9.4)); w=mm('fma',(.62,.57,.48),.7,0,(.72,.67,.58),.1,3); r=mm('fku',(.45,.13,.045),.75,0,(.56,.19,.08),.3,5); g=mm('fgr',(.05,.12,.09),.6); x,y=-1,36
    cube((x+7,y+3,7),(24,10,14),w); gab(x+7,y-2,14,24,10,3,r); cyl((x,y,14),8.2,12,w,v=8); [cyl((x+7.75*math.cos(a*math.pi/4),y+7.75*math.sin(a*math.pi/4),17),1.1,.3,DARK(),(R(90),0,a*math.pi/4+math.pi/2)) for a in range(8)]
    N=14; v=[];f=[]
    for j in range(N+1):
        t=j/N; rr=8.3*math.cos(t*1.42)**.9 if t<1 else .9; zz=20+10.5*math.sin(t*1.45)
        for k in range(8): v.append((x+max(.9,rr)*math.cos(k*math.pi/4+math.pi/8),y+max(.9,rr)*math.sin(k*math.pi/4+math.pi/8),zz))
    for j in range(N):
        for k in range(8): f.append((j*8+k,j*8+(k+1)%8,j*8+8+(k+1)%8,j*8+8+k))
    mesh('ku',v,f,r)
    for k in range(8):
        for j in range(N): a,b=Vector(v[j*8+k]),Vector(v[j*8+8+k]); d=b-a; c=cyl((a+b)/2,.2,d.length*1.05,w,v=6); c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    cyl((x,y,32.2),1.3,4,w,v=8); cyl((x,y,35.6),1.5,3,w,r2=.05,v=8); ball((x,y,37.3),.45,GOLD()); cube((19,36,14),(4.2,4.2,28),w); [cube((19,33.85,z),(4.4,.12,.4),g) for z in range(5,28,4)]; [window(19,33.8,z,1.1,2.4,False) for z in(15,20,25)]; cube((19,36,28.4),(5,5,.8),w)
    for a in(-46,-30,36,52): ball((a,95,-6),26,mm('fhi',(.09,.12,.05),.95,0,(.15,.17,.07),0,.3),(1.6,1,.75))
# ---------- Vordergrund ----------
def people(P):
    d=[mm('pe%d'%k,c,.85) for k,c in enumerate([(.03,.03,.04),(.13,.07,.04),(.16,.15,.17),(.22,.05,.05)])]; sk=mm('skin',(.5,.3,.2),.6)
    for x,y in P:
        m=random.choice(d); cyl((x,y,.62),.26,1.25,m,r2=.15,v=12); ball((x,y,1.4),.14,sk,seg=12); lady=random.random()<.4; cyl((x,y,1.53),.26 if lady else .2,.03,d[0],v=14); cyl((x,y,1.63),.13,.2,d[0],v=12)
def car(x,y,r=0,c=(.02,.05,.09)):
    b=mat('car',c,.2,.3); k=IRON(); P=[cube((0,0,.75),(3.2,1.3,.55),b,bevel=.1),cube((-.4,0,1.45),(1.7,1.25,1.0),b,bevel=.12),cube((-.4,-.64,1.55),(1.3,.03,.55),WIN()),cube((1.5,0,.8),(.1,1,.6),GOLD())]
    for a in(-1.05,1.1):
        for s in(-.7,.7): P+=[cyl((a,s,.45),.45,.16,k,(R(90),0,0),v=24),cyl((a,s*1.13,.45),.2,.06,GOLD(),(R(90),0,0),v=16)]
    P+=[ball((1.65,s*.42,1),.14,mm('sch',(1,.8,.5),.3,emit=8)) for s in(-1,1)]; group(P,(x,y,0),r)
def lamp(x,y):
    cyl((x,y,2),.08,4,IRON(),v=10); cyl((x,y,.2),.2,.4,IRON(),v=10); cyl((x,y,4.2),.17,.5,mm('lam',(1,.72,.38),.4,emit=9),r2=.25,v=6); cyl((x,y,4.6),.32,.25,IRON(),r2=.04,v=6)
def street(quay):
    st=mm('kai',(.12,.105,.09),.7,0,(.2,.18,.155),.5,4); cube((0,10,-.3),(130,80 if not quay else 34,.6),st) if not quay else (cube((0,46,-.3),(130,106,.6),st),cube((0,-7.1,-1),(130,.7,2.2),mm('kan',(.3,.27,.22),.8,0,(.38,.34,.28),.4,3)))
    cube((0,-2.2,.04),(130,3.6,.12),mm('geh',(.3,.27,.23),.8,0,(.38,.35,.3),.2,6),bevel=.03)
    for x in(-23,-11.8,-1.4,9.6,20.5): lamp(x,-3.6)
def light(tropic=False):
    if tropic: world(st=.34,sky=(38,150,(1,.97,.92))); sun((50,0,-38),6.2,(1,.86,.66),1.2)
    else: world(st=.3,sky=(8,150,(.98,.72,.5))); sun((62,0,-40),3.6,(1,.7,.44),2); area((0,-40,24),(0,0,5),26,2600,(.75,.8,1))
def begin(): reset(); kit._mc.clear(); random.seed(4); M.clear(); _w.clear(); SP.clear()
WA=lambda c=(.012,.05,.06): mm('wat',c,.09,0,None,.4,1.0,stretch=(.6,2.0,1))
LOOK='AgX - Punchy'
SPP=int(os.environ.get('SPP','44'))
def city(name):
    begin(); mk=name in('hamburg','london','newyork')
    if not mk:
        t=grab(scenes.train,lambda o:o.name.startswith(('Plane','gr','bl','lv','peb')) or o.name.startswith('Sphere') and False or (o.data and getattr(o.data,'materials',None) and o.data.materials[0] and o.data.materials[0].name.split('.')[0] in('st','lf','sl','g','bl','pb','peb','gr')))
    street(mk)
    if mk: speicher(-17.6); hotel(-7.4); bank(3.6); auktion(15)
    else: akademie(-13.4); hotel(0); auktion(12.8)
    old=set(bpy.data.objects); globals()[name](); shrink(old,dx=0 if mk else 10); plane((0,1500,-.62),(7000,2990),mat('fern',(.36,.37,.4),.95))
    if mk:
        plane((0,-40,-1.5),(170,66),WA()); s=grab(scenes.ship,lambda o:o.name.startswith('Plane') or (o.data and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('smoke'))); group(s,(-6,-13.2,-1.7),3,.265); SP['karte']=[(-20,-14.8,-1.4),(8.2,-14.8,-1.4),(7,-13,5),(-18,-13,5)]
        cr=WOOD(); [cube((x,-5.6,.45),(.85,.85,.85),cr,(0,0,R(random.uniform(-20,20))),.03) for x in(10.5,11.6,13.4)]; cyl((12.5,-5.9,.5),.4,1,cr,bevel=.05); car(17.5,-5.2,176); P=[(random.uniform(-22,21),random.uniform(-6.2,-1.2)) for _ in range(26)]
    else:
        g=mm('gle',(.16,.13,.1),.9,0,(.24,.2,.16),.7,3); cube((0,-15.5,-.02),(130,6,.1),g)
        group(t,(6,-15.4,.1),0,.92); SP['karte']=[(-17,-16.6,0),(13.5,-16.6,0),(13.5,-15,4.4),(-17,-15,4.4)]
        cube((0,-10.4,.3),(130,2.6,.6),STONE()); car(16,-6,4,(.12,.02,.02)); P=[(random.uniform(-21,21),random.uniform(-7.5,-1.2)) for _ in range(24)]; SP['bahnsteig']=[]; del SP['bahnsteig']
    people(P); light(); cam((0,-43,13.5),(0,0,7.3),30); save('city_mk' if mk else 'city_art',1500,1000); render('ort_'+name,1500,1000,SPP,exp=-.1,look=LOOK)
# ---------- Tropen ----------
TR=dict(santos=dict(h=[(-26,75,17,1),(-8,95,30,1.1),(20,85,22,1.2),(44,80,18,1.4)],wall=(.72,.62,.42)),guayaquil=dict(h=[(-34,70,20,1.8),(6,95,24,2),(36,75,20,1.7)],wall=(.35,.52,.6)),accra=dict(h=[(-40,90,8,3),(30,95,9,3)],wall=(.75,.7,.6)),batavia=dict(h=[(4,120,36,1.7),(-44,95,16,2),(46,95,15,2)],wall=(.7,.66,.55)),daressalam=dict(h=[(0,120,8,4)],wall=(.8,.77,.7)),madras=dict(h=[(-40,110,8,3)],wall=(.72,.5,.3)),havanna=dict(h=[(-36,110,9,3)],wall=(.78,.45,.33)),neworleans=dict(h=[],wall=(.6,.62,.55)),smyrna=dict(h=[(-30,75,21,1.8),(12,95,26,2),(46,85,20,1.8)],wall=(.74,.66,.52),dry=1),alexandria=dict(h=[],wall=(.74,.62,.42),dry=1))
def palmkit():
    g=[mm('pl%d'%k,c,.45,0,tuple(x*1.7 for x in c)) for k,c in enumerate([(.035,.09,.018),(.05,.11,.02),(.07,.115,.025)])]; tr=mm('ptr',(.11,.075,.045),.9,0,(.2,.15,.1),.7,6,stretch=(1,1,14))
    def frond(L):
        v=[];f=[]
        for t in range(26):
            q=t/25; x=L*q; z=L*(.38*math.sin(q*1.9)-.62*q*q)
            for s in(-1,1): l=.95*math.sin(math.pi*min(1,q*.86+.1))*L/3.4; i=len(v); v+=[(x,0,z),(x+.17,0,z-.01),(x+l*.45+.05,s*l,z-l*.42)]; f.append((i,i+1,i+2))
        return mesh('fr',v,f,random.choice(g))
    base=[frond(random.uniform(3,3.7)) for _ in range(5)]
    for b in base: b.location=(0,0,-90)
    def palm(x,y,h,b=1.5,z0=0,s=1):
        a=random.random()*6.28; pts=[Vector((x+b*(k/8)**2*math.cos(a),y+b*(k/8)**2*math.sin(a),z0+h*k/8-.2)) for k in range(9)]
        for k,(p,q) in enumerate(zip(pts,pts[1:])): d=q-p; c=cyl((p+q)/2,(.2-.01*k)*s,d.length*1.06,tr,r2=(.17-.01*k)*s,v=10); c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        for k in range(16): copy(random.choice(base),pts[-1],(random.uniform(-.25,.25),random.uniform(-.55,.5),k*2.399),random.uniform(.85,1.1)*s)
    return palm
def bushkit(dry=False):
    out=[]
    for c in([(.03,.075,.015),(.045,.095,.02),(.06,.1,.022)] if not dry else [(.09,.1,.04),(.12,.12,.05),(.07,.085,.035)]):
        v=[];f=[]
        for k in range(900):
            a,b,c2=[random.gauss(0,1) for _ in range(3)]; l=math.sqrt(a*a+b*b+c2*c2); p=Vector((a/l,b/l,abs(c2/l)*.8))*random.uniform(.75,1); u=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*.13; w=p.cross(u).normalized()*.06; i=len(v); v+=[p-u,p+w,p+u,p-w]; f.append((i,i+1,i+2,i+3))
        o=mesh('bu',v,f,mat('bu',c,.6,0,tuple(x*1.8 for x in c))); o.location=(0,0,-90); out.append(o)
    return out
def veranda(x,y,w,fl,wall,roof,rot=0,name=None,d=5):
    """Kolonialhaus mit umlaufender Veranda."""
    wh=mm('vwh',(.74,.69,.58),.7); wd=mm('vwd',(.16,.08,.035),.7,0,(.25,.13,.065),.4,4,stretch=(1,9,9)); sh=mm('vsh',(.035,.15,.12),.6); wa=mat('vwa',wall,.8,0,tuple(min(1,c*1.15) for c in wall),.12,6); P=[]; fh=3
    for f in range(fl):
        z=.9+f*fh; P+=[cube((0,d/2,z+fh/2),(w-2.4,d,fh),wa),cube((0,d/2-.9,z),(w,d+2.6,.18),wd)]; n=max(3,int(w/2.2))
        for k in range(n+1): P.append(cube((-w/2+.15+k*(w-.3)/n,-2.05,z+fh/2),(.15,.15,fh),wh))
        for r in(.5,.95): P.append(cube((0,-2.05,z+r),(w,.07,.07),wh))
        m=int(w/.42); P+=[cube((-w/2+(k+.5)*w/m,-2.05,z+.5),(.05,.05,.85),wh) for k in range(m) if f or abs(-w/2+(k+.5)*w/m)>.8]
        for k in range(n):
            cx=-w/2+1.4+(k+.5)*(w-2.8)/n; mid=f==0 and k==n//2
            P+=[cube((cx,-.05,z+(1.15 if mid else 1.35)),(.8,.1,2.3 if mid else 1.5),wd if mid else WIN() if (k+f)%2 else DARK())]+([] if mid else [cube((cx+s*.62,-.08,z+1.35),(.36,.08,1.5),sh) for s in(-1,1)])
    P+=[cube((sx*(w/2-.3),yy,.45),(.25,.25,.9),wd) for sx in(-1,-.33,.33,1) for yy in(-1.9,d)]+[cube((0,-2.5-k*.35,.72-k*.24),(1.6,.4,.16),wd) for k in range(3)]
    z=.9+fl*fh; P.append(mesh('vr',[(-w/2-.5,-2.6,z),(w/2+.5,-2.6,z),(w/2+.5,d+.8,z),(-w/2-.5,d+.8,z),(-w/4,d/2-.9,z+2.3),(w/4,d/2-.9,z+2.3)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],roof))
    if name: P+=[cube((0,-2.75,z+.25),(len(name)*.86,.12,1.1),mm('vsg',(.03,.02,.015),.5)),text(name,(0,-2.85,z+.25),.95,GOLD())]
    return group(P,(x,y,0),rot),z+2.3
def shed(x,y,w,d,h,rot=0,z0=0,sign=None,thatch=False,s=1):
    wd=mm('swd',(.17,.095,.05),.85,0,(.28,.17,.095),.5,3,stretch=(9,9,1)); ro=mm('sth',(.3,.21,.09),.98,0,(.42,.31,.15),1,9,stretch=(6,1,1)) if thatch else mm('sbl',(.26,.13,.08),.55,.3,(.38,.24,.17),.5,2,stretch=(12,1,1))
    P=[cube((0,d/2,h/2),(w,d,h),wd),cube((0,-.04,h*.42),(w*.36,.1,h*.8),mm('sdk',(.03,.02,.015),.8))]; r=.35 if thatch else .25; P.append(mesh('sr',[(-w/2-r,-r,h-.1),(w/2+r,-r,h-.1),(w/2+r,d+r,h-.1),(-w/2-r,d+r,h-.1),(-w/2-r,d/2,h+d*.42),(w/2+r,d/2,h+d*.42)],[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)],ro))
    if thatch: q=P[-1].modifiers.new('so','SOLIDIFY'); q.thickness=.16
    if sign: P+=[cube((0,-.55,h*.98),(len(sign)*.8,.1,.95),mm('ssi',(.03,.075,.06),.5)),text(sign,(0,-.63,h*.98),.82,GOLD())]
    return group(P,(x,y,z0),rot,s)
def hills(H,dry):
    c=((.17,.14,.07),(.27,.22,.12)) if dry else ((.03,.07,.02),(.07,.12,.03)); m=mm('hil',c[0],.95,0,c[1],1,.35)
    from mathutils import noise
    for x,y,h,s in H:
        v=[];f=[];N=44;W_=h*1.5*s
        for j in range(N+1):
            for i in range(N+1):
                a=i/N*2-1;b=j/N*2-1; r=min(1,math.hypot(a,b)); k=(math.cos(r*math.pi)+1)/2; v.append((x+a*W_,y+b*W_*.7,h*k**(1.15 if s<1.5 else .8 if s>2.4 else 1)*(1+.35*noise.noise((a*2.6+x,b*2.6,h)))-.5))
        for j in range(N):
            for i in range(N): q=j*(N+1)+i; f.append((q,q+1,q+N+2,q+N+1))
        mesh('hi',v,f,m,True)
def minaret(x,y,h,m): cyl((x,y,h/2),1,h,m,r2=.8,v=20); cyl((x,y,h*.72),1.5,.5,m,v=20); cyl((x,y,h+1.6),.85,3.6,mm('mbl',(.12,.17,.2),.5),r2=.03,v=20); ball((x,y,h+3.6),.2,GOLD())
def landmark(n):
    w=mm('lmw',(.52,.45,.33),.8,0,(.6,.53,.4),.15,4); y=34
    if n=='santos': cube((6,y,5),(9,9,10),w); [ (cube((6+s*3.6,y-3,8),(2.6,2.6,16),w),cyl((6+s*3.6,y-3,17.6),1.8,3.4,mm('kup',(.12,.25,.32),.5),r2=.05,v=8),window(6+s*3.6,y-4.4,13.5,.9,1.6,False,None,True)) for s in(-1,1)]; gab(6,y-4.5,10,6,9,3,mm('zi',(.36,.12,.05),.8),w)
    if n=='guayaquil':
        random.seed(3)
        for k in range(34): a=random.uniform(-16,22); d=random.uniform(26,48); h=max(0,(d-28)*.62); cube((a,d,h+1),(2.4,2.4,3+random.random()*1.5),mat('bu',random.choice([(.6,.2,.13),(.62,.5,.18),(.2,.4,.5),(.65,.6,.5),(.25,.45,.28)]),.85)); 
        cyl((6,50,18),1.3,9,w,r2=1); cyl((6,50,23.3),.8,1.4,WIN()); cyl((6,50,24.6),1.1,1.2,mm('lh',(.1,.25,.45),.5),r2=.05); hills([(4,48,14,1.6)],False)
    if n=='accra': cube((4,y+4,3.2),(24,12,6.4),w); [cube((4-11.5+k*1.6,y-2,6.9),(.9,.5,1.1),w) for k in range(15)]; [cyl((4+s*12,y-2,4),2.4,8,w,v=28) for s in(-1,1)]; cube((6,y+4,8.5),(8,7,5),w); rows(6,7,y+.4,9,2,1,4,.8,1.4,.5); cyl((4,y+4,14),.08,7,IRON())
    if n=='batavia':
        r=mm('jog',(.3,.09,.04),.85,0,(.42,.15,.07),.6,5)
        for a,s in((5,1),(17,.75),(-9,.7)): group([cube((0,0,2),(9,7,4),w),cyl((0,0,5.6),7.8,3.4,r,(0,0,R(45)),r2=3.4,v=4),cyl((0,0,9.6),3.5,5,r,(0,0,R(45)),r2=.9,v=4)],(a,y,0),0,s)
    if n=='daressalam': cube((4,y+5,4),(8,14,8),w); gab(4,y-2,8,8.8,15,5,mm('zi',(.36,.12,.05),.8),w); cube((4,y-3,8),(3.4,3.4,16),w); cyl((4,y-3,20),2.6,8,mm('zi',(.36,.12,.05),.8),(0,0,R(45)),r2=.03,v=4); minaret(17,y+4,13,w)
    if n=='madras':
        cs=[(.62,.36,.16),(.2,.42,.4),(.66,.5,.22),(.5,.2,.16)]
        for k in range(8):
            t=k/8; q=11*(1-t*.68); z=2+k*2.1; cube((5,y+4,z),(q,q*.62,2),mat('go',cs[k%4],.8,0,tuple(min(1,c*1.3) for c in cs[k%4]),.6,4)); n_=int(q/1.1); [cube((5-q/2+(i+.5)*q/n_,y+4-q*.31-.2,z),(.55,.4,1.5),mat('gf',cs[(i+k+1)%4],.8)) for i in range(n_)]
        cyl((5,y+4,19.4),1.5,4,GOLD(),(0,R(90),0)); [ball((5+a,y+4,21.3),.35,GOLD(),(1,1,1.8)) for a in(-1.2,0,1.2)]
    if n=='havanna':
        cube((5,y+6,4.5),(26,8,9),w); [cyl((5-5+k*2,y+1.2,4.6),.42,8.4,w,v=14) for k in range(6)]; cube((5,y+1.6,9.3),(12.5,2,1),w); cyl((5,y+6,12),4.6,6,w); [cyl((5+4.8*math.cos(a*.393),y+6+4.8*math.sin(a*.393),12),.28,5.4,w,v=8) for a in range(16)]; dome(5,y+6,15,4.4,mm('hku',(.5,.38,.2),.45,.4),1.15); cyl((5,y+6,21),.7,2.6,w); cyl((5,y+6,23.2),.7,2,GOLD(),r2=.03); rows(-3,8,y+2,3,3,2,5,.8,1.6,.5); rows(13,8,y+2,3,3,2,5,.8,1.6,.5)
    if n=='neworleans':
        cube((5,y+4,5),(10,9,10),w); sl=mm('sla',(.1,.12,.14),.6)
        for a,h in((-3.6,10),(0,15),(3.6,10)): cube((5+a,y-.8,h/2),(2.8,2.8,h),w); cyl((5+a,y-.8,h+3.8),2.0,7.6,sl,(0,0,R(22.5)),r2=.03,v=8); window(5+a,y-2.3,h-3,.9,1.7,False,None,True)
        random.seed(2); [block(x,y+4,7,6,7.5,k%5) for k,x in enumerate((-18,-11,-4,15,22,29))]
    if n=='smyrna':
        cube((4,y,3),(6,6,6),w); cube((4,y,10),(3.6,3.6,9),w); cyl((4,y-1.95,11.5),1.15,.12,mm('zif',(.95,.88,.7),.5),(R(90),0,0)); [cyl((4+a*2.3,y+b*2.3,7.4),.75,2.8,w,v=12) for a in(-1,1) for b in(-1,1)]; [ball((4+a*2.3,y+b*2.3,8.8),.85,GOLD()) for a in(-1,1) for b in(-1,1)]; cyl((4,y,15.8),1.7,2.8,w,v=8); dome(4,y,17,1.7,mm('sku',(.16,.22,.24),.5)); minaret(15,y+6,15,w); dome(20,y+10,7,5,mm('sku',(.16,.22,.24),.5),.8); cube((20,y+10,3.5),(11,10,7),w)
    if n=='alexandria':
        cube((6,y+6,4),(18,12,8),w); dome(6,y+6,9,5,w,1.15); cyl((6,y+6,8.8),5.1,2,w); [minaret(6+s*9,y+1,17,w) for s in(-1,1)]; [window(6-7+k*2.8,y-.05,4,1.1,3,False,None,True) for k in range(6)]; [block(x,y+8,6,6,6,2) for x in(-20,-13,24,31)]
def ort(name):
    begin(); T=TR[name]; dry=bool(T.get('dry')); sand=mm('san',(.36,.24,.13),.95,0,(.5,.36,.21),.5,2.2); gr=mm('gras',(.1,.09,.035) if dry else (.04,.08,.018),.95,0,(.2,.16,.07) if dry else (.08,.13,.03),1,1.2)
    cube((0,60,-.4),(220,134,.8),gr); cube((0,-3,-.36),(220,8.6,.8),sand); cube((0,-7.4,-1),(220,.6,2),WOOD()); plane((0,-40,-1.3),(220,66),WA((.015,.085,.09)))
    roof=mm('vro',(.3,.095,.045),.75,0,(.42,.16,.08),.8,3,stretch=(8,1,1)); _,z=veranda(-13.5,0,13,2,T['wall'],roof,0,'HOTEL'); spot('hotel',-20.3,-6.7,0,z,-2)
    shed(2,0,9.5,6,4.4,0,0,'SPEICHER'); spot('handel',-3,7,0,7.4,-.4); wd=WOOD(); sk=mm('sack',(.36,.26,.14),.95,0,(.46,.35,.2),.6,18)
    for q in((-2.4,-1.4,.5),(-1.3,-1.6,.5),(-1.9,-1.5,1.4),(5.6,-1.4,.5),(6.7,-1.8,.5)): cube(q,(.95,.95,.95),wd,(0,0,R(random.uniform(-15,15))),.03)
    for q in((3.6,-1.6,.35),(4.4,-1.3,.35),(4,-1.5,.95)): ball(q,.6,sk,(1,.75,.6))
    # Pflanzung am rechten Rand: Tor, Reihen, Weg
    soil=mm('soi',(.13,.066,.03),.95,0,(.21,.115,.055),.7,5); cube((17,9,.05),(16,17,.14),soil); g=mm('row',(.03,.09,.018),.55,0,(.06,.16,.03),0,6); bu=leaves(420,lambda:Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*.55+Vector((0,0,.55)),.3,g); bu.location=(0,0,-90)
    for j in range(12):
        for i in range(15): copy(bu,(9.8+i*1.03+random.uniform(-.08,.08),1.9+j*1.35,.1),(0,0,random.random()*6),random.uniform(.85,1.15)*(1+j*.02))
    for s in(-1,1): cube((17+s*4.6,-.2,2.3),(.35,.35,4.6),wd)
    cube((17,-.2,4.3),(10.2,.25,1.25),wd,bevel=.04); text('PFLANZUNG',(17,-.4,4.3),.98,GOLD()); [cube((x,-.2,h),(3.4,.08,.12),wd) for x in(10.6,23.4) for h in(.7,1.3)]; [cube((x,-.2,.8),(.16,.16,1.6),wd) for x in(9,10.7,23.4,25)]
    shed(12,16.5,3.4,2.8,2.2,8,0,None,True); shed(17,17.5,3.4,2.8,2.2,-5,0,None,True); shed(22,16.4,3.4,2.8,2.2,-10,0,None,True); spot('pflanzung',9,25.2,0,8.2,-.2)
    hills(T['h'],dry); landmark(name); palm=palmkit(); random.seed(hash(name)%99 if False else len(name))
    for q in([(-22.5,2,9),(-5,3.5,10.5),(8.1,2,8.5),(25.5,-3.5,9),(-25,9,11),(-3.5,14,11),(8,15,10),(27,12,11)]): palm(*q)
    if dry: cy=mm('zyp',(.02,.05,.018),.9,0,(.04,.08,.025),1,3); [cyl((x,y,4),1,8,cy,r2=.1,v=14) for x,y in((-6,24),(-3.8,25),(15,26),(25,28),(-24,26))]
    b=bushkit(dry)
    for k in range(150):
        x=random.uniform(-45,45); y=random.uniform(9,30)
        if 8<x<26 and y<21: continue
        copy(random.choice(b),(x,y,0),(0,0,random.random()*6),random.uniform(.8,2.2))
    # Steg mit Dampfer
    [cube((15+0*k,-8-k*1.0,-.15),(3,.92,.14),wd) for k in range(9)]; [cyl((15+s*1.4,-8.5-k*2.6,-.8),.13,2.2,wd,v=10) for s in(-1,1) for k in range(4)]
    s=grab(scenes.ship,lambda o:o.name.startswith('Plane') or (o.data and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('smoke'))); group(s,(-3,-14.5,-1.6),-3,.25); SP['karte']=[(-16.2,-16,-1.3),(10.5,-16,-1.3),(9.5,-14.4,4.6),(-15,-14.4,4.6)]
    people([(random.uniform(-20,8),random.uniform(-6,-3.2)) for _ in range(11)]+[(15,-10),(16,-5),(18,-3)]); light(True); cam((0,-43,13.5),(0,0,7.3),30); save('ort_farm',1500,1000); render('ort_'+name,1500,1000,SPP,exp=-.35,look=LOOK)
# ---------- Räumliche Pflanzung ----------
SL=R(38); PT=R(22); K0=1120
def feldcam():
    F=Vector((0,math.cos(PT),-math.sin(PT))); U=Vector((0,math.sin(PT),math.cos(PT))); C=Vector((6,0,0))-F*12+U*3.2; d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); o.location=C; o.rotation_euler=F.to_track_quat('-Z','Y').to_euler(); d.lens=36*K0/1200; d.shift_y=160/1200; d.clip_end=5000; coll().objects.link(o); bpy.context.scene.camera=o
def gut(name='gut'):
    begin(); dry=name=='gut_trocken'; from mathutils import noise
    top=9*math.sin(SL); yc=9*math.cos(SL)
    def H(x,y):
        s=y*math.tan(SL) if y<yc else top-max(0,y-yc-7)**1.15*.09
        out=max(0,abs(x-6)-6.4); bump=.18*noise.noise((x*.7,y*.7,0))*min(1,out/1.2+max(0,y-yc)*.12); return s+bump+(.05*out if y<yc else 0)-(max(0,-y-.4)*.0)
    v=[];f=[];nx,ny=110,80
    for j in range(ny+1):
        for i in range(nx+1): x=-22+56*i/nx; y=-6+36*j/ny; v.append((x,y,H(x,y)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
    gc=((.17,.115,.05),(.27,.19,.09)) if dry else ((.045,.08,.018),(.1,.135,.035)); mesh('te',v,f,mat('te',gc[0],.95,0,gc[1],.9,1.6),True)
    tf=mesh('tu',*scenes.tuft(22,.24),mat('tuf',(.24,.2,.08) if dry else (.07,.14,.03),.8,0,(.34,.29,.12) if dry else (.13,.21,.05),0,.7)); tf.location=(0,0,-90)
    for k in range(1500 if dry else 5200):
        x=random.uniform(-6,18); y=random.uniform(-3,14)
        if -.1<x<12.1 and y<6.35: continue
        copy(tf,(x,y,H(x,y)),(0,0,random.random()*6),random.uniform(.6,1.5))
    wd=WOOD(); wall=(.72,.6,.42) if dry else (.76,.72,.62); roof=mm('vro',(.3,.095,.045),.75,0,(.42,.16,.08),.8,3,stretch=(8,1,1))
    e,_=veranda(0,0,13,1,wall,roof,0); e.location=(4.1,10.7,H(4.1,10)); e.scale=(.31,)*3; e.rotation_euler=(0,0,R(4))
    shed(9.6,9.2,5.6,4,3.1,-7,H(9.6,9),'SPEICHER',False,.4)
    for x,y,r in((-1.2,8.6,14),(-2.9,7.6,22),(-1.0,10.6,6),(-3.6,9.9,18),(13.1,8.7,-16),(14.6,7.4,-24),(13.6,10.9,-9)): shed(x,y,3.4,2.8,2.0,r,H(x,y)-.05,None,True,.42)
    # Brunnen, Trockengestelle, Kisten, Zaun
    st=STONE(); cyl((6.7,8.6,H(6.7,8.6)+.18),.3,.4,st,v=24); [cube((6.7+s*.3,8.6,H(6.7,8.6)+.55),(.05,.05,.9),wd) for s in(-1,1)]; gab(6.7,8.3,H(6.7,8.6)+.95,.9,.6,.25,roof)
    mt=mm('mat',(.42,.3,.16),.95); be=mm('ern',(.2,.06,.03),.7,0,(.32,.1,.05),.8,30)
    for k in range(4): x=11.6+k*.0; q=(7.5+k*.02,0); z=H(2.1-k*.95,8.35); cube((2.1-k*.95,8.35,z+.12),(.8,.5,.04),mt,(R(6),0,0)); cube((2.1-k*.95,8.35,z+.15),(.7,.4,.03),be,(R(6),0,0))
    for q in((10.9,8.5),(11.2,8.75),(10.6,8.35)): cube((q[0],q[1],H(*q)+.16),(.32,.32,.32),wd,(0,0,random.random()),.01)
    for x in(-.35,12.35):
        for k in range(11): y=-.4+k*.72; cube((x,y,H(x,y)+.22),(.07,.07,.55),wd)
        for h in(.2,.38): a=Vector((x,-.4,H(x,-.4)+h)); b=Vector((x,6.8,H(x,6.8)+h)); d=b-a; c=cyl((a+b)/2,.028,d.length,wd,v=8); c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    pt=mm('weg',(.34,.22,.12),.95,0,(.44,.3,.17),.5,3); 
    v=[];f=[]
    for k in range(31): x=-3.5+k*.62; y=7.62+.12*math.sin(x*.9); v+=[(x,y-.24,H(x,y-.24)+.03),(x,y+.24,H(x,y+.24)+.03)]
    for k in range(30): f.append((2*k,2*k+2,2*k+3,2*k+1))
    mesh('we',v,f,pt,True)
    palm=palmkit()
    for x,y,h in((-4.4,4.2,3.6),(-2.2,2.0,3.0),(14.4,3.6,3.5),(13.4,.6,2.8),(1.2,12.8,4.0),(7.9,12.2,4.3),(-5.5,11.5,4),(12.1,12.4,4.4),(16.5,10.5,4),(-7.5,8,4.2),(18.5,7,3.9)): palm(x,y,h,.6,H(x,y),.36)
    b=bushkit(dry)
    for k in range(230 if not dry else 90):
        x=random.uniform(-14,26); y=random.uniform(-2,24)
        if -1.3<x<13.3 and y<12.2: continue
        if 8<y<12 and -5<x<17: continue
        copy(random.choice(b),(x,y,H(x,y)-.04),(0,0,random.random()*6),random.uniform(.25,.75))
    c=((.17,.14,.07),(.28,.23,.13)) if dry else ((.03,.07,.025),(.07,.12,.04)); hm=mat('hi',c[0],.95,0,c[1],1,.12)
    for x,y,h,s in((-30,62,17,1.5),(-4,85,22,1.6),(26,70,16,1.7),(52,80,21,1.4),(-62,78,18,1.5)): o=ball((x,y,-4),1,hm,(h*1.7*s,h*1.2,h),64); t=bpy.data.textures.new('n','CLOUDS'); t.noise_scale=.35; q=o.modifiers.new('d','DISPLACE'); q.texture=t; q.strength=.28; q.mid_level=.5
    plane((0,150,-6),(700,260),mat('ta',(.06,.09,.05),.95,0,(.12,.14,.07),0,.05))
    for k in range(9): pt_=(random.uniform(-4,1.8),random.uniform(7.4,8)) if k<5 else (random.uniform(8,12),random.uniform(7.4,8.1)); n0=len(bpy.data.objects); old=set(bpy.data.objects); people([(0,0)]); group([o for o in bpy.data.objects if o not in old],(pt_[0],pt_[1],H(*pt_)),0,.27)
    light(True); feldcam(); bpy.context.view_layer.update(); s=bpy.context.scene; s.render.resolution_x=1800; s.render.resolution_y=1500
    for u,q in((0,0),(12,0),(0,8),(12,8),(6,4)): p=world_to_camera_view(s,s.camera,Vector((u,q*math.cos(SL),q*math.sin(SL)))); print('PUNKT',u,q,round(p.x*1200,1),round((1-p.y)*1000,1))
    SP['speicher']=[(8.4,9,H(9.6,9)),(10.8,9,H(9.6,9)),(10.8,9,H(9.6,9)+1.9),(8.4,9,H(9.6,9)+1.9)]; save(name,1200,1000); render(name,1800,1500,SPP,exp=-.4,look=LOOK)
def pflanzen():
    """Je Pflanze ein Bogen mit vier Exemplaren (0,6 x 0,8 Parzellen je Bild) aus der Blickrichtung der Pflanzung."""
    g=lambda c,k=1.9,r=.6:mat('g',c,r,0,tuple(x*k for x in c),0,9)
    for n in('kaffee','tee','kakao','tabak','baumwolle','young'):
        reset(); random.seed(6)
        def blob(r,z,h):
            def q(): d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*random.uniform(.55,1); return Vector((d.x*r,d.y*r,z+d.z*h))
            return q
        for i in range(4):
            o=[]
            if n=='kaffee': o.append(leaves(420,blob(.15,.2,.17),.08,g((.018,.07,.014),2.2),.5)); b=blob(.16,.2,.17); m=mat('be',(.5,.018,.012),.35); o+=[ball(b(),.014,m,seg=8) for _ in range(30)]
            if n=='tee': o.append(leaves(620,blob(.17,.12,.11),.055,g((.07,.18,.025),1.9),up=1.2)); o.append(ball((0,0,.08),.14,g((.012,.035,.008)),(1,1,.8)))
            if n=='kakao':
                o.append(cyl((0,0,.17),.022,.36,mat('tr',(.12,.07,.04),.9),v=10)); o.append(leaves(260,blob(.17,.42,.12),.14,g((.035,.105,.018),1.9),.42,-.2)); m=mat('po',(.62,.2,.02),.4,0,(.5,.07,.02),0,20); o+=[ball((math.cos(a)*.05,math.sin(a)*.05-.02,.12+.05*(k%4)),.03,m,(1,1,1.8),12) for k,a in enumerate([4,4.7,5.4,3.4,4.3])]
            if n=='tabak':
                vv=[];ff=[]
                for k in range(16):
                    a=k*2.4+i; z=.05+k*.018; l=.22-k*.008; w_=.058-k*.0015; c,s_=math.cos(a),math.sin(a); K=len(vv)
                    for t in range(6): q=t/5; r=l*q; zz=z+.11*math.sin(q*2.3)-.03*q; ww=w_*math.sin(math.pi*min(1,q*.93+.07)); vv+=[(c*r-s_*ww,s_*r+c*ww,zz+.012),(c*r,s_*r,zz),(c*r+s_*ww,s_*r-c*ww,zz+.012)]
                    for t in range(5): j=K+t*3; ff+=[(j,j+3,j+4,j+1),(j+1,j+4,j+5,j+2)]
                o.append(mesh('t',vv,ff,g((.09,.2,.03),1.7,.5),True)); m=mat('bl',(.78,.36,.4),.5); o+=[ball((random.gauss(0,.026),random.gauss(0,.026),.4+random.random()*.05),.016,m,seg=8) for _ in range(12)]
            if n=='baumwolle':
                o.append(leaves(170,blob(.14,.17,.14),.075,g((.055,.1,.025),1.8))); m=mat('co',(.88,.86,.8),.95,0,(.75,.73,.67),.6,60); b=blob(.15,.22,.12)
                for _ in range(20): p=b(); o+=[ball(p+Vector((random.gauss(0,.011),random.gauss(0,.011),0)),.022,m,seg=8) for _ in range(3)]
            if n=='young': o.append(leaves(20,blob(.045,.05,.035),.09,g((.1,.23,.04)),.4,.6))
            for q in o: q.location=Vector(q.location)+Vector(((i-1.5)*.6,0,0))
        s=plane((0,0,0),(4,3),mat('sc',(.3,.2,.1),.9),(SL,0,0)); s.is_shadow_catcher=True
        sun((52,0,-38),4.6,(1,.86,.68),2); world((.55,.65,.8),.6); up=Vector((0,math.sin(PT),math.cos(PT))); F=Vector((0,math.cos(PT),-math.sin(PT))); c=up*.28; cam(c-F*8,c,ortho=2.4); render('p_'+n,960,320,64,True,exp=.1)
def arbeiter():
    reset(); M.clear(); hat=mat('hut',(.55,.4,.18),.9); sk=mat('haut',(.32,.17,.1),.6); wd=WOOD(); bk=mat('korb',(.35,.2,.08),.9)
    for i,c in enumerate([(.62,.58,.5),(.12,.2,.32),(.45,.12,.08)]):
        x=(i-1)*1.6; m=mat('hemd',c,.9); h=mat('hose',(.13,.1,.08),.9); P=[cyl((x+s*.1,0,.38),.09,.76,h,v=12) for s in(-1,1)]; P+=[ball((x,0,1.0),.25,m,(1,.7,1.35)),ball((x,-.03,1.48),.14,sk),cyl((x,-.03,1.58),.34,.05,hat,v=24),cyl((x,-.03,1.66),.17,.16,hat,r2=.12,v=20)]
        a=cyl((x+.3,-.12,1.05),.06,.55,m,(R(35),R(-25),0),v=10); b=cyl((x-.3,-.12,1.05),.06,.55,m,(R(35),R(25),0),v=10)
        if i==1: cyl((x,-.38,.98),.3,.34,bk,r2=.36,v=24); [ball((x+random.gauss(0,.12),-.38+random.gauss(0,.1),1.17),.07,mat('fr',(.5,.05,.02),.4),seg=10) for _ in range(12)]
        else: cyl((x+.42,-.3,.75),.025,1.6,wd,(R(14),R(8),0),v=8); cube((x+.5,-.5,.04),(.22,.2,.05),mat('ei',(.1,.1,.1),.4,.8))
    s=plane((0,0,0),(9,6),mat('sc',(.3,.2,.1),.9),(SL,0,0)); s.is_shadow_catcher=True
    sun((52,0,-38),4.6,(1,.86,.68),2); world((.55,.65,.8),.6); up=Vector((0,math.sin(PT),math.cos(PT))); F=Vector((0,math.cos(PT),-math.sin(PT))); c=up*.85; cam(c-F*12,c,ortho=4.8); render('p_arbeiter',720,300,64,True,exp=.1)
def boden():
    reset(); random.seed(3); soil=mat('so',(.12,.06,.028),.95,0,(.21,.115,.055),.8,7); N=150; v=[];f=[]
    for j in range(N+1):
        for i in range(N+1): x=i/N*3;y=j/N*3; v.append((x-1.5,y-1.5,.035*math.cos(y*2*math.pi*3+math.pi)+random.uniform(-.006,.006)))
    for j in range(N):
        for i in range(N): a=j*(N+1)+i; f.append((a,a+1,a+N+2,a+N+1))
    mesh('s',v,f,soil,True); sun((50,0,-38),4.4,(1,.86,.68),3); world((.55,.65,.8),.5); cam((0,0,9),(0,0,0),ortho=3); render('erde',600,600,40,exp=.1)
if __name__=='__main__':
    for a in sys.argv[1:]:
        if a in('hamburg','london','newyork','paris','wien','florenz'): city(a)
        elif a in TR: ort(a)
        elif a.startswith('gut'): gut(a)
        else: globals()[a]()
