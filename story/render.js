const g = canvas.getContext('2d', { alpha: true }),
  cam = { x: 0, y: 0 },
  X = (u) => 64 * u.x + 32,
  Y = (u) => rowY(u.y)
// Keep the extra pedestrian row without stretching the painted waterfront.
// Three shorter steps cover the two original rows between shopfront and quay.
function rowY(y) {
  const offset =
    s?.map === 3 && !s.room ? Math.min(1, Math.max(0, (y - 29) / 3)) : 0
  return 55 * (y - offset) + 20
}
function tileRow(y,continuous=false) {
  let row = (y - 20) / 55
  if (s.map === 3 && !s.room) row += Math.max(0, Math.min(1, (row - 29) / 2))
  return continuous?row:Math.round(row)
}
const image = (file) => {
  let im = new Image()
  im.src = 'story/' + file
  return im
}
const maps=[],frames={}
function localImage(bank,key,file){
  if(bank===frames&&key.startsWith('Tinkaton')){
    const looks=new Map()
    Object.defineProperty(bank,key,{get(){
      const path=hammerFile(key.slice(8))
      if(!looks.has(path))looks.set(path,image(path.slice(6)))
      return looks.get(path)
    }})
    return
  }
  let cached
  Object.defineProperty(bank,key,{get:()=>cached??=image(file)})
}
names.forEach((_,i)=>localImage(maps,i,i+'.webp'))
for(const n in cast)for(const a in cast[n])localImage(frames,n+a,n+a+'.png')
let lastMap = -1,
  previous = 0
const motion = new WeakMap()
function coords(u, delta) {
  if(u.follower){
    const k=walk?.from&&u.origin?walk.progress??0:1
    if(k===1)return pos(X(u),Y(u))
    const dx=X(u)-X(u.origin),dy=Y(u)-Y(u.origin),bend=u.swap?1.35*k*(1-k):0
    return pos(X(u.origin)+dx*k-dy*bend,Y(u.origin)+dy*k+dx*bend)
  }
  if (u === p && walk && motion.has(p)) return motion.get(p)
  let q = motion.get(u) || pos(X(u), Y(u))
  q.x += (X(u) - q.x) * delta
  q.y += (Y(u) - q.y) * delta
  motion.set(u, q)
  return q
}
function glow(x, y, r, color) {
  let gradient = g.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = gradient
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
function text(t, x, y, c = '#fff0ce', size = 19) {
  g.font = Math.round(size * 1.28) + 'px Jersey15,monospace'
  g.textAlign = 'center'
  g.lineWidth = 4
  g.strokeStyle = '#150e20'
  g.strokeText(t, x, y)
  g.fillStyle = c
  g.fillText(t, x, y)
}
// Each row is an inclusive span of a hand-drawn, right-leaning spark.
// Its middle row stays horizontal. The number has no skew or rotation.
const sparkRows=[[9,9],[8,8],[8,8],[7,8],[5,8],[4,9],[0,12],[3,8],[4,7],[4,5],[4,4],[4,4],[3,3]]
function drawDamage(label,x,y){
  const first=!label.frames
  label.frames=(label.frames||0)+1
  g.save()
  text(String(label.amount),Math.round(x),Math.round(y),'#fff0ba',27)
  if(label.critical){
    const left=Math.round(x-g.measureText(String(label.amount)).width/2-33)
    const top=Math.round(y-24)
    for(const pad of [2,0]){
      g.fillStyle=pad?'#301b29':first?'#ffffff':'#ffb751'
      sparkRows.forEach(([a,b],i)=>g.fillRect(left+a*2-pad,top+i*2-pad,(b-a+1)*2+2*pad,2+2*pad))
    }
    if(!first){
      g.fillStyle='#fff6c1'
      g.fillRect(left+12,top+8,4,4)
      g.fillRect(left+8,top+10,8,6)
      g.fillRect(left+6,top+12,12,2)
      g.fillRect(left+10,top+16,2,2)
    }
  }
  g.restore()
}
function drawTalkMarker(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return
 x=Math.round(x);y=Math.round(y)
 g.save()
 g.globalAlpha=1
 g.fillStyle='#211727'
 g.fillRect(x-6,y-1,12,3);g.fillRect(x-4,y+2,8,3);g.fillRect(x-2,y+5,4,2)
 g.fillStyle='#ffd587'
 g.fillRect(x-5,y,10,2);g.fillRect(x-3,y+2,6,2);g.fillRect(x-1,y+4,2,2)
 g.restore()
}
let view3d
function onMap(z) {
  return view3d ? view3d.project(X(z), Y(z)) : pos(X(z), Y(z))
}
// Ordinary lines only. Use the rendered actor rather than the destination cell.
function floorLine(x,y,cx,cy,project){
  let opacity=1
  if(settings.grid!=='Always On'){
    const d2=(x-cx)**2+(y-cy)**2
    if(d2>=49)return
    if(d2>9){
      const t=(7-Math.sqrt(d2))/4
      opacity=t*t*(3-2*t)
    }
  }
  const saved=g.globalAlpha
  g.globalAlpha=saved*opacity
  tile(pos(x,y),'#0d10230c','#f7eedd30',project)
  g.globalAlpha=saved
}
function tile(z, c, edge, projectField) {
  if (view3d||projectField) {
    g.save()
    g.globalAlpha *= 0.76
    const upper = (Y(z) + rowY(z.y - 1)) / 2 + 1,
      lower = (Y(z) + rowY(z.y + 1)) / 2 - 1
    g.beginPath()
    for (const [x, y] of [
      [-31, upper],
      [31, upper],
      [31, lower],
      [-31, lower],
    ]) {
      const pt = projectField ? projectField(z.x+x/64,z.y+(y-Y(z))/55) : view3d.project(X(z) + x, y)
      g.lineTo(pt.x, pt.y)
    }
    g.closePath()
    g.fillStyle = c
    g.fill()
    g.strokeStyle = edge
    g.lineWidth = 1.5
    g.stroke()
    g.restore()
    return
  }
  let x = X(z) - 31,
    y = (Y(z) + rowY(z.y - 1)) / 2 + 1.5,
    h = (rowY(z.y + 1) - rowY(z.y - 1)) / 2 - 3
  g.fillStyle = c
  g.fillRect(x, y, 62, h)
  g.strokeStyle = edge
  g.lineWidth = 2
  g.strokeRect(x, y, 62, h)
}
// March rays through the collision grid, clipping the moving light to solid tiles.
function illuminate(q, t) {
  g.save()
  g.beginPath()
  for (let i = 0; i < 112; i++) {
    let a = (i * Math.PI) / 56,
      dx = Math.cos(a),
      dy = Math.sin(a),
      r = 10
    for (; r < 215; r += 8)
      if (
        !floor(
          Math.floor((q.x + r * dx) / 64),
          Math.round((q.y + r * dy - 20) / 55),
        )
      )
        break
    g.lineTo(q.x + r * dx, q.y + r * dy)
  }
  g.closePath()
  g.clip()
  g.globalCompositeOperation = 'screen'
  glow(q.x, q.y, 200 + 6 * Math.sin(t * 0.003), '#ffba6d46')
  g.restore()
}
// Gameplay directions are S W N E SW NW NE SE. PMD sheets start south and turn southeast.
const spriteRow=d=>[0,6,4,2,7,5,3,1][d]??0
const actionTicks={Walk:10,Attack:19,Hurt:9}
function spriteFrame(d,a,dt,t,x,continuous){
  const total=d.reduce((sum,v)=>sum+v,0)
  let tick=continuous?(t*.085)%total:a==='Idle'?((t*.06+x*3)%total+total)%total:Math.min(total-.01,dt*total/actionTicks[a])
  let f=0
  while(f<d.length-1&&tick>=d[f])tick-=d[f++]
  return f
}
// Rendering-only state. Dead units leave the turn and collision lists at once.
let coreTracks=new WeakMap(),coreDeaths=new WeakMap()
const departing=new Set()
function clearCoreArt(){coreTracks=new WeakMap();coreDeaths=new WeakMap();departing.clear()}
function queueCoreArt(u,key){
 const clips=combatArt.moves(u.n,key).map(k=>combatArt.request(u.n,k)).filter(Boolean)
 if(key==='KO'&&u!==p){
  departing.add(u);coreDeaths.set(u,{start:performance.now(),authored:clips.some(c=>c.key==='Faint'),hold:null})
 }
 if(!clips.length)return
 const q=coreTracks.get(u)||[]
 if(key==='KO'){q.length=0}
 else if(q.some(c=>c.ko))return
 const steps=clips.map(c=>({c,ko:key==='KO',dir:u.d,age:0,last:null}))
 if(key==='Hurt')q.unshift(...steps)
 else q.push(...steps)
 if(q.length>5)q.length=5
 coreTracks.set(u,q)
}
function sampleCoreArt(u,t){
 const q=coreTracks.get(u)
 while(q?.length){
  const part=q[0],{c}=part,ms=combatArt.duration(c.key)
  if(!c.im.complete)return null
  if(!c.im.naturalWidth){q.shift();continue}
  if(part.last!=null)part.age+=Math.min(ms*.46,Math.max(0,t-part.last))
  part.last=t
  if(part.age>=ms){q.shift();continue}
  return {c,dir:part.dir,col:combatArt.frame(c.ticks,part.age/ms)}
 }
 return null
}
// Same alpha-cel and sole anchor as WebGL, for the Canvas fallback.
const fallbackShadows=new WeakMap()
function castCanvasShadow({im,f,row,w,h,x,y,scale,sun,owner}){
 let bank=fallbackShadows.get(im)
 if(!bank){bank=new Map();fallbackShadows.set(im,bank)}
 const key=[f,row,w,h].join(':')
 if(!bank.has(key)){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.drawImage(im,f*w,row*h,w,h,0,0,w,h)
  const data=c.getImageData(0,0,w,h).data
  let bottom=-1,centre=0,count=0
  for(let j=h-1;j>=0&&bottom<0;j--)for(let i=0;i<w;i++){
   if(data[(j*w+i)*4+3]<96)continue
   bottom=j;centre+=i+.5;count++
  }
  c.globalCompositeOperation='source-in';c.fillStyle='#120d22';c.fillRect(0,0,w,h)
  bank.set(key,bottom<0?null:{canvas,sole:centre/count,heel:bottom+.86})
 }
 const cel=bank.get(key)
 if(!cel)return
 const fx=x+(cel.sole-w/2)*scale,fy=y-2+(cel.heel-h/2)*scale
 const outdoor=outdoors[s.map]
 const dark=!outdoor&&!s.room
 const lightX=s.room?576:dark?coords(p,0).x:outdoor.width*.22
 const lightY=s.room?169:dark?coords(p,0).y-23:-150
 const dx=fx-lightX,dy=fy-lightY,d=Math.max(40,Math.hypot(dx,dy))
 const awayX=dx/d*.74,awayY=dy/d*.48
 let reach=1
 for(let k=1;k<=5;k++)if(!floor(Math.floor((fx+awayX*10*k)/64),tileRow(fy+awayY*10*k))){reach=k/5;break}
 g.save();g.translate(fx,fy)
 // Source pixels above the support point travel away from this source.
 g.transform(1,0,-awayX*reach,-awayY*reach,0,0)
 g.globalAlpha=outdoor?.31+sun*.31:dark&&owner?.39:.55
 g.imageSmoothingEnabled=false
 g.drawImage(cel.canvas,-cel.sole*scale,-cel.heel*scale,w*scale,h*scale)
 g.restore()
}
function actor(u, t, delta, collect = false) {
  let a = u.a || 'Idle',
    dt = (t - u.start) * 0.06
  if (!u.start || dt < 0 || dt > (actionTicks[a] || 0))
    a = 'Idle'
  if (u === p && walk) a = 'Walk'
  if(u.follower)a=walk?.from&&u.origin?'Walk':'Idle'
  let native=sampleCoreArt(u,t)
  const death=coreDeaths.get(u),pose=death&&combatArt.faintPose(Math.max(0,t-death.start),death.authored)
  if(pose?.done){departing.delete(u);coreDeaths.delete(u);return}
  if(death){if(native)death.hold=native;else native=death.hold}
  const quiet=pose&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const opacity=pose?.opacity??1,tilt=quiet?0:(pose?.turn??0)*((u.d===2||u.d===3)?-1:1),sink=quiet?0:pose?.sink??0
  const identity=u===p?NativeParty.look():u.n
  const name=identity==='Aegislash'&&s.act?.blade?'Aegislash/Blade':identity
  const baked=cast[name]?.[a]
  const c=baked||native?null:combatArt.request(name,a)||combatArt.request(name,'Idle')
  if(!baked&&!c&&!native)return
  let [w,h,d]=baked||(c?[c.w,c.h,c.ticks]:[native.c.w,native.c.h,native.c.ticks]),
    im=baked?frames[name+a]:c?.im
  if(c?.key==='Idle')a='Idle'
  if(native){
   const c=native.c
   im=c.im;w=c.w;h=c.h;a=c.key
  }
  if (!im?.naturalWidth) return
  const f=native?native.col:spriteFrame(d,a,dt,t,u.x,(u===p||u.follower)&&walk)
  let q = coords(u, delta), x=Math.round(q.x), y=Math.round(q.y)
  const row=im.height>=8*h?spriteRow(native?.dir??u.d):0
  if (collect) return { u, species:name, x, y, w, h, im, f, row, opacity,tilt,sink,hurt: a === 'Hurt', hostile:s.foes.includes(u)||departing.has(u) }
  if (y < cam.y - 100 || y > cam.y + 768) return
  if (x < cam.x - 100 || x > cam.x + 1252) return
  const scale=h>=80?1.25:h<=36?1.9:1.6
  const blit = (src = im) =>
    g.drawImage(
      src,
      f * w,
      row * h,
      w,
      h,
      (-w * scale) / 2,
      (-h * scale) / 2,
      w * scale,
      h * scale,
    )
  const sun = outdoors[s.map] ? sunlightAt(x, y) : 0
  if(opacity>.45)castCanvasShadow({im,f,row,w,h,x,y,scale:outdoors[s.map]?2:scale,sun,owner:u===p})
  g.save()
  g.translate(x, y - 2 + sink)
  g.rotate(tilt);g.globalAlpha*=opacity
  g.imageSmoothingEnabled = false
  // Reuse lit frames across walks through similar pools of sunlight.
  if (outdoors[s.map]) {
    const band = Math.round(sun * 4)
    const key = ((row * im.width) / w + f) * 5 + band
    im.lit ??= new Map()
    if (!im.lit.has(key)) {
      const sprite = document.createElement('canvas')
      sprite.width = w * 2 + 16
      sprite.height = h * 2 + 16
      const b = sprite.getContext('2d', { willReadFrequently: true })
      b.imageSmoothingEnabled = false
      b.filter =
        'saturate(.78) sepia(.13) brightness(' + (0.83 + band * 0.1025) + ')'
      b.shadowBlur = 6
      b.shadowColor = 'rgba(255,204,130,' + band * 0.12 + ')'
      b.shadowOffsetX = 1
      b.shadowOffsetY = -2
      b.drawImage(im, f * w, row * h, w, h, 8, 8, w * 2, h * 2)
      im.lit.set(key, sprite)
    }
    if (u === p && s.map === 3) {
      // Keep just the occluded portion visible as a pale locator silhouette.
      townDepth.locator = () => {
        g.save()
        g.scale(1254 / outdoors[3].width, 1254 / outdoors[3].height)
        g.translate(x, y - 2)
        g.globalAlpha = 0.48
        g.filter = 'brightness(0) invert(1) sepia(.5)'
        blit()
        g.restore()
      }
    }
    g.drawImage(im.lit.get(key), -w - 8, -h - 8)
  } else {
    if (a === 'Hurt') g.filter = 'brightness(1.7)'
    blit()
  }
  g.restore()
  if(!death)actorLabel(u, x, y)
}
function actorLabel(u, x, y, heading=s.dir) {
  if(u.follower)return // The party HUD already names companions.
  if (u === p) {
    const [dx, dy] = dirs[heading]
    g.save()
    g.translate(x + dx * 34, y + dy * (view3d && dy < 0 ? 51 : 29))
    g.rotate(Math.atan2(dy, dx))
    g.beginPath()
    g.moveTo(8, 0)
    g.lineTo(-4, -7)
    g.lineTo(-4, 7)
    g.closePath()
    g.strokeStyle = '#47253d'
    g.lineWidth = 3
    g.stroke()
    g.fillStyle = '#ffdd89'
    g.fill()
    g.restore()
  } else if (u.max > 1) {
    let top = y - (u.n === 'Onix' ? 86 : 54)
    g.fillStyle = '#161126'
    g.fillRect(x - 30, top, 60, 8)
    g.fillStyle = '#fa6764'
    g.fillRect(x - 28, top + 2, (56 * u.h) / u.max, 4)
    text(u.n + (u.active ? ' ' + u.h : ''), x, top - 6, '#fff1cd', 16)
  } else if (far(p, u) < 3 || ['Audino', 'Carbink', 'Torkoal'].includes(u.n))
    text(u.n, x, y - 46, '#ffe5a3', 17)
}
// Cache the lens blur and a small irradiance map once. Only the blend
// between the soft and sharp planes follows the camera.
function outdoorLight(im, t, W, H) {
  if (!im.lens) {
    const soft = document.createElement('canvas')
    soft.width = im.width
    soft.height = im.height
    const b = soft.getContext('2d', { willReadFrequently: true })
    b.filter = 'blur(2.8px)'
    b.drawImage(im, 0, 0)
    im.lens = soft
    const probe = document.createElement('canvas')
    probe.width = 78
    probe.height = 90
    const l = probe.getContext('2d')
    l.imageSmoothingQuality = 'high'
    l.drawImage(im, 0, 0, 78, 90)
    // Browsers may restrict sampling when launched directly from disk.
    try {
      im.light = l.getImageData(0, 0, 78, 90).data
    } catch (error) {
      if (error.name !== 'SecurityError') throw error
    }
  }
  g.save()
  const cy = Math.round(cam.y)
  for (let i = 0; i < 150; i += 5) {
    for (const near of [false, true]) {
      let y = cy + (near ? 643 - i : i)
      g.globalAlpha = (near ? 0.96 : 0.72) * (1 - i / 150) ** 2
      let x = Math.round(cam.x)
      g.drawImage(im.lens, x / 2, y / 2, 576, 2.5, x, y, 1152, 5)
    }
  }
  g.globalAlpha = 1
  if (s.map === 2) {
    g.globalCompositeOperation = 'screen'
    for (const x of [67, 287])
      glow(x, 422, 72 + Math.sin(t / 260) * 4, '#ffad4850')
    g.restore()
    return
  }
  g.scale(W / 1254, H / 1254)
  g.globalCompositeOperation = 'screen'
  // Lights anchored to the lamp glass, windows, forge and water.
  for (const [x, y, r] of [
    [545, 99, 33],
    [710, 99, 33],
    [143, 501, 39],
    [1118, 493, 37],
    [355, 517, 57],
    [528, 850, 43],
    [723, 850, 43],
    [523, 1057, 35],
    [730, 1057, 35],
    [271, 696, 25],
    [1011, 779, 30],
    [394, 300, 22],
    [230, 157, 19],
    [305, 157, 19],
    [376, 157, 19],
  ]) {
    glow(x, y, r * (1 + 0.06 * Math.sin(t * 0.005 + x)), '#ff9f485f')
    glow(x, y, r * 0.38, '#ffe2aa78')
  }
  for (let i = 0; i < 95; i++) {
    const x = 150 + ((i * 317) % 927) + Math.sin(t / 790 + i) * 3
    if (x > 491 && x < 765) continue
    g.globalAlpha = 0.38 + 0.35 * Math.sin(t * 0.004 + i * 7)
    g.fillStyle = x < 420 || x > 851 ? '#ffe4aa' : '#bad8d8'
    g.fillRect(x, 961 + ((i * 13) % 133), 2 + (i % 7), 1)
  }
  for (let i = 0; i < 32; i++) {
    let h = (t * 0.037 + i * 5) % 33
    g.fillStyle = '#daefff'
    g.globalAlpha = 0.48
    g.fillRect(627 + Math.sin(i * 6.9) * (20 + h * 0.37), 482 + h, 1, 3)
  }
  g.restore()
}
function sunlightAt(x, y) {
  if (s.room)
    return s.room === 'inn'
      ? Math.max(0.28, 1 - Math.hypot(x - 576, y - 255) / 520)
      : 0.68
  const light = maps[s.map].pixel?.light
  if (!light) return 0.5
  const { width, height } = outdoors[s.map]
  const j =
    (Math.floor((y * 90) / height) * 78 + Math.floor((x * 78) / width)) * 4
  return Math.min(1, (light[j] + light[j + 1]) / 310)
}

function landscape(im, q, t, W, H) {
  // Sample the outdoor maps at sprite resolution once, then present at 2x.
  if (outdoors[s.map]) {
    if (!im.pixel) {
      const layer = document.createElement('canvas')
      const pixelSize = 2
      layer.width = W / pixelSize
      layer.height = H / pixelSize
      const b = layer.getContext('2d')
      b.imageSmoothingQuality = 'high'
      if (s.map === 3) b.imageSmoothingEnabled = false
      b.drawImage(im, 0, 0, layer.width, layer.height)
      im.pixel = layer
    }
    im = im.pixel
  }
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(im, 0, 0, W, H)
  g.restore()
  if (outdoors[s.map]) return outdoorLight(im, t, W, H)
  // Cache soft focus once per scene; feather it over the distant edge.
  if (!im.soft) {
    let layer = document.createElement('canvas')
    layer.width = W
    layer.height = 180
    let b = layer.getContext('2d')
    b.filter = 'blur(3px)'
    b.drawImage(im, -3, -3, W + 6, H + 6)
    b.filter = 'none'
    b.globalCompositeOperation = 'destination-in'
    let m = b.createLinearGradient(0, 25, 0, 180)
    m.addColorStop(0, '#000')
    m.addColorStop(1, '#0000')
    b.fillStyle = m
    b.fillRect(0, 0, W, 180)
    im.soft = layer
  }
  g.drawImage(im.soft, 0, 0)
  if ([0, 1, 4].includes(s.map)) {
    g.fillStyle = '#08082747'
    g.fillRect(0, 0, W, H)
    illuminate(q, t)
  }
  g.save()
  g.globalCompositeOperation = 'screen'
  for (const light of [
    [1340],
    [760],
    [520, 1820, 3370],
    [480, 1510, 2690],
    [316],
  ][s.map]) {
    let angle = s.map === 4 ? 0.47 : -0.64
    for (let i = 0; i < 6; i++) {
      let x = light + Math.sin(i * 21) * 125
      let gradient = g.createLinearGradient(0, 0, 0, 570)
      gradient.addColorStop(0, '#ffe7b72a')
      gradient.addColorStop(1, '#fff5d900')
      g.fillStyle = gradient
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + 15 + i * 3, 0)
      g.lineTo(x + 570 * angle + 115, 570)
      g.lineTo(x + 570 * angle - 30, 570)
      g.fill()
    }
    glow(light, 120, 340, '#ffcf8422')
  }
  for (let i = 0; i < 64; i++) {
    let x = (i * 913.4 + t * 0.012) % W,
      y = (i * 219.9 + H - ((t * 0.016) % H)) % H
    g.globalAlpha = 0.5 + 0.45 * Math.sin(t * 0.002 + i)
    glow(x, y, 4, '#ffe6a6dc')
  }
  g.restore()
}
const foliage = document.createElement('canvas')
foliage.width = 320
foliage.height = 230
{
  const b = foliage.getContext('2d')
  b.filter = 'blur(4px)'
  for (let i = 0; i < 30; i++) {
    const x = 10 + ((i * 131) % 285),
      y = 24 + x * 0.51 + ((i * 43) % 68)
    b.strokeStyle = '#3d5328'
    b.lineWidth = 5
    b.beginPath()
    b.moveTo(x - 40, 235)
    b.lineTo(x, y)
    b.stroke()
    for (let j = 0; j < 5; j++) {
      b.fillStyle = ['#172e26', '#476124', '#768b35', '#b0b354'][i % 4]
      b.beginPath()
      b.ellipse(
        x - 8 * j + (j % 2 ? 10 : -10),
        y + j * 21,
        9,
        23,
        j % 2 ? 0.93 : -0.61,
        0,
        7,
      )
      b.fill()
    }
    if (i % 4 === 1) {
      b.fillStyle = i % 3 ? '#fffad1' : '#efaece'
      for (let j = 0; j < 5; j++) {
        b.beginPath()
        b.arc(
          x + Math.sin(j * 1.257) * 11,
          y + Math.cos(j * 1.257) * 11,
          9,
          0,
          7,
        )
        b.fill()
      }
      b.fillStyle = '#ffc254'
      b.fillRect(x - 6, y - 6, 12, 12)
    }
  }
}
// Outlines in the village painting's 1254px coordinate system. The last
// solid row determines when the player passes in front of the object.
const scenery = [
  [
    12,
    'M101 346V129L166 72V44H199V68H356V43H387V67L416 68L461 123V183H495L506 206L500 260H459L452 293H506V347H460V365H108Z',
  ],
  [
    20,
    'M89 577V464L108 449L113 421L164 394H207V386H231V394H338V375H372V393L399 414L398 475V564L331 572L327 577Z',
  ],
  [
    20,
    'M864 572L857 532L867 523V425L898 397L961 413L1050 413L1078 395L1156 425V522L1086 531L1094 544L1087 572L1059 579H1031L1026 563H978V575H932V566H891V572Z',
  ],
  [
    29,
    'M97 835V710L111 646L161 604H243V593H267V605H350L395 642V674L434 690L428 756H392V832Z',
  ],
  [29, 'M816 832V684L860 666V607H889V617H1107L1146 655L1150 837Z'],
  [
    20,
    'M530 564L530 472L550 455L576 471L611 464L619 426L636 425L642 465L680 473L701 454L724 465V567L696 586H555Z',
    true,
  ],
].map(([row, path, post]) => ({ row, path: new Path2D(path), post }))

// Silhouettes in the painting's 1254-unit coordinate space. Each origin
// is the foot of the prop, so depth changes continuously between tiles.
const bollard = new Path2D('M-6 0V-4L-4 -6V-24A6 6 0 1 1 4 -24V-6L6 -4V0Z')
const bridgeLamp = new Path2D(
  'M-18 0V-26H-4V-27L-9 -29L-10 -46L-12 -48V-51L-4 -56L-3 -59Q0 -66 3 -59L4 -56L12 -51V-48L10 -46L9 -29L4 -27V-26H18V0Z',
)
const streetLamp = new Path2D(
  'M-9 0V-7L-6 -11V-27L-4 -32L-3 -72L-8 -77L-9 -92L-11 -95L-3 -101L-2 -107H2L3 -101L11 -95L9 -92L8 -77L3 -72L4 -32L6 -27V-11L9 -7V0Z',
)
const gateLamp = new Path2D(
  'M-12 0V-8L-8 -12V-33L-5 -40L-3 -144Q-2 -166 14 -165L17 -170L20 -165L28 -155L24 -141L18 -135V-129H15V-135L8 -141L6 -155L12 -162Q3 -162 3 -145V-123H37V-120H30V-78L20 -62L10 -78V-120H3L5 -40L8 -33V-12L12 -8V0Z',
)
const villageProps = [
  ...[82, 181, 288, 385, 488, 785, 876, 980, 1078, 1176].map((x) => [
    x,
    886,
    bollard,
  ]),
  ...[531, 723].flatMap((x) => [
    [x, 381, bollard],
    [x, 724, bollard],
  ]),
  ...[477, 780].flatMap((x) => [
    [x, 414, bollard],
    [x, 667, bollard],
  ]),
  [412, 578, bollard],
  [848, 578, bollard],
  [530, 886, bridgeLamp],
  [722, 886, bridgeLamp],
  [526, 1089, bridgeLamp],
  [728, 1089, bridgeLamp],
  [143, 593, streetLamp],
  [1118, 582, streetLamp],
  [529, 235, gateLamp],
  [726, 235, gateLamp, -1],
]
function drawVillageProps(q) {
  const sx = outdoors[3].width / 1254,
    sy = outdoors[3].height / 1254
  const feet = (q.y + 14) / sy
  const mask = new Path2D()
  let overlap = false
  for (const [x, y, path, flip = 1] of villageProps) {
    if (feet > y || y - feet > 210 || Math.abs(q.x / sx - x) > 95) continue
    mask.addPath(path, new DOMMatrix([flip, 0, 0, 1, x, y]))
    overlap = true
  }
  if (!overlap) return
  g.save()
  g.scale(sx, sy)
  g.clip(mask)
  g.imageSmoothingEnabled = false
  g.drawImage(maps[3].pixel, 0, 0, 1254, 1254)
  g.restore()
}

// A second plane of cobblestones runs beneath the lifted buildings.
// Only reveal the part around the player, with a feathered edge.
function townDepth(q, foreground) {
  const im = maps[3].pixel
  const { width, height } = outdoors[3]
  const sx = width / 1254,
    sy = height / 1254
  const x = q.x / sx,
    y = q.y / sy
  g.save()
  g.scale(sx, sy)
  g.imageSmoothingEnabled = false
  for (const { row, path, post } of scenery) {
    // The two storefronts end behind the walkable posts on row 20.
    if (!post && row === 20 && q.y >= rowY(row) - 1) continue
    if (q.y > Y({ y: row }) + 19 || (!foreground && post)) continue
    // Ignore layers that don't intersect the player's sprite or hammer.
    if (
      ![-35, 0, 35].some((a) =>
        [-55, -22, 6].some((b) =>
          g.isPointInPath(
            path,
            (x + a) * sx - Math.round(cam.x),
            (y + b) * sy - Math.round(cam.y),
          ),
        ),
      )
    )
      continue
    g.save()
    g.clip(path)
    if (post) {
      g.drawImage(im, 0, 0, 1254, 1254)
    } else {
      const layer = (townDepth.layer ??= Object.assign(
        document.createElement('canvas'),
        { width: 192, height: 192 },
      ))
      const c = layer.getContext('2d')
      c.clearRect(0, 0, 192, 192)
      c.imageSmoothingEnabled = false
      const left = Math.round(x) - 96,
        top = Math.round(y) - 106
      if (foreground) {
        c.drawImage(im, -left, -top, 1254, 1254)
      } else {
        // Repeat a clear patch of the square in world space.
        for (let a = -(left % 64); a < 192; a += 64)
          for (let b = -(top % 64); b < 192; b += 64)
            c.drawImage(im, 586, 320, 64, 64, a, b, 64, 64)
        c.fillStyle = '#13112882'
        c.fillRect(0, 0, 192, 192)
      }
      c.globalCompositeOperation = 'destination-in'
      const mask = c.createRadialGradient(96, 96, 44, 96, 96, 92)
      mask.addColorStop(0, foreground ? '#000a' : '#000')
      mask.addColorStop(1, foreground ? '#000' : '#0000')
      c.fillStyle = mask
      c.fillRect(0, 0, 192, 192)
      c.globalCompositeOperation = 'source-over'
      g.drawImage(layer, left, top)
      if (foreground) townDepth.locator?.()
    }
    g.restore()
  }
  g.restore()
}

const rooms = image('rooms.webp')
const still = matchMedia('(prefers-reduced-motion: reduce)')
function morning(t) {
  const layer = $('#morning')
  if (!layer || still.matches) return
  const b = layer.getContext('2d')
  b.clearRect(0, 0, 1152, 648)
  b.save()
  b.scale(1152 / 680, 648 / 383)
  b.globalCompositeOperation = 'screen'
  const sun = b.createRadialGradient(378, 151, 2, 378, 151, 102)
  sun.addColorStop(0, '#ffefb9ba')
  sun.addColorStop(1, '#ffc97a00')
  b.fillStyle = sun
  b.globalAlpha = 0.53 + 0.23 * Math.sin(t / 1740)
  b.fillRect(270, 45, 220, 212)
  for (let i = 0; i < 7; i++) {
    const dx = (i - 3) * 22 + 12 * Math.sin(t / 3900 + i)
    const beam = b.createLinearGradient(378, 151, 378 + dx, 251)
    beam.addColorStop(0, '#ffe6a260')
    beam.addColorStop(1, '#ffefb000')
    b.fillStyle = beam
    b.beginPath()
    b.moveTo(377, 150)
    b.lineTo(368 + dx, 259)
    b.lineTo(390 + dx, 259)
    b.fill()
  }
  // Moving reflections stay inside the river banks.
  for (let i = 0; i < 56; i++) {
    const y = 277 + i * 0.88
    const x =
      349 + Math.sin(i * 23.2) * (6 + i * 0.42) + Math.sin(t / 900 + i) * 2
    b.globalAlpha = Math.max(0, Math.sin(t / 440 + i * 1.43)) * 0.8
    b.fillStyle = '#fff6be'
    b.fillRect(x, y, 1 + (i % 6), 0.8)
  }
  for (const [x, y] of [
    [169, 208],
    [230, 203],
    [265, 219],
  ]) {
    for (let i = 0; i < 10; i++) {
      const k = (t / 5600 + i / 10) % 1
      b.globalAlpha = 0.19 * Math.sin(k * Math.PI)
      b.fillStyle = '#ebecf4'
      b.beginPath()
      b.arc(
        x + 14 * k + 2 * Math.sin(i + t / 820),
        y - 31 * k,
        1 + 5 * k,
        0,
        Math.PI * 2,
      )
      b.fill()
    }
  }
  for (let i = 0; i < 41; i++) {
    const k = (t / (9200 + i * 144) + i * 0.23) % 1
    b.globalAlpha = 0.84 * Math.sin(k * Math.PI)
    b.fillStyle = i % 3 ? '#fff6bf' : '#ffb4cd'
    b.fillRect(
      Math.floor(258 + ((i * 113) % 410) - 50 * k + 7 * Math.sin(i + t / 1700)),
      Math.floor(388 - (100 + (i % 7) * 15) * k),
      (i % 3) + 1,
      1 + (i % 2),
    )
  }
  // Light travels across the small gemstone beside the title.
  b.translate(316, 60)
  b.globalAlpha = Math.max(0, Math.cos(t / 780)) ** 14
  b.fillStyle = '#fff'
  b.fillRect(-8, 0, 17, 1)
  b.fillRect(0, -8, 1, 17)
  b.restore()
}
function interior(t) {
  if (!rooms.naturalWidth) return
  const inn = s.room === 'inn'
  const scene = inn ? 'inn' : 'clinic'
  if (!rooms[scene]) {
    const bg = document.createElement('canvas')
    bg.width = 576
    bg.height = 324
    const context = bg.getContext('2d')
    context.imageSmoothingQuality = 'high'
    context.drawImage(rooms, 0, inn ? 629 : 0, 1254, 624, 0, 0, 576, 324)
    rooms[scene] = bg
  }
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(rooms[scene], 0, 0, 1152, 648)
  g.globalCompositeOperation = 'screen'
  if (inn) {
    glow(575, 235, 188 + Math.sin(t / 143) * 18, '#ff803160')
    for (let i = 0; i < 17; i++) {
      let k = (t / 1650 + i / 17) % 1
      g.globalAlpha = 1 - k
      g.fillStyle = '#ffbd52'
      g.fillRect(
        530 + ((i * 53) % 94) + 7 * Math.sin(t / 480 + i),
        258 - k * 103,
        2,
        4,
      )
    }
  } else {
    for (let x of [377, 820]) glow(x, 129, 162, '#ffe1a044')
    glow(1110, 270, 56 + 4 * Math.sin(t / 230), '#ffae5070')
  }
  g.restore()
  if (!door()) text('▼  Village', 576, 626, '#ffe5af', 16)
}

const castColors = {
  3: ['#eac91b87', '#fff67a'],
  2: ['#ff791998', '#ffb05a'],
  1: ['#dc173b99', '#ff9580'],
}
function draw(t) {
  requestAnimationFrame(draw)
  if (mode === 'title') return morning(t)
  if (mode==='act') {walkingFrame(t);Adventure.tick(t);return}
  if (!mode || (typeof Adventure!=='undefined'&&Adventure.mounted)) return
  if (!s || !maps[s.map]?.naturalWidth) return
  walkingFrame(t)
  const W = s.room ? 1152 : (outdoors[s.map]?.width ?? 1472),
    H = s.room ? 648 : (outdoors[s.map]?.height ?? 828)
  let delta = 1 - Math.exp(-Math.min(t - previous, 120) / 43)
  const dt = Math.min(0.12, (t - previous) / 1000)
  previous = t
  let q = coords(p, delta),
    snap = lastMap !== s.map
  lastMap = s.map
  cam.x +=
    (Math.max(0, Math.min(W - 1152, q.x - 576)) - cam.x) *
    (snap ? 1 : delta * 0.54)
  cam.y +=
    (Math.max(0, Math.min(H - 648, q.y - (s.map === 3 ? 376 : 324))) - cam.y) *
    (snap ? 1 : delta * 0.54)
  g.save()
  // Overlapping casts show the earliest hit.
  const marked = new Map()
  for (const e of s.foes) {
    for (const z of e.warn || []) {
      const key = z.x + ',' + z.y
      const prev = marked.get(key)
      if (
        !prev ||
        e.remaining < prev.e.remaining ||
        (e.remaining === prev.e.remaining && prev.e.melee)
      )
        marked.set(key, { e, z })
    }
  }
  view3d = window.gameWorld
  let actors
  if (view3d) {
    if (s.room && !rooms.naturalWidth) {
      g.restore()
      return
    }
    actors = [p, ...NativeParty.actors(), ...s.foes, ...residents(), ...departing]
      .map((u) => actor(u, t, delta, true))
      .filter(Boolean)
    view3d.renderGame(
      t,
      dt,
      s.room || s.map,
      s.room ? rooms : maps[s.map],
      q,
      actors,
      battle(),
      marked.values(),
    )
    Trip.paint()
    g.clearRect(0, 0, 1152, 648)
    if (s.room && !door()) {
      const exit = onMap(pos(9, 10))
      text('▼ Village', exit.x, exit.y + 22, '#ffe5af', 16)
    }
  } else {
    g.translate(-Math.round(cam.x), -Math.round(cam.y))
    if (s.room) interior(still.matches ? 0 : t)
    else landscape(maps[s.map], q, t, W, H)
    if (s.map === 3 && !s.room) townDepth(q, false)
  }
  if (settings.grid==='Always On'||(settings.grid==='Nearby'&&(aim||battle()))) {
    for (let y = 2; y <= (s.map === 3 ? 44 : 13); y++)
      for (
        let x = view3d ? 0 : Math.floor(cam.x / 64);
        x < (view3d ? 60 : (cam.x + 1152) / 64);
        x++
      )
        if (floor(x, y)) floorLine(x,y,(q.x-32)/64,tileRow(q.y,true))
  }
  const projectMove=(x,y)=>onMap(pos(x,y))
  for(const wall of nativeArt()?.walls.values()??[])if(nativeWall(...wall.at))TinkatonMoves.draw(g,projectMove,wall.at,wall.kind)
  if (aim){
    targets(aim).forEach((z)=>tile(z,'#6afaff70','#b6ffff'))
    const plan=nativeMovePlan(aim)
    if(plan.landing)tile(pos(...plan.landing),'#f8d86890','#fff2aa')
    for(const push of plan.pushes)if(String(push.from)!==String(push.to))tile(pos(...push.to),'#f8d86890','#fff2aa')
    for(const at of plan.walls)TinkatonMoves.draw(g,projectMove,at,moveInfo[aim].shape,true)
  }
  if (!view3d)
    for (const { e, z } of marked.values())
      tile(z, ...castColors[e.melee ? 1 : e.remaining])
  for (let z of s.drops) {
    let x = onMap(z).x,
      y = onMap(z).y + 3 * Math.sin(t / 300)
    if (z.coin === true) {
      if (s.drops.some((other) => other.b && same(z, other))) x += 21
      glow(x, y, 25, '#ffbc3380')
      // Stepped gold rim, inset face and a glint on the top edge.
      for (const [color, left, top, width, height] of [
        ['#512a24', -7, -10, 14, 20],
        ['#512a24', -10, -7, 20, 14],
        ['#d77c20', -5, -8, 10, 16],
        ['#ffda58', -8, -5, 16, 10],
        ['#ffda58', -5, -8, 10, 13],
        ['#b5631d', -3, -5, 6, 10],
        ['#fff5b8', -5, -8, 6, 3],
        ['#fff5b8', -8, -5, 3, 4],
      ]) {
        g.fillStyle = color
        g.fillRect(x + left, Math.round(y) + top, width, height)
      }
      continue
    }
    glow(x, y, 35, colors[z.b.stat] + 'aa')
    const width = Math.max(...z.b.cells.map((c) => c[0])) + 1
    const height = Math.max(...z.b.cells.map((c) => c[1])) + 1
    const size = Math.floor(36 / Math.max(width, height))
    for (const [col, row] of z.b.cells) {
      const left = Math.round(x + (col - width / 2) * size)
      const top = Math.round(y + (row - height / 2) * size)
      g.fillStyle = '#211533'
      g.fillRect(left, top, size, size)
      g.fillStyle = colors[z.b.stat]
      g.fillRect(left + 1, top + 1, size - 2, size - 2)
      g.fillStyle = '#fff9'
      g.fillRect(left + 2, top + 1, size - 4, 2)
      g.fillStyle = '#160e2866'
      g.fillRect(left + 1, top + size - 4, size - 2, 3)
    }
    text('✦', x + (width * size) / 2, y - (height * size) / 2 + 5)
  }
  const exit = gate()
  if(s.map===3&&s.finish&&!s.room&&p.y<6&&p.y> -3){
    for(const [x,label] of [[9,'Orchard Road'],[29,'Old King’s Road']]){
      const marker=onMap(pos(x,-6))
      if(marker.x>95&&marker.x<1057)text(label,marker.x,marker.y-35,'#ffdf90',17)
    }
  }else if (
    !s.room &&
    (!s.foes.length || s.map === 2) &&
    (s.map === 2 || cam.y < 130)
  )
    text(
      s.map === 3 ? 'Castle road' : s.map === 2 ? '▶' : '▲',
      onMap(exit).x,
      onMap(exit).y + 7 * Math.sin(t / 400),
      '#ffe097',
    )
  if (
    s.map !== 3 &&
    !marked.has(p.x + ',' + p.y) &&
    (battle() || aim || settings.grid==='Always On')
  )
    tile(p, '#fff0a21c', '#ffe89586')
  if (view3d) {
    for (const a of actors) {
      if(departing.has(a.u))continue
      const pt = view3d.project(a.x, a.y)
      actorLabel(a.u, pt.x, pt.y - (a.u === p ? 10 : 18))
    }
  } else
    [p, ...NativeParty.actors(), ...s.foes, ...residents(), ...departing]
      .sort((a, b) => a.y - b.y)
      .forEach((u) => actor(u, t, delta))
  // The same resident as the F prompt, not whichever portrait is speaking.
  const talkName=s.map===3&&(cloverSpeaker||(mode==='play'&&!battle()&&!aim&&!door()?nearby()?.n:null))
  if(talkName){
   const index=view3d?actors.findIndex(a=>a.u.n===talkName&&a.u!==p&&!a.hostile):-1
   if(index>=0){
    const head=view3d.projectActorHead?.(index)
    if(head)drawTalkMarker(head.x,head.y-6)
   }else if(!view3d){
    const resident=residents().find(a=>a.n===talkName)
    const info=resident&&actor(resident,t,delta,true)
    if(info)drawTalkMarker(info.x,info.y-(outdoors[s.map]?info.h:info.h*(info.h>=80?1.25:info.h<=36?1.9:1.6)/2)-9)
   }
  }
  if (s.map === 3 && !s.room) {
    if (!view3d) {
      townDepth(q, true)
      drawVillageProps(q)
    }
    for (const house of Object.values(houses)) {
      const x = onMap(house).x,
        y = onMap(house).y - 78
      if (far(p, house) < 9)
        text('▼', x, y + 3 * Math.sin(t / 440), '#ffdf90', 17)
    }
  }
  CombatFX.paint(g,(x,y)=>onMap(pos(x,y)),t)
  fx = fx.filter(f=>f.amount!=null&&(!f.frames||f.frames===1)||t-f.time<(f.t?750:300))
  for (let f of fx) {
    if(f.amount!=null&&!f.frames)f.time=t
    let k = Math.max(0, (t - f.time) / (f.t ? 750 : 300)),
      x = onMap(f).x,
      y = onMap(f).y
    if(f.amount!=null&&f.frames===1)k=Math.min(k,.16)
    g.globalAlpha = 1 - k
    if(f.amount!=null)drawDamage(f,x,y-38-k*48)
    else if (f.t) text(f.t, x, y - 38 - k * 48, f.c, 27)
    else {
      glow(x, y, 55, f.c + 'b0')
      g.strokeStyle = f.c
      g.lineWidth = 5 * (1 - k)
      g.beginPath()
      g.arc(x, y, 9 + 30 * k, 0, 7)
      g.stroke()
      for (let i = 0; i < 8; i++) {
        g.fillStyle = f.c
        g.fillRect(
          x + Math.cos(i * 7) * k * 54,
          y + Math.sin(i * 7) * k * 46,
          5,
          5,
        )
      }
    }
  }
  g.restore()
  // Near silhouettes and motes move faster than the floor.
  if (!view3d && s.map === 2) {
    g.save()
    for (let i = 0; i < 7; i++) {
      g.save()
      g.translate(
        i * 760 - 110 - cam.x * 1.25,
        796 - (cam.y - (H - 648) / 2) * 0.35,
      )
      if (i % 2) g.scale(-1, 1)
      g.drawImage(foliage, 0, -210)
      g.restore()
    }
    g.restore()
  }
  // Foreground motes move faster than the camera.
  for (let i = 1; i <= (s.map === 3 ? 24 : 18); i++) {
    let x = (i * 391 + t * 0.018 + 9000 - cam.x * 1.32) % 1500,
      y = 684 - ((i * 251 + t * 0.015) % 720) - (cam.y % 620) * 0.24
    glow(x, y, 8 + (i % 5), '#ffedac70')
  }
  let vignette = g.createRadialGradient(576, 320, 235, 576, 320, 690)
  vignette.addColorStop(0, '#10082000')
  vignette.addColorStop(1, s.map === 3 ? '#080816b5' : '#0c081dbc')
  g.fillStyle = vignette
  g.fillRect(0, 0, 1152, 648)
  if(!view3d)Trip.paint()
  Adventure.nativePainted?.()
}
requestAnimationFrame(draw)
