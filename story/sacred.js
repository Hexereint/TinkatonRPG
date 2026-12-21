// Sprite Fusion atlases, Hugo Duprez (MIT). See sacred/LICENSE.txt.
// The combat stage owns time. This layer neither schedules hits nor starts a render loop.
const Sacred=(()=>{
 const images=['slash','holy'].map(n=>{const i=new Image();i.src='story/sacred/'+n+'.png';return i})
 const ready=Promise.all(images.map(i=>i.decode())).catch(()=>{})
 const tau=2*Math.PI, cl=x=>Math.min(1,Math.max(0,x))
 function stamp(g,i,frame,x,y,scale,opacity){
  const sheet=images[i],w=sheet.naturalWidth/4,h=sheet.naturalHeight/4
  if(!w||opacity<=0)return
  const n=Math.min(15,Math.max(0,Math.floor(frame)))
  g.save();g.globalAlpha*=cl(opacity)
  g.drawImage(sheet,n%4*w,Math.floor(n/4)*h,w,h,Math.round(x-(i?112:83)*scale),Math.round(y-(i?136:64)*scale),Math.round(w*scale),Math.round(h*scale))
  g.restore()
 }
 function glow(g,x,y,r,color,opacity){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=cl(opacity)
  const p=g.createRadialGradient(x,y,1,x,y,r)
  p.addColorStop(0,color);p.addColorStop(.44,color+'65');p.addColorStop(1,color+'00')
  g.fillStyle=p;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
 }
 function star(g,x,y,s){
  g.save();g.translate(Math.round(x),Math.round(y))
  for(const [r,c] of [[s,'#ff9b24'],[s*.76,'#fff29a'],[s*.51,'#fffffe']]){
   g.fillStyle=c
   for(let j=-4;j<=4;j++){
    const h=Math.ceil(r/(1+3*j*j)),l=Math.ceil(r*.14)
    g.fillRect(j*l,-h,l,h*2);g.fillRect(-h,j*l,h*2,l)
   }
  }
  g.restore()
 }
 function seal(g,x,y,t){
  g.save();g.translate(x,y);g.scale(1,.46);g.rotate(.38*t)
  const r=34+13*t
  for(const [w,c] of [[5,'#512567'],[2,'#ffda61'],[.85,'#ffffda']]){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath()
   for(let j=0;j<8;j++){
    const a=tau*j/8
    g.moveTo(Math.cos(a)*r,Math.sin(a)*r)
    g.arc(0,0,r,a,a+.67)
    g.lineTo(Math.cos(a+.67)*(r-6),Math.sin(a+.67)*(r-6))
    g.moveTo(Math.cos(a)*(r-7),Math.sin(a)*(r-7))
    g.lineTo(Math.cos(a+tau*3/8)*(r-7),Math.sin(a+tau*3/8)*(r-7))
   }
   g.stroke()
  }
  g.restore()
 }
 function create(start,cells){
  const low=matchMedia('(prefers-reduced-motion: reduce)').matches
  let phase='charge',t=0,launched=false
  const contacts=[]
  const advance=(i,k)=>{
   if(i===0||k<4/31){phase='charge';t=i===0?k:1;return}
   phase='flight';t=cl((k*31-4)/27)
   if(!launched){launched=true;Music.cue('cast','Sword draw')}
  }
  function draw(g,project){
   const a=project(...start),b=project(...cells.at(-1))
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)
   if(d<1)return
   g.save();g.imageSmoothingEnabled=false
   if(phase==='charge'){
    g.globalAlpha=cl(t*5)
    glow(g,a.x,a.y-19,72,'#ffbc43',low?.14:.5*t)
    seal(g,a.x,a.y,t)
    const x=a.x+dx/d*9,y=a.y-42
    if(!low)for(let j=0;j<14;j++){
     const k=(t+j*.37)%1
     g.fillStyle=j%2?'#ffe478':'#fffce9'
     g.fillRect(Math.round(a.x+Math.cos(j*4)*37*(1-k)),Math.round(a.y-54*k),3,5)
    }
    star(g,x,y,6+(low?3:14)*Math.sin(t*2.45))
   }else{
    const end=phase==='end',fade=end?1-t:1
    const u=end?1:.06+.94*(1-(1-t)**1.38),head=d*u
    const scale=(low?1.14:1.78)*Math.min(1,.48+d/210)
    g.save();g.translate(a.x,a.y-16);g.rotate(angle)
    // The cutting edge is bounded by the last legal tile, even on a shortened cast.
    g.beginPath();g.rect(-15,-140,d+30,280);g.clip()
    g.globalAlpha=fade
    glow(g,head,0,95*scale/1.7,'#ffbf4e',low?.17:.58)
    const tail=Math.max(0,head-220)+(end?Math.min(220,head)*t:0)
    if(!low){
     for(let j=0;j<11;j++){
      const v=Math.sin(j*4.7)*24,begin=tail+(head-tail)*((j*7%11)/16)
      g.fillStyle=['#7e4cc8','#ffbb2a','#ffefae','#fffdf3'][j%4]
      g.beginPath();g.moveTo(begin,v);g.lineTo(head-6,v*.32-3);g.lineTo(head-5,v*.32+1);g.fill()
     }
     stamp(g,0,6,head-27,0,scale*.91,.26)
     stamp(g,0,8,head-14,0,scale*1.05,.66)
    }
    stamp(g,0,end?6+t*8:1+u*4,head,0,scale,1)
    g.restore()
    if(end){
     if(!low)glow(g,b.x,b.y-48,94,'#ffd57a',.57*fade)
     stamp(g,1,1+t*14,b.x,b.y,low?.65:1.17,cl(2*fade)*(low?.68:1))
     for(const c of contacts){
      const p=project(...c)
      g.save();g.globalAlpha=fade
      if(!low)glow(g,p.x,p.y-20,39,'#fff5a7',.7*fade)
      star(g,p.x,p.y-20,4+(low?7:18)*fade)
      if(!low)for(let i=0;i<9;i++){
       const r=13+42*t,theta=i*2.4
       g.fillStyle=i%2?'#ffe593':'#ffad3e'
       g.fillRect(Math.round(p.x+Math.cos(theta)*r),Math.round(p.y-17+Math.sin(theta)*r-t*16),3,4)
      }
      g.restore()
     }
    }
   }
   g.restore()
  }
  return {advance,draw,contacts,finish:k=>{phase='end';t=k}}
 }
 return {ready,create}
})()

// Both cameras project the same immutable world-cell snapshots onto their HUD canvas.
const CombatFX=(()=>{
 const library={},low=matchMedia('(prefers-reduced-motion: reduce)')
 for(const key of 'earth shield snow crystal stone crest spray hook whip shard spark lilac steel ghost shade'.split(' ')){
  const img=new Image()
  img.src='story/sacred/'+key+'.png';library[key]=img
 }
 const clamp=n=>Math.max(0,Math.min(1,n)),tau=Math.PI*2
 const copy=p=>[p[0]??p.x,p[1]??p.y]
 const pending=[]
 function reset(){pending.length=0}
 function emit(id,origin,cells,pass=1){
  if(!cells.length)return
  // An old geyser ring must not read as dangerous when the new shell erupts.
  if(id==='Rupture')for(let i=pending.length-1;i>=0;i--)if(pending[i].id===id)pending.splice(i,1)
  if(pending.length>=18)pending.shift()
  pending.push({id,a:copy(origin),cells:cells.map(copy),pass,t:0,last:null})
 }
 // One reusable low-resolution surface. Clip after projection so gaps in
 // the combat mask, including interior holes, stay completely transparent.
 const frost=document.createElement('canvas')
 frost.width=frost.height=112
 const ink=frost.getContext('2d')
 let frostFrame=-1
 function blizzard(g,project,cells,pulse=0){
  const quiet=low.matches,frame=quiet?72:Math.floor(performance.now()/50)%72
  if(frostFrame!==frame){
   frostFrame=frame
   ink.clearRect(0,0,112,112)
   const clock=quiet?.36:frame*tau/72
   function fleck(x,y,s,color){
    ink.fillStyle=color
    ink.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)
   }
   // Three tapered spiral banks and a tighter reverse eddy.
   for(let arm=0;arm<5;arm++){
    const inner=arm>=3,head=inner?arm*Math.PI-clock*2:arm*tau/3+clock
    for(let i=0;i<=90;i++){
     const k=i/90,a=head+(inner?1:-1)*k*2.75
     const radius=(inner?9+18*k:28+26*k)+2*Math.sin(4*a+clock)
     const x=56+radius*Math.cos(a),y=56+radius*Math.sin(a)
     const w=Math.sin(k*Math.PI)
     if(i%2===0)fleck(x,y,2+Math.round(6*w),'#4abaff16')
     if(i%7!==0&&w>.13)fleck(x,y,1+Math.round(2*w),'#8ee8ff77')
     if(w>.44&&i%11<8)fleck(x,y,1,'#f3ffffed')
     if(i%3===0)fleck(x+5*Math.cos(a),y+5*Math.sin(a),1,'#ceffffac')
    }
   }
   for(let i=0;i<(quiet?10:29);i++){
    const a=i*2.4+clock*(i%3+1),r=12+(i*17)%45
    const x=56+r*Math.cos(a),y=56+r*Math.sin(a)
    fleck(x,y,2,'#79d7ff')
    if(i%4===0){
     fleck(x,y,3,'#87dfff')
     ink.fillStyle='#dfffff'
     ink.fillRect(Math.round(x)-2,Math.round(y),5,1)
     ink.fillRect(Math.round(x),Math.round(y)-3,1,7)
    }
    fleck(x,y,1,'#fff')
   }
  }
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  g.save();g.beginPath()
  for(const [x,y] of cells){
   for(let i=0;i<4;i++){
    const p=project(x+(i===1||i===2?.5:-.5),y+(i>=2?.5:-.5))
    if(i)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y)
    left=Math.min(left,p.x);top=Math.min(top,p.y)
    right=Math.max(right,p.x);bottom=Math.max(bottom,p.y)
   }
   g.closePath()
  }
  g.clip();g.imageSmoothingEnabled=false
  g.fillStyle='#59caff18';g.fillRect(left,top,right-left,bottom-top)
  g.globalAlpha=quiet?.56:.8+.16*pulse
  g.drawImage(frost,left,top,right-left,bottom-top)
  g.restore()
 }
 function draw(g,project,id,a,cells,t,pass=1){
  if(!cells.length)return
  if(id===26)return blizzard(g,project,cells,pass===0?0:Math.sin(t*Math.PI))
  const quiet=low.matches,fade=clamp((1-t)*4),frame=clamp(t)*15
  const points=cells.map(c=>project(...c)),A=project(...a),B=points.at(-1)
  const angle=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x),theta=angle(A,B)
  const at=(p,x,y)=>({x:p.x+x,y:p.y+y})
  const mix=(p,q,k)=>at(p,(q.x-p.x)*k,(q.y-p.y)*k)
  g.save();g.imageSmoothingEnabled=false;g.globalAlpha=fade*(quiet?.76:1)
  function sprite(key,p,size=1,f=frame,rotation=0,alpha=1){
   const img=library[key],w=img?.naturalWidth/4
   if(!w||alpha<=0)return
   const n=Math.round(clamp(f/15)*15)
   g.save();g.globalAlpha*=clamp(alpha);g.translate(Math.round(p.x),Math.round(p.y))
   if(rotation)g.rotate(rotation)
   g.scale(size,size)
   g.drawImage(img,n%4*w,Math.floor(n/4)*w,w,w,-w/2,-w/2,w,w)
   g.restore()
  }
  function ray(p,q,color,width=2){
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  function arc(key,p,rot,size,phase=t,opacity=1){
   const d=19*size
   sprite(key,at(p,-Math.cos(rot)*d,-Math.sin(rot)*d-15),size,1+phase*11,rot,opacity)
  }
  function ring(p,r,c){
   g.beginPath();g.ellipse(p.x,p.y,r,r*.47,0,0,tau);g.strokeStyle=c;g.lineWidth=2;g.stroke()
  }
  function stones(p,i,scale){
   const k=clamp(t*1.24-.075*i)
   if(k<=0)return
   sprite('stone',at(p,0,-14*scale),scale,k*15)
   if(!quiet)sprite('earth',at(p,0,-13),scale*.99,2+k*11,0,.78)
  }
  function streak(key,p,q,u,size){
   const h=mix(p,q,u),r=angle(p,q)
   if(!quiet)arc(key,mix(p,q,Math.max(0,u-.22)),r,size,.5,.4)
   arc(key,h,r,size,.15+u*.36)
  }
  const front=clamp(t*1.45),z=at(A,0,-18)
  switch(id){
   case 'Hammer':
    ring(points[0],12+17*Math.sqrt(t),'#ffc582')
    sprite('earth',at(points[0],0,-3),.5,3+frame*.72)
    if(!quiet)for(let j=0;j<7;j++){
     const a=tau*j/7
     g.fillStyle=j%2?'#f2cb8f':'#a26b52'
     g.fillRect(Math.round(points[0].x+Math.cos(a)*29*t),Math.round(points[0].y+Math.sin(a)*14*t-52*t*(1-t)),4,3)
    }
    break
   case 'Rock Smash':points.forEach((p,i)=>stones(p,i*2,1+i*.18));break
   case 'Brutal Swing':case 'Undertow':{
    const ghost=id==='Undertow',r=ghost?90:67,c=ghost?'#6ff5c9':'#efacff'
    ring(A,r*(.6+front*.48),c)
    g.translate(A.x,A.y-12);g.scale(1,.52)
    for(let j=0;j<2;j++){
     const d=t*4.8+j*Math.PI
     sprite(ghost?'ghost':'lilac',{x:Math.cos(d)*r*.44,y:Math.sin(d)*r*.44},r/49,1+t*8,d)
    }
    break
   }
   case 'Quake':points.forEach((p,i)=>stones(p,i%4,1.27));break
   case 'Boulder': stones(B,0,1.45);break
   case 'Steel Slash':points.forEach(p=>arc('steel',p,theta+.55,.83));break
   case 'Double Iron Bash':points.forEach((p,i)=>{
    const first=clamp(t*2),second=clamp(t*2-0.68)
    arc('steel',at(p,-11,-4),theta+.62,.99,first)
    if(second>0)arc('steel',at(p,11,-12),theta-.48,.89,second)
    if(i%2===0)sprite('spark',at(p,0,-8),.71,frame,theta)
   });break
   case 'Dragon Hammer':{
    const tip=at(mix(A,B,front),0,-23)
    sprite('crest',tip,1.29,frame,theta+.47)
    streak('lilac',A,B,front,1.3)
    points.forEach((p,i)=>stones(p,i%3,.97));break
   }
   case 'Shadow Claw':points.forEach(p=>arc('lilac',p,theta+.48,.8));break
   case 'Flash Cannon':{
    const end=at(mix(A,B,front),0,-18)
    ray(z,end,'#5eafdf',14);ray(z,end,'#cadaff',8);ray(z,end,'#ffffff',3)
    ring(B,18+25*t,'#d4ebff');break
   }
   case 'Ice Beam':points.forEach((p,i)=>{
    sprite('crystal',at(p,0,-16),.9,Math.max(0,frame-i*1.7))
    sprite('snow',at(p,0,-20-18*t),.6,frame,theta+i*.3)
   });break
   case 'Heavy Slam':case 'Gigaton Hammer':{
    const great=id==='Gigaton Hammer',lead=points[Math.floor(points.length/2)]
    ring(lead,(great?85:55)*front,great?'#ffdf8d':'#ffb988')
    ring(lead,(great?65:38)*front,'#fff0ca')
    if(great){ray(at(lead,0,-102*(1-front)),lead,'#ffd789',8);sprite('crest',at(lead,0,-20),1.36,frame)}
    points.forEach((p,i)=>stones(p,(i*3)%7,great?1.22:.92))
    break
   }
   case 'Water Hammer':
    points.forEach((p,i)=>{sprite('spray',at(p,0,-14),.94,frame-i*1.2,theta);ring(p,17+24*t,'#aaf4ff')});break
   case 'Shatter':
    points.forEach((p,i)=>{sprite('shard',at(p,0,-7-29*t*(1-t)),.56,frame,i*.8);ring(p,13+18*t,'#ffc78c')});break

   case 'contact':case 30:sprite('spark',B,id===30?1.28:.86,frame);break
   case 10:arc('steel',B,theta+.7,.69);break
   case 11:case 14:case 15:
    points.forEach((p,i)=>{
     if(id===15){for(let j=-1;j<=1;j++)ray(at(p,j*10,-10*t),at(p,j*10,-15-36*t),'#f0eaff',3)}
     sprite('shield',at(p,0,-17),id===11?1.15:.81,id===15?4+frame*.45:frame,0,id===15?.56:.86)
     if(id===11)ring(p,33,'#ffd451')
    });break
   case 12:ring(A,19*(1-t),'#9768ce');break
   case 13:points.forEach((p,i)=>arc('shade',p,theta+.65,.62,clamp(t*1.2-i*.1)));break
   case 20:sprite('shard',at(mix(A,B,front),0,-14),.77,frame,theta+Math.PI/2);break
   case 21:case 24:
    points.forEach((p,i)=>{
     const k=(t+i*.187)%1
     if(id===21)arc('ghost',at(p,Math.cos(theta)*(front-.5)*22,Math.sin(theta)*(front-.5)*22),theta,.48,k*.7,.8)
     if(id===24)sprite('crystal',at(p,0,-9),.45,9+k*6,0,.87)
     if(!quiet||i%2===0)sprite('snow',at(p,0,-19),id===24?.55:.44,quiet?6:k*15,id===21?theta:0,.76)
    })
    break
   case 22:{
    const end=at(mix(A,B,front),0,-18)
    ray(z,end,'#2256ab',12);ray(z,end,'#46dfff',7);ray(z,end,'#efffff',3)
    for(let i=1;i<=5;i++)sprite('shard',mix(z,end,i/5),.37,frame,theta+Math.PI/2)
    break
   }
   case 23:
    for(let i=0;i<3;i++)arc('shade',B,i*tau/3+t*4,.64,t*.7)
    break
   case 25:points.forEach(p=>sprite('crystal',at(p,0,-26),1.03,6));break
   case 32:sprite('crystal',at(B,0,-23),1.06,frame);break
   case 'Psycho Cut':streak('steel',A,B,front,.83);break
   case 'Slash':points.forEach(p=>arc('steel',p,angle(A,p),.63));break
   case 'Guillotine':
    ray(at(B,0,-89),B,'#a71b3e',6);arc('steel',at(B,0,-62*(1-front)),Math.PI/2,.97);break
   case 'dash':{
    const from=points[0],to=points.at(-1),head=mix(from,to,t),tail=mix(from,to,Math.max(0,t-.58))
    ray(at(tail,0,-12),at(head,0,-12),'#741431',8)
    ray(at(tail,0,-13),at(head,0,-13),pass===1?'#ff8767':'#ffcad2',3)
    streak('steel',from,to,t,.66);break
   }
   case 'Water Gun':{
    const target=at(B,0,-16),end=mix(z,target,front)
    if(front<1){ray(mix(z,end,.56),end,'#2960aa',7);ray(mix(z,end,.68),end,'#8ee9ff',4)}
    else{ring(B,6+13*t,'#78d9fa');sprite('crest',target,.38,frame)}
    break
   }
   case 'Muddy Water':
    points.forEach((p,i)=>{
     sprite('crest',at(p,0,-19+7*front),1.12,1+frame*.85+i%2)
     if(!quiet)sprite('spray',at(p,0,-8),.69,frame)
    });break
   case 'Mud Bomb':points.forEach((p,i)=>sprite('spray',mix(z,p,front),.88,frame+i%2));break
   case 'Rock Slide':
    points.forEach((p,i)=>{const k=clamp(t*1.6-i*.1);sprite('stone',at(p,0,-11-55*(1-k)),.87,5+k*4)
     if(k>.6)sprite('earth',at(p,0,-12),.84,3+frame*.5)
    });break
   case 'Hammer Arm':points.forEach(p=>stones(p,0,.83));break
   case 'Reckless Charge':points.forEach((p,i)=>{const k=clamp(t*1.6-Math.floor(i/3)*.18);if(k)sprite('spray',p,.72,k*15)});break
   case 'Rupture':{
    // One rooted water jet per active tile. Previous ring cells never get new VFX.
    const ordered=[...points].sort((a,b)=>a.y-b.y||a.x-b.x)
    for(const [i,p] of ordered.entries()){
     const u=clamp(t*1.13-(i%4)*.035)
     const rise=Math.min(1,u/.23),fall=clamp((u-.45)/.55)
     const height=(46+pass*3)*rise*(1-.77*fall),x=Math.round(p.x),y=Math.round(p.y)
     ring(p,10+12*u,'#82edff')
     sprite('spray',at(p,0,-5),.65,frame,0,.75)
     for(let k=0;k<3;k++){
      const side=k-1,h=height*(k===1?1:.63)
      const lip=Math.round(x+side*(5+5*u)),top=Math.round(y-h)
      g.fillStyle=k===1?'#8bf5ff':'#378ec9'
      g.fillRect(lip-3,top,7,Math.max(2,Math.round(h)))
      g.fillStyle='#e7ffff';g.fillRect(lip-1,top,2,Math.max(2,Math.round(h*.59)))
     }
     sprite('crest',at(p,0,-height),.45,frame,0,.87)
     if(!quiet)for(let j=0;j<5;j++){
      const dx=((j*7+i*3)%19-9)*(1+u),dy=height*(.53+(j%3)*.22)+14*u-24*fall*fall
      g.fillStyle=j%2?'#e9ffff':'#78dbee';g.fillRect(Math.round(x+dx),Math.round(y-dy),2+(j%2),3)
     }
    }
    break
   }
   case 'Anchor Shot':{
    const target=mix(A,points[0],front),top=at(target,0,-6)
    for(let j=0;j<=12;j++){
     const p=mix(z,top,j/12)
     g.strokeStyle=j%2?'#19364c':'#7cfdc5';g.lineWidth=3;g.strokeRect(p.x-4,p.y-3,9,6)
    }
    sprite('hook',top,1.64,frame)
    points.forEach(p=>sprite('snow',p,.38,frame));break
   }
   case 'Iron Head':points.forEach(p=>{arc('ghost',p,theta,.68);sprite('shield',at(p,0,-14),.6,frame)});break
   case 'Power Whip':
    points.forEach((p,i)=>{if(t*1.45>=Math.floor(i/2)*.16)sprite('whip',at(p,0,-9),.99,frame+i%2,theta+Math.PI/2)})
    break
  }
  g.restore()
 }
 function paint(g,project,now){
  for(let i=pending.length-1;i>=0;i--){
   const f=pending[i]
   if(f.last!==null)f.t+=Math.min(.29,Math.max(0,now-f.last)/430)
   f.last=now
   if(f.t>=1){pending.splice(i,1);continue}
   draw(g,project,f.id,f.a,f.cells,Math.max(.08,f.t),f.pass)
  }
 }
 return {draw,emit,paint,reset}
})()
