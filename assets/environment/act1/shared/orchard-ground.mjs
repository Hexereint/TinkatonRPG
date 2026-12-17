import * as T from '../../../../village/three.module.min.js'

// The original plates are side-on artwork. Use neutral crops as floor
// materials, with identical source-texel scale on both ground axes.
export const orchardTexelWorld=.82
function crop(image,sx,sy,width,height){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 const g=c.getContext('2d')
 g.imageSmoothingEnabled=false
 g.drawImage(image,sx,sy,width,height,0,0,width,height)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 t.magFilter=T.NearestFilter
 t.minFilter=T.NearestMipmapLinearFilter
 t.anisotropy=4
 return {map:t,w:width*orchardTexelWorld,h:height*orchardTexelWorld}
}
function meadow(){
 const c=document.createElement('canvas');c.width=512;c.height=384
 const g=c.getContext('2d'),image=g.createImageData(c.width,c.height)
 let seed=19777
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=(y*c.width+x)*4
  const s=9*Math.sin(x*Math.PI/64)*Math.sin(y*Math.PI/48)+6*Math.cos((x*3+4*y)*Math.PI/128)+(roll()-.5)*21
  image.data[i]=86+s;image.data[i+1]=83+s;image.data[i+2]=46+s*.73;image.data[i+3]=255
 }
 g.putImageData(image,0,0)
 const leaves=['#756f39','#686737','#938358','#474b30','#807548']
 for(let i=0;i<5300;i++){
  const x=Math.floor(roll()*c.width),y=Math.floor(roll()*c.height)
  const h=1+Math.floor(roll()*4),w=1+Math.floor(roll()*3)
  g.fillStyle=leaves[Math.floor(roll()*leaves.length)]
  g.fillRect(x,y,w,h)
  if(i%11===0){g.fillStyle='#92845a';g.fillRect(x-1,y,1,2)}
  if(i%67===0){g.fillStyle='#beb080';g.fillRect(x+1,y-1,1,1);g.fillRect(x-2,y-2,1,1)}
 }
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.anisotropy=4
 return {map:t,w:c.width*.54,h:c.height*.54}
}
export function orchardGround(road){
 // No sky, grass horizon, or the strongest painted-in sun patch on the lane.
 const lane=crop(road,453,46,418,162)
 const verge=meadow()
 const underWidth=1600,underDepth=1200
 verge.map.repeat.set(underWidth/verge.w,underDepth/verge.h)
 return {lane,verge,underWidth,underDepth}
}
export function orchardUV(x,z,{w,h}){
 return [.37+x/w,.43-z/h]
}
