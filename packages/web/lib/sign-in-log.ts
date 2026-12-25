import { errorText } from '@adhan/shared/log'
import type { Log } from '@adhan/shared/log'

/** The library hides the real reason in `cause.err`. */
function realReason({ cause }: Error): string {
  return typeof cause === 'object' && cause !== null && 'err' in cause ? errorText(cause.err) : ''
}

/** Writes a failed sign-in to the same log as everything else, so an alert can see it. */
export function createSignInLogger(log: Log) {
  return {
    error(error: Error) {
      // Discord itself sent the person back without a sign-in, nearly always because they pressed Cancel.
      const isCancelled = 'type' in error && error.type === 'OAuthCallbackError'
      if (isCancelled) log('info', 'signin.cancelled')
      else log('error', 'signin.failed', { error: errorText(error), reason: realReason(error) })
    },
  }
}
