// Seeded east-to-west galleries. The northern breach is story-owned.
import {buildDungeon,seededRoll} from './layout.mjs'
const galleryTables=[
 [['Aron','Durant'],['Aron','Carbink']],      // ore and rubble
 [['Mudkip','Barboach'],['Wooper','Poliwag']], // seepage
 [['Marshtomp','Lairon'],['Marshtomp','Whiscash']] // deeper mud face
]
function galleryPair(seed,index){
 // Independent hash: changing species never changes a saved map's geometry.
 let v=(seed^Math.imul(index+1,0x9e3779b9))>>>0
 v=Math.imul(v^(v>>>16),0x21f0aaad);v=Math.imul(v^(v>>>15),0x735a2d97)
 return [...galleryTables[index][(v^(v>>>15))&1]]
}
export function excavation(seed,open){
 const field=buildDungeon(seed,'dig',open),roll=seededRoll(seed,0xef7313)
 return {...field,groups:field.centers.map(([x,z],i)=>{
  const names=galleryPair(seed,i)
  return {x,z,names:roll(2)?names.reverse():names}
 })}
}
