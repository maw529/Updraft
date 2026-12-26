# after this one: python3 tools/human/armpit.py human.bin ../../assets/human.bin (raises the armpits, bakes the arm weights)
from export import *;import pickle,gzip
from scipy.spatial import ConvexHull
Gm=pickle.load(open('garm.pkl','rb'));B=[k for k in range(len(F)) if G[k]=='body'];out={};bufs=[];off=0
def put(name,a,delta=True):
    """arrays go in delta coded, high and low bytes apart, which packs far better"""
    global off
    a=np.asarray(a);sh=a.shape;b=a.reshape(len(a),-1).astype(np.int32)
    if delta:b=np.diff(b,axis=0,prepend=0)
    b=(b.T.ravel()&0xffff).astype(np.uint16);raw=np.concatenate([(b&255).astype(np.uint8),(b>>8).astype(np.uint8)]).tobytes()
    out[name]=[off,sh[0],int(np.prod(sh[1:])),1 if delta else 0];bufs.append(raw);off+=len(raw)
SC=20000;q=lambda p:np.round(p*SC).astype(int)
def loc(p,s):return (p-J0[s][0])*[-1,1,-1]
dl=lambda d:d*[-1,1,-1]
# clothes
for kind in('top','leg'):
    m=[g for g in Gm if g['kind']==kind and g['s']=='m'][0];f=[g for g in Gm if g['kind']==kind and g['s']=='f'][0]
    put(kind+'.q1',m['Q1']);put(kind+'.q2',m['Q2']);i,w=halves(m['w']);put(kind+'.si',i,0);put(kind+'.sw',w)
    for g in(m,f):
        s=g['s'];put(f'{kind}.{s}',q(loc(g['x'],s)));put(f'{kind}.{s}.slim',q(dl(g['slim'])));put(f'{kind}.{s}.broad',q(dl(g['broad'])))
    out[kind+'.n1']=m['n1']
def part(name,Q,ex=None,W_=None,uv=None,morph=True,pos=None,sm=0):
    u,q0=compact(np.asarray(Q));put(name+'.q',q0);w=(W if W_ is None else W_)[u]
    if sm:w=smoothw(w,q0,sm)
    i,wt=halves(w);put(name+'.si',i,0);put(name+'.sw',wt)
    for s in 'mf':
        p=(pos[s] if pos else P0[s])[u];put(f'{name}.{s}',q(loc(p,s)))
        if morph:
            for b in('slim','broad'):put(f'{name}.{s}.{b}',q(dl(BUILD[s][b][u]*.1)))
    return u,q0
# head, down to the collarbones
hq=np.load('headq.npy');uh,_=part('head',hq,sm=1)
for k,d in FACE.items():put('head.'+k,q(dl(d[uh]*.1)))
# faces of their own for the six pilots and the five racers
import cast
WHO={k:cast.make(k,raw=True) for k in(*cast.PILOT,'osprey','magpie','drake','lark','rook')}
for k,(s,D,_) in WHO.items():put('head.id_'+k,np.round(D[uh]*[-1,1,-1]*SC/4).astype(int)*4)
pt=np.zeros((N0,2));hf={tuple(F[k]):k for k in B};iu=(.638,.996,.142,.822);cnt=np.zeros(N0)
isl=np.zeros(N0,bool)
for qd in hq:
    k=hf[tuple(qd)]
    for v,t in zip(F[k],FT[k]):
        if iu[0]<UV[t][0]<iu[1] and iu[2]<UV[t][1]<iu[3]:pt[v]=[(UV[t][0]-iu[0])/(iu[1]-iu[0]),1-(UV[t][1]-iu[2])/(iu[3]-iu[2])];isl[v]=1
# below the island: a quiet patch of skin at the edge of the map; ears have their own patch and share the side of the head
pr=(P0['m']+0);r=np.load('raster.npz');base=(V+(person('male',.2)+person('female',.1))/2)*.1
ok=r['m']>0;oo=r['out'][ok][::7,:3];lc=np.argwhere(ok)[::7];t=cKDTree(oo);need=uh[~isl[uh]];dd,ii=t.query(base[need]);pt[need]=lc[ii][:,::-1]/1024.
put('head.uv',np.round(pt[uh]*16000).astype(int));put('head.isl',isl[uh].astype(int)[:,None],0)
# eyes: middle and size, and how they move with the shape of the face
eye={}
for s in 'mf':
    e=[]
    for n in('helper-l-eye','helper-r-eye'):
        i=np.unique([F[k] for k in range(len(F)) if G[k]==n]);p=loc(P0[s][i],s);c=(p.min(0)+p.max(0))/2;e.append(dict(c=c.round(5).tolist(),r=float(np.ptp(p,0).max()/2),d={k:(dl(d[i]*.1).mean(0)).round(5).tolist() for k,d in {**FACE,**BUILD[s]}.items() if k not in('blink','smile','focus')}))
    for k,(s1,_,m) in WHO.items():
        if s1==s:
            for i in(0,1):e[i]['d']['id_'+k]=(m[i]*[-1,1,-1]).round(5).tolist()
    eye[s]=e
out['eye']=eye
lq=[F[k] for k in range(len(F)) if 'eyelash' in G[k]];Wl=np.zeros_like(W);Wl[:,3]=1;ul,ql=part('lash',lq,W_=Wl)
for k,d in FACE.items():put('lash.'+k,q(dl(d[ul]*.1)))
lu=np.zeros((N0,2))
for k in range(len(F)):
    if 'eyelash' in G[k]:
        for v,t in zip(F[k],FT[k]):lu[v]=UV[t]
for k,(s,D,_) in WHO.items():put('lash.id_'+k,q(D[ul]*[-1,1,-1]))
a=lu[ul];print('lash uv',a.min(0),a.max(0),len(ul));put('lash.uv',np.round(a*16000).astype(int))
print({n:(lu[np.unique([F[k] for k in range(len(F)) if G[k]==n])].min(0).round(3).tolist(),lu[np.unique([F[k] for k in range(len(F)) if G[k]==n])].max(0).round(3).tolist()) for n in sorted(gn) if 'eyelash' in n})
# forearms for rolled sleeves
cm=P0['m'][[F[k] for k in B]].mean(1);Jm=J0['m'];ax=lambda p,i:((p-Jm[i])@(Jm[i+1]-Jm[i]))/np.sum((Jm[i+1]-Jm[i])**2)
R_=lambda c:np.where(c[:,:1]>0,c*[1,1,1],c*[-1,1,1]);cr=R_(cm);far=(cr[:,0]>.21)&(cr[:,1]>Jm[0,1]-.3);t1=ax(cr,4);t2=ax(cr,5)
part('arm',[F[B[k]] for k in np.where(far&(t1>.55)&(t2<1.0))[0]])
# hands: relaxed and closed round a bar
hs=np.where(far&(t2>.80))[0];HQ=np.array([F[B[k]] for k in hs])
r_=json.load(open(R+'rigs/standard/rig.default_no_toes.json'))
def bone(P,b):
    o=[]
    for e in('head','tail'):
        h=r_[b][e];o.append(cube(P,h['cube_name'][6:]) if h['strategy']=='CUBE' else P[h.get('vertex_indices',[h.get('vertex_index')])].mean(0))
    return np.array(o)
def rot(a,t):
    a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def curl(P,ang,spread=1):
    X=P.copy();info=[]
    for S in 'LR':
        fb={(f,j):bone(P,f'finger{f}-{j}.{S}') for f in range(1,6) for j in(1,2,3)};wr=bone(P,f'wrist.{S}')[0]
        ac=fb[2,1][0]-fb[5,1][0];ac/=np.linalg.norm(ac)  # across the palm, little finger to first finger
        al=fb[3,1][0]-wr;al/=np.linalg.norm(al);pn=np.cross(al,ac);pn/=np.linalg.norm(pn)
        # palm normal points to the side the thumb leans to
        if (fb[1,3][1]-fb[3,1][0])@pn<0:pn=-pn
        M={};
        for f in range(1,6):
            A=np.eye(4)
            for j in(1,2,3):
                h,tl=fb[f,j];d=tl-h
                if f==1:
                    axis=[ac*.55+al*.8,ac,ac][j-1] if False else np.cross(d/np.linalg.norm(d),(pn*(.9)-ac*.55));sg=1
                else:axis=np.cross(d/np.linalg.norm(d),pn);sg=1
                T=np.eye(4);Rm=rot(axis,np.radians(ang[0 if f==1 else 1][j-1])*sg);T[:3,:3]=Rm;T[:3,3]=h-Rm@h;A=A@T;M[f,j]=A.copy()
        tot=np.zeros(N0);Y=np.zeros((N0,3));Ph=np.c_[P,np.ones(N0)]
        for (f,j),A in M.items():
            ix,wt=HB[f'finger{f}-{j}.{S}'];Y[ix]+=(Ph[ix]@A.T)[:,:3]*wt[:,None];tot[ix]+=wt
        k=tot>0;t_=np.clip(tot,0,1)[:,None];X[k]=(P*(1-t_)+Y/np.maximum(tot,1e-9)[:,None]*t_)[k]
        # middle of what the hand closes on
        c=np.mean([(np.r_[fb[f,2][0],1]@M[f,1].T)[:3] for f in(2,3,4,5)]+[(np.r_[fb[f,3][1],1]@M[f,3].T)[:3] for f in(2,3,4,5)]+[fb[f,1][0] for f in(2,3,4,5)],0);info.append((c,ac,al,pn,wr))
    return X,info
grip={}
pose={'relax':((14,14,10),(22,26,16)),'grip':((34,30,34),(62,84,48)),'open':((-6,2,2),(-3,5,4))}
Wh=W;pos={}
for n,(th,fi) in pose.items():
    pp={}
    for s in 'mf':
        X,info=curl(P0[s],(th,fi));pp[s]=X
        if n=='grip':grip[s]=[dict(c=loc(c,s).round(4).tolist(),ax=(a*[-1,1,-1]).round(4).tolist(),al=(l*[-1,1,-1]).round(4).tolist(),pn=(m*[-1,1,-1]).round(4).tolist()) for c,a,l,m,w in info]
    pos[n]=pp
    if n!='open':part('hand_'+n,HQ,pos=pp);continue
    u,_=compact(np.asarray(HQ))  # same points as the relaxed hand: only the way there is kept
    for s in 'mf':put(f'hand_relax.{s}.open',q(dl((pp[s]-pos['relax'][s])[u])))
    for s in 'mf':put(f'hand_relax.{s}.fist',q(dl((pos['grip'][s]-pos['relax'][s])[u])))
out['grip']=grip
# boots, grown from the shape of the foot
def boot(s):
    c=P0['m'][Qt0].mean(1);sel=c[:,1]<J0['m'][12,1]+.27;ut,Q0=compact(Qt0[sel]);p,Q1=subdiv(np.concatenate([P0[s][ut],W[ut]],1),Q0);w=p[:,3:];p=p[:,:3];fl=P0[s][:13380,1].min()
    foot=np.clip((J0[s][12,1]+.03-p[:,1])/.05,0,1)
    for _ in range(10):
        a_=np.zeros_like(p);cc=np.zeros(len(p))
        for k in range(4):np.add.at(a_,Q1[:,k],p[Q1[:,k-1]]+p[Q1[:,(k+1)%4]]);np.add.at(cc,Q1[:,k],2)
        p=p+.5*(a_/cc[:,None]-p)
    n=normals(p,Q1);h=p[:,1]-J0[s][12,1];p=p+n*(.0115+.004*np.clip(h/.2,0,1))[:,None]
    # creases over the ankle
    an=np.arctan2(p[:,0]-np.sign(p[:,0])*abs(J0[s][12,0]),p[:,2]-J0[s][12,2]);p+=n*(.0032*np.sin(h*170+1.4*np.sin(an*2+1))*np.exp(-((h-.035)/.045)**2))[:,None]
    p[:,1]=np.maximum(p[:,1],fl+.001);return p,Q1,w,fl
bo={s:boot(s) for s in 'mf'};Qb=bo['m'][1];put('boot.q',Qb);i,wt=halves(smoothw(bo['m'][2],Qb,3));put('boot.si',i,0);put('boot.sw',wt)
for s in 'mf':put('boot.'+s,q(loc(bo[s][0],s)))
sole={}
for s in 'mf':
    p,_,_,fl=bo[s];r=[]
    for sg in(1,-1):
        k=p[(p[:,1]<fl+.03)&(p[:,0]*sg>0)][:,[0,2]];k=k[ConvexHull(k).vertices];c=k.mean(0);a=np.linspace(0,2*np.pi,49)[:-1]
        # support point of the outline in each direction, rounded
        d=np.stack([np.sin(a),np.cos(a)],1);o=[]
        seg=np.concatenate([k,k[:1]]);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(seg,axis=0),axis=1))];t_=np.linspace(0,L[-1],49)[:-1];o=np.stack([np.interp(t_,L,seg[:,0]),np.interp(t_,L,seg[:,1])],1)
        for _ in range(3):o=.5*o+.25*(np.roll(o,1,0)+np.roll(o,-1,0))
        o=c+(o-c)*(1+.004/np.linalg.norm(o-c,axis=1))[:,None];l3=np.stack([o[:,0],np.full(48,fl),o[:,1]],1);r.append(loc(l3,s).round(4).tolist())
    sole[s]=r
out['sole']=sole
out['joints']={s:loc(J0[s],s).round(5).tolist() for s in 'mf'};out['top_y']={s:float(P0[s][:13380,1].max()-J0[s][0,1]) for s in 'mf'};out['sc']=SC
h=json.dumps(out,separators=(',',':')).encode();h+=b' '*(-len(h)%4);raw=struct.pack('<I',len(h))+h+b''.join(bufs);z=gzip.compress(raw,9);open('human.bin','wb').write(z);print('raw',len(raw),'packed',len(z));print(grip['m'][0],out['joints']['m'][4:7])
ms=[]
for i,n in enumerate(('relax','grip')):ms.append((pos[n]['m']+[i*.3-.5,-.2,0],tri(HQ.tolist()),'#c99073',{'r':.5}))
ms.append((bo['m'][0]+[.55,.75,-.1],tri(Qb.tolist()),'#4a3020',{'r':.45}))
dump(ms,'m.json')
