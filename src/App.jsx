import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import { Brand, Icon, Photo, button, primary, field, panel } from './ui'
import { blankPlace, category, demoPlaces, demoReviews, empty, getDefaultPhotosForPlace, haversine, load, metrics, money, photoFromFile, save, tastes, uid } from './travel'
import ReviewsView from './ReviewsView'
import GroupsView from './GroupsView'

const steps = [['Pin Place','pin'], ['Suggestions','compass'], ['Safety & Photos','shield'], ['Groups','people']]
const filters = ['All Places','Visited','Future','Day 80%+','Under ₹2k']
const hero = '/footprints-hero.webp'

function Login({ start, demo }) {
  const [name,setName] = useState('')
  const [tags,setTags] = useState([])
  const [error,setError] = useState('')
  async function google() {
    try {
      const { error: problem } = await supabase.auth.signInWithOAuth({ provider:'google', options:{ redirectTo:window.location.origin + window.location.pathname } })
      if (problem) setError(problem.message)
    } catch { setError('Unable to connect to Google right now.') }
  }
  return <div className="mx-auto max-w-[1440px] px-5 py-5 sm:px-9"><header className="flex items-center justify-between gap-4"><Brand/><span className="flex items-center gap-2 text-muted"><Icon name="lock" size={15}/> <span className="hidden sm:inline">Private by default</span></span></header>
    <main className="mx-auto mt-6 grid max-w-6xl overflow-hidden rounded-3xl border border-line bg-panel md:mt-10 md:grid-cols-[1.08fr_1fr] animate-pop">
      <div className="relative isolate flex min-h-[305px] flex-col justify-end overflow-hidden bg-[#152a31] p-6 sm:p-10 md:min-h-[655px]">
        <Photo src={hero} alt="Layered tea hills in Munnar, Kerala" className="absolute inset-0 -z-20 size-full object-cover object-[62%_center]"/>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#080e17] via-[#0b111896] to-transparent"/>
        <div className="absolute left-6 top-6 rounded-full border border-white/35 bg-ink/85 px-4 py-2 font-extrabold tracking-widest text-rose-200 sm:left-10 sm:top-10">THE PRIVATE TRAVEL ATLAS</div>
        <h1 className="font-poster text-[clamp(2.45rem,5vw,4.5rem)] leading-[.97] font-extrabold tracking-[-.05em]">Leave memories,<br/><span className="text-[#ff8398]">travel safely.</span></h1>
        <p className="mt-5 max-w-sm leading-6 text-slate-200">Pin the places you love, find your next escape, and keep your travel story yours.</p>
        <div className="mt-7 flex items-center gap-2 border-t border-white/25 pt-4 text-slate-200"><Icon name="pin" size={16}/> Munnar, Kerala <span className="ml-auto font-bold tracking-widest">01 / INDIA</span></div>
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-10">
        <p className="mb-2 font-bold tracking-widest text-rose-300 uppercase">Your journey starts here</p>
        <h2 className="font-poster text-4xl font-extrabold tracking-tight">Make it yours.</h2>
        <p className="my-3 leading-6 text-muted">Sign in to sync your map, or start on this device.</p>
        <button className={`${button} mt-3 w-full bg-white text-slate-900 hover:bg-slate-200`} onClick={google}><span className="text-lg font-extrabold text-blue-700">G</span> Continue with Google (Gmail)</button>
        {error && <p className="mt-2 text-rose-300" role="alert">{error}</p>}
        <div className="my-5 flex items-center gap-3 text-muted"><span className="h-px flex-1 bg-line"/>or quick-start locally<span className="h-px flex-1 bg-line"/></div>
        <form onSubmit={e => { e.preventDefault(); if(name.trim()) start({ name:name.trim(), tastes:tags }) }}>
          <label className="block font-bold">Your name<input required value={name} maxLength={50} onChange={e=>setName(e.target.value)} placeholder="e.g. Aanya" className={`${field} mt-2 font-normal`}/></label>
          <fieldset className="mt-4"><legend className="mb-2 font-bold">What do you love exploring?</legend><div className="flex flex-wrap gap-2">{tastes.map(tag => <button type="button" key={tag} aria-pressed={tags.includes(tag)} className={`${button} rounded-full px-3 ${tags.includes(tag) ? 'border-rose-400 bg-[#341b2a] text-rose-200' : ''}`} onClick={()=>setTags(tags.includes(tag)?tags.filter(t=>t!==tag):[...tags,tag])}>{tag}</button>)}</div></fieldset>
          <button className={`${primary} mt-5 w-full`}>Start mapping <Icon name="arrow"/></button>
        </form>
        <button className="mt-2 min-h-11 font-bold text-muted hover:text-white" onClick={demo}>Explore a sample map →</button>
      </div>
    </main></div>
}

let lastSearch = 0
const searchCache = new Map()
function Search({ pin }) {
  const [query,setQuery] = useState('')
  const [results,setResults] = useState([])
  const [status,setStatus] = useState('')
  const [busy,setBusy] = useState(false)
  async function search(e) {
    e.preventDefault()
    const key = query.trim().toLowerCase()
    if (!key || busy) return
    setResults([])
    if (searchCache.has(key)) {
      const cached = searchCache.get(key)
      setResults(cached); setStatus(cached.length ? '' : 'No places found. Try a nearby city or district.'); return
    }
    if (Date.now() - lastSearch < 1100) { setStatus('Wait a moment before searching again.'); return }
    lastSearch = Date.now()
    setBusy(true); setStatus('Searching OpenStreetMap…')
    try {
      const params = new URLSearchParams({ q:query.trim(), format:'jsonv2', addressdetails:'1', countrycodes:'in', limit:'6' })
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal:AbortSignal.timeout(10000), referrerPolicy:'strict-origin-when-cross-origin' })
      if (!response.ok) throw new Error()
      const rows = await response.json()
      searchCache.set(key,rows); setResults(rows); setStatus(rows.length ? '' : 'No places found. Try a nearby city or district.')
    } catch { setStatus('Place search is unavailable right now. Please try again.') } finally { setBusy(false) }
  }
  return <div className="relative min-w-0 flex-1"><form className="flex items-center gap-2" onSubmit={search}><div className="relative flex-1"><span className="absolute left-3 top-3.5 text-muted"><Icon name="search"/></span><input aria-label="Search places in India" value={query} onChange={e=>{setQuery(e.target.value);setResults([]);setStatus('')}} className={`${field} pl-10`} placeholder="Search a place in India…"/></div><button className={primary} disabled={busy || !query.trim()}>Search</button></form>
  {(status || results.length > 0) && <div className="absolute z-20 mt-2 w-full rounded-xl border border-line bg-card p-2 shadow-2xl"><p role="status" className={status ? 'p-2 text-muted' : 'sr-only'}>{status || `${results.length} results`}</p>{results.map(row=><button key={row.place_id} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg p-2 text-left hover:bg-ink" onClick={()=>{pin({ ...blankPlace,id:uid(), osm:`${row.osm_type}/${row.osm_id}`, name:row.name || row.display_name.split(',')[0], state:row.address?.state || 'India', lat:Number(row.lat),lon:Number(row.lon) });setResults([]);setQuery('')}}><span>{row.display_name}</span><Icon name="plus"/></button>)}</div>}</div>
}

function MindMap({ places, open }) {
  const [page,setPage] = useState(0)
  const max = Math.max(0,Math.ceil(places.length/6)-1)
  const current = Math.min(page,max)
  const slots = [[23,24],[76,23],[19,72],[79,69],[50,84],[50,15]]
  const nodes = places.slice(current*6,current*6+6).map((p,i)=>({p,x:slots[i][0],y:slots[i][1]}))
  return <div className={`${panel} overflow-hidden`}>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4"><div className="flex items-center gap-2 font-extrabold"><span className="text-rose-300"><Icon name="map"/></span> Destination mind map</div><div className="flex flex-wrap gap-4 text-muted"><span><b className="text-mint">●</b> Visited</span><span><b className="text-amber">◌</b> Future</span></div></div>
    <div className="relative h-[370px] overflow-hidden bg-[radial-gradient(circle_at_center,#222332_0%,#10151f_65%)]">
      <div className="absolute inset-0 bg-[radial-gradient(#465168_1px,transparent_1px)] bg-[size:19px_19px] opacity-45"/>
      <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">{nodes.map(({p,x,y})=><path key={p.id} d={`M 50 48 Q ${x} 48 ${x} ${y}`} fill="none" stroke={p.status==='Visited'?'#67e6b2':'#f7c77b'} opacity=".75" strokeWidth="1.5" strokeDasharray={p.status==='Visited'?undefined:'4 5'} vectorEffect="non-scaling-stroke"/>)}</svg>
      <div className="absolute left-1/2 top-[48%] grid -translate-x-1/2 -translate-y-1/2 place-items-center gap-1 rounded-2xl border border-rose-400/70 bg-[#281928] px-5 py-3 shadow-[0_0_35px_#f43f5e35]"><span className="text-rose-300"><Icon name="map"/></span><b className="font-poster text-xl">India</b></div>
      {nodes.map(({p,x,y})=><button key={p.id} style={{left:`${x}%`,top:`${y}%`}} onClick={()=>open(p.id)} className={`absolute flex min-h-11 max-w-[29%] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-xl border bg-card px-2.5 text-left font-bold hover:bg-slate-800 ${p.status==='Visited'?'border-mint/65 text-mint':'border-dashed border-amber/65 text-amber'}`} title={p.name}><Icon name="pin" size={14}/><span className="truncate">{p.name}</span></button>)}
      {!nodes.length && <p className="absolute inset-x-5 top-[69%] text-center text-muted">No pins match this view. Search above to add a place.</p>}
    </div>
    {max>0 && <div className="flex items-center justify-between px-3 py-2"><button className={button} disabled={!current} onClick={()=>setPage(current-1)}>Previous</button><span className="text-muted">{current+1} / {max+1}</span><button className={button} disabled={current===max} onClick={()=>setPage(current+1)}>Next</button></div>}
  </div>
}

function Details({ place, reviews, update, close }) {
  const ref = useRef(null)
  const [error,setError] = useState('')
  const report = metrics(place,reviews)
  useEffect(()=>{ const dialog=ref.current; dialog.showModal(); return ()=>dialog.close() },[])
  async function upload(e) {
    const file=e.target.files[0]; e.target.value=''
    if (!file) return
    if (place.customPhotos.length>=5) return setError('Up to five personal photos per pin.')
    try { setError(''); update({customPhotos:[...place.customPhotos,await photoFromFile(file)]}) }
    catch (err) { setError(err.message) }
  }
  return <dialog ref={ref} onCancel={close} className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 text-slate-100 backdrop:bg-black/75 sm:p-7">
    <div className="flex items-start justify-between gap-4"><div><p className="font-bold text-rose-300">{place.state} · {category(place.name,place.state)}</p><h2 className="font-poster text-3xl font-extrabold">{place.name}</h2></div><button autoFocus className={`${button} px-3`} aria-label="Close place details" onClick={close}><Icon name="close"/></button></div>
    <div className="my-4 flex flex-wrap items-center gap-3"><button className={primary} onClick={()=>update(place.status==='Visited'?{status:'Future',visitedAt:null}:{status:'Visited',visitedAt:new Date().toISOString()})}>{place.status==='Visited'?'Move to Future':'Mark Visited'}</button><a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.lat},${place.lon}`)}&travelmode=driving`} target="_blank" rel="noreferrer" className={button}>Drive directions ↗</a></div>
    {place.visitedAt && <p className="mb-4 text-mint">Visited {new Date(place.visitedAt).toLocaleString()}</p>}
    <div className="grid gap-3 sm:grid-cols-2">{[['Visit timings','timings','text'],['Estimated cost (₹)','cost','number'],['Crowd level','crowd',['quiet','moderate','crowded']],['Privacy preference','privacy',['Only Me','Friends & Family','Public']]].map(([label,key,type])=><label key={key} className="font-bold">{label}{Array.isArray(type)?<select className={`${field} mt-1 font-normal`} value={place[key]} onChange={e=>update({[key]:e.target.value})}>{type.map(value=><option key={value}>{value}</option>)}</select>:<input type={type} min={type==='number'?0:undefined} className={`${field} mt-1 font-normal`} value={place[key]??''} onChange={e=>update({[key]:key==='cost'?(e.target.value===''?null:Math.max(0,Number(e.target.value))):e.target.value})}/>}</label>)}</div>
    <p className="mt-2 text-muted">Pins stay private. You can share a destination separately in Groups.</p>
    <p className="my-4 rounded-xl border border-line p-3 text-muted">Review reports · Day {report.day==null?'—':`${report.day}%`} · Night {report.night==null?'—':`${report.night}%`} · Cost {money(report.cost)}</p>
    <h3 className="font-bold">Category inspiration <span className="font-normal text-muted">· not a location photo</span></h3>
    <div className="mt-2 grid grid-cols-2 gap-2">{getDefaultPhotosForPlace(place.name,place.state).map(src=><Photo key={src} src={src} alt="Category inspiration" className="h-26 w-full rounded-xl object-cover"/>)}</div>
    <label className="mt-4 block font-bold">Your private photos<input type="file" accept="image/*" className={`${field} mt-2 file:mr-3 file:text-rose-200`} onChange={upload}/></label>
    {error && <p role="alert" className="mt-2 text-rose-300">{error}</p>}
    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{place.customPhotos.map((src,i)=><div key={i}><Photo src={src} alt={`Personal photo ${i+1}`} className="h-24 w-full rounded-xl object-cover"/><button className="min-h-11 px-2 text-rose-300" onClick={()=>update({customPhotos:place.customPhotos.filter((_,j)=>i!==j)})}>Remove photo {i+1}</button></div>)}</div>
  </dialog>
}

function Planner({ session, local, leave }) {
  const user = session?.user
  const scope = user?.id || (local.demo?'demo':'local')
  const [data,setData] = useState(()=>({ ...empty, ...(local?.demo?{places:demoPlaces,reviews:demoReviews}:{}), ...load(scope) }))
  const [sync,setSync] = useState(user?'Connecting…':'On this device')
  const [storageError,setStorageError] = useState(false)
  const [retry,setRetry] = useState(0)
  const [hydrated,setHydrated] = useState(false)
  const [step,setStep] = useState(0)
  const [filter,setFilter] = useState('All Places')
  const [selected,setSelected] = useState(null)
  const [gps,setGps] = useState(null)
  const [gpsOn,setGpsOn] = useState(false)
  const [gpsMessage,setGpsMessage] = useState('')
  const heading = useRef(null)
  const pending = data.pending
  const {places,reviews} = data
  useEffect(()=>{setStorageError(!save(scope,data))},[scope,data])
  useEffect(()=>{
    if (!user || hydrated) return
    let active=true
    async function pull() {
      try {
        const responses = await Promise.all([supabase.from('profiles').select('name,tastes').eq('id',scope).maybeSingle(), ...['places','reviews'].map(table=>supabase.from(table).select('id,data').eq('user_id',scope))])
        if (responses.some(r=>r.error)) throw new Error()
        if (!active) return
        const profile=responses[0].data || {name:user.user_metadata?.full_name || 'Traveler',tastes:[]}
        setData(old=>{
          const queuedProfile=old.pending.find(job=>job.table==='profiles')
          const next={...old, profile:queuedProfile?old.profile:profile, pending:responses[0].data||queuedProfile?old.pending:[...old.pending,{id:scope,table:'profiles',row:{id:scope,...profile},token:uid()}]}
          for (const [i,key] of ['places','reviews'].entries()) {
            const map=new Map(responses[i+1].data.map(row=>[row.id,{...row.data,id:row.id}]))
            old.pending.filter(job=>job.table===key).forEach(job=>map.set(job.id,job.row.data))
            next[key]=[...map.values()]
          }
          return next
        })
        setHydrated(true);setSync('Cloud connected')
      } catch { if(active) setSync('Offline · cloud unavailable') }
    }
    pull()
    return ()=>{active=false}
  },[user,scope,retry,hydrated])
  const job = pending[0]
  useEffect(()=>{
    if(!user || !hydrated || !job) return
    let active=true
    async function push(){
      setSync('Syncing…')
      try {
        const {error}=await supabase.from(job.table).upsert(job.row)
        if(error) throw error
        if(active){setData(old=>({...old,pending:old.pending.filter(item=>item.token!==job.token)}));setSync('Cloud connected')}
      } catch { if(active)setSync('Saved locally · sync pending') }
    }
    push()
    return ()=>{active=false}
  },[user,hydrated,job,retry])
  useEffect(()=>{const online=()=>setRetry(n=>n+1);window.addEventListener('online',online);return()=>window.removeEventListener('online',online)},[])
  useEffect(()=>{
    if(!gpsOn) return
    if(!navigator.geolocation){setGpsMessage('Location is unavailable in this browser.');setGpsOn(false);return}
    const watcher=navigator.geolocation.watchPosition(({coords})=>{setGps({lat:coords.latitude,lon:coords.longitude,accuracy:coords.accuracy});setGpsMessage('')},()=>{setGpsMessage('Location unavailable. Check browser permissions.');setGpsOn(false);setGps(null)},{enableHighAccuracy:true,maximumAge:15000,timeout:12000})
    return ()=>navigator.geolocation.clearWatch(watcher)
  },[gpsOn])
  function put(table, item) {
    setData(old=>({...old,[table]:old[table].some(p=>p.id===item.id)?old[table].map(p=>p.id===item.id?item:p):[...old[table],item],pending:user?[...old.pending.filter(p=>p.table!==table||p.id!==item.id),{table,id:item.id,row:{id:item.id,user_id:scope,data:item},token:uid()}]:old.pending}))
  }
  function storeProfile(profile) {
    setData(old=>({...old,profile,pending:user?[...old.pending.filter(job=>job.table!=='profiles'),{table:'profiles',id:scope,row:{id:scope,...profile},token:uid()}]:old.pending}))
  }
  function switchStep(i){setStep(i);requestAnimationFrame(()=>heading.current?.focus())}
  const visible = places.filter(p=>{const m=metrics(p,reviews);return filter==='All Places'||filter===p.status||(filter==='Day 80%+'&&m.day>=80)||(filter==='Under ₹2k'&&m.cost!=null&&m.cost<2000)})
  const ranked=places.map(p=>{const distance=haversine(gps,p);const report=metrics(p,reviews);return {p,distance,report,score:(distance==null?0:100/(1+distance/50))+(report.day??0)-(p.status==='Visited'?25:0)}}).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name))
  const place = places.find(p=>p.id===selected)
  const name = data.profile?.name || local?.name || user?.user_metadata?.full_name || 'Traveler'
  return <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4"><Brand/><div className="flex flex-wrap items-center gap-3"><span className="flex items-center gap-2 text-muted"><Icon name="lock" size={15}/>{local?.demo?'Sample workspace':sync}</span>{user && /unavailable|pending/.test(sync) && <button className={button} onClick={()=>setRetry(n=>n+1)}>Retry sync</button>}<button className={button} onClick={leave}>{user?'Sign out':'Switch profile'}</button></div></header>
    <details className="mt-2"><summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 font-bold text-muted"><Icon name="people" size={16}/> Travel profile</summary><div className={`${panel} flex max-w-xl flex-col gap-3 p-4`}><label className="font-bold">Display name<input className={`${field} mt-1`} key={`${scope}-${hydrated}`} defaultValue={name} maxLength={50} onBlur={e=>{const value=e.target.value.trim();if(value&&value!==name)storeProfile({name:value,tastes:data.profile?.tastes||local?.tastes||[]})}}/></label><fieldset><legend className="mb-2 font-bold">Travel tastes</legend><div className="flex flex-wrap gap-2">{tastes.map(tag=>{const current=data.profile?.tastes||local?.tastes||[];return <button key={tag} aria-pressed={current.includes(tag)} className={`${button} rounded-full ${current.includes(tag)?'border-rose-400 text-rose-200':''}`} onClick={()=>storeProfile({name,tastes:current.includes(tag)?current.filter(t=>t!==tag):[...current,tag]})}>{tag}</button>})}</div></fieldset></div></details>
    <nav aria-label="Travel workflow" className="my-5 grid grid-cols-2 gap-2 lg:grid-cols-4">{steps.map(([label,icon],i)=><button key={label} aria-current={step===i?'step':undefined} onClick={()=>switchStep(i)} className={`flex min-h-14 items-center gap-2 rounded-xl border px-3 text-left font-bold sm:px-4 ${step===i?'border-rose-500/70 bg-[#2b1927] text-rose-200':'border-line bg-panel text-muted hover:text-white'}`}><Icon name={icon}/><span>{i+1}. {label}</span></button>)}</nav>
    {storageError && <p role="alert" className="mb-3 text-rose-200">Device storage is unavailable or full. Recent changes may be lost.</p>}
    <section className="relative isolate mb-6 flex min-h-[212px] flex-col justify-end overflow-hidden rounded-2xl border border-line bg-[#172932] p-5 sm:p-8"><Photo src={hero} alt="Munnar tea hills" className="absolute inset-0 -z-20 size-full object-cover object-[center_52%]"/><div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#090d17] via-[#101523ba] to-[#0d10172c]"/><div className="mb-3 flex items-center gap-2 font-extrabold tracking-widest text-rose-200"><Icon name="compass" size={16}/> THE TRAVEL ATLAS</div><h1 className="font-poster text-[clamp(2.3rem,6vw,4.15rem)] leading-none font-extrabold tracking-[-.045em]">Your world, <span className="text-[#ff899e]">connected.</span></h1><p className="mt-3 max-w-lg leading-6 text-slate-200">Welcome, {name}. Leave memories, travel safely.</p><span className="mt-4 flex w-fit items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-slate-100 sm:absolute sm:right-5 sm:bottom-5"><Icon name="pin" size={14}/> Munnar, Kerala</span></section>
    <main key={step} className="animate-pop">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 font-extrabold tracking-widest text-rose-300">STEP 0{step+1} / 04</p><h2 ref={heading} tabIndex={-1} className="font-poster text-3xl font-extrabold tracking-tight">{['Pin your places','Find your next stop','Safety & photos','Travel together'][step]}</h2></div><button className={button} aria-pressed={gpsOn} onClick={()=>{setGpsOn(!gpsOn);setGps(null);setGpsMessage('')}}>{gps ? <span className="relative size-2 rounded-full bg-mint"><span className="absolute inset-0 rounded-full bg-mint animate-pulse-live pulse-live"/></span>:<Icon name="gps"/>}{gps?'Live GPS':gpsOn?'Locating…':'Enable GPS'}</button></div>
      {gpsMessage && <p role="status" className="mb-3 text-amber">{gpsMessage}</p>}
      {step===0 && <><div className="mb-3"><Search pin={item=>{const existing=places.find(p=>p.osm===item.osm);if(!existing){put('places',item);setFilter('All Places')}setSelected(existing?.id||item.id)}}/></div><div className="mb-4 flex flex-wrap gap-2">{filters.map(label=><button key={label} aria-pressed={filter===label} className={`${button} rounded-full ${filter===label?'border-rose-500/70 bg-[#2b1927] text-rose-200':'text-muted'}`} onClick={()=>setFilter(label)}>{label}</button>)}</div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_305px]"><MindMap key={filter} places={visible} open={setSelected}/><aside className={`${panel} p-4`}><h3 className="font-poster text-xl font-extrabold">Your pins <span className="ml-1 font-sans text-sm text-muted">{visible.length}</span></h3><div className="mt-3 grid gap-2">{visible.length?visible.map(p=><button key={p.id} onClick={()=>setSelected(p.id)} className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-card p-2.5 text-left hover:border-slate-500"><span className={`grid size-8 shrink-0 place-items-center rounded-lg bg-ink ${p.status==='Visited'?'text-mint':'text-amber'}`}><Icon name="pin" size={16}/></span><span className="min-w-0 flex-1"><b className="block break-words">{p.name}</b><span className="text-muted">{p.state}</span></span><span className={p.status==='Visited'?'text-mint':'text-amber'}>{p.status}</span></button>):<p className="text-muted">Pinned places will appear here.</p>}</div></aside></div>
        <a className="mt-2 inline-flex min-h-11 items-center text-muted underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></>}
      {step===1 && <><p className="mb-4 text-muted">Ranked by proximity and reported daytime safety, with a penalty for places you’ve visited. {gps?'Distances are from your live position.':'Enable GPS to include distance.'}</p>{!ranked.length && <p className={`${panel} p-5 text-muted`}>Pin a destination to receive suggestions.</p>}<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ranked.map(({p,distance,report},i)=><button key={p.id} className={`${panel} overflow-hidden text-left hover:border-rose-400`} onClick={()=>setSelected(p.id)}><Photo src={getDefaultPhotosForPlace(p.name,p.state)[0]} alt={`${category(p.name,p.state)} travel inspiration`} className="h-32 w-full object-cover"/><div className="p-4"><p className="font-bold text-rose-300">#{i+1} · {p.state}</p><h3 className="font-poster text-2xl font-extrabold">{p.name}</h3><p className="mt-2 text-muted">{distance==null?'Distance unavailable':`${distance.toFixed(1)} km`} · Day {report.day==null?'unrated':`${report.day}%`} · {p.status}</p></div></button>)}</div></>}
      {step===2 && <ReviewsView places={places} reviews={reviews} gps={gps} add={r=>put('reviews',r)} open={setSelected}/>}
      {step===3 && <GroupsView user={user} name={name} places={places} groups={data.groups} setGroups={groups=>setData(old=>({...old,groups}))}/>}
    </main>
    <footer className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ink/95 py-3 backdrop-blur"><span className="text-muted">{step<3?`Up next: ${steps[step+1][0]}`:'Your trip starts with a pin.'}</span><button className={primary} onClick={()=>switchStep((step+1)%4)}>{step<3?'Move to Next':'Back to Mind Map'} <Icon name="arrow"/></button></footer>
    {place && <Details key={place.id} place={place} reviews={reviews} close={()=>setSelected(null)} update={changes=>put('places',{...place,...changes})}/>}
  </div>
}

export default function App() {
  const [session,setSession]=useState(null)
  const [local,setLocal]=useState(()=>load('active').profile||null)
  const [showSplash,setShowSplash]=useState(true)
  const [fading,setFading]=useState(false)
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next))
    const first=setTimeout(()=>setFading(true),1050)
    const second=setTimeout(()=>setShowSplash(false),1370)
    return()=>{subscription.unsubscribe();clearTimeout(first);clearTimeout(second)}
  },[])
  function start(profile){save('active',{profile});setLocal(profile)}
  async function leave(){if(session){const {error}=await supabase.auth.signOut();if(error){setNotice(error.message);return}}save('active',{profile:null});setLocal(null);setNotice('')}
  return <>{notice&&<p role="alert" className="px-4 py-2 text-rose-300">{notice}</p>}{session||local?<Planner key={session?.user.id||(local.demo?'demo':'local')} session={session} local={local} leave={leave}/>:<Login start={start} demo={()=>start({name:'Explorer',demo:true})}/>}
    {showSplash && <div className={`fixed inset-0 z-50 grid place-items-center bg-ink transition-opacity duration-300 ${fading?'pointer-events-none opacity-0':''}`}><div className="text-center animate-pop"><div className="flex justify-center"><Brand/></div><p className="mt-4 tracking-widest text-muted">Leave memories, travel safely</p></div><button autoFocus className={`${button} absolute right-5 bottom-5`} onClick={()=>setShowSplash(false)}>Skip →</button></div>}</>
}
