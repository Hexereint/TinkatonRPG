import {cornerPosts} from './dungeon-sight.mjs'
export const expeditionIds=['king','pine','dig','keep','marsh']
export const isExpedition=id=>expeditionIds.includes(id)
// Separate authored area levels from species' stats; an evolved enemy remains
// worth more than a weaker neighbor while the same species can vary by area.
const enemyLevels = {
 king: {Nuzleaf: 3, Beedrill: 5},
 pine: {Mudkip: 8, Marshtomp: 12},
 dig: {Aron: 8, Carbink: 9, Mudkip: 8, Barboach: 9, Wooper: 8, Poliwag: 9, Durant: 11, Marshtomp: 12, Lairon: 12, Whiscash: 12},
 keep: {Pawniard: 8, Durant: 10, Ariados: 10, Beedrill: 10, Bisharp: 12},
 marsh: {Poliwag: 14, Wooper: 14, Mudkip: 14, Barboach: 15, Poliwhirl: 16, Marshtomp: 16, Whiscash: 18},
}
const areaLevel = {king: 4, pine: 10, dig: 10, keep: 10, marsh: 16}
const xpPercentByLead = [75, 50, 25, 10, 2]
export function encounterXP(base, playerLevel, id, roster) {
 if(base <= 0 || !roster.length) return 0
 const xpWeight = roster.reduce((sum, name) => {
  const level = enemyLevels[id]?.[name] ?? areaLevel[id] ?? 1
  const lead = playerLevel - level
  return sum + (lead < 6 ? 100 : xpPercentByLead[Math.min(lead - 6, xpPercentByLead.length - 1)])
 }, 0)
 // Round once per encounter. At 10+ levels the entire group gives at most
 // 1 XP at current Act 1 budget values; no changes to gold or fragment rolls.
 return Math.max(1, Math.floor(base * xpWeight / (100 * roster.length)))
}
const tables={
 king:[[['Nuzleaf'],['Beedrill']],[['Nuzleaf'],['Beedrill']],[['Nuzleaf'],['Beedrill']]],
 pine:[[['Marshtomp']],[['Mudkip']]],
 keep:[[['Pawniard','Durant'],['Pawniard','Ariados']],[['Durant'],['Pawniard']],[['Pawniard','Durant'],['Pawniard','Beedrill']],[['Durant'],['Ariados']],[['Pawniard'],['Durant','Ariados']]],
 marsh:[[['Poliwhirl','Wooper'],['Poliwhirl','Poliwag']],[['Barboach'],['Wooper']],[['Wooper','Whiscash'],['Poliwag','Mudkip']],[['Poliwhirl'],['Marshtomp']]]
}
const layoutNumber=seed=>Math.max(1,Math.min(999999,Math.trunc(Number(seed))||17))
export function openRun(act,id,randomSeed){
 const flags=act.flags,layouts=act.layouts??={},runs=act.runs??={}
 let r=runs[id]
 if(r?.departed&&r.chestCount>0&&r.loot.length>=r.chestCount){
  const candidate=layoutNumber(randomSeed())
  r=runs[id]={number:r.number+1,seed:candidate===r.seed?candidate%999999+1:candidate,won:[...r.won],defeated:{...r.defeated},rosters:r.rosters,loot:[],broken:[],complete:r.complete,departed:false}
 }else if(!r){
  const seed=layoutNumber(layouts[id]??((id==='pine'&&act.at)?17:randomSeed()))
  // Saves from before repeatable runs keep permanent quest status.
  const won=flags[id]?(id==='dig'?[0,1,2]:id==='pine'?[0,1]:[0]):id==='dig'?[0,1,2].filter(i=>flags['excavation'+i]):id==='pine'?[0,1].filter(i=>flags['frostwood'+i]):[]
  r=runs[id]={number:flags[id]?2:1,seed,won,loot:[],complete:false,departed:false}
 }
 // Preserve existing quest clears from pre-expedition and older reset saves.
 const required=flags[id]?(id==='dig'?[0,1,2]:id==='pine'?[0,1]:[0]):[]
 r.won=[...new Set([...r.won,...required])]
 r.defeated??={}
 r.broken??=[]
 r.rosters??=[]
 layouts[id]=String(r.seed)
 return r
}
export function applyVictory(act,id,run,index,count){
 if(run.won.includes(index))return null
 run.won.push(index)
 run.complete=run.won.length>=count
 const f=act.flags
 // Keep original story rewards and quest flags separate from run rewards.
 if(id==='dig'&&!f.dig&&!f['excavation'+index]){
  f['excavation'+index]=true
  if(run.complete)f.dig=true
  return {xp:100,story:true,label:'Gallery clear'}
 }
 if(id==='pine'&&!f.pine){
  f['frostwood'+index]=true
  if(run.complete&&!f.pine){f.pine=true;return {xp:100,story:true,label:'Route clear'}}
  return {xp:0,story:true,label:'Patrol clear'}
 }
 if(index===0&&!f[id]){
  f[id]=true
  return {xp:100,story:true,label:'Route clear'}
 }
 const xp={king:16,pine:24,dig:32,keep:34,marsh:40}[id]
 return {xp,story:false,label:run.complete?'Expedition cleared':'Encounter cleared'}
}
function randomIndex(seed,index,max){
 let n=Math.imul(seed^(index+1),0x45d9f3b)
 n=Math.imul(n^(n>>>16),0x45d9f3b)
 return ((n^(n>>>16))>>>0)%max
}
export function campsFor(id,d,run,legacy){
 if(id==='dig')return d.groups
 const positions=id==='pine'?[d.centers[0],d.centers[2]]:
  id==='king'?[d.centers[1],d.centers[0],d.centers[2]]:d.centers
 const ambush=id==='keep'?cornerPosts(d,positions[2],[
  ...positions.filter((_,i)=>i!==2),...d.caches
  ])[0]:null
 return positions.map(([x,z],i)=>{
  // One optional wild Bisharp, never the story boss or the gate patrol.
  if(i===2&&ambush)return {x:ambush.den[0],z:ambush.den[1],names:['Bisharp'],ambush}
  const choices=tables[id][i]
  const names=run.number===1&&i===0&&id==='king'&&choices.some(x=>x.includes(legacy))?[legacy]:
   choices[randomIndex(run.seed,i,choices.length)]
  return {x,z,names}
 })
}

// Identity survives changes to the floor seed; partial clears use enemy slots.
export function rememberDefeat(run,key,random=Math.random){
 if(Object.hasOwn(run.defeated,key))return null
 const fragment=random()<.60
 run.defeated[key]=fragment
 return {fragment}
}
export function canReset(run){
 return !!(run?.chestCount>0&&run.loot.length>=run.chestCount)
}
