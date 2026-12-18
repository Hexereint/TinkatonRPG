/* Field Atlas: an overview of charted regions, not a fast-travel menu. */
const FieldAtlas=(()=>{
 const areas=WorldAtlasPlaces,routes=WorldAtlasRoutes
 const bg=new Image();bg.src=WorldAtlasArt
 const descriptions={
  mine:'The trail begins in the mines.',road:'The southern road into Cloverbridge.',
  hub:'The village at the fork between the orchards and the old woods.',
  orchard:'A shaded trail from Cloverbridge to Orangrove.',
  market:'An orchard village along the western branch.',
  pine:'A snowy expedition route above Orangrove.',hill:'The high trail between Frostwood and the excavation.',
  dig:'A winding excavation beneath the hillside.',pool:'A low basin at the end of the excavation.',
  willow:'The approach to Willowbank.',mill:'A village built along the river and its old mill.',
  marsh:'Shallow water and winding causeways north of town.',sluice:'Old stonework controlling the river.',
  gate:'A crossing where the river meets the tide.',king:'The old forest road leading east from Cloverbridge.',
  bramble:'A wooded trail continuing toward the castle.',walls:'The approach to the castle grounds.',
  ruin:'Ruined masonry and a quiet watchpost.',keep:'A maze within the castle walls.',court:'The innermost chamber of the keep.'
 }
 const biomeLabels=[[88,9,'FROSTWOOD RANGE'],[234,77,'THE FLOODPLAIN'],[247,171,'CROWN WOODS'],[25,174,'SOUTHERN TRAIL']]
 const colors={trail:'#ecc27c',forest:'#94bd9a',town:'#ecad7b',peak:'#bedfe2',marsh:'#8cc7ad',cave:'#c5a98f',ruin:'#a9b8c9'}
 const prefix={trail:'Trail',forest:'Woodland',town:'Settlement',peak:'High trail',marsh:'Wetlands',cave:'Landmark',ruin:'Landmark'}
 // Old saves are filled only from events or runs which actually place the party there.
 function seen(save,current){
  const a=save?.act||{},f=a.flags||{},out=new Set(Array.isArray(save?.atlasVisited)?save.atlasVisited:[])
  if(save?.map>0||save?.finish)out.add('mine')
  if(save?.map>=3||save?.finish)out.add('road')
  if(save?.visited||save?.finish)out.add('hub')
  for(const k of Object.keys(a.runs||{}))if(areas[k])out.add(k)
  for(const key of Object.keys(areas))if(f[key]===true)out.add(key)
  if(f.market)out.add('orchard')
  if(f.ice||f.iceAsked||f.pool||f.harvest)for(const k of ['orchard','market','pine','hill'])out.add(k)
  if(f.pool||f.harvest)for(const k of ['dig','pool'])out.add(k)
  if(f.guard||f.court)for(const k of ['king','bramble','walls','ruin'])out.add(k)
  if(f.court)out.add('keep')
  if(f.arrival||f.workshop||f.gate)for(const k of ['willow','mill'])out.add(k)
  if(f.gate)for(const k of ['marsh','sluice','gate'])out.add(k)
  if(areas[current])out.add(current)
  return out
 }
 function record(save,id){
  if(!save||!areas[id])return
  const list=Array.isArray(save.atlasVisited)?save.atlasVisited:(save.atlasVisited=[])
  if(!list.includes(id))list.push(id)
 }
 function make(view,card) {
  const g=view.getContext('2d'),title=card.querySelector('strong'),type=card.querySelector('small'),
   paragraph=card.querySelector('p'),progress=card.querySelector('output')
  let data={},cache='',discovered=new Set(),selected='',points=[],redraw=()=>{}
  const input=ctx=>{redraw=ctx}
  bg.addEventListener('load',()=>redraw())
  document.fonts?.load('14px AtlasUI')?.then(()=>redraw(),()=>{})
  function set(next){
   const k=JSON.stringify([next.id,next.save?.atlasVisited,next.save?.act?.flags,next.save?.map,next.chests])
   if(data.save===next.save&&cache===k)return
   if(data.id!==next.id||data.save!==next.save)selected=next.id
   data=next;cache=k;discovered=seen(data.save,data.id)
  }
  function reset(){selected=data.id}
  function marker(x,y,kind,vis,current){
   g.save();g.translate(x,y);g.fillStyle='#1c2331'
   const gem=(r,color)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(0,-r);g.lineTo(r,0);g.lineTo(0,r);g.lineTo(-r,0);g.closePath();g.fill()
   }
   if(current){gem(18,'#3c3545');gem(15,'#eac17f');gem(10,'#272636')}
   else gem(11,'#1a2330')
   const color=vis?colors[kind]:'#8294a4'
   if(kind==='town'&&vis){
    g.fillStyle=color;g.fillRect(-7,-4,14,10)
    g.fillStyle='#ac605b';g.beginPath();g.moveTo(-9,-4);g.lineTo(0,-10);g.lineTo(9,-4);g.closePath();g.fill()
    g.fillStyle='#65465c';g.fillRect(-2,1,4,5)
   }else if(kind==='ruin'&&vis){
    g.fillStyle=color;g.fillRect(-6,-4,12,9)
    for(const x of [-6,-1,4])g.fillRect(x,-8,2,5)
    g.fillStyle='#615572';g.fillRect(-2,1,4,4)
   }else if(vis&&['cave','forest','peak','marsh'].includes(kind)){
    g.fillStyle=color;g.beginPath();g.moveTo(-9,5);g.lineTo(-4,-3);g.lineTo(-1,0);g.lineTo(4,-8);g.lineTo(9,5);g.closePath();g.fill()
    if(kind==='cave'){g.fillStyle='#333242';g.fillRect(2,1,4,4)}
   }else{gem(current?7:6,color);if(current)gem(2,'#fff1c7')}
   g.restore()
  }
  function cardUpdate(){
   const id=selected||data.id,place=areas[id]
   if(!place){card.hidden=true;return}
   card.hidden=false
   const known=discovered.has(id)
   title.textContent=known?place[2]:'Unexplored connection'
   type.textContent=id===data.id?'Current location':known?prefix[place[3]]:'Uncharted'
   paragraph.textContent=known?descriptions[id]:'Visit this area to add it to your atlas.'
   const c=id===data.id?data.chests:null
   progress.textContent=c&&c[1]>0?`${c[0]} / ${c[1]} chests collected`:''
   progress.hidden=!progress.textContent
  }
  function draw({zoom,panX,panY}){
   const {width:w,height:h}=view,scale=Math.min(w/465,h/227)*zoom
   const ox=(w-465*scale)/2+panX,oy=(h-227*scale)/2+panY
   const xy=([x,y])=>[Math.round(ox+x*scale),Math.round(oy+y*scale)]
   const charted=new Set(discovered)
   for(const [a,b] of routes){if(discovered.has(a)||discovered.has(b)){charted.add(a);charted.add(b)}}
   points=[];g.fillStyle='#152a39';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=false
   if(bg.complete&&bg.naturalWidth)g.drawImage(bg,ox,oy,465*scale,227*scale)
   g.save();g.beginPath();g.rect(ox,oy,465*scale,227*scale);g.clip()
   g.textAlign='center';g.font='13px AtlasUI, monospace';g.lineWidth=3
   for(const [x,y,label] of biomeLabels){
    const [u,v]=xy([x,y])
    g.fillStyle='#bdc7af';g.strokeStyle='#36413a';g.strokeText(label,u,v);g.fillText(label,u,v)
   }
   g.lineJoin='round'
   for(const [a,b] of routes)if(charted.has(a)&&charted.has(b)&&(discovered.has(a)||discovered.has(b))){
    const [x,y]=xy(areas[a]),[u,v]=xy(areas[b]),known=discovered.has(a)&&discovered.has(b)
    g.setLineDash([]);g.beginPath();g.moveTo(x,y);g.lineTo(x+(u-x)*.45,y+(v-y)*.22);g.lineTo(u,v)
    g.strokeStyle='#233336';g.lineWidth=7;g.stroke()
    g.strokeStyle=known?'#e3c68c':'#9eafa6';g.lineWidth=known?3:2;g.setLineDash(known?[]:[5,5]);g.stroke()
   }
   g.setLineDash([])
   for(const [id,p] of Object.entries(areas))if(charted.has(id)){
    const [x,y]=xy(p),known=discovered.has(id),current=id===data.id
    if(x<0||x>w||y<0||y>h)continue
    marker(x,y,p[3],known,current)
    if(id===selected&&!current){g.strokeStyle='#f0c587';g.lineWidth=1;g.strokeRect(x-14,y-14,28,28)}
    points.push({id,x,y})
    if(!known)continue
    const align=x+p[4]*1.7,textY=y+p[5]*1.85+(p[5]>0?7:0)
    g.font=current?'17px AtlasUI, monospace':'14px AtlasUI, monospace'
    g.lineWidth=3;g.strokeStyle='#1b2630';g.fillStyle=current?'#ffe4a2':'#fff2ce'
    g.strokeText(p[2],align,textY);g.fillText(p[2],align,textY)
   }
   g.restore()
   cardUpdate()
  }
  function select(x,y){
   const hit=points.map(p=>[Math.hypot(p.x-x,p.y-y),p]).sort((a,b)=>a[0]-b[0])[0]
   if(hit&&hit[0]<=22){selected=hit[1].id;redraw()}
  }
  function cycle(step){
   const i=points.findIndex(p=>p.id===selected)
   if(points.length){selected=points[(i+step+points.length)%points.length].id;redraw()}
  }
  return {set,draw,select,cycle,reset,input}
 }
 return {make,record}
})()
