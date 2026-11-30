// Rules that span all units: unique ids, listed sources, that every English word an exercise or
// example shows was taught in its unit or an earlier one, that nothing asks for a template, and
// that a sentence to build accepts its time or place phrase at either end, and that kids A0 asks
// for no typing, and that a pronunciation unit's listen_choose drills a minimal pair both ways.
// Imports by path with the extension, so Node (server, manifest script) can load it too.
import { isTemplate, levels, type Exercise, type Unit } from './schema.ts';

/** Lowercased English words of a text; apostrophes kept ("i'm"), punctuation and digits dropped. */
export function englishTokens(text: string): string[] {
  return text.toLowerCase().replace(/’/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) ?? [];
}

/** Units of one track in teaching order: by level, then unit number. */
export function inTeachingOrder(units: readonly Unit[]): Unit[] {
  return [...units].sort(
    (a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) || a.number - b.number
  );
}

/** English the learner sees in an exercise. Accepted typing variants are not shown, so not checked. */
function shownEnglish(exercise: Exercise): string[] {
  switch (exercise.type) {
    case 'choose_meaning':
      return [];
    case 'choose_english':
      return exercise.options;
    case 'listen_choose':
      return [exercise.audio, ...exercise.options];
    case 'build_sentence':
      return exercise.tiles;
    case 'type_answer':
      return [exercise.answer];
    case 'speak':
      return [exercise.text];
    case 'listen_dialogue':
      // Heard, and read in the transcript after the answer.
      return exercise.lines.map((line) => line.en);
  }
}

/** English the learner must type or say, which a template such as "My name is ..." cannot be. */
function producedEnglish(exercise: Exercise): string[] {
  switch (exercise.type) {
    case 'type_answer':
      return [exercise.answer, ...(exercise.accepted ?? [])];
    case 'speak':
      return [exercise.text];
    default:
      return [];
  }
}

function templatesAsked(units: readonly Unit[]): string[] {
  return units.flatMap((u) =>
    u.exercises.flatMap((exercise) =>
      producedEnglish(exercise)
        .filter(isTemplate)
        .map((text) => `${exercise.id}: "${text}" is a template; ask for a complete sentence`)
    )
  );
}

function duplicateIds(units: readonly Unit[]): string[] {
  const seen = new Set<string>();
  const errors: string[] = [];
  const ids = units.flatMap((u) => [u.id, ...u.words.map((w) => w.id), ...u.exercises.map((e) => e.id)]);
  for (const id of ids) {
    if (seen.has(id)) errors.push(`${id}: duplicate id`);
    seen.add(id);
  }
  return errors;
}

function unlistedSources(units: readonly Unit[], sourceIds: readonly string[]): string[] {
  return units.flatMap((u) =>
    [{ id: u.id, source: u.source }, ...u.words, ...u.exercises]
      .filter((item) => item.source !== undefined && !sourceIds.includes(item.source))
      .map((item) => `${item.id}: source "${item.source}" is not listed in content/SOURCES.md`)
  );
}

function wordOrder(units: readonly Unit[]): string[] {
  const errors: string[] = [];
  const tracks = [...new Set(units.map((u) => u.track))];
  for (const track of tracks) {
    const known = new Set<string>();
    for (const unit of inTeachingOrder(units.filter((u) => u.track === track))) {
      for (const text of [...unit.words.map((w) => w.en), ...(unit.names ?? [])]) {
        englishTokens(text).forEach((token) => known.add(token));
      }

      const untaught = (id: string, texts: string[]) => {
        const missing = new Set(texts.flatMap(englishTokens).filter((token) => !known.has(token)));
        missing.forEach((token) => errors.push(`${id}: "${token}" is not taught in this unit or earlier`));
      };
      unit.words.forEach((w) => untaught(w.id, w.example ? [w.example.en] : []));
      for (const exercise of unit.exercises) {
        untaught(exercise.id, shownEnglish(exercise));
        if (exercise.type !== 'choose_meaning') continue;
        const word = unit.words.find((w) => w.id === exercise.prompt);
        if (!word) {
          errors.push(`${exercise.id}: prompt "${exercise.prompt}" is not a word of this unit`);
        } else if (exercise.answer !== word.vi) {
          errors.push(`${exercise.id}: answer must be the meaning of "${word.en}" ("${word.vi}")`);
        }
      }
    }
  }
  return errors;
}

/** Words that start a time or place phrase English lets stand at either end ("at six", "every day"). */
const phraseHeads = ['at', 'in', 'on', 'every', 'from', 'next', 'last'];
/** Words that are such a phrase on their own. */
const phraseWords = ['today', 'yesterday', 'tomorrow'];

function isPhraseStart(tiles: readonly string[], i: number): boolean {
  const word = tiles[i].toLowerCase();
  return phraseWords.includes(word) || (phraseHeads.includes(word) && i < tiles.length - 1);
}

/** The same tiles with the first `k` moved to the end, as text compared like a learner's answer. */
function rotated(tiles: readonly string[], k: number): string {
  return [...tiles.slice(k), ...tiles.slice(0, k)].join(' ').toLowerCase();
}

/**
 * "Turn right at the station" is also right as "At the station, turn right": a build_sentence
 * whose answer starts or ends with a time or place phrase must accept it moved to the other end,
 * or say in fixedOrder why it cannot move ("I live in Hanoi").
 */
function unmovedPhrases(units: readonly Unit[]): string[] {
  return units.flatMap((u) =>
    u.exercises.flatMap((exercise) => {
      if (exercise.type !== 'build_sentence' || exercise.fixedOrder) return [];
      const { answer } = exercise;
      const starts = isPhraseStart(answer, 0);
      const ends = answer.some((_, i) => i > 0 && isPhraseStart(answer, i));
      if (!starts && !ends) return [];
      const accepted = new Set((exercise.accepted ?? []).map((order) => order.join(' ').toLowerCase()));
      if (answer.some((_, k) => k > 0 && accepted.has(rotated(answer, k)))) return [];
      return [
        `${exercise.id}: "${answer.join(' ')}" has a time or place phrase at one end; accept the order with it moved to the other end, or set fixedOrder to the reason it cannot move`,
      ];
    })
  );
}

/** Decision (polish): ages 4-5 learn kids A0, too young to type; kids A1 and A2 may ask for typing. */
function typingForYoungest(units: readonly Unit[]): string[] {
  return units
    .filter((u) => u.track === 'kids' && u.level === 'a0')
    .flatMap((u) => u.exercises.filter((exercise) => exercise.type === 'type_answer'))
    .map((exercise) => `${exercise.id}: kids A0 is for children who cannot type yet; use listen_choose or speak`);
}

/** Letters to insert, delete or change to turn one spelling into the other (Levenshtein). */
function spellingDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (const [i, letter] of [...a].entries()) {
    const row = [i + 1];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (letter === b[j - 1] ? 0 : 1));
    }
    previous = row;
  }
  return previous[b.length];
}

/**
 * In a pronunciation unit a listen_choose plays one word of a minimal pair (cat / cap) and offers
 * both: two spellings 1-2 letters apart, the answer is the word heard, and across the unit each
 * pair is heard once as each of its words, so neither word can be picked by habit. A pair is
 * drilled in one pronunciation unit only; a later unit trains other words.
 */
function minimalPairs(units: readonly Unit[]): string[] {
  const drilledIn = new Map<string, string>();
  return inTeachingOrder(units.filter((u) => u.kind === 'pronunciation'))
    .flatMap((u) => {
      const errors: string[] = [];
      const answered = new Map<string, { pair: string[]; answers: Set<string> }>();
      for (const exercise of u.exercises) {
        if (exercise.type !== 'listen_choose') continue;
        const { id, options, answer, audio } = exercise;
        if (options.length !== 2) {
          errors.push(`${id}: a pronunciation listen_choose offers exactly two options (a minimal pair), has ${options.length}`);
          continue;
        }
        if (answer !== audio) errors.push(`${id}: the answer must be the text heard, "${audio}"`);
        const [a, b] = options;
        const distance = spellingDistance(a.toLowerCase(), b.toLowerCase());
        if (distance < 1 || distance > 2) {
          errors.push(`${id}: "${a}" and "${b}" are not a minimal pair (their spellings must differ by 1 or 2 letters)`);
          continue;
        }
        const pair = [a, b].sort();
        const key = pair.join('\n');
        const seen = answered.get(key) ?? { pair, answers: new Set<string>() };
        seen.answers.add(answer);
        answered.set(key, seen);
      }
      for (const { pair, answers } of answered.values()) {
        const missing = pair.filter((word) => !answers.has(word));
        missing.forEach((word) =>
          errors.push(`${u.id}: the pair "${pair[0]}" / "${pair[1]}" needs a listen_choose answered "${word}" too`)
        );
      }
      const pairs = new Set([...answered.values()].map(({ pair }) => `"${pair.map((w) => w.toLowerCase()).sort().join('" / "')}"`));
      for (const pair of pairs) {
        const earlier = drilledIn.get(pair);
        if (earlier) errors.push(`${u.id}: the pair ${pair} is already drilled in ${earlier}; pick another pair`);
        else drilledIn.set(pair, u.id);
      }
      return errors;
    });
}

/** Every topic unit has a dialogue to listen to; a pronunciation drill trains sounds, not talk. */
export function unitsWithoutDialogue(units: readonly Unit[]): string[] {
  return units
    .filter((u) => u.kind !== 'pronunciation' && !u.exercises.some((e) => e.type === 'listen_dialogue'))
    .map((u) => `${u.id}: needs at least one listen_dialogue`);
}

/** Every cross-unit problem in the given units, as "<id>: <what>"; empty when all is well. */

export function checkContent(units: readonly Unit[], sourceIds: readonly string[]): string[] {
  return [...duplicateIds(units), ...unlistedSources(units, sourceIds), ...wordOrder(units), ...templatesAsked(units), ...unmovedPhrases(units), ...typingForYoungest(units), ...minimalPairs(units)];
}

/** Units and words whose picture slug is not among `pictureSlugs` (the files in assets/pictures/). */
export function picturesWithoutFile(units: readonly Unit[], pictureSlugs: readonly string[]): string[] {
  return units.flatMap((u) =>
    [u, ...u.words]
      .filter((item) => item.picture !== undefined && !pictureSlugs.includes(item.picture))
      .map((item) => `${item.id}: picture "${item.picture}" has no file in assets/pictures/ (run \`npm run pictures\`)`)
  );
}
