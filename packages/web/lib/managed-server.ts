import { createServerAccess } from './discord'
import { environment } from './environment'

let access: ReturnType<typeof createServerAccess> | undefined

/** The server, when this person may change its settings right now. */
export const managedServer: ReturnType<typeof createServerAccess> = (serverId, personId) => {
  access ??= createServerAccess(environment().DISCORD_BOT_TOKEN)
  return access(serverId, personId)
}
