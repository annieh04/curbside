import { Calendar, Timer, Copy, SquareParking, Wallet } from 'lucide-react'
import { getSegment, estimateTotal, formatHour, shortHour } from '../helpers'

const DAY_START = 8 // 8 am
const DAY_END = 22  // 10 pm

// Where an hour sits along the bar, from 0% (8 am) to 100% (10 pm)
function percent(hour) {
  return ((hour - DAY_START) / (DAY_END - DAY_START)) * 100
}

// The text inside each piece of the bar
function segmentLabel(seg) {
  if (seg.type === 'free') return 'Free'
  if (seg.type === 'noparking') return 'No parking'
  return Number.isInteger(seg.rate) ? `$${seg.rate}` : `$${seg.rate.toFixed(2)}`
}

// The CSS classes for each piece of the bar (sets its color)
function segmentClass(seg, isCurrent) {
  let level = seg.type
  if (seg.type === 'paid') {
    if (seg.rate < 1.5) level = 'low'
    else if (seg.rate < 2) level = 'mid'
    else level = 'high'
  }
  return isCurrent ? `segment ${level} current` : `segment ${level}`
}

// One of the 4 small cards
function InfoCard({ title, icon, value, note }) {
  return (
    <div className="info-card">
      <div className="info-card-top">
        <span>{title}</span>
        {icon}
      </div>
      <div className="info-card-value">{value}</div>
      <div className="info-card-note">{note}</div>
    </div>
  )
}

export default function BlockDetails({ block, hour }) {
  const current = getSegment(block, hour)
  const total = estimateTotal(block, hour)

  // The hours to label under the bar: 8 am, 11 am, 4 pm, ...
  const tickHours = [...block.schedule.map((seg) => seg.start), DAY_END]

  // When paid parking ends for the day
  const lastPaid = [...block.schedule].reverse().find((seg) => seg.type === 'paid')

  return (
    <div>
      <h2 className="details-title">{block.name}</h2>

      <h3 className="section-title">
        <Calendar size={20} /> Today's schedule & rates
      </h3>

      {/* ---------- Horizontal schedule bar ---------- */}
      <div className="timeline">
        {/* The "6:00 PM" marker and line */}
        <div className="timeline-marker" style={{ left: `${percent(hour)}%` }}>
          <span className="timeline-pill">{formatHour(hour)}</span>
        </div>

        {/* The colored pieces. Each one's width matches how many hours it lasts. */}
        <div className="timeline-bar">
          {block.schedule.map((seg) => (
            <div
              key={seg.start}
              className={segmentClass(seg, seg === current)}
              style={{ flexGrow: seg.end - seg.start }}
            >
              {segmentLabel(seg)}
            </div>
          ))}
        </div>

        {/* Hour labels under the bar */}
        <div className="timeline-ticks">
          {tickHours.map((h) => (
            <span key={h} style={{ left: `${percent(h)}%` }}>{shortHour(h)}</span>
          ))}
        </div>
      </div>

      {/* ---------- 2 x 2 cards ---------- */}
      <div className="info-grid">
        <InfoCard
          title="Max stay"
          value={block.limit}
          note={lastPaid ? `Free after ${shortHour(lastPaid.end)}` : 'Free all day'}
        />
        <InfoCard
          title="PayByPhone"
          icon={
            <button
              className="icon-button"
              aria-label="Copy zone code"
              onClick={() => navigator.clipboard.writeText(block.code)}
            >
              <Copy size={18} />
            </button>
          }
          value={block.code}
          note="Zone code"
        />
        <InfoCard
          title="Capacity"
          value={`${block.spaces} spots`}
          note={`${block.availability} at ${shortHour(hour)}`}
        />
        <InfoCard
          title="Est. total"
          value={total === null ? 'N/A' : `$${total.toFixed(2)}`}
          note={total === null ? 'No parking during your stay' : `For ${block.limitHours} hr max stay`}
        />
      </div>

      {/* Buttons (not connected yet) */}
      <button className="button primary full">Open in PayByPhone</button>
      <button className="button full">Save this place</button>
    </div>
  )
}