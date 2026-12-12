import { useState, useRef } from 'react'
import { Search, LocateFixed, ChevronDown, Bookmark, Plus, ArrowRight } from 'lucide-react'
import DayChips from '../components/DayChips'
import PlaceSearch from '../components/PlaceSearch'
import { geocode, formatHour, getMyLocation, ARRIVE_HOURS, LEAVE_HOURS } from '../helpers'


export default function SearchPage({ hour, setHour, day, setDay, leave, setLeave, onFound, user, savedPlaces, onSignInClick, notice }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState(null) // the place chosen from the dropdown, used when "Find parking" is clicked
  const searchInput = useRef(null) // lets "Add new" put the cursor in the search box

  // Looks up a place, then tells App it was found
  async function search(placeText) {
    if (!placeText.trim()) {
      setError('Enter a place to search.')
      searchInput.current?.focus()
      return
    }
    setBusy(true)
    const place = await geocode(placeText)
    setBusy(false)
    if (!place) {
      setError('No results found. Try a different name or address.')
      return
    }
    onFound(place)
  }

  // Uses the browser's location instead of a typed place
  async function handleNearMe() {
    setBusy(true)
    try {
      onFound(await getMyLocation())
    } catch (message) {
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (picked) onFound(picked) // already have the location from the dropdown
    else search(text)
  }

  return (
    <main className="home">
      {/* ---------- LEFT: heading, saved places, search card ---------- */}
      <section className="home-left">
        <h1 className="home-title">Look up street parking rates anywhere in Seattle</h1>
        <p className="home-subtitle">
          Enter a destination to view rates, parking restrictions, and time limits.
        </p>

        {/* Saved places */}
        <h2 className="home-label">Saved Places</h2>
        <div className="saved-row">
          {user ? (
            <>
              {savedPlaces.map((p) => (
                <button key={p.id} type="button" className="saved-chip" onClick={() => search(p.name)}>
                  <Bookmark size={14} fill="currentColor" /> {p.name}
                </button>
              ))}
              <button type="button" className="saved-chip" onClick={() => searchInput.current?.focus()}>
                <Plus size={14} /> Add new
              </button>
            </>
          ) : (
            <button type="button" className="saved-chip" onClick={onSignInClick}>
              <Bookmark size={14} /> Sign in to save places
            </button>
          )}
        </div>

        {/* Search card */}
        <form className="search-card" onSubmit={handleSubmit} noValidate>
          <label className="card-label" htmlFor="place-search">Where are you going?</label>
          <div className="card-field">
            <Search size={20} className="card-icon" />
            <PlaceSearch
              id="place-search"
              inputRef={searchInput}
              value={text}
              onChange={(t) => { setText(t); setError(''); setPicked(null) }}
              onPick={setPicked}
              placeholder="Search a place, neighborhood or address"
            />
            <button
              type="button"
              className="icon-button card-icon"
              onClick={handleNearMe}
              aria-label="Use my current location"
              title="Use my current location"
            >
              <LocateFixed size={20} />
            </button>
          </div>
          {(error || notice) && <p className="card-error" role="alert">{error || notice}</p>}

          <span className="card-label">Arrival Date</span>
          <DayChips day={day} setDay={setDay} labels="short" />

          <div className="time-row">
            <div>
              <label className="card-label" htmlFor="arrival-time">Arriving</label>
              <div className="card-field">
                <select id="arrival-time" value={hour} onChange={(e) => setHour(Number(e.target.value))}>
                  {ARRIVE_HOURS.map((h) => (
                    <option key={h} value={h}>{formatHour(h)}</option>
                  ))}
                </select>
                <ChevronDown size={20} className="card-icon field-chevron" />
              </div>
            </div>
            <div>
              <label className="card-label" htmlFor="leave-time">Leaving</label>
              <div className="card-field">
                <select id="leave-time" value={leave} onChange={(e) => setLeave(Number(e.target.value))}>
                  {LEAVE_HOURS.filter((h) => h > hour).map((h) => (
                    <option key={h} value={h}>{formatHour(h)}</option>
                  ))}
                </select>
                <ChevronDown size={20} className="card-icon field-chevron" />
              </div>
            </div>
          </div>

          <div className="card-actions">
            <button type="submit" className="find-button" disabled={busy}>
              {busy ? 'Searching…' : 'Find parking'}
              <ArrowRight size={20} />
            </button>
            <span className="card-hint">View rates, limits &amp; restrictions</span>
          </div>
        </form>
      </section>

      {/* ---------- RIGHT: animation ---------- */}
      <section className="home-right" aria-hidden="true">
        <video
          className="home-video"
          src="/curbside-animation.mp4"
          autoPlay
          muted
          loop
          playsInline
        />
      </section>
    </main>
  )
}