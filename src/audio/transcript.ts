// Compares a text with what a speech recogniser heard in its audio file, ignoring how either
// writes the same words: case, punctuation, contractions, numbers up to 100, digit lists
// ("456" for "four, five, six") and dollar amounts.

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
  const words = text.toLowerCase().replace(/[‘’]/g, "'").match(/\$?[a-z0-9]+(?:'[a-z]+)*/g) ?? [];
  return words.flatMap(expand);
}

/** Whether a transcript says exactly the words of the text. */
export function sameWords(text: string, transcript: string): boolean {
  return spokenWords(text).join(' ') === spokenWords(transcript).join(' ');
}
