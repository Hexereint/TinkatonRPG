// Shared Bag view. Only the left pane is replaced on category changes.
function showBag(host,team,content,actions,open,choose,leave,focus=false){
 let box=host.querySelector('.splitBag')
 if(!box){
  box=document.createElement('div');box.className='splitBag'
  box.innerHTML='<div class="bagPane"></div><aside><h2>Party Status</h2></aside><footer></footer>'
  host.replaceChildren(box)
  const panel=box.querySelector('aside')
  for(const [i,u] of team.entries()){
   const card=document.createElement('button'),n=u.name
   const training=n==='Tinkaton'&&s.kit
   const fruit=s.act?.packed?.[n]?.join(', ')||(training?.pouch?'Oran ×'+training.pouch:s.act?.flags?.harvest||training?'Empty':'Locked')
   const item=s.act?.equipment?.[n]||(training?.held?gear[training.held]:s.act?.flags?.stone||s.act?.flags?.heldItems||training?'None':'Locked')
   const src=n==='Tinkaton'?'story/Tinkatonface.png':u.blade?'assets/Aegislash/Blade/portrait/Normal.png':expression(n,'')
   const gauge=(label,v,max,c)=>'<div class="bagMeter" style="--fill:'+c+';--amount:'+Math.min(100,100*v/max)+'%">'+label+'<span>'+v+' / '+max+'</span></div>'
   card.className='partyTile'
   card.innerHTML='<img src="'+src+'" alt=""><div><b>'+inventoryEscape(n)+'</b>　Lv. '+s.level+(i?'':'<em>LEADER</em>')+gauge('HP',u.hp,u.max,'#c4506a')+gauge('MP',u.mp,u.capacity,'#3985bb')+'</div><div class="loadout"><span><b>Berry Pouch</b> '+inventoryEscape(fruit)+'</span><span><b>Held Item</b> '+inventoryEscape(item)+'</span></div>'
   card.onclick=()=>choose(u);panel.append(card)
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
 tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}

// Cloverbridge has no campaign field. Use the same inventory and ownership
// rules without constructing a scene, spending a turn or entering combat.
async function townMember(u){
 const a=s.act,owner=s,root=overlay.firstElementChild
 let equipment
 try{equipment=await import('./held-effects.mjs')}catch{toast('Equipment unavailable • try again');return}
 if(s!==owner||mode!=='inventory'||!root.isConnected)return
 const n=u.name
 equipment.normalizeEquipment(a)
 screen('inventory',panel(n+' • Lv. '+s.level,''))
 const box=overlay.firstChild
 function option(title,fn){
  const b=document.createElement('button')
  b.textContent=title;b.onclick=fn;box.append(b)
 }
 const done=()=>{save();inventory()}
 option('Moves',()=>n==='Tinkaton'?inventory('moves'):Adventure.member(u))
 if(n==='Tinkaton'&&s.kit)option('Training gear',()=>inventory('member'))
 if(a.flags.harvest){
  const pouch=(a.packed??={})[n]??=[]
  if(pouch.length<3)for(const [name,num] of Object.entries(a.berries||{}))if(num>0){
   option('Pack '+name+' ×'+num,()=>{a.berries[name]--;pouch.push(name);done()})
  }
  pouch.forEach((name,i)=>option('Return '+name+' to Bag',()=>{
   a.berries??={};a.berries[name]=(a.berries[name]||0)+1;pouch.splice(i,1);done()
  }))
 }
 if(a.flags.stone||a.flags.heldItems){
  if(equipment.heldFor(a,n))option('Unequip',()=>{equipment.equipHeld(a,n,null);done()})
  for(const [name,stock] of Object.entries(a.heldBag)){
   if(Object.values(a.equipment).filter(v=>v===name).length<stock)
    option('Equip '+name,()=>{if(equipment.equipHeld(a,n,name))done()})
  }
 }
 option('Back',()=>inventory())
 box.querySelector('button')?.focus()
}
