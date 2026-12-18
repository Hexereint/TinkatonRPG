import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {watchBeat as t,watchPose} from '../assets/environment/act1/shared/interception.mjs'
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')

test('the authored conversation uses real emotion assets without preloading a duplicate',()=>{
 let images=0
 const {expression,warmDialogueFaces}=runInNewContext(source('story/expressions.js')+'\n({expression,warmDialogueFaces})',{Image:class{constructor(){images++}}})
 const lines=[['Floatzel','Come on...','Determined'],['Floatzel','Well, push harder!','Angry'],['Floatzel','Sorry about that.','Happy'],['Froslass','He threw a boulder at me.','Angry'],['Swampert','Ugh...','Dizzy']]
 for(const [speaker,text,face] of lines){
  const portrait=expression(speaker,text)
  assert.ok(portrait.endsWith('/'+face+'.png'))
  assert.ok(existsSync(new URL('../'+portrait,import.meta.url)))
 }
 assert.ok(expression('Floatzel','.', 'Worried').endsWith('/Worried.png'))
 assert.ok(expression('Aegislash','I will attack!').endsWith('/Normal.png'))
 warmDialogueFaces(lines);assert.equal(images,lines.length)
 warmDialogueFaces([...lines,...lines]);assert.equal(images,lines.length)
})

test('Bisharp leaps in and strikes before Aegislash is hurt by falling masonry',()=>{
 assert.ok(watchPose(0).hideCaptain)
 assert.equal(watchPose(t.leap+.1).captain[2],'LeapForth')
 const hit=watchPose(t.clash+.1),[a,z]=hit.guard,[x,y]=hit.captain
 assert.equal(hit.captain[2],'Strike')
 assert.ok(Math.hypot(a-x,z-y)<=32)
 assert.equal(watchPose(t.fall+.14).guard[2],'Hurt')
 assert.ok(watchPose(t.end).hideCaptain)
})

test('Journey only recalls reached milestones and keeps branch order',()=>{
 const game=source('story/game.js')
 const a=game.indexOf('function journeyEntries'),b=game.indexOf('function journal',a)
 const entries=runInNewContext(game.slice(a,b)+'journeyEntries',{})
 assert.equal(entries({}).length,1)
 const past=entries({act:{friends:['Froslass'],flags:{ice:1,iceAsked:1,guard:1,arrival:false}}})
 const titles=Array.from(past,v=>v[0])
 assert.deepEqual(titles,['The cave-in','Under the ice','Froslass’s choice','The Last Watch'])
 assert.match(past[2][1],/joined/)
 assert.doesNotMatch(titles.join(' '),/Sluice|river/i)
})
