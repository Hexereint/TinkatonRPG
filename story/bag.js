// Shared Bag view. Only the left pane is replaced on category changes.
function showBag(host,team,content,actions,open,leave){
 let box=host.querySelector('.splitBag')
 if(!box){
  box=document.createElement('div');box.className='splitBag'
  box.innerHTML='<div class="bagPane"></div><aside><h2>Party Status</h2></aside><footer></footer>'
  host.replaceChildren(box)
  const panel=box.querySelector('aside')
  for(const [i,u] of team.entries()){
   const card=document.createElement('button'),n=u.name
   const training=n==='Tinkaton'&&s.kit
   const fruit=berrySlots(n,training)
   const item=s.act?.equipment?.[n]||(training?.held?gear[training.held]:s.act?.flags?.stone||s.act?.flags?.heldItems||training?'None':'Locked')
   const src=n==='Tinkaton'?'story/Tinkatonface.png':u.blade?'assets/Aegislash/Blade/portrait/Normal.png':expression(n,'')
   const gauge=(label,v,max,c)=>'<div class="bagMeter" style="--fill:'+c+';--amount:'+Math.min(100,100*v/max)+'%">'+label+'<span>'+v+' / '+max+'</span></div>'
   card.className='partyTile'
   card.innerHTML='<img src="'+src+'" alt=""><div><b>'+inventoryEscape(n)+'</b>　Lv. '+s.level+(i?'':'<em>LEADER</em>')+gauge('HP',u.hp,u.max,'#c4506a')+gauge('MP',u.mp,u.capacity,'#3985bb')+'</div><div class="loadout"><span><b>Berry Pouch</b> '+fruit+'</span><span><b>Held Item</b> '+inventoryEscape(item)+'</span></div>'
   card.dataset.member=n;card.setAttribute('aria-expanded','false')
   card.querySelectorAll('.loadout>span').forEach((v,k)=>v.dataset.slot=k?'held':'berries')
   panel.append(card)
  }
  panel.insertAdjacentHTML('beforeend','<small>Select a member for moves and gear.</small>')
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
 wireBag(box,team,open)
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
function berrySlots(member,training){
 const packed=s.act?.packed?.[member]
 const slots=packed?.length?packed:training?.pouch?Array(3).fill('Oran').slice(0,training.pouch):[]
 if(!slots.length&&!training&&!s.act?.flags?.harvest)return 'Locked'
 return '<span class="berrySlots">'+Array.from({length:3},(_,i)=>slots[i]?berryIcon(slots[i],true):'<span class="berryBlank" aria-label="Empty slot">·</span>').join('')+'</span>'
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

const itemPath=name=>'story/items/'+name.toLowerCase().replace(/[^a-z]+/g,'-')+'.png'
function itemGlyph(name){
 const im=new Image()
 im.src=itemPath(name);im.alt='';im.className='itemGlyph';im.draggable=false
 return im
}
let bagRules
function wireBag(box,team,open){
 const a=s.act,field=Adventure.mounted,panel=box.querySelector('aside')
 const cards=[...panel.querySelectorAll('.partyTile')]
 const allowed=()=>box.isConnected&&!battle()&&!Trip.busy&&(!field||Adventure.roster===team)
 const category=inventoryCategory
 const rows=[...box.querySelectorAll('.bagBody .inv-item')]
 function update(name){
  if(field)Adventure.capture()
  if(!battle())save()
  box.remove();open(category)
  const button=document.querySelector('.splitBag [data-member="'+name+'"]')
  if(button){button.click();button.focus({preventScroll:true})}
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
 function unpack(u,index,use){
  const list=a.packed[u.name],name=list[index]
  if(!allowed()||!name)return
  if(use){
   if(!u.hp)return
   if(name==='Oran')u.hp=Math.min(u.max,u.hp+(a.equipment?.[u.name]==='Big Root'?13:10))
   else if(name==='Leppa')u.mp=Math.min(u.capacity,u.mp+5)
   else if(u.status===name||name==='Lum'&&u.status)delete u.status
   else return
   if(!field){
    ;(a.health??={})[u.name]=[u.hp,u.mp]
    if(u.name==='Tinkaton'){p.h=u.hp;s.mp=u.mp}
   }
  }else{a.berries??={};a.berries[name]=(a.berries[name]||0)+1}
  list.splice(index,1);update(u.name)
 }
 function expand(i){
  const u=team[i],n=u.name,card=cards[i],was=card.getAttribute('aria-expanded')==='true'
  panel.querySelector('.memberDetail')?.remove()
  cards.forEach(c=>c.setAttribute('aria-expanded','false'))
  if(was)return
  card.setAttribute('aria-expanded','true')
  const detail=document.createElement('div')
  detail.className='memberDetail';card.after(detail)
  const button=(title,fn,disabled=false)=>{
   const b=document.createElement('button');b.textContent=title;b.disabled=disabled;b.onclick=fn;detail.append(b);return b
  }
  function line(t){const el=document.createElement('div');el.textContent=t;detail.append(el);return el}
  const stat=memberStats(n),held=a?.equipment?.[n]
  const def=Math.ceil(stat.def*(held==='Hard Stone'?1.1:held==='Assault Vest'?1.2:1))
  line('ATK '+stat.atk+'   DEF '+def+'   HP '+u.max+'   MP '+u.capacity).className='bagStat'
  const locked=!allowed()
  if(locked)line('Manage outside battle')
  if(team.length>1)team.forEach((other,j)=>{
   if(i!==j)button('Swap with '+other.name,()=>swap(i,j),locked||!u.hp||!other.hp)
  })
  if(a?.flags?.harvest){
   for(const [k,fruit] of (a.packed?.[n]||[]).entries()){
    const b=button('Use',()=>unpack(u,k,true),locked||!u.hp)
    b.insertAdjacentHTML('afterbegin',berryIcon(fruit,true))
    button('Return',()=>unpack(u,k,false),locked).setAttribute('aria-label','Return '+fruit)
   }
  }
  if(held)button('Unequip '+held,()=>supply(i,'held',null),locked)
  if(n==='Tinkaton'&&s.kit&&!field){
   if(s.kit.held)button('Remove training gear',()=>supply(i,'held',gear[0],true),locked)
   if(s.kit.pouch){
    button('Return training berry',()=>{s.kit.stock++;s.kit.pouch--;update(n)},locked)
    button('Eat training berry',()=>{if(p.h<p.max){p.h=Math.min(p.max,p.h+10);s.kit.pouch--;update(n)}},locked||!u.hp)
   }
  }
  const {basic,known,set}=Adventure.bagSkills(n)
  line(basic+'   0 MP   100% PWR')
  const list=document.createElement('div');detail.append(list)
  function assign(slot,id){
   if(!allowed())return
   const prior=set.indexOf(id)
   if(prior>=0)set[prior]=set[slot]
   set[slot]=id
   if(n==='Tinkaton')s.moves=set
   else a.loadouts[n]=set
   update(n)
  }
  const label=m=>m.name+'  '+(held==='Choice Band'?Math.ceil(1.5*m.mp):m.mp)+' MP'+(m.power?'  '+Math.round(m.power*100)+'% PWR':'')
  for(let k=0;k<4;k++){
   const m=known.find(v=>v.id===set[k])
   const b=button((k+1)+'   '+(m?label(m):'Empty'),()=>{
    list.replaceChildren()
    for(const choice of known)list.append(button(label(choice),()=>assign(k,choice.id)))
    list.firstChild?.focus()
   },locked||(!m&&known.length<=set.filter(Boolean).length))
   b.className='movePick'
  }
  card.scrollIntoView({block:'nearest'});detail.scrollIntoView({block:'nearest'})
 }
 function drag(el,index,payload){
  el.ondragstart=()=>false
  el.onpointerdown=e=>{
   if(payload&&e.target.closest('button'))return
   if(e.pointerType==='touch'&&!e.target.closest('img')&&!payload)return
   if(!allowed()||e.button!==0||!e.isPrimary)return
   const id=e.pointerId,x=e.clientX,y=e.clientY
   let armed=!!payload,moved=false,over
   const timer=setTimeout(()=>{armed=true;el.classList.add('holding')},240)
   el.setPointerCapture(id)
   function cleanup(){
    clearTimeout(timer);over?.classList.remove('dropHere');el.classList.remove('holding')
    el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null
   }
   el.onpointermove=v=>{
    if(v.pointerId!==id||Math.hypot(v.clientX-x,v.clientY-y)<5)return
    if(!armed){cleanup();return}
    moved=true
    over?.classList.remove('dropHere')
    over=document.elementFromPoint(v.clientX,v.clientY)?.closest(payload?'[data-slot="'+payload[0]+'"]':'.partyTile')
    if(over&&box.contains(over))over.classList.add('dropHere')
   }
   el.onlostpointercapture=el.onpointercancel=cleanup
   el.onpointerup=v=>{
    const target=document.elementFromPoint(v.clientX,v.clientY)?.closest(payload?'[data-slot="'+payload[0]+'"]':'.partyTile')
    cleanup()
    if(!moved)return
    el.addEventListener('click',stop,{once:true,capture:true})
    function stop(event){event.stopImmediatePropagation();event.preventDefault()}
    setTimeout(()=>el.removeEventListener('click',stop,true),350)
    if(!target||!box.contains(target))return
    const j=cards.indexOf(target.closest('.partyTile'))
    if(payload)supply(j,...payload)
    else swap(index,j)
   }
  }
 }
 cards.forEach((card,i)=>{
  card.onclick=()=>expand(i)
  drag(card,i)
  const h=card.querySelector('[data-slot=held]'),name=a?.equipment?.[team[i].name]
  if(name&&!h.querySelector('img'))h.querySelector('b').after(itemGlyph(name))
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
  give.textContent=category==='held'?'Equip':'Pack'
  give.disabled=!allowed()||(practice?field:category==='berries'?!a?.flags.harvest:!(a?.flags.stone||a?.flags.heldItems))
  give.onclick=()=>{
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
  if(!give.disabled)drag(row,null,payload)
 }
 if(category==='consumables')for(const b of box.querySelectorAll('.bagBody>button')){
  const name=b.textContent.split(' ×')[0]
  if(name!==b.textContent)b.prepend(itemGlyph(name))
 }
}
import('./held-effects.mjs').then(m=>bagRules=m)
