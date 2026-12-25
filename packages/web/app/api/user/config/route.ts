import { userConfigs } from '@adhan/db/schema'
import { personSettingsSchema } from '@adhan/shared/settings'
import { database } from '@/lib/database'
import { saveSettings } from '@/lib/save'

/** Saves the private message settings of the person who is signed in. */
export async function PUT(request: Request) {
  return saveSettings(request, personSettingsSchema, async (personId, settings) => {
    const values = { ...settings, updatedAt: new Date() }
    await database()
      .insert(userConfigs)
      .values({ discordId: personId, ...values })
      .onConflictDoUpdate({ target: userConfigs.discordId, set: values })
    return null
  })
}
