import type { Instrumentation } from 'next'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production' || process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return
  const { startOrExit } = await import('./lib/start')
  startOrExit()
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { errorText, log } = await import('./lib/log')
  log('error', 'http.error', { error: errorText(error), method: request.method, path: request.path.split('?')[0] ?? '', route: context.routePath })
}
