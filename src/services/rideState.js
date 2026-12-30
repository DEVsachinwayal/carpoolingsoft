// Shared mutable ride state so booking and ride services see the same seats.
import { load, save } from './storage'
import { rides as seedRides } from '../data/rides'

let rides = load('rides', null) || seedRides

export function getRides() {
  return rides
}

export function persistRides(next) {
  rides = next
  save('rides', rides)
}
