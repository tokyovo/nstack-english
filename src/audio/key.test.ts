import { audioKey, audioText } from './key';

describe('audioKey', () => {
  it('is FNV-1a 64 of the UTF-8 text as 16 hex characters', () => {
    // Published FNV-1a 64 test vectors.
    expect(audioKey('a')).toBe('af63dc4c8601ec8c');
    expect(audioKey('foobar')).toBe('85944171f73967e8');
  });

  it('trims and NFC-normalises the text first', () => {
    expect(audioKey('  foobar \n')).toBe('85944171f73967e8');
    expect(audioKey('café')).toBe(audioKey('café'));
  });

  it('hashes characters outside ASCII as their UTF-8 bytes', () => {
    // FNV-1a 64 over the bytes c3 a9 ("é").
    expect(audioKey('é')).toBe('0ac21707b7181e01');
  });
});

describe('audioText', () => {
  it('is the trimmed NFC text a key is made from', () => {
    expect(audioText('  café ')).toBe('café');
  });
});
