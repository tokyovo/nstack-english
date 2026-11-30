import { checkContent, englishTokens, picturesWithoutFile, unitsWithoutDialogue } from './check';
import type { Exercise, Unit, Word } from './schema';

function unit(id: string, words: Word[], exercises: Exercise[], extra: Partial<Unit> = {}): Unit {
  const [track, level, n] = id.split('-');
  return {
    id,
    track: track as Unit['track'],
    level: level as Unit['level'],
    number: Number(n.slice(1)),
    title: 'Thử',
    picture: 'open_book',
    goals: ['Có thể thử'],
    source: 'original',
    words,
    exercises,
    ...extra,
  };
}

const hello: Word = { id: 'everyday-a0-u1-hello', en: 'Hello', vi: 'Xin chào' };
const bye: Word = { id: 'everyday-a0-u1-bye', en: 'Goodbye', vi: 'Tạm biệt' };
const thanks: Word = { id: 'everyday-a0-u2-thanks', en: 'Thank you', vi: 'Cảm ơn' };

describe('englishTokens', () => {
  it('lowercases words, keeps apostrophes and drops punctuation and digits', () => {
    expect(englishTokens("I’m fine, thank you! 10 ...")).toEqual(["i'm", 'fine', 'thank', 'you']);
  });
});

describe('checkContent', () => {
  it('accepts units that only use words taught in the same unit or earlier', () => {
    const u1 = unit('everyday-a0-u1', [hello, bye], [
      { id: 'everyday-a0-u1-e1', type: 'listen_choose', audio: 'Hello', options: ['Hello', 'Goodbye', 'Hello Lan'], answer: 'Hello' },
    ], { names: ['Lan'] });
    const u2 = unit('everyday-a0-u2', [thanks], [
      { id: 'everyday-a0-u2-e1', type: 'build_sentence', prompt: 'Cảm ơn, tạm biệt.', tiles: ['Thank', 'you', 'goodbye'], answer: ['Thank', 'you', 'goodbye'] },
      { id: 'everyday-a0-u2-e2', type: 'choose_meaning', prompt: 'everyday-a0-u2-thanks', options: ['Xin chào', 'Cảm ơn', 'Tạm biệt'], answer: 'Cảm ơn' },
      { id: 'everyday-a0-u2-e3', type: 'type_answer', prompt: 'Cảm ơn', answer: 'Thank you', accepted: ['Thanks'] },
    ]);
    expect(checkContent([u2, u1], ['original'])).toEqual([]);
  });

  it('reports an English word used before the unit that teaches it', () => {
    const u1 = unit('everyday-a0-u1', [hello, { ...bye, example: { en: 'Goodbye, my friend.', vi: 'Tạm biệt bạn.' } }], [
      { id: 'everyday-a0-u1-e1', type: 'choose_english', prompt: 'Cảm ơn', options: ['Hello', 'Goodbye', 'Thank you'], answer: 'Thank you' },
    ]);
    const u2 = unit('everyday-a0-u2', [thanks], []);
    expect(checkContent([u1, u2], ['original'])).toEqual([
      'everyday-a0-u1-bye: "my" is not taught in this unit or earlier',
      'everyday-a0-u1-bye: "friend" is not taught in this unit or earlier',
      'everyday-a0-u1-e1: "thank" is not taught in this unit or earlier',
      'everyday-a0-u1-e1: "you" is not taught in this unit or earlier',
    ]);
  });

  it('reports a speak item whose English is not taught in its unit or earlier', () => {
    const u1 = unit('everyday-a0-u1', [hello, bye], [
      { id: 'everyday-a0-u1-e1', type: 'speak', text: 'Hello, goodbye!', vi: 'Xin chào, tạm biệt!' },
      { id: 'everyday-a0-u1-e2', type: 'speak', text: 'Thank you.', vi: 'Cảm ơn.' },
    ]);
    expect(checkContent([u1], ['original'])).toEqual([
      'everyday-a0-u1-e2: "thank" is not taught in this unit or earlier',
      'everyday-a0-u1-e2: "you" is not taught in this unit or earlier',
    ]);
  });

  it('reports a speak or type_answer item whose English is a template with "..."', () => {
    const name: Word = { id: 'everyday-a0-u1-name', en: 'My name is ...', vi: 'Tên tôi là ...' };
    const u1 = unit('everyday-a0-u1', [hello, name], [
      { id: 'everyday-a0-u1-e1', type: 'speak', text: 'My name is ...', vi: 'Tên tôi là ...' },
      { id: 'everyday-a0-u1-e2', type: 'type_answer', prompt: 'Tên tôi là ...', answer: 'My name is ...' },
      { id: 'everyday-a0-u1-e3', type: 'type_answer', prompt: 'Xin chào', answer: 'Hello', accepted: ['Hello …'] },
      { id: 'everyday-a0-u1-e4', type: 'listen_choose', audio: 'Hello', options: ['Hello', 'My name is ...'], answer: 'Hello' },
    ]);
    expect(checkContent([u1], ['original'])).toEqual([
      'everyday-a0-u1-e1: "My name is ..." is a template; ask for a complete sentence',
      'everyday-a0-u1-e2: "My name is ..." is a template; ask for a complete sentence',
      'everyday-a0-u1-e3: "Hello …" is a template; ask for a complete sentence',
    ]);
  });

  it('reports a type_answer in a kids A0 unit, where the youngest children (4-5) cannot type yet', () => {
    const cat: Word = { id: 'kids-a0-u1-cat', en: 'cat', vi: 'con mèo', picture: 'cat_face' };
    const typeCat: Exercise = { id: 'kids-a0-u1-e1', type: 'type_answer', prompt: 'con mèo', answer: 'cat' };
    const kidsA0 = unit('kids-a0-u1', [cat], [typeCat]);
    const kidsA1 = unit('kids-a1-u6', [], [{ ...typeCat, id: 'kids-a1-u6-e1' }]);
    const everydayA0 = unit('everyday-a0-u1', [hello], [
      { id: 'everyday-a0-u1-e1', type: 'type_answer', prompt: 'Xin chào', answer: 'Hello' },
    ]);
    expect(checkContent([kidsA0, kidsA1, everydayA0], ['original'])).toEqual([
      'kids-a0-u1-e1: kids A0 is for children who cannot type yet; use listen_choose or speak',
    ]);
  });

  it('does not let one track use words another track teaches', () => {
    const work = unit('work-a0-u1', [], [
      { id: 'work-a0-u1-e1', type: 'type_answer', prompt: 'Xin chào', answer: 'Hello' },
    ]);
    expect(checkContent([unit('everyday-a0-u1', [hello], []), work], ['original'])).toEqual([
      'work-a0-u1-e1: "hello" is not taught in this unit or earlier',
    ]);
  });

  it('reports a choose_meaning prompt that is not a word of its unit, or whose answer is not its meaning', () => {
    const u1 = unit('everyday-a0-u1', [hello, bye], [
      { id: 'everyday-a0-u1-e1', type: 'choose_meaning', prompt: 'everyday-a0-u2-thanks', options: ['Cảm ơn', 'Xin chào', 'Tạm biệt'], answer: 'Cảm ơn' },
      { id: 'everyday-a0-u1-e2', type: 'choose_meaning', prompt: 'everyday-a0-u1-bye', options: ['Cảm ơn', 'Xin chào', 'Tạm biệt'], answer: 'Xin chào' },
    ]);
    // The lesson shows the prompt's English from the unit's own words, so an earlier unit's word is refused too.
    const u2 = unit('everyday-a0-u2', [thanks], [
      { id: 'everyday-a0-u2-e1', type: 'choose_meaning', prompt: 'everyday-a0-u1-hello', options: ['Cảm ơn', 'Xin chào', 'Tạm biệt'], answer: 'Xin chào' },
    ]);
    expect(checkContent([u1, u2], ['original'])).toEqual([
      'everyday-a0-u1-e1: prompt "everyday-a0-u2-thanks" is not a word of this unit',
      'everyday-a0-u1-e2: answer must be the meaning of "Goodbye" ("Tạm biệt")',
      'everyday-a0-u2-e1: prompt "everyday-a0-u1-hello" is not a word of this unit',
    ]);
  });

  it('reports duplicate ids across units and sources not listed in SOURCES.md', () => {
    const u1 = unit('everyday-a0-u1', [hello], [], { source: 'tatoeba' });
    const u2 = unit('everyday-a0-u2', [{ ...thanks, id: 'everyday-a0-u1-hello', source: 'wordnet' }], []);
    expect(checkContent([u1, u2, u1], ['original', 'tatoeba']).sort()).toEqual(
      [
        'everyday-a0-u1: duplicate id',
        'everyday-a0-u1-hello: duplicate id',
        'everyday-a0-u1-hello: duplicate id',
        'everyday-a0-u1-hello: source "wordnet" is not listed in content/SOURCES.md',
      ].sort()
    );
  });

  describe('build_sentence with a time or place phrase at one end', () => {
    const station: Word = { id: 'everyday-a0-u1-station', en: 'Turn right at the station today every day in my house where are you from', vi: 'Thử' };
    type Extra = { accepted?: string[][]; fixedOrder?: string };
    const sentence = (id: string, answer: string[], extra: Extra = {}): Exercise => ({
      id: `everyday-a0-u1-${id}`,
      type: 'build_sentence',
      prompt: 'Thử',
      tiles: answer,
      answer,
      ...extra,
    });
    const check = (...exercises: Exercise[]) => checkContent([unit('everyday-a0-u1', [station], exercises)], ['original']);
    const movable = (id: string, text: string) =>
      `everyday-a0-u1-${id}: "${text}" has a time or place phrase at one end; accept the order with it moved to the other end, or set fixedOrder to the reason it cannot move`;

    it('reports a phrase at the end or the start whose moved order is not accepted', () => {
      expect(
        check(
          sentence('e1', ['Turn', 'right', 'at', 'the', 'station']),
          sentence('e2', ['In', 'my', 'house', 'turn', 'right']),
          sentence('e3', ['Turn', 'right', 'today']),
          sentence('e4', ['Turn', 'right', 'every', 'day'], { accepted: [['Turn', 'right', 'every', 'day']] })
        )
      ).toEqual([
        movable('e1', 'Turn right at the station'),
        movable('e2', 'In my house turn right'),
        movable('e3', 'Turn right today'),
        movable('e4', 'Turn right every day'),
      ]);
    });

    it('accepts the moved order in either case, or a reason the phrase cannot move', () => {
      expect(
        check(
          sentence('e1', ['Turn', 'right', 'at', 'the', 'station'], { accepted: [['at', 'the', 'station', 'Turn', 'right']] }),
          sentence('e2', ['In', 'my', 'house', 'turn', 'right'], { accepted: [['turn', 'right', 'In', 'my', 'house']] }),
          sentence('e3', ['Turn', 'right', 'at', 'the', 'station'], { fixedOrder: 'Thử: không đảo được.' })
        )
      ).toEqual([]);
    });

    it('does not take a preposition that ends a question for a phrase', () => {
      expect(check(sentence('e1', ['Where', 'are', 'you', 'from']))).toEqual([]);
    });
  });

  describe('listen_choose in a pronunciation unit (kind "pronunciation")', () => {
    const pairWords = ['cat', 'cap', 'seed', 'seat', 'bed', 'peace', 'peas', 'map', 'dog'].map(
      (en): Word => ({ id: `everyday-a1-u16-${en}`, en, vi: en, abstract: true })
    );
    let n = 0;
    const hear = (audio: string, options: string[], answer = audio): Exercise => {
      n += 1;
      return { id: `everyday-a1-u16-e${n}`, type: 'listen_choose', audio, options, answer };
    };
    const drill = (...exercises: Exercise[]) =>
      checkContent([unit('everyday-a1-u16', pairWords, exercises, { kind: 'pronunciation' })], ['original']);

    it('accepts each minimal pair heard once as either word, in any option order', () => {
      expect(drill(hear('cat', ['cat', 'cap']), hear('cap', ['cat', 'cap']), hear('peas', ['peace', 'peas']), hear('peace', ['peas', 'peace']))).toEqual([]);
    });

    it('reports a bad pair: three options, an answer that is not what is heard, spellings too far apart, a pair heard one way only', () => {
      n = 0;
      expect(
        drill(
          hear('cat', ['cat', 'cap', 'map']),
          hear('seed', ['seed', 'seat'], 'seat'),
          hear('bed', ['bed', 'dog']),
          hear('dog', ['dog', 'bed']),
          hear('dog', ['dog', 'Dog']),
          hear('seed', ['seat', 'seed']),
          hear('peas', ['peas', 'peace']),
        )
      ).toEqual([
        'everyday-a1-u16-e1: a pronunciation listen_choose offers exactly two options (a minimal pair), has 3',
        'everyday-a1-u16-e2: the answer must be the text heard, "seed"',
        'everyday-a1-u16-e3: "bed" and "dog" are not a minimal pair (their spellings must differ by 1 or 2 letters)',
        'everyday-a1-u16-e4: "dog" and "bed" are not a minimal pair (their spellings must differ by 1 or 2 letters)',
        'everyday-a1-u16-e5: "dog" and "Dog" are not a minimal pair (their spellings must differ by 1 or 2 letters)',
        'everyday-a1-u16: the pair "peace" / "peas" needs a listen_choose answered "peace" too',
      ]);
    });

    it('reports a minimal pair that a later pronunciation unit drills again, in any case or order', () => {
      const u17Words = ['price', 'prize', 'sip', 'zip'].map((en): Word => ({ id: `everyday-a1-u17-${en}`, en, vi: en, abstract: true }));
      const u16 = unit('everyday-a1-u16', pairWords, [hear('cat', ['cat', 'cap']), hear('cap', ['cap', 'cat'])], { kind: 'pronunciation' });
      const u17 = unit('everyday-a1-u17', u17Words, [
        { id: 'everyday-a1-u17-e1', type: 'listen_choose', audio: 'Cap', options: ['Cap', 'cat'], answer: 'Cap' },
        { id: 'everyday-a1-u17-e2', type: 'listen_choose', audio: 'cat', options: ['cat', 'Cap'], answer: 'cat' },
        { id: 'everyday-a1-u17-e3', type: 'listen_choose', audio: 'sip', options: ['sip', 'zip'], answer: 'sip' },
        { id: 'everyday-a1-u17-e4', type: 'listen_choose', audio: 'zip', options: ['sip', 'zip'], answer: 'zip' },
      ], { kind: 'pronunciation' });
      expect(checkContent([u16, u17], ['original'])).toEqual([
        'everyday-a1-u17: the pair "cap" / "cat" is already drilled in everyday-a1-u16; pick another pair',
      ]);
    });

    it('leaves listen_choose in other units alone', () => {
      const topic = unit('everyday-a1-u16', pairWords, [hear('cat', ['cat', 'dog', 'map'])]);
      expect(checkContent([topic], ['original'])).toEqual([]);
    });
  });
});

describe('picturesWithoutFile', () => {
  it('reports each unit and word whose picture slug has no file, and passes abstract words', () => {
    const cat: Word = { id: 'kids-a0-u1-cat', en: 'cat', vi: 'con mèo', picture: 'cat_face' };
    const dog: Word = { id: 'kids-a0-u1-dog', en: 'dog', vi: 'con chó', picture: 'dog_fase' };
    const hi: Word = { id: 'kids-a0-u1-hi', en: 'Hi', vi: 'Chào', abstract: true };
    const animals = unit('kids-a0-u1', [cat, dog, hi], [], { picture: 'paw_prints' });
    expect(picturesWithoutFile([animals], ['cat_face', 'dog_face'])).toEqual([
      'kids-a0-u1: picture "paw_prints" has no file in assets/pictures/ (run `npm run pictures`)',
      'kids-a0-u1-dog: picture "dog_fase" has no file in assets/pictures/ (run `npm run pictures`)',
    ]);
  });
});

describe('dialogues', () => {
  const talk = (id: string, lines: [string, string][]): Exercise => ({
    id,
    type: 'listen_dialogue',
    lines: lines.map(([en, vi], i) => ({ speaker: i % 2 ? 'B' : 'A', en, vi })),
    question: 'Họ nói gì?',
    options: ['Chào nhau', 'Cảm ơn nhau', 'Tạm biệt nhau'],
    answer: 'Chào nhau',
  });

  it('accepts a dialogue made of words taught in its unit or earlier, and names the unit lists', () => {
    const u1 = unit('everyday-a0-u1', [hello, bye], [talk('everyday-a0-u1-e1', [['Hello, Lan!', 'Chào Lan!'], ['Hello!', 'Chào!']])], {
      names: ['Lan'],
    });

    expect(checkContent([u1], ['original'])).toEqual([]);
  });

  it('reports a word of a dialogue line that is not taught yet', () => {
    const u1 = unit('everyday-a0-u1', [hello, bye], [talk('everyday-a0-u1-e1', [['Hello!', 'Chào!'], ['Goodbye, friend.', 'Tạm biệt bạn.']])]);

    expect(checkContent([u1], ['original'])).toEqual(['everyday-a0-u1-e1: "friend" is not taught in this unit or earlier']);
  });

  it('lists topic units with no dialogue to listen to; a pronunciation drill needs none', () => {
    const withTalk = unit('everyday-a0-u1', [hello, bye], [talk('everyday-a0-u1-e1', [['Hello!', 'Chào!'], ['Goodbye!', 'Tạm biệt!']])]);
    const without = unit('everyday-a0-u2', [thanks], []);
    const drill = unit('everyday-a1-u16', [], [], { kind: 'pronunciation' });

    expect(unitsWithoutDialogue([withTalk, without, drill])).toEqual(['everyday-a0-u2: needs at least one listen_dialogue']);
  });
});
