from base import *
from numba import njit,prange
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt
S=1024
V,UV,F,FT,G=load();P=(V+(person('male',.2)+person('female',.1))/2)*.1
B=[k for k in range(len(F)) if G[k]=='body'];hq=[tuple(q) for q in np.load('headq.npy')];hs=set(hq)
u0,u1,v0,v1=.638,.996,.142,.822
fac=[k for k in B if tuple(F[k]) in hs and all(u0<UV[t][0]<u1 and v0<UV[t][1]<v1 for t in FT[k])]
print('head island faces',len(fac))
def huv(t):return (UV[t][:,0]-u0)/(u1-u0),1-(UV[t][:,1]-v0)/(v1-v0)
# ambient occlusion per vertex
def nrm(P,T):
    N=np.zeros_like(P);n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
Ts=np.array(tri([F[k] for k in B if P[F[k]][:,1].mean()>.45]+[F[k] for k in range(len(F)) if G[k] in('helper-l-eye','helper-r-eye')])).reshape(-1,3);N=nrm(P,Ts)
@njit(parallel=True,cache=True)
def ao(p,n,A,E1,E2,dirs,mx):
    o=np.zeros(len(p))
    for i in prange(len(p)):
        c=0;t=0
        for d in range(len(dirs)):
            D=dirs[d];dn=D[0]*n[i,0]+D[1]*n[i,1]+D[2]*n[i,2]
            if dn<.05:continue
            t+=dn;hit=False;O=p[i]+n[i]*6e-4
            for k in range(len(A)):
                a=A[k];e=E1[k];f=E2[k]
                hx=D[1]*f[2]-D[2]*f[1];hy=D[2]*f[0]-D[0]*f[2];hz=D[0]*f[1]-D[1]*f[0];q=e[0]*hx+e[1]*hy+e[2]*hz
                if abs(q)<1e-14:continue
                q=1/q;sx=O[0]-a[0];sy=O[1]-a[1];sz=O[2]-a[2];u=q*(sx*hx+sy*hy+sz*hz)
                if u<0 or u>1:continue
                gx=sy*e[2]-sz*e[1];gy=sz*e[0]-sx*e[2];gz=sx*e[1]-sy*e[0];v=q*(D[0]*gx+D[1]*gy+D[2]*gz)
                if v<0 or u+v>1:continue
                w=q*(f[0]*gx+f[1]*gy+f[2]*gz)
                if w>1e-5 and w<mx:hit=True;break
            if hit:c+=dn
        o[i]=1-c/max(t,1e-9)
    return o
if os.path.exists('raster.npz'):r_=np.load('raster.npz');out,m=r_['out'],r_['m']
else:
 k=np.arange(96)+.5;ph=np.arccos(1-2*k/96);th=np.pi*(1+5**.5)*k;dirs=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
 us=np.unique([F[k] for k in fac]);AO=np.ones(len(P));AO[us]=ao(P[us],N[us],P[Ts[:,0]],P[Ts[:,1]]-P[Ts[:,0]],P[Ts[:,2]]-P[Ts[:,0]],dirs,.06)
 # rasterise position, normal, ao into the texture
 def rast(X,Y,A,out,m):
     for t in range(len(X)):
         x=X[t]*S-.5;y=Y[t]*S-.5;ar=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
         if abs(ar)<1e-9:continue
         for j in range(max(0,int(y.min())-1),min(S,int(y.max())+3)):
             for i in range(max(0,int(x.min())-1),min(S,int(x.max())+3)):
                 b=((i-x[0])*(y[2]-y[0])-(x[2]-x[0])*(j-y[0]))/ar;c=((x[1]-x[0])*(j-y[0])-(i-x[0])*(y[1]-y[0]))/ar;a=1-b-c
                 if a>-.02 and b>-.02 and c>-.02:
                     out[j,i]=A[t,0]*a+A[t,1]*b+A[t,2]*c;m[j,i]=1
 T=np.array(tri([F[k] for k in fac])).reshape(-1,3);TT=np.array(tri([FT[k] for k in fac])).reshape(-1,3);X,Y=huv(TT.ravel());X=X.reshape(-1,3);Y=Y.reshape(-1,3)
 At=np.concatenate([P,N,AO[:,None]],1);out=np.zeros((S,S,7));m=np.zeros((S,S),np.uint8);rast(X,Y,At[T],out,m)
 _,ix=distance_transform_edt(m==0,return_indices=True);out=out[ix[0],ix[1]]
 np.savez('raster.npz',out=out,m=m)
x,y,z,nx,ny,nz,aо=[out[...,i] for i in range(7)];X_=np.abs(x);A_=aо
@njit(cache=True,parallel=True)
def vn(x,y,z,s):
    o=np.zeros(x.shape)
    def h(i,j,k,s):
        n=(i*374761393+j*668265263+k*1440662683+s*974711)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffffff)/16777216
    for a in prange(x.shape[0]):
        for b in range(x.shape[1]):
            i=int(np.floor(x[a,b]));j=int(np.floor(y[a,b]));k=int(np.floor(z[a,b]));f=x[a,b]-i;g=y[a,b]-j;e=z[a,b]-k;f=f*f*(3-2*f);g=g*g*(3-2*g);e=e*e*(3-2*e);r=0
            for p in range(2):
                for q in range(2):
                    for t in range(2):r+=h(i+p,j+q,k+t,s)*(f if p else 1-f)*(g if q else 1-g)*(e if t else 1-e)
            o[a,b]=r*2-1
    return o
@njit(cache=True,parallel=True)
def wor(x,y,z,s):
    o=np.zeros(x.shape)
    def h(i,j,k,s):
        n=(i*374761393+j*668265263+k*1440662683+s*974711)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffffff)/16777216
    for a in prange(x.shape[0]):
        for b in range(x.shape[1]):
            i=int(np.floor(x[a,b]));j=int(np.floor(y[a,b]));k=int(np.floor(z[a,b]));d=9.
            for p in range(-1,2):
                for q in range(-1,2):
                    for t in range(-1,2):
                        I=i+p;J=j+q;K=k+t;dx=I+h(I,J,K,s)-x[a,b];dy=J+h(I,J,K,s+1)-y[a,b];dz=K+h(I,J,K,s+2)-z[a,b];d=min(d,dx*dx+dy*dy+dz*dz)
            o[a,b]=d**.5
    return o
nz3=lambda f,s:vn(x*f,y*f,z*f,s)
fb=lambda f,s,o=4:sum(nz3(f*2**i,s+i)*.5**i for i in range(o))/1.9
ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
bp=lambda cx,cy,sx,sy,mir=True:np.exp(-(((X_ if mir else x)-cx)/sx)**2-((y-cy)/sy)**2)
front=ss(.02,.07,z)
# ---- lips
t=np.clip(X_/.0252,0,1);yt=.6752+(.0137+.0012*np.exp(-((X_-.0058)/.0035)**2)-.0009*np.exp(-(X_/.003)**2))*np.power(np.maximum(1-t**2.1,0),.72)-.0006*t;yb=.6748-.0105*np.power(np.maximum(1-t**2.4,0),.75)-.0003*t
w=.0009+.0003*nz3(900,5);lip=ss(-w,w,yt-y)*ss(-w,w,y-yb)*(X_<.0252)*front;lip=gaussian_filter(lip,1.0)
seam=np.exp(-((y-.6751)/.0009)**2)*ss(.0262,.022,X_)*front
# ---- redness: cheeks, nose, ears, chin, knuckle-like blotches
red=.50*bp(.036,.703,.017,.014)+.45*bp(0,.706,.013,.010)+.25*bp(0,.648,.015,.010)+.30*np.exp(-((X_-.029)/.014)**2-((y-.7345)/.005)**2)+.16*bp(.0,.775,.05,.02)
red=red*front+.55*ss(.066,.074,X_)*ss(.67,.69,y)*(1-ss(.76,.775,y))*(z<.045)*(z>-.03);red+=.10*fb(55,11)+.05*fb(240,15)
red=np.clip(red+.12,0,1)
# ---- shade: lids, nostrils, blotches, freckle-free fine mottling
lidd=np.exp(-((X_-.029)/.017)**2-((y-.7475)/.0065)**2)*front;bag=np.exp(-((X_-.026)/.013)**2-((y-.7295+(X_-.026)**2*9)/.0035)**2)*front
sh=1+.035*fb(40,21)+.035*fb(300,25)+.03*fb(1100,29,2)-.10*lidd-.07*bag
yn=.7015;sh-=.0*yn
sh*=.55+.45*np.clip(A_*1.15,0,1)**.8;sh-=.42*seam;lash=0
# upper lash line and crease
for (ya,xa,xb,h,wd,k) in((.7447,.0165,.0465,.0036,.0010,.5),(.7365,.017,.0445,-.0030,.0008,.30)):
    q=np.clip((X_-xa)/(xb-xa),0,1);yy=ya+h*(1-(2*q-1)**2)-abs(h)*.55;sh-=0*k
pore=wor(x*760,y*760,z*760,3);pz=(.35+.65*np.clip(bp(.02,.70,.022,.022)+bp(0,.712,.012,.02)+.6*bp(0,.785,.04,.02)+.4*bp(0,.65,.02,.012),0,1))*front+.25*(1-front)
sh-=.10*pz*np.clip(1-pore*2.6,0,1)
# ---- height field for the normal map
fine=wor(x*1500,y*1500,z*1500,7);H=-.55*pz*np.clip(1-pore*2.2,0,1)+.30*fine*.6+.35*fb(520,41,3)
lines=lambda ph:np.sin(ph)
lipl=np.abs(np.sin(X_*2600+2.2*nz3(260,51)+(y-.675)*120))**.6;H=H*(1-lip)+lip*(1.0*lipl+.4*fb(700,55,2))
Hs=gaussian_filter(H,.6);gx=np.gradient(Hs,axis=1);gy=np.gradient(Hs,axis=0);k=1.6
# ---- age: a height field of its own, creases that follow the muscles underneath, and spots
W_=np.zeros_like(H);wob=lambda f,s:nz3(f,s)
for i,(yy,a) in enumerate(((.7735,.55),(.7805,.95),(.7880,1.),(.7955,.8),(.8020,.45))):W_-=a*np.exp(-((y-yy-.0022*wob(70,61+i)-.0014*np.sin(X_*150+i)+X_**2*1.1)/.00105)**2)*ss(.047,.018,X_+.006*wob(40,66+i))*front
for i in range(6):# crow's feet fan out from the outer corner of the eye
    an=np.radians(38-17*i);cx,cy=.0475,.7372;u=(X_-cx)*np.cos(an)+(y-cy)*np.sin(an);v=-(X_-cx)*np.sin(an)+(y-cy)*np.cos(an);W_-=(.85-.08*abs(i-2))*np.exp(-((v-.10*u*u*60*(.5-i*.2)-.0005*wob(260,70+i))/.0007)**2)*ss(.0005,.003,u)*ss(.017+.004*(i%2),.007,u)*(z>.0)
for dy,l,a in((.0082,.013,.75),(.0135,.016,.55),(.0185,.015,.35)):# under the eye
    W_-=a*np.exp(-((y-(.7372-dy-.0038*np.sqrt(np.clip(1-((X_-.030)/.019)**2,0,1)))-.0006*wob(180,81))/.0009)**2)*ss(.019,.012,np.abs(X_-.030))*front
nl=np.interp(y.ravel(),[.655,.672,.690,.703],[.0345,.0315,.0245,.0195]).reshape(y.shape);W_-=1.5*np.exp(-((X_-nl-.0006*wob(150,83))/.0017)**2)*ss(.652,.664,y)*ss(.7055,.698,y)*front# nose to mouth
W_-=.9*np.exp(-((X_-.0285-.18*np.clip(.668-y,0,1))/.0014)**2)*ss(.640,.650,y)*ss(.672,.664,y)*front# corner of the mouth down
lipz=np.abs(X_)<.024
for i in range(9):W_-=.55*np.exp(-((X_-.0014-.0026*i-.0004*wob(300,90+i))/.00045)**2)*np.exp(-((y-(.6925+.0006*(i%3)))/.0042)**2)*front# above the lip
for s_ in(.0045,):W_-=.9*np.exp(-((X_-s_-.0006*wob(200,99))/.0008)**2)*ss(.752,.757,y)*ss(.771,.763,y)*front# between the brows
for yy,a in((.612,.8),(.598,.9),(.584,.7)):W_-=a*np.exp(-((y-yy-.002*wob(60,101)-X_*.10)/.0012)**2)*(z>-.02)# neck
chk=bp(.052,.690,.014,.030)*(z>0);W_-=.45*chk*(np.abs(np.sin((X_*.9+y*.42)*1500+3*wob(120,104)))**8)# fine creases in the cheek
W_+=.35*fb(95,111,3)*front+.22*fb(420,113,3)
spots=np.clip(ss(.32,.10,wor(x*150,y*150,z*150,121))*ss(.15,.5,fb(60,123))+.7*ss(.30,.12,wor(x*320,y*320,z*320,125))*ss(.1,.5,fb(45,127)),0,1)*(1-lip)
shade=np.clip(-gaussian_filter(np.minimum(W_,0),1.2)*.55,0,1)
Ws=gaussian_filter(W_,.8);wx=np.gradient(Ws,axis=1);wy=np.gradient(Ws,axis=0)
rough=np.clip(.56-.13*front*(bp(0,.78,.03,.02)+bp(0,.712,.010,.02)+.5*bp(.036,.715,.014,.01))+.06*fb(200,71)-.16*lip,0,1)
# ---- eyebrow strands. value = how early a strand appears as brows get thicker
rg=np.random.default_rng(4);from PIL import ImageDraw
def strands(n,fn,wd):
    """draw short hairs in the texture by following a 3D path: fn(rand)->(list of (x,y)), value"""
    im=Image.new('L',(S*2,S*2));d=ImageDraw.Draw(im);return im,d
from scipy.spatial import cKDTree
msk=(z>.04)&(m>0);pts=np.stack([x[msk],y[msk]],1);loc=np.argwhere(msk);tree=cKDTree(pts)
def draw(paths,vals,wd,blur=.55):
    im=Image.new('L',(S*2,S*2));d=ImageDraw.Draw(im)
    for pth,v in sorted(zip(paths,vals),key=lambda q:q[1]):
        dd,i=tree.query(np.array(pth));
        if dd.max()>.0012:continue
        q=loc[i];d.line([(int(b*2+1),int(a*2+1)) for a,b in q],fill=int(v*255),width=wd)
    return gaussian_filter(np.asarray(im.resize((S,S),Image.BOX)).astype(float)/255,blur)
pa=[];va=[]
for s in(-1,1):
    for i in range(520):
        q=rg.random();off=rg.normal(0,.42);xx=.0125+q*.037;c=.7595+.0052*np.sin(min(q/.68,1)*np.pi/2)-.0075*max(0,(q-.68)/.32)**1.4;th=.0042*(1-.72*q**2.2)*(.7+.3*min(1,q*6));yy=c+off*th*1.25
        a=np.radians(np.interp(q,[0,.12,.4,.75,1],[82,55,28,4,-22])+rg.normal(0,9)-off*18);l=.0052*(1-.35*q)*(.7+.6*rg.random());p=[(s*(xx+np.cos(a)*l*k-.0006*k*k*0),yy+np.sin(a)*l*k-.0008*k*k) for k in(0,.33,.66,1)]
        pa.append(p);va.append(np.clip(1.05-abs(off)*.42,.25,1))
brow=draw(pa,va,2)
# ---- beard region and stubble dots; scalp fuzz region
ang=np.arctan2(X_,z-.02);jaw=np.interp(ang.ravel(),[0,.45,.9,1.25,1.6],[.668,.672,.688,.722,.735]).reshape(ang.shape)
mo=ss(1.25,.9,np.hypot(X_/.030,(y-.6925)/.0072));bd=ss(jaw+.004,jaw-.006,y)*ss(1.75,1.5,ang)*ss(.595,.612,y);bd=np.maximum(bd,mo)*(1-ss(.0,.35,lip))*np.where(np.hypot(X_/.017,(y-.6615)/.0025)<1,.35,1)
dots=ss(.42,.18,wor(x*1050,y*1050,z*1050,17));dots2=ss(.42,.16,wor(x*1250,y*1250,z*1250,23));beard=np.clip(bd*(.25+.75*np.maximum(dots,dots2))*(.85+.3*fb(90,81)),0,1)
A2=np.arctan2(X_,z-.01);hl=np.interp(A2.ravel(),[0,.5,.95,1.18,1.32,1.48,1.6,1.95,2.2,np.pi],[.805,.803,.783,.757,.735,.735,.752,.745,.70,.655]).reshape(A2.shape)
scalp=ss(-.004,.006,y-hl+.003*fb(200,91));
sv=lambda n,a,q=88:Image.fromarray((np.clip(np.stack(a,-1),0,1)*255+.5).astype(np.uint8)).save(n,quality=q,method=6)
sv('face_a.webp',[sh/1.25,red,lip]);sv('face_n.webp',[.5+gx*k,.5+gy*k,rough],84);sv('face_h.webp',[brow,beard,scalp]);sv('face_w.webp',[.5+wx*1.15,.5+wy*1.15,.5*shade+.5*spots],82)
os.system('ls -la face_*.webp')
Image.fromarray((np.clip(np.stack([sh/1.25-red*0,sh/1.25*(1-.35*red)*(1-.45*lip),sh/1.25*(1-.4*red)*(1-.4*lip)],-1)*(1-.8*brow[...,None])*(1-.4*beard[...,None]),0,1)*255).astype(np.uint8)).save('prev.png')
