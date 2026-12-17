import * as T from '../../../../village/three.module.min.js'

// One real depth silhouette per nearby sprite, shared by the town key and one
// local practical. The proxies never write colour or camera depth.
export function environmentSpriteShadows(scene,renderer,sun,path,{surface='ground',bounds=[24,20],deckProjection=true}={}){

 const [dx,dz]=bounds,nx=dx*2+1,nz=dz*2+1
 const deck=new Uint8Array(nx*nz)
 if(deckProjection)for(let z=-dz;z<=dz;z++)for(let x=-dx;x<=dx;x++)deck[(z+dz)*nx+x+dx]=path(x,z)?255:0
 const boards=new T.DataTexture(deck,nx,nz,T.RedFormat)
 boards.magFilter=boards.minFilter=T.NearestFilter;boards.needsUpdate=true
 const castingSun=new T.Vector3()
 const baseDir=new T.Vector3()
 const localCast=new T.Vector3()
 const plane=new T.PlaneGeometry(1,1)
 const tracks=new Map(),images=new WeakMap()
 const lamps=scene.children.filter(o=>o.isPointLight&&o.distance>0&&!o.userData.hammerGlow)
 const yardLight=new T.SpotLight(0xffac60,0,154,1.02,.64,2)
 yardLight.name='Nearest practical sprite shadow'
 yardLight.castShadow=true
 yardLight.shadow.mapSize.set(512,512)
 yardLight.shadow.camera.near=2
 yardLight.shadow.camera.far=154
 yardLight.shadow.bias=-.00022
 yardLight.shadow.normalBias=.12
 yardLight.shadow.radius=1.65
 yardLight.visible=false
 scene.add(yardLight,yardLight.target)
 const maskCanvas=document.createElement('canvas')
 const mask=maskCanvas.getContext('2d',{willReadFrequently:true})
 const receiveData={key:{value:null},keyVP:{value:sun.shadow.matrix},keyDir:{value:castingSun},spot:{value:null},spotVP:{value:yardLight.shadow.matrix},spotPoint:{value:yardLight.position},hasSpot:{value:0}}
 const deckVertex=`
 uniform vec3 castDir;varying vec2 vCel;varying vec3 vDeck;
 void main(){
  vCel=uv;
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  // Project the same upright alpha silhouette onto the dock along the key rays.
  vDeck=vec3(p.xz-max(0.,p.y-.17)*castDir.xz/max(.28,castDir.y),0.).xzy;
  vDeck.y=.17;
  gl_Position=projectionMatrix*viewMatrix*vec4(vDeck,1.);
 }`
 const deckFragment=`
 #include <packing>
 uniform sampler2D spriteMap,boardMask,keyMap;uniform mat4 keyMatrix;uniform vec4 boardBounds;
 uniform vec4 cel;uniform float edge;uniform vec2 spritePx;
 varying vec2 vCel;varying vec3 vDeck;
 void main(){
  vec2 tile=floor(vDeck.xz/24.+.5)+boardBounds.xy;
  if(any(lessThan(tile,vec2(0.)))||any(greaterThanEqual(tile,boardBounds.zw)))discard;
  if(texture2D(boardMask,(tile+.5)/boardBounds.zw).r<.5)discard;
  vec2 x=cel.xy+clamp(vCel,vec2(0.),vec2(.99999))*cel.zw;
  vec2 lo=cel.xy+spritePx*.5,hi=cel.xy+cel.zw-spritePx*.5;
  float a=step(edge,texture2D(spriteMap,clamp(x,lo,hi)).a);
  a=(a*3.+step(edge,texture2D(spriteMap,clamp(x+vec2(spritePx.x,0.),lo,hi)).a)+step(edge,texture2D(spriteMap,clamp(x-vec2(spritePx.x,0.),lo,hi)).a))/5.;
  if(a<=0.)discard;
  vec4 p=keyMatrix*vec4(vDeck,1.);
  vec3 shadowUV=p.xyz/p.w;
  float keyHit=step(shadowUV.z-.00042,unpackRGBAToDepth(texture2D(keyMap,shadowUV.xy)));
  // Keep a readable but not opaque shape; avoid doubling the deeper key shade.
  gl_FragColor=vec4(.052,.041,.085,a*mix(.36,.57,keyHit));
 }`
 function receiver(actor,state){
  const m=actor.material,previous=m.onBeforeCompile,oldKey=m.customProgramCacheKey.bind(m)
  const inputs={useMap:{value:0},feet:{value:new T.Vector3()},right:{value:new T.Vector3()},size:{value:new T.Vector2()},foot:{value:.5},warm:{value:0}}
  m.onBeforeCompile=(shader,r)=>{
   previous.call(m,shader,r)
   Object.assign(shader.uniforms,{
    useDockLight:inputs.useMap,dockFeet:inputs.feet,dockRight:inputs.right,dockSize:inputs.size,dockFoot:inputs.foot,dockWarm:inputs.warm,
    dockKey:receiveData.key,dockKeyVP:receiveData.keyVP,dockKeyDir:receiveData.keyDir,
    dockSpot:receiveData.spot,dockSpotVP:receiveData.spotVP,dockSpotPoint:receiveData.spotPoint,dockHasSpot:receiveData.hasSpot
   })
   shader.vertexShader='varying vec2 vDockCel;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvDockCel=uv;')
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 varying vec2 vDockCel;
 uniform float useDockLight,dockFoot,dockWarm,dockHasSpot;
 uniform vec3 dockFeet,dockRight,dockKeyDir,dockSpotPoint;
 uniform vec2 dockSize;
 uniform sampler2D dockKey,dockSpot;
 uniform mat4 dockKeyVP,dockSpotVP;
 #include <packing>
 float dockShade(sampler2D shadowMap,mat4 vp,vec3 pos,vec2 texel){
  vec4 h=vp*vec4(pos,1.);
  vec3 q=h.xyz/h.w;
  if(h.w<=0.||any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;
  float avg=0.;
  for(int i=0;i<5;i++){
   vec2 shift=i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.);
   avg+=step(q.z-.00035,unpackRGBAToDepth(texture2D(shadowMap,q.xy+shift*texel)));
  }
  return avg*.2;
 }
 `).replace('#include <alphahash_fragment>',`#include <alphahash_fragment>
 if(useDockLight>.5){
  vec3 p=dockFeet+dockRight*((vDockCel.x-.5)*dockSize.x)+vec3(0.,max(.18,(vDockCel.y-dockFoot)*dockSize.y),0.);
  // Bias in the light direction, so an actor's own flat caster can't shade itself.
  float sunLit=dockShade(dockKey,dockKeyVP,p+dockKeyDir*3.2,vec2(.00085));
  float lampLit=1.;
  if(dockHasSpot>.5)lampLit=dockShade(dockSpot,dockSpotVP,p+normalize(dockSpotPoint-p)*2.1,vec2(.00195));
  vec3 low=vec3(.42,.48,.65);
  vec3 high=vec3(.91,.86,.83);
  vec3 lightColor=mix(low,high,sunLit)+vec3(.31,.19,.09)*dockWarm*lampLit;
  diffuseColor.rgb*=lightColor;
 }`)
  }
  m.customProgramCacheKey=()=>oldKey()+'-willowbank-receiver-v2'
  m.needsUpdate=true
  state.receiver=inputs
 }

 let enabled=true,previous='',last=-Infinity,priorLamp=null,priorSpot=false,active=0,updates=0
 function cel(map,threshold){
  const im=map.image,w=im.width,h=im.height
  const x=Math.round(map.offset.x*w),y=Math.round((1-map.offset.y-map.repeat.y)*h)
  const cw=Math.round(map.repeat.x*w),ch=Math.round(map.repeat.y*h)
  const key=[map.id,x,y,cw,ch,threshold].join(':')
  let cells=images.get(im)
  if(!cells)images.set(im,cells=new Map())
  if(!cells.has(key)){
   maskCanvas.width=cw;maskCanvas.height=ch
   mask.drawImage(im,x,y,cw,ch,0,0,cw,ch)
   const bytes=mask.getImageData(0,0,cw,ch).data
   let top=ch,bottom=-1,n=0
   for(let j=0;j<ch;j++)for(let i=0;i<cw;i++)if(bytes[(j*cw+i)*4+3]>=threshold*255){top=Math.min(j,top);bottom=j;n++}
   cells.set(key,n>0?{foot:1-(bottom+1)/ch,head:1-top/ch,n}:null)
  }
  return {footprint:cells.get(key),key}
 }
 function register(actor){
  const proxy=new T.Mesh(plane,new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false,alphaTest:.35}))
  proxy.name='Animated sprite silhouette'
  proxy.castShadow=true
  proxy.visible=false
  scene.add(proxy)
  const deckShadow=new T.Mesh(plane,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:deckVertex,fragmentShader:deckFragment,uniforms:{castDir:{value:new T.Vector3()},spriteMap:{value:null},boardMask:{value:boards},boardBounds:{value:new T.Vector4(dx,dz,nx,nz)},keyMap:receiveData.key,
    cel:{value:new T.Vector4()},edge:{value:.35},spritePx:{value:new T.Vector2()}}}))
  deckShadow.name='Grounded atlas silhouette on '+surface
  deckShadow.visible=false
  deckShadow.frustumCulled=false
  deckShadow.renderOrder=8
  scene.add(deckShadow)
  const s={proxy,deckShadow,color:actor.material.color.clone()}
  receiver(actor,s)
  tracks.set(actor,s)
  return s
 }
 function step(view,player,residents,companions,quality,now){
  const lit=enabled&&quality>0,on=lit&&quality===2
  const spots=[]
  castingSun.subVectors(sun.position,sun.target.position).normalize()
  receiveData.key.value=sun.shadow.map?.texture??null
  receiveData.spot.value=yardLight.shadow.map?.texture??null
  const tile=player.userData.tile
  const px=tile?tile[0]*24:player.position.x,pz=tile?tile[1]*24:player.position.z
  const part=new Set([player,...companions,...residents])
  let nearest=null,nd=145*145
  for(const l of lamps){
   const ds=(l.position.x-px)**2+(l.position.z-pz)**2
   if(ds<nd){nearest=l;nd=ds}
  }
  // Avoid a lamp swap when the player dithers close to a tile boundary.
  if(nearest&&priorLamp&&(priorLamp.position.x-px)**2+(priorLamp.position.z-pz)**2<nd+14**2)nearest=priorLamp
  const light=on?nearest:null
  if(light){
   yardLight.position.copy(light.position);yardLight.position.y+=7
   yardLight.target.position.set(light.position.x,0,light.position.z+10)
   yardLight.intensity=Math.min(1180,light.intensity*.55)
   yardLight.visible=true
  }else yardLight.visible=false
  const seen=new Set(),d=view.getWorldDirection(lampHueVector),yaw=Math.atan2(-d.x,-d.z)
  receiveData.hasSpot.value=light&&receiveData.spot.value?1:0
  for(const a of part){
   const m=a.material?.map
   if(!m?.image?.width||!m.image.height||!a.material.color)continue
   const at=a.userData.tile
   const x=at?at[0]*24:a.position.x,z=at?at[1]*24:a.position.z
   const close=(x-px)**2+(z-pz)**2<184**2
   const inside=lit&&a.visible&&a.material.visible
   const state=tracks.get(a)||(inside?register(a):null)
   if(!state)continue
   const p=state.proxy,flat=state.deckShadow,rx=state.receiver
   seen.add(a)
   a.material.color.copy(state.color)
   p.visible=flat.visible=false
   rx.useMap.value=0
   if(!inside)continue
   const alpha=a.material.alphaTest||.35,{footprint, key}=cel(m,alpha)
   if(!footprint)continue
   const w=(a.geometry?.parameters?.width||1)*a.scale.x,h=(a.geometry?.parameters?.height||1)*a.scale.y
   p.position.set(x,.08+h*(.5-footprint.foot),z)
   p.scale.set(w,h,1)
   p.rotation.y=yaw
   p.material.map=m;p.material.alphaTest=alpha
   p.visible=on&&close
   flat.visible=on&&close&&deckProjection&&Boolean(receiveData.key.value)
   flat.position.copy(p.position);flat.scale.copy(p.scale);flat.rotation.copy(p.rotation)
   const uniforms=flat.material.uniforms
   uniforms.spriteMap.value=m;uniforms.edge.value=alpha
   uniforms.cel.value.set(m.offset.x,m.offset.y,m.repeat.x,m.repeat.y)
   uniforms.spritePx.value.set(1/m.image.width,1/m.image.height)
   // On a lit pier favour the practical's more legible, longer board shadow;
   // outside its pool keep the town key direction instead.
   const lampDistance=light?Math.hypot(light.position.x-x,light.position.z-z):Infinity
   if(lampDistance>18&&lampDistance<118){
    localCast.set(light.position.x-x,yardLight.position.y,light.position.z-z).normalize()
    uniforms.castDir.value.copy(localCast)
   }else uniforms.castDir.value.copy(castingSun)
   if(on&&close)spots.push(`${a.id}:${key}:${x.toFixed(1)}:${z.toFixed(1)}:${w.toFixed(1)}:${h.toFixed(1)}`)
   rx.useMap.value=receiveData.key.value?1:0
   rx.feet.value.set(x,.12,z);rx.right.value.set(Math.cos(yaw),0,-Math.sin(yaw))
   rx.size.value.set(w,h);rx.foot.value=footprint.foot
   // A restrained multiply keeps the original pixel values readable while
   // bringing shades toward the dominant nearby practical.
   let power=0,source=null
   for(const l of lamps){
    const d=Math.hypot(l.position.x-x,l.position.z-z)
    const v=Math.max(0,1-d/Math.min(120,l.distance))*Math.min(1,l.intensity/1850)
    if(v>power){power=v;source=l}
   }
   rx.warm.value=T.MathUtils.smoothstep(power,0,.58)
  }
  for(const [a,s] of tracks)if(!seen.has(a)){s.proxy.visible=false;s.deckShadow.visible=false;s.receiver.useMap.value=0;a.material.color.copy(s.color)}
  active=spots.length
  const changed=spots.join('|')+'/'+(light?.id??'')
  if((changed!==previous&&now-last>=85)||priorSpot!==!!light||priorLamp!==light){
   previous=changed;last=now;updates++
   renderer.shadowMap.needsUpdate=true
  }
  priorSpot=!!light;priorLamp=light
  scene.userData.daylight.dockFocus=lit
 }
 // Reused for camera-relative yaw; the proxy stands vertically on world up.
 const lampHueVector=new T.Vector3()
 return {step,setEnabled(v){enabled=!!v;last=-Infinity},inspect:()=>({active,updates,receivers:[...tracks.values()].filter(s=>s.receiver.useMap.value===1).length,projections:[...tracks.values()].filter(s=>s.deckShadow.visible).length,lamp:priorLamp?.position.toArray()??null,proxies:[...tracks].filter(([,s])=>s.proxy.visible).map(([a,s])=>({actor:a.id,frame:s.proxy.material.map.offset.toArray(),position:s.proxy.position.toArray(),cutoff:s.proxy.material.alphaTest,aspect:s.proxy.scale.x/s.proxy.scale.y})),sun:!!sun.shadow.map,spot:!!yardLight.shadow.map})}
}
