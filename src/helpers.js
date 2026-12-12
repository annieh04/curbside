// Mapbox API
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Limits searches to the Seattle area: west, south, east, north
const SEATTLE_BBOX = '-122.46,47.48,-122.22,47.74'

// Turns a place name like "Miro Tea" or "Fremont" into { name, address, center: [lat, lng] }
export async function geocode(text) {
  const url =
    'https://api.mapbox.com/search/searchbox/v1/forward' +
    `?q=${encodeURIComponent(text)}` +
    '&proximity=-122.3321,47.6062' + // prefer results near downtown Seattle
    `&bbox=${SEATTLE_BBOX}` +       // only return results inside Seattle
    '&country=US' +
    '&limit=1' +
    `&access_token=${MAPBOX_TOKEN}`

  const res = await fetch(url)
  const data = await res.json()
  if (!data.features || data.features.length === 0) return null

  const feature = data.features[0]
  const [lng, lat] = feature.geometry.coordinates
  return {
    name: feature.properties.name || text, // e.g. "Miro Tea"
    address: feature.properties.full_address,
    center: [lat, lng],
  }
}

// ---------- Search suggestions (autocomplete) ----------

// Asks Mapbox for places that match what's typed so far (no coordinates yet).
// Gives back [{ id, name, detail, type }]. Uses one session token per search.
export async function suggestPlaces(text, sessionToken) {
  const url =
    'https://api.mapbox.com/search/searchbox/v1/suggest' +
    `?q=${encodeURIComponent(text)}` +
    '&proximity=-122.3321,47.6062' +
    `&bbox=${SEATTLE_BBOX}` +
    '&country=US' +
    '&types=poi,address,street,neighborhood,locality,place' +
    '&limit=6' +
    `&session_token=${sessionToken}` +
    `&access_token=${MAPBOX_TOKEN}`

  const res = await fetch(url)
  if (!res.ok) return []
  const data = await res.json()
  return (data.suggestions || []).map((s) => ({
    id: s.mapbox_id,
    name: s.name,
    detail: s.place_formatted || s.full_address || '',
    type: s.feature_type,
  }))
}

// Gets the location of a suggestion the user picked: { name, address, center: [lat, lng] }
export async function retrievePlace(id, sessionToken) {
  const url =
    `https://api.mapbox.com/search/searchbox/v1/retrieve/${encodeURIComponent(id)}` +
    `?session_token=${sessionToken}` +
    `&access_token=${MAPBOX_TOKEN}`

  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  const feature = data.features?.[0]
  if (!feature) return null
  const [lng, lat] = feature.geometry.coordinates
  return {
    name: feature.properties.name,
    address: feature.properties.full_address,
    center: [lat, lng],
  }
}

// A new random ID for each search session (Mapbox bills per session)
export function newSessionToken() {
  return crypto.randomUUID()
}

// ---------- Recent searches (kept in this browser only) ----------
// Only names are kept. The location is looked up again when a recent search is picked,
// because Mapbox's search results are only for temporary use.

const RECENT_KEY = 'curbside:recent'
const RECENT_MAX = 5

export function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || []
  } catch {
    return []
  }
}

export function addRecentSearch(name) {
  if (!name) return
  try {
    const others = getRecentSearches().filter((n) => n.toLowerCase() !== name.toLowerCase())
    localStorage.setItem(RECENT_KEY, JSON.stringify([name, ...others].slice(0, RECENT_MAX)))
  } catch {
    // storage can be unavailable (private browsing); recent searches just won't be kept
  }
}

// ---------- Time formatting ----------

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

// The schedule for a day: 0 = Sunday, 6 = Saturday, anything else = weekday
export function getSchedule(block, day) {
  if (day === 0) return block.schedules.sunday 
  if (day === 6) return block.schedules.saturday
  return block.schedules.weekday
}

// The part of the schedule that a given hour falls in
export function getSegment(block, hour, day) {
  return getSchedule(block, day).find((seg) => hour >= seg.start && hour < seg.end)
}

// Price per hour: a number, 0 if free, or null if no parking
export function getRate(block, hour, day) {
  const seg = getSegment(block, hour, day)
  if (!seg || seg.type === 'free') return 0
  if (seg.type === 'noparking') return null
  return seg.rate
}

// Hours you can arrive (8 am–9 pm) and leave (9 am–10 pm)
export const ARRIVE_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]
export const LEAVE_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

// What a stay costs if you arrive at `hour` and stay `stay` hours.
// Gives back:
//   total      – dollars for the whole stay (0 if free), or null if there's a no-parking time
//   noParkingAt – the first hour you'd have to move your car, or null
//   overLimit  – true if the stay is longer than the block's time limit
export function estimateStay(block, hour, day, stay) {
  let total = 0
  for (let h = hour; h < hour + stay; h++) {
    const rate = getRate(block, h, day)
    if (rate === null) return { total: null, noParkingAt: h, overLimit: false }
    total += rate
  }
  const overLimit = block.limitHours != null && stay > block.limitHours
  return { total, noParkingAt: null, overLimit }
}

// Asks the browser for the user's location.
// Gives back { name, center: [lat, lng], isMyLocation: true }, or throws an error message.
export function getMyLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject('Your browser can’t share your location.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          name: 'Your location',
          center: [position.coords.latitude, position.coords.longitude],
          isMyLocation: true,
        })
      },
      (error) => {
        if (error.code === 1) reject('Location access is off. Allow it in your browser settings to use this.')
        else reject('Couldn’t find your location. Try again or search a place.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  })
}

// The default arrival: the current time rounded up to the next hour, kept within 8 am–9 pm.
// Gives back { hour, day }. After 9 pm, it moves to 8 am the next day.
export function getDefaultArrival() {
  const now = new Date()
  let hour = now.getHours()
  let day = now.getDay()

  // Round up: 5:00 stays 5, but 5:01 becomes 6
  if (now.getMinutes() > 0 || now.getSeconds() > 0) hour += 1

  if (hour < 8) hour = 8 // too early: first paid hour
  if (hour > 21) {
    hour = 8               // too late to arrive and still leave by 10 pm: 8 am tomorrow
    day = (day + 1) % 7    // Saturday (6) wraps around to Sunday (0)
  }
  return { hour, day }
}

// How full a block usually is at an hour, from availability.json.
// Gives back { share, label } (share is 0 to 1+), or null when there's no estimate.
export function getAvailability(block, hour, day) {
  if (!block.availability || day === 0) return null // no paid parking data on Sundays
  const hours = day === 6 ? block.availability.saturday : block.availability.weekday
  const share = hours?.[hour - 8]
  if (share == null) return null

  let label = 'Usually open'
  if (share >= 0.85) label = 'Usually full'
  else if (share >= 0.6) label = 'Usually busy'
  return { share, label }
}