import { Clock, Timer, MapPin, SquareParking, Wallet, Bookmark, BookmarkCheck, Copy } from 'lucide-react'
import { getSchedule, getSegment, estimateStay, formatHour, shortHour, getAvailability } from '../helpers'
import { DAY_START, DAY_END } from '../blockData'
import { useState, useRef } from 'react'
import { placeId, savePlace, removePlace } from '../savedPlaces'

// Where an hour sits along the bar, from 0% (8 am) to 100% (10 pm)
function percent(hour) {
  return ((hour - DAY_START) / (DAY_END - DAY_START)) * 100
}

// The text inside each piece of the bar
function segmentLabel(seg, block) {
  if (seg.type === 'free') return block.timeLimited ? 'Free · time limit' : 'Free'
  if (seg.type === 'noparking') return 'No parking'
  return Number.isInteger(seg.rate) ? `$${seg.rate}` : `$${seg.rate.toFixed(2)}`
}

// The CSS classes for each piece of the bar (sets its color)
// The CSS classes for each piece of the bar (sets its color)
function segmentClass(seg, isCurrent, block) {
  let level = seg.type
  if (seg.type === 'paid') {
    if (seg.rate < 2) level = 'low'
    else if (seg.rate < 6) level = 'mid'
    else level = 'high'
  }
  if (seg.type === 'free' && block.timeLimited) level = 'freelimit' // free, but time limited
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

export default function BlockDetails({ block, hour, day, stay, leave, place, user, savedPlaces, onSignInClick, setHour }) {
  const [saving, setSaving] = useState(false)
  const isSaved = savedPlaces.some((p) => p.id === placeId(place.name))
  const [dragging, setDragging] = useState(false)
  const timelineRef = useRef(null)

  // Turns a pointer's x position into the nearest whole hour on the bar
  function hourFromPointer(clientX) {
    const rect = timelineRef.current.getBoundingClientRect()
    const fraction = (clientX - rect.left) / rect.width
    const h = Math.round(DAY_START + fraction * (DAY_END - DAY_START))
    return Math.min(DAY_END - 1, Math.max(DAY_START, h)) // 9 pm is the latest arrival
  }

  // Dragging: press anywhere on the bar, move, let go
  function handlePointerDown(e) {
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId) // keep getting moves even off the bar
    setHour(hourFromPointer(e.clientX))
  }
  function handlePointerMove(e) {
    if (dragging) setHour(hourFromPointer(e.clientX))
  }
  function handlePointerUp() {
    setDragging(false)
  }

  // Keyboard: arrow keys move one hour
  function handleKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setHour(Math.max(DAY_START, hour - 1))
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setHour(Math.min(DAY_END - 1, hour + 1))
    else return
    e.preventDefault() // stop the arrow keys from scrolling the page
  }

  // Copy the block's zone code, then open PayByPhone in a new tab so the user can paste it.
  // PayByPhone has no public link that opens the app to a specific zone.
  function openPayByPhone() {
    if (block.payByPhone.length > 0) {
      navigator.clipboard?.writeText(block.payByPhone[0]).catch(() => {})
    }
    window.open('https://paybyphone.com', '_blank', 'noopener')
  }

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
  const cost = estimateStay(block, hour, day, stay) // { total, noParkingAt, overLimit }
  const usual = getAvailability(block, hour, day) // e.g. { share: 0.72, label: 'Usually busy' }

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

      <p className="timeline-hint">Drag the time marker, or click the bar, to change your arrival time.</p>

      {/* ---------- Horizontal schedule bar ---------- */}
      <div
        ref={timelineRef}
        className={dragging ? 'timeline dragging' : 'timeline'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        role="slider"
        tabIndex={0}
        aria-label="Arrival time"
        aria-valuemin={DAY_START}
        aria-valuemax={DAY_END - 1}
        aria-valuenow={hour}
        aria-valuetext={formatHour(hour)}
      >
        <div className="timeline-marker" style={{ left: `${percent(hour)}%` }}>
          <span className="timeline-pill">{formatHour(hour)}</span>
        </div>

        <div className="timeline-bar">
          {schedule.map((seg) => (
            <div
              key={seg.start}
              className={segmentClass(seg, seg === current, block)}
              style={{ flexGrow: seg.end - seg.start }}
            >
              {segmentLabel(seg, block)}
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
          title="Time limit"
          icon={<Timer size={18} />}
          value={block.limit}
          note={
            block.limitUnknown ? 'Not in city data, check the posted sign'
            : !block.paid ? 'No posted limit'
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
          value={`${block.spaces} ${block.spaces === 1 ? 'spot' : 'spots'}`}
          note={
            usual ? (
              <span className={`usual ${usual.label.split(' ')[1]}`}>
                {usual.label} at {shortHour(hour)}
              </span>
            ) : block.paid ? 'Paid spaces' : 'Free spaces'
          }
        />
        <InfoCard
          title="Est. total"
          icon={<Wallet size={18} />}
          value={cost.total === null ? 'N/A' : `$${cost.total.toFixed(2)}`}
          note={
            cost.total === null ? (
              <span className="warn-text">No parking from {shortHour(cost.noParkingAt)}</span>
            ) : cost.overLimit ? (
              <span className="warn-text">{stay} hr stay · over the {block.limitHours} hr limit</span>
            ) : `For ${shortHour(hour)}–${shortHour(leave)}`
          }
        />
      </div>

      {usual && (
        <p className="usual-note">
          Busyness is estimated from past paid parking, so it doesn't represent current availability.
        </p>
      )}

      {block.paid && (
        <button className="button primary full" onClick={openPayByPhone}>
          Open PayByPhone
        </button>
      )}
      
      {!place.isMyLocation && (
        <button
          className={isSaved ? 'button full save-button saved' : 'button full save-button'}
          onClick={handleSave}
          disabled={saving}
        >
          {isSaved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          {isSaved ? `Saved ${place.name}` : `Save ${place.name}`}
        </button>
      )}
    </div>
  )
}