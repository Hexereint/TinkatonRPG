// Find the contiguous walkable cross-section of an authored map mouth.
export function crossingCells(at,index,floor,maxRadius=8){
 if(!floor(...at))return []
 const axis=index<2?1:0,cells=[at]
 for(const sign of [-1,1])for(let step=1;step<=maxRadius;step++){
  const cell=[...at];cell[axis]+=sign*step
  if(!floor(...cell))break
  if(sign<0)cells.unshift(cell)
  else cells.push(cell)
 }
 return cells
}
