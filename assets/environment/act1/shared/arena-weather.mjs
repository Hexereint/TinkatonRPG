import * as T from '../../../../village/three.module.min.js'

function seeded(n){
 return ()=>((n=n*16807%2147483647)/2147483647)
}

// Ground paint only. Leave the muddy, walkable middle and the pool surfaces open.
export function paintThaw(ctx, pools){
 const r=seeded(345791)
 const px=(x,z,w,d,color)=>{
  ctx.fillStyle=color
  ctx.fillRect(Math.round(x),Math.round(z),w,d)
 }
 function shelf(x,z,w,d,angle){
  ctx.save();ctx.translate(x,z);ctx.rotate(angle)
  const edge=Array.from({length:18},(_,i)=>{
   const a=i*Math.PI/9,k=.76+.29*r()
   return [Math.round(Math.cos(a)*w*k),Math.round(Math.sin(a)*d*k)]
  })
  const outline=(ox,oz)=>{
   ctx.beginPath()
   edge.forEach(([a,b],i)=>i?ctx.lineTo(a+ox,b+oz):ctx.moveTo(a+ox,b+oz))
   ctx.closePath()
  }
  outline(1,2);ctx.fillStyle='#283137b5';ctx.fill()
  outline(0,0);ctx.clip()
  ctx.fillStyle='#91bcc2ac';ctx.fillRect(-w,-d,2*w,2*d)
  for(let i=0;i<110;i++){
   px((r()-.5)*w*2,(r()-.5)*d*2,1+Math.floor(r()*5),1+Math.floor(r()*2),
    ['#d1e0dc80','#adccd28c','#5f8c9d91','#e2e8d578','#658c9d90'][i%5])
  }
  // Jagged fractures and dark seams, not lit gameplay markers.
  for(let i=0;i<4;i++){
   const x0=r()*w-w*.5,z0=r()*d-d*.5
   ctx.beginPath();ctx.moveTo(x0,z0)
   for(let j=1;j<=4;j++)ctx.lineTo(x0-j*w*.16,z0+j*d*.19+(r()-.5)*4)
   ctx.strokeStyle=i%2?'#35565e9c':'#e1ebde90';ctx.lineWidth=.65;ctx.stroke()
  }
  ctx.restore()
 }
 for(const [x,z,rad] of pools){
  if(Math.abs(x)<140&&Math.abs(z)<185)continue
  const side=Math.sign(x)||1
  shelf(x+side*rad*.82,z+rad*.25,rad*.52,rad*.22,side*.56)
  shelf(x+side*rad*.88,z-rad*.13,rad*.29,rad*.19,-side*.25)
 }
 // Only collect on sheltered banks, not the churned-up central arena.
 for(let i=0;i<46;i++){
  const side=i%2?1:-1
  const rim= i%5<2
  const x=rim?(r()-.5)*488:side*(212+r()*63)
  const z=rim?side*(224+r()*42):(r()-.5)*505
  shelf(x,z,6+r()*22,3+r()*10,side*(r()-.5)*1.65)
 }
}

export function addDrizzle(scene){
 const r=seeded(123991),count=224,pos=[],drops=[]
 // A single static line buffer. Fall is on the GPU, with no per-drop timers.
 for(let i=0;i<count;i++){
  const x=r()*935-475,z=r()*650-345,p=r(),len=5+r()*8,flux=.45+r()*.45
  for(const end of [0,1]){
   pos.push(x,end,z)
   drops.push(p,len,flux)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('drop',new T.Float32BufferAttribute(drops,3))
 const uniforms={seconds:{value:0},density:{value:1}}
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const lines=new T.LineSegments(g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:`
   uniform float seconds;
   uniform float density;
   attribute vec3 drop;
   varying float alpha;
   void main(){
    float u=fract(drop.x-seconds*(.47+.22*drop.z));
    float y=u*243.0+position.y*drop.y;
    float roll=smoothstep(.0,.075,u)*(1.0-smoothstep(.87,1.0,u));
    alpha=(position.y*.23+.055)*roll*drop.z*density;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x+y*.125,y,position.z+y*.044,1.0);
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){gl_FragColor=vec4(.47,.68,.81,alpha);}
  `
 }))
 lines.name='Dhelmise arena • light drizzle'
 lines.renderOrder=8
 lines.frustumCulled=false
 lines.onBeforeRender=()=>{
  uniforms.seconds.value=media.matches?0:(performance.now()%262144)*.001
  uniforms.density.value=media.matches?.35:1
 }
 scene.add(lines)
 return {lines,reduced:media}
}

// World-space cloud shadows on the arena surfaces, including on Base.
// Work in the existing material pass. This does not tint actors or warnings.
export function addOvercast(scene,water){
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const seconds={value:0}
 const mats=new Set()
 for(const obj of scene.children){
  if(obj.isMesh&&obj.material?.isMeshStandardMaterial&&!obj.material.transparent)mats.add(obj.material)
 }
 const origin=performance.now()
 for(const mat of mats){
  const apply=mat.onBeforeCompile,key=mat.customProgramCacheKey.call(mat)
  const sea=mat===water
  mat.customProgramCacheKey=()=>key+'|gate-overcast-'+Number(sea)
  mat.onBeforeCompile=function(shader,renderer){
   apply.call(this,shader,renderer)
   shader.uniforms.cloudSeconds=seconds
   shader.vertexShader=`
    varying vec3 gateWorld;
   `+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 cloudPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     cloudPoint=instanceMatrix*cloudPoint;
    #endif
    gateWorld=(modelMatrix*cloudPoint).xyz;
   `)
   shader.fragmentShader=`
    uniform float cloudSeconds;
    varying vec3 gateWorld;
    float breakInClouds(vec2 p){
     p+=cloudSeconds*vec2(-5.7,2.4);
     vec2 a=(p-vec2(-122.,-73.))/vec2(75.,100.);
     vec2 b=(p-vec2(126.,58.))/vec2(57.,86.);
     vec2 c=(p-vec2(293.,-135.))/vec2(60.,85.);
     float edge=sin(p.x*.039+p.y*.023)*.15+sin(p.x*.077-p.y*.06)*.07;
     float gap=max(max(exp(-dot(a,a)),exp(-dot(b,b))),exp(-dot(c,c)))+edge;
     return smoothstep(.16,.91,gap);
    }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 cover=gateWorld.xz+vec2(gateWorld.y*.47,-gateWorld.y*.25);
    float openSky=breakInClouds(cover);
    vec3 shade=vec3(.55,.63,.75), light=vec3(1.23,1.24,1.19);
    outgoingLight*=mix(vec3(1.),mix(shade,light,openSky),${sea?'0.55':'0.9'});
    #include <opaque_fragment>
   `)
  }
 }
 const onBefore=scene.onBeforeRender
 scene.onBeforeRender=function(...args){
  onBefore?.apply(this,args)
  // Ping-pong gently so long battles do not outlast the patch of moving sky.
  seconds.value=motion.matches?0:17*Math.sin((performance.now()-origin)*.000059)
 }
}
