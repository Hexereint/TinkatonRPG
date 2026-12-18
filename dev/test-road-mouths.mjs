import test from 'node:test'
import assert from 'node:assert/strict'
import {orchardRoadFloor as floor,orchardRoadScenery as scenery,brambleCameraMouths} from '../assets/environment/act1/shared/road-mouths.mjs'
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
 const cues=brambleCameraMouths(crossingCells,path)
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
