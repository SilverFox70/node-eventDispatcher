import { openSync, readSync, closeSync, constants } from 'node:fs';

// Capture only passive metadata, once per installed source tree. This is not a
// validator or runtime permission: the strict loader and source checks still own those.
function captureGeneration() {
  let descriptor, captured = null;
  try {
    descriptor = openSync(new URL('./descriptor-index.json', import.meta.url),
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const limit = 4 * 1024 * 1024, bytes = Buffer.alloc(limit + 1);
    let length = 0;
    while (length < bytes.length) {
      const count = readSync(descriptor, bytes, length, bytes.length - length, length);
      if (!count) break;
      length += count;
    }
    if (length <= limit) captured = JSON.parse(bytes.subarray(0, length).toString('utf8')).descriptorDigest;
  } catch {
    // The offline loader reports the precise missing/IO/shape error. An explicit
    // build can bootstrap a missing index, but its process cannot start that new runtime.
    captured = null;
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
  return captured;
}
const generation = captureGeneration();

/** Code/index changes require a new process; bundle-only policy changes do not. */
export function assertInstalledGeneration(expected) {
  if (generation !== expected) {
    throw Object.assign(Error('VERSION_UNAVAILABLE'), { code: 'VERSION_UNAVAILABLE' });
  }
}
