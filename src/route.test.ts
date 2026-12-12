import { describe, expect, it } from 'vitest'
import { parseRoute, routeToHash, type Route } from './route'

describe('parseRoute', () => {
  it('defaults to the projects list', () => {
    expect(parseRoute('')).toEqual({ name: 'projects' })
    expect(parseRoute('#/')).toEqual({ name: 'projects' })
    expect(parseRoute('#/unknown/thing')).toEqual({ name: 'projects' })
  })

  it('parses settings and project routes', () => {
    expect(parseRoute('#/settings')).toEqual({ name: 'settings' })
    expect(parseRoute('#/p/abc-123')).toEqual({ name: 'project', id: 'abc-123' })
  })

  it('decodes ids and survives malformed escapes', () => {
    expect(parseRoute('#/p/a%20b')).toEqual({ name: 'project', id: 'a b' })
    expect(parseRoute('#/p/%E0%A4%A')).toEqual({ name: 'projects' })
  })
})

describe('routeToHash', () => {
  it('round-trips every route', () => {
    const routes: Route[] = [{ name: 'projects' }, { name: 'settings' }, { name: 'project', id: 'a b/c' }]
    for (const route of routes) expect(parseRoute(routeToHash(route))).toEqual(route)
  })
})
