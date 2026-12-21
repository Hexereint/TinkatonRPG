// Shared, lazy image ownership across root play and same-origin campaign fields.
window.combatArt=(()=>{
 const cache=new Map()
 function sheet(name,key){
  const index=combatSheets[name]
  if(!index)return
  const resolved=typeof index[key]==='string'?index[key]:key
  const info=index[resolved]
  if(!Array.isArray(info))return
  const [w,h,ticks,story]=info
  const url=name==='Tinkaton'&&story&&window.hammerFile?hammerFile(resolved):story?'story/'+name+resolved+'.png':'assets/'+(window.AegislashLook?.directory(name)??name)+'/sprite/'+resolved+'-Anim.png'
  return {w,h,ticks,url,key,resolved}
 }
 function request(name,key){
  const c=sheet(name,key)
  if(!c)return null
  if(!cache.has(c.url)){
   const im=c.url.startsWith('story/')&&!c.url.startsWith('story/forge/')&&frames[name+c.resolved]||new Image()
   if(!im.src)im.src=c.url
   const ready=im.decode().then(()=>im.naturalWidth===c.w*c.ticks.length&&[1,8].includes(im.naturalHeight/c.h)).catch(()=>false)
   const entry={im,ready}
   cache.set(c.url,entry)
   ready.then(ok=>{if(!ok&&cache.get(c.url)===entry)cache.delete(c.url)})
  }
  return {...c,...cache.get(c.url)}
 }
 function moves(n,action){
  const has=k=>!!sheet(n,k)
  const basic=['Attack','Strike','SpAttack','Shoot'].find(has)
  if(action==='KO')return ['Hurt','Faint'].filter(has)
  if(action==='Move')return has('Charge')&&has('Strike')?['Charge','Strike']:[basic].filter(Boolean)
  if(action==='Attack')return [basic].filter(Boolean)
  return has(action)?[action]:[]
 }
 function frame(ticks,t){
  let tick=Math.max(0,Math.min(.99999,t))*ticks.reduce((a,b)=>a+b,0),i=0
  while(i<ticks.length-1&&tick>=ticks[i])tick-=ticks[i++]
  return i
 }
 const durations={Charge:225,Strike:300,Hurt:175,Faint:520,Pose:670,RearUp:315,Shoot:325,LeapForth:265,Attack:310}
 const duration=k=>durations[k]||300
 // Missing Faint sheets still get a defeat pose, not a sudden disappearance.
 function faintPose(ms,authored=false){
  const cap=n=>Math.max(0,Math.min(1,n))
  const fall=cap((ms-145)/460),fade=cap((ms-570)/1430)
  return {turn:authored?0:fall*fall*.95,sink:authored?0:fall*fall*6,opacity:1-fade,done:ms>=2000}
 }
 return {request,moves,sheet,frame,duration,faintPose}
})()
