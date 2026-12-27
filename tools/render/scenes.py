from kit import *
def desk():
    reset(); w=WOOD(); br=BRASS(); paper=mat('pa',(.72,.6,.42),.85,0,(.62,.5,.33),.15,5)
    plane((0,0,0),(9,6),w); plane((0,2.9,2),(12,6),mat('wall',(.02,.045,.04),.8,0,(.035,.07,.06),.2,3),(R(90),0,0))
    e=ball((-1.75,1.2,1.12),.72,img('earth',EARTH,.3)); e.rotation_euler=(R(18),0,R(-65)); tor((-1.75,1.2,1.12),.82,.028,br,(R(90),0,R(20))); cyl((-1.75,1.2,.17),.06,.34,br); cyl((-1.75,1.2,.04),.42,.08,w,bevel=.03)
    gold=mat('gold',(.62,.36,.09),.33,1,(.8,.52,.16),.5,14)
    frame((.75,1.75,.98),2.0,1.5,gold,img('t',ART+'temeraire.jpg',.35),(R(-9),0,R(-5)),.2)
    # aufgeschlagenes Kontorbuch
    for s in(-1,1):
        v=[];f=[]
        for i in range(21):
            x=i/20; z=.07+.09*math.sin(math.pi*min(1,x*1.1))*(1-x*.6)
            v+=[(s*x*1.0,-.7,z),(s*x*1.0,.7,z)]
        for i in range(20): f.append((2*i,2*i+2,2*i+3,2*i+1))
        o=mesh('pg',v,f,paper,True); o.location=(-.15,-.35,.01); o.rotation_euler=(0,0,R(8))
        for k in range(15):
            q=cube((s*.52,.56-k*.08,.0),(.72 if k%4 else .5,.008,.002),mat('ink',(.03,.03,.07),.6)); q.parent=o; q.location.z=.128-abs(0)*.0
            q.location.z=.07+.09*math.sin(math.pi*.57)*(1-.52*.6)+.012; q.rotation_euler=(0,s*R(2.5),0)
    c=cube((-.15,-.35,.02),(2.15,1.5,.05),mat('lea',(.12,.02,.015),.5,0,(.2,.04,.03),.3,25),(0,0,R(8)),.03)
    # Lampe
    cyl((2.35,.75,.04),.32,.08,br,bevel=.03); cyl((2.35,.75,.7),.035,1.3,br); cyl((2.35,.62,1.42),.52,.34,mat('shade',(.01,.12,.05),.15,0,trans=.25),r2=.18); ball((2.35,.62,1.28),.1,mat('bulb',(1,.72,.36),.5,emit=30)); point((2.35,.6,1.16),75,(1,.7,.38),.09)
    for i in range(3):
        for k in range(4+i*3): cyl((1.3+i*.27+random.uniform(-.01,.01),-.55-.1*i+random.uniform(-.01,.01),.02+k*.032),.12,.028,gold if i!=1 else mat('ag',(.6,.6,.58),.3,1),bevel=.006)
    bean=ball((0,0,-5),.062,mat('bean',(.05,.018,.008),.35,0,(.09,.035,.015),.2,20),(1,.7,.55),20)
    for i in range(130):
        a=random.random()*6.3;r=abs(random.gauss(0,.24)); copy(bean,(1.75+r*math.cos(a)*1.3,-1.0+r*math.sin(a),.035+max(0,.12-r*.35)*random.random()),(random.random()*.8,random.random()*.8,random.random()*6))
    cyl((-1.5,-.55,.02),.03,.9,mat('pen',(.02,.02,.02),.2),(R(90),0,R(35))); cyl((-1.75,-.1,.13),.16,.26,mat('glass',(.05,.08,.16),.05,trans=.6),bevel=.03)
    area((-4,-1,4),(0,0,.5),2.5,170,(.55,.7,1)); area((1,-4,4),(0,.5,.6),3,70,(1,.85,.65)); world((.02,.025,.03),1)
    cam((.25,-5.1,2.75),(.25,.6,.72),42,6.0,3.2); render('desk',1400,1000,80,exp=.35)
def ship(place='sea'):
    reset(); hull=mat('h',(.012,.013,.016),.35,0,(.03,.028,.026),.05,3); red=mat('r',(.3,.03,.02),.5,0,(.2,.03,.02)); wh=mat('w',(.78,.75,.68),.45,0,(.66,.62,.54),.03,5); buff=mat('b',(.62,.3,.06),.45); blk=mat('k',(.01,.01,.01),.5); wd=mat('wd',(.28,.16,.08),.6); win=mat('win',(1,.72,.35),.3,emit=5)
    N=40; prof=lambda t:(1-abs(2*t-1)**5)*(1 if t<.5 else 1-.35*(t-.5)**2)
    def sheer(t): return 5.4+3.6*(2*t-1)**4+(1.0 if t>.88 else 0)
    v=[];f=[]; rows=[-2,.2,1.2,3,1]
    for i in range(N+1):
        t=i/N; x=-50+100*t+ (3 if t==1 else 0); b=6.6*max(.02,prof(t)) ; top=sheer(t)
        for z,k in[(-2,.72),(1,.95),(1.7,.97),(top,1.03)]:
            v+=[(x+(z*.25 if t>.9 else 0),-b*k,z),(x+(z*.25 if t>.9 else 0),b*k,z)]
    for i in range(N):
        a=i*8;c=a+8
        for k in range(3): f+=[(a+2*k,c+2*k,c+2*k+2,a+2*k+2),(a+2*k+1,a+2*k+3,c+2*k+3,c+2*k+1)]
        f.append((a+6,c+6,c+7,a+7))
    f.append((0,2,4,6,7,5,3,1)); o=mesh('hull',v,f,hull,False); o.data.materials.append(red); o.data.materials.append(wd); o.data.materials.append(wh)
    for i,p in enumerate(o.data.polygons):
        z=p.center.z; p.material_index=2 if (p.normal.z>.9 or p.normal.z<-.9) else 1 if z<1 else 0
    for i,(l,wid,z,x) in enumerate([(62,11,7,-2),(54,10,9.6,-2),(44,8.8,12.2,-1)]):
        cube((x,0,z),(l,wid,2.3),wh,bevel=.15); cube((x,0,z+1.25),(l+3,wid+1.4,.18),wd)
        for s in(-1,1):
            for k in range(int(l/1.9)):
                xx=x-l/2+1.4+k*1.9; cube((xx,s*(wid/2+.02),z+.1),(.75,.08,.95),win if random.random()<.55 else mat('dk',(.02,.03,.05),.1))
                if k%2==0: cyl((xx,s*(wid/2+.62),z-.05),.05,2.4,wh,v=8)
            for q in(.35,.75,1.1): cyl((x,s*(wid/2+.66),z+1.3+q),.035,l+3,wh,(0,R(90),0),v=6)
    cube((17.6,0,14.6),(5,9.5,2.4),wh,bevel=.1); cube((20.2,0,14.9),(.1,8.6,1),win)
    for x in(-16,-2,12):
        cyl((x,0,19),1.75,11.5,buff,(0,R(-6),0)); cyl((x-.63,0,25),1.79,2.2,blk,(0,R(-6),0)); tor((x-.2,0,21.5),1.77,.06,blk,(0,R(-6),0))
        for s in(-1,1): cyl((x+4,s*2.4,15),.35,2.6,wh); ball((x+4.2,s*2.4,16.4),.6,wh)
    for x in(-37,37): cyl((x,0,20),.32,30,wd,(0,R(-4),0),r2=.14)
    for k in range(9):
        for s in(-1,1): ball((-24+k*5.2,s*5.6,14.4),1,wh,(2.1,.62,.6),20); 
    for a,b in[((37,34),(0,27)),((-37,34),(-4,27)),((37,34),(51,10)),((-37,34),(-49,9))]:
        p=Vector((a[0]-1,0,a[1])); q=Vector((b[0],0,b[1])); d=q-p; c=cyl((p+q)/2,.05,d.length,blk,v=6); c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for s in(-1,1):
        for k in range(38): cyl((-43+k*2.3,s*6.75*max(.05,prof((k*2.3+7)/100)),3.7),.27,.16,win if k%3 else blk,(R(90),0,0),v=16)
    # Rauch als weiche Volumen
    sm=bpy.data.materials.new('smoke'); sm.use_nodes=True; n=sm.node_tree.nodes; n.clear(); out=n.new('ShaderNodeOutputMaterial'); pv=n.new('ShaderNodeVolumePrincipled'); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.6; nz.inputs['Detail'].default_value=5; tc=n.new('ShaderNodeTexCoord'); gr=n.new('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; sb=n.new('ShaderNodeMath'); sb.operation='SUBTRACT'; sb.inputs[1].default_value=.42; m2=n.new('ShaderNodeMath'); m2.operation='MULTIPLY'; m2.inputs[1].default_value=3.2; m2.use_clamp=False
    L=sm.node_tree.links; L.new(tc.outputs['Object'],nz.inputs['Vector']); L.new(tc.outputs['Object'],gr.inputs[0]); L.new(nz.outputs[0],sb.inputs[0]); mx=n.new('ShaderNodeMath'); mx.operation='MAXIMUM'; mx.inputs[1].default_value=0; L.new(sb.outputs[0],mx.inputs[0]); L.new(mx.outputs[0],mu.inputs[0]); L.new(gr.outputs[1],mu.inputs[1]); L.new(mu.outputs[0],m2.inputs[0]); L.new(m2.outputs[0],pv.inputs['Density']); pv.inputs['Color'].default_value=(.12,.11,.1,1); L.new(pv.outputs[0],out.inputs['Volume'])
    for x in(-16,-2,12):
        for k in range(5): ball((x-3-k*k*1.9-k*4,k*1.0,28+k*2.7),1,sm,(3+k*2.6,2.4+k*1.7,2+k*1.3),16)
    bpy.ops.mesh.primitive_plane_add(size=1); sea=bpy.context.object; oc=sea.modifiers.new('o','OCEAN'); oc.geometry_mode='GENERATE'; oc.resolution=14; oc.spatial_size=120; oc.wave_scale=1.5; oc.choppiness=1.1; oc.wind_velocity=11; oc.repeat_x=9; oc.repeat_y=9; oc.random_seed=3; oc.wave_scale_min=.3; sea.location=(-480,-420,0)
    fin(sea,mat('sea',(.006,.028,.036),.09)); bpy.ops.object.select_all(action='DESELECT'); sea.select_set(True); bpy.context.view_layer.objects.active=sea; bpy.ops.object.shade_smooth()
    world(st=.26,sky=(3,70,(.95,.55,.32))); sun((82,0,152),4.2,(1,.55,.26),2)
    cam((72,-98,8),(5,0,15.5),36); render('ship',1200,675,48,exp=.15)
def train():
    reset(); blk=mat('k',(.012,.014,.014),.28,.3,(.03,.03,.03),.05,8); red=mat('r',(.32,.025,.015),.4); br=BRASS(); wine=mat('wi',(.13,.018,.02),.25,0,(.17,.03,.03),0,4); st=mat('st',(.35,.34,.33),.3,1); win=mat('win',(1,.74,.4),.3,emit=3.5); roof=mat('ro',(.12,.12,.12),.7)
    def wheel(x,z,r,m,y): 
        tor((x,y,z),r-.05,.07,m,(R(90),0,0)); cyl((x,y,z),r*.22,.22,m,(R(90),0,0)); 
        for k in range(10): cyl((x+math.cos(k*.628)*r*.5,y,z+math.sin(k*.628)*r*.5),.03,r*.85,m,(0,R(90)-k*.628,0),v=8)
    cyl((0,0,2.55),.95,7.4,blk,(0,R(90),0)); cyl((3.95,0,2.55),1.0,.7,blk,(0,R(90),0),bevel=.05); cyl((4.33,0,2.55),.85,.1,blk,(0,R(90),0),r2=.7); tor((4.36,0,2.55),.72,.03,br,(0,R(90),0))
    for x in(-2.4,-.8,.8,2.4): tor((x,0,2.55),.96,.025,br,(0,R(90),0))
    cyl((3.6,0,3.95),.3,1.1,blk,r2=.4); tor((3.6,0,4.5),.4,.05,br); ball((1.2,0,3.45),.42,br,(1,1,1.1)); ball((-.9,0,3.42),.36,blk,(1.2,1,1)); cube((-4.3,0,3.2),(2.1,2.5,2.3),blk,bevel=.05); cube((-4.4,0,4.42),(2.7,2.9,.14),blk,bevel=.05)
    for s in(-1,1): cube((-4.1,s*1.26,3.6),(.8,.03,.75),win); cube((.3,s*1.1,1.72),(8.4,.4,.08),red); cyl((3.6,s*1.12,1.05),.3,1.2,blk,(0,R(90),0),bevel=.04); cyl((4.95,s*.75,1.3),.24,.12,blk,(0,R(90),0)); cyl((4.7,s*.75,1.3),.08,.5,st,(0,R(90),0)); cyl((4.75,s*.65,1.95),.15,.2,br,(0,R(90),0)); cyl((4.86,s*.65,1.95),.12,.02,win,(0,R(90),0))
    cube((4.6,0,1.35),(.18,2.5,.5),red)
    for s in(-1,1):
        for x in(-1.9,-.05,1.8): wheel(x,.95,.92,red,s*.85)
        for x in(3.3,4.2): wheel(x,.5,.46,red,s*.8)
        wheel(-4.4,.6,.55,red,s*.85); cube((-.05,s*1.08,.75),(3.9,.06,.13),st); cube((2.4,s*1.12,.95),(2.6,.05,.09),st,(0,R(4),0))
    cube((-8,0,2.1),(4.4,2.5,1.8),blk,bevel=.05); cube((-8,0,3.05),(4,2.1,.4),mat('coal',(.01,.01,.01),.6,0,None,1,9))
    for s in(-1,1):
        for x in(-9.4,-8,-6.6): wheel(x,.52,.5,red,s*.85)
    for c in range(5):
        X=-17.6-c*14.4; cube((X,0,2.55),(13.6,2.75,2.5),wine,bevel=.06); cyl((X,0,3.35),1.5,13.9,roof,(0,R(90),0)).scale=(.62,1,1)
        for s in(-1,1):
            for k in range(9): cube((X-5.7+k*1.42,s*1.385,2.95),(.95,.03,.95),win); 
            cube((X,s*1.386,2.3),(13.5,.02,.05),br); cube((X,s*1.386,3.55),(13.5,.02,.04),br)
            for q in(-4.6,-3,3,4.6): wheel(X+q,.5,.48,blk,s*.85)
    sl=mat('sl',(.06,.035,.02),.85,0,(.1,.06,.035),.4,4); 
    s0=cube((0,0,-5),(.26,2.7,.16),sl); 
    for k in range(180): copy(s0,(14-k*.72,0,-.02))
    for s in(-1,1): cube((-45,s*.78,.1),(140,.08,.16),st)
    peb=ball((0,0,-9),.1,mat('peb',(.13,.115,.1),.9,0,(.22,.2,.17),.3,3),(1,.8,.6),8)
    for i in range(6000): copy(peb,(random.uniform(-40,14),random.gauss(0,1.35),random.uniform(-.12,.0)),(random.random()*3,random.random()*3,0),random.uniform(.5,1.3))
    grass=mat('g',(.035,.055,.012),.9,0,(.1,.095,.03),.9,.7); G=60; v=[];f=[]
    from mathutils import noise
    for j in range(G+1):
        for i in range(G+1):
            x=-190+i*4.4; y=-22+j*4.6; d=max(0,abs(y)-3.2); z=-.28+min(1,d/45)*(9*noise.noise((x/55,y/45,1))+4)*(d/45)+.25*noise.noise((x/3,y/3,0))*min(1,d/3); v.append((x,y,z))
    for j in range(G):
        for i in range(G): a=j*(G+1)+i; f.append((a,a+1,a+G+2,a+G+1))
    gr=mesh('gr',v,f,grass,True)
    bl=mesh('bl',[(-.012,0,0),(.012,0,0),(.03,.02,.3),(-.1,.05,.0),(-.08,.05,0),(-.2,.08,.26),(.1,-.04,0),(.12,-.04,0),(.2,-.05,.22)],[(0,1,2),(3,4,5),(6,7,8)],mat('bl',(.1,.13,.025),.7,0,(.22,.19,.06),0,1)); bl.location=(0,0,-20)
    for i in range(9000):
        y=random.choice((-1,1))*random.uniform(2.6,9); copy(bl,(random.uniform(-26,13),y if y<0 else y,-.22),(0,0,random.random()*6),random.uniform(.7,2))
    lf=mat('lf',(.025,.05,.012),.7,0,(.09,.1,.022),0,2); tr=[]
    for k in range(4):
        o=leaves(1500,lambda:Vector((random.gauss(0,.42),random.gauss(0,.42),random.gauss(1.35,.42))),.17,lf); o.location=(0,0,-60); tr.append(o)
    trunk=cyl((0,0,-60),.09,1.6,sl,r2=.05,v=8)
    for i in range(260):
        x=random.uniform(-170,34);y=random.uniform(20,130); q=random.uniform(2.6,4.6); copy(tr[i%4],(x,y,0),(0,0,random.random()*6),q); copy(trunk,(x,y,q*.6),None,q)
    for x in range(-90,30,18): cyl((x,5.2,3.8),.09,8,sl,v=10); cube((x,5.2,7.2),(.09,1.3,.09),sl)
    # Dampf
    sm=bpy.data.materials.new('st'); sm.use_nodes=True; n=sm.node_tree.nodes; n.clear(); L=sm.node_tree.links; out=n.new('ShaderNodeOutputMaterial'); pv=n.new('ShaderNodeVolumePrincipled'); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.9; nz.inputs['Detail'].default_value=5; tc=n.new('ShaderNodeTexCoord'); g=n.new('ShaderNodeTexGradient'); g.gradient_type='SPHERICAL'
    a=n.new('ShaderNodeMath'); a.operation='SUBTRACT'; a.inputs[1].default_value=.4; b=n.new('ShaderNodeMath'); b.operation='MULTIPLY'; b.use_clamp=True; c=n.new('ShaderNodeMath'); c.operation='MULTIPLY'; c.inputs[1].default_value=26; L.new(tc.outputs['Object'],nz.inputs['Vector']); L.new(tc.outputs['Object'],g.inputs[0]); L.new(nz.outputs[0],a.inputs[0]); L.new(a.outputs[0],b.inputs[0]); L.new(g.outputs[1],b.inputs[1]); L.new(b.outputs[0],c.inputs[0]); L.new(c.outputs[0],pv.inputs['Density']); pv.inputs['Color'].default_value=(.9,.88,.85,1); L.new(pv.outputs[0],out.inputs['Volume'])
    for k in range(9): ball((3.3-k*2.0,k*.2,5.0+k*.5),1,sm,(1.3+k*.4,.7+k*.28,.8+k*.26),16)
    world(st=.3,sky=(9,60,(.95,.72,.5))); sun((74,0,42),3.4,(1,.74,.46),1.5); cam((12.5,-8.2,2.0),(-1.5,0,2.75),30,12,6); render('train',1200,675,48,exp=.35)
def warehouse():
    reset(); w=mat('cr',(.2,.105,.045),.7,0,(.36,.21,.1),.35,3,stretch=(1,1,10)); dw=mat('dw',(.1,.05,.022),.75,0,(.2,.11,.05),.4,3,stretch=(1,10,1)); iron=mat('ir',(.03,.03,.032),.4,.8); sack=mat('sk',(.3,.21,.11),.95,0,(.42,.31,.18),.6,30)
    for i in range(26): cube((-7+i*.56,1,-.05),(.54,14,.1),dw,bevel=.01)
    br=[mat('b%d'%k,c,.9,0,tuple(x*1.6 for x in c),.5,14) for k,c in enumerate([(.16,.045,.025),(.2,.06,.032),(.12,.04,.028)])]; b0=[cube((0,0,-9),(.46,.2,.14),m,bevel=.012) for m in br]
    plane((0,5.12,3),(18,8),mat('mo',(.2,.18,.15),.95),(R(90),0,0))
    for j in range(38):
        for i in range(33):
            x=-7.8+i*.485+(j%2)*.24; z=.08+j*.158
            if 1.0<x<3.2 and 2.1<z<4.9: continue
            copy(random.choice(b0),(x,5+random.uniform(-.012,.012),z))
    cube((2.1,4.95,2.05),(2.6,.4,.12),w); cube((2.1,5.05,3.5),(.07,.1,2.9),iron); [cube((2.1,5.05,2.7+k*.75),(2.3,.1,.06),iron) for k in range(3)]; plane((2.1,5.1,3.5),(2.3,2.9),mat('gl',(1,.72,.42),.3,emit=5),(R(90),0,0))
    for x in(-5.4,5.6): cube((x,3.4,3),(.35,.35,6.4),dw,bevel=.03)
    cube((0,3.4,5.6),(16,.38,.4),dw,bevel=.03)
    def crate(c,s,r=0):
        e=bpy.data.objects.new('e',None); coll().objects.link(e); P=[cube((0,0,0),(s*.94,s*.94,s*.94),w)]
        for a in(-1,1):
            for k in range(4):
                z=(-.375+k*.25)*s; P+= [cube((0,a*s*.485,z),(s,.035,s*.235),w,bevel=.008),cube((a*s*.485,0,z),(.035,s*.96,s*.235),w,bevel=.008)]
            for q in(-1,1): P+=[cube((q*s*.44,a*s*.515,0),(s*.11,.03,s),w,bevel=.006),cube((a*s*.515,q*s*.44,0),(.03,s*.11,s),w,bevel=.006)]
        for k in range(5): P.append(cube((0,(-.4+k*.2)*s,s*.49),(s,s*.19,.035),w,bevel=.008))
        for p in P: p.parent=e
        e.location=(c[0],c[1],c[2]+s/2); e.rotation_euler=(0,0,R(r))
    for c in[((-3.6,2.8,0),1.3,4),((-2.2,3.1,0),1.2,-6),((-3.4,2.9,1.32),1.2,12),((-4.9,3.4,0),1.35,0),((-4.8,3.3,1.37),1.1,-9),((-2.7,1.2,0),1.0,22),((4.3,3.6,0),1.35,-5),((4.4,3.5,1.37),1.15,8),((3.1,3.9,0),1.0,10),((-3.5,3,2.54),.95,-4)]: crate(*c)
    t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.5
    def bag(c,r=0,l=1):
        o=ball((0,0,0),.5,sack,seg=48); 
        for v in o.data.vertices:
            x,y,z=v.co; k=(abs(x)**4+abs(y)**4+abs(z)**4)**.25/.5+.001; v.co=(x/k*1.25,y/k*.85,z/k*.52)
        d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=.13; o.location=c; o.rotation_euler=(R(random.uniform(-5,5)),R(random.uniform(-5,5)),R(r)); return o
    for c in[((1.2,2.6,.25),5),((2.4,2.7,.25),-8),((1.8,2.6,.74),3),((1.5,1.5,.25),14),((3.5,2.3,.25),70),((2.2,2.6,1.2),-14)]: bag(*c)
    o=ball((.1,.6,.3),.5,sack,(1,1,.75)); tor((.1,.6,.6),.33,.07,sack)
    bean=ball((0,0,-5),.055,mat('bean',(.06,.02,.008),.35,0,(.11,.045,.018),.2,20),(1,.7,.55),16)
    for i in range(520):
        a=random.random()*6.3;r=.32*math.sqrt(random.random()); copy(bean,(.1+r*math.cos(a),.6+r*math.sin(a),.6+.1*(1-r/.32)+random.random()*.03),(random.random()*6,random.random()*6,0))
    for i in range(130): copy(bean,(random.gauss(.5,.5),random.gauss(-.1,.3),.03),(random.random(),random.random(),random.random()*6))
    cyl((-.6,3.4,4.9),.012,1.2,iron); cyl((-.6,3.4,4.3),.26,.16,iron,r2=.06); ball((-.6,3.4,4.16),.1,mat('bu',(1,.6,.25),.4,emit=40)); point((-.6,3.3,4.0),260,(1,.65,.34),.12)
    area((2.1,4.6,3.6),(.4,-1,.2),2.2,420,(1,.72,.42)); area((-3,-6,5),(0,2,1),4,170,(.6,.72,1)); world((.03,.03,.035),1); cam((.2,-5.6,1.95),(.1,2.8,1.75),30,6.6,4.5); render('warehouse',1400,700,64,exp=.4)
def bank():
    reset(); mar=mat('ma',(.05,.1,.08),.12,0,(.012,.03,.024),0,1.6,stretch=(1,2.5,1)); br=BRASS(); gold=mat('go',(.85,.52,.13),.2,1,(.9,.6,.2),.05,10); ag=mat('ag',(.62,.61,.58),.28,1); steel=mat('ste',(.2,.21,.22),.3,1,(.32,.33,.34),.06,40); w=WOOD(); pap=[mat('n%d'%i,c,.85,0,tuple(x*.75 for x in c),.1,30) for i,c in enumerate([(.42,.36,.24),(.26,.33,.24),(.38,.26,.22)])]
    plane((0,0,0),(12,5),mar); plane((0,4.4,2),(16,9),mat('wa',(.05,.03,.02),.6,0,(.08,.045,.03),.1,4,stretch=(6,1,1)),(R(90),0,0))
    cyl((1.7,4,2.1),2.0,.5,steel,(R(90),0,0),v=96,bevel=.08); tor((1.7,3.74,2.1),1.72,.06,br,(R(90),0,0)); cyl((1.7,3.7,2.1),.55,.3,steel,(R(90),0,0),bevel=.05); tor((1.7,3.4,2.1),.62,.055,br,(R(90),0,0)); 
    for k in range(4): cyl((1.7,3.4,2.1),.035,1.6,br,(0,R(45*k),0))
    for k in range(16): a=k*math.pi/8; cyl((1.7+1.86*math.cos(a),3.72,2.1+1.86*math.sin(a)),.075,.12,br,(R(90),0,0))
    for i in range(6):
        for j in range(3): 
            for z in range(2 if (i+j)%2 else 3): cube((-2.7+j*.58,.75+i*.0+random.uniform(-.01,.01)+ (i*.26),.09+z*.165),(.52,.22,.15),gold,(0,0,R(random.uniform(-2,2))),.03) if i<4 else None
    for k,(x,y,n,m) in enumerate([(-.6,.2,14,gold),(-.25,.35,9,ag),(-.5,.62,18,ag),(-.12,-.05,6,gold),(.2,.25,11,gold),(.1,.65,16,gold)]):
        for q in range(n): cyl((x+random.uniform(-.008,.008),y+random.uniform(-.008,.008),.02+q*.034),.14,.03,m,bevel=.006)
    for s,(x,y) in enumerate([(1.15,.2),(1.95,.35),(1.6,.85)]):
        for q in range(3): cube((x+random.uniform(-.02,.02),y,.07+q*.125),(.7,.36,.115),pap[(s+q)%3],(0,0,R(8-s*9+random.uniform(-3,3))),.006); cube((x,y,.07+q*.125),(.09,.38,.12),mat('ba',(.35,.05,.04),.7),(0,0,R(8-s*9)))
    cyl((-1.35,1.35,.05),.3,.1,w,bevel=.03); cyl((-1.35,1.35,.8),.03,1.5,br); cube((-1.35,1.35,1.5),(1.3,.05,.05),br,(0,R(5),0))
    for s,z in((-1,.78),(1,.66)):
        cyl((-1.35+s*.62,1.35,z),.27,.05,br,r2=.32); [cyl((-1.35+s*.62+math.cos(a)*.12,1.35+math.sin(a)*.12,z+.4),.006,.8,br,(R(-17)*math.sin(a),R(17)*math.cos(a)*-1*-1,0),v=6) for a in(0,2.1,4.2)]
    cyl((2.75,.7,.04),.28,.08,br,bevel=.03); cyl((2.75,.7,.75),.03,1.4,br); cyl((2.75,.62,1.5),.45,.3,mat('sh',(.01,.12,.05),.15),r2=.16); point((2.75,.6,1.28),60,(1,.72,.42),.08)
    area((-4,-2,4),(0,1,.4),2.5,230,(1,.82,.6)); area((3,-3,5),(1.6,4,2),2,150,(.75,.85,1)); world((.03,.03,.035),1); cam((0,-3.9,1.75),(0,1.4,.95),34,4.5,3.5); render('bank',1400,700,64,exp=.45)
def hall():
    reset(); cur=mat('cu',(.17,.008,.012),.75,0,(.24,.015,.02),.1,20); cur.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.6; w=WOOD(); gold=mat('go',(.62,.36,.09),.33,1,(.8,.52,.16),.3,14)
    plane((0,0,0),(18,16),mat('fl',(.07,.03,.014),.22,0,(.14,.065,.03),.05,2,stretch=(1,8,1))); cube((0,3.6,.2),(9,3.4,.4),w,bevel=.03)
    v=[];f=[];n=420
    for i in range(n+1):
        x=-8+16*i/n
        for z in(0.3,6.5): v.append((x,5.2+.17*math.sin(x*9+.6*math.sin(x*2.3))+.07*math.sin(x*21+z),z))
    for i in range(n): f.append((2*i,2*i+2,2*i+3,2*i+1))
    mesh('c',v,f,cur,True); cyl((0,5.0,6.1),.07,16,gold,(0,R(90),0))
    for s in(-1,1): cyl((s*.75,3.55,1.75),.045,2.9,w,(R(-6),s*R(7),0))
    cyl((0,4.15,1.7),.045,2.9,w,(R(16),0,0)); cube((0,3.3,1.2),(2.4,.2,.1),w,bevel=.02)
    frame((0,3.36,2.28),1.9,1.75,gold,mat('lw',(.04,.03,.025),.8),(R(-6),0,0),.24)
    cube((-3.1,3,1),(1.1,.7,1.25),w,bevel=.05); cube((-3.1,2.9,1.68),(1.3,.85,.1),w,(R(8),0,0),.03); cyl((-3.0,2.75,1.83),.09,.24,w,(0,R(90),0),bevel=.02); cyl((-2.75,2.7,1.79),.02,.45,w,(0,R(80),R(-30)))
    for r in range(3):
        for i in range(10):
            x=-5.2+i*1.15+(r%2)*.1; y=.6-r*1.5
            if abs(x)<.55: continue
            cube((x,y,.52),(.6,.58,.1),cur,bevel=.04); cube((x,y-.29,.98),(.6,.07,.8),w,bevel=.04); cube((x,y-.33,1.02),(.42,.04,.55),cur,bevel=.02)
            for a in(-.25,.25):
                for b in(-.25,.25): cube((x+a,y+b,.25),(.05,.05,.5),w)
    for x in(-4.6,4.6):
        cyl((x,4.6,2),.05,3.2,gold); [ (ball((x+math.cos(a)*.3,4.6+math.sin(a)*.3,3.85),.1,mat('bb',(1,.7,.36),.5,emit=26)),cyl((x+math.cos(a)*.3,4.6+math.sin(a)*.3,3.65),.03,.25,gold)) for a in(0,2.1,4.2)]; point((x,4.2,3.9),150,(1,.68,.36),.2)
    d=bpy.data.lights.new('sp','SPOT'); d.energy=1100; d.spot_size=R(32); d.spot_blend=.6; d.color=(1,.88,.7); d.shadow_soft_size=.15; o=bpy.data.objects.new('sp',d); o.location=(0,-3.5,6.5); o.rotation_euler=(Vector((0,3.4,2.2))-o.location).to_track_quat('-Z','Y').to_euler(); coll().objects.link(o)
    area((0,-7,6),(0,2,1),6,150,(1,.75,.5)); world((.02,.015,.015),1); cam((0,-6.4,2.35),(0,3.4,2.05),33,9.8,3); render('hall',1400,900,64,exp=.4)
def gallery():
    reset(); w=WOOD(); g=mat('wa',(.012,.05,.036),.75,0,(.022,.075,.055),.12,2.2); plane((0,2,2.6),(14,7),g,(R(90),0,0)); br=BRASS()
    st=mat('sr',(.02,.07,.05),.45); [cube((-7+k*.5,1.995,2.6),(.2,.012,7),st) for k in range(29)]
    cube((0,1.93,.6),(14,.12,1.2),w); cube((0,1.86,1.22),(14,.2,.08),w,bevel=.02)
    for k in range(9): cube((-6.4+k*1.6,1.86,.6),(1.25,.05,.8),w,bevel=.025)
    cyl((0,1.88,4.9),.03,14,br,(0,R(90),0)); plane((0,-1,0),(14,7),w)
    for x in(-4,-1.35,1.35,4): area((x,.6,5),(x,2,2.8),.5,60,(1,.8,.55))
    world((.05,.045,.04),1); cam((0,-7,2.4),(0,2,2.5),38); render('gallery',1400,900,40,exp=.55)
def frm():
    reset(); gold=mat('go',(.6,.34,.08),.32,1,(.82,.54,.17),.5,16); frame((0,0,0),1.4,1.4,gold,None,t=.3); [(cube((q*.85,.05,0),(.3,.06,2.0),gold),cube((0,.05,q*.85),(2.0,.06,.3),gold)) for q in(-1,1)]
    for sx in(-1,1):
        for sz in(-1,1): ball((sx*.86,-.05,sz*.86),.1,gold,(1,.5,1)); [ball((sx*.86+math.cos(a)*.1,-.03,sz*.86+math.sin(a)*.1),.05,gold,(1,.5,1)) for a in[k*math.pi/3 for k in range(6)]]
    area((-2,-3,3),(0,0,0),1.5,190,(1,.92,.8)); area((3,-2,-1),(0,0,0),2,50,(.8,.9,1)); world((.25,.2,.15),.8); cam((0,-5,0),(0,0,0),ortho=2.0); render('frame',512,512,64,True)
def tex():
    reset(); plane((0,0,0),(3,2.2),WOOD(c=(.028,.013,.007),d=(.065,.03,.015),r=.45)); area((-2,2,3),(0,0,0),3,60,(1,.85,.7)); world((.1,.1,.1),1); cam((0,0,5),(0,0,0),ortho=2.4); render('wood',1200,800,32)
    reset(); plane((0,0,0),(3,3),mat('pp',(.72,.6,.42),.95,0,(.66,.54,.36),.35,3)); area((-3,3,2.4),(0,0,0),3,92,(1,.96,.9)); world((.5,.48,.45),1); cam((0,0,5),(0,0,0),ortho=2); render('paper',700,900,32,look='None')
def ground():
    for n in(('dry','lush','water') if not os.environ.get('G') else (os.environ['G'],)):
        reset(); area((-8,9,12),(0,0,0),1.5,2600,(1,.93,.8)); world((.5,.6,.75),.5)
        if n=='water':
            o=plane((0,0,0),(13,9),mat('wt',(.012,.075,.085),.08,0,(.025,.13,.12),.5,2.2)); 
        else:
            m=mat('gr',*(((.23,.13,.06),.95,0,(.36,.23,.12),.8,2.4) if n=='dry' else ((.045,.085,.018),.9,0,(.11,.15,.04),.6,1.4))); plane((0,0,0),(13,9),m); c=(.3,.27,.09) if n=='dry' else (.1,.17,.035)
            t=mesh('t',*tuft(16,.16 if n=='dry' else .2),mat('tu',c,.8,0,tuple(x*1.5 for x in c),0,.7)); t.location.z=-9
            for i in range(700 if n=='dry' else 7000): copy(t,(random.uniform(-6.2,6.2),random.uniform(-4.2,4.2),0),(0,0,random.random()*6),random.uniform(.5,1.3))
            peb=ball((0,0,-9),.05,mat('pb',(.3,.24,.17),.9),(1,.8,.6),10)
            for i in range(420 if n=='dry' else 60): copy(peb,(random.uniform(-6,6),random.uniform(-4,4),0),(0,0,random.random()*6),random.uniform(.4,1.5))
        cam((0,0,20),(0,0,0),ortho=12); render(n,1200,800,32,exp=.1)
def tuft(n,h):
    v=[];f=[]
    for i in range(n):
        a=random.random()*6.3;r=random.random()*.09;x,y=r*math.cos(a),r*math.sin(a);b=random.random()*6.3;q=random.uniform(.03,.13);k=len(v); v+=[(x-.008,y,0),(x+.008,y,0),(x+q*math.cos(b),y+q*math.sin(b),h*random.uniform(.6,1))]; f.append((k,k+1,k+2))
    return v,f
def leaves(n,pos,size,m,asp=.5,up=.3):
    v=[];f=[]
    for i in range(n):
        p=pos(); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(up,.6))).normalized(); s=d.cross(Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)))).normalized(); q=size*random.uniform(.65,1.25); k=len(v)
        v+=[p,p+d*q*.5+s*q*asp*.5,p+d*q,p+d*q*.5-s*q*asp*.5]; f+=[(k,k+1,k+2,k+3)]
    return mesh('lv',v,f,m)
def crops():
    A=R(24)
    for n in('kaffee','tee','kakao','tabak','baumwolle','young'):
        reset(); soil=mat('so',(.13,.066,.03),.95,0,(.21,.115,.055),.7,16); v=[];f=[];G=60;L=1/math.cos(A)
        for j in range(G+1):
            for i in range(G+1): x=i/G-.5; v.append((x,(j/G-.5)*L,.016*math.cos(x*2*math.pi*3+math.pi)+random.uniform(-.004,.004)))
        for j in range(G):
            for i in range(G): a=j*(G+1)+i; f.append((a,a+1,a+G+2,a+G+1))
        mesh('s',v,f,soil,True); g=lambda c,k=1.9,r=.45:mat('g',c,r,0,tuple(x*k for x in c),0,9)
        P=[((i-1)/3,(j-1)*L/3) for i in range(3) for j in range(3)]
        def blob(r,z,h): 
            def q():
                d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*random.uniform(.6,1); return Vector((d.x*r,d.y*r,z+d.z*h))
            return q
        for x,y in P:
            x+=random.uniform(-.012,.012); y+=random.uniform(-.012,.012); o=[]
            if n=='kaffee':
                o.append(leaves(420,blob(.12,.15,.12),.07,g((.018,.065,.014),2.2,.25)));  b=blob(.135,.16,.125); m=mat('be',(.5,.018,.012),.25); o+= [ball(b(),.013,m,seg=8) for _ in range(26)]
            if n=='tee': o.append(leaves(700,lambda:Vector((random.uniform(-.115,.115),random.uniform(-.19,.19),.11+random.gauss(0,.022))),.045,g((.07,.17,.025),1.9,.35),up=1.2)); o.append(cube((0,0,.05),(.21,.36,.1),g((.012,.035,.008))))
            if n=='kakao':
                o.append(cyl((0,0,.13),.018,.27,mat('tr',(.12,.07,.04),.9),v=10)); o.append(leaves(170,blob(.14,.3,.08),.13,g((.035,.1,.018),1.9,.3),.42,-.2)); m=mat('po',(.62,.2,.02),.35,0,(.5,.07,.02),0,20); o+=[ball((math.cos(a)*.045,math.sin(a)*.045-.02,.1+.04*(k%3)),.024,m,(1,1,1.8),12) for k,a in enumerate([4,4.7,5.4,3.4])]
                for k in range(5): a=random.random()*6.3; o.append(ball((math.cos(a)*.13,math.sin(a)*.13-.03,.29),.024,m,(1,1,1.8),12))
            if n=='tabak':
                vv=[];ff=[]
                for k in range(13):
                    a=k*2.4; z=.05+k*.012; l=.19-k*.007; w_=.052-k*.0015; c,s_=math.cos(a),math.sin(a); K=len(vv)
                    for t in range(6):
                        q=t/5; r=l*q; zz=z+.09*math.sin(q*2.3)-.03*q; ww=w_*math.sin(math.pi*min(1,q*.93+.07))
                        vv+=[(c*r-s_*ww,s_*r+c*ww,zz+.012),(c*r,s_*r,zz),(c*r+s_*ww,s_*r-c*ww,zz+.012)]
                    for t in range(5): i=K+t*3; ff+=[(i,i+3,i+4,i+1),(i+1,i+4,i+5,i+2)]
                o.append(mesh('t',vv,ff,g((.09,.19,.03),1.7,.4),True)); m=mat('bl',(.75,.32,.36),.5); o+=[ball((random.gauss(0,.022),random.gauss(0,.022),.25+random.random()*.03),.013,m,seg=8) for _ in range(9)]
            if n=='baumwolle':
                o.append(leaves(130,blob(.115,.12,.1),.07,g((.06,.1,.025),1.8))); m=mat('co',(.85,.83,.77),.95,0,(.7,.68,.62),.6,60); b=blob(.115,.17,.07); 
                for _ in range(17):
                    p=b(); o+=[ball(p+Vector((random.gauss(0,.009),random.gauss(0,.009),0)),.018,m,seg=8) for _ in range(3)]
            if n=='young': o.append(leaves(16,blob(.03,.035,.02),.07,g((.1,.22,.04)),.4,.6))
            for q in o: q.location=Vector(q.location)+Vector((x,y,0)); q.rotation_euler.z+= 0 if n=='tee' else random.uniform(-.3,.3)
        sun((38,0,-42),4.2,(1,.92,.78),3); world((.55,.65,.8),.55); up=Vector((0,math.cos(A),math.sin(A))); d=Vector((0,-math.sin(A),math.cos(A))); c=up*.095
        cam(c+d*8,c,ortho=1.35); render(n,256,298,72,True,exp=.1)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
