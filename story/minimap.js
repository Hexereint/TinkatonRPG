/* One HUD for the native prologue and the Act I scenes. Expanded view reuses the fog-filtered terrain. */
const Minimap = (() => {
 const panel=document.getElementById('minimap')
 const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d')
 const caption=panel.querySelector('.map-mode'),hud=document.getElementById('hud')
 const opener=panel.querySelector('.map-open'),expanded=document.getElementById('map-expanded')
 const view=expanded.querySelector('.local-pan'),worldView=expanded.querySelector('.world-pan'),ctx=view.getContext('2d'),closer=expanded.querySelector('.map-close')
 const panes={local:expanded.querySelector('#local-map-pane'),world:expanded.querySelector('#world-map-pane')}
 const tabs=[...expanded.querySelectorAll('[data-map-tab]')]
 const atlas=FieldAtlas.make(worldView,expanded.querySelector('.atlas-card'))
 const heading=expanded.querySelector('#map-title'),kicker=expanded.querySelector('#map-kicker')
 const help=expanded.querySelector('.map-help'),legend=expanded.querySelector('.map-legend')
 const indicator=expanded.querySelector('.map-scale')
 const inButton=expanded.querySelector('[data-scale="1"]'),outButton=expanded.querySelector('[data-scale="-1"]')
 ctx.imageSmoothingEnabled=false
 let zoom=1,panX=0,panY=0,drag=null,lastUnits=null,lastReveal=false,restore=null,tab='world'
 const positions={}
 function setWorld(id,save,extra={}){atlas.set({id,save,...extra})}
 atlas.input(()=>{if(!expanded.hidden&&tab==='world')drawExpanded()})

 const terrain=document.createElement('canvas')
 const W=terrain.width=canvas.width,H=terrain.height=canvas.height
 const land=terrain.getContext('2d')
 let model,known,stepKey,renderKey,exitKey,exits=[],scale,left,top,dirty
 const k=(x,z)=>x+','+z
 function setup({key,bounds,floor,run,canDiscover,label}){
  if(model?.key===key)return
  const [x0,z0,x1,z1]=bounds
  scale=Math.min((W-13)/(x1-x0+1),(H-13)/(z1-z0+1),7)
  left=(W-(x1+x0+1)*scale)/2
  top=(H-(z1+z0+1)*scale)/2
  const cells=[]
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   if(floor(x,z))cells.push([x,z,k(x,z)])
  }
  model={key,floor,run,canDiscover,cells,label}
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
  if(!expanded.hidden&&tab==='local')drawExpanded()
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
  indicator.textContent=zoom+'×';inButton.disabled=zoom===3;outButton.disabled=zoom===1
  if(tab==='world'){
   const w=worldView.width,h=worldView.height
   panX=clamp(panX,(zoom-1)*w/2+w*.09);panY=clamp(panY,(zoom-1)*h/2+h*.09)
   atlas.draw({zoom,panX,panY})
   return
  }
  if(!model||!lastUnits)return
  heading.textContent=model.label||'Local Map'
  kicker.textContent=model.run?(lastReveal?'REVEALED  /  LOCAL MAP':'CHARTED  /  LOCAL MAP'):'LOCAL MAP'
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
 function finishDrag(){
  if(drag)drag.target.classList.remove('is-dragging')
  drag=null
 }
 function switchTab(name,opening=false){
  if(!(name in panes))name='world'
  if(!opening&&name===tab)return
  if(!opening)positions[tab]=[zoom,panX,panY]
  tab=name
  ;[zoom,panX,panY]=positions[tab]||[1,0,0]
  finishDrag()
  for(const [k,pane] of Object.entries(panes))pane.hidden=k!==tab
  for(const button of tabs)button.setAttribute('aria-selected',String(button.dataset.mapTab===tab))
  expanded.dataset.mapTab=tab
  if(tab==='world'){
   heading.textContent='World Map';kicker.textContent='FIELD ATLAS'
   help.textContent='Drag to pan · Select a place to inspect'
   legend.innerHTML='<span class="own">◆ You</span><span class="link">━ Visited route</span><span class="un">┄ Unexplored</span>'
  }else{
   help.textContent='Drag to pan · Scroll to zoom'
   legend.innerHTML='<span class="own">◆ You</span><span class="ally">◆ Party</span><span class="exit">◆ Exit</span><span class="locked">◆ Locked exit</span>'
  }
  drawExpanded()
 }
 function closeMap(){
  if(expanded.hidden)return
  Music.cue('back');expanded.hidden=true;finishDrag();opener.setAttribute('aria-expanded','false')
  if(!hud.hidden&&restore instanceof HTMLElement)restore.focus({preventScroll:true})
  restore=null
 }
 function openMap(tabName='world'){
  if(hud.hidden||!model||!lastUnits)return
  if(!expanded.hidden){switchTab(tabName);return}
  restore=document.activeElement
  stopWalking()
  delete positions.world;delete positions.local
  Music.cue('map');atlas.reset();expanded.hidden=false
  opener.setAttribute('aria-expanded','true');switchTab(tabName,true)
  tabs.find(b=>b.dataset.mapTab===tab)?.focus({preventScroll:true})
 }
 opener.addEventListener('click',e=>{e.stopPropagation();openMap('local')})
 closer.addEventListener('click',closeMap)
 for(const b of tabs)b.addEventListener('click',()=>switchTab(b.dataset.mapTab))
 inButton.addEventListener('click',()=>setZoom(1))
 outButton.addEventListener('click',()=>setZoom(-1))
 expanded.addEventListener('click',e=>{e.stopPropagation();if(e.target===expanded)closeMap()})
 for(const target of [view,worldView]){
  const world=target===worldView
  target.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag)return
   e.preventDefault();e.stopPropagation();target.setPointerCapture(e.pointerId)
   drag={target,id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};target.classList.add('is-dragging')
  })
  target.addEventListener('pointermove',e=>{
   if(drag?.id!==e.pointerId)return
   if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5)return
   drag.moved=true
   const box=target.getBoundingClientRect()
   panX+=(e.clientX-drag.x)*target.width/box.width
   panY+=(e.clientY-drag.y)*target.height/box.height
   drag.x=e.clientX;drag.y=e.clientY;drawExpanded()
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(event,e=>{
   if(drag?.id!==e.pointerId)return
   const click=world&&event==='pointerup'&&!drag.moved
   finishDrag()
   if(click){
    const box=target.getBoundingClientRect()
    atlas.select((e.clientX-box.left)*target.width/box.width,(e.clientY-box.top)*target.height/box.height)
   }
  })
  target.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();if(e.deltaY)setZoom(e.deltaY<0?1:-1)},{passive:false})
 }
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
    const buttons=[...expanded.querySelectorAll('button:not(:disabled)')].filter(b=>!b.closest('[hidden]'))
    const i=buttons.indexOf(document.activeElement)
    buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
   }else if(key==='['&&tab==='world')atlas.cycle(-1)
   else if(key===']'&&tab==='world')atlas.cycle(1)
   else if(key.startsWith('arrow')){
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
 return {setup,crossings,update,reset,openMap,setWorld}
})()
