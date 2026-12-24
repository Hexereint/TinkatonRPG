// Shared Bag view. Only the left pane is replaced on category changes.
function showBag(host,team,content,actions,open,leave){
 let box=host.querySelector('.splitBag')
 if(!box){
  box=document.createElement('div');box.className='splitBag'
  box.innerHTML='<div class="bagPane"></div><aside><h2>Party Status</h2></aside><footer></footer>'
  host.replaceChildren(box)
  const panel=box.querySelector('aside')
  for(const [i,u] of team.entries()){
   const card=document.createElement('div'),n=u.name
   const training=n==='Tinkaton'&&!Adventure.mounted&&s.kit
   const fruit=berrySlots(n,training,!battle()&&!Trip.busy)
   const item=s.act?.equipment?.[n]||(training?.held?gear[training.held]:s.act?.flags?.stone||s.act?.flags?.heldItems||training?'None':'Locked')
   const src=n==='Tinkaton'?'story/Tinkatonface.png':n==='Aegislash'?AegislashLook.portrait(AegislashLook.key(u)):expression(n,'')
   const gauge=(label,v,max,c)=>'<div class="bagMeter" style="--fill:'+c+';--amount:'+Math.min(100,100*v/max)+'%">'+label+'<span>'+v+' / '+max+'</span></div>'
   card.className='partyTile'
   card.innerHTML='<img src="'+src+'" alt=""><div><b>'+inventoryEscape(n)+'</b>　Lv. '+s.level+(i?'':'<em>LEADER</em>')+'<button type="button" class="partyToggle" aria-expanded="false" aria-label="Details for '+inventoryEscape(n)+'"></button>'+gauge('HP',u.hp,u.max,'#c4506a')+gauge('MP',u.mp,u.capacity,'#3985bb')+'</div><div class="loadout"><span><b>Berry Pouch</b> '+fruit+'</span><span><b>Held Item</b> '+inventoryEscape(item)+'</span></div>'
   card.dataset.member=n;card.setAttribute('aria-expanded','false')
   card.querySelectorAll('.loadout>span').forEach((v,k)=>v.dataset.slot=k?'held':'berries')
   panel.append(card)
  }
  panel.insertAdjacentHTML('beforeend','<small>Click a member for details. Hold and drag to reorder.</small>')
  const quit=document.createElement('button')
  quit.textContent='Esc　Close';quit.onclick=leave;box.querySelector('footer').append(quit)
 }
 const left=box.firstChild
 left.innerHTML='<h2>Bag <small>Coins　'+s.coins+'</small></h2>'
 const tabs=inventoryTabBar(open)
 left.append(tabs)
 const body=document.createElement('div');body.className='bagBody';body.innerHTML=content
 for(const item of actions){
  const b=document.createElement('button');b.textContent=item.name;b.onclick=()=>item.run();body.append(b)
 }
 left.append(body)
 wireBag(box,team,open,leave)
 tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}

const berryEffects=Object.freeze({
 Oran:'Restores 10 HP.',Leppa:'Restores 5 MP.',Pecha:'Cures poison or bad poisoning.',
 Rawst:'Cures burns.',Cheri:'Cures paralysis.',Chesto:'Cures sleep or drowsiness.',
 Aspear:'Cures freezing or frostbite.',Persim:'Cures confusion.',Lum:'Clears a status condition.'
})
function berryIcon(name,slot=false){
 if(!Object.hasOwn(berryEffects,name))return '<span class="berryBlank" aria-label="Unknown berry">?</span>'
 return '<img class="berryIcon" src="story/berries/'+name+'.png" alt="'+(slot?name+' Berry':'')+'">'
}
function berrySlots(member,training,editable){
 const packed=s.act?.packed?.[member]
 const slots=packed?.length?packed:training?.pouch?Array(3).fill('Oran').slice(0,training.pouch):[]
 if(!slots.length&&!training&&!s.act?.flags?.harvest)return 'Locked'
 return '<span class="berrySlots">'+Array.from({length:3},(_,i)=>slots[i]?'<span class="berryCell" title="Automatic battle use">'+berryIcon(slots[i],true)+(editable?'<button type="button" class="berryRemove" data-remove-berry="'+i+'" aria-label="Unequip '+slots[i]+' Berry"><svg aria-hidden="true" viewBox="0 0 11 11" shape-rendering="crispEdges"><path d="M1 1h2v1h1v1h1v1h1V3h1V2h1V1h2v2H9v1H8v1H7v1h1v1h1v1h1v2H8V9H7V8H6V7H5v1H4v1H3v1H1V8h1V7h1V6h1V5H3V4H2V3H1z"/></svg></button>':'')+'</span>':'<span class="berryBlank" aria-label="Empty slot">·</span>').join('')+'</span>'
}
function berryInventory(stock,training){
 const rows=inventoryStock(stock)
 if(training)rows.push(['Oran',training,true])
 if(!rows.length)return '<p>No loose berries yet.</p>'
 return '<div class="inv-item-list">'+rows.map(([name,count,practice])=>
  '<div class="inv-item berryRow">'+berryIcon(name)+'<span><strong>'+inventoryEscape(name)+' Berry</strong><small>'+
  (practice?'Training stock · ':'')+(Object.hasOwn(berryEffects,name)?berryEffects[name]:'')+
  '</small></span><span>×'+inventoryEscape(count)+'</span></div>').join('')+'</div>'
}

// Berries in the Bag are manual; a packed berry can only be consumed by battle automation.
const berryAilments={
 Pecha:['poison','poisoned','badlypoisoned','toxic'],
 Rawst:['burn','burned','burnt'],Cheri:['paralysis','paralyzed','paralysed'],
 Chesto:['sleep','asleep','drowsy','drowsiness'],
 Aspear:['freeze','frozen','freezing','frostbite'],Persim:['confusion','confused']
}
function berryApplicable(u,name,auto=false){
 if(!u?.hp||!Object.hasOwn(berryEffects,name))return false
 if(name==='Oran')return auto?u.hp<=u.max/2:u.hp<u.max
 if(name==='Leppa')return auto?u.mp<=u.capacity/2:u.mp<u.capacity
 const status=typeof u.status==='string'?u.status.toLowerCase().replace(/[^a-z]/g,''):''
 return !!status&&(name==='Lum'||name.toLowerCase()===status||!!berryAilments[name]?.includes(status))
}
function applyBerry(u,name,heal=10){
 if(!berryApplicable(u,name))return false
 if(name==='Oran')u.hp=Math.min(u.max,u.hp+heal)
 else if(name==='Leppa')u.mp=Math.min(u.capacity,u.mp+5)
 else delete u.status
 return true
}
function berryNotice(u,name,auto){
 logEvent(u.name+(auto?' automatically ate ':' ate ')+name+' Berry','pickup')
 Music.cue('use')
}
function autoPackedBerry(u,heal=10,training=false){
 const packed=s.act?.packed?.[u.name]
 const index=packed?.findIndex(name=>berryApplicable(u,name,true))??-1
 if(index>=0){
  const name=packed[index]
  if(applyBerry(u,name,heal)){packed.splice(index,1);berryNotice(u,name,true);return true}
 }else if(training&&u.name==='Tinkaton'&&s.kit?.pouch>0&&berryApplicable(u,'Oran',true)){
  applyBerry(u,'Oran',heal);s.kit.pouch--;berryNotice(u,'Oran',true);return true
 }
 return false
}
const bagPassives={
 Aegislash:['Stance Change','Damaging moves switch to Blade Forme. King’s Shield switches back.'],
 Froslass:['Cursed Body','Damaging moves, other than the basic attack, have a 45% chance to disable enemy moves for 5 turns.']
}
const bagMoveMap={
 'Rock Throw':['P###T'],
 'Metal Claw':['###','.P.'],
 'Slam':['###','#T#','###','.P.'],
 'Bulldoze':['P#####T'],
 'Hammer Arm':['P##'],
 'Flash Cannon':['P#####'],
 'Ice Hammer':['###','...','.P.'],
 'Play Rough':['###','.P.'],
 'Wood Hammer':['.#.','.#.','.#.','...','.P.'],
 'Stone Edge':['.#.','#T#','.#.','...','.P.'],
 'Dragon Hammer':['###','###','.P.'],
 'Heavy Slam':['###','#T#','###','...','...','.P.'],
 'Earthquake':['#####','#####','##P##','#####','#####'],
 'Crabhammer':['P##'],
 'Double Iron Bash':['###','###','.P.'],
 'Gigaton Hammer':['###','###','###','.P.'],
 'Rock Smash':['...','.#.','.#.','.P.'],
 'Brutal Swing':['###','#P#','###'],
 'Shadow Sneak':['P##T'],
 'Shadow Claw':['###','.P.'],
 'Sacred Sword':['P######'],
 'Icy Wind':['.##.','.##.','....','P...'],
 'Ice Beam':['P####'],
 'Hex':['P..T'],
 'Frost Breath':['.##.','.##.','.##.','....','P...'],
 'Ice Screen':['###','.P.'],
 'Blizzard':['####','####','####','####','P...']
}
function bagMoveTiles(m){
 const rows=bagMoveMap[m.name]
 if(!rows)return '<span class="bagEffectTag">'+(['Wide Guard','Iron Defense'].includes(m.name)?'Party':'Self')+'</span>'
 const cols=Math.max(...rows.map(r=>r.length))
 const labels={'#':'hit','P':'caster','T':'target'}
 return '<span class="bagMoveTiles" role="img" aria-label="Tile preview" style="--cols:'+cols+'">'+rows.map(row=>[...row.padEnd(cols,'.')].map(c=>'<i class="'+(labels[c]||'')+'"></i>').join('')).join('')+'</span>'
}

const itemPath=name=>'story/items/'+name.toLowerCase().replace(/[^a-z]+/g,'-')+'.png'
function itemGlyph(name){
 const im=new Image()
 im.src=itemPath(name);im.alt='';im.className='itemGlyph';im.draggable=false
 return im
}
let bagRules
function wireBag(box,team,open,leave){
 const a=s.act,field=Adventure.mounted,panel=box.querySelector('aside')
 const cards=[...panel.querySelectorAll('.partyTile')]
 const allowed=()=>box.isConnected&&!battle()&&!Trip.busy&&(!field||Adventure.roster===team)
 const category=inventoryCategory
 let closePicker
 panel.querySelector('.bagOrderNote')?.remove()
 if(battle()){const note=document.createElement('small');note.className='bagOrderNote';note.textContent='Berry pouch: automatic use only · locked in battle.';panel.prepend(note)}
 const rows=[...box.querySelectorAll('.bagBody .inv-item')]
 function update(name){
  Music.cue('equip')
  if(field)Adventure.capture()
  if(!battle())save()
  box.remove();open(category)
  const button=document.querySelector('.splitBag [data-member="'+name+'"]')
  if(button){button.click();button.querySelector('.partyToggle')?.focus({preventScroll:true})}
 }
 function swap(i,j){
  if(!allowed()||!team[i]?.hp||!team[j]?.hp||i===j)return
  const name=team[i].name
  if(field?Adventure.bagSwap(i,j):NativeParty.exchange(i,j))update(name)
 }
 function supply(i,type,value,practice=false){
  if(!allowed()||!team[i])return
  const n=team[i].name
  if(practice){
   if(!s.kit||n!=='Tinkaton'||field)return
   if(type==='berries'){
    if(!s.kit.stock||s.kit.pouch>=3)return
    s.kit.stock--;s.kit.pouch++
   }else{
    if(!gear.includes(value))return
    s.kit.held=gear.indexOf(value);totals()
   }
  }else if(type==='berries'){
   if(!a?.flags.harvest||!Object.hasOwn(berryEffects,value)||!(a.berries?.[value]>0)||(a.packed?.[n]?.length||0)>=3)return
   ;((a.packed??={})[n]??=[]).push(value);a.berries[value]--
  }else if(!a||!bagRules?.equipHeld(a,n,value))return
  update(n)
 }
 function unpack(i,index){
  const u=team[i]
  if(!allowed()||!u)return
  const list=a?.packed?.[u.name]
  if(list?.[index]){
   const [name]=list.splice(index,1)
   a.berries??={};a.berries[name]=(a.berries[name]||0)+1
  }else if(u.name==='Tinkaton'&&!field&&s.kit?.pouch>index){
   s.kit.pouch--;s.kit.stock++
  }else return
  update(u.name)
 }
 const btn=(label,run,disabled=false,className='')=>{
  const b=document.createElement('button')
  b.type='button';b.className=className;b.textContent=label;b.disabled=disabled;b.onclick=run
  return b
 }
 function choose(title,description,goBack){
  const pane=box.firstChild
  pane.querySelector('.bagChoice')?.remove()
  const base=[...pane.children]
  for(const el of base)el.hidden=true
  const view=document.createElement('div')
  view.className='bagChoice bagBody'
  function back(){
   view.remove()
   for(const el of base)el.hidden=false
   goBack?.focus({preventScroll:true})
  }
  const heading=document.createElement('h2')
  heading.textContent=title;view.append(heading)
  view.append(btn('‹ Back to Bag',back,false,'pickerBack'))
  const note=document.createElement('p')
  note.textContent=description;view.append(note)
  pane.append(view)
  return {view,back}
 }
 function manual(name,practice,trigger){
  if(!box.isConnected||Trip.busy||!(practice?s.kit?.stock:a?.berries?.[name]>0))return
  const inCombat=battle()
  const {view}=choose('Choose a party member',name+' Berry · '+berryEffects[name]+(inCombat?' Costs 1 turn.':''),trigger)
  for(const u of team){
   const disabled=!berryApplicable(u,name)||practice&&u.name!=='Tinkaton'
   const option=btn('',()=>{
    if(!box.isConnected||Trip.busy||battle()!==inCombat)return
    const stock=practice?s.kit?.stock:a?.berries?.[name]
    if(!(stock>0)||!applyBerry(u,name,field?Adventure.bagHeal(u):a?.equipment?.[u.name]==='Big Root'?13:10))return
    if(practice)s.kit.stock--
    else a.berries[name]--
    berryNotice(u,name,false)
    if(field){
     if(inCombat){leave();return Adventure.bagBerryTurn()}
     update(u.name)
    }else{
     if(a)(a.health??={})[u.name]=[u.hp,u.mp]
     if(u.name==='Tinkaton'){p.h=u.hp;s.mp=u.mp}
     if(inCombat){leave();endTurn()}
     else update(u.name)
    }
   },disabled,'bagOption')
   option.innerHTML='<img src="'+(u.name==='Tinkaton'?'story/Tinkatonface.png':expression(u.name,''))+'" alt=""><span><b>'+inventoryEscape(u.name)+'</b><small>HP '+u.hp+' / '+u.max+' · MP '+u.mp+' / '+u.capacity+'</small></span><strong>'+(disabled?u.hp?'No effect':'Fainted':'Use Berry')+'</strong>'
   view.append(option)
  }
  ;(view.querySelector('.bagOption:enabled')||view.querySelector('.pickerBack')).focus()
 }
 function expand(i){
  const u=team[i],n=u.name,card=cards[i],was=card.getAttribute('aria-expanded')==='true'
  closePicker?.()
  panel.querySelector('.memberDetail')?.remove()
  cards.forEach(c=>{c.setAttribute('aria-expanded','false');c.querySelector('.partyToggle').setAttribute('aria-expanded','false')})
  if(was)return
  card.setAttribute('aria-expanded','true');card.querySelector('.partyToggle').setAttribute('aria-expanded','true')
  const detail=document.createElement('div')
  detail.className='memberDetail';card.after(detail)
  const stat=memberStats(n),held=a?.equipment?.[n]
  const def=Math.ceil(stat.def*(held==='Hard Stone'?1.1:held==='Assault Vest'?1.2:1))
  const crit=(n==='Tinkaton'?hammerChance():5)+(held==='Scope Lens'?10:0)
  const mult=(n==='Tinkaton'?hammerCrit():150)+(held==='Razor Claw'?25:0)
  const stats=[['HP',u.hp+' / '+u.max],['MP',u.mp+' / '+u.capacity],['ATK',stat.atk],['DEF',def],['Crit Chance',Math.min(100,crit)+'%'],['Crit Damage',mult+'%']]
  const passive=bagPassives[n]
  const locked=!allowed()
  detail.innerHTML='<h3>Detailed Stats</h3><dl class="bagStats">'+stats.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
   (held==='Wide Lens'?'<small>+15 percentage points on basic attacks.</small>':'')+'<h3>Moves</h3>'
  const {basic,known,available,set}=Adventure.bagSkills(n)
  const fixed=document.createElement('div')
  fixed.className='bagFixedMove';fixed.innerHTML='<b>'+inventoryEscape(basic)+'</b><small>Fixed basic attack</small>';detail.append(fixed)
  function assign(slot,id){
   if(!allowed()||!known.some(m=>m.id===id))return
   const prior=set.indexOf(id)
   if(prior>=0)set[prior]=set[slot]
   set[slot]=id
   if(n==='Tinkaton')s.moves=set
   else (a.loadouts??={})[n]=set
   update(n)
  }
  const mp=m=>held==='Choice Band'?Math.ceil(1.5*m.mp):m.mp
  for(let k=0;k<4;k++){
   const m=known.find(v=>v.id===set[k])
   const b=btn('',()=>{
    detail.querySelector('.selectedSlot')?.classList.remove('selectedSlot')
    b.classList.add('selectedSlot')
    const {view,back}=choose('Choose a move',n+' · Slot '+(k+1)+' · '+(m?.name||'Empty'),b)
    closePicker=()=>{back();b.classList.remove('selectedSlot');closePicker=null}
    view.querySelector('.pickerBack').onclick=closePicker
    for(const v of available){
     const current=set.indexOf(v.id),unlock=v.level>s.level
     const action=unlock?'Lv. '+v.level:current===k?'Equipped':current>=0?'Swap Slot '+(current+1):'Equip'
     const pick=btn('',()=>assign(k,v.id),unlock||current===k,'bagOption')
     pick.innerHTML='<span><b>'+inventoryEscape(v.name)+'</b><small>'+mp(v)+' MP'+(v.power?' · '+Math.round(v.power*100)+'% PWR':'')+'<br>'+inventoryEscape(v.desc)+'</small></span>'+bagMoveTiles(v)+'<strong>'+action+'</strong>'
     view.append(pick)
    }
    ;(view.querySelector('.bagOption:enabled')||view.querySelector('.pickerBack')).focus()
   },locked||(!m&&known.length<=set.filter(Boolean).length),'movePick')
   b.innerHTML='<kbd>'+(k+1)+'</kbd><b>'+inventoryEscape(m?.name||'Empty')+'</b><small>'+(m?mp(m)+' MP':'')+'</small>'
   detail.append(b)
  }
  if(locked)detail.insertAdjacentHTML('beforeend','<small>Loadout locked in battle.</small>')
  detail.insertAdjacentHTML('beforeend','<h3>Passive</h3><div class="bagPassive">'+(passive?'<b>'+passive[0]+'</b><small>'+passive[1]+'</small>':'<small>No passive.</small>')+'</div>')
  card.scrollIntoView({block:'nearest'})
 }
 function drag(el,index,payload){
  el.ondragstart=()=>false
  el.onpointerdown=e=>{
   if(e.target.closest('button:not(.partyToggle),.berryCell')||!allowed()||e.button!==0||!e.isPrimary)return
   const id=e.pointerId,x=e.clientX,y=e.clientY,source=el.getBoundingClientRect()
   let armed=!!payload,moved=false,over=null,ghost=null
   const timer=payload?null:setTimeout(()=>{
    if(!allowed()){cleanup();return}
    armed=true;lift(x,y)
   },240)
   el.setPointerCapture(id)
   function lift(px,py){
    if(ghost)return
    const art=payload?el.querySelector('img')?.cloneNode(false):el.cloneNode(true)
    if(!art)return
    ghost=document.createElement('div')
    ghost.className='bagDragGhost '+(payload?'supplyGhost':'partyGhost')
    ghost.setAttribute('aria-hidden','true');ghost.inert=true
    art.removeAttribute('id');art.removeAttribute('data-member')
    ghost.append(art);box.append(ghost)
    if(!payload)ghost.style.width=(source.width*box.offsetWidth/box.getBoundingClientRect().width)+'px'
    el.classList.add('holding','dragSource')
    place(px,py)
   }
   function place(px,py){
    if(!ghost||!box.isConnected)return
    const bounds=box.getBoundingClientRect(),sx=box.offsetWidth/bounds.width,sy=box.offsetHeight/bounds.height
    if(!Number.isFinite(sx)||!Number.isFinite(sy))return
    const size=.92
    const ax=payload?ghost.offsetWidth/2:(x-source.left)*sx,ay=payload?ghost.offsetHeight/2:(y-source.top)*sy
    ghost.style.transform='translate3d('+((px-bounds.left)*sx-ax*size)+'px,'+((py-bounds.top)*sy-ay*size)+'px,0) scale('+size+')'
   }
   function cleanup(){
    if(timer!==null)clearTimeout(timer)
    over?.classList.remove('dropHere');ghost?.remove();ghost=null
    el.classList.remove('holding','dragSource')
    el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null
    if(el.hasPointerCapture(id))el.releasePointerCapture(id)
   }
   function targetAt(px,py){
    const target=document.elementFromPoint(px,py)?.closest(payload?'[data-slot="'+payload[0]+'"]':'.partyTile')
    const j=cards.indexOf(target?.closest('.partyTile'))
    if(j<0)return null
    if(!payload)return index!==j&&team[index]?.hp&&team[j]?.hp?target:null
    if(payload[0]==='berries'){
     const name=team[j].name
     if(payload[2]){
      if(name!=='Tinkaton'||field||!s.kit?.stock||s.kit.pouch>=3)return null
     }else if(!a?.berries?.[payload[1]]||(a.packed?.[name]?.length??0)>=3)return null
    }
    return target
   }
   el.onpointermove=v=>{
    if(v.pointerId!==id)return
    if(!allowed()){cleanup();return}
    if(!moved&&Math.hypot(v.clientX-x,v.clientY-y)<5){place(v.clientX,v.clientY);return}
    if(!armed){cleanup();return}
    moved=true;lift(v.clientX,v.clientY);place(v.clientX,v.clientY)
    const next=targetAt(v.clientX,v.clientY)
    if(next!==over){over?.classList.remove('dropHere');next?.classList.add('dropHere');over=next}
   }
   el.onlostpointercapture=el.onpointercancel=cleanup
   el.onpointerup=v=>{
    if(v.pointerId!==id)return
    const target=moved&&allowed()?targetAt(v.clientX,v.clientY):null
    const suppress=moved||!!ghost
    cleanup()
    if(suppress){
     el.addEventListener('click',stop,{once:true,capture:true})
     function stop(event){event.stopImmediatePropagation();event.preventDefault()}
     setTimeout(()=>el.removeEventListener('click',stop,true),350)
    }
    if(!target)return
    const j=cards.indexOf(target.closest('.partyTile'))
    if(payload)supply(j,...payload)
    else swap(index,j)
   }
  }
 }
 cards.forEach((card,i)=>{
  card.onclick=e=>{if(!e.target.closest('.berryCell,.itemUnequip'))expand(i)}
  drag(card,i)
  for(const b of card.querySelectorAll('[data-remove-berry]')){
   b.onclick=e=>{e.stopPropagation();unpack(i,Number(b.dataset.removeBerry))}
   b.parentElement.onpointerup=e=>{if(e.pointerType==='touch')b.parentElement.classList.add('revealRemove')}
  }
  const h=card.querySelector('[data-slot=held]'),name=a?.equipment?.[team[i].name]
  if(name&&!h.querySelector('img'))h.querySelector('b').after(itemGlyph(name))
  h.querySelector('.itemUnequip')?.remove()
  const training=team[i].name==='Tinkaton'&&!field&&s.kit?.held
  if(allowed()&&(name||training)){
   const unequip=btn('×',e=>{e.stopPropagation();supply(i,'held',training?gear[0]:null,!!training)},false,'itemUnequip')
   unequip.setAttribute('aria-label','Unequip held item');h.append(unequip)
  }
 })
 for(const row of rows){
  const label=row.querySelector('strong')?.textContent
  if(!label)continue
  if(category==='held'||category==='consumables')row.prepend(itemGlyph(label))
  if(!['held','berries'].includes(category))continue
  const practice=row.querySelector('small')?.textContent.startsWith('Training')
  const payload=[category,label.replace(/ Berry$/,''),practice]
  row.classList.add('bagSupply')
  const give=document.createElement('button')
  give.textContent=category==='held'?'Equip':'Use'
  give.disabled=category==='berries'?!Object.hasOwn(berryEffects,payload[1]):!allowed()||(practice?field:!(a?.flags.stone||a?.flags.heldItems))
  give.onclick=()=>{
   if(category==='berries')return manual(payload[1],practice,give)
   const picked=cards.findIndex(c=>c.getAttribute('aria-expanded')==='true')
   if(picked>=0||cards.length===1)supply(Math.max(0,picked),...payload)
   else{
    const box=row.querySelector('.recipients')||document.createElement('span')
    box.className='recipients';box.replaceChildren();row.after(box)
    cards.forEach((card,i)=>{const b=document.createElement('button');b.textContent=team[i].name;b.onclick=()=>supply(i,...payload);box.append(b)})
    box.firstChild.focus()
   }
  }
  row.append(give)
  if(category==='berries'?(allowed()&&(practice?!field:a?.flags.harvest)):!give.disabled)drag(row,null,payload)
 }
 if(category==='consumables')for(const b of box.querySelectorAll('.bagBody>button')){
  const name=b.textContent.split(' ×')[0]
  if(name!==b.textContent)b.prepend(itemGlyph(name))
 }
}
import('./held-effects.mjs').then(m=>bagRules=m)
