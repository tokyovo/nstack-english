import { sameWords, spokenWords } from './transcript';

describe('spokenWords', () => {
  it('lowercases and drops punctuation', () => {
    expect(spokenWords('Hello, Lan! How are you?')).toEqual(['hello', 'lan', 'how', 'are', 'you']);
  });

  it('expands contractions, with straight or curly apostrophes', () => {
    expect(spokenWords("I'm fine, it’s late and we don't know.")).toEqual([
      'i', 'am', 'fine', 'it', 'is', 'late', 'and', 'we', 'do', 'not', 'know',
    ]);
    expect(spokenWords("I can't, they won't, you're, we've, she'll, I'd, let's")).toEqual([
      'i', 'can', 'not', 'they', 'will', 'not', 'you', 'are', 'we', 'have', 'she', 'will', 'i', 'would', 'let', 'us',
    ]);
  });

  it("keeps a possessive 's and o'clock as words", () => {
    expect(spokenWords("Lan's bag, at 9 o'clock")).toEqual(["lan's", 'bag', 'at', 'nine', "o'clock"]);
  });

  it('writes numbers from 0 to 100 as words', () => {
    expect(spokenWords('0 7 13 21 40 99 100')).toEqual([
      'zero', 'seven', 'thirteen', 'twenty', 'one', 'forty', 'ninety', 'nine', 'one', 'hundred',
    ]);
  });

  it('reads a longer run of digits one by one, as a recogniser writes a counted list', () => {
    expect(spokenWords('456')).toEqual(['four', 'five', 'six']);
  });

  it('reads a dollar amount as the number and "dollars"', () => {
    expect(spokenWords('$10.')).toEqual(['ten', 'dollars']);
    expect(spokenWords('$1')).toEqual(['one', 'dollar']);
  });

  it('splits hyphenated words', () => {
    expect(spokenWords('twenty-one T-shirts')).toEqual(['twenty', 'one', 't', 'shirts']);
  });
});

describe('sameWords', () => {
  it('matches a transcript that writes the same words differently', () => {
    expect(sameWords("It's 9 o'clock.", " It is nine o'clock.")).toBe(true);
    expect(sameWords('I have 5 years of experience.', 'I have five years of experience.')).toBe(true);
    expect(sameWords('Four, five, six.', '456')).toBe(true);
    expect(sameWords('The bag is ten dollars.', 'The bag is $10.')).toBe(true);
  });

  it('does not match a transcript with a different word', () => {
    expect(sameWords('Good afternoon, Ms. Hoa.', 'Good afternoon, Miss Hoa.')).toBe(false);
    expect(sameWords('cat', 'cats')).toBe(false);
  });
});
