import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'

const source=readFileSync(new URL('../story/adventure.js',import.meta.url),'utf8')
function section(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+1)
 assert.ok(a>=0&&b>a)
 return source.slice(a,b)
}
const sourceSections=section(' const freezeChanceByMove=', ' function manage(')+section(' const disabled=', ' function burst(')

function harness(){
 const frozen=[]
 const {kit,spells,statusRoll}=runInNewContext(sourceSections+'\n({kit,spells,statusRoll})',{
  s:{level:50},act:()=>({loadouts:{Froslass:[22,24]}}),turn:4,
  items:{freeze:e=>frozen.push(e)},burst:()=>{},Music:{cue:()=>{}},gear:{cost:(_u,mp)=>mp}
 })
 return {kit,spells,statusRoll,frozen}
}

test('only the two Froslass freeze moves cost 7 MP and display a 30% freeze chance',()=>{
 const {kit,spells}=harness()
 for(const id of [22,24]){
  assert.equal(spells[id].freezeChance,.30)
  assert.equal(spells[id].mp,7)
  assert.match(spells[id].desc,/30% freeze/)
  assert.equal(kit('Froslass').bar.find(m=>m.id===id).mp,7)
 }
 for(const [id,cost] of [[20,0],[21,3],[23,4],[25,7],[26,14]]){
  assert.equal(spells[id].mp,cost)
  assert.equal(spells[id].freezeChance,0)
 }
})

test('the actual status roll freezes eligible survivors below 30%, excluding bosses and posted guards',()=>{
 const {statusRoll,frozen}=harness()
 for(const id of [22,24]){
  for(const [roll,extra,hit] of [
   [.2999,{},true],[.30,{},false],[0,{boss:true},false],[0,{post:true},false],[0,{hp:0},false]
  ]){
   frozen.length=0
   statusRoll({hp:5,at:[1,0],silencedUntil:8,...extra},id,()=>roll)
   assert.equal(frozen.length,Number(hit))
  }
 }
 frozen.length=0
 statusRoll({hp:5,at:[1,0],silencedUntil:8},26,()=>0)
 assert.equal(frozen.length,0)
})
