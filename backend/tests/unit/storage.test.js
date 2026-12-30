import { describe, it, expect } from 'vitest';
import { storage } from '../../src/utils/file-storage.js';
describe('Storage boundary', () => {
  it.each(['..', '../outside.png', '/tmp/outside.png', '.', 'nested/image.png'])(
    'rejects unsafe storage key %s',
    (key) => expect(() => storage.resolve(key)).toThrow(),
  );
  it('maps truncated image parsing to a supported-media error', async () => {
    await expect(
      storage.inspect({ buffer: Buffer.from('89504e470d0a1a0a', 'hex') }),
    ).rejects.toMatchObject({ status: 415, code: 'INVALID_FILE' });
  });
});
