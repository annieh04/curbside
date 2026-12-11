// Builds public/availability.json from Seattle's Paid Parking Occupancy data.
// Run once (and again whenever you want fresher data):  node scripts/build-availability.mjs
//
// For each block, it works out how full the block usually is at each hour,
// separately for weekdays and Saturdays (paid parking doesn't apply on Sundays).

import { writeFile } from 'node:fs/promises'

const BASE_URL = process.env.BASE_URL || 'https://cos-data.seattle.gov/resource/rke9-rsvs.json'
const PAGE_SIZE = 50000
const FIRST_HOUR = 8 // 8 am
const LAST_HOUR = 21 // last hour that starts before 10 pm

// Ask the City's server to add things up for us, so we download summaries, not every minute
function pageUrl(offset) {
  const params = new URLSearchParams({
    $select:
      'sourceelementkey, date_extract_dow(occupancydatetime) AS dow, ' +
      'date_extract_hh(occupancydatetime) AS hh, ' +
      'sum(paidoccupancy) AS paid, sum(parkingspacecount) AS spaces',
    $where: 'parkingspacecount > 0',
    $group: 'sourceelementkey, dow, hh',
    $order: 'sourceelementkey, dow, hh',
    $limit: String(PAGE_SIZE),
    $offset: String(offset),
  })
  return `${BASE_URL}?${params}`
}

// Download every page of results
async function downloadAll() {
  const rows = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    console.log(`Downloading rows ${offset}–${offset + PAGE_SIZE}…`)
    const res = await fetch(pageUrl(offset))
    if (!res.ok) {
      throw new Error(`The data server said ${res.status}: ${await res.text()}`)
    }
    const page = await res.json()
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

const rows = await downloadAll()
console.log(`Got ${rows.length} summary rows. Working out hourly averages…`)

// Add up paid cars and spaces per block, per hour, for weekdays and Saturdays
const totals = {} // { blockId: { weekday: { hour: {paid, spaces} }, saturday: {...} } }
for (const row of rows) {
  const dow = Number(row.dow) // 0 = Sunday ... 6 = Saturday
  const hour = Number(row.hh)
  if (dow === 0 || hour < FIRST_HOUR || hour > LAST_HOUR) continue

  const kind = dow === 6 ? 'saturday' : 'weekday'
  const block = (totals[row.sourceelementkey] ??= { weekday: {}, saturday: {} })
  const slot = (block[kind][hour] ??= { paid: 0, spaces: 0 })
  slot.paid += Number(row.paid) || 0
  slot.spaces += Number(row.spaces) || 0
}

// Turn the totals into one number per hour: the share of spaces usually taken (0 to 1)
const result = {}
for (const [blockId, block] of Object.entries(totals)) {
  result[blockId] = {}
  for (const kind of ['weekday', 'saturday']) {
    const hours = []
    for (let h = FIRST_HOUR; h <= LAST_HOUR; h++) {
      const slot = block[kind][h]
      hours.push(slot && slot.spaces > 0 ? Math.round((slot.paid / slot.spaces) * 100) / 100 : null)
    }
    result[blockId][kind] = hours // hours[0] is 8 am, hours[1] is 9 am, ...
  }
}

await writeFile('public/availability.json', JSON.stringify(result))
console.log(`Done! Saved estimates for ${Object.keys(result).length} blocks to public/availability.json`)