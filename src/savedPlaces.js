import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'

// "Aroom Coffee" -> "aroom-coffee", so the same place is only saved once
export function placeId(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

// Calls onChange with the user's saved places now, and again whenever they change
export function listenToSavedPlaces(uid, onChange) {
  const placesRef = collection(db, 'users', uid, 'savedPlaces')
  const newestFirst = query(placesRef, orderBy('savedAt', 'desc'))
  return onSnapshot(newestFirst, (snapshot) => {
    onChange(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
  })
}

// Saves a searched place: { name, center: [lat, lng] }
export function savePlace(uid, place) {
  const [lat, lng] = place.center
  return setDoc(doc(db, 'users', uid, 'savedPlaces', placeId(place.name)), {
    name: place.name,
    lat,
    lng,
    savedAt: serverTimestamp(),
  })
}

// Removes a saved place
export function removePlace(uid, id) {
  return deleteDoc(doc(db, 'users', uid, 'savedPlaces', id))
}