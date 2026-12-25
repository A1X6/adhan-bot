import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DiscordAPIError, EmbedBuilder } from 'discord.js';
import type { Client } from 'discord.js';
import { DEFAULT_ADHAN_URLS } from '@adhan/shared';
import { createDelivery } from '../delivery';

const server = { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', method: 5, serverId: 'mine', alertChannelId: 'c', recordings: { ...DEFAULT_ADHAN_URLS } };
const message = [new EmbedBuilder().setTitle('call'), new EmbedBuilder().setTitle('explanation')];

function discord({ mayCall = true, ...channel }: { guildId: string; mayCall?: boolean; send?: (content: unknown) => Promise<unknown> }) {
  const lines: string[] = [];
  const sent: unknown[] = [];
  const found = { isDMBased: () => false, isSendable: () => true, permissionsFor: () => ({ has: () => mayCall }), send: async (content: unknown) => void sent.push(content), ...channel };
  const client = { user: { id: 'bot' }, channels: { fetch: async () => found } } as unknown as Client;
  return { delivery: createDelivery(client, (level, event) => void lines.push(`${level} ${event}`)), sent, lines };
}

describe('the messages to a server', () => {
  it('call people once, in the first message only', async () => {
    const { delivery, sent } = discord({ guildId: 'mine' });
    await delivery.toServer(server, message);
    assert.equal(sent.length, 2);
    assert.deepEqual(sent.map((content) => JSON.stringify(content).includes('@here')), [true, false]);
  });

  it('go out without @here where the server does not allow it', async () => {
    const { delivery, sent } = discord({ guildId: 'mine', mayCall: false });
    await delivery.toServer(server, message);
    assert.equal(sent.length, 2);
    assert.equal(JSON.stringify(sent).includes('@here'), false);
  });

  it('never go to a channel of another server', async () => {
    const { delivery, sent, lines } = discord({ guildId: 'someone else' });
    await delivery.toServer(server, message);
    assert.deepEqual(sent, []);
    assert.deepEqual(lines, ['info message.refused']);
  });

  it('are not sent without an alert channel', async () => {
    const { delivery, sent } = discord({ guildId: 'mine' });
    await delivery.toServer({ ...server, alertChannelId: null }, message);
    assert.deepEqual(sent, []);
  });

  it('tell a closed channel from a real problem', async () => {
    const refused = new DiscordAPIError({ code: 50013, message: 'Missing Permissions' }, 50013, 403, 'POST', '', { body: undefined, files: undefined });
    const closed = discord({ guildId: 'mine', send: () => Promise.reject(refused) });
    await closed.delivery.toServer(server, message);
    assert.deepEqual(closed.lines, ['info message.refused']);
    const broken = discord({ guildId: 'mine', send: () => Promise.reject(new Error('network')) });
    await broken.delivery.toServer(server, message);
    assert.deepEqual(broken.lines, ['error message.not_sent']);
  });
});
