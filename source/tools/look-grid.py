import sys,glob
from PIL import Image
o,c,w,h,*f=sys.argv[1:];c,w,h=int(c),int(w),int(h);f=sorted(sum([glob.glob(x) for x in f],[]));W=Image.new('RGB',(c*w,h*((len(f)+c-1)//c)))
for i,p in enumerate(f):W.paste(Image.open(p).resize((w,h)),((i%c)*w,(i//c)*h))
W.save(o,quality=88)
