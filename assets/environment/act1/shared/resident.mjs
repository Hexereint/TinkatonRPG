// PMD direction order starts south and turns through southeast.
const pier={Buizel:6,Bibarel:5,Wooper:2,Whiscash:7,Marill:1,Poliwag:6,Ducklett:5,Ludicolo:2,Floatzel:1,Quagsire:3,Lanturn:1,Indeedee:2,Drednaw:6,Lotad:7,Pelipper:5,Barboach:2}
const grove={Tsareena:1,Lombre:2,Tropius:6,Combee:5,Appletun:7,Sewaddle:6,Ludicolo:3,Cherubi:1}
export async function resident(actor,name,town,loader){
 const idle=actor.material.map,base=actor.userData.authoredFeet
 const dir=(town==='mill'?pier:grove)[name]
 const lockSole=town==='mill'&&name==='Drednaw'
 if(dir===undefined)return
 const url='assets/'+name+'/sprite/'
 const xml=new DOMParser().parseFromString(await (await fetch(url+'AnimData.xml')).text(),'application/xml')
 const clips={}
 await Promise.all(['Idle','Walk'].map(async key=>{
  const anim=[...xml.querySelectorAll('Anim')].find(a=>a.querySelector('Name').textContent===key)
  if(!anim||anim.querySelector('CopyOf'))return
  const w=+anim.querySelector('FrameWidth').textContent,h=+anim.querySelector('FrameHeight').textContent
  const durations=[...anim.querySelectorAll('Duration')].map(d=>+d.textContent)
  const tex=key==='Idle'?idle:await loader.loadAsync(url+key+'-Anim.png').catch(()=>null)
  if(!tex||tex.image.height!==8*h||tex.image.width!==durations.length*w)return
  tex.colorSpace=idle.colorSpace;tex.minFilter=tex.magFilter=idle.magFilter;tex.generateMipmaps=false
  tex.repeat.set(1/durations.length,.125)
  const canvas=document.createElement('canvas');canvas.width=tex.image.width;canvas.height=tex.image.height
  const ctx=canvas.getContext('2d');ctx.drawImage(tex.image,0,0)
  const alpha=ctx.getImageData(0,0,canvas.width,canvas.height).data
  const sole=(r,left,right)=>{
   for(let y=h-1;y>=0;y--)for(let x=left;x<right;x++)
    if(alpha[4*((y+r*h)*canvas.width+x)+3]>96)return y+1
   return h/2
  }
  const feet=Array.from({length:8},(_,r)=>sole(r,0,canvas.width))
  // Drednaw's south idle extends seven pixels below the old authored foot.
  // Use each cel's sole so breathing, turning and walking cannot clip the deck.
  const celFeet=lockSole?feet.map((_,r)=>durations.map((_,f)=>sole(r,f*w,(f+1)*w))):null
  clips[key]={tex,w,h,durations,feet,celFeet,total:durations.reduce((a,b)=>a+b,0)}
 }))
 if(!clips.Idle)return
 const scale=actor.scale.y/clips.Idle.h,ref=clips.Idle.feet[name==='Barboach'?2:0]
 const m=actor.userData.resident={now:()=>performance.now(),dir,talk:null,walk:-Infinity,dx:0,dz:0}
 actor.advanceResident=now=>{
  const elapsed=(m.pausedAt??now)-m.walk,striding=elapsed>=0&&elapsed<480&&clips.Walk
  const walking=m.pausedAt==null&&m.talk===null&&striding
  const row=m.talk??m.dir,c=walking?clips.Walk:clips.Idle
  let time=walking?elapsed/480*c.total:(now*.06+dir*7)%c.total,f=0
  while(f<c.durations.length-1&&time>=c.durations[f])time-=c.durations[f++]
  c.tex.offset.set(f*c.tex.repeat.x,(7-row)/8)
  actor.material.map=c.tex
  actor.scale.set(c.w*scale,c.h*scale,1)
  const foot=c.celFeet?.[row][f]??(base+c.feet[row]-ref)
  // Keep the pivot at the authored foot. Moving the pivot shifts the image
  // vertically in camera space and can put half a northbound sprite underground.
  actor.center.set(.5,1-foot/c.h)
  if(m.tile){
   const remaining=striding?Math.min(1,1-elapsed/480):0
   actor.position.x=24*(m.tile[0]-remaining*m.dx)
   actor.position.z=24*(m.tile[1]-remaining*m.dz)
  }
  Object.assign(actor.userData,{atlasRow:row,clip:walking?'Walk':'Idle',foot})
 }
 actor.advanceResident(performance.now())
}
