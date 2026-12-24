const Adventure = (() => {
 const root=document.querySelector('main')
 const ui=document.createElement('div')
 ui.id='journey'
 root.append(ui)
 const style=document.createElement('style')
 style.textContent=`
 #hud{z-index:42} main:has(iframe) #overlay:not(:empty){z-index:48} #journey{position:absolute;inset:0;z-index:40;pointer-events:none;font:2cqw/1.08 Jersey10,monospace;color:#fff2ce}
 #journey .zone-stage[data-travel]{background:#090b17}
 #journey iframe{border:0;width:100%;height:100%;background:#14142a}
 #journey .notice,#journey .choices,#journey .test{background:#18162af2;border:2px solid #ad895a;border-radius:.65cqw;padding:.65cqw 1cqw;position:absolute;box-shadow:0 3px 8px #05041080}
 #journey .notice{top:1.3%;left:1%;max-width:84%}
 #journey button{font:inherit;padding:.34cqw .72cqw;margin:.23cqw;pointer-events:auto}
 #journey .choices{left:50%;top:50%;transform:translate(-50%,-50%);width:62%;max-height:88%;overflow:auto;pointer-events:auto;padding:1.5cqw}
 #journey .speech{top:auto;bottom:3%;transform:translateX(-50%);width:88%;min-height:10cqw}
 #journey img{width:7cqw;height:7cqw;float:left;margin-right:1.5cqw;image-rendering:pixelated}
 #journey strong{color:#ffd17d}#journey .test{right:1%;top:19%;color:#ffbd93;font-size:1.45cqw}
 #journey .mask{position:absolute;inset:0;background:#07062464;pointer-events:auto}
 #journey .card.ferryView{background:linear-gradient(180deg,#0b10204a,#0b1020bb);text-shadow:0 2px 6px #050815}
 #journey .card{text-align:center;background:#0b1020;inset:0;display:grid;place-content:center;font:4cqw Jersey10}
 #journey pre{font:1.15cqw/1 monospace;white-space:pre-wrap}
 `
 document.head.append(style)
 const views=document.createElement('div')
 ui.append(views)
 const stage=document.createElement('div')
 stage.className='zone-stage'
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
 let bracedLeader=null
 let skrelpRules,arenaSkrelp=[]
 let camps=[],camp=-1,run=null,runRules=null,runCount=0,enemyTotal=0,enemyDirty=false,caches=[]
 let catalog,gearModule,gear,toolsModule,items,itemAim=null,itemTile=null
 const kitBag=()=>act().consumables??={}
 let field,world,foes=[],party=[],partyModels={},message='',options=[],modal='',back,serial=0,turn=0
 let testing=false,immune=false,unlocked=false,collision=false,normal,sequence=0,initial,trace=[],mud=[],team=false
 const testKey='fragments.debug.disposable'
 const act=()=>s.act??={area:null,flags:{},friends:[],berries:{},packed:{},health:{},order:['Tinkaton']}
 const flags=()=>act().flags
 const areaId=()=>act().area
 const trail=()=>Boolean(wild[areaId()])
 const armed=()=>trail()||active()
 const active=()=>foes.some(e=>e.hp>0)
 const gridLocked=()=>!!run||active()
 const excavationOpened=()=>!!(flags().harvest&&flags().summons)
 const posOf=o=>o.userData.resident?.tile??[Math.round(o.position.x/24),Math.round(o.position.z/24)]
 const entry=()=>party[0].at
 const owned=(e,at=e.at)=>e.large?[at,plus(at,[1,0]),plus(at,[0,1]),plus(at,[1,1])]:[at]
 const findEnemy=at=>foes.find(e=>e.hp>0&&owned(e).some(v=>sameCell(v,at)))
 const closedChestAt=at=>caches.find(c=>c.chest.state==='closed'&&sameCell(c.at,at))
 const passable=at=>!closedChestAt(at)&&!items?.blocked(at)&&!foes.some(e=>e.hp&&e.post&&sameCell(e.post,at))&&field.floor(...at)&&!field.occupied.has(String(at))&&!findEnemy(at)
 const safe=()=>!active()&&!!field
 function storeTest(v){sessionStorage.setItem(testKey,JSON.stringify(v))}
 const damageLabels=[]
 let sword=null,dashes=[],swordLast=null,swordAge=0
 function leave(){
  Music.quiet=false;sword=null;dashes=[];CombatFX.reset()
  damageLabels.length=0
  Music.bench=false;Music.scene=''
  field?.finale.stop()
  Minimap.reset()
  serial++
  advanceScene=null
  speakingResident=null;speakingNPC=null;shopControls=null
  stage.hidden=views.hidden=false
  delete stage.dataset.travel
  stage.replaceChildren()
  views.replaceChildren()
  field=null
  ui.style.zIndex=''
  modal=''
  foes=[]
  party=[]
  run=null;caches=[];itemAim=null;itemTile=null;items?.reset()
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
 let speakingResident,speakingNPC,shopControls,ferryView=false
 function pauseResidents(paused){
  if(!field)return
  for(const actor of world.actors.values()){
   const track=actor.userData.resident
   if(!track)continue
   if(paused)track.pausedAt??=track.now()
   else if(track.pausedAt!=null){track.walk+=track.now()-track.pausedAt;delete track.pausedAt}
  }
 }
 function close(){
  if(modal==='remold')Music.bench=false
  cloverSpeaker=null
  speakingNPC=null;shopControls=null;pauseResidents(false)
  field?.setConversation?.(false)
  if(speakingResident){speakingResident.talk=null;speakingResident=null}
  ui.style.zIndex=''
  modal=''
  views.replaceChildren()
  if(field)hudAct()
  else refreshTest()
  window.focus()
 }
 function menu(title,items,exit=close,kind='menu',text='',speaker='',mood){
  stopWalking()
  if(field){hud.hidden=true;g.clearRect(0,0,1152,648)}
  ui.style.zIndex='52'
  modal=kind
  field?.setConversation?.(kind==='speech')
  back=exit
  options=items
  const mask=kind==='speech'?views.querySelector(':scope > .speechMask'):null
  if(!mask)views.innerHTML='<div class="mask'+(kind==='speech'?' speechMask':'')+'"><div class="choices"></div></div>'
  const box=views.querySelector('.choices')
  if(mask){box.replaceChildren();box.className='choices'}
  if(kind==='speech'){
   pauseResidents(true)
   if(speaker)Music.cue('page')
   box.className='choices speech panel dialog'
   if(!speaker)box.classList.add('narration')
   box.onclick=e=>{e.stopPropagation();items[0].run()}
  }
  if(speaker){
   const img=new Image()
   img.alt=''
   const ally=speaker==='Aegislash'&&party.find(u=>u.name===speaker)
   img.src=expression(ally?AegislashLook.key(ally):speaker,text,mood)
   box.append(img)
  }
  const copyBox=kind==='speech'?document.createElement('div'):box
  if(copyBox!==box)box.append(copyBox)
  if(title){const heading=document.createElement('strong');heading.textContent=title;copyBox.append(heading)}
  const body=document.createElement(kind==='overlay'?'pre':'p')
  body.textContent=text
  copyBox.append(body)
  if(kind!=='speech')for(const item of items)button(box,item)
  if(exit)button(box,choice('Back',exit))
  refreshTest()
  box.querySelector('button')?.focus({preventScroll:true})
 }
 function film(kind,done){
  const willow=kind==='willowVisit'||kind==='willowReturn'
  const orchard=willow||kind==='orchardDisperse'||kind==='sewaddleApproach'
  if(kind!=='interception'&&!orchard)Music.scene=kind==='ferryLoop'?'ferry':kind
  cancelAnimationFrame(drawing);drawing=0
  const current=field
  hud.hidden=true;g.clearRect(0,0,1152,648);stopWalking();modal='film';field?.setConversation?.(false)
  views.replaceChildren()
  refreshTest()
  let complete=false
  function finish(){
   if(complete||field!==current)return
   complete=true
   advanceScene=null
   if(kind==='ferry'||kind==='ferryLoop')ferryView=true
   done()
  }
  if(orchard){
   let walk
   const foot=()=>Music.cue('step',willow?'wood':'leaf')
   advanceScene=()=>{if(walk)walk.skip();else finish()}
   try{walk=willow?current.playWillowVisit?.(kind==='willowReturn',party.map(u=>u.at),finish,foot):current.playOrchardStage?.(kind,party.map(u=>u.at),finish,foot);if(!walk)finish()}
   catch(err){console.error('Orangrove scene',err);current.stopOrchardStage?.();finish()}
   return
  }
  advanceScene=()=>{
   current.finale.stop()
   if(kind==='interception')paint()
   if(kind==='ferry')current.finale.run('ferryLoop',partyModels,finish).catch(finish)
   else finish()
  }
  current.finale.run(kind,partyModels,finish,(cue)=>Music.cue(cue)).catch(err=>{console.error(err);current.finale.stop();finish()})
 }
 let advanceScene
 // Key by the original page objects so filtered dialogue and skipped scenes stay aligned.
 const storySounds=new Map()
 for(const [script,beats] of Object.entries({
  arrival:{0:'door',4:'board',10:'lift',28:'signal'},workshop:{0:'drag',6:'pull',8:'lift',15:'board',36:'signal'},
  dock:{1:'board',20:'trade',26:'board',27:'win'},stone:{0:'fragment'},sail:{17:'signal'},
  repair:{8:'shatter'},release:{7:'impact',11:'board'},mend:{18:'reforge'},stolen:{6:'swap'}
 }))for(const [i,cue] of Object.entries(beats))storySounds.set(actLines[script][i],cue)
 function speak(lines,done=close,onPage){
  const pages=lines.flatMap(line=>typeof line==='string'?actLines[line]:[line]).filter(page=>page&&(page[2]!=='companion'||act().friends.includes(page[0])))
  warmDialogueFaces(pages)
  function nextPage(){
   if(!pages.length){advanceScene=null;return done()}
   const page=pages.shift()
   const [name,text,,mood]=page
   onPage?.(page)
   const sound=storySounds.get(page)
   if(sound)Music.cue(sound)
   else if(!name&&/^(Received |100 gold|The Last Watch|Held Item equipment unlocked|Party restored)/.test(text))Music.cue('reward')
   advanceScene=()=>{pages.length=0;nextPage()}
   menu(name||'',[choice('Continue',nextPage)],null,'speech',text,name,mood)
  }
  nextPage()
 }
 function capture(){
  if(!s)return
  if(field&&party.length){
   act().at=entry()
   act().blade=!!party.find(u=>u.name==='Aegislash')?.blade
   act().order=party.map(u=>u.name)
   for(const u of party)act().health[u.name]=[u.hp,u.mp]
   const tink=party.find(u=>u.name==='Tinkaton')
   if(tink){p.h=Math.max(1,tink.hp);s.mp=tink.mp}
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
  if(n==='Torkoal'){const bench=()=>remold('Torkoal');if(once('smith')){save();speak(['smith'],bench)}else bench();return true}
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
  capture()
  stage.dataset.travel='town'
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
  if(id!==from)Music.cue('exit')
  const finished=from!==id&&act().runs?.[from]
  if(runRules?.canReset(finished))finished.departed=true
  if(id==='home')return returnTown()
  const a=act()
  if(from==='home'&&s.map===3&&a.health?.Tinkaton?.[0]!==0)(a.health??={}).Tinkaton=[p.h,s.mp]
  a.area=id
  a.from=from
  if(from==='home')a.dir=id==='orchard'?2:3
  if(id==='orchard'&&from==='market')a.dir=3
  if(id==='mill')a.dir=['marsh','gate'].includes(from)?0:3
  if(id==='willow'&&from==='mill')a.dir=1
  if(['market','pine','dig','keep','marsh','king'].includes(id))
   a.dir=id==='dig'&&from==='willow'?0:roadsGraph[id][0]===from?3:1
  a.at=at||null
  const known=['Tinkaton',...a.friends]
  const roster=[...new Set([...(a.order||[]),...known])].filter(n=>known.includes(n))
  a.order=roster.filter(n=>a.health[n]?.[0]!==0).concat(roster.filter(n=>a.health[n]?.[0]===0))
  load()
 }
 function spawn(){
  const from=act().from
  const id=areaId()
  const d=field.dungeon
  if(act().at){
   const [x,z]=act().at
   // Saves from wider preview layouts still land just inside the same exit.
   if(d&&Math.abs(x)>d.w)return [Math.sign(x)*(d.w-2),0]
   if(d&&!act().wideDungeons?.[id]){
    // Old saves by an exit land inside the matching new apron, not in a wall.
    if(id==='dig'&&Math.abs(x)<=1&&z<=-5&&field.floor(0,1-d.d))return [0,1-d.d]
    if(Math.abs(x)>=10&&Math.abs(z)<=1)return [Math.sign(x)*(d.w-2),z]
   }
   return act().at
  }
  if(id==='orchard'&&from==='home')return [7,5]
  if(id==='mill'){
   const {west=[-31,1],north=[0,-17]}=field.crossingAnchors??{}
   return ['marsh','gate'].includes(from)?plus(north,[0,1],2):plus(west,[1,0],2)
  }
  if(id==='market')return flags().market?[from==='pine'?-26:26,0]:[0,0]
  if(id==='walls')return from==='ruin'?[0,-12]:[-15,0]
  if(id==='ruin')return [0,from==='keep'?-12:11]
  if(bosses[id])return [0,0]
  if(id==='hill')return [from==='dig'?-6:6,0]
  if(id==='dig')return from==='willow'?[0,1-d.d]:[from==='pool'?2-d.w:d.w-2,0]
  if(d)return [roadsGraph[id]?.[0]===from?2-d.w:d.w-2,0]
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
  Music.quiet=false;sword=null;dashes=[];CombatFX.reset()
  damageLabels.length=0
  hover=null;aim=null;message='';ferryView=false;field?.finale.stop();field?.stopOrchardStage?.()
  speakingResident=null;speakingNPC=null;shopControls=null
  cancelAnimationFrame(drawing);drawing=0
  pendingTrail=false
  const my=++serial
  const roster=['Tinkaton',...(act().friends||[])]
  act().order=[...new Set([...(act().order||[]),...roster])].filter(n=>roster.includes(n))
  act().health??={}
  const trip=Trip.start(act().order,()=>{
   if(my===serial){serial++;stage.replaceChildren();field=null;party=[];menu('Travel interrupted',[choice('Retry',load),choice('Cloverbridge',returnTown)],null,'error','Area loading timed out')}
  })
  stopWalking()
  stage.dataset.travel='area'
  screen('act')
  Minimap.reset()
  field=null
  camps=[];arenaSkrelp=[];camp=-1;run=null;runCount=0;enemyTotal=0;enemyDirty=false;caches=[];itemAim=null;itemTile=null
  foes=[]
  party=[]
  partyModels={}
  mud=[]
  trace=[]
  turn=0;resetArts();hammerWalls.clear();lastGigaton=-Infinity
  team=false
  initial=null
  message=''
  const id=areaId()
  Music.scene='';Music.bench=false
  modal='loading';back=null;options=[]
  views.innerHTML='<div class="notice">Travelling • '+namesById[id]+'</div>'
  refreshTest()
  const frame=document.createElement('iframe')
  frame.style.visibility='hidden'
  frame.tabIndex=-1
  frame.title=namesById[id]
  const query=new URLSearchParams({review:'act1',campaign:'1',map:id,npc:flags().market?'settled':'first',shop:'greenware'})
  try{
   if(!catalog||!gearModule||!toolsModule)[catalog,gearModule,toolsModule]=await Promise.all([import('./item-catalog.mjs'),import('./held-effects.mjs'),import('./consumable-effects.mjs')])
   if(['sluice','gate'].includes(id))skrelpRules??=await import('./skrelp.mjs')
   if(my!==serial)return
   gearModule.normalizeEquipment(act())
   if(flags().gate&&!testing&&act().waterGem===undefined)act().waterGem=1
   gear=gearModule.createHeldRules(act)
   items=toolsModule.createConsumables({
    ice:at=>icy(at)||!!hammerWall(at),party:()=>party,foes:()=>foes,turn:()=>turn,origin:()=>party[0],
    floor:at=>field.floor(...at)&&!closedChestAt(at),vacant,owned,canSee:at=>field.visibleTile(...at),
    tileWet:at=>mud.some(m=>sameCell(m.at,at))||(['marsh','gate','sluice','pool'].includes(areaId())&&vectors.some(v=>!field.floor(...plus(at,v)))),
    element:e=>e.element||creatureTypes[e.name]?.[0],
    damageEnemy,damageAlly:hurt,moveUnit:(u,at)=>{u.at=[...at]},
    cancelTelegraph:e=>{
     const w=[...e.warnings].sort((a,b)=>a.due-b.due)[0]
     if(!w)return false
     e.warnings=e.warnings.filter(x=>x!==w)
     if(e.clock.warning===w)e.clock.warning=null
     if(e.clock.wave?.rows[0]?.name===w.name)delete e.clock.wave
     if(w.ambush)e.cornerOpening=null
     return true
    },
    delayTelegraph:(e,n=1)=>{
     if(!e.warnings.length)return false
     for(const w of e.warnings){w.due+=n;w.itemDelayed=true}
     if(e.clock.wave)e.clock.wave.start+=n
     return true
    },
    onReveal:()=>{if(run)run.revealed=true}
   })
   if(['king','keep','marsh','pine','dig'].includes(id)){
    runRules??=await import('../assets/environment/act1/shared/expedition.mjs')
    if(my!==serial)return
    run=runRules.openRun(act(),id,()=>1+Math.floor(Math.random()*999999))
    query.set(id==='dig'?'layout':'state',String(run.seed))
   }
   if(flags().gate&&['mill','sluice'].includes(id))query.set('state','flowing')
   if(id==='market'&&flags().pool)query.set('irrigation','restored')
   if(id==='market'&&(flags().harvest||flags().sewaddleArrived))query.set('pouchMaker','by-tsareena')
   if(id==='dig'&&excavationOpened())query.set('state','cleared')
   trip.mark(12)
   frame.src='./?'+query
   stage.replaceChildren(frame)
   for(let i=0;!frame.contentWindow?.field;i++){
    if(my!==serial)return
    const page=frame.contentDocument
    if(page?.readyState==='complete'&&page.URL!=='about:blank')trip.mark(23)
    if(page?.body?.dataset.ready)trip.mark(38)
    if(page?.body?.dataset.failed)throw Error('Scene resources unavailable')
    if(i>1800)throw Error('Map timed out')
    await new Promise(r=>setTimeout(r,100))
   }
   if(my!==serial)return
   trip.mark(45)
   world=frame.contentWindow.review
   field=frame.contentWindow.field
   if(!world)throw Error('Map initialization failed')
   for(const [name,actor] of world.actors){
    if(act().friends.includes(name)){
     actor.visible=false
     field.occupied.delete(String(posOf(actor)))
    }
   }
   if(!Number.isInteger(act().dir)||!dirs[act().dir])act().dir=0
   for(const name of act().order){
    const tail=party.at(-1)?.at
    const behind=tail&&tail.map((v,i)=>v-dirs[act().dir][i])
    const at=nearest(tail||spawn(),v=>passable(v)&&!party.some(u=>sameCell(u.at,v)))
    if(behind&&vacant(behind))at.splice(0,2,...behind)
    else if(tail){
     const [dx,dz]=dirs[act().dir]
     const side=[1,-1].map(sign=>[tail[0]-sign*dz,tail[1]+sign*dx]).find(vacant)
     if(side)at.splice(0,2,...side)
    }
    const {max,capacity}=memberStats(name)
    const [hp,mp]=act().health[name]||[name==='Tinkaton'?p.h:max,name==='Tinkaton'?s.mp:capacity]
    party.push({name,at,max,capacity,hp:Math.min(max,hp),mp:Math.min(capacity,mp),blade:name==='Aegislash'&&!!act().blade})
    if(name!=='Tinkaton')partyModels[name]=await field.standee(name,0,0)
   }
   if(bosses[id]&&!flags()[id]){
    if(id==='court')field.setBisharpEntry(true)
    enemy(bosses[id],field.bossActor,id==='court'?[0,-3]:[0,-4],true)
    for(const g of world.bisharpParty)enemy('Pawniard',g.actor,posOf(g.actor),false,g.id)
    if(id==='gate')for(let i=0;i<2;i++){
     const actor=await field.standee('Skrelp',0,0);actor.visible=false;arenaSkrelp.push(actor)
    }
   }else if(field.dungeon&&run){
    const d=field.dungeon
    const placements=runRules.campsFor(id,d,run,act().spawns?.[id])
    runCount=placements.length
    run.chestCount=d.caches.length
    for(const [index,at] of d.caches.entries()){
     const tier=catalog.chestTier(run.seed,index)
     const state=run.loot.includes(index)?'spent':run.broken.includes(index)?'loot':'closed'
     caches.push({index,at,tier,chest:field.makeCache(...at,state,tier)})
    }
    // Preserve identities even when a completed treasure floor rolls a new layout.
    for(const [i,g] of placements.entries()){
     const roster=run.rosters[i]??=[...g.names]
     enemyTotal+=roster.length
     if(run.won.includes(i))continue
     const units=[]
     for(const [j,species] of roster.entries()){
      const runKey=i+':'+j
      if(Object.hasOwn(run.defeated,runKey))continue
      const at=nearest([g.x,g.z+(roster.length===1?0:j?1:-1)],vacant)
      const actor=await field.standee(species,24*at[0],24*at[1])
      actor.userData.goal=at
      actor.userData.fieldEnemy=true
      const post=species==='Bisharp'&&g.ambush&&sameCell(at,g.ambush.den)?g.ambush:null
      actor.userData.ambushHidden=!!post
      field.occupied.set(String(at),actor)
      units.push({name:species,actor,at,corner:post,runKey})
     }
     if(units.length)camps.push({i,units})
    }
    engage()
   }else if(wild[id]&&!flags()[id]){
    const tables={bramble:['Ariados','Beedrill','Nuzleaf'],walls:['Durant','Pawniard']}
    const candidates=tables[id]||[wild[id]]
    act().spawns??={}
    const name=act().spawns[id]??=candidates[Math.floor(Math.random()*candidates.length)]
    const at=nearest([0,0],v=>passable(v)&&party.every(u=>delta(u.at,v)>1))
    enemy(name,await field.standee(name,0,0),at)
    if(id==='sluice')for(const [i,start] of [[0,[-5,0]],[1,[5,0]]]){
     const spot=nearest(start,v=>vacant(v)&&party.every(u=>delta(u.at,v)>2))
     enemy('Skrelp',await field.standee('Skrelp',0,0),spot,false,'sluice-skrelp-'+i)
    }
   }
   if(my!==serial)return
   {
    const current=field
    trip.mark(58)
    const combatants=party.concat(foes,camps.flatMap(c=>c.units)).map(u=>u.name)
    if(arenaSkrelp.length)combatants.push('Skrelp')
    if(combatants.includes('Aegislash'))combatants.push('Aegislash/Blade')
    const warm=trip.warm([...world.actors.keys(),...combatants,...({hill:['Froslass'],dig:['Froslass'],pool:['Froslass'],gate:['Floatzel'],mill:['Floatzel','Diancie'],ruin:['Aegislash']}[id]||[])],combatants,[],58,86)
    const allies=Object.entries(partyModels).map(([name,a])=>[a,name])
    const mobs=wild[id]?[...foes,...camps.flatMap(c=>c.units)].map(e=>[e.actor,e.name]):[]
    await current.prepareMotion(mobs,{allies,lead:()=>current.leader,
     foot:(a,action)=>a===partyModels.Froslass&&action==='Walk'?-4:null,spriteRow,spriteFrame,actionTicks,facing,stride,continuous:()=>!gridLocked()&&!!walk,town:['market','mill'].includes(id)})
    await warm
    if(my!==serial)return
    trip.mark(93)
   }
   if(partyModels.Aegislash&&act().blade)field.motion.form(partyModels.Aegislash,true)
   if(active()){
    initial=copy(party)
    plan()
   }
   field.setCrossingLights?.(routes())
   paint()
   field.flush?.(performance.now())
   if(field.dungeon){
    (act().wideDungeons??={})[id]=true
    // Keep an already staged position consistent if another checkpoint writes now.
    if(act().at)act().at=[...entry()]
   }
   frame.style.visibility='visible'
   delete stage.dataset.travel
   if(!await trip.finish()||my!==serial)return
   FieldAtlas.record(s,id)
   if(id==='court'&&active()&&!act().courtPoseSeen){
    const boss=foes.find(e=>e.boss)
    paint()
    Music.cue('cast','Sword draw')
    await present([job(boss,[0,1],'Pose')])
    if(my!==serial)return
    act().courtPoseSeen=true
    save()
   }
   close()
   arrival()
  }catch(e){
   if(my!==serial)return
   Trip.cancel()
   field=null;party=[];stage.replaceChildren()
   console.error(e)
   menu('Travel interrupted',[choice('Retry',load),choice('Cloverbridge',returnTown)],null,'error',e.message)
  }
 }
 function pendingOrchardReturn(){
  const f=flags()
  return !!(f.orchardReturn&&f.pool&&!f.harvest&&act().friends.includes('Froslass'))
 }
 function returnForOrchardReward(){
  if(areaId()==='market')return talkTo('Tsareena')
  travelTo('market','pine',[-12,-9])
  save()
 }
 function arrival(){
  const id=areaId()
  // A stored handoff resumes after a reload or a failed area load, without
  // paying the reward until the actual Tsareena/Sewaddle scene finishes.
  if(pendingOrchardReturn())return returnForOrchardReward()
  if(id==='gate'&&flags().gate)return riverEnd()
  if(id==='mill'&&flags().boarding&&!flags().sailed)return departure()
  if(id==='market'&&!flags().market){
   speak(['market'],()=>film('orchardDisperse',()=>{
    field.encounter();flags().market=true;checkpointAct();close()
   }))
  }else if(id==='mill'&&once('arrival')){
   speak(['arrival'],()=>{checkpointAct();close()})
  }else if(id==='hill'&&flags().pool&&!flags().iceAsked)recruit('Froslass',['hills','repair'])
  else if(id==='ruin'&&flags().court&&!flags().guardAsked)recruit('Aegislash',['mend','duty'])
  else if(id==='mill'&&flags().gate&&!flags().paid){
   film('willowVisit',()=>speak(actLines.dock.filter((_,i)=>i!==6),()=>film('willowReturn',()=>{
    once('paid',()=>s.coins+=200)
    checkpointAct()
    giveStone(true)
   })))
  }else if(id==='mill'&&flags().paid&&!flags().stone)giveStone(false)
  else if(id==='mill'&&flags().sailed){
   if(field?.finale)film('ferryLoop',()=>titleCard())
   else titleCard()
  }
  else if(id==='gate'&&!flags().dhelmiseAwake)stageDhelmise('awakening',actLines.anchor,()=>{
   flags().dhelmiseAwake=true;checkpointAct();paint()
  })
  else if(bosses[id]&&id!=='gate')speak([{pool:'mud',court:'steel'}[id]])
  else{
   if(id==='dig'&&excavationOpened())once('breachCharted',()=>{
    toast('North passage cleared • Willowbank exit charted')
    logEvent('The northern breach is clear. Follow the new exit on the map.')
   })
   checkpointAct()
  }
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
   if(yes&&!act().friends.includes(name)){
    Music.cue('recruit');act().friends.push(name)
    if(ice&&flags().pool&&!flags().harvest)flags().orchardReturn=true
   }
   checkpointAct()
   act().order=['Tinkaton',...act().friends]
   save()
   speak([yes?(ice?'joinIce':'joinGuard'):(ice?'declineIce':'declineGuard')],()=>{
    if(!yes)return close()
    act().order=['Tinkaton',...act().friends]
    if(ice&&pendingOrchardReturn())return returnForOrchardReward()
    load()
   })
  }
  speak(intro,()=>menu(name+' • Party restored',[choice('Travel together',()=>answer(true)),choice('Maybe later',()=>answer(false))],null,'recruit'))
 }
 function stageDhelmise(kind,lines,done){
  const current=field
  stopWalking();cancelAnimationFrame(drawing);drawing=0
  hud.hidden=true;g.clearRect(0,0,1152,648);modal='film';views.replaceChildren();refreshTest()
  let shown=false,finished=false
  const finish=()=>{
   if(finished||current!==field)return
   Music.quiet=false;finished=true;advanceScene=null;current?.finale.stop()
   close();done()
  }
  const show=cue=>{
   if(shown||finished||current!==field)return
   shown=true
   speak(lines,finish,page=>{
    const i=lines.indexOf(page)
    Music.quiet=kind==='river'&&i>=1&&i<4
    if(kind==='river'&&i===12)Music.scene='river'
    cue?.(i)
   })
  }
  advanceScene=()=>{current.finale.stop();show()}
  current.finale.run(kind,partyModels,show,k=>Music.cue(k)).catch(err=>{
   console.warn('Dhelmise cinematic unavailable',err);current.finale.stop();show()
  })
 }
 function riverEnd(){
  paint()
  stageDhelmise('river',actLines.current,()=>speak([['','Received three Plate Fragments and one Water Gem.']],()=>{
   act().area='mill';act().at=null;act().from='gate';save()
   travelTo('mill','gate')
  }))
 }
 const reforgeReminder=['Floatzel','Before we leave, Drednaw wants a word. Swing by the workshop, then come back when your hammer is ready.']
 function departure(){
  if(craftLevel()<2&&!flags().sailed){delete flags().boarding;checkpointAct();return speak([reforgeReminder])}
  flags().boarding=true
  checkpointAct()
  film('ferry',()=>speak(actLines.sail.slice(4).filter((page,i)=>page[0]||i>=10),()=>{
   flags().sailed=true;delete flags().boarding;checkpointAct();titleCard(true)
  }))
 }
 function titleCard(preview=false){
  Music.scene=ferryView?'ferry':'ending'
  if(!ferryView)field?.finale.stop()
  modal='card'
  ui.style.zIndex='52';hud.hidden=true;g.clearRect(0,0,1152,648)
  views.innerHTML='<div class="mask card'+(ferryView?' ferryView':'')+'">ACT II<br>THE RIVERLANDS</div>'
  button(views.firstChild,choice('Return to title',home))
  button(views.firstChild,choice('Chapter 2 preview',trailer))
  views.querySelector('button').focus()
  if(preview)trailer()
  refreshTest()
 }
 function trailer(){
  modal='preview'
  const cards=[
   ['Crystal Court','A new hammer','Rose facets catch the light beyond the river.','#ffc0df'],
   ['Tier 2   /   Tier 3','Plate Fragments','New tiers of Fragments for the forge.','#89e4ee'],
   ['Hatterene','Future recruit','A quiet place to heal at the ferry landing.','#f8aee5'],
   ['Oricorio','Future recruit','At the river market, a dancer answers the signal bell.','#ffcf73'],
   ['Hellfire Foundry','Hammer Transmog   1 / 5','Hot seams flare with every strike.','#ff8956'],
   ['Slime Mold','Hammer Transmog   2 / 5','A wobble, a flick and a splash.','#bafe82'],
   ['Mossbound Boulder','Hammer Transmog   3 / 5','River stone, living moss and a knotted branch.','#add989'],
   ['Seraph’s Bell','Hammer Transmog   4 / 5','White wings scatter sparks on the downswing.','#ffe599'],
   ['Mawile Maw','Hammer Transmog   5 / 5','Watch the jaws when the hammer rests.','#ffbc87']
  ]
  let index=0
  function show(){
   const [name,type,copy,color]=cards[index]
   const last=index===cards.length-1,skin=index>=4
   if(!skin)Music.cue(['signal','fragment','use','bell'][index])
   const swing=['fire','slime','moss-swing','bell','maw'][index-4]
   const art=label=>`<canvas width="154" height="106" aria-label="${name} ${label}"></canvas>`
   const animationPair=`<div class="transmog-pair"><figure>${art('idle animation')}<figcaption>Idle</figcaption></figure><figure>${art('attack animation')}<figcaption>Attack</figcaption></figure></div>`
   views.innerHTML=`<div class="mask preview" style="--accent:${color}" role="dialog" aria-label="Chapter 2 preview">
   <style>
   #journey .preview{display:grid;grid-template-rows:auto 1fr auto;box-sizing:border-box;padding:3cqw 6cqw;background:radial-gradient(ellipse at 32% 47%,#353359,#14152f 58%,#090e1e);font:2.55cqw/1 Jersey10,monospace}
   .preview header,.preview footer{display:flex;justify-content:space-between;align-items:center;color:#ffe0a1}
   .preview header{border-bottom:2px solid #96724f;padding-bottom:1.2cqw;letter-spacing:.13cqw}
   .preview article{display:grid;grid-template-columns:50% 1fr;align-items:center;gap:3cqw}
   .preview article.with-transmog{grid-template-columns:minmax(0,2.4fr) minmax(0,1fr);gap:2.25cqw}
   .preview .transmog-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.25cqw}
   .preview .transmog-pair figure{margin:0;min-width:0;background:#252440;border:1px solid #4e4769}
   .preview .transmog-pair figcaption{text-align:center;color:#e8daf3;border-top:1px solid #4e4769;padding:.65cqw}
   #journey .preview canvas{display:block;position:static;width:100%;height:auto;image-rendering:pixelated;background:transparent}
   .preview h2{font:5.1cqw/.91 Jersey10;margin:1.2cqw 0;color:white;text-shadow:0 .3cqw #090a17}
   .preview strong{color:var(--accent)!important}
   .preview p{margin:1.5cqw 0 0;color:#ddd9ec;line-height:1.08}
   #journey .preview button{min-height:5cqw;min-width:15cqw;background:#272542;border:2px solid #84749d;color:#fff0d1;touch-action:manipulation}
   #journey .preview button:focus,#journey .preview button:hover{background:#513653;border-color:var(--accent)}
   .preview button:disabled{opacity:.35}
   </style>
   <header><span>CHAPTER 2　◆　THE RIVERLANDS</span><span>FUTURE UPDATE　0${index+1} / 09</span></header>
   <article class="${skin?'with-transmog':''}">${skin?animationPair:art('illustration')}<div aria-live="polite"><strong>${type}</strong><h2>${name}</h2><p>${copy}</p></div></article>
   <footer><button data-prev ${index?'':'disabled'}>‹ Back</button><button data-close>Close</button><button data-next>${last?'Finish':'Next ›'}</button></footer></div>`
   const el=views.querySelector('.preview'),panes=[...el.querySelectorAll('canvas')].map(c=>c.getContext('2d'))
   const ctx=panes.at(-1),idle=skin?panes[0]:null
   const prev=el.querySelector('[data-prev]'),next=el.querySelector('[data-next]')
   prev.onclick=()=>{if(index){index--;show()}}
   next.onclick=()=>{if(last)titleCard();else{index++;show()}}
   el.querySelector('[data-close]').onclick=()=>titleCard()
   next.focus({preventScroll:true})
   for(const pane of panes)pane.imageSmoothingEnabled=false
   const still=matchMedia('(prefers-reduced-motion: reduce)').matches||settings.reducedMotion
   const images={}
   for(const key of [['court'],[],['healer'],['oricorio-preview'],['fire'],['slime'],['moss-swing'],['bell'],['maw','lick']][index]){
    const im=images[key]=new Image()
    im.src=key==='healer'?'assets/Hatterene/portrait/Normal.png':'story/forge/'+key+'.png'
   }
   const start=performance.now()
   let idleBody,idleFloor,sounded=false
   function idleLoop(t){
    idle.clearRect(0,0,154,106)
    idle.fillStyle='#252440';idle.fillRect(0,0,154,106)
    const im=images[swing]
    if(!im?.naturalWidth)return
    if(!idleBody){
     // Separate the idle cel's sprite from its painted floor so the feet and
     // stage stay put while the upper silhouette breathes.
     const layer=()=>Object.assign(document.createElement('canvas'),{width:154,height:106})
     idleBody=layer();idleFloor=layer()
     const body=idleBody.getContext('2d',{willReadFrequently:true}),floor=idleFloor.getContext('2d')
     body.drawImage(im,0,0,154,106,0,0,154,106)
     const bodyPixels=body.getImageData(0,0,154,106),floorPixels=floor.createImageData(154,106)
     const p=bodyPixels.data
     for(let i=77*154*4;i<p.length;i+=4){
      if((p[i]===45&&p[i+1]===40&&p[i+2]===70)||(p[i]===81&&p[i+1]===71&&p[i+2]===102)){
       floorPixels.data.set(p.subarray(i,i+4),i);p[i+3]=0
      }
     }
     body.putImageData(bodyPixels,0,0);floor.putImageData(floorPixels,0,0)
    }
    idle.drawImage(idleFloor,0,0)
    const phase=t%6200
    if(index===8&&phase>=4100&&phase<4820&&images.lick?.naturalWidth){
     const f=Math.floor((phase-4100)/80)
     idle.drawImage(images.lick,76*f,0,76,65,39,27,76,65)
     return
    }
    const breath=still?0:Math.round(Math.sin(t/290)*(index===5?3:1.5))
    idle.drawImage(idleBody,0,0,154,82,0,-breath,154,82+breath)
    if(still||index===6||index===8)return
    // Light from hot seams, drifting slime bubbles, or a bell glint.
    const drift=t%1200/1200
    idle.globalAlpha=Math.sin(Math.PI*drift)*.85
    idle.fillStyle=color
    const x=Math.round(index===4?55+drift*4:index===5?57-drift*4:64)
    const y=Math.round((index===7?43:52)-drift*12)
    idle.fillRect(x,y,2,2)
    if(index===7)idle.fillRect(x-1,y+1,4,1)
    idle.globalAlpha=1
   }
   function draw(){
    if(!el.isConnected)return
    const t=still?0:performance.now()-start
    function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)}
    function sprite(key,count=1,f=0,scale=1,y=0){
     const im=images[key]
     if(!im?.naturalWidth)return
     const w=im.width/count,h=im.height
     ctx.drawImage(im,w*f,0,w,h,Math.round(77-w*scale/2),Math.round(53-h*scale/2)+y,w*scale,h*scale)
    }
    ctx.clearRect(0,0,154,106)
    box(0,0,154,106,'#252440')
    for(let i=0;i<34;i++)box(6+i*31%143,7+i*17%90,1,1,i%3?'#484465':color)
    if(index===0)sprite('court',1,0,2)
    if(index===1){
     for(let n=0;n<2;n++){
      const x=28+59*n,y=32+Math.sin(t/550+n)*2
      for(const [u,v] of (n?[[0,0],[1,0],[1,1],[2,1]]:[[0,1],[1,1],[1,0]])){
       const a=x+u*14,b=y+v*14
       box(a-1,b-1,15,15,'#100f22');box(a,b,13,13,n?'#a572db':'#398aaa');box(a+1,b+1,11,8,n?'#ffc5ff':color);box(a+2,b+2,6,2,'white')
      }
      for(let j=0;j<n+2;j++)box(x+9+j*5,69,3,7,'#ffce89')
     }
    }
    if(index===2)sprite('healer',1,0,2)
    if(index===3){
     sprite('oricorio-preview',1,0,2,-3)
     // Market-bell motif beside the dancer. The portrait is teaser art, not a fixed form choice.
     box(128,55,2,5,'#e3a557');box(122,61,14,12,'#9e603f');box(124,60,10,12,color)
     box(120,72,18,2,color);box(127,74,4,3,'#e3a557')
    }
    if(skin){
     idleLoop(t)
     const f=t%2700
     const cel=still?6:f<350||f>=1480?0:
      f<830?1+Math.floor((f-350)/96):f<1000?6:7+Math.min(5,Math.floor((f-1000)/80))
     if(!sounded&&!still&&cel===6&&images[swing]?.naturalWidth){
      sounded=true;Music.cue(swing)
     }
     sprite(swing,14,cel)
    }
    if(!still||Object.values(images).some(im=>!im.complete))setTimeout(draw,45)
   }
   draw()
  }
  show()
 }

 function talkTo(name){
  speakingNPC=name
  const npc=world.actors.get(name)
  if(npc?.userData.resident){
   pauseResidents(true)
   const [x,z]=posOf(npc),[a,b]=party.find(u=>u.name==='Tinkaton')?.at||entry()
   speakingResident=npc.userData.resident
   speakingResident.talk=(Math.round(Math.atan2(a-x,b-z)*4/Math.PI)+8)%8
  }
  const f=flags(),id=areaId()
  if(id==='mill'){
   const line=[name,actLines[f.gate?'after':'before'][name]]
   if(name==='Drednaw'&&f.gate&&craftLevel()<2){
    const intro=f.workshop?[line]:['workshop','tools']
    return speak([...intro,
     ['Drednaw','See where the grip meets the head? I can set a gold cell there without disturbing your Fragments.'],
     ['Drednaw','Fit any Fragment over it. The extra effect depends on the stat.'],
     ['','Hammercraft upgraded to Lv. 2 • 17 slots and a gold cell unlocked.']
    ],()=>{
     f.workshop=true
     Music.cue('reforge');act().hammerLevel=2
     field?.motion?.reforge().catch(err=>console.warn('Hammer refresh on next travel',err))
     checkpointAct()
     remold('Drednaw')
    })
   }
   if(name==='Drednaw'&&!f.workshop){
    return speak(['workshop','tools'],()=>{flags().workshop=true;checkpointAct();remold('Drednaw')})
   }
   if(name==='Drednaw')return speak([line,'repeatTools'],()=>remold('Drednaw'))
   if(name==='Floatzel'&&f.stone){
    if(craftLevel()<2)return speak([line,reforgeReminder])
    return speak([line],()=>menu('Ferry to the Riverlands',[choice('Depart',()=>speak(actLines.sail.slice(0,4),departure))]))
   }
   if(name==='Indeedee'){healAll();checkpointAct();return speak([line,['','Party restored.']])}
   if(name==='Lanturn')return speak([line],()=>shop('Lanturn',line[1]))
   const extra={Lotad:'lotad',Bibarel:act().friends.includes('Aegislash')&&'guards',Floatzel:act().friends.includes('Froslass')&&'ice',Ludicolo:party.length===3&&'inn'}[name]
   return speak(!f.gate&&extra?[line,extra]:[line])
  }
  if(name==='Froslass'||name==='Aegislash'){
   const ice=name==='Froslass'
   if(f[ice?'pool':'court'])return recruit(name)
   const finish=()=>{flags()[ice?'ice':'guard']=true;checkpointAct();close()}
   if(ice)return speak(['frost'],finish)
   if(f.guard)return speak(['crest'],finish)
   const stolen=actLines.stolen
   return speak(['watch','release',...stolen.slice(0,8)],()=>film('interception',()=>{
    speak([...stolen.slice(11),'crest'],finish)
   }))
  }
  if(name==='Swampert')return speak([['Swampert','Plenty of soft earth here. And no houses downhill.']])
  if(name==='Tsareena'&&f.pool&&!f.harvest){
   const pouch=()=>{
    speakingNPC='Sewaddle'
    speak(['pouch'],()=>{
     once('harvest',()=>{s.coins+=100;act().berries.Oran=3})
     delete f.orchardReturn
     checkpointAct()
     speak([['','100 gold • Berry pouches unlocked. Return to Cloverbridge for news.']])
    })
   }
   return speak(['harvest'],()=>{
    if(f.sewaddleArrived)return pouch()
    film('sewaddleApproach',()=>{
     f.sewaddleArrived=true
     checkpointAct()
     pouch()
    })
   })
  }
  if(name==='Tropius'&&id==='market'){
   if(party.every(u=>u.hp===u.max&&u.mp===u.capacity))
    return speak([['Tropius','You’re all looking well. Come see me if you need to rest.']])
   return speak([['Tropius','You look worn out. Rest here a moment.']],()=>{
    healAll();checkpointAct();logEvent('Tropius restored the party.')
    speak([['','Party HP and MP fully restored.']])
   })
  }
  if(name==='Appletun'&&f.harvest)return shop('Appletun','Fresh from the orchard. Take a look!')
  const townsfolk={
   Tsareena:f.harvest?'The water is running again. Thank you!':'Follow Frostwood Trail to the hillside.',
   Lombre:'I had to throw out another basket.',Tropius:'There’s fresh earth all along the upper bank.',
   Combee:'The blossoms are opening again!',Appletun:'Froslass used to keep our fruit cool in summer.',
   Sewaddle:'I weave these pouches for the orchard workers.',Ludicolo:'That gate feeds every ditch in the orchard.',
   Cherubi:'I heard the hillside rumbling last night.'
  }
  speak([[name,townsfolk[name]||'Good to see you.']])
 }
 function shop(name,line){
  const prices={Oran:15,Leppa:25,Pecha:20,Rawst:20,Cheri:20,Chesto:20,Aspear:20,Persim:20,Lum:40}
  const a=act()
  if(!Array.isArray(a.stock)||!a.stock.some(n=>Object.hasOwn(prices,n))){
   const pool=Object.keys(prices).slice(1)
   const take=()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]
   a.stock=['Oran',take(),take()]
   checkpointAct()
  }
  const stock=a.stock.filter(n=>Object.hasOwn(prices,n)).map(n=>({name:n,price:prices[n],description:berryEffects[n],icon:'story/berries/'+n+'.png',owned:()=>a.berries?.[n]||0}))
  stopWalking();pauseResidents(true);hud.hidden=true;g.clearRect(0,0,1152,648)
  ui.style.zIndex='52';modal='shop';field?.setConversation?.(true);back=close;options=[]
  const box=document.createElement('div')
  views.replaceChildren(box)
  shopControls=MerchantShop.open(box,{name,line,location:namesById[areaId()],portrait:expression(name,line),stock,wallet:()=>s.coins,buy:(n,quantity)=>{
   if(modal!=='shop'||a!==act()||!a.stock.includes(n)||!Object.hasOwn(prices,n)||!Number.isInteger(quantity)||quantity<1||quantity>99)return false
   const cost=prices[n]*quantity
   if(!(s.coins>=cost))return false
   s.coins-=cost
   const berries=a.berries??={}
   berries[n]=(berries[n]||0)+quantity
   checkpointAct();Music.cue('trade')
   return true
  },close})
  refreshTest()
 }
 function shapeKey(cells){
  return [1,-1].flatMap(i=>[1,-1].flatMap(j=>[true,false].map(swap=>{
   const pts=cells.map(([x,y])=>swap?[i*y,j*x]:[i*x,j*y])
   const left=Math.min(...pts.map(a=>a[0])),top=Math.min(...pts.map(a=>a[1]))
   return pts.map(([x,y])=>[x-left,y-top]).sort().join('|')
  }))).sort()[0]
 }
 // Same index order as the six Fragment stats in game.js. Caps are percentages
 // per generated fragment, not per enemy defeated or per chest slot.
 const fragmentStatWeights=Object.freeze([24,24,18,15,12,7])
 function rollFragmentStat(draw=Math.random()){
  let roll=draw*100
  for(const [stat,weight] of fragmentStatWeights.entries()){
   if(roll<weight)return stat
   roll-=weight
  }
  return fragmentStatWeights.length-1
 }
 function fragment(inputs=[],tier=1){
  const all=Object.keys(SHP)
  const weights=all.map(n=>{
   const key=shapeKey(block(0,n).cells)
   return 1-.8*inputs.filter(b=>shapeKey(b.cells)===key).length/(inputs.length||1)
  })
  let roll=Math.random()*weights.reduce((a,b)=>a+b,0)
  const shape=all.find((n,i)=>(roll-=weights[i])<=0)||'single'
  return {...block(rollFragmentStat(),shape),tier}
 }
 function remold(smithId){
  const workshop=Remolding.workshop(smithId)
  if(!workshop)return close()
  stopWalking()
  hud.hidden=true
  if(field)g.clearRect(0,0,1152,648)
  Music.bench=true;modal='remold';back=close;options=[]
  ui.style.zIndex='52'
  views.innerHTML='<div class="mask"></div><div class="rem-screen" role="dialog" aria-modal="true" aria-labelledby="rem-title"></div>'
  const root=views.querySelector('.rem-screen')
  const loose=()=>s.bag.filter(b=>!b.at)
  const tiers=()=>[...new Set([1,...loose().map(b=>b.tier||1),tier])].sort((a,b)=>a-b)
  let tier=Math.min(...loose().map(b=>b.tier||1));if(!Number.isFinite(tier))tier=1
  let count=5,selected=[],results=[]
  const available=()=>loose().filter(b=>(b.tier||1)===tier)
  function draw(){Remolding.render(root,{workshop,tier,tiers:tiers(),count,selected,available:available(),results},action)}
  function action(key){
   if(key==='back'){close();if(!field){hud.hidden=false;refresh()}return}
   if(key==='again'){results=[];draw();return}
   if(results.length)return
   if(key==='commit'){
    if(selected.length!==count||selected.some(b=>!available().includes(b)))return
    results=Array.from({length:count*3/5},()=>fragment(selected,tier))
    s.bag=s.bag.filter(b=>!selected.includes(b)).concat(results)
    selected=[]
    checkpointAct()
    Music.cue('remold')
   }else if(key.startsWith('batch')){
    count=Number(key.slice(5))
    selected=selected.slice(0,count)
   }else if(key.startsWith('tier')){
    const next=Number(key.slice(4))
    if(next!==tier){tier=next;selected=[]}
   }else if(key.startsWith('choose')){
    const b=available()[Number(key.slice(6))]
    if(selected.includes(b)){Music.cue('lift');selected=selected.filter(x=>x!==b)}
    else if(b&&selected.length<count){Music.cue('fit');selected.push(b)}
   }else if(key.startsWith('take')){Music.cue('lift');selected.splice(Number(key.slice(4)),1)}
   draw()
  }
  draw()
 }
 const freezeChanceByMove={'Ice Beam':.30,'Frost Breath':.30}
 const books={
 Aegislash:[
 ['Steel Slash',0,0,1,'Steel','Adjacent strike','Attack'],
 ['King’s Shield',0,10,0,'Steel','Halve next hit • counter adjacent','Charge','Rotate'],
 ['Shadow Sneak',0,3,1.15,'Ghost','First enemy in 3 tiles','Charge','Shoot'],
 ['Shadow Claw',15,4,1.25,'Ghost','Three tiles across front','Charge','Swing'],
 ['Wide Guard',18,12,0,'Steel','Party damage −40% this phase','Charge','Double'],
 ['Iron Defense',28,5,0,'Steel','Party DEF +4 for 3 turns','Rotate'],
 ['Sacred Sword',35,10,2.4,'Fighting','Pierce 6 tiles','Charge','Attack']],
 Froslass:[
 ['Ice Shard',0,0,1,'Ice','First enemy in 2 tiles','Shoot'],
 ['Icy Wind',0,3,1.6,'Ice','2×2 within 3 • push 1','Charge','Shoot'],
 ['Ice Beam',0,7,2.4,'Ice','Pierce 4','Charge','Shoot'],
 ['Hex',18,4,2.1,'Ghost','Range 3 • +50% vs status','Twirl','Shoot'],
 ['Frost Breath',26,7,1.9,'Ice','2×3 within 4','Charge','Strike'],
 ['Ice Screen',36,7,0,'Ice','Wall ahead • 3 tiles for 2 turns','Twirl'],
 ['Blizzard',40,14,1.35,'Ice','4×4 within 5 • two ticks • delay movement','Charge','Twirl','Shoot']]}
 const spells={}
 for(const [who,list] of Object.entries(books))list.forEach(([name,level,mp,power,type,desc,...clips],i)=>{
  const id=(who==='Aegislash'?10:20)+i
  const freezeChance=who==='Froslass'?(freezeChanceByMove[name]??0):0
  spells[id]={id,who,name,level,mp,power,type,desc:freezeChance?desc+' • '+Math.round(freezeChance*100)+'% freeze':desc,clips,freezeChance}
 })
 const known=name=>Object.values(spells).filter(m=>m.who===name&&m.id%10&&s.level>=m.level)
 function slots(name){
  const pool=known(name).map(m=>m.id),sets=act().loadouts??={}
  const valid=(Array.isArray(sets[name])?sets[name]:[]).filter(id=>pool.includes(id))
  return sets[name]=[...new Set([...valid,...pool])].slice(0,4)
 }
 function kit(name){
  if(name==='Tinkaton')return {basic:{name:'Hammer'},bar:moves().map(id=>id?{...moveInfo[id],mp:gear?.cost({name},moveInfo[id].mp,id)??moveInfo[id].mp}:null)}
  if(!books[name])return null
  const info=id=>({...spells[id],mp:gear.cost({name},spells[id].mp,id)})
  return {basic:spells[name==='Aegislash'?10:20],bar:slots(name).map(info)}
 }
 function manage(name){
  packMenu()
  views.querySelectorAll('.splitBag .partyTile').forEach(card=>{
   if(card.dataset.member===name&&card.getAttribute('aria-expanded')==='false')card.click()
  })
 }
 let cursor=null,ice=[],storms=[],guard=-1,iron=-1,shield=null,effects=[]
 const hammerWalls=new Map()
 let lastGigaton=-Infinity
 function hammerWall(at){
  const wall=hammerWalls.get(String(at))
  if(wall?.until<turn){hammerWalls.delete(String(at));return null}
  return wall
 }
 function fieldWall(at){
  return hammerWall(at)||(icy(at)?{kind:'screen'}:items?.ownWall?.(at)?{kind:'block'}:null)
 }
 function breakFieldWall(at){
  const wall=fieldWall(at)
  if(!wall)return
  if(wall.kind==='screen')ice=ice.map(z=>({...z,cells:z.cells.filter(v=>!sameCell(v,at))})).filter(z=>z.cells.length)
  else if(wall.kind==='block')items?.removeWall?.(at)
  else hammerWalls.delete(String(at))
  Music.cue(['ice','screen'].includes(wall.kind)?'shatter':'break')
 }
 function hammerPlan(id){
  const dormant=at=>camps.some(c=>c.units.some(e=>sameCell(e.at,at)))
  return TinkatonMoves.plan(id,{
   at:entry(),dir:dirs[act().dir??0],cursor,
   floor:at=>field.floor(...at)&&field.visibleTile(...at),
   blocked:at=>field.occupied.has(String(at))&&!dormant(at),
   terrain:fieldWall,
   unit:at=>findEnemy(at)||(dormant(at)?{dormant:true}:null)||(closedChestAt(at)?{chest:true}:null),
   occupied:at=>party.slice(1).some(u=>sameCell(u.at,at))||(!active()&&routes().some(r=>onCrossing(r,at))),
   large:e=>e?.large||e?.boss||e?.post||e?.dormant||e?.chest})
 }
 function resetArts(){cursor=shield=null;ice=[];storms=[];effects=[];guard=iron=-1}
 const atRange=(p,d,k)=>p.map((v,i)=>v+d[i]*k)
 const icy=p=>ice.some(z=>z.end>=turn&&z.cells.some(c=>sameCell(c,p)))
 const targeted=id=>[21,23,24,26].includes(id)
 function areaFor(id){
  const a=entry(),d=dirs[act().dir],side=[-d[1],d[0]]
  const open=p=>field.visibleTile(...p)&&!items.blocked(p)&&!closedChestAt(p)&&(field.floor(...p)||findEnemy(p))
  if(id===11)return [a]
  if(id===14||id===15)return party.filter(u=>u.hp).map(u=>u.at)
  if(id===13||id===25){
   const row=d[0]&&d[1]?[[d[0],0],d,[0,d[1]]].map(v=>plus(a,v)):[-1,0,1].map(i=>atRange(plus(a,d),side,i))
   return id===25?(row.every(p=>open(p)&&vacant(p))?row:[]):row.filter(open)
  }
  if(targeted(id)){
   const r=id===26?5:id===24?4:3,c=cursor||atRange(a,d,2)
   if(delta(a,c)>r||!open(c))return []
   if(id===23)return [c]
   const w=id===26?4:2,h=id===24?3:w,out=[]
   for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    const p=[c[0]+i-Math.floor((w-1)/2),c[1]+j-Math.floor((h-1)/2)]
    if(open(p))out.push(p)
   }
   return out
  }
  const cells=[]
  for(let i=1;i<=({10:1,12:3,16:6,20:2,22:4}[id]||0);i++){
   const p=atRange(a,d,i),prev=atRange(a,d,i-1)
   if(!open(p)||d[0]&&d[1]&&(!open([prev[0],p[1]])||!open([p[0],prev[1]])))break
   cells.push(p)
   if([12,20].includes(id)&&(findEnemy(p)||!active()&&camps.some(c=>c.units.some(e=>e.actor.material.visible&&sameCell(e.at,p)))))break
  }
  return cells
 }
 const disabled=e=>e.silencedUntil>=turn
 const stalled=e=>e.holdUntil>=turn
 function statusRoll(e,id,roll=Math.random){
  if(id<=20||!e.hp)return
  if(!disabled(e)&&roll()<.45){e.silencedUntil=turn+5;burst(31,[e.at]);Music.cue('cast','Disable')}
  const freezeChance=spells[id]?.freezeChance
  if(freezeChance&&!e.boss&&!e.post&&roll()<freezeChance){
   items.freeze(e);burst(32,[e.at]);Music.cue('cast','Freeze')
  }
 }
 function burst(id,cells){effects.push({id,origin:[...entry()],cells:cells.map(c=>[...c]),start:performance.now(),frames:0})}
 function strikeCells(m,cells,u,storm=null){
  const hits=new Set(cells.map(findEnemy).filter(Boolean)),reactions=[]
  let dealt=0,killed=false
  const criticalRoll=Math.random()
  for(const e of hits){
   const hex=m.id===23&&(disabled(e)||stalled(e)||items.ailing(e))?1.5:1
   let critical=false
   const amount=gear.outgoing(u,e,Math.round(memberStats(u.name).atk*m.power*hex),{element:m.type,skill:m.id%10?m.id:0,actionId:m.id,superEffective:isStrong(m.type,e),criticalChance:u.name==='Tinkaton'?hammerChance()/100:.05,criticalMultiplier:u.name==='Tinkaton'?hammerCrit()/100:1.5,criticalRoll,onCritical:v=>critical=v})
   const hit=damageEnemy(e,amount,{critical})
   if(!hit)continue
   const cell=cells.find(c=>owned(e).some(p=>sameCell(p,c)))
   if(m.id===16&&sword)sword.contacts.push(cell)
   else CombatFX.emit('contact',cell,[cell])
   dealt+=hit;killed||=!e.hp
   const dir=e.at.map((x,i)=>Math.sign(x-u.at[i]))
   reactions.push(reaction(e,dir))
   logEvent(u.name+' • '+m.name+' • '+e.name+' −'+hit,'cast')
   if(e.hp){
    if(m.id===21&&!e.post&&!e.large){
     const p=plus(e.at,dir)
     if(vacant(p)&&(!dir[0]||!dir[1]||passable([p[0],e.at[1]])&&passable([e.at[0],p[1]]))){e.at=p;Music.cue('push')}
    }
    const first=!storm||!storm.delayed.has(e)
    if(storm&&first){
     storm.delayed.add(e);e.holdUntil=Math.max(turn-1,e.holdUntil??-1)+1
    }
    if(first)statusRoll(e,m.id)
   }
  }
  if(!dealt)Music.cue('miss')
  return {dealt,killed,reactions}
 }
 async function companionCast(u,id){
  const m=spells[id]
  if(!m||m.who!==u.name||!u.hp||id%10&&!slots(u.name).includes(id))return
  const cost=id%10?gear.cost(u,m.mp,id):0,cells=areaFor(id)
  if(u.mp<cost||!cells.length||id===23&&!findEnemy(cells[0])&&!(!active()&&camps.some(c=>c.units.some(e=>e.actor.material.visible&&sameCell(cells[0],e.at))))){
   message=u.mp<cost?'Low MP':'No valid target';Music.cue('miss');hudAct();return
  }
  if(!active()&&m.power){
   const campInRange=camps.find(c=>c.units.some(enemy=>enemy.actor.material.visible&&cells.some(t=>sameCell(t,enemy.at))))
   if(campInRange)beginCamp(campInRange,false)
  }
  cursor=null;u.mp-=cost
  if(u.name==='Aegislash'&&(id===11||m.power)){
   act().blade=u.blade=id!==11
   field.motion.form(partyModels[u.name],u.blade)
  }
  message=m.name
  hudAct()
  const action=job(u,dirs[act().dir],...(id===12?['Charge','Attack']:m.clips))
  if(id===12){
   const dest=cells.find(findEnemy)||cells.at(-1)
   action.sneak=dest.map((x,i)=>x-.38*dirs[act().dir][i])
  }
  if(id===16){
   swordLast=null;swordAge=0
   sword=Sacred.create([...u.at],cells)
   action.phase=sword.advance
   action.assets=Sacred.ready
  }else action.effect=k=>{if(!action.sent&&k>=.35){action.sent=true;Music.cue('cast',m.name);burst(id,cells)}}
  if(!await present([action])){if(id===16)sword=null;return}
  message=m.name
  let result={dealt:0,killed:false,reactions:[]}
  if(id===11)shield={owner:u,at:turn}
  else if(id===14)guard=turn
  else if(id===15)iron=turn+2
  else if(id===25)ice.push({cells,end:turn+1})
  else{
   const storm=id===26?{cells,u,delayed:new Set(),next:turn+1}:null
   if(storm)storms.push(storm)
   if(id===16)Music.cue('cast',m.name)
   result=strikeCells(m,cells,u,storm)
   if(result.dealt&&id!==16){effects=effects.filter(e=>e.id!==id);burst(id,cells)}
   if(!result.dealt)message+=' • Miss'
  }
  const post=gear.afterAction(u,result.dealt,{skill:id%10?id:0,actionId:id,connected:!!result.dealt,killed:result.killed,attacked:!!m.power,turn})
  const prior=u.hp
  if(post)u.hp=Math.max(0,Math.min(u.max,u.hp+(post.heal||0))-(post.recoil||0))
  if(u.hp<prior){Music.impact(true,!u.hp);result.reactions.push(reaction(u,dirs[act().dir]))}
  hudAct()
  if(id===16){swordLast=performance.now();sword.finish(0)}
  if(result.reactions.length&&!await present(result.reactions))return
  paint()
  if(foes.length)await resolve()
  else freeTurn()
 }
 function drawArts(project){
  const now=performance.now()
  g.save()
  function particles(id,cells,t,origin=entry()){
   CombatFX.draw(g,project,id,origin,cells,t)
   if(id===31||id===32){
    g.font='bold 13px monospace';g.fillStyle=id===31?'#df92ff':'#99edff'
    for(const c of cells){const p=project(...c);g.fillText(id===31?'DISABLE':'FREEZE',p.x-25,p.y-(id===31?65:80))}
   }
  }
  for(const wall of ice)if(wall.end>=turn)particles(25,wall.cells,0)
  for(const z of storms)if(!effects.some(e=>e.id===26&&e.cells.length===z.cells.length&&e.cells.every((c,i)=>sameCell(c,z.cells[i]))))CombatFX.draw(g,project,26,entry(),z.cells,0,0)
  effects=effects.filter(e=>{
   const t=e.t??.09
   if(t>=1)return false
   if(e.id===26&&t>.55&&!storms.length)return false
   particles(e.id,e.cells,t,e.origin)
   e.t=t+Math.min(.27,Math.max(0,now-e.start)/490);e.start=now
   return true
  })
  g.restore()
 }
 function control(u){
  const slot=party.indexOf(u),current=party[0]
  if(slot<1||u.hp<=0)return
  stopWalking();aim=null;hover=null;itemAim=null;itemTile=null
  // Slots keep their geography. Units keep their own gear, effects and resources.
  cursor=null
  const front=current.at
  current.at=u.at
  u.at=front
  Music.cue('swap');party[slot]=current
  party[0]=u
  field.motion.exchange(partyModels[current.name]||field.player,partyModels[u.name]||field.player)
  paint();field.motion.face(act().dir)
  if(!modal)hudAct()
 }
 function partyMenu(member){
  const items=[choice('Bag • Berries',()=>packMenu('berries'))]
  if(member==='Tinkaton')items.push(choice('Moves • Tinkaton',()=>manage('Tinkaton')))
  items.push(choice('Consumables and loot',packMenu))
  if(run?.revealed)items.push(choice('Dungeon map',showMap))
  for(const u of party){
   if(member&&member!==u.name)continue
   if(books[u.name])items.push(choice('Moves • '+u.name,()=>manage(u.name)))
   if(flags().stone||flags().heldItems)items.push(choice((gearModule.heldFor(act(),u.name)||'Held item')+' • '+u.name,()=>equipMenu(u)))

  }
  menu('Party • '+s.coins+' gold',items,close,'menu',party.map(u=>u.name+' '+u.hp+'/'+u.max+' HP • '+u.mp+' MP').join('   /   '))
 }
 function equipMenu(u){
  gearModule.normalizeEquipment(act())
  const worn=gearModule.heldFor(act(),u.name)
  const choices=Object.keys(catalog.heldCatalog).flatMap(name=>{
   const stock=(act().heldBag?.[name]||0)-Object.entries(act().equipment||{}).filter(([n,v])=>n!==u.name&&v===name).length
   if(stock<=0)return []
   const meta=catalog.heldCatalog[name]
   return [choice((worn===name?'◆ ':'')+name+' • '+meta.description,()=>{
    if(active())return
    gearModule.equipHeld(act(),u.name,name);checkpointAct();equipMenu(u)
   })]
  })
  if(worn&&!active())choices.unshift(choice('Unequip '+worn,()=>{gearModule.equipHeld(act(),u.name,null);checkpointAct();equipMenu(u)}))
  menu(u.name+' • Held item',active()?[]:choices,partyMenu,'menu',active()?'Equipment can only change outside battle.':worn||'One held item per Pokémon.')
 }
 function packMenu(tab=inventoryCategory,fromTab=false){
  if(modal!=='inventory')Music.cue('pack')
  inventoryCategory=Object.hasOwn(inventoryTabs,tab)?tab:'fragments'
  const choices=[]
  let content='',note=''
  switch(inventoryCategory){
   case 'fragments': content=inventoryFragments();break
   case 'keys': content=inventoryKeys();break
   case 'consumables':
    note='Choose an item, then click a tile or press Space. Esc cancels. Using an item spends one turn.'
    for(const [name,n,desc] of inventoryStock(kitBag(),n=>n,n=>catalog.consumableCatalog[n]?.description))if(desc){
     choices.push(choice(name+' ×'+n+' · '+desc,()=>{close();Music.cue('aim');itemAim=name;itemTile=[...entry()];aim=null;stopWalking();hudAct()}))
    }
    if(!choices.length)content=inventoryItemList([],'No consumables yet.')
    break
   case 'held':
    content=inventoryItemList(inventoryStock(act().heldBag,n=>n,n=>catalog.heldCatalog[n]?.description),'No held items yet.')
    if(!flags().stone&&!flags().heldItems)note='Held equipment unlocks after the sluice.'
    break
   case 'berries':
    content=berryInventory(act().berries)
    if(flags().harvest){
     note='Use a berry from the Bag or drag one into a pouch outside battle. The pouch is automatic.'

    }else note='Finish the orchard quest to unlock berry pouches.'
  }
  if(run?.revealed)choices.push(choice('Dungeon map',showMap))
  if(!fromTab||!views.querySelector('.splitBag'))menu('Bag',[],close,'inventory')
  showBag(views.querySelector('.mask'),party,content+(note?'<p>'+inventoryEscape(note)+'</p>':''),choices,id=>packMenu(id,true),close)
 }
 function showMap(){
  if(!field?.dungeon||!run?.revealed)return
  if(modal)close()
  updateMinimap(false)
  Minimap.openMap('local')
 }
 let pendingKitCue=null
 function kitCast(){
  if(!pendingKitCue)return
  Music.cue('cast',pendingKitCue)
  pendingKitCue=null
 }
 async function useKit(at=itemTile||entry()){
  if(!itemAim||modal||!items)return
  const name=itemAim,bag=kitBag(),here=field
  if(['Escape Rope','Revealing Lens'].includes(name)&&!run){message='Use this in a procedural dungeon';return hudAct()}
  if(!bag[name]){itemAim=null;return hudAct()}
  const user=party[0]
  const offensive=catalog.consumableCatalog[name]?.category==='offense'&&name!=='Stun Spike'||name==='Swap Wand'
  const ray=offensive&&!active()?items.preview(name,at):[]
  const candidates=ray.length?camps.filter(c=>c.units.some(e=>e.actor.material.visible&&field.visibleTile(...e.at)&&ray.some(t=>sameCell(t,e.at)))):[]
  const awakened=candidates.sort((a,b)=>Math.min(...a.units.map(e=>delta(e.at,entry())))-Math.min(...b.units.map(e=>delta(e.at,entry()))))[0]
  if(awakened)beginCamp(awakened,false)
  const before=foes.map(e=>[e,e.hp])
  pendingKitCue=name
  const result=items.use(name,at)
  if(!result.ok){
   pendingKitCue=null
   if(awakened){
    camps.unshift(awakened);camp=-1;foes=[];initial=null
    for(const u of awakened.units){
     u.actor.userData.ambushHidden=!!u.corner
     field.occupied.set(String(u.at),u.actor)
    }
   }
   Music.cue('back');message=result.message||'Invalid target';return hudAct()
  }
  kitCast();bag[name]--;itemAim=null;itemTile=null
  const dealt=before.reduce((n,[e,h])=>n+Math.max(0,h-e.hp),0)
  if(name==='Blast Seed'&&!dealt)Music.cue('miss')
  const change=gear?.afterAction(user,dealt,{attacked:dealt>0,actionId:'item:'+name,killed:before.some(([e,h])=>h>0&&!e.hp),turn})
  if(change){const prior=user.hp;user.hp=Math.max(0,Math.min(user.max,user.hp+(change.heal||0))-(change.recoil||0));if(prior>user.hp)Music.impact(true,!user.hp)}
  message=result.message||name
  if(result.exit){
   const exits=roadsGraph[areaId()]||[]
   const fallback={dig:'hill',pine:'market'}[areaId()]||exits[0]
   const safe=exits.includes(act().from)&&!bosses[act().from]?act().from:fallback
   checkpointAct();return travelTo(safe,areaId())
  }
  if(!field||field!==here)return
  if(!modal){logEvent(message,'cast');toast(message)}
  if(modal)return
  const hits=before.filter(([e,h])=>h>e.hp).map(([e])=>reaction(e,dirs[act().dir]))
  if(hits.length&&!await present(hits))return
  if(foes.length){await resolve();if(field===here&&name==='Revealing Lens'&&party.some(u=>u.hp)&&!modal)showMap();return}
  if(camps.length&&engage()){plan();paint();checkpointAct();return hudAct()}
  checkpointAct();freeTurn();if(name==='Revealing Lens')showMap()
 }
 function enemy(name,actor,at,boss=false,key=name){
  if(!actor)throw Error('Missing '+name)
  actor.userData.fieldEnemy=true
  const large=boss&&name!=='Bisharp'
  const max=boss?({Swampert:2000,Bisharp:1500,Dhelmise:3000})[name]:name==='Skrelp'?50:name==='Pawniard'?50:65
  for(const [k,obj] of field.occupied)if(obj===actor||obj?.name===name&&large)field.occupied.delete(k)
  const post=areaId()==='court'&&!boss?[...at]:null
  if(post)actor.userData.facePost(post)
  const e={name,actor,at,boss,large,key,max,hp:max,warnings:[],post,clock:{}}
  foes.push(e)
  return e
 }
 const guards=()=>foes.filter(e=>e.post&&e.hp)
 const dhelmiseReach=(e,at,origin=e.at)=>Math.min(...owned(e,origin).map(v=>delta(v,at)))
 function dhelmiseTargets(e){
  return [items?.decoy(),...party.filter(u=>u.hp&&!items?.hidden(u)).map(u=>u.at)]
   .filter(Boolean).sort((a,b)=>dhelmiseReach(e,a)-dhelmiseReach(e,b))
 }
 const anchorOpen=at=>field.floor(...at)&&!fieldWall(at)
 function dhelmiseStrike(e){
  for(const at of dhelmiseTargets(e)){
   const nearest=owned(e).find(p=>delta(p,at)===1&&field.canSeeThrough(p,at)&&
    (p[0]===at[0]||p[1]===at[1]||anchorOpen([p[0],at[1]])&&anchorOpen([at[0],p[1]])))
   if(nearest)return {name:'Strike',basic:true,cells:[[...at]],forward:at.map((x,i)=>x-nearest[i]),due:turn,damage:12}
  }
  return null
 }
 function applyAnchorPull(w){
  const units=party.map(u=>({u,at:u.at,anchored:!u.hp||!!items?.mitigatePush(u)}))
  const moves=field.bossTurns.anchorPull(w.pullLanes,units,
   to=>passable(to),(from,to)=>from[0]===to[0]||from[1]===to[1]||
    anchorOpen([from[0],to[1]])&&anchorOpen([to[0],from[1]]))
  for(const {unit,to} of moves){items?.noteMove(unit.u,to);unit.u.at=to}
  return moves.length
 }
 function skrelpSight(from,to){
  if(!field.canSeeThrough(from,to))return false
  const gap=delta(from,to)
  for(let i=1;i<=gap;i++){
   const cell=from.map((v,j)=>Math.round(v+(to[j]-v)*i/gap))
   if(!anchorOpen(cell))return false
  }
  return true
 }
 function skrelpEnter(from,to){
  return vacant(to)&&field.canSeeThrough(from,to)&&
   (from[0]===to[0]||from[1]===to[1]||anchorOpen([from[0],to[1]])&&anchorOpen([to[0],from[1]]))
 }
 function skrelpPlan(e){
  const targets=dhelmiseTargets(e),canStep=skrelpRules.skrelpMovesOn(turn,e.joinedTurn??0)&&
   !stalled(e)&&(!items||items.enemyCanMove(e))
  const {shot,step}=skrelpRules.skrelpChoice(e.at,targets,{clear:skrelpSight,enter:skrelpEnter,canStep})
  e.kiteTo=step
  return shot?[{name:'Water Gun',cells:[shot],damage:10,due:turn,ranged:true,forward:shot.map((x,i)=>Math.sign(x-e.at[i]))}]:[]
 }
 async function reinforceDhelmise(){
  const boss=foes.find(e=>e.name==='Dhelmise')
  if(!boss||!arenaSkrelp.length||!skrelpRules.skrelpReinforcements(boss.hp,boss.max,boss.clock.skrelpArrived))return true
  const slots=skrelpRules.skrelpEntrances(vacant)
  if(slots.length<2)return true // Do not consume the one-off event while a side is completely blocked.
  boss.clock.skrelpArrived=true
  const newcomers=slots.map(({at},i)=>{
   const actor=arenaSkrelp[i],e=enemy('Skrelp',actor,at,false,'gate-skrelp-'+i)
   e.joinedTurn=turn;e.spawnedTurn=turn;actor.visible=true;return e
  })
  arenaSkrelp=[]
  logEvent('Two Skrelp slip in from the edges of the sluice!','cast')
  toast('Skrelp reinforcements!')
  const here=field
  paint()
  stopWalking();cancelAnimationFrame(drawing);drawing=0;pendingTrail=false;modal='art';hud.inert=true
  try{
   Music.cue('splash')
   await Promise.all(newcomers.map((e,i)=>here.travel(e.actor,e.name,e.at,[slots[i].inside],slots[i].dir,'Walk',overlayField)))
   if(field!==here||modal!=='art'||mode!=='act')return false
   newcomers.forEach((e,i)=>{e.at=slots[i].inside})
   return true
  }finally{
   hud.inert=false
   if(field===here&&modal==='art')modal=''
  }
 }
 const announced=new WeakMap()
 function plan(){
  for(const e of foes){
   if(!e.hp||e.post||e.hammerStun===turn)continue
   if(items&&!items.enemyCanAct(e)){e.warnings=e.warnings.filter(w=>w.due>=turn);continue}
   if(e.warnings.some(w=>w.due>=turn&&w.itemDelayed))continue
   if(!e.boss){
    if(e.name==='Skrelp'){e.warnings=skrelpPlan(e);continue}
    if(e.cornerOpening){
     const post=e.cornerOpening
     e.warnings=[{name:'Strike',cells:[post.warned],damage:6,due:turn,forward:post.dir,move:0,ambush:true}]
     continue
    }
    const decoy=items?.decoy()
    const victim=decoy&&delta(e.at,decoy)<=1&&field.canSeeThrough(e.at,decoy)?{at:decoy}:party.find(u=>u.hp&&!items?.hidden(u)&&delta(e.at,u.at)<=1&&field.canSeeThrough(e.at,u.at))
    e.warnings=victim?[{name:'Strike',cells:[victim.at],damage:6,due:turn,forward:victim.at.map((x,i)=>x-e.at[i]),move:0}]:[]
    continue
   }
   if(e.watching&&!(e.clock.warning?.pass===1&&guards().length)){
    if(vacant([0,-3]))e.at=[0,-3]
    e.watching=false
   }
   const wave=field.bossTurns.waveWarning(e.clock,turn)
   const goal=items?.decoy()||party.find(u=>u.hp&&!items?.hidden(u))?.at
   if(!goal){e.warnings=[wave,...e.warnings.filter(w=>w.due>=turn&&(!wave||w.name!==wave.name))].filter(Boolean);continue}
   const ctx={disabled:disabled(e),body:owned(e),target:[...goal],guards:guards(),
    floor:p=>field.floor(...p)&&!items?.blocked(p),empty:p=>vacant(p)&&!mud.some(m=>sameCell(m.at,p))}
   let w=field.bossTurns.schedule(e.clock,e.name,turn,ctx)
   if(w?.lanes.length&&w.pass===1&&vacant([0,-4])){
    e.at=[0,-4];e.watching=true
    const adjusted=field.bossTurns.pattern(w.name,{...ctx,body:owned(e)})
    Object.assign(w,adjusted)
   }
   if(!w&&!wave&&e.name==='Dhelmise'&&field.bossTurns.dhelmiseCanAct(turn))w=dhelmiseStrike(e)
   e.warnings=[wave,w].filter(Boolean)
  }
  for(const e of foes)if(e.hp)for(const w of e.warnings){
   if(!w.cells.length||announced.get(w)===turn)continue
   announced.set(w,turn)
   Music.cue('warn',w.name,w.pass||1,e.at[0]-entry()[0])
  }
 }
 function job(u,dir,...actions){
  return {actor:u.actor||partyModels[u.name]||field.player,name:u.blade?"Aegislash/Blade":u.name,actions,dir,dead:!u.hp}
 }
 function reaction(u,v){
  const j=job(u,v.map(n=>-n),u.hp?'Hurt':'KO')
  if(!u.hp&&u.actor){j.enemyKO=u; j.storyExit=u.name==='Dhelmise'}
  return j
 }
 async function present(jobs){
  jobs=jobs.filter(j=>!j.enemyKO?.faintPlayed)
  if(!jobs.length)return true
  const here=field,prev=modal
  stopWalking()
  cancelAnimationFrame(drawing);drawing=0;pendingTrail=false
  modal='art';hud.inert=true
  try{
   await here.motion?.finishStep()
   if(field!==here||modal!=='art')return false
   await here.perform(jobs,overlayField)
   for(const j of jobs)if(j.enemyKO)j.enemyKO.faintPlayed=true
   return field===here&&mode==='act'&&modal==='art'
  }finally{
   hud.inert=false
   if(field===here&&modal==='art')modal=prev
  }
 }
 function castKeys(e,w){
  if(w.ranged)return ['Shoot']
  if(!e.boss||w.basic)return ['Attack']
  if(e.name==='Swampert'&&w.name==='Reckless Charge')return ['Charge']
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
    Music.cue('cast','dash',w.pass)
    if(!pair.some(({guard,lane})=>guard.hp&&party.some(u=>u.hp&&lane.cells.some(p=>sameCell(p,u.at)))))Music.cue('miss')
    for(const {guard,lane} of pair)if(guard.hp)for(const u of party){
     if(u.hp&&lane.cells.some(p=>sameCell(p,u.at))&&hurt(u,w.damage,{source:guard,melee:true,cells:lane.cells}))reactions.set(u,reaction(u,lane.dir))
    }
   },(pair,t)=>{if(field===here)dashes=pair.map(({lane,guard})=>({cells:lane.cells,guard,t,pass:w.pass}))})
   if(field===here&&modal==='crosscut'&&reactions.size)await here.perform([...reactions.values()],overlayField)
  }finally{
   hud.inert=false
   dashes=[]
   if(field===here&&modal==='crosscut')modal=''
  }
 }
 function damageEnemy(e,damage,info={}){
  if(info.item)kitCast()
  if(info.item&&itemAim&&info.source===party[0]&&gear){
   const element=({'Gravelerock':'Rock','Iron Thorn':'Steel','Blast Seed':'Fire','Frost Bomb':'Ice','Spark Orb':'Electric','Gust Capsule':'Flying'})[itemAim]
   damage=gear.outgoing(party[0],e,damage,{itemAction:true,onCritical:value=>{info.critical=value},element,superEffective:isStrong(element,e),criticalChance:0})
  }
  const hit=Math.min(e.hp,Math.max(0,Math.round(damage)))
  e.hp-=hit
  Music.impact(hit,!e.hp,info.critical,e.at[0]-entry()[0])
  if(hit&&field.visibleTile(...e.at)){
   const half=e.large?.5:0
   damageLabels.push({amount:hit,critical:!!info.critical,x:e.at[0]+half,z:e.at[1]+half,raise:e.large?72:50})
  }
  if(hit){items?.notifyEnemyHit?.(e,info);if(!e.hp){e.needsFaint=true;recordDungeonDefeat(e)}}
  return hit
 }
 const creatureTypes={Tinkaton:['Fairy','Steel'],Froslass:['Ice','Ghost'],Aegislash:['Steel','Ghost'],Swampert:['Water','Ground'],Dhelmise:['Ghost','Grass'],Bisharp:['Dark','Steel'],Pawniard:['Dark','Steel'],Aron:['Steel','Rock'],Lairon:['Steel','Rock'],Carbink:['Rock','Fairy'],Durant:['Bug','Steel'],Beedrill:['Bug','Poison'],Ariados:['Bug','Poison'],Nuzleaf:['Grass','Dark'],Mudkip:['Water'],Marshtomp:['Water','Ground'],Wooper:['Water','Ground'],Poliwag:['Water'],Poliwhirl:['Water'],Barboach:['Water','Ground'],Whiscash:['Water','Ground'],Skrelp:['Poison','Water']}
 const strong={Ground:['Electric','Fire','Poison','Rock','Steel'],Grass:['Water','Ground','Rock'],Water:['Fire','Ground','Rock'],Fighting:['Normal','Ice','Rock','Dark','Steel'],Dragon:['Dragon'],Steel:['Ice','Rock','Fairy'],Fairy:['Dark','Fighting','Dragon'],Ice:['Flying','Ground','Grass','Dragon'],Ghost:['Ghost','Psychic'],Dark:['Ghost','Psychic'],Fire:['Grass','Ice','Bug','Steel'],Electric:['Water','Flying'],Flying:['Grass','Bug','Fighting'],Rock:['Fire','Ice','Flying','Bug']}
 const resisted={Steel:['Fire','Water','Electric','Steel'],Fairy:['Fire','Poison','Steel'],Ice:['Fire','Water','Ice','Steel'],Ghost:['Dark'],Dark:['Fighting','Dark','Fairy'],Fire:['Fire','Water','Rock','Dragon'],Electric:['Electric','Grass','Dragon'],Flying:['Rock','Steel','Electric'],Rock:['Fighting','Ground','Steel']}
 const immuneType={Ground:['Flying'],Dragon:['Fairy'],Fighting:['Ghost'],Normal:['Ghost'],Electric:['Ground'],Ghost:['Normal']}
 function isStrong(element,e){
  const types=e.types||creatureTypes[e.name]||[]
  return !types.some(type=>immuneType[element]?.includes(type))&&types.filter(type=>strong[element]?.includes(type)).length>types.filter(type=>resisted[element]?.includes(type)).length
 }
 const moveElement=name=>({ 'Muddy Water':'Water','Mud Bomb':'Ground','Iron Head':'Steel','Power Whip':'Grass','Psycho Cut':'Psychic','Anchor Shot':'Steel','Rock Slide':'Rock',Rupture:'Water','Water Gun':'Water' })[name]
 function hurt(u,amount,info={}){
  info={...info,terrain:!!(info.terrain||info.hazard),attacker:info.attacker||info.source}
  if(immune||!u?.hp||gear?.immune(u,info)){if(u?.hp)Music.cue('blocked');return false}
  const before=u.hp,base=memberStats(u.name).def+(iron>=turn?4:0)
  const parry=shield?.owner===u&&shield.at===turn&&!info.terrain&&info.attacker
  if(parry)shield=null
  const defense=gear?.defense(u,base)??base
  // A field Strike equals the unequipped companion DEF. Keep one point
  // of contact damage before temporary defense and explicit protections.
  const floor=info.basic&&amount>0&&iron<turn&&defense===base?1:0
  const hit=braceDamage(Math.max(floor,Math.round(Math.max(0,amount-defense)*(u===party[0]?1:.6))),u===bracedLeader)
  const reduced=Math.round(hit*(guard===turn?.6:1)*(parry?.5:1))
  const tileBefore=u.at
  const mitigated=items?.modifyIncoming(u,reduced,info)??reduced
  if(parry&&info.attacker.hp&&owned(info.attacker).some(t=>delta(t,u.at)<=1)){
   burst(30,[info.attacker.at]);Music.cue('cast','Counter')
   damageEnemy(info.attacker,memberStats(u.name).atk,{reflected:true})
  }
  u.hp=Math.max(0,u.hp-(gear?.incoming(u,mitigated,info)??mitigated))
  if(tileBefore!==u.at&&before===u.hp)Music.cue('evade')
  else Music.impact(before>u.hp,!u.hp,false,u.at[0]-entry()[0])
  if(before>u.hp){
   const reflected=gear?.afterHit(u,before-u.hp,{...info,leader:u===party[0],turn})||0
   if(reflected&&info.source?.hp)damageEnemy(info.source,reflected,{reflected:true})
  }
  return before>u.hp
 }
 function vacant(v){return passable(v)&&!party.some(u=>sameCell(u.at,v))}
 function pursue(e){
  // A direct step can get stuck behind an island of marsh water.
  const goal=items?.decoy()||party.find(u=>u.hp&&!items?.hidden(u))?.at
  if(!goal)return e.at
  const queue=[[e.at,null]],seen=new Set([String(e.at)])
  for(const [at,first] of queue){
   if(delta(at,goal)<=1&&field.canSeeThrough(at,goal))return first||at
   const next=dirs.map(d=>plus(at,d)).filter(v=>vacant(v)&&field.canSeeThrough(at,v)&&!icy([v[0],at[1]])&&!icy([at[0],v[1]])).sort((a,b)=>delta(a,goal)-delta(b,goal))
   for(const v of next){
    if(seen.has(String(v)))continue
    seen.add(String(v))
    queue.push([v,first||v])
   }
  }
  return e.at
 }
 function bossCanOccupy(e,at){
  return owned(e,at).every(v=>field.floor(...v)&&!closedChestAt(v)&&!items?.blocked(v)&&!field.occupied.has(String(v))&&
   !foes.some(other=>other!==e&&other.hp&&owned(other).some(p=>sameCell(p,v)))&&
   !party.some(u=>sameCell(u.at,v)))
 }
 async function moveBoss(e,path,dir,animation){
  if(!path.length)return true
  const here=field
  paint()
  const prev=modal
  stopWalking()
  cancelAnimationFrame(drawing);drawing=0;pendingTrail=false
  modal='art';hud.inert=true
  try{
   await here.motion?.finishStep()
   if(field!==here||modal!=='art'||mode!=='act')return false
   if(animation!=='Walk')Music.cue('leap')
   await here.travel(e.actor,e.name,e.at,path,dir,animation,overlayField)
   if(field!==here||modal!=='art'||mode!=='act')return false
   e.at=path.at(-1)
   if(animation!=='Walk')Music.cue('land')
   else if(e.boss)Music.cue(e.name==='Dhelmise'?'pull':'wet')
   return true
  }finally{
   hud.inert=false
   if(field===here&&modal==='art')modal=prev
  }
 }
 function screened(e,p,v){
  if(!v||(!ice.length&&!hammerWalls.size&&!items?.hazardTiles().some(h=>h.kind==='wall')))return false
  const dir=v.map(Math.sign)
  for(let i=1;i<=6;i++){
   const q=atRange(p,dir,-i)
   if(owned(e).some(t=>sameCell(q,t)))break
   if(fieldWall(q)||fieldWall(p))return true
  }
  return false
 }
 async function resolve(){
  if(modal||mode!=='act')return
  const fallen=foes.filter(e=>e.needsFaint&&!e.faintPlayed).map(e=>reaction(e,dirs[act().dir]))
  if(fallen.length&&!await present(fallen))return
  if(!active()||foes.some(e=>e.boss&&!e.hp)){
   if(foes.some(e=>e.boss)){
    const dismissed=foes.filter(e=>!e.boss&&e.hp)
    for(const e of foes)e.hp=0
    if(dismissed.length&&!await present(dismissed.map(e=>reaction(e,dirs[act().dir]))))return
    paint()
   }
   return victory()
  }
  for(const zone of storms.filter(z=>z.next===turn)){
   storms=storms.filter(z=>z!==zone)
   Music.cue('cast','Blizzard');burst(26,zone.cells)
   const {reactions}=strikeCells(spells[26],zone.cells,zone.u,zone)
   if(reactions.length&&!await present(reactions))return
  }
  mud=mud.filter(m=>m.expire>turn)
  items?.onTurn()
  if(!active()||foes.some(e=>e.boss&&!e.hp))return resolve()
  if(arenaSkrelp.length&&!await reinforceDhelmise())return
  for(const e of foes.filter(e=>e.hp)){
   if(e.spawnedTurn===turn)continue
   if(!e.hp||e.hammerStun===turn||items&&!items.enemyCanAct(e))continue
   for(const w of e.warnings.filter(w=>w.due===turn)){
    if(!e.hp)break
    if(w.name==='Anchor Shot'){
     const shot=field.bossTurns.anchorCoverage(w.pullLanes,anchorOpen)
     w.cells=shot.cells;w.pullLanes=shot.lanes
    }else if(w.ranged)w.cells=w.cells.filter(p=>skrelpRules.skrelpInRange(e.at,p,skrelpSight))
    else if(['Power Whip','Psycho Cut'].includes(w.name))w.cells=w.cells.filter(p=>!screened(e,p,w.forward))
    if(w.ambush){e.cornerOpening=null;e.actor.userData.ambushHidden=false}
    if(w.lanes?.length&&!guards().length)continue
    paint()
    const cue=e.name==='Dhelmise'&&w.name==='Brutal Swing'?'Undertow':w.name
    const origin=w.origin??(e.large?plus(e.at,[.5,.5]):e.at)
    if(!w.continuation){
     const action=job(e,w.forward,...castKeys(e,w))
     if(action.actions.length>1)action.phase=(i,k)=>{
      if(i===0&&!action.charging){action.charging=true;Music.cue('windup')}
     }
     action.effect=k=>{
      if(k<.24||action.sent)return
      action.sent=true
      Music.cue('cast',cue,w.pass||1,origin[0]-entry()[0])
      if((e.boss||w.ranged)&&!w.lanes?.length)CombatFX.emit(cue,origin,w.cells,w.pass)
     }
     if(!await present([action]))return
     if(!action.sent)Music.cue('cast',cue,w.pass||1,origin[0]-entry()[0])
    }else{
     Music.cue('cast',cue,w.pass||1,origin[0]-entry()[0])
     CombatFX.emit(cue,origin,w.cells,w.pass)
    }
    if(w.lanes?.length){
     const here=field
     await crosscut(w)
     if(field!==here||mode!=='act'||modal)return
     continue
    }
    const reactions=[]
    const missed=w.damage&&!party.some(u=>u.hp&&w.cells.some(p=>sameCell(p,u.at)))
    if(w.name==='Mud Bomb')mud.push(...w.cells.map(at=>({at,expire:turn+3})))
    for(const u of party){
     if(!u.hp||!w.damage||!w.cells.some(v=>sameCell(v,u.at)))continue
     const hit=hurt(u,w.damage,{source:e,basic:w.basic||!e.boss&&w.name==='Strike',element:moveElement(w.name),cells:w.cells,melee:!w.ranged&&w.name!=='Rupture'&&!w.continuation&&(owned(e).some(t=>delta(t,u.at)<=1)||['Slash','Hammer Arm','Reckless Charge','Iron Head','Brutal Swing','Guillotine'].includes(w.name))})
     if(hit){CombatFX.emit('contact',u.at,[u.at]);reactions.push(reaction(u,w.forward))}
     if(hit&&w.name==='Muddy Water'&&!items?.protectsStatus(u)){Music.cue('wet');u.wet=true;u.wetUntil=turn+3}
     if(['Muddy Water','Reckless Charge'].includes(w.name)&&!items?.mitigatePush(u)){
      const next=plus(u.at,w.forward)
      if(vacant(next)){Music.cue('push');u.at=next}
     }
    }
    if(w.name==='Anchor Shot'&&applyAnchorPull(w)){
     Music.cue('pull');logEvent('Anchor Shot pulled the party along its tether','cast')
     paint()
    }else if(missed)Music.cue('miss')
    if(!e.hp)reactions.push(reaction(e,w.forward))
    if(reactions.length&&!await present(reactions))return
    if(e.hp&&w.move&&(!items||items.enemyCanMove(e))){
     const path=field.bossTurns.chargePath(e.at,w.forward,w.move,at=>bossCanOccupy(e,at))
     if(path.length){
      if(!await moveBoss(e,path,w.forward,'Strike'))return
     }else if(!await present([job(e,w.forward,'Strike')]))return
    }
   }
   if(e.hp&&!stalled(e)&&(!items||items.enemyCanMove(e))&&e.name==='Swampert'&&party.some(u=>u.hp)&&!e.warnings.some(w=>!w.continuation)){
    const goal=items?.decoy()||party.find(u=>u.hp&&!items?.hidden(u))?.at
    if(!goal)continue
    const reach=at=>Math.min(...owned(e,at).map(v=>delta(v,goal)))
    const step=field.bossTurns.approachStep(e.at,reach,at=>bossCanOccupy(e,at))
    if(step&&!await moveBoss(e,[step],step.map((n,i)=>n-e.at[i]),'Walk'))return
   }
   if(e.hp&&e.name==='Dhelmise'&&field.bossTurns.dhelmiseCanAct(turn)&&!stalled(e)&&(!items||items.enemyCanMove(e))&&
      turn>=(e.lastChaseTurn??-2)+2&&!e.warnings.some(w=>w.due>turn)&&party.some(u=>u.hp)){
    const goal=dhelmiseTargets(e)[0]
    if(goal){
     const reach=at=>dhelmiseReach(e,goal,at)
     const step=field.bossTurns.approachStep(e.at,reach,at=>bossCanOccupy(e,at))
     if(step){
      e.warnings=e.warnings.filter(w=>w.due>turn)
      if(!await moveBoss(e,[step],step.map((n,i)=>n-e.at[i]),'Walk'))return
      e.lastChaseTurn=turn
     }
    }
   }
   if(e.hp&&!stalled(e)&&(!items||items.enemyCanMove(e))&&!e.boss&&!e.post&&!e.warnings.length){
    if(e.name==='Skrelp'){
     const at=e.kiteTo
     if(at&&skrelpRules.skrelpMovesOn(turn,e.joinedTurn??0)&&skrelpEnter(e.at,at)&&
      !await moveBoss(e,[at],at.map((n,i)=>n-e.at[i]),'Walk'))return
    }else e.at=pursue(e)
   }
  }
  const counters=foes.filter(e=>e.needsFaint&&!e.faintPlayed).map(e=>reaction(e,dirs[act().dir]))
  if(counters.length&&!await present(counters))return
  for(const u of party)if(u.wetUntil<turn)u.wet=false
  if(!party.some(u=>u.hp))return menu('Party fainted',[choice('Retry encounter',restart)],null,'defeat')
  if(!party[0].hp){
   const i=party.findIndex(u=>u.hp)
   ;[party[0],party[i]]=[party[i],party[0]]
  }
  for(const u of party)if(u.hp){
   autoPackedBerry(u,gear?.heal(u,10)??10)
   u.mp=Math.min(u.capacity,u.mp+(u===party[0]?2:1))
  }
  if(!active()||foes.some(e=>e.boss&&!e.hp))return resolve()
  turn++
  ice=ice.filter(z=>z.end>=turn)
  plan()
  if(enemyDirty){enemyDirty=false;checkpointAct()}
  hudAct()
 }
 function aimCells(skill){
   if(party[0].name==='Tinkaton'&&moveInfo[skill])return hammerPlan(skill).cells
   if(spells[skill])return areaFor(skill)
  const v=dirs[act().dir]
  const rays=skill===2?dirs:[v],cells=[]
  for(const [dx,dz] of rays){
   let [x,z]=entry()
   for(let i=0;i<(skill===1?2:1);i++){
    if(dx&&dz&&(!field.floor(x+dx,z)||!field.floor(x,z+dz)||fieldWall([x+dx,z])||fieldWall([x,z+dz])))break
    x+=dx;z+=dz
    if(items?.blocked([x,z])&&hammerWall([x,z])?.kind!=='wood'||!field.visibleTile(x,z)||!field.floor(x,z)&&!findEnemy([x,z]))break
    cells.push([x,z])
    if(closedChestAt([x,z])||hammerWall([x,z]))break
   }
  }
  return cells
 }
  async function attack(skill){
   if(modal||mode!=='act')return
   if(itemAim)return useKit()
   if(!armed())return
   if(books[party[0].name]){aim=null;return companionCast(party[0],skill||kit(party[0].name).basic.id)}
   if(skill&&!moves().includes(skill))return
   const u=party[0],meta=moveInfo[skill],baseCost=meta?.mp??0,cost=gear?.cost(u,baseCost,skill)??baseCost
   if(!u.hp)return
   if(u.mp<cost){message='Low MP • Q to Brace';return hudAct()}
   if(skill===38&&turn<=lastGigaton+1){message='Gigaton Hammer needs a turn between uses';return hudAct()}
   const origin=[...u.at],plan=skill?hammerPlan(skill):null
   if(skill>=3&&!plan.cells.length&&!plan.landing){message='Choose a valid target';return hudAct()}
   aim=null;cursor=null
   const v=plan?.dir||dirs[act().dir],cells=plan?.cells??aimCells(0),splash=plan?.splash??[]
   if(!active()&&skill){
    const group=camps.find(c=>c.units.some(e=>!e.corner&&[...cells,...splash].some(t=>sameCell(t,e.at))))
    if(group)beginCamp(group,false)
   }
   const hits=new Set(cells.map(findEnemy).filter(Boolean)),splashHits=new Set(splash.map(findEnemy).filter(Boolean))
   const pushes=(plan?.pushes??[]).map(v=>({...v,foe:findEnemy(v.from)}))
   if(skill===38)lastGigaton=turn
   const struckChests=[...new Set(cells.map(closedChestAt).filter(Boolean))]
   const breaks=plan?.breaks??cells.filter(at=>hammerWall(at)?.kind==='wood')
   message=meta?.name??''
   const reactions=[]
   const fxName=meta?.fx??'Hammer'
   u.mp-=cost
   const actor=partyModels[u.name]||field.player
   if(plan?.landing){
    if(!await moveBoss({actor,name:u.name,at:u.at},[plan.landing],v,meta.shape==='leap'?'LeapForth':'Strike'))return
    items?.noteMove(u,plan.landing);u.at=plan.landing
    act().step=(act().step||0)+1
    paint()
   }
   const hammer=job(u,v,skill?'Move':'Attack')
   hammer.effect=k=>{if(!hammer.sent&&k>=.2){hammer.sent=true;Music.cue('cast',meta?.name||fxName);CombatFX.emit(fxName,origin,cells)}}
   if(!await present([hammer]))return
   if(!hammer.sent)Music.cue('cast',meta?.name||fxName)
   for(const c of breaks)breakFieldWall(c)
   for(const cache of struckChests)breakCache(cache)
   if(splash.length)CombatFX.emit('Shatter',origin,splash)
   if(!hits.size&&!splashHits.size&&!struckChests.length&&!breaks.length&&!plan?.walls.length){
    message=meta?meta.name+' • Miss':'Miss';Music.cue('miss')
   }
   const actionId=skill,element=meta?.type||creatureTypes[u.name]?.[0]
   const rolls=[Math.random(),Math.random(),Math.random()]
   let dealt=0,killed=false
   for(const e of new Set([...hits,...splashHits])){
    let damage=0
    const powers=[...(hits.has(e)?Array(skill===37?2:1).fill(meta?.power??1):[]),...(splashHits.has(e)?[.8]:[])]
    for(let i=0;i<powers.length&&e.hp;i++){
     const base=Math.round(memberStats(u.name).atk*powers[i])
     let confirmed=false
     const amount=gear?.outgoing(u,e,base,{skill,actionId,onCritical:value=>{confirmed=value},element,superEffective:isStrong(element,e),criticalRoll:rolls[i],criticalChance:((u.name==='Tinkaton'?hammerChance():5)+(skill===36?15:0))/100,criticalMultiplier:(u.name==='Tinkaton'?hammerCrit():150)/100})??base
     damage+=damageEnemy(e,amount,{critical:confirmed})
    }
    dealt+=damage
    if(damage&&!e.hp)killed=true
    if(damage){
     const at=[...cells,...splash].find(c=>owned(e).some(p=>sameCell(p,c)))
     if(at)CombatFX.emit('contact',at,[at])
     reactions.push(reaction(e,v))
     logEvent(u.name+' • '+(meta?.name??'Hammer')+' • '+e.name+' −'+damage,'cast')
    }
    message=(meta?.name?meta.name+' • ':'')+e.name+' −'+damage
   }
   for(const {foe,to,stun} of pushes)if(foe?.hp){
    Music.cue(stun?'wall':'push');foe.at=to
    if(stun&&!foe.boss&&!foe.post){
     foe.hammerStun=turn;foe.warnings=[]
     logEvent(foe.name+' hit a wall · Stunned','cast')
    }
   }
   if(plan?.walls.length){
    for(const at of plan.walls)hammerWalls.set(String(at),{at,kind:meta.shape,until:turn+(skill===9?3:4)-1})
   }
   const aftermath=gear?.afterAction(u,dealt,{skill,actionId,connected:dealt>0,killed,turn})
   if(aftermath){const prior=u.hp;u.hp=Math.max(0,Math.min(u.max,u.hp+(aftermath.heal||0))-(aftermath.recoil||0));if(prior>u.hp)Music.impact(true,!u.hp)}
   if(reactions.length&&!await present(reactions))return
   if(plan?.landing)collectCache()
   if(reactions.some(r=>r.dead))paint()
   if(foes.length)await resolve()
   else freeTurn()
  }
 async function brace(){
  if(mode!=='act'||modal||bracedLeader||!party[0]?.hp||!armed())return
  const u=party[0]
  stopWalking()
  aim=null;itemAim=null;itemTile=null
  Music.cue("brace");bracedLeader=u
  logEvent(u.name+' braced • 15% less damage this turn','brace')
  toast('Brace • 15% less damage this turn')
  try{
   gear?.afterAction(u,0,{attacked:false,turn})
   if(active())await resolve()
   else if(trail())freeTurn()
  }finally{
   if(bracedLeader===u)bracedLeader=null
  }
 }
 function freeTurn(){
  items?.onTurn()
  storms=storms.filter(z=>z.next>turn)
  turn++
  ice=ice.filter(z=>z.end>=turn)
  for(const member of party)if(member.hp)member.mp=Math.min(member.capacity,member.mp+1)
  message=''
  hudAct()
 }
 // No aggro through deep pools, rock walls, or diagonally through a closed corner.
 function encounterReach(from,to){
  if(delta(from,to)>3)return false
  const q=[[from,0]],seen=new Set([String(from)])
  for(const [at,n] of q){
   if(sameCell(at,to))return true
   if(n>=3)continue
   for(const [dx,dz] of dirs){
    const near=plus(at,[dx,dz]),key=String(near)
    if(seen.has(key)||closedChestAt(near)||!field.floor(...near)||dx&&dz&&(!field.floor(at[0]+dx,at[1])||!field.floor(at[0],at[1]+dz)))continue
    seen.add(key);q.push([near,n+1])
   }
  }
  return false
 }
 function engage(){
  if(active())return false
  const at=entry()
  const ambusher=camps.find(c=>c.units.some(e=>e.corner&&field.isAmbush(at,e.corner)))
  const group=ambusher||camps.find(c=>c.units.some(e=>e.corner?
   delta(e.at,at)<=1&&field.canSeeThrough(at,e.at):encounterReach(e.at,at)))
  if(!group)return false
  return beginCamp(group,!!ambusher)
 }
 function beginCamp(group,ambusher){
  const at=entry()
  camps.splice(camps.indexOf(group),1)
  camp=group.i;gear?.reset()
  for(const u of group.units){
   const e=enemy(u.name,u.actor,u.at)
   e.runKey=u.runKey
   if(ambusher&&u.corner&&field.isAmbush(at,u.corner))e.cornerOpening=u.corner
   else u.actor.userData.ambushHidden=false
  }
  if(ambusher){
   // Cancel held input/auto-navigation so the warning is real player reaction time.
   stopWalking()
   if(walkingTo===serial)walkingTo=0,serial++
   message='Ambush • Strike on the red tile next turn'
  }
  initial=copy(party)
  return true
 }
 function giveFieldXP(gain){
  const earned = Math.min(gain, XP_CAP - s.xp)
  if(earned <= 0)return 0
  s.xp+=earned
  levelUp()
  for(const u of party){
   const stat=memberStats(u.name)
   if(u.hp>0)u.hp=Math.min(stat.max,u.hp+Math.max(0,stat.max-u.max))
   u.max=stat.max;u.capacity=stat.capacity
  }
  return earned
 }
 function recordDungeonDefeat(e){
  if(!run||!e.runKey)return
  const roll=runRules.rememberDefeat(run,e.runKey)
  if(!roll)return
  enemyDirty=true
  if(roll.fragment){
   s.bag.push(fragment())
   logEvent(e.name+' dropped a Plate Fragment')
  }
 }
 function breakCache(cache){
  if(cache.chest.state!=='closed')return
  run.broken.push(cache.index)
  Music.cue("chest");cache.chest.breakOpen()
  const title=cache.tier[0].toUpperCase()+cache.tier.slice(1)+' Chest'
  logEvent(title+' shattered • pick up the loot')
  toast('Chest shattered • step onto the loot')
  checkpointAct()
 }
 function collectCache(){
  if(!run)return
  const cache=caches.find(x=>x.chest.state==='loot'&&party.some(u=>u.hp&&sameCell(x.at,u.at)))
  if(!cache||run.loot.includes(cache.index))return
  run.loot.push(cache.index)
  Music.cue('pickup');cache.chest.setState('spent')
  const rewards=catalog.chestLoot({seed:run.seed,index:cache.index,heldUnlocked:!!flags().stone})
  const captions=[]
  for(const {kind,name,count} of rewards){
   if(kind==='fragment'){for(let i=0;i<count;i++)s.bag.push(fragment());captions.push(count+' Fragments')}
   if(kind==='berry'){const berry=name.replace(/ Berry$/,'');(act().berries??={})[berry]=((act().berries??={})[berry]||0)+count;captions.push(berry+' Berry')}
   if(kind==='consumable'){kitBag()[name]=(kitBag()[name]||0)+count;captions.push(name)}
   if(kind==='held'){(act().heldBag??={})[name]=((act().heldBag??={})[name]||0)+count;captions.push(name)}
  }
  const summary='Chest loot • '+captions.join(' · ')
  logEvent(summary);toast(summary)
  checkpointAct()
 }
 function victory(){
  // A finishing cast used the turn even though there is no enemy phase.
  if(lastGigaton===turn)lastGigaton=turn-1
  resetArts()
  act().blade=!!party.find(u=>u.name==="Aegislash")?.blade
  Music.cue("win")
  const id=areaId()
  if(run&&camp>=0){
   for(const e of foes)if(!e.hp)recordDungeonDefeat(e)
   enemyDirty=false
   const award=runRules.applyVictory(act(),id,run,camp,runCount)
   if(award){
    // The complete persistent roster includes enemies defeated before a save
    // or reload, so partial clears do not change the group's EXP value.
    const roster=run.rosters[camp]?.length?run.rosters[camp]:foes.map(e=>e.name)
    const earned=giveFieldXP(award.story?award.xp:runRules.encounterXP(award.xp,s.level,id,roster))
    const fieldTier={king:1,pine:2,dig:2,keep:2,marsh:3}[id]
    const gold=award.xp?(award.story?(Math.random()<.5?fieldTier+Math.floor(Math.random()*2):0):fieldTier+camp%2):0
    s.coins+=gold
    message=award.label+(earned?' • +'+earned+' XP':'')+(gold?' • +'+gold+' gold':'')
    logEvent(message)
   }
  }else once(id,()=>{
   const earned=giveFieldXP(bosses[id]?200:100)
   if(bosses[id]){
    for(let i=0;i<3;i++)s.bag.push(fragment())
    message='Received three Plate Fragments'
    if(id==='gate'){
     act().waterGem=Math.max(1,act().waterGem||0)
     message+=' and a Water Gem'
     logEvent('Dhelmise dropped a Water Gem')
     toast('Water Gem obtained')
    }
   }else{
    const level={orchard:4,bramble:10,walls:10,willow:15,sluice:19}[id]
    const gold=Math.random()<.5?(level<8?1:level<13?1:level<18?2:3)+Math.floor(Math.random()*(level<8?2:3)):0
    const drop=Math.random()<.33
    s.coins+=gold
    if(drop)s.bag.push(fragment())
    message='Route clear'+(earned?' • +'+earned+' XP':'')+(gold?' • +'+gold+' gold':'')+(drop?' • Fragment':'')
    logEvent(message,'xp')
   }
  })
  for(const e of foes)e.actor.visible=false
  foes=[]
  camp=-1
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
  act().blade=!!party.find(u=>u.name==="Aegislash")?.blade
  act().at=entry()
  act().order=party.map(u=>u.name)
  act().health=Object.fromEntries(party.map(u=>[u.name,[u.hp,u.mp]]))
  load()
 }
 function routes(){
  const id=areaId(),f=flags()
  return (roadsGraph[id]||[]).flatMap((to,index)=>{
   if(!to||bosses[to]&&f[to]||id==='dig'&&!f.dig&&to!=='hill')return []
   if(to==='willow'&&id==='dig'&&!excavationOpened())return []
   if(to==='marsh'&&id==='mill'&&!f.workshop)return []
   if(to==='dig'&&id==='hill'&&!f.ice||to==='keep'&&id==='ruin'&&!f.guard)return []
   if(to==='pine'&&id==='market'&&!f.market)return []
   let at=[[-12,0],[12,0],[0,-6],[0,6]][index]
   if(id==='orchard'&&to==='home')at=[7,6]
   if(id==='market')at=[index?27:-27,0]
   if(id==='hill')at=[index?8:-8,0]
   if(field.dungeon)at=field.dungeon.exits[index]??at
   const forward=id==='pine'?0:1
   const locked=field.dungeon&&id!=='dig'&&index===forward&&!f[id]
   if(id==='mill')at=index?(field.crossingAnchors?.north??[0,-17]):(field.crossingAnchors?.west??[-31,1])
   if(id==='walls')at=index?[0,-14]:[-17,0]
   if(id==='ruin')at=index===2?[-1,-14]:[0,14]
   if(!field.dungeon)at=nearest(at,p=>field.floor(...p))
   // Hub thresholds cross the road throat, not the entire bank or village edge.
   const cells=field.crossingCells?.(at,index,['market','mill'].includes(id)?1:8)??[at]
   if(!cells.length)return []
   return [{to,index,locked,at:cells[Math.floor(cells.length/2)],cells,announced:id==='dig'&&to==='willow'}]
  })
 }
 const onCrossing=(r,at)=>r.cells?.some(cell=>sameCell(cell,at))||sameCell(r.at,at)
 function destinations(){
  return [...routes().map(r=>({...r,label:arrows[r.index]+' '+namesById[r.to]})),
   ...[...world.actors].filter(([,a])=>a.visible).map(([name,a])=>({name,at:posOf(a),label:name}))]
 }
 function talkTarget(local){
  if(active()||aim||itemAim||!world)return null
  const nearby=(local??[...world.actors].filter(([,a])=>a.visible&&a.material?.visible!==false).map(([name,a])=>({name,at:posOf(a)})))
   .filter(r=>r.name&&delta(r.at,entry())<=1)
  return nearby.find(r=>r.name===hover)||nearby.sort((a,b)=>delta(a.at,entry())-delta(b.at,entry()))[0]||null
 }
 function interact(dest){
  if(active())return
  const d=dest||talkTarget()
  if(!d||!(d.cells||[d.at]).some(at=>delta(at,entry())<=1)){message='Stand beside someone to talk. Follow the path to the edge.';return hudAct()}
  if(d.name)return talkTo(d.name)
  if(d.locked){message='Clear the remaining encounter before continuing.';return hudAct()}
  checkpointAct()
  travelTo(d.to,areaId())
 }
 function step(v){
  const next=plus(entry(),v)
  aim=null
  act().dir=facing(...v)
  field.motion?.face(act().dir)
  if(!active()&&!field.floor(...next)){
   const exit=routes().find(r=>onCrossing(r,entry())&&v[r.index<2?0:1]===vectors[r.index][r.index<2?0:1])
   if(exit){interact(exit);return false}
  }
  if(v[0]&&v[1]&&(icy(plus(entry(),[v[0],0]))||icy(plus(entry(),[0,v[1]]))))return false
  if(v[0]&&v[1]&&['market','mill'].includes(areaId())&&
     (!passable(plus(entry(),[v[0],0]))||!passable(plus(entry(),[0,v[1]]))))return false
  if(v[0]&&v[1]&&(!field.floor(entry()[0]+v[0],entry()[1])||!field.floor(entry()[0],entry()[1]+v[1])||closedChestAt([entry()[0]+v[0],entry()[1]])||closedChestAt([entry()[0],entry()[1]+v[1]])))return false
  if(!passable(next))return false
  const ally=party.find(u=>sameCell(u.at,next))
  if(team&&party.length>1){
   const targets=party.map(u=>plus(u.at,v))
   if(!targets.every((p,i)=>passable(p)&&(!v[0]||!v[1]||
    passable([p[0],party[i].at[1]])&&passable([party[i].at[0],p[1]]))))return false
   party.forEach((u,i)=>{items?.noteMove(u,targets[i]);u.at=targets[i]})
  }else{
   // Reserve from the head back. A reversal trades cells, never a shared target.
   const targets=[next]
   for(let i=1;i<party.length;i++){
    const here=party[i].at
    const goal=party[i]===ally?entry():party[i-1].at
    const legal=p=>passable(p)&&!targets.some(t=>sameCell(t,p))&&
     !party.slice(i+1).some(u=>sameCell(u.at,p))&&
     (here[0]===p[0]||here[1]===p[1]||!items?.blocked([here[0],p[1]])&&!items?.blocked([p[0],here[1]])&&field.floor(here[0],p[1])&&field.floor(p[0],here[1]))
    const choices=[here,...dirs.map(d=>plus(here,d))].filter(legal)
    const score=p=>Math.hypot(p[0]-goal[0],p[1]-goal[1])
    const dest=choices.sort((a,b)=>score(a)-score(b))[0]
    if(!dest)return false
    targets.push(dest)
   }
   party.forEach((u,i)=>{items?.noteMove(u,targets[i]);u.at=targets[i]})
  }
  act().step=(act().step||0)+1
  Music.cue('step',mud.some(m=>sameCell(m.at,next))?'wet':'step')
  collectCache()
  if(camps.length&&engage()){plan();paint();hudAct();return true}
  if(!active()&&walkingTo!==serial){
   const crossing=routes().find(r=>onCrossing(r,entry()))
   if(crossing){
    if(!crossing.locked){checkpointAct();travelTo(crossing.to,areaId());return true}
    message='Clear the remaining encounter before continuing.'
    hudAct();return true
   }
  }
  gear?.afterAction(party[0],0,{attacked:false,turn})
  if(active()){
   if(gear?.spendStep(party[0],turn)){paint();hudAct();return true}
   paint()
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
   if(dest.name?delta(at,dest.at)<=1:onCrossing(dest,at)){
    team=false
    close()
    const ticket=++serial;walkingTo=ticket
    let deadline=performance.now()
    function follow(){
     if(ticket!==serial||modal||!field)return
     if(!path.length){walkingTo=0;return interact(dest)}
     const now=performance.now()
     while(path.length&&deadline<=now){
      if(!step(path.shift())||ticket!==serial||active()){walkingTo=0;return}
      if(gridLocked()){deadline=now+240;break}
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
  if(run){
   const unclaimed=caches.filter(c=>c.chest.state!=='spent').length
   return unclaimed+'/'+caches.length+' chests left'+(id==='dig'&&excavationOpened()?' • North exit to Willowbank':'')
  }
  if(active())return 'Clear the encounter'
  if(id==='sluice')return f.gate?'Return west to Willowbank':'Cross the east bridge to Dhelmise'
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
   if(!vacant(at)||routes().some(r=>onCrossing(r,at)))continue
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
 function paint(){
  if(!field||!party.length)return
  field.leader=partyModels[party[0].name]||field.player
  for(const u of party){
   const actor=partyModels[u.name]||field.player
   actor.visible=!!u.hp
   actor.userData.goal=u.at
  }
  const hazards=items?.hazardTiles()||[]
  const tiles=[...mud.map(m=>[...m.at,0x825234]),...hazards.map(m=>[...m.at,m.color])],marked=new Map()
  for(const e of foes){
   e.actor.visible=e.hp>0
   if(!e.hp)continue
   const shift=e.large?12:0
   e.actor.userData.goal=e.at
   e.actor.position.set(e.at[0]*24+shift,2,e.at[1]*24+shift)
   for(const w of e.warnings){
    const anchor=w.name==='Anchor Shot'?field.bossTurns.anchorCoverage(w.pullLanes,anchorOpen):null
    const projectile=['Power Whip','Psycho Cut'].includes(w.name)
    const cells=anchor?anchor.cells:projectile?w.cells.filter(p=>!screened(e,p,w.forward)):w.lanes?.length?w.lanes.filter(l=>guards().some(g=>g.key===l.key)).flatMap(l=>l.cells):w.cells
    for(const v of anchor?.pull??[]){
     const k=String(v)
     if(!marked.has(k))marked.set(k,{v,due:w.due,pullOnly:true,color:0x48afc9})
    }
    for(const v of cells){
     const k=String(v),prior=marked.get(k)
     if(!prior||prior.pullOnly||w.due<prior.due)marked.set(k,{v,due:w.due,color:field.bossTurns.tint(w,turn)})
    }
   }
  }

  for(const {v,color} of marked.values())tiles.push([...v,color])
  if(testing&&collision){
   for(let i=-10;i<=10;i++)for(let j=-7;j<=7;j++){
    const at=plus(entry(),[i,j])
    if(!passable(at))tiles.push([...at,0xf87027])
   }
  }
  field.player.userData.leading=party[0].name==='Tinkaton'
  const bossFootprint=foes.filter(e=>e.boss&&e.large&&e.hp>0&&e.actor.visible&&e.actor.material.visible).flatMap(e=>owned(e))
  field.drawState({x:entry()[0],z:entry()[1],dir:act().dir??0,step:act().step||0,tiles,bossFootprint,props:hazards.filter(h=>h.kind==='wall'||h.kind==='decoy')})
  updateMinimap()
 }
 function updateMinimap(chart=true,portals=null){
  const map=field
  const id=areaId()
  const chests=run?[run.loot?.length||0,caches.length]:null
  Minimap.setWorld(id,s,{chests})
  Minimap.setup({key:map,bounds:map.mapBounds,floor:map.floor,run,label:WorldAtlasPlaces[id]?.[2]||namesById[id],
   canDiscover:(x,z,u,v)=>map.dungeonDark?map.visibleTile(u,v):map.canSeeThrough([x,z],[u,v])})
  if(portals)Minimap.crossings(portals)
  Minimap.update([entry(),...party.slice(1).filter(u=>u.hp).map(u=>u.at)],chart)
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
   const labels=boss.warnings.map(w=>w.name+(w.name==='Anchor Shot'?' · Blue pulls, red hits + pulls':'')+(w.name==='Crosscut Command'?' '+w.pass+'/2':w.name==='Muddy Water'?' '+w.pass+'/4':w.name==='Rupture'?' '+w.pass+'/3':w.due>turn?' +'+(w.due-turn):''))
   if(disabled(boss))labels.push('Disabled '+(1+boss.silencedUntil-turn))
   if(labels.length)bar.append(labels.join(' · '))
   views.append(bar)
  }
  const buffs=[u.name==='Aegislash'?(u.blade?'Blade Forme':'Shield Forme'):'',iron>=turn?'DEF +4':'',guard>=turn?'Wide Guard':''].filter(Boolean).join(' · ')
  const warning=foes.filter(e=>e.hp&&(e.boss||field.visibleTile(...e.at)&&e.actor.material.visible)).map(e=>e.name+' '+e.hp+' '+[...new Set(e.warnings.map(w=>w.name))].join(' + ')).join(' · ')
  const local=destinations()
  field.setCrossingLights?.(local.filter(r=>r.to))
  updateMinimap(false,local.filter(r=>r.to).map(r=>[...r.at,r.locked,r.announced,r.cells]))
  const near=talkTarget(local)
  const effects=items?.status(u)?.map(b=>({iron:'Iron Draught',stone:'Stone Skin',sub:'Doll',anchor:'Anchor',spikes:'Spiked Guard',dodge:'Dodge Feather',shield:'Shield'}[b.id]+(b.remaining?' '+b.remaining+'T':b.shield?' '+b.shield+' HP':b.hits?' '+b.hits+' hits':''))).join(' · ')
  refresh({...u,kit:kit(u.name),followers:party.slice(1),title:namesById[areaId()],objective:objective(),safe:['market','mill','ruin'].includes(areaId()),
   note:itemAim?'Target: '+itemAim+' • click or Space • Esc cancels':active()?[buffs,warning,message,effects].filter(Boolean).join(' • '):near?'F　Talk to '+near.name:message,
   combat:armed(),skillAim:aim,itemAiming:!!itemAim,controls:key=>(!active()&&near?key('F','Talk','Adventure.interact()'):'')+
   (party.length>1?key('Shift',team?'Team':'Follow','Adventure.team()'):'')})
  refreshTest()
 }
 function exitForge(){
  const prior=mode
  stage.hidden=views.hidden=false
  screen('act')
  if(prior==='forge'&&!active()){
   const u=party.find(u=>u.name==='Tinkaton')
   u.max=p.max;if(u.hp>0)u.hp=p.h;u.capacity=s.maxMP;u.mp=s.mp
   checkpointAct()
  }
  close()
 }
 function drawTalkTarget(name){
  const actor=world?.actors.get(name)
  if(!actor?.visible||actor.material?.visible===false)return
  const camera=world.camera
  const head=actor.position.clone(),height=actor.scale.y*(1-(actor.center?.y??.5))
  const e=camera.matrixWorld.elements
  head.x+=e[4]*height;head.y+=e[5]*height;head.z+=e[6]*height
  head.project(camera)
  if(head.z>=-1&&head.z<=1)drawTalkMarker((1+head.x)*576,(1-head.y)*324-6)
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
  const center=(partyModels[party[0].name]||field.player).position
  const context=field.dungeon||aim||active()
  if(settings.grid==='Always On'||(settings.grid==='Nearby'&&context)){
   const radius=settings.grid==='Nearby'?8:14
   for(let x=a-radius;x<=a+radius;x++)for(let z=b-Math.min(radius,12);z<=b+Math.min(radius,11);z++)
    if(field.floor(x,z)&&field.visibleTile(x,z))floorLine(x,z,center.x/24,center.z/24,project)
  }
  if(context||settings.grid==='Always On')tile(pos(a,b),'#fff0a21c','#ffe89586',project)
  drawArts(project)
  if(sword){
   if(swordLast!==null){
    const clock=performance.now()
    swordAge+=Math.min(.23,(clock-swordLast)/360);swordLast=clock
    if(swordAge>=1)sword=null
    else sword.finish(swordAge)
   }
   sword?.draw(g,project)
  }
  CombatFX.paint(g,project,performance.now())
  for(const d of dashes)if(d.guard.hp)CombatFX.draw(g,project,'dash',d.cells[0],d.cells,d.t,d.pass)
  if(itemAim)for(const [x,z] of items.preview(itemAim,itemTile||entry()))if(field.visibleTile(x,z))tile(pos(x,z),'#83e8a080','#b6ffd2',project)
  for(const wall of hammerWalls.values())if(hammerWall(wall.at)&&field.visibleTile(...wall.at))TinkatonMoves.draw(g,project,wall.at,wall.kind)
   if(aim&&armed()){
    for(const [x,z] of aimCells(aim))tile(pos(x,z),'#6afaff70','#b6ffff',project)
    if(party[0].name==='Tinkaton'&&moveInfo[aim]){
     const plan=hammerPlan(aim)
     if(plan.landing)tile(pos(...plan.landing),'#f8d86890','#fff2aa',project)
     for(const push of plan.pushes)if(!sameCell(push.from,push.to))tile(pos(...push.to),'#f8d86890','#fff2aa',project)
     for(const at of plan.walls)TinkatonMoves.draw(g,project,at,moveInfo[aim].shape,true)
    }
   }
  const actor=partyModels[party[0].name]||field.player
  const pt=project(actor.position.x/24,actor.position.z/24)
  actorLabel(p,pt.x,pt.y-10,act().dir)
  for(const e of foes)if(e.hp&&!e.boss&&e.actor.material.visible&&field.visibleTile(...e.at)&&modal!=='crosscut'){
   const pt=project(e.actor.position.x/24,e.actor.position.z/24)
   if(disabled(e)){g.fillStyle='#e6b6ff';g.font='bold 12px monospace';g.fillText('DISABLED '+(1+e.silencedUntil-turn),pt.x-36,pt.y-77)}
   actorLabel({n:e.name,h:e.hp,max:e.max,active:true},pt.x,pt.y-18)
  }
  // Keep the footprint snapshot alive through Hurt/Faint, even after removal.
  const now=performance.now()
  for(let i=damageLabels.length-1;i>=0;i--){
   const f=damageLabels[i]
   f.start??=now
   const age=(now-f.start)/750
   if(age>=1&&f.frames>=2){damageLabels.splice(i,1);continue}
   const k=f.frames===1?Math.min(.16,age):age
   const at=project(f.x,f.z)
   g.globalAlpha=1-k
   drawDamage(f,at.x,at.y-f.raise-k*48)
  }
  g.restore()
  drawTalkTarget(talkTarget()?.name)
 }
 function face(d){
  if(!field||modal||!party.length||d===act().dir)return
  act().dir=d
  field.motion?.face(d)
  if(aim)hudAct()
 }
 let hover
 function point(x,y){
  if(!field||modal||!party.length)return
  const camera=world.camera
  const v=field.player.position.clone().set(x*2-1,1-y*2,.5).unproject(camera).sub(camera.position)
  const q=camera.position.clone().addScaledVector(v,-camera.position.y/v.y)
  const [a,b]=field.leader?.userData.tile||entry()
  facePointer((q.x/24-a)*64,(q.z/24-b)*55)
  if(targeted(aim)||party[0].name==='Tinkaton'&&TinkatonMoves.targeted(aim))cursor=[Math.round(q.x/24),Math.round(q.z/24)]
  if(itemAim)itemTile=[Math.round(q.x/24),Math.round(q.z/24)]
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
   act().hammerLevel=2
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
  if(modal==='preview'){
   if(k==='tab')return
   e.stopImmediatePropagation()
   e.preventDefault()
   if(e.repeat)return
   if(k==='escape')titleCard()
   else if(k==='arrowleft')views.querySelector('[data-prev]').click()
   else if(k==='arrowright')views.querySelector('[data-next]').click()
   else if(['enter',' ','f'].includes(k))(views.contains(document.activeElement)?document.activeElement:views.querySelector('[data-next]')).click()
   return
  }
  if(modal==='shop'){sequence=0;e.stopImmediatePropagation();if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing)shopControls?.key(e);return}
  if(modal==='remold'){e.stopImmediatePropagation();Remolding.key(views.querySelector('.rem-screen'),e);return}
  const editable=e.target.isContentEditable||e.target.matches?.('input,textarea,select')
  if(modal&&(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey&&k!=='shift')){e.stopImmediatePropagation();sequence=0;return}
  if(editable||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey&&k!=='shift'||e.isComposing){sequence=0;return}
  if(k==='tab'&&mode==='act'&&!modal&&field){
   sequence=0
   e.preventDefault();e.stopImmediatePropagation()
   const order=['Tinkaton',...act().friends].map(n=>party.find(u=>u.name===n&&u.hp)).filter(Boolean)
   if(!e.repeat&&order.length>1)control(order[(order.indexOf(party[0])+1)%order.length])
   return
  }
  if(itemAim&&k==='escape'){itemAim=null;itemTile=null;hudAct();e.preventDefault();e.stopImmediatePropagation();return}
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
   if(k==='escape'&&modal==='inventory'&&views.querySelector('.pickerBack'))views.querySelector('.pickerBack').click()
   else if((k==='escape'||k==='i'&&modal==='inventory')&&back)back()
   else if(k==='enter'||k===' '||k==='f'){
    if(modal==='speech')options[0].run()
    else if(views.contains(document.activeElement))document.activeElement.click()
   }else if(modal==='inventory'&&['arrowleft','arrowright'].includes(k)&&document.activeElement.dataset.inventoryTab){
    const buttons=[...views.querySelectorAll('[data-inventory-tab]')]
    buttons[(buttons.indexOf(document.activeElement)+(k==='arrowright'?1:-1)+buttons.length)%buttons.length]?.focus()
   }else if(k==='arrowdown'||k==='arrowup'){
    const buttons=[...views.querySelectorAll('button:enabled')].filter(b=>!b.closest('[hidden]'))
    buttons[(buttons.indexOf(document.activeElement)+(k==='arrowdown'?1:-1)+buttons.length)%buttons.length]?.focus()
   }
   return
  }
 },true)
 function pauseEntries(){
  const items=[]
  if(unlocked)items.push(['Debug Menu','Adventure.openDebug'])
  return items
 }
 return {
  bagHeal(u){return gear?.heal(u,10)??10},
  bagBerryTurn(){
   if(mode!=='act'||modal||!active())return
   aim=null;cursor=null;itemAim=null;itemTile=null
   gear?.afterAction(party[0],0,{attacked:false,turn})
   return resolve()
  },
  bagSkills(name){
   if(!books[name]){
    const available=TinkatonMoves.all
    return {known:available.filter(v=>v.level<=s.level),available,set:moves(),basic:'Hammer'}
   }
   return {known:known(name),available:Object.values(spells).filter(m=>m.who===name&&m.id%10),set:slots(name),basic:books[name][0][0]}
  },
  bagSwap(i,j){
   if(!field||modal!=='inventory'||active()||!party[i]?.hp||!party[j]?.hp||i===j)return false
   const a=party[i],b=party[j]
   ;[a.at,b.at]=[b.at,a.at];party[i]=b;party[j]=a
   field.motion.exchange(partyModels[a.name]||field.player,partyModels[b.name]||field.player)
   paint();field.motion.face(act().dir);return true
  },
  member(u){manage(u.name)},
  fit(id){if(spells[id])manage(spells[id].who)},
  get grid(){return !!field&&gridLocked()},get roster(){return field?party:[]},
  get ready(){return mode==='act'&&!!field&&!modal},
  get fighting(){return !!field&&active()},
  move(d){if(targeted(aim)||party[0]?.name==='Tinkaton'&&TinkatonMoves.targeted(aim)){cursor=plus(cursor||entry(),dirs[d]);hudAct();return false}if(itemAim){itemTile=plus(itemTile||entry(),dirs[d]);hudAct();return false}serial++;return step(dirs[d])},
  capture,tick(t){
   if(!this.ready){
    if(mode==='act'&&field&&(modal==='speech'||modal==='shop')){
     field.flush?.(t,true)
     g.clearRect(0,0,1152,648)
     if(modal==='speech')drawTalkTarget(speakingNPC)
    }
    return
   }
   if(pendingTrail){pendingTrail=false;paint()}
   field.motion?.tick()
   field.flush?.(t)
   overlayField()
  },
  point,face,click(){if(itemAim)return useKit();if(aim)return attack(aim);if(hover)interact(destinations().find(d=>d.name===hover))},
  confirm(){if(itemAim)return useKit();if(aim)return attack(aim);stopWalking();return interact()},
  cancelAim(){if(!field||modal)return;if(aim||itemAim)Music.cue('back');aim=null;itemAim=null;itemTile=null;hudAct()},
  interact(){stopWalking();interact()},
  party(){resume();packMenu()},inventory(tab=inventoryCategory){if(mode!=='act')resume();if(!modal){itemAim=null;packMenu(tab)}},
  openDebug(){if(field)resume();debug()},
  team(){if(party.length>1){team=!team;Music.cue('swap');hudAct()}},
  hotkeys(){return books[party[0]?.name]?slots(party[0].name):moves()},
  refresh:hudAct,target(m){if(armed()&&this.hotkeys().includes(m)){cursor=null;aim=aim===m?null:m;Music.cue(aim?"aim":"back");hudAct()}},
  brace,strike:attack,
  nativePainted(){if(stage.dataset.travel==='town')delete stage.dataset.travel},
  branch,location:v=>namesById[v.act?.area],load,leave,roads,cloverTalk,storeTest,pauseEntries,debug,exitForge,
  get immune(){return testing&&immune},get testing(){return testing},get mounted(){return !!field}}
})()
