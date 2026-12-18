// A wide but deliberately fragmented village, organized around navigable canals.
export const WILLOW_HALF_WIDTH=31,WILLOW_HALF_DEPTH=20,WILLOW_NORTH_EXIT=-17,WILLOW_WEST_EXIT=-31
export const willowStations={
 Buizel:{tile:[-14,9],place:'Ferry landing'},
 Bibarel:{tile:[16,-10],place:'Mill supply pier'},
 Wooper:{tile:[15,15],place:'Fishing dock'},
 Whiscash:{tile:[-4,16],place:'South dock'},
 Marill:{tile:[-19,3],place:'Riverside homes'},
 Poliwag:{tile:[18,7],place:'East bank'},
 Ducklett:{tile:[21,0],place:'Mill yard'},
 Ludicolo:{tile:[-21,-1],place:'Inn'},

 Floatzel:{tile:[-17,7],place:'Ferry dock'},
 Quagsire:{tile:[-7,14],place:'South fishing dock'},
 Lanturn:{tile:[-16,-4],place:'West market'},
 Indeedee:{tile:[-21,-5],place:'West clinic'},
 Drednaw:{tile:[17,-5],place:'East mill yard'},
 Lotad:{tile:[-4,3],place:'Common'},
 Pelipper:{tile:[5,-1],place:'Post'},
 Barboach:{tile:[17,13],place:'East fishing landing'}
}
const inside=(x,z,a,b,c,d)=>x>=a&&x<=b&&z>=c&&z<=d
export function willowDistrict(x,z){
 if(inside(x,z,-7,7,-2,5))return 'Common'
 if(inside(x,z,-1,1,WILLOW_NORTH_EXIT,-3))return 'North bridge'
 if(inside(x,z,-1,1,6,15))return 'South bridge'
 if(inside(x,z,WILLOW_WEST_EXIT,-24,0,2))return 'Willowbank Road landing'
 if(inside(x,z,-15,-8,0,2))return 'West bridge'
 if(inside(x,z,8,15,0,2))return 'East bridge'
 if(inside(x,z,-23,-14,-9,8)&&!(x<-21&&(z<-7||z>6)))return z>4?'Ferry dock':'West bank'
 if(inside(x,z,14,23,-10,10)&&!(x>21&&(z<-8||z>8)))return 'East mill yard'
 if(inside(x,z,-10,-2,11,17)&&!(x<-8&&z>15))return 'South fishing dock'
 if(inside(x,z,13,21,11,16)&&!(x>19&&z>14))return 'East fishing landing'
 if(inside(x,z,-16,-14,7,11)||inside(x,z,-18,-11,9,11))return 'Ferry dock'
 if(inside(x,z,15,17,-14,-9))return 'Mill supply pier'
 if(inside(x,z,6,8,-8,-2))return 'Mill spur'
 return null
}
export const willowPath=(x,z)=>Boolean(willowDistrict(x,z))
export function willowFootprints(){
 const cells=[]
 for(const [a,b,c,d] of [[-23,-20,-9,-7],[-20,-17,-9,-7],[20,23,-9,-6],[20,23,3,5],[16,18,-13,-12],[4,6,-6,-4]]){
  for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)if(willowPath(x,z))cells.push([x,z])
 }
 return cells
}
