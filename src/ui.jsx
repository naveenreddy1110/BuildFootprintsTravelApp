import { useState } from 'react'

const paths = {
  pin:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  compass:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z M16 8l-2 6-6 2 2-6z',
  shield:'M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z M9 12l2 2 4-4',
  people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M22 21v-2a4 4 0 0 0-3-4 M17 3a4 4 0 0 1 0 8',
  search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z M15 15l5 5',
  gps:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z M12 2v4m0 12v4M2 12h4m12 0h4 M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
  arrow:'M4 12h15m-6-6 6 6-6 6', lock:'M5 10h14v11H5z M8 10V6a4 4 0 1 1 8 0v4', plus:'M12 5v14M5 12h14', close:'m6 6 12 12M18 6 6 18'
}
export function Icon({ name, size = 18 }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name] || paths.pin}/></svg> }
export const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 font-bold hover:border-slate-500'
export const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#be123c] px-5 font-extrabold text-white hover:bg-[#a71136]'
export const field = 'min-h-11 w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-100 placeholder:text-muted'
export const panel = 'rounded-2xl border border-line bg-panel'
export function Photo({ src, alt, className = '' }) {
  const [failed, setFailed] = useState('')
  return src && src !== failed ? <img src={src} alt={alt} className={className} onError={() => setFailed(src)} /> : <div className={`${className} grid place-items-center bg-gradient-to-br from-[#25394a] to-[#241727] text-muted`} role="img" aria-label={`${alt}: image unavailable`}><Icon name="map" size={25}/></div>
}
export function Brand() { return <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#be123c] text-white"><Icon name="pin" size={23}/></span><span className="font-poster text-2xl font-extrabold tracking-tight">Footprints<span className="text-accent">.</span></span></div> }
