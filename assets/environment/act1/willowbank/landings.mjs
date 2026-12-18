import * as T from '../../../../village/three.module.min.js';

const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const at=(x,z,[dx,dz],u,v)=>[x-dz*u+dx*v,z+dx*u+dz*v];
const mix=(a,b,t)=>a+(b-a)*t;

const detail=(kind)=>{
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),n=rng(kind==='timber'?93:713);
 g.fillStyle=kind==='timber'?'#ae9274':'#a9a08d';g.fillRect(0,0,128,128);
 for(let i=0;i<2400;i++){
  const x=n()*128|0,y=n()*128|0,p=n();
  g.fillStyle=p<.40?'#31231926':p<.72?'#e4d3a849':'#5b584a23';
  const w=kind==='timber'?1+(n()*26|0):1+(n()*5|0),h=kind==='timber'?1:1+(n()*3|0);
  for(const a of [x,x-128])for(const b of [y,y-128])g.fillRect(a,b,w,h);
 }
 if(kind==='timber'){
  for(let i=0;i<18;i++){
   const x=n()*128|0,y=n()*128|0;
   g.fillStyle='#4d362348';g.fillRect(x,y,12,1);g.fillRect(x+3,y+1,5,1);
   g.fillStyle='#d6af8060';g.fillRect(x+2,y+2,9,1);
  }
 }
 const map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.NearestFilter;map.anisotropy=4;
 return map;
};
const bankColor={mud:0x796858,grass:0x626d49,wet:0x45483a,path:0xb6a282};
function buildBank({scene,x,z,dir,start,depth,span,bend=0,name,profile='dirt'}){
 const cols=Math.ceil(span/4),rows=Math.ceil(depth/6),p=[],colors=[],uv=[],indices=[];
 const {mud,grass,wet,path}=Object.fromEntries(Object.entries(bankColor).map(([k,c])=>[k,new T.Color(c)]));
 const tone=new T.Color();
 // Continuous shore: underwater toe, a worn footpath and gradually raised banks.
 // There is no tall step, visible rectangular slab or far backdrop card.
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const t=j/rows,u=(i/cols-.5)*span;
  const center=bend*t*t,wave=Math.sin(u*.062)*2.9+Math.sin(u*.137)*2.3;
  const shoulder=T.MathUtils.smoothstep(Math.abs(u-center),29+t*6,76);
  const v=start+t*depth+wave*(1-t)*shoulder;
  const base=profile==='marsh'?-1.6:0;
  const y=mix(mix(base+.02,base+2.4,t),mix(-7.5,13,t)+Math.sin(u*.093+v*.048)*3,t<.001?shoulder:shoulder*.96);
  const [xx,zz]=at(x,z,dir,u,v);
  p.push(xx,y,zz);uv.push(u/44,v/44);
  const noise=.43+.28*Math.sin(u*.209+v*.14)*Math.cos(v*.078-u*.11);
  tone.copy(path).lerp(mud,noise*.59).lerp(grass,shoulder*T.MathUtils.smoothstep(j,0,4));
  if(y<-.55)tone.lerp(wet,T.MathUtils.smoothstep(-y,.5,6)*.7);
  tone.multiplyScalar(.94+.06*Math.sin(v*.173+u*.38));
  colors.push(tone.r,tone.g,tone.b);
  if(j&&i){const d=j*(cols+1)+i,a=d-cols-2,b=a+1,c=d-1;indices.push(a,b,c,b,d,c);}
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({map:detail('bank'),vertexColors:true,roughness:.96,side:T.DoubleSide});
 const bank=new T.Mesh(geo,material);bank.name=name;bank.receiveShadow=true;scene.add(bank);
}

function dressing({x,z,dir,start,depth,span,prop,box,seed,forest}){
 const n=rng(seed),rocks=[0x6e6e5e,0x777969,0x595e4f,0x827c6b],stems=[0x555e39,0x717e4c,0x999160,0x626d47];
 for(let j=0;j<(forest?37:14);j++){
  const u=(j%2?1:-1)*(36+n()*(span*.475-36)),v=start+5+n()*(depth-8);
  const [a,b]=at(x,z,dir,u,v);
  const side=T.MathUtils.smoothstep(Math.abs(u),28,76);
  const y=mix(0,mix(-7,12,(v-start)/depth),side);
  const s=.7+n()*.85;
  if(j%3===0){
   prop('rock',a,y-1,b,9*s,4.9*s,7*s,rocks[j%4],n()*6);
   prop('rock',a+3,y-1,b+4,4*s,2.7*s,6*s,rocks[(j+1)%4],n()*6);
  }
  for(let k=0;k<4;k++){
   const h=(4+n()*10)*s,xx=a+(n()-.5)*9,zz=b+(n()-.5)*8,rot=n()*6.28;
   box(xx,y-2,zz,.58+n()*.53,h,.58,stems[(j+k)%4],rot,(n()-.5)*.76);
   if(k===0&&j%4===1)prop('pole',xx,y+h-3.5,zz,1.4,2.8,1.4,0x776045,rot);
  }
 }
}
export function northShore({scene,x=0,z,box,prop,willows}){
 const dir=[0,-1],start=9,depth=224,span=740;
 if(scene)buildBank({scene,x,z,dir,start,depth,span,bend:-36,name:'North crossing · continuous wooded shore'});
 dressing({x,z,dir,start,depth,span:415,prop,box,seed:0xa1d82,forest:true});
 // Roots stretch down into the sloping ground, not over the water.
 for(const [dx,dz,s] of [[-86,-26,.88],[88,-23,1.06],[-157,-54,1.16],[150,-72,1.17],[-105,-120,1.29],[74,-132,1.09],[-228,-111,1.36],[226,-138,1.34],[-148,-190,1.29],[143,-213,1.24]]){
  willows.push([x+dx,z+dz,s]);
 }
}
export function landingBank({scene,x,z,dir,start,profile,depth=142,span=242,box,prop}){
 buildBank({scene,x,z,dir,start,depth,span,bend:8,name:profile==='marsh'?'Reed bank at the crossing':'Gravel approach at the crossing',profile});
 dressing({x,z,dir,start,depth,span,prop,box,seed:profile==='marsh'?492:631,forest:false});
}

const railWood=0x655040;
export function crossingDeck({scene,x,z,dir,from,to,box,prop}){
 const [dx,dz]=dir,n=rng(82537);
 const pos=(u,v)=>at(x,z,dir,u,v);
 const label='Crossing · rough-sawn planks';
 const deckMaterial=scene?new T.MeshStandardMaterial({map:detail('timber'),roughness:.93}):null;
 const count=Math.floor((to-from)/7)+1;
 const plankGeom=scene?new T.BoxGeometry(1,1,1,1,1,1):null;
 const planks=scene?new T.InstancedMesh(plankGeom,deckMaterial,count):null;
 const dummy=new T.Object3D(),c=new T.Color();
 const deckWidth=71;
 const wood=[0x9c805d,0xa88c6d,0x947953,0xa48663,0x9d8364];
 for(let i=0;i<count;i++){
  const d=from+i*7,u=(n()-.5)*1.6,w=deckWidth-n()*1.5;
  const [px,pz]=pos(u,d),tint=wood[i%wood.length];
  if(planks){
   dummy.position.set(px,.41+n()*.055,pz);
   dummy.scale.set(w,.9,6.77);
   dummy.rotation.y=Math.atan2(dx,dz)+Math.PI+(n()-.5)*.013;
   dummy.updateMatrix();planks.setMatrixAt(i,dummy.matrix);planks.setColorAt(i,c.setHex(tint));
  }else box(px,0,pz,dx?6.77:w,.9,dx?w:6.77,tint);
  if(i%2!==0)continue;
  for(const s of [-1,1]){
   const [bx,bz]=pos(s*31,d+.3);
   box(bx,.93,bz,.72,.24,.72,i%4?0x4a4033:0x686155);
  }
 }
 if(planks){planks.name=label;planks.castShadow=planks.receiveShadow=true;scene.add(planks);}
 for(let d=from+6;d<=to-4;d+=28)for(const side of [-1,1]){
  const [sx,sz]=pos(side*37,d);
  // Piles, iron straps and low fender boards frame, rather than cross, the walkable lanes.
  prop('pole',sx,-14,sz,4.2,23.4,4.2,railWood);
  prop('pole',sx,5.9,sz,4.65,1.15,4.65,0x57534e);
  box(sx,-3.4,sz,dx?24:4.3,2.7,dz?24:4.3,0x74604d);
  if(d+28<=to-4){
   const [a,b]=pos(side*37,d+14);
   box(a,6.6,b,dx?28.2:2.4,1.65,dz?28.2:2.4,0x7e644c);
  }
 }
}
export function landingLanterns({x,z,dir,box,prop}){
 for(const side of [-1,1]){
  const [a,b]=at(x,z,dir,side*38,-10);
  prop('pole',a,-11,b,5.3,34,5.3,0x493e34);
  prop('pole',a,3,b,5.9,1.35,5.9,0x655c51);
  prop('pole',a,19,b,5.6,1.08,5.6,0x655c51);
  box(a,21,b,7.4,2,7.4,0x4d4136);
  prop('lamp',a,23,b,5.7,6.8,5.7,0xffd185);
  for(const u of [-2.8,2.8])for(const v of [-2.8,2.8])
   box(a+u,22.6,b+v,.8,7.7,.8,0x4d4035);
  box(a,29.5,b,8.2,1.1,8.2,0x544538);
  prop('pine',a,30.5,b,9.4,3.7,9.4,0x423733);
 }
}
