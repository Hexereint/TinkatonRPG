/* One HUD for the native prologue and the Act I scenes. Expanded view reuses the fog-filtered terrain. */
const Minimap = (() => {
 const panel=document.getElementById('minimap')
 const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d')
 const caption=panel.querySelector('.map-mode'),hud=document.getElementById('hud')
 const opener=panel.querySelector('.map-open'),expanded=document.getElementById('map-expanded')
 const view=expanded.querySelector('canvas'),ctx=view.getContext('2d'),closer=expanded.querySelector('.map-close')
 const indicator=expanded.querySelector('.map-scale')
 const inButton=expanded.querySelector('[data-scale="1"]'),outButton=expanded.querySelector('[data-scale="-1"]')
 ctx.imageSmoothingEnabled=false
 let zoom=1,panX=0,panY=0,drag=null,lastUnits=null,lastReveal=false,restore=null

 const terrain=document.createElement('canvas')
 const W=terrain.width=canvas.width,H=terrain.height=canvas.height
 const land=terrain.getContext('2d')
 let model,known,stepKey,renderKey,exitKey,exits=[],scale,left,top,dirty
 const k=(x,z)=>x+','+z
 function setup({key,bounds,floor,run,canDiscover}){
  if(model?.key===key)return
  const [x0,z0,x1,z1]=bounds
  scale=Math.min((W-13)/(x1-x0+1),(H-13)/(z1-z0+1),7)
  left=(W-(x1+x0+1)*scale)/2
  top=(H-(z1+z0+1)*scale)/2
  const cells=[]
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   if(floor(x,z))cells.push([x,z,k(x,z)])
  }
  model={key,floor,run,canDiscover,cells}
  known=new Set(run?.explored??[])
  dirty=true;stepKey=renderKey=exitKey=undefined;exits=[]
 }
 function crossings(points){
  const key=JSON.stringify(points)
  if(key===exitKey)return
  exitKey=key;exits=points;dirty=true
 }
 function diamond(context,x,y,r,color){
  context.fillStyle=color
  context.beginPath();context.moveTo(x,y-r);context.lineTo(x+r,y);context.lineTo(x,y+r);context.lineTo(x-r,y);context.closePath();context.fill()
 }
 function update(units,chart=true){
  if(!model||!units.length)return
  const {floor,run,canDiscover,cells}=model
  const [x,z]=units[0]
  const reveal=!run||!!run.revealed
  lastUnits=units;lastReveal=reveal
  const here=k(x,z)
  if(chart&&!reveal&&stepKey!==here){
   stepKey=here
   for(let v=z-7;v<=z+7;v++)for(let u=x-7;u<=x+7;u++){
    const id=k(u,v)
    if(known.has(id)||!floor(u,v)||!canDiscover(x,z,u,v))continue
    known.add(id);(run.explored??=[]).push(id);dirty=true
   }
  }
  const key=JSON.stringify([reveal,units])
  if(!dirty&&key===renderKey)return
  const fullChanged=panel.dataset.coverage!==(reveal?'full':'charted')
  if(dirty||fullChanged){
   panel.dataset.coverage=reveal?'full':'charted'
   caption.textContent=run?(reveal?'REVEALED':'CHARTED'):'LOCAL MAP'
   canvas.setAttribute('aria-label',run?(reveal?'Revealed dungeon layout':'Charted dungeon paths'):'Local walkable paths')
   land.fillStyle='#0d1221';land.fillRect(0,0,W,H)
   land.fillStyle='#171f32'
   for(let i=6;i<W;i+=8)for(let j=6;j<H;j+=8)land.fillRect(i,j,1,1)
   land.fillStyle='#637783'
   for(const [u,v,id] of cells){
    if(reveal||known.has(id)){
     const a=Math.round(left+u*scale),b=Math.round(top+v*scale)
     land.fillRect(a,b,Math.round(left+(u+1)*scale)-a,Math.round(top+(v+1)*scale)-b)
    }
   }
   dirty=false
  }
  renderKey=key
  g.drawImage(terrain,0,0)
  markers(g,units,reveal,1,0,0,1)
  if(!expanded.hidden)drawExpanded()
 }
 function markers(context,units,reveal,factor,dx,dy,size){
  for(const [u,v,locked,announced,cells] of exits){
   if(reveal||announced||known.has(k(u,v))||cells?.some(([x,z])=>known.has(k(x,z))))diamond(context,dx+(left+(u+.5)*scale)*factor,dy+(top+(v+.5)*scale)*factor,3*size,locked?'#d39b70':'#8be8c2')
  }
  for(let i=units.length-1;i>=0;i--){
   const [u,v]=units[i],a=dx+(left+(u+.5)*scale)*factor,b=dy+(top+(v+.5)*scale)*factor
   diamond(context,a,b,(i?3.4:5)*size,'#0d1221')
   diamond(context,a,b,(i?2.2:3.5)*size,i?'#c7b8ff':'#ffda88')
  }
 }
 const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value))
 function drawExpanded(){
  if(!model||!lastUnits)return
  const w=view.width,h=view.height,factor=Math.min(w/W,h/H)*zoom
  panX=clamp(panX,Math.max(0,(W*factor-w)/2)+w*.14)
  panY=clamp(panY,Math.max(0,(H*factor-h)/2)+h*.14)
  const dx=(w-W*factor)/2+panX,dy=(h-H*factor)/2+panY
  ctx.fillStyle='#0d1221';ctx.fillRect(0,0,w,h)
  ctx.drawImage(terrain,dx,dy,W*factor,H*factor)
  markers(ctx,lastUnits,lastReveal,factor,dx,dy,2.4)
  view.setAttribute('aria-label',canvas.getAttribute('aria-label')+'. Drag to pan.')
  indicator.textContent=zoom+'×';inButton.disabled=zoom===3;outButton.disabled=zoom===1
 }
 function setZoom(change){
  const next=Math.max(1,Math.min(3,zoom+change))
  if(next===zoom)return
  panX*=next/zoom;panY*=next/zoom;zoom=next;drawExpanded()
 }
 function closeMap(){
  if(expanded.hidden)return
  expanded.hidden=true;drag=null;view.classList.remove('is-dragging');opener.setAttribute('aria-expanded','false')
  if(!hud.hidden&&restore instanceof HTMLElement)restore.focus({preventScroll:true})
  restore=null
 }
 function openMap(){
  if(hud.hidden||!model||!lastUnits)return
  restore=document.activeElement
  stopWalking()
  zoom=1;panX=panY=0;expanded.hidden=false
  opener.setAttribute('aria-expanded','true');drawExpanded();closer.focus({preventScroll:true})
 }
 opener.addEventListener('click',e=>{e.stopPropagation();openMap()})
 closer.addEventListener('click',closeMap)
 inButton.addEventListener('click',()=>setZoom(1))
 outButton.addEventListener('click',()=>setZoom(-1))
 expanded.addEventListener('click',e=>{e.stopPropagation();if(e.target===expanded)closeMap()})
 view.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return
  e.preventDefault();e.stopPropagation();view.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};view.classList.add('is-dragging')
 })
 view.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const box=view.getBoundingClientRect()
  panX+=(e.clientX-drag.x)*view.width/box.width
  panY+=(e.clientY-drag.y)*view.height/box.height
  drag.x=e.clientX;drag.y=e.clientY;drawExpanded()
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{
  if(drag?.id!==e.pointerId)return
  drag=null;view.classList.remove('is-dragging')
 })
 view.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();if(e.deltaY)setZoom(e.deltaY<0?1:-1)},{passive:false})
 window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase()
  if(!expanded.hidden){
   e.stopImmediatePropagation()
   if(['enter',' '].includes(key)&&e.target.tagName==='BUTTON'&&!e.repeat)return
   e.preventDefault()
   if((key==='m'||key==='escape')&&!e.repeat)closeMap()
   else if(key==='+'||key==='=')setZoom(1)
   else if(key==='-')setZoom(-1)
   else if(key==='tab'){
    const buttons=[...expanded.querySelectorAll('button:not(:disabled)')]
    const i=buttons.indexOf(document.activeElement)
    buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
   }else if(key.startsWith('arrow')){
    panX+=key==='arrowleft'?40:key==='arrowright'?-40:0
    panY+=key==='arrowup'?40:key==='arrowdown'?-40:0
    drawExpanded()
   }
   return
  }
  if(hud.hidden||e.ctrlKey||e.metaKey||e.altKey||e.target.isContentEditable||e.target.matches?.('input,select,textarea')||(mode!=='play'&&!Adventure.ready))return
  if(key==='m'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)openMap()}
  else if(e.target===opener&&(key==='enter'||key===' ')){e.stopImmediatePropagation();if(e.repeat)e.preventDefault()}
 },true)
 new MutationObserver(()=>{if(hud.hidden)closeMap()}).observe(hud,{attributes:true,attributeFilter:['hidden']})
 function reset(){closeMap();model=known=lastUnits=null;exits=[]}
 return {setup,crossings,update,reset,openMap}
})()
