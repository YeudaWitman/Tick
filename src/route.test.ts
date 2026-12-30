import { describe, expect, it } from 'vitest'
import { parseRoute, routeToHash, type Route } from './route'

describe('parseRoute', () => {
  it('defaults to the projects list', () => {
    expect(parseRoute('')).toEqual({ name: 'projects' })
    expect(parseRoute('#/')).toEqual({ name: 'projects' })
    expect(parseRoute('#/unknown/thing')).toEqual({ name: 'projects' })
  })

  it('parses the legal pages', () => {
    expect(parseRoute('#/privacy')).toEqual({ name: 'privacy' })
    expect(parseRoute('#/terms')).toEqual({ name: 'terms' })
  })

  it('parses settings and project routes', () => {
    expect(parseRoute('#/settings')).toEqual({ name: 'settings' })
    expect(parseRoute('#/p/abc-123')).toEqual({ name: 'project', id: 'abc-123' })
    expect(parseRoute('#/join/abc123xyz')).toEqual({ name: 'join', code: 'abc123xyz' })
  })

  it('decodes ids and survives malformed escapes', () => {
    expect(parseRoute('#/p/a%20b')).toEqual({ name: 'project', id: 'a b' })
    expect(parseRoute('#/p/%E0%A4%A')).toEqual({ name: 'projects' })
  })
})

describe('routeToHash', () => {
  it('round-trips every route', () => {
    const routes: Route[] = [{ name: 'projects' }, { name: 'settings' }, { name: 'privacy' }, { name: 'terms' }, { name: 'project', id: 'a b/c' }, { name: 'join', code: 'abc 123' }]
    for (const route of routes) expect(parseRoute(routeToHash(route))).toEqual(route)
  })
})
