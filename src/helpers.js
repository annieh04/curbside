// Mapbox API
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

// Turns a place name like "Fremont" into { name, center: [lat, lng] }
export async function geocode(text) {
  const url =
    'https://api.mapbox.com/search/geocode/v6/forward' +
    `?q=${encodeURIComponent(text)}` +
    '&proximity=-122.3321,47.6062' +
    `&access_token=${MAPBOX_TOKEN}`
  const res = await fetch(url)
  const data = await res.json()
  if (!data.features || data.features.length === 0) return null
  const [lng, lat] = data.features[0].geometry.coordinates
  return { name: text, center: [lat, lng] }
}

// 18 -> "6:00 pm"
export function formatHour(hour) {
  const suffix = hour >= 12 ? 'pm' : 'am'
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return `${h12}:00 ${suffix}`
}

// 18 -> "6 pm"
export function shortHour(hour) {
  const suffix = hour >= 12 ? 'pm' : 'am'
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return `${h12} ${suffix}`
}

// The part of the schedule that a given hour falls in
export function getSegment(block, hour) {
  return block.schedule.find((seg) => hour >= seg.start && hour < seg.end)
}

// Price per hour at a given hour: a number, 0 if free, or null if no parking
export function getRate(block, hour) {
  const seg = getSegment(block, hour)
  if (!seg || seg.type === 'free') return 0
  if (seg.type === 'noparking') return null
  return seg.rate
}

// Total cost if you arrive at `hour` and stay the max time.
// Returns null if there's a no-parking time during the stay.
export function estimateTotal(block, hour) {
  let total = 0
  for (let h = hour; h < hour + block.limitHours; h++) {
    const rate = getRate(block, h)
    if (rate === null) return null
    total += rate
  }
  return total
}