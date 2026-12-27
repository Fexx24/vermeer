import bpy,math,random,sys,os
from mathutils import Vector,Matrix
R=math.radians; HERE=os.path.dirname(os.path.abspath(__file__)); ART=HERE+'/../../public/art/'; EARTH=HERE+'/../globe/package/example/img/earth-blue-marble.jpg'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
def coll(): return bpy.context.scene.collection
def mat(name,col=(.5,.5,.5),rough=.5,metal=0,noise=None,bump=0,scale=8,emit=0,stretch=(1,1,1),trans=0,detail=8,alpha=None):
    """Prinzipiertes Material mit optionaler Rauschfärbung und Relief."""
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if trans: b.inputs['Transmission Weight'].default_value=trans
    if emit: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=emit
    if noise or bump:
        tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; nz=n.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value=scale; nz.inputs['Detail'].default_value=detail; nz.inputs['Roughness'].default_value=.62
        l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],nz.inputs['Vector'])
        if noise:
            cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.32; cr.color_ramp.elements[1].position=.68
            cr.color_ramp.elements[0].color=(*col,1); cr.color_ramp.elements[1].color=(*noise,1); l.new(nz.outputs[0],cr.inputs[0]); l.new(cr.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05; l.new(nz.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def img(name,path,rough=.5,bump=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(path)
    b=n.get('Principled BSDF'); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; return m
def fin(o,m=None,smooth=False,bevel=0):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3; b.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
import bmesh
from mathutils import Matrix
_mc={}
def _new(key,build,c,rot,m,smooth,bevel,flat=False):
    """Netz je Form nur einmal bauen, ohne die langsamen bpy.ops."""
    k=(key,m.name if m else '',smooth,flat)
    try: d=_mc[k]; d.users
    except (KeyError,ReferenceError):
        d=bpy.data.meshes.new('n'); bm=bmesh.new(); build(bm); bm.to_mesh(d); bm.free(); _mc[k]=d
        if m: d.materials.append(m)
        for p in d.polygons: p.use_smooth=smooth or (flat and len(p.vertices)==4)
    o=bpy.data.objects.new(key[0],d); o.location=c; o.rotation_euler=rot; coll().objects.link(o)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3; b.limit_method='ANGLE'
    return o
def cube(c,s,m=None,rot=(0,0,0),bevel=0):
    return _new(('Cube',*[round(q,4) for q in s]),lambda bm:bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Diagonal((*s,1))),c,rot,m,False,bevel)
def cyl(c,r,h,m=None,rot=(0,0,0),r2=None,v=48,bevel=0):
    q=r if r2 is None else r2
    return _new(('Cylinder',round(r,4),round(q,4),round(h,4),v),lambda bm:bmesh.ops.create_cone(bm,cap_ends=True,segments=v,radius1=r,radius2=q,depth=h),c,rot,m,False,bevel,True)
def ball(c,r,m=None,s=(1,1,1),seg=32):
    o=_new(('Sphere',round(r,4),seg),lambda bm:bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r),c,(0,0,0),m,True,0); o.scale=s; return o
def tor(c,R_,r,m=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_,minor_radius=r,location=c,rotation=rot,major_segments=64); return fin(bpy.context.object,m,True)
def plane(c,s,m=None,rot=(0,0,0)):
    o=_new(('Plane',),lambda bm:bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=.5),c,rot,m,False,0); o.scale=(s[0],s[1],1); return o
def mesh(name,v,f,m=None,smooth=False):
    d=bpy.data.meshes.new(name); d.from_pydata(v,[],f); d.update(); o=bpy.data.objects.new(name,d); coll().objects.link(o); return fin(o,m,smooth)
def copy(o,c,rot=None,s=None):
    k=o.copy(); k.location=c
    if rot: k.rotation_euler=rot
    if s: k.scale=(s,s,s)
    coll().objects.link(k); return k
def area(c,to,size,power,col=(1,1,1)):
    d=bpy.data.lights.new('a','AREA'); d.size=size; d.energy=power; d.color=col; o=bpy.data.objects.new('a',d); o.location=c; o.rotation_euler=(Vector(to)-Vector(c)).to_track_quat('-Z','Y').to_euler(); coll().objects.link(o); return o
def point(c,power,col=(1,.75,.45),r=.05):
    d=bpy.data.lights.new('p','POINT'); d.energy=power; d.color=col; d.shadow_soft_size=r; o=bpy.data.objects.new('p',d); o.location=c; coll().objects.link(o)
def sun(rot,power,col=(1,1,1),ang=1):
    d=bpy.data.lights.new('s','SUN'); d.energy=power; d.color=col; d.angle=R(ang); o=bpy.data.objects.new('s',d); o.rotation_euler=[R(x) for x in rot]; coll().objects.link(o)
def world(col=(.05,.05,.06),st=1,sky=None):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; n=w.node_tree.nodes; bg=n.get('Background') or n.new('ShaderNodeBackground')
    bg.inputs[0].default_value=(*col,1); bg.inputs[1].default_value=st
    if sky:
        t=n.new('ShaderNodeTexSky'); types=[i.identifier for i in t.bl_rna.properties['sky_type'].enum_items]; t.sky_type=next(x for x in ('MULTIPLE_SCATTERING','NISHITA','SINGLE_SCATTERING') if x in types)
        t.sun_elevation=R(sky[0]); t.sun_rotation=R(sky[1]); t.sun_disc=False
        # weiche Wolken über den Himmel legen
        tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,5); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.6; nz.inputs['Detail'].default_value=9
        cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.48; cr.color_ramp.elements[1].position=.75; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; L=w.node_tree.links
        c=sky[2]; mx.inputs[7].default_value=(*c,1); L.new(tc.outputs['Generated'],mp.inputs[0]); L.new(mp.outputs[0],nz.inputs['Vector']); L.new(nz.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],mx.inputs[0]); L.new(t.outputs[0],mx.inputs[6]); L.new(mx.outputs[2],bg.inputs[0])
def cam(c,to,lens=50,dof=None,f=2.8,ortho=None):
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); o.location=c; o.rotation_euler=(Vector(to)-Vector(c)).to_track_quat('-Z','Y').to_euler(); d.lens=lens; d.clip_end=5000
    if dof: d.dof.use_dof=True; d.dof.focus_distance=dof; d.dof.aperture_fstop=f
    if ortho: d.type='ORTHO'; d.ortho_scale=ortho
    coll().objects.link(o); bpy.context.scene.camera=o
def render(name,w,h,spp=64,alpha=False,exp=0,look='AgX - Medium High Contrast'):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; q=float(os.environ.get('Q','1')); s.cycles.samples=max(8,int(spp*(q if q<1 else 1))); s.cycles.use_denoising=True; s.cycles.max_bounces=6
    s.render.resolution_x=int(w*q); s.render.resolution_y=int(h*q); s.render.film_transparent=alpha; s.view_settings.exposure=exp
    try: s.view_settings.view_transform='AgX'; s.view_settings.look=look
    except Exception as e: print(e)
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if alpha else 'RGB'; s.render.filepath=f'{HERE}/out/{name}.png'; bpy.ops.render.render(write_still=True); print('OK',name,flush=True)
WOOD=lambda n='wood',c=(.09,.035,.014),d=(.2,.085,.032),r=.32: mat(n,c,r,0,d,.12,3,stretch=(1,9,9))
BRASS=lambda: mat('brass',(.75,.47,.14),.24,1,None,.03,30)
def frame(c,w,h,m,pic=None,rot=(0,0,0),t=.12):
    """Goldrahmen mit Profil; pic = Bildmaterial."""
    e=bpy.data.objects.new('f',None); coll().objects.link(e); parts=[]
    for k,(o,d,z) in enumerate([(t,t*.45,.06),(t*.62,t*.3,.09),(t*.22,t*.22,.05)]):
        for sx in(-1,1): parts.append(cube((sx*(w/2+o-d/2),0,0),(d,z,h+2*o),m,bevel=.012))
        for sz in(-1,1): parts.append(cube((0,0,sz*(h/2+o-d/2)),(w+2*o,z,d),m,bevel=.012))
    if pic:
        p=plane((0,0,0),(w,h),pic,(R(90),0,0)); parts.append(p)
    for p in parts: p.parent=e
    e.location=c; e.rotation_euler=rot; return e
