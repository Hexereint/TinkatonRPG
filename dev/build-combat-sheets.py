from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image
import json
root=Path(__file__).resolve().parents[1]
cast=json.loads((root/'story/cast.js').read_text().split('=',1)[1].strip().strip(';'))
names=set(cast)|set('Bisharp Pawniard Swampert Dhelmise Froslass Aegislash Skwovet Poliwhirl Mudkip Marshtomp Nuzleaf Beedrill Ariados Durant Aron Carbink Poliwag Lairon Whiscash Barboach Skrelp'.split())
spec={}
for n in sorted(names):
 p=root/'assets'/n/'sprite'
 src=p/'AnimData.xml'
 nodes={a.findtext('Name').strip():a for a in ET.parse(src).iter('Anim')} if src.exists() else {}
 clips={}
 for action in 'Idle Walk Attack Hurt Faint Charge Strike LeapForth RearUp Shoot Pose SpAttack'.split():
  k=action;seen=set()
  while k in nodes and nodes[k].findtext('CopyOf') and k not in seen:
   seen.add(k);k=nodes[k].findtext('CopyOf').strip()
  png=p/(k+'-Anim.png')
  if png.is_file() and k in nodes and k not in seen:
   a=nodes[k];w,h=int(a.findtext('FrameWidth')),int(a.findtext('FrameHeight'))
   ticks=[int(x.text) for x in a.iter('Duration')]
   width,height=Image.open(png).size
   if width!=w*len(ticks) or height not in (h,h*8): print('rejected',n,k,width,height,w,h);continue
   clips[action]=k if k!=action else [w,h,ticks]
  if action in cast.get(n,{}) and (root/'story'/(n+action+'.png')).exists():
   clips[action]=cast[n][action]+[1]
 spec[n]={k:v for k,v in clips.items() if not isinstance(v,str) or v in clips}
 print(n,','.join(k+('='+v if type(v)==str else '') for k,v in spec[n].items() if k not in ['Idle','Walk']))
looks={'Aegislash':'Aegislash','Aegislash/Blade':'Aegislash/Blade',
       'Aegislash/Shiny':'Aegislash/Shiny','Aegislash/Blade/Shiny':'Aegislash/Blade-Shiny'}
for key,folder in looks.items():
 p=root/'assets'/folder/'sprite'
 clips={}
 for a in ET.parse(p/'AnimData.xml').iter('Anim'):
  name=a.findtext('Name').strip()
  if a.findtext('CopyOf'):
   clips[name]=a.findtext('CopyOf').strip()
   continue
  w,h=int(a.findtext('FrameWidth')),int(a.findtext('FrameHeight'))
  ticks=[int(x.text) for x in a.iter('Duration')]
  iw,ih=Image.open(p/(name+'-Anim.png')).size
  assert iw==w*len(ticks) and ih in (h,h*8),(folder,name,iw,ih)
  clips[name]=[w,h,ticks]
 spec[key]=clips
(root/'story/combat-sheets.js').write_text('// Generated from packaged AnimData and original story/cast.js. Only validated local PNG grids.\nconst combatSheets='+json.dumps(spec,separators=(',',':')).replace('},"','},\n"')+'\n')
