import type { Context, Config } from '@netlify/functions'
import Anthropic from '@anthropic-ai/sdk'
import { getDb } from './lib/db.mts'
import { requireAuth } from './lib/auth.mts'
import { shortText, cleanList } from './lib/ai-input.mts'
import { checkRateLimit } from './lib/rate-limit.mts'

// The page reads camelCase (src/composables/useItinerary.ts: dayNumber, timeSlot, startDate...)
// but neon() rows are snake_case. Without this the Trip Planner showed 'Day ' with no number,
// no times/costs/dates, and editing an activity overwrote its time, type and duration with the
// form defaults. Every response goes through json(), so the mapping lives here.
const toCamelKey = (key: string) => key.replace(/_([a-z0-9])/g, (_match, char: string) => char.toUpperCase())

function camelize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(camelize)
  if (value instanceof Date) return value
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, inner]) => [toCamelKey(key), camelize(inner)])
    )
  }
  return value
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(camelize(data)), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

function getAnthropic() {
  const apiKey = Netlify.env.get('ANTHROPIC_API_KEY')
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured')
  return new Anthropic({ apiKey })
}

// Custom error for Pro requirement
class ProRequiredError extends Error {
  constructor() {
    super('Pro subscription required')
    this.name = 'ProRequiredError'
  }
}

// The AI answer could not be used; this text is safe to show
class GenerationError extends Error {
  constructor() {
    super('Failed to generate itinerary')
    this.name = 'GenerationError'
  }
}

// Bounds on an AI trip request (T-1199); the form offers up to 14 days and 12 places plus one
const MAX_TRIP_DAYS = 30
const MAX_TRIP_DESTINATIONS = 15
const MAX_TRIP_CHOICES = 10
const GENERATIONS_PER_MINUTE = 5

// Custom error for not found resources
class NotFoundError extends Error {
  constructor(resource: string) {
    super(`${resource} not found`)
    this.name = 'NotFoundError'
  }
}

async function requirePro(db: ReturnType<typeof getDb>, userId: string) {
  const result = await db`SELECT is_pro FROM user_profiles WHERE user_id = ${userId}`
  if (result.length === 0 || !result[0].is_pro) {
    throw new ProRequiredError()
  }
}

// Ownership verification helpers
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function verifyItineraryOwnership(
  db: ReturnType<typeof getDb>,
  userId: string,
  itineraryId: string
): Promise<void> {
  const result = await db`
    SELECT id FROM itineraries WHERE id = ${itineraryId} AND user_id = ${userId}
  `
  if (result.length === 0) {
    throw new NotFoundError('Itinerary')
  }
}

async function verifyDayOwnership(
  db: ReturnType<typeof getDb>,
  userId: string,
  dayId: string
): Promise<{ itineraryId: string }> {
  const result = await db`
    SELECT d.id, d.itinerary_id
    FROM itinerary_days d
    JOIN itineraries i ON d.itinerary_id = i.id
    WHERE d.id = ${dayId} AND i.user_id = ${userId}
  `
  if (result.length === 0) {
    throw new NotFoundError('Day')
  }
  return { itineraryId: result[0].itinerary_id }
}

async function verifyActivityOwnership(
  db: ReturnType<typeof getDb>,
  userId: string,
  activityId: string
): Promise<{ dayId: string; itineraryId: string }> {
  const result = await db`
    SELECT a.id, a.day_id, d.itinerary_id
    FROM itinerary_activities a
    JOIN itinerary_days d ON a.day_id = d.id
    JOIN itineraries i ON d.itinerary_id = i.id
    WHERE a.id = ${activityId} AND i.user_id = ${userId}
  `
  if (result.length === 0) {
    throw new NotFoundError('Activity')
  }
  return { dayId: result[0].day_id, itineraryId: result[0].itinerary_id }
}

// Batch insert helper for days and activities
async function insertDaysWithActivities(
  db: ReturnType<typeof getDb>,
  itineraryId: string,
  days: ItineraryDay[],
  startDate?: Date
): Promise<void> {
  if (!days || days.length === 0) return

  for (const day of days) {
    // Calculate date if startDate provided
    let dayDate: string | null = day.date || null
    if (startDate && !dayDate) {
      const date = new Date(startDate)
      date.setDate(date.getDate() + day.dayNumber - 1)
      dayDate = date.toISOString().split('T')[0]
    }

    const [insertedDay] = await db`
      INSERT INTO itinerary_days (itinerary_id, day_number, date, location)
      VALUES (${itineraryId}, ${day.dayNumber}, ${dayDate}, ${day.location})
      RETURNING id
    `

    // Insert activities if present
    if (day.activities && day.activities.length > 0) {
      for (let i = 0; i < day.activities.length; i++) {
        const activity = day.activities[i]
        await db`
          INSERT INTO itinerary_activities (
            day_id, time_slot, title, description, activity_type,
            attraction_slug, duration_minutes, estimated_cost_thb, sort_order
          )
          VALUES (
            ${insertedDay.id},
            ${activity.timeSlot || null},
            ${activity.title},
            ${activity.description || null},
            ${activity.activityType || null},
            ${activity.attractionSlug || null},
            ${activity.durationMinutes || null},
            ${activity.estimatedCostThb || null},
            ${i}
          )
        `
      }
    }
  }
}

// Load full itinerary with days and activities
async function loadItineraryWithDetails(
  db: ReturnType<typeof getDb>,
  itineraryId: string
): Promise<{
  days: Array<{
    id: string
    day_number: number
    date: string | null
    location: string
    activities: Array<Record<string, unknown>>
  }>
}> {
  const days = await db`
    SELECT * FROM itinerary_days
    WHERE itinerary_id = ${itineraryId}
    ORDER BY day_number
  `

  const dayIds = days.map((d) => d.id)
  let activities: Record<string, unknown>[] = []
  if (dayIds.length > 0) {
    activities = await db`
      SELECT * FROM itinerary_activities
      WHERE day_id = ANY(${dayIds})
      ORDER BY sort_order, time_slot
    `
  }

  return {
    days: days.map((day) => ({
      ...day,
      activities: activities.filter((a) => a.day_id === day.id),
    })),
  }
}

interface ItineraryDay {
  dayNumber: number
  date?: string
  location: string
  activities: {
    timeSlot?: string
    title: string
    description?: string
    activityType?: string
    attractionSlug?: string
    durationMinutes?: number
    estimatedCostThb?: number
  }[]
}

interface CreateItineraryRequest {
  name: string
  startDate?: string
  endDate?: string
  days?: ItineraryDay[]
}

interface GenerateItineraryRequest {
  duration: number // days
  destinations?: string[]
  interests?: string[]
  travelStyle?: string[]
  budget?: string
  groupType?: string
  // Enhanced generation options
  budgetMode?: 'budget' | 'comfort' | 'luxury'
  travelPace?: 'relaxed' | 'moderate' | 'packed'
  tripFocus?: string[]
}

export default async (req: Request, context: Context) => {
  const db = await getDb()
  let userId: string
  try {
    userId = await requireAuth(req)
  } catch (response) {
    return response as Response
  }

  try {
    // Verify Pro subscription for all itinerary operations
    await requirePro(db, userId)

    const url = new URL(req.url)
    const itineraryId = url.searchParams.get('id')
    const dayId = url.searchParams.get('dayId')
    const activityId = url.searchParams.get('activityId')
    const resource = url.searchParams.get('resource') // 'day' or 'activity'

    // Handle nested resource operations (days/activities)
    if (resource === 'day') {
      return await handleDayOperations(db, userId, req.method, dayId, itineraryId, req)
    }
    if (resource === 'activity') {
      return await handleActivityOperations(db, userId, req.method, activityId, dayId, req)
    }

    switch (req.method) {
      case 'GET': {
        if (itineraryId) {
          // Get single itinerary with all days and activities
          const itinerary = await db`
            SELECT * FROM itineraries WHERE id = ${itineraryId} AND user_id = ${userId}
          `
          if (itinerary.length === 0) {
            return json({ error: 'Itinerary not found' }, 404)
          }

          const days = await db`
            SELECT * FROM itinerary_days
            WHERE itinerary_id = ${itineraryId}
            ORDER BY day_number
          `

          const dayIds = days.map((d) => d.id)
          let activities: Record<string, unknown>[] = []
          if (dayIds.length > 0) {
            activities = await db`
              SELECT * FROM itinerary_activities
              WHERE day_id = ANY(${dayIds})
              ORDER BY sort_order, time_slot
            `
          }

          // Group activities by day
          const daysWithActivities = days.map((day) => ({
            ...day,
            activities: activities.filter((a) => a.day_id === day.id),
          }))

          return json({
            ...itinerary[0],
            days: daysWithActivities,
          })
        }

        // List all itineraries for user
        const itineraries = await db`
          SELECT id, name, start_date, end_date, status, ai_generated, created_at, updated_at,
            (SELECT COUNT(*)::int FROM itinerary_days WHERE itinerary_id = itineraries.id) as day_count
          FROM itineraries
          WHERE user_id = ${userId}
          ORDER BY updated_at DESC
        `
        return json({ itineraries })
      }

      case 'POST': {
        const body = await req.json()

        // Handle AI generation
        if (body.action === 'generate') {
          const genReq = body as GenerateItineraryRequest & { action: string }
          return await generateItinerary(db, userId, genReq)
        }

        // Create new itinerary
        const createReq = body as CreateItineraryRequest
        const [itinerary] = await db`
          INSERT INTO itineraries (user_id, name, start_date, end_date)
          VALUES (
            ${userId},
            ${createReq.name || 'My Thailand Trip'},
            ${createReq.startDate || null},
            ${createReq.endDate || null}
          )
          RETURNING *
        `

        // Insert days and activities using helper
        if (createReq.days && createReq.days.length > 0) {
          await insertDaysWithActivities(db, itinerary.id, createReq.days)
        }

        return json({ itinerary }, 201)
      }

      case 'PUT': {
        if (!itineraryId) {
          return json({ error: 'Itinerary ID required' }, 400)
        }

        const body = await req.json()

        // Verify ownership using helper
        await verifyItineraryOwnership(db, userId, itineraryId)

        // Update itinerary
        const [updated] = await db`
          UPDATE itineraries SET
            name = COALESCE(${body.name ?? null}, name),
            start_date = COALESCE(${body.startDate ?? null}, start_date),
            end_date = COALESCE(${body.endDate ?? null}, end_date),
            status = COALESCE(${body.status ?? null}, status),
            notes = COALESCE(${body.notes ?? null}, notes),
            updated_at = NOW()
          WHERE id = ${itineraryId}
          RETURNING *
        `

        return json({ itinerary: updated })
      }

      case 'DELETE': {
        if (!itineraryId) {
          return json({ error: 'Itinerary ID required' }, 400)
        }

        // Verify ownership and delete (cascades to days and activities)
        const deleted = await db`
          DELETE FROM itineraries
          WHERE id = ${itineraryId} AND user_id = ${userId}
          RETURNING id
        `

        if (deleted.length === 0) {
          return json({ error: 'Itinerary not found' }, 404)
        }

        return json({ success: true })
      }

      default:
        return json({ error: 'Method not allowed' }, 405)
    }
  } catch (error) {
    console.error('Itinerary error:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    })

    // Handle custom errors with appropriate status codes
    if (error instanceof ProRequiredError) {
      return json({ error: error.message }, 403)
    }
    if (error instanceof NotFoundError) {
      return json({ error: error.message }, 404)
    }

    if (error instanceof GenerationError) {
      return json({ error: error.message }, 500)
    }

    // Never the raw error: a database message names tables and columns (T-1199)
    return json({ error: 'Internal server error' }, 500)
  }
}

async function generateItinerary(
  db: ReturnType<typeof getDb>,
  userId: string,
  request: GenerateItineraryRequest
) {
  // Everything below reaches a paid prompt, so its size must not depend on the caller (T-1199)
  const duration = Number(request.duration)
  if (!Number.isInteger(duration) || duration < 1 || duration > MAX_TRIP_DAYS) {
    return json({ error: `Trip length must be 1 to ${MAX_TRIP_DAYS} days` }, 400)
  }
  // Per function instance only (see lib/rate-limit.mts): stops a loop, not a daily limit
  if (!checkRateLimit(`${userId}:itinerary-generate`, GENERATIONS_PER_MINUTE, 60_000).allowed) {
    return json({ error: 'Too many requests, please wait a minute' }, 429)
  }

  const anthropic = getAnthropic()

  // Get user preferences
  const userResult = await db`SELECT prefs FROM user_profiles WHERE user_id = ${userId}`
  const userPrefs = (userResult.length > 0 && userResult[0].prefs) || {}

  // Merge request with user preferences
  const interests = cleanList(request.interests ?? userPrefs.interests, MAX_TRIP_CHOICES, ['culture', 'food'])
  const travelStyle = cleanList(request.travelStyle ?? userPrefs.travelStyle, MAX_TRIP_CHOICES, ['relaxation'])
  const budget = shortText(request.budget || userPrefs.budget) || 'mid'
  const groupType = shortText(request.groupType || userPrefs.groupType) || 'solo'
  const destinations = cleanList(request.destinations, MAX_TRIP_DESTINATIONS, ['Bangkok', 'Chiang Mai'])

  // Enhanced generation options with defaults
  const budgetMode = (['budget', 'comfort', 'luxury'] as const).find(mode => mode === request.budgetMode) ?? 'comfort'
  const travelPace = (['relaxed', 'moderate', 'packed'] as const).find(pace => pace === request.travelPace) ?? 'moderate'
  const tripFocus = cleanList(request.tripFocus, MAX_TRIP_CHOICES)

  // Budget guidance based on mode
  const budgetGuide = {
    budget: { daily: '500-1,000 THB', description: 'hostels, street food, public transport, free attractions' },
    comfort: { daily: '1,500-3,000 THB', description: 'mid-range hotels, mix of street food and restaurants, occasional taxis, paid attractions' },
    luxury: { daily: '5,000+ THB', description: 'luxury hotels, fine dining, private transport, VIP experiences' },
  }[budgetMode]

  // Pace guidance
  const paceGuide = {
    relaxed: { activitiesPerDay: '2-3', description: 'plenty of downtime, leisurely meals, optional afternoon naps or pool time' },
    moderate: { activitiesPerDay: '4-5', description: 'balanced schedule with activities and rest, time for spontaneous exploration' },
    packed: { activitiesPerDay: '6+', description: 'maximize experiences, early starts, efficient transitions between activities' },
  }[travelPace]

  // Build focus section if specified
  const focusSection = tripFocus.length > 0
    ? `\nTRIP FOCUS PRIORITIES (emphasize these in the itinerary):
${tripFocus.map((f, i) => `${i + 1}. ${f}`).join('\n')}`
    : ''

  const prompt = `Create a detailed ${duration}-day Thailand itinerary.

TRAVELER PROFILE:
- Travel style: ${travelStyle.join(', ')}
- Interests: ${interests.join(', ')}
- Budget level: ${budget}
- Group type: ${groupType}
- Destinations: ${destinations.join(', ')}

BUDGET MODE: ${budgetMode.toUpperCase()}
- Target daily spend: ${budgetGuide.daily}
- Accommodation & dining style: ${budgetGuide.description}
- Keep estimated costs realistic for this budget tier

TRAVEL PACE: ${travelPace.toUpperCase()}
- Activities per day: ${paceGuide.activitiesPerDay}
- Style: ${paceGuide.description}${focusSection}

IMPORTANT INSTRUCTIONS:
1. Distribute destinations logically across days (don't rush between cities)
2. Include transport activities when changing cities (bus, flight, train with realistic costs)
3. Balance activity types based on pace and interests
4. Include meal recommendations appropriate for the budget
5. Add time slots that make sense (don't schedule temples at night, beaches midday, etc.)
6. For ${travelPace} pace, ${travelPace === 'relaxed' ? 'leave gaps for rest and spontaneity' : travelPace === 'packed' ? 'maximize sightseeing with efficient routing' : 'balance activities with downtime'}

Generate a day-by-day itinerary with specific times, activities, and practical details.

Respond ONLY with valid JSON in this exact format:
{
  "name": "Descriptive trip name reflecting the style (e.g., 'Budget Beach Hopper' or 'Luxury Cultural Journey')",
  "days": [
    {
      "dayNumber": 1,
      "location": "City name",
      "activities": [
        {
          "timeSlot": "09:00",
          "title": "Activity name",
          "description": "Brief description with practical tips",
          "activityType": "attraction|food|transport|accommodation|shopping|nightlife|beach|nature|wellness",
          "durationMinutes": 120,
          "estimatedCostThb": 500
        }
      ]
    }
  ],
  "tips": ["Budget-specific tip 1", "Pace-specific tip 2", "Destination tip 3"]
}`

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4000,
    messages: [{ role: 'user', content: prompt }],
  })

  const content = response.content[0]
  if (content.type !== 'text') {
    throw new Error('Unexpected response type')
  }

  // Parse AI response
  let itineraryData
  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = content.text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content.text]
    itineraryData = JSON.parse(jsonMatch[1] || content.text)
  } catch {
    console.error('Failed to parse AI response:', content.text)
    throw new GenerationError()
  }

  // Calculate dates
  const startDate = new Date()
  startDate.setDate(startDate.getDate() + 7) // Start a week from now

  // Save to database
  const [itinerary] = await db`
    INSERT INTO itineraries (user_id, name, start_date, end_date, ai_generated, notes)
    VALUES (
      ${userId},
      ${itineraryData.name || 'AI Generated Trip'},
      ${startDate.toISOString().split('T')[0]},
      ${new Date(startDate.getTime() + (duration - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]},
      true,
      ${itineraryData.tips ? itineraryData.tips.join('\n• ') : null}
    )
    RETURNING *
  `

  // Insert days and activities using helper
  await insertDaysWithActivities(db, itinerary.id, itineraryData.days, startDate)

  // Load the full itinerary with details
  const { days: daysWithActivities } = await loadItineraryWithDetails(db, itinerary.id)

  return json({
    itinerary: {
      ...itinerary,
      days: daysWithActivities,
    },
    tips: itineraryData.tips || [],
  }, 201)
}

// Handle day CRUD operations
async function handleDayOperations(
  db: ReturnType<typeof getDb>,
  userId: string,
  method: string,
  dayId: string | null,
  itineraryId: string | null,
  req: Request
) {
  switch (method) {
    case 'POST': {
      if (!itineraryId) {
        return json({ error: 'Itinerary ID required' }, 400)
      }

      // Verify ownership using helper
      await verifyItineraryOwnership(db, userId, itineraryId)

      const body = await req.json()

      // Get the next day number
      const maxDay = await db`
        SELECT COALESCE(MAX(day_number), 0) as max_day
        FROM itinerary_days WHERE itinerary_id = ${itineraryId}
      `
      const nextDayNumber = (maxDay[0]?.max_day || 0) + 1

      const [day] = await db`
        INSERT INTO itinerary_days (itinerary_id, day_number, date, location, notes)
        VALUES (
          ${itineraryId},
          ${body.dayNumber || nextDayNumber},
          ${body.date || null},
          ${body.location || 'Bangkok'},
          ${body.notes || null}
        )
        RETURNING *
      `

      // Update itinerary updated_at
      await db`UPDATE itineraries SET updated_at = NOW() WHERE id = ${itineraryId}`

      return json({ day: { ...day, activities: [] } }, 201)
    }

    case 'PUT': {
      if (!dayId) {
        return json({ error: 'Day ID required' }, 400)
      }

      // Verify ownership using helper
      await verifyDayOwnership(db, userId, dayId)

      const body = await req.json()

      const [updated] = await db`
        UPDATE itinerary_days SET
          day_number = COALESCE(${body.dayNumber ?? null}, day_number),
          date = COALESCE(${body.date ?? null}, date),
          location = COALESCE(${body.location ?? null}, location),
          notes = COALESCE(${body.notes ?? null}, notes)
        WHERE id = ${dayId}
        RETURNING *
      `

      // Get activities for this day
      const activities = await db`
        SELECT * FROM itinerary_activities WHERE day_id = ${dayId} ORDER BY sort_order
      `

      return json({ day: { ...updated, activities } })
    }

    case 'DELETE': {
      if (!dayId) {
        return json({ error: 'Day ID required' }, 400)
      }

      // Verify ownership and get itinerary_id using helper
      const { itineraryId: parentItineraryId } = await verifyDayOwnership(db, userId, dayId)

      // Delete day (activities will cascade)
      await db`DELETE FROM itinerary_days WHERE id = ${dayId}`

      // Renumber remaining days
      await db`
        WITH numbered AS (
          SELECT id, ROW_NUMBER() OVER (ORDER BY day_number) as new_number
          FROM itinerary_days WHERE itinerary_id = ${parentItineraryId}
        )
        UPDATE itinerary_days d
        SET day_number = n.new_number
        FROM numbered n
        WHERE d.id = n.id
      `

      // Update itinerary updated_at
      await db`UPDATE itineraries SET updated_at = NOW() WHERE id = ${parentItineraryId}`

      return json({ success: true })
    }

    default:
      return json({ error: 'Method not allowed' }, 405)
  }
}

// Handle activity CRUD operations
async function handleActivityOperations(
  db: ReturnType<typeof getDb>,
  userId: string,
  method: string,
  activityId: string | null,
  dayId: string | null,
  req: Request
) {
  switch (method) {
    case 'POST': {
      if (!dayId) {
        return json({ error: 'Day ID required' }, 400)
      }

      // Verify ownership using helper
      const { itineraryId: parentItineraryId } = await verifyDayOwnership(db, userId, dayId)

      const body = await req.json()

      // Get next sort order
      const maxOrder = await db`
        SELECT COALESCE(MAX(sort_order), -1) as max_order
        FROM itinerary_activities WHERE day_id = ${dayId}
      `
      const nextOrder = (maxOrder[0]?.max_order ?? -1) + 1

      const [activity] = await db`
        INSERT INTO itinerary_activities (
          day_id, time_slot, title, description, activity_type,
          attraction_slug, duration_minutes, estimated_cost_thb,
          google_maps_url, booking_url, notes, sort_order
        )
        VALUES (
          ${dayId},
          ${body.timeSlot || null},
          ${body.title || 'New Activity'},
          ${body.description || null},
          ${body.activityType || 'attraction'},
          ${body.attractionSlug || null},
          ${body.durationMinutes || null},
          ${body.estimatedCostThb || null},
          ${body.googleMapsUrl || null},
          ${body.bookingUrl || null},
          ${body.notes || null},
          ${body.sortOrder ?? nextOrder}
        )
        RETURNING *
      `

      // Update itinerary updated_at
      await db`UPDATE itineraries SET updated_at = NOW() WHERE id = ${parentItineraryId}`

      return json({ activity }, 201)
    }

    case 'PUT': {
      if (!activityId) {
        return json({ error: 'Activity ID required' }, 400)
      }

      // Verify ownership using helper
      const { itineraryId: parentItineraryId } = await verifyActivityOwnership(db, userId, activityId)

      const body = await req.json()

      // Handle reordering if sort_order is provided
      if (body.sortOrder !== undefined && body.dayId) {
        // The target day must be a day of this same trip (T-0556): without this check an
        // activity could be moved into any day id, including a day of another user's trip.
        if (typeof body.dayId !== 'string' || !UUID_PATTERN.test(body.dayId)) {
          return json({ error: 'Invalid day' }, 400)
        }
        const { itineraryId: targetItineraryId } = await verifyDayOwnership(db, userId, body.dayId)
        if (targetItineraryId !== parentItineraryId) {
          return json({ error: 'An activity can only move to a day of its own trip' }, 400)
        }
        // Move activity to new day if day changed
        const [updated] = await db`
          UPDATE itinerary_activities SET
            day_id = ${body.dayId},
            sort_order = ${body.sortOrder}
          WHERE id = ${activityId}
          RETURNING *
        `
        return json({ activity: updated })
      }

      const [updated] = await db`
        UPDATE itinerary_activities SET
          time_slot = COALESCE(${body.timeSlot ?? null}, time_slot),
          title = COALESCE(${body.title ?? null}, title),
          description = COALESCE(${body.description ?? null}, description),
          activity_type = COALESCE(${body.activityType ?? null}, activity_type),
          attraction_slug = COALESCE(${body.attractionSlug ?? null}, attraction_slug),
          duration_minutes = COALESCE(${body.durationMinutes ?? null}, duration_minutes),
          estimated_cost_thb = COALESCE(${body.estimatedCostThb ?? null}, estimated_cost_thb),
          google_maps_url = COALESCE(${body.googleMapsUrl ?? null}, google_maps_url),
          booking_url = COALESCE(${body.bookingUrl ?? null}, booking_url),
          notes = COALESCE(${body.notes ?? null}, notes)
        WHERE id = ${activityId}
        RETURNING *
      `

      // Update itinerary updated_at
      await db`UPDATE itineraries SET updated_at = NOW() WHERE id = ${parentItineraryId}`

      return json({ activity: updated })
    }

    case 'DELETE': {
      if (!activityId) {
        return json({ error: 'Activity ID required' }, 400)
      }

      // Verify ownership using helper
      const { dayId: parentDayId, itineraryId: parentItineraryId } = await verifyActivityOwnership(db, userId, activityId)

      await db`DELETE FROM itinerary_activities WHERE id = ${activityId}`

      // Renumber remaining activities in the day
      await db`
        WITH numbered AS (
          SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order) - 1 as new_order
          FROM itinerary_activities WHERE day_id = ${parentDayId}
        )
        UPDATE itinerary_activities a
        SET sort_order = n.new_order
        FROM numbered n
        WHERE a.id = n.id
      `

      // Update itinerary updated_at
      await db`UPDATE itineraries SET updated_at = NOW() WHERE id = ${parentItineraryId}`

      return json({ success: true })
    }

    default:
      return json({ error: 'Method not allowed' }, 405)
  }
}

