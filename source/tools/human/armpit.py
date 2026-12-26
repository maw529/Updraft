# Raises the armpits of the jacket in assets/human.bin and takes the slack out of its sleeves. The cloth had settled with the
# armhole 20 cm under the shoulder, so a raised arm pulled a wing out of the ribs. Weights for the arm are baked in at the same
# time (they were worked out in human.js before). Run once on the file made by pack.py: python3 tools/human/armpit.py in.bin out.bin
import sys,gzip,json,struct,numpy as np
raw=gzip.decompress(open(sys.argv[1],'rb').read());n0=struct.unpack('<I',raw[:4])[0];H=json.loads(raw[4:4+n0]);D=np.frombuffer(raw[4+n0:],np.uint8)
assert not H.get('armpit'),'this file is done already'
KEYS=[k for k,v in H.items() if isinstance(v,list) and len(v)==4 and all(isinstance(x,int) for x in v) and v[3] in(0,1) and v[0]+2*v[1]*v[2]<=len(D)]
def get(k):
    o,n,c,d=H[k];m=n*c;v=(D[o:o+m].astype(np.uint16)|(D[o+m:o+2*m].astype(np.uint16)<<8)).reshape(c,n)
    if d:v=np.cumsum(v.astype(np.int64),1)&0xffff
    return v.astype(np.uint16).view(np.int16).T.astype(int)
A_={k:get(k) for k in KEYS};SC=H['sc'];ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Q=A_['top.q2'];n=len(A_['top.m']);E=np.concatenate([Q[:,[k,(k+1)%4]] for k in range(4)]);deg=np.bincount(E.ravel(),minlength=n).astype(float)
nb=lambda X:np.stack([np.bincount(E[:,0],X[E[:,1],k],n)+np.bincount(E[:,1],X[E[:,0],k],n) for k in range(X.shape[1])],1)
# ---- how much each point belongs to an arm: a plane through the shoulder, then smoothed over the cloth
P=A_['top.m']/SC;J=np.array(H['joints']['m']);S0=A_['top.si'];W0=(A_['top.sw']&255)/255
sd=np.where(P[:,0]<0,-1,1);left=P[:,0]<0;S=np.where(left[:,None],J[4],J[7]);EL=np.where(left[:,None],J[5],J[8]);r=P-S;r[:,0]*=sd;d=EL-S;d[:,0]*=sd;L=np.linalg.norm(d,axis=1);t=(r*d).sum(1)/L;rad=np.sqrt(np.maximum(0,(r*r).sum(1)-t*t))
fore=(W0*np.isin(S0,[5,6,8,9,19,20])).sum(1);arm=(W0*np.isin(S0,[4,5,6,7,8,9,17,18,19,20])).sum(1);lock=(fore>.02)|((t>.13)&(arm>.97));w=np.where(r[:,1]>0,.060,.042)
A=np.where(lock,1,ss(-w,w,r[:,0]*.93-r[:,1]*.36)*(1-ss(.095,.135,np.where(t>0,rad,0))))
for _ in range(5):A=np.where(lock,1,A*.4+.6*nb(A[:,None])[:,0]/deg)
# ---- the shape
for s in 'mf':
    P=A_[f'top.{s}']/SC;J=np.array(H['joints'][s]);X=P.copy()
    for a,sg in((4,-1),(7,1)):
        S,E1,E2=J[a],J[a+1],J[a+2];side=P[:,0]*sg>0;seam=side&(A>.25)&(A<.75)&~lock;low=P[seam&(abs(P[:,2]-S[2])<.05),1].min();want=S[1]-(.118 if s=='m' else .108);up=want-low;print(s,sg,'armpit',round(S[1]-low,3),'under the shoulder, raised by',round(up,3))
        # the seam slides up, its top stays; the cloth on both sides follows
        fix=~side|(P[:,0]*sg<.055)|(P[:,1]<.045);ax=(E1-S)/np.linalg.norm(E1-S);tt=(P-S)@ax/np.linalg.norm(E1-S);fix|=side&(A>.99)&(tt>1.0);hold=np.zeros((n,3));k=1-ss(low,S[1]-.01,P[:,1]);hold[:,1]=up*k;hold[:,0]=-sg*.010*k;hold[:,2]=(S[2]-P[:,2])*.18*k
        known=fix|seam;D3=np.where(seam[:,None],hold,0);free=~known;x=D3.copy()
        # conjugate gradients on the graph: every free point sits at the average of its neighbours
        app=lambda v:(deg[:,None]*v-nb(v))*free[:,None];b=nb(D3)*free[:,None];x=np.zeros((n,3));rr=b-app(x);p=rr.copy();e=(rr*rr).sum()
        for it in range(700):
            Ap=app(p);al=e/max((p*Ap).sum(),1e-30);x+=al*p;rr-=al*Ap;e2=(rr*rr).sum()
            if e2<1e-13:break
            p=rr+e2/e*p;e=e2
        X+=np.where(known[:,None],D3,x)
        # slack in the sleeve: whatever stands far off the arm comes closer
        Y=X.copy();best=np.full(n,9.);C=np.zeros((n,3));TT=np.zeros(n)
        for i,(p0,p1) in enumerate(((S,E1),(E1,E2))):
            dd=p1-p0;h=np.clip(((Y-p0)@dd)/(dd@dd),-.5 if i==0 else 0,1 if i==0 else 1.3);c=p0+h[:,None]*dd;l=np.linalg.norm(Y-c,axis=1);m=l<best;best[m]=l[m];C[m]=c[m];TT[m]=i+h[m]
        r0=np.interp(TT,[0,.5,1,1.5,2],[.080,.066,.056,.050,.044] if s=='m' else [.068,.056,.050,.044,.038]);g=np.where(best>r0,r0+(best-r0)*(.5-.32*ss(1.6,1.85,TT)),best);wt=side*ss(.55,.95,A);l=best+(g-best)*wt;X=np.where((side&(wt>0))[:,None],C+(Y-C)*(l/np.maximum(best,1e-6))[:,None],X)
        print('  slack: 95% of the sleeve lies within',[round(float(np.quantile(best[side&(A>.95)&(abs(TT-q)<.1)],.95)),3) for q in(.5,1,1.5)],'before,',[round(float(np.quantile(l[side&(A>.95)&(abs(TT-q)<.1)],.95)),3) for q in(.5,1,1.5)],'after')
    A_[f'top.{s}']=np.round(X*SC).astype(int)
# ---- weights: the change from ribs to sleeve is spread over the cloth round the new armpit, and the hem stays on the hips
P=A_['top.m']/SC;J=np.array(H['joints']['m'])
for a,sg in((4,-1),(7,1)):
    side=P[:,0]*sg>0;seam=side&(A>.25)&(A<.75);c=P[seam][np.argsort(P[seam][:,1])[:30]].mean(0);near=side&(np.linalg.norm((P-c)*[1,1,.75],axis=1)<.125);print('spread over',near.sum(),'points');lock&=~near
    for _ in range(26):A=np.where(near,A*.4+.6*nb(A[:,None])[:,0]/deg,A)
T5=[0,1,2,3,16];full=np.zeros((n,25));np.add.at(full,(np.repeat(np.arange(n),4),S0.ravel()),W0.ravel());tor=full[:,T5].sum(1);W=full.copy();f=~lock;W[f]=0;W[np.ix_(f,T5)]=full[np.ix_(f,T5)]/np.maximum(tor[f],1e-3)[:,None]*np.maximum(0,1-2*A[f])[:,None];z=f&(tor<=.001);W[z,1]=np.maximum(0,1-2*A[z])
W[f,np.where(left,17,18)[f]]=1-abs(2*A[f]-1);W[f,np.where(left,4,7)[f]]=np.maximum(0,2*A[f]-1)
hip=W[:,[0,1,16]].sum(1);h=ss(.0,.17,P[:,1])*2;W[:,0]=hip*np.maximum(0,1-h);W[:,16]=hip*(1-abs(h-1));W[:,1]=hip*np.maximum(0,h-1)
ix=np.argsort(-W,1,kind='stable')[:,:4];v=np.take_along_axis(W,ix,1);v/=v.sum(1,keepdims=True);q=np.round(v*255).astype(int);q[:,0]+=255-q.sum(1);A_['top.si']=ix;A_['top.sw']=q
# the trousers under the jacket move with its hem
n2=len(A_['leg.m']);W=np.zeros((n2,25));np.add.at(W,(np.repeat(np.arange(n2),4),A_['leg.si'].ravel()),((A_['leg.sw']&255)/255).ravel());h=ss(.0,.17,A_['leg.m'][:,1]/SC)*2;hip=W[:,[0,1,16]].sum(1);W[:,0]=hip*np.maximum(0,1-h);W[:,16]=hip*(1-abs(h-1));W[:,1]=hip*np.maximum(0,h-1)
ix=np.argsort(-W,1,kind='stable')[:,:4];v=np.take_along_axis(W,ix,1);v/=v.sum(1,keepdims=True);q=np.round(v*255).astype(int);q[:,0]+=255-q.sum(1);A_['leg.si']=ix;A_['leg.sw']=q
# ---- pack again, the same way as pack.py
bufs=[];off=0
for k in KEYS:
    a=A_[k];b=a.reshape(len(a),-1).astype(np.int32);dl=H[k][3]
    if k in('top.si','leg.si'):dl=0
    if dl:b=np.diff(b,axis=0,prepend=0)
    b=(b.T.ravel()&0xffff).astype(np.uint16);by=np.concatenate([(b&255).astype(np.uint8),(b>>8).astype(np.uint8)]).tobytes();H[k]=[off,a.shape[0],int(np.prod(a.shape[1:])),dl];bufs.append(by);off+=len(by)
H['armpit']=1;js=json.dumps(H,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(sys.argv[2],'wb').write(gzip.compress(struct.pack('<I',len(js))+js+b''.join(bufs),9,mtime=0))
