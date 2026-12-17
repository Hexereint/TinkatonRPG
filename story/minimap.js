/* One HUD for the native prologue and the Act I scenes. Never consumes input. */
const Minimap = (() => {
 const panel=document.getElementById('minimap')
 const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d')
 const caption=panel.querySelector('.map-mode')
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
 function diamond(x,y,r,color){
  g.fillStyle=color
  g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fill()
 }
 function update(units,chart=true){
  if(!model||!units.length)return
  const {floor,run,canDiscover,cells}=model
  const [x,z]=units[0]
  const reveal=!run||!!run.revealed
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
  for(const [u,v,locked] of exits){
   if(reveal||known.has(k(u,v)))diamond(left+(u+.5)*scale,top+(v+.5)*scale,3,locked?'#d39b70':'#8be8c2')
  }
  for(let i=units.length-1;i>=0;i--){
   const [u,v]=units[i],a=left+(u+.5)*scale,b=top+(v+.5)*scale
   diamond(a,b,i?3.4:5,'#0d1221')
   diamond(a,b,i?2.2:3.5,i?'#c7b8ff':'#ffda88')
  }
 }
 function reset(){model=known=null;exits=[]}
 return {setup,crossings,update,reset}
})()
