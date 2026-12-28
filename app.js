'use strict'
const $=s=>document.querySelector(s)
const paths={
 bookmark:'M5 21V5Q5 3 7 3H17Q19 3 19 5V21L12 16Z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16L22 22',
 dice:'M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3M8 8h.3M16 8h.3M12 12h.3M8 16h.3M16 16h.3',
 left:'M15 6L9 12L15 18',right:'M9 6L15 12L9 18',down:'M6 9L12 15L18 9',close:'M6 6L18 18M6 18L18 6',
 reset:'M3 11a9 9 0 1 1 2 7M3 4V11H10',
 star:'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2V8M16 5H22',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11V16M12 7.5V8',
 mood:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14Q12 20 16 14M9 9v.4M15 9v.4',
 genre:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 lang:'M2 5H15M8 2V5M12 5Q10 14 3 17M5 9L11 15M12 21L17 9L22 21M14 17H20',
 country:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12H22M12 2Q3 12 12 22Q21 12 12 2Z',
 film:'M3 3H21V21H3ZM7 3V21M17 3V21M3 8H7M3 16H7M17 8H21M17 16H21M7 12H17',
 tv:'M2 5H22V18H2ZM8 21H16',check:'M4 12L10 18L20 6'
}
function icon(name,size=19){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='dice'?2.35:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
document.querySelectorAll('i').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const grid=$('#grid'), notice=$('#notice'), more=$('#more'), dialog=$('dialog'), input=$('input')
const featured=[
 ['hero',6,'2h 49m','As Earth becomes uninhabitable, a team of explorers travels through a wormhole in search of a new home for humanity.'],
 ['dune',0,'2h 46m','Paul Atreides joins the Fremen on Arrakis, torn between his love for Chani and a future only he can see.'],
 ['severance',1,'TV series','An office worker whose memories are split between work and home begins to unravel the secrets of his employer.']
]
let saved=[],items=[],slide=0,type='',watchlist=false,next=[],timer,controller,version=0,local=false
try{saved=JSON.parse(localStorage.getItem('wtw-v1')||'[]')}catch{}

function has(x){return saved.some(y=>y.id===x.id)}
function feature(){
 if(!catalog.length)return
 const [art,index,duration,summary]=featured[slide],x=catalog[index]
 $('#hero').style.setProperty('--art',`url(assets/${art}.jpg)`)
 $('#spot').innerHTML=`<div class="eyebrow">${icon('star')} Spotlight</div><h2>${esc(x.title)}</h2>
 <div class="meta"><span>${x.year}</span><span>${duration}</span><span>${x.genres.slice(0,2).join(' · ')}</span></div>
 <p>${summary}</p><div class="actions"><button class="primary" id="info">${icon('info')}More info</button><button data-save="${x.id}"></button></div>`
 $('#info').onclick=()=>detail(x)
 $('#dots').innerHTML=featured.map((_,i)=>`<button aria-label="Show pick ${i+1}" aria-pressed="${i===slide}"></button>`).join('')
 Array.from($('#dots').children).forEach((b,i)=>b.onclick=()=>{slide=i;feature();$('#dots').children[i].focus()})
 sync()
}
$('#next').onclick=()=>{slide=(slide+1)%3;feature()}
$('#prev').onclick=()=>{slide=(slide+2)%3;feature()}
function sync(){
 $('#count').textContent=saved.length||''
 document.querySelectorAll('[data-save]').forEach(b=>{
  const on=saved.some(x=>x.id===b.dataset.save)
  const label=on?'Remove from watchlist':'Add to watchlist'
  b.setAttribute('aria-pressed',on)
  b.setAttribute('aria-label',label+(b.dataset.title?' — '+b.dataset.title:''))
  b.title=label
  b.innerHTML=icon(on?'check':'bookmark',b.classList.contains('save')?17:19)+(b.classList.contains('save')?'':on?'In watchlist':'Watchlist')
 })
}
let current,idea=''
const ideaInput=$('#idea')
const plotButtons={'Film':$('#deeper'),'TV series':$('#tvPlots')}
let sceneOffsets={}, visibleScenes=24
function plotControls(f,busy=''){
 for(const [kind,button] of Object.entries(plotButtons)){
  button.hidden=Boolean((f.type&&f.type!==kind)||sceneOffsets[kind]==null)
  button.disabled=!!busy
  button.textContent=busy===kind?'Checking plots…':'Search '+(sceneOffsets[kind]?'more ':'')+(kind==='Film'?'film':'TV')+' plots'
 }
}
function excerpt(x){
 if(!x.quote||!Number.isInteger(x.revision))return ''
 const lang=x.lang.map(id=>languages[id]).filter(Boolean).join(', ')
 const origin=x.country.map(id=>countries[id]).filter(Boolean).join(', ')
 return `<div class="excerpt"><span class="origin">${esc([lang,origin].filter(Boolean).join(' · ')||'Origin unavailable')}</span>“…${esc(x.quote)}…” <a target="_blank" rel="noopener" href="https://en.wikipedia.org/w/index.php?oldid=${x.revision}">Wikipedia ↗</a></div>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-save]')
 if(!b)return
 const id=b.dataset.save
 const x=[...items,...catalog,current].find(y=>y?.id===id)
 if(!x)return
 saved=has(x)?saved.filter(y=>y.id!==id):[x,...saved]
 try{localStorage.setItem('wtw-v1',JSON.stringify(saved))}catch{$('#count').title='Saved for this session only'}
 if(watchlist)refresh()
 sync()
})
function show(html){
 $('#details').innerHTML=html
 dialog.showModal()
 sync()
}
function detail(x){
 current=x
 const facts=[x.type,x.year,...x.genres,...x.lang.map(id=>languages[id]),...x.country.map(id=>countries[id])].filter(Boolean)
 const summary=featured.find(f=>catalog[f[1]]?.id===x.id)?.[3]||x.description
 show(`<h2>${esc(x.title)}</h2><div class="facts">${facts.map(v=>'<span>'+esc(v)+'</span>').join('')}</div>
 ${summary?'<p>'+esc(summary)+'</p>':''}${excerpt(x)}
 <div class="actions"><button data-save="${esc(x.id)}" class="primary"></button><a href="https://www.wikidata.org/wiki/${esc(x.id)}" target="_blank" rel="noopener">Wikidata ↗</a><a href="https://www.imdb.com/title/${esc(x.imdb)}/" target="_blank" rel="noopener">IMDb ↗</a></div>`)
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
$('#about').onclick=()=>show(`<h2>Sources &amp; limits</h2>
<p>Discover searches <a href="https://www.wikidata.org/">Wikidata</a> live (CC0). Search terms and filters go to Wikimedia. Only directly tagged films, TV series and miniseries with IMDb IDs are searched. Missing labels, alternate classifications and incomplete metadata can hide titles. Results follow search relevance, not ratings.</p>
<p>Language means original language, and country means country of origin. Multiple values can apply. Only selected languages, countries and genre tags are supported. Dates may vary by release. No streaming availability is tracked.</p>
<p>Mood is a rough genre match, not a content rating. ${Object.entries(moods).map(([m,g])=>m+' includes '+g.join(', ')+'.').join(' ')}</p>
<p>Spotlights are editorial. If live search fails, discovery uses 48 selected Wikidata titles with edited tags and dates. Watchlists stay in this browser.</p>
<p>Idea search uses English keywords and synonyms. Beach and mountain searches start with an indexed selection. Live search checks up to 36 English Wikipedia articles per page. Film and TV searches have separate pages. All starts with available indexed matches and a live film search. Use Search TV plots to include more series. Articles can cover productions in any language. Wikidata determines origin and original language. Missing metadata can exclude titles. Matches can be incidental or contain spoilers. Excerpts are shortened and cleaned from linked revisions by Wikipedia contributors under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
<p>Posters via <a href="https://images.metahub.space/">MetaHub</a>. Backdrops via TMDB and MetaHub. Artwork belongs to its respective owners and may be unavailable. This site is independent and is not endorsed by TMDB.</p>`)
function filters(){
 return {type,idea,q:input.value.trim(),...Object.fromEntries(Array.from(document.querySelectorAll('select'),s=>[s.id,s.value]))}
}
for(const [id,title,list] of [['mood','Mood',moods],['genre','Genre',genres],['lang','Language',languages],['country','Country',countries]]){
 const opts=Object.keys(list).map(k=>[k,k.startsWith('Q')?list[k]:k]).sort((a,b)=>a[1].localeCompare(b[1]))
 $('#filters').insertAdjacentHTML('beforeend',`<label>${icon(id)}<select id="${id}" aria-label="${id==='lang'?'Original language':title}"><option value="">${title}</option>${opts.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>${icon('down',16)}</label>`)
 $('#'+id).onchange=()=>refresh(250)
}
const types=['','Film','TV series']
Array.from($('#types').children).forEach((b,i)=>b.onclick=()=>{type=types[i];refresh(200)})
function reset(){
 type='';input.value='';idea=ideaInput.value=''
 document.querySelectorAll('select').forEach(s=>s.value='')
 refresh()
}
$('#clear').onclick=reset
function navigate(savedOnly){
 watchlist=savedOnly
 $('#ideas').hidden=$('#hint').hidden=savedOnly
 $('#hero').hidden=savedOnly||!catalog.length
 $('#heading').textContent=savedOnly?'Watchlist':'Discover'
 $('#discover').classList.toggle('active',!savedOnly)
 $('#saved').classList.toggle('active',savedOnly)
 reset()
 window.scrollTo(0,0)
}
$('#discover').onclick=()=>{navigate(false);$('#browse').scrollIntoView()}
$('#saved').onclick=()=>navigate(true)
function titleSearch(delay){
 idea=ideaInput.value=''
 refresh(delay)
}
input.oninput=()=>titleSearch(650)
$('#search').onsubmit=e=>{e.preventDefault();titleSearch(0);$('#browse').scrollIntoView()}
$('#ideas').onsubmit=e=>{
 e.preventDefault()
 input.value=''
 idea=ideaInput.value.trim()
 refresh()
 $('#browse').scrollIntoView()
}
ideaInput.oninput=()=>{if(!ideaInput.value&&idea){idea='';refresh()}}
$('#random').onclick=()=>{if(items.length)detail(items[Math.floor(Math.random()*items.length)])}
function draw(){
 grid.replaceChildren()
 for(const x of idea?items.slice(0,visibleScenes):items){
  const article=document.createElement('article')
  article.innerHTML=`<button class="card"><span class="poster"><strong aria-hidden="true">${esc(x.title)}</strong><img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://images.metahub.space/poster/medium/${esc(x.imdb)}/img"><span class="badge">${icon(x.type==='Film'?'film':'tv',13)}${x.type==='Film'?'Film':'TV'}</span></span><b>${esc(x.title)}</b><small>${esc([x.year,x.genres[0]||x.lang.map(k=>languages[k]).find(Boolean)||x.type].filter(Boolean).join(' · '))}</small></button><button class="save" data-save="${esc(x.id)}" data-title="${esc(x.title)}"></button>`
  article.querySelector('img').onerror=e=>e.target.remove()
  article.querySelector('.card').onclick=()=>detail(x)
  if(x.quote)article.insertAdjacentHTML('beforeend',excerpt(x))
  grid.append(article)
 }
 more.hidden=idea?items.length<=visibleScenes:!next.some(n=>n!=null)
 more.disabled=false
 more.textContent=idea?'Show more matches ('+Math.max(0,items.length-visibleScenes)+' left)':'Load more'
 $('#random').disabled=!items.length
 if(!items.length){
  const empty=watchlist&&!saved.length
  grid.innerHTML=`<div class="empty"><h3>${empty?'Your watchlist is empty':'No matching titles here'}</h3><p>${empty?'Use the bookmark on any title to save it here.':local?'Try fewer filters in the fallback catalogue.':'Try another title or fewer filters.'}</p><button>${empty?'Discover titles':'Reset filters'}</button></div>`
  if(idea)grid.querySelector('p').textContent='No verified matches in the articles checked with these filters. Try another short English phrase or fewer filters.'
  grid.querySelector('button').onclick=empty?()=>navigate(false):reset
 }
 sync()
}
function refresh(delay=0){
 clearTimeout(timer)
 controller?.abort()
 version++
 Array.from($('#types').children).forEach((b,i)=>b.setAttribute('aria-pressed',type===types[i]))
 document.querySelectorAll('select').forEach(s=>s.parentElement.classList.toggle('selected',!!s.value))
 items=[];next=[];local=false
 for(const b of Object.values(plotButtons))b.hidden=true
 sceneOffsets={'Film':0,'TV series':0}
 visibleScenes=24
 notice.textContent=''
 if(watchlist){items=saved.filter(x=>matches(x,filters()));draw();return}
 more.hidden=true
 $('#random').disabled=true
 const f=filters()
 if(idea){
  const phrase=keywords(idea)
  if(!phrase){notice.textContent='Please include a setting or action, such as “train robbery”.';grid.replaceChildren();return}
  items=indexedScenes(f)
  notice.textContent='Checking live plots for “'+phrase+'”… '+(items.length?items.length+' indexed matches available. Possible spoilers.':'')
  if(items.length)draw()
  else grid.innerHTML='<div class="skeleton"></div>'.repeat(6)
  timer=setTimeout(()=>load(false),delay)
  return
 }
 items=catalog.filter(x=>matches(x,f)).slice(0,12)
 notice.textContent='Searching Wikidata…'+(items.length?' Showing selected matches for now.':'')
 if(items.length)draw()
 else grid.innerHTML='<div class="skeleton"></div>'.repeat(6)
 timer=setTimeout(()=>load(false),delay)
}
async function load(append,sourceType=type||'Film'){
 const token=version,f=filters()
 controller=new AbortController()
 const request=controller
 const timeout=setTimeout(()=>request.abort(),16000)
 if(append&&!f.idea){more.disabled=true;more.textContent='Loading…'}
 try{
  if(f.idea){
   if(append)plotControls(f,sourceType)
   const page=await scenePage(f,request.signal,sceneOffsets[sourceType],sourceType)
   if(version!==token)return
   const previous=new Set(items.map(x=>x.id))
   items=rankedScenes([...items,...page.items],f)
   const added=items.filter(x=>!previous.has(x.id)).length
   sceneOffsets[sourceType]=page.next
   plotControls(f)
   notice.textContent=items.length+' matches for “'+keywords(f.idea)+'” · '+added+' new from this page. '+(previous.size?'Includes earlier matches. ':'')+'Missing filter data excludes titles. Possible spoilers.'
   draw()
   return
  }
  const result=await live(f,append?next:undefined,request.signal)
  if(version!==token)return
  next=result.next
  items=[...new Map([...(append?items:[]),...result.items].map(x=>[x.id,x])).values()]
  notice.textContent=items.length?'Live results from Wikidata':''
  if(!items.length&&!next.some(n=>n!=null)&&f.q){
   items=catalog.filter(x=>matches(x,f))
   if(items.length){
    local=true
    notice.textContent='No live title matches. Showing selected matches instead.'
   }
  }
  draw()
 }catch(error){
  if(version!==token)return
  if(f.idea){
   plotControls(f)
   plotButtons[sourceType].hidden=true
   if(items.length)draw()
   else grid.replaceChildren()
   const issue=error.message==='429'?'Request limit reached. Please wait before retrying.':request.signal.aborted?'Live plot search timed out.':'Live plot search unavailable.'
   notice.innerHTML=issue+' '+(items.length?'Keeping '+items.length+' previously verified plot matches. Possible spoilers.':'No verified plot matches available locally.')+' <button>Retry</button>'
   notice.querySelector('button').onclick=()=>{
    notice.textContent='Checking live plots…'
    load(true,sourceType)
   }
   return
  }
  if(!append){local=true;items=catalog.filter(x=>matches(x,f))}
  const message=error.message==='429'?'Wikidata is rate-limiting requests.':request.signal.aborted?'Wikidata timed out.':'Live Wikidata search is unavailable.'
  notice.innerHTML=message+' '+(append?'Keeping earlier results.':catalog.length?'Showing matches from 48 selected titles.':'The fallback catalogue is also unavailable.')+' <button>Retry</button>'
  notice.querySelector('button').onclick=()=>append?load(true):refresh()
  draw()
 }finally{clearTimeout(timeout)}
}
for(const [kind,button] of Object.entries(plotButtons))button.onclick=()=>{
 notice.textContent='Checking live plots…'
 load(true,kind)
}
more.onclick=()=>{
 if(!idea)return load(true)
 visibleScenes+=24
 draw()
}
feature()
refresh()



