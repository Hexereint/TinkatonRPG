import {environmentSpriteShadows} from '../assets/environment/act1/shared/sprite-shadows.mjs'
import {terrainSkirt} from './world-coverage.mjs'
import {crossingLightStage} from './crossing-light.mjs'
import {hammerGlow} from './hammer-glow.mjs'
import {lightMap} from './act-light.mjs'
import * as T from './three.module.min.js'
const clamp = T.MathUtils.clamp
const renderer = new T.WebGLRenderer({ antialias: true })
const integrated = !!document.querySelector('main canvas')
if (!integrated) document.body.prepend(renderer.domElement)
else {
  renderer.domElement.style.pointerEvents = 'none'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  document.querySelector('main').prepend(renderer.domElement)
}
let scene = new T.Scene(),
  camera = new T.PerspectiveCamera(29, 1, 5, 2100)
scene.background = new T.Color(0xe9c9a6)
scene.fog = new T.Fog(0xa19bb0, 870, 1460)
const Z = 1.4,
  loader = new T.TextureLoader(),
  art = await loader.loadAsync(new URL('../story/3.webp', import.meta.url).href)
const sun = new T.DirectionalLight(0xffe3c1, 4.5)
scene.add(new T.HemisphereLight(0xc6d2ff, 0xcea597, 1.08), sun, sun.target)
sun.target.position.set(320, 0, 420)
sun.position.set(620, 410, 236)
sun.castShadow = true
Object.assign(sun.shadow.camera, {
  left: -540,
  right: 540,
  top: 540,
  bottom: -540,
  far: 1300,
})
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.6
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
const solids = []
function mesh(geo, mat, x, y, z, shadow = true) {
  const o = new T.Mesh(
    geo,
    mat.isMaterial
      ? mat
      : new T.MeshStandardMaterial({ color: mat, roughness: 0.88 }),
  )
  o.position.set(x, y, z)
  o.castShadow = shadow
  o.receiveShadow = true
  scene.add(o)
  return o
}
function box(x, y, z, w, h, d, m) {
  return mesh(new T.BoxGeometry(w, h, d), m, x, y, z)
}
function round(x, y, z, r, b, h, m, n = 12) {
  return mesh(new T.CylinderGeometry(r, b, h, n), m, x, y, z)
}
function surface(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function tex(c) {
  const t = new T.CanvasTexture(c.canvas)
  t.colorSpace = T.SRGBColorSpace
  t.magFilter = T.NearestFilter
  return t
}
function crop(x, y, w, h, path) {
  const c = surface(w * 2, h * 2)
  c.scale(2, 2)
  c.translate(-x, -y)
  if (path) c.clip(new Path2D(path))
  c.drawImage(art.image, 0, 0, 640, 640)
  return new T.MeshStandardMaterial({
    roughness: 0.78,
    map: tex(c),
    side: T.DoubleSide,
    alphaTest: 0.5,
  })
}
function floor(w, d, x, z, m, y = 0) {
  const o = mesh(new T.PlaneGeometry(w, d), m, x, y, z, false)
  o.rotation.x = -Math.PI / 2
  return o
}
// Lay the stone lane beneath the freestanding scenery.
const ground = surface(1280, 1280)
ground.scale(2, 2)

let seed = 26
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Independent masonry and dappled shade avoid repeating baked sunlight.
ground.save()
ground.beginPath()
ground.rect(0, 0, 640, 453)
ground.clip()
ground.fillStyle = '#524237'
ground.fillRect(40, 0, 560, 453)
for (let y = 0; y < 454; y += 4.5) {
  for (let x = -8 + random() * 8; x < 640;) {
    const w = 4 + Math.floor(random() * 5),
      l = 42 + random() * 18
    ground.fillStyle = 'hsl(29,23%,' + l + '%)'
    ground.fillRect(x, y, w - 0.5, 4)
    ground.fillStyle = '#ffe8be66'
    ground.fillRect(x + 0.5, y, w - 1.5, 0.5)
    ground.fillStyle = '#35243877'
    ground.fillRect(x + 0.5, y + 3.5, w - 1, 0.5)
    x += w
  }
}
for (let i = 0; i < 130000; i++) {
  ground.fillStyle = random() > 0.5 ? '#ffecc930' : '#25182830'
  ground.fillRect(random() * 640, random() * 460, random() * 2, 0.8)
}
for (const x of [273, 363]) {
  ground.fillStyle = '#51403377'
  ground.fillRect(x, 0, 3, 453)
  ground.fillStyle = '#dbc9a88a'
  ground.fillRect(x, 0, 1, 453)
}
const haze = surface(320, 228)
for (let y = 0; y < 228; y++)
  for (let x = 0; x < 320; x++) {
    const n =
      Math.sin(x * 0.07 + y * 0.11) +
      Math.cos(x * 0.15 + y * 0.13) +
      0.63 * Math.sin(y * 0.4 - x * 0.05) +
      0.45 * Math.cos(x * 0.45 + y * 0.72)
    haze.fillStyle = n > 0.8 ? '#ffda9166' : n < 0 ? '#17112366' : '#472f3022'
    haze.fillRect(x, y, 1, 1)
  }
ground.drawImage(haze.canvas, 0, 0, 640, 456)
ground.restore()
ground.clearRect(0, 453, 640, 187)
const paving = surface(1280, 906)
paving.drawImage(ground.canvas, 0, 0)
box(
  320,
  -1,
  (453 * Z) / 2,
  640,
  2,
  453 * Z,
  new T.MeshStandardMaterial({
    map: tex(paving),
    bumpMap: tex(paving),
    bumpScale: 1.05,
    roughness: 0.64,
  }),
)
const glowCanvas = surface(128, 128),
  grad = glowCanvas.createRadialGradient(64, 64, 0, 64, 64, 64)
for (const [d, a] of [
  [0, 1],
  [0.17, 0.58],
  [0.5, 0.16],
  [1, 0],
])
  grad.addColorStop(d, 'rgba(255,255,255,' + a + ')')
glowCanvas.fillStyle = grad
glowCanvas.fillRect(0, 0, 128, 128)
const halo = tex(glowCanvas)
const lights = []
function lantern(x, y, z, power, range) {
  const light = new T.PointLight(0xffa44e, power, range, 2)
  light.position.set(x, y, z)
  scene.add(light)
  lights.push({ light, power })
}
function glow(x, y, z, size, power = 0.55, color = 0xff9834) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      opacity: power,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  o.scale.setScalar(size)
  o.position.set(x, y, z)
  scene.add(o)
  return o
}
function shade(x, z, w, d, opacity = 0.85) {
  return floor(
    w,
    d,
    x,
    z,
    new T.MeshBasicMaterial({
      map: halo,
      color: 0x090719,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
    0.36,
  )
}
const stone = crop(80, 455, 60, 22),
  tile = crop(81, 212, 54, 18),
  wood = 0x503226
function house(x, y, w, base, eave, offset = 0) {
  const z = (base + offset) * Z,
    mid = x + w / 2,
    h = (base - eave) * 1.14,
    rise = (eave - y) * 0.67,
    depth = (eave - y) * 0.79
  solids.push([x + 6, x + w - 6, z - depth * 2, z + 1])
  shade(mid, z, w * 1.75, 67)
  box(mid, h / 2, z - depth - 2, w - 13, h, depth * 2, stone)
  const front = crop(x, eave, w, base - eave)
  box(mid, h / 2, z, w, h, 2, front)
  for (const sign of [-1, 1]) {
    const x1 = mid + sign * (w / 2 - 11)
    box(x1, h + rise * 0.45, z - depth, 11, rise + 10, 12, stone)
    box(x1, h + rise + 5, z - depth, 14, 4, 15, wood)
  }
  for (const y of [3, h - 5]) box(mid, y, z + 1, w, 3, 3, wood)
  if (x === 54 || x === 60 || x === 446) {
    const doorX = x === 54 ? 156 : x === 60 ? 139 : 515
    box(doorX, 1, z + 5, 29, 2, 10, stone)
    box(doorX, 36, z + 4, 32, 3, 9, wood)
    for (const i of [-1, 1]) box(doorX + 13 * i, 17, z + 3, 2, 34, 4, wood)
  }
  for (const side of [1, -1]) {
    const roof = mesh(
      new T.BoxGeometry(w, Math.hypot(rise, depth), 2),
      side === 1 ? crop(x, y, w, eave - y) : tile,
      mid,
      h + rise / 2,
      z - depth + (side * depth) / 2,
    )
    roof.rotation.x = -Math.PI / 2 + side * Math.atan2(rise, depth)
  }
  box(mid, h + rise, z - depth, w, 2, 2, wood)
  box(mid, h - 0.8, z, w, 2, 2, wood)
  for (const xx of [x + 8, x + w - 8]) box(xx, h / 2, z + 0.3, 2, h, 2, wood)
}
house(54, 34, 180, 181, 98, -3)
house(47, 201, 158, 292, 240, -15)
house(438, 211, 151, 291, 241, -14)
house(60, 312, 138, 425, 357, -7)
house(446, 315, 137, 425, 360, -7)
for (const x of [-95, 553]) {
  const i = scene.children.length
  house(54, 34, 180, 181, 98, -3)
  solids.pop()
  for (const o of scene.children.slice(i)) {
    o.position.z -= 319
    o.position.x += x - 54
  }
}
// Instanced trunks and irregular overlapping crowns keep the orchard volumetric.
const crowns = [],
  trunks = []
function tree(x, z, size, fruit = false) {
  trunks.push([
    x,
    size * 0.28,
    z,
    size * 0.046,
    size * 0.56,
    size * 0.046,
    0x473127,
  ])
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4,
      r = j === 0 ? 0 : size * (0.12 + random() * 0.12)
    const h = size * (0.78 + random() * 0.13) - r
    const tone = new T.Color().setHSL(
      0.19 + random() * 0.06,
      0.43,
      0.15 + random() * 0.12 + (h / size - 0.6) * 0.16,
    )
    crowns.push([
      x + Math.cos(a) * r,
      h,
      z + Math.sin(a) * r,
      size * 0.166,
      size * 0.19,
      size * 0.157,
      tone,
    ])
    if (fruit && j > 2)
      crowns.push([
        x + Math.cos(a) * r * 1.45,
        h - 4,
        z + Math.sin(a) * r * 1.45 + 6,
        2,
        2,
        2,
        0xb64122,
      ])
  }
}
// Pixel-scale color variation on foliage, wood and masonry.
function grain(base, repeatX, repeatY, contrast = 0.35) {
  const c = surface(96, 96)
  for (let j = 0; j < 96; j++)
    for (let i = 0; i < 96; i++) {
      const noise =
        random() * 0.65 +
        0.2 * Math.cos(j * 0.44 + Math.sin(i * 0.13)) +
        0.15 * Math.sin(i * 0.53 + j * 0.77)
      const v = Math.floor(255 * (1 - contrast * (1 - noise)))
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      c.fillRect(i, j, 1, 1)
    }
  const map = tex(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatY)
  return new T.MeshStandardMaterial({
    color: base,
    map,
    bumpMap: map,
    bumpScale: 0.4,
    roughness: 0.88,
  })
}
const timber = grain(0xb98652, 1, 1, 0.34)
const bark = grain(0x825038, 1, 1, 0.47)
const grass = grain(0x8a9541, 18, 3, 0.7)
function batch(geo, items) {
  const o = new T.InstancedMesh(geo, grain(0xffffff, 1, 1, 0.5), items.length)
  const dummy = new T.Object3D()
  items.forEach(([x, y, z, a, b, c, color], i) => {
    dummy.position.set(x, y, z)
    dummy.scale.set(a, b, c)
    dummy.rotation.y = i * 2.4
    dummy.updateMatrix()
    o.setMatrixAt(i, dummy.matrix)
    o.setColorAt(i, new T.Color(color))
  })
  o.castShadow = o.receiveShadow = true
  scene.add(o)
}
box(320, -28, 300, 2400, 10, 2200, grass)
for (let i = 0; i < 110; i++)
  tree(
    i % 2 ? -random() * 190 : 645 + random() * 190,
    random() * 1050 - 130,
    74 + random() * 110,
  )
for (let i = 0; i < 42; i++)
  tree(random() * 850 - 80, -327 - random() * 92, 120 + random() * 100)
// The original plaza ends at z=0. Build a second terrace north of it.
const townSeed=seed
const turf=grain(0x748748,13,15,.56)
const gravel=grain(0xbe9462,5,5,.45)
const dust=surface(256,256)
dust.fillStyle='#d9b283'
dust.fillRect(0,0,256,256)
for(let i=0;i<4800;i++){
 const a=random()*256,b=random()*256,k=1+random()*4
 dust.fillStyle=i%3?'#81482c37':'#ffeebc55'
 dust.fillRect(a,b,k*1.2,k*.72)
 if(i%8===0){dust.fillStyle='#ffda994f';dust.fillRect(a,b-1,k,1)}
}
const soil=tex(dust)
soil.wrapS=soil.wrapT=T.RepeatWrapping
soil.repeat.set(4,4)
gravel.color.setHex(0xf4e7d9)
gravel.map=gravel.bumpMap=soil
const edging=grain(0x786748,4,17,.8)
box(320,-10,-325,980,20,650,turf)
const northX=(side,row)=>320+side*64/3.9*Math.max(0,Math.min(10,4-row))
const northZ=row=>12.24+19.8*row
function ribbon(side,margin,h,material){
 const pts=[],uv=[],indices=[]
 for(let i=0;i<=160;i++){
  const row=10-i/4
  const x=northX(side,row)+(row< -7?side*3*(-7-row):0)
  const z=northZ(row)
  const radius=margin+(row>4?39:row< -6?38:43)+Math.sin(i*.47)*1.4
  for(const j of [-1,1]){
   pts.push(x+j*radius,h,z)
   uv.push((x+j*radius)/640,z/670)
  }
  const k=2*i
  if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const m=new T.Mesh(geo,material);m.receiveShadow=true;scene.add(m)
}
const stones=[],flowers=[]
for(const side of [-1,1]){
 ribbon(side,4,.15,edging)
 ribbon(side,0,.32,gravel)
 for(let i=0;i<175;i++){
  const row=9-random()*24,x=northX(side,row)+(row< -7?side*3*(-7-row):0)
  const dx=(random()-.5)*73
  stones.push([x+dx,.36,northZ(row),1+random()*3,.28,1.3+random()*1.8,[0xa47e56,0xcca676,0xd7ba8c,0x947654][i%4]])
 }
 for(let i=0;i<24;i++){
  const z=-i*11+62,x=northX(side,(z-12.24)/19.8)+side*(54+random()*7+Math.max(0,-z-126)*.16)
  stones.push([x,2,z,8+random()*5,4+random()*7,9,side<0?0x817956:0x596064])
  for(let k=0;k<5;k++)flowers.push([x+random()*10,6+random()*5,z+random()*9,3,5,3,k?0x708436:side<0?0xf6c360:0x9992bd])
 }
 for(let i=0;i<5;i++){
  const x=320+side*(75+i*10),z=-85-i*30
  tree(x,z,47+random()*20,side<0)
 }
 for(let i=0;i<4;i++)tree(320+side*(263+i*14),-154-i*27,62+i*8,side<0)
}
// Raised central garden physically divides the two walks.
box(320,2,-207,212,4,184,turf)
for(let i=0;i<12;i++){
 const z=38-i*15,span=Math.min(112,7+i*12)
 box(320,2.5,z,span*2,5,16,turf)
 for(const side of [-1,1]){
  stones.push([320+side*span,3,z,8,7,12,0x7b7254])
  for(let k=0;k<9;k++)flowers.push([320+side*random()*span,6+random()*4,z+random()*13,4,4,5,k%4?0x728d38:0xf3b54c])
 }
}
for(let i=0;i<8;i++)tree(320+Math.sin(i*2.31)*48,-58-i*32,53+random()*36,i%2===0)
for(let i=0;i<240;i++){
 const z=-215+random()*230
 const span=Math.min(92,(35-z)*.71)
 flowers.push([320+span*(2*random()-1),6,z,2+random()*3,3+random()*3,3,[0x65782b,0x738a29,0x809339,0xd1904e][i%4]])
}
batch(new T.IcosahedronGeometry(1),stones)
batch(new T.IcosahedronGeometry(0),flowers)
seed=townSeed
box(495, 0, 119, 202, 2, 239, grass)
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 3; j++) {
    const size = 65 + random() * 19
    // Only the frontmost east orchard row that overhangs the fork's entrance.
    // Keep the median, outside woodland, and both deeper rows intact.
    if (j === 0) { for (let k = 0; k < 47; k++) random(); continue }
    tree(413 + i * 51, 50 + j * 78, size, true)
  }
for (let i = 0; i <= 8; i++) box(395 + i * 25, 10, 246, 4, 20, 4, wood)
for (const y of [6, 14]) box(495, y, 246, 204, 4, 3, wood)
for (const x of [203, 434, 101, 527]) tree(x, 850, 85)
batch(new T.IcosahedronGeometry(1, 1), crowns)
batch(new T.CylinderGeometry(0.72, 1, 1, 7), trunks)
function barrel(x, z) {
  const stave = timber
  const band = new T.MeshStandardMaterial({
    color: 0x675a51,
    metalness: 0.68,
    roughness: 0.34,
  })
  round(x, 5, z, 10, 8.7, 10, stave, 16)
  round(x, 16, z, 8.7, 10, 12, stave, 16)
  for (const y of [2, 6, 16, 21])
    round(
      x,
      y,
      z,
      y === 6 || y === 16 ? 10 : 9.3,
      y === 6 || y === 16 ? 10 : 9.3,
      1.5,
      band,
      16,
    )
  for (let i = -2; i <= 2; i++)
    box(x + i * 3.2, 22.2, z, 3, 0.6, 2 * Math.sqrt(69 - i * i * 10), bark)
  shade(x, z, 41, 33)
}
for (const [x, y] of [
  [241, 157],
  [217, 276],
  [450, 285],
  [578, 281],
  [59, 179],
  [210, 410],
  [434, 403],
  [586, 420],
  [80, 285],
  [388, 227],
  [259, 278],
]) {
  barrel(x, y * Z)
}
for (const [x, y, h] of [
  [115, 178, 25],
  [155, 178, 21],
  [193, 178, 25],
  [180, 277, 31],
  [139, 418, 34],
  [515, 418, 24],
  [480, 418, 26],
  [540, 418, 26],
]) {
  glow(x, h, y * Z + 3, 53, 0.65)
}
lantern(178, 29, 277 * Z + 16, 3300, 112)
lantern(156, 34, 178 * Z + 18, 5100, 106)
lantern(139, 31, 418 * Z + 15, 4100, 98)
lantern(515, 31, 418 * Z + 15, 4100, 98)
const iron = new T.MeshStandardMaterial({
    color: 0x675652,
    metalness: 0.63,
    roughness: 0.43,
  }),
  gold = new T.MeshStandardMaterial({
    color: 0xe9b568,
    metalness: 0.72,
    roughness: 0.28,
  })
function post(x, y, lamp = false) {
  const z = y * Z,
    h = lamp ? 54 : 16
  shade(x, z, 19, 13)
  round(x, 1, z, 3.3, 4, 2, iron)
  round(x, h / 2, z, 1.45, 2.2, h, iron)
  for (const b of [4, h - 3]) round(x, b, z, 2.4, 2.5, 1, gold)
  if (!lamp) {
    round(x, h, z, 2.1, 3, 3, iron)
    return
  }
  round(x, h, z, 5, 3, 3, iron)
  round(
    x,
    h + 6,
    z,
    5,
    3.6,
    10,
    new T.MeshStandardMaterial({ emissive: 0xffb458, emissiveIntensity: 5 }),
    6,
  )
  for (const a of [-1, 1]) box(x + a * 3.8, h + 6, z + 1, 0.8, 11, 0.8, iron)
  round(x, h + 13, z, 1, 6, 5, iron, 6)
  round(x, h + 16, z, 0.6, 1.5, 3, gold)
  lantern(x, h + 5, z + 4, 5300, 138)
  glow(x, h + 6, z + 5, 46, 0.85)
}
for (const x of [269, 371])
  for (const y of [119, 195, 369, 442]) post(x, y, y === 119 || y === 442)
for (const x of [242, 398]) for (const y of [211, 340]) post(x, y)
for (const x of [72, 209, 431, 570]) post(x, 287, true)
for (const x of [82, 145, 195, 247, 394, 452, 509, 557]) post(x, 449)
const fx = 320,
  fz = 264 * Z
shade(fx, fz, 156, 157)
const pool = surface(128, 128)
pool.fillStyle = '#215c63'
pool.fillRect(0, 0, 128, 128)
for (let i = 0; i < 2400; i++) {
  pool.fillStyle =
    i % 14 === 0 ? '#c6e5cb99' : i % 3 ? '#15384980' : '#71bdb580'
  pool.fillRect(random() * 128, random() * 128, random() * 7 + 1, 1)
}
const ripple = new T.MeshPhysicalMaterial({
  map: tex(pool),
  roughness: 0.18,
  clearcoat: 0.88,
  clearcoatRoughness: 0.14,
  bumpMap: tex(pool),
  bumpScale: 0.38,
})
// Quay, channel and bridge are separate solids at different elevations.
box(320, -12, 318, 640, 23, 636, stone)
const river = ripple.clone()
river.map = ripple.map.clone()
river.map.wrapS = river.map.wrapT = T.RepeatWrapping
river.map.repeat.set(13*2304/1450, 1)
river.bumpMap = river.map
// Reflect the upper bank across the water plane. Clip submerged geometry
// so the riverbed cannot obscure the mirrored sky or shopfronts.
const reflection = new T.WebGLRenderTarget(448, 252, {
  type: renderer.extensions.has('EXT_color_buffer_float')
    ? T.HalfFloatType
    : T.UnsignedByteType,
})
const mirrorCamera = new T.PerspectiveCamera()
const mirrorVP = new T.Matrix4(),
  flow = { value: 0 }
const channel = box(320, -11, 714, 2304, 4, 165, river)
river.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, {
    bank: { value: reflection.texture },
    mirrorVP: { value: mirrorVP },
    flow,
  })
  shader.vertexShader =
    'varying vec4 reflected;uniform mat4 mirrorVP;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nreflected=mirrorVP*modelMatrix*vec4(transformed,1.);',
    )
  shader.fragmentShader =
    'varying vec4 reflected;uniform sampler2D bank;uniform float flow;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec2 uvR=reflected.xy/reflected.w*.5+.5;
 float wave=sin(uvR.y*256.+flow*3.)*.004+sin(uvR.x*44.+uvR.y*118.-flow)*.003;
 vec3 mirrored=texture2D(bank,uvR+vec2(wave,wave*1.7)).rgb;
 outgoingLight=mix(outgoingLight*.86,mirrored*vec3(.35,.67,.77),.38);
 #include <opaque_fragment>`,
    )
}
const waterClip = [new T.Plane(new T.Vector3(0, 1, 0), 9)]
function reflectBank() {
  if (scene !== town || cutCenter.value.z < 453) return
  const normal = new T.Vector3(0, 1, 0)
  mirrorCamera.copy(camera)
  mirrorCamera.position.y = -18 - camera.position.y
  mirrorCamera.up
    .set(0, 1, 0)
    .applyQuaternion(camera.quaternion)
    .reflect(normal)
  mirrorCamera.lookAt(
    camera
      .getWorldDirection(new T.Vector3())
      .reflect(normal)
      .add(mirrorCamera.position),
  )
  mirrorCamera.updateMatrixWorld()
  mirrorVP.multiplyMatrices(
    mirrorCamera.projectionMatrix,
    mirrorCamera.matrixWorldInverse,
  )
  flow.value = performance.now() * 0.001
  const wasVisible=channel.visible, priorClip=renderer.clippingPlanes, priorTarget=renderer.getRenderTarget()
  const {autoUpdate,needsUpdate}=renderer.shadowMap
  channel.visible=false
  renderer.clippingPlanes=waterClip
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=false
  try {
    renderer.setRenderTarget(reflection)
    renderer.render(scene,mirrorCamera)
  } finally {
    renderer.setRenderTarget(priorTarget)
    renderer.clippingPlanes=priorClip
    renderer.shadowMap.autoUpdate=autoUpdate
    renderer.shadowMap.needsUpdate=needsUpdate
    channel.visible=wasVisible
  }
}

box(320, -10, 930, 1140, 19, 265, grass)
box(320, -1, 935, 102, 2, 274, stone)
for (let i = 0; i < 30; i++) {
  const x = i * 22
  if (Math.abs(x - 320) < 56) continue
  box(x, 1, 799, 21, 9, 10, stone)
  if (i % 2 === 0) box(x, 10, 806, 4, 22, 4, bark)
  if (Math.abs(x - 320) > 80) box(x + 11, 16, 806, 23, 3, 3, timber)
}
box(320, -6, 730, 95, 12, 200, stone)
for (let i = 0; i < 24; i++)
  box(320, 0.15, 637 + i * 8.25, 95, 0.6, 8, i % 3 ? timber : bark)
for (const x of [269, 371]) {
  box(x, 1, 720, 8, 20, 183, stone)
  for (let i = 0; i < 12; i++) box(x, 12, 636 + i * 15, 10, 4, 14.7, 0xb39e84)
  post(x, 568, true)
}
for (const x of [133, 507]) box(x, 2, 630, 263, 6, 9, stone)
const limestone = stone,
  basalt = crop(90, 464, 43, 17)
for (const [h, r, b, t, m] of [
  [1, 47, 49, 2, basalt],
  [3, 44, 46, 3, limestone],
  [8, 39, 40, 9, basalt],
  [13, 41, 40, 3, limestone],
  [15, 39, 41, 2, 0xe1c29c],
  [16, 35, 35, 1, ripple],
  [20, 8, 12, 10, basalt],
  [27, 5, 9, 8, limestone],
  [34, 19, 6, 8, basalt],
  [39, 20, 20, 3, limestone],
  [41, 17, 17, 1, ripple],
  [46, 3, 6, 10, basalt],
  [53, 7, 3, 6, gold],
  [59, 1, 5, 7, limestone],
])
  round(fx, h, fz, r, b, t, m, 28)
for (let i = 0; i < 28; i++) {
  const a = (i * Math.PI) / 14
  const b = box(
    fx + 40 * Math.sin(a),
    13,
    fz + 40 * Math.cos(a),
    8.7,
    5,
    5,
    i % 2 ? 0xb89e81 : 0xc6ac8e,
  )
  b.rotation.y = a
}
for (let i = 0; i < 4; i++) {
  const a = 0.785 + i * 1.57
  const x = fx + Math.cos(a) * 51,
    z = fz + Math.sin(a) * 51
  round(x, 6, z, 9, 6, 12, 0x835238)
  round(x, 11, z, 10, 10, 3, limestone)
  for (let j = 0; j < 24; j++) {
    const b = j * 2.4,
      r = random() * 9
    mesh(
      new T.IcosahedronGeometry(2 + random() * 2),
      j % 3 ? 0x59612d : j % 2 ? 0xe59373 : 0xffc8bc,
      x + Math.cos(b) * r,
      18 - r * 0.45 + random() * 3,
      z + Math.sin(b) * r,
    )
  }
}
const water = new T.MeshBasicMaterial({
  color: 0xb5faff,
  transparent: true,
  opacity: 0.62,
})
for (let i = 0; i < 12; i++) {
  const a = (i * Math.PI) / 6,
    pt = (r, h) => new T.Vector3(fx + Math.sin(a) * r, h, fz + Math.cos(a) * r)
  mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([pt(17, 41), pt(22, 40), pt(27, 31), pt(29, 16)]),
      10,
      0.58,
      4,
    ),
    water,
    0,
    0,
    0,
    false,
  )
}
const drops = new T.BufferGeometry(),
  positions = new Float32Array(300 * 3)
drops.setAttribute('position', new T.BufferAttribute(positions, 3))
scene.add(
  new T.Points(
    drops,
    new T.PointsMaterial({
      size: 1.3,
      color: 0xd8fcff,
      transparent: true,
      opacity: 0.82,
    }),
  ),
)
function spray(t) {
  for (let i = 0; i < 300; i++) {
    let a = (i * Math.PI) / 6 + 0.06 * Math.sin(i * 11),
      f = (i * 0.618 + t * 0.0015) % 1,
      r = 19 + 11 * f + 1.3 * Math.sin(i * 3)
    drops.attributes.position.setXYZ(
      i,
      fx + r * Math.cos(a),
      41 - 25 * f * f,
      fz + r * Math.sin(a),
    )
  }
  drops.attributes.position.needsUpdate = true
}
const town = scene
const characters = []
async function character(n, x, y, d = 0) {
  const sheets = {}
  await Promise.all(
    (n === 'Tinkaton' ? ['Walk', 'Idle'] : ['Idle']).map(async (a) => {
      const t = await loader.loadAsync('../story/' + n + a + '.png')
      t.colorSpace = T.SRGBColorSpace
      t.magFilter = t.minFilter = T.NearestFilter
      const [w, h, durations] = cast[n][a]
      t.repeat.set(w / t.image.width, h / t.image.height)
      const c = surface(w, h)
      c.drawImage(t.image, 0, 0)
      const pixels = c.getImageData(0, 0, w, h).data
      let b = h * w - 1
      while (b > 0 && !pixels[b * 4 + 3]) b--
      sheets[a] = { t, w, h, durations, foot: Math.floor(b / w) + 1 - h / 2 }
    }),
  )
  const o = mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: sheets.Idle.t, alphaTest: 0.45 }),
    x,
    0,
    y * Z,
    false,
  )
  characters.push({ o, sheets, d, n })
}
if (!integrated)
  await Promise.all([
    character('Tinkaton', 316, 328, 0),
    character('Kecleon', 450, 297, 1),
    character('Audino', 172, 441),
    character('Furret', 244, 225, 3),
    character('Torkoal', 196, 294),
    character('Swablu', 387, 293, 2),
  ])
const player = characters.find((u) => u.n === 'Tinkaton')
const pitch = 0.69,
  dist = 615,
  keys = new Set()
const cutCenter = { value: new T.Vector3() },
  radius = { value: 0 }
const obstacles = scene.children.filter(
  (o) => o.isMesh && o.castShadow && o.position.y > 0 && !o.isInstancedMesh,
)
const ray = new T.Raycaster(),
  sample = new T.Vector3()
// Only cut surfaces closer than the player. Keep ground, actors and shadows intact.
for (const mat of new Set(obstacles.map((o) => o.material))) installReveal(mat,cutCenter,radius)
export function installReveal(mat,cutCenter,radius,instanced=false){
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cutCenter, radius })
    shader.vertexShader =
      'varying vec3 worldPos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        instanced?'#include <project_vertex>\nworldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;':'#include <project_vertex>\nworldPos=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 worldPos; uniform mat4 projectionMatrix; uniform vec3 cutCenter; uniform float radius;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
    #include <clipping_planes_fragment>
    if(worldPos.y>0.5 && ${instanced?'worldPos.z>cutCenter.z && (viewMatrix*vec4(worldPos,1.)).z>(viewMatrix*vec4(cutCenter,1.)).z':'worldPos.z>cutCenter.z-45.'} && radius>0.){
      vec4 center=projectionMatrix*viewMatrix*vec4(cutCenter,1.);
      vec4 pt=projectionMatrix*viewMatrix*vec4(worldPos,1.);
      vec2 offset=(pt.xy/pt.w-center.xy/center.w)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      float edge=length(offset)*center.w;
      float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy/2.),vec2(.06711,.00584))));
      if(edge<radius*(.84+.16*noise)) discard;
    }
  `,
      )
  }
}
scene.updateMatrixWorld()
let targetRadius = 0
const lastPosition = new T.Vector3()
function updateCutaway(position, dt) {
  camera.updateMatrixWorld()
  if (lastPosition.equals(position)) {
    radius.value = T.MathUtils.damp(radius.value, targetRadius, 19, dt)
    return
  }
  lastPosition.copy(position)
  cutCenter.value.set(position.x, 14, position.z)
  const blocked = [
    [0, 14],
    [0, 19],
    [-9, 12],
    [9, 12],
    [0, 26],
  ].filter(([dx, height]) => {
    sample.copy(cutCenter.value)
    sample.x += dx
    sample.y = height
    ray.far = camera.position.distanceTo(sample) - 0.2
    sample.project(camera)
    ray.setFromCamera(sample, camera)
    return ray
      .intersectObjects(obstacles, false)
      .some(
        (hit) =>
          hit.object.position.y +
            (hit.object.geometry.parameters?.height || 0) / 2 >
          30,
      )
  })
  targetRadius = blocked.length >= 4 ? 53 : 0
  radius.value = T.MathUtils.damp(radius.value, targetRadius, 19, dt)
}
function reset() {
  player.o.position.set(316, 0, 328 * Z)
  player.d = 0
}
if (!integrated) {
  onkeydown = (e) => {
    keys.add(e.key.toLowerCase())
    if (e.key.toLowerCase() === 'r') reset()
  }
  onkeyup = (e) => keys.delete(e.key.toLowerCase())
  onblur = () => keys.clear()
}
function pass(x, z) {
  return (
    x > 59 &&
    x < 581 &&
    z > 105 &&
    z < 450 * Z &&
    Math.hypot(x - fx, z - fz) > 47 &&
    !solids.some(([l, r, a, b]) => x > l && x < r && z > a && z < b)
  )
}
// Keep highlights above display white through the bloom and focus passes.
const type = renderer.extensions.has('EXT_color_buffer_float')
  ? T.HalfFloatType
  : T.UnsignedByteType
const buffer = new T.WebGLRenderTarget(1, 1, {
  type,
  depthTexture: new T.DepthTexture(1, 1),
})
const bloom = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })
const screen = new T.Scene(),
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const vertexShader =
  'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const uniforms = {
  frame: { value: buffer.texture },
  threshold: { value: 0.85 },
  lens: { value: new T.Vector3(75, 4.8, 0.99) },
  px: { value: new T.Vector2() },
}
const bright = new T.ShaderMaterial({
  vertexShader,
  uniforms,
  fragmentShader: `
 varying vec2 v;uniform sampler2D frame;uniform vec2 px;uniform float threshold;
 void main(){
 vec3 sum=vec3(0.);
 for(int i=0;i<16;i++){
 float a=float(i)*2.4;
 vec3 c=texture2D(frame,v+vec2(cos(a),sin(a))*sqrt(float(i))*2.2*px).rgb;
 sum+=clamp(c-threshold,vec3(0.),vec3(5.));
 }
 gl_FragColor=vec4(sum/16.,1.);
 }`,
})
// Separable HDR highlight prefilter before the wide optical scatter.
const softLight=bloom.clone()
const feather=new T.ShaderMaterial({
 vertexShader,uniforms:{source:{value:null},axis:{value:new T.Vector2()}},
 fragmentShader:`varying vec2 v;uniform sampler2D source;uniform vec2 axis;
 void main(){
 vec3 color=texture2D(source,v).rgb*.18;
 for(int j=1;j<=5;j++){
 float t=float(j),w=.18*exp(-.1*t*t);
 color+=w*(texture2D(source,v+axis*t).rgb+texture2D(source,v-axis*t).rgb);
 }
 gl_FragColor=vec4(color,1.);
 }`,
})
const finish = new T.ShaderMaterial({
  vertexShader,
  uniforms: {
    ...uniforms,
    depth: { value: buffer.depthTexture },
    mapStyle:{value:false},battleOptics:{value:false},mapLight:{value:new T.Vector4()},shadeTint:{value:new T.Color()},sunTint:{value:new T.Color()},
    dockFocus:{value:false},actorDepth:{value:new Float32Array(24)},solar:{value:new T.Vector3()},fxQuality:{value:0},flowClock:{value:0},riverFx:{value:false},
    inverseVP:{value:new T.Matrix4()},forwardVP:{value:new T.Matrix4()},
    lightVP:{value:new T.Matrix4()},sunDepth:{value:null},eyePos:{value:new T.Vector3()},
    dungeonFog:{value:false},seenTiles:{value:null},sightBounds:{value:new T.Vector4()},sightActors:{value:Array.from({length:4},()=>new T.Vector4())},
    light: { value: bloom.texture },
    planes: { value: new T.Vector2(camera.near, camera.far) },
    focus: { value: dist - 54 },
  },
  fragmentShader: `
 varying vec2 v;uniform sampler2D frame,depth,light;
 uniform vec2 px,planes;uniform float focus;uniform vec3 lens;
 uniform float flowClock;
 uniform bool mapStyle,battleOptics,dockFocus;
 uniform vec4 mapLight;
 uniform vec3 shadeTint,sunTint;
 uniform int fxQuality;uniform vec3 solar;uniform float actorDepth[24];
 uniform bool riverFx;
 uniform mat4 inverseVP,forwardVP,lightVP;
 uniform sampler2D sunDepth,seenTiles;
 uniform vec4 sightBounds,sightActors[4];uniform bool dungeonFog;
 uniform vec3 eyePos;
 #include <packing>
 vec3 unprojectPoint(vec2 uv,float d){
  vec4 h=inverseVP*vec4(uv*2.-1.,d*2.-1.,1.);
  return h.xyz/h.w;
 }
 float sunlight(vec3 p){
  vec4 l=lightVP*vec4(p,1.);
  vec3 q=l.xyz/l.w;
  if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;
  return step(q.z-.0003,unpackRGBAToDepth(texture2D(sunDepth,q.xy)));
 }
 float cloud(vec2 p){
  p=p*.017+flowClock*vec2(.093,-.058);
  return smoothstep(-.65,.75,sin(p.x+.63*cos(p.y*1.3))+.61*cos(p.y*1.7+p.x*.74)+.32*sin(2.7*p.x-p.y));
 }
 vec3 worldAt(vec2 uv){return unprojectPoint(uv,texture2D(depth,uv).r);}
 vec3 receiverNormal(vec2 uv,vec3 p){
  vec2 d=px;
  vec3 a=worldAt(uv+vec2(d.x,0.))-p,b=p-worldAt(uv-vec2(d.x,0.));
  vec3 c=worldAt(uv+vec2(0.,d.y))-p,e=p-worldAt(uv-vec2(0.,d.y));
  vec3 n=cross(dot(a,a)<dot(b,b)?a:b,dot(c,c)<dot(e,e)?c:e);
  return n/max(.00001,length(n));
 }
 // Three cosine-biased hemisphere directions. Find the first screen-depth
 // crossing, reject silhouettes outside the thickness allowance and back faces.
 vec3 diffuseRay(vec3 p,vec3 ray,vec3 n){
  for(int j=0;j<7;j++){
   float k=float(j);
   vec3 q=p+n*1.1+ray*(2.2+k*1.9+k*k*.81);
   vec4 h=forwardVP*vec4(q,1.);
   vec2 uv=h.xy/h.w*.5+.5;
   if(any(lessThan(uv,vec2(.01)))||any(greaterThan(uv,vec2(.99))))break;
   vec3 hit=worldAt(uv);
   float gap=length(q-eyePos)-length(hit-eyePos);
   if(gap<0.)continue;
   if(gap>3.+k*.88||dot(hit-p,n)<.75)break;
   float facing=max(0.,dot(receiverNormal(uv,hit),-ray));
   float edge=smoothstep(.01,.07,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   return min(texture2D(frame,uv).rgb,vec3(3.))*edge*facing*max(0.,dot(n,ray))/(1.+.0019*dot(hit-p,hit-p));
  }
  return vec3(0.);
 }
 vec3 riverReflection(vec3 p,vec3 base){
  vec3 N=normalize(vec3(.026*sin(p.z*.31+flowClock),1.,.021*cos(p.x*.16-flowClock)));
  vec3 ray=reflect(normalize(p-eyePos),N);
  float prev=0.;
  for(int j=1;j<=14;j++){
   float t=float(j);
   vec3 probe=p+ray*(3.+t*2.5+t*t*.57);
   vec4 clip=forwardVP*vec4(probe,1.);
   vec2 uv=clip.xy/clip.w*.5+.5;
   if(any(lessThan(uv,vec2(.012)))||any(greaterThan(uv,vec2(.988))))break;
   float d=texture2D(depth,uv).r;
   vec3 obj=unprojectPoint(uv,d);
   float diff=length(probe-eyePos)-length(obj-eyePos);
   if(prev<=0.&&diff>0.&&diff<13.&&obj.y>1.){
    float fade=smoothstep(0.,.105,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    return mix(base,texture2D(frame,uv).rgb*vec3(.6,.8,.86),.38*fade);
   }
   prev=diff;
  }
  return base;
 }
 void main(){
 float z=texture2D(depth,v).x;
 float distanceZ=planes.x*planes.y/mix(planes.y,planes.x,z);
 float blur=lens.y*smoothstep(lens.x,237.,abs(distanceZ-focus));
 bool subject=false;
 if(fxQuality>0){
  if(abs(texture2D(depth,v+vec2(0.,px.y)).x-z)<.00000018||abs(texture2D(depth,v-vec2(0.,px.y)).x-z)<.00000018)for(int j=0;j<24;j++)if(abs(distanceZ-actorDepth[j])<.023){subject=true;break;}
  float off=distanceZ-focus;
  if(battleOptics)off*=.57;
  blur=subject?0.:(fxQuality==2?(dockFocus?8.5:10.):5.)*smoothstep(dockFocus?34.:42.,dockFocus?146.:147.,abs(off)*(off<0.?1.3:1.));
 }
 float dofWeight=1.;
 vec3 c=texture2D(frame,v).rgb;
 vec3 original=c;
 vec3 glow=texture2D(light,v).rgb;
 for(int i=1;i<=8;i++){
 float a=float(i)*2.4;
 vec2 delta=vec2(cos(a),sin(a))*sqrt(float(i)/8.)*px;
 if(blur>.1){
  vec2 tap=v+delta*blur;
  float tapZ=planes.x*planes.y/mix(planes.y,planes.x,texture2D(depth,tap).x);
  float w=fxQuality>0?1.-smoothstep(dockFocus?25.:14.,dockFocus?86.:66.,abs(distanceZ-tapZ)):1.;
  c+=texture2D(frame,tap).rgb*w;dofWeight+=w;
 }
 glow+=texture2D(light,v+delta*18.).rgb;
 if(fxQuality>0){
  glow+=.82*texture2D(light,v+delta*39.).rgb;
  glow+=.43*texture2D(light,v+delta*68.).rgb;
 }
 }
 if(blur>1.&&fxQuality==2){
  for(int j=1;j<=12;j++){
   float f=float(j),phi=f*2.4+1.03;
   vec2 tap=v+px*vec2(cos(phi),sin(phi))*sqrt(f/12.)*blur;
   float tapZ=planes.x*planes.y/mix(planes.y,planes.x,texture2D(depth,tap).x);
   float w=1.-smoothstep(dockFocus?25.:14.,dockFocus?86.:66.,abs(distanceZ-tapZ));
   c+=texture2D(frame,tap).rgb*w;dofWeight+=w;
  }
 }
 c=c/dofWeight+(fxQuality>0?0.:.48)*glow/9.;
 if(fxQuality>0&&z<.99999){
  vec3 pos=unprojectPoint(v,z);
  bool wet=mapStyle?abs(pos.y-mapLight.w)<.064:riverFx&&abs(pos.y+4.4)<.09;
  float sky=cloud(pos.xz);
  float frost=riverFx?0.:smoothstep(407.,640.,-pos.x);
  vec3 beamColor=mix(riverFx?vec3(1.,.422,.178):vec3(1.,.76,.34),vec3(.3,.75,1.),frost);
  if(wet&&fxQuality==2)c=riverReflection(pos,c);
  if(!wet){
   vec3 n=receiverNormal(v,pos);
   float occ=0.;
   for(int j=0;j<12;j++){
    float k=float(j),angle=k*2.4;
    vec2 uv=v+round(vec2(cos(angle),sin(angle))*(2.5+k*1.64))*px;
    vec3 diff=worldAt(uv)-pos;
    float r=length(diff);
    occ+=max(0.,dot(n,diff)-.21)/max(r,.01)*(1.-smoothstep(5.,22.,r));
   }
   c*=1.-min(.57,occ*.185);
   if(fxQuality==2&&pos.y<102.&&abs(n.y)>.28){
    vec3 tangent=normalize(cross(n,vec3(1.,0.,0.)));
    vec3 bitangent=cross(n,tangent),bounce=vec3(0.);
    for(int i=0;i<3;i++){
     float phi=float(i)*2.0944+.57;
     bounce+=diffuseRay(pos,n*.60+(cos(phi)*tangent+sin(phi)*bitangent)*.80,n);
    }
    c+=bounce*(.22+.52*min(c,vec3(.6)));
   }
  }
  float shade=smoothstep(.02,.92,sky);
  if(mapStyle){
   vec3 tint=mix(vec3(1.),shadeTint,.76);
   float dappling=mapLight.y*shade;
   vec3 key=mix(vec3(1.),sunTint,.115);
   c*=mix(key,tint,dappling);
   if(wet){
    vec2 swell=pos.xz;
    float phase=sin(swell.x*.104+sin(swell.y*.07)*3.)+cos(swell.y*.096-swell.x*.054);
    float a=sin(swell.y*.94+flowClock*.76+1.6*phase);
    float b=sin(swell.y*.39+swell.x*.13+flowClock*.34+cos(swell.x*.14)*2.1);
    float spec=smoothstep(1.48,1.99,a+b)*smoothstep(-.56,1.6,phase);
    c=c*vec3(.83,.9,.99)+spec*(.075+.32*sunlight(pos))*mix(sunTint,vec3(.62,.87,1.),.41);
   }
   beamColor=mix(sunTint,vec3(1.),.2);
  }
  else if(wet)c*=vec3(.44,.63,1.05);
  else{
   vec3 key=riverFx?vec3(.96,.94,.88):vec3(1.16,1.05,.86);
   vec3 cool=riverFx?vec3(.23,.33,.69):vec3(.32,.46,.62);
   c*=mix(key,cool,shade*.88);
   c=mix(c,vec3(.29,.75,1.26)*dot(c,vec3(.62,.5,.2)),frost*.91);
  }
  if(fxQuality==2&&pos.y<117.&&(!mapStyle||mapLight.x>0.)){
   vec3 dir=normalize(eyePos-pos);
   float lit=0.;
   // Intersect each camera ray with sunlit dust under drifting gaps.
   // Project gaps into the light's coordinates so the shafts track the world.
   float warm=0.;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   for(int k=0;k<14;k++){
    vec3 q=pos+dir*((float(k)+jitter)*9.);
    vec2 g=q.xz-q.y*solar.xz/solar.y;
    float haze=smoothstep(0.,12.,q.y)*(1.-smoothstep(50.,111.,q.y));
    float dust=sunlight(q)*haze;
    float gap=1.-smoothstep(.06,.61,cloud(g*.82));
    float ribbon=sin(dot(g,vec2(.058,.027))+.42*cos(g.y*.062)+flowClock*.081);
    float slit=smoothstep(.74,.996,sin(dot(g,vec2(.108,-.029))+.26*cos(g.x*.09)));
    // Narrower breaks in the low sun, projected along the same shadow rays.
    if(mapStyle){
     float opening=sin(dot(g,vec2(.069,-.034))+.38*sin(g.y*.044)+flowClock*.05);
     float broad=.32+.68*smoothstep(-.6,.91,cos(g.x*.026+g.y*.019));
     lit+=dust*broad*(.09+.56*gap+.9*smoothstep(.46,.98,opening));
     continue;
    }
    float across=riverFx?g.x-.96*g.y+603.:g.x-.64*g.y-316.;
    float drift=sin(flowClock*.085)*6.;
    float u=across+drift;
    float core=exp(-pow(abs(u)/19.,2.))+.52*exp(-pow(abs(u+40.)/8.,2.));
    float flank=exp(-pow(abs(u)/63.,2.));
    lit+=dust*(core*.56+flank*.23);
    lit+=dust*slit*(riverFx?.52:.37)*(1.-.83*shade);
    lit+=dust*gap*(.14+.86*smoothstep(.05,1.,ribbon));
    warm+=dust*exp(-dot((g-vec2(-441.,218.))/vec2(102.,90.),(g-vec2(-441.,218.))/vec2(102.,90.)));
   }
   float shafts=(lit*(riverFx?.37:.325)+(riverFx?warm*.23:0.))/14.;
   if(mapStyle)shafts=mapLight.x*lit/14.;
   c+=beamColor*shafts*(wet?.24:1.);
  }
 }
 vec2 p=v-.5;
 if(fxQuality>0){
  vec2 d=(v-vec2(riverFx?.535:.48,.529))*vec2(1.5,1.86);
  float vig=1.-(fxQuality==2?.84:.59)*smoothstep(.30,1.14,length(d));
  if(mapStyle)vig=1.-mapLight.z*(fxQuality==2?1.:.68)*smoothstep(battleOptics?.5:.32,1.14,length(d));
  c*=vig;
  c+=glow*(subject?.014:.131)*sqrt(vig);
  if(subject)c=mix(c,original,.81);
  if(mapStyle&&battleOptics&&!subject){
   float signal=max(original.r-max(original.g,original.b),original.b-max(original.r,original.g));
   c=mix(c,original,.93*smoothstep(.19,.37,signal));
  }
  c+=vec3(.002,.0015,.006);
 }else{
  c*=1.0-lens.z*dot(p,p);
  c+=vec3(.006,.004,.013);
 }
 // Visibility must apply after bloom and DOF, so neither can reveal a
 // distant sprite or floor cell hidden by darkness or a solid corner.
 if(dungeonFog&&z<.99999){
  vec2 q=(unprojectPoint(v,z).xz/24.+sightBounds.xy+.5)/sightBounds.zw;
  float visibility=0.;
  if(all(greaterThanEqual(q,vec2(0.)))&&all(lessThanEqual(q,vec2(1.))))visibility=texture2D(seenTiles,q).r;
  // Only the visible party cel at its actual camera depth bypasses the mask.
  // This preserves a hammer overhanging a wall without exposing the floor there.
  for(int j=0;j<4;j++){
   vec4 a=sightActors[j];
   if(a.w>.5&&abs(distanceZ-a.z)<.14&&all(lessThan(abs(v-a.xy),vec2(.085,.14))))visibility=1.;
  }
  c=mix(vec3(.00045,.00037,.00088),c,smoothstep(.05,.81,visibility));
 }
 // Filmic shoulder, followed by the display transfer function.
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
})
const passQuad = new T.Mesh(new T.PlaneGeometry(2, 2), finish)
screen.add(passQuad)
// Keep F8 in the top game session across same-origin campaign fields.
const gameHost=integrated&&new URLSearchParams(location.search).get('campaign')==='1'?parent:window
const graphics=gameHost.tinkatonGraphics??={level:2,pinned:false}
export function qualityLevel(cycle=false){
 if(cycle){graphics.level=(graphics.level+1)%3;graphics.pinned=true}
 document.body.dataset.lighting=['Base','Soft','Full'][graphics.level]
 return graphics.level
}
let applied=-1
function resizeView() {
  applied=graphics.level
  const w = integrated ? 1152 : innerWidth,
    h = integrated ? 648 : innerHeight,
    r = integrated ? [5/9,.75,1][applied] : Math.min(1.5, 1600 / w, devicePixelRatio)
  renderer.setPixelRatio(r)
  renderer.setSize(w, h, !integrated)
  buffer.setSize(Math.round(w * r), Math.round(h * r))
  bloom.setSize(Math.ceil((w * r) / 4), Math.ceil((h * r) / 4))
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  finish.uniforms.px.value.set(1 / (w * r), 1 / (h * r))
}
resizeView()
if (!integrated) window.addEventListener('resize', resizeView)
let last = 0
function draw(t) {
  const dt = Math.min(0.08, (t - last) / 1000)
  last = t
  const position = player.o.position
  let dx = keys.has('d') - keys.has('a'),
    dz = keys.has('s') - keys.has('w'),
    moving = dx || dz
  if (moving) {
    const a = Math.atan2(dx, dz)
    player.d = (Math.round((Math.atan2(dx, dz) * 4) / Math.PI) + 8) % 8
    const x = position.x + dt * 91 * Math.sin(a),
      z = position.z + dt * 91 * Math.cos(a)
    if (pass(x, position.z)) position.x = x
    if (pass(position.x, z)) position.z = z
  }
  const focus = new T.Vector3(position.x, 0, position.z - 72)
  camera.position
    .setFromSphericalCoords(dist, Math.PI / 2 - pitch, 0)
    .add(focus)
  camera.lookAt(focus)
  scene.fog.near = dist + 68
  scene.fog.far = dist + 520
  for (const u of characters) {
    const { o, sheets, d } = u,
      {
        t: map,
        w,
        h,
        durations,
        foot,
      } = u === player && moving ? sheets.Walk : sheets.Idle
    let f = 0,
      clock = (t * 0.06) % durations.reduce((x, y) => x + y)
    while (f < durations.length - 1 && clock >= durations[f])
      clock -= durations[f++]
    map.offset.set(f * map.repeat.x, 1 - (d + 1) * map.repeat.y)
    o.material.map = map
    const k = 1.1
    o.scale.set(w * k, h * k, 1)

    o.quaternion.copy(camera.quaternion)
    o.position.y = (foot * k) / Math.cos(pitch)
  }
  updateCutaway(position, dt)
  lights.forEach(({ light, power }, i) => {
    light.intensity =
      power *
      (1 +
        0.061 * Math.sin(0.005 * t + i * 7) +
        0.028 * Math.sin(0.016 * t + i))
  })
  ripple.map.center.set(0.5, 0.5)
  ripple.map.rotation = t * 0.00008
  spray(t)
  nativeCast(scene,3,player.o,characters.map(c=>c.o),t)
  composite()
  requestAnimationFrame(draw)
}
export function reviewFrame(world, view, depth) {
  world.userData.castSpriteFrame?.(view)
  finish.uniforms.focus.value = depth
  finish.uniforms.lens.value.set(90, 3, 0.95)
  bright.uniforms.threshold.value = world.userData.bloomThreshold ?? 0.85
  composite(world, view)
}
export { renderer }
function composite(world = scene, view = camera) {
  if(integrated&&applied!==graphics.level)resizeView()
  if (world === scene) reflectBank()
  renderer.setRenderTarget(buffer)
  renderer.render(world, view)
  const lightRig=world.userData.daylight
  const u=finish.uniforms
  u.fxQuality.value=0
  u.mapStyle.value=lightRig?.id!=null
  u.battleOptics.value=!!lightRig?.combat
  u.dockFocus.value=!!lightRig?.dockFocus
  const fog=world.userData.dungeonVisibility
  u.dungeonFog.value=!!fog
  u.seenTiles.value=fog?.texture??null
  if(fog){
   u.sightBounds.value.set(fog.w,fog.d,2*fog.w+1,2*fog.d+1)
   const actorPoint=new T.Vector3()
   u.sightActors.value.forEach((out,i)=>{
    const o=fog.subjects?.[i]
    if(!o){out.set(0,0,0,0);return}
    o.getWorldPosition(actorPoint)
    const depth=-actorPoint.clone().applyMatrix4(view.matrixWorldInverse).z
    const uv=actorPoint.project(view)
    out.set((uv.x+1)*.5,(uv.y+1)*.5,depth,1)
   })
   u.forwardVP.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
   u.inverseVP.value.copy(u.forwardVP.value).invert()
  }
  if(lightRig?.quality && lightRig.sun.shadow.map && renderer.capabilities.isWebGL2){
   u.fxQuality.value=lightRig.quality
   u.solar.value.copy(lightRig.sun.position).normalize()
   if(u.mapStyle.value){
    u.mapLight.value.set(lightRig.rays,lightRig.shade,lightRig.edge,lightRig.water)
    u.shadeTint.value.setHex(lightRig.tint);u.sunTint.value.copy(lightRig.sun.color)
    u.solar.value.subVectors(lightRig.sun.position,lightRig.sun.target.position).normalize()
   }
   const planeDepth=o=>-o.getWorldPosition(new T.Vector3()).applyMatrix4(view.matrixWorldInverse).z
   u.actorDepth.value.fill(-1)
   if(lightRig.subject){
    u.focus.value=planeDepth(lightRig.subject)
    u.actorDepth.value[0]=u.focus.value
    let j=1
    if(!lightRig.dockFocus){
     for(const o of lightRig.protected||[])if(o.visible&&o!==lightRig.subject&&j<24)u.actorDepth.value[j++]=planeDepth(o)
     for(const o of world.children)if(o.isSprite&&o.visible&&j<24)u.actorDepth.value[j++]=planeDepth(o)
    }
   }
   u.flowClock.value=lightRig.seconds||0
   u.riverFx.value=lightRig.river
   u.forwardVP.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
   u.inverseVP.value.copy(u.forwardVP.value).invert()
   u.eyePos.value.copy(view.position)
   u.lightVP.value.copy(lightRig.sun.shadow.matrix)
   u.sunDepth.value=lightRig.sun.shadow.map.texture
  }
  passQuad.material = bright
  renderer.setRenderTarget(bloom)
  renderer.render(screen, ortho)
  if(u.fxQuality.value){
   softLight.setSize(bloom.width,bloom.height)
   passQuad.material=feather
   feather.uniforms.source.value=bloom.texture
   feather.uniforms.axis.value.set(1/bloom.width,0)
   renderer.setRenderTarget(softLight)
   renderer.render(screen,ortho)
   feather.uniforms.source.value=softLight.texture
   feather.uniforms.axis.value.set(0,1/bloom.height)
   feather.uniformsNeedUpdate=true
   renderer.setRenderTarget(bloom)
   renderer.render(screen,ortho)
  }
  passQuad.material = finish
  renderer.setRenderTarget(null)
  renderer.render(screen, ortho)
}
if (!integrated) requestAnimationFrame(draw)

// Main game shares the preview's materials, camera, cutaway and HDR pipeline.
const worlds = new Map([[3, town]])

const party = new T.Group()
const slots = []
// Clover Road. The painted sun comes from the upper right. Keep gameplay
// cells level and attach the foreground and background to the same coordinates.
const roadLook = {
  sky: 0xcad9ff,
  bounce: 0x947054,
  ambient: 1.27,
  sun: 0xffdfab,
  strength: 2.72,
  pitch: 0.69,
  distance: 635,
  sharp: 94,
  blur: 4.2,
  bloom: 0.96,
  vignette: 0.95,
  shadowWidth: 336,
  wind: 0.64,
}
const motionAllowed = !matchMedia('(prefers-reduced-motion: reduce)').matches
function buildRoad(image, light) {
  crowns.length = trunks.length = 0
  const look = roadLook,
    world = scene
  const time = { value: 0 }
  const sun = world.children.find((o) => o.isDirectionalLight)
  const sky = world.children.find((o) => o.isHemisphereLight)
  sky.color.set(look.sky)
  sky.groundColor.set(look.bounce)
  sky.intensity = look.ambient
  sun.color.set(look.sun)
  sun.intensity = look.strength
  sun.castShadow = true
  world.add(sun.target)
  const extent = look.shadowWidth
  Object.assign(sun.shadow.camera, {
    left: -extent,
    right: extent,
    top: extent * 0.7,
    bottom: -extent * 0.7,
    near: 5,
    far: 1220,
  })
  sun.shadow.mapSize.set(768, 768)
  sun.shadow.normalBias = 0.37
  sun.shadow.camera.updateProjectionMatrix()
  const geo = new T.PlaneGeometry(2400, 681, 300, 96)
  geo.rotateX(-Math.PI / 2)
  geo.translate(960, 0, 340.5)
  const v = geo.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i)
    geo.attributes.uv.setX(i, Math.min(x < 0 ? -x : x, 3840 - x) / 1920)
    const rise = Math.max(0, 263 - z)
    v.setY(
      i,
      rise * (0.38 + 0.045 * Math.sin(x * 0.018) + 0.02 * Math.cos(x * 0.08)) -
        Math.min(39, Math.max(0, z - 424) * 0.47),
    )
  }
  geo.computeVertexNormals()
  const map = new T.Texture(image)
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  map.anisotropy = 4
  const path = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.43,
    roughness: 0.88,
  })
  path.onBeforeCompile = (shader) => {
    shader.uniforms.roadTime = time
    shader.vertexShader =
      'varying vec3 lane;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nlane=position;',
      )
    shader.fragmentShader =
      'varying vec3 lane;uniform float roadTime;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
   vec2 sampleUV=vMapUv;
   float falls=(1.-smoothstep(41.,68.,abs(lane.x-858.)))*smoothstep(40.,95.,lane.z)*(1.-smoothstep(211.,246.,lane.z));
   sampleUV.y+=falls*.003*sin(lane.z*.28-roadTime*6.+sin(lane.x*.61)*1.8);
   sampleUV.x+=smoothstep(487.,535.,lane.z)*.003*sin(roadTime*2.+lane.z*.62);
   diffuseColor*=texture2D(map,sampleUV);
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   vec2 q=lane.xz*.018+vec2(roadTime*.19,roadTime*.07);
   float cloud=sin(q.x+q.y)+.67*cos(q.y*1.64-q.x*.52)+.35*sin(q.x*2.+q.y*3.);
   float bands=sin((lane.x+lane.z*.97)*.09+.4*sin(roadTime))+sin((lane.x+lane.z)*.21);
   vec3 shade=mix(vec3(.42,.52,.71),vec3(1.07,1.,.9),smoothstep(-1.3,.95,cloud+.3*bands));
   outgoingLight*=shade;
   outgoingLight*=1.+.13*smoothstep(.45,2.,bands)*smoothstep(.08,1.2,cloud);
   outgoingLight+=vec3(.11,.19,.21)*falls*smoothstep(.5,1.,diffuseColor.r);
   #include <opaque_fragment>
 `,
        )
  }
  const roadSurface=mesh(geo, path, 0, 0, 0, false)
  world.add(terrainSkirt(roadSurface,{west:128,east:128,north:240,south:104,relief:19}))
  // Thick grass and small flowers on separate depth planes, with rooted stems.
  const blades = [],
    flowers = [],
    stones = []
  for (let i = 0; i < 1800; i++) {
    const x = random() * 1920,
      z = i % 2 ? 268 + random() * 20 : 427 + random() * 28
    const height = 4 + random() * 10,
      y = -Math.max(0, z - 424) * 0.47
    blades.push([
      x,
      y + height * 0.42,
      z,
      1.5,
      height,
      1.1,
      new T.Color().setHSL(
        0.18 + random() * 0.085,
        0.52,
        0.14 + random() * 0.17,
      ),
    ])
    if (i % 5 === 0)
      flowers.push([
        x,
        y + height,
        z,
        1.65,
        1.35,
        1.65,
        [0xe8a538, 0xecc47b, 0xada1dc, 0xf2e6bc][i % 4],
      ])
    if (i % 9 === 0)
      stones.push([
        x,
        y,
        z,
        3 + random() * 5,
        2 + random() * 3,
        4 + random() * 4,
        0x88775a,
      ])
  }
  batch(new T.ConeGeometry(1, 1, 4), blades)
  const meadow = world.children.at(-1)
  meadow.material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = time
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=(position.y+.5)*sin(wind*1.6+instanceMatrix[3].x*.1)*.78;',
      )
  }
  batch(new T.IcosahedronGeometry(1), flowers)
  batch(new T.DodecahedronGeometry(), stones)
  // Stone wayposts, stacked cargo and a direction board at the village end.
  for (const x of [100, 354, 1495, 1784]) {
    const z = 265
    box(x, 13, z, 5, 31, 5, bark)
    box(x, 30, z, 10, 2, 9, timber)
    box(
      x,
      24,
      z,
      7,
      10,
      6,
      new T.MeshStandardMaterial({
        emissive: 0xffae49,
        emissiveIntensity: 3.6,
      }),
    )
    light(x, z + 9, 0xffa34c, 2300, 84)
    glow(x, 24, z + 5, 33, 0.48)
    shade(x, z, 32, 17)
  }
  for (const [x, y] of [
    [225, 11],
    [248, 11],
    [239, 33],
    [1740, 11],
  ]) {
    box(x, y, 268, 21, 21, 21, timber)
    for (const o of [-9, 9]) box(x + o, y, 279, 2, 21, 2, bark)
    box(x, y, 279, 24, 2, 2, bark).rotation.z = 0.76
  }
  for (const x of [493, 1160, 1680]) {
    box(x, 19, 263, 5, 40, 6, bark)
    box(x, 33, 267, 39, 14, 3, timber)
    box(x, 33, 269, 26, 2, 1, wood)
    for (const d of [-1, 1])
      box(x + 10, 33 + 3 * d, 269, 10, 2, 1, wood).rotation.z = -d * 0.65
  }
  // Shafts are anchored in the scene and recede behind the walkable strip.
  const beam = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock: time },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float clock;void main(){
 float width=.45-.28*v.y;
 float x=abs(v.x-.5+.04*sin(clock*.55));
 float a=(1.-smoothstep(.02,width,x))*sin(v.y*3.14159);
 gl_FragColor=vec4(1.,.76,.38,a*.095);
 }`,
  })
  for (const x of [320, 740, 850, 905, 1221, 1270, 1334, 1700]) {
    const shaft = mesh(
      new T.PlaneGeometry(80 + random() * 70, 308),
      beam,
      x,
      100,
      194 + random() * 58,
      false,
    )
    shaft.visible = false // retain seeded placement, use shadow-traced scattering only
  }
  // Side wings close the views beyond the two endpoints.
  for (const x of [-80, 2000]) {
    for (let j = 0; j < 19; j++)
      tree(x + random() * 48 - 24, j * 32, 86 + random() * 84)
  }
  for (let i = 0; i < 42; i++)
    tree(random() * 1920, 606 + random() * 52, 70 + random() * 29)
  batch(new T.IcosahedronGeometry(1), crowns)
  batch(new T.CylinderGeometry(0.72, 1, 1, 7), trunks)
  crowns.length = trunks.length = 0
  world.userData.tick = (t, position, combat) => {
    time.value = motionAllowed ? t * 0.001 * look.wind : 0
    const anchor = Math.round(position.x / 24) * 24
    sun.target.position.set(anchor, 0, 332)
    sun.position.set(anchor + 335, 420, 102)
    sun.intensity = 3.16 * (1 - 0.16 * combat)
    renderer.shadowMap.needsUpdate = true
  }
  return world
}

if(integrated)qualityLevel()
if(integrated)window.addEventListener('keyup',e=>{
 if(e.key==='F8'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.querySelector('#journey iframe')){
  qualityLevel(true)
 }
})
function earlyLighting(world,key){
 const source=world.children.find(o=>o.isDirectionalLight),ambient=world.children.find(o=>o.isHemisphereLight)
 const rig=lightMap(world,key,source,ambient)
 if(!source.castShadow){
  source.castShadow=true;world.add(source.target)
  const room=typeof key==='string'
  source.target.position.set(room?288:356,0,245)
  source.position.set(room?104:135,420,room?116:80)
  Object.assign(source.shadow.camera,{left:-490,right:490,top:416,bottom:-416,near:1,far:1300})
  source.shadow.camera.updateProjectionMatrix();source.shadow.mapSize.set(1024,1024)
  source.shadow.normalBias=.45
  world.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial)o.receiveShadow=true})
 }
 hammerGlow(world,key,world.userData.lamp)
 return rig
}
function buildArea(key, image) {
  const trail = key === 2,
    room = typeof key === 'string'
  scene = new T.Scene()
  worlds.set(key, scene)
  scene.background = new T.Color(trail ? 0x677458 : 0x0c0c1b)
  scene.fog = new T.Fog(trail ? 0xb5b491 : 0x161428, 650, 1030)
  scene.add(
    new T.HemisphereLight(
      trail ? 0xfff5df : 0xcad6ff,
      0xafa0a1,
      trail ? 1.42 : 1.28,
    ),
  )
  const keyLight = new T.DirectionalLight(
    trail ? 0xffebc7 : room ? 0xffddb4 : 0xb8c8ff,
    trail ? 3 : room ? 1.6 : 1.05,
  )
  keyLight.position.set(120, 240, 95)
  scene.add(keyLight)
  const light = (x, z, color, intensity, range) => {
    const lamp = new T.PointLight(color, intensity, range)
    lamp.position.set(x, 35, z)
    scene.add(lamp)
  }
  if (room) {
    const inn = key === 'inn'
    // Plank floor, back wall and furnishings surround the existing walkable grid.
    const woodMat = grain(0x724436, 4, 1, 0.37)
    box(288, -4, 260, 460, 8, 250, woodMat)
    for (let z = 138; z < 385; z += 10)
      box(288, 0.15, z, 460, 0.3, 9.65, z % 3 ? bark : woodMat)
    const wall = surface(1254, 254)
    wall.drawImage(image, 0, inn ? 629 : 0, 1254, 254, 0, 0, 1254, 254)
    box(
      288,
      54,
      135,
      456,
      108,
      15,
      new T.MeshStandardMaterial({ map: tex(wall) }),
    )
    for (const x of [62, 514]) {
      box(x, 48, 252, 11, 96, 246, wood)
      for (const z of [151, 230, 313]) box(x, 52, z, 17, 104, 15, stone)
    }
    // Unproject each scanline of the trapezoidal rug into a complete rectangle.
    const rug = surface(512, 192)
    for (let i = 0; i < 192; i++) {
      const f = i / 191
      const left = inn ? 395 - 43 * f : 428 - 30 * f
      const right = inn ? 859 + 42 * f : 844 + 33 * f
      rug.drawImage(
        image,
        left,
        (inn ? 1003 : 332) + f * (inn ? 186 : 162),
        right - left,
        1,
        0,
        i,
        512,
        1,
      )
    }
    box(
      288,
      0.78,
      260,
      186,
      0.88,
      inn ? 103 : 96,
      new T.MeshStandardMaterial({ map: tex(rug) }),
    )
    // Windows have projecting sills, frames and inset glazing.
    for (const x of inn ? [177, 393] : [216, 369]) {
      for (const dx of [-31, 31]) box(x + dx, 58, 145, 4, 95, 7, bark)
      box(x, 24, 149, 69, 4, 13, timber)
      box(x, 101, 147, 69, 5, 9, bark)
      for (const dx of [-22, 22]) {
        round(x + dx, 30, 150, 4, 3, 9, 0x984730)
        for (let k = 0; k < 6; k++)
          mesh(
            new T.IcosahedronGeometry(2.5),
            k % 2 ? 0xaf5264 : 0x648346,
            x + dx + 4 * Math.cos(k),
            35 + (k % 3),
            150 + 3 * Math.sin(k),
          )
      }
    }
    box(288, 105, 145, 456, 6, 8, wood)
    box(288, 4, 147, 456, 8, 8, bark)
    if (inn) {
      // Bring the complete hearth forward from the wall.
      const hearth = surface(424, 268)
      hearth.drawImage(image, 414, 655, 424, 268, 0, 0, 424, 268)
      box(
        288,
        52,
        148,
        148,
        104,
        20,
        new T.MeshStandardMaterial({ map: tex(hearth) }),
      )
      for (const x of [215, 361]) box(x, 34, 159, 9, 68, 12, stone)
      box(288, 69, 161, 163, 6, 19, timber)
      box(288, 4, 163, 160, 8, 25, stone)
      for (let x = 255; x <= 321; x += 11) box(x, 12, 162, 1.6, 14, 2, iron)
      box(288, 13, 162, 72, 2, 2, iron)
      glow(288, 21, 165, 74, 0.53)
    } else {
      for (const x of [246, 350]) box(x, 50, 150, 6, 100, 13, bark)
      for (const y of [8, 31, 54, 78, 98]) box(298, y, 151, 109, 4, 17, wood)
      for (let i = 0; i < 12; i++) {
        const x = 255 + (i % 6) * 16,
          y = 38 + 23 * Math.floor(i / 6)
        round(x, y, 155, 4, 4, 9, i % 2 ? 0x4a927a : 0x675995)
        round(x, y + 6, 155, 2, 2, 4, 0xc5ae85)
      }
    }
    for (const x of [106, 470]) {
      box(x, 9, 182, 55, 18, 76, wood)
      if (!inn) {
        box(x, 20, 182, 52, 6, 72, grain(0x406551, 1, 1))
        for (const d of [-1, 1])
          for (const z of [148, 217]) box(x + 25 * d, 16, z, 4, 33, 4, bark)
        box(x, 23.5, 178, 51, 2, 4, 0xd9ac67)
        box(x, 23.5, 211, 51, 2, 3, 0xd9ac67)
        box(x, 25, 160, 40, 5, 17, 0xffedc9)
      } else {
        barrel(x, 243)
        barrel(x, 274)
        round(x, 20, 182, 26, 26, 5, timber)
        for (const d of [-1, 1]) round(x + d * 12, 26, 184, 4, 4, 7, 0xb5ad95)
      }
      light(x, 180, 0xffaf59, 4000, 138)
    }
    light(288, 170, 0xff9138, inn ? 8000 : 2300, 174)
    for (const x of [139, 443]) box(x, 19, 379, 175, 38, 12, wood)
    return scene
  }
  if (trail) {
    const world=buildRoad(image,light)
    crossingLightStage(world,'clover-road',(x,z)=>[(x+.5)*32,(z+34/55)*32]).update([{at:[3,10],index:0},{at:[59,10],index:1}])
    return world
  }
  const width = 736,
    depth = 482
  const texture = new T.Texture(image)
  texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  texture.needsUpdate = true
  // Raise the outer cliff faces and riverbanks while keeping all playable cells level.
  const geo = new T.PlaneGeometry(width, depth, 92, 72)
  geo.rotateX(-Math.PI / 2)
  geo.translate(width / 2, 0, depth / 2)
  const points = geo.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i)
    const edge = Math.max(0, 66 - z, Math.abs(x - 368) - 260, z - 442)
    const height = edge * 1.13
    points.setY(i, height * (0.89 + 0.15 * random()))
  }
  geo.computeVertexNormals()
  const caveFloor=mesh(
    geo,
    new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.84,
      bumpMap: texture,
      bumpScale: 0.5,
    }),
    0,
    0,
    0,
    false,
  )
  scene.add(terrainSkirt(caveFloor,{west:176,east:176,north:224,south:152,relief:42}))
  {
    const crystal = key === 0
    for (const side of [-1, 1]) {
      for (let i = 0; i < 28; i++) {
        const z = 70 + random() * 365,
          x = 368 + side * (287 + random() * 65)
        const rock = mesh(
          new T.DodecahedronGeometry(18 + random() * 19),
          0x332f40,
          x,
          5,
          z,
        )
        rock.scale.y = 1.5
        if (crystal) {
          const color = i % 3 ? 0x59ecff : 0xce84ff
          const shard = round(
            x - side * 13,
            23,
            z,
            1,
            9,
            36 + random() * 50,
            new T.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: 0.47,
              roughness: 0.23,
            }),
            5,
          )
          shard.rotation.z = (random() - 0.5) * 0.75
        }
      }
      light(368 + side * 216, 205, crystal ? 0x53e4ff : 0xffac62, 8100, 204)
      box(368 + side * 61, 34, 46, 10, 68, 12, wood)
    }
    box(368, 68, 46, 138, 10, 13, wood)
    light(368, 61, key === 1 ? 0xffdb9e : 0x77edff, 6200, 151)
    if(key===1||key===4)crossingLightStage(scene,'mine',(x,z)=>[(x+.5)*32,(z+34/55)*32]).update([{at:[11,12],index:3}])
    const lamp = new T.PointLight(0xffcb8e, 5000, 172)
    scene.add(lamp)
    scene.userData.lamp = lamp
    if (key === 4)
      for (const x of [7, 8, 15]) {
        const z = 212
        for (let i = 0; i < 6; i++)
          mesh(
            new T.DodecahedronGeometry(6 + random() * 6),
            0x595260,
            x * 32 + 9 + random() * 14,
            5 + random() * 9,
            z - 7 + random() * 14,
          )
      }
  }
  return scene
}
const footPos = new T.Vector3(),
  up = new T.Vector3(),
  probe = new T.Vector3()
let inTown = false,
  tilt = 0
function worldPoint(x, y) {
  return probe.set(
    x * (inTown ? 1 / 3.9 : 0.5),
    0,
    (y + 14) * (inTown ? 0.36 : 32 / 55),
  )
}
function project(x, y) {
  const v = worldPoint(x, y).project(camera)
  return { x: (1 + v.x) * 576, y: (1 - v.y) * 324 }
}
const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0)
function unproject(x, y) {
  ray.setFromCamera({ x: x / 576 - 1, y: 1 - y / 324 }, camera)
  ray.ray.intersectPlane(groundPlane, probe)
  return {
    x: probe.x * (inTown ? 3.9 : 2),
    y: probe.z / (inTown ? 0.36 : 32 / 55) - 14,
  }
}
function spriteSlot() {
  const o = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ alphaTest: 0.45 }),
  )
  party.add(o)
  return { o, textures: new Map(), flat:o.material,
    lit:new T.MeshLambertMaterial({alphaTest:.45,emissive:0x20192d,emissiveIntensity:.21}) }
}
// Ground decals depth-test against actors, including the hammer.
const marks = [],
  patterns = new Map()
function showWarnings(warnings) {
  let i = 0
  for (const { z, e } of warnings) {
    const stage = e.melee ? 1 : e.remaining
    if (!patterns.has(stage)) {
      const c = surface(64, 64)
      c.fillStyle = ['', '#f1132caa', '#ff782696', '#ffcf3388'][stage]
      c.fillRect(1, 1, 62, 62)
      c.lineWidth = 2
      c.strokeStyle = ['', '#ff9090', '#ffbc68', '#fff4a5'][stage]
      c.strokeRect(2, 2, 60, 60)
      patterns.set(
        stage,
        new T.MeshBasicMaterial({
          map: tex(c),
          transparent: true,
          depthWrite: false,
        }),
      )
    }
    if (!marks[i]) {
      const m = new T.Mesh(new T.PlaneGeometry(32, 32), patterns.get(stage))
      m.rotation.x = -Math.PI / 2
      party.add(m)
      marks.push(m)
    }
    const m = marks[i++]
    m.material = patterns.get(stage)
    m.position.set(z.x * 32 + 16, 0.65, z.y * 32 + (34 * 32) / 55)
    m.visible = true
  }
  for (; i < marks.length; i++) marks[i].visible = false
}
function nativeCast(world,key,lead,actors,time){
 if(!lead)return
 const title=typeof key==='string'
 const cast=world.userData.nativeCast??=environmentSpriteShadows(
  world,renderer,world.children.find(o=>o.isDirectionalLight),null,{
   surface:'native walkable floor',surfaceY:title?1.35:key===3?.57:.36,
   canal:key===3,localDepth:false
  })
 cast.step(camera,lead,actors,[],graphics.level,time)
}
function renderGame(
  t,
  dt,
  key,
  background,
  playerPoint,
  actors,
  fighting,
  warnings,
) {
  showWarnings(warnings)

  inTown = key === 3
  const switched = scene !== worlds.get(key) || party.parent !== scene
  if (switched) {
    scene = worlds.get(key) ?? buildArea(key, background)
    scene.add(party)
    renderer.shadowMap.needsUpdate = true
    lastPosition.setScalar(-1)
    radius.value = targetRadius = 0
  }
  footPos.copy(worldPoint(playerPoint.x, playerPoint.y))
  tilt = T.MathUtils.damp(tilt, fighting ? 1 : 0, 7, dt)
  const road = key === 2
  const angle = T.MathUtils.lerp(
    inTown ? pitch : road ? roadLook.pitch : 0.79,
    1.26,
    tilt,
  )
  const room = typeof key === 'string'
  const distance = room
    ? 515
    : inTown
      ? dist
      : T.MathUtils.lerp(road ? roadLook.distance : 550, 685, tilt)
  const focus = footPos.clone()
  focus.z -= inTown ? 60 : 32 * (1 - tilt)
  if (room) focus.set(288, 0, 229)
  else if (!inTown) {
    focus.z = key === 2 ? 321 : clamp(focus.z, 165, 333)
    focus.x = key === 2 ? clamp(focus.x, 227, 1693) : clamp(focus.x, 262, 474)
  }
  camera.position
    .setFromSphericalCoords(distance, Math.PI / 2 - angle, 0)
    .add(focus)
  camera.lookAt(focus)
  camera.updateMatrixWorld()
  finish.uniforms.focus.value = road
    ? -probe.copy(footPos).applyMatrix4(camera.matrixWorldInverse).z
    : distance - (inTown ? 50 : 18)
  finish.uniforms.lens.value.set(
    road ? roadLook.sharp : 75,
    road ? roadLook.blur : 4.8,
    road ? roadLook.vignette : 0.99,
  )
  bright.uniforms.threshold.value = road ? roadLook.bloom : 0.85
  const rig=scene.userData.daylight??earlyLighting(scene,key)
  rig.quality=graphics.level;rig.seconds=motionAllowed?t*.001:0;rig.combat=fighting||tilt>.25
  bright.uniforms.threshold.value=scene.userData.bloomThreshold
  scene.userData.tick?.(t, footPos, tilt)
  scene.fog.near = distance + 85
  scene.fog.far = distance + 510
  if (inTown) {
    updateCutaway(footPos, dt)
    lights.forEach(
      ({ light, power }, i) =>
        (light.intensity =
          power *
          (1 +
            0.056 * Math.sin(0.005 * t + i * 7) +
            0.02 * Math.sin(0.016 * t + i))),
    )
    ripple.map.center.set(0.5, 0.5)
    ripple.map.rotation = t * 0.00008
    river.map.offset.x = t * 0.000027
    spray(t)
  }
  up.set(0, 1, 0).applyQuaternion(camera.quaternion)
  actors.forEach(({ x, y, w, h, im, f, row, hurt, hostile, opacity=1, tilt=0, sink=0 }, i) => {
    const { o, textures,flat,lit } = (slots[i] ??= spriteSlot())
    const villageResident=(inTown||room)&&i>0&&!hostile
    o.castShadow = false
    o.receiveShadow = !!hostile||villageResident
    o.userData.fieldEnemy=!!hostile
    o.userData.villageResident=villageResident
    o.material=hostile||villageResident?lit:flat
    o.visible = !!im.naturalWidth
    if (!o.visible) return
    let map = textures.get(im)
    if (!map) {
      map = new T.Texture(im)
      map.colorSpace = T.SRGBColorSpace
      map.minFilter = map.magFilter = T.NearestFilter
      map.generateMipmaps = false
      map.needsUpdate = true
      textures.set(im, map)
    }
    map.repeat.set(w / im.width, h / im.height)
    map.offset.set(f * map.repeat.x, 1 - (row + 1) * map.repeat.y)
    o.material.map = map
    o.material.color.setScalar(hurt ? 2.2 : 1)
    o.material.opacity=opacity;o.material.transparent=opacity<1;o.material.alphaTest=Math.max(.0001,.45*opacity)
    o.userData.noCastShadow=opacity<.45
    const k = inTown ? 0.87 : room ? 0.8 : 0.96
    o.scale.set(w * k, h * k, 1)
    // Screen-parallel quads, translated along camera up from their world-space feet.
    o.quaternion.copy(camera.quaternion)
    if(tilt)o.rotateZ(-tilt)
    o.position.copy(worldPoint(x, y))
    o.position.addScaledVector(up, 9 * k - sink)
    // Keep a sprite at a doorway clear of the wall behind its feet.
    const lift = 11 / camera.position.distanceTo(o.position)
    o.position.lerp(camera.position, lift)
    o.scale.multiplyScalar(1 - lift)
  })
  for (let i = actors.length; i < slots.length; i++)
    slots[i].o.visible = false
  const sprites=slots.slice(0,actors.length).map(item=>item.o)
  rig.protected=sprites.filter(o=>!o.userData.fieldEnemy&&!o.userData.villageResident)
  rig.subject=sprites[0]
  hammerGlow(scene,key,scene.userData.lamp).update(sprites[actors.findIndex(a=>a.species==='Tinkaton')])
  nativeCast(scene,key,sprites[0],sprites,t)
  composite()
  return renderer.domElement
}
function projectActorHead(index){
 const actor=slots[index]?.o
 if(!actor?.visible)return null
 const over=new T.Vector3(0,actor.scale.y/2,0).applyQuaternion(camera.quaternion)
 const v=over.add(actor.position).project(camera)
 return v.z>=-1&&v.z<=1?{x:(1+v.x)*576,y:(1-v.y)*324}:null
}
if (integrated) window.gameWorld = { renderGame, project, unproject, projectActorHead }
