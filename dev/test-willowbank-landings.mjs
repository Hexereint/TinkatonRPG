import assert from 'node:assert/strict';
import test from 'node:test';
import { WILLOW_WEST_EXIT,WILLOW_NORTH_EXIT,WILLOW_HALF_WIDTH,willowPath,willowStations } from '../assets/environment/act1/willowbank/districts.mjs';
import {northShore,crossingDeck,landingLanterns,landingBank} from '../assets/environment/act1/willowbank/landings.mjs';
import {crossingCells} from '../assets/environment/act1/shared/route-threshold.mjs';
import {crossingLightStage} from '../village/crossing-light.mjs';
import {Scene} from '../village/three.module.min.js';

test('west landing is a three-tile connected boardwalk outside town homes',()=>{
 assert.equal(WILLOW_HALF_WIDTH,-WILLOW_WEST_EXIT)
 const west=crossingCells([WILLOW_WEST_EXIT,1],0,willowPath)
 assert.deepEqual(west,[[WILLOW_WEST_EXIT,0],[WILLOW_WEST_EXIT,1],[WILLOW_WEST_EXIT,2]])
 for(let x=WILLOW_WEST_EXIT;x<=-21;x++)for(let z=0;z<=2;z++)assert.ok(willowPath(x,z))
 assert.ok(Object.values(willowStations).every(({tile})=>tile[0]>WILLOW_WEST_EXIT+2))
 assert.deepEqual(crossingCells([0,WILLOW_NORTH_EXIT],2,willowPath),[[-1,WILLOW_NORTH_EXIT],[0,WILLOW_NORTH_EXIT],[1,WILLOW_NORTH_EXIT]])
 assert.ok(!willowPath(WILLOW_WEST_EXIT-1,1)&&!willowPath(0,WILLOW_NORTH_EXIT-1))
});
test('each bank is a continuous textured shadow receiver and planks are instanced',()=>{
 const before=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
 try{
  const northZ=WILLOW_NORTH_EXIT*24;
  for(const [x,z,dir,kind] of [[0,northZ,[0,-1],'north'],[-744,24,[-1,0],'west'],[288,0,[1,0],'road'],[-768,0,[-1,0],'marsh']]){
   const scene=new Scene(),props=[],blocks=[],willows=[],box=(...args)=>blocks.push(args),prop=(...args)=>props.push(args);
   if(kind==='north')northShore({scene,z,box,prop,willows});
   else landingBank({scene,x,z,dir,start:76,box,prop,profile:kind==='marsh'?'marsh':undefined});
   const bank=scene.children[0],positions=bank.geometry.getAttribute('position'),idx=bank.geometry.getIndex();
   const normals=bank.geometry.getAttribute('normal');
   assert.ok(bank.receiveShadow&&bank.material.map.isCanvasTexture&&positions.count>500);
   assert.ok(idx.count>positions.count*4);
   assert.ok(normals.getY(Math.floor(positions.count/2))>.8);
   if(kind==='north')assert.ok(willows.length===10&&willows.every(([x,d])=>Math.abs(x)>=74&&d<z));
   crossingDeck({scene,x,z,dir,from:-40,to:40,box,prop});
   const deck=scene.children[1];
   assert.ok(deck.isInstancedMesh&&deck.castShadow&&deck.receiveShadow&&deck.count===12);
   landingLanterns({x,z,dir,box,prop});
   assert.equal(props.filter(x=>x[0]==='lamp').length,2);
   const [dx,dz]=dir;
   for(const [k,a,y,b] of props.filter(x=>x[0]==='lamp')){
    assert.ok(Math.abs((a-x)*(-dz)+(b-z)*dx)>=36);
    assert.ok(props.some(([p,px,py,pz,,h])=>p==='pole'&&px===a&&pz===b&&py<=0&&py+h>=y-1));
   }
  }
 }finally{if(before)globalThis.document=before;else delete globalThis.document}
});
test('the same warm exit light reaches the interior apron on both sides of both crossings',()=>{
 const before=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
 try{
  const cases=[['mill','willow',[WILLOW_WEST_EXIT,1],0,[WILLOW_WEST_EXIT*24+15,26,24]],['willow','mill',[12,0],1,[273,26,0]],
   ['mill','marsh',[0,WILLOW_NORTH_EXIT],2,[0,26,WILLOW_NORTH_EXIT*24+15]],['marsh','mill',[-32,0],0,[-753,26,0]]]
  for(const [name,to,at,index,expected] of cases){
   const scene=new Scene(),stage=crossingLightStage(scene,name);
   stage.update([{at,index,to}]);
   const light=scene.children.find(x=>x.isPointLight)
   assert.deepEqual(light.position.toArray(),expected)
   assert.equal(light.color.getHex(),0xffda9a);assert.equal(light.intensity,4600);assert.equal(light.distance,150)
   assert.ok(scene.children.some(x=>x.name.startsWith('Crossing glow')))
   stage.update([{at,index,to,locked:true}]);assert.equal(scene.children.length,0)
  }
 }finally{if(before)globalThis.document=before;else delete globalThis.document}
});

test('fresh arrivals use the matching edge; loading an existing town save preserves its tile',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const game=readFileSync(new URL('../story/adventure.js',import.meta.url),'utf8');
 const start=game.indexOf(' function spawn(){'),end=game.indexOf(' function nearest(',start);
 assert.ok(end>start)
 const state={from:'willow'};
 const spawn=runInNewContext(game.slice(start,end)+'\nspawn',{
  act:()=>state,areaId:()=> 'mill',field:{crossingAnchors:{west:[WILLOW_WEST_EXIT,1],north:[0,WILLOW_NORTH_EXIT]}},
  plus:([x,z],[a,b],n=1)=>[x+a*n,z+b*n]
 });
 assert.deepEqual([...spawn()],[WILLOW_WEST_EXIT+2,1]);
 state.from='marsh';assert.deepEqual([...spawn()],[0,WILLOW_NORTH_EXIT+2]);
 state.at=[4,2];assert.deepEqual([...spawn()],[4,2])
});

test('Willowbank uses the supported landing fixtures, not the old floating globe loops',async()=>{
 const {readFileSync}=await import('node:fs');
 const town=readFileSync(new URL('../assets/environment/act1/willowbank/willowbank.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(town,/\blantern\(|\bprop\(['"]lamp['"]/)
 assert.equal((town.match(/\blandingLanterns\(/g)??[]).length,2)
 const props=[]
 landingLanterns({x:0,z:-408,dir:[0,-1],box(){},prop:(...p)=>props.push(p)})
 for(const [kind,x,y,z] of props.filter(p=>p[0]==='lamp')){
  assert.equal(kind,'lamp')
  assert.ok(props.some(([p,px,py,pz,,h])=>p==='pole'&&px===x&&pz===z&&py<=0&&py+h>=y-1))
 }
});
