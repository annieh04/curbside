import { useEffect } from 'react'
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { getRate } from '../helpers'

// Moves the map whenever the searched place changes
function MoveMap({ center }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, 17)
  }, [center, map])
  return null
}

// Line color for a map segments at the chosen time
function lineStyle(block, hour, day, isSelected) {
  const rate = getRate(block, hour, day)
  let color = 'rgb(93, 93, 93)'                  // mid
  if (rate === null) color = '#d9822b'   // no parking
  else if (rate === 0) {
    const freeAlways = !block.paid && !block.timeLimited
    color = freeAlways ? '#15803D' : '#2563EB' // free always (green) : free now (blue)
  }
  else if (rate < 2) color = '#979797ff' // low
  else if (rate >= 6) color = '#1e1e1eff'  // high

  return {
    color,
    weight: isSelected ? 10 : 6,
    opacity: isSelected ? 1 : 0.85,
    lineCap: 'round',
    dashArray: rate === null ? '6 8' : null,
  }
}

export default function ParkingMap({ place, blocks, selected, onSelect, hour, day }) {
  return (
    <MapContainer center={place.center} zoom={17} className="map">
      <TileLayer
        url={`https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/256/{z}/{x}/{y}@2x?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}`}
        attribution='&copy; <a href="https://www.mapbox.com/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <MoveMap center={place.center} />

      {/* One line per nearby block, colored by price. Click a line to select it. */}
      {blocks.map((block) => {
        const isSelected = selected && block.id === selected.id
        return (
          <GeoJSON
            key={`${block.id}-${hour}-${day}-${isSelected}`}
            data={block.feature}
            style={lineStyle(block, hour, day, isSelected)}
            eventHandlers={{ click: () => onSelect(block) }}
          />
        )
      })}

      {/* Black dot + label for the searched place */}
      <CircleMarker
        center={place.center}
        radius={8}
        pathOptions={{ color: '#111', weight: 4, fillColor: '#fff', fillOpacity: 1 }}
      >
        <Tooltip permanent direction="top" offset={[0, -10]}>
          {place.name}
        </Tooltip>
      </CircleMarker>
    </MapContainer>
  )
}