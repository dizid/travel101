// Example trip for the Trip Pass preview page. Not real bookings; costs are rough examples.
import type { PackingGroup, PackTrip } from '@/utils/offlinePack'
import type { ItineraryActivity } from '@/composables/useItinerary'

function sampleDay(dayNumber: number, location: string, plan: Array<[time: string, title: string, description: string, costThb?: number]>) {
  const dayId = `sample-day-${dayNumber}`
  const activities: ItineraryActivity[] = plan.map(([timeSlot, title, description, estimatedCostThb], index) => ({
    id: `${dayId}-${index}`,
    dayId,
    timeSlot,
    title,
    description,
    estimatedCostThb,
    sortOrder: index,
  }))
  return { id: dayId, itineraryId: 'sample', dayNumber, location, activities }
}

export const SAMPLE_TRIP: PackTrip = {
  name: 'Example: 5 days Bangkok and Chiang Mai',
  days: [
    sampleDay(1, 'Bangkok', [
      ['14:00', 'Check in and rest', 'Keep the hotel address in Thai on your phone for the taxi.'],
      ['18:00', 'Dinner in Chinatown (Yaowarat)', 'Street food along Yaowarat Road.', 300],
    ]),
    sampleDay(2, 'Bangkok', [
      ['08:30', 'Grand Palace and Wat Phra Kaew', 'Cover shoulders and knees.', 500],
      ['11:30', 'Wat Pho', 'Temple of the Reclining Buddha, a short walk away.', 300],
      ['17:00', 'Wat Arun by ferry', 'Cross the river from Tha Tien pier.', 200],
    ]),
    sampleDay(3, 'Chiang Mai', [
      ['10:00', 'Flight to Chiang Mai', 'About 1 hour 15 minutes.'],
      ['16:00', 'Old City walk', 'Wat Chedi Luang and Wat Phra Singh.', 100],
    ]),
    sampleDay(4, 'Chiang Mai', [
      ['08:00', 'Doi Suthep temple', 'Shared red truck (songthaew) up the mountain.', 200],
      ['18:00', 'Khao soi dinner', 'Northern curry noodles.', 100],
    ]),
    sampleDay(5, 'Chiang Mai', [
      ['10:00', 'Free morning', 'Cafes and shops around Nimman Road.'],
      ['15:00', 'Flight home', 'Be at the airport in time.'],
    ]),
  ],
}

export const SAMPLE_PACKING: PackingGroup[] = [
  {
    name: 'Documents',
    items: [{ item: 'Passport' }, { item: 'TDAC QR code (screenshot)' }, { item: 'Travel insurance details' }, { item: 'Bank cards and some cash' }],
  },
  {
    name: 'Clothes',
    items: [{ item: 'Light shirts and trousers' }, { item: 'Temple outfit: shoulders and knees covered' }, { item: 'Thin rain jacket' }, { item: 'Comfortable walking shoes' }],
  },
  {
    name: 'Health',
    items: [{ item: 'Sunscreen' }, { item: 'Mosquito repellent' }, { item: 'Your own medicine, in its original packaging' }],
  },
  {
    name: 'Electronics',
    items: [{ item: 'Phone and charger' }, { item: 'Power bank (in your hand luggage)' }, { item: 'Travel adapter' }],
  },
]
