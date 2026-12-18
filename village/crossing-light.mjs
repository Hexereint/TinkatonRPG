import * as T from './three.module.min.js'

// A real light plus a feathered light pool. No square tile marker or extra shadow pass.
const looks={
 default:[0xffdc9c,1420,83],orchard:[0xffe1a6,1620,88],
 pine:[0xa0ddff,1250,80],hill:[0xb6e4ff,1460,84],
 dig:[0xffcf96,1440,84],willow:[0xffd398,1380,86],mill:[0xffd398,1450,92],
 marsh:[0xaccbdf,1550,92],sluice:[0xb6eaff,3650,126],
 king:[0xc4d9ff,1200,75],bramble:[0xd4def7,1330,78],
 walls:[0xb8cefb,1240,78],ruin:[0xc8c4ee,1200,78],keep:[0xafbffe,1040,70],
 'clover-road':[0xffe5b0,2870,112],mine:[0xb6dcff,2360,104],
}
export function crossingLightStage(scene,id,coordinates=(x,z)=>[24*x,24*z]){
 const [color,power,reach]=looks[id]||looks.default
 const cues=new Map()
 let poolTexture
 function lightPool(color){
  if(!poolTexture){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=32
   const g=canvas.getContext('2d'),gradient=g.createRadialGradient(16,16,0,16,16,16)
   gradient.addColorStop(0,'rgba(255,255,255,.85)')
   gradient.addColorStop(.46,'rgba(255,255,255,.23)')
   gradient.addColorStop(1,'rgba(255,255,255,0)')
   g.fillStyle=gradient;g.fillRect(0,0,32,32)
   poolTexture=new T.CanvasTexture(canvas)
  }
  return new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:poolTexture,color,transparent:true,opacity:id==='sluice'?.52:.34,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
 }
 function update(routes){
  const keep=new Set()
  let changed=false
  for(const {at,index,cells,locked,to} of routes){
   if(locked)continue
   const key=at.join(',')
   if(keep.has(key))continue
   keep.add(key)
   if(cues.has(key))continue
   const [x,z]=coordinates(...at)
   const northBreach=id==='dig'&&index===2
   const willowLink=(id==='mill'&&(to==='marsh'||to==='willow'))||((id==='marsh'||id==='willow')&&to==='mill')
   const tint=northBreach?0xc6edff:willowLink?0xffda9a:color
   const glow=new T.PointLight(tint,northBreach?3700:willowLink?4600:power,northBreach?116:willowLink?150:reach,2)
   glow.name='Crossing spill '+key
   const inward=willowLink?15:0
   const [ux,uz]=[[1,0],[-1,0],[0,1],[0,-1]][index]??[0,0]
   glow.position.set(x+ux*inward,id==='clover-road'||id==='mine'?48:willowLink?26:33,z+uz*inward)
   glow.userData.crossingLight=true
   scene.add(glow)
   const pool=Number.isInteger(index)?lightPool(tint):null
   if(pool){
    const wide=Math.max(45,Math.min(124,(cells?.length||1)*24+17))
    pool.position.set(x+ux*inward,.58,z+uz*inward)
    if(willowLink)pool.material.opacity=.48
    pool.rotation.x=-Math.PI/2
    pool.scale.set(index<2?52:wide,index<2?wide:52,1)
    pool.name='Crossing glow '+key
    scene.add(pool)
   }
   cues.set(key,{at:[...at],range:id==='keep'?1.8:2.2,glow,pool})
   changed=true
  }
  for(const [key,v] of cues)if(!keep.has(key)){
   scene.remove(v.glow)
   if(v.pool){scene.remove(v.pool);v.pool.geometry.dispose();v.pool.material.dispose()}
   cues.delete(key);changed=true
  }
  return changed
 }
 return {update,tiles:()=>[...cues.values()]}
}
