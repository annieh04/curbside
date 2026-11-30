import { useState, useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import * as turf from '@turf/turf'
import 'leaflet/dist/leaflet.css'

// Moves the map whenever the searched place changes
function MoveMap({ center }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, 17)
  }, [center, map])
  return null
}

export default function ParkingMap({ place }) {
  const [allBlocks, setAllBlocks] = useState(null)

  // Load the parking data once
  useEffect(() => {
    fetch('/blockface.geojson')
      .then((res) => res.json())
      .then((data) => setAllBlocks(data))
      .catch(() => console.log('Could not load blockface.geojson'))
  }, [])

  // Keep only blocks within 400 meters (about a 5-minute walk)
  const nearbyBlocks = useMemo(() => {
    if (!allBlocks) return null
    const [lat, lng] = place.center
    const circle = turf.circle([lng, lat], 400, { units: 'meters' })
    const nearby = allBlocks.features.filter(
      (block) => block.geometry && turf.booleanIntersects(circle, block)
    )
    return { type: 'FeatureCollection', features: nearby }
  }, [allBlocks, place])

  return (
    <MapContainer center={place.center} zoom={17} className="map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <MoveMap center={place.center} />

      {/* Nearby parking blocks as blue lines */}
      {nearbyBlocks && (
        <GeoJSON
          key={place.center.join(',')}
          data={nearbyBlocks}
          style={{ color: '#3b6fd8', weight: 5 }}
        />
      )}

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