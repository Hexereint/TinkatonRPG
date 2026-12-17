import {hammerGlow} from '../../../../village/hammer-glow.mjs'

export function hammerRoad(scene,sun,fill,renderer,id){
 // The hammer is the only portable/local light. The canopy admits a little diffuse daylight.
 for(const lamp of scene.children.filter(o=>o.isPointLight||o.isSpotLight))scene.remove(lamp)
 scene.background.setHex(0x2f383b)
 scene.fog.color.copy(scene.background);scene.fog.density=.00115
 sun.color.setHex(0xe9d9aa)
 sun.intensity=id==='king'?.39:.49
 sun.position.set(-270,535,-131)
 Object.assign(sun.shadow.camera,{left:-510,right:510,top:490,bottom:-465,far:1600})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00020;sun.shadow.normalBias=.30
 fill.color.setHex(0x9eb6c5);fill.groundColor.setHex(0x4c5847)
 fill.intensity=id==='king'?.76:.80
 renderer.shadowMap.needsUpdate=true
 return hammerGlow(scene,id)
}
