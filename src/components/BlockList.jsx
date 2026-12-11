import { Check, PersonStanding } from 'lucide-react'
import { getRate, getSchedule, shortHour } from '../helpers'

// "$2.00/hr", "Free now" or "No parking now"
function priceText(block, hour, day) {
  if (!block.paid && block.timeLimited) return 'Free · Time limit' 
  if (!block.paid && !block.timeLimited) return 'Free always'
  const rate = getRate(block, hour, day)
  if (rate === null) return 'No parking now'
  if (rate === 0) return 'Free now'
  return `$${rate.toFixed(2)}/hr`
}

// "4 hr limit", "Time limit posted" or "No time limit"
function limitText(block) {
  if (block.limitHours) return `${block.limitHours} hr limit`
  if (block.timeLimited) return 'Time limit posted'
  return 'No time limit'
}

// "8 am–8 pm (free after)", worked out from the schedule
function paidHoursText(block, day) {
  if (!block.paid) return block.timeLimited ? 'Time limit posted' : 'No time limit'
  const paid = getSchedule(block, day).filter((seg) => seg.type === 'paid')
  if (paid.length === 0) return 'Free all day'
  const first = paid[0]
  const last = paid[paid.length - 1]
  return `${shortHour(first.start)}–${shortHour(last.end)} (free after)`
}

// Which tag style to use: paid (blue), free with a time limit (amber), or free with no limit (green)
// Tag style by what the tag says: "Free always" (green), "Free now" (blue), or a price (default)
function tagClass(block, hour, day) {
  if (!block.paid && !block.timeLimited) return 'rate-tag free'  // Free always
  if (getRate(block, hour, day) === 0) return 'rate-tag freenow' // Free now
  return 'rate-tag'                                              // $ price or no parking
}

export default function BlockList({ blocks, hour, day, selected, onSelect }) {
  return (
    <div className="block-list">
      {blocks.map((block) => {
        const isSelected = block.id === selected.id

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

            {/* Paid hours */}
            <div className="muted small">{paidHoursText(block, day)}</div>
          </button>
        )
      })}
    </div>
  )
}