import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,AdditiveBlending} from '../village/three.module.min.js'
import {crossingLightStage} from '../village/crossing-light.mjs'
const mockDocument=()=>({createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})})
test('open thresholds show a depth-tested curtain across actual navigable tiles only',()=>{
 const prev=globalThis.document
 globalThis.document=mockDocument()
 try {
  for(let i=0;i<4;i++){
   const scene=new Scene(),stage=crossingLightStage(scene,'ruin')
   const at=[4,4],cells=i<2?[[4,3],[4,4],[4,5]]:[[3,4],[4,4],[5,4]]
   assert.equal(stage.update([{at,index:i,cells,to:'keep',locked:true}]),false)
   assert.equal(scene.children.length,0)
   const gate={at,index:i,cells,to:'keep'}
   assert.equal(stage.update([gate,gate]),true)
   const light=scene.children.find(child=>child.isPointLight)
   const curtain=scene.children.find(child=>child.name.startsWith('Crossing light curtain'))
   assert.ok(light&&curtain)
   assert.equal(curtain.userData.thresholdSpan,72)
   assert.equal(curtain.children.length,2)
   assert.ok(curtain.children.every(sheet=>sheet.material.depthTest&&!sheet.material.depthWrite&&sheet.material.blending===AdditiveBlending))
   assert.equal(stage.update([gate]),false)
   assert.equal(stage.update([{...gate,locked:true}]),true)
   assert.equal(scene.children.length,0)
  }
 } finally {if(prev)globalThis.document=prev;else delete globalThis.document}
})
test('early routes use their native 32-unit tiles and curve switches off on clear',()=>{
 const prev=globalThis.document;globalThis.document=mockDocument()
 try{
  const scene=new Scene(),s=crossingLightStage(scene,'mine',(x,z)=>[16+32*x,16+32*z])
  s.update([{at:[11,12],index:3}])
  const c=scene.children.find(o=>o.name.startsWith('Crossing light curtain'))
  assert.equal(c.userData.thresholdSpan,32)
  assert.ok(c.position.z>400)
  s.update([]);assert.equal(scene.children.length,0)
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document}
})
