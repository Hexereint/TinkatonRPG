// Root window only. Map identity is independent of renderer and save data.
const Music=(()=>{
 const native=['mine','mouth','clover','home','rescue']
 let ctx,music,fx,master,live,wanted='',generation=0,scene='',bench=false
 const cache=new Map(),voices=new Set(),seen=new Map()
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
  const t=ctx.currentTime
  music.gain.setTargetAtTime(level('music')*.74,t,.025)
  fx.gain.setTargetAtTime(level('effects'),t,.015)
  master.gain.setTargetAtTime(settings.sound?1:0,t,.012)
 }
 let scoreInfo
 async function change(){
  if(!ctx)return
  const key=locationKey()
  if(key===wanted)return
  const ticket=++generation
  wanted=key
  if(!key){
   // Invalidate pending score loads and cut any gameplay track on return.
   if(live){live.src.stop();live=null}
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
   src.onended=()=>{src.disconnect();g.disconnect()}
   src.start(t)
   live={src,g,key}
  }catch(e){if(ticket===generation){console.warn('Score unavailable',key,e);setTimeout(()=>{if(ticket===generation)wanted=''},6000)}}
 }
 let blurred=false
 function focus(){
  if(!ctx||ctx.state==='closed')return
  if(document.hidden||blurred)ctx.suspend().catch(()=>{})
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
   mix();change()
  }
  if(ctx.state!=='running')focus()
 }
 document.addEventListener('visibilitychange',focus)
 for(const event of ['blur','focus','pagehide','pageshow'])window.addEventListener(event,()=>{
  blurred=event==='blur'||event==='pagehide';focus()
 })
 // Only check the music identity here. All effects are dispatched from gameplay.
 setInterval(change,150)
 // Hz sweep, duration, noise mix, additional partial. SFX never touch combat RNG.
 const patches={
 'Sword draw':[665,1480,.19,.045,2.95],
 'Steel Slash':[810,154,.18,.27,2.6],'King’s Shield':[285,880,.37,.12,1.5],Counter:[940,360,.19,.24,3],
 'Shadow Sneak':[175,62,.26,.22,1.36],'Shadow Claw':[451,94,.24,.51,2.21],
 'Wide Guard':[228,483,.36,.18,2],'Iron Defense':[146,584,.32,.22,3.1],'Sacred Sword':[820,132,.42,.33,1.51],
 'Ice Shard':[1230,590,.14,.16,2.2],'Icy Wind':[624,260,.39,.81,1.22],'Ice Beam':[590,1320,.36,.29,2.02],
 Hex:[379,164,.32,.13,1.09],'Frost Breath':[498,156,.37,.68,1.74],'Ice Screen':[495,990,.35,.22,2.5],
 Blizzard:[261,567,.5,.82,1.32],Disable:[315,104,.21,.19,1.5],Freeze:[990,1250,.17,.22,2],
 'Hammer':[295,61,.19,.38,2.68],'Rock Smash':[220,38,.32,.72,1.52],'Brutal Swing':[94,420,.31,.55,2],
 'Rock Throw':[440,86,.25,.5,1.18],'Metal Claw':[1120,380,.23,.22,2.3],'Bulldoze':[108,39,.39,.95,1.4],
 'Flash Cannon':[370,1510,.41,.19,2.1],'Ice Hammer':[1250,375,.37,.49,2.5],'Play Rough':[590,325,.29,.31,1.66],
 'Wood Hammer':[245,53,.36,.6,1.26],'Stone Edge':[330,62,.46,.72,2.8],'Dragon Hammer':[199,49,.43,.63,2.7],
 'Heavy Slam':[108,32,.48,.68,1.29],'Earthquake':[91,28,.47,.9,1.31],'Crabhammer':[242,72,.3,.62,2.43],
 'Double Iron Bash':[567,104,.29,.47,3.03],'Gigaton Hammer':[260,30,.64,.71,2.45],
 'Strike':[360,81,.145,.48,3],'Slam':[169,48,.27,.44,2],'Shadow Sneak':[644,83,.36,.21,1.07],
 'Rock Slide':[139,41,.46,.79,2.4],'Psycho Cut':[420,1340,.24,.23,1.52],'Slash':[1240,233,.17,.61,2.23],
 'Guillotine':[840,38,.31,.52,3.17],'Crosscut Command':[310,930,.33,.18,1.5],'dash':[950,108,.17,.75,2],
 'Water Gun':[410,155,.22,.48,1.37],'Muddy Water':[77,255,.37,.83,1.27],'Mud Bomb':[148,52,.26,.61,1.36],'Hammer Arm':[205,32,.38,.42,2.09],
 'Reckless Charge':[76,174,.55,.53,1.49],'Anchor Shot':[431,66,.38,.36,3.67],'Iron Head':[526,114,.23,.3,2.73],
 Rupture:[104,584,.39,.72,2.15],'Power Whip':[144,818,.21,.62,1.01],'Gravelerock':[215,78,.25,.57,1.6],'Iron Thorn':[1300,433,.16,.23,2.2],
 'Sticky Gooey Ball':[250,119,.27,.14,1.04],'Blast Seed':[165,33,.45,.84,2],'Sleep Seed':[597,299,.47,.05,1.5],
 'Ember Flask':[172,330,.35,.78,2],'Frost Bomb':[1402,665,.34,.19,1.56],'Spark Orb':[242,1088,.27,.3,3],
 'Gust Capsule':[230,76,.43,.89,1.8],'Stun Spike':[1030,274,.2,.4,2.9],'Swap Wand':[388,776,.34,.09,1.5],
 'Spiked Guard':[310,584,.23,.19,2.4],'Decoy Doll':[336,122,.18,.27,2],'Rock Block':[129,42,.21,.58,1.65],
 hit:[188,45,.15,.56,2.8],critical:[1080,288,.27,.28,2.55],blocked:[559,438,.19,.22,2.8],
 brace:[240,480,.24,.18,1.5],miss:[510,200,.135,.88,1.05],ko:[330,65,.51,.11,1.5],
 break:[143,51,.31,.74,3.5],pickup:[720,1440,.25,.04,1.5],use:[443,665,.24,.08,2],
 win:[392,784,.48,.025,1.5],ui:[850,1050,.055,.03,2],back:[740,493,.09,.02,1.5],aim:[490,735,.1,.03,2]
 }
 const sounds=new Map()
 function cue(kind,name=kind,pass=1){
  if(!ctx||!settings.sound||document.hidden||blurred||ctx.state==='closed')return
  if(kind==='title-anvil'&&(mode!=='title'||ctx.state!=='running'))return
  const key=kind+'|'+name+'|'+pass,t=ctx.currentTime
  const doubled=t-(seen.get(key)??-1)<.036
  if((doubled&&kind!=='hit')||voices.size>=22)return
  seen.set(key,t)
  const warn=kind==='warn'
  let b=sounds.get(key)
  if(!b&&kind==='title-anvil'){
   // A brief contact click with independently decaying, inharmonic steel modes.
   const rate=ctx.sampleRate
   const modes=[[1026,.40,13],[1763,.35,7.6],[2684,.18,15],[3965,.10,22],[5873,.08,40]]
   b=ctx.createBuffer(1,Math.ceil(.76*rate),rate)
   const data=b.getChannelData(0)
   let noise=319
   for(let i=0;i<data.length;i++){
    const t=i/rate
    noise=(Math.imul(noise,1664525)+1013904223)>>>0
    let contact=(noise/2147483648-1)*.085*Math.exp(-t*300)
    for(const [hz,amp,damp] of modes)contact+=Math.sin(2*Math.PI*hz*t)*amp*Math.exp(-damp*t)
    data[i]=contact*Math.min(1,t*900)*Math.min(1,(.76-t)*35)
   }
   sounds.set(key,b)
  }
  if(!b){
   let [a,z,len,harm,ratio]=patches[name]||patches.use
   const pitch=Math.pow(2,(pass-1)/7)
   a*=pitch;z*=pitch
   if(warn){a=320+a*.22;z=a*1.34;len=.16;harm=.04}
   b=ctx.createBuffer(1,Math.ceil(len*ctx.sampleRate),ctx.sampleRate)
   const data=b.getChannelData(0)
   let rnd=773,lp=0,phase=0
   for(let i=0;i<data.length;i++){
    const u=i/data.length,sec=i/ctx.sampleRate
    phase+=2*Math.PI*(z+(a-z)*(1-u)**2)/ctx.sampleRate
    rnd=(Math.imul(rnd,1664525)+1013904223)>>>0
    lp+=(rnd/2147483648-1-lp)*(.11+.43*(1-u))
    const tonal=Math.sin(phase)+.44*Math.sin(phase*ratio)
    const ripple=['Muddy Water','Rock Slide','Rupture','Spark Orb','break'].includes(name)?.65+.35*Math.cos(25*u):1
    data[i]=((1-harm)*tonal+2*harm*lp)*ripple*Math.min(1,sec*400)*(1-u)**1.6
   }
   sounds.set(key,b)
  }
  const v=ctx.createBufferSource(),g=ctx.createGain()
  v.buffer=b;g.gain.value=warn?.105:kind==='ui'?.073:kind==='hit'?.31:.22
  if(doubled){g.gain.value*=.52;v.playbackRate.value=1.12}
  v.connect(g).connect(fx);voices.add(v)
  v.onended=()=>{voices.delete(v);v.disconnect();g.disconnect()}
  v.start(t+(kind==='ko' ? .08 : warn ? .048 : doubled ? .014 : 0))
 }
 function impact(damage,dead,crit=false){
  cue(damage?'hit':'blocked')
  if(damage&&crit)cue('critical')
  if(damage&&dead)cue('ko')
 }
 document.addEventListener('click',e=>{if(s&&mode!=='title'&&e.target.closest('button'))cue('ui')},true)
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  unlock()
  if(!s||mode==='title')return
  if(e.key==='Escape')cue('back')
  else if(['i','e','f','Tab','Enter'].includes(e.key))cue('ui')
 },true)
 return {unlock,change,mix,cue,impact,skill,get fx(){return fx},get now(){return live?.key},
 set scene(k){scene=k;change()},set bench(v){bench=v;change()},
 sliders:()=>['music','effects'].map(k=>'<label style="display:block">'+(k==='music'?'Music':'SFX')+' <input type="range" min="0" max="100" value="'+Math.round(level(k)*100)+'" oninput="Music.volume(\''+k+'\',this.value)"></label>').join(''),
 volume(k,v){settings[k]=+v;mix();try{localStorage.setItem('tinkPrefs',JSON.stringify(settings))}catch{}}
 }
})()
