import { describe, expect, it } from 'vitest'
import { legacyHashToRoute } from './legacyHash.js'

describe('legacyHashToRoute', () => {
  it('turns old page links into routes', () => {
    expect(legacyHashToRoute('#bingo')).toBe('/bingo')
    expect(legacyHashToRoute('#leaderboards')).toBe('/leaderboards')
  })

  it('sends #home to the home route', () => {
    expect(legacyHashToRoute('#home')).toBe('/')
  })

  it('leaves routes and empty hashes alone', () => {
    expect(legacyHashToRoute('#/bingo')).toBeNull()
    expect(legacyHashToRoute('')).toBeNull()
    expect(legacyHashToRoute(undefined)).toBeNull()
  })

  it('ignores hashes that are not page names', () => {
    expect(legacyHashToRoute('#access_token=abc&type=recovery')).toBeNull()
  })
})
