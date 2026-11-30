// The content test: every unit file in content/ follows the schema and the
// cross-unit rules, uses only sources listed in SOURCES.md, and is in the app's index.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { audioTexts, checkAudio, entryFiles, filesSource, readAudioDir } from '@/audio/catalogue';
import { emptyProgress } from '@/progress/schema';
import { reviewSession } from '@/review/session';

import { pictureMapSource, picturesListSource, requiredPictures } from '../pictures/sources';
import { checkContent, picturesWithoutFile, unitsWithoutDialogue } from './check';
import { unitFiles } from './files';
import { bundledUnits, getUnit, unitsOf } from './index';
import { parseUnit, type Unit } from './schema';

const contentDir = join(__dirname, '..', '..', 'content');
const pictureDir = join(__dirname, '..', '..', 'assets', 'pictures');
const audioDir = join(contentDir, 'audio');

/** Source ids are the first column of the table in SOURCES.md, written as `id`. */
function listedSources(): string[] {
  const markdown = readFileSync(join(contentDir, 'SOURCES.md'), 'utf8');
  return [...markdown.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map((match) => match[1]);
}

const files = unitFiles(contentDir);
const parsed = files.map((path) => ({
  path: relative(contentDir, path),
  result: parseUnit(JSON.parse(readFileSync(path, 'utf8'))),
}));
const valid: Unit[] = parsed.flatMap(({ result }) => (result.ok ? [result.unit] : []));

describe('content files', () => {
  it('has unit files', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(parsed)('$path follows the unit schema', ({ result }) => {
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it.each(parsed)('$path sits at content/<track>/<level>/u<number>.json', ({ path, result }) => {
    if (!result.ok) return;
    const { track, level, number } = result.unit;
    expect(path).toBe(join(track, level, `u${number}.json`));
  });

  it('passes the cross-unit checks with the sources listed in SOURCES.md', () => {
    expect(checkContent(valid, listedSources())).toEqual([]);
  });

  it('has a dialogue to listen to in every topic unit', () => {
    expect(unitsWithoutDialogue(valid)).toEqual([]);
  });

  it('has 20 to 25 units in each track, across A0, A1 and A2', () => {
    for (const track of ['everyday', 'work', 'kids'] as const) {
      const ofTrack = valid.filter((unit) => unit.track === track);
      expect({ track, units: ofTrack.length >= 20 && ofTrack.length <= 25 }).toEqual({ track, units: true });
      expect({ track, levels: [...new Set(ofTrack.map((unit) => unit.level))].sort() }).toEqual({ track, levels: ['a0', 'a1', 'a2'] });
    }
  });

  it('has a picture file for every picture a word names', () => {
    const files = readdirSync(pictureDir).map((file) => file.replace(/\.png$/, ''));
    expect(picturesWithoutFile(valid, files)).toEqual([]);
  });

  it('ships exactly the pictures it uses, in the require map and SOURCES.md (run `npm run pictures`)', () => {
    const slugs = requiredPictures(valid);
    expect(readdirSync(pictureDir).sort()).toEqual(slugs.map((slug) => `${slug}.png`));
    expect(readFileSync(join(__dirname, '..', 'pictures', 'files.ts'), 'utf8')).toBe(pictureMapSource(slugs));
    expect(readFileSync(join(contentDir, 'SOURCES.md'), 'utf8')).toContain(picturesListSource(slugs));
  });

  it('lists every unit file in the app index by title, in teaching order per track', () => {
    const listed = (['everyday', 'work', 'kids'] as const).flatMap(unitsOf);
    expect(listed.map((u) => u.id).sort()).toEqual(valid.map((u) => u.id).sort());
    expect(unitsOf('everyday')[0]).toMatchObject({ id: 'everyday-a0-u1', title: 'Chào hỏi', access: 'free' });
    expect(unitsOf('everyday')[3]).toMatchObject({ id: 'everyday-a0-u4', access: 'premium' });
  });

  it('bundles the bodies of free units only', () => {
    expect(getUnit('everyday-a0-u1')?.words.length).toBeGreaterThan(0);
    expect(getUnit('everyday-a0-u4')).toBeUndefined();
    expect(bundledUnits.map((u) => u.id)).toEqual(
      expect.arrayContaining(['everyday-a0-u3', 'work-a0-u3', 'kids-a0-u3'])
    );
    expect(bundledUnits.map((u) => u.id)).not.toContain('kids-a0-u4');
  });
});

/**
 * Every English text a review of these units can hand the player: each word as the listen step
 * (second in its unit, where the rotation listens) and as the one spoken word (alone in its unit).
 */
function reviewHeardTexts(units: readonly Unit[]): string[] {
  const finished = '2026-11-27T08:00:00.000Z';
  const aDayLater = new Date(Date.parse(finished) + 24 * 60 * 60 * 1000);
  return units.flatMap((unit) => {
    const progress = emptyProgress('local');
    progress.lessons[unit.id] = { firstCompletedAt: finished, lastCompletedAt: finished, bestCorrect: 1, total: 1, timesCompleted: 1 };
    return unit.words.flatMap((word, index) => {
      const others = unit.words.filter((_, i) => i !== index);
      const listenedTo = { ...unit, words: [...others.slice(0, 1), word, ...others.slice(1)] };
      const spoken = { ...unit, words: [word] };
      return [
        ...reviewSession(progress, [listenedTo], aDayLater, () => 0),
        ...reviewSession(progress, [spoken], aDayLater, () => 0, { speak: true }),
      ].flatMap(({ exercise }) => {
        if (exercise.type === 'listen_choose') return [exercise.audio];
        if (exercise.type === 'speak') return [exercise.text];
        return [];
      });
    });
  });
}

describe('generated audio (content/audio)', () => {
  const stored = readAudioDir(audioDir);

  it('has a current file for every text a learner hears, and nothing else', () => {
    expect(checkAudio(audioTexts(valid), stored)).toEqual([]);
  });

  it('has a file for every text a review can play, so Nghe never falls back to the device voice', () => {
    const lessonTexts = audioTexts(valid);
    expect(checkAudio([...new Set([...lessonTexts, ...reviewHeardTexts(valid)])], stored)).toEqual([]);
  });

  it('matches src/audio/files.ts (run `npm run audio -- generate` after changing content)', () => {
    const committed = readFileSync(join(__dirname, '..', 'audio', 'files.ts'), 'utf8');
    expect(committed).toBe(filesSource(stored.manifest));
  });

  it('excepts fewer than 5% of the keys from the transcription check, each a clip of the catalogue with a reason', () => {
    const exceptions: Record<string, { reason?: string }> = JSON.parse(
      readFileSync(join(audioDir, 'check-exceptions.json'), 'utf8')
    );
    const keys = Object.keys(stored.manifest);
    const clips = Object.values(stored.manifest).flatMap(entryFiles).map((file) => file.replace(/\.mp3$/, ''));
    expect(Object.keys(exceptions).filter((id) => !clips.includes(id))).toEqual([]);
    expect(Object.entries(exceptions).filter(([, entry]) => !entry.reason?.trim())).toEqual([]);
    expect(Object.keys(exceptions).length).toBeLessThan(keys.length * 0.05);
  });
});
