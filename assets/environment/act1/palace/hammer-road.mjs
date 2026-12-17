import * as T from '../../../../village/three.module.min.js'

export function hammerRoad(scene,sun,fill,renderer,id,walk,actor){
 // The hammer is the only portable/local light. The canopy admits a little diffuse daylight.
 for(const lamp of scene.children.filter(o=>o.isPointLight||o.isSpotLight))scene.remove(lamp)
 scene.background.setHex(0x2f383b)
 scene.fog.color.copy(scene.background);scene.fog.density=.00115
 sun.color.setHex(0xe9d9aa)
 sun.intensity=id==='king'?.39:.49
 sun.position.set(-270,535,-131)
 Object.assign(sun.shadow.camera,{left:-510,right:510,top:490,bottom:-465,far:1600})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00020;sun.shadow.normalBias=.30
 fill.color.setHex(0x9eb6c5);fill.groundColor.setHex(0x4c5847)
 fill.intensity=id==='king'?.76:.80
 const lantern=new T.PointLight(0xe6b2ff,3400,111,1.70)
 lantern.name='Tinkaton hammer light';scene.add(lantern)
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'rgba(236,188,255,.56)')
 grad.addColorStop(.20,'rgba(192,118,245,.26)')
 grad.addColorStop(.59,'rgba(166,103,224,.075)')
 grad.addColorStop(1,'rgba(155,88,203,0)')
 g.fillStyle=grad;g.fillRect(0,0,64,64)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const glam=new T.Sprite(new T.SpriteMaterial({map:tex,color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:true}))
 glam.renderOrder=7;glam.scale.set(38,38,1);scene.add(glam)
 const sheet=document.createElement('canvas');sheet.width=walk.image.width;sheet.height=walk.image.height
 const sc=sheet.getContext('2d',{willReadFrequently:true})
 sc.drawImage(walk.image,0,0)
 const pixels=sc.getImageData(0,0,sheet.width,sheet.height).data
 const coords=[]
 const fw=Math.round(sheet.width/4),fh=Math.round(sheet.height/8)
 for(let row=0;row<8;row++)for(let col=0;col<4;col++){
  let sum=0,x=0,y=0
  for(let py=0;py<fh;py++)for(let px=0;px<fw;px++){
   const i=4*((py+row*fh)*sheet.width+px+col*fw)
   const [r,g,b,a]=[pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]]
   if(a<170||b<68||b<r*1.13||b<g*1.21||g>147||r<33)continue
   const weight=.2+Math.max(0,(b-r)/66)
   sum+=weight;x+=px*weight;y+=py*weight
  }
  coords.push(sum?[x/(sum*fw),y/(sum*fh)]:[.32,.32])
 }
 const point=new T.Vector3(), qi=new T.Vector3()
 renderer.shadowMap.needsUpdate=true
 return {
  light:lantern,
  update(){
   const row=Math.max(0,Math.min(7,7-Math.round(walk.offset.y*8))),col=Math.max(0,Math.min(3,Math.round(walk.offset.x*4)))
   const [u,v]=coords[row*4+col]
   point.copy(actor.position).add(qi.set((u-.5)*69,(.5-v)*82.8,3.8).applyQuaternion(actor.quaternion))
   glam.position.copy(point)
   lantern.position.set(point.x,Math.max(17,Math.min(36,point.y+12)),point.z+3)
  }
 }
}

