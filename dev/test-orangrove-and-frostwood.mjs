import test from 'node:test'
import assert from 'node:assert/strict'
import {orchardFloor,orchardGroves,isOrchardTree} from '../assets/environment/act1/shared/orchard-floor.mjs'
import {frostUV,frostPixel,frostExitClear} from '../assets/environment/act1/shared/frost-surface.mjs'
import {orchardPath,orchardWalkPose} from '../assets/environment/act1/shared/orchard-walk.mjs'
import {buildDungeon} from '../assets/environment/act1/shared/layout.mjs'
import {crossingCells} from '../assets/environment/act1/shared/route-threshold.mjs'
test('Orangrove crates and berry rows are walkable; houses, trunks, and map boundary stay solid',()=>{
 assert.ok(orchardFloor(-5,-3)&&orchardFloor(5,4)&&orchardFloor(-12,-9))
 for(const [x,z] of orchardGroves)assert.equal(orchardFloor(x,z),!isOrchardTree(x,z))
 assert.ok(!orchardFloor(6,-6)&&!orchardFloor(-16,-17)&&!orchardFloor(28,0))
})
test('Frostwood ice is periodic, scales evenly on both axes, and never reverses direction',()=>{
 for(const lane of [true,false]){
  assert.deepEqual(frostPixel(0,.57,lane),frostPixel(1,.57,lane))
  assert.deepEqual(frostPixel(.31,0,lane),frostPixel(.31,1,lane))
 }
 assert.equal(frostUV(24,0)[0],-frostUV(0,24)[1])
 for(let z=-850;z<850;z+=24) assert.ok(frostUV(0,z+24)[1]<frostUV(0,z)[1])
})
test('both Upper Hillside mouths are clear without removing the north ice ridge or altering crossings',()=>{
 for(const side of [-1,1]) assert.ok(frostExitClear('hill',side*178,42,6)&&frostExitClear('pine',side*43*24,24))
 assert.equal(frostExitClear('hill',0,-110),false)
 assert.equal(frostExitClear('market',192,0),false)
 const hill=(x,z)=>x*x/80+z*z/15<=1
 for(let i=0;i<2;i++)assert.equal(crossingCells([i?8:-8,0],i,hill).length,3)
 for(let i=1;i<=128;i++){
  const d=buildDungeon(i,'pine')
  for(let side=0;side<2;side++)assert.equal(crossingCells(d.exits[side],side,(x,z)=>d.cells.has([x,z].join(','))).length,3)
 }
})
test('Sewaddle can enter from beyond the camera and stop next to Tsareena without crossing any solid props',()=>{
 const blocked=([x,z])=>x===-12&&z===-10||x===-12&&z===-9
 const open=(...p)=>orchardFloor(...p)&&!blocked(p)
 const path=orchardPath([12,-10],[-11,-10],open)
 assert.ok(path.length>8)
 assert.deepEqual(path.at(-1),[-11,-10])
 assert.ok(path.every((p,i)=>!i||open(...p)))
 const initial=orchardWalkPose(path,63,126),end=orchardWalkPose(path,Infinity,126)
 assert.equal(initial.walking,true);assert.equal(initial.progress,.5)
 assert.equal(end.walking,false);assert.deepEqual(end.to,[-11,-10])
})

test('large boss outlines use the same occupied cells as movement and leave warning fills alone',async()=>{
 const {readFile}=await import('node:fs/promises')
 const source=await readFile(new URL('../story/adventure.js',import.meta.url),'utf8')
 const world=await readFile(new URL('../assets/environment/act1/shared/scene.mjs',import.meta.url),'utf8')
 assert.match(source,/e\.boss&&e\.large&&e\.hp>0[^\n]+\.flatMap\(e=>owned\(e\)\)/)
 assert.match(world,/drawBossFootprint\(state\.bossFootprint\)/)
 assert.match(world,/border\.holes\.push\(hole\)/)
 assert.match(world,/for\(;i<bossRings\.length;i\+\+\)bossRings\[i\]\.visible=false/)
})

test('Orangrove cinematic walks commit unique occupancy and seat Sewaddle by Tsareena',async()=>{
 const {orchardWalk}=await import('../assets/environment/act1/shared/orchard-walk.mjs')
 const stash=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.matchMedia]
 globalThis.matchMedia=()=>({matches:false})
 const q=new Map();let clock=0,ticket=0
 globalThis.requestAnimationFrame=fn=>{q.set(++ticket,fn);return ticket}
 globalThis.cancelAnimationFrame=id=>q.delete(id)
 function run(){
  while(q.size){
   clock+=32;const t=[...q];q.clear()
   for(const [,fn] of t)fn(clock)
   assert.ok(clock<20000)
  }
 }
 const mk=(x,z)=>({visible:true,position:{x:x*24,y:2,z:z*24,set(x,y,z){this.x=x;this.y=y;this.z=z}},userData:{resident:{tile:[x,z],now:()=>clock}}})
 try{
  const actors=new Map([['Tsareena',mk(-3,-1)],['Lombre',mk(3,-1)],['Sewaddle',mk(8,1)],['Tropius',mk(7,1)]])
  const occupied=new Map([...actors].map(([,a])=>[String(a.userData.resident.tile),a]))
  const homes={Tsareena:[-12,-10],Lombre:[-17,4],Sewaddle:[12,-10],Tropius:[19,2]}
  let settles=0,callbacks=0
  const scenes=[]
  const base={actors,occupied,party:[[0,0]],walkable:orchardFloor,townSpot:(n,open)=>open(...homes[n])?homes[n]:null,settle:()=>settles++,camera:([x,z])=>x>7&&z<=3,draw:cut=>scenes.push(cut),done:()=>callbacks++}
  orchardWalk({...base,kind:'orchardDisperse'});run()
  assert.equal(settles,1);assert.equal(callbacks,1);assert.equal(occupied.size,4)
  for(const [n,a] of actors)assert.deepEqual(a.userData.resident.tile,homes[n])
  assert.ok(scenes.includes('orchard-disperse'))
  const sewaddle=actors.get('Sewaddle')
  orchardWalk({...base,party:[[-12,-9]],kind:'sewaddleApproach'})
  assert.ok(sewaddle.position.x>7*24)
  run()
  assert.equal(callbacks,2);assert.equal(occupied.size,4)
  assert.deepEqual(sewaddle.userData.resident.tile,[-11,-10])
  assert.ok(scenes.includes('sewaddle-approach'))
 }finally{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame,globalThis.matchMedia]=stash}
})
