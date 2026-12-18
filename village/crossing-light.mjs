import * as T from './three.module.min.js'

// A practical light, a feathered spill on the ground, and a visible curtain at the threshold.
// The curtain is depth-tested world geometry; no fullscreen flash or additional shadow pass.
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
 function curtains(tint,index,at,cells,ux,uz){
  const axis=index<2?1:0;
  const first=coordinates(...at),next=coordinates(at[0]+(axis===0?1:0),at[1]+(axis===1?1:0));
  const tile=Math.abs(next[axis]-first[axis]);
  const offsets=(cells?.length?cells:[at]).map(cell=>coordinates(...cell)[axis]-first[axis]);
  const lo=Math.min(...offsets)-tile/2,hi=Math.max(...offsets)+tile/2,mid=(lo+hi)/2;
  const group=new T.Group(),geometry=new T.PlaneGeometry(1,1);
  const material=new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color(tint)},power:{value:.58}},
   vertexShader:`
    varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
   `,
   fragmentShader:`
    uniform vec3 tint;
    uniform float power;
    varying vec2 vUv;
    void main(){
     float x=vUv.x;
     float y=vUv.y;
     float edge=smoothstep(0.0,0.105,x)*smoothstep(0.0,0.105,1.0-x);
     float rise=pow(max(0.0,1.0-y),2.08);
     float filaments=0.78+0.13*sin(x*101.0+y*y*12.0)+0.08*sin(x*197.0-y*26.0);
     float body=rise*(0.35+0.65*filaments);
     float heel=smoothstep(0.17,0.36,1.0-y)*exp(-y*18.0);
     float alpha=power*edge*(body+heel*0.37);
     gl_FragColor=vec4(mix(tint,vec3(1.0,0.98,0.89),heel*.38),alpha);
     #include <colorspace_fragment>
    }
   `,
   transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
  });
  const y=tile*1.28, width=hi-lo;
  // Two sheets share a footprint, offset in depth. A gently leaned inner
  // layer stays readable at the original overhead camera even on east/west exits.
  for(const depth of [0,tile*.15]){
   const sheet=new T.Mesh(geometry,material);
   sheet.position.set(-ux*depth,y/2+.38,-uz*depth);
   sheet.rotation.order='YXZ';
   sheet.rotation.y=index<2?Math.PI/2:0;
   sheet.rotation.x=(index===0||index===3?-1:1)*(depth?.25:.09);
   sheet.scale.set(width,y,1);
   sheet.renderOrder=4;
   group.add(sheet);
  }
  group.position.set(first[0]+(axis===0?mid:0)-ux*tile*.27,0,first[1]+(axis===1?mid:0)-uz*tile*.27);
  group.name='Crossing light curtain '+at.join(',');
  group.userData.thresholdSpan=width;
  return {group,geometry,material};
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
   const curtain=Number.isInteger(index)&&index>=0&&index<4?curtains(tint,index,at,cells,ux,uz):null
   if(curtain)scene.add(curtain.group)
   cues.set(key,{at:[...at],index,cells:cells?.map(p=>[...p]),curtain,range:id==='keep'?1.8:2.2,glow,pool})
   changed=true
  }
  for(const [key,v] of cues)if(!keep.has(key)){
   scene.remove(v.glow)
   if(v.pool){scene.remove(v.pool);v.pool.geometry.dispose();v.pool.material.dispose()}
   if(v.curtain){scene.remove(v.curtain.group);v.curtain.geometry.dispose();v.curtain.material.dispose()}
   cues.delete(key);changed=true
  }
  return changed
 }
 return {update,tiles:()=>[...cues.values()]}
}
