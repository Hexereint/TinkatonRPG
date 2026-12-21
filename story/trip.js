// One ticket per destination. Progress reflects completed work, never a timer.
window.Trip=(()=>{
 const screen=document.createElement('div'),sprites=document.createElement('canvas')
 screen.id='passage';screen.hidden=true
 screen.style.cssText='position:absolute;inset:0;z-index:10000;background:black;color:white;pointer-events:auto'
 screen.innerHTML='<div style="position:absolute;width:60%;left:20%;top:54%;height:.72cqw;background:#292836;border:1px solid #947e67" role="progressbar" aria-label="Loading area" aria-valuemin="0" aria-valuemax="100"><div style="height:100%;background:#ffe5a3"></div></div>'
 const bar=screen.firstChild
 sprites.width=1152;sprites.height=120;sprites.style.cssText='position:absolute;top:auto;right:auto;width:100%;height:auto;bottom:46%;left:0;image-rendering:pixelated'
 screen.append(sprites);document.querySelector('main').append(screen)
 let current=null
 const decoded=new Map(),next=()=>new Promise(r=>requestAnimationFrame(r))
 function image(url,im){
  if(!decoded.has(url)){
   im=im||new Image()
   if(!im.src||im.complete&&!im.naturalWidth)im.src=url
   decoded.set(url,im.decode().catch(()=>{decoded.delete(url);console.warn('Optional travel asset unavailable',url)}))
  }
  return decoded.get(url)
 }
 const block=e=>{if(current){e.preventDefault();e.stopImmediatePropagation()}}
 for(const key of ['keydown','pointerdown','click','contextmenu','wheel'])window.addEventListener(key,block,{capture:true,passive:false})
 function cancel(){if(current){clearTimeout(current.alarm);current=null;screen.hidden=true}}
 function start(names,fail){
  cancel();stopWalking()
  const ticket=current={value:0,painted:false}
  ticket.alarm=setTimeout(()=>{if(ticket===current){cancel();fail()}},60000)
  const people=names.filter(n=>s.act?.health?.[n]?.[0]!==0).map(n=>combatArt.request(n==='Aegislash'&&s.act?.blade?'Aegislash/Blade':n,'Walk')).filter(Boolean)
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
   people.forEach((c,i)=>{
    if(!c.im.naturalWidth)return
    const frame=combatArt.frame(c.ticks,(now/520+i*.19)%1)
    const x=230.4+6.912*ticket.value-79*i
    // Fixed east-facing Walk anchors account for the transparent rows below the feet.
    const scale=c.h<70?2:1.25
    const foot=c.h===96?55:c.h===56?33:30
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(c.im,frame*c.w,c.im.height>c.h?2*c.h:0,c.w,c.h,Math.round(x-c.w*scale/2),Math.round(117-foot*scale),Math.round(c.w*scale),Math.round(c.h*scale))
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
    for(const a of Object.keys(cast[n]||{}))batch.add(image(n==='Tinkaton'?hammerFile(a):'story/'+n+a+'.png',frames[n+a]))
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
