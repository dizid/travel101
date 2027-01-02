/**
 * What goes into the Offline Trip Pack: the trip plan, entry checklist, emergency card,
 * packing list and Thai phrases. Plain data, no drawing (that's offlinePackPdf.ts).
 */
import type { Itinerary } from '@/composables/useItinerary'
import type { VisaType } from '@/types'
import { embassyDirectory, emergencyNumbers, type EmbassyContact } from '@/data/emergencyContacts'
import { medicalFacilities } from '@/data/medicalFacilities'
import { phrases, type ThaiPhrase } from '@/data/phrases'

export interface PackingGroup {
  name: string
  items: { item: string }[]
}

export type PackTrip = Pick<Itinerary, 'name' | 'startDate' | 'endDate' | 'days'>

export interface OfflinePackInput {
  trip: PackTrip
  nationality?: string // ISO country code from the profile
  visa?: VisaType | null // recommendation for this nationality and trip length
  visaWarning?: string
  packing?: PackingGroup[] | null
}

export interface OfflinePack {
  trip: PackTrip
  visaTitle: string
  visaNote: string
  entryChecklist: string[]
  stayNotes: string[]
  emergencyNumbers: { number: string; label: string; note: string }[]
  embassy: EmbassyContact | null
  hospitals: { name: string; province: string; phone: string }[]
  packing: PackingGroup[]
  phraseGroups: { title: string; phrases: ThaiPhrase[] }[]
}

// Used when no visa is known for the traveller (no nationality saved)
const GENERAL_ENTRY_CHECKLIST = [
  'Passport valid for 6 months or more',
  'Visa or visa exemption for your nationality (check with the Thai embassy)',
  'Return or onward flight within your permitted stay',
  'Address of your first night in Thailand',
  'Proof of funds',
]

const TDAC_STEP = 'TDAC (arrival card) submitted within 72 hours before arrival: free, only at tdac.immigration.go.th'

const STAY_NOTES = [
  'Save the TDAC QR code as a screenshot, and keep photos of your passport and entry stamp.',
  'The date in your entry stamp is the last day you may stay. Check it before you leave the immigration desk.',
  'Staying more than 90 days in a row? Report to immigration (form TM.47) from 15 days before to 7 days after the 90th day.',
]

// Phrase ids from src/data/phrases.ts
const PHRASE_GROUPS = [
  { title: 'Emergency', ids: [126, 127, 128, 130, 135, 136, 139] },
  { title: 'Health', ids: [141, 151, 143, 144, 147] },
  { title: 'Getting around', ids: [77, 80, 84, 85, 95] },
  { title: 'Every day', ids: [2, 3, 16, 19, 23, 24] },
]

function hospitalsForTrip(trip: PackTrip): OfflinePack['hospitals'] {
  const places = (trip.days ?? []).map(day => day.location.toLowerCase())
  const isOnRoute = (province: string) => places.some(place => place.includes(province.toLowerCase()))
  const hospitals = medicalFacilities
    .filter(facility => facility.type === 'hospital')
    .map(({ name, province, phone }) => ({ name, province, phone }))
  // Places on the route first; the others stay in the list for when plans change
  return [
    ...hospitals.filter(hospital => isOnRoute(hospital.province)),
    ...hospitals.filter(hospital => !isOnRoute(hospital.province)),
  ]
}

export function buildOfflinePack(input: OfflinePackInput): OfflinePack {
  const { trip, visa } = input
  const nationality = input.nationality?.toUpperCase()
  // The visa lists name the TDAC without the details: one clear line replaces it
  const requirements = (visa?.requirements ?? GENERAL_ENTRY_CHECKLIST).filter(item => !item.startsWith('TDAC'))

  return {
    trip,
    visaTitle: visa ? `${visa.name}: up to ${visa.duration} days per entry` : 'Check your visa before you fly',
    visaNote: input.visaWarning ?? '',
    entryChecklist: [...requirements, TDAC_STEP],
    stayNotes: STAY_NOTES,
    emergencyNumbers,
    embassy: embassyDirectory.find(embassy => embassy.code === nationality) ?? null,
    hospitals: hospitalsForTrip(trip),
    packing: input.packing ?? [],
    phraseGroups: PHRASE_GROUPS.map(group => ({
      title: group.title,
      phrases: group.ids.map(id => phrases.find(phrase => phrase.id === id)!),
    })),
  }
}

// The Packing page keeps the last list on this device so the pack can include it
const PACKING_STORAGE_KEY = 'happyroam_packing_list'

export function savePackingForPack(categories: PackingGroup[]): void {
  try {
    const groups = categories.map(({ name, items }) => ({ name, items: items.map(({ item }) => ({ item })) }))
    localStorage.setItem(PACKING_STORAGE_KEY, JSON.stringify(groups))
  } catch {
    // Storage blocked or full: the pack is made without a packing list
  }
}

export function loadPackingForPack(): PackingGroup[] | null {
  try {
    const saved = JSON.parse(localStorage.getItem(PACKING_STORAGE_KEY) ?? 'null')
    return Array.isArray(saved) ? saved : null
  } catch {
    return null
  }
}
