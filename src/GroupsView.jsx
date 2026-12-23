import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { haversine, money, photoFromFile, uid } from './travel'
import { button, field, Icon, panel, Photo, primary } from './ui'

export default function GroupsView({user,name,places,groups,setGroups}) {
  const [cloud,setCloud]=useState([])
  const [selected,setSelected]=useState('')
  const [title,setTitle]=useState('')
  const [invite,setInvite]=useState('')
  const [member,setMember]=useState('')
  const [pin,setPin]=useState('')
  const [expense,setExpense]=useState('')
  const [amount,setAmount]=useState('')
  const [payer,setPayer]=useState('')
  const [message,setMessage]=useState('')
  const list=user?cloud:groups
  const trip=list.find(g=>g.id===selected)||list[0]
  async function refresh(notify=true) {
    if (!user) return
    try {
      const {data,error}=await supabase.from('trip_groups').select('id,title,invite_code,trip_members(user_id,name),trip_events(id,kind,data)').order('created_at')
      if(error)throw error
      setCloud(data.map(g=>({...g,members:g.trip_members.map(m=>({id:m.user_id,name:m.name})),events:g.trip_events})))
    } catch { if(notify)setMessage('Could not load shared trips. Check the connection and schema, then refresh.') }
  }
  useEffect(()=>{if(!user)return;refresh();const timer=setInterval(()=>refresh(false),12000);return()=>clearInterval(timer)},[user?.id])
  async function rpc(fn,args) {
    try {const {data,error}=await supabase.rpc(fn,args);if(error)throw error;await refresh();return data}
    catch(error){setMessage(error.message||'Unable to update the trip.');return null}
  }
  async function create(e){
    e.preventDefault()
    if(!title.trim())return
    setMessage('')
    if(user){
      const id=await rpc('create_footprints_trip',{trip_title:title.trim(),member_name:name})
      if(!id)return
      setSelected(id)
    } else {
      const id=uid()
      setGroups([...groups,{id,title:title.trim(),members:[{id:uid(),name}],events:[]}]);setSelected(id)
    }
    setTitle('')
  }
  async function join(e){e.preventDefault();setMessage('');const id=await rpc('join_footprints_trip',{code:invite.trim(),member_name:name});if(id){setSelected(id);setInvite('')}}
  async function addEvent(kind,data){
    setMessage('')
    const id=uid()
    if(user){
      try {const {error}=await supabase.from('trip_events').insert({id,group_id:trip.id,author_id:user.id,kind,data});if(error)throw error;await refresh();return true}
      catch(error){setMessage(error.message||'Unable to share this item.');return false}
    }
    setGroups(groups.map(g=>g.id===trip.id?{...g,events:[...g.events,{id,kind,data}]}:g))
    return true
  }
  const pins=trip?.events.filter(e=>e.kind==='pin')||[]
  const photos=trip?.events.filter(e=>e.kind==='photo')||[]
  const expenses=trip?.events.filter(e=>e.kind==='expense')||[]
  const members=trip?.members||[]
  const sorted=[...members].sort((a,b)=>a.id.localeCompare(b.id))
  const total=expenses.reduce((n,e)=>n+e.data.cents,0)
  const currentPin=places.find(p=>p.id===pin)||places[0]
  const currentPayer=members.find(m=>m.id===payer)||members[0]
  return <div className="space-y-4">
    <section className={`${panel} grid gap-3 p-4 lg:grid-cols-2`}><form className="flex items-end gap-2" onSubmit={create}><label className="min-w-0 flex-1 font-bold">New trip group<input required maxLength={80} className={`${field} mt-1`} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Western Ghats weekend"/></label><button className={primary}>Create</button></form>
      {user?<form className="flex items-end gap-2" onSubmit={join}><label className="min-w-0 flex-1 font-bold">Join with invite code<input required className={`${field} mt-1`} value={invite} onChange={e=>setInvite(e.target.value)} placeholder="Paste an invite code"/></label><button className={button}>Join</button></form>:<p className="self-end text-muted">Local groups are stored on this device. Sign in to create a shared trip and invite others.</p>}
    </section>
    {message&&<p role="status" className="text-rose-200">{message}</p>}
    {user&&<button className={button} onClick={()=>refresh()}>Refresh shared trips</button>}
    {list.length>0&&<div className="flex flex-wrap gap-2">{list.map(g=><button key={g.id} aria-pressed={trip?.id===g.id} className={`${button} ${trip?.id===g.id?'border-rose-400 text-rose-200':''}`} onClick={()=>{setSelected(g.id);setMessage('')}}>{g.title}</button>)}</div>}
    {!trip&&<p className={`${panel} p-5 text-muted`}>Create a trip to plan destinations, share photos, and split costs.</p>}
    {trip&&<div className="grid items-start gap-4 lg:grid-cols-2">
      <section className={`${panel} space-y-4 p-5`}><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="break-all font-poster text-2xl font-extrabold">{trip.title}</h3>{user&&<button className={button} onClick={async()=>{try{await navigator.clipboard.writeText(trip.invite_code);setMessage('Invite code copied. Anyone with the code can join.')}catch{setMessage('Copy the invite code shown below.')}}}>Copy invite code</button>}</div>
        {user&&<div className="break-all rounded-xl border border-line bg-ink p-3 text-muted">Invite code: <code className="text-mint">{trip.invite_code}</code></div>}
        <div><h4 className="mb-2 font-bold">Members · {members.length}</h4><ul className="flex flex-wrap gap-2">{members.map(m=><li key={m.id} className="rounded-full border border-line px-3 py-1.5">{m.name}</li>)}</ul></div>
        {!user&&<form className="flex items-end gap-2" onSubmit={e=>{e.preventDefault();if(member.trim()){setGroups(groups.map(g=>g.id===trip.id?{...g,members:[...g.members,{id:uid(),name:member.trim()}]}:g));setMember('')}}}><label className="min-w-0 flex-1 font-bold">Add local member<input required maxLength={50} className={`${field} mt-1`} value={member} onChange={e=>setMember(e.target.value)}/></label><button className={button}>Add</button></form>}
        <div><h4 className="mb-2 font-bold">Shared destination map</h4><div className="rounded-xl border border-line bg-ink p-4"><div className="flex items-center gap-2 font-extrabold text-rose-200"><Icon name="map"/> India</div><ul className="ml-2 mt-1 border-l border-dashed border-rose-400/70 pl-4">{pins.map(e=><li key={e.id} className="flex items-center gap-2 py-2 text-amber"><Icon name="pin" size={15}/>{e.data.name} <span className="text-muted">{e.data.state}</span></li>)}</ul>{!pins.length&&<p className="mt-2 text-muted">No shared destinations yet.</p>}</div></div>
        {currentPin&&<form className="flex items-end gap-2" onSubmit={e=>{e.preventDefault();if(pins.some(r=>r.data.name===currentPin.name&&haversine(r.data,currentPin)===0)){setMessage('That destination is already on the group map.');return}const {name,state,lat,lon}=currentPin;addEvent('pin',{name,state,lat,lon})}}><label className="min-w-0 flex-1 font-bold">Share a destination<select className={`${field} mt-1`} value={currentPin.id} onChange={e=>setPin(e.target.value)}>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button className={button}>Share pin</button></form>}
        <div><h4 className="font-bold">Trip photo gallery</h4><label className="mt-2 block text-muted">Share a photo with this group<input className={`${field} mt-1 file:mr-3 file:text-rose-200`} type="file" accept="image/*" onChange={async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{await addEvent('photo',{src:await photoFromFile(file)})}catch(error){setMessage(error.message)}}}/></label><div className="mt-3 grid grid-cols-2 gap-2">{photos.map((e,i)=><Photo key={e.id} src={e.data.src} alt={`Shared trip photo ${i+1}`} className="h-28 w-full rounded-xl object-cover"/>)}</div></div>
      </section>
      <section className={`${panel} p-5`}><h3 className="font-poster text-2xl font-extrabold">Expense splitter</h3><p className="my-2 text-muted">Total {money(total/100)} · Split equally across current members.</p>
        <form className="my-4 grid gap-3" onSubmit={async e=>{e.preventDefault();if(!expense.trim()||!currentPayer)return;if(await addEvent('expense',{label:expense.trim(),cents:Math.round(Number(amount)*100),payer:currentPayer.id})){setExpense('');setAmount('')}}}>
          <label className="font-bold">Expense<input required maxLength={80} className={`${field} mt-1`} value={expense} onChange={e=>setExpense(e.target.value)} placeholder="e.g. Taxi"/></label>
          <div className="grid grid-cols-2 gap-3"><label className="font-bold">Amount (₹)<input required type="number" min=".01" max="10000000" step=".01" className={`${field} mt-1`} value={amount} onChange={e=>setAmount(e.target.value)}/></label><label className="font-bold">Paid by<select className={`${field} mt-1`} value={currentPayer?.id||''} onChange={e=>setPayer(e.target.value)}>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div><button className={primary}>Add expense</button>
        </form>
        <ul className="space-y-2">{sorted.map((m,i)=>{const paid=expenses.filter(e=>e.data.payer===m.id).reduce((n,e)=>n+e.data.cents,0);const share=Math.floor(total/sorted.length)+(i<total%sorted.length?1:0);const balance=paid-share;return <li key={m.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-line bg-card p-3"><div><b>{m.name}</b><p className="text-muted">Paid {money(paid/100)}</p></div><b className={balance<0?'text-amber':'text-mint'}>{balance===0?'Settled':`${balance>0?'Gets back':'Owes'} ${money(Math.abs(balance)/100)}`}</b></li>})}</ul>
        {!!expenses.length&&<ul className="mt-4 space-y-2 border-t border-line pt-3 text-muted">{expenses.map(e=><li key={e.id} className="break-words">{e.data.label} · {money(e.data.cents/100)} · {members.find(m=>m.id===e.data.payer)?.name||'Member'}</li>)}</ul>}
      </section>
    </div>}
  </div>
}
