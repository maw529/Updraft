import numpy as np,gzip,os,json
R='/tmp/mh/a/anny/data/mpfb2/';T=R+'targets/'
def load():
    V=[];UV=[];F=[];FT=[];G=[];g='';M=[]
    for l in open(R+'3dobjs/base.obj'):
        p=l.split()
        if not p:continue
        if p[0]=='v':V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt':UV.append([float(x) for x in p[1:3]])
        elif p[0]=='g':g=p[1]
        elif p[0]=='f':
            q=[x.split('/') for x in p[1:]];F.append([int(x[0])-1 for x in q]);FT.append([int(x[1])-1 for x in q]);G.append(g)
    return np.array(V),np.array(UV),F,FT,np.array(G)
_c={}
def tgt(n,N=19158):
    if n in _c:return _c[n]
    d=np.zeros((N,3));p=T+n+'.target.gz'
    for l in gzip.open(p,'rt'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();d[int(a[0])]=[float(x) for x in a[1:4]]
    _c[n]=d;return d
def tri(F):
    o=[]
    for f in F:o+=[f[0],f[1],f[2],f[0],f[2],f[3]] if len(f)==4 else list(f)
    return o
def dump(ms,f):
    json.dump([dict(P=np.round(m[0],5).ravel().tolist(),I=[int(i) for i in m[1]],c=m[2],**(m[3] if len(m)>3 else {})) for m in ms],open(f,'w'))
def person(sex,mus=0.,eth=(.5,.25,.25),wt=0.,prop=.5,ex={}):
    d=0
    for e,w in zip(('caucasian','african','asian'),eth):d=d+w*tgt(f'macrodetails/{e}-{sex}-young')
    u=lambda m,w:tgt(f'macrodetails/universal-{sex}-young-{m}-{w}')
    if mus>0:d=d+mus*u('maxmuscle','averageweight')
    if mus<0:d=d-mus*u('minmuscle','averageweight')
    if wt>0:d=d+wt*u('averagemuscle','maxweight')
    if wt<0:d=d-wt*u('averagemuscle','minweight')
    d=d+prop*tgt(f'macrodetails/proportions/{sex}-young-averagemuscle-averageweight-idealproportions')
    for k,w in ex.items():d=d+w*tgt(k)
    return d
