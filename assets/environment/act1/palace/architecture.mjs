import * as T from '../../../../village/three.module.min.js'
import { makePracticalShadow } from './indirect-light.mjs'
import { plant as plantDetailedTrees } from '../greenware/trees.mjs'
import { GLTFLoader } from '../greenware/loaders/GLTFLoader.js'
const palette=[0x7d827c,0x898c81,0x96968a,0x6e7471,0x626867,0xa09d88]
const plant=[0x424d38,0x566543,0x697a4e,0x788257,0x8d955e]
function rand(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
export function palaceStone(index,style){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d'),r=rand(8781+index*233+style.length*97)
 const pick=a=>a[Math.floor(r()*a.length)]
 const court=style==='court'
 const p=court?['#697276','#747b7d','#6c7374','#747b79','#717979','#6f7576']:['#858477','#8a877b','#959184','#777d71','#888b7b','#929182']
 g.fillStyle=court?'#545d63':'#555a4d';g.fillRect(0,0,96,96)
 for(let v=0;v<96;v+=court?32:24){
  for(let u=-30;u<100;u+=court?48:34){
   const x=u+(v%3===0?index*5:13)
   const w=(court?48:34)-1
   const h=(court?32:24)-1
   const outline=court?'#9da19a':'#b2aa90'
   g.fillStyle=pick(p);g.fillRect(x,v+1,w,h-1)
   g.fillStyle=outline;g.globalAlpha=.23;g.fillRect(x+1,v+1,w-1,1);g.globalAlpha=1
   for(let j=0;j<44;j++){
    g.fillStyle=pick(['#34463b1c','#e1d1ae23','#3b434e26','#b4b59726','#444b4e19'])
    g.fillRect(Math.floor(x+r()*w),Math.floor(v+1+r()*(h-2)),1+r()*5,1+Math.floor(r()*2))
   }
   if(r()<.29){let t=x+Math.floor(5+r()*(w-11));g.fillStyle='#35423a44';for(let j=0;j<9;j++){g.fillRect(t,v+1+j,1+r(),1);t+=Math.floor(r()*3)-1}}
   if(!court&&r()<.43)for(let j=0;j<20;j++){g.fillStyle=pick(['#56644475','#68774772','#89905d64']);g.fillRect(x+Math.floor(r()*w),v+Math.floor(r()*4),r()*4+1,1+r()*3)}
  }
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter
 return new T.MeshStandardMaterial({map:t,roughness:.95})
}
export function palaceLight(id,scene,sun,fill){
 const court=id==='court'
 scene.background.setHex(court?0x293747:id==='ruin'?0x333f43:0x74837a)
 scene.fog.color.copy(scene.background)
 scene.fog.density=court?.00061:.00073
 sun.color.setHex(court?0xc1d4ee:id==='ruin'?0xffdfb2:0xffdfab)
 sun.position.set(court?-245:-330,515,court?-124:48)
 sun.intensity=court?.55:id==='ruin'?.68:2.45
 fill.color.setHex(court?0xadc3db:0xa8bfc0)
 fill.groundColor.setHex(court?0x67596e:0x77755c)
 fill.intensity=court?.61:id==='ruin'?.54:1.22
 Object.assign(sun.shadow.camera,{left:-520,right:520,top:560,bottom:-470,far:1750})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00018;sun.shadow.normalBias=.42
}
export async function palaceArchitecture({id,scene,box,prop,floor,path,forms,blocked,hammerOnly}){
 const court=id==='court',safe=id==='ruin'
 let throneLoaded=false
 let brazierCount=0, hallWallSegments=0
 const flatDebris=[],practicals=[],occluders=[],flicker=[],ruinTrees=[]
 forms.ashlar??=new T.BoxGeometry()
 const slab=(...args)=>prop('ashlar',...args)
 const r=rand(court?1284:safe?7337:3917),n=(a,b)=>a+(b-a)*r(),pick=p=>p[Math.floor(r()*p.length)]
 const gateZ=safe?-105:court?-165:-121
 const gateX=safe?-12:0
 const scale=safe?8.7:court?6.9:8.7
 let gates=0
 try{
  const {scene:model}=await new GLTFLoader().loadAsync(new URL('./last-watch-arch.glb',import.meta.url).href)
  const seen=new Set()
  model.traverse(m=>{
   if(!m.isMesh)return
   m.castShadow=m.receiveShadow=true
   const a=m.material;if(seen.has(a))return;seen.add(a)
   a.customProgramCacheKey=()=> 'palace-ashlar-grain'
   a.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 stoneP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstoneP=position;')
    shader.fragmentShader='varying vec3 stoneP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grit=fract(sin(dot(floor(stoneP*7.8),vec3(21.187,75.37,36.33)))*1854.744);
      diffuseColor.rgb *= .92+.15*grit;
    `)
   }
  })
  function place(x,z,k=1){
   const g=model.clone(true);g.position.set(x,-.14,z);g.scale.setScalar(scale*k);scene.add(g);gates++
   for(const side of [-1,1]){
    const a=Math.round((x+side*5.05*scale*k)/24),b=Math.round(z/24)
    if(path(a,b))blocked.set(a+','+b,'gate jamb')
   }
  }
  place(gateX,gateZ)
  if(court){place(-138,-125,.94);place(138,-125,.94)}
  if(safe){place(-23,-212,1.12);place(104,-186,.69)}
 }catch(e){console.warn('Greenware arch unavailable; previewing local fallback',e)
  for(const s of [-1,1])box(gateX+s*47,0,gateZ,21,71,23,0x85887e)
  for(let i=0;i<=12;i++){const a=i*Math.PI/12;box(gateX+47*Math.cos(a),59+46*Math.sin(a),gateZ,13,11,20,pick(palette),0,a)}
 }
 function masonry(x,z,w,H,depth=20,heading=0,ragged=true){
  const X=t=>x+t*Math.cos(heading),Z=t=>z-t*Math.sin(heading)
  if(court||safe)occluders.push({x,z,y:0,h:Math.max(6,H*.73),w:Math.abs(Math.cos(heading))*w*.49+Math.abs(Math.sin(heading))*depth*.47,d:Math.abs(Math.sin(heading))*w*.49+Math.abs(Math.cos(heading))*depth*.47})
  slab(x,0,z,w+4,Math.max(6,H*.72),depth-2,court?0x676d77:0x5d625c,heading)
  for(let row=0;row<Math.ceil(H/7.6);row++){
   for(let u=-w*.5+(row%2?6:0);u<w*.5-1;u+=13.4){
    const at=u+Math.min(13.4,w*.5-u)/2
    if(ragged&&row>H/9-2.2&&(Math.abs(at)>(w*.30)&&r()<.64||r()<.18))continue
    slab(X(at),row*7.6-.05,Z(at),Math.min(13.1,w*.5-u-.06),7.33,depth+n(-1.8,1.8),pick(court?[0x858b98,0x969ba3,0x777e89,0x818998,0x939394]:palette),heading)
    if(r()<.29){const off=depth*.52;const v=n(-3,3)
     slab(X(at+v)+Math.sin(heading)*off,row*7.6+n(.3,6.0),Z(at+v)+Math.cos(heading)*off,n(2,6),n(.5,1.2),.35,pick([0x585e55,0xa9a48d,0x5c645c]),heading)}
   }
  }
 }
 function pillar(x,z,h=58){
  box(x,0,z,25,5,25,0x565a5f)
  box(x,4.5,z,22,4,22,0x8d8f82)
  for(let y=0;y<h;y+=9.7){
   prop('pole',x,8.3+y,z,16,n(8.7,9.45),16,pick(palette))
   box(x,9+y,z+7.6,1.1,6,1.6,0xa4a28f)
  }
  box(x,h+8,z,20,4.1,20,0x8d8f82)
  box(x,h+12,z,23,3.1,23,0x687066)
 }
 function ivy(x,y,z,size,key=0){
  for(let k=0;k<21;k++){
   const v=k*.9+key
   const u=x+Math.cos(v)*n(1,10)*size
   const yy=y+k*.79*size+n(-2,2)
   prop('foliage',u,yy,z+n(-3,3),n(3,8)*size,n(3,6)*size,n(3,7)*size,pick(plant),v)
  }
 }
 function debris(x,z,count,radius,green=true){
  for(let i=0;i<count;i++){
   const a=n(0,Math.PI*2),rad=n(2,radius)
   const u=x+Math.cos(a)*rad,v=z+Math.sin(a)*rad
   if(court&&path(Math.round(u/24),Math.round(v/24)))continue
   prop('rock',u,-.25,v,n(4,19),n(2,11),n(4,16),pick(palette),n(0,6.3))
   if(green&&i%2===0)prop('foliage',u,1,v,n(4,10),n(2,6),n(4,8),pick(plant),a)
  }
 }
 function brazier(x,z,h,power){
  if(hammerOnly)return
  brazierCount++
  const flames=[]
  box(x,0,z,23,4,23,0x5e6160)
  prop('pole',x,3,z,12,h-9,12,0x69716a)
  prop('pole',x,h-7,z,17,5.5,17,0x4c4642)
  prop('pole',x,h-2,z,19,2.5,19,0x9b805e)
  for(let i=0;i<5;i++){
   const m=new T.Mesh(forms.pine,new T.MeshStandardMaterial({color:i%3?0xfda850:0xdb6637,emissive:i%3?0xff9d32:0xf87527,emissiveIntensity:i===4?2.6:1.39,roughness:.84}))
   m.position.set(x+n(-4.4,4.4),h+n(2,5.6),z+n(-3.9,3.9));m.scale.set(n(2.8,4.5),n(7,12.5),n(2.3,4.2));m.rotation.z=n(-.3,.3);m.userData.baseEmissive=m.material.emissiveIntensity;flames.push(m);scene.add(m)
  }
  const a=Math.round(x/24),b=Math.round(z/24)
  if(path(a,b))blocked.set(a+','+b,'brazier')
  const base=power*.82
  const l=new T.PointLight(0xffaa53,base,106,1.85)
  l.position.set(x,h+7,z+5);scene.add(l)
  const spotBase=power*.66
  const spot=(court||safe)&&brazierCount<=2?makePracticalShadow(scene,x,h+7.5,z+7,spotBase):null
  if(court||safe){
   practicals.push({x,y:h+7,z:z+5,energy:power/20})
   flicker.push({light:l,spot,flames,base,spotBase})
  }
 }
 function torn(x,y,z,w,h,cloth){
  // Stepped frayed hem and readable cloth shading; no gameplay marks.
  box(x,y+h,z,w+5,2.2,3.5,0x6b5641)
  for(let i=0;i<13;i++){
   const u=x+(i-6)*w/13,k=h-n(0,5.1)-(Math.abs(i-6)/6)**2*6
   box(u,y+h-k,z+n(-.29,.29),w/13+.04,k,1.38,i%6===1?0x503b43:cloth)
   if(i===1||i===11)box(u,y+h-k+2,z+.79,.54,k-3,.12,0x967d60)
  }
  box(x,y+h*.67,z+.78,.68,h*.35,.17,0xa18a68)
 }
 function tree(x,z,s){
  if(safe){
   ruinTrees.push([x,z,s*.88,-.5]);
   // Keep the downstream dressing deterministic when replacing the crown mesh.
   for(let i=0;i<21*5;i++)r();
   return
  }
  prop('pole',x,-1,z,9*s,57*s,10*s,0x585144)
  for(let i=0;i<21;i++){
   const a=i*2.399
   const rad=n(1,23)*s
   prop('foliage',x+Math.cos(a)*rad,n(29,70)*s,z+Math.sin(a)*rad,n(22,42)*s,n(16,33)*s,n(21,41)*s,pick(plant),a)
  }
 }
 function parapet(x,z,w,levels,s=0){
  masonry(x,z,w,levels,21,s)
  for(let j=0;j<w/17;j++){
   const u=-w/2+8+j*16.8
   if(r()<.31)continue
   const xx=x+Math.cos(s)*u,zz=z-Math.sin(s)*u
   box(xx,levels-2,zz,9.2,n(5.9,12.2),17,pick(palette),s,n(-.14,.15))
  }
 }
 function ruinedTower(x,z,w,h){
  for(let k=0;k<7;k++){
   const ang=(k+.5)*Math.PI/3.5,xx=x+Math.sin(ang)*w*.34,zz=z+Math.cos(ang)*w*.34
   const H=h-((k+1)%4)*7-n(0,8)
   masonry(xx,zz,w*.44,H,13,ang-.26,false)
   for(let j=0;j<2;j++)if(r()<.82)box(xx+(j-.5)*9,H-2,zz,7,n(5,12),14,pick(palette),ang)
  }
 }
 function greenShoulder(x,z,s=1){
  for(let i=0;i<25;i++){
   const u=x+n(-16,16)*s,v=z+n(-13,13)*s, aa=Math.round(u/24),bb=Math.round(v/24)
   // Edge grass may brush a walkable lane but dense growth stays off it.
   const leafSize=(path(aa,bb)?n(1.4,3.5):n(2,7))*s
   const h=leafSize*n(.5,1.3)
   prop(i%3?'foliage':'pine',u,.005,v,leafSize,h,leafSize,pick(plant),n(0,6.28),n(-.16,.16))
   if(i%4===0)box(u,.03,v,n(2,5)*s,.07,n(1,3)*s,pick([0x5a623d,0x778454,0x8b9267]),n(0,6.28))
  }
 }
 function copingRun(side,z,count){
  for(let j=0;j<count;j++){
   const x=side*(177+j*17),p=z+Math.sin(j*.31)*18
   if(path(Math.round(x/24),Math.round(p/24)))continue
   box(x,0,p,n(13.4,16.7),n(5.5,9.7),n(10,14),pick(palette),side*n(-.08,.12),n(-.065,.09))
   if(j%3===1)ivy(x,.2,p+5,.78,side)
  }
 }
 if(safe){
  // The passage beyond Aegislash opens into a visible second tier of the palace.
  parapet(-113,-116,123,54)
  parapet(100,-126,103,60)
  masonry(-166,-162,93,86,24)
  masonry(159,-166,96,82,25)
  for(const side of [-1,1]){
   const wx=gateX+side*88
   pillar(wx,gateZ+1,50)
   ivy(gateX+side*54,0,gateZ+13,2.38,side)
   ivy(gateX+side*105,.05,gateZ+13,2.28,side+1)
   ruinedTower(side*177-12,-215,53,113)
   parapet(side*112-18,-215,117,104)
   for(let j=0;j<4;j++){
    const x=side*(99+j*8),h=n(2.7,5.4)
    box(x,.02,-54+Math.sin(j*.6)*9,7,h,8,pick(palette),side*.1*j)
    box(x,h,-52+Math.sin(j*.6)*9,5,2,5,pick(palette),side*.09*j)
   }
   for(const [x,z] of [[side*170,-123],[side*171,64],[side*212,86],[side*259,-52],[side*280,94],[side*338,25]])debris(x,z,24,28)
   for(const [x,z] of [[side*151,75],[side*121,-69],[side*187,-37],[side*224,48],[side*272,95],[side*340,39]])greenShoulder(x,z,1.39)
   brazier(gateX+side*51,gateZ+29,22,1820)
   copingRun(side,84,14)
  }
  // Broad steps climb to a second vestibule visible through the first arch.
  for(let k=0;k<7;k++){
   const z=-147-7.1*k,top=k*.62
   for(let j=-5;j<=5;j++)box(-23+j*8.15,-.11,z,7.98,top+.45,6.94,pick(palette))
  }
  masonry(-96,-256,90,107,21)
  masonry(45,-256,100,107,21)
  box(-26,63,-257,53,44,22,0x7a7f75)
  box(-26,58,-245,52,7,4,0x929285)
  box(-26,-.02,-257,52,.28,58,0x74796c)
  for(const x of [-105,-73,27,59]){
   box(x,58,-245,19,33,2.4,0x404c4d)
   box(x,58,-242.8,23,2.4,4.5,0x9b9a85)
   box(x-9,61,-242.7,3.2,30.8,4.3,0x858b7e)
   box(x+9,61,-242.7,3.2,30.8,4.3,0x9a9e8c)
  }
  for(const [x,z,w,h] of [[-220,18,55,68],[225,76,70,35],[-257,-77,86,48],[269,-63,72,61]]){
   masonry(x,z,w,h,18,h%2?.74:1.57);greenShoulder(x+12,z+13,1.5)
  }
  for(const [x,z,sz] of [[-267,-128,1.09],[254,18,.95],[-251,84,1.04],[295,89,.83],[-413,29,1.22],[409,116,1.29]])tree(x,z,sz)
  box(-72,0,-64,25,10,14,0x73796e);box(-72,9.9,-64,27,1.6,16,0x9b9a87)
  for(let i=0;i<4;i++)box(-73,11.6+i*.57,-65,10,.49,7,i%3===1?0x73534b:0x67504d)
  // Fill the rear corners with connected curtain walls, and let nearer growth crop their ends.
  for(const side of [-1,1]){
   parapet(side*231-10,-145,78,72,0)
   masonry(side*269,-112,65,62,20,Math.PI/2)
   ruinedTower(side*274-11,-188,44,92)
   for(const [xx,zz,ss] of [[side*221,-111,1.08],[side*258,-64,1.22],[side*276,-12,1.28],[side*211,113,1.07],[side*249,118,1.36]])tree(xx,zz,ss)
   for(const [xx,zz,ss] of [[side*190,-61,1.49],[side*202,72,1.34],[side*225,105,1.61],[side*239,-125,1.34],[side*294,-26,1.42]]){
    greenShoulder(xx,zz,ss);ivy(xx,1,zz,.94,side)
    for(let j=0;j<14;j++)prop('foliage',xx+n(-17,17),n(-.35,5.4),zz+n(-14,14),n(6,13),n(4,7),n(5,11),pick(plant),n(0,6.2))
   }
  }
  for(const side of [-1,1])for(const [x,z,s] of [[106,348,1.05],[142,414,1.16],[252,361,1.05],[388,322,1.12],[485,212,1.06],[517,86,.96],[488,-72,1.03],[392,-272,1.12],[250,-367,.96]])ruinTrees.push([side*x,z,s,-.5]);
  try{await plantDetailedTrees(scene,'orchard-broadleaf',ruinTrees,{contactShadow:false})}
  catch(e){
   console.warn('Detailed ruins trees unavailable',e);
   for(const [x,z,s] of ruinTrees){
    prop('pole',x,-1,z,7*s,57*s,8*s,0x585144);
    for(let j=0;j<16;j++){
     const a=j*2.399,rad=(10+j%4*5)*s;
     prop('foliage',x+Math.cos(a)*rad,(37+j%5*5)*s,z+Math.sin(a)*rad,29*s,(6+j%4)*s,20*s,plant[j%5],a,Math.sin(a)*.2);
    }
   }
  }
  const innerGlow=new T.PointLight(0xc6d4c4,820,76,1.77);innerGlow.position.set(-26,38,-161);scene.add(innerGlow)
 }else if(court){
  // The throne is backed by a half-collapsed royal wall. Dais is not a dodge tile.
  try{
   const result=await new GLTFLoader().loadAsync(new URL('./fallen-throne.glb',import.meta.url).href)
   const throne=result.scene;throne.position.set(0,5.5,-132);throne.scale.setScalar(7.05)
   throne.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
   throne.name='Fallen Throne';scene.add(throne);throneLoaded=true
  }catch(e){
   console.warn('Greenware throne unavailable; using fallback seat',e)
   box(0,6,-132,26,10,20,0x787573);box(0,13,-139,26,28,4.5,0x88847b)
  }
  for(let j=0;j<3;j++){
   const depth=27-j*4,w=98-j*8,z=-141-j*2.8
   box(0,-.2+j*1.6,z,w,1.9,depth,pick(palette))
   for(let i=-5;i<=5;i++){
    box(i*w/11,.48+j*1.6,z+depth*.5-.65,w/11-.12,1.05,2.2,pick(palette))
   }
  }
  for(let a=-2;a<=2;a++)if(path(a,-5))blocked.set(a+',-5','throne dais')
  const textile=document.createElement('canvas');textile.width=112;textile.height=420
  const rug=textile.getContext('2d')
  rug.fillStyle='#615862';rug.fillRect(2,0,108,415)
  for(const u of [9,102]){
   rug.fillStyle='#968374';rug.fillRect(u,0,2,415)
   rug.fillStyle='#4e4c58';rug.fillRect(u-3,0,1,415)
  }
  for(let j=0;j<3300;j++){
   const u=n(2,110),v=n(0,415)
   rug.fillStyle=pick(['#9b817633','#332e403e','#ba9b8030','#77738457'])
   rug.fillRect(u,v,n(.4,4.1),n(.4,2.1))
  }
  // Faded weave, ragged edges, and missing sections where stone shows through.
  rug.globalCompositeOperation='destination-out'
  for(let j=0;j<92;j++){
   const side=j%2,u=side?n(103,112):n(-9,8),v=n(1,419)
   rug.fillRect(u,v,n(2,11),n(1,5.2))
  }
  for(const [u,v,w,h] of [[47,146,15,24],[65,303,25,15],[26,367,15,19],[49,404,49,16]]){
   for(let j=0;j<13;j++)rug.fillRect(u+n(-5,w),v+n(-5,h),n(3,w*.61),n(1,h*.54))
  }
  const rugMap=new T.CanvasTexture(textile);rugMap.colorSpace=T.SRGBColorSpace;rugMap.magFilter=T.NearestFilter
  floor(-.3,-29,.014,new T.MeshStandardMaterial({map:rugMap,alphaTest:.65,roughness:1}),43,202)
  parapet(-82,-158,79,56);parapet(82,-158,79,56)
  masonry(0,-186,99,66,25)
  for(const side of [-1,1]){
   parapet(side*213,-131,81,56)
   masonry(side*254,-102,102,52,26,1.57)
   masonry(side*263,16,37,43,19,1.57);masonry(side*231,83,35,34,15,1.21)
   pillar(side*109,-134,42);pillar(side*179,-117,47);pillar(side*207,102,19)
   torn(side*89,24,-135,27,47,0x715561)
   torn(side*187,9,-107,24,40,0x655162)
   brazier(side*113,-126,22,2200)
   brazier(side*249,-75,21,1490)
   for(const [x,z] of [[side*191,-109],[side*249,7],[side*190,106],[side*90,-159],[side*152,134]])debris(x,z,34,34,false)
   // Half-slumped fallen stonework partially lit at the base of each gallery.
   for(let j=0;j<9;j++){
    const x=side*(210+j*3.8),z=47+j*3.2
    prop('rock',x,-.05,z,n(6,12),n(2,7),n(6,14),pick(palette),n(0,5.9))
   }
  }
  const bounce=new T.SpotLight(0xb6d5ef,2600,208,.51,.67,1.63)
  bounce.position.set(-59,155,-91);bounce.target.position.set(5,0,-119);scene.add(bounce,bounce.target)
  const hair=new T.PointLight(0xd4d9e1,580,77,1.75);hair.position.set(1,28,-112);scene.add(hair)
  // Real wall volumes define the hall. Missing upper courses expose broken ends,
  // while the surviving lower masonry and caps keep the room perimeter readable.
  for(const side of [-1,1]){
   const x=side*258
   for(const [z,w,h] of [[-112,65,44],[-48,63,41],[14,63,33],[76,62,37],[131,46,31]]){
    masonry(x,z,w,h,25,Math.PI/2);hallWallSegments++
    for(let j=0;j<4;j++){
     const zz=z-w*.42+j*w*.25
     if(j===2&&z>0&&side>0)continue
     slab(x,h-.08,zz,27,2.35,w*.249-1.45,0x9499a3,0,n(-.035,.035))
    }
    slab(x-side*12,3.1,z,2.4,3.35,w-1,0x8f96a1)
    slab(x-side*13.1,0,z,4.0,2.3,w-1,0x727f8d)
   }
   for(const z of [-91,-8,77,139]){
    const cx=x-side*15
    pillar(cx,z,z<0?42:29)
    slab(cx,10,z,24,2.4,23,0xa0a2a5)
   }
   for(const [xx,w,h] of [[side*217,64,33],[side*147,62,26]]){
    masonry(xx,153,w,h,21,0);hallWallSegments++
    for(let j=-1;j<=1;j++)slab(xx+j*18,h,153,17.3,2,22,0x92989d)
   }
  }
  const bounceWall=new T.DirectionalLight(0xdbe3ff,.19)
  bounceWall.position.set(40,320,440);scene.add(bounceWall)
  const looseStone=[0x838a95,0x666d78,0x9c9c93,0x555c6b,0x747d89]
  function scatterFloor(x,z,radius,count,treasure=false){
   for(let j=0;j<count;j++){
    const a=n(0,Math.PI*2),rad=n(.8,radius),u=x+Math.cos(a)*rad,v=z+Math.sin(a)*rad*.74
    const aa=Math.round(u/24),bb=Math.round(v/24)
    if(!path(aa,bb)||blocked.has(aa+','+bb)||(aa===9&&bb===-4)||(aa===0&&bb===-3))continue
    if(Math.abs(u)<36&&v>=-87&&v<=40)continue // all four targeted previews plus the player lane
    flatDebris.push([Math.round(u/24),Math.round(v/24)])
    if(treasure&&j%3===0){
     const size=n(1.45,3.02)
     prop('pole',u,.02,v,size,.21,size, pick([0xa39160,0x8f7951,0xb6a073]),a)
    }else{
     const w=n(2.0,7.1),d=n(1.35,4.75)
     slab(u,.04,v,w,n(.32,1.14),d,pick(looseStone),a)
    }
   }
   if(treasure&&path(Math.round(x/24),Math.round(z/24))&&!blocked.has(Math.round(x/24)+','+Math.round(z/24))){
    slab(x,.07,z,9.5,.51,3.9,0x6c594a,.35)
    slab(x,.54,z,6.1,.20,2.8,0x928261,.35)
    prop('rock',x+4,.16,z-4,3.25,.79,2.2,0x6d7875,1.1)
   }
  }
  // Decorative only: these never enter the blocked-cell map.
  for(const [x,z,r,count,t] of [[-167,-73,28,21,true],[162,-62,26,23,false],[-89,44,36,24,false],[109,46,32,23,true],[-200,83,30,18,true],[185,93,31,27,false],[-131,109,22,16,false],[73,88,27,20,false],[-63,-98,19,9,false],[74,-102,18,11,true],[-203,7,22,17,false],[199,11,23,19,true]])scatterFloor(x,z,r,count,t)


 }else{
  for(const side of [-1,1]){
   parapet(side*107,gateZ-11,106,62)
   masonry(side*216,gateZ+6,104,51,25)
   ruinedTower(side*159,-157,46,106)
   masonry(side*91,-72,35,43,20,1.57)
   pillar(side*68,gateZ+2,54)
   torn(side*112,31,gateZ+8,23,41,0x776061)
   brazier(side*64,gateZ+24,24,1610)
   ivy(side*58,2,gateZ+15,2.44)
   for(const [x,z] of [[side*90,-72],[side*160,-73],[side*186,82],[side*225,52],[side*286,-44],[side*320,76]])debris(x,z,32,32)
   for(const [x,z] of [[side*74,81],[side*118,56],[side*139,-51],[side*197,-34],[side*210,55],[side*260,69],[side*315,30],[side*368,44]])greenShoulder(x,z,1.38)
   for(let i=0;i<5;i++)tree(side*(174+i*49),gateZ-27-n(0,49),n(.70,1.10))
   copingRun(side,85,13)
  }
  // More physical length in both side passages. The western branch merges into growth.
  for(let i=0;i<7;i++){
   const x=-350-i*10,z=-42+14*Math.sin(i*.42)
   greenShoulder(x,z,n(.95,1.29))
  }
  for(let i=0;i<4;i++){
   const a=363+i*19
   masonry(a,77+i*3,18,20-i*2,15)
   greenShoulder(a,47+i*3,1.36)
  }
  parapet(-89,-189,105,68);parapet(90,-186,104,76)
 }
 if(!court){
  const rg=rand(safe?1874:4301)
  for(let j=0;j<90;j++){
   const x=(rg()-.5)*779,z=(rg()-.5)*327,a=Math.round(x/24),b=Math.round(z/24)
   if(Math.abs(x)<50||path(a,b))continue
   if([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>path(a+u,b+v))){
    for(let q=0;q<7;q++){
     const u=x+n(-6,6),v=z+n(-7,7),w=n(1,3.8)
     prop(q%2?'pine':'foliage',u,-.04,v,w,n(1.5,5.9),w,pick(plant),n(0,5.95),n(-.18,.18))
    }
   }
  }
 }
 // Fine flat fragments around the sides. No rings, hazard-like inscriptions or collision in the lane.
 for(let i=0;i<180;i++){
  const x=n(-248,248),z=n(-129,126),a=Math.round(x/24),b=Math.round(z/24)
  if(court&&path(a,b)||safe&&Math.abs(x)<80&&z>-98||!court&&!safe&&Math.abs(x)<31)continue
  box(x,.02,z,n(1,5),n(.12,.32),n(1.3,4.2),pick(safe?[...palette,0x73784d]:palette),n(0,6.28))
 }
 const c=document.createElement('canvas');c.width=512;c.height=320
 const ink=c.getContext('2d')
 const xScale=512/550,zScale=320/348
 for(let k=0;k<110;k++){
  const x=n(-264,264),z=n(-168,168)
  if(!path(Math.round(x/24),Math.round(z/24)))continue
  if(safe&&Math.abs(x)<62&&z<55&&z>-120&&r()<.77)continue
  const atx=(x+275)*xScale,atz=(z+174)*zScale
  const radius=n(4,27)
  for(let j=0;j<42;j++){
   const ang=n(0,2*Math.PI),rad=radius*r()
   ink.fillStyle=pick(court?['#26324215','#9daea413','#45505a14','#26334a1c']:['#56654626','#33473521','#e3cca216','#64734a24'])
   ink.fillRect(Math.floor(atx+Math.cos(ang)*rad),Math.floor(atz+Math.sin(ang)*rad*.75),n(1,4),n(1,3))
  }
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter
 const wear=floor(0,0,.07,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),550,348)
 wear.rotation.z=0
 return {gates,throneLoaded,hallWallSegments,brazierCount,flatDebris,practicals,occluders,flicker}
}

// A continuous terrain material: world-aligned paving dissolves into plants at worn edges.
export function palaceGround(id,path){
 const rnd=rand(id==='court'?3883:id==='walls'?511:9872)
 const c=document.createElement('canvas')
 const ruins=id==='ruin'
 // One terrain surface extends outside every reachable gameplay camera view.
 const W=ruins?1536:1440,H=ruins?1536:1200, ww=ruins?2112:1856,hh=ruins?2016:1440,z0=-44
 c.width=W;c.height=H
 const g=c.getContext('2d'), img=g.createImageData(W,H), data=img.data
 const dims={w:ww,d:hh,z:z0}
 const court=id==='court'
 const hash=(x,y)=>{let n=Math.imul((x|0)+32767,374761393)^Math.imul((y|0)+52937,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
 const lerp=(a,b,t)=>a+(b-a)*t
 const cn=(x,y,k)=>{
  const X=Math.floor(x/k),Y=Math.floor(y/k),u=x/k-X,v=y/k-Y
  const l=u*u*(3-2*u),m=v*v*(3-2*v)
  return lerp(lerp(hash(X,Y),hash(X+1,Y),l),lerp(hash(X,Y+1),hash(X+1,Y+1),l),m)
 }
 const cells=new Uint8Array(49*41)
 for(let a=-24;a<=24;a++)for(let b=-20;b<=20;b++)cells[(b+20)*49+a+24]=path(a,b)?1:0
 const cell=(a,b)=>a>=-24&&a<=24&&b>=-20&&b<=20&&cells[(b+20)*49+a+24]===1
 const chars=[
   [104,111,108],[127,129,117],[121,124,113],[141,139,123],[117,119,114],[132,129,114],[105,116,105]
 ]
 const stoneCourt=[[103,111,118],[115,120,122],[97,107,114],[120,121,123],[105,112,119],[112,115,117]]
 for(let py=0;py<H;py++)for(let px=0;px<W;px++){
  const x=(px/W-.5)*ww,z=(py/H-.5)*hh+z0
  const a=Math.round(x/24),b=Math.round(z/24),dx=x-a*24,dz=z-b*24
  const area=cell(a,b)
  let border=13
  if(area){
   if(!cell(a-1,b))border=Math.min(border,12+dx)
   if(!cell(a+1,b))border=Math.min(border,12-dx)
   if(!cell(a,b-1))border=Math.min(border,12+dz)
   if(!cell(a,b+1))border=Math.min(border,12-dz)
  }else{
   border=-14
   if(cell(a-1,b))border=Math.max(border,-12-dx)
   if(cell(a+1,b))border=Math.max(border,-12+dx)
   if(cell(a,b-1))border=Math.max(border,-12-dz)
   if(cell(a,b+1))border=Math.max(border,-12+dz)
  }
  const coarse=cn(x,z,24), rough=cn(x+971,z-103,8),sp=hash(px,py)
  let stone=Math.max(0,Math.min(1,(border+8+18*(coarse-.48)+14*(rough-.44))/14))
  if(ruins){
   // Only the scenery continues past the trigger; route cells are unchanged.
   const distance=Math.max(0,Math.abs(z)-326),gate=z>0?0:-24;
   const t=Math.min(1,distance/260),drift=(z>0?-1:1)*124*t*t;
   const width=(z>0?58:35)*(1-.49*t);
   const shoulders=Math.max(0,Math.min(1,(width+18+25*(coarse-.5)-Math.abs(x-gate-drift))/26));
   stone=Math.max(stone,shoulders*Math.min(1,distance/13)*(1-t*t));
  }
  // Bleached flagstones and broad sediment patches, not a hard rectangular floor border.
  if(court)stone=Math.max(stone,.19+.14*coarse)
  if(!court&&coarse>.65)stone*=1-Math.max(0,rough-.40)*.32
  const course=Math.floor(z/9)
  const u=x+(course%2)*7+(rough-.5)*1.2
  const block=Math.floor(u/15)
  const ux=u-block*15,vz=z-course*9
  const p=court?stoneCourt:chars
  const paint=p[Math.floor(hash(block,course)*p.length)%p.length]
  const seams=ux<.42||vz<.41?-15:vz<.99?7:0
  const noise=(sp-.5)*10+(rough-.5)*17+seams
  const moss=cn(x+103,z+152,13)
  const bed=court?[47+moss*16,52+moss*15,58+moss*17]:[54+coarse*27,61+moss*27,50+moss*15]
  const i=4*(py*W+px)
  for(let k=0;k<3;k++)data[i+k]=lerp(bed[k]+(sp-.5)*11,paint[k]+noise,stone)
  data[i+3]=255
 }
 g.putImageData(img,0,0)
 for(let i=0;i<630;i++){
  const px=rnd()*W,py=rnd()*H
  const a=Math.round((px/W-.5)*ww/24),b=Math.round(((py/H-.5)*hh+z0)/24)
  if(cell(a,b)&&rnd()<.81)continue
  g.fillStyle=court?(rnd()<.45?'#363d4263':'#77777a43'):(rnd()<.54?'#87976054':'#363e2d66')
  g.fillRect(px,py,1+rnd()*4,1+rnd()*3)
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter
 return {material:new T.MeshStandardMaterial({map:tex,roughness:.93}),...dims}
}

