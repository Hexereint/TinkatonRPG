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
// UV centroids from the authored hammer masks, independent of metal color.
const registration={"Idle":[[0.4088,0.2357],[0.3224,0.3431],[0.2209,0.4154],[0.2095,0.4154],[0.2209,0.4154],[0.2095,0.4154],[0.2209,0.4154],[0.2095,0.4154],[0.2209,0.4154],[0.3224,0.3431],[0.3119,0.2725],[0.3116,0.3909],[0.3816,0.4464],[0.3703,0.4569],[0.3816,0.4464],[0.3703,0.4569],[0.3816,0.4464],[0.3703,0.4569],[0.3816,0.4464],[0.3116,0.3909],[0.3025,0.2861],[0.4003,0.4201],[0.4722,0.4648],[0.4722,0.4544],[0.4722,0.4648],[0.4722,0.4544],[0.4722,0.4648],[0.4722,0.4544],[0.4722,0.4648],[0.4003,0.4201],[0.3483,0.3159],[0.514,0.4514],[0.5961,0.4762],[0.5847,0.4657],[0.5961,0.4762],[0.5847,0.4657],[0.5961,0.4762],[0.5847,0.4657],[0.5961,0.4762],[0.514,0.4514],[0.6276,0.3368],[0.724,0.3504],[0.7184,0.4194],[0.7298,0.4194],[0.7184,0.4194],[0.7298,0.4194],[0.7184,0.4194],[0.7298,0.4194],[0.7184,0.4194],[0.724,0.3504],[0.7242,0.2878],[0.6333,0.2839],[0.5542,0.3686],[0.5656,0.3582],[0.5542,0.3686],[0.5656,0.3582],[0.5542,0.3686],[0.5656,0.3582],[0.5542,0.3686],[0.6333,0.2839],[0.6907,0.2629],[0.4581,0.2473],[0.4175,0.3821],[0.4175,0.3716],[0.4175,0.3821],[0.4175,0.3716],[0.4175,0.3821],[0.4175,0.3716],[0.4175,0.3821],[0.4581,0.2473],[0.6092,0.2325],[0.3268,0.3074],[0.2137,0.3837],[0.225,0.3941],[0.2137,0.3837],[0.225,0.3941],[0.2137,0.3837],[0.225,0.3941],[0.2137,0.3837],[0.3268,0.3074]],"Walk":[[0.3996,0.2357],[0.399,0.2455],[0.3996,0.2357],[0.3998,0.2468],[0.2931,0.2725],[0.2931,0.2829],[0.2931,0.2725],[0.2925,0.2824],[0.2827,0.2861],[0.2826,0.2965],[0.2827,0.2861],[0.2824,0.2961],[0.3331,0.3159],[0.333,0.3262],[0.3331,0.3159],[0.3324,0.3255],[0.6403,0.3368],[0.6403,0.3472],[0.6403,0.3368],[0.6403,0.3472],[0.7467,0.2878],[0.7467,0.2982],[0.7467,0.2878],[0.7467,0.2982],[0.7098,0.2629],[0.7101,0.2728],[0.7098,0.2629],[0.7097,0.2733],[0.6201,0.2325],[0.6204,0.2418],[0.6201,0.2325],[0.6205,0.2424]],"Attack":[[0.4475,0.2264],[0.4498,0.262],[0.4498,0.262],[0.4475,0.2443],[0.4997,0.4528],[0.5029,0.5983],[0.4946,0.5983],[0.5029,0.5983],[0.4946,0.5983],[0.5029,0.5983],[0.4997,0.5064],[0.4475,0.28],[0.5019,0.2195],[0.3211,0.314],[0.3211,0.314],[0.5186,0.2374],[0.6858,0.4194],[0.7616,0.712],[0.7533,0.7209],[0.7616,0.712],[0.7533,0.7209],[0.7616,0.712],[0.7275,0.473],[0.5436,0.2731],[0.5695,0.2444],[0.3009,0.3875],[0.3009,0.3875],[0.5862,0.2444],[0.7663,0.3762],[0.8036,0.4446],[0.8036,0.4357],[0.8036,0.4446],[0.8036,0.4357],[0.8036,0.4446],[0.783,0.3762],[0.6029,0.2444],[0.582,0.2336],[0.3881,0.4509],[0.3881,0.4509],[0.5987,0.2157],[0.7407,0.2758],[0.7335,0.2785],[0.7252,0.2696],[0.7335,0.2785],[0.7252,0.2696],[0.7335,0.2785],[0.7657,0.2401],[0.632,0.1711],[0.5686,0.2379],[0.545,0.4601],[0.545,0.4601],[0.5686,0.22],[0.5294,0.2527],[0.5054,0.2876],[0.497,0.2876],[0.5054,0.2876],[0.497,0.2876],[0.5054,0.2876],[0.5294,0.1991],[0.5686,0.1843],[0.5007,0.2163],[0.6993,0.4464],[0.6993,0.4464],[0.484,0.1984],[0.3438,0.2556],[0.2844,0.2715],[0.2927,0.2626],[0.2844,0.2715],[0.2927,0.2626],[0.2844,0.2715],[0.3188,0.2198],[0.4507,0.1538],[0.434,0.2139],[0.7012,0.353],[0.7012,0.353],[0.4173,0.2139],[0.2243,0.3442],[0.1805,0.4406],[0.1805,0.4316],[0.1805,0.4406],[0.1805,0.4316],[0.1805,0.4406],[0.2077,0.3442],[0.4006,0.2139],[0.4105,0.2264],[0.6088,0.2726],[0.6088,0.2726],[0.3938,0.2443],[0.2662,0.4068],[0.2504,0.7153],[0.2587,0.7242],[0.2504,0.7153],[0.2587,0.7242],[0.2504,0.7153],[0.2245,0.4604],[0.3688,0.28]],"Hurt":[[0.5535,0.2214],[0.5535,0.2131],[0.3607,0.2296],[0.3511,0.2213],[0.1903,0.2862],[0.1807,0.2862],[0.3212,0.3738],[0.3116,0.3821],[0.4035,0.3553],[0.4035,0.3636],[0.6535,0.3885],[0.6631,0.3968],[0.7544,0.2741],[0.7641,0.2741],[0.727,0.2368],[0.7366,0.2284]]}
const pixels=new WeakMap()
function celCenter(map){
 const im=map?.image
 if(!im?.width||!im.height)return [.33,.30]
 const action=im.src?.match(/forge\/(?:cracked|mended|reforge)(Idle|Walk|Attack|Hurt)\.png/)?.[1]
 if(action){
  const col=Math.round(map.offset.x/map.repeat.x),row=Math.round((1-map.offset.y-map.repeat.y)/map.repeat.y)
  const center=registration[action][row*Math.round(1/map.repeat.x)+col]
  if(center)return center
 }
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
