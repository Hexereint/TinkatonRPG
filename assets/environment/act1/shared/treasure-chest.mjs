import * as T from '../../../../village/three.module.min.js'

// Original 24 × 20 art. Draw on the native grid; never resample with filtering.
const METALS={
 bronze:['#925b3e','#c18a5a','#f3ba82'],
 silver:['#61798a','#b2cbd5','#e9faff'],
 gold:['#bf8332','#f8c955','#fff2aa'],
}
function atlas(state,tier){
 const c=document.createElement('canvas');c.width=24;c.height=20
 const g=c.getContext('2d')
 const ink=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const dark='#221924',edge='#3d2933',shade='#694333',wood='#925634',grain='#b67746',glint='#d79254'
 const [bronze,gold,pale]=METALS[tier]
 if(state!=='closed'){
  // Splinters stay after pickup. The gold-edged drop is deliberately distinct.
  ink(2,15,20,4,dark);ink(2,14,7,2,shade);ink(3,13,5,2,grain)
  ink(9,17,4,1,bronze);ink(14,15,6,2,wood);ink(16,14,5,1,grain)
  ink(20,17,2,1,gold);ink(4,17,3,1,bronze)
  if(state==='loot'){
   ink(7,8,10,2,dark);ink(6,10,12,6,dark);ink(7,16,10,1,dark)
   ink(8,10,8,5,bronze);ink(9,9,6,2,gold);ink(9,12,5,3,gold)
   ink(10,12,2,1,pale);ink(13,13,2,2,grain)
   ink(3,9,1,3,pale);ink(2,10,3,1,pale);ink(19,6,1,3,pale);ink(18,7,3,1,pale)
  }
  return texture(c)
 }
 // Dark outside contour, shaded right face, feet and front planks.
 ink(1,8,22,10,dark);ink(2,18,20,1,dark)
 ink(2,17,5,2,edge);ink(17,17,5,2,edge)
 ink(2,10,17,7,shade);ink(3,10,14,6,wood);ink(4,11,12,2,grain)
 ink(4,12,5,1,glint);ink(5,14,9,1,shade);ink(6,15,5,1,grain)
 ink(18,10,4,7,edge);ink(19,10,3,4,shade);ink(20,12,1,3,wood)
 ink(3,9,2,8,bronze);ink(3,11,1,5,gold)
 ink(15,9,2,8,bronze);ink(15,11,1,5,gold)
 ink(8,11,5,4,dark);ink(9,10,3,4,gold);ink(9,10,2,1,pale);ink(10,12,1,1,edge)
 {
  // Rounded lid silhouette with a short specular stripe on the brass.
  ink(2,5,19,5,dark);ink(4,3,15,2,dark);ink(6,2,10,1,dark)
  ink(4,5,14,4,wood);ink(6,3,10,3,grain);ink(5,5,12,2,grain)
  ink(7,4,6,1,glint);ink(18,5,2,4,shade);ink(20,6,1,3,edge)
  ink(3,6,2,4,bronze);ink(4,4,1,3,gold);ink(15,3,2,7,bronze);ink(15,4,1,3,pale)
  ink(2,9,20,1,dark);ink(3,9,14,1,bronze);ink(8,9,5,2,dark);ink(9,9,3,2,gold)
 }
 return texture(c)
}
function texture(c){
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.magFilter=m.minFilter=T.NearestFilter;m.generateMipmaps=false
 return m
}
export function chestStage(scene){
 const atlases=Object.fromEntries(Object.keys(METALS).map(tier=>[tier,Object.fromEntries(['closed','loot','spent'].map(state=>[state,atlas(state,tier)]))])),spriteGeo=new T.PlaneGeometry(29,29*20/24)
 const contactGeo=new T.CircleGeometry(1,16)
 const contactMat=new T.MeshBasicMaterial({color:0x100d18,transparent:true,opacity:.56,depthWrite:false})
 const props=new Set(),up=new T.Vector3()
 function chest(x,z,state='closed',tier='bronze'){
  if(!Object.hasOwn(atlases,tier))tier='bronze'
  const frames=atlases[tier]
  const sprite=new T.Mesh(spriteGeo,new T.MeshStandardMaterial({alphaTest:.38,roughness:.78,
   map:frames.closed,emissiveMap:frames.closed,emissive:0xffffff,emissiveIntensity:.12}))
  sprite.name=tier+' pixel-art treasure chest';sprite.castShadow=true;sprite.receiveShadow=true
  const shadow=new T.Mesh(contactGeo,contactMat);shadow.rotation.x=-Math.PI/2;shadow.scale.set(12,7,1)
  shadow.position.set(x*24,.48,z*24)
  const record={sprite,shadow,x:x*24,z:z*24,tier,state:'closed',setState(next){
   this.state=Object.hasOwn(frames,next)?next:'closed'
   this.sprite.material.map=this.sprite.material.emissiveMap=frames[this.state]
   this.sprite.material.emissiveIntensity=this.state==='loot'?.42:.12
  },breakOpen(){this.setState('loot')}}
  record.setState(state)
  scene.add(shadow,sprite);props.add(record)
  return record
 }
 function align(camera,visible=()=>true){
  up.set(0,1,0).applyQuaternion(camera.quaternion)
  for(const {sprite,shadow,x,z} of props){
   sprite.visible=shadow.visible=visible(x/24,z/24)
   sprite.quaternion.copy(camera.quaternion);sprite.position.set(x,.68,z).addScaledVector(up,10.5)
  }
 }
 return {chest,align}
}
