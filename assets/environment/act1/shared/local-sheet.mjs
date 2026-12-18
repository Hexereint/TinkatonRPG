// Resolve an authored sheet even when AnimData references a shared action.
export function resolveSheet(xml,action){
 const animations=new Map([...xml.querySelectorAll('Anim')].map(node=>[node.querySelector('Name')?.textContent.trim(),node]))
 const visited=new Set()
 while(action&&!visited.has(action)){
  visited.add(action)
  const anim=animations.get(action)
  if(!anim)return null
  const alias=anim.querySelector('CopyOf')?.textContent.trim()
  if(alias){action=alias;continue}
  const w=Number(anim.querySelector('FrameWidth')?.textContent)
  const h=Number(anim.querySelector('FrameHeight')?.textContent)
  if(!/^[a-zA-Z0-9_-]+$/.test(action)||![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=1024))return null
  return {action,w,h}
 }
 return null
}
export async function localSheet(name,loader){
 const folder=globalThis.AegislashLook?.directory(name)??name
 const root='assets/'+folder.split('/').map(encodeURIComponent).join('/')+'/sprite/'
 const response=await fetch(root+'AnimData.xml')
 if(!response.ok)return null
 const xml=new DOMParser().parseFromString(await response.text(),'application/xml')
 const entry=resolveSheet(xml,'Idle')||resolveSheet(xml,'Walk')
 if(!entry)return null
 const {action,w,h}=entry
 const texture=await loader.loadAsync(root+action+'-Anim.png')
 const image=texture.image
 if(image.width%w||image.height%h){texture.dispose();return null}
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0,w,h,0,0,w,h)
 const pixels=ctx.getImageData(0,0,w,h).data
 let top=h,feet=0,left=w,right=0
 for(let i=0;i<w*h;i++)if(pixels[i*4+3]>=90){
  const x=i%w,y=Math.floor(i/w)
  top=Math.min(top,y);feet=Math.max(feet,y+1)
  left=Math.min(left,x);right=Math.max(right,x+1)
 }
 if(!feet){texture.dispose();return null}
 const scale=Math.min(1.5,39/(right-left),38/(feet-top))
 return {texture,frame:[w,h,feet,scale]}
}
