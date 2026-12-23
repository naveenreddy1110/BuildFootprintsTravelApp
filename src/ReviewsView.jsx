import { useState } from 'react'
import { haversine, metrics, money, uid } from './travel'
import { button, field, Icon, panel, primary } from './ui'

export default function ReviewsView({ places, reviews, gps, add, open }) {
  const [destination,setDestination] = useState('')
  const [period,setPeriod] = useState('All times')
  const [reviewPeriod,setReviewPeriod] = useState('Day')
  const [safe,setSafe] = useState('yes')
  const [cost,setCost] = useState('')
  const [text,setText] = useState('')
  const [message,setMessage] = useState('')
  const place = places.find(p=>p.id===destination)||places[0]
  const report = place&&metrics(place,reviews)
  const distance = haversine(gps,place)
  const verified = distance!=null&&distance<=1&&gps.accuracy<=500
  const shown = reviews.filter(r=>r.placeId===place?.id&&(period==='All times'||r.period===period))
  if (!place) return <p className={`${panel} p-5 text-muted`}>Pin a destination before adding a safety report or travel photo.</p>
  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <section className={`${panel} p-5`}><div className="grid gap-3 sm:grid-cols-2"><label className="font-bold">Destination<select className={`${field} mt-1`} value={place.id} onChange={e=>{setDestination(e.target.value);setMessage('')}}>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="font-bold">Review time<select className={`${field} mt-1`} value={period} onChange={e=>setPeriod(e.target.value)}>{['All times','Day','Night'].map(value=><option key={value}>{value}</option>)}</select></label></div>
      <div className="my-4 grid grid-cols-3 gap-2">{[['Day',report.day==null?'—':`${report.day}%`],['Night',report.night==null?'—':`${report.night}%`],['Trip cost',money(report.cost)]].map(([label,value])=><div key={label} className="rounded-xl border border-line bg-ink p-2 sm:p-3"><div className="text-muted">{label}</div><b className="break-words text-lg text-mint sm:text-xl">{value}</b></div>)}</div>
      <p className="mb-3 text-muted">Based on reports in this workspace, not a forecast or safety guarantee. Trip cost uses reported costs when available.</p>
      <button className={button} onClick={()=>open(place.id)}><Icon name="pin"/> Place details & photos</button>
      <h3 className="mt-5 mb-2 font-poster text-xl font-extrabold">Travel reports</h3>
      {!shown.length&&<p className="text-muted">No reports match these filters.</p>}
      <ul className="grid gap-2">{shown.map(r=><li key={r.id} className="rounded-xl border border-line bg-card p-3"><div className="flex flex-wrap gap-2 font-bold"><span>{r.period} · {r.safe?'Felt safe':'Felt unsafe'}</span>{r.verified&&<span className="text-mint">GPS verified on device</span>}</div><p className="mt-1 break-words text-muted">{r.text}</p>{r.cost!=null&&<p className="mt-1">{money(r.cost)}</p>}</li>)}</ul>
    </section>
    <form className={`${panel} grid gap-3 p-5`} onSubmit={e=>{e.preventDefault();if(!text.trim())return;add({id:uid(),placeId:place.id,period:reviewPeriod,safe:safe==='yes',cost:cost===''?null:Number(cost),text:text.trim(),verified,createdAt:new Date().toISOString()});setText('');setCost('');setPeriod('All times');setMessage('Report added. The destination averages have been updated.')}}>
      <h3 className="font-poster text-2xl font-extrabold">Add a safety report</h3><p className="text-muted">{verified?'GPS verified on device. Your live coordinates are not saved.':'Enable GPS within 1 km of the pin to add a device-verified badge.'}</p>
      <div className="grid grid-cols-2 gap-3"><label className="font-bold">Time of visit<select className={`${field} mt-1`} value={reviewPeriod} onChange={e=>setReviewPeriod(e.target.value)}><option>Day</option><option>Night</option></select></label><label className="font-bold">Did you feel safe?<select className={`${field} mt-1`} value={safe} onChange={e=>setSafe(e.target.value)}><option value="yes">Yes</option><option value="no">No</option></select></label></div>
      <label className="font-bold">Trip cost (₹)<input type="number" min="0" step="0.01" value={cost} onChange={e=>setCost(e.target.value)} className={`${field} mt-1`} placeholder="Optional"/></label>
      <label className="font-bold">Your experience<textarea required maxLength={1200} value={text} onChange={e=>setText(e.target.value)} rows={3} className={`${field} mt-1`} placeholder="What should another traveler know?"/></label><button className={primary}>Submit report</button><p role="status" className="text-mint">{message}</p>
    </form>
  </div>
}
