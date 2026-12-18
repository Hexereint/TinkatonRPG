import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {applyVictory,canReset,encounterXP,openRun,rememberDefeat} from '../assets/environment/act1/shared/expedition.mjs'

const source = readFileSync(new URL('../story/game.js',import.meta.url),'utf8')
const definitions = source.slice(source.indexOf('const startingHP = '), source.indexOf('const houses = '))
const test = vm.runInNewContext(definitions + `;({
 openingDefeatXP, LEVEL_CAP, XP_CAP,
 budget: [0, 4, 1, 2].map(map=>mobs[map].reduce((total,[name])=>total+openingDefeatXP(name),0))
})`)
assert.equal(test.LEVEL_CAP, 50)
assert.equal(test.XP_CAP, 4900)
assert.deepEqual(Array.from(test.budget),[50,200,100,50])
assert.equal(test.budget.reduce((a,b)=>a+b),400)

// Both Frostwood enemies can occur; a +10 gap against Mudkip and +6
// against Marshtomp must not price the entire mixed encounter as either one.
for (const [level,want] of [[8,24],[13,24],[14,18],[15,12],[16,6],[17,2],[18,1],[50,1]]) {
 assert.equal(encounterXP(24,level,'pine',['Mudkip']),want)
}
assert.equal(encounterXP(24,18,'pine',['Mudkip','Marshtomp']),9)
assert.equal(encounterXP(24,18,'pine',['Marshtomp','Mudkip']),9)
assert.equal(encounterXP(24,18,'pine',[]),0)
assert.equal(encounterXP(0,18,'pine',['Marshtomp']),0)
assert.equal(encounterXP(40,50,'marsh',['Whiscash','Wooper']),1)

const act = {flags:{}}
const run = openRun(act,'keep',()=>12)
assert.deepEqual(applyVictory(act,'keep',run,0,2),{xp:100,story:true,label:'Route clear'})
assert.deepEqual(applyVictory(act,'keep',run,1,2),{xp:34,story:false,label:'Expedition cleared'})
assert.equal(applyVictory(act,'keep',run,1,2),null)
assert.deepEqual(rememberDefeat(run,'1:0',()=>.59),{fragment:true})
assert.equal(rememberDefeat(run,'1:0',()=>.01),null)
run.chestCount = 2
run.loot.push(0)
assert.equal(canReset(run),false)
run.loot.push(1)
run.departed = true
assert.equal(canReset(run),true)
const next = openRun(act,'keep',()=>13)
assert.equal(next.seed,13)
assert.deepEqual(next.loot,[])
assert.equal(rememberDefeat(next,'1:0',()=>0),null)
assert.equal(applyVictory(act,'keep',next,1,2),null)
console.log('Opening budget, cap, level-gap taper, mixed rosters, story awards and loot/reset invariants passed.')
