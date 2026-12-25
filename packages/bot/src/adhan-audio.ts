import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  joinVoiceChannel,
  StreamType,
  VoiceConnectionStatus,
} from '@discordjs/voice';
import type { VoiceConnection } from '@discordjs/voice';
import { ChannelType } from 'discord.js';
import type { Client, Guild, VoiceBasedChannel } from 'discord.js';
import type { Log } from '@adhan/shared/log';
import { inBatches } from './batches';

const JOIN_TIMEOUT_MS = 20_000;
const LONGEST_ADHAN_MS = 10 * 60_000;
const JOINS_AT_ONCE = 25;

export interface AdhanJob {
  serverId: string;
  recording: string;
}

/** a1.mp3 at the source is a1.ogg here: already in Discord's own format and at the right volume. */
function fileOf(folder: string, recording: string): string {
  return join(folder, `${recording.split('/').pop()?.replace(/\.mp3$/, '')}.ogg`);
}

/** The voice channels with a person in them, without the server's channel for people who are away. */
export function occupiedChannels(guild: Guild): VoiceBasedChannel[] {
  return [...guild.channels.cache.values()].flatMap((channel) => {
    if (channel.type !== ChannelType.GuildVoice && channel.type !== ChannelType.GuildStageVoice) return [];
    const isOccupied = channel.id !== guild.afkChannelId && channel.members.some((member) => !member.user.bot);
    return isOccupied ? [channel] : [];
  });
}

export class AdhanAudio {
  #busy = new Set<string>();

  constructor(
    private readonly client: Client,
    private readonly folder: string,
    private readonly log: Log,
  ) {}

  /** Plays in every occupied channel. A bot can be in one channel per server, so a server's channels take turns. */
  async playInServers(jobs: AdhanJob[]): Promise<void> {
    const servers = jobs.flatMap(({ serverId, recording }) => {
      const guild = this.client.guilds.cache.get(serverId);
      const channels = guild ? occupiedChannels(guild) : [];
      return channels.length > 0 ? [{ recording, channels }] : [];
    });
    const turns = Math.max(0, ...servers.map(({ channels }) => channels.length));
    for (let turn = 0; turn < turns; turn++) {
      const byRecording = Map.groupBy(servers, ({ recording }) => recording);
      await Promise.all(
        [...byRecording].map(([recording, group]) =>
          this.playTogether(
            recording,
            group.flatMap(({ channels }) => channels[turn] ?? []),
          ),
        ),
      );
    }
  }

  /** One player feeds all the channels, so a hundred servers in one city cost about as much as one. */
  async playTogether(recording: string, channels: VoiceBasedChannel[]): Promise<number> {
    const connections: VoiceConnection[] = [];
    const free = channels.filter((channel) => !this.#busy.has(channel.guild.id));
    for (const channel of free) this.#busy.add(channel.guild.id);
    try {
      await inBatches(free, JOINS_AT_ONCE, async (channel) => {
        const connection = await this.#join(channel);
        if (connection) connections.push(connection);
      });
      if (connections.length > 0) await this.#play(recording, connections);
      return connections.length;
    } finally {
      for (const connection of connections) if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
      for (const channel of free) this.#busy.delete(channel.guild.id);
    }
  }

  async #join(channel: VoiceBasedChannel): Promise<VoiceConnection | null> {
    const connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: channel.guild.id,
      adapterCreator: channel.guild.voiceAdapterCreator,
    });
    connection.on('error', (error) => this.log('warn', 'voice.connection_error', { server: channel.guild.id, error: error.message }));
    try {
      return await entersState(connection, VoiceConnectionStatus.Ready, JOIN_TIMEOUT_MS);
    } catch (error) {
      this.log('warn', 'voice.not_joined', { server: channel.guild.id, error: String(error) });
      connection.destroy();
      return null;
    }
  }

  async #play(recording: string, connections: VoiceConnection[]): Promise<void> {
    const player = createAudioPlayer();
    const file = createReadStream(fileOf(this.folder, recording));
    for (const connection of connections) connection.subscribe(player);
    try {
      player.play(createAudioResource(file, { inputType: StreamType.OggOpus }));
      await entersState(player, AudioPlayerStatus.Playing, JOIN_TIMEOUT_MS);
      await entersState(player, AudioPlayerStatus.Idle, LONGEST_ADHAN_MS);
      this.log('info', 'voice.played', { channels: connections.length });
    } catch (error) {
      this.log('error', 'voice.not_played', { channels: connections.length, error: String(error) });
    } finally {
      player.stop(true);
      file.destroy();
    }
  }
}
