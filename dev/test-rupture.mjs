import assert from 'node:assert/strict';
import test from 'node:test';
import {moves,pattern,ruptureRing,schedule,waveWarning} from '../assets/environment/act1/shared/boss-turns.mjs';

const base={body:[[0,0],[1,0],[0,1],[1,1]],target:[4,4],guards:[],floor:()=>true}
const force=turn=>({used:Object.fromEntries(Object.keys(moves.Dhelmise).filter(n=>n!=='Rupture').map(n=>[n,turn]))})
const fingerprint=cells=>cells.map(String).sort()
test('Rupture uses three disjoint single-tile shells around the entire 2×2 footprint',()=>{
 const cells=[1,2,3].map(n=>ruptureRing(base.body,n,base.floor));
 assert.deepEqual(cells.map(x=>x.length),[12,20,28])
 assert.equal(new Set(cells.flat().map(String)).size,60);
 for(let d=1;d<=3;d++){
  const current=cells[d-1]
  for(const [x,z] of current)assert.equal(Math.min(...base.body.map(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-z)))),d)
 }
 assert.ok(!pattern('Rupture',{...base,floor:([x,z])=>x>=0&&z>=0}).cells.some(([x,z])=>x<0||z<0))
});
test('Rupture stages one pulse per turn, remains centered where it started, and cools for 12 turns',()=>{
 const c=force(6),first=schedule(c,'Dhelmise',6,base);
 assert.equal(first.name,'Rupture'); assert.equal(first.pass,1)
 assert.equal(moves.Dhelmise.Rupture[0],12);
 assert.equal(first.damage,18)
 assert.deepEqual(fingerprint(first.cells),fingerprint(ruptureRing(base.body,1,base.floor)));
 assert.equal(waveWarning(c,6),null)
 // Every later pulse still uses the old body even though subsequent context moves Dhelmise.
 const moved={...base,body:base.body.map(([x,y])=>[x+2,y+1])}
 for(let i=1;i<=2;i++){
  const pulse=waveWarning(c,6+i)
  assert.equal(pulse.name,'Rupture');assert.equal(pulse.pass,i+1);
  assert.deepEqual(pulse.origin,[.5,.5])
  assert.equal(pulse.continuation,true);assert.equal(pulse.due,6+i);assert.equal(pulse.damage,18)
  assert.deepEqual(fingerprint(pulse.cells),fingerprint(ruptureRing(base.body,i+1,base.floor)))
  assert.equal(schedule(c,'Dhelmise',6+i,moved),null)
 }
 assert.equal(waveWarning(c,9),null)
 assert.equal(c.wave,undefined)
 for(let t=9;t<18;t++){
  const all=force(t)
  Object.assign(c.used,all.used)
  assert.equal(schedule(c,'Dhelmise',t,moved),null)
 }
 Object.assign(c.used,force(18).used);
 assert.equal(schedule(c,'Dhelmise',18,moved).name,'Rupture')
});
test('Swampert’s separate wave retains the original four pulses and can overlap other skills',()=>{
 const c={}
 assert.equal(schedule(c,'Swampert',0,base).name,'Muddy Water')
 assert.equal(waveWarning(c,0),null)
 for(let t=1;t<=3;t++){
  const row=waveWarning(c,t)
  assert.equal(row.name,'Muddy Water');assert.equal(row.pass,t+1);assert.equal(row.damage,12)
  assert.notEqual(schedule(c,'Swampert',t,base)?.name,'Muddy Water')
 }
 assert.equal(waveWarning(c,4),null)
});
