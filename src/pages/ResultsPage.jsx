import { useState, useEffect, useMemo } from 'react'
import { Search, X, Clock, ChevronDown } from 'lucide-react'
import BlockList from '../components/BlockList'
import ParkingMap from '../components/ParkingMap'
import BlockDetails from '../components/BlockDetails'
import DayChips from '../components/DayChips'
import { isParkable, findNearbyBlocks, buildPayByPhoneLookup } from '../blockData'
import { geocode, formatHour, getRate } from '../helpers'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

export default function ResultsPage({
  place, hour, setHour, day, setDay, onFound,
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
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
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

        {/* Time field pill */}
        <label className="field">
          <Clock size={18} />
          <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>
            {HOURS.map((h) => (
              <option key={h} value={h}>Arrive at {formatHour(h)}</option>
            ))}
          </select>
          <ChevronDown size={18} className="field-chevron" />
        </label>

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