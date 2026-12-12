import { Check, PersonStanding } from 'lucide-react'
import { getRate, getSchedule, shortHour, estimateStay } from '../helpers'

// "$2.00/hr", "Free now" or "No parking now"
function priceText(block, hour, day) {
  if (!block.paid && block.timeLimited) return 'Free · Time limit' 
  if (!block.paid && !block.timeLimited) return 'Free always'
  const rate = getRate(block, hour, day)
  if (rate === null) return 'No parking now'
  if (rate === 0) return 'Free now'
  return `$${rate.toFixed(2)}/hr`
}

// "4 hr limit", "Check sign for limit" or "No time limit"
function limitText(block) {
  if (block.limitHours) return `${block.limitHours} hr limit`
  if (block.limitUnknown) return 'Check sign for limit'
  return 'No time limit'
}

// The cost of the chosen stay, e.g. "$4.00 for 2 hr", plus a warning if needed
function stayText(block, hour, day, stay) {
  const { total, noParkingAt, overLimit } = estimateStay(block, hour, day, stay)
  if (total === null) return { text: `No parking from ${shortHour(noParkingAt)}`, warn: true }
  // Free, but there's a limit we can't measure your stay against
  if (total === 0 && block.limitUnknown) return { text: 'Free · check the posted time limit', warn: false }
  const cost = total === 0 ? `Free for ${stay} hr` : `$${total.toFixed(2)} for ${stay} hr`
  if (overLimit) return { text: `${cost} · over the ${block.limitHours} hr limit`, warn: true }
  return { text: cost, warn: false }
}

// "8 am–8 pm (free after)", worked out from the schedule
function paidHoursText(block, day) {
  if (!block.paid) return block.timeLimited ? 'Limit length not in city data' : 'No time limit'
  const paid = getSchedule(block, day).filter((seg) => seg.type === 'paid')
  if (paid.length === 0) return 'Free all day'
  const first = paid[0]
  const last = paid[paid.length - 1]
  return `${shortHour(first.start)}–${shortHour(last.end)} (free after)`
}

// Tag style by what the tag says: "Free always" (green), "Free now" (blue), or a price (default)
function tagClass(block, hour, day) {
  if (!block.paid && !block.timeLimited) return 'rate-tag free'  // Free always
  if (getRate(block, hour, day) === 0) return 'rate-tag freenow' // Free now
  return 'rate-tag'                                              // $ price or no parking
}

export default function BlockList({ blocks, hour, day, stay, selected, onSelect }) {
  return (
    <div className="block-list">
      {blocks.map((block) => {
        const isSelected = block.id === selected.id
        const cost = stayText(block, hour, day, stay)

        return (
          <button
            key={block.id}
            className={isSelected ? 'block-card selected' : 'block-card'}
            onClick={() => onSelect(block)}
          >
            {/* Street name + check mark when selected */}
            <div className="card-top">
              <strong className="card-name">{block.name}</strong>
              {isSelected && (
                <span className="check">
                  <Check size={14} strokeWidth={3} />
                </span>
              )}
            </div>
            {block.between && <div className="muted small">{block.between}</div>}

            {/* Walking distance */}
            <div className="walk">
              <PersonStanding size={16} /> {block.walk}
            </div>

            {/* Rate tag pill */}
            <span className={tagClass(block, hour, day)}>
              {block.paid ? `${priceText(block, hour, day)} · ${limitText(block)}` : priceText(block, hour, day)}
            </span>

            {/* Only a warning for the chosen stay (over the limit, or a no-parking time) */}
            {cost.warn && <div className="card-total warn">{cost.text}</div>}

            {/* Paid hours */}
            <div className="muted small">{paidHoursText(block, day)}</div>
          </button>
        )
      })}
    </div>
  )
}