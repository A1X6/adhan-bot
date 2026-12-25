import Discord from 'next-auth/providers/discord'

/**
 * Discord names itself in every answer to a sign-in, and the library refuses a name it does not expect.
 * The name is the "issuer" on https://discord.com/.well-known/openid-configuration.
 */
const DISCORD_ISSUER = 'https://discord.com'

/** "guilds" lists the person's servers. The email address is never asked for. */
export const discordSignIn = (keys?: { clientId: string; clientSecret: string }) =>
  Discord({ ...keys, issuer: DISCORD_ISSUER, authorization: { params: { scope: 'identify guilds' } } })
