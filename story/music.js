// Root window only. Map identity is independent of renderer and save data.
const Music=(()=>{
 const native=['mine','mouth','clover','home','rescue']
 let ctx,music,fx,master,quiet=false,live,wanted='',generation=0,scene='',bench=false
 const cache=new Map(),voices=new Set(),seen=new Map(),loops=new Set()
 const skill=['Hammer','Rock Smash','Brutal Swing']
 function locationKey(){
  if(!s||mode==='title')return ''
  if(mode==='forge'||bench)return 'forge'
  const id=s.act?.area,flags=s.act?.flags||{}
  if(scene&&id)return scene
  if(id==='market'&&flags.pool)return 'thaw'
  if(id==='mill'&&flags.gate)return 'flow'
  if(id==='sluice'&&flags.gate)return 'river'
  return id||s.room||native[s.map]||'title'
 }
 function level(k){return Math.max(0,Math.min(1,(settings[k]??(k==='music'?60:80))/100))}
 function mix(){
  if(!ctx)return
  if(!settings.sound||!level('effects')||quiet)for(const v of voices)v.stop()
  const t=ctx.currentTime
  music.gain.setTargetAtTime(level('music')*(quiet?0:.48),t,.025)
  fx.gain.setTargetAtTime((quiet?0:level('effects')),t,.015)
  master.gain.setTargetAtTime(settings.sound?1:0,t,.012)
 }
 let scoreInfo
 async function change(){
  if(!ctx)return
  const key=locationKey()
  if((room[key]||'')!==bedKey)ambience(key)
  if(key===wanted)return
  const ticket=++generation
  wanted=key
  if(!key){
   for(const v of voices)v.stop()
   // Invalidate pending score loads and cut any gameplay track on return.
   for(const source of loops)source.stop()
   live=null
   return
  }
  try{
   // Chromium can retain an extra Vorbis packet after the authored final beat.
   scoreInfo??=fetch('score/tracks.json').then(r=>r.json()).catch(()=>({}))
   let buf=cache.get(key)
   if(!buf){
    const r=await fetch('score/'+key+'.ogg')
    if(!r.ok)throw Error(r.status)
    buf=await ctx.decodeAudioData(await r.arrayBuffer())
    if(ticket!==generation)return
    cache.set(key,buf)
    if(cache.size>3)cache.delete(cache.keys().next().value)
   }
   const seconds=(await scoreInfo)[key]?.frames/32000
   if(ticket!==generation||live?.key===key)return
   const t=ctx.currentTime
   if(live){
    const g=live.g.gain
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
    else {const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t)}
    g.linearRampToValueAtTime(0,t+.55)
    live.src.stop(t+.56)
   }
   const src=ctx.createBufferSource(),g=ctx.createGain()
   src.buffer=buf;src.loop=true;src.loopEnd=Math.min(buf.duration,seconds||buf.duration);src.connect(g).connect(music)
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.58)
   loops.add(src)
   src.onended=()=>{loops.delete(src);src.disconnect();g.disconnect()}
   src.start(t)
   live={src,g,key}
  }catch(e){if(ticket===generation){console.warn('Score unavailable',key,e);setTimeout(()=>{if(ticket===generation)wanted=''},6000)}}
 }
 let blurred=false
 function focus(){
  if(!ctx||ctx.state==='closed')return
  if(document.hidden||blurred){for(const v of voices)v.stop();ctx.suspend().catch(()=>{})}
  else ctx.resume().catch(()=>{})
 }
 function unlock(){
  if(!ctx){
   if(!window.AudioContext)return
   try{ctx=audio=new AudioContext()}catch{return}
   master=ctx.createGain();music=ctx.createGain();fx=ctx.createGain()
   const limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-12;limiter.ratio.value=5
   music.connect(master);fx.connect(master);master.connect(limiter).connect(ctx.destination)
   master.gain.value=settings.sound?1:0
   fx.gain.value=level('effects');music.gain.value=level('music')*.48
   atlas.then(bytes=>{if(!bytes)throw Error('Missing atlas');return ctx.decodeAudioData(bytes)})
     .then(buf=>{bank=buf}).catch(e=>console.warn('Effects unavailable',e))
   mix();change()
  }
  if(ctx.state!=='running')focus()
 }
 document.addEventListener('visibilitychange',focus)
 for(const event of ['blur','focus','pagehide','pageshow'])window.addEventListener(event,()=>{
  blurred=event==='blur'||event==='pagehide';focus()
 })
 // Check loop identity only. Gameplay and cinematic events dispatch one-shots.
 setInterval(change,150)
// A single decoded one-shot atlas. The five long beds load only on demand.
 const atlas=fetch('story/sound/effects.wav').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
 let bank,bed,bedKey='',variation=0,stride=0,lastUI=-1
 const beds=new Map()
 const room={
  mine:'cave',mouth:'cave',rescue:'cave',clover:'forest',home:'town',orchard:'forest',
  market:'town',thaw:'town',pine:'forest',hill:'forest',dig:'cave',pool:'river',
  king:'cave',bramble:'forest',walls:'forest',ruin:'cave',keep:'cave',court:'cave',
  willow:'river',mill:'town',flow:'river',marsh:'river',sluice:'river',gate:'rain',river:'river',ferry:'river'
 }
 async function ambience(key){
  const name=room[key]||''
  if(name===bedKey)return
  bedKey=name
  const t=ctx.currentTime
  if(bed){
   const g=bed.g.gain
   g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.52)
   bed.src.stop(t+(key ? .54 : 0));bed=null
  }
  if(!name)return
  try{
   if(!beds.has(name))beds.set(name,fetch('story/sound/'+name+'.wav').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)))
   const buf=await beds.get(name)
   if(bedKey!==name||bed)return
   const src=ctx.createBufferSource(),g=ctx.createGain()
   src.buffer=buf;src.loop=true;src.connect(g).connect(fx)
   g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(.18,ctx.currentTime+.9)
   loops.add(src)
   src.onended=()=>{loops.delete(src);src.disconnect();g.disconnect()}
   src.start();bed={src,g}
  }catch(e){beds.delete(name);console.warn('Ambient layer unavailable',name,e)}
 }
 const slices={
  "ring":[0.0, 0.945],
  "slam":[0.975, 0.865],
  "zip":[1.87, 0.5],
  "sweep":[2.4, 1.02],
  "charge":[3.45, 1.135],
  "whip":[4.615, 0.42],
  "gust":[5.065, 1.13],
  "draw":[6.225, 0.455],
  "parry":[6.71, 0.36],
  "chain":[7.1, 1.57],
  "chop":[8.7, 0.82],
  "fist":[9.55, 0.4],
  "thud":[9.98, 0.48],
  "rock":[10.49, 0.39],
  "quake":[10.91, 1.945],
  "frost":[12.885, 1.35],
  "crack":[14.265, 0.44],
  "glass":[14.735, 1.43],
  "beam":[16.195, 2.075],
  "ghost":[18.3, 1.365],
  "drip":[19.695, 0.3],
  "sludge":[20.025, 0.9],
  "wave":[20.955, 1.315],
  "rise":[22.3, 1.705],
  "click":[24.035, 0.325],
  "bell":[24.39, 0.985],
  "pouch":[25.405, 0.79],
  "coins":[26.225, 0.975],
  "pop":[27.23, 0.265],
  "magic":[27.525, 1.735],
  "soft":[29.29, 0.4],
  "soft2":[29.72, 0.945],
  "leaf":[30.695, 0.635],
  "leaf2":[31.36, 1.025],
  "wet":[32.415, 0.485],
  "wet2":[32.93, 0.34],
  "snow":[33.3, 0.665],
  "snow2":[33.995, 1.14],
  "latch":[35.165, 0.685],
  "door":[35.88, 1.185],
  "horn":[37.095, 1.33],
  "spark":[38.455, 2.01],
  "ting":[40.495, 0.77],
  "roar":[41.295, 1.84],
  "stone":[43.165, 0.47],
  "stone2":[43.665, 0.48],
  "wood":[44.175, 0.475],
  "wood2":[44.68, 0.455],
  "fire":[45.165, 0.81]
 }
 // Entries are one or more [atlas slice, speed, gain, start offset in seconds].
// Short string forms use the defaults. Timed layers are parts of a single cue.
const cues={
 drag:[['chain',.65,.61]],knocks:[['ting',.74,.55],['ting',.74,.5,.21],['ting',.74,.45,.42]],
 'title-anvil':['ting'],select:[['click',1.35,.32]],ui:[['pop',1.18,.43]],back:[['click',.71,.55]],
 page:[['soft',1.6,.38]],signal:[['bell',1.55,.27]],aim:[['click',1.6,.6]],pack:[['pouch',1,.68]],
 equip:[['latch',1.45,.6]],lift:[['pouch',1.4,.6]],fit:[['parry',1.25,.48],['click',.9,.7]],
 trade:['coins'],pickup:[['coins',1.35,.8]],fragment:[['frost',1.5,.55]],use:[['pop',1,.6],['magic',1.6,.27]],
 level:['magic',['bell',1.2,.5,.1]],recruit:[['draw',.79,.46],'magic'],reward:[['coins',1,.6],['bell',1,.53,.16]],
 win:[['magic',1.14,.85]],remold:['slam',['glass',1,.62,.13]],reforge:['ting',['spark',1,.48],['magic',.94,.68,.18]],
 door:['latch',['door',1,.74,.18]],exit:[['gust',1.4,.42]],swap:[['zip',1.2,.47]],map:[['pouch',.82,.5]],
 combo:[['ring',1,.52],['fist',1,.47]],streak:[['spark',1.35,.6]],roar:['roar'],
 Hammer:[['gust',1.32,.84]],Strike:['zip'],Slam:['thud'], 'Rock Smash':['rock',['fist',.84,.62]],
 'Brutal Swing':[['sweep',.81,1],['zip',.8,.6,.18]],'Rock Throw':[['zip',.95,.9],['rock',1.25,.6,.18]],
 'Metal Claw':[['draw',1.23,.83],['whip',1.32,.53,.055]],Bulldoze:[['quake',1.6,.7],'gust'],
 'Hammer Arm':[['slam',1.18,.9]],'Flash Cannon':[['beam',1.25,.9],['ring',1.1,.48]],
 'Ice Hammer':['crack',['frost',.82,.75]],'Play Rough':['whip',['magic',1.4,.63]],
 'Wood Hammer':['wood',['rock',.88,.7,.07]],'Stone Edge':['rock',['crack',.68,.75,.075]],
 'Dragon Hammer':[['roar',1.35,.67],'slam'],'Heavy Slam':[['chop',.78,.77],['thud',.78,.85]],
 Earthquake:['quake',['rock',.89,.8]],Crabhammer:['wave',['slam',1.1,.8]],
 'Double Iron Bash':[['ring',1.1,.88],['ring',.87,.92,.146]],'Gigaton Hammer':[['slam',.7,1],['quake',.85,.67],['parry',.7,.6]],
 'Sword draw':['draw'],'Steel Slash':[['draw',1.18,.95]],'King’s Shield':[['parry',.78,.82],['bell',.55,.52]],
 Counter:['chop',['parry',1.27,.75]],'Shadow Sneak':[['ghost',1.34,.75],'zip'],
 'Shadow Claw':[['whip',.82,.85],['ghost',1.45,.58]],'Wide Guard':[['sweep',1,.55],['bell',.68,.76]],
 'Iron Defense':[['chain',1.6,.57],['parry',.62,.73]],'Sacred Sword':['chop',['magic',1.5,.62]],
 'Ice Shard':[['zip',1.42,.72],['glass',1.43,.55]],'Icy Wind':['gust',['frost',1.05,.61]],
 'Ice Beam':['beam'],Hex:['ghost',['bell',.48,.35]],'Frost Breath':[['sweep',.68,.81],['glass',1.1,.77]],
 'Ice Screen':[['glass',.85,.93],['bell',.95,.47]],Blizzard:[['gust',.64,.8],['glass',.78,.78,.12]],
 Disable:[['ghost',1.45,.7]],Freeze:[['crack',1.15,.69],['frost',1.32,.55]],
 'Rock Slide':['quake',['rock',1.15,.7,.14]],'Psycho Cut':[['beam',1.6,.63],['draw',.85,.86]],
 Slash:[['draw',.85,.8],['zip',.82,.58]],Guillotine:[['chop',.75,1],['crack',.82,.75,.14]],
 'Crosscut Command':[['chain',1.7,.61],['parry',.84,.76]],dash:[['zip',.84,.8],['draw',1.3,.5]],
 'Water Gun':[['zip',1.3,.72],['wave',1.75,.74]],'Muddy Water':[['wave',.71,1],['sludge',.8,.61,.09]],
 'Mud Bomb':[['sludge',.8,1],['thud',.9,.7]],'Reckless Charge':[['gust',.88,.85],['quake',1.7,.7]],
 'Anchor Shot':[['chain',1.5,.9],['chop',.92,.78]],'Iron Head':[['parry',.75,.77],'thud'],
 Undertow:[['wave',.9,.84],['sweep',.67,.86]],Rupture:[['wave',1.3,.79],['rock',.86,.75]],'Power Whip':['whip','leaf'],
 Gravelerock:['zip',['rock',1.35,.68,.12]],'Iron Thorn':[['draw',1.4,.86]],'Sticky Gooey Ball':['sludge'],
 'Blast Seed':['slam','fire'],'Sleep Seed':[['ghost',.85,.57]],'Ember Flask':['fire'],'Frost Bomb':['glass','crack'],
 'Spark Orb':['spark',['beam',1.55,.58]],'Gust Capsule':['gust'],'Stun Spike':['whip','parry'],
 'Smoke Bomb':[['gust',1.35,.83]],'Iron Draught':['drip','parry'],'Stone Skin Powder':['rock','pouch'],
 'Mist Flask':['drip','gust'],'Substitute Doll':['pop','pouch'],'Anchor Charm':['chain'],'Spiked Guard':['parry','whip'],
 'Dodge Feather':['soft','zip'],'Guardian Bell':['bell'],'Dialga Dust':['magic','ghost'],"Ho-Oh's Down":['fire','magic'],
 'Warp Stone':['beam','zip'],'Revealing Lens':['frost'],'Decoy Doll':['pop','wood'],'Rock Block':['rock','thud'],
 'Swap Wand':['zip','magic'],'Escape Rope':['door','gust'],
 hit:[['fist',1,.83]],critical:[['crack',1.1,.6],['ring',1.2,.63]],blocked:['parry'],brace:[['latch',1.35,.71],['parry',.7,.42]],
 miss:[['zip',1.4,.44]],evade:['zip','soft'],ko:[['ghost',.8,.66,.13]],break:['rock'],shatter:['glass'],chest:['wood','rock'],
 push:[['soft',.75,.59]],wall:['thud','crack'],land:[['thud',1.15,.72]],leap:[['gust',1.3,.62]],
 pull:[['chain',1.36,.73]],wet:[['drip',.85,.61]],warn:[['bell',.58,.4]],windup:[['charge',1.72,.45]],
 splash:['wave'],pebble:['drip'],rising:['rise',['chain',.87,.7]],sink:[['wave',.82,.96],['rise',1.4,.53]],
 wake:[['wave',.78,.68]],departure:[['horn',.64,.52]],board:[['wood',1,.38]],impact:['slam'],attack:['sweep','chain'],
 fire:['fire','thud'],slime:['sludge','pop'],'moss-swing':['rock','leaf'],bell:['bell','frost'],maw:['chop','latch']
}
 function cue(kind,name=kind,pass=1,x=0){
  if(!ctx||quiet||!bank||!settings.sound||!level('effects')||document.hidden||blurred||ctx.state==='closed')return
  if(kind==='title-anvil'&&(mode!=='title'||ctx.state!=='running'))return
  if(mode==='title'&&kind!=='title-anvil')return
  const t=ctx.currentTime
  const step=kind==='step',warn=kind==='warn'
  const key=step||warn?kind:kind==='cast'?name:kind
  const gap=step ? .18 : warn ? .15 : kind==='select' ? .11 : kind==='combo' ? .045 : kind==='page' ? .105 : .055
  if(t-(seen.get(key)??-1)<gap||voices.size>=22)return
  const id=kind==='cast'?name:kind
  let layers=cues[id]
  if(step){
   const k=locationKey()
   const base=name!=='step'?name:
     ['pine','hill','market'].includes(k)?'snow':
     ['pool','marsh','gate','dig','river'].includes(k)?'wet':
     ['mill','flow','inn','clinic','ferry'].includes(k)?'wood':
     ['bramble','clover','orchard','willow','thaw'].includes(k)?'leaf':'stone'
   layers=[base+(stride++%2?'2':'')]
  }
  if(!Array.isArray(layers))return
  if((kind==='ui'||kind==='back')&&t-lastUI<.045)return
  seen.set(key,t)
  if(!['step','warn','title-anvil'].includes(kind))lastUI=t
  const pan=Math.max(-.67,Math.min(.67,(Number(x)||0)*.135))
  const rate=kind==='title-anvil'?1:[1,.967,1.021,.99,1.046][variation++%5]*
    (kind==='combo'?1+Math.min(35,pass-1)*.012:1+Math.min(4,pass-1)*.071)
  const gain=step ? .16 : kind==='title-anvil' ? .34 : kind==='cast' ? .35 : kind==='combo' ? .25 : .32
  for(const layer of layers){
   if(voices.size>=22)break
   const [slice,speed=1,level=1,delay=0]=typeof layer==='string'?[layer]:layer
   if(!slices[slice])continue
   const [offset,duration]=slices[slice]
   const v=ctx.createBufferSource(),g=ctx.createGain()
   v.buffer=bank;v.playbackRate.value=rate*speed;g.gain.value=gain*level
   const stereo=pan&&ctx.createStereoPanner?.()
   v.connect(g)
   if(stereo){stereo.pan.value=pan;g.connect(stereo).connect(fx)}else g.connect(fx)
   voices.add(v)
   v.onended=()=>{voices.delete(v);v.disconnect();g.disconnect();if(stereo)stereo.disconnect()}
   v.start(t+delay,offset,duration)
  }
 }
 function impact(damage,dead,crit=false,x=0){
  cue(damage?'hit':'blocked',undefined,1,x)
  if(damage&&crit)cue('critical',undefined,1,x)
  if(damage&&dead)cue('ko',undefined,1,x)
 }
 // Give the actual action priority over a generic menu confirmation.
 // Exclude combat controls and programmatic focus during menu construction.
 let keyboard=false
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  unlock()
  keyboard=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab','w','s'].includes(e.key)
  if(e.key==='Escape'&&mode!=='title')cue('back')
  if(['i','e'].includes(e.key.toLowerCase())&&['inventory','forge'].includes(mode))cue('back')
 },true)
 window.addEventListener('pointerdown',()=>{keyboard=false},true)
 for(const event of ['focusin','pointerover'])document.addEventListener(event,e=>{
  const b=e.target.closest?.('button:enabled')
  if(!b||b.closest('.command-dock')||mode==='title'||(e.relatedTarget instanceof Node&&b.contains(e.relatedTarget)))return
  if(event==='focusin'?!keyboard:e.pointerType!=='mouse')return
  if(ctx&&ctx.currentTime-lastUI>.12)cue('select')
 },true)
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button:enabled')
  if(!b||b.closest('.command-dock')||mode==='title'||!ctx)return
  const back=/back|cancel|close|return|‹/i.test(b.textContent)
  const before=lastUI
  setTimeout(()=>{if(mode!=='title'&&before===lastUI&&ctx.currentTime-lastUI>.075)cue(back?'back':'ui')})
 },true)
 return {set quiet(v){quiet=v;mix()},unlock,change,mix,cue,impact,skill,get fx(){return fx},get now(){return live?.key},
 set scene(k){scene=k;change()},set bench(v){bench=v;change()},
 sliders:()=>['music','effects'].map(k=>'<label style="display:block">'+(k==='music'?'Music':'SFX')+' <input type="range" min="0" max="100" value="'+Math.round(level(k)*100)+'" oninput="Music.volume(\''+k+'\',this.value)"></label>').join(''),
 volume(k,v){settings[k]=+v;mix();try{localStorage.setItem('tinkPrefs',JSON.stringify(settings))}catch{}}
 }
})()
