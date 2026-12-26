# Builds the packed textures in this folder from the CC0 / MIT originals (see CREDITS.md). Not needed to build the game.
import sys,numpy as np
from PIL import Image,ImageFilter
A=sys.argv[1]+'/';Z=sys.argv[2]+'/';O=sys.argv[3]+'/'
def op(p,s,mode='RGB'):return Image.open(p).convert(mode).resize((s,s),Image.LANCZOS)
def flat(im,r=90): # even out large blotches so tiling does not show
    a=np.asarray(im).astype(np.float32);n=np.tile(a,(3,3,1)).astype(np.uint8);b=np.asarray(Image.fromarray(n).filter(ImageFilter.GaussianBlur(r)))[a.shape[0]:2*a.shape[0],a.shape[1]:2*a.shape[1]].astype(np.float32)
    return Image.fromarray(np.clip(a-(b-a.mean((0,1)))*.85,0,255).astype(np.uint8))
def nrm(im,k): # normal from brightness
    h=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(.6))).astype(np.float32)/255;dx=(np.roll(h,1,1)-np.roll(h,-1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1);return np.stack([dx/l*.5+.5,dy/l*.5+.5],-1)
def pack(name,alb,nor,s=1024,ns=512,gl=True,k=3,q=80,ev=True):
    a=op(alb,s);a=flat(a,s//11) if ev else a;a.save(O+name+'.webp',quality=q,method=6)
    if nor:n=np.asarray(op(nor,ns)).astype(np.float32)[...,:2]/255
    else:n=nrm(a.resize((ns,ns),Image.LANCZOS),k)
    if not gl:n=np.stack([n[...,0],1-n[...,1]],-1)
    h=np.asarray(a.resize((ns,ns),Image.LANCZOS).convert('L')).astype(np.float32)/255;h=np.clip((h-h.mean())/(h.std()*5+1e-4)+.5,0,1)
    Image.fromarray((np.dstack([n,h])*255).astype(np.uint8)).save(O+name+'_n.webp',quality=88,method=6);print(name,[round(float(x)) for x in np.asarray(a).mean((0,1))])
P=A+'%s_2k_jpg/%s_%s_2k.jpg'
f=lambda n,m:P%(n,n,m)
pack('grass',Z+'app/public/grass.jpg',None,k=5)
pack('moss',f('aerial_grass_rock','diff'),f('aerial_grass_rock','nor'))
pack('soil',Z+'app/public/dirt_color.jpg',Z+'app/public/dirt_normal.jpg')
pack('sand',f('forrest_ground_03','diff'),f('forrest_ground_03','nor'))
pack('rock',f('rock_05','diff'),f('rock_05','nor'))
pack('cliff',f('mossy_rock','diff'),f('mossy_rock','nor'))
pack('stone',f('sandstone_cracks','diff'),f('sandstone_cracks','nor'))
pack('snow',A+'Snow004_2K-JPG/Snow004_2K_Color.jpg',__import__('glob').glob(A+'Snow004_2K-JPG/*Normal*')[0],s=512)
pack('planks',f('brown_planks_04','diff'),f('brown_planks_04','nor'),s=512,ev=False)
pack('fabric',A+'Fabric026_2K-JPG/Fabric026_2K_Color.jpg',__import__('glob').glob(A+'Fabric026_2K-JPG/*Normal*')[0],s=512)
for n in('oak','pine'):pack('bark_'+n,Z+f'lib/assets/bark/{n}_color_1k.jpg',Z+f'lib/assets/bark/{n}_normal_1k.jpg',s=512,ns=256)
for n in('ash','aspen','oak','pine'):
    im=Image.open(Z+f'lib/assets/leaves/{n}_color.png').convert('RGBA').resize((512,512),Image.LANCZOS);a=np.asarray(im).astype(np.float32);al=a[...,3:]/255
    c=a[...,:3]*al;w=al.copy() # bleed colour outwards so mip levels keep no dark rim
    bl=lambda x,r:np.asarray(Image.fromarray(np.clip(x,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
    for r in(2,5,12,40):
        cb=bl(c,r);wb=bl(w[...,0]*255,r)[...,None]/255;m=np.where(w<.98,1-w,0)*(wb>.02);c=c+cb/np.maximum(wb,.02)*m;w=w+m
    rgb=np.where(w>.02,np.clip(c/np.maximum(w,.02),0,255),(a[...,:3]*al).sum((0,1))/al.sum());Image.fromarray(np.dstack([rgb,a[...,3]]).astype(np.uint8)).save(O+f'leaf_{n}.webp',quality=82,alpha_quality=90,method=6,exact=True)
