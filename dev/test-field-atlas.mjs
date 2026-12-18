import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
const source=p=>readFile(new URL('../'+p,import.meta.url),'utf8')
test('Field Atlas has the approved 20 places, real map connectors, and spoiler-free arena labels',async()=>{
 const src=await source('story/world-atlas-data.js')
 const v=runInNewContext(src+'\n;({places:WorldAtlasPlaces,roads:WorldAtlasRoutes})')
 assert.equal(Object.keys(v.places).length,20)
 assert.deepEqual(Array.from(['pool','court','gate'],id=>v.places[id][2]),['Mudslide Basin','Throne Room','Tidal Gate'])
 assert.doesNotMatch(src,/Swampert|Bisharp|Dhelmise/i)
 assert.ok(v.roads.some(e=>e.join(':')==='hub:king')&&v.roads.some(e=>e.join(':')==='hub:orchard'))
 assert.ok(v.roads.every(([a,b])=>v.places[a]&&v.places[b]))
 const graph=(await source('story/adventure.js')).match(/const roadsGraph=(\{[\s\S]*?\n \})/)[1]
 const actual=runInNewContext('('+graph+')')
 for(const [a,b] of v.roads){
  const home=(x)=>x==='hub'?'home':x
  if(a==='mine'||a==='road')continue
  assert.ok(actual[home(a)]?.includes(home(b))||actual[home(b)]?.includes(home(a)),`${a} → ${b}`)
 }
})
test('M defaults to World Map without changing the minibutton, dungeon map item, or modal guard',async()=>{
 const [m,a]=await Promise.all([source('story/minimap.js'),source('story/adventure.js')])
 assert.match(m,/function openMap\(tabName='world'\)/)
 assert.match(m,/opener\.addEventListener\('click'[^\n]+openMap\('local'\)/)
 assert.match(m,/if\(key==='m'\)[^\n]+openMap\(\)/)
 assert.match(m,/e\.stopImmediatePropagation\(\)/)
 assert.match(a,/Minimap\.openMap\('local'\)/)
 assert.match(a,/FieldAtlas\.record\(s,id\)/)
})
