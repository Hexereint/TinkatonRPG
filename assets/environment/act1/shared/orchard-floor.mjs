// Keep visual rows intact, but only solid buildings and tree trunks reserve cells.
export const orchardFarms=[[-16,-17],[9,-19],[19,12],[-11,18]]
export const orchardGroves=[]
for(const row of [-23,-18,-13,-8,-4,5,10,15,21,25]){
 for(const col of [-24,-20,-16,-12,-8,-4,4,8,12,16,20,24]){
  if(Math.abs(col)<=10&&Math.abs(row)<10)continue
  if(orchardFarms.some(([a,b])=>Math.abs(col-a)<=4&&Math.abs(row-b)<=4))continue
  orchardGroves.push([col,row])
 }
}
export const isOrchardTree=(x,z)=>Math.abs(x*3+z*7)%5===0
const inVillage=(x,z)=>Math.abs(x)<=27&&Math.abs(z)<=27
const farmhouse=(x,z)=>orchardFarms.some(([u,v])=>Math.abs(x-u)<=2&&Math.abs(z-v)<=2)
export function orchardFloor(x,z){
 if(!inVillage(x,z)||farmhouse(x,z))return false
 // Actual shop bodies, not the wide strip that used to cover their crates.
 if(z>=-7&&z<=-5&&Math.abs(x)>=5&&Math.abs(x)<=8)return false
 return !orchardGroves.some(([u,v])=>u===x&&v===z&&isOrchardTree(u,v))
}
export function orchardPaintLane(x,z){
 const a=Math.abs(x)
 if(!inVillage(x,z)||farmhouse(x,z))return false
 if(z>=-8&&z<=-3&&a>=2&&a<=9)return false
 if((z===4||z===5)&&a>=2&&a<=10)return false
 return !orchardGroves.some(([u,v])=>Math.abs(x-u)<=1&&Math.abs(z-v)<=1)
}
