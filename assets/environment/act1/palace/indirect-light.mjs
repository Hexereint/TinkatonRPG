import * as T from '../../../../village/three.module.min.js'

// Static, low resolution irradiance for the actual room geometry. Approximate
// the first diffuse bounce from lamp-lit masonry; dynamic direct lights and
// shadow maps remain separate. This is not a ray-traced GI engine.
function visibility(ax,ay,az,bx,by,bz,blocks,skip=-1){
 const vx=bx-ax,vy=by-ay,vz=bz-az
 const ix=Math.abs(vx)>.00001?1/vx:1e9
 const iy=Math.abs(vy)>.00001?1/vy:1e9
 const iz=Math.abs(vz)>.00001?1/vz:1e9
 for(let i=0;i<blocks.length;i++){
  if(i===skip)continue
  const w=blocks[i]
  const tx0=(w.x-w.w-ax)*ix,tx1=(w.x+w.w-ax)*ix
  const ty0=(w.y-ay)*iy,ty1=(w.y+w.h-ay)*iy
  const tz0=(w.z-w.d-az)*iz,tz1=(w.z+w.d-az)*iz
  if(Math.max(.013,Math.min(tx0,tx1),Math.min(ty0,ty1),Math.min(tz0,tz1))<=Math.min(.987,Math.max(tx0,tx1),Math.max(ty0,ty1),Math.max(tz0,tz1)))return 0
 }
 return 1
}
function wallBounce(blocks,practicals){
 const candidates=[]
 for(let i=0;i<blocks.length;i++){
  const r=blocks[i]
  for(const p of practicals){
   const fx=(p.x-r.x)/r.w,fz=(p.z-r.z)/r.d
   const longX=Math.abs(fx)>Math.abs(fz)
   const nx=longX?Math.sign(fx):0,nz=longX?0:Math.sign(fz)
   if(!nx&&!nz)continue
   // One representative patch on each practical-facing wall face.
   const x=nx?r.x+nx*(r.w+.75):Math.max(r.x-r.w*.7,Math.min(r.x+r.w*.7,p.x))
   const z=nz?r.z+nz*(r.d+.75):Math.max(r.z-r.d*.7,Math.min(r.z+r.d*.7,p.z))
   const y=Math.min(r.y+r.h*.70,Math.max(r.y+3,p.y*.67))
   const dx=p.x-x,dz=p.z-z,dy=p.y-y
   const len2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(len2)
   if(d>160||d<2||!visibility(p.x,p.y,p.z,x,y,z,blocks,i))continue
   const cosL=Math.max(0,(nx*dx+nz*dz)/d)
   const gain=Math.min(.38,cosL*p.energy*1.54/(14+len2*.11))
   if(gain>.013)candidates.push({x,y,z,nx,nz,power:gain,skip:i})
  }
 }
 return candidates.sort((a,b)=>b.power-a.power).slice(0,22)
}
export function bakePalaceIrradiance(floorMesh,region,blocks,practicals,court){
 const W=94,H=65
 const data=new Uint8Array(W*H*4),patches=wallBounce(blocks,practicals)
 const scale=(v)=>Math.max(0,Math.min(255,Math.round(255*v)))
 const dirs=[[39,17],[-39,-17],[-15,40],[15,-40]]
 for(let row=0;row<H;row++)for(let col=0;col<W;col++){
  const x=((col+.5)/W-.5)*region.w,z=(.5-(row+.5)/H)*region.d+region.z
  let sky=0
  for(const [a,b] of dirs)sky+=visibility(x,.32,z,x+a,27,z+b,blocks)
  sky/=dirs.length
  let directBounce=0
  for(const patch of patches){
   const dx=x-patch.x,dz=z-patch.z,dy=patch.y-.32,d2=dx*dx+dz*dz+dy*dy
   const c=Math.max(0,(dx*patch.nx+dz*patch.nz)*dy/(d2+1))
   if(d2>176*176||c<=0)continue
   if(visibility(patch.x,patch.y,patch.z,x,.32,z,blocks,patch.skip))directBounce+=patch.power*c*1450/(120+d2)
  }
  const o=(row*W+col)*4
  const base=.017+sky*(court?.066:.078),v=Math.min(.21,directBounce*.84)
  data[o]=scale(base*.89+v*.96);data[o+1]=scale(base*.96+v*.59);data[o+2]=scale(base*1.18+v*.36);data[o+3]=255
 }
 const t=new T.DataTexture(data,W,H,T.RGBAFormat)
 t.channel=0;t.colorSpace=T.LinearSRGBColorSpace
 t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 floorMesh.material.lightMap=t;floorMesh.material.lightMapIntensity=1.02
 floorMesh.material.needsUpdate=true
 return {width:W,height:H,patches:patches.length,occluders:blocks.length}
}
export function makePracticalShadow(scene,x,y,z,power){
 const light=new T.SpotLight(0xffb773,power,131,.79,.65,1.85)
 light.position.set(x,y,z)
 light.target.position.set(x*.62,0,z+37)
 light.castShadow=true
 light.shadow.mapSize.set(512,512)
 light.shadow.bias=-.00020;light.shadow.normalBias=.22
 light.shadow.camera.near=3;light.shadow.camera.far=137
 scene.add(light,light.target)
 return light
}
export function updatePracticalFlicker(lamps,now){
 for(let i=0;i<lamps.length;i++){
  const {light,spot,flames,base,spotBase}=lamps[i]
  const a=1+.064*Math.sin(now*.008+i*2.3)+.038*Math.sin(now*.017+i*3.2)+.023*Math.sin(now*.026+i)
  light.intensity=base*a
  if(spot)spot.intensity=spotBase*a
  for(const flame of flames)flame.material.emissiveIntensity=flame.userData.baseEmissive*(.87+.13*a)
 }
}

