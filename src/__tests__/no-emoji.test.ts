// Pictures are Fluent Emoji 3D files and icons are drawn (design.md): no emoji is typed as text.
// The one exception is the stored avatar keys in src/profiles/child-profile.ts, which are data
// the server and synced profiles hold; they are drawn through src/pictures/avatars.ts.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(__dirname, '..', '..');
const allowed = ['src/profiles/child-profile.ts'];
const textFile = /\.(ts|tsx|js|mjs|json|md|txt)$/;

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return textFile.test(entry.name) ? [path] : [];
  });
}

/** "<file>:<line>: <emoji>" for every emoji outside the allowed files. */
function emojiIn(dirs: string[]): string[] {
  return dirs
    .flatMap((dir) => files(join(root, dir)))
    .map((path) => relative(root, path))
    .filter((path) => !allowed.includes(path))
    .flatMap((path) =>
      readFileSync(join(root, path), 'utf8')
        .split('\n')
        .flatMap((line, i) => {
          const found = line.match(/\p{Extended_Pictographic}/gu);
          return found ? [`${path}:${i + 1}: ${found.join(' ')}`] : [];
        })
    );
}

describe('emoji', () => {
  it('are not typed anywhere in src/ or content/', () => {
    expect(emojiIn(['src', 'content'])).toEqual([]);
  });
});
