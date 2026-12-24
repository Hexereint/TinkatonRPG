import * as bossTurns from './boss-turns.mjs'
import {lightMap} from '../../../../village/act-light.mjs'
import {resident} from './resident.mjs'
import {forestLink} from './forest-link.mjs'
import {frostMaterial,frostUV,frostExitClear,FROST_PERIOD} from './frost-surface.mjs'
import {orchardWalk,orchardPath,orchardWalkPose} from './orchard-walk.mjs'
import {orchardRoadFloor,orchardRoadScenery,roadCameraMouths} from './road-mouths.mjs'
import {plant} from '../greenware/trees.mjs'
import {plantTrailFirs} from './trail-fir.mjs'
import {paintThaw,addDrizzle,addOvercast} from './arena-weather.mjs'
import {winter,channel} from './orchard-weather.mjs'
let irrigation
const orchardTrees=[],trailFirs=[]
import {makeFinale} from './finale.mjs'
import * as T from '../../../../village/three.module.min.js'
import { palaceArchitecture, palaceStone, palaceLight, palaceGround } from '../palace/architecture.mjs'
import { bakePalaceIrradiance, updatePracticalFlicker } from '../palace/indirect-light.mjs'
import { hammerRoad } from '../palace/hammer-road.mjs'
import {hammerGlow} from '../../../../village/hammer-glow.mjs'
import {chestStage} from './treasure-chest.mjs'
import {crossingLightStage} from '../../../../village/crossing-light.mjs'
import {centeredGround,worldGround,holdCameraAtCrossing} from '../../../../village/world-coverage.mjs'
import {orchardGround,orchardUV} from './orchard-ground.mjs'
import {darkVisible,isAmbush,lineOfSight} from './dungeon-sight.mjs'
import { WILLOW_HALF_WIDTH, WILLOW_HALF_DEPTH, WILLOW_NORTH_EXIT, WILLOW_WEST_EXIT, willowStations, willowPath, willowDistrict, willowFootprints } from '../willowbank/districts.mjs'
import { willowbankLight, willowbankBoard, setupWillowbank } from '../willowbank/willowbank.mjs'
import { crossingDeck, landingLanterns, landingBank } from '../willowbank/landings.mjs'
import { environmentSpriteShadows } from './sprite-shadows.mjs'
import { installReveal, renderer, reviewFrame, qualityLevel } from '../../../../village/scene.js'
const asset = path => new URL(path, import.meta.url)
const main = document.querySelector('main')
renderer.domElement.style.pointerEvents = 'auto'
renderer.domElement.removeAttribute('aria-hidden')
main.insertAdjacentHTML('beforeend', `
<style>
div.reviewBar,aside,#status,#feedback {position:absolute;background:#161422ed;padding:.55em;border:1px solid #baa475;border-radius:6px;font:1.65cqw Jersey10,monospace}
div.reviewBar {top:1%;left:1%;display:flex;align-items:center;gap:.5em}
aside {bottom:1%;right:1%;display:flex;align-items:center;gap:.4em}
#status,#feedback {bottom:1%;left:1%;max-width:64%}
.aegislash-comparison{position:absolute;bottom:2%;left:8%;right:8%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));text-align:center;gap:1cqw}.aegislash-comparison figure{display:grid;grid-template-columns:4.5cqw 1fr;place-items:center;min-width:0;margin:0;background:#141224f5;border:1px solid #ac8b5d;color:#ffe4ad;font:1.6cqw Jersey10,monospace;padding:.55cqw}.aegislash-comparison img{width:4.3cqw;image-rendering:pixelated} body[data-gallery] .reviewBar,body[data-gallery] #status,body[data-gallery] #feedback{display:none}
div.reviewBar :is(button,select),aside select {font:inherit;background:#342f43;color:inherit;padding:.2em;border:1px solid #baa475}
aside img {width:6cqw;image-rendering:pixelated}
[hidden] {display:none!important}
</style>
<div class="reviewBar">Act 1 review <select aria-label="Area"></select><button id="variant"></button><button id="fight"></button><span id="info"></span><a href="./">Title</a></div>
<div id="status">Arrows / WASD · [ ] areas · Space warnings · V variant</div>
<aside hidden><img alt=""><select aria-label="Cast"></select></aside>`)
const frames = await (await fetch(asset('frames.json'))).json()
const { maps } = await (await fetch('assets/act1-cast/roster.json')).json()
const manifest=await (await fetch(asset('manifest.json'))).json()
const select=document.querySelector('select')
manifest.forEach(m=>select.add(new Option(m.name,m.id)))
const params=new URLSearchParams(location.search)
const config=manifest.find(m=>m.id===params.get('map'))||manifest[1]
const {id,pitch,distance,profile,variants,tile}=config
select.value=id
const requested=params.get('state')
const procedural=variants[0]==='17'
const validSeed=procedural&&Number.isInteger(+requested)&&+requested>=1&&+requested<=999999
const state=validSeed?String(+requested):variants.includes(requested)?requested:variants[0]
if(procedural){
 const field=document.createElement('input')
 field.type='number'
 field.min=1
 field.max=999999
 field.value=state
 field.title='Seed from 1 to 999999. Press Enter to load.'
 field.setAttribute('aria-label','Seed')
 field.style='width:78px;padding:7px;background:#262930;color:#fff;border:1px solid #8b7f60'
 field.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Enter'&&field.reportValidity()&&field.value)visit(id,field.value)
 }
 select.after(field)
}
function visit(map,variant=''){location.search='?review=act1&map='+map+'&state='+variant}
select.onchange=()=>visit(select.value)
const swap=document.querySelector('#variant')
swap.hidden=variants.length===1
swap.textContent=state+' → '+variants.find(v=>v!==state)
swap.onclick=()=>visit(id,variants.find(v=>v!==state))
const core=profile==='core'
const frost=id==='pine'||id==='hill'
const cold=tile==='frost'||tile==='paving'||id==='gate'
const wet=['mill','marsh','gate','sluice','willow','pool'].includes(id)
const castle=['walls','ruin','keep','court'].includes(id)
const palace=['walls','ruin','court'].includes(id)
const hammerOnly=id==='king'||id==='walls'
const seed=Number(state)||17
let n=seed+manifest.indexOf(config)*391
function random(){n=16807*n%2147483647;return n/2147483647}
renderer.shadowMap.needsUpdate=true
const scene=new T.Scene()
scene.background=new T.Color(cold?0x424957:0x706042)
scene.fog=new T.FogExp2(scene.background,.00047)
const camera=new T.PerspectiveCamera(29,16/9,5,2100)
const focus=new T.Vector3()
const loader=new T.TextureLoader()
const [walk,road,under,back]=await Promise.all(['TinkatonWalk.png',...(cold?['Frostwood315.png','Frostwood497.png','Frostwood0.png']:['Orchard315.png','Orchard497.png','Orchard0.png'])].map(url=>loader.loadAsync(url === 'TinkatonWalk.png' ? (new URLSearchParams(location.search).get('campaign')==='1'&&parent!==window?parent.hammerFile('Walk'):'story/'+url) : asset(url).href)))
for(const t of [walk,road,under,back])t.colorSpace=T.SRGBColorSpace
const sun=new T.DirectionalLight(cold?0xd5e7ff:0xffdfab,2.72)
sun.position.set(cold?360:-360,510,-240)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-690,right:690,top:520,bottom:-520,near:1,far:1550})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.setScalar(qualityLevel()===0?1024:2048)
sun.shadow.normalBias=.28
const fill=new T.HemisphereLight(0xfff5ee,0x695c72,1.48)
scene.add(sun,fill)
if(palace)palaceLight(id,scene,sun,fill)
if(id==='market'||id==='mill'){
 scene.userData.daylight={sun,river:id==='mill',quality:2}
 sun.shadow.radius=2.1
}
if(id==='mill')willowbankLight(scene,sun,fill)
if(id==='market'){
 scene.background.setHex(0x333447)
 scene.fog.color.copy(scene.background)
 scene.fog.density=.00040
 // Keep sunlit paving and unlit sprite whites out of the HDR extraction.
 scene.userData.bloomThreshold=.96
 sun.position.set(-580,475,-313);sun.color.setHex(0xffd690)
 sun.intensity=3.32
 fill.color.setHex(0x8cace8)
 fill.groundColor.setHex(0x65516c)
 fill.intensity=.71
 sun.shadow.normalBias=.32
 sun.shadow.bias=-.00018
}
const forms={foliage:new T.IcosahedronGeometry(.62,1),box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(.57,0),pine:new T.ConeGeometry(.58,1,9),pole:new T.CylinderGeometry(.47,.55,1,9)}
forms.needles=forms.pine;forms.firSnow=forms.pine
if(id==='dig')forms.log=new T.CylinderGeometry(.49,.55,1,9).rotateZ(Math.PI/2)
const groups={}
function prop(type,x,y,z,w,h,d,color,turn=0,lean=0){
 if(frost&&['rock','crystal','pine','needles','firSnow','foliage'].includes(type)&&frostExitClear(id,x,z,['rock','crystal'].includes(type)?Math.max(w,d)*.5:3))return
 if(id==='gate'&&z<=-80&&z>=-181&&Math.abs(x)<290&&h>1&&y>=0)z-=124
 const item=new T.Object3D()
 item.scale.set(w,h,d)
 item.position.set(x,y+h/2,z)
 item.rotation.set(0,turn,lean)
 item.updateMatrix()
 ;(groups[type]??=[]).push([item.matrix,new T.Color(color)])
}
const box=(...args)=>prop('box',...args)
const wood=0x674733,stone=cold?0x646775:0x89715b
function tree(x,z,s){
 if(id==='market'){orchardTrees.push([x,z,s]);return}
 if(id==='orchard'){
  // Keep the exact scenery random stream so unrelated props don't move.
  for(let i=0;i<70;i++)random()
  orchardTrees.push([x,z,s*1.20])
  return
 }
 if(id==='pine'){if(!frostExitClear(id,x,z,18*s))trailFirs.push([x,z,s]);return}
 prop('pole',x,0,z,10*s,58*s,10*s,wood)
 const fir=tile==='frost'
 for(let j=0;j<5;j++){
  const w=(58-j*6)*s
  const a=j*2.4
  const u=x+(fir?0:Math.cos(a)*16*s),v=z+(fir?0:Math.sin(a)*15*s)
  prop(fir?'pine':'rock',u,(25+j*8)*s,v,w,38*s,w,fir?(j%2?0x476164:0x32474b):id==='bramble'?0x394331:0x697037,a)
  if(fir)prop('pine',u,(42+j*8)*s,v,w*.63,23*s,w*.63,0xb2bec1,a)
  if(['orchard','market'].includes(id))for(let k=0;k<7;k++)prop('rock',u+(random()-.5)*w*.8,(38+j*8)*s,v+w*.39,5,6,5,k%2?0xe49332:0xbf4924)
 }
}
function pier(x,z,h){
 for(let i=0;i<h;i++)box(x,i*13,z,26,12.5,26,i%2?stone:0x777681)
 box(x,13*h,z,31,5,31,0xa6a092)
}
function house(x,z,roof){
 box(x,0,z,92,51,66,0xd2ac76)
 for(const side of [-1,1]){
  box(x+side*25,48,z,63,6,83,roof,0,-side*.54)
  for(const delta of [-9,0,9])box(x+side*28+delta,19,z+34,7,16,2,0xffca6a)
  box(x+side*44,0,z+34,5,54,5,wood)
 }
 box(x,0,z+34,17,32,3,wood)
 box(x+31,44,z-14,12,38,12,stone)
}
function rail(x,z){
 box(x,11,z,48,4,4,wood)
 box(x-23,0,z,5,21,6,wood)
}
import {buildDungeon} from './layout.mjs'
import {excavation} from './excavation.mjs'
import {crossingCells} from './route-threshold.mjs'
import {orchardFarms as farms,orchardGroves as groves,isOrchardTree,orchardFloor,orchardPaintLane} from './orchard-floor.mjs'
const mine=id==='dig'?excavation(+params.get('layout')||17,state==='cleared'):null
const dungeon=mine||(procedural?buildDungeon(seed,id):null)
const network=dungeon?.cells
const edgeX=dungeon?.w??12,edgeZ=dungeon?.d??6
if(dungeon){
 Object.assign(sun.shadow.camera,{left:-1490,right:1490,top:1140,bottom:-1140,far:2280})
 sun.shadow.camera.updateProjectionMatrix()
}
// Non-walkable road scenery. Keep the collision field and procedural RNG intact.
function continuation(x,z){
 if(id==='hill'&&Math.abs(x)>8)return Math.abs(x)<=16&&Math.abs(z)<=1
 if(id==='orchard')return orchardRoadScenery(x,z)
 if(!dungeon)return false
 if(mine&&state==='cleared'&&z< -edgeZ)return Math.abs(x)<=1&&z> -edgeZ-8
 const i=Math.abs(x)-edgeX
 return i>0&&i<(id==='marsh'?7:14)&&Math.abs(z-(id==='king'?Math.round(Math.sign(x)*Math.sin(i*.23)*1.5):0))<=1
}
const village=id==='market'
const compareShop=village&&params.has('shop')
let orchardShop=null
if(compareShop){
 const link=document.createElement('a')
 const next=new URL(location.href)
 const baseline=params.get('shop')!=='greenware'
 next.searchParams.set('shop',baseline?'greenware':'original')
 link.href=next.href
 link.textContent=baseline?'Show Greenware shop':'Show original shop'
 link.style.whiteSpace='nowrap'
 document.querySelector('.reviewBar').append(link)
 document.body.dataset.shop='original'
 if(!baseline){
  try{
   const start=performance.now()
   const {GLTFLoader}=await import('../greenware/loaders/GLTFLoader.js')
   const url=asset('../greenware/orchard-shop.glb')
   const gltf=await new GLTFLoader().loadAsync(url.href)
   orchardShop=gltf.scene
   orchardShop.name='Greenware orchard shop'
   orchardShop.scale.setScalar(10)
   orchardShop.position.set(-149,0,-142)
   const weathering={
    plaster:[.18,.20],wood:[.18,.26],trim:[.15,.22],foundation:[.18,.23],
    stone:[.18,.25],roof:[.15,.20],red:[.15,.20],redLight:[.13,.19],redPale:[.14,.2]
   }
   const seen=new Set()
   orchardShop.traverse(m=>{
    if(!m.isMesh)return
    m.castShadow=true
    m.receiveShadow=true
    const mat=m.material
    if(mat.name==='glass'||mat.name==='amber'){
     mat.emissive.setHex(mat.name==='amber'?0xffab41:0xff8324)
     mat.emissiveIntensity=mat.name==='amber'?5.3:3.6
    }
    const grain=weathering[mat.name]
    if(!grain||seen.has(mat))return
    seen.add(mat)
    mat.customProgramCacheKey=()=>`orchard-grain-${mat.name}`
    mat.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 shopPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nshopPos=position;')
     shader.fragmentShader='varying vec3 shopPos;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec3 fleck=floor(shopPos/${grain[1]});
      float grain=fract(sin(dot(fleck,vec3(21.187,75.37,36.33)))*1854.744);
      diffuseColor.rgb *= 1.0 + (grain-.63)*${grain[0]};
      `)
    }
   })
   scene.add(orchardShop)
   document.body.dataset.shop='greenware'
   document.body.dataset.shopMs=(performance.now()-start).toFixed(2)
  }catch(error){
   console.warn('Shop model unavailable; showing original shop.',error)
   document.body.dataset.shop='fallback'
   link.textContent='Model unavailable · show original'
  }
 }
}
const extent=village?27:edgeX
function path(x,z){
 if(id==='orchard')return orchardRoadFloor(x,z)
 if(network)return network.has(x+','+z)
 const a=Math.abs(x),b=Math.abs(z)
 if(id==='dig')return a<9&&b<=3||a<=1&&z<0&&(z>=-4||state==='cleared')
 if(id==='sluice')return a<=3||b<=1||a>=8&&a<=10
 if(id==='mill')return willowPath(x,z)

 if(id==='pool')return a<=11&&b<=11
 if(id==='gate')return a<=12&&b<=8
 if(id==='court')return z>=-5&&z<=6&&a<=(z<=-4?8:z>=5?9:10)&&!(a===10&&b===4)
 if(id==='walls'){
  if(z < -14||z>14||a>19)return false
  const spine=a<=2+(z>4&&z<9?1:0)
  const west=x<0&&x>=-17&&Math.abs(z-Math.round(-1+2*Math.sin((-x-1)*.21)))<=(a>13?1:2)
  const east=x>0&&x<=19&&Math.abs(z-Math.round(.8+2*Math.sin((x-1)*.19)))<=(a>14?1:2)
  const apron=z>=-2&&z<=4&&a<=5 || z>=-7&&z<=-3&&a<=4
  return spine||west||east||apron
 }
 if(id==='ruin'){
  if(z < -14||z>14||a>19)return false
  const axis=z<0?Math.abs(x+1)<=1:a<=2
  const main=a<=7&&z>=-4&&z<=4&&!(a>5&&z>2)&&!(a>4&&z===-4)
  const west=x<0&&x>=-17&&Math.abs(z-Math.round(-1+2*Math.sin(a*.24)))<=(a>13?1:2)
  const east=x>0&&x<=18&&Math.abs(z-Math.round(1+2*Math.sin(a*.21)))<=(a>14?1:2)
  return axis||main||west||east
 }
 if(village)return orchardFloor(x,z)
 if(id==='hill')return x*x/80+z*z/15<=1
 if(id==='willow'&&x>=10)return b<=1
 return Math.abs(z-Math.round(Math.sin(x*.44)))<=2
}
const roadCameraEnds=id==='bramble'?roadCameraMouths(crossingCells,path):id==='king'?roadCameraMouths(crossingCells,path,dungeon.exits):null
// Four interchangeable 96 px surfaces per terrain. Wear is sampled from the approved proof plates.
function surface(index){
 if(palace)return palaceStone(index,id)
 if(id==='mill')return willowbankBoard(index)
 const c=document.createElement('canvas')
 c.width=c.height=96
 const g=c.getContext('2d')
 g.drawImage(road.image,200+index*300,46,170,145,0,0,96,96)
 if(tile==='mud'){g.fillStyle='#5b392aa8';g.fillRect(0,0,96,96)}
 if(tile==='wood'||tile==='paving'){
  const plank=tile==='wood'
  const height=plank?16:48
  g.fillStyle=plank?'#825937d9':'#77747a99'
  g.fillRect(0,0,96,96)
  for(let y=0;y<96;y+=height){
   g.fillStyle='#211c2277';g.fillRect(0,y,96,2)
   g.fillStyle='#ffe3b044';g.fillRect(0,y+2,96,1)
   g.fillStyle='#231c2377';g.fillRect(plank?92:y, y,2,height)
   for(let k=0;k<29;k++)g.fillRect(random()*95,y+random()*height,plank?random()*16:2,.65)
  }
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map:tex})
}
const orchardSurface=id==='orchard'?orchardGround(road.image):null
const ground=frost?frostMaterial(true):new T.MeshStandardMaterial({map:orchardSurface?.lane.map||road,color:id==='marsh'?0x88b878:id==='king'?0x9aa96e:tile==='mud'?0xa38369:0xf0e7da})
// Chunk geometry by material so larger levels don't add a draw call per tile.
const groundBatches=new Map()
function addGround(x,z,mat,terrain){
 const k=[Math.floor(x/240),Math.floor(z/240),mat.id].join()
 let batch=groundBatches.get(k)
 if(!batch){batch={mat,xyz:[],uv:[],normal:[],indices:[]};groundBatches.set(k,batch)}
 const base=batch.xyz.length/3
 for(const [dx,dz] of [[-12,-12],[12,-12],[-12,12],[12,12]]){
  batch.xyz.push(x+dx,0,z+dz);batch.normal.push(0,1,0)
  if(terrain&&frost)batch.uv.push(...frostUV(x+dx,z+dz))
  else batch.uv.push(terrain ? .5+(x+dx)/2740 : (dx+12)/24,terrain ? .62+.285*Math.sin((z+dz)/246*1.9) : (12-dz)/24)
 }
 batch.indices.push(base,base+2,base+1,base+2,base+3,base+1)
}
function flushGround(){
 for(const {mat,xyz,normal,uv,indices} of groundBatches.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;mesh.name='Dungeon floor batch';scene.add(mesh)
 }
 groundBatches.clear()
}
function earth(x,z){
 if(dungeon)return addGround(x,z,ground,true)
 const mesh=floor(x,z,0,ground)
 if(orchardSurface)mesh.name='Orchard lane • world texels'
 mesh.geometry=plane.clone()
 const uv=mesh.geometry.attributes.uv
 for(let i=0;i<4;i++){
  if(frost){uv.setXY(i,...frostUV(x+24*(uv.getX(i)-.5),z+24*(.5-uv.getY(i))));continue}
  if(orchardSurface){
   uv.setXY(i,...orchardUV(x+24*(uv.getX(i)-.5),z+24*(.5-uv.getY(i)),orchardSurface.lane))
   continue
  }
  const u=.5+(x+24*(uv.getX(i)-.5))/1220
  const t=(z+24*(.5-uv.getY(i)))/246
  uv.setXY(i,u,id==="pool"?.59-.29*t:.62+.285*Math.sin(t*1.9))
 }
}
const materials=[0,1,2,3].map(surface)
const plane=new T.PlaneGeometry(24,24)
function floor(x,z,y,mat,w=24,d=24){
 const mesh=new T.Mesh(plane,mat)
 mesh.scale.set(w/24,d/24,1)
 mesh.rotation.x=-Math.PI/2
 mesh.position.set(x,y,z)
 mesh.receiveShadow=true
 scene.add(mesh)
 return mesh
}
under.wrapS=under.wrapT=T.RepeatWrapping
under.repeat.set(3,9)
const ripple=document.createElement('canvas')
ripple.width=ripple.height=512
const paint=ripple.getContext('2d')
paint.fillStyle='#e7eef9'
paint.fillRect(0,0,512,512)
for(let i=0;i<9200;i++){
 const x=random()*512,y=random()*512
 paint.fillStyle=i%3?'#17274412':'#fff9e62d'
 paint.fillRect(x,y,random()*22,random()*2.5)
}
const surfaceMap=new T.CanvasTexture(ripple)
surfaceMap.colorSpace=T.SRGBColorSpace
surfaceMap.wrapS=surfaceMap.wrapT=T.RepeatWrapping
surfaceMap.repeat.set(5,5)
const focusOffset=core?0:profile==='town'?60:32
const visualHalfX=(id==='mill'?WILLOW_HALF_WIDTH:palace?19:village?27:extent)*24
const visualHalfZ=(id==='mill'?WILLOW_HALF_DEPTH:village?27:palace?14:(id==='pool'||id==='gate')?11:edgeZ)*24
const coverage=centeredGround({halfX:visualHalfX,halfZ:visualHalfZ,pitch,distance,focusOffset,
 minWidth:dungeon?4200:1600,minDepth:dungeon?2250:1200})
const water=new T.MeshStandardMaterial({map:surfaceMap,color:id==='pool'?0x60432e:0x235363,roughness:.28})
if(orchardSurface){
 const verge=new T.MeshStandardMaterial({map:orchardSurface.verge.map,color:0xbdbaa1,roughness:.93})
 worldGround(floor(0,0,-2,verge),coverage.width,coverage.depth,orchardSurface.underWidth,orchardSurface.underDepth).name='Orchard verge • world texels'
}else if(id!=='mill'){
 const bed=floor(0,0,-2,wet?water:frost?frostMaterial(false):new T.MeshStandardMaterial({map:under,color:palace?(id==='court'?0x43494b:0x70836a):castle?0x878690:0xc6bfb1}))
 worldGround(bed,coverage.width,coverage.depth,frost?FROST_PERIOD:dungeon?4200:1600,frost?FROST_PERIOD:dungeon?2250:1200).name='View-safe continuous '+(wet?'water':'ground')
}
const horizon=new T.Mesh(new T.PlaneGeometry(1600,310),new T.MeshBasicMaterial({map:back}))
// Recede beyond the gameplay floor instead of bisecting walkable paths.
const backZ=-(visualHalfZ+(core?310:505))
horizon.position.set(0,134,backZ)
horizon.scale.set(Math.max(1.2,coverage.width/1330),1.22,1)
if(village){
 horizon.scale.x=2
 // One ground draw call. Tint the painted road to separate planting beds and lanes.
 const field=document.createElement('canvas')
 field.width=field.height=2200
 const ctx=field.getContext('2d')
 const source=road.image
 for(let i=0;i<10;i++){
  ctx.save()
  ctx.translate(0,i*220+(i%2)*220)
  ctx.scale(1,i%2?-1:1)
  ctx.drawImage(source,0,65,source.width,173,0,0,2200,220)
  ctx.restore()
 }
 ctx.globalCompositeOperation='source-atop'
 for(let z=-27;z<=27;z++)for(let x=-27;x<=27;x++){
  const lane=Math.abs(z)<=2||Math.abs(x)<=1||Math.abs(x)===14||[-15,-10,8,18,23].includes(z)
  const yard=farms.some(([u,v])=>Math.abs(x-u)<=4&&Math.abs(z-v)<=4)
  ctx.fillStyle=!orchardPaintLane(x,z)?'#475720c9':lane||yard?'#ffcf7812':'#83953879'
  ctx.fillRect((x+27)*40,(z+27)*40,40,40)
 }
 for(let i=0;i<26000;i++){
  ctx.fillStyle=i%2?'#ffe78e40':'#41391c38'
  ctx.fillRect(random()*2200,random()*2200,random()*6+1,random()*4+1)
 }
 // Break the planting-bed grid with small leaf litter and worn grassy edges.
 ctx.globalCompositeOperation='source-over'
 for(let i=0;i<48000;i++){
  const px=random()*2200,py=random()*2200
  const u=Math.floor(px/40)-27,v=Math.floor(py/40)-27
  const verge=!orchardPaintLane(u,v) || (!orchardPaintLane(u+1,v)&&px%40>23) || (!orchardPaintLane(u-1,v)&&px%40<17)
  const bank=Math.abs(v)>2 && Math.sin(u*.73+v*1.39)>.35
  if(!verge&&!bank&&i%7)continue
  const hues=verge?['#29452c93','#677a459c','#a7a26373','#303b2d83']:['#5a513133','#b8a58165','#69594b78']
  ctx.fillStyle=hues[i%hues.length]
  ctx.fillRect(Math.floor(px/2)*2,Math.floor(py/2)*2,2+random()*(verge?7:5),2+random()*4)
  if(verge&&i%7===0){ctx.fillStyle='#c6b4928c';ctx.fillRect(px,py-2,2,2)}
 }
 winter(ctx,prop,scene,params.get('irrigation')==='restored')
 // Extend both entrances on the same plane so a gateway never
 // exposes the edge of the painted town. Collision stays on the authored grid.
 const apron=document.createElement('canvas'),west=620,east=1000
 const thawed=params.get('irrigation')==='restored'
 apron.width=west+2200+east;apron.height=2200
 const brush=apron.getContext('2d')
 brush.drawImage(field,west,0)
 let grain=7293
 const roll=()=>((grain=grain*16807%2147483647)/2147483647)
 const curve=(u,side)=>(side===1?-.23:.12)*u+26*Math.sin(u*.012)
 for(const side of [-1,1]){
  const length=side===1?east:west
  const cold=side===-1&&!thawed
  const seam=west+(side===1?2200:0)
  for(let u=0;u<length;u+=2){
   const bend=curve(u,side),dest=side===1?seam+u:seam-u-2
   brush.drawImage(field,side===1?2198-u%120:u%120,0,2,2200,dest,0,2,2200)
   for(let v=0;v<2200;v+=3){
    const d=Math.abs(v-1100-bend),w=92-43*u/length+10*Math.sin(v*.06+u*.034)+roll()*16
    brush.globalAlpha=Math.min(1,u/(68+22*Math.sin(v*.011)))*(.63+roll()*.28)
    brush.fillStyle=d<w?(cold?(roll()<.5?'#b3bfb5':'#8caaa1'):(roll()<.5?'#cc975d':'#bf8749')):
     cold?(roll()<.55?'#668177':'#8ba19a'):(roll()<.55?'#607435':'#758237')
    brush.fillRect(dest,v,2,3)
   }
   brush.globalAlpha=1
  }
  for(let i=0;i<(side===1?96:68);i++){
   const t=roll()*length*.59,z=curve(t/.6,side)*.6+(i%2?1:-1)*(57+roll()*142)
   const x=side*(664+t)
   prop('rock',x,-6,z,19+roll()*29,7+roll()*10,18+roll()*17,cold?0x8fa9a8:i%4?0x657839:0x8a774c,t)
   if(i%13===0&&Math.abs(z)>83)tree(x,z,.64+roll()*.39)
  }
 }
 // Feather only the outer paint. Planting/collision coordinates remain exact.
 brush.globalCompositeOperation='destination-in'
 for(const axis of [0,1]){
  const length=axis?apron.height:apron.width,pad=axis?61:156
  const fade=brush.createLinearGradient(0,0,axis?0:length,axis?length:0)
  fade.addColorStop(0,'transparent');fade.addColorStop(pad/length,'#fff')
  fade.addColorStop(1-pad/length,'#fff');fade.addColorStop(1,'transparent')
  brush.fillStyle=fade;brush.fillRect(0,0,apron.width,apron.height)
 }
 brush.globalCompositeOperation='source-over'
 const texture=new T.CanvasTexture(apron)
 texture.colorSpace=T.SRGBColorSpace
 floor((east-west)*.3,0,0,new T.MeshStandardMaterial({map:texture,alphaTest:.015,transparent:true,depthWrite:false}),apron.width*.6,1320)
 const fringe=under.clone()
 fringe.repeat.set(16,22);fringe.needsUpdate=true
 worldGround(floor(0,0,-1,new T.MeshStandardMaterial({map:fringe,color:0x879363})),Math.max(2500,coverage.width),Math.max(2500,coverage.depth),2500,2500)
 const {GLTFLoader}=await import('../greenware/loaders/GLTFLoader.js')
 const shrub=(await new GLTFLoader().loadAsync(asset('../greenware/berry-bush.glb').href)).scene
 shrub.updateMatrixWorld(true)
 const orchardRows=[]
 for(const [u,v] of groves){
  const size=.76+random()*.33
  if(isOrchardTree(u,v))tree(u*24,v*24,size)
  else orchardRows.push(new T.Matrix4().makeRotationY(u+v*.73).scale(new T.Vector3(11*size,10*size,11*size)).setPosition(u*24,0,v*24))
  for(let j=0;j<16;j++){
   const x=u*24+random()*54-27,z=v*24+random()*54-27
   prop('pine',x,0,z,5,random()*9+3,5,0x849337)
   if(j%3===0)prop('rock',x,4,z,4,4,4,j%2?0xffba34:0xffe8ac)
  }
 }
 shrub.traverse(part=>{
  if(!part.isMesh)return
  const group=new T.InstancedMesh(part.geometry,part.material,orchardRows.length)
  if(params.get('irrigation')!=='restored'){
   orchardRows.forEach((matrix,i)=>{
    const {x,z}=new T.Vector3().setFromMatrixPosition(matrix)
    const k=Math.max(0,Math.min(1,(-x-290)/290))*Math.max(0,1-Math.abs(z)/420)
    group.setColorAt(i,new T.Color(1,1,1).lerp(new T.Color(1.15,1.55,2.2),k))
    if(k>.12&&part===shrub.getObjectByProperty('isMesh',true)){
     for(let j=0;j<Math.ceil(17*k);j++)prop('rock',x+Math.sin(j*3.81)*13,13+j%4,z+Math.cos(j*3.81)*13,6,2.7,6,0xd7eced)
    }
   })
  }
  group.name='Greenware berry bush • '+part.name
  group.receiveShadow=group.castShadow=true
  orchardRows.forEach((matrix,i)=>group.setMatrixAt(i,matrix.clone().multiply(part.matrixWorld)))
  scene.add(group)
 })
 document.body.dataset.berryBushes=String(orchardRows.length)
 for(let i=-27;i<=27;i+=2)for(const side of [-1,1]){
  tree(i*24,side*703,.9+random()*.3)
  if(Math.abs(i)>2){const size=.88+random()*.4;if(side>0)tree(side*702,i*24,size)}
  rail(i*24,side*663)
 }
 for(const side of [-1,1])for(const z of [-46,46]){
  const postX=side<0?-605:644,postZ=z*1.65
  box(postX,0,postZ,7,56,7,wood)
  lantern(postX,54,postZ)
 }
}
if(village||id==='pine')forestLink(id,prop,floor,params.get('irrigation')==='restored',id==='pine'?(x,z,s)=>{if(!frostExitClear(id,x,z,18*s))trailFirs.push([x,z,s])}:null,edgeX)
// Willowbank has a real north shore. Its old billboard sat in front of the bridge end.
if(!village&&!palace&&id!=='mill') scene.add(horizon)
let palaceTerrain=null
if(palace){
 const surface=palaceGround(id,path)
 palaceTerrain={surface,mesh:floor(0,surface.z,-.12,surface.material,surface.w,surface.d)}
}
const paintX=dungeon?edgeX+12:id==='mill'?WILLOW_HALF_WIDTH:24,paintZ=dungeon?edgeZ+8:id==='mill'?WILLOW_HALF_DEPTH:14
if(!village)for(let z=-paintZ;z<=paintZ;z++)for(let x=-paintX;x<=paintX;x++){
 const u=x*24,v=z*24
 if(continuation(x,z)){
  earth(u,v)
  continue
 }
 if(path(x,z)){
  if(palace)continue
  if(tile==='wood'||tile==='paving'){
   const mat=materials[Math.floor(random()*4)]
   if(dungeon)addGround(u,v,mat,false)
   else floor(u,v,0,mat)
  }
  else earth(u,v)
  if(id!=='mill')for(const [dx,dz] of [[0,1],[0,-1],[-1,0],[1,0]])if(!path(x+dx,z+dz)&&!continuation(x+dx,z+dz)){
   if(id==="pine"&&x===edgeX&&dx===1&&Math.abs(z)<=1)continue
   if(!(id==="pine"&&x>=9&&dz&&Math.abs(z)===1))box(u+dx*11,-4,v+dz*11,dx?3:24,5,dz?3:24,tile==='wood'?wood:stone)
   if(!castle&&!wet)for(let j=0;j<6;j++)prop('rock',u+dx*12+dz*(random()-.5)*24,0,v+dz*12+dx*(random()-.5)*24,4,random()*6,4,cold?0x929f9e:0x87702e)
  }
  continue
 }
 if(Math.abs(x)>(dungeon?edgeX+5:19)||Math.abs(z)>(dungeon?edgeZ+5:10))continue
 if(castle){
  if(palace)continue
  if(random()<.31)box(u,-2,v,15+random()*14,random()*11+4,22,stone,random()*1.4)
 }else if(wet){
  if(id==='marsh'&&random()<.24)for(let j=0;j<12;j++)box(u+random()*13,-2,v+random()*11,1,8+random()*21,1,j%2?0x788341:0xb8a56a,0,random()-.5)
 }else if(tile==='mud'&&(!mine||random()<.61)){
  prop('rock',u,-5,v,33,10+random()*28,35,random()<.35?0x996e4c:0x684c40,random())
 }else if(tile!=='mud'&&random()<(dungeon?.085:.14)&&(dungeon||Math.abs(z)>5||z< -3)&&!(id==="market"&&Math.abs(x)<10&&z<0)&&Math.abs(x)>2)tree(u,v,.65+random()*.55)
}

if(id==='orchard'){
 // Erase the illusion of a road beyond the turn; a grass bank with boulders
 // reads as solid before the party reaches the walkability boundary.
 for(const [x,z,w,h,d,turn] of [[216,-70,42,16,45,.38],[222,-45,49,20,36,.98],[228,-23,46,21,44,1.8],[231,4,52,21,45,.44],[225,30,37,19,38,1.3],[227,53,43,14,33,.72]]){
  prop('rock',x,-4,z,w,h,d,0x6a6541,turn)
  prop('rock',x+5,h*.48,z-2,w*.81,h*.41,d*.74,0x687644,turn+.17)
 }
 for(const [x,z,s] of [[271,-58,.70],[278,27,.83],[322,-3,.95]])tree(x,z,s)
}
if(dungeon)flushGround()
if(id==='market'){
 if(!orchardShop) house(-149,-142,0x923e28)
 house(145,-140,id==='mill'?0x345563:0x826535)
 for(let i=0;i<10;i++)box(-155+i*12,0,-82,11,10,14,i%2?0xac6238:wood)
 if(id==='market')for(const x of [-94,92]){
  for(const k of [-1,1])box(x+k*26,0,-75,3,37,4,wood)
  for(let j=-3;j<=3;j++)box(x+j*9,36,-74,9,3,37,j%2?0xae542a:0xffe3a2)
  box(x,0,-70,58,15,24,wood)
  for(let j=0;j<55;j++)prop('rock',x+random()*51-25,15,-79+random()*20,5,6,5,j%3?0xcf592e:0xc5ad46)
 }
 if(id==='mill'){
  box(0,-6,-133,485,6,81,wood)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   box(140+Math.cos(a)*32,35+Math.sin(a)*32,-92,19,5,20,wood,0,a+Math.PI/2)
   box(140,35,-90,64,3,4,wood,0,a)
  }
  box(-130,0,91,100,5,24,wood)
  for(const side of [-1,1])box(-130,4,91+side*12,103,10,3,wood)
 }
}
if(['orchard','willow'].includes(id))for(let i=-6;i<=6;i++)rail(i*48,-92+24*Math.round(Math.sin(i*.88)))
if(id==='willow')for(let i=-4;i<=4;i++){
 tree(i*70,-143,1.2)
 prop('rock',i*70,-8,-143,93,15,64,0x536638)
}
if(id==="hill")for(let j=0;j<10;j++)prop("pine",-41+random()*82,0,-115+random()*21,19,25+random()*49,17,0xceeaff)
if(mine&&state!=='cleared'){
 // This choked throat is the exact same three-tile passage as the open variant.
 const z=(-edgeZ+2)*24
 const rubble=(()=>{let v=+params.get('layout')||17;return ()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296)})()
 for(let j=0;j<30;j++){random();random();random()} // Keep the scenic prop RNG stable.
 for(const [x,h,d] of [[-31,31,32],[-16,39,37],[0,48,40],[19,37,35],[34,29,31]]){
  prop('rock',x,-2,z+2,35,h,d,0x523b2f,rubble()*2)
  prop('rock',x,2,z+11,25,h*.63,21,0x79553e,rubble()*2)
 }
 for(const [x,y,d,yaw,lean] of [[-5,14,12,.15,.14],[5,26,4,-.28,-.10],[-1,39,-2,.43,.21]]){
  prop('log',x,y,z+d,75,10,10,0x684332,yaw,lean)
  prop('log',x+2,y+6,z+d,39,3,3,0xa77a53,yaw,lean)
 }
 for(let j=0;j<13;j++){
  const x=(rubble()-.5)*70,b=8+rubble()*18
  prop('rock',x,3+rubble()*28,z+(rubble()-.20)*17,8+rubble()*12,b,7+rubble()*12,j%3?0x98cde4:0xd7f1ff,rubble()*6,rubble()-.5)
 }
}
if(id==='pool')for(const side of [-1,1])for(let i=-12;i<=12;i++){
 for(const [u,v] of [[side*294,i*24],[i*24,side*294]])prop('rock',u,-6,v,35,random()*35+12,35,0x755448)
}
if(castle&&!palace){
 const height={king:2,ruin:3,walls:7,keep:5,court:6}[id]
 for(const side of [-1,1]){
  for(let k=-2;k<=2;k++)if(!network&&!path(side*9,k*3))pier(side*216,k*72,height)
  if(id==='walls'||id==='court'||id==='ruin'){
   for(let j=2;j<12;j++)pier(side*j*26,-147,id==='ruin'?1+j%3:height-j%2)
   if(id==='court')box(side*85,7,-130,30,68,3,0x822637)
  }
 }
 if(id==='court'&&!palace)box(0,0,-88,71,.33,88,0x732038)
 
}
if(id==='king'){
 const savedRandom=n
 for(const side of [-1,1])for(let i=1;i<=11;i++){
  const x=side*24*(edgeX+i),z=24*Math.round(side*Math.sin(i*.23)*1.5)
  for(const bank of [-1,1]){
   prop('rock',x,-4,z+bank*48,21,9+random()*10,19,0x494b46)
   if(i%3===1)tree(x,z+bank*(91+random()*31),.84)
   for(let k=0;k<6;k++)prop('rock',x+random()*18,0,z+bank*(31+random()*7),5,2+random()*4,5,0x4a512e)
  }
 }
 n=savedRandom
 for(const [q,b,sz] of [[-5,0,1.27],[5,-2,1.24],[-5,-4,1.19],[6,3,1.38],[-6,4,1.27],[2,-7,1.12],[-3,-7,1.24],[7,-5,1.19],[-7,-6,1.18]]){
  let a=q
  while(path(a,b)&&Math.abs(a)<edgeX-1)a+=Math.sign(a)
  if(!path(a,b)){
   const x=a*24-5*Math.sign(a),z=b*24
   prop('pole',x,-.5,z,10*sz,63*sz,10*sz,0x4a4135)
   for(let j=0;j<20;j++){
    const angle=j*2.399,w=(18+random()*20)*sz
    const u=x+Math.cos(angle)*(10+random()*25)*sz,v=z+Math.sin(angle)*(10+random()*28)*sz
    prop('foliage',u,(33+random()*40)*sz,v,w,15+random()*15,w,[0x354a36,0x526a49,0x43573b,0x6d7750][j%4],angle)
   }
  }
 }
 for(const side of [-1,1]){
  const x=side*78
  pier(x,-188,7)
  for(let j=-1;j<=1;j++)box(x+j*12,95,-188,7,11,24,stone)
  box(x,52,-171,18,34,3,0x882b32)
  for(let j=1;j<=6;j++)pier(x+side*j*27,-194,4)
  for(let j=0;j<24;j++)tree(side*(121+random()*188),-230-random()*80,.91)
 }
 for(let i=0;i<20;i++){
  const a=Math.PI*i/19
  box(71*Math.cos(a),30+69*Math.sin(a),-185,17,10,21,stone,0,a)
 }
 for(let i=0;i<45;i++){
  const x=Math.floor(random()*23)-11,z=Math.floor(random()*11)-5
  if(path(x,z))box(x*24,.02,z*24,9+random()*12,.3,9+random()*8,0x958872,random()*.6)
 }
}
const currents=[]
if(id==='gate'||id==='sluice'){
 for(let i=-4;i<=4;i++)pier(i*65,-155,i%2?4:6)
 for(let j=-3;j<=3;j++){
  box(j*65,57,-151,56,25,9,wood)
  for(let k=0;k<8;k++)box(j*65,6+k*8,-130,k%2?3:7,7,k%2?7:3,0x332c29)
 }
 for(let i=0;i<120;i++){
  const x=(random()-.5)*700,z=(random()-.5)*460
  currents.push(floor(x,z,-1,new T.MeshBasicMaterial({color:0xa3e2e1,transparent:true,opacity:state==='still'?.055:.52}),random()*4+1,random()*23+5))
 }

}
// Recessed joints, shoreline growth and map-specific landmarks
if(castle&&!palace||id==='gate'||id==='sluice'){
 for(let i=0;i<410;i++){
  const x=Math.floor(random()*25)-12,z=Math.floor(random()*15)-7
  if(!path(x,z)&&!wet&&!network)prop('rock',x*24+random()*21,0,z*24,random()*17+5,random()*14+3,13,i%2?0x59554f:0x53553c,random()*6)
 }
 for(const side of [-1,1]){
  for(let j=-2;j<=2;j++){
   const x=side*199,z=j*68
   if(!path(Math.round(x/24),Math.round(z/24))){
    prop('pole',x,0,z,6,31,6,wood)
    prop('rock',x,31,z,9,13,9,0xffbb45)
   }
  }
  if(['court','ruin','walls'].includes(id)){
   const z=-111
   const x=side*129
   if(!path(Math.round(x/24),Math.round(z/24))){
    pier(x,z,4)
    box(x,55,z,35,3,34,0xb79b62)
    box(x,59,z,21,4,21,0x513948)
    for(let k=0;k<9;k++)prop('pine',x+random()*12-6,63,z+random()*12-6,7,random()*17+7,8,k%2?0xffad40:0xe66224)
    const glow=new T.PointLight(0xff8c32,4300,116)
    glow.position.set(x,70,z+6)
    scene.add(glow)
   }
  }
 }
}
if(id==='court'&&!palace){
 for(let j=0;j<64;j++){
  const a=j*Math.PI/32
  for(const r of [62,68])box(Math.sin(a)*r,.05,Math.cos(a)*r,6,.12,1.6,0xbc9555,a)
 }
}
if(id==='sluice'||id==='gate'){
 for(const x of [-157,157]){
  for(let i=0;i<20;i++){
   const a=i*Math.PI/10
   box(x+Math.sin(a)*32,2,-114+Math.cos(a)*32,11,6,i%2?13:6,0xa06f43,a)
  }
  for(let i=0;i<4;i++)box(x,1,-114,6,6,60,0x805436,i*Math.PI/4)
  prop('pole',x,1,-114,20,13,20,0xb39564)
 }
}
if(wet){
 for(let i=0;i<490;i++){
  const x=Math.floor(random()*(dungeon?2*edgeX+10:32))-(dungeon?edgeX+5:16),z=Math.floor(random()*(dungeon?2*edgeZ+10:20))-(dungeon?edgeZ+5:10)
  if(path(x,z))continue
  const u=x*24+random()*18-9,v=z*24+random()*18-9
  if(['willow','marsh','mill'].includes(id)&&i%4===0){
   for(let k=0;k<7;k++)prop('pole',u+random()*16,-1.95,v+random()*17,random()*9+2,.42,6,k%2?0x576b38:0x7c853b)
   prop('rock',u+9,-1,v+9,4,2,4,0xd7b691)
  }else box(u,-1.92,v,random()*13+2,.09,.65,i%2?0x45777a:0x36656b,random()*.2)
 }
}
if(id==='dig'||id==='pool'){
 for(let j=0;j<75;j++){
  const side=j%2?1:-1
  prop('rock',(random()-.5)*(mine?edgeX*48:382),0,side*((mine?edgeZ*24+29:id==="pool"?280:81)+random()*26),random()*11+4,random()*10,13,j%3?0x644436:0x9c704e,random())
 }
 if(id==='dig'&&!mine)for(let side of [-1,1]){
  for(let j=0;j<4;j++)box(side*(82+j*18),0,-81,9,42,9,wood,0,.14)
  box(side*108,21,-73,77,9,4,0xb07c48)
 }
}
if(id==='hill'||id==='pine'){
 for(let i=0;i<190;i++){
  const x=Math.floor(random()*(2*edgeX))-edgeX,z=Math.floor(random()*(2*edgeZ+2))-edgeZ-1
  if(!path(x,z))prop('rock',24*x+random()*19,0,z*24,random()*22,random()*9,18,i%3?0x839493:0xcadce5,random())
 }
}

// Hand-set silhouettes and shared trim
forms.crystal=new T.OctahedronGeometry(.55)
forms.hoop=new T.TorusGeometry(.47,.045,6,36)
forms.lamp=new T.SphereGeometry(.5,8,6)
if(village)forms.blossom=forms.lamp
function lantern(x,y,z,r=6){
 box(x,y-2,z,r+2,2,r+2,wood)
 prop('lamp',x,y,z,r,r*1.4,r,0xffce71)
 prop('pine',x,y+r*1.4,z,r+6,5,r+6,0x46383a)
 const glow=new T.PointLight(0xffaa42,village?2150:id==='mill'?2050:900,village||id==='mill'?91:63)
 glow.position.set(x,y+6,z+4)
 scene.add(glow)
}
function barrel(x,z){
 prop('pole',x,0,z,15,18,15,0xb0733c)
 for(const y of [2,14])prop('pole',x,y,z,16,2,16,0x45362b)
 for(let j=0;j<13;j++)prop('rock',x+random()*10-5,17+random()*2,z+random()*10-5,4,4,4,j%2?0xefab36:0xbf3820)
}
function wreath(x,z,r,count,color){
 for(let k=0;k<count;k++){
  const a=k*2*Math.PI/count
  box(x+r*Math.sin(a),.26,z+r*Math.cos(a),r*5.7/count,.18,2.2,color,a)
 }
}
if(village){
 for(const [u,v] of farms){
  const x=u*24,z=v*24
  house(x,z,u>0?0xb04d30:0x76723d)
  lantern(x-13,30,z+40)
  for(let i=0;i<3;i++)barrel(x+21+12*i,z+46)
  for(let i=-3;i<=3;i++)box(x+i*7,36,z+41,7,3,22,i%2?0xffdc87:0x99452b)
  for(let i=0;i<9;i++)box(x,51+i*3,z+34,90-10*i,3,3,0xe5b872)
 }
}
if(id==='market'){
 for(const [x,z] of [[-149,-142],[145,-140]]){
  if(orchardShop&&x===-149){lantern(x-12,27,z+40);continue}
  for(let row=0;row<8;row++){
   const span=92-row*11
   box(x,51+row*3,z+34,span,3.1,3,0xe7c27d)
  }
  for(let s of [-1,1]){
   for(let j=0;j<8;j++){
    const u=x+s*(3+6.8*j)
    box(u,66-j*4,z,8.8,3.2,88,j%2?0xb4562b:0x98412a,0,-s*.55)
   }
   box(x+s*25,48,z+44,63,5,4,wood,0,-s*.54)
   box(x+s*21,50,z+37,4,14,3,wood)
   for(let j=-1;j<=1;j++)box(x+s*28+j*8,20,z+36,6,13,2,0xffd683)
   box(x+s*28,26,z+38,25,2,3,wood)
   box(x+s*28,15,z+38,29,4,8,wood)
   for(let j=-3;j<=3;j++)prop('rock',x+s*28+j*4,19,z+39,5,5,4,j%2?0xeaab45:0x779631)
  }
  box(x,69,z,7,7,94,wood)
  box(x,49,z+37,5,26,5,wood)
  box(x,48,z+37,92,4,4,wood)
  lantern(x-12,27,z+40)
 }
 if(id==='market'){
  for(const side of [-1,1]){
   for(let j=0;j<4;j++)barrel(side*(142+j*17),-68-j%2*9)
   for(let j=0;j<8;j++)rail(side*98+j*12-37,90)
   for(let j=0;j<3;j++)tree(side*(113+57*j),124,.74)
  }
 }else{
  for(const z of [-105,-79])for(const size of [60,74])prop('hoop',140,35-size/2,z,size,size,42,0xb28752)
  for(let k=0;k<20;k++){
   const a=k*Math.PI/10
   box(140+Math.cos(a)*35,35+Math.sin(a)*35,-92,6,4,30,0xbb8450,0,a)
  }
  prop('hoop',140,25,-76,20,20,30,0xbda268)
  for(const x of [-209,-94,86,211]){
   prop('pole',x,-6,64,8,37,8,wood)
   lantern(x,31,64)
   for(let k=0;k<3;k++)prop('pole',x,8+k*3,64,9,2,9,0xe3bf7e)
  }
  for(let j=0;j<8;j++)box(-169+j*11,6,91,4,2,24,0xb98457)
 }
}
if(id==='hill'||id==='pine'){
 for(let i=-32;i<=32;i++){
  const x=i*6,z=-114+Math.cos(i*.23)*17
  if(id==='pine'&&(path(Math.round(x/24),Math.round(z/24))||path(Math.round(x/24),Math.round(z/24)+1)||i%4))continue
  const h=18+random()*45+21*Math.sin(i*.26)**2
  prop('crystal',x,-10,z,13+random()*13,h,22,0x7cb9cc,random(),Math.sin(i)*.31)
  prop('crystal',x,0,z+9,9,h*.69,10,0xccf8ff,random(),.19)
  prop('rock',x,0,z+14,21,7,16,0xc6dfed)
 }
 if(id==='hill')for(const side of [-1,1]){
  const glow=new T.PointLight(0x6cecff,5200,116)
  glow.position.set(side*86,28,-74)
  scene.add(glow)
  for(let j=0;j<26;j++)prop('crystal',side*(168+random()*38),0,random()*112-38,12,random()*47,18,0x9fd8e8,j,.25*side)
 }
}
if(id==='dig'||id==='pool'){
 for(const s of [-1,1]){
  const x=s*(mine?266:142),z=id==='pool'?-302:mine?-edgeZ*24+8:-101
  for(const dx of [-29,29]){
   box(x+dx,0,z,9,57,9,wood)
   box(x+dx,38,z,13,4,13,0xab8547)
   box(x+dx*.72,23,z+4,5,35,5,0xaf7948,0,-Math.sign(dx)*.62)
  }
  box(x,51,z,84,9,11,0xb07c42)
  prop('hoop',x,38,z+8,24,24,21,0xb29051)
  box(x,21,z+10,2,30,2,0xd3ac76)
  box(x,10,z+10,24,13,19,wood)
  lantern(x+29,59,z)
  if(id==="pool")for(let i=0;i<9;i++)box(s*(290+i*6),8,-52+i*12,34,4,6,0xb57a46,-s*.48)

 }
}
if(castle&&!palace){
 for(const side of [-1,1]){
  const x=side*133
  if(id==='ruin'||id==='walls'||id==='court'){
   const z=-107
   for(const offset of [-41,41]){
    for(let k=0;k<5;k++)box(x+offset,k*11,z,20-k*.9,10,22,0x9d9891)
    box(x+offset,54,z,24,5,25,0xc8af7e)
   }
   for(let i=0;i<=14;i++){
    if(side===1&&id==='ruin'&&i>5&&i<10)continue
    const a=i*Math.PI/14
    box(x+41*Math.cos(a),51+41*Math.sin(a),z,15,9,20,i%2?0x9b9694:0x777480,0,a)
   }
   for(let i=0;i<56;i++)prop('rock',x+side*42+random()*13-7,random()*67,z+13,9,7,9,0x68804c)
   box(x,28,z,26,45,3,0x9c303d)
   box(x,32,z+2,3,34,1,0xdab477)
   box(x,52,z+2,19,3,1,0xdab477)
  }
  if(id==='keep')for(let i=-9;i<=9;i++){
   for(let j=2;j<7;j++){
    const v=j*side
    if(path(i,v)||!path(i,v-side))continue
    box(i*24,0,v*24,23,15,20,stone)
    box(i*24,15,v*24,24,4,23,0x989187)
    // Unlit stone pedestals.
   }
  }
 }
 if(id==='ruin'){
  for(const r of [41,46,66])wreath(0,0,r,42,0xb59765)
  for(let i=0;i<8;i++)box(Math.sin(i*.7854)*55,.28,Math.cos(i*.7854)*55,9,.14,9,0xd6b46d,i*.7854+.7854)
 }
}

if(['gate','sluice'].includes(id)){
 for(const side of [-1,1]){
  for(const x of [side*98,side*205]){
   for(let j=0;j<5;j++)box(x,j*13,-146,31,12,36,j%2?stone:0x959195)
   box(x,65,-146,38,4,42,0xc69752)
   lantern(x,70,-146,12)
  }
  for(let i=0;i<17;i++){
   const a=i*Math.PI/8.5
   box(side*157+Math.sin(a)*23,7,-114+Math.cos(a)*23,9,4,3,0xe5b66e,a)
  }
  for(let i=0;i<23;i++){
   const a=i*.42
   const x=side*(id==='gate'?315:201)+Math.sin(a)*11
   box(x,1,i*11-117,i%2?7:3,5,12,0xb79557,Math.cos(a)*.37)
  }
  if(state==='flowing')for(let j=0;j<96;j++){
   const foam=floor(side*(id==='gate'?305+random()*16:118+random()*59),-110+random()*189,-.45,new T.MeshBasicMaterial({color:0xacffff,transparent:true,opacity:.38}),random()*4,random()*16+4)
   currents.push(foam)
  }
 }

}
if(!palace&&id!=='mill')for(let u=-edgeX;u<=edgeX;u++)for(let v=-edgeZ;v<=edgeZ;v++){
 if(path(u,v))continue
 for(const [a,b] of [[0,1],[1,0],[-1,0],[0,-1]]){
  if(!path(u+a,v+b))continue
  const x=u*24+a*12,z=v*24+b*12
  if(tile==='wood'||id==='sluice'||id==='gate'){
   box(x,0,z,a?3:24,2,b?3:24,0xb28a5a)
   if((u+v)%3===0)prop('pole',x,-3,z,5,11,5,wood)
  }else{
   for(let k=0;k<(dungeon?6:14);k++){
    const along=random()*24-12,across=random()*8
    const px=x+along*b-across*a,pz=z+along*a-across*b
    if(tile==='mud'||castle)prop('rock',px,0,pz,5,random()*5,6,k%3?stone:0xaf946b)
    else{
     prop('pine',px,-1,pz,3,random()*11+3,3,cold?0x9cadb2:0x90913e,0,random()-.5)
     if(k%5===0)prop(village?'blossom':'lamp',px,5,pz,2,2,2,cold?0xcfffff:0xffb63c)
    }
   }
  }
 }
}

if(id==='keep'){
 for(let i=-edgeX+2;i<=edgeX-2;i++)for(let j=-edgeZ;j<=edgeZ;j++){
  if(path(i,j)||!(path(i+1,j)||path(i-1,j)))continue
  box(i*24,0,j*24,19,14,23,stone)
  box(i*24,14,j*24,21,4,24,0x978b7b)
  if((i+j)%5===0)pier(i*24,j*24,3)
 }
 // Four practical lights attached to room walls, with pools of darkness between.
 const sites=[]
 for(let x=-edgeX+3;x<=edgeX-3;x++)for(let z=-edgeZ+2;z<=edgeZ-2;z++){
  if(path(x,z))continue
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])
   if(path(x+dx,z+dz)&&path(x+2*dx,z+2*dz))sites.push({x,z,dx,dz})
 }
 const used=[]
 for(const [i,[a,b]] of [[-21,-10],[0,-19],[18,-1],[0,19]].entries()){
  const target=sites.filter(p=>used.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>9))
   .sort((p,q)=>Math.hypot(p.x-a,p.z-b)-Math.hypot(q.x-a,q.z-b))[0]
  if(!target)continue
  used.push(target)
  const {x,z,dx,dz}=target
  const wx=x*24,wz=z*24,u=wx+dx*16,v=wz+dz*16
  box(wx,0,wz,21,40,21,stone)
  box(u-dx*3,26,v-dz*3,dx?11:5,6,dz?11:5,0x44303a)
  prop('pole',u,25,v,4,17,4,0x694631,0,dx*.18)
  prop('lamp',u,41,v,6,10,6,0xffc268)
  const light=new T.PointLight(0xff9b4f,2230,94,2)
  light.name='Inner Keep wall torch '+(i+1);light.position.set(u+dx*7,47,v+dz*7)
  scene.add(light)
 }
}
if(id==='gate'||id==='sluice'){
 for(const side of [-1,1]){
  for(let i=0;i<8;i++){
   const x=side*(55+14*i)
   box(x,12,-146,9,33,5,0x9a7644)
   box(x,34,-142,13,4,6,0xdab772)
  }

 }
}
const blocked=new Map()
if(id==='mill')for(const [a,b] of willowFootprints())blocked.set(a+','+b,'Building footprint')
const debugTiles=new T.Group()
debugTiles.visible=false
scene.add(debugTiles)
if(id==='pool'||id==='gate'){
 let scatterSeed=id==='pool'?77313:34253
 function roll(){
  scatterSeed=scatterSeed*16807%2147483647
  return scatterSeed/2147483647
 }
 const mud=id==='pool'
 const decal=document.createElement('canvas')
 decal.width=1536
 decal.height=1152
 const ink=decal.getContext('2d')
 ink.translate(768,576)
 ink.scale(2,2)
 function stain(x,z,r,color){
  ink.fillStyle=color
  ink.beginPath()
  for(let i=0;i<26;i++){
   const angle=i*Math.PI/13
   const width=r*(.72+.38*roll()+.13*Math.sin(angle*3))
   ink.lineTo(x+width*Math.cos(angle),z+width*.6*Math.sin(angle))
  }
  ink.closePath()
  ink.fill()
 }
 function pool(x,z,r){
  ink.save()
  ink.translate(x,z)
  ink.rotate(roll()*2-1)
  stain(0,0,r*1.23,mud?'#46261b75':'#513c3555')
  stain(0,0,r,mud?'#472e21bf':'#233539ac')
  stain(1,1,r*.9,mud?'#826246c7':'#5470729c')
  for(let k=0;k<13;k++){
   const u=(roll()-.5)*r*1.2,v=(roll()-.5)*r*.56
   ink.fillStyle=k%3?'#f3d9a449':'#3929236b'
   ink.fillRect(u,v,2+roll()*r*.26,.6)
  }
  for(let i=0;i<15;i++)stain((roll()-.5)*r*3,(roll()-.5)*r*1.7,roll()*3,'#49291570')
  ink.restore()
 }
 const pools=mud?[[-177,-62,30],[85,67,32],[184,-91,21],[-42,112,19],[-129,60,16],[12,-158,24],[227,92,24],[-213,207,45],[142,-219,28],[48,226,37]]:[[-171,-56,27],[94,79,15],[188,-92,24],[-83,127,21],[248,26,18],[-236,89,13]]
 for(const [x,z,r] of pools)pool(x,z,r)
 if(mud)paintThaw(ink,pools)
 if(mud){
  // Occupancy is authored by cell. Every raised cluster uses the same cells as movement.
  const clusters=[
   ['rock',-6,-4,'NW'],['mud',5,-5,'EE'],['mud',-4,2,'WS'],
   ['rock',6,3,'ES'],['rock',-9,0,'N'],['rock',4,-1,'E'],
   ['mud',-1,6,'ES'],['rock',-8,6,'WWN'],['mud',9,8,'NW'],
   ['rock',-3,-9,'EE'],['mud',-10,-8,'S'],['rock',7,-9,'E'],
   ['rock',-5,9,'W'],['mud',4,10,'E'],['mud',10,-3,'N']
  ]
  for(const [kind,startX,startZ,steps] of clusters){
   let a=startX,b=startZ
   for(const step of ' '+steps){
    a+=Number(step==='E')-Number(step==='W')
    b+=Number(step==='S')-Number(step==='N')
    const x=a*24,z=b*24
    blocked.set(a+','+b,kind)
    const overlay=floor(x,z,1,new T.MeshBasicMaterial({color:0xff9734,transparent:true,opacity:.45,depthTest:false}),23,23)
    overlay.renderOrder=25
    debugTiles.add(overlay)
    stain(x,z,23,'#321b1494')
    const rock=kind==='rock'
    for(let i=0;i<8;i++){
     const size=i===0?22:4+8*roll()
     const u=x+(i?roll()-.5:0)*19,v=z+(i?roll()-.5:0)*18
     const c=rock?[0x69616a,0x786e6b,0x534e55]:[0xa16137,0x8b4729,0xb87944]
     prop('rock',u,-2,v,size,size*(rock?.8+roll()*.47:.5+roll()*.34),size*.96,c[i%3],roll()*6)
    }
    for(let j=0;j<20;j++)stain(x+(roll()-.5)*39,z+(roll()-.5)*39,roll()*3,'#3a211980')
   }
  }
 }else{
  for(const [x,z,angle,count] of [[-199,51,-.42,3],[139,-41,.78,2],[210,125,-.2,2],[-105,-120,.35,1]]){
   ink.save()
   ink.translate(x,z)
   ink.rotate(angle)
   stain(0,0,26,'#47302065')
   for(let k=0;k<count;k++){
    ink.rotate(roll()*.44-.22)
    const v=k*7-5,u=-20+roll()*10,w=22+roll()*26
    ink.fillStyle='#151820c5';ink.fillRect(u+1,v+1,w,6)
    ink.fillStyle=k%2?'#73503a':'#926747';ink.fillRect(u,v,w,5)
    ink.fillStyle='#d6ad7280';ink.fillRect(u,v,w,.8)
    for(let j=0;j<8;j++){
     ink.fillStyle='#281d1880';ink.fillRect(u+roll()*(w-7),v+roll()*5,roll()*8,.6)
    }
   }
   ink.restore()
  }
  for(const [x,z] of [[-97,43],[70,-123],[192,2],[-227,-95],[51,142]]){
   stain(x,z,17,'#6c452b60')
   for(let k=0;k<5;k++){
    ink.save()
    ink.translate(x+roll()*25-12,z+roll()*19-10)
    ink.rotate(roll()*6)
    ink.fillStyle=k%2?'#594538':'#353a42'
    ink.fillRect(-5,-2,10,5)
    ink.fillStyle='#c69759'
    ink.fillRect(-5,-2,9,.8)
    ink.restore()
   }
  }
  for(const [x,z] of [[-154,-130],[116,92]]){
   for(let k=0;k<14;k++){
    ink.beginPath()
    ink.ellipse(x+k*5,z+Math.sin(k*.42)*7,4,k%2?1:2.2,Math.cos(k*.42)*.53,0,2*Math.PI)
    ink.strokeStyle='#211e21';ink.lineWidth=2.4;ink.stroke()
    ink.strokeStyle='#a67b50';ink.lineWidth=.8;ink.stroke()
   }
  }
 }
 const film=new T.CanvasTexture(decal)
 film.colorSpace=T.SRGBColorSpace
 const layer=floor(0,0,.17,new T.MeshBasicMaterial({map:film,transparent:true,depthWrite:false}),768,576)
 layer.renderOrder=-2
}

let willowbank=null
if(id==='mill'){
 willowbank=await setupWillowbank({scene,box,prop,path,tree,forms,state,willowDistrict,coverage})
 document.body.dataset.willowbankWater=state
}
if(id==='marsh'){
 const x=-edgeX*24
 crossingDeck({scene,x,z:0,dir:[-1,0],box,prop,from:-61,to:80})
 landingBank({scene,x,z:0,dir:[-1,0],start:76,depth:140,span:244,profile:'marsh',box,prop})
 landingLanterns({x,z:0,dir:[-1,0],box,prop})
}
if(id==='willow'){
 const x=edgeX*24
 // Let the opposite end of the same timber landing be visible from Willowbank Road.
 crossingDeck({scene,x,z:0,dir:[1,0],box,prop,from:-26,to:80})
 landingBank({scene,x,z:0,dir:[1,0],start:76,depth:140,span:244,box,prop})
 landingLanterns({x,z:0,dir:[1,0],box,prop})
}
let palaceAssets=null
if(palace){
 palaceAssets=await palaceArchitecture({id,scene,box,prop,floor,path,forms,blocked,hammerOnly})
 if(id==='ruin'||id==='court'){
  palaceAssets.irradiance=bakePalaceIrradiance(palaceTerrain.mesh,palaceTerrain.surface,palaceAssets.occluders,palaceAssets.practicals,id==='court')
  document.body.dataset.indirect=String(palaceAssets.irradiance.patches)
 }
 document.body.dataset.palaceGates=palaceAssets.gates
}
if(village){
 // Keep the window spill close to the plaster. Under the awnings the light
 // comes from the lantern side, leaving a cooler shadow under each counter.
 function bounce(name,x,y,z,power,radius){
  const light=new T.PointLight(0xffad58,power,radius)
  light.name=name
  light.position.set(x,y,z)
  scene.add(light)
 }
 if(orchardShop){
  for(const x of [-179,-119])bounce('Greenware glass',x,30,-98,480,46)
 }
 forms.pane=new T.BoxGeometry()
 for(const [x,z] of [[145,-140],...farms.map(([u,v])=>[24*u,24*v])]){
  for(const side of [-1,1]){
   for(const dx of [-8,0,8]){
    prop('pane',x+side*28+dx,20,z+38,5,11,1,0xffb354)
   }
  }
 }
 // A narrow folded valance and posts give the stall front a real shadow edge.
 for(const x of [-94,92]){
  bounce('Fruit counter',x-17,27,-56,510,56)
  for(let j=-3;j<=3;j++){
   const color=j%2?0xc97146:0xffe4ae
   box(x+j*9,31,-56,9,6,2,color)
   prop('rock',x+j*9,28,-56,9,5,2,color)
  }
  for(const side of [-1,1]){
   box(x+side*28,0,-57,2,36,2,wood)
   box(x+side*28,24,-62,2,15,2,wood,0,side*.38)
  }
  for(let j=-4;j<=4;j++)box(x+j*6,1,-57,5.6,13,1,j%2?0x985937:0x88482a)
  for(const y of [2,13])box(x,y,-56,57,2,2,0xc49055)
 }
 // Use an independent sequence so detail changes cannot move original props.
 let seed=491
 const pick=()=>((seed=seed*16807%2147483647)/2147483647)
 for(const side of [-1,1]){
  for(const [start,z,length] of [[51,-68,2],[174,-61,5],[56,86,7]]){
   for(let i=0;i<length;i++){
    const x=side*(start+i*12)
    for(let layer=0;layer<2;layer++){
     box(x+layer*2,layer*5,z,11.8,5,9,layer?0x998568:0x756348,pick()*.1)
    }
    for(let k=0;k<12;k++){
     const u=x+pick()*13-6,v=z+pick()*10-5,h=10+pick()*9
     prop('foliage',u,h-6,v,7,7,6,k%2?0x77833a:0x476031,pick()*3)
     if(k%2)prop('rock',u,h,v,2.4,2.2,2.4,k%3?0xffedbe:0xf0a630)
    }
   }
  }
 }

}
if(village||id==='orchard')await plant(scene,'orchard-broadleaf',orchardTrees)
if(id==='pine')plantTrailFirs(scene,trailFirs)
const mosaic=document.createElement('canvas')
mosaic.width=mosaic.height=48
const leafInk=mosaic.getContext('2d')
leafInk.fillStyle='#ccc9ac'
leafInk.fillRect(0,0,48,48)
for(let i=0;i<360;i++){
 leafInk.fillStyle=['#b6b39a','#e8e1c5','#929280','#cfccbb'][i%4]
 leafInk.fillRect(random()*48,random()*48,2+random()*4,1+random()*3)
}
const foliageMap=new T.CanvasTexture(mosaic)
foliageMap.colorSpace=T.SRGBColorSpace
foliageMap.magFilter=T.NearestFilter
const patina=road.clone()
patina.needsUpdate=true
const leaves=under.clone()
leaves.repeat.set(1,1)
leaves.needsUpdate=true
const sight={center:{value:new T.Vector3()},radius:{value:0},trees:[],ray:new T.Raycaster(),last:new T.Vector3(Infinity,0,0)}
function revealKing(){
 if(id!=='king')return
 if(!player.visible||!player.userData.leading){sight.radius.value=0;sight.last.x=Infinity;return}
 const foot=player.userData.tile
 if(!foot)return
 const center=sight.center.value.set(foot[0]*24,14,foot[1]*24)
 if(center.equals(sight.last))return
 sight.last.copy(center)
 camera.updateMatrixWorld()
 const blocked=[[0,0],[-7,0],[7,0],[0,8],[0,-7]].some(([dx,dy])=>{
  const p=center.clone();p.x+=dx;p.y+=dy
  sight.ray.far=camera.position.distanceTo(p)-.2
  sight.ray.setFromCamera(p.project(camera),camera)
  return sight.ray.intersectObjects(sight.trees,false).some(hit=>hit.point.z>center.z&&hit.point.y>1)
 })
 sight.radius.value=blocked?35:0
 document.body.dataset.reveal=String(sight.radius.value)
}
for(const [kind,list] of Object.entries(groups)){
 if(hammerOnly&&kind==='lamp')continue
 const mesh=new T.InstancedMesh(forms[kind],new T.MeshStandardMaterial({flatShading:true,map:kind==='foliage'?foliageMap:kind==="pine"||kind==="box"||kind==="rock"?patina:null}),list.length)
 list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
 if(kind==='blossom'){
  mesh.material.emissive.setHex(0x91601c)
  mesh.material.emissiveIntensity=.28
 }else if(kind==='pane'){
  mesh.material.emissive.setHex(0xff9735)
  mesh.material.emissiveIntensity=scene.userData.daylight?3.5:2.45
 }else if(kind==='lamp'||kind==='crystal'){
  mesh.material.emissive.set(kind==='lamp'?0xffb43b:0x376887)
  mesh.material.emissiveIntensity=kind==='lamp'?(village?6.6:id==='mill'?5.8:id==='keep'?2.2:.62):.38
 }else if(kind!=='hoop')mesh.material.color.setRGB(...(village?[1.05,1.13,1.16]:(palace||id==='mill')?[1.07,1.04,1.05]:[2.35,2.55,2.55]))
 mesh.castShadow=mesh.receiveShadow=true
 if(id==='king'&&['pole','foliage','rock','box'].includes(kind)){
  installReveal(mesh.material,sight.center,sight.radius,true)
  mesh.material.customProgramCacheKey=()=> 'king-foreground'
  sight.trees.push(mesh)
 }
 scene.add(mesh)
}
walk.magFilter=walk.minFilter=T.NearestFilter
walk.repeat.set(.25,.125)
walk.offset.set(0,.625)
const player=new T.Mesh(new T.PlaneGeometry(69,82.8),new T.MeshBasicMaterial({map:walk,alphaTest:.4,fog:false}))
scene.add(player)
const roadHammer=hammerOnly?hammerRoad(scene,sun,fill,renderer,id):null
if(!village&&id!=='mill'){
 const profileId=id==='sluice'&&state==='flowing'?'running':id==='dig'&&state==='cleared'?'dug':id
 lightMap(scene,profileId,sun,fill,profile==='core')
 if(id==='orchard'){
  // Lower the warm key to cast canopy shadows across the junction, not straight
  // under the trees. Keep the south approach readable even without post effects.
  sun.position.set(-460,375,-274)
  sun.target.position.set(60,0,22)
  scene.add(sun.target)
  sun.shadow.bias=-.00015
  sun.shadow.normalBias=.34
  fill.groundColor.setHex(0x59694c)
  const pocket=new T.SpotLight(0xffdc9c,6100,205,.56,.87,2)
  pocket.name='Orchard canopy • southern opening'
  pocket.position.set(118,110,78)
  pocket.target.position.set(168,0,103)
  scene.add(pocket,pocket.target)
 }
 if(wet){
  water.color.setHex(({marsh:0x164942,willow:0x46354f,sluice:state==='flowing'?0x297080:0x203853,gate:0x17364a,pool:0x694529})[id])
  water.roughness=id==='pool'?.55:id==='marsh'?.29:.2
 }
 if(id==='gate')addOvercast(scene,water)
 if(id==='king'||id==='walls'){
  // Only the carried hammer and weak skylight illuminate these paths.
  for(const obj of scene.children)if(obj.isInstancedMesh&&obj.material.emissiveIntensity===2.45)obj.material.emissiveIntensity=0
 }
 if(['sluice','gate'].includes(id))for(const obj of scene.children){
  if(obj.isInstancedMesh&&obj.material.emissiveIntensity===.62)obj.material.emissiveIntensity=4.1
  if(obj.isPointLight&&obj.intensity===900){obj.intensity=3150;obj.distance=121}
 }
 if(id==='pine'||id==='hill')for(const obj of scene.children)if(obj.isInstancedMesh&&obj.material.emissiveIntensity===.38)obj.material.emissiveIntensity=id==='hill'?.79:.62
}
const hammer=roadHammer||hammerGlow(scene,id==='sluice'&&state==='flowing'?'running':id==='dig'&&state==='cleared'?'dug':id)
const treasure=dungeon?chestStage(scene):null
const sheetMeta={"Froslass": {"Walk": [32, 48, 28, 8], "Idle": [32, 48, 29, 14], "Attack": [72, 80, 43, 11]}, "Aegislash": {"Walk": [32, 56, 33, 8], "Idle": [32, 56, 33, 8], "Attack": [72, 96, 51, 14]}}
async function standee(name,x,z){
 let local
 if(!frames[name]&&!['Dhelmise','Swampert','Bisharp'].includes(name)){
  const {localSheet}=await import("./local-sheet.mjs")
  local=await localSheet(name,loader).catch(()=>null)
 }
 if(!local&&!frames[name]&&!["Dhelmise","Swampert","Bisharp"].includes(name)){
  // Temporary encounter marker when the supplied sheet is absent.
  const c=document.createElement('canvas');c.width=96;c.height=48
  const g=c.getContext('2d')
  g.fillStyle='#2a1426';g.fillRect(0,0,96,31)
  g.fillStyle='#ffdc92';g.font='bold 15px monospace';g.textAlign='center';g.fillText(name,48,21)
  g.fillStyle='#ff6639';g.beginPath();g.moveTo(39,33);g.lineTo(57,33);g.lineTo(48,46);g.fill()
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const marker=new T.Sprite(new T.SpriteMaterial({map,alphaTest:.35}))
  marker.center.set(.5,0);marker.scale.set(56,28,1);scene.add(marker);return marker
 }
 const isWillowBarboach=id==='mill'&&name==='Barboach'
 const [w,h,feet,scale]=isWillowBarboach?[32,32,20,1.55]:{Swampert:[32,64,37,2],Dhelmise:[48,96,47,1.55],Bisharp:[24,64,37,1.44]}[name] ?? local?.frame ?? frames[name]
 const tex=local?.texture??await loader.loadAsync('assets/'+name+'/sprite/Idle-Anim.png')
 tex.colorSpace=T.SRGBColorSpace
 tex.magFilter=tex.minFilter=T.NearestFilter
 tex.repeat.set(w/tex.image.width,h/tex.image.height)
 const row=isWillowBarboach?2:0
 tex.offset.set(0,1-(row+1)*tex.repeat.y)
 const actor=new T.Sprite(new T.SpriteMaterial({map:tex,alphaTest:.35}))
 const size={Froslass:1.34,Aegislash:1.18}[name]||scale
 actor.scale.set(w*size,h*size,1)
 if(sheetMeta[name]&&params.has("campaign")){
  const sheets={Idle:tex}
  await Promise.all(['Walk','Attack'].map(async action=>{
   const t=await loader.loadAsync('assets/'+name+'/sprite/'+action+'-Anim.png')
   t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.NearestFilter
   sheets[action]=t
  }))
  actor.userData.motion={dir:0}
  actor.pose=(action,dir,t,row=dir*2)=>{
   const [w,h,feet,count]=sheetMeta[name][action],map=sheets[action]
   const col=Math.floor(t/(action==='Attack'?95:145))%count
   map.repeat.set(1/count,1/8);map.offset.set(col/count,(7-row)/8)
   actor.material.map=map;actor.center.set(.5,1-feet/h);actor.scale.set(w*size,h*size,1)
  }
 }
 actor.position.set(x,2,z)
 actor.center.set(.5,1-feet/h)
 actor.renderOrder=10
 actor.userData.atlasRow=row
 actor.userData.authoredFeet=feet
 scene.add(actor)
 return actor
}
const bisharp=id==='court'?await standee('Bisharp',0,-72):null
const arena=id==='pool'||id==='gate'
const footprint=new T.Group()
scene.add(footprint)
const occupied=new Map()
if(bisharp)occupied.set('0,-3',bisharp)
const boss={name:id==='pool'?'Swampert':'Dhelmise',cells:[[0,-4],[1,-4],[0,-3],[1,-3]]}
const owner=(a,b)=>occupied.get(a+','+b)
function canStep(a,b){
 return path(a,b)&&!blocked.has(a+","+b)&&!owner(a,b)
}
function targets(cells){
 return new Set(cells.map(([a,b])=>owner(a,b)).filter(Boolean))
}
const previews=new T.Group()
scene.add(previews)
const report=document.createElement('div')
main.append(report)
report.id='feedback'
const guide=main.querySelector('#status')
const storyMode=window!==parent && params.has('campaign')
const restored=village&&storyMode&&params.get('irrigation')==='restored'
const gallery=id==='ruin'&&params.get('gallery')==='aegislash'&&!storyMode
const cast=Object.keys(maps[config.name] || {}).filter(name=>!(storyMode&&id==='keep')&&(id!=='ruin'||name==='Aegislash')&&!(id==='court'&&name==='Pawniard'))
const panel=main.querySelector('aside')
const picker=panel.querySelector('select')
const portrait=panel.querySelector('img')
const spots=[[-3,-1],[3,-1],[-5,1],[5,1],[-7,-1],[7,-1],[-9,1],[9,1]]
const actors=new Map()
const homeAnchors={Tsareena:[-12,-10], Lombre:[-17,4], Tropius:[19,2], Combee:[21,11], Appletun:[6,-2], Sewaddle:params.get('pouchMaker')==='by-tsareena'?[-11,-10]:[12,-10], Ludicolo:[-9,16], Cherubi:[-17,-17]}
let villageSettled=village&&(params.get('npc')==='settled'||(params.get('npc')!=='first'&&sessionStorage.getItem('review-market-encounter')==='complete'))
function townSpot(name,free=canStep){
 const [x,z]=homeAnchors[name]||[0,0]
 const options=[]
 for(let dv=-4;dv<=4;dv++)for(let dx=-4;dx<=4;dx++){
  const a=x+dx,b=z+dv
  if((a||b)&&canStep(a,b))options.push([a,b,Math.abs(dx)+Math.abs(dv)])
 }
 options.sort((a,b)=>a[2]-b[2])
 return options[0]?.slice(0,2)||spots.find(([a,b])=>free(a,b))||(free(0,-2)?[0,-2]:null)
}

function groundActor(name,actor,a,b){
 // Both the Willowbank boards and the orchard lanes have a y=0 walking surface.
 // Reserve the destination now. Only the visual transform moves along the deck.
 if(actor.userData.resident)actor.userData.resident.tile=[a,b]
 actor.position.set(a*24,2,b*24)
 occupied.set(a+','+b,actor)

}
for (const name of (gallery?[]:cast)) {
 picker.add(new Option(name,name))
 if (maps[config.name][name]==='boss') continue
 const [a,b]=id==='mill'&&willowStations[name]?willowStations[name].tile:id==='ruin'&&name==='Aegislash'?[-2,-2]:id==='court'&&name==='Pawniard'?[9,-4]:villageSettled?(townSpot(name)||[0,-2]):spots.find(([a,b])=>canStep(a,b))||[0,-2]
 const actor=await standee(name,a*24,b*24)
 if(village||id==='mill')await resident(actor,name,id,loader).catch(e=>console.warn('Static Idle',name,e))
 actors.set(name,actor)
 groundActor(name,actor,a,b)
}
if(storyMode&&village){
 irrigation=channel(floor,materials,restored)
 const stream=irrigation.current
 if(!restored){
  const diamond=new T.OctahedronGeometry(.62)
  const frost=new T.MeshBasicMaterial({color:new T.Color(1.6,2.1,2.6)})
  const flecks=new T.InstancedMesh(diamond,frost,64)
  for(let i=0;i<64;i++){
   const x=-638+(i*47%240),z=(i%2?1:-1)*(42+(i*61%109))
   flecks.setMatrixAt(i,new T.Matrix4().makeScale(.8,.56,.72).setPosition(x,.52,z))
  }
  scene.add(flecks)
 }
 if(restored){
  const pond=new T.Mesh(new T.CircleGeometry(1,26),stream)
  pond.rotation.x=-Math.PI/2
  pond.scale.set(42,19,1)
  pond.position.set(-528,.32,-45)
  scene.add(pond)
  const guest=await standee('Swampert',-528,-48)
  actors.set('Swampert',guest)
  groundActor('Swampert',guest,-22,-2)
 }
}
let bisharpParty=[]
let bisharpEngaged=false
let entryButton=null
if(bisharp){
 const formation=await (await fetch(asset('../palace/bisharp-formation.json'))).json()
 bisharpParty=await Promise.all(formation.guards.map(async guard=>{
  const [a,b]=guard.waiting
  const actor=await standee('Pawniard',a*24,b*24)
  actor.name=guard.id
  groundActor(guard.id,actor,a,b)
  return {...guard,actor,active:false}
 }))
 document.body.dataset.bisharpFormation='waiting'
}
function setBisharpEntry(value){
 if(!bisharp||bisharpEngaged===value)return
 bisharpEngaged=value
 for(const guard of bisharpParty){
  for(const [key,occupant] of occupied)if(occupant===guard.actor)occupied.delete(key)
 }
 for(const guard of bisharpParty){
  const options=value?[guard.entry,guard.waiting]:[guard.waiting,guard.entry]
  const cell=options.find(([a,b])=>(a!==x/24||b!==z/24)&&canStep(a,b))
  if(cell)groundActor(guard.id,guard.actor,...cell)
  else groundActor(guard.id,guard.actor,Math.round(guard.actor.position.x/24),Math.round(guard.actor.position.z/24))
  guard.active=value
  guard.actor.userData.combatState=value?'active':'waiting'
 }
 entryButton.textContent=value?'Reset entry':'Enter combat'
 document.body.dataset.bisharpFormation=value?'active':'waiting'
 combat(storyMode?false:value)
 render()
}
let markTownSettled=()=>{}
if(village){
 const encounter=document.createElement('button')
 encounter.textContent=villageSettled?'After encounter':'End first encounter'
 encounter.disabled=villageSettled
 swap.after(encounter)
 encounter.onclick=()=>{
  if(villageSettled)return
  for(const [cell,obj] of occupied)if([...actors.values()].includes(obj))occupied.delete(cell)
  for(const [name,actor] of actors){const [a,b]=townSpot(name)||[0,-2];groundActor(name,actor,a,b)}
  markTownSettled();render()
 }
 markTownSettled=()=>{
  villageSettled=true
  sessionStorage.setItem('review-market-encounter','complete')
  encounter.textContent='After encounter'
  encounter.disabled=true
  document.body.dataset.townPhase='settled'
 }
 document.body.dataset.townPhase=villageSettled?'settled':'first'
}
if(gallery){
 panel.hidden=true
 const compare=document.createElement('div')
 compare.className='aegislash-comparison'
 compare.setAttribute('aria-label','Aegislash SpriteCollab form comparison')
 for(const [i,look] of globalThis.AegislashLook.looks.entries()){
  const at=[[-6,0],[-2,0],[2,0],[6,0]][i]
  const actor=await standee(look.key,at[0]*24,at[1]*24)
  const scale=1.36,cel=parent.combatArt.sheet(look.key,'Idle')
  if(cel){
   actor.scale.set(cel.w*scale,cel.h*scale,1)
   actor.material.map.offset.y=1-actor.material.map.repeat.y
  }
  actor.name=look.label
  actors.set(look.key,actor)
  groundActor(look.key,actor,...at)
  const card=document.createElement('figure'),portrait=new Image(),text=document.createElement('figcaption')
  portrait.src=AegislashLook.portrait(look.key,look.blade?'Determined':'Normal')
  portrait.alt=look.label
  text.textContent=look.label
  card.append(portrait,text);compare.append(card)
 }
 main.append(compare)
 document.body.dataset.gallery='4'
}
if(cast.length&&!gallery){
 panel.hidden=false
 picker.onchange=()=>{picker.blur();
  portrait.src='assets/'+picker.value+'/portrait/Normal.png'
  portrait.alt=picker.value
  for(const [name,actor] of actors)actor.material.color.setScalar(name===picker.value?1.22:1)
  render()
 }
}
const reviewClock={}
let stage=0
function showPattern(){
 if(storyMode)return
 previews.clear()
 const kind=bisharp?'Bisharp':boss.name
 const body=bisharp?[[0,-3]]:boss.cells
 const target=stage?[Math.round(x/24),Math.round(z/24)]:[0,0]
 const pulse=bossTurns.waveWarning(reviewClock,stage)
 const planned=bossTurns.schedule(reviewClock,kind,stage,{body,target,
  guards:bisharpParty.map(g=>({key:g.id,post:g.entry})),
  floor:([u,v])=>path(u,v)&&!blocked.has(u+','+v)})
 const w=pulse||planned
 for(const [a,b] of w?.cells||[]){
  const m=new T.Mesh(plane,new T.MeshBasicMaterial({color:bossTurns.tint(w,stage),transparent:true,opacity:.78}))
  m.rotation.x=-Math.PI/2;m.scale.set(.92,.92,1);m.position.set(a*24,1,b*24)
  previews.add(m)
 }
 report.textContent=kind+' · '+(w?.name||'Wait')+(w?.name==='Rupture'?' '+w.pass+'/3':'')+' · '+stage+' · N advances warnings only (fixed actors)'
 if(bisharp)document.body.dataset.bisharpMove=w?.name||'Wait'
}
if(arena){
 for(const [a,b] of boss.cells){
  const outline=new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(23,23)),new T.LineBasicMaterial({color:0xffdd77,transparent:true,opacity:.84,depthTest:false}))
  outline.rotation.x=-Math.PI/2
  outline.position.set(a*24,1.5,b*24)
  outline.renderOrder=20
  footprint.add(outline)
  occupied.set(a+','+b,boss)
  footprint.add(floor(a*24,b*24,1.2,new T.MeshBasicMaterial({color:0xffdc6d}),23,23))
  footprint.add(floor(a*24,b*24,1.4,new T.MeshBasicMaterial({color:0x50364e}),20,20))
 }
 const proxy=await standee(boss.name,12,-84)
 showPattern()
 renderer.domElement.onclick=e=>{
  const r=renderer.domElement.getBoundingClientRect()
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
  const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1.2),new T.Vector3())
  const a=Math.round(hit.x/24),b=Math.round(hit.z/24)
  report.hidden=false
  report.textContent=a+', '+b+' · '+(targets([[a,b]]).size?boss.name+' hit':'Miss')
 }
 window.probe={blocked,footprint,previews,canStep,owner,targets,boss,proxy}
}

if(bisharp)showPattern()
const markers=[]
for(const [x,color] of arena||palace?[]:[[48,0xee1835],[72,0x1170ff]]){
 for(const [s,c] of [[23,0xffecd2],[21,color]])markers.push(floor(x,0,s===23?.7:1,new T.MeshBasicMaterial({color:c,transparent:true,opacity:.86}),s,s))
}
let fighting=false
const fight=document.querySelector('#fight')
fight.hidden=profile==='town'||id==='walls'
if(willowbank){
 const link=document.createElement('a');link.href='?review=act1&map=marsh';link.textContent='Floodplain Marsh';document.querySelector('.reviewBar').append(link)
 const text=state==='flowing'?'River restored · Wheel turning · Review state':'River stopped · Wheel stationary · Before Ancient Sluice'
 guide.textContent=text;swap.textContent=state==='still'?'Show restored flow':'Show stopped river'
}
function combat(value){
 footprint.visible=value
 previews.visible=value
 report.hidden=!value || !(arena||bisharp)
 guide.hidden=value && (arena||bisharp)
 fighting=value
 markers.forEach(m=>m.visible=value)
 fight.textContent=value?'Hide warnings':'Show warnings'
}
combat(false)
fight.onclick=()=>{fight.blur();combat(!fighting);render()}
if(bisharp){
 entryButton=document.createElement('button')
 entryButton.textContent='Enter combat'
 entryButton.title='Preview entry formation: two Pawniards on each side'
 entryButton.onclick=()=>{entryButton.blur();setBisharpEntry(!bisharpEngaged)}
 fight.before(entryButton)
 guide.textContent='Two Pawniards on each side · E enters combat · Space warnings'
}
if(palace){
 const areas=[['walls','Outskirts'],['ruin','Aegislash'],['court','Bisharp']]
 for(const [key,label] of areas.filter(([k])=>k!==id)){
  const link=document.createElement('a')
  link.href='?review=act1&map='+key;link.textContent=label
  document.querySelector('.reviewBar').append(link)
 }
 if(id==='ruin'){
  guide.textContent='The Last Watch · Safe courtyard · North through the gate to Inner Keep'
 }else if(id==='walls'){
  guide.textContent='Palace approach · Hammer light · North to Aegislash’s west gate'
 }
}
const links={
 orchard:{west:'market'},market:{east:'orchard',west:'pine'},pine:{east:'market'},
 willow:{west:'dig',east:'mill'},mill:{west:'willow'},marsh:{west:'mill',east:'sluice'}
}
const exits=links[id]||{}
const from=params.get('from')
let x=24*(from && from===exits.east?extent-1:from && from===exits.west?1-extent:0),z=0,frame=0
if(id==='mill'&&from==='willow'){x=(WILLOW_WEST_EXIT+2)*24;z=24}
if(id==='mill'&&from==='marsh'){x=0;z=(WILLOW_NORTH_EXIT+2)*24}
if(id==='marsh'&&from==='mill')x=(2-extent)*24
if(id==='willow'&&from==='mill')x=(extent-2)*24
if(id==='ruin'&&from==='walls')z=11*24
if(id==='walls'&&from==='ruin')z=-12*24
if(gallery){x=0;z=4*24}
if(village){
 sun.position.set(-663,775,-395)
 Object.assign(sun.shadow.camera,{left:-950,right:950,top:920,bottom:-920,far:2600})
 sun.shadow.camera.updateProjectionMatrix()
}
if(id==='king')guide.textContent='Old King’s Road · Hammer light · WASD / arrows · V layout'
if(Object.keys(exits).length){
 guide.textContent=[exits.west && '← '+manifest.find(m=>m.id===exits.west).name,'WASD · arrows',exits.east && manifest.find(m=>m.id===exits.east).name+' →'].filter(Boolean).join('   /   ')
}
// Keep a stable light count as the player crosses the village.
// Separate static instances into local batches so Three can cull them in both
// shadow and camera passes. Dynamic fine sprays keep their own distance sampler.
if(village||dungeon)for(const mesh of [...scene.children]){
 if(!mesh.isInstancedMesh||mesh.count<24||mesh.name.endsWith('fine sprays')||id==='king'&&sight.trees.includes(mesh))continue
 const bins=new Map(),m=new T.Matrix4(),color=new T.Color()
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  const key=[12,14].map(j=>Math.floor(m.elements[j]/180)).join()
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(i)
 }
 if(bins.size<2)continue
 for(const ids of bins.values()){
  const part=new T.InstancedMesh(mesh.geometry,mesh.material,ids.length)
  part.name=mesh.name;part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
  part.renderOrder=mesh.renderOrder;part.applyMatrix4(mesh.matrix)
  ids.forEach((i,j)=>{
   mesh.getMatrixAt(i,m);part.setMatrixAt(j,m)
   if(mesh.instanceColor){mesh.getColorAt(i,color);part.setColorAt(j,color)}
  })
  scene.add(part)
 }
 scene.remove(mesh)
}
const drizzle=id==='gate'?addDrizzle(scene):null
const spriteShadows=environmentSpriteShadows(scene,renderer,sun,path,{authoredSpots:palace,surface:dungeon?id+' dungeon floor':id==='mill'?'Willowbank boards':id+' ground',
  bounds:dungeon?[dungeon.w,dungeon.d]:village?[27,27]:palace?[24,16]:[id==='mill'?WILLOW_HALF_WIDTH:24,id==='mill'?WILLOW_HALF_DEPTH:14]})
scene.userData.castSpriteFrame=(view,extra=[])=>{
 const foes=scene.children.filter(o=>o.userData.fieldEnemy)
 const party=window.field?.motion?.companions||[]
 const focus=extra[0]||window.field?.leader||player
 spriteShadows.step(view,focus,[player,...actors.values(),...foes,bisharp,window.probe?.proxy,...bisharpParty.map(x=>x.actor),...extra],party,qualityLevel(),performance.now())
}
// Only genuinely dark procedural maps get an exploration visibility mask.
// Other areas keep their authored lighting and silhouettes without fog-of-war.
const dungeonDark=!!(storyMode&&dungeon&&sun.intensity<.30&&fill.intensity<.31)
const fog=dungeonDark?{w:dungeon.w,d:dungeon.d}:null
const crossingLights=storyMode&&!village?crossingLightStage(scene,id):null
let viewTile=[0,0],hammerTile=[0,0],viewKey='',seen=new Set()
const castTile=light=>[Math.round(light.position.x/24),Math.round(light.position.z/24)]
const mapTorches=scene.children.filter(o=>o.isPointLight&&!o.userData.hammerGlow&&o.intensity>0)
if(fog){
 fog.cells=new Uint8Array((2*fog.w+1)*(2*fog.d+1))
 fog.texture=new T.DataTexture(fog.cells,2*fog.w+1,2*fog.d+1,T.RedFormat)
 fog.texture.minFilter=fog.texture.magFilter=T.LinearFilter
 scene.userData.dungeonVisibility=fog
}
const walkFloor=(a,b)=>path(a,b)&&!blocked.has(a+','+b)
const visibleTile=(a,b)=>!fog||seen.has(a+','+b)
function updateSight(origin,lanternAt){
 if(!fog)return
 viewTile=origin;hammerTile=lanternAt
 const key=[...origin,...lanternAt].join()
 if(key===viewKey)return
 viewKey=key
 const lights=[{at:hammerTile,range:5.05},...mapTorches.map(l=>({at:castTile(l),range:2.8})),...(crossingLights?.tiles()||[])]
 const {w,d,cells}=fog
 cells.fill(0);seen=new Set()
 for(let z=Math.max(-d,origin[1]-12);z<=Math.min(d,origin[1]+12);z++)for(let x=Math.max(-w,origin[0]-12);x<=Math.min(w,origin[0]+12);x++){
  if(!darkVisible([x,z],viewTile,lights,walkFloor))continue
  seen.add(x+','+z)
  cells[(z+d)*(w*2+1)+x+w]=255
 }
 fog.texture.needsUpdate=true
}
function updateEnemySight(){
 for(const actor of scene.children){
  if(!actor.userData.fieldEnemy)continue
  const at=actor.userData.goal||[Math.round(actor.position.x/24),Math.round(actor.position.z/24)]
  const hide=actor.userData.ambushHidden&&!lineOfSight([x/24,z/24].map(Math.round),at,walkFloor)
  actor.material.visible=!hide&&visibleTile(...at)
 }
}

const practicals=village?scene.children.filter(o=>o.isPointLight&&!o.userData.hammerGlow):[]
const keepTorches=id==='keep'?scene.children.filter(o=>o.name.startsWith('Inner Keep wall torch ')):[]
function dimKeepActors(){
 if(id!=='keep')return
 const circle=(p,l,r)=>Math.exp(-(((l.x-p.x)**2+(l.z-p.z)**2)/(r*r)))
 for(const actor of scene.children){
  if(!actor.isSprite||actor.userData.hammerGlow||!actor.visible||!actor.material?.color||!actor.material.visible)continue
  const color=actor.material.color
  const base=actor.userData.keepUntinted??=color.clone()
  // Mesh lighting cannot shade a SpriteMaterial. Keep unlit creatures readable
  // as silhouettes, not neon markers outside the hammer and torch pools.
  const hammerShare=hammer.light.visible?circle(actor.position,hammer.light.position,88):0
  const torchShare=Math.max(0,...keepTorches.map(l=>.8*circle(actor.position,l.position,66)))
  color.copy(base).multiplyScalar(.13+.87*Math.max(hammerShare,torchShare))
 }
}

// Ordinary campaign trails render once, at the end of the parent's frame.
const ownedTrail=storyMode&&['market','king','orchard','pine','bramble','keep','walls','dig','marsh','willow','sluice','gate'].includes(id)
let needsFrame=true,lastAmbient=0,lastFlush=-Infinity,conversationOpen=false
function render(){
 if(/^(lastWatch-|dhelmise-|ferry-)/.test(document.body.dataset.cut||''))return
 if(ownedTrail&&window.field?.motion&&(!drizzle||performance.now()-lastFlush<150)){needsFrame=true;return}
 drawScene()
}
function drawScene(){
 if((village||id==='mill')&&!document.body.dataset.cut){
  const now=performance.now()
  for(const [name,obj] of actors)if(obj.advanceResident){
   obj.advanceResident(now)
  }
 }
 const follow=storyMode&&window.field?.leader?.userData.tile
 const [viewX,viewZ]=holdCameraAtCrossing(follow?follow[0]*24:x,follow?follow[1]*24:z,roadCameraEnds??crossingLights?.tiles(),24,!!roadCameraEnds)
 focus.set(viewX,0,viewZ-(core?0:profile==='town'?60:32))
 scene.userData.treeFocus?.(focus)
 camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,0).add(focus)
 camera.lookAt(focus)
 if(storyMode&&window.field?.motion){
  const cameraDirection=camera.getWorldDirection(new T.Vector3())
  for(const a of window.field.motion.companions){
   const tile=a.userData.sneakTile||a.userData.tile
   if(!tile)continue
   a.position.set(tile[0]*24,0,tile[1]*24)
   // Only the party participates in this tie break. Depth testing stays on.
   a.position.addScaledVector(cameraDirection,a===window.field.leader?-.12:.12)
  }
 }
 player.quaternion.copy(camera.quaternion)
 player.position.set(x,0,z).add(new T.Vector3(0,6,0).applyQuaternion(camera.quaternion))
 if(storyMode&&player.userData.tile){
  const [a,b]=player.userData.tile
  player.position.x+=24*a-x
  player.position.z+=24*b-z
 }
 if(willowbank){const district=willowDistrict(x/24,z/24);guide.textContent=(district??'Willowbank')+' · '+(state==='flowing'?'River restored':'River stopped')+' · North bridge to Floodplain Marsh'}
 if(village){
  const range=light=>light.position.distanceToSquared(focus)
  practicals.sort((a,b)=>range(a)-range(b))
  practicals.forEach((light,i)=>light.visible=i<6)
 }
 revealKing()
 hammer.update(player)
 treasure?.align(camera,visibleTile)
 if(storyMode)updateEnemySight()
 if(fog)fog.subjects=[player,...window.field?.motion?.companions||[]].filter(a=>a.visible&&visibleTile(...(a.userData.goal||[Math.round(a.position.x/24),Math.round(a.position.z/24)])))
 if(scene.userData.daylight)scene.userData.daylight.subject=window.field?.leader||player
 dimKeepActors()
 reviewFrame(scene,camera,distance)
 document.body.dataset.pose=JSON.stringify([camera.rotation.x,...focus.toArray(),camera.position.distanceTo(focus),camera.fov,camera.zoom])
 document.body.dataset.ready=id
 document.body.dataset.warnings=String(fighting)
 document.querySelector('#info').textContent=' '+profile+' · '+(pitch*180/Math.PI).toFixed(2)+'° · '+distance
}
let movementFrame
onkeydown=e=>{
 if(e.target.matches('input,select,button'))return
 if(id==='pool'&&e.key==='b'){debugTiles.visible=!debugTiles.visible;render()}
 if(arena&&e.key==='t')report.hidden=false
 if(arena&&e.key==='t')report.textContent='Four cells · '+targets(boss.cells).size+' boss hit'
 if(bisharp&&e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat)setBisharpEntry(!bisharpEngaged);return}
 if(bisharp&&e.key.toLowerCase()==='n'){
  stage++
  showPattern();combat(true);render();return
 }
 if(arena&&e.key==='n'){
  stage++
  showPattern()
  combat(true)
  render()
 }
 if(e.key===' '){e.preventDefault();if(!e.repeat&&!fight.hidden)fight.click();return}
 if(e.key==='v'&&!swap.hidden)swap.click()
 if(['[',']'].includes(e.key))visit(manifest[(select.selectedIndex+(e.key==='['?-1:1)+manifest.length)%manifest.length].id)
 const dir=['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','s','d','w','a'].indexOf(e.key)%4
 if(dir<0)return
 e.preventDefault()
 const a=x+[0,24,0,-24][dir],b=z+[24,0,-24,0][dir]
 if(id==='mill'&&b<WILLOW_NORTH_EXIT*24&&Math.abs(a)<=24&&canStep(a/24,WILLOW_NORTH_EXIT)){
  location.search='?review=act1&map=marsh&from=mill'
  return
 }
 if(id==='mill'&&a<WILLOW_WEST_EXIT*24&&canStep(WILLOW_WEST_EXIT,b/24)){
  location.search='?review=act1&map=willow&from=mill'
  return
 }
 if((id==='walls'||id==='ruin')&&b<-14*24&&Math.abs(a)<=48&&canStep(a/24,-14)){
  location.search='?review=act1&map='+(id==='walls'?'ruin':'keep')+'&from='+id
  return
 }
 if(id==='ruin'&&b>14*24&&Math.abs(a)<=48&&canStep(a/24,14)){
  location.search='?review=act1&map=walls&from=ruin'
  return
 }
 const next=a<0?exits.west:exits.east
 if(id!=='mill'&&next&&Math.abs(a)>extent*24&&(id==='willow'||id==='marsh'?canStep(Math.sign(a)*extent,b/24):b===0)){
  location.search='?review=act1&map='+next+'&from='+id
  return
 }
 if(Math.abs(a)<=(id==='walls'||id==='ruin'?19:id==='mill'?WILLOW_HALF_WIDTH:extent)*24&&Math.abs(b)<=(id==='walls'||id==='ruin'?336:id==='mill'?WILLOW_HALF_DEPTH*24:village?648:arena?264:edgeZ*24)&&canStep(a/24,b/24)){x=a;z=b}
 walk.offset.set((++frame%4)/4,(7-dir*2)/8)
 if(village){
  cancelAnimationFrame(movementFrame)
  movementFrame=requestAnimationFrame(render)
 }else render()
}
function loop(){
 irrigation?.update(performance.now()*.001)
 if(willowbank){
  if(!reduced&&state==='flowing'){
   willowbank.water.material.uniforms.time.value=performance.now()*.001
   willowbank.wheel.rotation.z=performance.now()*.00036
  }
 }
 if(!reduced && state==='flowing')surfaceMap.offset.y+=.006
 if(!reduced && state==='flowing')for(const m of currents)m.position.z=(m.position.z+231)%460-230
 if(!conversationOpen)render()
 if(!ownedTrail&&!document.body.dataset.cut){
  if(drizzle&&!drizzle.reduced.matches)setTimeout(loop,document.hidden?700:48)
  else if(!reduced&&(state==="flowing"||restored))setTimeout(loop,145)
 }
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
if(!storyMode&&cast.length&&!gallery)picker.onchange()
if(storyMode){
 document.head.insertAdjacentHTML('beforeend','<style>main> :not(canvas){display:none!important}</style>')
 onkeydown=null
 renderer.domElement.onclick=null
 const squares=new T.Group()
 const bossRings=[]
 const border=new T.Shape().moveTo(-11.6,-11.6).lineTo(11.6,-11.6).lineTo(11.6,11.6).lineTo(-11.6,11.6).closePath()
 const hole=new T.Path().moveTo(-10.95,-10.95).lineTo(-10.95,10.95).lineTo(10.95,10.95).lineTo(10.95,-10.95).closePath()
 border.holes.push(hole)
 const bossRingGeo=new T.ShapeGeometry(border).rotateX(-Math.PI/2)
 const bossRingMat=new T.MeshBasicMaterial({color:0xffd66c,transparent:true,opacity:.98,depthWrite:false})
 function drawBossFootprint(cells=[]){
  let i=0
  for(const [a,b] of cells){
   if(!visibleTile(a,b))continue
   let ring=bossRings[i++]
   if(!ring){
    ring=new T.Mesh(bossRingGeo,bossRingMat)
    ring.name='Large boss occupied tile'
    ring.renderOrder=11
    scene.add(ring);bossRings.push(ring)
   }
   ring.position.set(a*24,1.58,b*24);ring.visible=true
  }
  for(;i<bossRings.length;i++)bossRings[i].visible=false
 }
 scene.add(squares)
 const paints=new Map()
 const itemProps=new T.Group()
 scene.add(itemProps)
 const rockShape=new T.DodecahedronGeometry(10,0),headShape=new T.BoxGeometry(12,10,11),bodyShape=new T.BoxGeometry(10,10,8)
 const rockMaterial=new T.MeshStandardMaterial({color:0x706679,roughness:.9})
 const strawMaterial=new T.MeshStandardMaterial({color:0xbd8d50,roughness:.82})
 const propPool=[]
 function drawItemProps(props){
  let i=0
  for(const {at,kind} of props||[]){
   if(!visibleTile(...at))continue
   if(!propPool[i]){
    const node=new T.Group(),stone=new T.Mesh(rockShape,rockMaterial),body=new T.Mesh(bodyShape,strawMaterial),head=new T.Mesh(headShape,strawMaterial)
    stone.position.y=8;stone.scale.set(1.07,.94,1.0);body.position.y=5;head.position.y=14
    node.add(stone,body,head);for(const m of node.children)m.castShadow=m.receiveShadow=true
    propPool.push(node);itemProps.add(node)
   }
   const node=propPool[i++]
   node.position.set(at[0]*24,0,at[1]*24);node.visible=true
   node.children[0].visible=kind==='wall';node.children[1].visible=node.children[2].visible=kind==='decoy'
  }
  for(;i<propPool.length;i++)propPool[i].visible=false
  const signature=props?.map(p=>[p.kind,...p.at].join()).join(';')||''
  if(itemProps.userData.signature!==signature){itemProps.userData.signature=signature;renderer.shadowMap.needsUpdate=true}
 }
 function drawState(state){
  x=state.x*24
  z=state.z*24
  updateSight([state.x,state.z],player.userData.goal||[state.x,state.z])
  drawItemProps(state.props)
  drawBossFootprint(state.bossFootprint)
  if(window.field?.motion)window.field.motion.sync(state.dir)
  else walk.offset.set(state.step%4/4,(7-state.dir*2)/8)
  squares.clear()
  for(const [a,b,color] of state.tiles){
   if(!visibleTile(a,b))continue
   if(!paints.has(color))paints.set(color,new T.MeshBasicMaterial({color,transparent:true,opacity:.66,depthWrite:false}))
   const square=new T.Mesh(plane,paints.get(color))
   square.rotation.x=-Math.PI/2
   square.position.set(a*24,1.3,b*24)
   square.scale.setScalar(.91)
   squares.add(square)
  }
  render()
 }
 const finale=makeFinale({scene,camera,player,walk,water,boss:window.probe?.proxy,actors,render,squares,distance,motion:()=>window.field?.motion})
 let quality=qualityLevel()
 const daylight=scene.userData.daylight
 if(daylight){
  const mode=matchMedia('(prefers-reduced-motion: reduce)')
  const update=()=>{
   daylight.quality=quality
   daylight.seconds=mode.matches?0:performance.now()*.001
   document.body.dataset.lighting=['Base','Soft','Full'][quality]
  }
  update()
  const key=e=>{
   if(document.body.dataset.cut||e.key!=='F8'||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
   e.preventDefault()
   quality=qualityLevel(true);update();render()
  }
  parent.addEventListener('keyup',key,true)
  window.addEventListener('pagehide',()=>parent.removeEventListener('keyup',key,true))
  const refresh=()=>{
   if(!document.hidden&&!mode.matches&&!document.body.dataset.cut){
    update()
    if(!conversationOpen&&state!=='flowing'&&!restored&&(!daylight.id||daylight.quality&&daylight.shade))render()
   }
   setTimeout(refresh,180)
  }
  if(!ownedTrail)setTimeout(refresh,200)
 }
 function flush(t,conversation=false){
  if(document.hidden||/^(dhelmise-|ferry-)/.test(document.body.dataset.cut||'')||(!ownedTrail&&!conversation))return
  lastFlush=performance.now()
  const ambient=(conversation&&t-lastAmbient>=95)||(drizzle&&!drizzle.reduced.matches?t-lastAmbient>=45:!reduced&&(village||quality&&daylight?.shade)&&t-lastAmbient>=180)
  if(!needsFrame&&!ambient)return
  if(daylight)daylight.seconds=reduced?0:t*.001
  if(village&&!reduced)irrigation?.update(t*.001)
  needsFrame=false;lastAmbient=t;drawScene()
 }
 const {perform,crosscut,travel}=(await import('./crosscut.mjs')).combatStage(drawScene)
 for(const {actor} of bisharpParty){
  actor.userData.facePost=at=>{
   const im=actor.material.map
   im.offset.y=1-((at[0]<0?2:6)+1)*im.repeat.y
  }
 }
 const mapWidth=id==='mill'?WILLOW_HALF_WIDTH:palace?19:extent
 const mapDepth=village?27:id==='mill'?WILLOW_HALF_DEPTH:palace?14:arena?11:edgeZ
 let orchardStage
 function playOrchardStage(kind,party,done,foot){
  if(!village)return null
  orchardStage?.cancel()
  const v=new T.Vector3()
  const stage=orchardWalk({foot,kind,actors,occupied,party,walkable:walkFloor,townSpot,settle:markTownSettled,
   camera:([x,z])=>{
    v.set(x*24,27,z*24).project(camera)
    return Math.abs(v.x)>1.17||Math.abs(v.y)>1.24
   },
   draw:cut=>{
    if(cut)document.body.dataset.cut=cut
    else{delete document.body.dataset.cut;orchardStage=null}
    drawScene()
   },done})
  orchardStage=stage
  return stage
 }
 // The same residents walk out of their usual stations, then take their exact
 // routes home. The dialogue runs between the two halves of the scene.
 let willowVisits=[]
 function playWillowVisit(back,party,done,foot){
  if(id!=='mill')return null
  orchardStage?.cancel()
  const names=['Drednaw','Floatzel'],key=at=>at.join(','),lead=party[0]||[0,1]
  const face=(from,to)=>(Math.round(Math.atan2(to[0]-from[0],to[1]-from[1])*4/Math.PI)+8)%8
  if(!back){
   const taken=new Set(party.map(key))
   for(const [tile,actor] of occupied)if(!names.some(n=>actors.get(n)===actor))taken.add(tile)
   const open=(a,b)=>walkFloor(a,b)&&!taken.has(a+','+b)
   willowVisits=[]
   for(const name of names){
    const actor=actors.get(name),m=actor?.userData.resident
    if(!m)continue
    const home=[...m.tile],options=[]
    for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++)if(open(lead[0]+x,lead[1]+z))options.push([lead[0]+x,lead[1]+z])
    const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])
    options.sort((a,b)=>dist(a,lead)-dist(b,lead)||(dist(a,home)-dist(b,home)))
    let route
    for(const to of options){route=orchardPath(home,to,open);if(route.length)break}
    if(!route?.length)continue
    taken.add(key(route.at(-1)));willowVisits.push({actor,m,home,homeDir:m.dir,route})
   }
  }
  const routes=willowVisits.map((visit,i)=>({...visit,path:back?[...visit.route].reverse():visit.route,delay:i*250}))
  const step=135
  const duration=Math.max(0,...routes.map(v=>v.delay+step*(v.path.length-1)))
  let start,raf,stopped=false,lastFoot=-1
  function commit(notify){
   if(stopped)return
   stopped=true;cancelAnimationFrame(raf)
   for(const {actor} of routes)for(const [at,obj] of occupied)if(obj===actor)occupied.delete(at)
   for(const {actor,m,path,homeDir} of routes){
    const tile=path.at(-1),now=performance.now()
    Object.assign(m,{tile:[...tile],dir:back?homeDir:face(tile,lead),talk:null,walk:-Infinity})
    delete m.pausedAt
    actor.position.set(tile[0]*24,2,tile[1]*24);actor.advanceResident?.(now)
    occupied.set(key(tile),actor)
   }
   if(back)willowVisits=[]
   orchardStage=null;delete document.body.dataset.cut;drawScene()
   if(notify)done()
  }
  function tick(now){
   start??=now
   if(now-start>=duration+180)return commit(true)
   document.body.dataset.cut=back?'willow-return':'willow-approach'
   for(const {actor,m,path,delay} of routes){
    const {from,to,progress,walking,row}=orchardWalkPose(path,now-start-delay,step)
    if(walking&&Math.floor((now-start)/(step*2))!==lastFoot){
     lastFoot=Math.floor((now-start)/(step*2));foot?.()
    }
    delete m.pausedAt
    Object.assign(m,{tile:walking?to:from,dir:walking?row:face(from,lead),walk:walking?now-progress*480:-Infinity,
     dx:to[0]-from[0],dz:to[1]-from[1],talk:null})
    actor.advanceResident?.(now)
   }
   drawScene();raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
  return orchardStage={skip:()=>commit(true),cancel:()=>commit(false)}
 }
 window.addEventListener('pagehide',()=>orchardStage?.cancel())
 window.field={mine,dungeon,dungeonDark,crossingAnchors:id==='mill'?{west:[WILLOW_WEST_EXIT,1],north:[0,WILLOW_NORTH_EXIT]}:null,setCrossingLights(routes){if(crossingLights?.update(routes)){viewKey='';updateSight(viewTile,hammerTile);render()}},mapBounds:[-mapWidth,-mapDepth,mapWidth,mapDepth],visibleTile,canSeeThrough:(from,to)=>lineOfSight(from,to,walkFloor),isAmbush:(at,post)=>isAmbush(at,post,walkFloor),makeCache:treasure?.chest,bossTurns,perform,crosscut,travel,flush,setConversation(open){conversationOpen=open;needsFrame=true},async prepareMotion(foes,core){const {roadMotion}=await import("./road-motion.mjs");this.motion=await roadMotion(loader,player,foes,render,core,walk)},id,finale,drawState,groundActor,standee,occupied,blocked,config,player,
  bossActor:arena?window.probe.proxy:bisharp,setBisharpEntry,playOrchardStage,playWillowVisit,stopOrchardStage:()=>orchardStage?.cancel(),encounter:()=>[...main.querySelectorAll('button')].find(b=>b.textContent==='End first encounter')?.click(),
  crossingCells:(at,index,radius)=>crossingCells(at,index,(a,b)=>Math.abs(a)<=mapWidth&&Math.abs(b)<=mapDepth&&walkFloor(a,b),radius),
  floor:(a,b)=>Math.abs(a)<=mapWidth&&Math.abs(b)<=mapDepth&&walkFloor(a,b)}
}
if(palaceAssets?.flicker?.length&&!reduced){
 let timer=0
 const play=()=>{
  if(timer||document.hidden)return
  timer=setInterval(()=>{
   updatePracticalFlicker(palaceAssets.flicker,performance.now())
   if(!conversationOpen)render()
  },125)
 }
 function stop(){clearInterval(timer);timer=0}
 play()
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else play()})
 window.addEventListener('pagehide',stop)
 window.addEventListener('pageshow',play)
}
window.review={path,canStep,cast,actors,spriteShadows,markers,previews,camera,shop:orchardShop,palaceAssets,bisharp,bisharpParty,roadHammer,hammer,willowbank,willowStations:id==='mill'?willowStations:null,localLightNames:()=>scene.children.filter(o=>o.isPointLight||o.isSpotLight).map(o=>o.name),position:()=>[x/24,z/24]}
loop()
