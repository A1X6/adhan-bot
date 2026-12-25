import { DiscordAPIError, PermissionFlagsBits, RESTJSONErrorCodes } from 'discord.js';
import type { Client, EmbedBuilder } from 'discord.js';
import type { Log } from '@adhan/shared/log';
import type { PersonSettings, ServerSettings } from './settings-store';

/** The person closed their private messages, or the channel is gone or closed to the bot. Nobody has to act. */
const EXPECTED = new Set<number | string>([
  RESTJSONErrorCodes.CannotSendMessagesToThisUser,
  RESTJSONErrorCodes.UnknownChannel,
  RESTJSONErrorCodes.MissingAccess,
  RESTJSONErrorCodes.MissingPermissions,
]);

function describe(error: unknown): { expected: boolean; error: string } {
  if (error instanceof DiscordAPIError) return { expected: EXPECTED.has(error.code), error: `${error.code} ${error.message}` };
  return { expected: false, error: String(error) };
}

export interface Delivery {
  toServer(server: ServerSettings, message: EmbedBuilder[]): Promise<void>;
  toPerson(person: PersonSettings, message: EmbedBuilder[]): Promise<void>;
}

export function createDelivery(client: Client, log: Log): Delivery {
  const report = (kind: string, id: string, problem: unknown) => {
    const { expected, error } = describe(problem);
    log(expected ? 'info' : 'error', expected ? 'message.refused' : 'message.not_sent', { kind, id, error });
  };

  return {
    async toServer({ serverId, alertChannelId }, message) {
      if (alertChannelId === null) return;
      try {
        const channel = await client.channels.fetch(alertChannelId);
        // Settings also come from the dashboard, so the bot itself checks that the channel is this server's own.
        if (!channel || channel.isDMBased() || channel.guildId !== serverId || !channel.isSendable()) {
          log('info', 'message.refused', { kind: 'server', id: serverId, error: 'not a channel of this server' });
          return;
        }
        // Without this right Discord shows @here as plain text that reaches nobody.
        const mayCall = client.user !== null && channel.permissionsFor(client.user)?.has(PermissionFlagsBits.MentionEveryone) === true;
        for (const [index, embed] of message.entries()) {
          await channel.send(index === 0 && mayCall ? { content: '@here', embeds: [embed], allowedMentions: { parse: ['everyone'] } } : { embeds: [embed] });
        }
      } catch (error) {
        report('server', serverId, error);
      }
    },

    async toPerson({ personId }, message) {
      try {
        const user = await client.users.fetch(personId);
        for (const embed of message) await user.send({ embeds: [embed] });
      } catch (error) {
        report('person', personId, error);
      }
    },
  };
}
