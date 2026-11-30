import { useState } from 'react'
import { Search, X, CalendarDays, ChevronDown } from 'lucide-react'
import BlockList from '../components/BlockList'
import ParkingMap from '../components/ParkingMap'
import BlockDetails from '../components/BlockDetails'
import { sampleBlocks } from '../sampleBlocks'
import { geocode, formatHour } from '../helpers'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

export default function ResultsPage({ place, hour, setHour, onFound }) {
  const [selected, setSelected] = useState(sampleBlocks[0]) // which block is selected
  const [text, setText] = useState(place.name)              // what's in the search field

  // Search again from the results page
  async function handleSearch(e) {
    e.preventDefault()
    if (!text.trim()) return
    const newPlace = await geocode(text)
    if (!newPlace) {
      alert('No results found')
      return
    }
    onFound(newPlace)
  }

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

        {/* Time field pill */}
        <label className="field">
          <CalendarDays size={18} />
          <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>
            {HOURS.map((h) => (
              <option key={h} value={h}>Arriving: Today, {formatHour(h)}</option>
            ))}
          </select>
          <ChevronDown size={18} className="field-chevron" />
        </label>

        <h3>Nearby blocks ({sampleBlocks.length})</h3>
        <BlockList
          blocks={sampleBlocks}
          hour={hour}
          selected={selected}
          onSelect={setSelected}
        />
      </aside>

      {/* MIDDLE: map + legend + time slider */}
      <section className="map-column">
        <ParkingMap place={place} />

        <div className="map-controls">
          <div className="legend">
            <span><i className="swatch low" />Low</span>
            <span><i className="swatch mid" />Mid</span>
            <span><i className="swatch high" />High</span>
          </div>

          <label className="slider">
            Time: {formatHour(hour)}
            <input
              type="range"
              min={8}
              max={22}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
            />
          </label>
        </div>
      </section>

      {/* RIGHT: details for the selected block */}
      <aside className="panel right">
        <BlockDetails block={selected} hour={hour} />
      </aside>
    </main>
  )
}