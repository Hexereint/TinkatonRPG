const SHP = {
  single: '00',
  domino: '00,01',
  straight: '00,01,02',
  H: '00,10',
  short: '00,10,20',
  V: '00,01,11',
  I: '00,10,20,30',
  O: '00,10,01,11',
  T: '00,10,20,11',
  L: '00,01,02,12',
  S: '10,20,01,11',
  longL: '00,01,02,03,13',
  hook: '00,10,20,21,22',
  fork: '00,20,01,11,21',
  plus: '10,01,11,21,12',
  wideT: '00,10,20,11,12',
  offset: '00,10,20,30,01',
  Z: '00,10,11,12,22',
}
const $ = (q) => document.querySelector(q),
  canvas = $('canvas'),
  overlay = $('#overlay'),
  hud = $('#hud')
const names = [
  'Collapsed Mine',
  'Mine Mouth',
  'Clover Road',
  'Cloverbridge Village',
  'Collapsed Mine',
]
const people = [
  [
    'Audino',
    7,
    30,
    'There. Both ears twitch when I whisper. That’s a good sign.',
    'If you wake up with a headache, come right back. Even if the shutters are closed. I’ll hear you.',
  ],
  [
    'Kecleon',
    31,
    21,
    'Welcome, welcome! A berry for the road? A ribbon for your…',
    'Oh! You’re carrying a hammer. For a moment I thought you’d brought me a new counter.',
  ],
  [
    'Torkoal',
    10,
    21,
    'Pffhoo… Hold it up to the fire again, would you?',
    'The metal’s getting hot. That little black sliver’s still cold enough to frost my tongs.',
  ],
  [
    'Eldegoss',
    10,
    13,
    'See those little tufts drifting by the fountain? Those are mine.',
    'If one lands in your soup, bring it back to the inn. The soup, dear. You can keep the tuft.',
  ],
  [
    'Greedent',
    28,
    13,
    'One, two, three… I had twelve apples on this branch yesterday!',
    'I’d remember eating twelve. I always take a nap after eight.',
  ],
  [
    'Pelipper',
    23,
    28,
    'Got a letter here for “the guard at the west gate.” No name. No return address.',
    'I’ve flown over those ruins three times. Yesterday somebody had swept the steps.',
  ],
  [
    'Bibarel',
    17,
    33,
    'Easy there! I just set that stone.',
    '…Huh. Didn’t budge, even under that hammer. Mind walking over it once more?',
  ],
  [
    'Leavanny',
    31,
    30,
    'Oh, your grip’s worn right through! Here, let me wind a little silk around it.',
    'There. Give it a squeeze. You shouldn’t have to hold on quite so hard now.',
  ],
  [
    'Furret',
    15,
    22,
    'I can fit through every gap in the bridge. Want to know what’s underneath?',
    'Nine pebbles, a spoon, and a very cross Wooper.',
  ],
  [
    'Poliwhirl',
    4,
    31,
    'Watch the ripples. One big ring, then two little ones.',
    'That’s how Wooper says good morning. I’ve been trying to say it back all afternoon.',
  ],
  [
    'Miltank',
    28,
    21,
    'I set aside a bottle for the little ones from the mine.',
    'Do Carbink drink milk? I asked one and it just politely held the bottle.',
  ],
  [
    'Swablu',
    22,
    23,
    'Fwee… ♪',
    'Swablu is carefully polishing a single dent in your hammer. It’s the only shiny spot left.',
  ],
  [
    'Wooper',
    34,
    31,
    'Plip! Plip! Did you see? Poliwhirl waved back!',
    'I’d go say hello, but then who’d make the ripples?',
  ],
  [
    'Skwovet',
    24,
    21,
    'Psst. If Greedent asks, I’ve been here all morning.',
    '…Do you know how to get an apple down from a chimney?',
  ],
  [
    'Rookidee',
    20,
    6,
    'I’m on lookout! If anything comes down the castle road, I give three sharp cries.',
    'Yesterday I did four. That last one was a sneeze.',
  ],
  [
    'Carbink',
    11,
    30,
    'I tapped twice on every crystal in the village. Just like she taught us.',
    'One of them tapped back. Only… it started before I did.',
  ],
]
const dirs = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
    [-1, 1],
    [-1, -1],
    [1, -1],
    [1, 1],
  ],
  pos = (x, y) => ({ x, y }),
  same = (a, b) => a.x === b.x && a.y === b.y
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const unit = (n, x, y, h = 1) => ({ n, x, y, h, max: h, d: 0, cd: 1 })
const startingHP = 30
const LEVEL_CAP = 50
const XP_PER_LEVEL = 100
const XP_CAP = (LEVEL_CAP - 1) * XP_PER_LEVEL
// The required mine fights award 350 XP; the three Clover Road enemies award 50.
const openingDefeatXP = name => ({Zubat:50,Geodude:50,Sableye:100,Onix:100,Rattata:15,Poochyena:20})[name] ?? 0

const mobs = {
  0: [['Zubat', 11, 5, 100]],
  4: [
    ['Geodude', 11, 9, 145],
    ['Zubat', 6, 5, 100],
    ['Sableye', 14, 4, 210],
  ],
  1: [['Onix', 11, 5, 420]],
  2: [
    ['Rattata', 19, 10, 31],
    ['Poochyena', 40, 10, 38],
    ['Rattata', 39, 11, 31],
  ],
  3: [],
}
const houses = {
  clinic: { x: 8, y: 30, name: 'Cloverbridge Clinic', host: 'Audino' },
  inn: { x: 9, y: 13, name: 'The Copper Cup', host: 'Eldegoss' },
}
function door() {
  if (s.map !== 3) return
  if (s.room) return p.y === 10 && (p.x === 8 || p.x === 9) ? s.room : null
  return Object.keys(houses).find((id) => same(p, houses[id]))
}
function crossDoor() {
  const id = door()
  if (!id) return
  stopWalking()
  aim = null
  const leaving = !!s.room
  if (leaving) delete s.room
  else s.room = id
  const { x, y } = leaving ? houses[id] : pos(9, 10)
  s.dir = leaving ? 0 : 2
  Object.assign(p, { x, y, d: s.dir })
  motion.delete(p)
  NativeParty.reset()
  lastMap = -1
  Trip.native()
  tone(leaving ? 280 : 370, 0.16)
  refresh()
}
let cloverSpeaker
function localResident(n,x,y){
 const u=unit(n,x,y)
 const pose={Audino:7,Kecleon:4,Torkoal:3,Eldegoss:6,Greedent:1,Pelipper:5,Bibarel:2,Leavanny:4,Furret:7,Poliwhirl:1,Miltank:4,Swablu:3,Wooper:5,Rookidee:6}
 u.d=n===cloverSpeaker?Math.max(0,dirs.findIndex(([a,b])=>a===Math.sign(p.x-x)&&b===Math.sign(p.y-y))):pose[n]??0
 return u
}
const residents = () =>
  s.room
    ? [unit(houses[s.room].host, 9, 6)]
    : s.map === 3
      ? people.map(([n, x, y]) => localResident(n, x, y))
      : s.map === 4
        ? [unit('Carbink', 10, 12)]
        : s.map === 2 && !s.sent
          ? [
              unit('Carbink', 2, 9),
              unit('Carbink', 3, 12),
              unit('Carbink', 5, 9),
            ]
          : []

// Native Cloverbridge keeps Tinkaton's save object separate from the displayed
// leader. Town helpers reuse the canonical party/order/health from Act I.
const NativeParty=(()=>{
 let state=null,space=null,dolls=new Map()
 const active=()=>!!(s?.map===3&&!s.act?.area&&s.act?.friends?.length)
 const order=()=>{
  if(!active())return []
  const names=['Tinkaton',...s.act.friends],valid=[...new Set([...(s.act.order||[]),...names])].filter(n=>names.includes(n))
  const alive=n=>s.act.health?.[n]?.[0]!==0
  return [...valid.filter(alive),...valid.filter(n=>!alive(n))]
 }
 const status=()=>order().map(name=>{
  const {max,capacity}=memberStats(name),[h,m]=s.act.health?.[name]||[max,capacity]
  return {name,blade:name==="Aegislash"&&!!s.act.blade,hp:name==='Tinkaton'&&h!==0?p.h:Math.min(h,max),mp:name==='Tinkaton'?s.mp:Math.min(m,capacity),max,capacity}
 })
 const id=u=>u.x+','+u.y,move=(at,a,b)=>({x:at.x+a,y:at.y+b})
 const neighbors=at=>dirs.map(([a,b])=>move(at,a,b))
 const usable=(u,blocked)=>floor(u.x,u.y)&&!blocked.has(id(u))
 const reset=()=>{state=null;space=null;dolls=new Map()}
 function place(){
  const room=s.room||'town'
  if(state===s&&space===room)return
  state=s;space=room;dolls=new Map()
  const blocked=new Set(residents().map(id));blocked.add(id(p))
  let tail=p
  for(const u of status().slice(1)){
   if(!u.hp)continue
   const [dx,dz]=dirs[s.dir]||dirs[0]
   const behind=move(tail,-dx,-dz)
   const at=[behind,...neighbors(tail),...neighbors(p)].find(v=>usable(v,blocked)&&clear(tail,v))
   if(!at)continue
   const doll=unit(u.name,at.x,at.y);doll.follower=true;doll.d=s.dir||0
   dolls.set(u.name,doll);blocked.add(id(doll));tail=doll
  }
 }
 function actors(){
  if(!active())return []
  place()
  return status().slice(1).filter(u=>u.hp).map(u=>dolls.get(u.name)).filter(Boolean)
 }
 function follow(previous){
  if(!active())return true
  const company=actors(),blocked=new Set([id(p),...residents().map(id)]),from=company.map(o=>pos(o.x,o.y)),targets=[]
  function reserve(i){
   if(i===company.length)return true
   const at=from[i],want=i?from[i-1]:previous
   const options=[at,...neighbors(at)].filter(v=>usable(v,blocked)&&clear(at,v)).sort((a,b)=>dist(a,want)-dist(b,want))
   for(const to of options){targets[i]=to;blocked.add(id(to));if(reserve(i+1))return true;blocked.delete(id(to))}
   return false
  }
  if(!reserve(0))return false
  for(let i=0;i<company.length;i++){
   const actor=company[i],at=from[i],to=targets[i]
   actor.origin=same(at,to)?null:at
   actor.swap=actor.origin&&same(at,p)&&same(to,previous)
   if(actor.swap)p.swap=true
   if(actor.origin){actor.d=dirs.findIndex(([x,y])=>x===to.x-at.x&&y===to.y-at.y);Object.assign(actor,to);animate(actor,'Walk')}
  }
  return true
 }
 function switchLead(){
  if(!active())return false
  const cycle=['Tinkaton',...s.act.friends].filter(n=>s.act.health?.[n]?.[0]!==0)
  const leader=order()[0]
  if(!leader||cycle.length<2)return false
  place()
  const name=cycle[(cycle.indexOf(leader)+1)%cycle.length],next=dolls.get(name)
  if(!next)return false
  stopWalking()
  // p represents the front tile. Only the actor occupying each slot changes.
  const slots=order(),index=slots.indexOf(name)
  const former=unit(leader,next.x,next.y)
  former.follower=true;former.d=next.d
  dolls.set(leader,former);dolls.delete(name)
  motion.delete(next);motion.delete(p)
  p.a='Idle'
  slots[0]=name;slots[index]=leader
  s.act.order=slots
  refresh();save()
  return true
 }
 function exchange(i,j){
  const names=order()
  if(!active()||!names[i]||!names[j]||i===j)return false
  place()
  const tiles=names.map(n=>dolls.get(n))
  ;[names[i],names[j]]=[names[j],names[i]]
  dolls.clear()
  for(let k=1;k<names.length;k++)if(tiles[k]){
   tiles[k].n=names[k];dolls.set(names[k],tiles[k])
  }
  s.act.order=names
  return true
 }
 return {exchange,active,status,actors,follow,switchLead,reset,look:()=>active()?order()[0]||p.n:p.n}
})()

// Outdoor dimensions are in world pixels. One horizontal tile is 64px.
const outdoors = {
  2: { width: 3840, height: 1170, start: pos(3, 10), exit: pos(59, 10) },
  3: { width: 2496, height: 2484, start: pos(19, 40), exit: pos(19, 2) },
}
const gate = () => outdoors[s.map]?.exit ?? pos(11, 2)
// Object bases in tile coordinates. Roofs and hanging signs are drawn above the lanes.
const villageSolids = [
  [2, 15, 2, 3],
  [2, 3, 4, 10],
  [15, 15, 4, 7],
  [3, 15, 10, 12], // inn, tables and barrels
  [23, 36, 2, 12], // orchard
  [2, 2, 14, 19],
  [3, 12, 18, 19], // smithy
  [3, 11, 20, 20],
  [26, 35, 18, 19],
  [27, 33, 20, 20],
  [35, 35, 20, 20],
  [36, 36, 14, 20], // market
  [17, 21, 17, 20],
  [16, 16, 18, 19],
  [22, 22, 18, 19], // fountain basin
  [2, 2, 22, 29],
  [3, 11, 27, 29], // clinic
  [26, 35, 27, 29],
  [36, 36, 22, 29], // tailor
]
function floor(x, y) {
  if (s.room) {
    if (y < 5 || y > 10) return false
    if (s.room === 'clinic') return x >= 4 && x <= (y < 7 ? 13 : 15)
    return y === 5 ? x >= 5 && x <= 12 : x >= 3 && x <= 14
  }
  if (s.map === 2)
    return x >= 1 && x <= 59 && y >= 9 && y <= 12 && (x < 58 || y === 10)
  if (s.map === 3) {
    if (y >= 33) return y <= 44 && Math.abs(x - 19) <= 2
    if (y <= 3) {
      if(!s.finish)return y>=2&&x===19
      const center=Math.min(10,4-y)
      return y>=-7&&Math.abs(Math.abs(x-19)-center)<=2
    }
    if (x < 2 || x > 36) return false
    return !villageSolids.some(
      ([l, r, top, bottom]) => x >= l && x <= r && y >= top && y <= bottom,
    )
  }
  if (x < 0 || x > 22 || y < 2 || y > 13) return false
  let w = Math.abs(x - 11)
  if (y === 2) return w <= 1
  if (s.map === 4 && y === 6 && (x === 7 || x === 8 || x === 15)) return false
  return w <= [0, 0, 1, 3, 5, 6, 6, 7, 8, 8, 7, 6, 5, 2][y]
}
const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
function clear(a, b) {
  const l = far(a, b)
  let x = a.x,
    y = a.y
  for (let i = 1; i <= l; i++) {
    const nx = Math.round(a.x + ((b.x - a.x) * i) / l),
      ny = Math.round(a.y + ((b.y - a.y) * i) / l)
    if (
      !walkableNative(nx, ny) ||
      (nx !== x && ny !== y && (!walkableNative(x, ny) || !walkableNative(nx, y)))
    )
      return false
    x = nx
    y = ny
  }
  return true
}
let s,
  p,
  mode,
  slot,
  aim = null,
  selected = -1,
  scene = [],
  after,
  fx = [],
  checkpoint,
  toastTimer,
  db,
  slots = [],
  audio
let settings = { sound: true, grid: 'Nearby' }
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('tinkPrefs')))
} catch {}
const floorModes=['Nearby','Always On','Off']
if(!floorModes.includes(settings.grid))settings.grid=settings.grid===true?'Always On':'Nearby'
function tone(f = 440, d = 0.12, v = 0.045) {
  if (!settings.sound || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  o.type = 'triangle'
  o.frequency.value = f
  o.connect(g)
  g.connect(Music.fx)
  g.gain.setValueAtTime(v, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.start()
  o.stop(t + d)
}
function unlock(){Music.unlock()}
function toast(t) {
  let el = $('#toast')
  el.textContent = t
  el.className = 'show'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.className = ''), 2300)
}
const events = document.createElement('aside')
events.id = 'events'
events.setAttribute('aria-label', 'Event history')
events.setAttribute('role', 'log')
hud.after(events)
function logEvent(message, kind = 'pickup') {
  const row = document.createElement('div')
  row.textContent = message
  row.className = kind
  const follow =
    !events.matches(':hover') ||
    events.scrollHeight - events.scrollTop - events.clientHeight < 3
  events.append(row)
  if (events.childElementCount > 200) events.firstElementChild.remove()
  if (follow) events.scrollTop = events.scrollHeight
}
events.onmouseleave = () => {
  events.scrollTop = events.scrollHeight
}
function screen(m, html = '', cl = '') {
  if (m !== 'play') stopWalking()
  canvas.style.zIndex=m==='act'?'41':''
  if(m==='act')canvas.getContext('2d').clearRect(0,0,1152,648)
  if(m==='play')cloverSpeaker=null
  mode = m
  Music.change()
  overlay.className = cl
  overlay.innerHTML = html
  hud.hidden = m !== 'play'
  events.classList.toggle('paused', hud.hidden)
  if (m !== 'play') $('#toast').className = ''
  if (m === 'play') refresh()
}
const btn = (label, action, cls = '') =>
  `<button class="${cls}" onclick="${action}">${label}</button>`
const panel = (name, html) => `<div class="panel"><h2>${name}</h2>${html}</div>`
function home() {
  window.Trip?.cancel()
  Adventure.leave()
  s = p = null
  fx = []
  aim = null
  const hasSave = slots.some((file) => Boolean(file?.s))
  screen(
    'title',
    '<canvas id="titleForge" width="320" height="180" aria-hidden="true"></canvas>' +
      '<header class="forge-title"><span>A TINKATON RPG</span><h1>Fragments<br>of Memory</h1></header>' +
      '<nav aria-label="Main menu">' +
      (hasSave ? btn('Continue', 'files(false)') : '') +
      btn('New Game', 'files(true)') +
      btn('Settings', 'prefs()') +
      btn('Credits', 'credits()') +
      '</nav>',
    'title',
  )
  const buttons = [...overlay.querySelectorAll('button')]
  buttons[0].className = 'active'
  for (const b of buttons) {
    b.onmouseenter = b.onfocus = () =>
      buttons.forEach((v) => v.classList.toggle('active', v === b))
  }
}
function credits() {
  screen(
    'credits',
    panel(
      'Fragments of Memory',
      `A non-commercial fan game<br>Sprites and portraits • PMDCollab and contributors<p><a href="story/credits.txt" target="_blank">Artist credits</a><a href="story/license.md" target="_blank">License</a><a href="story/Jersey10-OFL.txt" target="_blank">Jersey 10</a><a href="story/Jersey15-OFL.txt" target="_blank">Jersey 15</a></p>` +
        btn('Back', 'home()'),
    ),
  )
}
function prefs() {
  screen(
    'prefs',
    panel(
      'Settings',
      ['sound', 'grid']
        .map((k, i) =>
          btn(
            ['Sound', 'Floor grid'][i] +
              ' • ' +
              (k==='grid'?settings.grid:settings[k]?'On':'Off'),
            "togglePref('" + k + "')",
          ),
        )
        .join('') +
        Music.sliders() +
        btn('Back', 'back()'),
    ),
  )
}
function togglePref(k) {
  settings[k] = k==='grid'?floorModes[(floorModes.indexOf(settings.grid)+1)%3]:!settings[k];Music.mix()
  try {
    localStorage.setItem('tinkPrefs', JSON.stringify(settings))
  } catch {}
  prefs()
}
const moveInfo = Object.assign([], Object.fromEntries(TinkatonMoves.all.map(m=>[m.id,m])))
const learned = () => TinkatonMoves.all.filter(m=>s.level>=m.level).map(m=>m.id)
function moves() {
  const available = learned()
  const loadout = [0, 1, 2, 3].map(i =>
    available.includes(s.moves?.[i]) && s.moves.indexOf(s.moves[i]) === i ? s.moves[i] : 0)
  for (const id of available) {
    const empty=loadout.indexOf(0)
    if(empty<0)break
    if (!loadout.includes(id)) loadout[empty] = id
  }
  return loadout
}
function journeyEntries(state) {
  const notes=[['The cave-in','Tinkaton woke in the collapsed mine. A black splinter held her broken hammer together, and Diancie’s crystal signal cut out mid-warning.']]
  const remember=(done,title,text)=>{if(done)notes.push([title,text])}
  remember(state.rescue,'Three taps on the rail','Carbink and its family were sheltering in the mine. Tinkaton promised to clear a way out and signal them with three taps.')
  remember(state.rescued,'Out of the mine','Tinkaton cleared the passage and brought the family to safety. Carbink tended to her injuries at the cave mouth.')
  remember(state.visited,'Cloverbridge','Tinkaton followed Clover Road to Cloverbridge, where the villagers gave her a place to recover.')
  remember(state.doctor,'A visit to the clinic','Audino treated Tinkaton at the clinic and told her to come back if her head started hurting again.')
  remember(state.finish,'The cold splinter','Torkoal examined the hammer at his forge. No matter how hot the metal grew, the black splinter stayed cold.')
  const chapters={
    letter:['The west gate letter','Pelipper entrusted Tinkaton with an unsigned letter for the guard at the west gate.'],
    guard:['The Last Watch','At the castle ruins, Tinkaton found Aegislash still guarding an empty castle. Bisharp cut off the pursuit as Pawniard made for the keep with a ceremonial crest.'],
    court:['The stolen crest','Tinkaton defeated Bisharp and recovered the crest from the keep.'],
    guardAsked:['A duty fulfilled',state.act?.friends?.includes('Aegislash')?'With the crest recovered, Aegislash chose to travel alongside Tinkaton.':'With the crest recovered, Aegislash remained at the ruins.'],
    market:['Frost in Orangrove','An untimely frost had spoiled Orangrove’s harvest. The villagers asked Tinkaton to find out what had happened upstream.'],
    ice:['Under the ice','Froslass was holding back a mudslide, not trying to freeze the orchard. Tinkaton headed farther upstream to find what had disturbed the hillside.'],
    pool:['The mudslide','Tinkaton fought Swampert in the excavation. When Swampert came to its senses, it could not explain what had made it so furious.'],
    iceAsked:['Froslass’s choice',state.act?.friends?.includes('Froslass')?'With the orchard safe, Froslass joined Tinkaton for a change of scenery.':'With the danger past, Tinkaton and Froslass went their separate ways.'],
    harvest:['The orchard thaws','Tinkaton returned to Tsareena with news that the water was running again. Orangrove thanked her with berries and a way to carry them into battle.'],
    summons:['Word from Diancie','Back in Cloverbridge, Carbink passed on Diancie’s summons to the Crystal Domain. The way now led through the excavation toward Willowbank.'],
    arrival:['A river at a standstill','At Willowbank, Floatzel’s ferry was stranded. With the water dropping downstream and rising upstream, Tinkaton went to find the source of the blockage.'],
    gate:['The Ancient Sluice','Tinkaton defeated Dhelmise at the Ancient Sluice and obtained a Water Gem. The river began flowing toward Willowbank again.'],
    stone:['Willowbank’s thanks','The villagers rewarded Tinkaton for restoring the river. A Hard Stone was the party’s first piece of held equipment.'],
    sailed:['Downriver','The ferry finally left Willowbank. Tinkaton set out for the Riverlands on the next leg of the journey.'],
  }
  // Read the attained flags in save order so either Act I branch can come first.
  for(const [event,done] of Object.entries(state.act?.flags??{})){
    if(done&&Object.hasOwn(chapters,event))notes.push(chapters[event])
  }
  return notes
}
function journal(category = 0) {
  const flags=s.act?.flags??{}
  const companions=(s.act?.friends?.length??0)>0
  const pages=[
    ['Journey',journeyEntries(s)],
    ['Exploration',[
      ['Walk and explore','Use WASD to move; combine two directions to walk diagonally. Open or close the enlarged map with M and drag the map to pan.'],
      ['Talk and travel','Stand near a resident and press F to talk. Space or Enter advances dialogue. Walk through a marked passage to change area.'],
      ...(s.visited?[['Town interiors','Press F by an inn or clinic doorway to go inside. Use the south doorway to leave.']]:[]),
      ...(flags.letter||flags.market?[['Dungeon runs','Procedural dungeons use one tile per step. Smash chests with the hammer, then walk over their loot to collect it.']]:[]),
    ]],
    ['Combat',[
      ['Actions spend turns','Moving, attacking and casting each take a turn in combat. Aim with the cursor and press Space to strike. Diagonal attacks cannot pass through blocked corners.'],
      ['Read the floor','Red marks the attack that resolves next. An attack with extra warning may start yellow; move off the danger tiles before it lands.'],
      ['Brace instead','Press Q to take 15% less damage that turn. You recover some MP as turns pass.'],
      ...(companions?[['Change the leader','Press Tab to swap control and positions with the next conscious party member. The swap is free before you commit an action. Shift toggles moving the party together.']]:[]),
    ]],
    ['Moves',[
      ['Aim and cast','Press 1–4 or click a move to aim. Left click to cast and right click to cancel. Choose a party member in the Bag and open Moves to change their equipped slots.'],
      ...learned().map(id=>[moveInfo[id].name+' · '+moveInfo[id].mp+' MP',moveInfo[id].desc]),
    ]],
    ['Hammercraft',[
      ['Fit Fragments','Press E to open Hammercraft. Fit Fragments into open hammer slots to gain their bonuses. Shapes cannot rotate.'],
      ['Place and remove','Drag a Fragment into place, or select it and click where its top-left cell should go. Click a fitted Fragment to lift it.'],
      ...(flags.smith||flags.workshop?[['Remold Fragments','Speak to a blacksmith with a remolding bench to reshape Fragments you aren’t using.']]:[]),
    ]],
    ['Bag',[
      ['Find what you picked up','Press I for the Bag. Use the categories on the left to find items; select a party member on the right to see their stats, moves and passive.'],
      ...(flags.harvest?[['Berry pouches','Outside battle, drag berries into a party member’s pouch. A pouch berry can trigger automatically without spending a turn. Eating one from the Bag lets you pick a recipient, but costs a turn in battle.']]:[]),
      ...(flags.stone||flags.heldItems?[['Held items','Equip one held item per party member outside combat. Held items generally stay equipped after use.']]:[]),
    ]],
    ['Recovery',[
      ['Keep a checkpoint','Fainting lets you retry from the last checkpoint. Open Esc outside combat to save, or export a backup.'],
      ...(s.visited?[['Free treatment','Audino restores HP and MP at the Cloverbridge clinic.']]:[]),
    ]],
  ]
  const [name,entries]=pages[category]??pages[0]
  const heading=category?'Tutorial recap · '+name:'The story so far'
  screen('journal',panel('Journal',
    '<div class="book"><nav class="chapters" aria-label="Journal chapters">'+
    pages.map(([label],i)=>btn(label,'journal('+i+')',category===i?'active':'').replace('<button ', '<button aria-pressed="'+(category===i)+'" ')).join('')+
    '</nav><section class="page journal-page" aria-label="'+heading+'" tabindex="0"><h2>'+heading+'</h2>'+
    entries.map(([title,prose])=>'<article class="journal-entry"><h3>'+inventoryEscape(title)+'</h3><p>'+inventoryEscape(prose)+'</p></article>').join('')+
    '</section></div>'+btn('Back','pause()')
  ))
}

function back() {
  s ? pause() : home()
}
const gear = ['None', 'Muscle Band', 'Wise Glasses']
const inventoryTabs={fragments:'Fragments',consumables:'Consumables',held:'Held Items',berries:'Berries',keys:'Key Items'}
let inventoryCategory='fragments'
const inventoryEscape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function inventoryTabBar(open){
 const nav=document.createElement('div');nav.className='inventory-tabs';nav.setAttribute('role','group');nav.setAttribute('aria-label','Inventory categories')
 for(const [id,label] of Object.entries(inventoryTabs)){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.inventoryTab=id
  b.setAttribute('aria-pressed',String(id===inventoryCategory));b.onclick=()=>open(id);nav.append(b)
 }
 return nav
}
function inventoryFragments(){
  const rows = (s.bag||[])
    .map(
      (b) =>
        `<div class="itemRow"><div class="piece">${b.cells.map(([x, y]) => `<i class="stone" style="--c:${colors[b.stat]};grid-area:${y + 1}/${x + 1}"></i>`).join('')}</div><span>${labels(b)}</span><small>${b.at ? 'Equipped' : ''}</small></div>`,
    )
    .join('')
 return `<div class="items">${rows||'No Fragments'}</div>`
}
function inventoryItemList(entries,empty){
 return entries.length?`<div class="inv-item-list">${entries.map(([name,count,desc])=>`<div class="inv-item"><span><strong>${inventoryEscape(name)}</strong>${desc?`<small>${inventoryEscape(desc)}</small>`:''}</span><span>×${inventoryEscape(count)}</span></div>`).join('')}</div>`:`<p>${inventoryEscape(empty)}</p>`
}
function inventoryKeys(){
 const entries=[]
 if(s.splinter)entries.push(['Black Splinter',1,'A jagged black sliver wedged between the hammer’s halves. Its grip tightens when Tinkaton holds it.'])
 const water=s.act?.waterGem??(s.act?.flags?.gate&&!Adventure.testing?1:0)
 if(water>0)entries.push(['Water Gem',water,'A gem left by Dhelmise. Light ripples inside it like water.'])
 return inventoryItemList(entries,'No key items yet.')
}
function inventoryStock(stock,label=n=>n,describe=()=>null){
 return Object.entries(stock||{}).filter(([,n])=>Number.isFinite(n)&&n>0).sort(([a],[b])=>a.localeCompare(b)).map(([name,n])=>[label(name),n,describe(name)])
}
function inventory(tab = 'party', slot = -1, category = null) {
  if(tab==='moves'||tab==='berry'){
    inventory('party',-1,tab==='berry'?'berries':null)
    if(tab==='moves'){
      const card=document.querySelector('.splitBag .partyTile[data-member="Tinkaton"]')
      if(card?.getAttribute('aria-expanded')==='false')card.click()
    }
    return
  }
  if(category&&Object.hasOwn(inventoryTabs,category))inventoryCategory=category
  if(Adventure.mounted&&tab==='party')return Adventure.inventory(inventoryCategory)
  if(Adventure.mounted&&!battle())Adventure.capture()
  aim = null
  const hero=Adventure.roster.find(u=>u.name==='Tinkaton')
  const kit=!!s.kit
  const contents=inventoryCategory==='fragments'?inventoryFragments():inventoryCategory==='keys'?inventoryKeys():inventoryCategory==='consumables'?
    inventoryItemList(inventoryStock(s.act?.consumables),'No consumables yet.'):
    inventoryCategory==='held'?inventoryItemList([...inventoryStock(s.act?.heldBag),...(kit?gear.slice(1).map(x=>[x,1,'Training gear']):[])],'No held items yet.'):
    berryInventory(s.act?.berries,s.kit?.stock)
  if(tab==='party'){
    if(mode!=='inventory'||!overlay.querySelector('.splitBag'))screen('inventory')
    const team=NativeParty.status()
    if(!team.length)team.push({name:'Tinkaton',hp:p.h,max:p.max,mp:s.mp,capacity:s.maxMP})
    showBag(overlay,team,contents,[],next=>inventory(tab,slot,next),resume)
    return
  }
  const bag = `<div class="pack"><h2>Inventory</h2><div class="balance">Coins <b>${s.coins}</b></div>${contents}</div>`
  const bar = (name, v, max, color) =>
    `<div class="bar"><i style="width:${(100 * v) / max}%;background:${color}"></i><span>${name}<span>${v} / ${max}</span></span></div>`
  const portrait = btn(
    `<img src="story/Tinkatonface.png"><div><b>Tinkaton</b>　Lv. ${s.level}${bar('HP', hero?.hp??p.h, hero?.max??p.max, '#b84060')}${bar('MP', hero?.mp??s.mp, hero?.capacity??s.maxMP, '#3877bb')}</div>›`,
    "inventory('member')",
    'member',
  )
  let detail = ''
  if (tab === 'member') {
    detail =
      btn('Moves', "inventory('moves')") +
      btn(
        'Held item　·　' + (kit ? gear[s.kit.held] : 'Locked'),
        "inventory('held')",
      ) +
      btn(
        'Berry pouch　·　' + (kit ? s.kit.pouch + ' / 3' : 'Locked'),
        "inventory('berry')",
      )
  
  } else if (tab === 'moves') {
    if (slot < 0)
      detail =
        '<small>Choose a hotkey to assign or swap a move.</small>' +
        moves()
          .map((id, i) =>
            btn(
              i +
                1 +
                '　' +
                (id
                  ? moveInfo[id].name + '　·　' + moveInfo[id].mp + ' MP'
                  : 'Empty'),
              "inventory('moves'," + i + ')',
            ),
          )
          .join('')
    else
      detail =
        '<p>Assign to key ' +
        (slot + 1) +
        '</p>' +
        learned()
          .map((id) =>
            btn(
              moveInfo[id].name + '　·　' + moveInfo[id].mp + ' MP',
              'assignMove(' + slot + ',' + id + ')',
            ),
          )
          .join('')
  } else if (tab === 'held') {
    detail = kit
      ? gear
          .map((name, i) =>
            btn(
              name + ['', '　+3 ATK', '　+5 Max MP'][i],
              'equipItem(' + i + ')',
              s.kit.held === i ? 'active' : '',
            ),
          )
          .join('')
      : '<p>Held items unlock after the sluice.</p>'
  } else if (tab === 'berry') {
    return inventory('party',-1,'berries')
  }
  if (!kit && ['berry', 'held'].includes(tab))
    detail += '<small>Open Party on an Act I route to manage gear.</small>'
  if (tab !== 'party')
    detail += btn(
      '‹ Back',
      tab === 'member'
        ? 'inventory()'
        : slot >= 0
          ? "inventory('moves')"
          : "inventory('member')",
    )
  screen(
    'inventory',
    `<div class="panel satchel"><div class="columns">${bag}<div class="roster"><h2>Party　<small>${Adventure.roster.length||1} / 3</small></h2>${portrait}${detail}</div></div>${btn('I　Close', 'resume()')}</div>`,
  )
  const satchel=overlay.querySelector('.satchel')
  satchel.prepend(inventoryTabBar(next=>inventory(tab,slot,next)))
  if(category)satchel.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
}
function assignMove(slot, id) {
  const list = moves()
  if (!learned().includes(id)) return
  list[list.indexOf(id)] = list[slot]
  list[slot] = id
  s.moves = list
  inventory('moves')
}
function trialKit() {
  if (!s.finish || s.kit) return
  s.kit = { stock: 3, pouch: 0, held: 0 }
  inventory('member')
}
function equipItem(id) {
  if (!s.kit || !gear[id]) return
  s.kit.held = id
  totals()
  inventory('held')
}
function pause() {
  if(Adventure.mounted&&!battle())Adventure.capture()
  aim = null
  screen(
    'pause',
    panel(
      'Adventure',
      '<div class="pauseList">' +
        [
          ['Resume', 'resume'],
          ...Adventure.pauseEntries(),
          ['Journal', 'journal'],
                      ['Settings', 'prefs'],
          ['Save game', 'manual'],
          ['Export .sav', 'download'],
          ['Return to title', 'quit'],
        ]
          .map(([n, f]) => btn(n, f + '()'))
          .join('') +
        '</div>',
    ),
  )
}
function quit() {
  screen(
    'quit',
    panel(
      'Return to title?',
      'Unsaved progress will be lost.<p>' +
        btn('Stay', 'pause()') +
        btn('Leave', 'home()') +
        '</p>',
    ),
  )
}
const resume = () => Adventure.mounted ? Adventure.exitForge() : screen('play')
const data = () => structuredClone({ version: 1, s, checkpoint })
function persist(i, v) {
  if (Adventure.testing) return Adventure.storeTest(v)
  slots[i] = v
  if (!db) {
    toast('Session only • export a .sav backup')
    return
  }
  const tx = db.transaction('saves', 'readwrite'),
    saves = tx.objectStore('saves')
  const old = saves.get(i)
  old.onsuccess = () => {
    if (old.result) saves.put(old.result, 'backup' + i)
    saves.put(v, i)
  }
  tx.onabort = () => toast('Save failed • export a backup')
  tx.oncomplete = () => {
    if (mode === 'play') toast('◆  Saved to file ' + (i + 1))
  }
}
function save(anchor = false) {
  if (anchor) checkpoint = structuredClone(s)
  persist(slot, data())
}
function manual() {
  if(Adventure.mounted&&!battle())Adventure.capture()
  if (battle()) return toast('Finish the encounter first')
  resume()
  save()
}
function download() {
  if(Adventure.mounted&&!battle())Adventure.capture()
  if (battle()) return toast('Finish the encounter first')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data())]))
  a.download = 'Fragments-' + (slot + 1) + '.sav'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
function files(fresh) {
  screen(
    'files',
    panel(
      fresh ? 'New Game' : 'Continue',
      [0, 1, 2]
        .map((i) => {
          const v = slots[i]?.s
          return (
            '<p>' +
            btn(
              'File ' +
                (i + 1) +
                '　' +
                (v ? (Adventure.location(v)||names[v.map]) + '　Lv. ' + v.level : 'Empty'),
              fresh
                ? 'begin(' + i + ')'
                : v
                  ? 'restore(' + i + ')'
                  : "toast(\'Empty slot\')",
            ) +
            (!v ? btn('Import', 'importFile(' + i + ')') : '') +
            '</p>'
          )
        })
        .join('') + btn('Back', 'home()'),
    ),
  )
}
function importFile(i) {
  let input = document.createElement('input')
  input.type = 'file'
  input.accept = '.sav'
  input.onchange = async () => {
    try {
      let v = JSON.parse(await input.files[0].text())
      if (v.version !== 1 || JSON.stringify(v).length > 500000) throw Error()
      for (const q of [v.s, v.checkpoint]) {
        if (
          ![
            q.map,
            q.level,
            q.xp,
            q.mp,
            q.turn,
            q.dir,
            q.p.x,
            q.p.y,
            q.p.h,
            q.p.d,
          ].every(Number.isSafeInteger) ||
          q.level < 1 ||
          q.level > LEVEL_CAP ||
          q.xp < 0 ||
          q.p.h < 1 ||
          q.dir < 0 ||
          q.dir > 7 ||
          (q.coins !== undefined &&
            (!Number.isSafeInteger(q.coins) || q.coins < 0)) ||
          !Array.isArray(q.drops) ||
          q.drops.some(
            (z) =>
              !Number.isInteger(z.x) ||
              !Number.isInteger(z.y) ||
              (z.coin === true && z.b !== undefined),
          )
        )
          throw Error()
        for (let e of q.foes)
          if (
            !mobs[q.map].some((a) => a[0] === e.n) ||
            ![e.x, e.y, e.d, e.h, e.max, e.cd].every(Number.isSafeInteger) ||
            e.warn
          )
            throw Error()
        if (
          !names[q.map] ||
          (q.room !== undefined &&
            (q.map !== 3 || !Object.hasOwn(houses, q.room))) ||
          q.p.n !== 'Tinkaton' ||
          !Number.isInteger(q.level) ||
          !Array.isArray(q.foes) ||
          !Array.isArray(q.bag)
        )
          throw Error()
        for (let b of [
          ...q.bag,
          ...q.drops.filter((z) => z.coin !== true).map((z) => z.b),
        ])
          if (
            !b.cells?.length ||
            b.cells.length > 5 ||
            (b.at && ![b.at.x, b.at.y].every(Number.isInteger)) ||
            !Number.isInteger(b.stat) ||
            !stats[b.stat] ||
            !Array.isArray(b.cells) ||
            b.cells.some(
              (c) =>
                !Array.isArray(c) ||
                c.length !== 2 ||
                !c.every(Number.isInteger),
            )
          )
            throw Error()
      }
      persist(i, v)
      files(false)
    } catch {
      toast('Invalid save file')
    }
  }
  input.click()
}
function bind(state) {
  CombatFX.reset()
  clearCoreArt()
  if (state.map === 3 && state.villageVersion === 2) {
    if (state.p.y >= 31) state.p.y++
    state.villageVersion = 3
  }
  // Old saves use the northbound road and compact town coordinates.
  if (
    outdoors[state.map] &&
    (!state.wide || (state.map === 3 && state.villageVersion !== 3))
  ) {
    state.villageVersion = 3
    state.dir = state.map === 3 ? 2 : 3
    Object.assign(state.p, outdoors[state.map].start, { d: state.dir })
    for (const foe of state.foes) {
      const [, x, y] = mobs[2].find(([name]) => name === foe.n)
      Object.assign(foe, { x, y, active: false })
      delete foe.warn
    }
    state.wide = true
  }
  stopWalking()
  events.replaceChildren()
  lastMap = -1
  for (const e of state.foes) {
    const max = mobs[state.map].find(([n]) => n === e.n)[3]
    if (e.max !== max) {
      e.h = Math.max(1, Math.round((max * e.h) / e.max))
      e.max = max
    }
  }
  // Earlier saves received the first pair from Carbink in the awakening room.
  if (state.map === 0 && !state.splinter) {
    state.splinter = true
    state.bag.push(block(2, 'domino'), { ...block(0, 'V'), starter: true })
  }
  const starter = state.bag[1]
  if (starter?.stat === 0 && starter.cells.length === 3) starter.starter = true
  if (state.map === 4) {
    state.drops = state.drops.filter(
      (z) => !z.b || !((z.x === 6 && z.y === 9) || (z.x === 16 && z.y === 8)),
    )
    if (state.p.x === 10 && state.p.y === 12) state.p.x = 11
  }
  if (state.map === 1 && state.foes.some((e) => e.n === 'Onix')) {
    state.drops = state.drops.filter((z) => !z.b || z.x !== 8 || z.y !== 10)
  }
  state.coins ??= 0
  state.visited ||= state.map === 3
  if (state.trail) {
    const { foes, drops } = state.trail
    const cell = (e) =>
      Number.isInteger(e?.x) &&
      Number.isInteger(e.y) &&
      e.x > 0 &&
      e.x < 59 &&
      e.y >= 9 &&
      e.y <= 12
    if (
      !Array.isArray(foes) ||
      !Array.isArray(drops) ||
      foes.length + drops.length > mobs[2].length ||
      !foes.every(
        (e) =>
          cell(e) &&
          Number.isInteger(e.h) &&
          e.h > 0 &&
          mobs[2].some((m) => e.n === m[0] && e.h <= m[3]),
      ) ||
      !drops.every((d) => cell(d) && d.coin === true)
    )
      delete state.trail
  }
  if (!Array.isArray(state.moves)) state.moves = []
  if (
    state.kit &&
    (!state.finish ||
      ![0, 1, 2].includes(state.kit.held) ||
      ![state.kit.pouch, state.kit.stock].every(
        (v) => Number.isInteger(v) && v >= 0,
      ) ||
      state.kit.stock + state.kit.pouch > 3)
  )
    delete state.kit
  s = state
  p = s.p
  // Preserve the fraction of HP left in saves from before the HP rebalance.
  const oldMax = p.max,
    oldHP = p.h
  totals()
  if (oldHP>0&&oldMax > p.max) p.h = Math.max(1, Math.round((oldHP * p.max) / oldMax))
  // Saves made at an earlier ceiling may already have XP for higher levels.
  const previousLevel = s.level
  levelUp(false)
  const gainedLevels = s.level - previousLevel
  if (s.act?.health) {
    for (const [name, health] of Object.entries(s.act.health)) {
      if (health?.[0] > 0) {
        const growth = gainedLevels ? memberBaseHP(name, s.level) - memberBaseHP(name, previousLevel) : 0
        health[0] = Math.min(memberStats(name).max, health[0] + growth)
      }
    }
  }
  // Older saves could be standing directly on a newly solid post.
  if (
    s.map === 3 &&
    (!floor(p.x, p.y) || residents().some((n) => same(n, p)))
  ) {
    const open = []
    for (let y = 2; y <= 44; y++)
      for (let x = 2; x <= 36; x++)
        if (floor(x, y) && !residents().some((u) => u.x === x && u.y === y))
          open.push(pos(x, y))
    Object.assign(p, open.sort((a, b) => dist(a, p) - dist(b, p))[0])
  }
  fx = []
  aim = null
  selected = -1
  if(!s.act?.area)Trip.native()
}
function restore(i) {
  slot = i
  const v = structuredClone(slots[i])
  checkpoint = v.checkpoint
  bind(v.s)
  if(s.act?.area) return Adventure.load()
  resume()
}
function begin(i) {
  Adventure.leave()
  if (slots[i] && !confirm('Replace this adventure?')) return
  slot = i
  bind({
    map: 0,
    p: unit('Tinkaton', 11, 10, startingHP),
    mp: 20,
    level: 1,
    xp: 0,
    bag: [],
    foes: [],
    drops: [],
    turn: 0,
    dir: 2,
  })
  enter(0)
  save(true)
  canvas.className = ''
  void canvas.offsetWidth
  canvas.className = 'fade'
  say(
    [
      ['Diancie', '…Tinkaton.'],
      ['Diancie', 'If you can hear me, tap the crystal twice.'],
      ['Tinkaton', '…Where am I?'],
      [
        'Diancie',
        'The mine. I sent you down alone to check the seam. You told me the stone was ringing.',
      ],
      [
        'Tinkaton',
        'I remember the roof coming down. I wedged my hammer under a beam and then…',
      ],
      [
        'Diancie',
        'Listen. There’s another voice on the line. If it sounds like me, don’t—',
      ],
      [
        '',
        'A second voice repeats the last word. Then every crystal falls silent.',
      ],
      [
        'Tinkaton',
        'The head’s split right through. What’s holding it together?',
      ],
      [
        '',
        'A black splinter holds the halves together. Two small Fragments come loose in your palm.',
      ],
      ['Tinkaton', 'These edges… They fit the dents in the hammer.'],
      ['', 'Fit Fragments into the hammer in Hammercraft [E].'],
      [
        '',
        'Move with WASD. Aim with the mouse. Space swings the hammer. For Rock Smash, press 1 and click.',
      ],
      ['', 'A red tile marks the next strike. Step clear before it lands.'],
    ],
    () => {
      logEvent('Found the black splinter')
      for (const b of s.bag) logEvent('Found Fragment · ' + labels(b))
      selected = 0
      forge()
    },
  )
}
function say(lines, done = resume) {
  warmDialogueFaces(lines)
  scene = lines
  after = done
  next()
}
function next() {
  if (!scene.length) return after()
  const [n, t,, mood] = scene.shift()
  const portrait =
    n === 'Diancie'
      ? '<div class="transmission" role="img" aria-label="Diancie’s broken crystal signal"><i></i></div>'
      : cast[n]
        ? `<img src="${expression(n,t,mood)}" alt="">`
        : ''
  const speaker = n ? `<b>${n}</b><br>` : ''
  screen(
    'dialog',
    `<div class="panel dialog${portrait ? '' : ' narration'}">${portrait}<div>${speaker}${t}</div></div>`,
    'story',
  )
  tone(520, 0.07)
}
function enter(m) {
  CombatFX.reset()
  clearCoreArt()
  NativeParty.reset()
  motion.delete(p)
  delete s.room
  s.map = m
  Music.change()
  s.foes = mobs[m].map((a) => unit(...a))
  s.drops = []
  s.turn = 0
  s.dir = 2
  aim = null
  fx = []
  s.wide = !!outdoors[m]
  if (m === 2) s.dir = 3
  s.villageVersion = 3
  Object.assign(p, outdoors[m]?.start ?? pos(11, m === 0 ? 10 : 12), {
    d: s.dir,
  })
  stopWalking()
  Trip.native()
}
function onixRoar() {
  if (!settings.sound || !audio) return
  const start = audio.currentTime
  const envelope = audio.createGain(),
    filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(240, start)
  filter.frequency.linearRampToValueAtTime(940, start + 0.26)
  filter.frequency.exponentialRampToValueAtTime(95, start + 1.4)
  filter.connect(envelope)
  envelope.connect(Music.fx)
  envelope.gain.setValueAtTime(0.001, start)
  envelope.gain.linearRampToValueAtTime(0.074, start + 0.07)
  envelope.gain.exponentialRampToValueAtTime(0.001, start + 1.45)
  for (const freq of [46, 63, 95, 141]) {
    const voice = audio.createOscillator()
    voice.type = 'sawtooth'
    voice.frequency.setValueAtTime(freq, start)
    voice.frequency.exponentialRampToValueAtTime(freq * 1.58, start + 0.24)
    voice.frequency.exponentialRampToValueAtTime(freq * 0.45, start + 1.4)
    voice.connect(filter)
    voice.start(start)
    voice.stop(start + 1.46)
  }
}
function returnToRoad() {
  const trail = s.trail
  enter(2)
  s.sent = true
  s.foes = (trail?.foes || [])
    .filter((e) => mobs[2].some((m) => m[0] === e.n))
    .map((e) => unit(e.n, e.x, e.y, e.h))
  for (const e of s.foes) e.max = mobs[2].find((m) => m[0] === e.n)[3]
  s.drops = (trail?.drops || []).filter((d) => d.coin === true)
  Object.assign(p, pos(58, 10), { d: 1 })
  s.dir = 1
  for (const e of s.foes)
    if (same(p, e))
      while (same(p, e) || s.foes.some((a) => a !== e && same(a, e))) e.x--
  delete s.trail
  resume()
}
function advance() {
  if (s.foes.length && s.map !== 2) return toast('Clear the passage first')
  if(s.map===3 && s.finish)return
  if (s.map === 3)
    return say([
      [
        'Tinkaton',
        s.finish
          ? 'The castle can wait until morning.'
          : 'I should check on the others before I take the castle road.',
      ],
    ])
  if (s.map === 0) {
    enter(4)
    s.rescue = true
    return say([
      [
        'Carbink',
        'Shh! Cover that stone on your hammer. It catches the light.',
      ],
      ['Tinkaton', 'Who’s there?'],
      [
        'Carbink',
        'There’s a Sableye up ahead. It followed the glint of my little brother’s ears all the way down here.',
      ],
      [
        'Carbink',
        'The three of us have been hiding under this cart since the roof fell.',
      ],
      [
        'Tinkaton',
        'Stay low. When you hear three taps, follow the rails. I’ll make sure the way’s clear.',
      ],
      [
        '',
        'Red tiles mark an incoming skill. Brace [Q] spends a turn and reduces damage you take by 15% that turn. Each turn restores 1 MP.',
      ],
    ])
  }
  if (s.map === 4) {
    enter(1)
    s.foes[0].active = true
    animate(s.foes[0], 'Attack')
    onixRoar()
    return resume()
  }
  if (s.map === 1) {
    enter(2)
    heal()
    s.rescued = true
    return say(
      [
        ['Carbink', 'That’s everyone. Hold still, your head’s bleeding.'],
        ['', 'A cool light closes the cut. HP and MP restored.'],
        [
          'Carbink',
          'Follow the road east to Cloverbridge Village. Ask for Audino across the bridge.',
        ],
        ['Tinkaton', 'And if you hear Diancie… tell her I made it out.'],
      ],
      () => {
        resume()
        save(true)
      },
    )
  }
  s.trail = {
    foes: s.foes.map(({ n, x, y, h }) => ({ n, x, y, h })),
    drops: s.drops.filter((d) => d.coin === true),
  }
  enter(3)
  if (s.visited) {
    resume()
    save(true)
    return
  }
  s.visited = true
  save(true)
  say([
    [
      'Carbink',
      'There you are! Audino’s at the clinic. Turn left after the bridge.',
    ],
    [
      '',
      'Cloverbridge Village • Town recovery unlocked.',
    ],
  ])
}
const stats = ['DEF', 'HP', 'ATK', 'MP', 'Crit damage', 'Crit chance'],
  values = [3, 5, 4, 4, 2, 1],
  colors = ['#83829a', '#839f73', '#c25f54', '#5585bb', '#ad62ae', '#dda04c']
function block(stat, shape) {
  const b = { stat, cells: SHP[shape].split(',').map((v) => [+v[0], +v[1]]) }
  return b
}
function fragmentValue(b) {
  return b.starter && b.stat === 0 ? 2 : values[b.stat] * b.cells.length
}
const bonus = (k) =>
  s.bag.reduce((v, b) => v + (b.at && b.stat === k ? fragmentValue(b) : 0), 0)
// Keep Froslass's starting HP while reaching exactly 150 at level 20.
function memberBaseHP(name, level) {
  const step=level-1
  return startingHP+(name==='Froslass'?Math.round(step*120/19):(name==='Aegislash'?15:10)*step)
}
function memberStats(name){
  const step=s.level-1,t=name==='Tinkaton',blade=name==='Aegislash'
  const perk=t?goldStat():undefined
  const boosted=(value,stat)=>perk===stat?Math.ceil(value*11/10):value
  return {
    max:boosted(memberBaseHP(name,s.level)+(t?bonus(1):0),1),
    capacity:20+(t?bonus(3)+(s.kit?.held===2?5:0)+(perk===3?15:0):0),
    atk:t?boosted(22+2*step+bonus(2)+(s.kit?.held===1?3:0),2):blade?16+step:8+Math.floor(step/2),
    def:boosted(4+(t?bonus(0):2),0)
  }
}
function totals() {
  const hero=memberStats('Tinkaton')
  p.max=hero.max;s.maxMP=hero.capacity;s.atk=hero.atk
  p.h = Math.min(p.h, p.max)
  s.mp = Math.min(s.mp, s.maxMP)
}
function heal() {
  totals()
  p.h = p.max
  s.mp = s.maxMP
}
function levelUp(announce = true) {
  s.xp = Math.min(s.xp, XP_CAP)
  while (s.level < LEVEL_CAP && s.xp >= s.level * XP_PER_LEVEL) {
    s.level++
    if (p.h > 0) p.h += 10
    if (!announce) continue
    toast(
      'Level ' +
        s.level +
        ' • Party stats increased' +
        (s.level === 5 ? ' • Learned Brutal Swing' : ''),
    )
    tone(880, 0.6)
  }
  totals()
}
const labels = (b) =>
  stats[b.stat] + ' +' + fragmentValue(b) + (b.stat > 3 ? '%' : '')
const valid = (x, y) => x >= 0 && x < 5 && y >= 0 && y < 5 && (y < (craftLevel()>=2?3:2) || x === 2)
const owner = (x, y) =>
  s.bag.findIndex(
    (b) =>
      b.at && b.cells.some(([a, c]) => b.at.x + a === x && b.at.y + c === y),
  )
// The first upgrade marks an existing socket at the join of head and grip.
// Resolve the covering fragment live, including non-origin cells of larger pieces.
// Repair is story-driven, independent of the number of fitted fragments.
window.hammerFile=action=>'story/forge/'+(s?.act?.hammerLevel>=2?'reforge':s?.finish?'mended':'cracked')+action+'.png'
const craftLevel=()=>s.act?.hammerLevel??1
const goldSocket=(x,y)=>craftLevel()>=2&&x===2&&y===1
const goldStat=()=>goldSocket(2,1)?s.bag[owner(2,1)]?.stat:undefined
const hammerCrit=()=>150+bonus(4)+(goldStat()===5?25:0)
const hammerChance=()=>5+bonus(5)+(goldStat()===4?10:0)
const goldPerks=['+10% DEF','+10% max HP','+10% ATK','+15 max MP','+10 percentage points Crit Chance','+25 percentage points Crit Damage']
function goldHint(){
  if(craftLevel()<2)return ''
  const effect=goldPerks[goldStat()]||'Fit any Fragment for a bonus'
  return '<small style="color:#ffdf85">Gold cell • '+effect+'</small>'
}
function fits(b, x, y) {
  return b.cells.every(
    ([a, c]) =>
      valid(x + a, y + c) &&
      (owner(x + a, y + c) < 0 || s.bag[owner(x + a, y + c)] === b),
  )
}
function place(x, y) {
  let b = s.bag[selected]
  if (!b) return
  if (!fits(b, x, y)) return toast('Choose a space that fits the Fragment')
  b.at = pos(x, y)
  selected = -1
  tone(680)
  forge()
}
function lift(i) {
  delete s.bag[i].at
  selected = i
  forge()
}
let hammerPage=0
function forge() {
  if (battle() && mode !== 'dialog') return toast('Finish the encounter first')
  aim = null
  totals()
  let board = '',
    bag = ''
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++) {
      if (!valid(x, y)) {
        board += '<span></span>'
        continue
      }
      let i = owner(x, y),
        b = s.bag[i]
      board += `<button data-index="${i}" data-x="${x}" data-y="${y}" class="${b ? 'stone' : ''}" style="--c:${colors[b?.stat]}${goldSocket(x,y)?';border-color:#ffcf42;outline:0.23cqw solid #ffdd67;outline-offset:-.55cqw;background-color:#97641f':''}" aria-label="${goldSocket(x,y)?'Gold cell • ':''}${b ? labels(b) : 'Place here'}" onclick="${b ? 'lift(' + i + ')' : 'place(' + x + ',' + y + ')'}"></button>`
    }
  const pages=Math.max(1,Math.ceil(s.bag.filter(b=>!b.at).length/6))
  hammerPage=Math.max(0,Math.min(hammerPage,pages-1))
  let cursor=0
  s.bag.forEach((b, i) => {
    if (b.at||Math.floor(cursor++/6)!==hammerPage) return
    bag += `<button data-index="${i}" onclick="selected=${i};forge()" class="${selected === i ? 'active' : ''}"><div class="piece">${b.cells.map(([x, y]) => `<i class="stone" style="--c:${colors[b.stat]};grid-area:${y + 1}/${x + 1}"></i>`).join('')}</div>${labels(b)}</button>`
  })
  screen(
    'forge',
    panel(
      'Hammercraft • Lv. '+craftLevel(),
      `<div class="work"><div><p>Hammer • ${craftLevel()>=2?17:13} slots</p><div class="board">${board}</div>${goldHint()}</div><div>Fragments <button ${!hammerPage?'disabled':''} onclick="hammerPage--;forge()">‹ Prev</button> ${hammerPage+1} / ${pages} <button ${hammerPage+1>=pages?'disabled':''} onclick="hammerPage++;forge()">Next ›</button><div class="bag">${bag || '<p>No fragments on hand</p>'}</div><p>ATK ${s.atk}　DEF ${memberStats('Tinkaton').def}　HP ${p.max}　MP ${s.maxMP}<br>Crit ${hammerChance()}%　Crit damage ${hammerCrit()}%</p></div></div><small>Drag or select a piece and click its top-left position. Click fitted stone to lift.</small><br>` +
        btn('Done', 'resume()'),
    ),
  )
  $('.work').onpointerdown = startDrag
}
// Keep the stat card in the bag. Only the occupied cells follow the pointer.
function startDrag(e) {
  const source = e.target.closest('[data-index]')
  if (!source || e.button !== 0 || !e.isPrimary) return
  const index = +source.dataset.index,
    piece = s.bag[index]
  if (!piece) return
  const grid = $('.board'),
    cells = [...grid.querySelectorAll('button')]
  const size =
    cells[1].getBoundingClientRect().left -
    cells[0].getBoundingClientRect().left
  const grabbed = e.target.closest('i')
  const [dx, dy] = piece.at
    ? [+source.dataset.x - piece.at.x, +source.dataset.y - piece.at.y]
    : piece.cells[[...source.querySelectorAll('i')].indexOf(grabbed)] ||
      piece.cells[0]
  let ghost
  source.setPointerCapture(e.pointerId)
  const reset = () =>
    cells.forEach((c) => c.classList.remove('valid', 'invalid'))
  function hover(ev) {
    const target = document.elementFromPoint(ev.clientX, ev.clientY)
    const tile = target?.closest('[data-x]')
    reset()
    if (!tile) return { bag: target?.closest('.bag') }
    const x = +tile.dataset.x - dx,
      y = +tile.dataset.y - dy
    const ok = fits(piece, x, y)
    for (const cell of cells)
      if (
        piece.cells.some(
          ([a, b]) => x + a === +cell.dataset.x && y + b === +cell.dataset.y,
        )
      )
        cell.classList.add(ok ? 'valid' : 'invalid')
    return { x, y, ok }
  }
  source.onpointermove = (ev) => {
    if (!ghost) {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return
      ghost = document.createElement('div')
      ghost.className = 'piece ghost'
      ghost.style.setProperty('--c', colors[piece.stat])
      ghost.innerHTML = piece.cells
        .map(
          ([x, y]) =>
            `<i class="stone" style="grid-area:${y + 1}/${x + 1}"></i>`,
        )
        .join('')
      overlay.append(ghost)
      source.addEventListener('click', (ev) => ev.stopImmediatePropagation(), {
        once: true,
        capture: true,
      })
    }
    ghost.style.left = ev.clientX - size * (dx + 0.5) + 'px'
    ghost.style.top = ev.clientY - size * (dy + 0.5) + 'px'
    hover(ev)
  }
  source.onpointerup = source.onlostpointercapture = (ev) => {
    source.onpointermove =
      source.onpointerup =
      source.onlostpointercapture =
        null
    if (!ghost) return
    ghost.remove()
    const drop = ev.type === 'pointerup' ? hover(ev) : {}
    reset()
    if (mode !== 'forge') return
    if (drop.ok) {
      selected = index
      place(drop.x, drop.y)
    } else if (drop.bag && piece.at) lift(index)
    else forge()
  }
}
function nearby() {
  return residents()
    .sort((a, b) => dist(p, a) - dist(p, b))
    .find((a) => far(p, a) <= 1)
}
function talk(u = nearby()) {
  if(u&&s.map===3)cloverSpeaker=u.n
  if(u && s.finish && s.map===3 && Adventure.cloverTalk(u.n))return
  if (!u) return toast('Move beside a resident first')
  if (s.map === 4)
    return say([
      [
        'Carbink',
        s.foes.some((e) => e.n === 'Sableye')
          ? 'Hear that little clink? That’s its teeth. It makes that sound when it smells a gem.'
          : 'Three taps. I remember. We’ll be listening.',
      ],
    ])
  if (s.map === 2)
    return say([
      [
        'Carbink',
        'See the bridge through the trees? Audino lives just across it. She’ll know what to do about that cut.',
      ],
    ])
  if (u.n === 'Audino') {
    heal()
    if(s.act){s.act.health={};NativeParty.reset()}
    if (!s.doctor) {
      s.doctor = true
      return say(
        [
          [
            'Audino',
            'Hold still a moment… Your heart’s racing. Can you tell me where you live?',
          ],
          [
            'Tinkaton',
            'I know the sound my workshop door makes. The bottom hinge squeaks. I… can’t picture the street.',
          ],
          [
            'Audino',
            'A squeaky hinge is a start. Let’s leave it there for today. Will you take that hammer to Torkoal? His furnace is just north of here.',
          ],
        ],
        () => {
          resume()
          save()
        },
      )
    }
  }
  if (u.n === 'Torkoal' && s.doctor && !s.finish) {
    s.finish = true
    for(const a in cast.Tinkaton)void frames["Tinkaton"+a]
    return say(
      [
        [
          'Torkoal',
          'Pffhoo… See that line of daylight? You ought to be holding two pieces of a hammer.',
        ],
        ['Tinkaton', 'Can you get the splinter out?'],
        [
          'Torkoal',
          'Aye. But when I touched it with the tongs, the whole head came loose. Feel how tight it grips when you hold it?',
        ],
        [
          '',
          'From somewhere beyond the orchard comes the sound of metal dragging across stone.',
        ],
        ['', 'Follow the north fork. The west path leads to Orchard Road, the east to Old King’s Road.'],
      ],
      () => {
        resume()
        save()
      },
    )
  }
  if (s.room === 'inn')
    return say([
      [
        'Eldegoss',
        'Come in, come in. Sit by the fire. I’ve saved the end of the bench for your hammer.',
      ],
      ['Tinkaton', 'Do I usually sit there?'],
      [
        'Eldegoss',
        'I’ve never seen you before, dear. But that dent in the floor’s been there for years.',
      ],
    ])
  const lines = people.find((a) => a[0] === u.n).slice(3)
  say(lines.map((line, i) => [u.n === 'Swablu' && i === 1 ? '' : u.n, line]))
}
const awake = (e) => e.active || dist(e, p) <= (s.map === 2 ? 3 : 6)
const battle = () => Adventure.mounted ? Adventure.fighting : s.foes.some((e) => e.active)
function goal() {
  if (s.room) return 'Speak to ' + houses[s.room].host + ' • Exit south'
  if (s.map === 0)
    return s.foes.length
      ? 'Find a way through the rubble'
      : 'Take the north passage'
  if (s.map === 2) return 'Follow the road east to the bridge'
  if (s.map === 3 && p.y >= 42) return 'Walk south to Clover Road'
  if (s.map === 3)
    return s.finish
      ? 'North fork • West to Orchard Road • East to Old King’s Road'
      : s.doctor
        ? 'Find Torkoal north of the clinic'
        : 'Visit the clinic west of the bridge'
  return s.foes.length
    ? 'Clear the way • ' + s.foes.length + ' left'
    : 'Take the north passage'
}
function refresh(area=null) {
  if(mode==='act'&&!area)return Adventure.refresh()
  events.classList.toggle('aiming', !!(area?.skillAim||area?.itemAiming||aim))
  hud.classList.toggle('quiet', area ? area.safe : s.map === 3)
  hud.classList.toggle('inside', !area&&!!s.room)
  if(!area){
    const map=s.map,name=s.room
    const bounds=name?[3,5,15,10]:map===3?[2,-7,36,44]:map===2?[1,9,59,12]:[0,2,22,13]
    const atlasId=map===3?'hub':map===2?'road':'mine'
    const label=name?houses[name]?.name:map===3?'Cloverbridge Village':map===2?'Clover Road':names[map]
    FieldAtlas.record(s,atlasId);Minimap.setWorld(atlasId,s)
    Minimap.setup({key:`native:${map}:${name||''}:${!!s.finish}`,bounds,floor,label})
    const exit=gate()
    Minimap.crossings(name?[[9,10]]:map===3?
     (s.finish?[[9,-7],[29,-7,!s.act?.flags?.letter],[19,44]]:[[exit.x,exit.y],[19,44]]):
     [[exit.x,exit.y]])
    Minimap.update([[p.x,p.y],...NativeParty.actors().map(a=>[a.x,a.y])])
  }
  totals()
  let bar = (n, a, b, c) =>
    `<div class="bar"><i style="width:${(100 * a) / b}%;background-color:${c}"></i><span>${n}<span>${a} / ${b}</span></span></div>`
  const glyphs={I:'M2 3h6v1h1v5H1V4h1z M4 1h2v2H4z M4 5h2v2H4z',E:'M2 1h6v3H6v5H4V4H2z',Space:'M7 1h2v2H8v2H6v2H4v1H2V6h2V4h2V2h1z M1 7h1v2H1z',Q:'M2 1h6v1h1v4H8v2H7v1H3V8H2V6H1V2h1z M4 3h2v3H4z',F:'M1 2h8v5H5v2H3V7H1z M3 4h1v1H3z M6 4h1v1H6z',Shift:'M2 1h2v2H2z M6 1h2v2H6z M1 4h4v3H1z M5 4h4v3H5z M3 8h4v1H3z',skill:'M4 0h2v2h2v2h2v2H8v2H6v2H4V8H2V6H0V4h2V2h2z M4 4h2v2H4z'}
  const selected=area?area.skillAim:aim
  const key=(k,t,a,m,cost)=>`<button type="button" class="cmd-button${k==='Q'?' cmd-brace':''}${m&&selected===m?' active':''}" onclick="${a}"${k==='Q'?' title="Brace: take 15% less damage this turn"':''}><kbd>${k}</kbd><svg class="cmd-icon" viewBox="0 0 10 10" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${glyphs[k]||glyphs.skill}"/></svg><span class="cmd-label">${t}</span>${cost===undefined?'':`<span class="cmd-cost">${cost}<span class="cmd-mp"> MP</span></span>`}</button>`
  const passage=!area&&door()
  const neighbor=!area&&nearby()
  const companion=area?.kit,info=id=>companion?.bar.find(m=>m?.id===id)||moveInfo[id]
  const hint=selected&&info(selected)
  const note=hint?hint.name+(hint.power?' · '+Math.round(hint.power*100)+'% PWR':'')+' · '+hint.desc+' Click to cast.':area?area.note:passage?'F · '+(s.room?'Leave':'Enter '+houses[passage].name):neighbor?'F · Talk to '+neighbor.n:s.foes.some(e=>e.warn)?warningHint():''
  const showCombat=area?area.combat:s.map!==3
  const utilities=key('I','Bag','inventory()')+key('E','Hammer','openHammer()')
  const combat=showCombat?key('Space',companion?.basic.name||'Attack','strike(0)')+(companion?Array.from({length:4},(_,i)=>companion.bar[i]?.id):moves()).map((id,i)=>id?key(i+1,info(id).name,'target('+id+')',id,info(id).mp):`<span class="cmd-vacant" aria-hidden="true"><kbd>${i+1}</kbd>·</span>`).join('')+key('Q','Brace','waitTurn()'):''
  const context=area?area.controls(key):passage?key('F',s.room?'Leave':'Enter','crossDoor()'):neighbor?key('F','Talk','talk()'):''
  const native=area?[]:NativeParty.status(),shown=area??native[0]
  const followers=area?.followers??native.slice(1)
  const n=String(followers.length)
  if(hud.dataset.followers!==n)hud.dataset.followers=n
  const cards=followers.map(u=>`<div class="party-status-card${u.hp?'':' fainted'}">
    <img src="${u.name==='Tinkaton'?'story/Tinkatonface.png':u.blade?'assets/Aegislash/Blade/portrait/Normal.png':expression(u.name,'')}" alt="">
    <div><b>${u.name}</b>${bar('HP',u.hp,u.max,'#cb4960')}${bar('MP',u.mp,u.capacity,'#377ebb')}</div>
  </div>`).join('')
  const capped=s.level>=LEVEL_CAP,progress=Math.max(0,Math.min(XP_PER_LEVEL,s.xp-(s.level-1)*XP_PER_LEVEL))
  const expText=capped?'Party EXP · Max level':'Party EXP · '+progress+' / 100 to Lv. '+(s.level+1)
  const exp='<div class="party-exp" tabindex="0" role="progressbar" aria-label="Party EXP" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+(capped?100:progress)+'" aria-valuetext="'+expText+'" title="'+expText+'" style="--exp:'+(capped?100:progress)+'%"><i></i><span>EXP</span></div>'
  const markup = `<div class="status-stack" aria-label="Party status"><div class="status"><img src="${shown&&shown.name!=='Tinkaton'?shown.blade?'assets/Aegislash/Blade/portrait/Normal.png':expression(shown.name,''):'story/Tinkatonface.png'}"><div>${shown?.name??"Tinkaton"}　<b>Lv. ${s.level}</b>${bar('HP', shown?.hp??p.h, shown?.max??p.max, '#cb4960')}${bar('MP', shown?.mp??s.mp, shown?.capacity??s.maxMP, '#377ebb')}${exp}</div></div>${cards}</div><div class="goal"><b>${area?.title??houses[s.room]?.name ?? names[s.map]}</b><br>${area?.objective??goal()}</div><div class="command-dock${showCombat?' has-combat':''}">${note?`<div class="context-rail${hint?' aiming':''}"><span aria-hidden="true">◆</span>${inventoryEscape(note)}</div>`:''}<div class="cmd-utility" role="group" aria-label="Equipment and inventory">${utilities}</div>${combat?`<div class="cmd-combat" role="group" aria-label="Combat commands">${combat}</div>`:''}${context?`<div class="cmd-context" role="group" aria-label="Field controls">${context}</div>`:''}</div>`
  if (hud.lastMarkup !== markup) {
    hud.innerHTML = markup
    hud.lastMarkup = markup
  }
}
function openHammer(){if(Adventure.fighting)return;if(Adventure.mounted)Adventure.capture();forge()}
// Brace is an action, not an equipment/status flag. Apply it after flat DEF,
// before shields and lethal-hit checks, and clear it with the enemy phase.
function braceDamage(hit,braced){return braced?Math.round(hit*.85):hit}
function waitTurn() {
  stopWalking()
  if(mode==='act')return Adventure.brace()
  if(mode!=='play'||s.map===3||p.h<=0)return
  aim=null
  logEvent('Tinkaton braced • 15% less damage this turn','brace')
  toast('Brace • 15% less damage this turn')
  Music.cue('brace');endTurn('brace')
}
function move(d) {
  aim = null
  s.dir = p.d = d
  const [a, b] = dirs[d],
    x = p.x + a,
    y = p.y + b,
    z = pos(x, y)
  if (door() && d === (s.room ? 0 : 2)) return crossDoor()
  if(a&&b&&s.map===3&&residents().some(r=>same(r,pos(p.x,y))||same(r,pos(x,p.y))))return refresh()
  if (a && b && !clear(p, z)) return refresh()
  if(s.map===3&&!s.room&&s.finish&&y===-7&&floor(x,y))return Adventure.branch(x>19)
  if (same(z, gate())&&!(s.map===3&&s.finish)) return advance()
  if (s.map === 3 && !s.room && y > 44) return returnToRoad()
  if (s.map === 2 ? x === 0 : s.map !== 3 && y > 13 && x === 11)
    return say([['Tinkaton', 'I shouldn’t go back.']])
  if (
    !walkableNative(x, y) ||
    s.foes.some((e) => same(e, z)) ||
    residents().some((e) => same(e, z))
  )
    return refresh()
  const prior=pos(p.x,p.y);NativeParty.actors()
  Object.assign(p, z)
  p.swap=false
  if(!NativeParty.follow(prior)){Object.assign(p,prior);return refresh()}
  animate(p, 'Walk')
  if (s.map === 2 && x > 9) s.sent = true
  collect()
  endTurn()
}
function collect() {
  s.drops = s.drops.filter((v) => {
    if (!same(v, p)) return true
    if (v.coin === true) {
      s.coins++
      logEvent('+1 coin', 'coin')
      effect(p, '#ffda68', '+1 coin')
      Music.cue("pickup")
      return false
    }
    s.bag.push(v.b)
    logEvent('Found Fragment · ' + labels(v.b))
    Music.cue("pickup")
    return false
  })
}
// Temporary move terrain is encounter state, not imported save data.
let nativeMoveCursor=null
const nativeArts=new WeakMap()
function nativeArt(){
  if(!s)return null
  const old=nativeArts.get(s)
  if(old?.map===s.map&&old.room===s.room)return old
  const state={map:s.map,room:s.room,walls:new Map(),stuns:new WeakMap(),lastGigaton:-Infinity}
  nativeArts.set(s,state);return state
}
function nativeWall(x,y){
  const arts=nativeArt(),key=x+','+y,wall=arts?.walls.get(key)
  if(wall&&wall.until<=s.turn){arts.walls.delete(key);return null}
  return wall
}
const walkableNative=(x,y)=>floor(x,y)&&!nativeWall(x,y)
function nativeMovePlan(id){
  const getUnit=([x,y])=>s.foes.find(e=>e.h>0&&e.x===x&&e.y===y)
  return TinkatonMoves.plan(id,{at:[p.x,p.y],dir:dirs[s.dir],cursor:nativeMoveCursor,
    floor:([x,y])=>floor(x,y),terrain:([x,y])=>nativeWall(x,y),unit:getUnit,
    occupied:([x,y])=>residents().some(e=>e.x===x&&e.y===y)||same(gate(),pos(x,y)),
    large:e=>e?.n==='Onix'||e?.majorBoss===true})
}
function targets(m) {
  if(m&&moveInfo[m])return nativeMovePlan(m).cells.map(([x,y])=>pos(x,y))
  const [dx,dy]=dirs[s.dir],tile=pos(p.x+dx,p.y+dy)
  if(nativeWall(tile.x,tile.y)?.kind==='wood'&&(!dx||!dy||walkableNative(p.x+dx,p.y)&&walkableNative(p.x,p.y+dy)))return [tile]
  return clear(p,tile)?[tile]:[]
}
function area(u, r) {
  let cells = []
  for (let x = u.x - r; x <= u.x + r; x++)
    for (let y = u.y - r; y <= u.y + r; y++)
      if (clear(u, pos(x, y)) && floor(x, y)) cells.push(pos(x, y))
  return cells
}
function target(m) {
  stopWalking()
  if(mode==='act')return Adventure.target(m)
  if (!moves().includes(m) || s.map === 3) return
  nativeMoveCursor=null
  aim = aim === m ? null : m;Music.cue(aim?"aim":"back")
  refresh()
}
function animate(u, a) {
  u.a = a==='Move'?'Attack':a==='KO'?'Hurt':a
  u.start = performance.now()
  if(a!=='Walk')queueCoreArt(u,a)
}
function effect(z, c, t = '') {
  fx.push({ ...pos(z.x, z.y), c, t, time: performance.now() })
}
function strike(m, sweep=false) {
  stopWalking()
  if(mode==='act')return Adventure.strike(m)
  if (s.map === 3) return
  if (m&&!moves().includes(m))return
  const meta=moveInfo[m],arts=nativeArt(),cost=meta?.mp??0
  if(m===38&&arts.lastGigaton===s.turn-1)return toast('Gigaton Hammer needs a turn between uses')
  const plan=m?nativeMovePlan(m):null
  if(m>=3&&!plan.cells.length&&!plan.landing)return toast('Choose a valid target')
  if (s.mp < cost) return toast('Low MP • Q to Brace')
  const origin=pos(p.x,p.y),cells=plan?plan.cells.map(([x,y])=>pos(x,y)):targets(m)
  const splash=plan?.splash??[]
  if(m===38)arts.lastGigaton=s.turn
  const pushes=(plan?.pushes??[]).map(v=>({...v,foe:s.foes.find(e=>e.x===v.from[0]&&e.y===v.from[1])}))
  s.mp -= cost
  aim = nativeMoveCursor = null
  if(plan?.landing){
    const [x,y]=plan.landing
    p.x=x;p.y=y;motion.set(p,pos(X(p),Y(p)));collect()
  }
  if(plan)s.dir=p.d=facing(...plan.dir)
  animate(p, m?'Move':'Attack')
  const fxName=meta?.fx||'Hammer'
  Music.cue('cast',meta?.name||fxName)
  let connected=false
  if(!sweep)CombatFX.emit(fxName,origin,cells)
  const breaks=plan?.breaks??(!m?cells.filter(z=>nativeWall(z.x,z.y)?.kind==='wood').map(z=>[z.x,z.y]):[])
  for(const c of breaks){const wall=arts.walls.get(String(c));if(wall){arts.walls.delete(String(c));connected=true;Music.cue('break')}}
  if(splash.length)CombatFX.emit('Shatter',origin,splash)
  for (let e of s.foes) {
    const main=sweep?e.active:cells.some(z=>same(z,e)),extra=splash.some(([x,y])=>e.x===x&&e.y===y)
    if (!main&&!extra)continue
    let total=0,anyCrit=false
    for(const power of sweep?[0]:[...(main?Array(m===37?2:1).fill(meta?.power??1):[]),...(extra?[.8]:[])]){
      const crit = !sweep&&Math.random() * 100 < hammerChance() + (m===36?15:0)
      const hit = sweep?e.h:Math.round(s.atk * power * (crit ? hammerCrit() / 100 : 1))
      e.h -= hit
      total+=hit;anyCrit||=crit
      if(e.h<=0)break
    }
    if(total&&!sweep)CombatFX.emit("contact",e,[e])
    connected=true;Music.impact(total,e.h<=0,anyCrit)
    e.active = true
    animate(e, e.h<=0?'KO':'Hurt')
    if(total>0)fx.push({...pos(e.x,e.y),amount:total,t:String(total),critical:anyCrit,time:performance.now()})
      if (e.h <= 0) {
        const xp = Math.min(openingDefeatXP(e.n), XP_CAP - s.xp)
        if (xp > 0) {
          s.xp += xp
          logEvent(e.n + ' defeated · +' + xp + ' XP', 'xp')
          levelUp()
        }
        if (
          e.n === 'Onix' &&
          !s.bag.some(
            (b) =>
              b.stat === 1 &&
              b.cells.length === 3 &&
              b.cells.every(([x]) => x === 0),
          )
        ) {
          s.drops.push({ ...pos(e.x, e.y), b: block(1, 'straight') })
          logEvent('Onix dropped an HP Fragment')
        }
        s.drops.push({ ...pos(e.x, e.y), coin: true })
      }
  }
  for(const {foe,to,stun} of pushes)if(foe?.h>0){
    ;[foe.x,foe.y]=to
    if(stun){arts.stuns.set(foe,s.turn+1);logEvent(foe.n+' hit a wall · Stunned','cast')}
  }
  if(plan?.walls.length){
    for(const c of plan.walls)arts.walls.set(String(c),{at:c,kind:meta.shape,until:s.turn+(m===9?3:4)+1})
    connected=true
  }
  if(!connected)Music.cue("miss")
  let cleared = s.foes.length > 0 && s.foes.every((e) => e.h <= 0)
  s.foes = s.foes.filter((e) => e.h > 0)
  endTurn()
  if(cleared)Music.cue('win')
  if (cleared && s.map === 1)
    say([
      [
        '',
        s.drops.some((drop) => drop.b)
          ? 'Onix slips beneath the rock, leaving a green Fragment in the dust.'
          : 'Onix slips beneath the rock. The rails fall still.',
      ],
      ['', 'You tap the rail three times. Three faint notes answer.'],
      ['Tinkaton', 'I hear you. Come on through.'],
    ])
  else if (cleared && s.map !== 2) logEvent('The passage is clear.')
}
function chase(e) {
  let q = [e],
    seen = new Set([e.x + ',' + e.y])
  for (let v of q)
    for (let [dx, dy] of dirs.slice(0, 4)) {
      let z = pos(v.x + dx, v.y + dy),
        key = z.x + ',' + z.y
      if (
        !walkableNative(z.x, z.y) ||
        seen.has(key) ||
        [...s.foes, ...residents()].some((a) => same(a, z))
      )
        continue
      seen.add(key)
      if (same(z, p)) {
        if (v.first) {
          e.x = v.first.x
          e.y = v.first.y
          animate(e, 'Walk')
        }
        return
      }
      q.push({ ...z, first: v.first || pos(z.x, z.y) })
    }
}
// Each value is raw damage, before subtracting fitted DEF.
const enemyAttacks = {
  Rattata: { normal: 4 },
  Poochyena: { normal: 4 },
  Zubat: { normal: 7 },
  Geodude: { normal: 7 },
  Sableye: { normal: 10, skill: 21, name: 'Shadow Sneak' },
  Onix: { normal: 14, skill: 15, name: 'Rock Slide' },
}
const inMine = () => [0, 4, 1].includes(s.map)
function warningHint() {
  const warnings = s.foes
    .filter((e) => e.warn)
    .sort((a, b) => a.remaining - b.remaining)
  const first = warnings[0]
  if (first.remaining > 1)
    return 'Large attack in ' + first.remaining + ' turns'
  if (warnings.some((e) => e.remaining === 1 && e.melee))
    return 'Dodge the marked tiles this turn'
  return 'Move clear of red tiles this turn'
}
function primeSkill(e) {
  const horizontal = e.d === 1 || e.d === 3
  const sideStep = (e.casts || 0) % 2 === 0
  e.casts = (e.casts || 0) + 1
  // Only bosses explicitly tagged majorBoss beyond the mine get a long cast.
  const large = !inMine() && e.majorBoss === true
  e.remaining = large ? 3 : 1
  e.warn = area(p, large || e.n === 'Onix' ? 2 : 1).filter((z) => {
    if (!clear(e, z) || same(z, e)) return false
    if (large) return true
    if (e.n === 'Sableye' && sideStep)
      return Math.abs(z.x - p.x) === Math.abs(z.y - p.y)
    return horizontal === sideStep ? z.y === p.y : z.x === p.x
  })
  if (large) return
  const escapes = dirs
    .map(([dx, dy]) => pos(p.x + dx, p.y + dy))
    .filter(
      (z) =>
        clear(p, z) && ![...s.foes, ...residents()].some((u) => same(z, u)),
    )
  if (escapes.length && escapes.every((z) => e.warn.some((w) => same(w, z))))
    e.warn = e.warn.filter((z) => !same(z, escapes[0]))
}
function enemyTurn(e) {
  if((nativeArt().stuns.get(e)??-1)>=s.turn){delete e.warn;delete e.remaining;delete e.melee;return 0}
  const attacks = enemyAttacks[e.n] ?? { normal: 10, skill: 21, name: 'Slam' }
  const canCast = !!attacks.skill
  if (canCast && e.cd > 0) e.cd--
  // Wind-up and release both consume a turn. Never retarget after committing.
  if (e.warn) {
    if (--e.remaining > 0) return 0
    animate(e, e.melee?'Attack':'Move')
    Music.cue('cast',e.melee?'Strike':attacks.name)
    const hit = e.warn.some((z) => same(z, p)) && (e.melee || clear(e,p))
    const damage = e.melee ? attacks.normal : attacks.skill
    if(e.n==='Onix')CombatFX.emit(e.melee?'Boulder':'Quake',e,e.warn)
    else for (const z of e.warn) effect(z, e.melee ? '#ffbf52' : '#ff765c')
    if (!e.melee) {
      e.cd = 3 + (s.turn % 4)
      logEvent(e.n + ' used ' + attacks.name + (hit ? '' : ' · missed'), 'cast')
    }
    delete e.warn
    delete e.remaining
    delete e.melee
    if(!hit)Music.cue("miss")
    return hit ? damage : 0
  }
  e.d = cardinalFacing(p.x - e.x, p.y - e.y)
  if (canCast && e.cd <= 0 && dist(e, p) <= 5 && clear(e, p)) {
    primeSkill(e);Music.cue("warn",attacks.name)
    logEvent(e.n + ' readies ' + attacks.name, 'cast')
  } else if (dist(e, p) === 1) {
    e.melee = true;Music.cue("warn","Strike")
    e.remaining = 1
    e.warn = [pos(p.x, p.y)]
  } else if (!inMine() || s.turn % 2 === 0) chase(e)
  return 0
}
function endTurn(stance=null) {
  const inBattle=battle()||s.foes.some(awake)
  s.turn++
  for (let e of s.foes) {
    if (!awake(e)) continue
    e.active = true
    const damage = enemyTurn(e)
    if (damage) {
      const hit = braceDamage(Math.max(0, damage - bonus(0)),stance==='brace')
      if(hit&&!Adventure.immune&&e.n==="Onix")CombatFX.emit("contact",p,[p])
      if(!Adventure.immune)p.h -= hit
      Music.impact(!Adventure.immune&&hit,p.h<=0)
      if (hit) {
        effect(p, '#ff9393', '−' + hit)
        if(!Adventure.immune)animate(p,p.h<=0?'KO':'Hurt')
      } else effect(p, '#b6e5ff', 'Blocked')
    }
  }
  if(inBattle&&p.h>0){
    const hero={name:'Tinkaton',hp:p.h,max:p.max,mp:s.mp,capacity:s.maxMP}
    if(autoPackedBerry(hero,10,true)){p.h=hero.hp;s.mp=hero.mp}
  }
  s.mp = Math.min(s.maxMP, s.mp + 1)
  if (p.h <= 0)
    return say([['', 'You fainted. Return to the last safe place.']], () => {
      bind(structuredClone(checkpoint))
      resume()
    })
  refresh()
}
function facing(x, y) {
  return [3, 7, 0, 4, 1, 5, 2, 6][
    (Math.round((Math.atan2(y, x) * 4) / Math.PI) + 8) % 8
  ]
}
function cardinalFacing(x, y) {
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 3 : 1) : y > 0 ? 0 : 2
}
function facePointer(x,y){
  if(Math.hypot(x,y)<=10)return
  const d=facing(x/64,y/55)
  if(mode==='act')Adventure.face(d)
  else p.d=s.dir=d
}
canvas.onpointermove = (e) => {
  if(mode==='act'){
    const r=canvas.getBoundingClientRect()
    return Adventure.point((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  }
  if (mode !== 'play') return
  let r = canvas.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 1152) / r.width + cam.x - X(p),
    y = ((e.clientY - r.top) * 648) / r.height + cam.y - Y(p)
  if (view3d) {
    const point = view3d.unproject(x + X(p) - cam.x, y + Y(p) - cam.y)
    x = point.x - X(p)
    y = point.y - Y(p)
  }
  if(TinkatonMoves.targeted(aim))nativeMoveCursor=[Math.round(p.x+x/64),Math.round(p.y+y/55)]
  facePointer(x,y)
}
canvas.oncontextmenu = (e) => {
  e.preventDefault()
  if(mode==='act'&&Adventure.ready)return Adventure.cancelAim()
  if (mode === 'play') {
    aim = null
    refresh()
  }
}
canvas.onclick = (e) => {
  if(mode==='act'&&Adventure.ready){
    canvas.onpointermove(e)
    if(aim)return strike(aim)
    return Adventure.click()
  }
  if (mode === 'play') {
    canvas.onpointermove(e)
    if (aim) return strike(aim)
    let r = canvas.getBoundingClientRect()
    const u = residents().find((a) =>
      view3d
        ? Math.abs(onMap(a).x - ((e.clientX - r.left) * 1152) / r.width) < 32 &&
          Math.abs(onMap(a).y - 16 - ((e.clientY - r.top) * 648) / r.height) <
            36
        : Math.abs(X(a) - ((e.clientX - r.left) * 1152) / r.width - cam.x) <
            32 &&
          Math.abs(Y(a) - 12 - ((e.clientY - r.top) * 648) / r.height - cam.y) <
            36,
    )
    if (u && far(p, u) <= 1) talk(u)
    else if (u) toast('Move closer to ' + u.n)
  }
}
window.addEventListener('pointerdown', unlock)
overlay.addEventListener('click', (e) => {
  if (mode === 'dialog' && !e.target.closest('button')) next()
})
// Exploration uses a continuous world-space stride. Resolve collision and
// encounter triggers once per crossed tile, independent of OS key repeat.
const held = new Set()
const stride = 135
let walk = null,
  pending
function heading() {
  const x = Number(held.has(3)) - Number(held.has(1))
  const y = Number(held.has(0)) - Number(held.has(2))
  return x || y ? facing(x, y) : null
}
function step() {
  clearTimeout(pending)
  pending = null
  const d = heading()
  if (d !== null && (mode === 'play'||Adventure.ready)) travel(d, performance.now())
}
function stopWalking() {
  clearTimeout(pending)
  pending = null
  held.clear()
  walk = null
}
function townStride(d){
  const town=mode==='play'?s.map===3:['market','mill'].includes(s.act?.area)
  return town&&d>=4&&!battle()?stride*Math.SQRT2:stride
}
function travel(d, time) {
  const duration=townStride(d)
  if(Adventure.ready){
    const moved=Adventure.move(d)
    if(!moved||!Adventure.ready||battle())return stopWalking()
    walk=Adventure.grid?{time:performance.now(),duration:duration+105,grid:true}:{time,duration}
    return
  }
  if(TinkatonMoves.targeted(aim)){
    nativeMoveCursor=(nativeMoveCursor||[p.x,p.y]).map((v,i)=>v+dirs[d][i])
    stopWalking()
    return refresh()
  }
  const from = pos(X(p), Y(p)),
    room = s.room,
    map = s.map
  move(d)
  if (mode !== 'play' || room !== s.room || map !== s.map || battle()) {
    stopWalking()
    return
  }
  if (X(p) === from.x && Y(p) === from.y) {
    walk = null
    return
  }
  walk = { from, time, duration }
}
function walkingFrame(t) {
  if (!walk || mode !== 'play'&&!Adventure.ready) return
  if (battle()) {
    stopWalking()
    return
  }
  // Show one stationary pose before the next held dungeon turn, even on slow frames.
  if(walk.grid&&!walk.settled&&t>=walk.time+stride){
    walk.settled=true
    return
  }
  if (t >= walk.time + walk.duration) {
    if (heading() === null) {
      if(mode==='play')motion.set(p, pos(X(p), Y(p)))
      walk = null
      return
    }
    travel(heading(), walk.grid?t:Math.max(walk.time + walk.duration, t - walk.duration + 1))
  }
  if (walk && mode==='play') {
    const k = Math.min(1,Math.max(0, (t - walk.time) / walk.duration))
    walk.progress=k
    motion.set(
      p,
      pos(
        walk.from.x + (X(p) - walk.from.x) * k-(p.swap?(Y(p)-walk.from.y)*1.35*k*(1-k):0),
        walk.from.y + (Y(p) - walk.from.y) * k+(p.swap?(X(p)-walk.from.x)*1.35*k*(1-k):0),
      ),
    )
  }
}
window.onkeyup = (e) => {
  const d = 'sawd'.indexOf(e.key.toLowerCase())
  if (!held.has(d)) return
  if (pending) step()
  held.delete(d)
}
window.onblur = stopWalking
document.addEventListener('visibilitychange', stopWalking)
window.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  unlock()
  const k = e.key.toLowerCase(),
    ok = k === ' ' || k === 'enter'
  if (ok || k.startsWith('arrow')) e.preventDefault()
  if(e.repeat&&k==='tab'&&mode==='play'&&NativeParty.active())e.preventDefault()
  if (e.repeat) return
  if (mode === 'title') {
    let buttons = [...overlay.querySelectorAll('button')],
      b = overlay.querySelector('nav .active') || buttons[0]
    if (ok) b?.click()
    if (['arrowup', 'arrowdown', 'w', 's'].includes(k))
      buttons[
        (buttons.indexOf(b) + (['arrowup', 'w'].includes(k) ? -1 : 1) + buttons.length) % buttons.length
      ].focus({preventScroll:true})
    return
  }
  if (mode === 'dialog') {
    if (ok || k === 'f') next()
    return
  }

  if (mode !== 'play'&&!Adventure.ready) {
    if(mode==='inventory'&&k==='escape'&&overlay.querySelector('.pickerBack')){overlay.querySelector('.pickerBack').click();return}
    if(mode==='inventory'&&k.startsWith('arrow')){
      const list=[...overlay.querySelectorAll(k==='arrowleft'||k==='arrowright'?'[data-inventory-tab]':'button:enabled')].filter(b=>!b.closest('[hidden]'))
      if(list.length)list[(list.indexOf(document.activeElement)+(k==='arrowleft'||k==='arrowup'?-1:1)+list.length)%list.length].focus()
      return
    }
    if (mode === 'pause' && ['arrowup', 'arrowdown', 'w', 's'].includes(k)) {
      const set = [...overlay.querySelectorAll('button')]
      const d = k === 'w' || k === 'arrowup' ? -1 : 1
      set[
        (set.indexOf(document.activeElement) + d + set.length) % set.length
      ].focus()
      return
    }
    if (
      k === 'escape' ||
      (mode === 'forge' && k === 'e') ||
      (mode === 'inventory' && k === 'i')
    )
      s ? resume() : home()
    else if (ok && e.target.tagName === 'BUTTON') e.target.click()
    return
  }
  
  if(k==='enter'&&e.target.closest?.('.command-dock button')){e.preventDefault();e.target.closest('button').click();return}
  if(k==='tab'&&NativeParty.active()){e.preventDefault();NativeParty.switchLead();return}
  if (k === 'escape') {
    pause()
  } else if (k === 'i') inventory()
  else if (k === 'e') openHammer()
  else if (Adventure.ready && k==='enter') Adventure.confirm()
  else if (Adventure.ready && k==='f') Adventure.interact()
  else if (Adventure.ready && k==='shift') Adventure.team()
  else if (!Adventure.ready&&(k === 'f' || k === 'enter') && door()) crossDoor()
  else if (k === 'f' || (k === 'enter' && nearby() && !aim)) talk()
  else if (k === 'q') waitTurn()
  else if (k === ' ') strike(0)
  else if (/^[1-4]$/.test(k)) {const id=(Adventure.ready?Adventure.hotkeys():moves())[+k-1];if(id)target(id)}
  else if (k === 'enter' && aim) strike(aim)
  else if (k.length === 1 && 'sawd'.includes(k)) {
    const d = 'sawd'.indexOf(k)
    const continuing = walk && held.size
    held.add(d)
    if (continuing) return
    // A short chord window resolves two perpendicular presses as one turn.
    if (held.size > 1) step()
    else pending = setTimeout(step, 55)
  }
}
function init() {
  let request = indexedDB.open('fragments-of-memory', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('saves')
  request.onsuccess = () => {
    db = request.result
    let tx = db.transaction('saves')
    for (let i = 0; i < 3; i++)
      tx.objectStore('saves').get(i).onsuccess = (e) =>
        (slots[i] = e.target.result)
    tx.oncomplete = home
  }
  request.onerror = home
}
window.addEventListener('DOMContentLoaded',()=>{
 try {init()} catch {home()}
})
