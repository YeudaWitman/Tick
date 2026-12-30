// Tiny hash router. Pure functions, so they are easy to test.

export type Route =
  | { name: 'projects' }
  | { name: 'project'; id: string }
  | { name: 'settings' }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'join'; code: string }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '')
  if (path === 'settings' || path === 'privacy' || path === 'terms') return { name: path }
  const join = path.match(/^join\/(.+)$/)
  if (join) {
    try {
      return { name: 'join', code: decodeURIComponent(join[1]) }
    } catch {
      return { name: 'projects' }
    }
  }
  const match = path.match(/^p\/(.+)$/)
  if (match) {
    try {
      return { name: 'project', id: decodeURIComponent(match[1]) }
    } catch {
      return { name: 'projects' } // malformed escape sequence in the URL
    }
  }
  return { name: 'projects' }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'settings':
    case 'privacy':
    case 'terms':
      return `#/${route.name}`
    case 'project':
      return `#/p/${encodeURIComponent(route.id)}`
    case 'join':
      return `#/join/${encodeURIComponent(route.code)}`
    default:
      return '#/'
  }
}
