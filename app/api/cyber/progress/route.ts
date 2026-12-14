import { NextRequest } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { getCourseProgress } from '@/lib/cyber/progress'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return apiError('Unauthorized', 401)
  try {
    return apiResponse(await getCourseProgress(session.sub))
  } catch (error) {
    console.error('[cyber/progress]', error)
    return apiError('Could not load progress', 500)
  }
}
