import * as T from './three.module.min.js'

// Intensity / reach / small sprite aura. Values are authored so a daytime
// view never goes completely unlit and a dark room never overexposes the floor.
const presets={
 0:[2600,130,.27],1:[1920,116,.21],2:[475,72,.076],3:[380,62,.07],4:[3220,140,.32],
 clinic:[760,77,.11],inn:[1190,92,.16],
 orchard:[480,74,.08],market:[385,65,.07],pine:[1290,100,.17],hill:[800,85,.12],
 dig:[1160,90,.15],dug:[840,88,.13],pool:[1190,96,.16],
 king:[3400,130,.34],bramble:[1250,97,.16],walls:[3400,130,.34],
 ruin:[2450,115,.27],keep:[4900,154,.50],court:[2870,126,.32],
 willow:[590,77,.09],mill:[470,70,.08],marsh:[1090,91,.16],
 sluice:[1890,105,.23],running:[940,85,.14],gate:[2230,112,.25],ferry:[825,83,.12]
}
const pixels=new WeakMap()
function celCenter(map){
 const im=map?.image
 if(!im?.width||!im.height)return [.33,.30]
 let sheet=pixels.get(im)
 if(!sheet){
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0)
  let data
  try{data=g.getImageData(0,0,c.width,c.height).data}catch{return [.33,.30]}
  sheet={data,cels:new Map()};pixels.set(im,sheet)
 }
 const w=Math.round(im.width*map.repeat.x),h=Math.round(im.height*map.repeat.y)
 const x=Math.round(im.width*map.offset.x),y=Math.round(im.height*(1-map.offset.y-map.repeat.y))
 const key=[x,y,w,h].join()
 if(sheet.cels.has(key))return sheet.cels.get(key)
 let sx=0,sy=0,sum=0
 for(let b=0;b<h;b++)for(let a=0;a<w;a++){
  const k=4*((b+y)*im.width+a+x),r=sheet.data[k],g=sheet.data[k+1],blue=sheet.data[k+2]
  // Mask the hammer's cool purples, excluding Tinkaton's pink/white body.
  if(sheet.data[k+3]<170||blue<69||blue<r*1.13||blue<g*1.21||g>147||r<32)continue
  const weight=.23+Math.max(0,(blue-r)/68)
  sx+=(a+.5)*weight;sy+=(b+.5)*weight;sum+=weight
 }
 const uv=sum>2?[sx/(sum*w),sy/(sum*h)]:[.33,.30]
 sheet.cels.set(key,uv)
 return uv
}
let auraTexture
function getAura(){
 if(auraTexture)return auraTexture
 const c=document.createElement('canvas');c.width=c.height=48
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(24,24,0,24,24,24)
 g.addColorStop(0,'rgba(240,202,255,1)')
 g.addColorStop(.24,'rgba(222,161,255,.57)')
 g.addColorStop(.60,'rgba(174,103,240,.18)')
 g.addColorStop(1,'rgba(150,93,219,0)')
 ctx.fillStyle=g;ctx.fillRect(0,0,48,48)
 auraTexture=new T.CanvasTexture(c);auraTexture.colorSpace=T.SRGBColorSpace
 return auraTexture
}
export function hammerGlow(world,id,existing=null){
 if(world.userData.hammerGlow)return world.userData.hammerGlow
 const [power,range,opacity]=presets[id]||[680,78,.1]
 const light=existing||new T.PointLight()
 light.name='Tinkaton hammer light';light.userData.hammerGlow=true
 light.color.setHex(id==='keep'?0xe3c1ff:0xe8c4ff)
 light.intensity=power;light.distance=range;light.decay=id==='king'||id==='walls'?1.78:2
 light.castShadow=false
 if(!light.parent)world.add(light)
 const aura=new T.Sprite(new T.SpriteMaterial({map:getAura(),transparent:true,opacity,depthWrite:false,
  blending:T.AdditiveBlending,toneMapped:false,fog:true}))
 aura.name='Tinkaton hammer aura';aura.userData.hammerGlow=true
 aura.scale.set(31+opacity*17,31+opacity*17,1);aura.renderOrder=12
 world.add(aura)
 const point=new T.Vector3(),o=new T.Vector3(),q=new T.Quaternion()
 const api={light,aura,wielder:null,update(actor,groundY=0){
  api.wielder=actor
  light.visible=aura.visible=Boolean(actor?.visible)
  if(!light.visible)return
  const [u,v]=celCenter(actor.material?.map)
  const width=(actor.geometry?.parameters?.width||1)*actor.scale.x,height=(actor.geometry?.parameters?.height||1)*actor.scale.y
  actor.getWorldPosition(point);actor.getWorldQuaternion(q)
  point.add(o.set((u-.5)*width,(.5-v)*height,2.1).applyQuaternion(q))
  aura.position.copy(point)
  light.position.set(point.x,Math.max(groundY+17,Math.min(groundY+47,point.y+15)),point.z+2)
 }}
 world.userData.hammerGlow=api
 return api
}
