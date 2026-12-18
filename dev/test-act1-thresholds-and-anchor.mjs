import assert from 'node:assert/strict';
import test from 'node:test';
import {crossingCells} from '../assets/environment/act1/shared/route-threshold.mjs';
import {excavation} from '../assets/environment/act1/shared/excavation.mjs';
import {anchorCoverage,anchorPull,pattern,schedule,approachStep,dhelmiseCanAct} from '../assets/environment/act1/shared/boss-turns.mjs';

const field=t=>t[0]>=-12&&t[0]<=12&&t[1]>=-6&&t[1]<=6;
test('three-wide crossing includes both shoulders, not adjacent cliff tiles',()=>{
 const floor=(x,z)=>field([x,z])&&Math.abs(z)<=1;
 assert.deepEqual(crossingCells([-12,0],0,floor),[[-12,-1],[-12,0],[-12,1]]);
 assert.deepEqual(crossingCells([12,0],1,floor),[[12,-1],[12,0],[12,1]]);
 assert.deepEqual(crossingCells([12,2],1,floor),[])
});
test('Muddy Excavation: same seed, north threshold sealed before handoff, walks across three tiles after',()=>{
 for(let seed=1;seed<=64;seed++){
  const locked=excavation(seed,false),open=excavation(seed,true);
  assert.deepEqual(locked.exits[2],open.exits[2]);
  const top=open.exits[2];
  assert.deepEqual(crossingCells(top,2,(x,y)=>open.cells.has(x+','+y)),[[-1,top[1]],[0,top[1]],[1,top[1]]]);
  assert.ok([-1,0,1].every(x=>!locked.cells.has(x+','+top[1])));
  assert.deepEqual(locked.centers,open.centers)
 }
});
const c={body:[[0,0],[1,0],[0,1],[1,1]],target:[0,5],guards:[],floor:()=>true},key=String;
test('Anchor Shot: original tips are damaging, visible tethers pull, and cover interrupts',()=>{
 const p=pattern('Anchor Shot',c)
 const hit=new Set(p.cells.map(key));assert.equal(hit.size,5);
 const area=anchorCoverage(p.pullLanes,()=>true);
 assert.ok(area.pull.some(v=>!hit.has(key(v))));
 const lane=p.pullLanes[1],block=key(lane[0]),tip=key(lane.at(-1));
 const clipped=anchorCoverage([lane],at=>key(at)!==block);
 assert.ok(!clipped.cells.some(at=>key(at)===tip));
 const front={at:lane[1]}, rear={at:lane.at(-1)}, outsider={at:[10,10]};
 const result=anchorPull([lane],[rear,front,outsider],()=>true,()=>true)
 assert.equal(result.length,2)
 assert.equal(new Set(result.map(x=>key(x.to))).size,2)
 assert.ok(result.some(r=>r.unit===front&&!p.cells.some(v=>key(v)===key(front.at))))
 rear.anchored=true;
 assert.ok(!anchorPull([lane],[front,rear],()=>true,()=>true).some(r=>r.unit===rear))
});
test('Anchor Shot still schedules Brutal Swing, and footprint path takes single cardinal steps',()=>{
 const clock={};
 assert.equal(dhelmiseCanAct(0),false)
 assert.equal(dhelmiseCanAct(1),false)
 assert.equal(schedule(clock,'Dhelmise',0,c),null)
 assert.equal(schedule(clock,'Dhelmise',1,c),null)
 assert.deepEqual(clock,{})
 assert.equal(schedule(clock,'Dhelmise',2,c).name,'Anchor Shot')
 assert.equal(schedule(clock,'Dhelmise',3,c).name,'Brutal Swing')
 assert.equal(schedule(clock,'Dhelmise',4,c).name,'Iron Head')
 assert.equal(schedule(clock,'Dhelmise',5,c).name,'Power Whip')
 const step=approachStep([0,0],([a,b])=>Math.max(Math.abs(5-a),Math.abs(2-b)),([a,b])=>a>=0&&a<8&&b>=0&&b<8);
 assert.equal(Math.abs(step[0])+Math.abs(step[1]),1)
});
