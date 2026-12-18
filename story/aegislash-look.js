// Asset identity is independent of the actor's battle identity and learned moves.
// Shiny Blade is already packaged under the historical Blade-Shiny directory.
window.AegislashLook=(()=>{
 const looks=[
  {key:'Aegislash',label:'Shield Forme',folder:'Aegislash',blade:false,shiny:false},
  {key:'Aegislash/Blade',label:'Blade Forme',folder:'Aegislash/Blade',blade:true,shiny:false},
  {key:'Aegislash/Shiny',label:'Shiny Shield',folder:'Aegislash/Shiny',blade:false,shiny:true},
  {key:'Aegislash/Blade/Shiny',label:'Shiny Blade',folder:'Aegislash/Blade-Shiny',blade:true,shiny:true}
 ].map(Object.freeze)
 const moods=['Angry','Crying','Determined','Dizzy','Happy','Inspired','Joyous','Normal','Pain','Sad','Shouting','Sigh','Stunned','Surprised','Teary-Eyed','Worried']
 const get=key=>looks.find(x=>x.key===key||x.folder===key)
 const key=({blade=false,shiny=false}={})=>looks.find(x=>x.blade===!!blade&&x.shiny===!!shiny).key
 const directory=name=>get(name)?.folder??name
 const expressions=name=>get(name)?get(name).blade?moods:['Normal']:null
 const portrait=(name,mood='Normal',mirrored=false)=>{
  const x=get(name)
  if(!x)return null
  const face=expressions(name).includes(mood)?mood:'Normal'
  return 'assets/'+x.folder+'/portrait/'+encodeURIComponent(face+(mirrored?'^':''))+'.png'
 }
 return Object.freeze({looks:Object.freeze(looks),get,key,directory,expressions,portrait})
})()
