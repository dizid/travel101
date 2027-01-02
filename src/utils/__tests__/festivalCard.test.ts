import { describe, it, expect } from 'vitest'
import { buildFestivalCardContent, formatCardDate, wrapText } from '../festivalCard'

const songkran = {
  slug: 'songkran',
  name: 'Songkran',
  durationDays: 3,
  monthTypical: 4,
  isNationwide: true,
  tips: ['Dates for 2026 are out', 'Put your phone in a waterproof bag'],
}

describe('buildFestivalCardContent', () => {
  it('counts the days from the given Thailand date', () => {
    const card = buildFestivalCardContent(songkran, '2027-04-03')
    expect(card.countNumber).toBe('10')
    expect(card.countLabel).toBe('days to go')
    expect(card.dateLabel).toBe('13 April – 15 April 2027')
    expect(card.place).toBe('All over Thailand')
    expect(card.tip).toBe('Put your phone in a waterproof bag')
    expect(card.address).toBe('happyroam.dizid.com/festivals/songkran')
  })

  it('uses the singular for one day and says when it is on', () => {
    expect(buildFestivalCardContent(songkran, '2027-04-12').countLabel).toBe('day to go')
    const on = buildFestivalCardContent(songkran, '2027-04-14')
    expect(on.countNumber).toBeNull()
    expect(on.countLabel).toBe('Happening now!')
  })

  it('shows no countdown without a confirmed date', () => {
    const card = buildFestivalCardContent(
      { slug: 'bo-sang-umbrella', name: 'Bo Sang', monthTypical: 1, date2026: '2026-01-16T00:00:00.000Z', provinces: ['Chiang Mai'] },
      '2027-01-02',
    )
    expect(card.countNumber).toBeNull()
    expect(card.countLabel).toBe('Date not confirmed yet')
    expect(card.dateLabel).toBe('Usually in January')
    expect(card.place).toBe('Chiang Mai')
    expect(card.tip).toBeNull()
  })
})

describe('formatCardDate', () => {
  it('keeps the calendar day whatever the time zone', () => {
    const zone = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    try {
      expect(formatCardDate('2027-02-06')).toBe('Sat, 6 February 2027')
    } finally {
      if (zone === undefined) delete process.env.TZ
      else process.env.TZ = zone
    }
  })

  it('writes both years for a festival across New Year', () => {
    expect(formatCardDate('2027-12-31', 2)).toBe('31 December 2027 – 1 January 2028')
  })
})

describe('wrapText', () => {
  const measure = (value: string) => value.length

  it('wraps on words', () => {
    expect(wrapText('one two three', 7, 3, measure)).toEqual(['one two', 'three'])
  })

  it('cuts off with an ellipsis after the last allowed line', () => {
    expect(wrapText('one two three four', 7, 2, measure)).toEqual(['one two', 'three…'])
  })
})
