// The western Orchard Road continues offscreen as scenery, but only the
// southern bend connects to Cloverbridge. There's no eastern destination.
export function orchardRoadFloor(x,z){
 const center=Math.round(Math.sin(x*.44))
 if(Math.abs(x-7)<=1&&z>=center&&z<=6)return true
 return x>=-12&&x<=7&&Math.abs(z-center)<=2
}
export function orchardRoadScenery(x,z){
 if(x< -12)return x>=-24&&Math.abs(z-Math.round(Math.sin(x*.44)))<=2
 return z>6&&Math.abs(x-7-Math.round((z-6)*.35))<=1
}
export function brambleCameraMouths(crossingCells,path){
 return [-12,12].map((x,index)=>{
  const at=[x,0]
  return {at,index,cells:crossingCells(at,index,path)}
 })
}
