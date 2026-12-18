import {plant} from '../greenware/trees.mjs'
import {groundWillows} from './root-banks.mjs'
import * as T from '../../../../village/three.module.min.js'
import {GLTFLoader} from '../greenware/loaders/GLTFLoader.js'
import {Reflector} from './Reflector.js'
import {WILLOW_HALF_WIDTH,WILLOW_NORTH_EXIT,WILLOW_WEST_EXIT} from './districts.mjs'
import {northShore,landingLanterns,crossingDeck,landingBank} from './landings.mjs'
export function willowbankLight(scene,sun,fill){
 scene.background.setHex(0x242239);scene.fog.color.copy(scene.background);scene.fog.density=.00042
 sun.position.set(-619,354,-212);sun.color.setHex(0xffc285);sun.intensity=3.43;scene.userData.bloomThreshold=.96
 fill.color.setHex(0x7889d8);fill.groundColor.setHex(0x6b435a);fill.intensity=.61
 Object.assign(sun.shadow.camera,{left:-830,right:830,top:780,bottom:-780,far:1920})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00016;sun.shadow.normalBias=.26
}
export function willowbankBoard(index){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d')
 let seed=819+index*71
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle='#554535';g.fillRect(0,0,96,96)
 for(let b=0;b<96;b+=19){
  g.fillStyle=['#927450','#8a6c51','#967a5f','#77624e','#a0805d'][Math.floor(r()*5)]
  g.fillRect(0,b+1,96,17)
  g.fillStyle='#c8a78355';g.fillRect(0,b+1,96,1.2)
  for(let j=0;j<67;j++){
   g.fillStyle=j%4?'#5a4b3d31':'#c7a78046'
   g.fillRect(r()*96,b+2+r()*15,r()*20+1,r()*.86+.45)
  }
  for(const x of [4,89]){g.fillStyle='#413b33';g.fillRect(x,b+4,1.4,1.4);g.fillRect(x,b+13,1.4,1.4)}
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 return new T.MeshStandardMaterial({map,roughness:.93})
}
const ocean={
 name:'WillowbankReflectiveRiver',
 uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},flow:{value:0},time:{value:0}},
 vertexShader:`
 uniform mat4 textureMatrix;
 varying vec4 mirrorUV;varying vec3 liquidPosition;
 void main(){mirrorUV=textureMatrix*vec4(position,1.);
 liquidPosition=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
 fragmentShader:`
 uniform sampler2D tDiffuse;uniform vec3 color;
 uniform float flow,time;
 varying vec4 mirrorUV;varying vec3 liquidPosition;
 float rand(vec2 p){return fract(sin(dot(p,vec2(21.01,63.11)))*41445.37);}
 void main(){
  vec2 w=liquidPosition.xz;
  vec2 z=vec2(w.x-time*flow*12.,w.y);
  float a=sin(z.y*.14+sin(z.x*.092)*1.8+time*flow*1.62);
  float b=cos(z.y*.29+sin(z.x*.078+z.y*.033)*1.3);
  vec2 v=mirrorUV.xy/mirrorUV.w+vec2(a,b)*mix(.0010,.0042,flow);
  vec3 reflected=texture2D(tDiffuse,clamp(v,vec2(.002),vec2(.998))).rgb;
  float depthTone=.48+.22*sin(w.x*.012+w.y*.013)+.10*a;
  vec3 base=mix(vec3(.002,.002,.014),vec3(.014,.009,.037),depthTone);
  float pin=max(0.,a-.83)*pow(rand(floor(z*vec2(.067,.21))),2.);
  float mirrorStrength=mix(.64,.53,flow);
  vec3 c=base*(1.-mirrorStrength)+reflected*mirrorStrength*vec3(.62,.57,.81);
  float broken=sin(z.y*1.61+sin(z.x*.2)*1.1+2.*b)+.65*sin(z.y*.94-z.x*.07+a);
  float glitter=smoothstep(1.02,1.58,broken)*smoothstep(.07,.93,a);
  c+=vec3(.76,.9,1.)*glitter*(.18+2.8*pin)+vec3(.42,.51,.73)*pin;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
 `
}
export async function setupWillowbank({scene,box,prop,path,tree,forms,state,willowDistrict,coverage}){
 let seed=5118
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 const n=(a,b)=>a+(b-a)*r()
 const pick=a=>a[Math.floor(r()*a.length)]
 const wood=[0x624c3d,0x735741,0x85664a,0x906f52,0x9c8264]
 const reed=[0x596c43,0x75825a,0x8e9161,0x505f43,0x858377]
 const rock=[0x626f6a,0x758078,0x8c896f,0x69665d]
 const flowing=state==='flowing'
 const water=new Reflector(new T.PlaneGeometry(coverage?.width??2560,coverage?.depth??2016),{textureWidth:648,textureHeight:384,clipBias:.003,multisample:0,color:0x536c69,shader:ocean})
 water.rotation.x=-Math.PI/2;water.position.y=-4.4;water.material.uniforms.flow.value=flowing?1:0
 water.name='Willowbank planar river reflection';scene.add(water)
 // An actual timber walkway with gaps and piles, not a flat board textured water.
 for(let a=-WILLOW_HALF_WIDTH;a<=24;a++)for(let b=-18;b<=18;b++){
  if(!path(a,b))continue
  if(!path(a,b-1)||!path(a,b+1)||!path(a-1,b)||!path(a+1,b)){
   const x=a*24,z=b*24
   if(!path(a,b-1)||!path(a,b+1)){
    const v=z+(!path(a,b-1)?-11:11)
    box(x,-4.2,v,23.85,4.3,3.4,pick(wood))
    if(a%2===0)prop('pole',x+8,-10,v,4.0,19,4.0,0x514635)
   }else box(x+(!path(a-1,b)?-11:11),-4.6,z,3.2,4.7,23.7,pick(wood))
  }
 }
 function bank(x,z,s){
  for(let i=0;i<19;i++){
   const a=n(0,Math.PI*2),w=n(12,54)*s,dx=n(-60,60)*s,dz=n(-40,40)*s
   prop('rock',x+dx,-8,z+dz,w,n(4,13)*s,w*.71,pick(rock),a)
  }
 }
 // Keep the same seeded town props after replacing the old box-built bank.
 for(let i=-18;i<=18;i++)if(Math.abs(i*25)>=42)for(let j=0;j<44;j++)r()
 for(const [x,z,s] of [[-188,-175,1.3],[133,-195,1.36],[283,-156,.98],[-289,-141,.85],[-219,114,.65],[211,119,.66]])bank(x,z,s)
 const shores=[]
 northShore({scene,z:WILLOW_NORTH_EXIT*24,box,prop,willows:shores})
 landingLanterns({x:0,z:WILLOW_NORTH_EXIT*24,dir:[0,-1],box,prop})
 landingLanterns({x:WILLOW_WEST_EXIT*24,z:24,dir:[-1,0],box,prop})
 // Beyond the actual crossing, a short timber continuation joins a bank.
 crossingDeck({scene,x:0,z:WILLOW_NORTH_EXIT*24,dir:[0,-1],box,prop,from:-72,to:8})
 crossingDeck({scene,x:WILLOW_WEST_EXIT*24,z:24,dir:[-1,0],box,prop,from:-66,to:78})
 landingBank({scene,x:WILLOW_WEST_EXIT*24,z:24,dir:[-1,0],start:76,box,prop,depth:180,span:312})
 function willow(x,z,s){
  // Preserve all downstream seeded pier and mill variation.
  for(let k=0;k<32;k++){for(let i=0;i<(k%3===1?7:5);i++)r()}
  shores.push([x,z,s])
 }
 for(const [x,z,s] of [[-230,-146,1.24],[223,-144,1.14],[-323,-184,1.03],[322,-178,1.15],[-219,91,.92],[218,105,.82],[-275,77,1.04],[-119,-343,1.2],[99,-344,1.1],[-166,-366,1.03],[169,-365,1.28]])willow(x,z,s)
 function grass(x,z,s){
  for(let i=0;i<15;i++){
   const w=n(.5,1.2)*s
   box(x+n(-8,8)*s,-3.4,z+n(-9,9)*s,w,n(3.9,13.1)*s,w,pick(reed),n(-.4,.4),n(-.39,.37))
   if(i%3===1)prop('rock',x+n(-13,14)*s,-4,z+n(-10,9)*s,n(2,6),n(1,3),n(2,6),pick(rock),n(0,6))
  }
 }
 for(let i=0;i<45;i++){
  const a=i%2?1:-1,x=n(40,257)*a,z=pick([n(-124,-63),n(60,102)])
  if(!path(Math.round(x/24),Math.round(z/24))&&Math.abs(x-149)>16)grass(x,z,n(.66,1.27))
 }
 function crate(x,z,s=1){
  box(x,0,z,12*s,10*s,11*s,pick(wood))
  for(let y=1;y<9;y+=2.4)box(x,y*s,z+5.5*s,12*s,.5*s,.3*s,0x524536)
  for(const a of [-1,1])box(x+a*4.7*s,.2,z+5.75*s,1.2*s,10.2*s,.6*s,0x9e805d)
 }
 function barrel(x,z){
  prop('pole',x,0,z,10,16,10,0x907251)
  for(const y of [3,12])prop('pole',x,y,z,10.6,1.1,10.6,0x51483f)
 }
 for(const [x,z] of [[-176,-24],[-161,-20],[-122,-36],[124,-21],[172,-22],[207,-38],[225,37],[-229,37]]){crate(x,z,n(.7,1.21));if(r()>.5)barrel(x+9,z-6)}
 function boat(x,z,turn){
  const c=Math.cos(turn),s=Math.sin(turn)
  function p(a,b){return [x+a*c-b*s,z+a*s+b*c]}
  const hue=pick(wood)
  for(let i=-6;i<=6;i++){
   const w=21*(1-(Math.abs(i)/7)**1.75),[xx,zz]=p(i*4,0)
   box(xx,-5,zz,4.11,4.0,w,hue,-turn)
   for(const e of [-1,1]){
    const [u,v]=p(i*4,e*w*.46)
    box(u,-.8,v,4.23,1.8,1.6,0x9a7954,-turn)
   }
  }
  for(const i of [-8,7]){
   const [a,b]=p(i,0);box(a,-.45,b,3.4,1.3,17,0xb5956e,-turn)
  }
 }
 boat(-126,89,.14);boat(-223,62,-.10);boat(193,81,.17);boat(84,-107,-.13)
 for(const x of [-230,-136,-60,67,150,238]){
  for(const z of [-55,56]){prop('pole',x,-4,z,6.5,13,6.5,0x554634);prop('pole',x,8,z,7.9,2,7.9,0xa17f5e)}
 }
 // The local wooden mill model and its large, exposed wheel are separate.
 let mill=null
 try{
  mill=(await new GLTFLoader().loadAsync(new URL('./willowbank-mill.glb',import.meta.url).href)).scene
  mill.position.set(108,1.15,-109);mill.scale.setScalar(7.75)
  const seen=new Set()
  mill.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   const a=o.material;if(seen.has(a))return;seen.add(a)
   if(a.name==='glass'){a.emissive.setHex(0xffbe69);a.emissiveIntensity=1.85}
  })
  scene.add(mill)
 }catch(e){
  console.warn('Willowbank mill model unavailable',e)
  box(108,0,-109,83,44,59,0x9b865f)
 }
 // A modest second cottage avoids making this first-act trading stop feel like Act 2.
 const left=-124,bz=-112
 box(left,0,bz,77,34,51,0xc0a384)
 for(const side of [-1,1]){
  box(left+side*21,30,bz,53,5,63,0x775c46,0,-side*.48)
  for(let j=0;j<7;j++)box(left+side*(2+6*j),47-j*3.1,bz,6.5,3.0,65,pick([0x7c6250,0x897059,0x6f594b]),0,-side*.48)
  box(left+side*35,0,bz+26,4.2,34,4,0x604a37)
  box(left+side*20,15,bz+27,10.4,10,2,0xffc273)
 }
 box(left,0,bz+27,14,23,2.4,0x666a54)
 box(left,48,bz,6,4,66,0x5b493a)
 const wheel=new T.Group()
 wheel.position.set(161,24,-79)
 scene.add(wheel)
 const timber=new T.MeshStandardMaterial({color:0x6b523e,roughness:.91})
 const wetOak=new T.MeshStandardMaterial({color:0x866d53,roughness:.84})
 const iron=new T.MeshStandardMaterial({color:0x6c6d62,roughness:.76})
 const rimGeom=new T.TorusGeometry(27.4,2.1,6,34)
 for(const z of [-8,8]){
  const rim=new T.Mesh(rimGeom,wetOak);rim.position.z=z;rim.castShadow=rim.receiveShadow=true;wheel.add(rim)
 }
 const spokeGeo=new T.BoxGeometry(3.2,53.3,3.1),paddleGeo=new T.BoxGeometry(5.6,9.7,19),end=new T.CylinderGeometry(6.6,7.2,18,8)
 for(let i=0;i<8;i++){
  const x=new T.Mesh(spokeGeo,timber);x.rotation.z=Math.PI/8*i;x.castShadow=x.receiveShadow=true;wheel.add(x)
 }
 for(let i=0;i<14;i++){
  const t=i*Math.PI/7
  const p=new T.Mesh(paddleGeo,wetOak);p.position.set(Math.sin(t)*25.5,Math.cos(t)*25.5,0)
  p.rotation.z=-t;p.castShadow=p.receiveShadow=true;wheel.add(p)
 }
 const hub=new T.Mesh(end,iron);hub.rotation.x=Math.PI/2;hub.castShadow=true;wheel.add(hub)
 // West bank clinic and covered market. The north-wing footprints are solid,
 // with a wide approach on the lower porch for conversations.
 function cottage(x,z,scale,roof,plaster,shutter){
  const X=(a)=>x+a*scale,Z=(a)=>z+a*scale
  box(x,-1.1,z,82*scale,4*scale,64*scale,0x70675d)
  box(x,1.9*scale,z,76*scale,36*scale,53*scale,plaster)
  for(const side of [-1,1]){
   box(X(side*20),35*scale,z,50*scale,3*scale,62*scale,roof,0,-side*.52)
   for(let j=0;j<8;j++){
    const dx=3.7+j*4.8
    box(X(side*dx),(50-dx*.56)*scale,z,5.2*scale,1.8*scale,63*scale,roof,0,-side*.51)
   }
   box(X(side*34),.3,Z(27),3*scale,36*scale,4.3*scale,0x62503f)
   box(X(side*22),14*scale,Z(27.5),14*scale,12*scale,1.9*scale,0x533f38)
   box(X(side*22),16*scale,Z(28.6),9.3*scale,8*scale,.57*scale,0xe6ae67)
   box(X(side*22),19*scale,Z(29),.75*scale,5*scale,.9*scale,0x694d3c)
   box(X(side*29),14.3*scale,Z(28.7),2.6*scale,11.3*scale,1.2*scale,shutter)
  }
  box(x,46.8*scale,z,4.6*scale,3*scale,64*scale,0x544137)
  box(x,1.6,Z(27),13*scale,21.4*scale,2.8*scale,shutter)
  for(let j=-2;j<=2;j++)box(X(j*5),22.3*scale,Z(33),4.9*scale,1.35*scale,14*scale,j%2===0?0xbda982:shutter)
  box(x,23.2*scale,Z(28),18*scale,4.4*scale,1.47,0x806246)
 }
 cottage(-514,-199,.91,0x576c66,0x9a9d84,0x5d796b)
 cottage(-418,-200,.91,0x805b45,0xb09973,0x8f604a)
 cottage(520,-181,.98,0x756354,0xafa289,0x6b6652)
 cottage(517,94,.91,0x576f6c,0x9b9073,0x658375)
 function shelter(x,z,w,roof){
  for(const side of [-1,1]){
   box(x+side*w*.43,0,z-9,3.3,28,3.3,0x614937)
   box(x+side*w*.43,0,z+9,3.3,27,3.3,0x614937)
  }
  for(let j=0;j<7;j++){
   const a=x+(j-3)*w/7
   box(a,25,z,w/7,2.2,22,j%2===0?roof:0xbca279,0,.04)
  }
  box(x,4,z-2,w*.68,3,13,0x92734f)
 }
 shelter(-230,356,47,0x74624b)
 shelter(473,397,47,0x5d7c70)
 shelter(-493,52,42,0x8c684f)
 shelter(415,-308,42,0x65746b)
 for(const [x,z] of [[-449,131],[-359,81],[367,270],[412,-142]]){
  const light=new T.PointLight(0xffa955,1850,87)
  light.position.set(x,26,z);scene.add(light)
 }
 // Keep low district fill, windows and mill lighting; only mounted
 // landing lantern models remain visible.
 for(const [x,z,s] of [[-360,140,1],[-441,164,.9],[-371,-91,.95],[-466,-122,.8],[-188,330,.9],[-160,362,.8],[365,287,.82],[445,331,.63],[412,-142,.9],[454,-164,1],[491,134,.88],[538,146,.92],[404,-300,.8]]){
  crate(x,z,s)
  if(r()>.36)barrel(x+n(-9,9),z+11)
 }
 for(const [x,z,a] of [[-465,218,-.14],[-356,285,-.28],[-170,432,.25],[-285,357,.14],[389,421,.25],[470,416,-.21],[570,215,-.28],[365,-356,.19]])boat(x,z,a)
 for(const [x,z,s] of [[-572,-260,1.6],[-483,-267,.91],[-474,246,.84],[-319,283,.79],[-281,425,1.08],[292,385,1.26],[554,337,1.47],[569,-264,1.45],[328,-342,1.02],[621,29,1.25]]){
  bank(x,z,s);willow(x,z,s)
 }
 const {grounded,stats:rootBanks}=groundWillows(scene,shores,path)
 await plant(scene,'river-willow',grounded,{shoreRoots:true})
 for(let j=0;j<120;j++){
  const a=Math.floor(n(-24,24)),b=Math.floor(n(-17,18))
  if(path(a,b)||![[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>path(a+x,b+z)))continue
  if(Math.abs(a)<=2&&b<-8)continue
  const x=(a+n(-.34,.34))*24,z=(b+n(-.34,.34))*24
  grass(x,z,n(.56,1.18))
 }
 const warm=new T.PointLight(0xffac59,1350,64,1.74);warm.position.set(105,24,-74);scene.add(warm)
 return {water,wheel,mill,paddle:flowing,rootBanks}
}
