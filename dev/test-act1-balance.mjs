import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {rememberDefeat} from '../assets/environment/act1/shared/expedition.mjs';
import {chestRates} from '../story/item-catalog.mjs';

const game=readFileSync(new URL('../story/game.js',import.meta.url),'utf8');
const field=readFileSync(new URL('../story/adventure.js',import.meta.url),'utf8');
const section=(s,a,b)=>{
 const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,[a,b]);return s.slice(i,j)
};

test('Froslass HP progression hits 150 at Lv20, with no change to MP, ATK or other members',()=>{
 const fn=runInNewContext(section(game,'function memberBaseHP','function totals')+'\nmemberStats',{startingHP:30,s:{level:1},bonus:()=>0,goldStat:()=>undefined});
 for(const [level,max] of [[1,30],[15,118],[20,150],[50,339]]){
  const context={startingHP:30,s:{level},bonus:()=>0,goldStat:()=>undefined}
  const get=runInNewContext(section(game,'function memberBaseHP','function totals')+'\nmemberStats',context);
  assert.equal(get('Froslass').max,max);
  assert.equal(get('Froslass').capacity,20);
  assert.equal(get('Froslass').atk,8+Math.floor((level-1)/2));
  assert.equal(get('Tinkaton').max,30+(level-1)*10);
  assert.equal(get('Aegislash').max,30+(level-1)*15);
 }
 assert.equal(fn('Froslass').max,30)
});

test('fragment count odds are unchanged; six weighted stat buckets match the playtest balance',()=>{
 for(const draw of [.0,.599999]){
  const r={defeated:{}};assert.deepEqual(rememberDefeat(r,'x',()=>draw),{fragment:true});
  assert.equal(rememberDefeat(r,'x',()=>0),null)
 }
 assert.deepEqual(rememberDefeat({defeated:{}},'x',()=>.6),{fragment:false})
 assert.equal(chestRates.rarity.common*chestRates.commonKind.fragment,.18)
 const body=section(game,'const SHP =','const $ =')+section(game,'function block(','function fragmentValue')+section(field,' function shapeKey(',' function remold(')
 let draw=0, calls=0;
 const MathMock=Object.create(Math);
 MathMock.random=()=>++calls%2?.5:draw;
 const {fragment,rollFragmentStat}=runInNewContext(body+'\n({fragment,rollFragmentStat})',{Math:MathMock});
 const weights=[24,24,18,15,12,7],observed=Array(6).fill(0);
 for(let i=0;i<100;i++)observed[rollFragmentStat((i+.5)/100)]++;
 assert.deepEqual(observed,weights)
 let floor=0
 for(let stat=0;stat<6;stat++){
  for(const value of [(floor+.0001)/100,(floor+weights[stat]-.0001)/100]){
   draw=value;
   assert.equal(fragment().stat,stat);
   assert.equal(fragment([{stat:4,cells:[[0,0],[1,0]]}],2).stat,stat)
  }
  floor+=weights[stat]
 }
})

test('all six gold perks apply only when that fragment covers Lv. 2 gold cell',()=>{
 const core=section(game,'function memberBaseHP','function totals')+section(game,'const owner =','function fits');
 const state={level:20,act:{hammerLevel:2},bag:[{stat:0,cells:[[0,0],[1,0]],at:{x:1,y:1}}]};
 const {memberStats,hammerChance,hammerCrit}=runInNewContext(core+'\n({memberStats,hammerChance,hammerCrit})',{
  startingHP:30,s:state,window:{},bonus:()=>0
 });
 const noPerk=()=>Array.from(Object.values(memberStats('Tinkaton')));
 for(const [stat,want] of [[0,[220,20,60,5]],[1,[242,20,60,4]],[2,[220,20,66,4]],[3,[220,35,60,4]],[4,[220,20,60,4]],[5,[220,20,60,4]]]){
  state.bag[0].stat=stat;assert.deepEqual(noPerk(),want);
  assert.equal(hammerChance(),stat===4?15:5);
  assert.equal(hammerCrit(),stat===5?175:150);
  assert.equal(memberStats('Froslass').max,150);
 }
 state.act.hammerLevel=1;
 assert.deepEqual(noPerk(),[220,20,60,4]);assert.equal(hammerCrit(),150)
});
