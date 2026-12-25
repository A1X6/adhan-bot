// Makes audio/a1.ogg to a9.ogg from the recordings at AlAdhan: Discord's own format, at a fifth of the volume. Needs
// ffmpeg. The Docker build runs it, so a prayer never depends on a download. The files are not part of this repo.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOURCE = 'https://cdn.aladhan.com/audio/adhans';
/** What each recording was on 25 December 2026. A changed file stops the build instead of reaching anyone's ears. */
const CHECKSUMS = [
  '68c460c82eb977d914738917069d714d3e94eecc648c38e038683b40c79e98ae',
  'b0cb4f5d0f1b1e7f0c44112b168ba7c8274ef6a127f2955d335a869f93540c05',
  '08d41c1844b56fb2f6b419fcff4b36e40e1f8c0c574ced368309bb46345a8c8a',
  'b816ca02d445647a6dd9d9b519e2255f4d6a3597958907f6a9cbab237dcd5b67',
  'f639e95ea7083b737815b5dff8ae7e86810e718d1ab241fb962f7ee876ba4279',
  'fe9c5b93a6f371c7d9316a34cd84d1caffbd0f666c5744e5d53ec1174ee0a63e',
  'c9ae6f1f750a5f6c7248e64ba9364ce327d3fe2671a4aec6043b1fc4c8f37db2',
  'a4dd52d112fb19ba411ec03012961006148e0984da1b615c3191e555282478c5',
  'f75249b8ebd4ec8c31cacbdf8ea9dc9dd3bbbf992cb9e10903e0c0a5fe486abf',
];
const folder = join(import.meta.dirname, '..', 'audio');
const temporary = mkdtempSync(join(tmpdir(), 'adhan-'));
mkdirSync(folder, { recursive: true });

for (const [index, checksum] of CHECKSUMS.entries()) {
  const number = index + 1;
  const answer = await fetch(`${SOURCE}/a${number}.mp3`, { signal: AbortSignal.timeout(60_000) });
  if (!answer.ok) throw new Error(`a${number}.mp3: ${answer.status}`);
  const original = join(temporary, `a${number}.mp3`);
  const recording = Buffer.from(await answer.arrayBuffer());
  if (createHash('sha256').update(recording).digest('hex') !== checksum) throw new Error(`a${number}.mp3 is not the recording it used to be`);
  writeFileSync(original, recording);
  const options = ['-filter:a', 'volume=0.2', '-map_metadata', '-1', '-vn', '-c:a', 'libopus', '-b:a', '64k', '-ar', '48000', '-ac', '2', '-frame_duration', '20'];
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', original, ...options, join(folder, `a${number}.ogg`)]);
  console.log(`a${number}.ogg`);
}
