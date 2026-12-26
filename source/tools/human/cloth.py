from base import *
from numba import njit
from scipy.spatial import cKDTree
def subdiv(P,Q,keep_smooth=.0):
    """one Catmull-Clark step on quads; returns P2,Q2, boundary aware"""
    n=len(P);Q=np.asarray(Q);E={};fc=P[Q].mean(1)
    ed=np.sort(np.stack([Q,np.roll(Q,-1,1)],-1).reshape(-1,2),1);u,inv,cnt=np.unique(ed,axis=0,return_inverse=True,return_counts=True);inv=inv.reshape(-1,4)
    es=np.zeros((len(u),P.shape[1]))
    for k in range(4):np.add.at(es,inv[:,k],fc)
    em=P[u].mean(1);ep=np.where(cnt[:,None]==2,(em*2+es)/4,em)
    val=np.zeros(n);np.add.at(val,u.ravel(),1);nf=np.zeros(n);Fa=np.zeros_like(P);np.add.at(nf,Q.ravel(),1);np.add.at(Fa,Q.ravel(),np.repeat(fc,4,0));Ra=np.zeros_like(P);np.add.at(Ra,u[:,0],em);np.add.at(Ra,u[:,1],em)
    val=np.maximum(val,1);nf_=np.maximum(nf,1);V=(Fa/nf_[:,None]+2*Ra/val[:,None]+(val[:,None]-3)*P)/val[:,None]
    b=u[cnt==1];bs=np.zeros_like(P);bn=np.zeros(n);np.add.at(bs,b[:,0],P[b[:,1]]);np.add.at(bs,b[:,1],P[b[:,0]]);np.add.at(bn,b.ravel(),1);m=bn>0;V[m]=P[m]*.75+bs[m]/np.maximum(bn[m],1)[:,None]*.25
    P2=np.concatenate([V,ep,fc]);eo=n;fo=n+len(u);a=Q;e=inv+eo;f=np.arange(len(Q))+fo
    Q2=np.concatenate([np.stack([a[:,k],e[:,k],f,e[:,k-1]],1) for k in range(4)]);return P2,Q2
def normals(P,Q):
    N=np.zeros_like(P);n=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]])
    for k in range(4):np.add.at(N,Q[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
def compact(Q):
    u,i=np.unique(Q,return_inverse=True);return u,i.reshape(Q.shape)
@njit(cache=True)
def solve(x,v,w,E,L,K,n_it,dt,g,cp,cn,ce,fr,damp):
    p=x.copy()
    for i in range(len(x)):
        if w[i]>0:
            v[i]*=damp;v[i,1]-=g*dt
            p[i]=x[i]+v[i]*dt
    for it in range(n_it):
        for c in range(len(E)):
            a=E[c,0];b=E[c,1];d0=p[a,0]-p[b,0];d1=p[a,1]-p[b,1];d2=p[a,2]-p[b,2];l=(d0*d0+d1*d1+d2*d2)**.5+1e-9;s=w[a]+w[b]
            if s==0:continue
            k=K[c]
            if k<0:  # bending: only resists getting closer
                k=-k
            q=k*(l-L[c])/(l*s)
            p[a,0]-=w[a]*q*d0;p[a,1]-=w[a]*q*d1;p[a,2]-=w[a]*q*d2;p[b,0]+=w[b]*q*d0;p[b,1]+=w[b]*q*d1;p[b,2]+=w[b]*q*d2
        for i in range(len(x)):
            if w[i]==0:continue
            h=(p[i,0]-cp[i,0])*cn[i,0]+(p[i,1]-cp[i,1])*cn[i,1]+(p[i,2]-cp[i,2])*cn[i,2]-ce[i]
            if h<0:
                for k in range(3):p[i,k]-=h*cn[i,k]
                # friction
                for k in range(3):
                    p[i,k]+=(x[i,k]-p[i,k]-((x[i,0]-p[i,0])*cn[i,0]+(x[i,1]-p[i,1])*cn[i,1]+(x[i,2]-p[i,2])*cn[i,2])*cn[i,k])*fr
    for i in range(len(x)):
        for k in range(3):
            v[i,k]=(p[i,k]-x[i,k])/dt;x[i,k]=p[i,k]
def cons(Q):
    e1=np.stack([Q,np.roll(Q,-1,1)],-1).reshape(-1,2);e1=np.unique(np.sort(e1,1),axis=0);dg=np.concatenate([Q[:,[0,2]],Q[:,[1,3]]])
    # bend: vertices two edges apart along strips
    nb={}
    ed=np.sort(np.stack([Q,np.roll(Q,-1,1)],-1).reshape(-1,2),1);u,inv=np.unique(ed,axis=0,return_inverse=True);inv=inv.reshape(-1,4)
    B=[];of={}
    for f in range(len(Q)):
        for k in range(4):
            e=inv[f,k];a,b=Q[f,k],Q[f,(k+1)%4];oa,ob=Q[f,(k+3)%4],Q[f,(k+2)%4]  # opposite of a, b across this quad
            if e in of:
                g=of[e];B.append((oa,g[a]));B.append((ob,g[b]))
            else:of[e]={a:oa,b:ob}
    return e1,dg,np.array(B)
def simulate(rest,Q,x0,body,bodyN,pin=None,bend=.03,steps=260,g=4.,gap=.002,shear=.25,hem=None,seed=1,fr=.35,noise=.003,mass_pin=None,log=0):
    e1,dg,bd=cons(Q);L=lambda e:np.linalg.norm(rest[e[:,0]]-rest[e[:,1]],axis=1)
    E=np.concatenate([e1,dg,bd]);LL=np.concatenate([L(e1),L(dg),L(bd)]);K=np.concatenate([np.full(len(e1),.95),np.full(len(dg),shear),np.full(len(bd),bend)])
    if hem is not None:LL=LL*hem(E,LL)
    r=np.random.default_rng(seed);o=r.permutation(len(E));E=E[o];LL=LL[o];K=K[o]
    x=x0+r.normal(0,noise,x0.shape);v=np.zeros_like(x);w=np.ones(len(x))
    if pin is not None:w[pin]=0;x[pin]=x0[pin]
    t=cKDTree(body)
    for s in range(steps):
        if s%4==0:
            d,i=t.query(x,k=3);ww=1/(d+1e-4);ww/=ww.sum(1,keepdims=True);cn=(bodyN[i]*ww[...,None]).sum(1);cn/=np.linalg.norm(cn,axis=1)[:,None];cp=(body[i]*ww[...,None]).sum(1)
        solve(x,v,w,E,LL,K,14,1/60,g,cp,cn,np.broadcast_to(np.asarray(gap,float),(len(x),)).copy(),fr,.97 if s<steps*.7 else .9)
    return x
