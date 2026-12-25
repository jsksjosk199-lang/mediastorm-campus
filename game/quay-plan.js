import { traceway } from './traceway.js'
import { plan } from './quay-tools.js'
import { charts } from './quay-charts.js'
import { hardscape } from './quay-path.js'
import { turnstile } from './turnstile.js'
import { lofts } from './lofts.js'

export function surveyQuay(route = traceway()) {
  const map = plan()
  hardscape(map, route)
  turnstile(map)
  lofts(map)
  map.atlas = charts(map)
  return map
}
