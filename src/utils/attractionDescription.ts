// Meta description for attraction pages whose stored description is only the
// generated one-liner "<name> is a <category> located in <province>." (or empty).
const ONE_LINER = /^.+? is an? ([^.\n]+?) located in [^.\n]+\.?$/i
const MAX_LENGTH = 155

// Stored categories that do not read as a noun after "is a"
const CATEGORY_LABELS: Record<string, string> = {
  culture: 'cultural site',
  nature: 'nature spot',
  food: 'food spot',
  nightlife: 'nightlife spot',
  health: 'health service',
  wellness: 'wellness spot',
  'bar & grill': 'bar and grill',
}
const PROPER_ADJECTIVES = ['Thai', 'Indian', 'Italian', 'Mediterranean']

// Longest first: the first one that still fits is used
const ENDINGS = [
  ' See the address on the map, get directions, and find hotels, activities and other places nearby on HappyRoam.',
  ' See the address and map on HappyRoam, and find hotels and things to do nearby.',
  ' See the address, map and nearby hotels on HappyRoam.',
  ' See the address and map on HappyRoam.',
  '',
]

function categoryLabel(category: string): string {
  const lower = category.trim().toLowerCase()
  const label = CATEGORY_LABELS[lower] ?? lower
  const proper = PROPER_ADJECTIVES.find(word => label.startsWith(`${word.toLowerCase()} `))
  return proper ? proper + label.slice(proper.length) : label
}

export function attractionMetaDescription(attraction: {
  name: string
  description?: string | null
  province?: string | null
}): string {
  const stored = (attraction.description ?? '').trim()
  const match = stored.match(ONE_LINER)
  if (stored && !match) return stored.slice(0, 160)

  const label = match ? categoryLabel(match[1] as string) : 'place to visit'
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a'
  const province = (attraction.province ?? '').trim()
  const where = province ? `${province}, Thailand` : 'Thailand'
  const lead = `${attraction.name.trim()} is ${article} ${label} in ${where}.`
  const ending = ENDINGS.find(end => lead.length + end.length <= MAX_LENGTH)
  if (ending !== undefined) return lead + ending
  return `${lead.slice(0, MAX_LENGTH - 1).replace(/\s+\S*$/, '')}…`
}
