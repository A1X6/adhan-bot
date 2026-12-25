import assert from 'node:assert/strict';
import { createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { createAudioResource, StreamType } from '@discordjs/voice';
import { ADHAN_OPTIONS } from '@adhan/shared';

const folder = join(import.meta.dirname, '..', '..', 'audio');

// The recordings are made by scripts/prepare-audio.mjs and are not in the repo.
describe('the recordings', { skip: !existsSync(folder) }, () => {
  for (const { label, value } of ADHAN_OPTIONS) {
    it(`${label} is ready to play, with nothing to convert`, async () => {
      const path = join(folder, `${value.split('/').pop()?.replace('.mp3', '.ogg')}`);
      assert.ok(existsSync(path));
      const file = createReadStream(path);
      const resource = createAudioResource(file, { inputType: StreamType.OggOpus });
      assert.equal(resource.encoder, undefined);
      assert.equal(resource.edges.some((edge) => edge.type.includes('ffmpeg')), false);
      const packet = await new Promise<unknown>((resolve) => resource.playStream.once('readable', () => resolve(resource.playStream.read())));
      assert.ok(Buffer.isBuffer(packet) && packet.length > 0);
      file.destroy();
    });
  }
});
