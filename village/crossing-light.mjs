import * as T from './three.module.min.js'

// A tucked light pool, not a marker or a trigger. No flame, overlay, or shadow pass.
const looks={
 default:[0xffdc9c,1420,83],
 orchard:[0xffe1a6,1620,88],
 pine:[0xa0ddff,1250,80],hill:[0xb6e4ff,1460,84],
 dig:[0xffcf96,1440,84],willow:[0xffd398,1380,86],
 marsh:[0xaccbdf,1150,78],sluice:[0xa4d8eb,1400,82],
 king:[0xc4d9ff,1200,75],bramble:[0xd4def7,1330,78],
 walls:[0xb8cefb,1240,78],ruin:[0xc8c4ee,1200,78],keep:[0xafbffe,1040,70],
 'clover-road':[0xffe5b0,2870,112],mine:[0xb6dcff,2360,104],
}
export function crossingLightStage(scene,id,coordinates=(x,z)=>[24*x,24*z]){
 const [color,power,reach]=looks[id]||looks.default
 const cues=new Map()
 function update(routes){
  const keep=new Set()
  let changed=false
  for(const {at} of routes){
   const key=at.join(',')
   if(keep.has(key))continue
   keep.add(key)
   if(cues.has(key))continue
   const [x,z]=coordinates(...at)
   const glow=new T.PointLight(color,power,reach,2)
   glow.name='Crossing spill '+key
   glow.position.set(x,id==='clover-road'||id==='mine'?48:33,z)
   glow.userData.crossingLight=true
   scene.add(glow)
   cues.set(key,{at:[...at],range:id==='keep'?1.8:2.2,glow})
   changed=true
  }
  for(const [key,v] of cues)if(!keep.has(key)){scene.remove(v.glow);cues.delete(key);changed=true}
  return changed
 }
 return {update,tiles:()=>[...cues.values()]}
}
