/**
 * The shareable "festival countdown" picture: what it says, and drawing it on a canvas.
 * Everything comes from the festival data already on the page; no image service is used.
 *
 * Dates are calendar days in Thailand. The countdown counts from today's date in Thailand,
 * and dates are formatted as UTC, so a visitor in the Americas never sees them a day early.
 */
import {
  addDaysYmd,
  nextFestivalOccurrence,
  thailandToday,
  type FestivalDateSource,
} from '../data/festivalDates.ts'

export interface FestivalCardSource extends FestivalDateSource {
  name: string
  nameThai?: string | null
  monthTypical?: number | null
  isNationwide?: boolean
  bestLocations?: string[] | null
  provinces?: string[] | null
  region?: string | null
  tips?: string[] | null
}

export interface FestivalCardContent {
  name: string
  nameThai: string | null
  /** Big number on the badge; null when there is nothing to count */
  countNumber: string | null
  /** Words under (or instead of) the number */
  countLabel: string
  dateLabel: string
  place: string
  tip: string | null
  /** Address printed on the card, without https:// */
  address: string
}

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1350
const SITE_HOST = 'happyroam.dizid.com'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function formatYmd(ymd: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${ymd}T00:00:00.000Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
}

/** "Sat, 6 February 2027", or "13 April – 15 April 2027" for a festival of several days. */
export function formatCardDate(startYmd: string, durationDays = 1): string {
  if (durationDays <= 1) {
    return formatYmd(startYmd, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
  }
  const endYmd = addDaysYmd(startYmd, durationDays - 1)
  const sameYear = startYmd.slice(0, 4) === endYmd.slice(0, 4)
  const start = formatYmd(startYmd, { day: 'numeric', month: 'long', ...(!sameYear && { year: 'numeric' }) })
  return `${start} – ${formatYmd(endYmd, { day: 'numeric', month: 'long', year: 'numeric' })}`
}

function placeFor(f: FestivalCardSource): string {
  if (f.isNationwide) return 'All over Thailand'
  const spot = f.bestLocations?.[0]
  const province = f.provinces?.[0]
  if (spot && province && !spot.includes(province)) return `${spot}, ${province}`
  return spot || province || f.region || 'Thailand'
}

/** One tip from the festival's own list; tips that mention a year can go out of date, so skip those. */
function tipFor(f: FestivalCardSource): string | null {
  return f.tips?.find((tip) => tip.trim() && !/\b20\d\d\b/.test(tip))?.trim() ?? null
}

export function buildFestivalCardContent(
  festival: FestivalCardSource,
  todayYmd: string = thailandToday(),
): FestivalCardContent {
  const next = nextFestivalOccurrence(festival, todayYmd)
  const shared = {
    name: festival.name,
    nameThai: festival.nameThai || null,
    place: placeFor(festival),
    tip: tipFor(festival),
    address: `${SITE_HOST}/festivals/${festival.slug}`,
  }

  if (!next) {
    const month = festival.monthTypical ? MONTHS[festival.monthTypical - 1] : null
    return {
      ...shared,
      countNumber: null,
      countLabel: 'Date not confirmed yet',
      dateLabel: month ? `Usually in ${month}` : 'Check back for the date',
    }
  }

  const count = next.isOngoing
    ? { countNumber: null, countLabel: 'Happening now!' }
    : { countNumber: String(next.daysUntil), countLabel: next.daysUntil === 1 ? 'day to go' : 'days to go' }

  return {
    ...shared,
    ...count,
    dateLabel: formatCardDate(next.nextDate.slice(0, 10), festival.durationDays ?? 1),
  }
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

const DISPLAY_FONT = "'Inter Tight', Inter, system-ui, sans-serif"
const BODY_FONT = 'Inter, system-ui, sans-serif'
const THAI_FONT = 'Sarabun, sans-serif'
const TEXT_WIDTH = CARD_WIDTH - 160
const INK = '#43140a'

/** Splits text into at most `maxLines` lines that fit; the last one ends in "…" if text is left over. */
export function wrapText(
  text: string,
  maxWidth: number,
  maxLines: number,
  measure: (value: string) => number,
): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word
    if (!line || measure(candidate) <= maxWidth) {
      line = candidate
      continue
    }
    lines.push(line)
    line = word
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines

  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last && measure(`${last}…`) > maxWidth) last = last.slice(0, -1)
  kept[maxLines - 1] = `${last.trimEnd()}…`
  return kept
}

/** Loads the site's web fonts before drawing (a canvas does not wait for them by itself). */
async function loadFonts(content: FestivalCardContent): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return
  const latin = Object.values(content).join(' ')
  await Promise.all([
    document.fonts.load(`700 80px ${DISPLAY_FONT}`, latin),
    document.fonts.load(`500 40px ${BODY_FONT}`, latin),
    document.fonts.load(`600 40px ${BODY_FONT}`, latin),
    content.nameThai ? document.fonts.load(`600 48px ${THAI_FONT}`, content.nameThai) : null,
  ]).catch(() => {}) // a font that fails to load just means the system font is used
}

function roundedBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
  ctx.fill()
}

/** The largest size (down to `min`) at which `text` fits on one line; sets ctx.font. */
function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  family: string,
  max: number,
  min: number,
  maxWidth = TEXT_WIDTH,
) {
  let size = max
  do {
    ctx.font = `${weight} ${size}px ${family}`
    if (ctx.measureText(text).width <= maxWidth) return
    size -= 2
  } while (size >= min)
}

export async function drawFestivalCard(
  canvas: HTMLCanvasElement,
  content: FestivalCardContent,
  emoji: string,
): Promise<void> {
  await loadFonts(content)
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  const middle = CARD_WIDTH / 2
  const measure = (value: string) => ctx.measureText(value).width

  // Warm sunset background
  const sky = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT)
  sky.addColorStop(0, '#fde68a')
  sky.addColorStop(0.55, '#fdba74')
  sky.addColorStop(1, '#f9a8d4')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK

  ctx.font = `150px ${BODY_FONT}`
  ctx.fillText(emoji, middle, 175)

  // Name (up to two lines) and Thai name
  ctx.font = `700 78px ${DISPLAY_FONT}`
  let y = 280
  for (const line of wrapText(content.name, TEXT_WIDTH, 2, measure)) {
    ctx.fillText(line, middle, y)
    y += 84
  }
  if (content.nameThai) {
    fitFont(ctx, content.nameThai, 600, THAI_FONT, 48, 32)
    ctx.fillText(content.nameThai, middle, y)
  }

  // Countdown badge
  ctx.fillStyle = '#ffffff'
  roundedBox(ctx, 80, 500, TEXT_WIDTH, 320, 48)
  ctx.fillStyle = '#c2410c'
  if (content.countNumber) {
    ctx.font = `700 200px ${DISPLAY_FONT}`
    ctx.fillText(content.countNumber, middle, 703)
    ctx.font = `600 58px ${BODY_FONT}`
    ctx.fillText(content.countLabel, middle, 782)
  } else {
    fitFont(ctx, content.countLabel, 700, DISPLAY_FONT, 88, 56, TEXT_WIDTH - 100) // air inside the box
    ctx.fillText(content.countLabel, middle, 688)
  }

  // Date and place
  ctx.fillStyle = INK
  fitFont(ctx, content.dateLabel, 700, DISPLAY_FONT, 58, 40)
  ctx.fillText(content.dateLabel, middle, 890)
  ctx.font = `500 44px ${BODY_FONT}`
  y = 955
  for (const line of wrapText(`📍 ${content.place}`, TEXT_WIDTH, 2, measure)) {
    ctx.fillText(line, middle, y)
    y += 56
  }

  // One tip
  if (content.tip) {
    ctx.font = `500 40px ${BODY_FONT}`
    const lines = wrapText(`💡 ${content.tip}`, TEXT_WIDTH - 80, 3, measure)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    roundedBox(ctx, 80, 1055, TEXT_WIDTH, 48 + lines.length * 54, 32)
    ctx.fillStyle = INK
    lines.forEach((line, index) => ctx.fillText(line, middle, 1118 + index * 54))
  }

  // Address
  ctx.fillStyle = INK
  fitFont(ctx, content.address, 600, BODY_FONT, 40, 28)
  ctx.fillText(content.address, middle, 1310)
}
