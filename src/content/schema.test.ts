import broken from './__fixtures__/broken-unit.json';
import { parseUnit } from './schema';

/** Greetings and phrases have no fitting picture, so the test words are abstract. */
const word = (id: string, en: string, vi: string) => ({ id: `everyday-a0-u9-${id}`, en, vi, abstract: true });

/** A small unit that satisfies every rule; tests break one thing at a time. */
function validUnit() {
  return {
    id: 'everyday-a0-u9',
    track: 'everyday',
    level: 'a0',
    number: 9,
    title: 'Thử',
    picture: 'waving_hand',
    goals: ['Có thể chào hỏi'],
    source: 'original',
    names: ['Lan'],
    words: [
      { ...word('hello', 'Hello', 'Xin chào'), example: { en: 'Hello, Lan!', vi: 'Chào Lan!' } },
      word('goodbye', 'Goodbye', 'Tạm biệt'),
      word('thanks', 'Thank you', 'Cảm ơn'),
      word('fine', "I'm fine", 'Tôi khỏe'),
      { ...word('name', 'My name is ...', 'Tên tôi là ...'), audio: 'My name is' },
      word('how', 'How are you?', 'Bạn khỏe không?'),
    ],
    exercises: [
      { id: 'everyday-a0-u9-e01', type: 'choose_meaning', prompt: 'everyday-a0-u9-hello', options: ['Xin chào', 'Tạm biệt', 'Cảm ơn'], answer: 'Xin chào' },
      { id: 'everyday-a0-u9-e02', type: 'choose_english', prompt: 'Tạm biệt', options: ['Hello', 'Goodbye', 'Thank you'], answer: 'Goodbye' },
      { id: 'everyday-a0-u9-e03', type: 'listen_choose', audio: 'Thank you', options: ['Hello', 'Goodbye', 'Thank you'], answer: 'Thank you' },
      { id: 'everyday-a0-u9-e04', type: 'build_sentence', prompt: 'Tên tôi là Lan.', tiles: ['My', 'name', 'is', 'Lan', 'you'], answer: ['My', 'name', 'is', 'Lan'] },
      { id: 'everyday-a0-u9-e05', type: 'type_answer', prompt: 'Cảm ơn', answer: 'Thank you', accepted: ['Thanks'], hint_vi: 'Hai từ' },
      { id: 'everyday-a0-u9-e06', type: 'choose_meaning', prompt: 'everyday-a0-u9-goodbye', options: ['Xin chào', 'Tạm biệt', 'Cảm ơn'], answer: 'Tạm biệt' },
      { id: 'everyday-a0-u9-e07', type: 'choose_english', prompt: 'Tôi khỏe', options: ["I'm fine", 'Goodbye', 'Hello'], answer: "I'm fine" },
      { id: 'everyday-a0-u9-e08', type: 'listen_choose', audio: 'How are you?', options: ['How are you?', 'Goodbye', 'Hello', 'Thank you'], answer: 'How are you?' },
      { id: 'everyday-a0-u9-e09', type: 'speak', text: 'Hello, Lan!', vi: 'Chào Lan!' },
      { id: 'everyday-a0-u9-e10', type: 'speak', text: "I'm fine, thank you.", vi: 'Tôi khỏe, cảm ơn.' },
    ],
  };
}

/** The valid unit with other accepted orders on its build_sentence "My name is Lan". */
function withAccepted(accepted: string[][]) {
  const unit = validUnit();
  return { ...unit, exercises: unit.exercises.map((e, i) => (i === 3 ? { ...e, accepted } : e)) };
}

describe('parseUnit', () => {
  it('returns the typed unit when it follows every rule', () => {
    const result = parseUnit(validUnit());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.unit.id).toBe('everyday-a0-u9');
    expect(result.unit.picture).toBe('waving_hand');
    expect(result.unit.words[4].audio).toBe('My name is');
    expect(result.unit.exercises[3]).toMatchObject({ type: 'build_sentence', answer: ['My', 'name', 'is', 'Lan'] });
  });

  it('reports every broken rule in the broken fixture, each with where it is', () => {
    const result = parseUnit(broken);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect([...result.errors].sort()).toEqual(
      [
        'everyday-a0-u1: id must be "everyday-a0-u2" (track-level-u<number>)',
        'everyday-a0-u1: needs at least 6 words, has 3',
        'everyday-a0-u1: needs at least 10 exercises, has 7',
        'everyday-a0-u1: needs at least 2 speak items, has 0',
        'everyday-a0-u1.title: missing or empty',
        'everyday-a0-u1.picture: missing or empty',
        'everyday-a0-u1.colour: unknown field',
        'everyday-a0-u1-hello.vi: missing or empty',
        'everyday-a0-u1-bye.example.vi: missing or empty',
        'other-x1: id must start with "everyday-a0-u1-"',
        'everyday-a0-u1-e01: answer "Cảm ơn" is not among the options',
        'everyday-a0-u1-e02.options: needs 3 to 4 items, has 2',
        'everyday-a0-u1-e03: options repeat "Hello"',
        'everyday-a0-u1-e04.type: must be one of choose_meaning, choose_english, listen_choose, build_sentence, type_answer, speak, listen_dialogue',
        'everyday-a0-u1-e05: answer tile "Lan" is not among the tiles',
        'everyday-a0-u1-e06: at most 2 distractor tiles, has 3',
        'everyday-a0-u1-e07.audio: missing or empty',
      ].sort()
    );
  });

  it('keeps alternative build_sentence orders, each made of the tiles', () => {
    const result = parseUnit(withAccepted([['Lan', 'is', 'My', 'name']]));
    expect(result.ok ? result.unit.exercises[3] : result.errors).toMatchObject({
      accepted: [['Lan', 'is', 'My', 'name']],
    });
  });

  it('reports an alternative build_sentence order that uses a tile not among the tiles', () => {
    const result = parseUnit(withAccepted([['Lan', 'is', 'my', 'name']]));
    expect(result.ok ? [] : result.errors).toEqual(['everyday-a0-u9-e04: accepted tile "my" is not among the tiles']);
  });

  it('keeps the reason a build_sentence order is fixed, and reports an empty one', () => {
    const unit = validUnit();
    const withFixedOrder = (fixedOrder: string) => ({
      ...unit,
      exercises: unit.exercises.map((e, i) => (i === 3 ? { ...e, fixedOrder } : e)),
    });
    const kept = parseUnit(withFixedOrder('“Lan” không đứng đầu câu được.'));
    expect(kept.ok ? kept.unit.exercises[3] : kept.errors).toMatchObject({ fixedOrder: '“Lan” không đứng đầu câu được.' });
    const empty = parseUnit(withFixedOrder(' '));
    expect(empty.ok ? [] : empty.errors).toEqual(['everyday-a0-u9-e04.fixedOrder: missing or empty']);
  });

  it('reads a speak item: the English to say and its Vietnamese meaning', () => {
    const unit = validUnit();
    const speak = { id: 'everyday-a0-u9-e11', type: 'speak', text: "I'm fine, thank you.", vi: 'Tôi khỏe, cảm ơn bạn.' };
    const result = parseUnit({ ...unit, exercises: [...unit.exercises, speak] });
    expect(result.ok ? result.unit.exercises[10] : result.errors).toEqual(speak);
  });

  it('reports a speak item without its English or its Vietnamese meaning', () => {
    const unit = validUnit();
    const speak = { id: 'everyday-a0-u9-e11', type: 'speak', text: ' ', answer: 'Hello' };
    const result = parseUnit({ ...unit, exercises: [...unit.exercises, speak] });
    expect(result.ok ? [] : [...result.errors].sort()).toEqual([
      'everyday-a0-u9.exercises.10.answer: unknown field',
      'everyday-a0-u9-e11.text: missing or empty',
      'everyday-a0-u9-e11.vi: missing or empty',
    ].sort());
  });

  describe('a dialogue to listen to (listen_dialogue)', () => {
    const dialogue = {
      id: 'everyday-a0-u9-e11',
      type: 'listen_dialogue',
      lines: [
        { speaker: 'A', en: 'Hello, Lan! How are you?', vi: 'Chào Lan! Lan khỏe không?' },
        { speaker: 'B', en: "I'm fine, thank you.", vi: 'Mình khỏe, cảm ơn.' },
      ],
      question: 'Lan trả lời thế nào?',
      options: ['Lan khỏe', 'Lan mệt', 'Lan đói'],
      answer: 'Lan khỏe',
    };
    const withDialogue = (changed: Record<string, unknown>) => {
      const unit = validUnit();
      return parseUnit({ ...unit, exercises: [...unit.exercises, { ...dialogue, ...changed }] });
    };

    it('reads its lines, each said by A or B with its Vietnamese meaning, the question and the options', () => {
      const result = withDialogue({});

      if (!result.ok) throw new Error(result.errors.join('\n'));
      expect(result.unit.exercises.at(-1)).toEqual(dialogue);
    });

    it('needs 2 to 6 lines, said by both speakers, never the same one twice in a row', () => {
      const line = dialogue.lines[0];
      expect(withDialogue({ lines: [line] })).toEqual({
        ok: false,
        errors: ['everyday-a0-u9-e11.lines: needs 2 to 6 lines, has 1'],
      });
      expect(withDialogue({ lines: Array.from({ length: 7 }, (_, i) => ({ ...line, speaker: i % 2 ? 'B' : 'A' })) })).toEqual({
        ok: false,
        errors: ['everyday-a0-u9-e11.lines: needs 2 to 6 lines, has 7'],
      });
      expect(withDialogue({ lines: [line, { ...dialogue.lines[1], speaker: 'A' }] })).toEqual({
        ok: false,
        errors: ['everyday-a0-u9-e11.lines.1: A speaks twice in a row; a dialogue takes turns'],
      });
      // A opens, so each line's voice follows from its place (A female, B male).
      expect(withDialogue({ lines: [{ ...dialogue.lines[1] }, { ...line }] })).toEqual({
        ok: false,
        errors: ['everyday-a0-u9-e11.lines.0: a dialogue starts with A'],
      });
    });

    it('reports a line without its speaker, its English or its Vietnamese meaning', () => {
      const result = withDialogue({ lines: [{ speaker: 'C', en: ' ', vi: 'x' }, { speaker: 'B', en: 'Hi', note: 'x' }] });

      expect(result).toEqual({
        ok: false,
        errors: [
          'everyday-a0-u9-e11.lines.0.speaker: must be one of A, B',
          'everyday-a0-u9-e11.lines.0.en: missing or empty',
          'everyday-a0-u9-e11.lines.1.note: unknown field',
          'everyday-a0-u9-e11.lines.1.vi: missing or empty',
        ],
      });
    });

    it('needs 3 or 4 options with the answer among them, and a question', () => {
      expect(withDialogue({ options: ['Lan khỏe', 'Lan mệt'], question: '' })).toEqual({
        ok: false,
        errors: [
          'everyday-a0-u9-e11.question: missing or empty',
          'everyday-a0-u9-e11.options: needs 3 to 4 items, has 2',
        ],
      });
      expect(withDialogue({ answer: 'Lan buồn' }).ok).toBe(false);
    });
  });

  it('reports a unit with fewer than 2 speak items', () => {
    const unit = validUnit();
    const oneSpeak = unit.exercises.map((e, i) =>
      i === 9 ? { id: e.id, type: 'type_answer', prompt: 'Xin chào', answer: 'Hello' } : e
    );
    const result = parseUnit({ ...unit, exercises: oneSpeak });
    expect(result.ok ? [] : result.errors).toEqual(['everyday-a0-u9: needs at least 2 speak items, has 1']);
  });

  it('requires a Vietnamese usage note from A1 up', () => {
    const unit = { ...validUnit(), id: 'everyday-a1-u9', level: 'a1' };
    const result = parseUnit(unit);
    expect(result.ok ? [] : result.errors).toContain('everyday-a1-u9.note_vi: missing or empty');
  });

  it('keeps the picture of a word, and that a word is abstract', () => {
    const unit = validUnit();
    const { abstract: _, ...hello } = unit.words[0];
    const result = parseUnit({ ...unit, words: [{ ...hello, picture: 'waving_hand' }, ...unit.words.slice(1)] });
    expect(result.ok ? result.unit.words.slice(0, 2) : result.errors).toMatchObject([
      { id: 'everyday-a0-u9-hello', picture: 'waving_hand' },
      { id: 'everyday-a0-u9-goodbye', abstract: true },
    ]);
  });

  it('requires every word, in every track, to have a picture or say it is abstract', () => {
    const unit = validUnit();
    const { abstract: _, ...hello } = unit.words[0];
    const words = [
      hello,
      { ...unit.words[1], abstract: false },
      { ...unit.words[2], picture: 'folded_hands' },
      { ...unit.words[3], picture: ' ', abstract: undefined },
      ...unit.words.slice(4),
    ];
    const result = parseUnit({ ...unit, words });
    expect(result.ok ? [] : [...result.errors].sort()).toEqual([
      'everyday-a0-u9-fine.picture: missing or empty',
      'everyday-a0-u9-goodbye.abstract: must be true, or leave it out and give a picture',
      'everyday-a0-u9-hello: needs a picture, or "abstract": true when nothing can picture it',
      'everyday-a0-u9-thanks: has a picture, so it is not abstract',
    ]);
  });

  it('requires a picture of the unit itself, which shows it in lists even when every word is abstract', () => {
    const { picture: _, ...unit } = validUnit();
    expect(parseUnit(unit)).toEqual({ ok: false, errors: ['everyday-a0-u9.picture: missing or empty'] });
    expect(parseUnit({ ...unit, picture: ' ' })).toEqual({ ok: false, errors: ['everyday-a0-u9.picture: missing or empty'] });
  });

  describe('a pronunciation unit (kind "pronunciation")', () => {
    /** The valid unit with its first listen_choose offering only "Hello" and "Goodbye". */
    function withTwoOptions(extra: Record<string, unknown>) {
      const unit = validUnit();
      const exercises = unit.exercises.map((e, i) => (i === 2 ? { ...e, audio: 'Hello', options: ['Hello', 'Goodbye'], answer: 'Hello' } : e));
      return { ...unit, ...extra, exercises };
    }

    it('keeps the kind, and lets a listen_choose offer two options (a minimal pair)', () => {
      const result = parseUnit(withTwoOptions({ kind: 'pronunciation' }));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.unit.kind).toBe('pronunciation');
      expect(result.unit.exercises[2]).toMatchObject({ type: 'listen_choose', options: ['Hello', 'Goodbye'] });
    });

    it('still needs 3 or 4 options in a listen_choose of any other unit, and knows no other kind', () => {
      expect(parseUnit(withTwoOptions({}))).toEqual({
        ok: false,
        errors: ['everyday-a0-u9-e03.options: needs 3 to 4 items, has 2'],
      });
      expect(parseUnit({ ...validUnit(), kind: 'grammar' })).toEqual({
        ok: false,
        errors: ['everyday-a0-u9.kind: must be one of pronunciation'],
      });
    });
  });
});
