const languages = {
 Q1860:'English', Q1321:'Spanish', Q150:'French', Q188:'German', Q652:'Italian', Q5146:'Portuguese', Q5287:'Japanese', Q9176:'Korean', Q9192:'Mandarin', Q9186:'Cantonese', Q7850:'Chinese', Q1568:'Hindi', Q8097:'Telugu', Q5885:'Tamil', Q36236:'Malayalam', Q1571:'Marathi', Q58635:'Punjabi', Q9610:'Bengali', Q33673:'Kannada', Q13955:'Arabic', Q7737:'Russian', Q9217:'Thai', Q256:'Turkish', Q7411:'Dutch', Q9035:'Danish', Q9043:'Norwegian', Q9027:'Swedish', Q809:'Polish', Q9168:'Persian', Q9240:'Indonesian', Q9299:'Serbian', Q8798:'Ukrainian', Q1412:'Finnish', Q9056:'Czech', Q9199:'Vietnamese', Q9288:'Hebrew', Q9129:'Greek', Q9067:'Hungarian', Q7913:'Romanian', Q1617:'Urdu'
}
const countries = {
 Q30:'United States',Q145:'United Kingdom',Q17:'Japan',Q884:'South Korea',Q142:'France',Q183:'Germany',Q16:'Canada',Q668:'India',Q29:'Spain',Q155:'Brazil',Q96:'Mexico',Q38:'Italy',Q408:'Australia',Q8646:'Hong Kong',Q869:'Thailand',Q20:'Norway',Q35:'Denmark',Q34:'Sweden',Q148:'China',Q865:'Taiwan',Q159:'Russia',Q252:'Indonesia',Q928:'Philippines',Q833:'Malaysia',Q334:'Singapore',Q881:'Vietnam',Q843:'Pakistan',Q902:'Bangladesh',Q794:'Iran',Q801:'Israel',Q43:'Turkey',Q79:'Egypt',Q1033:'Nigeria',Q258:'South Africa',Q1028:'Morocco',Q114:'Kenya',Q414:'Argentina',Q298:'Chile',Q739:'Colombia',Q419:'Peru',Q241:'Cuba',Q664:'New Zealand',Q27:'Ireland',Q55:'Netherlands',Q31:'Belgium',Q39:'Switzerland',Q40:'Austria',Q45:'Portugal',Q36:'Poland',Q33:'Finland',Q189:'Iceland',Q28:'Hungary',Q213:'Czechia',Q218:'Romania',Q41:'Greece',Q212:'Ukraine',Q15180:'Soviet Union',Q403:'Serbia',Q191:'Estonia',Q214:'Slovakia',Q219:'Bulgaria',Q224:'Croatia',Q878:'United Arab Emirates',Q851:'Saudi Arabia',Q854:'Sri Lanka',Q837:'Nepal'
}
const genres = {
 Action:'Q188473 Q343782 Q3990883', Adventure:'Q319221 Q56064758', Animation:'Q202866', Comedy:'Q157443 Q40831 Q9335576 Q170238 Q859369 Q860626', Crime:'Q959790 Q9335577', Documentary:'Q93204', Drama:'Q130232 Q859369 Q622370 Q1366112 Q25372', Fantasy:'Q157394 Q132311 Q98526245', Horror:'Q200092 Q20220309', Mystery:'Q1200678 Q101898470', Romance:'Q1054574 Q84270297 Q860626', 'Sci-Fi':'Q471839 Q24925 Q336059 Q140472311', Thriller:'Q2484376 Q590103 Q67175872 Q3990883'
}
const moods = {
 'Feel-good':['Comedy','Animation'], 'Adventurous':['Adventure','Action'], 'Romantic':['Romance'], 'On edge':['Thriller','Crime','Horror','Mystery'], 'Mind-bending':['Sci-Fi','Fantasy'], 'Thoughtful':['Drama','Documentary']
}
const cache = new Map()
async function api(params,signal){
 const url='https://www.wikidata.org/w/api.php?'+new URLSearchParams({format:'json',origin:'*',...params})
 if(cache.has(url))return cache.get(url)
 const res=await fetch(url,{signal,headers:{'Api-User-Agent':'whattowatch/1.0 (film and TV discovery)'}})
 if(!res.ok)throw Error(String(res.status))
 const data=await res.json()
 if(data.error)throw Error(data.error.code)
 if(cache.size>60)cache.delete(cache.keys().next().value)
 cache.set(url,data)
 return data
}
const ids = names => names.flatMap(n=>genres[n].split(' '))
function statement(prop,items){
 return 'haswbstatement:'+items.map(id=>prop+'='+id).join('|')
}
async function search(f,type,offset,size,signal){
 const terms=[statement('P31',type==='Film'?['Q11424']:type==='TV series'?['Q5398426','Q1259759']:['Q11424','Q5398426','Q1259759']),'haswbstatement:P345']
 if(f.lang)terms.push(statement('P364',[f.lang]))
 if(f.country)terms.push(statement('P495',[f.country]))
 if(f.genre)terms.push(statement('P136',ids([f.genre])))
 if(f.mood)terms.push(statement('P136',ids(moods[f.mood])))
 if(f.q)terms.push('"'+f.q.replace(/["\\]/g,' ')+'"')
 const data=await api({action:'query',list:'search',srsearch:terms.join(' '),srprop:'',srlimit:size,sroffset:offset},signal)
 return {items:data.query.search.map(x=>x.title),next:data.continue?.sroffset}
}
function fold(value){
 return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}
function normalize(e,query){
 const values=p=>(e.claims[p]||[]).filter(c=>c.rank!=='deprecated').map(c=>c.mainsnak.datavalue?.value).filter(Boolean)
 const links=p=>values(p).map(v=>v.id)
 if(!links('P31').some(id=>['Q11424','Q5398426','Q1259759'].includes(id)))return
 const labels=[e.labels.en,e.labels.mul,...Object.values(e.labels)].filter(Boolean)
 const title=labels.find(label=>fold(label.value).includes(fold(query)))?.value
 const imdb=values('P345').find(v=>/^tt\d+$/.test(v))
 if(!title||!imdb)return
 const tv=links('P31').some(x=>['Q5398426','Q1259759'].includes(x))
 const years=values(tv?'P580':'P577').map(x=>x.time?.slice(1,5)).filter(Boolean).sort()
 return {id:e.id,title,imdb,type:tv?'TV series':'Film',year:years[0]||'',lang:links('P364'),country:links('P495'),description:e.descriptions.en?.value,
 genres:Object.keys(genres).filter(g=>ids([g]).some(x=>links('P136').includes(x)))}
}
function matches(item,f){
 return (!f.type||f.type===item.type)&&(!f.lang||item.lang.includes(f.lang))&&(!f.country||item.country.includes(f.country))&&(!f.genre||item.genres.includes(f.genre))&&(!f.mood||item.genres.some(g=>moods[f.mood].includes(g)))&&fold(item.title).includes(fold(f.q))
}
async function live(f,offsets=[0,0],signal){
 // Separate searches avoid the bias towards long-running TV series in the default ranking.
 const split=!f.type&&!f.q
 const types=split?['Film','TV series']:[f.type]
 const pages=[]
 for(const [i,type] of types.entries()){
  pages.push(offsets[i]==null?{items:[]}:await search(f,type,offsets[i],split?9:18,signal))
 }
 const order=[]
 for(let i=0;i<18;i++)for(const page of pages)if(page.items[i])order.push(page.items[i])
 const next=pages.map(p=>p.next)
 async function resolve(list){
  if(!list.length)return []
  const {entities}=await api({action:'wbgetentities',ids:list.join('|'),props:'labels|descriptions|claims',languages:'en|mul|fr|es|de|ja|ko|hi|zh|it|pt|ru|ar'},signal)
  return list.map(id=>entities[id]?.claims&&normalize(entities[id],f.q)).filter(x=>x&&matches(x,f))
 }
 let items=await resolve(order)
 if(!items.length&&f.q.length>=3&&!offsets[0]){
  const prefix=await api({action:'wbsearchentities',language:'en',search:f.q,limit:12},signal)
  items=await resolve(prefix.search.map(hit=>hit.id))
 }
 if(f.q)items.sort((a,b)=>Number(fold(b.title)===fold(f.q))-Number(fold(a.title)===fold(f.q)))
 return {items,next}
}



// Keep only short, linked excerpts from explicitly named story sections.
const scenes=new Map()
function keywords(value){
 const text=fold(value)
 const concepts=[
  [/\b(beach(es)?|beachfront|seaside|seashore|shoreline|coastal|by the sea|oceanfront)\b/,'beach'],
  [/\b(mountains?|mountainous|mountaineering|alpine|himalayas?|snowy peaks?|high peaks?)\b/,'mountains'],
  [/\b(train (heist|robbery)|rob(s|bing)? (a |the )?train)\b/,'train robbery'],
  [/\b(bank heist|bank robbery|rob(s|bing)? a bank)\b/,'bank robbery'],
  [/\b(desert(ed)? island|stranded on an island)\b/,'desert island'],
  [/\b(space travel|outer space|in space)\b/,'space'],
  [/\b(road trip|driving across the country)\b/,'road trip'],
  [/\b(time travel|travel(s|ling|ing)? (back )?in time)\b/,'time travel']
 ]
 for(const [pattern,key] of concepts)if(pattern.test(text))return key
 const stop=new Set('i m d me a an some want would like love feel feeling watching watch show shows tv series movie movies film films recommend recommendations suggest something anything related about with set in on the to please scene scenes of for where is and at can you find looking mood takes place by that features featuring involves there are it tonight see good really'.split(' '))
 return text.split(' ').filter(w=>!stop.has(w)).slice(0,6).join(' ')
}
function evidence(page,phrase){
 const revision=page.revisions?.[0]
 const source=revision?.slots.main['*']||''
 const plot=source.split(/^==\s*(?:plot(?: summary| synopsis)?|premise|synopsis|story(?:line)?|setting)\s*==\s*$/im)[1]?.split(/^==[^=]/m)[0]
 if(!plot)return
 const words=plot.replace(/<!--[^]*?-->|<ref\b[^>]*?\/>|<ref\b[^>]*>[^]*?<\/ref>|^\s*\[\[(?:File|Image):.*$|\{\{[^]*?\}\}|<[^>]*>/gim,' ')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g,'$1').replace(/''+|===+/g,'').replace(/&nbsp;/g,' ').replace(/\([^()]*\)/g,' ').trim().split(/\s+/)
 const terms=phrase.split(' ')
 const clean=words.map(fold)
 const hits=[]
 for(let i=0;i<words.length;i++){
  if(phrase==='beach'&&(/^[A-Z]/.test(words[i])||clean[i+1]==='boys'))continue
  if(phrase==='mountains'&&clean[i+1]==='climber')continue
  if(terms.every((t,j)=>clean[i+j]===t||clean[i+j]===t+'s'||clean[i+j]===t+'es'||(t.endsWith('s')&&clean[i+j]===t.slice(0,-1))))hits.push(i)
 }
 if(!hits.length)return
 const i=hits[0]
 return {quote:words.slice(Math.max(0,i-7),i+terms.length+8).join(' '),revision:revision.revid,score:hits.length}
}
async function sceneSearch(f,signal){
 const phrase=keywords(f.idea)
 if(!phrase)return []
 const kind='(film OR "television series")'
 const key=phrase+'|'+kind
 if(!scenes.has(key)){
  const params=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrsearch:'"'+phrase+'" "plot" '+kind,gsrlimit:20,gsrprop:'',prop:'pageprops|revisions',rvprop:'ids|content',rvslots:'main',ppprop:'wikibase_item'})
  const response=await fetch('https://en.wikipedia.org/w/api.php?'+params,{signal})
  if(!response.ok)throw Error(String(response.status))
  const data=await response.json()
  if(data.error)throw Error(data.error.code)
  const found=new Map()
  for(const page of Object.values(data.query?.pages||{})){
   const id=page.pageprops?.wikibase_item,proof=evidence(page,phrase)
   if(id&&proof)found.set(id,proof)
  }
  let list=[]
  if(found.size){
   const {entities}=await api({action:'wbgetentities',ids:[...found.keys()].join('|'),props:'labels|descriptions|claims',languages:'en|mul'},signal)
   for(const [id,proof] of found){
    const x=entities[id]?.claims&&normalize(entities[id],'')
    if(x)list.push({...x,...proof})
   }
  }
  if(scenes.size>=15)scenes.delete(scenes.keys().next().value)
  scenes.set(key,list.sort((a,b)=>b.score-a.score))
 }
 return scenes.get(key).filter(x=>matches(x,f))
}

