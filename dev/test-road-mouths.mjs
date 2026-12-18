import {buildDungeon} from '../assets/environment/act1/shared/layout.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {orchardRoadFloor as floor,orchardRoadScenery as scenery,roadCameraMouths} from '../assets/environment/act1/shared/road-mouths.mjs'
import {crossingCells} from '../assets/environment/act1/shared/route-threshold.mjs'
import {holdCameraAtCrossing} from '../village/world-coverage.mjs'
test('Orchard Road ends at its south turn and still connects Cloverbridge to Orangrove',()=>{
 assert.deepEqual(crossingCells([7,6],3,floor),[[6,6],[7,6],[8,6]])
 assert.deepEqual(crossingCells([-12,0],0,floor),[[-12,-1],[-12,0],[-12,1],[-12,2],[-12,3]])
 const cells=[[7,5]],seen=new Set(['7,5'])
 for(const [x,z] of cells)for(const [a,b] of [[x+1,z],[x-1,z],[x,z-1],[x,z+1]]){
  const id=[a,b].join(',')
  if(floor(a,b)&&!seen.has(id)){cells.push([a,b]);seen.add(id)}
 }
 assert.ok(seen.has('-12,0'))
 assert.ok(cells.every(([x])=>x<=8))
 for(let x=9;x<=24;x++)for(let z=-15;z<=6;z++)assert.ok(!floor(x,z))
 assert.ok(scenery(-16,-1)&&!floor(-16,-1))
 assert.ok(scenery(8,8)&&!floor(8,8))
})
test('Bramblewood stops both camera axes for the final two walkable tiles on either exit',()=>{
 const path=(x,z)=>Math.abs(z-Math.round(Math.sin(x*.44)))<=2
 const cues=roadCameraMouths(crossingCells,path)
 assert.deepEqual(cues.map(({at})=>at),[[-12,0],[12,0]])
 for(const {index,at,cells} of cues) {
  const sign=index===0?1:-1,center=(cells[0][1]+cells.at(-1)[1])/2
  for(let left=2;left>=0;left--)for(const [,nearbyZ] of cells){
   assert.deepEqual(holdCameraAtCrossing(24*(at[0]+sign*left),24*nearbyZ,cues,24,true),[24*(at[0]+sign*2),24*center])
  }
  const x=24*(at[0]+sign*5)
  assert.deepEqual(holdCameraAtCrossing(x,24*(center+1),cues,24,true),[x,24*(center+1)])
 }
})

test('Old King’s Road locks both axes two tiles before each true procedural exit',()=>{
 for(let seed=1;seed<=64;seed++){
  const d=buildDungeon(seed,'king')
  const path=(x,z)=>d.cells.has(x+','+z)
  const mouths=roadCameraMouths(crossingCells,path,d.exits)
  assert.equal(mouths.length,2)
  for(const {index,at,cells} of mouths){
   assert.equal(cells.length,3)
   const sign=index===0?1:-1
   const expected=[24*(at[0]+2*sign),24*at[1]]
   for(const [,z] of cells)for(let n=0;n<=2;n++)
    assert.deepEqual(holdCameraAtCrossing(24*(at[0]+sign*n),24*z,mouths,24,true),expected)
  }
 }
})

test('Cloverbridge retains the fork trees and clears only the first four-tree orchard row',async()=>{
 const {readFile}=await import('node:fs/promises')
 const {runInNewContext}=await import('node:vm')
 const source=await readFile(new URL('../village/scene.js',import.meta.url),'utf8')
 assert.match(source,/tree\(320\+Math\.sin\(i\*2\.31\)\*48,-58-i\*32/)
 assert.match(source,/tree\(x,z,47\+random\(\)\*20,side<0\)/)
 const tree=source.slice(source.indexOf('function tree(x, z, size, fruit = false)'),source.indexOf('// Pixel-scale color variation'))
 const orchard=source.slice(source.indexOf('box(495, 0, 119'),source.indexOf('for (let i = 0; i <= 8; i++) box(395'))
 const baseline='for(let i=0;i<4;i++)for(let j=0;j<3;j++)tree(413+i*51,50+j*78,65+random()*19,true)'
 function record(loop){
  let seed=9811
  const r={crowns:[],trunks:[],grass:null,box(){},T:{Color:class{setHSL(...rgb){return rgb}}},random:()=>((seed=seed*16807%2147483647)/2147483647)}
  runInNewContext(tree+loop,r)
  return {trunks:Array.from(r.trunks,x=>Array.from(x)),seed}
 }
 const orig=record(baseline),actual=record(orchard)
 assert.deepEqual(actual.trunks,orig.trunks.filter(t=>t[2]!==50))
 assert.equal(actual.trunks.length,8)
 assert.equal(actual.seed,orig.seed)
})
