import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as T from '../village/three.module.min.js'
import {cameraFootprint,centeredGround,terrainSkirt,worldGround,holdCameraAtCrossing} from '../village/world-coverage.mjs'
import {buildDungeon} from '../assets/environment/act1/shared/layout.mjs'
import {excavation} from '../assets/environment/act1/shared/excavation.mjs'
const manifest=JSON.parse(readFileSync(new URL('../assets/environment/act1/shared/manifest.json',import.meta.url)))
const porch={ruin:[2112,2016,-44],walls:[1856,1440,-44],court:[1856,1440,-44]}
const raycaster=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),2),vec=new T.Vector3()
test('all seventeen Act I cameras contain every conservative corner of playable floor',()=>{
 for(const {id,pitch,distance,profile,size} of manifest){
  const proc=['king','pine','dig','keep','marsh'].includes(id)
  const [wx,wz]=id==='mill'?[31,20]:id==='market'?[27,27]:porch[id]?[19,14]:proc?size.map(x=>(x-1)/2):id==='gate'||id==='pool'?[12,11]:[12,6]
  const halfX=wx*24,halfZ=wz*24,focusOffset=profile==='town'?60:profile==='road'?32:0
  const cover=centeredGround({halfX,halfZ,pitch,distance,focusOffset,minWidth:proc?4200:1600,minDepth:proc?2250:1200})
  const [w,d,z]=porch[id]??(id==='market'?[2500,2500,0]:[cover.width,cover.depth,0])
  const camera=new T.PerspectiveCamera(29,16/9,5,2100)
  for(const posX of [-halfX,halfX])for(const posZ of [-halfZ,halfZ]){
   const focus=new T.Vector3(posX,0,posZ-focusOffset)
   camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,0).add(focus)
   camera.lookAt(focus);camera.updateMatrixWorld()
   for(const y of [-1,1])for(const x of [-1,1]){
    raycaster.setFromCamera({x,y},camera)
    assert.ok(raycaster.ray.intersectPlane(ground,vec),id)
    assert.ok(Math.abs(vec.x)<w/2-24&&Math.abs(vec.z-z)<d/2-24,id+' '+vec.toArray())
   }
  }
 }
})
test('the checked seed envelope stays within the declared procedural terrain bounds',()=>{
 for(const {id,size} of manifest.filter(m=>['king','pine','dig','keep','marsh'].includes(m.id))){
  for(let seed=1;seed<=128;seed++)for(const open of id==='dig'?[false,true]:[false]){
   const d=id==='dig'?excavation(seed,open):buildDungeon(seed,id)
   assert.ok(d.cells.size>0)
   for(const cell of d.cells){
    const [x,z]=cell.split(',').map(Number)
    assert.ok(Math.abs(x)<=(size[0]-1)/2&&Math.abs(z)<=(size[1]-1)/2,id+':'+seed+' '+cell)
   }
  }
 }
})
test('native open mines and road cover both movement and combat camera envelopes',()=>{
 for(const [rect,cameras,fx,fz] of [[[-176,912,-224,634],[[.79,550],[1.26,685]],[262,474],[165,333]],[[-368,2288,-240,785],[[.69,635],[1.26,685]],[227,1693],[321,321]]]){
  for(const [pitch,d] of cameras){
   const f=cameraFootprint(pitch,d)
   assert.ok(fx[0]-f.x>rect[0]&&fx[1]+f.x<rect[1])
   assert.ok(fz[0]+f.north>rect[2]&&fz[1]+f.south<rect[3])
  }
 }
 const g=new T.PlaneGeometry(736,482,92,72)
 g.rotateX(-Math.PI/2);g.translate(368,0,241)
 const skirt=terrainSkirt(new T.Mesh(g),{west:176,east:176,north:224,south:152})
 skirt.geometry.computeBoundingBox()
 assert.ok(skirt.geometry.boundingBox.min.x<-175)
 assert.ok(skirt.geometry.boundingBox.max.z>633)
 const n=skirt.geometry.getAttribute('normal')
 assert.ok(Array.from({length:n.count},(_,i)=>n.getY(i)).every(y=>y>0))
 const sample=worldGround(new T.Mesh(new T.PlaneGeometry()),2000,1200,1000,600).geometry.getAttribute('uv')
 assert.deepEqual([sample.getX(0),sample.getY(0)],[-.5,1.5])
})
test('all four Aegislash palettes have registered real portraits and animation clips',()=>{
 const scope={window:{}}
 const look=runInNewContext(readFileSync(new URL('../story/aegislash-look.js',import.meta.url),'utf8')+'\nwindow.AegislashLook',scope)
 const sheets=runInNewContext(readFileSync(new URL('../story/combat-sheets.js',import.meta.url),'utf8')+'\ncombatSheets',{})
 for(const k of look.looks){
  assert.equal(look.expressions(k.key).length,k.blade?16:1)
  for(const mood of look.expressions(k.key))for(const mirrored of [false,true]){
   assert.ok(existsSync(new URL('../'+look.portrait(k.key,mood,mirrored),import.meta.url)))
  }
  const spec=sheets[k.key]
  assert.equal(Object.keys(spec).length,12)
  for(const move of Object.keys(spec))assert.ok(existsSync(new URL('../assets/'+k.folder+'/sprite/'+move+'-Anim.png',import.meta.url)))
 }
 assert.equal(look.key({shiny:true,blade:true}),'Aegislash/Blade/Shiny')
})

test('camera eases to a two-tile hold before open exits, without affecting its perpendicular axis',()=>{
 for(let i=0;i<4;i++){
  const axis=i<2?0:1,across=1-axis,sign=i%2===0?1:-1
  const at=[4,7],cells=[-1,0,1].map(d=>at.map((v,k)=>k===across?v+d:v));
  for(const distance of [0,1,2,3,4]){
   const pt=at.map((v,k)=>k===axis?v*24+sign*distance*24:v*24+18)
   const next=holdCameraAtCrossing(...pt,[{at,index:i,cells}])
   const viewDist=sign*(next[axis]-at[axis]*24)
   if(distance<=2)assert.equal(viewDist,48)
   if(distance===4)assert.equal(viewDist,96)
   assert.equal(next[across],pt[across])
   assert.deepEqual(holdCameraAtCrossing(...pt,[]),pt)
  }
 }
})
