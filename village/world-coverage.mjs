import * as T from './three.module.min.js'

// Visual coverage only. The route and collision grid never consult this module.
export function cameraFootprint(pitch,distance,{fov=29,aspect=16/9,ground=0}={}){
 const half=Math.tan(fov*Math.PI/360),s=Math.sin(pitch),c=Math.cos(pitch)
 const corners=[]
 for(const y of [-half,half])for(const x of [-half*aspect,half*aspect]){
  const q=(distance*s-ground)/(s-y*c)
  corners.push([x*q,distance*c+q*(-c-y*s)])
 }
 return {x:Math.max(...corners.map(p=>Math.abs(p[0]))),north:Math.min(...corners.map(p=>p[1])),south:Math.max(...corners.map(p=>p[1]))}
}
export function centeredGround({halfX,halfZ,pitch,distance,focusOffset=0,ground=-2,minWidth=0,minDepth=0,margin=88}){
 const f=cameraFootprint(pitch,distance,{ground})
 const w=2*(halfX+f.x+margin),d=2*(halfZ+Math.max(focusOffset-f.north,f.south-focusOffset)+margin)
 const snap=n=>Math.ceil(n/24)*24
 return {width:snap(Math.max(w,minWidth)),depth:snap(Math.max(d,minDepth))}
}
export function worldGround(mesh,w,d,sourceWidth,sourceDepth){
 // Keep texel size and phase independent of coverage; shared maps stay unchanged.
 const geometry=new T.PlaneGeometry(w,d)
 const uv=geometry.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-.5)*w/sourceWidth+.5,(uv.getY(i)-.5)*d/sourceDepth+.5)
 mesh.geometry=geometry;mesh.scale.set(1,1,1)
 return mesh
}
const ramp=t=>t*t*(3-2*t)
export function terrainSkirt(surface,{west=240,east=240,north=192,south=192,relief=14}={}){
 // Keep every old vertex and UV. Append rings joined at the identical boundary.
 const geo=surface.geometry,{widthSegments:n,heightSegments:m}=geo.parameters
 const p=geo.getAttribute('position'),u=geo.getAttribute('uv'),stride=n+1
 const ring=[]
 for(let i=0;i<n;i++)ring.push([i,0,-1])
 for(let j=0;j<m;j++)ring.push([n,j,1])
 for(let i=n;i>0;i--)ring.push([i,m,1])
 for(let j=m;j>0;j--)ring.push([0,j,-1])
 const x0=p.getX(0),x1=p.getX(n),z0=p.getZ(0),z1=p.getZ(m*stride)
 const positions=[],uv=[],indices=[]
 for(const o of [0,.10,.29,.56,1]){
  for(const [i,j] of ring){
   const k=j*stride+i,ix=Math.max(1,Math.min(n-1,i)),iz=Math.max(1,Math.min(m-1,j))
   const neighbor=iz*stride+ix,x=p.getX(k),z=p.getZ(k)
   const dx=o*(-west+(west+east)*(x-x0)/(x1-x0)),dz=o*(-north+(north+south)*(z-z0)/(z1-z0))
   const bx=x-p.getX(neighbor),bz=z-p.getZ(neighbor),len=Math.hypot(bx,bz)
   const rise=T.MathUtils.clamp((p.getY(k)-p.getY(neighbor))/len,-.49,.49)
   const next=p.getY(k)+rise*Math.min(32,Math.hypot(dx,dz))+ramp(o)*relief*(.42+.44*Math.sin(x*.022+z*.011))
   const uu=u.getX(k)+(bx?(u.getX(k)-u.getX(neighbor))*dx/bx:dx/(x1-x0))
   const vv=u.getY(k)+(bz?(u.getY(k)-u.getY(neighbor))*dz/bz:-dz/(z1-z0))
   positions.push(x+dx,next,z+dz);uv.push(uu,vv)
  }
 }
 for(let j=0;j<4;j++)for(let i=0;i<ring.length;i++){
  const a=j*ring.length+i,b=j*ring.length+(i+1)%ring.length,c=a+ring.length,d=b+ring.length
  indices.push(a,b,c,b,d,c)
 }
 const edge=new T.BufferGeometry()
 edge.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 edge.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 edge.setIndex(indices);edge.computeVertexNormals()
 const mesh=new T.Mesh(edge,surface.material)
 mesh.position.copy(surface.position);mesh.rotation.copy(surface.rotation);mesh.scale.copy(surface.scale)
 mesh.name='Continuous terrain beyond playable bounds'
 mesh.receiveShadow=true
 return mesh
}

// Keep the camera's tracking point inside the transition. This never adjusts a
// player tile, doorway, or light. The remaining axis follows normally.
export function holdCameraAtCrossing(x,z,openCrossings=[],tile=24,lockLane=false){
 const out=[x,z]
 for(const {at,index,cells} of openCrossings){
  if(!Number.isInteger(index)||index<0||index>3)continue
  const axis=index<2?0:1,across=1-axis,sign=index%2===0?1:-1
  const inward=sign*(out[axis]-at[axis]*tile)
  if(inward>=3.5*tile||inward<-.5*tile)continue
  const width=(cells?.length?cells:[at]).map(p=>p[across]*tile)
  const here=across===0?x:z
  const gap=Math.max(0,Math.min(...width)-tile/2-here,here-Math.max(...width)-tile/2)
  if(gap>=2*tile)continue
  const t=T.MathUtils.clamp((inward/tile-2)/1.5,0,1)
  const target=(2+1.5*t*t*(2-t))*tile
  const acrossWeight=1-ramp(gap/(2*tile))
  out[axis]+=sign*(target-inward)*acrossWeight
  // Bramblewood's lane bends toward its mouth. Stop the lateral drift too,
  // easing onto the shared doorway centre before entering the final two cells.
  if(lockLane){
   const mid=(Math.min(...width)+Math.max(...width))/2
   out[across]+=(mid-out[across])*(1-ramp(t))*acrossWeight
  }
 }
 return out
}
