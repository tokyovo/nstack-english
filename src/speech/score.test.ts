import { judgeSpeech, similarity, spokenWords } from './score';

describe('spokenWords', () => {
  it('lowercases, drops punctuation and expands contractions', () => {
    expect(spokenWords("I’m fine, thank you. What's your name? I don't know!")).toEqual([
      'i', 'am', 'fine', 'thank', 'you', 'what', 'is', 'your', 'name', 'i', 'do', 'not', 'know',
    ]);
  });

  it('says small numbers as words, as recognisers often write them as digits', () => {
    expect(spokenWords('I have 2 sisters and 10 pens')).toEqual(['i', 'have', 'two', 'sisters', 'and', 'ten', 'pens']);
  });

  it('splits counting a recogniser wrote as one number back into the numbers counted', () => {
    expect(spokenWords('123')).toEqual(['one', 'two', 'three']);
    expect(spokenWords('8910')).toEqual(['eight', 'nine', 'ten']);
    // Not a counting run, or small enough to be one number: left as it is.
    expect(spokenWords('2024 12')).toEqual(['2024', 'twelve']);
  });

  it("expands can't and won't to their full words", () => {
    expect(spokenWords("I can't. It won't.")).toEqual(['i', 'can', 'not', 'it', 'will', 'not']);
  });
});

describe('similarity', () => {
  it('is the share of words that line up, against the longer of the two', () => {
    expect(similarity('nice to meet you', 'nice to meet')).toBe(0.75);
    expect(similarity('good morning', 'good night')).toBe(0.5);
    expect(similarity('hello', 'hello')).toBe(1);
    expect(similarity('hello', '')).toBe(0);
  });

  it('keeps the best reading when two numbers each read two ways give readings of the same length', () => {
    expect(similarity('One, two, twelve.', '12 12')).toBe(1);
  });

  it('scores a long count with many two-digit numbers quickly and without throwing', () => {
    const heard = Array.from({ length: 30 }, (_, i) => String(i + 1)).join(' ');
    const started = performance.now();
    expect(similarity('One, two, three.', heard)).toBeCloseTo(3 / 30);
    expect(performance.now() - started).toBeLessThan(50);
  });
});

describe('judgeSpeech', () => {
  it.each([
    ["I'm fine, thank you.", 'I am fine thank you'],
    ["What's your name?", 'what is your name'],
    ['My name is Lan.', "my name's Lan"],
    ['I have two sisters.', 'I have 2 sisters'],
    ["I don't know.", 'I do not know'],
    ['One, two, three.', '123'],
    ['Eight, nine, ten.', '8910'],
    // A number written as digits may be its digits read one by one.
    ['One, two.', '12'],
    ['Twelve.', '12'],
    ['Two, one.', '21'],
    ['One, zero.', '10'],
    ['Ten.', '10'],
    ['My number is one, two, three, four.', 'my number is 12 34'],
    // One word in five misheard is still 0.8.
    ["I'm fine, thank you.", "I'm fine thank too"],
  ])('passes "%s" said as "%s"', (expected, heard) => {
    expect(judgeSpeech(expected, [heard])).toEqual({ heard, passed: true });
  });

  it.each([
    ['Nice to meet you', 'nice to meet'],
    ['Good morning', 'good night'],
    ['Hello', 'yellow'],
    ['Thank you', ''],
  ])('fails "%s" said as "%s"', (expected, heard) => {
    expect(judgeSpeech(expected, [heard])).toEqual({ heard, passed: false });
  });

  it('passes when any of the recogniser’s alternatives matches, and gives the closest one', () => {
    expect(judgeSpeech('Good morning', ['good mourning sir', 'good morning'])).toEqual({
      heard: 'good morning',
      passed: true,
    });
  });

  it('gives the closest alternative when none passes', () => {
    expect(judgeSpeech('Nice to meet you', ['nice tea', 'nice to meet'])).toEqual({ heard: 'nice to meet', passed: false });
  });

  describe('a minimal-pair word (pronunciation drills)', () => {
    it.each([
      ['cat', 'Cat.', 'cap'],
      ['seed', 'Seed.', 'seat'],
      ['peas', 'Peas.', 'peace'],
    ])('passes "%s" heard as "%s" and fails it heard as its partner "%s"', (word, itself, partner) => {
      expect(judgeSpeech(word, [itself])).toEqual({ heard: itself, passed: true });
      expect(judgeSpeech(word, [partner])).toEqual({ heard: partner, passed: false });
    });

    it('passes when any alternative is the word, even after its partner', () => {
      expect(judgeSpeech('cat', ['cap', 'cut', 'cat'])).toEqual({ heard: 'cat', passed: true });
      expect(judgeSpeech('cat', ['cap', 'cut'])).toEqual({ heard: 'cap', passed: false });
    });
  });

  it('fails when nothing was heard', () => {
    expect(judgeSpeech('Good morning', [])).toEqual({ heard: '', passed: false });
  });
});
