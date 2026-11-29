// Judges what a speech recogniser heard against the English the learner was asked to say.
// Forgiving on purpose (research need 5): case, punctuation, contractions and digits do not
// count, counting run together ("123") is split, a short number may be its digits read one by one
// ("12" for "one, two"), and one misheard word in five still passes.

/** Share of words that must line up for a pass. */
export const PASS_SIMILARITY = 0.8;

const contractions: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bcannot\b/g, 'can not'],
  [/n't\b/g, ' not'],
  [/'m\b/g, ' am'],
  [/'re\b/g, ' are'],
  [/'s\b/g, ' is'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
  [/'d\b/g, ' would'],
];

const numbers = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
];

/**
 * The numbers counted when a recogniser runs counting together into one number ("123" for
 * "one, two, three", "8910" for "eight, nine, ten"); the number itself when it is not a counting run.
 */
function counted(digits: string): string[] {
  if (Number(digits) < numbers.length) return [digits];
  for (let firstLength = 1; firstLength < digits.length; firstLength++) {
    const run = [Number(digits.slice(0, firstLength))];
    while (run.join('').length < digits.length) run.push(run[run.length - 1] + 1);
    if (run.join('') === digits) return run.map(String);
  }
  return [digits];
}

/** The words and digit runs of a phrase: lowercase, contractions expanded. */
function tokens(text: string): string[] {
  let spoken = text.toLowerCase().replace(/’/g, "'");
  for (const [pattern, full] of contractions) spoken = spoken.replace(pattern, full);
  return spoken.match(/[a-z]+|\d+/g) ?? [];
}

/** How a token is said: a word as it is, a number counted out or spelled out when 0-20. */
function said(token: string): string[] {
  const words = /^\d+$/.test(token) ? counted(token) : [token];
  return words.map((word) => numbers[Number(word)] ?? word);
}

/** The words of a phrase as they would be said: lowercase, contractions expanded, 0-20 spelled out. */
export function spokenWords(text: string): string[] {
  return tokens(text).flatMap(said);
}

/**
 * The ways a token of a recogniser's transcript may have been said: a 2-3 digit number ("12") is
 * the number ("twelve") or its digits read one by one ("one two").
 */
function heardWays(token: string): string[][] {
  const ways = [said(token)];
  if (/^\d{2,3}$/.test(token)) ways.push(token.split('').map((digit) => numbers[Number(digit)]));
  return ways;
}

/** The next row of a word-level edit distance (insertions, deletions, substitutions) after one more heard word. */
function nextRow(want: string[], previous: number[], word: string): number[] {
  const row = [previous[0] + 1];
  for (let j = 1; j <= want.length; j++) {
    row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (want[j - 1] === word ? 0 : 1));
  }
  return row;
}

/**
 * 1 when the spoken words are the same, 0 when none line up; the best reading of what was heard counts.
 * Readings double with every 2-3 digit number, so they are never listed: the edit distance runs
 * token by token, keeping for each length a reading may have so far only the best row among the
 * readings of that length (a later row depends only on the row before it, so the best stays best).
 */
export function similarity(expected: string, heard: string): number {
  const want = spokenWords(expected);
  let rows = new Map<number, number[]>([[0, Array.from({ length: want.length + 1 }, (_, j) => j)]]);
  for (const token of tokens(heard)) {
    const next = new Map<number, number[]>();
    for (const [length, row] of rows) {
      for (const way of heardWays(token)) {
        const extended = way.reduce((current, word) => nextRow(want, current, word), row);
        const best = next.get(length + way.length);
        next.set(length + way.length, best ? best.map((distance, j) => Math.min(distance, extended[j])) : extended);
      }
    }
    rows = next;
  }
  let score = 0;
  for (const [length, row] of rows) {
    const longest = Math.max(want.length, length);
    if (longest > 0) score = Math.max(score, 1 - row[want.length] / longest);
  }
  return score;
}

/**
 * Picks the recogniser's transcript closest to the expected phrase (it offers alternatives),
 * and whether that one is close enough to pass.
 */
export function judgeSpeech(expected: string, transcripts: readonly string[]): { heard: string; passed: boolean } {
  let heard = '';
  let best = 0;
  for (const transcript of transcripts) {
    const score = similarity(expected, transcript);
    if (heard === '' || score > best) {
      heard = transcript;
      best = score;
    }
  }
  return { heard, passed: best >= PASS_SIMILARITY };
}
