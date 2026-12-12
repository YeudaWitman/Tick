// Tiny hash router. Pure functions, so they are easy to test.

export type Route = { name: 'projects' } | { name: 'project'; id: string } | { name: 'settings' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '')
  if (path === 'settings') return { name: 'settings' }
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
      return '#/settings'
    case 'project':
      return `#/p/${encodeURIComponent(route.id)}`
    default:
      return '#/'
  }
}
