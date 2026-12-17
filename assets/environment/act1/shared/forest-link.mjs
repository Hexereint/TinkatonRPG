import * as T from '../../../../village/three.module.min.js'
// Scenery only. Both walkable maps and their boundary cells remain authoritative.
export function forestLink(id,prop,floor,thaw,detailedFir=null,halfWidth=12){
 const west=id==='market',sign=west?-1:1,edge=west?660:halfWidth*24+12
 let seed=1357
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const X=t=>sign*(edge+t),center=t=>-Math.max(0,t)*.32+Math.sin(t*.027)*11
 const c=document.createElement('canvas');c.width=900;c.height=1450
 const ctx=c.getContext('2d')
 const mix=(a,b,k)=>a.map((n,i)=>Math.round(n+(b[i]-n)*k)),sat=x=>Math.max(0,Math.min(1,x))
 for(let i=0;i<900;i+=3){
  const t=(west?900-i:i)*.6-100
  for(let j=0;j<1450;j+=3){
   const z=(j-725)*.6,d=Math.abs(z-center(t))
   const fade=sat((t+(west?65:83)+12*Math.sin(z*.09)+8*Math.cos(z*.17)+11*rand())/(west?48:72))
   const width=41-Math.min(20,t*.073)+5*Math.sin(.07*t)+4*rand()
   const snow=sat((west?(thaw?.06:.32)+t*.004:.48+Math.min(.3,(t+65)*.004)-Math.max(0,t)*.0014)+.14*Math.sin(t*.063+z*.11)+.18*Math.cos(z*.056-t*.113)+.28*rand())
   const edge=sat((d-width+14*rand())/15)
   const mist=sat((snow+edge*.26+rand()*.32-.86)*4)
   const color=mix(mix(west?[145,103,74]:[106,95,97],[57,85,68],edge),[159,189,197],mist)
   const shade=.92+.13*Math.cos(z*.054+t*.04)+.28*rand()-.12*edge
   ctx.fillStyle='rgba('+color.map(v=>Math.round(v*shade)).join(',')+','+fade+')'
   ctx.fillRect(i,j,3,3)
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter
 floor(X(170),0,.12,new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.95}),540,870)
 for(let i=0;i<245;i++){
  const t=-23+rand()*384,x=X(t),side=i%2?1:-1,z=center(t)+side*(43+rand()*42)
  const s=rand()*9+3
  prop('rock',x,0,z,s*1.6,s,s,0x536264,t)
  if(rand()<.66)prop('rock',x,s*.72,z,s*1.36,s*.43,s*.84,0xc5e1e5,t)
  for(let k=0;k<3;k++)prop('pine',x+rand()*13,0,z+rand()*11,3,4+rand()*7,3,k?0x54726c:0xa1bbc7)
 }
 for(let i=0;i<126;i++){
  const t=14+rand()*370,x=X(t),side=i%2?1:-1
  const z=center(t)+side*(side===1?111:78)+side*rand()*237
  const h=(side===1?49:69)+rand()*57,w=h*.52
  if(detailedFir){
   // Leave the path lane clear and keep the distant bank as forest.
   if(i%3!==1)detailedFir(x,z,h/100)
   for(let k=0;k<2;k++)rand()
   continue
  }
  prop('pole',x,0,z,8,h*.76,8,0x493830)
  for(let k=0;k<5;k++){
   const size=w*(1-k*.15),y=h*(.16+k*.15)
   prop('needles',x,y,z,size,h*.44,size,[0x15352f,0x184239,0x244f46,0x325d50,0x466b59][k],t)
   if(k>=2||rand()<.32)prop('firSnow',x-1,y+h*.143,z,size*.75,h*.325,size*.75,k===4?0xb5d6dc:0x689398,t)
  }
 }
}
