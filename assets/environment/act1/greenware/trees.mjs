import * as T from '../../../../village/three.module.min.js'
import {GLTFLoader} from './loaders/GLTFLoader.js'

// Pixel stamps in UV space. The long willow strips stretch the same design into sprays.
function stamp(wood){
 const c=document.createElement('canvas');c.width=c.height=16
 const ctx=c.getContext('2d')
 const pattern=[
 '      aa   b    ',
 '  c  aab  bb  c ',
 '  bb  b  cca cc ',
 ' c bbaaa cca a  ',
 ' bb aacbaaaabb c',
 '   caacbb  abbcc',
 ' abbcaaaabcca b ',
 '  abbaaccaabba  ',
 'ccaaabbbaaaaa cc',
 ' c aabbaa  bacc ',
 ' bbaa daabbba a ',
 '  ddaad aab  bb ',
 ' aa d abbdaac   ',
 '  a   aa  aac b ',
 '    b  d  a     ',
 '       a        ']
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const v=wood?('aadabaaaadacabae'[(x+Math.floor(Math.sin(x+y*.42)))&15]):pattern[y][x]
  if(v===' ')continue
  ctx.fillStyle=({a:'#d4d4d4',b:'#eeeeea',c:'#ffffef',d:'#98969a',e:'#bcbaba'})[v]
  ctx.fillRect(x,y,1,1)
 }
 const tex=new T.CanvasTexture(c)
 tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
export async function plant(scene,model,sites,options={}){
 const root=(await new GLTFLoader().loadAsync(new URL('./'+model+'.glb',import.meta.url).href)).scene
 root.updateMatrixWorld(true)
 const mats=sites.map(([x,z,s,y=0],i)=>new T.Matrix4().makeRotationY(i*2.399).scale(new T.Vector3(10*s,10*s,10*s)).setPosition(x,y,z))
 const buckets=Array.from({length:3},()=>({position:[],uv:[],color:[]}))
 root.traverse(o=>{
  if(!o.isMesh)return
  const tone=Number(o.material.name.slice(4)),leaf=tone>=3&&tone<=7
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry
  g.applyMatrix4(o.matrixWorld)
  const a=g.attributes,v=new T.Vector3(),q=new T.Vector3()
  const color=o.material.color.clone().multiplyScalar(leaf?1.38:1.16)
  for(let j=0;j<a.position.count;j+=3){
   // The new shore rig supplies its own bent roots; keep the original crown,
   // trunk, fork and bark above the old straight radial support rods.
   if(options.shoreRoots&&!leaf){
    let highest=-Infinity,outer=0
    for(let k=j;k<j+3;k++){
     v.fromBufferAttribute(a.position,k)
     highest=Math.max(highest,v.y);outer=Math.max(outer,Math.hypot(v.x,v.z))
    }
    if(highest<1.66&&outer>.59)continue
   }
   let longest=0
   if(leaf)for(let k=0;k<3;k++)longest=Math.max(longest,v.fromBufferAttribute(a.position,j+k).distanceTo(q.fromBufferAttribute(a.position,j+(k+1)%3)))
   const b=buckets[leaf?(longest<1.15?2:1):0]
   for(let k=j;k<j+3;k++){
    v.fromBufferAttribute(a.position,k)
    b.position.push(v.x,v.y,v.z)
    b.color.push(color.r,color.g,color.b)
    if(leaf)b.uv.push(a.uv.getX(k),a.uv.getY(k))
    else b.uv.push((v.x+v.z*.57)*.75,v.y*.31)
   }
  }
 })
 const materials=[true,false].map(wood=>new T.MeshStandardMaterial({map:stamp(wood),vertexColors:true,roughness:1,flatShading:true,side:wood?T.FrontSide:T.DoubleSide,alphaTest:wood?0:.5}))
 buckets.forEach((b,index)=>{
  if(!b.position.length)return
  const geom=new T.BufferGeometry()
  for(const key of Object.keys(b))geom.setAttribute(key,new T.Float32BufferAttribute(b[key],key==='uv'?2:3))
  geom.computeVertexNormals()
  const batch=new T.InstancedMesh(geom,materials[+!!index],mats.length)
  batch.name=model+[' limbs',' canopy',' fine sprays'][index]
  batch.receiveShadow=batch.castShadow=true
  function fill(x,z){
   let count=0
   mats.forEach((m,i)=>{
    if(index===2&&Math.hypot(sites[i][0]-x,sites[i][1]-z)>407)return
    batch.setMatrixAt(count,m)
    batch.setColorAt(count++,new T.Color().setRGB(.92+.06*(i%3),.96+.035*(i%4),.92+.07*(i%3)))
   })
   batch.count=count
   batch.instanceMatrix.needsUpdate=true
   if(batch.instanceColor)batch.instanceColor.needsUpdate=true
   batch.boundingSphere=null
  }
  fill(0,0)
  if(index===2){
   let px=0,pz=0
   scene.userData.treeFocus=({x,z})=>{
    if(Math.hypot(px-x,pz-z)>22){fill(x,z);px=x;pz=z}
   }
  }
  scene.add(batch)
 })
 // Grounded trees use the real bank and root shadows, not a disk over water.
 if(options.shoreRoots||options.contactShadow===false)return
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'#201729b0');g.addColorStop(.45,'#18152752');g.addColorStop(1,'#17142800')
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true}),sites.length)
 sites.forEach(([x,z,s],i)=>shade.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).scale(new T.Vector3(58*s,39*s,1)).setPosition(x,.45,z)))
 scene.add(shade)
}
