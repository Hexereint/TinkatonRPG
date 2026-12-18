import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../story/tinkaton-moves.js',import.meta.url),'utf8')
const M=runInNewContext(source+'\nTinkatonMoves')
const json=a=>JSON.parse(JSON.stringify(a))
const cfg=(opts={})=>({at:[0,0],dir:[0,-1],floor:([x,y])=>Math.abs(x)<10&&Math.abs(y)<10,...opts})
const plan=(id,opts)=>json(M.plan(id,cfg(opts)))
const exact = [
 [1,'Rock Smash',3],[5,'Brutal Swing',5],[8,'Rock Throw',5],[11,'Metal Claw',4],
 [14,'Slam',5],[16,'Bulldoze',7],[17,'Hammer Arm',6],[20,'Flash Cannon',7],
 [23,'Ice Hammer',9],[26,'Play Rough',7],[29,'Wood Hammer',10],[32,'Stone Edge',9],
 [35,'Dragon Hammer',10],[38,'Heavy Slam',12],[41,'Earthquake',14],[44,'Crabhammer',10],
 [47,'Double Iron Bash',14],[50,'Gigaton Hammer',20]]
test('approved learnset, distinct IDs, no replacement of Slam at Lv38',()=>{
 assert.deepEqual(json(M.all.map(m=>[m.level,m.name,m.mp])),exact)
 assert.equal(new Set(M.all.map(m=>m.id)).size,18)
 for(const m of M.all)assert.ok(m.power>0&&m.type&&m.fx&&m.desc)
})
test('perpendicular ice, lengthwise wood, cardinal, up to range two',()=>{
 assert.deepEqual(plan(9,{cursor:[0,-1]}).walls,[[-1,-1],[0,-1],[1,-1]])
 assert.deepEqual(plan(9,{cursor:[0,-2]}).walls,[[-1,-2],[0,-2],[1,-2]])
 assert.deepEqual(plan(31,{cursor:[2,-1]}).walls,[[2,0],[3,0],[4,0]])
 assert.deepEqual(plan(31,{cursor:[0,-3]}).walls,[])
 assert.deepEqual(plan(9,{cursor:[0,0]}).walls,[])
})
test('terraform never crosses real or temporary terrain and never traps a target in a wall',()=>{
 const wall=p=>String(p)==='0,-1'?{kind:'wood'}:null
 const enemy=p=>String(p)==='0,-2'?{}:null
 assert.deepEqual(plan(31,{cursor:[0,-2],terrain:wall}).walls,[])
 assert.deepEqual(plan(9,{cursor:[0,-2],floor:p=>String(p)!=='-1,-2'}).walls,[])
 assert.deepEqual(plan(9,{cursor:[0,-2],unit:enemy}).pushes,[{from:[0,-2],to:[0,-3]}])
 assert.deepEqual(plan(9,{cursor:[0,-2],unit:enemy,occupied:p=>String(p)==='0,-3'}).walls,[])
 assert.deepEqual(plan(31,{cursor:[0,-2],unit:enemy}).pushes,[{from:[0,-2],to:[1,-2]}])
})
test('leaps choose a free landing, ignore enemies in transit, never jump walls',()=>{
 for(const [id,range] of [[5,2],[34,4]]){
  assert.deepEqual(plan(id,{cursor:[0,-range],unit:p=>String(p)==='0,-1'?{}:null}).landing,[0,-range])
  assert.deepEqual(plan(id,{cursor:[0,-range-1]}).cells,[])
  assert.deepEqual(plan(id,{cursor:[0,-range],terrain:p=>String(p)==='0,-1'?{kind:'ice'}:null}).cells,[])
  assert.deepEqual(plan(id,{cursor:[0,-range],unit:p=>p[1]===-range?{}:null}).landing,null)
 }
})
test('straight attacks stop on walls; Rock Throw stops on enemies',()=>{
 const unit=p=>String(p)==='0,-2'?{}:null
 const terrain=p=>String(p)==='0,-3'?{kind:'wood'}:null
 assert.deepEqual(plan(3,{unit}).cells,[[0,-1],[0,-2]])
 assert.deepEqual(plan(8,{unit,terrain}).cells,[[0,-1],[0,-2]])
 assert.deepEqual(plan(8,{unit}).cells,[[0,-1],[0,-2],[0,-3],[0,-4],[0,-5]])
 assert.deepEqual(plan(1,{terrain:p=>String(p)==='0,-1'?{kind:'ice'}:null}).breaks,[[0,-1]])
 assert.deepEqual(plan(1,{terrain:p=>String(p)==='0,-1'?{kind:'wood'}:null}).breaks,[])
})
test('Bulldoze respects the six-tile rush, three-tile push and collision-stun immunity',()=>{
 assert.deepEqual(plan(6).landing,[0,-6])
 const unit=p=>String(p)==='0,-2'?{}:null
 const terrain=p=>String(p)==='0,-4'?{kind:'ice'}:null
 assert.deepEqual(plan(6,{unit}).pushes,[{from:[0,-2],to:[0,-5],stun:false}])
 const result=plan(6,{unit,terrain})
 assert.deepEqual(result.landing,[0,-1])
 assert.deepEqual(result.pushes,[{from:[0,-2],to:[0,-3],stun:true}])
 assert.deepEqual(plan(6,{unit,terrain,large:e=>!!e}).pushes,[])
})
test('Gigaton Hammer has a 3×3 area, 400% ATK and a deduplicated splash',()=>{
 const terrain=p=>['-1,-1','1,-1','1,-2'].includes(String(p))?{kind:'ice'}:null
 assert.equal(M.get(38).power,4)
 assert.equal(plan(38).cells.length,9)
 assert.deepEqual(plan(38,{dir:[1,-1]}).cells,squareExpected())
 const {breaks,splash}=plan(38,{terrain})
 assert.equal(breaks.length,3)
 assert.equal(new Set(splash.map(String)).size,splash.length)
 assert.ok(splash.some(p=>String(p)==='2,-1'))
 assert.ok(!splash.some(p=>String(p)==='0,0'))
})

function squareExpected(){return [[1,-3],[2,-3],[3,-3],[1,-2],[2,-2],[3,-2],[1,-1],[2,-1],[3,-1]]}
