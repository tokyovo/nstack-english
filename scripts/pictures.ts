// `npm run pictures`: fetches the Fluent Emoji 3D picture of every slug the app draws (unit
// and word pictures in content/, profile avatars) from a pinned commit, resizes each to 192 px with ffmpeg
// into assets/pictures/, deletes pictures no longer used, and rewrites the require map and the list
// in content/SOURCES.md. Idempotent: a picture already on disk is not fetched again.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readUnits } from '../src/content/files.ts';
import {
  FLUENT_COMMIT,
  FLUENT_REPO,
  fluentPath,
  PICTURE_SIZE,
  PICTURES_END,
  PICTURES_START,
  pictureMapSource,
  picturesListSource,
  requiredPictures,
} from '../src/pictures/sources.ts';

const root = join(import.meta.dirname, '..');
const pictureDir = join(root, 'assets', 'pictures');
const slugs = requiredPictures(readUnits(join(root, 'content')));

async function treePaths(): Promise<string[]> {
  const url = `https://api.github.com/repos/${FLUENT_REPO}/git/trees/${FLUENT_COMMIT}?recursive=1`;
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const body = (await response.json()) as { truncated: boolean; tree: { path: string }[] };
  if (body.truncated) throw new Error(`${url} returned a truncated tree`);
  return body.tree.map((entry) => entry.path);
}

async function fetchPicture(path: string, target: string, workDir: string) {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  const url = `https://raw.githubusercontent.com/${FLUENT_REPO}/${FLUENT_COMMIT}/${encoded}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const original = join(workDir, 'original.png');
  writeFileSync(original, Buffer.from(await response.arrayBuffer()));
  const scale = `scale=${PICTURE_SIZE}:${PICTURE_SIZE}:flags=lanczos`;
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', original, '-vf', scale, '-pred', 'mixed', '-map_metadata', '-1', target]);
}

mkdirSync(pictureDir, { recursive: true });
const missing = slugs.filter((slug) => !existsSync(join(pictureDir, `${slug}.png`)));
if (missing.length > 0) {
  const tree = await treePaths();
  const found = missing.map((slug) => ({ slug, path: fluentPath(tree, slug) }));
  const unknown = found.filter(({ path }) => path === undefined).map(({ slug }) => slug);
  if (unknown.length > 0) throw new Error(`No Fluent Emoji 3D picture for: ${unknown.join(', ')}`);
  const workDir = mkdtempSync(join(tmpdir(), 'pictures-'));
  try {
    for (const { slug, path } of found) {
      if (path) await fetchPicture(path, join(pictureDir, `${slug}.png`), workDir);
      process.stdout.write(`Fetched ${slug}\n`);
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

const unused = readdirSync(pictureDir).filter((file) => !slugs.includes(file.replace(/\.png$/, '')));
for (const file of unused) {
  rmSync(join(pictureDir, file));
  process.stdout.write(`Deleted unused ${file}\n`);
}

writeFileSync(join(root, 'src', 'pictures', 'files.ts'), pictureMapSource(slugs));
const sourcesPath = join(root, 'content', 'SOURCES.md');
const sources = readFileSync(sourcesPath, 'utf8');
const start = sources.indexOf(PICTURES_START);
const end = sources.indexOf(PICTURES_END);
if (start === -1 || end === -1) throw new Error(`${sourcesPath} has no pictures markers`);
writeFileSync(sourcesPath, sources.slice(0, start) + picturesListSource(slugs) + sources.slice(end + PICTURES_END.length));
process.stdout.write(`${slugs.length} pictures in ${pictureDir}; wrote src/pictures/files.ts and the list in SOURCES.md\n`);
