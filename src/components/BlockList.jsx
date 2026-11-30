import { Check, PersonStanding } from 'lucide-react'
import { getRate, shortHour } from '../helpers'

// "$2.00/hr", "Free now" or "No parking now"
function priceText(block, hour) {
  const rate = getRate(block, hour)
  if (rate === null) return 'No parking now'
  if (rate === 0) return 'Free now'
  return `$${rate.toFixed(2)}/hr`
}

// "8 am–8 pm (free after)", worked out from the schedule
function paidHoursText(block) {
  const paid = block.schedule.filter((seg) => seg.type === 'paid')
  if (paid.length === 0) return 'Free all day'
  const first = paid[0]
  const last = paid[paid.length - 1]
  return `${shortHour(first.start)}–${shortHour(last.end)} (free after)`
}

export default function BlockList({ blocks, hour, selected, onSelect }) {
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

            {/* Walking distance */}
            <div className="walk">
              <PersonStanding size={16} /> {block.walk}
            </div>

            {/* Rate tag pill */}
            <span className="rate-tag">
              {priceText(block, hour)} · {block.limitHours} hr limit
            </span>

            {/* Paid hours */}
            <div className="muted small">{paidHoursText(block)}</div>
          </button>
        )
      })}
    </div>
  )
}