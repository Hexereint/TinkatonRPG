import * as T from '../../../../village/three.module.min.js'
export const FROST_PERIOD=288
export const frostUV=(x,z)=>[x/FROST_PERIOD,-z/FROST_PERIOD]
export function frostExitClear(id,x,z,pad=0){
 pad=Math.max(0,Math.min(20,pad))
 if(id==='hill')return Math.abs(x)>=8*24-56-pad&&Math.abs(z)<=58+pad
 if(id==='pine')return Math.abs(x)>=43*24-48-pad&&Math.abs(z)<=45+pad
 return false
}
const lerp=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>t*t*(3-2*t)
function rand(x,z,seed){
 let n=Math.imul(x+971,0x6c8e9cf5)^Math.imul(z-431,0x2c1b3c6d)^seed
 n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b)
 return ((n^(n>>>16))>>>0)/4294967295
}
function noise(u,v,n,s){
 const a=Math.floor(u*n),b=Math.floor(v*n),x=smooth(u*n-a),z=smooth(v*n-b)
 const wrap=q=>((q%n)+n)%n
 const cell=(i,j)=>rand(wrap(i),wrap(j),s)
 return lerp(lerp(cell(a,b),cell(a+1,b),x),lerp(cell(a,b+1),cell(a+1,b+1),x),z)
}
const tint=[[[36,45,52],[101,124,138]],[[45,56,67],[114,145,161]]]
// Equal world texel density on both axes. No painted perspective or folded UVs.
export function frostPixel(u,v,lane){
 const profile=lane?1:0,coarse=noise(u,v,7,3415),fine=noise(u,v,23,8491),speck=noise(u,v,89,6823)
 const snow=smooth(clamp((coarse*.65+fine*.35-.33)*2.1))
 const veins=Math.max(0,1-27*Math.abs(noise(u,v,11,9613)-.48))
 const grit=(speck-.5)*17+(fine-.5)*9+Math.max(0,speck-.68)*47
 const [dark,bright]=tint[profile]
 return dark.map((v,i)=>Math.round(Math.max(0,Math.min(255,lerp(v,bright[i],snow)+grit-veins*(1-snow)*12))))
}
export function frostMaterial(lane){
 const canvas=document.createElement('canvas'),side=192;canvas.width=canvas.height=side
 const g=canvas.getContext('2d'),im=g.createImageData(side,side)
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const p=(j*side+i)*4,[r,green,b]=frostPixel(i/side,j/side,lane)
  im.data[p]=r;im.data[p+1]=green;im.data[p+2]=b;im.data[p+3]=255
 }
 g.putImageData(im,0,0)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.NearestFilter
 return new T.MeshStandardMaterial({map,roughness:lane?.69:.94})
}
