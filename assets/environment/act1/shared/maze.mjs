const entry=4,exit=11
const doors=[...Array(16).keys()].flatMap(i=>[
 ...(i%4<3?[[i,i+1]]:[]),...(i<12?[[i,i+4]]:[])])
const neighbor=i=>doors.filter(e=>e.includes(i)).map(e=>e[0]===i?e[1]:e[0])
const adj=edges=>Array.from({length:16},(_,i)=>edges.filter(e=>e.includes(i)).map(e=>e[0]===i?e[1]:e[0]))
function distances(graph,spawn){
 const values=new Map([[spawn,0]])
 for(const [i,n] of values)for(const j of graph[i])if(!values.has(j))values.set(j,n+1)
 return values
}
function shuffle(a,roll){
 for(let i=a.length-1;i>0;i--){const j=roll(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function labyrinth({roll,carve,link,id,w,exits}){
 let tree=null,score=-Infinity
 // Generate several spanning trees and favour a long crossing with side branches.
 for(let attempt=0;attempt<16;attempt++){
  const start=roll(16),visited=new Set([start]),stack=[start],edges=[]
  while(stack.length){
   const from=stack.at(-1),next=neighbor(from).filter(j=>!visited.has(j))
   if(!next.length){stack.pop();continue}
   const to=next[roll(next.length)]
   edges.push([from,to]);visited.add(to);stack.push(to)
  }
  const graph=adj(edges),distance=distances(graph,entry).get(exit)
  const leaves=graph.filter((ns,j)=>ns.length===1&&j!==entry&&j!==exit).length
  const rating=Math.min(distance,11)*3+leaves*4
  if(distance>=8&&rating>score){tree=edges;score=rating}
 }
 // Bent fallback, with off-route branches and a long crossing.
 tree??=[[4,0],[0,1],[1,2],[2,3],[3,7],[7,6],[6,5],[5,9],[9,10],[10,11],[4,8],[8,12],[9,13],[10,14],[11,15]]
 let graph=adj(tree)
 for(const [a,b] of shuffle([...doors],roll)){
  if(tree.length>=17)break
  if(graph[a].includes(b)||distances(graph,a).get(b)<4)continue
  const next=adj([...tree,[a,b]])
  if(distances(next,entry).get(exit)<8||next.filter((ns,j)=>ns.length===1&&j!==entry&&j!==exit).length<2)continue
  tree.push([a,b]);graph=next
 }
 const marsh=id==='marsh',spread=marsh?22:20,middle=marsh?8:7
 const room=[...Array(16).keys()].map(i=>[
  [-spread,-middle,middle,spread][i%4]+roll(3)-1,
  [-spread,-middle,middle,spread][i>>2]+roll(3)-1
 ])
 const dist=distances(graph,entry)
 const byFar=(a,b)=>dist.get(b)-dist.get(a)
 let leaves=room.map((_,i)=>i).filter(i=>i!==entry&&i!==exit&&graph[i].length===1).sort(byFar)
 if(leaves.length<2)leaves=[...leaves,...room.map((_,i)=>i).filter(i=>i!==entry&&i!==exit&&!leaves.includes(i)).sort(byFar)]
 const cacheNodes=leaves.slice(0,2)
 const battleNodes=[exit]
 // Optional patrols are spaced by graph rooms; caches occupy different side rooms.
 const options=shuffle(room.map((_,i)=>i).filter(i=>i!==entry&&i!==exit&&!cacheNodes.includes(i)),roll)
 while(battleNodes.length<(marsh?4:5)){
  options.sort((a,b)=>{
   const spacing=i=>Math.min(...battleNodes.map(j=>distances(graph,j).get(i)))
   return spacing(b)-spacing(a)
  })
  battleNodes.push(options.shift())
 }
 for(const [i,[x,z]] of room.entries()){
  const battle=battleNodes.includes(i)
  const min=marsh?5:battle?4:3
  carve(x,z,min+roll(2),min+roll(2),marsh)
 }
 for(const [a,b] of tree){
  const [ax,az]=room[a],[bx,bz]=room[b]
  const jitter=marsh?roll(5)-2:roll(3)-1
  if(a>>2===b>>2){
   const x=Math.round((ax+bx)/2)+jitter
   link([[ax,az],[x,az],[x,bz],[bx,bz]],1)
  }else{
   const z=Math.round((az+bz)/2)+jitter
   link([[ax,az],[ax,z],[bx,z],[bx,bz]],1)
  }
 }
 for(const [i,n] of [entry,exit].entries()){
  const [x,z]=room[n],sign=i===0?-1:1,bend=sign*(w-4)
  link([exits[i],[bend,0],[bend,z],[x,z]],1)
 }
 return {centers:battleNodes.map(i=>room[i]),caches:cacheNodes.map(i=>room[i]),roomCount:room.length,doorCount:tree.length,graphLength:dist.get(exit),graph,cacheNodes,battleNodes}
}
