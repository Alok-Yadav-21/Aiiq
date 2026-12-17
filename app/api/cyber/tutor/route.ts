import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getSessionFromRequest } from '@/lib/auth'
import { checkRateLimit } from '@/lib/ai'
import { apiResponse, apiError } from '@/lib/utils'
import { askTutor, tutorProviders } from '@/lib/cyber/tutor'

/** Whether the tutor is switched on (an AI key is set). */
export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return apiError('Unauthorized', 401)
  const providers = tutorProviders()
  return apiResponse({ available: providers.length > 0, providers })
}

const bodySchema = z.object({
  slug: z.string().max(80).optional(),
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(16),
})

/** Ask the cyber tutor a question. Body: { slug?, messages: [{ role, content }] } */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return apiError('Unauthorized', 401)

  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return apiError('Invalid request', 400)
  if (parsed.data.messages[parsed.data.messages.length - 1].role !== 'user') return apiError('Last message must be from the learner', 400)

  if (tutorProviders().length === 0) {
    return apiError('The AI tutor is not switched on yet. The site owner needs to add a Gemini or OpenAI API key.', 503)
  }
  if (!checkRateLimit(`cyber-tutor:${session.sub}`, 12)) {
    return apiError('You are asking very fast. Please wait a minute and try again.', 429)
  }

  try {
    const { reply, provider } = await askTutor(parsed.data.messages.slice(-12), parsed.data.slug)
    return apiResponse({ reply, provider })
  } catch {
    return apiError('The AI tutor could not answer right now. Please try again in a moment.', 502)
  }
}
