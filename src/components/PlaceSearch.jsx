import { useState, useRef, useEffect, useId } from 'react'
import { MapPin, Clock, Building2, Map as MapIcon } from 'lucide-react'
import {
  suggestPlaces,
  retrievePlace,
  geocode,
  newSessionToken,
  getRecentSearches,
} from '../helpers'

// Icon for each kind of suggestion
function iconFor(item) {
  if (item.recent) return <Clock size={16} />
  if (item.type === 'poi') return <Building2 size={16} />
  if (item.type === 'neighborhood' || item.type === 'locality' || item.type === 'place') return <MapIcon size={16} />
  return <MapPin size={16} />
}

// A search box with a dropdown of suggestions and recent searches.
// Put it inside a field that has `position: relative`; the dropdown appears under that field.
//   value / onChange – the text in the box
//   onPick(place)    – called with { name, center } when the user picks a suggestion
//   inputRef, id, placeholder – passed to the <input>
export default function PlaceSearch({ value, onChange, onPick, inputRef, id, placeholder }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])     // what the dropdown shows
  const [active, setActive] = useState(-1)   // highlighted row for the keyboard
  const [loading, setLoading] = useState(false)
  const session = useRef(newSessionToken())  // one Mapbox session per search
  const requestNumber = useRef(0)            // ignore answers to older keystrokes
  const listId = useId()

  // Recent searches show when the box is empty; suggestions show once you type
  useEffect(() => {
    if (!open) return // only look things up while the dropdown is open
    const text = value.trim()
    setActive(-1)

    if (text.length < 2) {
      setItems(getRecentSearches().map((name) => ({ id: `recent-${name}`, name, recent: true })))
      setLoading(false)
      return
    }

    // Wait until typing pauses, so we don't ask Mapbox on every key
    const thisRequest = ++requestNumber.current
    setLoading(true)
    const timer = setTimeout(async () => {
      const results = await suggestPlaces(text, session.current).catch(() => [])
      if (thisRequest !== requestNumber.current) return // a newer request is on its way
      setItems(results)
      setLoading(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [value, open])

  // The user chose a row
  async function pick(item) {
    setOpen(false)
    onChange(item.name)
    const place = item.recent
      ? await geocode(item.name)                      // recent searches are kept by name only
      : await retrievePlace(item.id, session.current) // suggestions need a second step for the location
    session.current = newSessionToken()               // that search session is finished
    if (place) onPick(place)
  }

  function handleKeyDown(e) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(items.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(-1, i - 1))
    } else if (e.key === 'Enter' && open && active >= 0) {
      e.preventDefault() // pick the highlighted row instead of submitting the form
      pick(items[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const showList = open && (items.length > 0 || loading)
  const showingRecent = items.length > 0 && items[0].recent

  return (
    <>
      <input
        id={id}
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />

      {showList && (
        <ul className="suggestions" id={listId} role="listbox">
          {showingRecent && <li className="suggestions-heading" role="presentation">Recent searches</li>}
          {loading && items.length === 0 && (
            <li className="suggestions-heading" role="presentation">Searching…</li>
          )}
          {items.map((item, i) => (
            <li
              key={item.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'suggestion active' : 'suggestion'}
              onMouseDown={(e) => e.preventDefault()} // keep the box focused so the click lands
              onClick={() => pick(item)}
              onMouseEnter={() => setActive(i)}
            >
              <span className="suggestion-icon">{iconFor(item)}</span>
              <span className="suggestion-text">
                <span className="suggestion-name">{item.name}</span>
                {item.detail && <span className="suggestion-detail">{item.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
