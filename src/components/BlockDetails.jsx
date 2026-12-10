import { Clock, Timer, MapPin, SquareParking, Wallet, Bookmark, BookmarkCheck, Copy } from 'lucide-react'
import { getSchedule, getSegment, estimateTotal, formatHour, shortHour } from '../helpers'
import { DAY_START, DAY_END } from '../blockData'
import { useState } from 'react'
import { placeId, savePlace, removePlace } from '../savedPlaces'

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

export default function BlockDetails({ block, hour, day, place, user, savedPlaces, onSignInClick }) {
  const [saving, setSaving] = useState(false)
  const isSaved = savedPlaces.some((p) => p.id === placeId(place.name))

  // Save or unsave the searched place (asks to sign in first if needed)
  async function handleSave() {
    if (!user) {
      onSignInClick()
      return
    }
    setSaving(true)
    try {
      if (isSaved) await removePlace(user.uid, placeId(place.name))
      else await savePlace(user.uid, place)
    } catch (error) {
      console.log('Could not save place:', error.code)
      alert('Could not save this place. Try again.')
    } finally {
      setSaving(false)
    }
  }
  const schedule = getSchedule(block, day)
  const current = getSegment(block, hour, day)
  const total = estimateTotal(block, hour, day)
  const stay = block.limitHours ?? 2

  // The hours to label under the bar: 8 am, 11 am, 4 pm, ...
  const tickHours = [...schedule.map((seg) => seg.start), DAY_END]

  // When paid parking ends for the day
  const lastPaid = [...schedule].reverse().find((seg) => seg.type === 'paid')

  return (
    <div>
      <h2 className="details-title">{block.name}</h2>
      {block.between && <p className="muted details-between">{block.between}</p>}

      <h3 className="section-title">
        <Clock size={20} /> Schedule & rates
      </h3>

      {/* ---------- Horizontal schedule bar ---------- */}
      <div className="timeline">
        <div className="timeline-marker" style={{ left: `${percent(hour)}%` }}>
          <span className="timeline-pill">{formatHour(hour)}</span>
        </div>

        <div className="timeline-bar">
          {schedule.map((seg) => (
            <div
              key={seg.start}
              className={segmentClass(seg, seg === current)}
              style={{ flexGrow: seg.end - seg.start }}
            >
              {segmentLabel(seg)}
            </div>
          ))}
        </div>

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
          icon={<Timer size={18} />}
          value={block.limit}
          note={
            !block.paid ? (block.timeLimited ? 'Check posted signs' : 'No posted limit')
            : lastPaid ? `Free after ${shortHour(lastPaid.end)}` : 'Free all day'
          }
        />
        {block.paid ? (
          <InfoCard
            title="PayByPhone"
            icon={
              block.payByPhone.length > 0 && (
                <button
                  className="icon-button"
                  aria-label="Copy PayByPhone code"
                  onClick={() => navigator.clipboard.writeText(block.payByPhone[0])}
                >
                  <Copy size={18} />
                </button>
              )
            }
            value={block.payByPhone.length > 0 ? block.payByPhone.join(', ') : 'See sign'}
            note={block.payByPhone.length > 0 ? `Zone code · ${block.area}` : 'Code is on the green sign'}
          />
        ) : (
          <InfoCard
            title="Type"
            icon={<MapPin size={18} />}
            value="Free"
            note="No payment needed"
          />
        )}

        <InfoCard
          title="Capacity"
          icon={<SquareParking size={18} />}
          value={`${block.spaces} spots`}
          note={block.paid ? 'Paid spaces' : 'Free spaces'}
        />
        <InfoCard
          title="Est. total"
          icon={<Wallet size={18} />}
          value={total === null ? 'N/A' : `$${total.toFixed(2)}`}
          note={total === null ? 'No parking during your stay' : `For a ${stay} hr stay`}
        />
      </div>

      {block.paid && <button className="button primary full">Open in PayByPhone</button>}

      <button
        className={isSaved ? 'button full save-button saved' : 'button full save-button'}
        onClick={handleSave}
        disabled={saving}
      >
        {isSaved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
        {isSaved ? `Saved ${place.name}` : `Save ${place.name}`}
      </button>
    </div>
  )
}