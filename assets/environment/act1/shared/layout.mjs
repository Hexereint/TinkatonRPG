export function generate(seed,kind){
 const cells=new Set()
 let value=seed*997+kind.charCodeAt(0)*13+kind.length*317
 function pick(count){
  value=value*16807%2147483647
  return Math.floor(value/2147483647*count)
 }
 if(kind==='marsh'){
  // Scattered pools in an open rectangle. Keep both perimeter crossings available.
  for(let x=-12;x<=12;x++)for(let z=-6;z<=6;z++)cells.add(x+','+z)
  for(let i=0;i<13;i++){
   const cx=pick(21)-10,cz=pick(9)-4
   const rx=1+pick(2),rz=1+pick(2)
   for(let x=-11;x<=11;x++)for(let z=-5;z<=5;z++){
    if(Math.abs(x)<=3&&Math.abs(z)<=1)continue
    if(((x-cx)/rx)**2+((z-cz)/rz)**2<1.14)cells.delete(x+','+z)
   }
  }
  const reachable=new Set(['-12,0'])
  for(const key of reachable){
   const [x,z]=key.split(',').map(Number)
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const k=(x+a)+','+(z+b)
    if(cells.has(k))reachable.add(k)
   }
  }
  if(!reachable.has('0,0')){
   for(let z=0;z<=6;z++)cells.add('0,'+z)
   for(const key of cells)if(!reachable.has(key)&&!key.startsWith('0,'))cells.delete(key)
   for(let x=-3;x<=3;x++)for(let z=-1;z<=1;z++)cells.add(x+','+z)
   return cells
  }
  return reachable
 }
 function carve(x,z,radius){
  for(let i=x-radius;i<=x+radius;i++)for(let j=z-radius;j<=z+radius;j++){
   if(Math.abs(i)<=12&&Math.abs(j)<=6)cells.add(i+','+j)
  }
 }
 // Existing campaigns used the fixed 17 layout. Preserve its exact cells.
 if(kind==='pine'&&seed!==17){
  const sign=pick(2)?1:-1
  const summit=sign*(2+pick(3)),hollow=-sign*(2+pick(3))
  const bend=pick(5)-2
  const knots=[[-11,0],[-8,0],[-5,summit],[bend,0],[5,hollow],[9,0],[11,0]]
  for(let i=1;i<knots.length;i++){
   const [a,b]=knots[i-1],[x,z]=knots[i]
   for(let u=a;u<=x;u++)carve(u,Math.round(b+(z-b)*(u-a)/(x-a)),1)
  }
  // A second route around one thicket and two connected clearings.
  const side=pick(2)?1:-1,bank=side===1?sign:-sign
  for(let u=0;u<=8;u++)carve(side*u,bank*Math.min(3,u,8-u),1)
  carve(-5,summit,2);carve(5,hollow,2)
  return cells
 }
 const left=-4-pick(5),right=4+pick(5)
 for(let i=-12;i<=12;i++)carve(i,0,1)
 for(const side of [-1,1]){
  const entry=side<0?left:right
  const exit=side*(2+pick(2))
  const height=side*(4+pick(2))
  for(let j=0;j<=Math.abs(height);j++)carve(entry,side*j,1)
  for(let i=Math.min(entry,exit);i<=Math.max(entry,exit);i++)carve(i,height,1)
  for(let j=0;j<=Math.abs(height);j++)carve(exit,side*j,0)
  const spur=-side*(6+pick(4))
  for(let j=0;j<=5;j++)carve(spur,side*j,1)
  carve(spur,side*4,2)
  if(pick(2))for(let i=-2;i<=2;i++)carve(spur+i,side*4,1)
 }
 return cells
}