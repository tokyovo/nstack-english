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

  it('matches words that sound the same, which no listener can tell apart', () => {
    expect(sameWords('We go by bus.', 'We go buy bus.')).toBe(true);
    expect(sameWords('I like tea.', 'I like T.')).toBe(true);
    expect(sameWords('son', 'Sun')).toBe(true);
    expect(sameWords('eye', 'I')).toBe(true);
    expect(sameWords('Hi, Lan!', 'High Lan', ['Lan'])).toBe(true);
  });

  it('lets a listed proper name be spelt any way, in one or two words', () => {
    const names = ['Nam', 'Da Nang'];
    expect(sameWords('Nam is a doctor.', 'NAMM is a doctor.', names)).toBe(true);
    expect(sameWords('He works in Da Nang.', 'He works in Donang.', names)).toBe(true);
    expect(sameWords('I work in Da Nang.', 'I work in Don Nang.', names)).toBe(true);
    expect(sameWords('Nam is a doctor.', 'is a doctor.', names)).toBe(false);
    expect(sameWords('Nam is a doctor.', 'NAMM is a teacher.', names)).toBe(false);
    expect(sameWords('Nam is a doctor.', 'NAMM is a doctor.')).toBe(false);
  });

  it('does not match a transcript with a different word', () => {
    expect(sameWords('Good afternoon, Ms. Hoa.', 'Good afternoon, Miss Hoa.')).toBe(false);
    expect(sameWords('cat', 'cats')).toBe(false);
  });
});

describe('sameWords: ways of writing the same speech met in dialogues and work units', () => {
  it('takes "know" for "no" and "okay" for "OK"', () => {
    expect(sameWords('No, a small heart!', 'Know a small heart.')).toBe(true);
    expect(sameWords('At 9 o\'clock? OK, I agree.', 'At nine o\'clock, okay, I agree.')).toBe(true);
  });

  it('takes the American spelling of a British word', () => {
    expect(sameWords('My favourite season is summer.', 'My favorite season is summer.')).toBe(true);
    expect(sameWords('What colour is it?', 'What color is it?')).toBe(true);
  });

  it('takes words that sound the same on their own', () => {
    expect(sameWords('our', 'Hour')).toBe(true);
    expect(sameWords('wear', 'Where?')).toBe(true);
    expect(sameWords('sea', 'See?')).toBe(true);
    expect(sameWords('sea', 'C')).toBe(true);
  });

  it('reads an email address as it is said: "at" and "dot"', () => {
    expect(sameWords("It's brown at hotel dot com.", "It's brown@hotel.com.")).toBe(true);
    expect(sameWords('My email is anna@hotel.com.', 'My email is Anna at hotel dot com.')).toBe(true);
    expect(sameWords("It's tom at hotel dot com.", "It's Tom@hotel.com", ['Tom'])).toBe(true);
  });

  it('still tells different words apart', () => {
    expect(sameWords("It's a duck.", "It's a dock.")).toBe(false);
    expect(sameWords('I checked the boxes.', 'I check the boxes.')).toBe(false);
    expect(sameWords('My email is anna@hotel.com.', 'My email is Anna@hotelcom.')).toBe(false);
  });
});
