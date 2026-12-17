"""Original score for Fragments of Memory. Python 3, numpy, ffmpeg with libvorbis.
Run from any directory. The two hook strings are diatonic degrees, 0 is
below the tonic, 8 is the octave, and a/b/c/d continue above it.
Time is in sixteenths. Write releases back across the loop boundary.
"""
from pathlib import Path
import json,subprocess,numpy as np
from functools import lru_cache
D=Path(__file__).parent
# cue | title | tonic bpm mode band lead | harmony | call | answer
book="""title|An Empty Setting|62 104 M air bell|16452541|13586953|245a9865
mine|Three Knocks Below|57 92 n shaft reed|14612157|15123754|63012432
rescue|The Cart in the Dark|59 123 d sneaking pick|14217451|30345632|62145781
mouth|Fault Line|50 158 p drive brass|12164251|18123542|65423108
clover|Dew on the Rails|65 129 M skip flute|14513625|35682563|94867521
home|Where the Chimneys Lean|60 111 M swing reed|16342551|53126875|64239751
clinic|Stitch by Stitch|65 80 L air bell|14231651|35896753|24316521
inn|A Table by the Fire|58 106 M swing pick|12646325|31565392|64873521
forge|Tongs in Time|57 117 d shaft mallet|14713541|15145362|73624853
orchard|Pocketful of Sunshine|62 134 L skip pick|12516425|35865942|368b9a65
market|Under Green Awnings|67 115 M swing mallet|14632541|53618592|4a865321
thaw|The First New Fruit|67 123 L skip flute|14253651|53618592|689a9423
pine|White Needles|64 119 d air bell|16347521|85327562|49531876
hill|A Voice in the Snow|59 89 n air flute|64157341|85324103|56897531
dig|Boots in the Clay|55 127 d shaft brass|14736151|13541602|67523541
pool|Break the Levee|57 164 d drive reed|17146425|18156320|51387245
king|No Torches|54 99 p sneaking reed|12167421|10254321|71564230
bramble|Thorn and Thread|60 139 n skip mallet|61427351|61437825|53429163
walls|Stand the Watch|58 132 d march brass|14513741|15317568|42135897
ruin|A Crown in Dust|58 83 n air reed|16473541|15317032|68534201
keep|Footsteps in Iron|55 146 p march pick|12617521|11538562|72843521
court|The Split Standard|59 172 n drive brass|16124751|15832675|8b935421
willow|Reeds at Dusk|63 116 M skip reed|13642541|35269586|53142731
mill|A Ferry at Rest|58 91 d swing flute|14716541|65321358|49327531
flow|Water Under the Boards|58 113 M swing reed|14632551|65321358|9a536821
marsh|Half-Sunken Signs|57 106 d sneaking mallet|17462651|30546312|56142703
sluice|A Locked Current|53 100 p shaft bell|16217421|15024563|71625132
gate|The Anchor Wakes|53 151 n drive brass|14761251|15028653|73a65421
river|Downstream Again|60 102 M air flute|46152541|15028653|8a935621
ferry|Beyond the Last Pier|65 128 M march flute|16453251|13586953|a98c5786
ending|The Riverlands|62 96 L air brass|14625341|13586953|8a956321"""
modes=dict(M=[0,2,4,5,7,9,11],n=[0,2,3,5,7,8,10],d=[0,2,3,5,7,9,10],p=[0,1,3,5,7,8,10],L=[0,2,4,6,7,9,11])
# melodic entrances over two bars, kick, snare, bass, offbeat backing
parts={
'air':([0,6,9,14,16,19,24,28],[0,10],[12],[0,10],[2,10]),
'shaft':([0,3,4,10,13,18,22,26],[0,3,10],[4,12],[0,3,8,14],[6,11,14]),
'sneaking':([2,5,7,10,16,22,25,29],[0,7,9],[5,12],[0,6,9,13],[3,10]),
'skip':([0,3,6,7,12,18,22,25],[0,6,10],[4,12],[0,6,8,11,14],[2,7,10,14]),
'swing':([0,3,7,11,16,19,22,28],[0,7,10],[4,12],[0,7,10],[3,6,11,15]),
'march':([0,4,6,9,14,16,22,26],[0,8,11],[4,7,12,15],[0,4,8,14],[2,6,10,14]),
'drive':([0,2,3,6,10,15,17,22],[0,3,6,8,14],[4,12],[0,3,6,8,10,12,15],[2,5,9,13])}
sr=32000
pi=np.pi
@lru_cache(maxsize=450)
def wave(v,n,L):
 t=np.arange(L)/sr
 f=440*2**((n-69)/12)
 a=2*pi*f*t+.13*np.sin(2*pi*5.2*t)*np.minimum(1,t*6)
 rng=np.random.default_rng(181+n+L)
 noise=rng.normal(size=L)
 attack=.007;decay=1.3
 if v=='kick': y=np.sin(2*pi*(48*t+2.4*(1-np.exp(-56*t))))*np.exp(-16*t);attack=.001
 elif v=='snare': y=(noise*.4+np.sin(182*t*2*pi)*.6*np.exp(-30*t))*np.exp(-15*t);attack=.001
 elif v=='hat': y=np.diff(noise,prepend=0)*.28*np.exp(-45*t);attack=.0007
 elif v=='tom': y=(np.sin(2*pi*(f*t+1.55*(1-np.exp(-35*t))))+.2*noise*np.exp(-52*t))*np.exp(-9*t);attack=.001
 elif v=='bow': y=(np.sin(a)+.5*np.sin(a*1.007)+.37*np.sin(2*a)+.26*np.sin(3*a)+.18*np.sin(4*a)+.11*np.sin(5*a))*.75;attack=.048;decay=.8
 elif v=='bass': y=np.sin(a)+.39*np.sin(2*a)+.21*np.sin(3*a)*np.exp(-16*t);attack=.003
 elif v=='mallet':y=np.sin(a)+.33*np.sin(3.99*a)*np.exp(-25*t);decay=7
 elif v=='bell':y=np.sin(a+.9*np.sin(a*2.01)*np.exp(-5*t))+.16*np.sin(4.02*a);decay=4
 elif v=='pick':y=np.sin(a)+.48*np.sin(2*a)*np.exp(-7*t)+.25*np.sin(3*a)+.18*np.sin(5*a)*np.exp(-12*t);attack=.002;decay=6
 elif v=='flute':y=np.sin(a)+.19*np.sin(2*a)+.02*noise;attack=.031
 elif v=='reed':y=np.sin(a)+.32*np.sin(3*a)+.14*np.sin(5*a)+.14*np.sin(2*a)
 elif v=='pad':y=(np.sin(a)+np.sin(a*1.004)+.29*np.sin(a*2))/2;attack=.12;decay=.45
 else:y=np.tanh(1.5*np.sin(a)+.6*np.sin(2*a)+.32*np.sin(3*a))+.14*np.sin(4*a);attack=.023
 return y*np.minimum(1,t/attack)*np.minimum(1,(L/sr-t)/min(.086,L/sr*.42))*np.exp(-t*decay)
manifest={}
for line in book.splitlines():
 key,title,info,chords,call,answer=line.split('|')
 root,bpm,mode,band,lead=info.split();root=int(root);bpm=int(bpm)
 grid=sr*15/bpm;N=round(grid*256)
 out=np.zeros((N,2));mel=np.zeros_like(out)
 starts,kicks,snares,bass,chops=parts[band]
 def note(v,d,start,dur,gain,pan=0,bus=out):
  q,r=divmod(d-1,7);n=root+12*q+modes[mode][r]
  if band=='swing' and start%2:start+=.24
  i=round(start*grid)%N
  w=wave(v,n,round(grid*dur));a=min(N-i,len(w))
  for c,b in enumerate((1-pan,1+pan)):
   bus[i:i+a,c]+=w[:a]*(gain*b**.5)
   if a<len(w):bus[:len(w)-a,c]+=w[a:]*(gain*b**.5)
 for bar in range(16):
  x=16*bar;d=int(chords[bar%8]);fill=bar%4==3
  soft=band=='air' or bar in (8,9)
  for k in [0,2,4]:
   note('pad',d+k-7,x,18,.068 if soft else .044,(k-2)*.29)
  for j,b in enumerate(bass):
   note('bass',d-14+[0,4,7,4,0,7,4][j],x+b,6 if soft else 3.4,.25 if j==0 else .19)
  for j,b in enumerate(chops):
   note('pick' if band in ('march','shaft','air') else 'mallet',d+[2,4,0,4][j]-7,x+b,3.5,.13,.43)
   if bar>=4:note('bell',d+[4,0,2,4][j],x+b+1,3,.045,-.54)
  for k in kicks:note('kick',1,x+k,2,.25 if soft else .42)
  for k in snares:note('snare',1,x+k,1.5,.16 if soft else .28,-.1)
  for k in range(2 if soft else 0,16,4 if soft else 2):note('hat',1,x+k,1,.083 if k%4 else .044,.28)
  if fill:
   for k in (10,13,14,15):note('snare',2,x+k,1,.07+.018*(k-10),-.3)
  # Counterlines, tuned percussion and different accompaniment rhythms.
  if band=='drive':
   rhythm={'mouth':[0,6,12],'pool':[0,3,9,14],'court':[0,2,7,11,14],'gate':[0,5,10,13]}[key]
   for j,t in enumerate(rhythm):
    note('tom',d-14+[0,4,7,4,0][j],x+t,3,.3,.32*(-1)**j)
    note('bow',d-7,x+t,2,.21,-.3)
   if bar%2:
    for j,t in enumerate([5,9,12,14]):note('brass',d+[0,4,3,2][j],x+t,2,.14,.48)
  if key in ('king','ruin','keep','rescue','dig','marsh','sluice'):
   for t in {'king':[0,9],'ruin':[4],'keep':[0,2,6,10,11,14],'rescue':[0,7,13],'dig':[0,5,7,12],'marsh':[3,11],'sluice':[0,8]}[key]:
    note('bow',d-7+(4 if t>7 else 0),x+t,6 if t<8 else 3,.14,-.35)
   if key in ('dig','keep','sluice'):note('tom',d-10,x+7,4,.29,.35)
  if key in ('mill','flow','ferry','river','hill','ending','title'):
   note('bow',d+2,x+1,9,.12,.3)
   note('bow',d+4,x+10,6,.108,.42)
   if key in ('flow','ferry','river'):
    for j,t in enumerate([1,4,6,9,11,14]):note('pick',d+[0,2,4,7,4,2][j],x+t,3,.085,-.48)
  if key in ('market','orchard','clover','willow','pine','bramble') and bar%2:
   run={'market':[7,4,5],'orchard':[2,4,7],'clover':[7,5,4],'willow':[7,4,2],'pine':[2,7,4],'bramble':[4,2,0]}[key]
   for j,t in enumerate([9,12,14]):note('flute' if key!='pine' else 'bell',d+run[j],x+t,2,.12,.35)
  if bar%2:continue
  motif=[call,answer,call,answer,answer,call,call,answer][bar//2]
  for j,(deg,b,t) in enumerate(zip(motif,starts,starts[1:]+[32])):
   m=int(deg,16)
   if bar in (4,10) and j>=4:m+=2
   if bar==6 and j>4:m=[5,3,1][j-5]
   if bar==14 and j>4:m=[5,2,1][j-5]
   v=('flute' if lead!='flute' else 'bell') if bar in (8,10) else lead
   length=(t-b)*(.95 if soft else .81)
   note(v,m+(0 if key in ('orchard','market','clover','king','pool','court','gate','mouth','bramble') else 7),x+b,length,.23 if j%4==0 else .19,-.09,mel)
   if bar>=12 or bar==6:note('reed',m+(5 if key not in ('pool','gate','court','mouth') else -2),x+b,length,.075,.29,mel)
   if band in ('drive','skip','march') and j in (3,7):
    for k in (0,1,2):note('pick',m-k,x+t-3+k,1,.12,-.5)
 out+=mel+.18*np.roll(mel[:,::-1],round(3*grid),axis=0)+.08*np.roll(mel,round(6*grid),axis=0)
 out=np.tanh(out*.88)
 out*=min(.86/abs(out).max(),.152/np.sqrt(np.mean(out**2)))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','libvorbis','-q:a','4',str(D/(key+'.ogg'))],input=out.astype('<f4').tobytes(),check=True)
 manifest[key]=dict(title=title,tempo=bpm,band=band,lead=lead,frames=N)
 print(key,N,flush=True)
(D/'tracks.json').write_text(json.dumps(manifest,indent=2))

import boss_edm
boss_edm.render()
