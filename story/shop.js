// The merchant UI only presents stock and input; Adventure validates and saves each order.
const MerchantShop=(()=>{
 function open(root,{name,location,portrait,line,stock,wallet,buy,close}){
  let picked=0,quantity=1,notice=''
  root.className='merchant-shop'
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','merchant-title')
  root.innerHTML=`<div class="merchant-backdrop"></div><div class="merchant-dock">
   <aside class="merchant-dialogue"><img class="merchant-portrait" alt=""><div><strong></strong><p class="merchant-line"></p><p class="merchant-caption">Pick a berry to see what it does.</p></div></aside>
   <div class="merchant-counter">
    <header><div><p class="merchant-caption merchant-location"></p><h2 id="merchant-title">Berry Shop</h2></div>
    <div class="merchant-tools"><span class="merchant-wallet"><i aria-hidden="true"></i><output></output></span><button type="button" data-close aria-label="Close shop">×</button></div></header>
    <div class="merchant-body"><div class="merchant-stock" role="group" aria-label="Berries in stock"></div>
     <div class="merchant-order"><div class="merchant-item-info"><span class="merchant-description"></span><span class="merchant-owned"></span></div>
      <div class="merchant-checkout"><div class="merchant-amount"><label for="merchant-quantity">Qty</label><div>
       <button type="button" data-qty="-1" aria-label="Decrease quantity">−</button><output id="merchant-quantity"></output><button type="button" data-qty="1" aria-label="Increase quantity">+</button>
      </div></div><div class="merchant-total"><span>Total</span><output aria-label="Order total"></output></div>
      <button type="button" data-buy></button></div></div></div>
    <footer><span class="merchant-notice" aria-live="polite"></span><span class="merchant-shortcuts"><kbd>↑ ↓</kbd> Browse <kbd>Enter</kbd> Buy <kbd>Esc</kbd> Leave</span></footer>
   </div></div>`
  const $=q=>root.querySelector(q)
  $('.merchant-portrait').src=portrait
  $('.merchant-dialogue strong').textContent=name
  $('.merchant-line').textContent=line
  $('.merchant-location').textContent=location
  const list=$('.merchant-stock'),buyButton=$('[data-buy]'),closeButton=$('[data-close]')
  const amounts=[...root.querySelectorAll('[data-qty]')]
  const rows=stock.map((item,i)=>{
   const row=document.createElement('button')
   row.type='button'
   row.className='merchant-item'
   row.innerHTML='<img alt=""><span class="merchant-item-name"></span><span class="merchant-price"></span>'
   row.querySelector('img').src=item.icon
   row.querySelector('.merchant-item-name').textContent=item.name+' Berry'
   row.querySelector('.merchant-price').textContent=item.price+' G'
   row.onclick=()=>select(i,true)
   list.append(row)
   return row
  })
  function draw(){
   const item=stock[picked],cost=quantity*item.price,coins=wallet()
   $('.merchant-wallet output').textContent=coins+' G'
   rows.forEach((row,i)=>row.setAttribute('aria-pressed',String(i===picked)))
   $('.merchant-description').textContent=item.description
   $('.merchant-owned').textContent='In Bag: '+item.owned()
   $('#merchant-quantity').textContent=quantity
   $('.merchant-total output').textContent=cost+' G'
   amounts[0].disabled=quantity===1
   amounts[1].disabled=quantity===99
   buyButton.disabled=cost>coins
   buyButton.textContent='Buy ×'+quantity
   $('.merchant-notice').textContent=cost>coins?'Not enough gold.':notice||'Purchased berries go to your Bag.'
  }
  function select(i,focus){
   if(i!==picked){picked=i;quantity=1;notice=''}
   draw()
   if(focus)rows[picked].focus({preventScroll:true})
  }
  function adjust(amount){
   const prior=quantity
   quantity=Math.min(99,Math.max(1,quantity+amount))
   if(prior!==quantity)Music.cue('select')
   notice='';draw()
  }
  function checkout(){
   const item=stock[picked]
   if(!item||!buy(item.name,quantity))return draw()
   notice=quantity+' '+item.name+(quantity===1?' Berry':' Berries')+' added to your Bag.'
   draw()
   if(document.activeElement===document.body||buyButton.disabled)rows[picked].focus({preventScroll:true})
  }
  buyButton.onclick=checkout
  closeButton.onclick=close
  amounts.forEach((b,i)=>b.onclick=()=>adjust(i?1:-1))
  draw()
  rows[0].focus({preventScroll:true})
  return {key(e){
   const k=e.key.toLowerCase()
   if(e.repeat&&['enter',' ','escape'].includes(k)){e.preventDefault();return}
   if(k==='tab'){
    const buttons=[...root.querySelectorAll('button:enabled')],i=buttons.indexOf(document.activeElement)
    e.preventDefault()
    if(buttons.length)buttons[i<0?(e.shiftKey?buttons.length-1:0):(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true})
    return
   }
   if(k==='escape'){e.preventDefault();close();return}
   if(k==='arrowdown'||k==='arrowup'){e.preventDefault();select((picked+(k==='arrowdown'?1:-1)+rows.length)%rows.length,true);return}
   if(k==='arrowright'||k==='arrowleft'){e.preventDefault();adjust(k==='arrowright'?1:-1);return}
   if(k==='enter'||k===' '){
    const target=document.activeElement
    e.preventDefault()
    if(k==='enter'&&rows.includes(target))checkout()
    else if(root.contains(target)&&target.matches('button:enabled'))target.click()
   }
  }}
 }
 return {open}
})()
