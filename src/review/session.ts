// A review session: the due items, each asked once as an exercise the lesson player already knows.
// A word is asked by its meaning, its sound or its spelling; a word's example phrase is built from
// its words, picked by its sound or picked from its meaning; a sentence is built again from its
// tiles. Options come only from items the learner has met in the same track. Where the device can
// hear speech, one word or phrase per session is said aloud instead.
import { isTemplate, wordAudio, type Exercise, type Unit, type Word } from '@/content';
import { sameAnswerText } from '@/lesson/answers';
import type { Progress } from '@/progress';

import { dueItems, learnedItems, type Box, type ScheduledItem } from './schedule';

/** The most items one session asks about. */
export const SESSION_SIZE = 20;

const OPTION_COUNT = 4;

/** The exercise is recorded under `itemId`, the id the schedule reads; `box` is the item's box now. */
export type ReviewItem = { itemId: string; box: Box; exercise: Exercise };

type WordKind = 'choose_meaning' | 'listen_choose' | 'type_answer';
type PhraseKind = 'build_sentence' | 'listen_choose' | 'choose_english';

const WORD_ROTATION: readonly WordKind[] = ['choose_meaning', 'listen_choose', 'type_answer'];
const PHRASE_ROTATION: readonly PhraseKind[] = ['build_sentence', 'listen_choose', 'choose_english'];

/** Fewer tiles than this make building a phrase too easy to be worth asking. */
const MIN_PHRASE_TILES = 3;

type Phrase = Extract<ScheduledItem, { kind: 'phrase' }>;
type Sentence = Extract<ScheduledItem, { kind: 'sentence' }>;

function pick<T>(items: readonly T[], random: () => number): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (pool.length > 0) picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return picked;
}

/**
 * The answer and up to three other texts from `pool`, the answer at a random place. Texts judged
 * the same as the answer, or as each other ("Eight, nine, ten." and "...ten!"), are offered once.
 */
function optionsFor(answer: string, pool: readonly string[], random: () => number): string[] {
  const distinct: string[] = [];
  for (const text of pool) {
    if (![answer, ...distinct].some((kept) => sameAnswerText(kept, text))) distinct.push(text);
  }
  const others = pick(distinct, random).slice(0, OPTION_COUNT - 1);
  others.splice(Math.floor(random() * (others.length + 1)), 0, answer);
  return others;
}

function wordExercise(word: Word, kind: WordKind, sameTrack: readonly Word[], random: () => number): Exercise {
  // A template cannot be typed as written, so it is recognised by its meaning instead.
  const asked = kind === 'type_answer' && isTemplate(word.en) ? 'choose_meaning' : kind;
  if (asked === 'choose_meaning') {
    const options = optionsFor(word.vi, sameTrack.map((w) => w.vi), random);
    if (options.length > 1 || isTemplate(word.en)) return { id: word.id, type: asked, prompt: word.id, options, answer: word.vi };
  }
  if (asked === 'listen_choose') {
    const options = optionsFor(word.en, sameTrack.map((w) => w.en), random);
    if (options.length > 1) return { id: word.id, type: asked, audio: wordAudio(word), options, answer: word.en };
  }
  // Too few learned words to offer a choice: the learner spells it instead.
  return { id: word.id, type: 'type_answer', prompt: word.vi, answer: word.en };
}

/** The words of a phrase as tiles, without the commas and final punctuation answers are judged without. */
export function phraseTiles(english: string): string[] {
  return english
    .split(/\s+/)
    .map((tile) => tile.replace(/[,.!?;:]+$/, ''))
    .filter((tile) => tile !== '');
}

/** Tiles in a random order that is not already the answer, when the tiles allow another order. */
function shuffledTiles(answer: readonly string[], random: () => number): string[] {
  const shuffled = pick(answer, random);
  const same = shuffled.every((tile, i) => tile === answer[i]);
  return same && new Set(answer).size > 1 ? [...shuffled.slice(1), shuffled[0]] : shuffled;
}

function phraseExercise(item: Phrase, kind: PhraseKind, sameTrack: readonly Phrase[], random: () => number): Exercise {
  const { en, vi } = item.word.example;
  const others = sameTrack.map((phrase) => phrase.word.example.en);
  const tiles = phraseTiles(en);
  const build = (): Exercise => ({ id: item.id, type: 'build_sentence', prompt: vi, tiles: shuffledTiles(tiles, random), answer: tiles });
  const asked = kind === 'build_sentence' && tiles.length < MIN_PHRASE_TILES ? 'listen_choose' : kind;
  if (asked !== 'build_sentence') {
    const options = optionsFor(en, others, random);
    if (options.length > 1) {
      return asked === 'listen_choose'
        ? { id: item.id, type: 'listen_choose', audio: en, options, answer: en }
        : { id: item.id, type: 'choose_english', prompt: vi, options, answer: en };
    }
  }
  // Building is the one way to ask a phrase that needs no other phrase to choose from.
  return build();
}

function sentenceExercise(item: Sentence, random: () => number): Exercise {
  return { ...item.exercise, id: item.id, tiles: shuffledTiles(item.exercise.tiles, random) };
}

/** What a word or phrase item asks the learner to say, or undefined when it cannot be said as written. */
function spokenOf(item: ScheduledItem): { text: string; vi: string } | undefined {
  if (item.kind === 'phrase') return { text: item.word.example.en, vi: item.word.example.vi };
  if (item.kind === 'word' && !isTemplate(item.word.en)) return { text: wordAudio(item.word), vi: item.word.vi };
  return undefined;
}

/**
 * The item with the longest text to say, the first on a tie: recognisers hear a phrase more
 * reliably than a short word. -1 when nothing can be said as written (templates, sentences).
 */
function longestSpokenIndex(items: readonly ScheduledItem[]): number {
  let best = -1;
  let bestLength = 0;
  items.forEach((item, index) => {
    const spoken = spokenOf(item);
    if (spoken && (best === -1 || spoken.text.length > bestLength)) {
      best = index;
      bestLength = spoken.text.length;
    }
  });
  return best;
}

type Options = {
  /** The device can hear the learner speak, so one word or phrase is said aloud. */
  speak?: boolean;
};

/** Up to SESSION_SIZE due items at `now`, the longest-waiting first, each with its exercise. */
export function reviewSession(
  progress: Progress,
  units: readonly Unit[],
  now: Date,
  random: () => number = Math.random,
  { speak = false }: Options = {}
): ReviewItem[] {
  const learned = learnedItems(progress, units);
  const wordsOf = (track: ScheduledItem['track']) =>
    learned.flatMap((e) => (e.kind === 'word' && e.track === track ? [e.word] : []));
  const phrasesOf = (track: ScheduledItem['track']) =>
    learned.filter((e): e is Phrase => e.kind === 'phrase' && e.track === track);
  const due = dueItems(progress, units, now).slice(0, SESSION_SIZE);
  const spoken = speak ? longestSpokenIndex(due) : -1;
  return due.map((item, index) => {
    const said = index === spoken ? spokenOf(item) : undefined;
    let exercise: Exercise;
    if (said) exercise = { id: item.id, type: 'speak', text: said.text, vi: said.vi };
    else if (item.kind === 'word') exercise = wordExercise(item.word, WORD_ROTATION[index % 3], wordsOf(item.track), random);
    else if (item.kind === 'phrase') exercise = phraseExercise(item, PHRASE_ROTATION[index % 3], phrasesOf(item.track), random);
    else exercise = sentenceExercise(item, random);
    return { itemId: item.id, box: item.box, exercise };
  });
}
