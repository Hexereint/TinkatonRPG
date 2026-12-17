import * as T from '../../../../village/three.module.min.js'

// The planar river surface is y=-4.4. The last ring and longer root tips
// continue below it, so their visible outline is the actual waterline.
const TAU=Math.PI*2
const plankDistance=13.1
const dampTop=new T.Color(0x604a36),wetSilt=new T.Color(0x393229),deepMud=new T.Color(0x3d3933)
const bark=new T.Color(0x513827),wetBark=new T.Color(0x382c26)
const mod=(x,n)=>(x%n+n)%n
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function rng(x,z){
 let seed=(Math.round(x*31291+z*4127)>>>0)||1
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function builder(){
 return {points:[],colors:[],indices:[],point(x,y,z,color){
  const k=this.points.length/3
  this.points.push(x,y,z);this.colors.push(color.r,color.g,color.b)
  return k
 },stitch(a,b){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   this.indices.push(a[i],b[j],b[i],a[i],a[j],b[j])
  }
 },mesh(name,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  g.setIndex(this.indices);g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.castShadow=m.receiveShadow=true;m.name=name
  return m
 }}
}
function planksNear(path,x,z){
 const a=Math.round(x/24),b=Math.round(z/24)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  if(Math.abs(x-(a+i)*24)<=plankDistance&&Math.abs(z-(b+j)*24)<=plankDistance&&path(a+i,b+j))return true
 }
 return false
}
export function groundWillows(scene,sites,path){
 const land=builder(),wood=builder(),sedge=builder(),stats=[]
 const grounded=sites.map(([x,z,s])=>{
  const random=rng(x,z),rot=random()*TAU,n=21
  const angle=Array.from({length:n},(_,i)=>i*TAU/n)
  const radius=angle.map(a=>1+.16*Math.sin(a*3+rot)+.10*Math.cos(a*5-rot)+.09*(random()-.5))
  const rx=(20+random()*6)*s,rz=(16+random()*8)*s,crest=2.25+random()*1.65
  const tilt=.70*random()
  function spread(a){
   const i=mod(a,TAU)/TAU*n,j=Math.floor(i)
   return T.MathUtils.lerp(radius[j],radius[(j+1)%n],i-j)
  }
  function terrain(u,v){
   const lx=u/rx,lz=v/rz,a=Math.atan2(lz,lx)
   const t=Math.hypot(lx,lz)/spread(a)
   let y=crest-(crest+7.2)*Math.pow(t,1.55)+tilt*Math.sin(1.9*a+rot)*t
   if(planksNear(path,x+u,z+v))y=Math.min(y,-1.7)
   return y
  }
  let previous
  const color=new T.Color()
  for(const ratio of [.001,.22,.39,.55,.68,.80,.92,1.07]){
   const ring=angle.map(a=>{
    const r=radius[Math.round(a/TAU*n)%n]*ratio,u=Math.cos(a)*r*rx,v=Math.sin(a)*r*rz
    const y=terrain(u,v)
    color.copy(dampTop).lerp(wetSilt,clamp((1-y)/7.2,0,1)).lerp(deepMud,clamp((-y-4.4)/3,0,1))
    color.multiplyScalar(.90+.20*random()+.07*Math.sin(a*5+rot))
    return land.point(x+u,y,z+v,color)
   })
   if(previous)land.stitch(previous,ring)
   else{
    const center=land.point(x,terrain(0,0),z,color.copy(dampTop))
    for(let j=0;j<ring.length;j++)land.indices.push(center,ring[(j+1)%ring.length],ring[j])
   }
   previous=ring
  }
  let buried=0
  for(let i=0;i<5;i++){
   const a=i*TAU/5+rot+(random()-.5)*.38,rad=spread(a)
   const len=.59+.49*random(),bend=(random()-.5)*.38,wide=(2.5+random()*1.3)*s
   let prev=null,tailY=0
   for(let j=0;j<=8;j++){
    const t=j/8,r=(.12+(len-.12)*t)*rad,b=a+bend*Math.sin(t*2.2)
    const u=Math.cos(b)*r*rx,v=Math.sin(b)*r*rz
    const span=wide*Math.pow(1-t,.97)+.16
    // Buttress merges into the trunk at the start; the narrow end sinks
    // into the soil. Some farther tips continue beneath the river.
    const under=terrain(u,v),deck=planksNear(path,x+u,z+v)
    const y=deck?under-1.2:under+(1-t)**2*(7.6*s)+1.2*Math.sin(t*Math.PI)-2.1*t**4
    const ring=[]
    for(let k=0;k<7;k++){
     const q=k*TAU/7
     color.copy(bark).lerp(wetBark,clamp((3-y)/8,0,1)).multiplyScalar(.84+.24*random())
     ring.push(wood.point(x+u-Math.sin(b)*span*Math.cos(q),y+.69*span*Math.sin(q),z+v+Math.cos(b)*span*Math.cos(q),color))
    }
    if(prev)wood.stitch(ring,prev)
    prev=ring;tailY=y
   }
   if(tailY<-4.4)buried++
  }
  // Sparse shoreline sprouts anchor the soil visually. Keep every tuft off
  // the boardwalk and leave patches of wet earth exposed between them.
  const reedColors=[new T.Color(0x576040),new T.Color(0x616747),new T.Color(0x464d36)]
  for(let i=0;i<9;i++){
   const a=rot+random()*TAU,rad=(.38+.27*random())*spread(a),u=Math.cos(a)*rad*rx,v=Math.sin(a)*rad*rz
   const y=terrain(u,v)
   if(y<-3.8||planksNear(path,x+u,z+v))continue
   for(let j=0;j<3;j++){
    const angle=a+(j-1)*.7,h=(1.3+random()*2.5)*s,w=.16+.26*random()
    const dx=Math.cos(angle),dz=Math.sin(angle),col=reedColors[(i+j)%reedColors.length]
    const a0=sedge.point(x+u-dz*w,y-.12,z+v+dx*w,col)
    const b0=sedge.point(x+u+dz*w,y-.12,z+v-dx*w,col)
    const tip=sedge.point(x+u+dx*h*.42,y+h,z+v+dz*h*.42,col)
    sedge.indices.push(a0,b0,tip)
   }
  }
  const y=Math.min(crest-.95,terrain(0,0)-.95)
  stats.push({x,z,foot:y,bank:terrain(0,0),wetTips:buried})
  return [x,z,s,y]
 })
 const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,flatShading:false})
 clay.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 wetBankWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwetBankWorld=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader=`
 varying vec3 wetBankWorld;
 float mudDither(vec2 cell){return fract(sin(dot(cell,vec2(29.3907,53.8271)))*43512.7913);}
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float grain=mudDither(floor(wetBankWorld.xz/.78));
    float silt=mudDither(floor((wetBankWorld.xz+vec2(11.,17.))/3.4));
    float shoreline=smoothstep(-4.5,-2.,wetBankWorld.y);
    diffuseColor.rgb*=mix(vec3(.62,.71,.75),vec3(1.),shoreline)*mix(.75,1.23,grain*.56+silt*.44);
    float moss=smoothstep(.80,.96,silt)*smoothstep(-1.,1.9,wetBankWorld.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,1.12,.62),moss*.78);
  `)
 }
 clay.customProgramCacheKey=()=> 'willowbank-mottled-wet-silt'
 const woody=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide,flatShading:true})
 const grass=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,flatShading:true})
 scene.add(land.mesh('Rooted willow islets with submerged mud shoulders',clay),wood.mesh('Tapered willow roots buried at the tips',woody),sedge.mesh('Sparse sedges on the grounded mud shelves',grass))
 return {grounded,stats}
}
