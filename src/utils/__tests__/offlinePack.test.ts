import { describe, it, expect, vi } from 'vitest'
import { buildOfflinePack, loadPackingForPack, savePackingForPack } from '../offlinePack'
import { createOfflinePackPdf, isPdfSafe, toPdfText } from '../offlinePackPdf'
import { SAMPLE_PACKING, SAMPLE_TRIP } from '@/data/tripPassSample'
import { useCountryStore } from '@/stores/countryStore'
import { localStorageMock } from '@/test/setup'

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

function dutchPack(packing = SAMPLE_PACKING) {
  const { visa, warning } = useCountryStore().getVisaForProfile('NL', 'holiday', 5)
  return buildOfflinePack({ trip: SAMPLE_TRIP, nationality: 'NL', visa, visaWarning: warning, packing })
}

describe('buildOfflinePack', () => {
  it('uses the visa for the nationality, one clear TDAC step and the right embassy', () => {
    const pack = dutchPack()
    expect(pack.visaTitle).toBe('Visa Exemption: up to 30 days per entry')
    expect(pack.entryChecklist.filter(item => item.includes('TDAC'))).toHaveLength(1)
    expect(pack.entryChecklist.join()).toContain('tdac.immigration.go.th')
    expect(pack.embassy?.country).toBe('Netherlands')
  })

  it('gives a general checklist and no embassy when the nationality is unknown', () => {
    const pack = buildOfflinePack({ trip: SAMPLE_TRIP })
    expect(pack.visaTitle).toBe('Check your visa before you fly')
    expect(pack.entryChecklist.length).toBeGreaterThan(4)
    expect(pack.embassy).toBeNull()
  })

  it('lists hospitals on the route first and only hospitals', () => {
    const provinces = dutchPack().hospitals.map(hospital => hospital.province)
    const firstOffRoute = provinces.findIndex(province => !['Bangkok', 'Chiang Mai'].includes(province))
    expect(provinces.slice(firstOffRoute)).not.toContain('Chiang Mai')
    expect(provinces.slice(firstOffRoute)).not.toContain('Bangkok')
    expect(dutchPack().hospitals.map(hospital => hospital.name).join()).not.toContain('Dental')
  })

  it('finds every phrase it lists', () => {
    for (const group of dutchPack().phraseGroups) {
      for (const phrase of group.phrases) expect(phrase?.thai).toBeTruthy()
    }
  })
})

describe('packing list for the pack', () => {
  it('comes back as saved, and is null when missing or broken', () => {
    expect(loadPackingForPack()).toBeNull()
    savePackingForPack(SAMPLE_PACKING)
    expect(loadPackingForPack()).toEqual(SAMPLE_PACKING)
    localStorageMock.store.happyroam_packing_list = '{broken'
    expect(loadPackingForPack()).toBeNull()
  })
})

describe('PDF text', () => {
  it('replaces signs the PDF fonts lack and drops emoji', () => {
    expect(toPdfText('🏛️ Wat Pho – ฿300 → “ferry” 🇹🇭')).toBe('Wat Pho - THB 300 -> "ferry"')
    expect(isPdfSafe('Café at 10:00')).toBe(true)
    expect(isPdfSafe('ช่วยด้วย')).toBe(false)
  })
})

// The saved file is compressed, so read the page contents before that step
function pdfContent(doc: ReturnType<typeof createOfflinePackPdf>): string {
  return (doc.internal as unknown as { pages: string[][] }).pages.flat().join('\n')
}

describe('createOfflinePackPdf', () => {
  it('contains every part, and draws all Thai text as images', () => {
    const renderImages = vi.fn(() => [{ data: PIXEL, width: 20, height: 7 }])
    const pack = dutchPack()
    const output = pdfContent(createOfflinePackPdf(pack, renderImages))
    for (const part of ['Emergency card', '1155', 'Visa and arrival checklist', 'Your plan', 'Doi Suthep temple', 'Packing list', 'Power bank', 'Thai phrases', 'chuay duay!']) {
      expect(output).toContain(part)
    }
    const phraseCount = pack.phraseGroups.reduce((sum, group) => sum + group.phrases.length, 0)
    expect(renderImages).toHaveBeenCalledTimes(phraseCount)
  })

  it('leaves the packing page out when there is no list', () => {
    const output = pdfContent(createOfflinePackPdf(dutchPack([]), () => []))
    expect(output).not.toContain('Packing list')
  })

  it('adds pages for a long trip instead of running off the page', () => {
    const day = SAMPLE_TRIP.days![1]
    const longTrip = { ...SAMPLE_TRIP, days: Array.from({ length: 30 }, (_, index) => ({ ...day, dayNumber: index + 1 })) }
    const pages = (trip: typeof SAMPLE_TRIP) => createOfflinePackPdf(buildOfflinePack({ trip }), () => []).getNumberOfPages()
    expect(pages(longTrip)).toBeGreaterThan(pages(SAMPLE_TRIP) + 4)
  })
})
