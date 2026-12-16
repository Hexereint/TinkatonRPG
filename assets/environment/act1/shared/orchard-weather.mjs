import * as T from '../../../../village/three.module.min.js'
export function winter(ctx,prop,scene,thawed){
 let seed=157
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<1900;i++){
  const x=rand()*640,z=1100+(rand()-.5)*730,dy=Math.abs(z-1100)
  const t=(1-x/640)**1.65*Math.min(1,(dy+5)/82)*(thawed?.09:1)
  if(rand()>t)continue
  const r=4+rand()*39
  ctx.fillStyle=rand()<.6?'#aecfd9a8':'#e3f6ff9c'
  for(let j=0;j<8;j++)ctx.fillRect(x+(rand()-.5)*r,z+(rand()-.5)*r,r*rand(),r*rand()*.48)
  if(dy>55&&rand()<.28){
   const a=.6*x-660,b=.6*z-660
   for(let j=0;j<5;j++)prop('pine',a+rand()*10,0,b+rand()*7,2,3+rand()*6,2,0xc2e4eb)
  }
 }
 for(const side of [-1,1]){
  if(!thawed)prop('box',-605,56,side*67.16,8,2,8,0xd4f4fa)
  const light=new T.PointLight(0x9bdcff,thawed?850:3450,210,1.78)
  light.position.set(-616,86,side*62);scene.add(light)
 }
}
export function channel(floor,materials,flow){
 const c=document.createElement('canvas');c.width=1044;c.height=32
 const ctx=c.getContext('2d')
 let seed=1331
 function pick(){return (seed=seed*16807%2147483647)/2147483647}
 for(let i=0;i<c.width;i+=3){
  const k=Math.floor(1.5*Math.sin(i*.048)+pick()*2)
  for(const [a,b,t] of [[0,32,'#624d33'],[1,30,'#90764b'],[3,26,'#443829'],[5,22,'#253637'],[8,17,flow?'#234650':'#53787c'],[12,10,flow?'#356368':'#71979a'],[22,2,'#314746'],[27,2,'#c29862']]){
   ctx.fillStyle=t;ctx.fillRect(i,a+k,3,b)
  }
  ctx.fillStyle=pick()>.55?'#5a6a3a':'#948856';ctx.fillRect(i,0,4,3+pick()*5)
  if(pick()<.21){ctx.fillStyle=flow?'#7cb5b1':'#bfd8d2';ctx.fillRect(i,12+pick()*8,3+pick()*7,1.55)}
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshStandardMaterial({map,roughness:.67})
 const current=new T.MeshStandardMaterial({color:0x38696e,roughness:.27})
 const sheen=new T.MeshBasicMaterial({color:0xb0ddd7,transparent:true,opacity:.36,depthWrite:false})
 const strips=[]
 for(const side of [-1,1])for(const row of [-10,8,18]){
  const z=row*24+11
  floor(side*292,z,.24,mat,522,15)
  if(flow)for(let i=0;i<14;i++)strips.push([floor(side*292,z+pick()*4-2,.34,sheen,2+pick()*7,.65),side,pick()*519])
  for(let i=2;i<23;i+=3)floor(side*i*24,z,.55,materials[2],13,16)
 }
 return {current,update(t){for(const [obj,side,start] of strips)obj.position.x=side*(34+(start+t*11)%515)}}
}
