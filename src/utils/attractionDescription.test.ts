import { describe, it, expect } from 'vitest'
import { attractionMetaDescription } from './attractionDescription'

describe('attractionMetaDescription', () => {
  it('replaces the generated one-liner with a full description', () => {
    const text = attractionMetaDescription({ name: 'Thara Massage', description: 'Thara Massage is a Massage service located in Chiang Mai.', province: 'Chiang Mai' })
    expect(text.startsWith('Thara Massage is a massage service in Chiang Mai, Thailand.')).toBe(true)
    expect(text.length).toBeGreaterThanOrEqual(120)
    expect(text.length).toBeLessThanOrEqual(155)
  })

  it('never says "a culture", and uses "an" before a vowel', () => {
    expect(attractionMetaDescription({ name: 'X', description: 'X is a culture located in Krabi.', province: 'Krabi' })).toContain('a cultural site')
    expect(attractionMetaDescription({ name: 'Y', description: 'Y is a Indian restaurant located in Phuket.', province: 'Phuket' })).toContain('an Indian restaurant')
  })

  it('handles an empty description and a very long name', () => {
    expect(attractionMetaDescription({ name: 'Z', description: '', province: 'Trat' })).toContain('a place to visit in Trat')
    const long = attractionMetaDescription({ name: 'Very Long Name '.repeat(12), description: '', province: 'Trat' })
    expect(long.length).toBeLessThanOrEqual(155)
  })

  it('keeps a real description', () => {
    const real = 'The Grand Palace is a complex of buildings at the heart of Bangkok.'
    expect(attractionMetaDescription({ name: 'Grand Palace', description: real, province: 'Bangkok' })).toBe(real)
  })
})
