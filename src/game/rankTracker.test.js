import { describe, expect, it } from 'vitest'
import {
  blankMember,
  mergeSheet,
  sheetCsv,
  sheetDate,
  sheetRows,
  syncFromWom,
} from './rankTracker.js'
import { womMembersByName } from './ranks.js'

const group = {
  memberships: [
    { role: 'dragon', createdAt: '2024-02-03T10:00:00Z', player: { displayName: 'Alpha One' } },
    { role: 'owner', createdAt: '2023-01-01T00:00:00Z', player: { displayName: 'Beta' } },
  ],
}
const member = (patch) => ({ ...blankMember('Alpha One'), ...patch })

describe('syncFromWom', () => {
  it('adds group members who are missing and fills in join dates', () => {
    const result = syncFromWom([member({ n: 'alpha_one' })], womMembersByName(group))
    expect(result).toMatchObject({ added: 1, changed: true })
    expect(result.members.map((m) => [m.n, m.j])).toEqual([
      ['alpha_one', '2024-02-03'],
      ['Beta', '2023-01-01'],
    ])
  })

  it('returns the same list when nothing changes', () => {
    const members = [member({ j: '2024-01-01' }), member({ n: 'Beta', j: '2023-01-01' })]
    const result = syncFromWom(members, womMembersByName(group))
    expect(result).toEqual({ members, added: 0, changed: false })
  })
})

describe('spreadsheet export and import', () => {
  it('writes dates and ranks the way the clan spreadsheet does', () => {
    expect(sheetDate('2025-03-05')).toBe('5-Mar-2025')
    const [row] = sheetRows([member({ j: '2025-03-05', e: 6, c: 'sapphire', t: ['maxed'] })], null)
    expect(row).toEqual({
      Name: 'Alpha One',
      Joined: '5-Mar-2025',
      'Events attended': 6,
      'Previous Rank': '',
      'Current Rank': 'Sapphire',
      'Next Rank': 'Ruby (1 more)',
      Tags: 'Maxed',
      Note: '',
    })
    expect(sheetCsv([{ Name: 'A "b"', Note: '' }])).toBe('Name,Note\n"A ""b""",""')
  })

  it('updates members with the same name and adds the rest', () => {
    const rows = [
      {
        'OSRS Name': 'alpha one',
        'Events attended': '9',
        'Current Rank': 'Ruby',
        Tags: 'Maxed; Oak',
      },
      { Name: 'Gamma', Joined: '1-Jan-2024', Rank: 'Gold Key' },
      { Name: '' },
    ]
    const result = mergeSheet([member({ x: 'kept' })], rows)
    expect(result).toMatchObject({ added: 1, updated: 1 })
    expect(result.members[0]).toMatchObject({
      n: 'alpha one',
      e: 9,
      c: 'ruby',
      t: ['maxed', 'oak'],
    })
    expect(result.members[1]).toMatchObject({ n: 'Gamma', j: '2024-01-01', c: 'owner' })
  })
})
