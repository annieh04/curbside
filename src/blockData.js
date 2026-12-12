import * as turf from '@turf/turf'

export const DAY_START = 8 // 8 am
export const DAY_END = 22  // 10 pm

const RADIUS_METERS = 400    // about a 5-minute walk
const MAX_BLOCKS = 25        // most blocks to show at once
const WALK_FEET_PER_MIN = 264 // normal walking speed

// Paid blocks
function isPaidBlock(p) {
  return p.PARKING_CATEGORY === 'Paid Parking' && p.PAID_SPACES > 0
}

// Free spaces on a block: unrestricted plus time-limited
function freeSpaces(p) {
  return (p.UNRESTRICTED || 0) + (p.TL_SPACES || 0)
}

// Keep blocks where you can park: paid, or free (with or without a time limit)
export function isParkable(feature) {
  const p = feature.properties
  return isPaidBlock(p) || freeSpaces(p) > 0
}

// "STONE WAY N" -> "Stone Way N", keeping NE/NW/SE/SW in capitals
function titleCase(text) {
  return text
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(Ne|Nw|Se|Sw)\b/g, (s) => s.toUpperCase())
}

// "7AM" -> 7, "4PM" -> 16
function to24(hour, ampm) {
  const h = Number(hour) % 12
  return ampm.toUpperCase() === 'PM' ? h + 12 : h
}

// Finds times like "7AM-9AM" in the PEAK_HOUR text
function peakHours(text) {
  if (!text) return []
  const ranges = []
  const pattern = /(\d{1,2})(?::\d{2})?\s*(AM|PM)\s*-\s*(\d{1,2})(?::\d{2})?\s*(AM|PM)/gi
  let match
  while ((match = pattern.exec(text))) {
    ranges.push([to24(match[1], match[2]), to24(match[3], match[4])])
  }
  return ranges
}

// Turns the RATE/START/END columns into the same schedule shape as the fake data.
// prefix is 'WKD' (weekdays), 'SAT' or 'SUN'.
// useRates is false for blocks that aren't paid: the City's data often copies the
// neighborhood's rates onto free blocks, but nobody pays on those blocks.
function buildSchedule(p, prefix, peakText, useRates = true) {
  // 1. Start with every hour free
  const hours = {}
  for (let h = DAY_START; h < DAY_END; h++) hours[h] = { type: 'free' }

  // 2. Fill in the paid periods (times are in minutes after midnight)
  for (const n of useRates ? [1, 2, 3] : []) {
    const rate = p[`${prefix}_RATE${n}`]
    const start = p[`${prefix}_START${n}`]
    const end = p[`${prefix}_END${n}`]
    if (rate == null || start == null || end == null) continue

    const from = Math.round(start / 60)
    const to = Math.round((end + 1) / 60) // 659 means "until 10:59", so +1
    for (let h = from; h < to; h++) {
      if (hours[h]) hours[h] = rate > 0 ? { type: 'paid', rate } : { type: 'free' }
    }
  }

  // 3. Mark peak-hour no-parking times
  for (const [from, to] of peakHours(peakText)) {
    for (let h = from; h < to; h++) {
      if (hours[h]) hours[h] = { type: 'noparking' }
    }
  }

  // 4. Join hours that are the same into longer pieces
  const schedule = []
  for (let h = DAY_START; h < DAY_END; h++) {
    const current = hours[h]
    const last = schedule[schedule.length - 1]
    if (last && last.type === current.type && last.rate === current.rate) {
      last.end = h + 1
    } else {
      schedule.push({ start: h, end: h + 1, ...current })
    }
  }
  return schedule
}

// Turns one real block into the shape the app uses
function toBlock(feature, feet) {
  const p = feature.properties
  const [street, between = ''] = (p.UNITDESC || 'Unknown street').split(' BETWEEN ')
  const minutes = Math.max(1, Math.round(feet / WALK_FEET_PER_MIN))
  const roundedFeet = Math.round(feet / 10) * 10
  const paid = isPaidBlock(p)
  const limitHours = paid && p.PARKING_TIME_LIMIT ? Math.round(p.PARKING_TIME_LIMIT / 60) : null
  const timeLimited = !paid && (p.TL_SPACES || 0) > 0
  // There is a limit, but the City's data doesn't say how long it is
  const limitUnknown = !limitHours && (paid || timeLimited)

  let limit = 'No limit'
  if (limitHours) limit = `${limitHours} hr${limitHours === 1 ? '' : 's'}`
  else if (limitUnknown) limit = 'Not listed'

  return {
    id: p.ELMNTKEY ?? p.OBJECTID,
    name: titleCase(street),
    between: between ? titleCase(between).replace(' And ', ' & ') : '',
    feet,
    walk: `${minutes} min walk (${roundedFeet.toLocaleString()} ft)`,
    paid,        // true for paid blocks, false for free ones
    timeLimited, // free but with a posted time limit
    limitHours,
    limitUnknown, // has a limit, but its length isn't in the City's data
    limit,
    spaces: paid ? p.PAID_SPACES : freeSpaces(p),
    area: p.PAIDAREA || (paid ? 'Unknown' : 'Free parking'),
    schedules: {
      weekday: buildSchedule(p, 'WKD', p.PEAK_HOUR, paid),
      saturday: buildSchedule(p, 'SAT', null, paid),
      sunday: buildSchedule(p, 'SUN', null, paid),
    },
    feature, // the original map shape, for drawing
  }
}

// Finds paid blocks near a place, closest first
export function findNearbyBlocks(paidFeatures, center) {
  const [lat, lng] = center
  const here = turf.point([lng, lat])
  const circle = turf.circle([lng, lat], RADIUS_METERS, { units: 'meters' })

  const nearby = []
  for (const feature of paidFeatures) {
    try {
      if (!feature.geometry || !turf.booleanIntersects(circle, feature)) continue
      const closest = turf.nearestPointOnLine(feature, here)
      const feet = turf.distance(here, closest, { units: 'feet' })
      nearby.push(toBlock(feature, feet))
    } catch {
      // skip blocks with shapes Turf can't read
    }
  }

  nearby.sort((a, b) => a.feet - b.feet)
  return nearby.slice(0, MAX_BLOCKS)
}

// Builds a lookup from pay station data: block ID (ELMNTKEY) -> list of PayByPhone codes
export function buildPayByPhoneLookup(stations) {
  const lookup = new Map()
  for (const station of stations.features) {
    const p = station.properties
    const code = p.PAY_BY_PHONE
    if (p.ELMNTKEY == null || !code) continue

    const key = String(p.ELMNTKEY)
    const codes = lookup.get(key) || []
    if (!codes.includes(String(code))) codes.push(String(code))
    lookup.set(key, codes)
  }
  return lookup
}