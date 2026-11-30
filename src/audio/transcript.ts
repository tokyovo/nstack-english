// Compares a text with what a speech recogniser heard in its audio file, ignoring how either
// writes the same words: case, punctuation, contractions, numbers up to 100, digit lists
// ("456" for "four, five, six"), dollar amounts, email addresses ("@" and "." read "at" and
// "dot"), homophones and American spellings.

const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function numberWords(n: number): string[] {
  if (n < 20) return [ones[n]];
  if (n === 100) return ['one', 'hundred'];
  const unit = n % 10;
  return unit === 0 ? [tens[n / 10]] : [tens[Math.floor(n / 10)], ones[unit]];
}

/** Whole contractions whose expansion is not "<word> + suffix". */
const irregular: Record<string, string[]> = {
  "can't": ['can', 'not'],
  cannot: ['can', 'not'],
  "won't": ['will', 'not'],
  "let's": ['let', 'us'],
};

/** Words before which "'s" is "is" rather than a possessive. */
const isBefore = ['it', 'that', 'what', 'where', 'who', 'how', 'there', 'here', 'he', 'she'];

const suffixes: [string, string][] = [
  ["n't", 'not'],
  ["'m", 'am'],
  ["'re", 'are'],
  ["'ve", 'have'],
  ["'ll", 'will'],
  ["'d", 'would'],
];

function digits(word: string): string[] {
  if (Number(word) <= 100) return numberWords(Number(word));
  return [...word].flatMap((digit) => numberWords(Number(digit)));
}

function expand(word: string): string[] {
  if (irregular[word]) return irregular[word];
  if (word.startsWith('$')) return [...digits(word.slice(1)), word === '$1' ? 'dollar' : 'dollars'];
  if (/^\d+$/.test(word)) return digits(word);
  for (const [suffix, full] of suffixes) {
    if (word.endsWith(suffix) && word.length > suffix.length) return [word.slice(0, -suffix.length), full];
  }
  const base = word.slice(0, -2);
  if (word.endsWith("'s") && isBefore.includes(base)) return [base, 'is'];
  return [word];
}

/** The words of `text` as spoken, in a form two spellings of the same speech share. */
export function spokenWords(text: string): string[] {
  const said = text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    // An email address as it is read: "anna@hotel.com" is "anna at hotel dot com".
    .replace(/@/g, ' at ')
    .replace(/([a-z0-9])\.(?=[a-z])/g, '$1 dot ');
  const words = said.match(/\$?[a-z0-9]+(?:'[a-z]+)*/g) ?? [];
  return words.flatMap(expand);
}

/** Words that sound the same, so a recogniser cannot tell which was said: each to one spelling. */
const homophones: Record<string, string> = {
  buy: 'by',
  bye: 'by',
  t: 'tea',
  i: 'eye',
  sun: 'son',
  too: 'to',
  two: 'to',
  pair: 'pear',
  high: 'hi',
  know: 'no',
  hour: 'our',
  where: 'wear',
  see: 'sea',
  c: 'sea',
  // Not homophones but spellings: what a recogniser writes for "OK", and American spellings of British words.
  okay: 'ok',
  favourite: 'favorite',
  colour: 'color',
};

const nameSlot = Symbol('name');
type Slot = string | typeof nameSlot;

/** The text's words with each listed proper name as one slot. */
function slots(words: string[], names: readonly string[][]): Slot[] {
  const result: Slot[] = [];
  for (let i = 0; i < words.length; ) {
    const name = names.find((parts) => parts.every((part, j) => words[i + j] === part));
    result.push(name ? nameSlot : words[i]);
    i += name ? name.length : 1;
  }
  return result;
}

/** A name slot stands for one or two heard words: a recogniser spells a name it does not know as it can. */
function matches(expected: Slot[], heard: string[]): boolean {
  if (expected.length === 0) return heard.length === 0;
  const [first, ...rest] = expected;
  if (first === nameSlot) return [1, 2].some((n) => heard.length >= n && matches(rest, heard.slice(n)));
  return heard[0] === first && matches(rest, heard.slice(1));
}

function canonical(text: string): string[] {
  return spokenWords(text).map((word) => homophones[word] ?? word);
}

/**
 * Whether a transcript says exactly the words of the text. Homophones count as the same word,
 * and each of `names` (proper names such as "Nam" or "Da Nang") as any one or two words.
 */
export function sameWords(text: string, transcript: string, names: readonly string[] = []): boolean {
  return matches(slots(canonical(text), names.map(canonical)), canonical(transcript));
}
