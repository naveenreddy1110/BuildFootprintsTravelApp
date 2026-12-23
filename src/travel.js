export const tastes = ['Hills', 'Beaches', 'Heritage', 'Temples', 'Budget', 'Solo', 'Family']
export const money = (amount) => amount == null ? '—' : `₹${Number(amount).toLocaleString('en-IN')}`
export const uid = () => crypto.randomUUID()
export const storageKey = 'footprints_app_v2'
export function load(scope) {
  try { return JSON.parse(localStorage.getItem(storageKey) || '{}')?.[scope] || {} } catch { return {} }
}
export function save(scope, value) {
  try { localStorage.setItem(storageKey, JSON.stringify({ ...JSON.parse(localStorage.getItem(storageKey) || '{}'), [scope]: value })); return true }
  catch {
    try {
      const raw = localStorage.getItem(storageKey)
      JSON.parse(raw || '{}')
    } catch {
      try { localStorage.setItem(storageKey, JSON.stringify({ [scope]: value })); return true } catch { /* storage unavailable */ }
    }
    return false
  }
}
export const empty = { profile: null, places: [], reviews: [], groups: [], pending: [] }
export const blankPlace = { status: 'Future', visitedAt: null, crowd: 'moderate', privacy: 'Only Me', timings: '', cost: null, customPhotos: [] }
export function category(name, state = '') {
  const text = `${name} ${state}`.toLowerCase()
  if (/mahabalipuram|hampi|madurai|temple|heritage|fort|mysur/.test(text)) return 'Heritage'
  if (/beach|coast|goa|kovalam|marina|gokarna/.test(text)) return 'Coastal'
  if (/hill|mount|ooty|kodaikanal|munnar|coorg|darjeeling|wayanad|shimla/.test(text)) return 'Highlands'
  return 'Explore'
}
export function getDefaultPhotosForPlace(name, state) {
  const type = category(name, state)
  return type === 'Highlands' ? ['/footprints-hero.webp'] : type === 'Coastal' ? ['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=960&q=80'] : type === 'Heritage' ? ['https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=960&q=80'] : []
}
export function haversine(a, b) {
  if (!a || !b || a.lat == null || a.lon == null || b.lat == null || b.lon == null) return null
  const rad = Math.PI / 180
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function metrics(place, reviews) {
  const list = reviews.filter(r => r.placeId === place.id)
  const probability = period => {
    const rows = list.filter(r => r.period === period)
    return rows.length ? Math.round(100 * rows.filter(r => r.safe).length / rows.length) : null
  }
  const costs = list.filter(r => r.cost != null).map(r => r.cost)
  return { day: probability('Day'), night: probability('Night'), cost: costs.length ? Math.round(costs.reduce((a,b) => a+b,0) / costs.length) : place.cost }
}
export const demoPlaces = [
  ['Munnar','Kerala',10.0889,77.0595,'Visited',1800], ['Hampi','Karnataka',15.335,76.46,'Future',2400],
  ['Goa','Goa',15.30,74.12,'Future',3500], ['Ooty','Tamil Nadu',11.41,76.69,'Visited',1600],
  ['Madurai','Tamil Nadu',9.93,78.12,'Future',1900]
].map(([name,state,lat,lon,status,cost], i) => ({ ...blankPlace, id: `sample-${i}`, name,state,lat,lon,status,cost, visitedAt: status === 'Visited' ? new Date(Date.now() - (i + 2) * 86400000).toISOString() : null }))
export const demoReviews = [{ id:'sample-review', placeId:'sample-0', period:'Day', safe:true, cost:1800, text:'Easy to explore the tea trails during daylight.', verified:false }]

export async function photoFromFile(file) {
  if (!file?.type.startsWith('image/') || file.size > 12_000_000) throw new Error('Choose an image under 12 MB.')
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', .74)
}
