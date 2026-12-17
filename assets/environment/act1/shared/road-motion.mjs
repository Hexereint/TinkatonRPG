import * as T from '../../../../village/three.module.min.js'
import {resolveSheet} from './local-sheet.mjs'


async function atlas(loader,name){
 const root='assets/'+name+'/sprite/'
 const xml=new DOMParser().parseFromString(await (await fetch(root+'AnimData.xml')).text(),'application/xml')
 const clips={}
 await Promise.all(['Idle','Walk','Attack','Hurt'].map(async action=>{
  const {w,h,action:key}=resolveSheet(xml,action)
  const anim=[...xml.querySelectorAll('Anim')].find(a=>a.querySelector('Name').textContent.trim()===key)
  const ticks=[...anim.querySelectorAll('Duration')].map(d=>Number(d.textContent))
  const map=await loader.loadAsync(name==='Tinkaton'?'story/Tinkaton'+key+'.png':root+key+'-Anim.png')
  const rows=map.image.height/h
  if(map.image.width!==ticks.length*w||![1,8].includes(rows))throw Error(name+' '+key+' atlas mismatch')
  map.magFilter=map.minFilter=T.NearestFilter
  map.colorSpace=T.SRGBColorSpace
  map.repeat.set(1/ticks.length,1/rows)
  clips[action]={map,w,h,ticks,rows,total:ticks.reduce((a,b)=>a+b,0)}
 }))
 return clips
}

// Logical tiles change immediately. Only the displayed pose travels between them.
export async function roadMotion(loader,player,foes,render,core){
 const facing=v=>core.spriteRow(core.facing(...v))
 const tracks=new Map()
 await Promise.all([[player,'Tinkaton'],...foes].map(async ([actor,name])=>{
  const clips=await atlas(loader,name)
  const scale=actor===player?69/80:actor.scale.x/clips.Idle.w
  const foot=actor===player?0:(actor.center.y-.5)*clips.Idle.h
  tracks.set(actor,{actor,clips,scale,foot,queue:[],row:0,idle:0})
 }))
 let last=performance.now(),dirty=false
 function play(actor,action,vector){
  const t=tracks.get(actor)
  if(!t)return
  if(action==='Walk'||t.queue.length>=3)t.queue.length=0
  t.queue.push({action,row:facing(vector),elapsed:0,length:action==='Walk'&&core.town?core.stride*Math.hypot(...vector):action==='Walk'&&core.continuous()?core.stride:core.actionTicks[action]/.06})
  dirty=true
 }
 function advance(){
  const now=performance.now(),dt=Math.min(75,now-last)
  last=now
  let changed=dirty
  dirty=false
  for(const t of tracks.values()){
   const {actor,clips,queue,scale,foot}=t
   if(!actor.visible||!t.at)continue
   let q=queue[0]
   if(q){
    if(q.started)q.elapsed+=core.town&&q.action==="Walk"?now-q.previous:dt
    q.previous=now
    q.started=true
    if(q.elapsed>=q.length){queue.shift();q=queue[0]}
   }
   const action=q?.action||'Idle'
   if(q)t.row=q.row
   else if(actor===player&&t.intent!=null)t.row=t.intent
   const {ticks,map,w,h,rows}=clips[action]
   t.idle+=dt*.06
   const col=core.spriteFrame(ticks,action,(q?.elapsed||0)*.06,t.idle/.06,t.at[0],action==='Walk'&&actor===player&&core.continuous())
   const row=rows===1?0:t.row
   if(actor.material.map!==map||actor.userData.frame!==col||actor.userData.row!==row){
    map.offset.set(col/ticks.length,1-(row+1)/rows)
    actor.material.map=map
    Object.assign(actor.userData,{action,frame:col,row})
    if(actor===player)actor.scale.set(w/80,h/96,1)
    else {actor.scale.set(w*scale,h*scale,1);actor.center.set(.5,.5+foot/h)}
    changed=true
   }
   const k=action==='Walk'?1-q.elapsed/q.length:0
   if(k||t.k)changed=true
   t.k=k
   t.xy=t.at.map((v,i)=>v-k*t.delta[i])
   if(actor===player)actor.userData.tile=t.xy
   else actor.position.set(24*t.xy[0],2,24*t.xy[1])
  }
  return changed
 }
 function sync(dir){
  for(const t of tracks.values()){
   const a=t.actor,at=a===player?a.userData.tile:[a.position.x/24,a.position.z/24]
   if(!at)continue
   if(!t.at)t.row=a===player?core.spriteRow(dir):facing(player.userData.tile.map((v,i)=>v-at[i]))
   else if(at.some((v,i)=>v!==t.at[i])){
    const d=at.map((v,i)=>v-t.at[i])
    if(Math.max(...d.map(Math.abs))===1)play(a,'Walk',d)
    else t.queue.length=0
   }
   if(!t.at||at.some((v,i)=>v!==t.at[i])){
    // Bound visual lag during held input to the current logical stride.
    t.delta=at.map((v,i)=>Math.max(-1,Math.min(1,v-(t.xy?.[i]??v))))
    t.at=[...at]
   }
  }
  advance()
 }
 function face(d){
  const t=tracks.get(player)
  t.intent=t.row=core.spriteRow(d)
  if(t.queue[0]?.action==='Walk')t.queue[0].row=t.row
  dirty=true
 }
 function tick(){if(!document.hidden&&advance())render()}
 async function finishStep(){
  while([...tracks.values()].some(t=>t.actor.visible&&t.at&&t.queue[0]?.action==='Walk')){
   await new Promise(r=>requestAnimationFrame(r))
   advance()
   render()
  }
 }
 return {sync,play,face,tick,finishStep}
}
