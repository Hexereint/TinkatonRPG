const Adventure = (() => {
 const root=document.querySelector('main')
 const ui=document.createElement('div')
 ui.id='journey'
 root.append(ui)
 const style=document.createElement('style')
 style.textContent=`
 #hud{z-index:42} main:has(iframe) #overlay:not(:empty){z-index:48} #journey{position:absolute;inset:0;z-index:40;pointer-events:none;font:2cqw/1.08 Jersey10,monospace;color:#fff2ce}
 #journey iframe{border:0;width:100%;height:100%;background:#14142a}
 #journey .notice,#journey .choices,#journey .test{background:#18162af2;border:2px solid #ad895a;border-radius:.65cqw;padding:.65cqw 1cqw;position:absolute;box-shadow:0 3px 8px #05041080}
 #journey .notice{top:1.3%;left:1%;max-width:84%}
 #journey button{font:inherit;padding:.34cqw .72cqw;margin:.23cqw;pointer-events:auto}
 #journey .choices{left:50%;top:50%;transform:translate(-50%,-50%);width:62%;max-height:88%;overflow:auto;pointer-events:auto;padding:1.5cqw}
 #journey .speech{top:auto;bottom:3%;transform:translateX(-50%);width:88%;min-height:10cqw}
 #journey img{width:7cqw;height:7cqw;float:left;margin-right:1.5cqw;image-rendering:pixelated}
 #journey strong{color:#ffd17d}#journey .test{right:1%;top:19%;color:#ffbd93;font-size:1.45cqw}
 #journey .mask{position:absolute;inset:0;background:#07062464;pointer-events:auto}
 #journey .card{text-align:center;background:#0b1020;inset:0;display:grid;place-content:center;font:4cqw Jersey10}
 #journey pre{font:1.15cqw/1 monospace;white-space:pre-wrap}
 `
 document.head.append(style)
 const views=document.createElement('div')
 ui.append(views)
 const stage=document.createElement('div')
 stage.style.cssText='position:absolute;inset:0'
 ui.prepend(stage)
 const roadsGraph={
  orchard:['market',null,null,'home'],market:['pine','orchard'],pine:['hill','market'],hill:['dig','pine'],dig:['pool','hill','willow'],
  king:['home','bramble'],bramble:['king','walls'],walls:['bramble',null,'ruin'],ruin:[null,null,'keep','walls'],keep:['ruin','court'],
  willow:['dig','mill'],mill:['willow',null,'marsh'],marsh:['mill','sluice'],sluice:['marsh','gate']
 }
 const namesById={home:'Cloverbridge',orchard:'Orchard Road',market:'Orangrove',pine:'Frostwood',hill:'Upper Hillside',dig:'Muddy Excavation',pool:'Swampert',king:'Old King’s Road',bramble:'Bramblewood',walls:'Castle Outskirts',ruin:'Castle Ruins',keep:'Inner Keep',court:'Bisharp',willow:'Willowbank Road',mill:'Willowbank',marsh:'Floodplain Marsh',sluice:'Ancient Sluice',gate:'Dhelmise'}
 const bosses={pool:'Swampert',court:'Bisharp',gate:'Dhelmise'}
 const wild={orchard:'Skwovet',pine:'Skwovet',dig:'Pawniard',king:'Pawniard',bramble:'Skwovet',walls:'Pawniard',keep:'Pawniard',willow:'Poliwhirl',marsh:'Poliwhirl',sluice:'Poliwhirl'}

 const vectors=[[-1,0],[1,0],[0,-1],[0,1]]
 const arrows=['←','→','↑','↓']
 const delta=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))
 const plus=([x,y],[u,v],k=1)=>[x+k*u,y+k*v]
 const sameCell=(a,b)=>String(a)===String(b)
 const choice=(name,run)=>({name,run})
 const copy=structuredClone
 let field,world,foes=[],party=[],partyModels={},message='',options=[],modal='',back,serial=0,turn=0
 let testing=false,immune=false,unlocked=false,collision=false,normal,sequence=0,initial,trace=[],mud=[],swapped=false,team=false
 const testKey='fragments.debug.disposable'
 const act=()=>s.act??={area:null,flags:{},friends:[],berries:{},packed:{},health:{},order:['Tinkaton']}
 const flags=()=>act().flags
 const areaId=()=>act().area
 const trail=()=>Boolean(wild[areaId()])
 const armed=()=>trail()||active()
 const active=()=>foes.some(e=>e.hp>0)
 const posOf=o=>o.userData.resident?.tile??[Math.round(o.position.x/24),Math.round(o.position.z/24)]
 const entry=()=>party[0].at
 const owned=(e,at=e.at)=>e.large?[at,plus(at,[1,0]),plus(at,[0,1]),plus(at,[1,1])]:[at]
 const findEnemy=at=>foes.find(e=>e.hp>0&&owned(e).some(v=>sameCell(v,at)))
 const passable=at=>!foes.some(e=>e.hp&&e.post&&sameCell(e.post,at))&&field.floor(...at)&&!field.occupied.has(String(at))&&!findEnemy(at)
 const safe=()=>!active()&&!!field
 function storeTest(v){sessionStorage.setItem(testKey,JSON.stringify(v))}
 function leave(){
  field?.finale.stop()
  serial++
  advanceScene=null
  stage.hidden=views.hidden=false
  stage.replaceChildren()
  views.replaceChildren()
  field=null
  ui.style.zIndex=''
  modal=''
  foes=[]
  party=[]
  trace=[]
  mud=[]
  if(testing){testing=immune=collision=false;normal=null;sessionStorage.removeItem(testKey)}
 }
 function refreshTest(){
  views.querySelector('.test')?.remove()
  if(testing)views.insertAdjacentHTML('beforeend','<div class="test">PLAYTEST'+(immune?' • INVULNERABLE':'')+'</div>')
 }
 function button(container,item){
  const b=document.createElement('button')
  b.textContent=item.name
  b.onclick=()=>item.run()
  container.append(b)
 }
 let speakingResident
 function close(){
  cloverSpeaker=null
  if(speakingResident){speakingResident.talk=null;speakingResident=null;if(field)paint()}
  ui.style.zIndex=''
  modal=''
  views.replaceChildren()
  if(field)hudAct()
  else refreshTest()
  window.focus()
 }
 function menu(title,items,exit=close,kind='menu',text='',speaker=''){
  stopWalking()
  if(field){hud.hidden=true;g.clearRect(0,0,1152,648)}
  ui.style.zIndex='52'
  modal=kind
  back=exit
  options=items
  views.innerHTML='<div class="mask"><div class="choices"></div></div>'
  const box=views.querySelector('.choices')
  if(kind==='speech'){
   box.className='choices speech panel dialog'
   if(!speaker)box.classList.add('narration')
   box.onclick=e=>{e.stopPropagation();items[0].run()}
  }
  if(speaker){
   const img=new Image()
   img.alt=speaker
   img.src=expression(speaker,text)
   box.append(img)
  }
  const heading=document.createElement('strong')
  heading.textContent=title
  const copyBox=kind==='speech'?document.createElement('div'):box
  if(copyBox!==box)box.append(copyBox)
  copyBox.append(heading)
  const body=document.createElement(kind==='overlay'?'pre':'p')
  body.textContent=text
  copyBox.append(body)
  if(kind!=='speech')for(const item of items)button(box,item)
  if(exit)button(box,choice('Back',exit))
  refreshTest()
  box.querySelector('button')?.focus({preventScroll:true})
 }
 function film(kind,done){
  cancelAnimationFrame(drawing);drawing=0
  const current=field
  hud.hidden=true;g.clearRect(0,0,1152,648);stopWalking();modal='film'
  views.replaceChildren()
  refreshTest()
  let complete=false
  function finish(){
   if(complete||field!==current)return
   complete=true
   advanceScene=null
   done()
  }
  advanceScene=()=>{current.finale.stop();finish()}
  current.finale.run(kind,partyModels,finish).catch(err=>{console.error(err);finish()})
 }
 let advanceScene
 function speak(lines,done=close){
  const pages=lines.flatMap(line=>typeof line==='string'?actLines[line]:[line]).filter(page=>page&&(page[2]!=='companion'||act().friends.includes(page[0])))
  function nextPage(){
   if(!pages.length){advanceScene=null;return done()}
   const [name,text]=pages.shift()
   advanceScene=()=>{pages.length=0;nextPage()}
   menu(name||'Fragments of Memory',[choice('Continue',nextPage)],null,'speech',text,name)
  }
  nextPage()
 }
 function capture(){
  if(!s)return
  if(field&&party.length){
   act().at=entry()
   act().order=party.map(u=>u.name)
   for(const u of party)act().health[u.name]=[u.hp,u.mp]
   const tink=party.find(u=>u.name==='Tinkaton')
   p.h=Math.max(1,tink.hp)
   s.mp=tink.mp
  }
 }
 function checkpointAct(){capture();save()}
 function healAll(){
  heal()
  for(const u of party){u.hp=u.max;u.mp=u.capacity}
  act().health={}
 }
 function once(key,fn){
  if(flags()[key])return false
  flags()[key]=true
  fn?.()
  return true
 }
 function cloverTalk(n){
  if(n==='Pelipper'){
   if(flags().court&&once('mailPaid',()=>s.coins+=100)){
    save()
    speak([act().friends.includes('Aegislash')?'post':'alone',['','The Last Watch • 100 gold']])
   }else if(once('letter')){save();speak(['letter',['','Received the west gate letter.']])}
   else speak([['Pelipper',flags().court?'The mail is finally caught up.':'That letter is for the guard at the west gate.']])
   return true
  }
  if(n==='Torkoal'){if(once('smith')){save();speak(['smith'],remold)}else remold();return true}
  if(n==='Rookidee'&&act().friends.includes('Aegislash')){
   speak(['guardTalk'])
   return true
  }
  return false
 }
 function roads(){
  menu('Cloverbridge • Village roads',[
   choice('West · Orchard Road',()=>travelTo('orchard','home')),
   choice('East · Old King’s Road',()=>{
    if(!flags().letter)cloverTalk('Pelipper')
    else travelTo('king','home')
   }),choice('Torkoal • Remold',()=>cloverTalk('Torkoal')),
   choice(flags().court?'Pelipper • Return the crest report':'Pelipper • Letter',()=>cloverTalk('Pelipper'))
  ],()=>{close();resume()})
 }
 function branch(east){
  stopWalking()
  if(east&&!flags().letter)return cloverTalk('Pelipper')
  travelTo(east?'king':'orchard','home')
 }
 function returnTown(){
  const side=areaId()==='king'?1:areaId()==='orchard'?-1:0
  stage.replaceChildren()
  field=null
  party=[]
  foes=[]
  act().area=null
  enter(3)
  if(side){Object.assign(p,{x:19+side*10,y:-5,d:0});s.dir=0}
  resume()
  close()
  if(flags().harvest&&once('summons'))speak(['summons'])
  save()
 }
 function travelTo(id,from,at){
  if(id==='home')return returnTown()
  const a=act()
  a.area=id
  a.from=from
  if(from==='home')a.dir=id==='orchard'?2:3
  if(id==='orchard'&&from==='market')a.dir=3
  if(id==='market'||id==='pine')a.dir=roadsGraph[id][0]===from?3:1
  a.at=at||null
  a.order=['Tinkaton',...a.friends]
  load()
 }
 function spawn(){
  const from=act().from
  const id=areaId()
  if(act().at)return act().at
  if(id==='orchard'&&from==='home')return [7,5]
  if(id==='mill')return from==='marsh'?[0,-16]:[-16,6]
  if(id==='market')return flags().market?[from==='pine'?-26:26,0]:[0,0]
  if(id==='walls')return from==='ruin'?[0,-12]:[-15,0]
  if(id==='ruin')return [0,from==='keep'?-12:11]
  if(bosses[id])return [0,0]
  if(id==='hill')return [from==='dig'?-6:6,0]
  if(id==='dig')return from==='willow'?[0,-5]:[from==='pool'?-6:6,0]
  return [roadsGraph[id]?.[0]===from?-10:10,0]
 }
 function nearest(start,free){
  const todo=[start],seen=new Set([String(start)])
  for(const at of todo){
   if(free(at))return at
   for(const v of vectors){
    const next=plus(at,v)
    if(!seen.has(String(next))&&delta(start,next)<56){seen.add(String(next));todo.push(next)}
   }
  }
  throw Error('No clear landing')
 }
 async function load(){
  hover=null;aim=null;message='';field?.finale.stop()
  cancelAnimationFrame(drawing);drawing=0
  pendingTrail=false
  const my=++serial
  stopWalking()
  screen('act')
  field=null
  foes=[]
  party=[]
  partyModels={}
  mud=[]
  trace=[]
  turn=0
  swapped=team=false
  initial=null
  message=''
  const id=areaId()
  modal='loading'
  views.innerHTML='<div class="notice">Travelling • '+namesById[id]+'</div>'
  refreshTest()
  const frame=document.createElement('iframe')
  frame.tabIndex=-1
  frame.title=namesById[id]
  const query=new URLSearchParams({review:'act1',campaign:'1',map:id,npc:flags().market?'settled':'first',shop:'greenware'})
  if(['king','keep','marsh','pine'].includes(id)){act().layouts??={};act().layouts[id]??=id==='pine'&&act().at?'17':String(1+Math.floor(Math.random()*999999));query.set('state',act().layouts[id])}
  if(flags().gate&&['mill','sluice'].includes(id))query.set('state','flowing')
  if(id==='market'&&flags().pool)query.set('irrigation','restored')
  if(id==='dig'&&flags().summons&&flags().harvest)query.set('state','cleared')
  frame.src='./?'+query
  stage.replaceChildren(frame)
  try{
   for(let i=0;!frame.contentWindow?.field;i++){
    if(my!==serial)return
    if(i>1800)throw Error('Map timed out')
    await new Promise(r=>setTimeout(r,100))
   }
   if(my!==serial)return
   world=frame.contentWindow.review
   field=frame.contentWindow.field
   if(!world)throw Error('Map initialization failed')
   for(const [name,actor] of world.actors){
    if(act().friends.includes(name)){
     actor.visible=false
     const contact=field.actorShadows.get(name)
     if(contact)contact.visible=false
     field.occupied.delete(String(posOf(actor)))
    }
   }
   for(const name of act().order){
    const at=nearest(party.at(-1)?.at||spawn(),v=>passable(v)&&!party.some(u=>sameCell(u.at,v)))
    const max=p.max,capacity=s.maxMP
    const [hp,mp]=act().health[name]||[name==='Tinkaton'?p.h:max,name==='Tinkaton'?s.mp:capacity]
    party.push({name,at,max,capacity,hp,mp})
    if(name!=='Tinkaton')partyModels[name]=await field.standee(name,0,0)
   }
   if(bosses[id]&&!flags()[id]){
    if(id==='court')field.setBisharpEntry(true)
    enemy(bosses[id],field.bossActor,id==='court'?[0,-3]:[0,-4],true)
    for(const g of world.bisharpParty)enemy('Pawniard',g.actor,posOf(g.actor),false,g.id)
   }else if(wild[id]&&!flags()[id]){
    const tables={pine:['Mudkip'],dig:['Marshtomp'],king:['Nuzleaf','Beedrill'],bramble:['Ariados','Beedrill','Nuzleaf'],walls:['Durant','Pawniard'],keep:['Pawniard','Durant']}
    const candidates=tables[id]||[wild[id]]
    act().spawns??={}
    const name=act().spawns[id]??=candidates[Math.floor(Math.random()*candidates.length)]
    const at=nearest([0,0],v=>passable(v)&&party.every(u=>delta(u.at,v)>1))
    if(id==='pine'){
     // One spaced patrol pair, one encounter and one route-clear reward.
     const first=name==='Marshtomp'?'Marshtomp':'Mudkip'
     for(const [species,side] of [[first,1],[first==='Mudkip'?'Marshtomp':'Mudkip',-1]]){
      const center=world.path(side*4,0)?0:[-1,1,-2,2,-3,3,-4,4].find(z=>world.path(side*4,z))
      const site=nearest([side*4,center??0],v=>Math.abs(v[0])<8&&passable(v)&&party.every(u=>delta(u.at,v)>2))
      enemy(species,await field.standee(species,...site),site)
     }
    }else enemy(name,await field.standee(name,0,0),at)
   }
   if(my!==serial)return
   {
    const current=field
    await current.prepareMotion(wild[id]?foes.map(e=>[e.actor,e.name]):[],{spriteRow,spriteFrame,actionTicks,facing,stride,continuous:()=>!!walk,town:['market','mill'].includes(id)})
    if(my!==serial)return
   }
   if(!Number.isInteger(act().dir)||!dirs[act().dir])act().dir=0
   if(active()){
    initial=copy(party)
    plan()
   }
   if(id==='court'&&active()&&!act().courtPoseSeen){
    const boss=foes.find(e=>e.boss)
    paint()
    await present([job(boss,[0,1],'Pose')])
    if(my!==serial)return
    act().courtPoseSeen=true
    save()
   }
   close()
   arrival()
  }catch(e){
   console.error(e)
   menu('Travel interrupted',[choice('Retry',load),choice('Cloverbridge',returnTown)],null,'error',e.message)
  }
 }
 function arrival(){
  const id=areaId()
  if(id==='gate'&&flags().gate)return riverEnd()
  if(id==='mill'&&flags().boarding&&!flags().sailed)return departure()
  if(id==='market'&&!flags().market){
   speak(['market'],()=>{field.encounter();flags().market=true;checkpointAct();close()})
  }else if(id==='mill'&&once('arrival')){
   speak(['arrival'],()=>{checkpointAct();close()})
  }else if(id==='hill'&&flags().pool&&!flags().iceAsked)recruit('Froslass',['hills','repair'])
  else if(id==='ruin'&&flags().court&&!flags().guardAsked)recruit('Aegislash',['mend','duty'])
  else if(id==='mill'&&flags().gate&&!flags().paid){
   speak(['dock'],()=>{
    once('paid',()=>s.coins+=200)
    checkpointAct()
    giveStone(true)
   })
  }else if(id==='mill'&&flags().paid&&!flags().stone)giveStone(false)
  else if(id==='mill'&&flags().sailed)titleCard()
  else if(bosses[id])speak([{pool:'mud',court:'steel',gate:'anchor'}[id]])
  else checkpointAct()
 }
 function giveStone(paidNow){
  speak([...(paidNow?[['','Received 200 gold.']]:[]),'stone'],()=>{
   once('stone')
   checkpointAct()
   speak([['','Held Item equipment unlocked.'],['','Received Hard Stone.'],['','Each party member can equip one Held Item.'],['','Hard Stone gives +10% DEF.']])
  })
 }
 function recruit(name,intro=[]){
  const ice=name==='Froslass'
  healAll()
  function answer(yes){
   flags()[ice?'iceAsked':'guardAsked']=true
   if(yes&&!act().friends.includes(name))act().friends.push(name)
   checkpointAct()
   act().order=['Tinkaton',...act().friends]
   save()
   speak([yes?(ice?'joinIce':'joinGuard'):(ice?'declineIce':'declineGuard')],()=>{
    if(yes){act().order=['Tinkaton',...act().friends];load()}else close()
   })
  }
  speak(intro,()=>menu(name+' • Party restored',[choice('Travel together',()=>answer(true)),choice('Maybe later',()=>answer(false))],null,'recruit'))
 }
 function riverEnd(){
  paint()
  film('river',()=>speak([['','Received three Plate Fragments'],...actLines.current.filter(([n])=>n)],()=>{
   act().area='mill';act().at=null;act().from='gate';save()
   travelTo('mill','gate')
  }))
 }
 function departure(){
  flags().boarding=true
  checkpointAct()
  film('ferry',()=>speak(actLines.sail.slice(4).filter(([n])=>n),()=>{
   flags().sailed=true;delete flags().boarding;checkpointAct();titleCard()
  }))
 }
 function titleCard(){
  field?.finale.stop()
  modal='card'
  views.innerHTML='<div class="mask card">ACT II<br>THE RIVERLANDS</div>'
  button(views.firstChild,choice('Return to title',home))
  refreshTest()
 }
 function talkTo(name){
  const npc=world.actors.get(name)
  if(npc?.userData.resident){
   const [x,z]=posOf(npc),[a,b]=party.find(u=>u.name==='Tinkaton')?.at||entry()
   speakingResident=npc.userData.resident
   speakingResident.talk=(Math.round(Math.atan2(a-x,b-z)*4/Math.PI)+8)%8
   speakingResident.walk=-Infinity
   paint()
  }
  const f=flags(),id=areaId()
  if(id==='mill'){
   const line=[name,actLines[f.gate?'after':'before'][name]]
   if(name==='Drednaw'&&!f.workshop){
    return speak(['workshop','tools'],()=>{flags().workshop=true;checkpointAct();remold()})
   }
   if(name==='Drednaw')return speak([line,'repeatTools'],remold)
   if(name==='Floatzel'&&f.stone){
    return speak([line],()=>menu('Ferry to the Riverlands',[choice('Depart',()=>speak(actLines.sail.slice(0,4),departure))]))
   }
   if(name==='Indeedee'){healAll();checkpointAct();return speak([line,['','Party restored.']])}
   if(name==='Lanturn')return speak([line],shop)
   const extra={Lotad:'lotad',Bibarel:act().friends.includes('Aegislash')&&'guards',Floatzel:act().friends.includes('Froslass')&&'ice',Ludicolo:party.length===3&&'inn'}[name]
   return speak(!f.gate&&extra?[line,extra]:[line])
  }
  if(name==='Froslass'||name==='Aegislash'){
   const ice=name==='Froslass'
   if(f[ice?'pool':'court'])return recruit(name)
   return speak(ice?['frost']:['watch','release','stolen','crest'],()=>{
    flags()[ice?'ice':'guard']=true
    checkpointAct()
    close()
   })
  }
  if(name==='Swampert')return speak([['Swampert','Plenty of soft earth here. And no houses downhill.']])
  if(name==='Tsareena'&&f.pool&&!f.harvest){
   return speak(['harvest','pouch'],()=>{
    once('harvest',()=>{s.coins+=100;act().berries.Oran=3})
    checkpointAct()
    speak([['','100 gold • Berry pouches unlocked. Return to Cloverbridge for news.']])
   })
  }
  if(name==='Appletun'&&f.harvest)return shop()
  const townsfolk={
   Tsareena:f.harvest?'The water is running again. Thank you!':'Follow Frostwood Trail to the hillside.',
   Lombre:'I had to throw out another basket.',Tropius:'There’s fresh earth all along the upper bank.',
   Combee:'The blossoms are opening again!',Appletun:'Froslass used to keep our fruit cool in summer.',
   Sewaddle:'I weave these pouches for the orchard workers.',Ludicolo:'That gate feeds every ditch in the orchard.',
   Cherubi:'I heard the hillside rumbling last night.'
  }
  speak([[name,townsfolk[name]||'Good to see you.']])
 }
 function shop(){
  const prices={Oran:15,Leppa:25,Pecha:20,Rawst:20,Cheri:20,Chesto:20,Aspear:20,Persim:20,Lum:40}
  if(!act().stock){
   const pool=Object.keys(prices).slice(1)
   const take=()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]
   act().stock=['Oran',take(),take()]
   checkpointAct()
  }
  menu('Berries • '+s.coins+' gold',act().stock.map(n=>choice(n+'  '+prices[n],()=>{
   if(s.coins>=prices[n]){
    s.coins-=prices[n]
    act().berries[n]=(act().berries[n]||0)+1
    checkpointAct()
    shop()
   }
  })))
 }
 function shapeKey(cells){
  return [1,-1].flatMap(i=>[1,-1].flatMap(j=>[true,false].map(swap=>{
   const pts=cells.map(([x,y])=>swap?[i*y,j*x]:[i*x,j*y])
   const left=Math.min(...pts.map(a=>a[0])),top=Math.min(...pts.map(a=>a[1]))
   return pts.map(([x,y])=>[x-left,y-top]).sort().join('|')
  }))).sort()[0]
 }
 function fragment(inputs=[],tier=1){
  const all=Object.keys(SHP)
  const weights=all.map(n=>{
   const key=shapeKey(block(0,n).cells)
   return 1-.8*inputs.filter(b=>shapeKey(b.cells)===key).length/(inputs.length||1)
  })
  let roll=Math.random()*weights.reduce((a,b)=>a+b,0)
  const shape=all.find((n,i)=>(roll-=weights[i])<=0)||'single'
  return {...block(Math.floor(Math.random()*6),shape),tier}
 }
 function remold(selected=[]){
  const tier=selected[0]?.tier||1
  const available=s.bag.filter(b=>!b.at&&(!selected.length||(b.tier||1)===tier))
  const items=available.map(b=>choice((selected.includes(b)?'✓ ':'')+'T'+(b.tier||1)+' '+labels(b)+' · '+b.cells.length,()=>{
   if(selected.includes(b))selected.splice(selected.indexOf(b),1)
   else if(selected.length<10)selected.push(b)
   remold(selected)
  }))
  if([5,10].includes(selected.length))items.unshift(choice('Remold → '+selected.length*.6,()=>{
   s.bag=s.bag.filter(b=>!selected.includes(b))
   for(let i=0;i<selected.length*.6;i++)s.bag.push(fragment(selected,tier))
   checkpointAct()
   remold()
  }))
  menu('Remolding • '+selected.length+' selected',items,close,'menu','Select 5 or 10 loose Fragments of one tier. This consumes the selected pieces.')
 }
 function partyMenu(){
  const items=[]
  if(flags().stone&&!active())items.push(choice('Unequip Hard Stone',()=>{delete act().held;checkpointAct();partyMenu()}))
  for(const u of party){
   if(u!==party[0]&&u.hp>0&&!swapped)items.push(choice('Lead • '+u.name,()=>{
    const lead=party[0],i=party.indexOf(u)
    ;[lead.at,u.at]=[u.at,lead.at]
    party[i]=lead;party[0]=u
    swapped=active()
    close()
   }))
   if(flags().stone&&!active())items.push(choice((act().held===u.name?'◆ ':'')+'Hard Stone • '+u.name,()=>{act().held=u.name;checkpointAct();partyMenu()}))
   if(flags().harvest){
    const pouch=act().packed[u.name]??=[]
    if(!active()&&pouch.length<3){
     for(const [n,count] of Object.entries(act().berries))if(count)items.push(choice('Pack '+n+' ×'+count+' • '+u.name,()=>{
      pouch.push(n);act().berries[n]--;checkpointAct();partyMenu()
     }))
    }
    pouch.forEach((n,i)=>items.push(choice('Use '+n+' • '+u.name,()=>{
     if(!u.hp)return
     if(n==='Oran')u.hp=Math.min(u.max,u.hp+10)
     else if(n==='Leppa')u.mp=Math.min(u.capacity,u.mp+5)
     else if(u.status===n||n==='Lum'&&u.status)delete u.status
     else return
     pouch.splice(i,1)
     if(!active())checkpointAct()
     partyMenu()
    })))
   }
  }
  menu('Party • '+s.coins+' gold',items,close,'menu',party.map(u=>u.name+' '+u.hp+'/'+u.max+' HP • '+u.mp+' MP').join('   /   '))
 }
 function enemy(name,actor,at,boss=false,key=name){
  if(!actor)throw Error('Missing '+name)
  const large=boss&&name!=='Bisharp'
  const max=boss?({Swampert:1000,Bisharp:1000,Dhelmise:2500})[name]:name==='Pawniard'?50:65
  for(const [k,obj] of field.occupied)if(obj===actor||obj?.name===name&&large)field.occupied.delete(k)
  const post=areaId()==='court'&&!boss?[...at]:null
  if(post)actor.userData.facePost(post)
  foes.push({name,actor,at,boss,large,key,max,hp:max,warnings:[],post,clock:{}})
 }
 const ring=e=>{
  const cells=[]
  for(const at of owned(e))for(const v of dirs){
   const tile=plus(at,v)
   if(!owned(e).some(a=>sameCell(a,tile))&&!cells.some(a=>sameCell(a,tile)))cells.push(tile)
  }
  return cells
 }
 const guards=()=>foes.filter(e=>e.post&&e.hp)
 function plan(){
  for(const e of foes){
   if(!e.hp||e.post)continue
   if(!e.boss){
    const victim=party.find(u=>u.hp&&delta(e.at,u.at)<=1)
    e.warnings=victim?[{name:'Strike',cells:[victim.at],damage:6,due:turn,forward:victim.at.map((x,i)=>x-e.at[i]),move:0}]:[]
    continue
   }
   if(e.watching&&!(e.clock.warning?.pass===1&&guards().length)){
    if(vacant([0,-3]))e.at=[0,-3]
    e.watching=false
   }
   const ctx={body:owned(e),target:[...entry()],guards:guards(),
    floor:p=>field.floor(...p),empty:p=>vacant(p)&&!mud.some(m=>sameCell(m.at,p))}
   let w=field.bossTurns.schedule(e.clock,e.name,turn,ctx)
   if(w?.lanes.length&&w.pass===1&&vacant([0,-4])){
    e.at=[0,-4];e.watching=true
    const adjusted=field.bossTurns.pattern(w.name,{...ctx,body:owned(e)})
    Object.assign(w,adjusted)
   }
   e.warnings=w?[w]:[]
  }
 }
 function job(u,dir,...actions){
  return {actor:u.actor||partyModels[u.name]||field.player,name:u.name,actions,dir,dead:!u.hp}
 }
 function reaction(u,v){return job(u,v.map(n=>-n),u.hp?'Hurt':'KO')}
 async function present(jobs){
  if(!jobs.length)return true
  const here=field,prev=modal
  stopWalking()
  cancelAnimationFrame(drawing);drawing=0;pendingTrail=false
  modal='art';hud.inert=true
  try{
   await here.motion?.finishStep()
   if(field!==here||modal!=='art')return false
   await here.perform(jobs,overlayField)
   return field===here&&mode==='act'&&modal==='art'
  }finally{
   hud.inert=false
   if(field===here&&modal==='art')modal=prev
  }
 }
 function castKeys(e,w){
  if(!e.boss)return ['Attack']
  if(e.name!=='Bisharp')return ['Move']
  if(w.name==='Psycho Cut')return ['Charge','Shoot']
  if(w.name==='Guillotine')return ['RearUp','Charge','Strike']
  if(w.name==='Crosscut Command')return ['RearUp','Shoot']
  return ['Charge','Strike']
 }
 async function crosscut(w){
  const reserved=new Set()
  const items=[]
  for(const lane of w.lanes){
   const guard=guards().find(g=>g.key===lane.key)
   if(!guard)continue
   const end=w.pass===2?guard.post:[...lane.cells].reverse().find(p=>vacant(p)&&
    !guards().some(g=>sameCell(g.post,p))&&!reserved.has(String(p)))||guard.post
   reserved.add(String(end))
   items.push({guard,lane,end})
  }
  if(!items.length)return
  stopWalking()
  const here=field
  modal='crosscut'
  hud.inert=true
  paint()
  try{
   const reactions=new Map()
   await here.crosscut(items,overlayField,pair=>{
    if(field!==here||modal!=='crosscut'||mode!=='act')return
    for(const {guard,lane} of pair)if(guard.hp)for(const u of party){
     if(u.hp&&lane.cells.some(p=>sameCell(p,u.at))&&hurt(u,w.damage))reactions.set(u,reaction(u,lane.dir))
    }
   })
   if(field===here&&modal==='crosscut'&&reactions.size)await here.perform([...reactions.values()],overlayField)
  }finally{
   hud.inert=false
   if(field===here&&modal==='crosscut')modal=''
  }
 }
 function hurt(u,amount){
  if(immune)return
  const before=u.hp
  const defense=Math.ceil((4+(u.name==='Tinkaton'?bonus(0):2))*(act().held===u.name?1.1:1))
  u.hp=Math.max(0,u.hp-Math.round(Math.max(0,amount-defense)*(u===party[0]?1:.6)))
  return before>u.hp
 }
 function vacant(v){return passable(v)&&!party.some(u=>sameCell(u.at,v))}
 function pursue(e){
  // A direct step can get stuck behind an island of marsh water.
  const queue=[[e.at,null]],seen=new Set([String(e.at)])
  for(const [at,first] of queue){
   if(delta(at,entry())<=1)return first||at
   const next=dirs.map(d=>plus(at,d)).filter(vacant).sort((a,b)=>delta(a,entry())-delta(b,entry()))
   for(const v of next){
    if(seen.has(String(v)))continue
    seen.add(String(v))
    queue.push([v,first||v])
   }
  }
  return e.at
 }
 async function resolve(){
  if(modal||mode!=='act')return
  if(!active()||foes.some(e=>e.boss&&!e.hp)){
   if(foes.some(e=>e.boss)){
    for(const e of foes)e.hp=0
    paint()
   }
   return victory()
  }
  mud=mud.filter(m=>m.expire>turn)
  for(const e of foes.filter(e=>e.hp)){
   for(const w of e.warnings.filter(w=>w.due===turn)){
    if(w.lanes?.length&&!guards().length)continue
    paint()
    if(!await present([job(e,w.forward,...castKeys(e,w))]))return
    if(w.lanes?.length){
     const here=field
     await crosscut(w)
     if(field!==here||mode!=='act'||modal)return
     continue
    }
    const reactions=[]
    if(w.name==='Mud Bomb')mud.push(...w.cells.map(at=>({at,expire:turn+3})))
    for(const u of party){
     if(!u.hp||!w.damage||!w.cells.some(v=>sameCell(v,u.at)))continue
     if(hurt(u,w.damage))reactions.push(reaction(u,w.forward))
     if(w.name==='Anchor Shot'){
      const best=ring(e).filter(vacant).sort((a,b)=>delta(a,u.at)-delta(b,u.at))[0]
      if(best)u.at=best
     }
     if(['Muddy Water','Reckless Charge'].includes(w.name)){
      const next=plus(u.at,w.forward)
      if(vacant(next))u.at=next
     }
    }
    if(reactions.length&&!await present(reactions))return
    for(let i=0;i<w.move;i++){
     const next=plus(e.at,w.forward)
     if(!owned(e,next).every(v=>field.floor(...v)&&!field.occupied.has(String(v))&&(!findEnemy(v)||findEnemy(v)===e)&&!party.some(u=>sameCell(u.at,v))))break
     e.at=next
    }
   }
   if(!e.boss&&!e.post&&!e.warnings.length){
    e.at=pursue(e)
   }
  }
  if(!party.some(u=>u.hp))return menu('Party fainted',[choice('Retry encounter',restart)],null,'defeat')
  if(!party[0].hp){
   const i=party.findIndex(u=>u.hp)
   ;[party[0],party[i]]=[party[i],party[0]]
  }
  for(const u of party)if(u.hp)u.mp=Math.min(u.capacity,u.mp+(u===party[0]?2:1))
  swapped=false
  turn++
  plan()
  hudAct()
 }
 function aimCells(skill){
  const v=dirs[act().dir]
  const rays=skill===2?dirs:[v],cells=[]
  for(const [dx,dz] of rays){
   let [x,z]=entry()
   for(let i=0;i<(skill===1?2:1);i++){
    if(dx&&dz&&(!field.floor(x+dx,z)||!field.floor(x,z+dz)))break
    x+=dx;z+=dz
    if(!field.floor(x,z)&&!findEnemy([x,z]))break
    cells.push([x,z])
   }
  }
  return cells
 }
 async function attack(skill){
  if(modal||mode!=='act')return
  aim=null
  if(!armed())return
  const u=party[0],cost=[0,3,5][skill]
  if(u.mp<cost){message='Low MP • Q waits';return hudAct()}
  const v=dirs[act().dir]
  const cells=aimCells(skill)
  const hits=new Set(cells.map(findEnemy).filter(Boolean))
  message=hits.size?'':'Miss'
  const reactions=[]
  tone(108,.3,.12)
  u.mp-=cost
  if(!await present([job(u,v,skill?'Move':'Attack')]))return
  for(const e of hits){
   const damage=Math.min(e.hp,Math.round(s.atk*(skill===1?1.2:1)))
   e.hp-=damage
   if(damage)reactions.push(reaction(e,v))
   message=e.name+' −'+damage
  }
  if(reactions.length&&!await present(reactions))return
  if(reactions.some(r=>r.dead))paint()
  if(foes.length)resolve()
  else freeTurn()
 }
 function freeTurn(){
  turn++
  for(const member of party)if(member.hp)member.mp=Math.min(member.capacity,member.mp+1)
  message=''
  hudAct()
 }
 function victory(){
  const id=areaId()
  once(id,()=>{
   const gain=bosses[id]?200:100
   s.xp+=gain
   const previous=s.level
   levelUp()
   for(const u of party){
    u.max=p.max
    if(u.hp>0)u.hp+=10*(s.level-previous)
   }
   if(bosses[id]){
    for(let i=0;i<3;i++)s.bag.push(fragment())
    message='Received three Plate Fragments'
   }else{
    const level={orchard:4,king:4,bramble:10,pine:10,keep:12,walls:10,dig:12,willow:15,marsh:17,sluice:19}[id]
    const gold=Math.random()<.5?(level<8?1:level<13?1:level<18?2:3)+Math.floor(Math.random()*(level<8?2:3)):0
    const drop=Math.random()<.33
    s.coins+=gold
    if(drop)s.bag.push(fragment())
    message='Route clear • +100 XP'+(gold?' • +'+gold+' gold':'')+(drop?' • Fragment':'')
   }
  })
  for(const e of foes){e.actor.visible=false;const sh=field.actorShadows.get(e.key);if(sh)sh.visible=false}
  foes=[]
  initial=null
  mud=[]
  if(bosses[id]){
   healAll()
   const dest={pool:'hill',court:'ruin',gate:'mill'}[id]
   act().area=id==='gate'?'gate':dest
   act().from=id
   act().at=null
   act().order=['Tinkaton',...act().friends]
   save()
   const finish=()=>travelTo(dest,id)
   if(id==='pool')speak(['peace',['',message]],finish)
   else if(id==='gate')riverEnd()
   else speak([['',message]],finish)
  }else{checkpointAct();hudAct()}
 }
 function restart(){
  if(!initial)return close()
  party=copy(initial)
  act().at=entry()
  act().order=party.map(u=>u.name)
  act().health=Object.fromEntries(party.map(u=>[u.name,[u.hp,u.mp]]))
  load()
 }
 function routes(){
  const id=areaId(),f=flags()
  return (roadsGraph[id]||[]).flatMap((to,index)=>{
   if(!to||bosses[to]&&f[to])return []
   if(to==='willow'&&id==='dig'&&!(f.harvest&&f.summons))return []
   if(to==='marsh'&&id==='mill'&&!f.workshop)return []
   if(to==='dig'&&id==='hill'&&!f.ice||to==='keep'&&id==='ruin'&&!f.guard)return []
   if(to==='pine'&&id==='market'&&!f.market)return []
   let at=[[-12,0],[12,0],[0,-6],[0,6]][index]
   if(id==='orchard'&&to==='home')at=[7,6]
   if(id==='market')at=[index?27:-27,0]
   if(id==='hill')at=[index?8:-8,0]
   if(id==='dig'&&index!==2)at=[index?8:-8,0]
   if(id==='mill')at=index?[0,-17]:[-22,1]
   if(id==='walls')at=index?[0,-14]:[-17,0]
   if(id==='ruin')at=index===2?[-1,-14]:[0,14]
   return [{to,index,at:nearest(at,passable)}]
  })
 }
 function destinations(){
  return [...routes().map(r=>({...r,label:arrows[r.index]+' '+namesById[r.to]})),
   ...[...world.actors].filter(([,a])=>a.visible).map(([name,a])=>({name,at:posOf(a),label:name}))]
 }
 function interact(dest){
  if(active())return
  const d=dest||destinations().filter(r=>r.name).sort((a,b)=>delta(a.at,entry())-delta(b.at,entry()))[0]
  if(!d||delta(d.at,entry())>1){message='Stand beside someone to talk. Follow the path to the edge.';return hudAct()}
  if(d.name)return talkTo(d.name)
  checkpointAct()
  travelTo(d.to,areaId())
 }
 function step(v){
  const next=plus(entry(),v)
  aim=null
  act().dir=facing(...v)
  if(partyModels[party[0].name])partyModels[party[0].name].userData.motion.dir=act().dir
  else field.motion?.face(act().dir)
  if(v[0]&&v[1]&&['market','mill'].includes(areaId())&&
     (!passable(plus(entry(),[v[0],0]))||!passable(plus(entry(),[0,v[1]]))))return false
  if(v[0]&&v[1]&&(!field.floor(entry()[0]+v[0],entry()[1])||!field.floor(entry()[0],entry()[1]+v[1])))return false
  if(!passable(next)){
   const exit=routes().find(r=>sameCell(r.at,entry())&&sameCell(v,vectors[r.index]))
   if(exit&&!active())interact(exit)
   return false
  }
  const ally=party.find(u=>sameCell(u.at,next))
  if(team&&party.length>1){
   const targets=party.map(u=>plus(u.at,v))
   if(!targets.every(passable))return false
   party.forEach((u,i)=>u.at=targets[i])
  }else if(ally){
   ally.at=entry()
   party[0].at=next
  }else{
   for(let i=party.length-1;i>0;i--)party[i].at=party[i-1].at
   party[0].at=next
  }
  act().step=(act().step||0)+1
  if(!active()&&walkingTo!==serial){
   const crossing=routes().find(r=>sameCell(r.at,entry())||
    (areaId()==='orchard'&&r.to==='home'?entry()[1]===6&&Math.abs(entry()[0]-7)<=1:
     ['king','orchard'].includes(areaId())&&r.at[0]===entry()[0]&&Math.abs(entry()[1])<=2))
   if(crossing){checkpointAct();travelTo(crossing.to,areaId());return true}
  }
  if(active()){
   const slowed=party.some(u=>mud.some(m=>sameCell(m.at,u.at)))
   if(slowed)message='Mud • movement stopped'
   resolve()
  }else if(trail())freeTurn()
  else hudAct()
  return true
 }
 function guideTo(dest){
  const queue=[[entry(),[]]],seen=new Set([String(entry())])
  for(const [at,path] of queue){
   if(delta(at,dest.at)<=(dest.name?1:0)){
    team=false
    close()
    const ticket=++serial;walkingTo=ticket
    let deadline=performance.now()
    function follow(){
     if(ticket!==serial||modal||!field)return
     if(!path.length){walkingTo=0;return interact(dest)}
     const now=performance.now()
     while(path.length&&deadline<=now){
      if(!step(path.shift())){walkingTo=0;return}
      deadline+=105
     }
     setTimeout(follow,Math.max(0,deadline-performance.now()))
    }
    follow()
    return
   }
   for(const v of vectors){
    const next=plus(at,v)
    if(passable(next)&&!seen.has(String(next))){
     seen.add(String(next))
     queue.push([next,[...path,v]])
    }
   }
  }
  message='This path is blocked'
  close()
 }
 function directory(){
  if(active())return
  menu(namesById[areaId()]+' • Walk to',destinations().map(d=>choice(d.label,()=>guideTo(d))),close,'menu',objective())
 }
 function objective(){
  const f=flags(),id=areaId()
  if(active())return 'Clear the encounter'
  if(id==='mill')return f.gate?'Speak to Floatzel at the ferry':f.workshop?'Cross the north bridge':'Visit Drednaw’s workshop'
  if(id==='ruin'&&!f.guard)return 'Deliver Pelipper’s letter to Aegislash'
  if(id==='hill'&&!f.ice)return 'Ask Froslass about the hillside'
  if(id==='market'&&f.pool&&!f.harvest)return 'Report to Tsareena'
  if(['ruin','keep','king','walls','bramble'].includes(id))return f.court?'Report to Pelipper in Cloverbridge':'The Last Watch • recover the crest'
  if(f.gate)return 'Return to Floatzel'
  if(f.summons)return 'Reach Willowbank through the excavation • then north to the sluice'
  if(f.harvest)return 'Return to Cloverbridge for news'
  return f.pool?'Return to Orangrove':'Follow the frost through Orangrove to the hillside'
 }
 let pendingTrail=false,drawing=0,walkingTo=0
 const patrols={Buizel:'aadd',Marill:'ssww',Pelipper:'ddss aaww'.replace(' ',''),Bibarel:'wwss',Wooper:'aadd',Tropius:'aassddww',Lombre:'ddaa'}
 setInterval(()=>{
  if(mode!=='act'||modal||!field||active()||walkingTo===serial||!['mill','market'].includes(areaId()))return
  let changed=false
  for(const [name,path] of Object.entries(patrols)){
   const actor=world.actors.get(name)
   if(!actor?.visible)continue
   const here=posOf(actor),index=actor.userData.route||0
   if(party.some(u=>delta(u.at,here)<=2))continue
   const at=plus(here,vectors['adws'.indexOf(path[index])])
   if(!vacant(at)||routes().some(r=>sameCell(at,r.at)))continue
   const m=actor.userData.resident
   if(m)Object.assign(m,{dx:at[0]-here[0],dz:at[1]-here[1],dir:{a:6,d:2,w:4,s:0}[path[index]],walk:m.now()})
   field.occupied.delete(String(here));field.groundActor(name,actor,...at)
   actor.userData.route=(index+1)%path.length
   changed=true
  }
  if(changed){
   paint()
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    const map=field
    setTimeout(()=>{if(field===map&&mode==='act'&&!modal)paint()},505)
   }
  }
 },1850)
 let nextCompanionFrame=0
 function companions(now){
  if(now<nextCompanionFrame||!Object.keys(partyModels).length)return
  nextCompanionFrame=now+100
  for(const actor of Object.values(partyModels)){
   const m=actor.userData.motion
   if(!m)continue
   const action=now-m.attack<550?'Attack':now-m.walk<260?'Walk':'Idle'
   actor.pose(action,m.dir,action==='Attack'?now-m.attack:now,spriteRow(m.dir))
  }
  paint()
 }
 function paint(){
  if(!field||!party.length)return
  for(const u of party){
   if(u.name==='Tinkaton'){
    field.player.visible=!!u.hp
    field.player.userData.tile=u.at
    continue
   }
   const actor=partyModels[u.name]
   const pose=actor.userData.motion
   if(pose){
    const dx=u.at[0]-actor.position.x/24,dz=u.at[1]-actor.position.z/24
    if((dx||dz)&&pose.ready){
     pose.dir=facing(dx,dz)
     pose.walk=performance.now()
    }
    pose.ready=true
   }
   actor.visible=!!u.hp
   actor.position.set(u.at[0]*24,2,u.at[1]*24)
  }
  const tiles=mud.map(m=>[...m.at,0x825234])
  for(const e of foes){
   e.actor.visible=e.hp>0
   const shadow=field.actorShadows.get(e.key)
   if(shadow){shadow.visible=e.hp>0;shadow.position.set(e.at[0]*24,.6,e.at[1]*24)}
   if(!e.hp)continue
   const shift=e.large?12:0
   e.actor.position.set(e.at[0]*24+shift,2,e.at[1]*24+shift)
   for(const w of e.warnings){
    const cells=w.lanes?.length?w.lanes.filter(l=>guards().some(g=>g.key===l.key)).flatMap(l=>l.cells):w.cells
    for(const v of new Map(cells.map(v=>[String(v),v])).values())tiles.push([...v,field.bossTurns.tint(w,turn)])
   }
  }

  if(testing&&collision){
   for(let i=-10;i<=10;i++)for(let j=-7;j<=7;j++){
    const at=plus(entry(),[i,j])
    if(!passable(at))tiles.push([...at,0xf87027])
   }
  }
  field.player.userData.leading=party[0].name==='Tinkaton'
  field.drawState({x:entry()[0],z:entry()[1],dir:act().dir??0,step:act().step||0,tiles})
 }
 function hudAct(){
  if(!field||modal||!party.length)return
  if(trail()||areaId()==='market')pendingTrail=true
  else if(!drawing)drawing=requestAnimationFrame(()=>{drawing=0;paint()})
  if(mode!=='act')return
  events.classList.remove('paused')
  views.replaceChildren()
  hud.hidden=false
  const u=party[0]
  const boss=foes.find(e=>e.boss&&e.hp)
  if(boss){
   const bar=document.createElement('div')
   bar.className='bossHP'
   bar.style.cssText='position:absolute;top:2%;left:30%;width:34%;background:#241528;padding:.6cqw;text-align:center;border:2px solid #c4a069'
   bar.innerHTML=boss.name+' • '+boss.hp+' / '+boss.max+' HP<div style="height:.65cqw;background:#563241"><div style="height:100%;background:#eb6453;width:'+100*boss.hp/boss.max+'%"></div></div>'
   const w=boss.warnings[0]
   if(w)bar.append(w.name+(w.name==='Crosscut Command'?' '+w.pass+'/2':w.name==='Muddy Water'?' '+w.pass+'/4':w.due>turn?' +'+(w.due-turn):''))
   views.append(bar)
  }
  const warning=foes.filter(e=>e.hp).map(e=>e.name+' '+e.hp+' '+[...new Set(e.warnings.map(w=>w.name))].join(' + ')).join(' · ')
  const near=destinations().find(r=>r.name&&delta(r.at,entry())<=1)
  refresh({...u,title:namesById[areaId()],objective:objective(),safe:['market','mill','ruin'].includes(areaId()),
   note:active()?[warning,message].filter(Boolean).join(' • '):near?'F　Talk to '+near.name:message,
   combat:armed(),controls:key=>(!active()&&near?key('F','Talk','Adventure.interact()'):'')+
   (party.length>1?key('Shift',team?'Team':'Follow','Adventure.team()'):'')})
  refreshTest()
 }
 function exitForge(){
  const prior=mode
  stage.hidden=views.hidden=false
  screen('act')
  if(prior==='forge'&&!active()){
   const u=party.find(u=>u.name==='Tinkaton')
   u.max=p.max;u.hp=p.h;u.capacity=s.maxMP;u.mp=s.mp
   checkpointAct()
  }
  close()
 }
 // The root HUD canvas owns the same terrain grid, reticle and actor labels as Clover Road.
 function overlayField(){
  g.clearRect(0,0,1152,648)
  const camera=world.camera
  const v=field.player.position.clone()
  const project=(x,z)=>{
   v.set(24*x,.75,24*z).project(camera)
   return pos(576*(1+v.x),324*(1-v.y))
  }
  const [a,b]=entry()
  g.save()
  if(settings.grid||aim||active()){
   for(let x=a-14;x<=a+14;x++)for(let z=b-12;z<=b+11;z++)
    if(field.floor(x,z))tile(pos(x,z),'#0d10230c','#f7eedd30',project)
   tile(pos(a,b),'#fff0a21c','#ffe89586',project)
  }
  if(aim&&armed())for(const [x,z] of aimCells(aim))tile(pos(x,z),'#6afaff70','#b6ffff',project)
  const actor=partyModels[party[0].name]||field.player
  const pt=project(actor.position.x/24,actor.position.z/24)
  actorLabel(p,pt.x,pt.y-10,act().dir)
  for(const e of foes)if(e.hp&&!e.boss&&modal!=='crosscut'){
   const pt=project(e.actor.position.x/24,e.actor.position.z/24)
   actorLabel({n:e.name,h:e.hp,max:e.max,active:true},pt.x,pt.y-18)
  }
  g.restore()
 }
 function face(d){
  if(!field||modal||!party.length||d===act().dir)return
  act().dir=d
  if(partyModels[party[0].name])partyModels[party[0].name].userData.motion.dir=d
  else field.motion?.face(d)
  if(aim)hudAct()
 }
 let hover
 function point(x,y){
  if(!field||modal||!party.length)return
  const camera=world.camera
  const v=field.player.position.clone().set(x*2-1,1-y*2,.5).unproject(camera).sub(camera.position)
  const q=camera.position.clone().addScaledVector(v,-camera.position.y/v.y)
  const [a,b]=field.player.userData.leading&&field.player.userData.tile||entry()
  facePointer((q.x/24-a)*64,(q.z/24-b)*55)
  hover=null
  for(const [name,o] of world.actors){
   if(!o.visible)continue
   const screen=o.position.clone().project(camera)
   if(Math.abs((screen.x+1)*.5-x)*1152<32&&Math.abs((1-screen.y)*.5-y-16/648)*648<36)hover=name
  }
 }
 function snapshot(){
  if(testing)return
  normal={s,p,slot,checkpoint,mode,scene,after}
  testing=true
  if(s){s=copy(s);p=s.p;checkpoint=copy(checkpoint)}
  else{
   slot=0
   bind({map:3,p:unit('Tinkaton',19,40,70),mp:20,level:5,xp:400,bag:[],foes:[],drops:[],turn:0,dir:2,wide:true,villageVersion:3,finish:true,doctor:true,visited:true})
   heal()
   checkpoint=copy(s)
   resume()
  }
  storeTest(data())
 }
 function endTest(){
  if(!testing){close();if(mode==='pause')pause();return}
  const saved=normal
  leave()
  ;({s,p,slot,checkpoint,scene,after}=saved)
  if(!s)return home()
  bind(s)
  if(s.act?.area)return load()
  if(saved.mode==='dialog'){mode='dialog';return}
  resume()
 }
 function chapter(id){
  advanceScene=null
  snapshot()
  enter(3)
  s.finish=s.doctor=s.visited=true
  s.level=5;s.xp=400;s.coins=0;s.bag=[]
  heal()
  delete s.act
  const f=flags()
  for(const path of [['king','bramble','walls','ruin','keep','court'],['orchard','market','pine','hill','dig','pool'],['willow','mill','marsh','sluice','gate','ferry']]){
   if(!path.includes(id))continue
   if(path[0]==='king')f.letter=true
   if(path[0]==='willow')Object.assign(f,{orchard:true,pine:true,dig:true})
   for(const step of path.slice(0,path.indexOf(id)))if(wild[step]||step==='market')f[step]=true
  }
  if(['keep','court'].includes(id))f.guard=true
  if(['hill','dig','pool'].includes(id))f.market=true
  if(['dig','pool'].includes(id))f.ice=true
  if(['willow','mill','marsh','sluice','gate','ferry'].includes(id)){
   Object.assign(f,{market:true,ice:true,iceAsked:true,pool:true,harvest:true,summons:true})
   s.coins=100;act().berries.Oran=3
   for(let i=0;i<3;i++)s.bag.push(fragment())
  }
  if(['marsh','sluice','gate','ferry'].includes(id))f.workshop=f.arrival=true
  if(id==='ferry'){
   f.gate=f.paid=f.stone=true
   s.coins+=200
   for(let i=0;i<3;i++)s.bag.push(fragment())
   id='mill'
  }
  travelTo(id,'home')
 }
 function skip(){
  if(advanceScene)return advanceScene()
  if(mode==='dialog'){scene=[];close();return after()}
  if(active())return kill()
  if(field){
   const scenes=destinations().filter(d=>d.name).map(d=>choice(d.name,()=>{
    talkTo(d.name)
    if(advanceScene)advanceScene()
   }))
   if(scenes.length)return menu('Story Skip • Select scene',scenes)
   return directory()
  }
  if(s?.finish)return roads()
  close()
 }
 function kill(){
  close()
  if(field){
   if(!active())return
   for(const e of foes)e.hp=0
   victory()
  }else if(s&&battle()){resume();strike(0,true)}
 }
 function debug(){
  const was=modal
  const prior=options,previous=back
  const previousView=[...views.childNodes]
  function exit(){
   if(was==='speech'||was==='recruit'||was==='pause'||was==='card'){
    views.replaceChildren(...previousView);modal=was;options=prior;back=previous
    refreshTest()
    views.querySelector('button')?.focus()
   }else close()
  }
  const action=(name,fn)=>choice(name,()=>{snapshot();fn()})
  const list=[
   action('Story Skip',skip),action('Kill All',()=>['speech','recruit','card'].includes(was)?exit():kill()),
   action('Invulnerability • '+(immune?'On':'Off'),()=>{immune=!immune;exit()}),
   choice('Chapter Select',()=>menu('Playtest checkpoint',Object.keys(namesById).concat('ferry').map(id=>choice(namesById[id]||'Ferry departure',()=>chapter(id))),exit)),
   action('Heal Party',()=>{healAll();exit()}),
   action('Restart Encounter',()=>{if(initial)restart();else if(s&&!field){bind(copy(checkpoint));resume();close()}else exit()}),
   action('Objective / quest flags',()=>menu('Playtest flags',[],exit,'overlay',(field?objective():goal())+'\n'+JSON.stringify(flags(),null,2))),
   action('Collision overlay',()=>{
    collision=!collision
    if(field||!collision)return exit()
    const rows=[]
    for(let y=p.y-5;y<=p.y+5;y++){
     let row=''
     for(let x=p.x-9;x<=p.x+9;x++){
      const tile={x,y}
      row+=same(tile,p)?'@':!floor(x,y)?'#':residents().some(u=>same(u,tile))?'N':s.foes.some(u=>same(u,tile))?'X':'.'
     }
     rows.push(row)
    }
    menu('Collision • @ player  # wall  N resident  X foe',[],exit,'overlay',rows.join('\n'))
   }),
   choice('Reset & leave playtest',()=>{unlocked=false;endTest()})
  ]
  menu('Debug Menu',list,exit,'debug','Actions use a disposable playtest copy.')
 }
 const code=['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','a','b']
 window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase()
  const editable=e.target.isContentEditable||e.target.matches?.('input,textarea,select')
  if(modal&&(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey&&k!=='shift')){e.stopImmediatePropagation();sequence=0;return}
  if(editable||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey&&k!=='shift'||e.isComposing){sequence=0;return}
  if(e.repeat){if(modal||mode==='act'){e.preventDefault();e.stopImmediatePropagation()}return}
  if(modal==='crosscut'||modal==='art'){e.stopImmediatePropagation();e.preventDefault();return}
  if(modal==='film'){
   e.stopImmediatePropagation();e.preventDefault()
   if(k==='escape'&&advanceScene)advanceScene()
   return
  }
  if(k===code[sequence])sequence++
  else sequence=k===code[0]?1:0
  if(sequence===code.length){
   sequence=0
   e.stopImmediatePropagation();e.preventDefault()
   if(modal!=='loading'&&modal!=='debug'){unlocked=true;debug()}
   return
  }
  if(sequence===9){e.stopImmediatePropagation();e.preventDefault();return}
  if(!modal)return
  e.stopImmediatePropagation()
  if(k==='tab')return
  e.preventDefault()
  if(modal){
   if(k==='escape'&&back)back()
   else if(k==='enter'||k===' '||k==='f'){
    if(modal==='speech')options[0].run()
    else if(views.contains(document.activeElement))document.activeElement.click()
   }else if(k==='arrowdown'||k==='arrowup'){
    const buttons=[...views.querySelectorAll('button')]
    buttons[(buttons.indexOf(document.activeElement)+(k==='arrowdown'?1:-1)+buttons.length)%buttons.length]?.focus()
   }
   return
  }
 },true)
 function pauseEntries(){
  const items=[]
  if(field)items.push(['Party','Adventure.party'])
  if(unlocked)items.push(['Debug Menu','Adventure.openDebug'])
  return items
 }
 return {
  get roster(){return field?party:[]},
  get ready(){return mode==='act'&&!!field&&!modal},
  get fighting(){return !!field&&active()},
  move(d){serial++;return step(dirs[d])},
  capture,tick(t){
   if(!this.ready)return
   if(pendingTrail){pendingTrail=false;paint()}
   companions(t)
   field.motion?.tick()
   field.flush?.(t)
   overlayField()
  },
  point,face,click(){if(hover)interact(destinations().find(d=>d.name===hover))},
  interact(){stopWalking();interact()},
  party(){resume();partyMenu()},
  openDebug(){if(field)resume();debug()},
  team(){if(party.length>1){team=!team;hudAct()}},
  refresh:hudAct,target(m){if(armed()&&learned().includes(m)){aim=aim===m?null:m;hudAct()}},
  wait(){aim=null;if(active())resolve();else if(trail())freeTurn()},strike:attack,
  branch,location:v=>namesById[v.act?.area],load,leave,roads,cloverTalk,storeTest,pauseEntries,debug,exitForge,
  get immune(){return testing&&immune},get testing(){return testing},get mounted(){return !!field}}
})()
