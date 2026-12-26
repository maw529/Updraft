# turns the autopilot loop in bot.mjs into something a page can ask for one decision per frame
import os,subprocess
r=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(r+'/test/bot.mjs').read()
body=s[s.index("const dt=1/60;let phase=0"):s.index("w.t+=dt;if(k%6==0)")]
open('/tmp/brain.js','w').write("import {clamp,wrapPi,hyp,D2R} from '"+r+"/src/util.js';\nconst lerp2=(a,b,t)=>a+(b-a)*t;const process={env:{}},wantPhotos={};\nwindow.BRAIN=function*(d,w,m){const v=m.v;let log=[];const warn=[];\n"+body+"yield i}}\n")
subprocess.check_call(['npx','esbuild','/tmp/brain.js','--bundle','--format=iife','--outfile=/tmp/brain.out.js','--log-level=warning'],cwd=r)
