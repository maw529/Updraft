from cloth import *;import struct,sys,time
from concurrent.futures import ProcessPoolExecutor
V,UV,F,FT,G=load();N0=len(V)
E_='expression/units/caucasian/'
def comb(d):
    o=0
    for k,w in d.items():
        for n in((k.replace('*','l'),k.replace('*','r')) if k.startswith('*') or '/*' in k else (k,)):o=o+w*tgt(n)
    return o
u_=lambda s,m,w:f'macrodetails/universal-{s}-young-{m}-{w}'
BASE={'m':person('male',.30),'f':person('female',.10)}
BUILD={s:{'slim':.55*tgt(u_(n,'averagemuscle','minweight'))+.2*tgt(u_(n,'minmuscle','averageweight')),'broad':.42*tgt(u_(n,'averagemuscle','maxweight'))+.55*tgt(u_(n,'maxmuscle','averageweight'))} for s,n in(('m','male'),('f','female'))}
FACE={'oval':{'head/head-oval':.6},'round':{'head/head-round':.75,'head/head-fat-incr':.35},'square':{'head/head-square':.75,'chin/chin-width-incr':.35},'heart':{'head/head-invertedtriangular':.7,'chin/chin-width-decr':.2},'long':{'head/head-rectangular':.5,'head/head-scale-vert-incr':.22},
 'button':{'nose/nose-scale-vert-decr':.45,'nose/nose-point-up':.55,'nose/nose-hump-decr':.35,'nose/nose-scale-depth-decr':.15},'broad':{'nose/nose-scale-horiz-incr':.55,'nose/nose-nostrils-width-incr':.45,'nose/nose-point-width-incr':.4},'longn':{'nose/nose-scale-vert-incr':.5,'nose/nose-hump-incr':.45,'nose/nose-volume-incr':.25},'straight':{'nose/nose-width2-decr':.2},
 'full':{'mouth/mouth-upperlip-volume-incr':.6,'mouth/mouth-lowerlip-volume-incr':.6,'mouth/mouth-upperlip-height-incr':.45,'mouth/mouth-lowerlip-height-incr':.45},'thin':{'mouth/mouth-upperlip-volume-decr':.6,'mouth/mouth-lowerlip-volume-decr':.5,'mouth/mouth-upperlip-height-decr':.4,'mouth/mouth-scale-horiz-incr':.2},
 'old':{'head/head-age-incr':.6,'eyes/*-eye-bag-incr':.4,'mouth/mouth-laugh-lines-in':.4},'blink':{E_+'eye-left-closure':1.,E_+'eye-right-closure':1.},'smile':{E_+'mouth-corner-puller':.85,E_+'eye-left-slit':.2,E_+'eye-right-slit':.2,'cheek/*-cheek-trans-up':.4,'cheek/*-cheek-volume-incr':.25,E_+'eyebrows-left-up':.12,E_+'eyebrows-right-up':.12},'focus':{E_+'eye-left-slit':.6,E_+'eye-right-slit':.6,E_+'eyebrows-left-down':.35,E_+'eyebrows-right-down':.35}}
FACE={k:comb(v) for k,v in FACE.items()}
# ------------------------------------------------ skeleton
JN={'hips':'pelvis','neck':'neck','head':'head-2'}
def cube(P,n):return P[np.unique([F[k] for k in range(len(F)) if G[k]=='joint-'+n])].mean(0)
gn=set(G)
def joints(P):
    hip=(cube(P,'l-upper-leg')+cube(P,'r-upper-leg'))/2;o=hip+[0,.05,0];o[0]=0
    J=[o,o+[0,.08,0],cube(P,'neck'),cube(P,'head')]
    for s in 'lr':J+=[cube(P,f'{s}-shoulder'),cube(P,f'{s}-elbow'),cube(P,f'{s}-hand')]
    for s in 'lr':J+=[cube(P,f'{s}-upper-leg'),cube(P,f'{s}-knee'),cube(P,f'{s}-ankle')]
    return np.array(J)
print(sorted(g for g in gn if g.startswith('joint-') and not 'toe' in g and not 'finger' in g)[:60])
W0=json.load(open(R+'rigs/standard/weights.default.json'))['weights'];W=np.zeros((N0,20))
def jof(b):
    s=0 if b.endswith('.L') else 1;n=b.split('.')[0]
    if n in('root','spine05') or n.startswith('pelvis'):return [(0,1)]
    if n in('spine04',):return [(0,.35),(1,.65)]
    if n.startswith('spine') or n in('clavicle','breast'):return [(1,1)]
    if n=='shoulder01':return [(1,.8),(4+3*s,.2)]
    if n=='neck01':return [(1,.6),(2,.4)]
    if n=='neck02':return [(2,1)]
    if n=='neck03':return [(2,.45),(3,.55)]
    if n.startswith('upperarm'):return [(4+3*s,1)]
    if n.startswith('lowerarm'):return [(5+3*s,1)]
    if n=='wrist' or n.startswith('finger') or n.startswith('metacarpal'):return [(6+3*s,1)]
    if n.startswith('upperleg'):return [(10+3*s,1)]
    if n.startswith('lowerleg'):return [(11+3*s,1)]
    if n.startswith('foot') or n.startswith('toe'):return [(12+3*s,1)]
    return [(3,1)]
HB={}
for b,l in W0.items():
    a=np.array(l) if len(l) else np.zeros((0,2));ix=a[:,0].astype(int)
    for j,w in jof(b):W[ix,j]+=a[:,1]*w
    if b.startswith(('finger','wrist','metacarpal')):HB[b]=(ix,a[:,1])
W/=np.maximum(W.sum(1),1e-9)[:,None]
PAR={1:(0,16),4:(1,17),7:(1,18),5:(4,19),8:(7,20),10:(0,21),13:(0,22),11:(10,23),14:(13,24)}
W=np.concatenate([W[:,:16],np.zeros((len(W),9))],1)
def halves(w):
    w=w.copy()
    for c,(p,h) in PAR.items():m=np.minimum(w[:,p],w[:,c]);w[:,p]-=m;w[:,c]-=m;w[:,h]+=2*m
    ix=np.argsort(-w,1)[:,:4];v=np.take_along_axis(w,ix,1);v/=v.sum(1,keepdims=True);q=np.round(v*255).astype(int);q[:,0]+=255-q.sum(1);return ix.astype(np.uint8),q.astype(np.uint8)
def smoothw(w,Q,n):
    for _ in range(n):
        a=np.zeros_like(w);c=np.zeros(len(w))
        for k in range(4):np.add.at(a,Q[:,k],w[Q[:,k-1]]+w[Q[:,(k+1)%4]]);np.add.at(c,Q[:,k],2)
        w=.5*w+.5*a/c[:,None]
    return w
Qt0=np.array([F[k] for k in range(len(F)) if G[k]=='helper-tights']);print('tights weighted',(W[np.unique(Qt0)].sum(1)>.5).mean())
P0={s:(V+BASE[s])*.1 for s in 'mf'};J0={s:joints(P0[s]) for s in 'mf'}
for s in 'mf':print(s,J0[s].round(3).tolist(),'floor',P0[s][:13380,1].min(),'top',P0[s][:13380,1].max())
def loops(Q):
    ed=np.sort(np.stack([Q,np.roll(Q,-1,1)],-1).reshape(-1,2),1);u,c=np.unique(ed,axis=0,return_counts=True);return np.unique(u[c==1])
def garment(a):
    kind,s,sty=a;P=P0[s];J=J0[s];cm=P0['m'][Qt0].mean(1);Jm=J0['m'];hipy=Jm[0,1]
    ank=Jm[12,1]
    sel={'top':cm[:,1]>hipy+.045,'leg':(cm[:,1]<hipy+.06)&(cm[:,1]>ank+.075)&(np.abs(cm[:,0])<.3)}[kind]
    ut,Q0=compact(Qt0[sel]);p=P[ut];w=W[ut];lin=np.concatenate([p,w]+[(d[ut]*.1) for d in (BUILD[s]['slim'],BUILD[s]['broad'])],1)
    A1,Q1=subdiv(lin,Q0);A2,Q2=subdiv(A1,Q1);p2=A2[:,:3];n2=normals(p2,Q2)
    uf,Qf=compact(Qt0);b1,q1=subdiv(P[uf],Qf);b2,q2=subdiv(b1,q1);bn=normals(b2,q2)
    # the skin under the cloth, smoothed so that no anatomy shows through
    for _ in range(90 if kind=='top' else 40):
        a_=np.zeros_like(b2);c=np.zeros(len(b2))
        for k in range(4):np.add.at(a_,q2[:,k],b2[q2[:,k-1]]+b2[q2[:,(k+1)%4]]);np.add.at(c,q2[:,k],2)
        b2=b2+.5*(a_/c[:,None]-b2)
    bn=normals(b2,q2);hy=J[0,1];b0=A2;keep=b1;gp=np.full(len(p2),.0095);Lb=loops(Q2);pb=p2[Lb]
    if kind=='top':
        arm=np.maximum(np.maximum(A2[:,3+4:3+7].sum(1),A2[:,3+7:3+10].sum(1)),0);arm=np.clip(arm*1.2-.1,0,1);ease=.013+.004*arm;gp=.0105+.015*np.clip((hy+.16-p2[:,1])/.06,0,1)*(1-arm);rest=p2+n2*ease[:,None]
        for q,(a0,a1) in enumerate(((4,5),(7,8))):  # sleeves cut longer than the arm
            for (i,j) in((a0,a1),(a1,a1+1)):
                pass
            d=J[a1+1]-J[a0];l=np.linalg.norm(d);d/=l;t=((p2-J[a0])@d);side=(p2[:,0]*np.sign(J[a0,0])>0);rest+=(np.where(side,np.clip(t,0,l),0)*arm*.115)[:,None]*d
        tor=1-arm;rest[:,1]+=-(np.clip(J[4,1]-p2[:,1],0,1)*tor*.12)
        hem=pb[:,1]<hy+.09;cuff=np.abs(pb[:,0])>.3;x0=p2+n2*.006;tgtb=p2[Lb]+n2[Lb]*np.where(hem,.019,np.where(cuff,.007,.004))[:,None];tgtb[hem,1]=hy+.035
    else:
        ease=np.interp(p2[:,1],[J[12,1],J[11,1],J[10,1]],[.016,.015,.012]);rest=p2+n2*ease[:,None];l=J[10,1]-J[12,1];rest[:,1]-=np.clip(J[10,1]+.02-p2[:,1],0,l)*.085
        x0=p2+n2*.006;wa=pb[:,1]>hy-.05;tgtb=p2[Lb]+n2[Lb]*np.where(wa,.005,.012)[:,None];tgtb[wa,1]=hy+.058;tgtb[~wa,1]=J[12,1]+.07
    x0[Lb]=tgtb;x=simulate(rest,Q2,x0,b2,bn,pin=Lb,bend=.10,steps=200,g=2.0,gap=gp,seed=3 if s=='m' else 5,noise=.0025)
    for _ in range(2):  # take the last roughness out
        a_=np.zeros_like(x);c=np.zeros(len(x))
        for k in range(4):np.add.at(a_,Q2[:,k],x[Q2[:,k-1]]+x[Q2[:,(k+1)%4]]);np.add.at(c,Q2[:,k],2)
        f=a_/c[:,None];f[Lb]=x[Lb];x=x+.4*(f-x)
    return dict(kind=kind,s=s,x=x,Q1=Q1,Q2=Q2,w=smoothw(A2[:,3:3+25],Q2,6),slim=A2[:,28:31],broad=A2[:,31:34],n1=len(A1))
if __name__=='__main__':
    t=time.time()
    with ProcessPoolExecutor(4) as ex:Gm=list(ex.map(garment,[('top','m','a'),('leg','m','a'),('top','f','a'),('leg','f','a')]))
    import pickle;pickle.dump(Gm,open('garm.pkl','wb'));print('sim',time.time()-t,[len(g['x']) for g in Gm])
    ms=[]
    for i,s in enumerate('mf'):
        o=np.array([i*1.1-.55,0,0]);ms.append((P0[s]+o,tri([F[k] for k in range(len(F)) if G[k]=='body']),'#c99073',{'r':.5}))
        for g in Gm:
            if g['s']==s:ms.append((g['x']+o,tri(g['Q2'].tolist()),'#5a4030' if g['kind']=='top' else '#3b5560',{'r':.5}))
    dump(ms,'m.json')
