import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {skrelpChoice,skrelpMovesOn,skrelpInRange,skrelpReinforcements,skrelpEntrances} from '../story/skrelp.mjs'
const clear=()=>true,enter=(_,b)=>Math.abs(b[0])<=12&&Math.abs(b[1])<=8
test('Skrelp attacks at 3 tiles, but not at 4 or through a wall',()=>{
 assert.ok(skrelpInRange([0,0],[3,2],clear))
 assert.ok(!skrelpInRange([0,0],[4,0],clear))
 assert.ok(!skrelpInRange([0,0],[2,0],()=>false))
 assert.deepEqual(skrelpChoice([0,0],[[3,0]],{clear,enter}),{shot:[3,0]})
 assert.deepEqual(skrelpChoice([0,0],[[4,0]],{clear,enter}),{})
})
test('Skrelp backs off only on alternate turns and does not walk through occupied tiles',()=>{
 assert.deepEqual([0,1,2,3,4,5].filter(t=>skrelpMovesOn(t)),[2,4])
 assert.deepEqual([5,6,7,8,9].filter(t=>skrelpMovesOn(t,5)),[7,9])
 const moved=skrelpChoice([0,0],[[1,0]],{clear,enter,canStep:true}).step
 assert.equal(moved[0],-1)
 assert.deepEqual(skrelpChoice([0,0],[[3,0]],{clear,enter,canStep:true}),{shot:[3,0]})
 const trapped=skrelpChoice([0,0],[[1,0]],{clear,enter:()=>false,canStep:true})
 assert.deepEqual(trapped,{shot:[1,0]})
 const far=skrelpChoice([0,0],[[5,0]],{clear,enter,canStep:true}).step
 assert.equal(far[0],1)
})
test('two unique entrances at or under half HP, no repeat or post-death wave',()=>{
 assert.ok(!skrelpReinforcements(1501,3000,false))
 assert.ok(skrelpReinforcements(1500,3000,false))
 assert.ok(skrelpReinforcements(1499,3000,false))
 assert.ok(!skrelpReinforcements(1500,3000,true))
 assert.ok(!skrelpReinforcements(0,3000,false))
 const arrivals=skrelpEntrances(v=>v.join(',')!=='-12,-2')
 assert.deepEqual(arrivals.map(v=>v.at),[[-12,2],[12,-2]])
 assert.deepEqual(arrivals.map(v=>v.inside),[[-11,2],[11,-2]])
})
test('native faint cels are retained, with a two-second collapse and fade for missing artwork',()=>{
 const window={}
 runInNewContext(readFileSync(new URL('../story/combat-art.js',import.meta.url),'utf8'),{window})
 const art=window.combatArt
 assert.equal(art.faintPose(0).opacity,1)
 assert.ok(art.faintPose(600).turn>.8)
 assert.equal(art.faintPose(800,true).turn,0)
 assert.ok(art.faintPose(1200).opacity>0)
 assert.ok(art.faintPose(1200).opacity<1)
 assert.equal(art.faintPose(2000).opacity,0)
 assert.equal(art.faintPose(2000).done,true)
 const manifest=readFileSync(new URL('../story/combat-sheets.js',import.meta.url),'utf8')
 const index=JSON.parse(manifest.split('const combatSheets=')[1])
 assert.ok(index.Bisharp.Faint&&index.Swampert.Faint&&index.Pawniard.Faint)
 assert.ok(index.Skrelp.Shoot&&index.Skrelp.Idle&&index.Skrelp.Walk&&index.Skrelp.Hurt)
 assert.ok(index.Barboach.Hurt)
 assert.ok(!index.Skrelp.Faint)
})
