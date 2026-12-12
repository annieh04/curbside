import { useState, useEffect, useMemo, useRef } from 'react'
import { Search, X, ChevronDown } from 'lucide-react'
import BlockList from '../components/BlockList'
import ParkingMap from '../components/ParkingMap'
import BlockDetails from '../components/BlockDetails'
import DayChips from '../components/DayChips'
import PlaceSearch from '../components/PlaceSearch'
import { isParkable, findNearbyBlocks, buildPayByPhoneLookup } from '../blockData'
import { geocode, formatHour, getRate, ARRIVE_HOURS, LEAVE_HOURS } from '../helpers'


export default function ResultsPage({
  place, hour, setHour, day, setDay, leave, setLeave, onFound,
  user, savedPlaces, onSignInClick,
}) {
  const [text, setText] = useState(place.name)                   // what's in the search field
  const [parkableFeatures, setParkableFeatures] = useState(null) // all blocks you can park on
  const [loadError, setLoadError] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [freeOnly, setFreeOnly] = useState(false)                // show only free blocks?
  const [payByPhone, setPayByPhone] = useState(new Map())        // block ID -> PayByPhone codes
  const [availability, setAvailability] = useState({})           // block ID -> usual fullness by hour

  // Load the parking data once, and keep blocks you can park on (paid or free)
  useEffect(() => {
    fetch('/blockface.geojson')
      .then((res) => res.json())
      .then((data) => setParkableFeatures(data.features.filter(isParkable)))
      .catch(() => setLoadError(true))

    // Load the pay stations (for PayByPhone codes). 
    fetch('/paystations.geojson')
      .then((res) => res.json())
      .then((data) => setPayByPhone(buildPayByPhoneLookup(data)))
      .catch(() => console.log('No pay station data, so no PayByPhone codes'))

    // Load the availability estimates. If this file is missing, the app still works.
    fetch('/availability.json')
      .then((res) => res.json())
      .then((data) => setAvailability(data))
      .catch(() => console.log('No availability data'))
  }, [])

  // Blocks listed closest first, with their PayByPhone codes
  const allNearby = useMemo(() => {
    if (!parkableFeatures) return []
    return findNearbyBlocks(parkableFeatures, place.center).map((block) => ({
      ...block,
      payByPhone: payByPhone.get(String(block.id)) || [],
      availability: availability[String(block.id)] || null, 
    }))
  }, [parkableFeatures, place, payByPhone, availability])
  
  const stay = leave - hour // hours parked

  // Clicking the empty part of the time bar (or its arrow) opens the "Arriving" list
  const arriveSelect = useRef(null)
  function openArriving(e) {
    if (e.target.closest('.time-part')) return // a time was clicked; its own list opens
    const select = arriveSelect.current
    if (!select) return
    select.focus()
    try {
      select.showPicker() // opens the list in browsers that support it
    } catch {
      // older browsers: focusing it is enough, and arrow keys change the time
    }
  }

  // When "Free only" is on, keep blocks that are free at the chosen day and time
  const blocks = freeOnly
    ? allNearby.filter((b) => getRate(b, hour, day) === 0)
    : allNearby

  // The selected block 
  const selected = blocks.find((b) => b.id === selectedId) ?? blocks[0]

  // Search again from the results page
  async function handleSearch(e) {
    e.preventDefault()
    if (!text.trim()) return
    const newPlace = await geocode(text)
    if (!newPlace) {
      alert('No results found')
      return
    }
    setSelectedId(null)
    onFound(newPlace)
  }

  // What to show in the left list while loading or when nothing is found
  let listMessage = null
  if (loadError) listMessage = 'Could not load parking data.'
  else if (!parkableFeatures) listMessage = 'Loading parking data…'
  else if (blocks.length === 0) listMessage = freeOnly
    ? 'No free parking within a 5-minute walk at this time.'
    : 'No street parking found within a 5-minute walk.'

  return (
    <main className="results-page">
      {/* LEFT: search fields + block cards */}
      <aside className="panel left">
        <p className="eyebrow">Parking near</p>

        {/* Location field pill */}
        <form className="field" onSubmit={handleSearch}>
          <Search size={18} />
          <PlaceSearch
            value={text}
            onChange={setText}
            onPick={(newPlace) => {
              setSelectedId(null)
              onFound(newPlace)
            }}
            placeholder="Search a place"
          />
          {text && (
            <button
              type="button"
              className="icon-button"
              aria-label="Clear search"
              onClick={() => setText('')}
            >
              <X size={18} />
            </button>
          )}
        </form>

        <DayChips day={day} setDay={setDay} />

        {/* Arriving and leaving times, as one bar: "3:00 pm – 5:00 pm" */}
        <div className="card-field time-range" role="group" aria-label="Parking time" onClick={openArriving}>
          {/* Each time shows as plain text, with an invisible dropdown on top of it,
              so the text is exactly as wide as the time (a normal dropdown is as wide as its longest option) */}
          <span className="time-part">
            <span aria-hidden="true">{formatHour(hour)}</span>
            <select ref={arriveSelect} value={hour} onChange={(e) => setHour(Number(e.target.value))} aria-label="Arriving">
              {ARRIVE_HOURS.map((h) => (
                <option key={h} value={h}>{formatHour(h)}</option>
              ))}
            </select>
          </span>
          <span className="time-range-dash" aria-hidden="true">–</span>
          <span className="time-part">
            <span aria-hidden="true">{formatHour(leave)}</span>
            <select value={leave} onChange={(e) => setLeave(Number(e.target.value))} aria-label="Leaving">
              {LEAVE_HOURS.filter((h) => h > hour).map((h) => (
                <option key={h} value={h}>{formatHour(h)}</option>
              ))}
            </select>
          </span>
          <ChevronDown size={18} className="card-icon field-chevron time-range-chevron" />
        </div>

        <div className="list-header">
          <h3>Nearby blocks ({blocks.length})</h3>
          <label className="toggle">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
            />
            Free only
          </label>
        </div>

        {/* Block cards (or a message while loading / when nothing is found) */}
        {listMessage ? (
          <p className="muted">{listMessage}</p>
        ) : (
          <BlockList
            blocks={blocks}
            hour={hour}
            day={day}
            stay={stay}
            selected={selected}
            onSelect={(block) => setSelectedId(block.id)}
          />
        )}
      </aside>

      {/* MIDDLE: map + legend + time slider */}
      <section className="map-column">
        <ParkingMap
          place={place}
          blocks={blocks}
          selected={selected}
          onSelect={(block) => setSelectedId(block.id)}
          hour={hour}
          day={day}
        />

        <div className="map-controls">
          <div className="legend">
            <span><i className="swatch low" />$</span>
            <span><i className="swatch mid" />$$</span>
            <span><i className="swatch high" />$$$</span>
            <span><i className="swatch freenow" />Free now</span>
            <span><i className="swatch free" />Free always</span>
            <span><i className="swatch noparking" />No parking</span>
          </div>

        </div>
      </section>

      {/* RIGHT: details for the selected block */}
      <aside className="panel right">
        {selected ? (
          <BlockDetails
            block={selected}
            hour={hour}
            day={day}
            stay={stay}
            leave={leave}
            place={place}
            user={user}
            savedPlaces={savedPlaces}
            onSignInClick={onSignInClick}
            setHour={setHour}
          />
        ) : (
          <p className="muted">Pick a block to see its rates.</p>
        )}
      </aside>
    </main>
  )
}