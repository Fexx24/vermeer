from kit import *
def hotel():
    reset(); w=WOOD(); b=BRASS(); dk=mat('dk',(.05,.02,.01),.5,0,(.09,.04,.02),.1,4)
    wall=mat('wa',(.16,.05,.035),.8,0,(.2,.07,.045),.1,14); red=mat('rd',(.3,.02,.02),.7)
    plane((0,3.2,2),(14,6),wall,(R(90),0,0))
    for i in range(28): cube((-6.8+i*.5,3.18,2),(.03,.02,5),mat('ln',(.3,.14,.06),.6))
    cube((0,3.05,.55),(14,.2,1.5),w,bevel=.03); cube((0,3.0,1.35),(14,.3,.08),w,bevel=.03)
    # Tresen
    cube((0,0,.5),(9,1.1,1.0),w,bevel=.04); cube((0,-.02,1.05),(9.4,1.35,.1),mat('top',(.035,.012,.006),.12,0,(.09,.035,.014),.05,3,stretch=(1,8,1)),bevel=.03)
    for i in range(9): cube((-4+i*1,-.57,.5),(.8,.05,.7),w,bevel=.04)
    # Schluesselbrett
    cube((-1.2,2.95,2.75),(3.7,.18,2.3),w,bevel=.04)
    for r in range(4):
        for c in range(7):
            x=-2.75+c*.52; z=1.95+r*.53; cube((x,2.86,z),(.44,.06,.44),dk,bevel=.01)
            if random.random()<.8:
                tor((x,2.78,z+.13),.045,.012,b,(R(90),0,0)); cyl((x,2.78,z),.012,.2,b); cube((x+.03,2.78,z-.08),(.06,.012,.05),b)
                cyl((x-.05,2.77,z-.07),.05,.02,red if c%2 else b,(R(90),0,0))
            elif random.random()<.8: cube((x,2.8,z-.05),(.26,.02,.2),mat('le',(.75,.68,.52),.8),(0,R(random.uniform(-15,15)),0))
    # Wanduhr
    cyl((2.1,2.98,3.0),.5,.12,b,(R(90),0,0),v=64); cyl((2.1,2.9,3.0),.44,.03,mat('zf',(.82,.76,.62),.5),(R(90),0,0),v=64)
    ink=mat('ik',(.01,.01,.01),.5)
    for k in range(12): cube((2.1+.36*math.sin(k*math.pi/6),2.87,3+.36*math.cos(k*math.pi/6)),(.025,.01,.07),ink,(0,k*math.pi/6,0))
    for a,l in((R(55),.22),(R(-60),.33)): cube((2.1+l/2*math.sin(a),2.86,3+l/2*math.cos(a)),(.03,.01,l),ink,(0,a,0))
    # Klingel, Lampe, Buch, Koffer
    cyl((-.3,-.25,1.13),.17,.05,dk,bevel=.01); o=ball((-.3,-.25,1.17),.15,b,(1,1,.75)); cyl((-.3,-.25,1.31),.018,.06,b); ball((-.3,-.25,1.34),.03,b)
    cyl((2.3,.05,1.13),.17,.05,b,bevel=.01); cyl((2.3,.05,1.42),.025,.6,b); cyl((2.3,.05,1.8),.36,.3,mat('sh',(.02,.14,.06),.2,emit=.25),r2=.16); ball((2.3,.05,1.68),.07,mat('bu',(1,.65,.3),.4,emit=45)); point((2.3,-.02,1.62),70,(1,.66,.34),.1)
    pp=mat('pp',(.72,.64,.47),.85,0,(.8,.72,.55),.05,20); cube((-1.7,-.15,1.13),(1.0,.68,.05),red,(0,0,R(8)),.01)
    for s in(-1,1): cube((-1.7+s*.235,-.15+s*.033,1.18),(.45,.62,.05),pp,(0,R(-s*3),R(8)),.015)
    for k in range(7): cube((-1.93,-.38+k*.07,1.211),(.32,.006,.002),ink,(0,R(3),R(8)))
    cyl((-1.05,-.1,1.13),.012,.42,ink,(0,R(90),R(40)))
    lea=mat('lea',(.16,.06,.02),.45,0,(.26,.11,.04),.15,10)
    for c,s,r in(((3.5,-1.4,.35),(1.1,.4,.72),12),((3.7,-1.35,.92),(.85,.34,.42),4)):
        cube(c,s,lea,(0,0,R(r)),.05); [cube((c[0]+q*s[0]*.28,c[1],c[2]),(.07,s[1]+.03,s[2]+.03),dk,(0,0,R(r)),.01) for q in(-1,1)]; tor((c[0],c[1],c[2]+s[2]/2),.1,.02,dk,(R(90),0,R(r)))
    # Farn
    pot=cyl((-3.6,-.0,1.28),.2,.36,b,r2=.28); fern=mat('fe',(.03,.11,.02),.5,0,(.06,.2,.035))
    for k in range(34):
        a=random.random()*6.28; l=random.uniform(.5,.95); u=random.uniform(.35,.9); v=[];f=[]
        for t in range(9):
            q=t/8; r=l*q; z=1.45+u*math.sin(q*2.2)-.25*q; wd=.055*math.sin(math.pi*min(1,q*.9+.1)); v+=[(-3.6+math.cos(a)*r-math.sin(a)*wd,math.sin(a)*r+math.cos(a)*wd,z),(-3.6+math.cos(a)*r+math.sin(a)*wd,math.sin(a)*r-math.cos(a)*wd,z)]
        for t in range(8): f.append((2*t,2*t+1,2*t+3,2*t+2))
        mesh('f',v,f,fern,True)
    for x in(-4.3,1.0,3.9): cyl((x,3.0,3.1),.03,.4,b); ball((x,2.8,3.4),.12,mat('g',(1,.72,.4),.4,emit=16)); point((x,2.6,3.4),75,(1,.68,.38),.15)
    area((-2,-5,4.5),(0,1,1.5),4,190,(1,.8,.58)); world((.03,.025,.02),1); cam((.15,-5.3,2.15),(.1,1.5,1.9),32,5.4,5); render('hotel',1400,800,64,exp=.35)
def stadt():
    reset(); random.seed(11); win=mat('wi',(1,.66,.3),.3,emit=4.5); dw=mat('dw',(.02,.028,.04),.12); wh=mat('wh',(.55,.5,.42),.7); roof=[mat('r%d'%k,c,.8,0,tuple(x*1.7 for x in c),.4,12,stretch=(1,1,6)) for k,c in enumerate([(.09,.03,.02),(.05,.045,.045),(.11,.045,.025)])]
    fac=[mat('f%d'%k,c,.85,0,tuple(x*1.35 for x in c),.25,9) for k,c in enumerate([(.2,.07,.04),(.34,.25,.14),(.14,.05,.035),(.3,.28,.22),(.24,.13,.07),(.16,.17,.16)])]
    x=-26
    while x<27:
        W_=random.uniform(3.6,5.2); fl=random.choice([3,4,4,5]); H_=fl*1.75+.8; m=random.choice(fac); g=random.uniform(2.6,3.8); D=6; cx=x+W_/2
        cube((cx,D/2,H_/2),(W_-.06,D,H_),m)
        # Giebel, gestuft oder spitz
        if random.random()<.5:
            n=5
            for k in range(n): cube((cx,.2,H_+g*(k+.5)/n),(W_*(1-k/n)-.1,.4,g/n+.02),m)
        else: mesh('gi',[(x+.05,0,H_),(x+W_-.05,0,H_),(cx,0,H_+g),(x+.05,.35,H_),(x+W_-.05,.35,H_),(cx,.35,H_+g)],[(0,1,2),(5,4,3),(0,2,5,3),(1,4,5,2)],m)
        mesh('ro',[(x,.15,H_),(x+W_,.15,H_),(cx,.15,H_+g*.93),(x,D,H_),(x+W_,D,H_),(cx,D,H_+g*.93)],[(0,2,5,3),(2,1,4,5),(3,5,4)],random.choice(roof))
        cube((cx,-.06,1.95),(W_,.16,.12),wh)
        n=3
        for f in range(fl):
            for k in range(n):
                wx=x+W_*(k+.5)/n+ (0); z=1.05+f*1.75
                if f==0 and k==1: cube((wx,-.05,.85),(.9,.14,1.7),WOOD()); continue
                cube((wx,-.03,z),(.86,.08,1.24),wh); cube((wx,-.075,z),(.68,.03,1.06),win if random.random()<.45 else dw); cube((wx,-.1,z),(.04,.03,1.06),wh); cube((wx,-.1,z+.16),(.68,.03,.04),wh)
        cube((cx,-.075,H_+g*.35),(.55,.12,.75),win if random.random()<.4 else dw)
        if random.random()<.8: cube((cx+W_*.25,3,H_+g*.75),(.5,.5,1.7),m)
        x+=W_
    # Kirchturm
    gr=mat('cu',(.08,.17,.13),.6); br=fac[0]; cube((-9,14,8),(4,4,16),br); cyl((-9,14,17),2.5,2.2,gr,r2=1.5,v=8); cyl((-9,14,21.5),1.4,7,gr,r2=.03,v=8); cube((13,20,8),(4.4,4.4,16),fac[4]); cyl((13,20,18.5),2.6,2.6,gr,r2=1.4,v=8); cyl((13,20,21.6),1.2,5,gr,r2=.03,v=8)
    # Kai
    st=mat('st',(.1,.09,.08),.7,0,(.17,.155,.135),.5,5); cube((0,-2.6,-.25),(70,5.4,.5),st); cube((0,-5.4,-.9),(70,.5,1.9),st); wd=WOOD(); ir=mat('ir',(.015,.015,.016),.4,.7)
    for k in range(8):
        lx=-24+k*6.8; cyl((lx,-4.3,1.9),.07,3.8,ir); cube((lx,-4.3,3.95),(.34,.34,.5),mat('la',(1,.7,.36),.4,emit=13)); cyl((lx,-4.3,4.3),.3,.2,ir,r2=.05); point((lx,-4.75,3.9),95,(1,.62,.3),.15)
    for c in((-6.5,-3.2,.35),(-5.7,-3.5,.35),(-6.1,-3.3,1.0),(8.2,-3.4,.35)): cube(c,(.72,.72,.68),wd,(0,0,R(random.uniform(-15,15))),.03)
    for c in((6.6,-3.5),(7.3,-3.2),(-7.8,-3.4)): cyl((c[0],c[1],.42),.32,.84,wd,bevel=.05); tor((c[0],c[1],.62),.33,.02,ir); tor((c[0],c[1],.22),.33,.02,ir)
    # Segelkahn
    N=16;v=[];f=[]
    for i in range(N+1):
        t=i/N; bx=-5+10*t; b=1.35*max(.04,1-abs(2*t-1)**3); top=.75+.9*(2*t-1)**2
        v+=[(bx,-b*.55,-.7),(bx,-b,top),(bx,b,top),(bx,b*.55,-.7)]
    for i in range(N): a=i*4;c=a+4; f+=[(a,c,c+1,a+1),(a+1,c+1,c+2,a+2),(a+2,c+2,c+3,a+3)]
    P=[mesh('bo',v,f,mat('bo',(.03,.02,.016),.5,0,(.07,.04,.025)),True),cyl((-.6,0,4.7),.1,8.6,wd,r2=.05),cyl((1.2,0,2.2),.06,4.4,wd,(0,R(84),0)),cube((2.6,0,1.35),(1.8,1.3,.9),wd,bevel=.05),cube((2.6,-.67,1.4),(.5,.04,.4),win)]
    sl=mat('sl',(.42,.3,.19),.9,0,(.5,.37,.24),.4,6); P.append(cyl((1.2,0,2.42),.22,4.0,sl,(0,R(84),0)))
    e=bpy.data.objects.new('e',None); coll().objects.link(e)
    for p in P: p.parent=e
    e.location=(-13.5,-8.6,-1.2); e.rotation_euler=(0,0,R(4))
    k=[]; 
    wa=mat('wa',(.006,.018,.024),.07,0,None,.35,1.1,stretch=(.6,2.2,1)); plane((0,-30,-1.35),(160,50),wa)
    world(st=.13,sky=(1,200,(.9,.45,.3))); sun((74,0,-38),.9,(1,.5,.28),3); area((0,-30,16),(0,0,5),20,900,(.45,.58,1))
    cam((4,-36,1.9),(.5,0,4.7),36); render('stadt',1400,800,56,exp=.45)
def tropen():
    reset(); random.seed(5); tr=mat('tr',(.11,.075,.045),.9,0,(.2,.15,.1),.7,6,stretch=(1,1,14)); g=[mat('l%d'%k,c,.45,0,tuple(x*1.7 for x in c)) for k,c in enumerate([(.035,.09,.018),(.05,.11,.02),(.07,.115,.025)])]
    sand=mat('sa',(.36,.24,.13),.95,0,(.5,.36,.21),.5,2.2); wh=mat('wh',(.68,.62,.5),.75,0,(.58,.51,.4),.2,7); wd=mat('wd',(.13,.065,.03),.7,0,(.22,.12,.06),.4,4,stretch=(1,9,9)); win=mat('wi',(1,.7,.35),.3,emit=3.5); sh=mat('sh',(.035,.13,.1),.6); rf=mat('rf',(.21,.07,.035),.8,0,(.32,.12,.06),.8,3,stretch=(8,1,1))
    n=70;v=[];f=[]
    for j in range(n+1):
        for i in range(n+1):
            x=-60+120*i/n;y=-16+90*j/n; h=.12*math.sin(x*.5+y*.3)+.1*math.sin(x*1.3)+max(0,(y-26))**1.2*.13*(1+.5*math.sin(x*.09+1)+.25*math.sin(x*.23)); v.append((x,y,h))
    for j in range(n):
        for i in range(n): a=j*(n+1)+i; f.append((a,a+1,a+n+2,a+n+1))
    o=mesh('gd',v,f,sand,True); o.data.materials.append(mat('gr',(.03,.065,.016),.9,0,(.06,.11,.025),1,1.4))
    for p in o.data.polygons: p.material_index=1 if p.center.y>13 or abs(p.center.x+2)>13+random.uniform(-2,2) else 0
    # Haus mit Veranda
    H=[cube((0,0,2.9),(11,6,3.4),wh),cube((0,-1.2,1.05),(13.4,9.4,.25),wd)]
    for x in(-6.3,-3.8,-1.3,1.3,3.8,6.3): H+=[cube((x,-5.6,2.8),(.17,.17,3.4),wh,bevel=.02),cyl((x,-5.6,.45),.16,1.1,wd),cyl((x,2.6,.45),.16,1.1,wd)]
    for a,bb in((-6.3,-1.3),(1.3,6.3)):
        H.append(cube(((a+bb)/2,-5.6,2.1),(bb-a,.09,.09),wh)); m=int((bb-a)/.28); H+=[cube((a+(k+.5)*(bb-a)/m,-5.6,1.65),(.05,.05,.85),wh) for k in range(m)]
    for x in(-4.1,-2,2,4.1): H+=[cube((x,-3.03,3),(1.05,.08,1.9),win if x in(-2,4.1) else mat('dk',(.03,.03,.03),.2)),cube((x-.75,-3.08,3),(.42,.06,1.9),sh),cube((x+.75,-3.08,3),(.42,.06,1.9),sh)]
    H+=[cube((0,-3.05,2.35),(1.2,.08,2.4),wd)]; H+=[cube((0,-6.2-k*.42,.95-k*.25),(2.4,.45,.2),wd) for k in range(4)]
    H.append(mesh('ro',[(-7.4,-6.4,4.35),(7.4,-6.4,4.35),(7.4,3.9,4.35),(-7.4,3.9,4.35),(-3.2,-1.2,7.2),(3.2,-1.2,7.2)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],rf))
    e=bpy.data.objects.new('e',None); coll().objects.link(e)
    for p in H: p.parent=e
    e.location=(4.5,12,0); e.rotation_euler=(0,0,R(-14)); point((3.5,7.2,3.6),260,(1,.68,.36),.3)
    # Palmen
    def frond(L):
        v=[];f=[]
        for t in range(26):
            q=t/25; x=L*q; z=L*(.38*math.sin(q*1.9)-.62*q*q); 
            for s in(-1,1):
                l=.95*math.sin(math.pi*min(1,q*.86+.1))*L/3.4; i=len(v); v+=[(x,0,z),(x+.1,0,z-.01),(x+l*.45+.05,s*l,z-l*.42)]; f.append((i,i+1,i+2))
        return mesh('fr',v,f,random.choice(g))
    base=[frond(random.uniform(3,3.7)) for _ in range(6)]
    for b in base: b.location=(0,0,-60)
    nut=ball((0,0,-60),.16,mat('nu',(.12,.07,.03),.6))
    def palm(x,y,h,b):
        a=random.random()*6.28; pts=[]
        for k in range(11): q=k/10; pts.append(Vector((x+b*q*q*math.cos(a),y+b*q*q*math.sin(a),h*q-.2)))
        for p,q in zip(pts,pts[1:]):
            d=q-p; c=cyl((p+q)/2,.2-.008*pts.index(p),d.length*1.06,tr,r2=.17-.008*pts.index(p),v=14); c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        for k in range(17): copy(random.choice(base),pts[-1],(random.uniform(-.25,.25),random.uniform(-.55,.5),k*2.399),random.uniform(.85,1.1))
        for k in range(5): copy(nut,pts[-1]+Vector((.25*math.cos(k*1.25),.25*math.sin(k*1.25),-.22)))
    for q in((-7.5,3.2,8.6,2.2),(-10.5,8,10.5,1.6),(-5.6,14,9.5,1.2),(14.5,9,9.8,2),(17,16,11.5,1.5),(-15,17,11,1.8),(11,21,11,1),(-1,24,12,1.4),(22,24,12,2),(-20,26,12,2)): palm(*q)
    # Buschwerk, Kisten, Saecke
    bv=[];bf=[]
    for k in range(900):
        a,b,c=[random.gauss(0,1) for _ in range(3)]; l=math.sqrt(a*a+b*b+c*c); p=Vector((a/l,b/l,abs(c/l)*.8))*random.uniform(.75,1); u=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*.13; w=p.cross(u).normalized()*.06; i=len(bv); bv+=[p-u,p+w,p+u,p-w]; bf.append((i,i+1,i+2,i+3))
    bu=[mesh('bu',bv,bf,m) for m in g]
    for b in bu: b.location=(0,0,-60)
    for k in range(230):
        x=random.uniform(-32,34); y=random.uniform(11,34)
        if -4<x<13 and y<18: continue
        copy(random.choice(bu),(x,y,.1+max(0,y-26)**1.2*.1),(0,0,random.random()*6),random.uniform(.8,2.1))
    for c,s in(((-2.6,3.6,.5),1),((-1.4,3.9,.45),.9),((-2.1,3.7,1.45),.9)): cube(c,(s,s,s),wd,(0,0,R(random.uniform(-20,20))),.03)
    sk=mat('sk',(.36,.26,.14),.95,0,(.46,.35,.2),.6,30)
    for c in((-3.9,3.0,.3),(-4.7,3.5,.3),(-4.3,3.2,.75)): ball(c,.55,sk,(1,.7,.55))
    world(st=.33,sky=(9,115,(.98,.8,.62))); sun((66,0,-52),4.6,(1,.7,.42),1.5)
    cam((-1.5,-12,2.7),(1.2,10,4.4),27); render('tropen',1400,800,56,exp=.05)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
