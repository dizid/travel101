/**
 * Draws the Offline Trip Pack as a PDF, in the browser (nothing is uploaded).
 * A5 pages: readable on a phone without zooming, and they print well on A4 or Letter.
 *
 * jsPDF's built-in fonts only know Western characters. Thai (and other scripts a trip can
 * contain) is drawn by the browser on a small canvas instead, so vowels and tone marks
 * land in the right place, and then placed in the PDF as an image.
 */
import jsPDF from 'jspdf'
import { parseCalendarDay } from './calendarDay'
import type { OfflinePack } from './offlinePack'

const PAGE = { width: 148, height: 210, margin: 12, footer: 10 }
const TEXT_WIDTH = PAGE.width - PAGE.margin * 2
const PT_TO_MM = 0.3528
const LINE_SPACING = 1.3
const CANVAS_PX_PER_MM = 12 // about 300 dpi
const CANVAS_FONT = '"Inter", "Sarabun", "Noto Sans Thai", sans-serif'

type Color = [number, number, number]
const BLACK: Color = [25, 25, 25]
const GREY: Color = [95, 95, 95]
const ACCENT: Color = [180, 83, 9]

export interface TextImage {
  data: string // PNG data URL
  width: number // mm
  height: number // mm
}
/** Turns text in any script into image lines; returns [] when the browser can't draw */
export type TextImageRenderer = (text: string, sizePt: number, maxWidthMm: number) => TextImage[]

/** Replace signs the PDF fonts don't have by plain ones, and drop emoji */
export function toPdfText(text: string): string {
  return text
    .replace(/฿\s*/g, 'THB ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200d\ufe0f]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** True when the built-in PDF fonts can write this text (Western European characters) */
export function isPdfSafe(text: string): boolean {
  return /^[\x20-\x7e\xa0-\xff]*$/.test(text)
}

/** Break text into lines that fit, also for scripts without spaces such as Thai */
function wrapCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  // Words are kept whole where they fit; longer runs break between characters
  const words = text.split(/(\s+)/).flatMap(word =>
    context.measureText(word).width <= maxWidth ? [word] : (word.match(/[^\p{M}]\p{M}*/gu) ?? [word]),
  )
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    if (line && context.measureText(line + word).width > maxWidth) {
      lines.push(line.trim())
      line = ''
    }
    line += word
  }
  if (line.trim()) lines.push(line.trim())
  return lines
}

export const renderTextImages: TextImageRenderer = (text, sizePt, maxWidthMm) => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return []
  const fontPx = sizePt * PT_TO_MM * CANVAS_PX_PER_MM
  const font = `${fontPx}px ${CANVAS_FONT}`
  context.font = font
  return wrapCanvasText(context, text, maxWidthMm * CANVAS_PX_PER_MM).map(line => {
    context.font = font
    canvas.width = Math.ceil(context.measureText(line).width) + 2
    canvas.height = Math.ceil(fontPx * 1.6) // room for stacked Thai tone marks
    // Resizing a canvas resets it, so the font is set again
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.font = font
    context.fillStyle = `rgb(${BLACK.join(',')})`
    context.textBaseline = 'alphabetic'
    context.fillText(line, 0, fontPx * 1.15)
    return {
      data: canvas.toDataURL('image/png'),
      width: canvas.width / CANVAS_PX_PER_MM,
      height: canvas.height / CANVAS_PX_PER_MM,
    }
  })
}

interface TextStyle {
  size?: number
  bold?: boolean
  color?: Color
  indent?: number
  gapAfter?: number
}

/** Writes from top to bottom and starts a new page when the current one is full */
class PackWriter {
  readonly doc = new jsPDF({ unit: 'mm', format: [PAGE.width, PAGE.height], compress: true })
  private y = PAGE.margin

  constructor(private readonly renderImages: TextImageRenderer) {}

  /** Start a new page unless this much height is still free */
  keepTogether(height: number): void {
    if (this.y + height > PAGE.height - PAGE.margin - PAGE.footer) this.newPage()
  }

  newPage(): void {
    this.doc.addPage()
    this.y = PAGE.margin
  }

  space(height: number): void {
    this.y += height
  }

  text(raw: string, style: TextStyle = {}): void {
    const { size = 10.5, bold = false, color = BLACK, indent = 0, gapAfter = 1 } = style
    const text = toPdfText(raw)
    if (!text) return
    const width = TEXT_WIDTH - indent
    const left = PAGE.margin + indent

    if (!isPdfSafe(text)) {
      for (const image of this.renderImages(text, size, width)) {
        this.keepTogether(image.height)
        this.doc.addImage(image.data, 'PNG', left, this.y, image.width, image.height)
        this.y += image.height
      }
      this.y += gapAfter
      return
    }

    this.doc.setFont('helvetica', bold ? 'bold' : 'normal')
    this.doc.setFontSize(size)
    const lineHeight = size * PT_TO_MM * LINE_SPACING
    for (const line of this.doc.splitTextToSize(text, width) as string[]) {
      this.keepTogether(lineHeight)
      this.doc.setTextColor(...color)
      this.doc.text(line, left, this.y + size * PT_TO_MM)
      this.y += lineHeight
    }
    this.y += gapAfter
  }

  heading(title: string): void {
    this.keepTogether(24)
    this.text(title, { size: 15, bold: true, color: ACCENT, gapAfter: 2 })
  }

  subheading(title: string): void {
    this.keepTogether(16)
    this.space(1.5)
    this.text(title, { size: 11.5, bold: true, gapAfter: 0.5 })
  }

  checkbox(label: string): void {
    this.keepTogether(6)
    this.doc.setDrawColor(...GREY)
    this.doc.rect(PAGE.margin, this.y + 0.3, 3.4, 3.4)
    this.text(label, { indent: 6, gapAfter: 1.2 })
  }

  footers(label: string): void {
    const pages = this.doc.getNumberOfPages()
    for (let page = 1; page <= pages; page++) {
      this.doc.setPage(page)
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(8)
      this.doc.setTextColor(...GREY)
      this.doc.text(label, PAGE.margin, PAGE.height - PAGE.footer)
      this.doc.text(`${page} / ${pages}`, PAGE.width - PAGE.margin, PAGE.height - PAGE.footer, { align: 'right' })
    }
  }
}

function formatDay(date: string): string {
  return parseCalendarDay(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function writeEmergencyCard(writer: PackWriter, pack: OfflinePack): void {
  writer.heading('Emergency card')
  for (const { number, label, note } of pack.emergencyNumbers) {
    writer.text(`${number}  ${label} (${note})`, { bold: true, gapAfter: 0.6 })
  }
  if (pack.embassy) {
    writer.subheading(`Your embassy (${pack.embassy.country})`)
    writer.text(pack.embassy.phone, { bold: true, gapAfter: 0.3 })
    writer.text(pack.embassy.address, { size: 9.5, color: GREY })
  }
  writer.subheading('Hospitals with English-speaking staff')
  for (const { name, province, phone } of pack.hospitals) {
    writer.text(`${name}, ${province}: ${phone}`, { size: 9.5, gapAfter: 0.6 })
  }
}

function writeEntryChecklist(writer: PackWriter, pack: OfflinePack): void {
  writer.heading('Visa and arrival checklist')
  writer.text(pack.visaTitle, { bold: true })
  writer.text(pack.visaNote, { size: 9.5, color: GREY, gapAfter: 2 })
  pack.entryChecklist.forEach(item => writer.checkbox(item))
  writer.subheading('During your stay')
  pack.stayNotes.forEach(note => writer.text(`- ${note}`, { size: 9.5 }))
  writer.text('Visa rules change. Check them with the Thai embassy or immigration.go.th before you fly.', { size: 9, color: GREY })
}

function writeItinerary(writer: PackWriter, pack: OfflinePack): void {
  writer.heading('Your plan')
  const days = pack.trip.days ?? []
  if (days.length === 0) writer.text('No days planned yet.', { color: GREY })
  for (const day of days) {
    writer.subheading(`Day ${day.dayNumber}: ${day.location}${day.date ? ` (${formatDay(day.date)})` : ''}`)
    if (day.notes) writer.text(day.notes, { size: 9.5, color: GREY })
    for (const activity of day.activities) {
      writer.keepTogether(9)
      const cost = activity.estimatedCostThb ? ` (about THB ${activity.estimatedCostThb.toLocaleString('en-US')})` : ''
      writer.text(`${activity.timeSlot ? `${activity.timeSlot}  ` : ''}${activity.title}${cost}`, { gapAfter: 0.3 })
      writer.text(activity.description ?? '', { size: 9, color: GREY, indent: 4 })
    }
  }
}

function writePacking(writer: PackWriter, pack: OfflinePack): void {
  if (pack.packing.length === 0) return
  writer.newPage()
  writer.heading('Packing list')
  for (const group of pack.packing) {
    writer.subheading(group.name)
    group.items.forEach(({ item }) => writer.checkbox(item))
  }
}

function writePhrases(writer: PackWriter, pack: OfflinePack): void {
  writer.newPage()
  writer.heading('Thai phrases')
  writer.text('Show the Thai text, or read the line under it out loud.', { size: 9.5, color: GREY })
  for (const group of pack.phraseGroups) {
    writer.subheading(group.title)
    for (const phrase of group.phrases) {
      writer.keepTogether(15)
      writer.text(phrase.english, { size: 9.5, color: GREY, gapAfter: 0 })
      writer.text(phrase.thai, { size: 14, gapAfter: 0 })
      writer.text(phrase.phonetic, { size: 9.5, gapAfter: 1.8 })
    }
  }
}

export function createOfflinePackPdf(pack: OfflinePack, renderImages: TextImageRenderer = renderTextImages): jsPDF {
  const writer = new PackWriter(renderImages)
  const { trip } = pack

  writer.text('Offline Trip Pack', { size: 10, bold: true, color: ACCENT })
  writer.text(trip.name, { size: 20, bold: true })
  if (trip.startDate) {
    writer.text(`${formatDay(trip.startDate)}${trip.endDate ? ` to ${formatDay(trip.endDate)}` : ''}`, { color: GREY })
  }
  writer.space(3)
  // Most urgent first: the emergency card is on page 1
  writeEmergencyCard(writer, pack)
  writer.newPage()
  writeEntryChecklist(writer, pack)
  writer.newPage()
  writeItinerary(writer, pack)
  writePacking(writer, pack)
  writePhrases(writer, pack)
  writer.footers('HappyRoam - happyroam.dizid.com')
  return writer.doc
}

export async function downloadOfflinePack(pack: OfflinePack): Promise<void> {
  // The Thai web font only loads once Thai text is on a page: ask for it, or the first
  // download falls back to whatever Thai font the phone has (also fine when offline)
  const thaiText = pack.phraseGroups.flatMap(group => group.phrases.map(phrase => phrase.thai)).join('')
  await document.fonts?.load('16px Sarabun', thaiText).catch(() => [])
  const fileName = pack.trip.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'thailand'
  createOfflinePackPdf(pack).save(`${fileName}-offline-trip-pack.pdf`)
}
