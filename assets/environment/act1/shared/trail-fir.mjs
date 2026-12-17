import * as T from '../../../../village/three.module.min.js'

// Spruce with open whorls rather than nested cones. Pixel needles and the
// snow resting on upper boughs use depth-tested, shadow-casting cutouts.
export function plantTrailFirs(scene, sites){
 if(!sites.length)return
 const bits=(snow)=>{
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=16
  const g=canvas.getContext('2d')
  for(let x=0;x<32;x++){
   const w=Math.max(1,Math.floor(6*(1-x/34))-(snow?2:0))
   for(let z=-w;z<=w;z++){
    const tooth=(x+Math.abs(z)*2)%5
    if(Math.abs(z)===w&&tooth>1||Math.abs(z)>2&&tooth===4)continue
    const pal=snow?['#91b4b9','#b5cfd4','#dde9e9','#edf1e9']:['#52605b','#77817a','#a0aaa0','#cbd1bd']
    g.fillStyle=pal[Math.min(3,(x*17+(z+12)*23+x*z*3+72)%4)]
    g.fillRect(x,z+8,1,1)
   }
  }
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.magFilter=T.NearestFilter
  return t
 }
 const inst=new T.Object3D(),bark=new T.Color(),axis=new T.Vector3(0,1,0)
 const woodMat=new T.MeshStandardMaterial({color:0x735345,roughness:1,flatShading:true})
 const gl=new T.Color(),air=new T.Vector3()
 const rods=[]
 function limb(a,b,w){
  const first=new T.Vector3(...a),last=new T.Vector3(...b)
  air.subVectors(last,first)
  inst.position.copy(first).lerp(last,.5)
  inst.quaternion.setFromUnitVectors(axis,air.clone().normalize())
  inst.scale.set(w,air.length(),w)
  inst.updateMatrix()
  rods.push(inst.matrix.clone())
 }
 const foliage=[],caps=[]
 const data=()=>({pos:[],uv:[],col:[]})
 const pitch=.17
 function card(points,hue,list){
  const target=list[0]??(list[0]=data())
  gl.setHex(hue)
  for(const i of [0,1,2,0,2,3]){
   target.pos.push(...points[i])
   target.uv.push(i===0||i===3?0:1,i===0||i===1?0:1)
   target.col.push(gl.r,gl.g,gl.b)
  }
 }
 for(let i=0;i<7;i++){
  const a=i*.8976
  limb([0,2,0],[Math.cos(a)*7,.2,Math.sin(a)*7],1.25)
 }
 limb([0,0,0],[-.5,38,.5],3.7);limb([-.5,37,.5],[.7,74,-.8],2.6);limb([.7,73,-.8],[0,99,0],1.2)
 for(let y=0;y<7;y++){
  const h=18+y*11.3,spread=29-y*3.65,n=y>3?5:7
  for(let j=0;j<n;j++){
   const angle=j*6.283185/n+y*.68+.16*Math.sin(y*17+j*9)
   const L=spread*(.84+.26*Math.sin(y*4+j*13)**2)
   const cx=Math.cos(angle),cz=Math.sin(angle),px=-cz,pz=cx
   const point=(along,side,level)=>[cx*along+px*side,h+level,cz*along+pz*side]
   limb(point(1,0,0),point(L*.79,0,-L*.24),Math.max(.38,1.15-y*.12))
   for(let k=0;k<3;k++){
    const root=L*(.07+k*.18),end=L*(.72+k*.14)
    const width=L*(.23-k*.035),s=k%2?1:-1
    const A=point(root,-s*width*.52,-root*.16)
    const B=point(end,s*width*.35,-end*.27)
    const C=point(end,s*width*.34,-end*.27+2)
    const D=point(root,s*width,-root*.2+L*pitch)
    card([A,B,C,D],k%2?0x426d60:0x385b51,foliage)
    // A second thin upturned spray gives a textured side profile between tiers.
    card([point(root,.5,-root*.28),point(end,s*width*.29,-end*.24-2),
      point(end,s*width*.29,-end*.24+2),point(root,.7,-root*.25+L*.26)],k%2?0x527768:0x274b43,foliage)
    if(k<2||y>2){
     const cover=y>3?0xb8d6db:(j+k+y)%3?0x9dbfc5:0x749d9f
     card([point(root+1,-s*width*.24,-root*.16+1.4),point(end*.96,s*width*.30,-end*.27+2.5),
      point(end*.96,s*width*.28,-end*.27+3.3),point(root+1,s*width*.80,-root*.2+L*pitch+1.4)],cover,caps)
    }
   }
  }
 }
 const matrix=new T.Matrix4(),local=new T.Matrix4(),v=new T.Vector3()
 const siteMatrix=([x,z,s],i)=>{
  matrix.makeRotationY(i*2.399963)
  matrix.scale(v.set(s*(.88+i%4*.055),s,s*(.9+i%3*.07)))
  return matrix.setPosition(x,0,z)
 }
 const wood=new T.InstancedMesh(new T.CylinderGeometry(.48,1,1,6),woodMat,sites.length*rods.length)
 wood.name='Frostwood spruce • textured trunk and branches'
 for(let i=0;i<sites.length;i++){
  const m=siteMatrix(sites[i],i)
  for(let j=0;j<rods.length;j++)wood.setMatrixAt(i*rods.length+j,local.multiplyMatrices(m,rods[j]))
  bark.setRGB(.76+.08*(i%3),.88+.04*(i%3),.91+.04*(i%3))
  for(let j=0;j<rods.length;j++)wood.setColorAt(i*rods.length+j,bark)
 }
 scene.add(wood)
 wood.castShadow=wood.receiveShadow=true
 for(const [list,snow] of [[foliage,false],[caps,true]]){
  const b=list[0]
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(b.col,3))
  g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({map:bits(snow),vertexColors:true,side:T.DoubleSide,alphaTest:.52,roughness:1})
  // Spatial bins keep off-camera geometry from being drawn as one huge forest.
  const bins=new Map()
  sites.forEach(([x,z],i)=>{
   const key=Math.floor(x/185)+','+Math.floor(z/163)
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(i)
  })
  for(const ids of bins.values()){
   const batch=new T.InstancedMesh(g,mat,ids.length)
   batch.name=snow?'Frostwood spruce • snow lace':'Frostwood spruce • needle sprays'
   ids.forEach((i,j)=>batch.setMatrixAt(j,siteMatrix(sites[i],i)))
   batch.castShadow=batch.receiveShadow=true
   scene.add(batch)
  }
 }
}
