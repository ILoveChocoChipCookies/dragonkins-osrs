// The cleaning functions are the only thing between stored documents and the pages, so they must
// survive anything: missing documents, wrong types, old shapes and values that are far too long.
import { describe, expect, it } from 'vitest'
import { DEFAULT_BINGO } from '../game/bingo.js'
import {
  cleanBilRun,
  cleanBoardConfig,
  cleanColor,
  cleanEvents,
  cleanHistory,
  cleanHistorySkip,
  cleanMarks,
  cleanMemories,
  cleanNumberedDocs,
  cleanRanks,
  cleanTeamIcons,
} from './schema.js'

const HASH = 'a'.repeat(64)
const JUNK = [undefined, null, 0, 42, '', 'text', true, [], {}, { list: 'no' }, { weeks: 5 }]

describe('every cleaning function', () => {
  it('accepts junk without throwing', () => {
    for (const junk of JUNK) {
      expect(() => cleanBoardConfig(junk)).not.toThrow()
      expect(() => cleanEvents(junk)).not.toThrow()
      expect(() => cleanMemories(junk)).not.toThrow()
      expect(() => cleanHistory(junk)).not.toThrow()
      expect(() => cleanHistorySkip(junk)).not.toThrow()
      expect(() => cleanBilRun(junk)).not.toThrow()
      expect(() => cleanRanks(junk)).not.toThrow()
    }
  })
})

describe('cleanColor', () => {
  it('keeps #rrggbb and turns anything else grey', () => {
    expect(cleanColor('#a1B2c3')).toBe('#a1B2c3')
    expect(cleanColor('red')).toBe('#888888')
    expect(cleanColor('#fff')).toBe('#888888')
    expect(cleanColor('#123456;background:url(x)')).toBe('#888888')
  })
})

describe('cleanBoardConfig', () => {
  it('gives the default board for a missing document', () => {
    expect(cleanBoardConfig(undefined)).toEqual(DEFAULT_BINGO)
  })

  it('keeps only valid settings', () => {
    const config = cleanBoardConfig({
      live: false,
      about: 'x'.repeat(2000),
      wom: '123',
      chat: 'not a channel',
      discord: 'https://discord.gg/abc',
      teams: [
        { name: 'Red', color: 'red', pw: 'plain text' },
        { color: '#00ff00', pw: HASH },
      ],
      tiles: [{ label: 'Too few tiles' }],
      unknown: 'dropped',
    })
    expect(config.live).toBe(false)
    expect(config.about).toHaveLength(1500)
    expect(config.wom).toBe(123)
    expect(config.chat).toBe('')
    expect(config.discord).toBe('https://discord.gg/abc')
    expect(config.teams).toEqual([
      { name: 'Red', color: '#888888', pw: '' },
      { name: 'Team', color: '#00ff00', pw: HASH },
    ])
    expect(config.tiles).toEqual(DEFAULT_BINGO.tiles)
    expect(config).not.toHaveProperty('unknown')
  })

  it('treats a board without "live" as live, like boards saved before the setting existed', () => {
    expect(cleanBoardConfig({}).live).toBe(true)
  })
})

describe('cleanMarks', () => {
  it('keeps stamps with a team-tile id and cleans their details', () => {
    const marks = cleanMarks([
      { id: '0-3', data: { drop: 'Pet', at: 5 } },
      { id: '1-24', data: null },
      { id: 'note', data: { drop: 'ignored' } },
    ])
    expect([...marks.marks]).toEqual(['0-3', '1-24'])
    expect(marks.info.get('0-3')).toEqual({ drop: 'Pet', at: 5 })
    expect(marks.info.get('1-24')).toEqual({ drop: '', at: 0 })
  })
})

describe('cleanTeamIcons and cleanNumberedDocs', () => {
  it('keep only known keys and values', () => {
    expect(
      cleanTeamIcons([
        { id: 't0', data: { sym: 'not a symbol' } },
        { id: 'x1', data: { sym: 'anything' } },
      ]),
    ).toEqual({})
    const docs = [
      { id: 'p2', data: { q: 3 } },
      { id: 'p100', data: {} },
      { id: 't1', data: {} },
    ]
    expect(Object.keys(cleanNumberedDocs(docs, 'p', (d) => d))).toEqual(['2'])
  })
})

describe('cleanEvents', () => {
  it('drops events without an id, title or valid date, and fixes bad fields', () => {
    const events = cleanEvents({
      list: [
        { id: 'a', title: 'Raid night', date: '2026-12-05', end: '2026-12-01', status: 'odd' },
        { id: 'b', title: 'No date', date: 'soon' },
        { title: 'No id', date: '2026-12-05' },
        { id: 'c', title: 'Picture', date: '2026-12-06', img: 'https://evil.example/x.png' },
      ],
    })
    expect(events.map((e) => e.id)).toEqual(['a', 'c'])
    expect(events[0]).toMatchObject({ end: '', status: 'scheduled', cat: 'event' })
    expect(events[1].img).toBe('')
  })
})

describe('cleanMemories', () => {
  it('keeps uploads, site images and small inline images only', () => {
    const memories = cleanMemories({
      list: [
        { id: '1', img: 'abc_123.jpg' },
        { id: '2', src: 'memories/m01.jpg' },
        { id: '3', src: 'javascript:alert(1)' },
        { id: '4', src: 'data:image/png;base64,AAAA' },
        { id: '5', src: 'data:text/html;base64,AAAA' },
      ],
    })
    expect(memories.map((m) => m.id)).toEqual(['1', '2', '4'])
  })
})

describe('cleanHistory', () => {
  it('keeps each week id once and cleans the scores', () => {
    const weeks = cleanHistory({
      weeks: [
        { id: 'w1', type: 'sotw', entries: [{ name: 'A', score: '7.9' }, { score: 3 }] },
        { id: 'w1', type: 'botw' },
        { id: 'w2', type: 'other', entries: [{ name: 'B', score: -4 }] },
      ],
    })
    expect(weeks.map((w) => [w.id, w.type])).toEqual([
      ['w1', 'sotw'],
      ['w2', 'botw'],
    ])
    expect(weeks[0].entries).toEqual([{ name: 'A', score: 7 }])
    expect(weeks[1].entries).toEqual([{ name: 'B', score: 0 }])
  })

  it('keeps only Wise Old Man ids in the skip list', () => {
    expect(cleanHistorySkip({ skip: ['wom-12', 'wom-x', 34, 'other'] })).toEqual(['wom-12'])
  })
})

describe('cleanBilRun', () => {
  it('clamps numbers and defaults an unknown status to lost', () => {
    expect(cleanBilRun({ status: 'cheated', q: 99, gp: 5e12, life: 7 })).toMatchObject({
      status: 'lost',
      q: 50,
      gp: 1e9,
      life: 1,
    })
    expect(cleanBilRun({ life: 0 }).life).toBe(0)
  })
})

describe('cleanRanks', () => {
  it('keeps each member once, ignoring case and spaces, with known ranks only', () => {
    const { members, auto } = cleanRanks({
      members: [
        { n: 'Big Fish', c: 'sergeant', p: 'nonsense', t: ['blood', 'blood', 'sergeant'], e: 1e6 },
        { n: 'big  fish', c: 'sergeant' },
        { n: '   ' },
      ],
    })
    expect(auto).toBe(true)
    expect(members).toHaveLength(1)
    expect(members[0]).toMatchObject({ n: 'Big Fish', c: 'sergeant', p: '', t: ['blood'], e: 999 })
  })
})
