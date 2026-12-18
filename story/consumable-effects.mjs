import {consumableCatalog} from './item-catalog.mjs'

const key = at => at.join(',')
const same = (a,b) => !!a && !!b && a[0]===b[0] && a[1]===b[1]
const dist = (a,b) => Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))
const add = (a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k]
const directions = [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]
const square = at => [at,...directions.map(v=>add(at,v))]
const plus = at => [at,...directions.slice(0,4).map(v=>add(at,v))]
const failure = message => ({ok:false,message})
const success = (message, extra) => ({ok:true,message,...extra})

export function createConsumables(ctx) {
  let buffs, ailments, zones, revealed
  function reset(){buffs=new Map();ailments=new Map();zones=[];revealed=false}
  reset()
  const living = () => ctx.foes().filter(e=>e.hp>0)
  const owns = (e,t) => (ctx.owned(e)??[e.at]).some(v=>same(v,t))
  const foeAt = t => living().find(e=>owns(e,t))
  const alliedAt = t => ctx.party().find(u=>same(u.at,t))
  const isFloor = t => ctx.floor(t)
  const visible = t => ctx.canSee?.(t)!==false
  const buffActive = (unit,id) => {
    const effect=buffs.get(unit)?.[id]
    return effect && (effect.end==null || effect.end>=ctx.turn()) ? effect : null
  }
  const putBuff = (unit,id,turns,other={}) => {
    if(!buffs.has(unit))buffs.set(unit,{})
    buffs.get(unit)[id]={end:turns==null?null:ctx.turn()+turns-1,...other}
  }
  const state = e => ailments.get(e)??{}
  const activeAilment = (e,id) => (state(e)[id]??-Infinity)>=ctx.turn()
  const afflict = (e,id,turns) => {if(e.hp>0)ailments.set(e,{...state(e),[id]:ctx.turn()+turns-1})}
  const notifyEnemyHit = e => {if(ailments.has(e))delete ailments.get(e).sleep}
  const liveZones = kind => zones.filter(z=>z.end>=ctx.turn()&&(!kind||z.kind===kind))
  const contains = (kind,t) => liveZones(kind).some(z=>z.tiles.some(v=>same(v,t)))
  const blocked = t => contains('wall',t)||!!ctx.ice?.(t)
  const vacant = t => isFloor(t)&&!blocked(t)&&ctx.vacant(t)
  const makeZone = (kind,tiles,turns) => {
    const onFloor=tiles.filter(isFloor)
    zones.push({kind,tiles:onFloor,end:ctx.turn()+turns-1,lastTick:null})
  }
  const hidden = u => contains('smoke',u.at)
  const protectsStatus = u => contains('mist',u.at)
  const mitigatePush = u => !!buffActive(u,'anchor')
  const enemyCanAct = e => !activeAilment(e,'sleep')&&!activeAilment(e,'frozen')
  const enemyCanMove = e => enemyCanAct(e)&&!activeAilment(e,'root')
  const decoy = () => liveZones('decoy').at(-1)?.tiles[0]??null
  const expose = () => revealed
  const damage = (e,n,name) => {if(e?.hp>0&&n>0){notifyEnemyHit(e);ctx.damageEnemy(e,n,{name,item:true,source:ctx.origin()})}}
  const warnings = e => e.warnings??[]
  const cancel = e => {
    if(ctx.cancelTelegraph)return ctx.cancelTelegraph(e)
    const warning=warnings(e).filter(w=>w.due>=ctx.turn()).sort((a,b)=>a.due-b.due)[0]
    if(!warning)return false
    e.warnings=warnings(e).filter(w=>w!==warning && !(warning.moveId!=null&&w.moveId===warning.moveId))
    return true
  }
  const delay = e => {
    if(ctx.delayTelegraph)return ctx.delayTelegraph(e,1)
    let shifted=false
    for(const w of warnings(e))if(w.due>=ctx.turn()){w.due++;shifted=true}
    return shifted
  }
  const targeted = new Set(['Decoy Doll','Rock Block','Warp Stone','Swap Wand',"Ho-Oh's Down"])
  function warpPlan(u,target) {
    if(!vacant(target))return null
    const party=ctx.party().filter(a=>a.hp>0 || a===u)
    const reserved=new Set([key(target)]),plan=[[u,target]]
    for(const ally of party.filter(a=>a!==u)){
      const candidates=[...square(target).slice(1)]
      for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(Math.max(Math.abs(x),Math.abs(y))===2)candidates.push(add(target,[x,y]))
      const site=candidates.find(t=>!reserved.has(key(t))&&isFloor(t)&&!blocked(t)&&!foeAt(t)&&(ctx.vacant(t)||party.some(a=>same(a.at,t))))
      if(!site)return null
      reserved.add(key(site));plan.push([ally,site])
    }
    return plan
  }

  function aim(name,target){
    const def=consumableCatalog[name],u=ctx.origin()
    if(!def||!u?.hp)return null
    const from=u.at
    if(!def.trajectory&&!targeted.has(name)) {
      if(name==='Smoke Bomb'||name==='Mist Flask'){
        const spot=target??from
        if(dist(from,spot)>3||!isFloor(spot)||!visible(spot))return null
        return {u,at:spot,tiles:square(spot).filter(isFloor)}
      }
      return {u,at:from,tiles:[from]}
    }
    if(!Array.isArray(target)||target.length!==2||!target.every(Number.isInteger)||same(from,target)||!visible(target))return null
    if(dist(from,target)>(def.range??3))return null
    if(def.trajectory==='straight'){
      const d=[Math.sign(target[0]-from[0]),Math.sign(target[1]-from[1])]
      if(d[0]&&d[1]&&Math.abs(target[0]-from[0])!==Math.abs(target[1]-from[1]))return null
      const travel=[]
      let hit
      for(let i=1;i<=dist(from,target);i++){
        const t=add(from,d,i)
        if(!isFloor(t)||blocked(t))break
        travel.push(t)
        const next=foeAt(t)
        if(next&&name!=='Iron Thorn'){hit=next;break}
      }
      if(!travel.length)return null
      const at=travel.at(-1)
      return {u,at,d,hit,travel,tiles:name==='Blast Seed'?[...travel,...plus(at).filter(isFloor)]:travel}
    }
    if(!isFloor(target)||blocked(target))return null
    if(name==="Ho-Oh's Down"&&!(alliedAt(target)?.hp===0))return null
    if(['Warp Stone','Decoy Doll','Rock Block'].includes(name)&&(!vacant(target)||same(decoy(),target)))return null
    if(name==='Swap Wand'&&!alliedAt(target)?.hp&&!foeAt(target))return null
    return {u,at:target,hit:foeAt(target),tiles:name==='Ember Flask'?square(target).filter(isFloor):[target]}
  }

  function noteMove(unit,at){if(!same(unit.at,at)&&buffs.has(unit))delete buffs.get(unit).stone}
  function move(unit,at) {
    noteMove(unit,at)
    ctx.moveUnit(unit,at)
  }
  const hitArea = (tiles,n,name) => living().filter(e=>tiles.some(t=>owns(e,t))).forEach(e=>damage(e,n,name))
  function use(name,target){
    const shot=aim(name,target)
    if(!shot)return failure('Pick a valid target tile in range.')
    const {u,at,hit,d,travel}=shot
    const enemyRequired=['Gravelerock','Sticky Gooey Ball','Sleep Seed','Frost Bomb','Spark Orb','Gust Capsule','Stun Spike']
    if(enemyRequired.includes(name)&&!hit)return failure('No enemy can be hit from here.')
    switch(name){
      case 'Gravelerock': damage(hit,22,name);break
      case 'Iron Thorn': {
        if(!living().some(e=>travel.some(t=>owns(e,t))))return failure('No enemies in that line.')
        hitArea(travel,12,name);break
      }
      case 'Sticky Gooey Ball': afflict(hit,'root',2);break
      case 'Blast Seed': hitArea(plus(at).filter(isFloor),26,name);break
      case 'Sleep Seed': afflict(hit,'sleep',2);break
      case 'Ember Flask': makeZone('fire',square(at),3);break
      case 'Frost Bomb': damage(hit,18,name);afflict(hit,'frozen',1);break
      case 'Spark Orb': {
        const targets=[hit]
        while(targets.length<3){
          const last=targets.at(-1)
          const next=living().filter(e=>!targets.includes(e)&&dist(last.at,e.at)<=2)
            .sort((a,b)=>dist(last.at,a.at)-dist(last.at,b.at))[0]
          if(!next)break
          targets.push(next)
        }
        targets.forEach((e,i)=>damage(e,(i===0?20:14)*((ctx.owned(e)??[e.at]).some(t=>ctx.tileWet?.(t))||e.wet||activeAilment(e,'wet')?2:1),name))
        break
      }
      case 'Gust Capsule': {
        let wallHit=false
        for(let i=0;i<3;i++){
          const footprint=ctx.owned(hit)??[hit.at]
          const tiles=footprint.map(t=>add(t,d))
          if(tiles.some(t=>!isFloor(t)||blocked(t))){wallHit=true;break}
          if(tiles.some(t=>alliedAt(t)?.hp||(!owns(hit,t)&&foeAt(t))))break
          if(tiles.some(t=>!owns(hit,t)&&!ctx.vacant(t))){wallHit=true;break}
          move(hit,add(hit.at,d))
        }
        damage(hit,10+(wallHit?12:0),name);break
      }
      case 'Stun Spike':
        if(!hit.boss||!cancel(hit))return failure('No active boss telegraph to cancel.')
        break
      case 'Smoke Bomb': makeZone('smoke',square(at),2);break
      case 'Iron Draught': putBuff(u,'iron',3);break
      case 'Stone Skin Powder': putBuff(u,'stone',3,{at:[...u.at]});break
      case 'Mist Flask': makeZone('mist',square(at),4);break
      case 'Substitute Doll': putBuff(u,'sub',null,{hits:2});break
      case 'Anchor Charm': putBuff(u,'anchor',5);break
      case 'Spiked Guard': putBuff(u,'spikes',4);break
      case 'Dodge Feather': putBuff(u,'dodge',null);break
      case 'Guardian Bell':
        for(const ally of ctx.party().filter(a=>a.hp>0))putBuff(ally,'shield',null,{hp:Math.max(1,Math.floor(ally.max*.25))})
        break
      case 'Dialga Dust':
        if(!living().map(delay).some(Boolean))return failure('No active enemy warnings to delay.')
        break
      case "Ho-Oh's Down": {
        const ally=alliedAt(at)
        if(!ally||ally.hp!==0)return failure('Pick an adjacent fallen ally.')
        ally.hp=Math.max(1,Math.round(ally.max*.30));break
      }
      case 'Warp Stone': {
        const plan=warpPlan(u,at)
        if(!plan)return failure('Not enough free ground to land the party.')
        for(const [ally,t] of plan)move(ally,t)
        break
      }
      case 'Revealing Lens': revealed=true;ctx.onReveal?.();break
      case 'Decoy Doll':
        zones=zones.filter(z=>z.kind!=='decoy');makeZone('decoy',[at],3);break
      case 'Rock Block': makeZone('wall',[at],4);break
      case 'Swap Wand': {
        const other=hit??alliedAt(at)
        if(!other||other===u||(hit && (ctx.owned(hit)??[hit.at]).length>1))return failure('Cannot swap with that target.')
        const old=[...u.at]
        move(u,[...other.at]);move(other,old)
        break
      }
      case 'Escape Rope': return success('The party escaped the dungeon.',{exit:true})
      default: return failure('Unknown consumable.')
    }
    return success(name+' used.')
  }

  function modifyIncoming(unit,amount,info={}){
    if(!(amount>0))return 0
    const b=buffs.get(unit)??{}
    const hazard=!!info.hazard
    if(!hazard&&buffActive(unit,'dodge')){
      const avoid=directions.map(d=>add(unit.at,d)).find(t=>vacant(t)&&!info.cells?.some(v=>same(t,v)))
      if(avoid){delete b.dodge;move(unit,avoid);return 0}
    }
    const sub=buffActive(unit,'sub')
    if(!hazard&&sub){if(--sub.hits===0)delete b.sub;return 0}
    if(buffActive(unit,'iron'))amount*=.7
    if(buffActive(unit,'stone')&&same(unit.at,b.stone.at))amount*=.5
    amount=Math.max(0,Math.round(amount))
    const s=buffActive(unit,'shield')
    if(s){
      const absorbed=Math.min(amount,s.hp)
      amount-=absorbed;s.hp-=absorbed
      if(!s.hp)delete b.shield
    }
    const attacker=info.attacker??info.source
    if(amount>0&&info.melee&&attacker?.hp&&buffActive(unit,'spikes')){
      const actual=Math.min(unit.hp,amount)
      damage(attacker,Math.round(actual*.3),'Spiked Guard')
    }
    return amount
  }

  function onTurn(){
    const now=ctx.turn()
    zones=zones.filter(z=>z.end>=now)
    for(const [unit,b] of buffs){
      for(const [name,entry] of Object.entries(b))if((entry.end!=null&&entry.end<now)||(name==='stone'&&!same(unit.at,entry.at)))delete b[name]
      if(!Object.keys(b).length)buffs.delete(unit)
    }
    for(const [e,entries] of ailments){
      for(const [name,end] of Object.entries(entries)){
        if(end<now)delete entries[name]
        else if((name==='sleep'||name==='frozen')&&Array.isArray(e.warnings)){
          for(const warning of e.warnings)if(warning.due===now&&warning.itemPaused!==now){warning.due++;warning.itemPaused=now}
        }
      }
      if(!e.hp||!Object.keys(entries).length)ailments.delete(e)
    }
    const fire=liveZones('fire').filter(z=>z.lastTick!==now)
    for(const z of fire)z.lastTick=now
    if(fire.length){
      const tiles=fire.flatMap(z=>z.tiles)
      hitArea(tiles,8,'Ember Flask')
      for(const u of ctx.party())if(u.hp>0&&tiles.some(t=>same(t,u.at)))
        ctx.damageAlly(u,8,{name:'Ember Flask',hazard:true,element:'fire'})
    }
  }

  const colors={fire:0xed6b32,smoke:0x898299,mist:0x76c4df,wall:0x9e8067,decoy:0xe4bc61}
  return {
    use,preview:(name,target)=>aim(name,target)?.tiles??[],onTurn,modifyIncoming,
    freeze:e=>afflict(e,"frozen",1),ailing:e=>Object.keys(state(e)).some(id=>activeAilment(e,id)),
    mitigatePush,enemyCanAct,enemyCanMove,hidden,blocked,decoy,expose,reset,protectsStatus,notifyEnemyHit,noteMove,
    ownWall:at=>contains('wall',at),
    removeWall:at=>{for(const z of liveZones('wall'))z.tiles=z.tiles.filter(p=>!same(p,at))},
    status:u=>Object.entries(buffs.get(u)??{}).filter(([id])=>!!buffActive(u,id)).map(([id,b])=>({
      id,remaining:b.end==null?null:b.end-ctx.turn()+1,shield:b.hp,hits:b.hits
    })),
    hazardTiles:()=>liveZones().flatMap(z=>z.tiles.map(at=>({at,color:colors[z.kind],kind:z.kind}))),
  }
}
