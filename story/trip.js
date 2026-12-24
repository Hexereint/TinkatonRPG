// One ticket per destination. Progress reflects completed work, never a timer.
window.Trip=(()=>{
 const screen=document.createElement('div'),sprites=document.createElement('canvas')
 screen.id='passage';screen.hidden=true
 screen.style.cssText='position:absolute;inset:0;z-index:10000;background:black;color:white;pointer-events:auto;touch-action:none'
 screen.innerHTML='<div style="position:absolute;width:60%;left:20%;top:54%;height:.72cqw;background:#292836;border:1px solid #947e67" role="progressbar" aria-label="Loading area" aria-valuemin="0" aria-valuemax="100"><div style="height:100%;background:#ffe5a3"></div></div>'
 const bar=screen.firstChild,damage=document.createElement('canvas'),combo=document.createElement('div'),flames=document.createElement('canvas')
 damage.width=576;damage.height=26
 damage.style.cssText='position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none'
 bar.append(damage)
 combo.style.cssText='position:absolute;top:28%;left:50%;transform:translateX(-50%);font-family:Jersey10,monospace;line-height:1;white-space:nowrap;pointer-events:none;z-index:1'
 flames.width=288;flames.height=84
 flames.style.cssText='position:absolute;top:19%;width:25%;height:auto;left:50%;transform:translateX(-50%);pointer-events:none;image-rendering:pixelated;z-index:1'
 combo.setAttribute('aria-hidden','true');screen.append(flames,combo)
 const hint=document.createElement('div')
 hint.textContent='SPACE / TAP TO SWING'
 hint.style.cssText='position:absolute;top:62%;width:100%;text-align:center;color:#b5aabf;font:1.7cqw Jersey10,monospace;pointer-events:none'
 screen.append(hint)
 const d=damage.getContext('2d'),ember=flames.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const comboColor=n=>n<=4?'#aeeaff':n<=10?'#69aaff':n<20?'#fff1bd':n<30?'#ffde68':n<50?'#ff9e4f':'#ff6054'
 const drawCracks=(ticket)=>{
  d.clearRect(0,0,576,26)
  const n=ticket.combo
  if(n<5)return
  const count=n<30?Math.min(4,1+Math.floor((n-5)/7)):Math.min(15,6+Math.floor((n-30)/7))
  for(let i=0;i<count;i++){
   const x=Math.max(5,Math.min(569,ticket.scar+((i*43)%119)-59)),y=i%2?25:0,sign=i%2?-1:1
   d.beginPath();d.moveTo(x,y);d.lineTo(x+4,y+6*sign);d.lineTo(x+9,y+10*sign);d.lineTo(x+7,y+(n>=30?23:13)*sign)
   d.lineWidth=n>=30?3:2;d.strokeStyle='#513844';d.stroke()
   d.beginPath();d.moveTo(x+1,y);d.lineTo(x+5,y+6*sign);d.lineTo(x+10,y+10*sign)
   d.lineWidth=1;d.strokeStyle='#bf866b';d.stroke()
  }
 }

 sprites.width=1152;sprites.height=120;sprites.style.cssText='position:absolute;top:auto;right:auto;width:100%;height:auto;bottom:46%;left:0;image-rendering:pixelated'
 screen.append(sprites);document.querySelector('main').append(screen)
 let current=null,travelPress=null
 const decoded=new Map(),next=()=>new Promise(r=>requestAnimationFrame(r))
 function image(url,im){
  if(!decoded.has(url)){
   im=im||new Image()
   if(!im.src||im.complete&&!im.naturalWidth)im.src=url
   decoded.set(url,im.decode().catch(()=>{decoded.delete(url);console.warn('Optional travel asset unavailable',url)}))
  }
  return decoded.get(url)
 }
 const block=e=>{
  if(!current){
   if(e.type==='pointerdown')travelPress=null
   if(e.type==='click'&&travelPress!==null&&e.detail&&performance.now()-travelPress<750){
    travelPress=null;e.preventDefault();e.stopImmediatePropagation()
   }
   return
  }
  if(e.type==='keydown'&&(e.code==='Space'||e.key===' ')&&!e.repeat)current.hit?.()
  if(e.type==='pointerdown'&&screen.contains(e.target)&&e.isPrimary&&e.button===0){travelPress=performance.now();current.hit?.()}
  if(e.type==='click')travelPress=null
  e.preventDefault();e.stopImmediatePropagation()
 }
 for(const key of ['keydown','pointerdown','click','contextmenu','wheel'])window.addEventListener(key,block,{capture:true,passive:false})
 function cancel(){if(current){clearTimeout(current.alarm);current=null;screen.hidden=true;bar.style.transform='';combo.textContent='';d.clearRect(0,0,576,26);ember.clearRect(0,0,288,84)}}
 function start(names,fail){
  cancel();stopWalking()
  const ticket=current={value:0,painted:false,combo:0,impact:-Infinity,scar:0}
  ticket.alarm=setTimeout(()=>{if(ticket===current){cancel();fail()}},60000)
  const passengers=[...names].sort((a,b)=>a==='Tinkaton'?-1:b==='Tinkaton'?1:0).filter(n=>s.act?.health?.[n]?.[0]!==0)
  const people=passengers.map(n=>({name:n,clip:combatArt.request(n==='Aegislash'&&s.act?.blade?'Aegislash/Blade':n,'Walk')})).filter(u=>u.clip)
  const attack=passengers.includes('Tinkaton')&&combatArt.request('Tinkaton','Attack')
  const wantsAttack=!!attack
  ticket.hit=()=>{
   if(!wantsAttack)return
   ticket.combo++;ticket.impact=performance.now()
   Music.cue('combo','combo',ticket.combo)
   if([5,11,20,30,50].includes(ticket.combo))Music.cue('streak')
   ticket.scar=Math.round(ticket.value*5.76)
   combo.textContent=ticket.combo+' COMBO'
   combo.style.color=comboColor(ticket.combo)
   combo.style.fontSize=(2.1+Math.min(5.1,Math.sqrt(ticket.combo)*.28))+'cqw'
   combo.style.textShadow='0 0 '+Math.min(30,1+ticket.combo*.17)+'px currentColor'
   drawCracks(ticket)
  }
  hint.hidden=!wantsAttack
  screen.hidden=false
  const ctx=sprites.getContext('2d')
  function mark(n){
   if(ticket!==current)return
   ticket.value=Math.max(ticket.value,Math.round(n))
   bar.firstChild.style.width=ticket.value+'%';bar.setAttribute('aria-valuenow',ticket.value)
  }
  mark(0)
  function render(now){
   if(ticket!==current)return
   ctx.clearRect(0,0,sprites.width,120)
   const recoil=now-ticket.impact
   const shake=!reduced.matches&&recoil<130?Math.sin(recoil*.19)*(1-recoil/130)*Math.min(8,3+ticket.combo/10):0
   bar.style.transform=shake?'translate('+shake+'px,'+(shake*.45)+'px)':''
   const lead=230.4+6.912*ticket.value
   combo.style.left=flames.style.left=Math.max(22,Math.min(76,lead/11.52+6))+'%'
   ember.clearRect(0,0,288,84)
   if(ticket.combo>=50&&!reduced.matches){
    const heat=1-.76*Math.exp(-(ticket.combo-50)/116)
    for(let j=0;j<17+heat*34;j++){
     const t=(now*(.021+heat*.026)+j*7.31)%46
     const x=144+Math.sin(j*6.3)*(33+39*heat)+Math.sin(t*.12+j)*7
     const y=77-t*(.73+heat*.8)
     ember.fillStyle=['#d9312c','#ff532c','#ff8334','#ffc660'][j%4]
     ember.globalAlpha=(1-t/46)*(.46+heat*.46)
     ember.fillRect(Math.round(x),Math.round(y),2+Math.floor(heat*6),5+Math.floor(heat*12))
    }
    ember.globalAlpha=1
   }
   if(recoil>=0&&recoil<145&&!reduced.matches){
    const t=recoil/145
    for(let j=0;j<7;j++){
     ctx.fillStyle=j%2?'#e9ac67':'#ffe5a3'
     ctx.fillRect(lead+36+(j-3)*t*10,118-t*(5+j%4*8),2+j%3,2)
    }
   }
   people.forEach(({name,clip},i)=>{
    const hit=name==='Tinkaton'&&recoil>=0&&recoil<240&&attack?.im.naturalWidth
    const c=hit?attack:clip
    if(!c.im.naturalWidth)return
    const frame=hit?(recoil<140?4:3):combatArt.frame(c.ticks,(now/520+i*.19)%1)
    const x=230.4+6.912*ticket.value-79*i
    // Fixed east-facing Walk anchors account for the transparent rows below the feet.
    const scale=c.h<70?2:1.25
    const foot=hit?57:c.h===96?55:c.h===56?33:30
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(c.im,frame*c.w,c.im.height>c.h?2*c.h:0,c.w,c.h,Math.round(x-c.w*scale/2+(hit?8:0)),Math.round(117-foot*scale),Math.round(c.w*scale),Math.round(c.h*scale))
   })
   requestAnimationFrame(render)
  }
  render(performance.now())
  async function warm(names,actors,extra=[],lo=10,hi=90){
   const batch=new Set(extra)
   for(const n of new Set(names)){
    if(!n)continue
    if(faceSets[n]){
     for(const line of ['','sorry','welcome','what','ready','!'])batch.add(image(expression(n,line)))
    }else if(n==='Aegislash/Blade')batch.add(image('assets/Aegislash/Blade/portrait/Normal.png'))
    else if(cast[n]||n==='Diancie')batch.add(image('story/'+n+'face.png'))
    for(const a of Object.keys(cast[n]||{}))batch.add(image(n==='Tinkaton'?hammerFile(a):'story/'+n+a+'.png',n==='Tinkaton'?undefined:frames[n+a]))
   }
   for(const n of new Set(actors))for(const key of Object.keys(combatSheets[n]||{})){
    const clip=combatArt.request(n,key)
    if(clip)batch.add(clip.ready)
   }
   let done=0
   await Promise.all([...batch].map(async p=>{await p;mark(lo+(hi-lo)*++done/batch.size)}))
   mark(hi)
  }
  async function finish(){
   mark(98);await next();mark(100);await next()
   if(current!==ticket)return false
   cancel();return true
  }
  return Object.assign(ticket,{mark,warm,finish,valid:()=>current===ticket})
 }
 async function native(){
  const team=NativeParty.status().map(u=>u.name)
  if(!team.length)team.push('Tinkaton')
  if(team.includes('Aegislash'))team.push('Aegislash/Blade')
  const t=start(team.filter(n=>!n.includes('/')),()=>{if(s)screenError()})
  function screenError(){window.screenTravelError?.()}
  const im=s.room?rooms:maps[s.map],actors=[...team,...s.foes.map(e=>e.n)]
  const locals=[...actors,...residents().map(u=>u.n),...(s.map===0?['Diancie','Carbink']:[])]
  t.mark(10)
  const backgrounds=[im,...(s.room?[maps[s.map]]:[])]
  await t.warm(locals,actors,backgrounds.map(bg=>image(bg.getAttribute('src'),bg)))
  if(!t.valid())return
  if(backgrounds.some(bg=>!bg.naturalWidth)){cancel();screenError();return}
  t.painted=false
  while(t.valid()&&!t.painted)await next()
  if(t.valid())await t.finish()
 }
 return {start,native,cancel,paint(){if(current)current.painted=true},get busy(){return !!current}}
})()
window.screenTravelError=()=>{
 const previous=mode,children=[...overlay.childNodes],classes=overlay.className
 screen('travelError',panel('Area unavailable',btn('Retry','retryArea()')+btn('Title','home()')))
 window.retryArea=()=>{screen(previous,'',classes);overlay.replaceChildren(...children);Trip.native()}
}
