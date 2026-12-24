import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {moves as bosses} from '../assets/environment/act1/shared/boss-turns.mjs'
import {consumableCatalog} from '../story/item-catalog.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const music=read('story/music.js')
const field=read('story/adventure.js')
const {slices,cues,room}=runInNewContext(music.slice(music.indexOf(' const room='),music.indexOf(' function cue('))+'\n;({slices,cues,room})')
const rows=runInNewContext(read('story/tinkaton-moves.js')+';TinkatonMoves.all')
const books=runInNewContext(field.slice(field.indexOf(' const books='),field.indexOf(' const spells='))+';books')
const moves=['Hammer','Strike','Water Gun','Counter','Freeze','Disable','Undertow','Sword draw',
 ...rows.map(r=>r.name),...Object.values(books).flat().map(r=>r[0]),...Object.values(bosses).flatMap(Object.keys),
 ...Object.keys(consumableCatalog)]

test('every campaign move, boss table and consumable resolves to a sound',()=>{
 assert.equal(rows.length,18)
 assert.equal(Object.values(books).flat().length,14)
 for(const id of moves)assert.ok(cues[id]?.length,id)
 for(const layers of Object.values(cues))for(const layer of layers){
  const name=typeof layer==='string'?layer:layer[0]
  assert.ok(slices[name],name)
 }
 for(const surface of ['stone','wood','leaf','wet','snow'])for(const suffix of ['','2'])assert.ok(slices[surface+suffix])
})
test('PCM assets contain audible signal, bounded peaks and valid loop seams',()=>{
 const origins=JSON.parse(read('story/sound/sources.json')).recordings
 const clips=new Set(Object.values(origins).flatMap(({contents})=>Object.keys(contents)))
 assert.equal(room.title,undefined)
 for(const name of ['effects',...new Set(Object.values(room))]){
  const wav=readFileSync(new URL('../story/sound/'+name+'.wav',import.meta.url))
  assert.equal(wav.readUInt32LE(24),24000)
  assert.equal(wav.readUInt16LE(22),1)
  assert.equal(wav.readUInt16LE(34),16)
  const audio=new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2)
  if(name!=='effects')assert.ok(Math.abs(audio.at(-1)-audio[0])<2400,name)
  for(const [id,[start,duration]] of Object.entries(name==='effects'?slices:{[name]:[0,audio.length/24000]})){
   assert.ok(clips.has(id),id)
   assert.ok((start+duration)*24000<=audio.length+1,id)
   let peak=0
   for(const sample of audio.subarray(Math.round(start*24000),Math.round((start+duration)*24000)))peak=Math.max(peak,Math.abs(sample))
   assert.ok(peak>500&&peak<32000,id+' peak '+peak)
  }
 }
})
test('mixer uses no game RNG, oscillators, title music or title ambience',()=>{
 assert.doesNotMatch(music,/Math\.random|createOscillator|\.createBuffer\(/)
 assert.match(field,/fragments\.debug\.disposable/)
 assert.match(read('story/game.js'),/getItem\('tinkPrefs'\)/)
 assert.match(music,/mode==='title'\)return ''/)
 assert.doesNotMatch(read('story/game.js'),/createOscillator/)
 assert.equal(room.title,undefined)
})
test('story cue page references exist and production save keys are preserved',()=>{
 const scripts=runInNewContext(read('story/lines.js')+';actLines')
 const pairs=runInNewContext(field.slice(field.indexOf(' const storySounds='),field.indexOf(' function speak('))+';storySounds',{actLines:scripts})
 for(const [page,cue] of pairs){assert.ok(page);assert.ok(cues[cue],cue)}
 assert.match(read('story/game.js'),/indexedDB.open\('fragments-of-memory', 1\)/)
 assert.match(field,/fragments\.debug\.disposable/)
 assert.match(read('story/game.js'),/getItem\('tinkPrefs'\)/)
 assert.match(music,/setItem\('tinkPrefs',/)
})

