# Heads of the story's cast, for their portraits: who they are and three faces each (everyday, pleased, worried).
# python3 cast.py out.json   needs the MakeHuman targets (base.py) and headq.npy, like pack.py. The game itself does not load these.
from base import *;import sys,base64
V,UV,F,FT,G=load();hq=np.load(os.environ.get('HEADQ','headq.npy'));uh=np.unique(hq);ul=np.unique([F[k] for k in range(len(F)) if 'eyelash' in G[k]]);E_='expression/units/caucasian/'
B={'m':(V+person('male',.30))*.1,'f':(V+person('female',.10))*.1}
def eye(P):
    o=[]
    for n in('helper-l-eye','helper-r-eye'):
        p=P[np.unique([F[k] for k in range(len(F)) if G[k]==n])];o.append(((p.min(0)+p.max(0))/2,np.ptp(p,0).max()/2))
    return o
EB={s:eye(B[s]) for s in B}
def lr(d):
    o={}
    for k,v in d.items():
        if '*' in k:o[k.replace('*','l')]=v;o[k.replace('*','r')]=v
        elif k.startswith('x:'):
            for s in('left','right'):o[E_+k[2:].replace('#',s)]=v
        else:o[k]=v
    return o
ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
# sex, how old (0 young, 1 old), how much of a child, descent (caucasian, african, asian), build (muscle, weight), features
C={
 'pip':('f',0,.42,(0,1,0),(0,.1),{'cheek/*-cheek-volume-incr':.5,'eyes/*-eye-scale-incr':.45,'nose/nose-scale-vert-decr':.2,'ears/*-ear-wing-incr':.7,'mouth/mouth-scale-horiz-incr':.15,'chin/chin-width-decr':.2}),
 'marlow':('m',.95,0,(1,0,0),(-.3,-.25),{'nose/nose-scale-vert-incr':.35,'nose/nose-hump-incr':.5,'nose/nose-volume-incr':.55,'nose/nose-point-down':.3,'head/head-rectangular':.35,'eyes/*-eye-bag-incr':.8,'eyes/*-eye-eyefold-down':.6,'eyes/*-eye-corner2-down':.45,'cheek/*-cheek-trans-down':.6,'ears/*-ear-scale-incr':.6,'ears/*-ear-lobe-incr':.6,'mouth/mouth-laugh-lines-in':.8,'neck/neck-double-incr':.3,'forehead/forehead-scale-vert-incr':.3}),
 'juno':('f',.18,0,(.45,.2,.35),(.35,-.15),{'cheek/*-cheek-bones-incr':.75,'chin/chin-prominent-incr':.35,'chin/chin-width-incr':.2,'nose/nose-hump-incr':.25,'nose/nose-scale-vert-incr':.1,'eyes/*-eye-height2-decr':.35,'eyes/*-eye-corner2-up':.4,'mouth/mouth-scale-horiz-incr':.25,'mouth/mouth-lowerlip-volume-incr':.3}),
 'baxter':('m',.8,0,(0,1,0),(.35,.75),{'head/head-fat-incr':.35,'nose/nose-scale-horiz-incr':.5,'nose/nose-volume-incr':.35,'cheek/*-cheek-volume-incr':.6,'eyes/*-eye-bag-incr':.6,'eyes/*-eye-corner2-down':.35,'ears/*-ear-scale-incr':.3,'mouth/mouth-laugh-lines-in':.6}),
 'odile':('f',.72,0,(1,0,0),(-.1,-.25),{'cheek/*-cheek-bones-incr':.55,'nose/nose-scale-vert-incr':.22,'nose/nose-hump-incr':.25,'nose/nose-point-width-decr':.3,'head/head-oval':.5,'eyes/*-eye-corner2-down':.18,'mouth/mouth-laugh-lines-in':.4,'chin/chin-height-incr':.15,'mouth/mouth-scale-horiz-incr':.2}),
 'vane':('f',1.0,0,(.45,.3,.25),(-.35,-.75),{'head/head-invertedtriangular':.45,'cheek/*-cheek-bones-incr':.8,'cheek/*-cheek-inner-decr':.5,'eyes/*-eye-scale-incr':.4,'nose/nose-hump-incr':.35,'nose/nose-point-up':.15,'nose/nose-scale-vert-incr':.15,'chin/chin-prominent-incr':.45,'mouth/mouth-laugh-lines-in':.7,'mouth/mouth-scale-horiz-incr':.45,'ears/*-ear-wing-incr':.4}),
 'osprey':('m',.5,0,(.55,.0,.45),(.4,-.1),{'head/head-square':.6,'chin/chin-width-incr':.45,'chin/chin-prominent-incr':.35,'chin/chin-cleft-incr':.8,'nose/nose-greek-incr':.5,'nose/nose-hump-incr':.35,'nose/nose-scale-vert-incr':.2,'cheek/*-cheek-bones-incr':.8,'cheek/*-cheek-inner-decr':.45,'eyes/*-eye-height2-decr':.35,'mouth/mouth-angles-down':.25,'eyebrows/eyebrows-trans-down':.25}),
 'magpie':('f',0,0,(.05,0,.95),(.1,-.2),{'head/head-triangular':.0,'chin/chin-triangle':.4,'cheek/*-cheek-bones-incr':.3,'nose/nose-scale-vert-decr':.15,'nose/nose-point-up':.25,'eyes/*-eye-corner2-up':.45,'mouth/mouth-cupidsbow-incr':.4,'eyes/*-eye-scale-incr':.15}),
 'drake':('m',.9,0,(1,0,0),(.05,-.45),{'head/head-rectangular':.6,'head/head-scale-vert-incr':.15,'nose/nose-scale-vert-incr':.45,'nose/nose-hump-incr':.55,'nose/nose-point-width-decr':.3,'cheek/*-cheek-inner-decr':.55,'cheek/*-cheek-bones-incr':.55,'eyes/*-eye-bag-incr':.5,'eyes/*-eye-eyefold-down':.35,'eyebrows/eyebrows-trans-down':.3,'forehead/forehead-scale-vert-incr':.25,'ears/*-ear-scale-incr':.35}),
 'lark':('f',0,.08,(.15,.5,.35),(0,.12),{'head/head-round':.45,'cheek/*-cheek-volume-incr':.55,'eyes/*-eye-scale-incr':.3,'nose/nose-point-up':.3,'nose/nose-scale-vert-decr':.2,'mouth/mouth-scale-horiz-incr':.4,'mouth/mouth-dimples-in':1.}),
 'rook':('m',.22,0,(0,1,0),(.45,-.1),{'head/head-oval':.4,'cheek/*-cheek-bones-incr':.4,'nose/nose-scale-horiz-incr':.15,'eyes/*-eye-height2-decr':.45,'eyes/*-eye-eyefold-down':.4,'chin/chin-prominent-incr':.25}),
}
# the six pilots of the club, for pack.py: the game's own models use these, with the choices from the creator on top
PILOT={
 'wren':('f',.05,.06,(.95,0,.05),(0,-.1),{'nose/nose-point-up':.35,'nose/nose-scale-vert-decr':.15,'cheek/*-cheek-bones-incr':.3,'eyes/*-eye-scale-incr':.22,'chin/chin-width-decr':.2,'mouth/mouth-scale-horiz-incr':.12}),
 'finch':('m',.02,0,(.35,.6,.05),(.1,-.25),{'cheek/*-cheek-bones-incr':.4,'eyes/*-eye-scale-incr':.1,'chin/chin-prominent-incr':.15,'nose/nose-scale-horiz-decr':.15}),
 'heron':('f',.12,0,(.85,0,.15),(.15,-.15),{'head/head-oval':.25,'cheek/*-cheek-bones-incr':.5,'nose/nose-scale-vert-incr':.1,'chin/chin-height-incr':.1,'mouth/mouth-scale-horiz-incr':.15,'eyes/*-eye-corner2-up':.15}),
 'puffin':('m',.12,.04,(.15,0,.85),(.1,.5),{'head/head-round':.3,'cheek/*-cheek-volume-incr':.4,'nose/nose-scale-vert-decr':.1,'ears/*-ear-wing-incr':.3}),
 'kestrel':('m',.42,0,(0,1,0),(.45,-.15),{'chin/chin-width-incr':.25,'cheek/*-cheek-bones-incr':.6,'cheek/*-cheek-inner-decr':.25,'chin/chin-prominent-incr':.2,'eyes/*-eye-height2-decr':.2}),
 'pelican':('m',.68,0,(1,0,0),(.1,.45),{'nose/nose-volume-incr':.5,'nose/nose-scale-vert-incr':.2,'eyes/*-eye-bag-incr':.5,'eyes/*-eye-eyefold-down':.35,'cheek/*-cheek-volume-incr':.3,'ears/*-ear-scale-incr':.35,'mouth/mouth-laugh-lines-in':.5}),
}
def ex(smile=0,cheek=0,slit=0,up=0,inner=0,down=0,outer=0,wide=0,dep=0,press=0,purse=0,elev=0,part=0,L=None):
    d={'x:mouth-corner-puller':smile,'cheek/*-cheek-trans-up':cheek,'cheek/*-cheek-volume-incr':cheek*.5,'x:eye-#-slit':slit,'x:eyebrows-#-up':up,'x:eyebrows-#-inner-up':inner,'x:eyebrows-#-down':down,'x:eyebrows-#-extern-up':outer,'x:eye-#-opened-up':wide,'x:mouth-depression':dep,'x:mouth-compression':press,'x:mouth-pursing':purse,'x:mouth-elevation':elev,'x:mouth-part-later':part}
    d={k:v for k,v in d.items() if v};d=lr(d)
    if L:
        for k,v in L.items():d[k if '/' in k else E_+k]=d.get(k if '/' in k else E_+k,0)+v
    return d
M={ # everyday, pleased, worried
 'pip':(ex(smile=.45,cheek=.2,up=.25,wide=.2),ex(smile=1.05,cheek=.7,up=.45,slit=.15),ex(inner=.9,wide=.45,dep=.35,purse=.15)),
 'marlow':(ex(smile=.35,cheek=.15,inner=.25),ex(smile=.8,cheek=.55,slit=.35,up=.1),ex(inner=.95,dep=.3,press=.2)),
 'juno':(ex(smile=.18,down=.12,L={'eyebrows-left-up':.45,'mouth-corner-puller':.0}),ex(smile=.8,cheek=.45,slit=.2),ex(inner=.55,press=.45,down=.1)),
 'baxter':(ex(smile=.35,cheek=.2),ex(smile=.95,cheek=.7,slit=.4),ex(inner=.95,dep=.3)),
 'odile':(ex(smile=.4,cheek=.15),ex(smile=.8,cheek=.45,slit=.25,up=.15),ex(inner=.75,press=.35)),
 'vane':(ex(smile=.55,cheek=.3,up=.3,wide=.15),ex(smile=1.1,cheek=.75,slit=.2,up=.4),ex(inner=.8,wide=.2,press=.3)),
 'osprey':(ex(L={'eyebrows-right-up':.35,'mouth-elevation':.15},press=.15),ex(smile=.5,cheek=.25,L={'eyebrows-right-up':.35}),ex(inner=.7,press=.4,wide=.2)),
 'magpie':(ex(smile=.55,cheek=.25,outer=.3,L={'eyebrows-left-up':.5}),ex(smile=1.15,cheek=.7,slit=.35,outer=.4),ex(inner=.85,wide=.5,dep=.25)),
 'drake':(ex(down=.15,press=.1),ex(smile=.55,cheek=.35,slit=.2),ex(inner=.7,press=.3)),
 'lark':(ex(smile=.7,cheek=.4,up=.3,wide=.15),ex(smile=1.2,cheek=.85,slit=.3,up=.35),ex(inner=.95,wide=.4,dep=.3)),
 'rook':(ex(slit=.15),ex(smile=.4,cheek=.2,slit=.2),ex(inner=.45,down=.1,press=.2)),
}
u_=lambda n,a,m,w:f'macrodetails/universal-{n}-{a}-{m}-{w}'
def make(id,raw=False):
    s,old,ch,eth,(mu,wt),ft=(C.get(id) or PILOT[id]);n={'m':'male','f':'female'}[s];AG=[('young',(1-old)*(1-ch)),('old',old*(1-ch)),('child',ch)]
    d=0
    for e,w in zip(('caucasian','african','asian'),eth):
        for a,k in AG:
            if w*k:d=d+w*k*tgt(f'macrodetails/{e}-{n}-{a}')
    for a,k in AG:
        if not k:continue
        if mu:d=d+k*abs(mu)*tgt(u_(n,a,'maxmuscle' if mu>0 else 'minmuscle','averageweight'))
        if wt:d=d+k*abs(wt)*tgt(u_(n,a,'averagemuscle','maxweight' if wt>0 else 'minweight'))
    for k,w in lr(ft).items():
        if w:d=d+w*tgt(k)
    out=[]
    for m in ([{}] if raw else M[id]):
        P=(V+d)*.1
        def al(P):e=eye(P);return P+((EB[s][0][0]+EB[s][1][0])-(e[0][0]+e[1][0]))/2
        P=al(P);X=P+sum(w*tgt(k) for k,w in m.items())*.1 if m else P;D=X-B[s];y=B[s][:,1];chin=.60
        D=D*ss(chin-.035,chin+.025,y)[:,None];X=B[s]+D;e=eye(P)
        if raw:return s,D,[(e[i][0]-EB[s][i][0]) for i in(0,1)]
        # the face mesh is mirrored and turned to look along -z
        b=lambda i:base64.b64encode((D[i]*[-1,1,-1]).astype('<f4').tobytes()).decode()
        out.append(dict(head=b(uh),lash=b(ul),eyes=[dict(d=((e[i][0]-EB[s][i][0])*[-1,1,-1]).round(5).tolist(),k=float(e[i][1]/EB[s][i][1])) for i in(0,1)]))
    return out
if __name__=='__main__':
    ids=sys.argv[2:] or list(C);R_={k:make(k) for k in ids};json.dump(R_,open(sys.argv[1],'w'));print({k:[round(q['eyes'][0]['k'],2) for q in v] for k,v in R_.items()},'chin check',B['m'][uh][:,1].min().round(3),B['m'][uh][:,1].max().round(3))
