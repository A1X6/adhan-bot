import { environment } from './environment'
import { errorText, log } from './log'

/** A wrong setting ends the program at once, so the version that works stays. */
export function startOrExit(): void {
  try {
    environment()
    log('info', 'web.started')
  } catch (error) {
    log('error', 'web.start_failed', { error: errorText(error) })
    setTimeout(() => process.exit(1), 1_000) // time to send the log line
  }
}
