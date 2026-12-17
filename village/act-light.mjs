// Key, power, sky fill, fill power, fog, shadow tint, shaft strength,
// drifting shade, edge falloff, HDR threshold, reflected water height.
const looks={
  0:[0x99d4ff,1.04,0x9697e4,.89,0x151729,0x778eda,0,0,.85,.66],
  1:[0xffd699,1.78,0x9aaddd,1.01,0x302337,0x8781ab,.085,0,.69,.8],
  2:[0xffd790,3.16,0xa2c6f6,.87,0x758b71,0x628ea4,.31,.63,.74,.94],
  3:[0xffd4a0,3.86,0xbac6ff,.83,0x866357,0x7676a4,.16,.42,.69,.99],
  4:[0xbba4fb,.88,0x90adc6,.88,0x221830,0x9c84ca,0,0,.82,.68],
  clinic:[0xffebce,1.67,0xbdd7f7,1.07,0x544248,0x8294ac,.048,0,.57,.91],
  inn:[0xffb570,1.26,0xb9a2cf,.87,0x39232c,0x987bad,0,0,.77,.76],
  orchard:[0xffdf9d,3.09,0xb1cfe1,.96,0x827758,0x72917d,.29,.63,.73,.91],
  pine:[0xb3e2ff,2.74,0x779cdb,.92,0x284967,0x4f80bf,.26,.55,.74,.91],
  hill:[0xe3faff,3.02,0x89bdf8,1.14,0x557c95,0x6493c7,.16,.29,.69,1.08],
  dig:[0xffc282,2.69,0x9fa4ce,.82,0x624348,0x876a78,.17,.36,.71,.88],
  dug:[0xffdfab,2.91,0xabcbd5,.98,0x80674e,0x79929c,.22,.32,.66,.95],
  pool:[0xffd391,2.52,0x96bbd4,.84,0x54443c,0x90766b,.12,.31,.65,.97],
  king:[0xb7cdac,.52,0x8ca2bf,.66,0x202936,0x63799b,.066,.77,.84,.63],
  bramble:[0xe2edb5,1.99,0x83a2ac,.82,0x243d38,0x4c857b,.23,.75,.83,.78],
  walls:[0xa1b7e6,.58,0x889db8,.73,0x242638,0x647698,.052,.52,.76,.66],
  ruin:[0xffdcad,.81,0x89a2bd,.55,0x252933,0x736482,.056,.16,.83,.74],
  keep:[0xc6d6ff,1.28,0x9398c8,.75,0x292936,0x7076ae,.074,.14,.72,.82],
  court:[0xbad9ff,.75,0x9ab0cc,.57,0x171f34,0x596ea1,.052,.07,.76,.79],
  willow:[0xffbc80,2.67,0xb4a9d6,.89,0x77494d,0x976f8d,.22,.45,.76,.9,-2],
  marsh:[0xc7eac4,2.44,0x78b9c4,.86,0x285451,0x468884,.19,.62,.74,.87,-2],
  sluice:[0x9ccaff,1.94,0x7395c0,.79,0x243e54,0x4776a8,.16,.34,.78,.84,-2],
  running:[0xc0f6ff,2.54,0x91c0db,.93,0x426674,0x608fa6,.21,.36,.72,.92,-2],
  gate:[0x96d1e6,1.81,0x708abc,.81,0x132d43,0x4e73a6,.11,.38,.72,.82,-2],
  ferry:[0xffbc7a,3.04,0x9192ca,.88,0x9a6467,0x946181,.15,.36,.74,.98,-1]
}
export function lightMap(world,id,sun,fill,combat=false){
 const [key,power,sky,ambient,fog,tint,rays,shade,edge,threshold,water=-500]=looks[id]
 sun.color.setHex(key);sun.intensity=power
 fill.color.setHex(sky);fill.intensity=ambient
 if(world.fog)world.fog.color.setHex(fog)
 if(world.background?.isColor)world.background.setHex(fog)
 world.userData.bloomThreshold=threshold
 const rig=world.userData.daylight={id,sun,quality:2,combat,tint,rays,shade,edge,water,extras:[]}
 return rig
}
