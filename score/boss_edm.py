"""Original 24-bar boss scores. One grid unit is a sixteenth."""
import numpy as np, json, subprocess
from pathlib import Path
D=Path(__file__).resolve().parent
sr=32000
# tonic, tempo, patch, progression, syncopation, four-bar call and response
parts={
'mouth':(38,150,'fractured pulse',[0,1,0,8,5,1,8,7],[0,2,3,6,8,12],
[[12,7,12,13,19,15],[13,12,8,13,20,19],[7,12,15,19,13,12],[20,15,12,8,7,13]]),
'pool':(33,134,'liquid bend',[0,3,10,5,0,8,5,7],[0,3,5,8,10,11,14],
[[12,19,22,15,17,19,12],[15,22,19,24,22,19,17],[10,17,22,20,19,17,15],[17,12,15,19,17,14,12]]),
'court':(35,156,'split supersaw',[0,8,3,10,5,8,7,7],[0,1,4,6,9,12,14],
[[19,15,14,19,24,22,19],[20,15,12,15,20,24,22],[15,19,22,26,24,19,15],[14,17,22,19,17,14,11]]),
'gate':(41,128,'tidal FM bell',[0,10,8,5,0,3,8,7],[0,3,6,7,10,14],
[[12,19,15,14,7,12],[10,17,22,24,19,17],[20,15,12,8,15,20],[17,12,14,15,19,11]])}
def render():
 meta=json.loads((D/'tracks.json').read_text())
 for key,(root,bpm,patch,prog,rhythm,hook) in parts.items():
  rng=np.random.default_rng(root)
  grid=sr*15/bpm
  N=round(grid*384)
  drum,bed,lead=[np.zeros((N,2)) for _ in range(3)]
  duck=np.ones(N)
  sin=np.sin
  def put(bus,pos,x,pan=0):
   start=round(grid*pos)%N
   n=min(N-start,len(x))
   v=x[:,None]*np.array([1-pan,1+pan])
   bus[start:start+n]+=v[:n]
   if n<len(x):bus[:len(x)-n]+=v[n:]
  def note(pos,m,d,v,kind,pan=0):
   t=np.arange(round(d*grid+.065*sr))/sr
   f=440*2**((m-69)/12)
   a=t*2*np.pi*f
   env=np.minimum(t/.006,1)*np.clip((d*grid/sr+.065-t)/.065,0,1)
   if kind=='bass':
    x=sin(a)+.27*sin(2*a+1.4*sin(3*a)*np.exp(-12*t))+.13*sin(3*a)
   elif kind=='pad':
    x=sum(sin(a*i)*np.cos(a*i*.004)/i for i in range(1,6))*np.exp(-2*t)
   elif kind=='arp' or key=='gate':
    x=sin(a+1.7*sin(a*2.003)*np.exp(-11*t))*np.exp(-3*t)+.28*sin(a*.997)
   elif key=='pool':
    a-=2*np.pi*f*.002*(1-np.exp(-49*t))
    x=sin(a+.8*sin(a)*np.exp(-5*t))+.27*sin(2.004*a)+.12*sin(3*a)
   elif key=='court':
    x=sum(sin(a*i)*(.56+.44*np.cos(a*i*.006))/i for i in range(1,7))+.25*sin(a/2)
   else:x=sin(a)+.3*sin(3*a)+.16*sin(5*a)+.27*sin(a*.5)
   put(bed if kind in ('pad','bass') else lead,pos,v*x*env,pan)
  for bar in range(24):
   p=bar*16
   r=prog[bar%8]
   base=root+r
   drop=bar>=16
   gap=8<=bar<12
   build=12<=bar<16
   minor=r in (0,5) or (key=='mouth' and r==7)
   chord=[0,3 if minor else 4,7,14 if minor else 12]
   kicks=[] if gap else ([0] if build else ([0,6,10] if key=='gate' and not drop else [0,4,8,12]))
   if bar==15:kicks=[]
   for j in kicks:
    t=np.arange(10560)/sr
    put(drum,p+j,.78*sin(2*np.pi*(51*t+2.5*(1-np.exp(-55*t))))*np.exp(-13*t))
    i=round((p+j)*grid);duck[i:i+8000]=.26+.74*(1-np.exp(-14*t[:8000]))
   snares=[] if gap else (range(0,13,[4,2,2,1][bar-12]) if build else [8] if key=='gate' else [4,12])
   for j in snares:
    t=np.arange(6200)/sr
    put(drum,p+j,(.6 if build else 1)*(.18*rng.normal(size=len(t))*np.exp(-20*t)+.33*sin(1220*t)*np.exp(-24*t)))
   if not gap and bar!=15:
    for j in ([2,6,9,10,14,15] if drop else [2,6,10,14]):
     t=np.arange(3200)/sr
     put(drum,p+j,.047*np.diff(rng.normal(size=len(t)+1))*np.exp(-40*t),.32 if j%4 else -.32)
   if bar==14:
    t=np.arange(round(grid*29))/(grid*29)
    put(drum,p,.055*t*t*(rng.normal(size=len(t))+sin(800*t+4600*t*t))*np.minimum(1,30*(1-t)))
   for j in ([0] if gap else [0,6,10] if key=='pool' else [0,3,8,11] if key=='court' else [0,6,12]):
    for i,m in enumerate(chord):note(p+j,base+12+m,13 if gap else 1.65 if drop else 2.7,.084,'pad',(-1)**i*.42)
   if not gap and bar!=15:
    for j in ([0,3,6,9,12,14] if key=='pool' else [0,4,7,10,14] if key=='gate' else [0,2,6,8,10,14]):
     note(p+j,base+(12 if j==7 else 0),1.85,.32,'bass')
   if gap or build or drop:
    for j in range(0,12 if bar==15 else 16,2):
     note(p+j,base+24+chord[(j//2+bar)%4],1.4,.12 if gap else .065,'arp',(-1)**(j//2)*.52)
   if bar==15:continue
   for i,j in enumerate(rhythm):
    if gap and i%2:continue
    m=root+12+hook[bar%4][i]
    if bar%8>=4 and i>2:m=root+12+hook[bar%4][-i]
    d=((rhythm+[16])[i+1]-j)*(.88 if drop else .72)
    note(p+j,m,d,.25 if not gap else .14,'lead')
    if drop:note(p+j,m-12,d,.12,'lead',.18)
  lead+=.21*np.roll(lead[:,::-1],round(grid*3),axis=0)
  x=np.tanh(drum+duck[:,None]*(bed+lead))
  x*=min(.83/abs(x).max(),.148/np.mean(x*x)**.5)
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','libvorbis','-q:a','4',str(D/(key+'.ogg'))],input=x.astype('<f4').tobytes(),check=True)
  meta[key].update(tempo=bpm,band='melodic EDM',lead=patch,frames=N)
  print(key,N,flush=True)
 (D/'tracks.json').write_text(json.dumps(meta,indent=2))
if __name__=='__main__':render()
