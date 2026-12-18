import { useCallback, useEffect, useState } from 'react'
import { parseRoute, routeToHash, type Route } from '../route'

/** Current route from the URL hash, and a function to navigate. */
export const useRoute = (): [Route, (route: Route) => void] => {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseRoute(location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const navigate = useCallback((next: Route) => {
    location.hash = routeToHash(next)
  }, [])
  return [route, navigate]
}
