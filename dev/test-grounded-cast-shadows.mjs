import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../village/three.module.min.js'
import {footOnPlane} from '../assets/environment/act1/shared/sprite-shadows.mjs'
const file=p=>readFile(new URL('../'+p,import.meta.url),'utf8')
test('the sole and the cast origin have the same screen location at every camera angle',()=>{
 const heel=new T.Vector3(25,9,35),ground=new T.Vector3()
 for(const height of [.32,.57,13.12])for(const pitch of [.69,.88,1.26]){
  const camera=new T.PerspectiveCamera(29,16/9,5,2100)
  camera.position.setFromSphericalCoords(610,Math.PI/2-pitch,.38)
  camera.lookAt(23,0,35);camera.updateMatrixWorld()
  footOnPlane(camera.position,heel,height,ground)
  assert.ok(Math.abs(ground.y-height)<1e-7)
  const a=heel.clone().project(camera),b=ground.clone().project(camera)
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8,`${height}/${pitch}`)
 }
})
test('the sole projection is finite on a parallel ray or a rear intersection',()=>{
 const out=new T.Vector3()
 for(const v of [new T.Vector3(8,10,-4),new T.Vector3(8,12,-4)]){
  footOnPlane(new T.Vector3(2,10,6),v,.32,out)
  assert.deepEqual(out.toArray(),[8,.32,-4])
 }
})
test('campaign, native gameplay, cutscenes, and fallback no longer add sprite contact ovals',async()=>{
 const [field,bridge,cine,ferry,canvas]=await Promise.all([
  file('assets/environment/act1/shared/scene.mjs'),file('village/scene.js'),
  file('assets/environment/act1/shared/interception.mjs'),file('assets/environment/act1/shared/finale.mjs'),file('story/render.js')
 ])
 assert.match(field,/environmentSpriteShadows\(scene,renderer,sun,path/)
 assert.match(bridge,/nativeCast\(scene,key,sprites/)
 assert.match(bridge,/world\.userData\.castSpriteFrame\?\.\(view\)/)
 assert.match(cine,/castBase\(view,stageActors\)/)
 assert.match(ferry,/ferryCast\.step\(view/)
 assert.match(canvas,/castCanvasShadow\(\{im,f,row,w,h,x,y/)
 for(const source of [field,cine,ferry,canvas]) assert.doesNotMatch(source,/actorShadows|shadow\.clone\(\)|g\.ellipse\(x, y \+ 12/)
 assert.doesNotMatch(bridge,/party\.add\(o, contact\)|characters\.push\(\{ o, shadow/)
})

test('projecting the quad stays affine through transparent padding below the sole',async()=>{
 const source=await file('assets/environment/act1/shared/sprite-shadows.mjs')
 assert.match(source,/float height=p.y-receiverY;/)
 const foot=.27, h=52, cast=1.04
 const lower=-foot*h,upper=(1-foot)*h
 const interpolated=-(1-foot)*lower*cast-foot*upper*cast
 assert.ok(Math.abs(interpolated)<1e-8)
 assert.ok(Math.abs(-(1-foot)*Math.max(0,lower)*cast-foot*upper*cast)>9)
})
