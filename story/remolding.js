const Remolding = (() => {
 // Blacksmith identity is data; all smiths share the same workshop and tray.
 const workshops=Object.freeze({
  Torkoal:Object.freeze({name:'Torkoal',caption:'Cloverbridge · Torkoal’s Smithy',portrait:'story/Torkoalface.png'}),
  Drednaw:Object.freeze({name:'Drednaw',caption:'Willowbank · Drednaw’s Workshop',portrait:'assets/Drednaw/portrait/Normal.png'})
 })
 const workshop=id=>Object.hasOwn(workshops,id)?workshops[id]:null
 // Hand-placed, integer-grid pixels. No live 3D render or texture fetch for the anvil.
 const anvil='<svg class="rem-anvil" viewBox="0 0 42 39" shape-rendering="crispEdges" aria-hidden="true">'+
 '<path fill="#221926" d="M7 33h30v4H7z"/><path fill="#553841" d="M9 32h26v3H9z"/><path fill="#a2674d" d="M9 32h26v1H9z"/>'+
 '<path fill="#15131f" d="M6 12h7V8h4V6h18v2h3v11h-3v3h-6v3h-2v4h4v2h3v3H10v-3h3v-2h5v-5h-2v-4h-3v-2H9v-2H6z"/>'+
 '<path fill="#626071" d="M7 13h7V9h4V7h16v2h3v9h-3v3h-6v3h-2v6h4v2h3v1H11v-1h3v-2h5v-7h-2v-4h-3v-2H9v-2H7z"/>'+
 '<path fill="#a09ba7" d="M14 10h4V7h16v2h3v2H17v3H8v-1h6zM15 30h5v1h-5z"/>'+
 '<path fill="#403c4e" d="M12 16h23v-2h2v4h-3v3h-6v3h-2v5h3v2H19v-2h1v-7h-3v-3h-3v-2h-2z"/>'+
 '<path fill="#716578" d="M20 12h12v1H20zM20 20h2v7h-2zM15 32h14v1H15z"/>'+
 '<path fill="#cbbbba" d="M20 8h11v1H20zM18 11h5v1h-5zM10 13h4v1h-4z"/>'+
 '<path fill="#eaa271" d="M35 13h1v4h-1zM28 22h1v2h-1zM31 32h2v1h-2z"/>'+
 '<g class="rem-sparks" fill="#ffc479"><path d="M16 5h1v1h-1zM24 3h1v1h-1zM31 4h1v1h-1zM38 6h1v1h-1z"/></g></svg>'
 const palette=[['#77758d','#bfc0dc','#424057'],['#5e8157','#b5d597','#3b5148'],['#b65e57','#ec9c85','#6b344d'],['#507caa','#8bcae8','#314363'],['#965b9a','#dba2de','#613875'],['#aa793f','#ffd184','#644835']]
 function piece(b){
  const [base,hi,lo]=palette[b.stat]??palette[0]
  const x0=Math.min(...b.cells.map(cell=>cell[0])),y0=Math.min(...b.cells.map(cell=>cell[1]))
  const w=Math.max(...b.cells.map(cell=>cell[0]))-x0+1,h=Math.max(...b.cells.map(cell=>cell[1]))-y0+1
  return '<svg viewBox="0 0 36 33" shape-rendering="crispEdges" aria-hidden="true">'+b.cells.map(([x,y])=>
   `<g transform="translate(${Math.floor((36-w*8)/2)+(x-x0)*8} ${Math.floor((33-h*8)/2)+(y-y0)*8})"><path fill="#1c172b" d="M0 0h8v8H0z"/><path fill="${base}" d="M1 1h6v6H1z"/><path fill="${hi}" d="M1 1h6v1H2v4H1zM3 3h1v1H3z"/><path fill="${lo}" d="M6 3h1v4H3V6h3z"/></g>`
  ).join('')+'</svg>'
 }
 function render(root,m,action){
  const key=document.activeElement?.dataset.key
  const scroll=root.querySelector('.rem-cards')?.scrollTop||0
  const ready=m.selected.length===m.count
  const gained=m.results.length
  const shop=m.workshop
  const count=m.count*3/5
  const make=(tag,key,body,attrs='')=>`<button type="button" class="${tag}" data-key="${key}" ${attrs}>${body}</button>`
  const card=(b,key,chosen,disabled=false)=>make('rem-card',key,
   '<span class="rem-tier">T'+(b.tier||1)+'</span>'+piece(b)+'<b>'+labels(b)+'</b>'+(chosen?'<span class="rem-mark" aria-hidden="true">■</span>':''),
   'aria-pressed="'+chosen+'"'+(disabled?' disabled':''))
  root.innerHTML=`
   <header class="rem-head"><div><div class="rem-cap">${shop.caption}</div><h2 id="rem-title">Fragment Remolding</h2></div>
   <span class="rem-smith"><img alt="" src="${shop.portrait}"><b>${shop.name}</b></span></header>
   <div class="rem-forge rem-frame ${gained?'rem-struck':''}">
    <section class="rem-mold"><div class="rem-cap">Choose a batch</div><h3>Set the mold</h3>
     <div class="rem-switch" role="group" aria-label="Batch size">${[5,10].map(n=>make('', 'batch'+n,n+' → '+(n*3/5),'aria-pressed="'+(m.count===n)+'"'+(gained?' disabled':''))).join('')}</div>
     <p>Use loose Fragments of one tier. Fitted pieces stay in your hammer.</p><span class="rem-muted">No coin cost</span>
    </section>
    <section class="rem-bench"><h3>${gained?'Batch finished':m.selected.length+' of '+m.count+' ready'}</h3>
     ${anvil}<div class="rem-slots" aria-label="Fragments on the anvil">${Array.from({length:m.count},(_,i)=>m.selected[i]?make('rem-slot','take'+i,piece(m.selected[i]),'aria-label="Remove '+labels(m.selected[i])+' from the anvil"'):'<span class="rem-slot rem-empty" aria-hidden="true"></span>').join('')}</div>
    </section>
    <section class="rem-result"><div class="rem-cap">${gained?'Finished fragments':'Results'}</div><h3>${gained||count} Tier ${m.tier} Fragments</h3>
     <div class="rem-outputs" aria-label="${gained?'Rolled Fragments':'Unknown results'}">${gained?m.results.map(b=>'<div class="rem-output" title="'+labels(b)+'">'+piece(b)+'<span>'+labels(b)+'</span></div>').join(''):'<div class="rem-question" aria-hidden="true">?</div>'.repeat(count)}</div>
     <p aria-live="polite" class="rem-hint">${gained?'Added to your Fragment inventory.':ready?'Consumes the '+m.count+' selected pieces.':'Choose '+(m.count-m.selected.length)+' more of this tier.'}</p>
     ${!gained?'<p class="rem-muted">Random shapes and stats.</p>':''}
     ${gained?make('rem-submit','again','New Batch'):make('rem-submit','commit','Remold Fragments',ready?'':'disabled')}
    </section>
   </div>
   <section class="rem-tray rem-frame"><div class="rem-tray-head"><div><h3>Fragment Tray</h3><span class="rem-muted">${m.available.length} loose · ${m.selected.length} selected</span></div>
    <div class="rem-switch" role="group" aria-label="Fragment tier">${m.tiers.map(t=>make('', 'tier'+t,'Tier '+t,'aria-pressed="'+(m.tier===t)+'"'+(gained?' disabled':''))).join('')}</div></div>
    <div class="rem-cards">${m.available.map((b,i)=>card(b,'choose'+i,m.selected.includes(b),gained||ready&&!m.selected.includes(b))).join('')||'<p class="rem-muted">No loose Fragments of this tier.</p>'}</div>
   </section>
   <footer><span class="rem-help">Arrow keys: move focus · Enter or Space: select</span>${make('rem-back','back','Back')}</footer>`
  root.querySelector('.rem-cards').scrollTop=scroll
  for(const button of root.querySelectorAll('button'))button.onclick=()=>action(button.dataset.key)
  const valid=[...root.querySelectorAll('button:enabled')]
  const focus=gained?valid.find(b=>b.dataset.key==='again'):valid.find(b=>b.dataset.key===key)||valid.find(b=>b.classList.contains('rem-card'))||valid[0]
  focus?.focus({preventScroll:true})
 }
 function key(root,e){
  if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   const buttons=[...root.querySelectorAll('button:enabled')]
   if((e.shiftKey&&document.activeElement===buttons[0])||(!e.shiftKey&&document.activeElement===buttons.at(-1))){
    e.preventDefault();(e.shiftKey?buttons.at(-1):buttons[0])?.focus()
   }
   return
  }
  if(e.key==='Escape'){e.preventDefault();root.querySelector('.rem-back')?.click();return}
  if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();return}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!d)return
  e.preventDefault()
  const active=document.activeElement
  if(!root.contains(active))return
  const point=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
  const [x,y]=point(active)
  const score=b=>{const [u,v]=point(b),a=(u-x)*d[0]+(v-y)*d[1],c=Math.abs((u-x)*d[1]-(v-y)*d[0]);return a>5?a+c*3:Infinity}
  const next=[...root.querySelectorAll('button:enabled')].filter(b=>score(b)<Infinity).sort((a,b)=>score(a)-score(b))[0]
  next?.focus()
 }
 return {workshop,render,key}
})()
