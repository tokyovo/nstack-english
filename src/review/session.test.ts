import { join } from 'node:path';

import type { Unit } from '@/content';
import { readUnits } from '@/content/files';
import { emptyProgress, type Progress } from '@/progress/schema';
import { phraseTiles, reviewSession } from '@/review/session';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

type WordSpec = [en: string, vi: string];

function unit(id: string, words: WordSpec[]): Unit {
  const [track] = id.split('-');
  return {
    id,
    track: track === 'kids' || track === 'work' ? track : 'everyday',
    level: 'a0',
    number: Number(id.slice(id.lastIndexOf('u') + 1)),
    title: id,
    picture: 'open_book',
    goals: [],
    source: 'original',
    words: words.map(([en, vi]) => ({ id: `${id}-${en.toLowerCase().replace(/ /g, '-')}`, en, vi })),
    exercises: [],
  };
}

const COMPLETED = '2026-11-27T08:00:00.000Z';
const aDayLater = new Date(Date.parse(COMPLETED) + DAY);

function completed(...unitIds: string[]): Progress {
  const progress = emptyProgress('local');
  for (const unitId of unitIds) {
    progress.lessons[unitId] = {
      firstCompletedAt: COMPLETED,
      lastCompletedAt: COMPLETED,
      bestCorrect: 10,
      total: 10,
      timesCompleted: 1,
    };
  }
  return progress;
}

const greetings = unit('everyday-a0-u1', [
  ['Hello', 'Xin chào'],
  ['Goodbye', 'Tạm biệt'],
  ['Thank you', 'Cảm ơn'],
  ['Sorry', 'Xin lỗi'],
  ['Yes', 'Vâng'],
  ['No', 'Không'],
]);
const numbers = unit('everyday-a0-u2', [
  ['One', 'Một'],
  ['Two', 'Hai'],
]);
const animals = unit('kids-a0-u1', [
  ['Cat', 'Con mèo'],
  ['Dog', 'Con chó'],
  ['Bird', 'Con chim'],
]);

/** Always picks the first choice, so shuffles are predictable. */
const first = () => 0;

describe('review session', () => {
  it('is empty when no word is due', () => {
    expect(reviewSession(completed('everyday-a0-u1'), [greetings], new Date(COMPLETED), first)).toEqual([]);
  });

  it('asks about each due word once, the longest-waiting first, as choose_meaning, listen_choose, type_answer in turn', () => {
    const session = reviewSession(completed('everyday-a0-u1'), [greetings], aDayLater, first);

    expect(session.map((item) => [item.itemId, item.exercise.type])).toEqual([
      ['everyday-a0-u1-hello', 'choose_meaning'],
      ['everyday-a0-u1-goodbye', 'listen_choose'],
      ['everyday-a0-u1-thank-you', 'type_answer'],
      ['everyday-a0-u1-sorry', 'choose_meaning'],
      ['everyday-a0-u1-yes', 'listen_choose'],
      ['everyday-a0-u1-no', 'type_answer'],
    ]);
  });

  it('stops at 20 words', () => {
    const many = unit(
      'everyday-a0-u3',
      Array.from({ length: 25 }, (_, i): WordSpec => [`Word${i}`, `Từ ${i}`])
    );

    const session = reviewSession(completed('everyday-a0-u3'), [many], aDayLater, first);

    expect(session).toHaveLength(20);
    expect(session[19].itemId).toBe('everyday-a0-u3-word19');
  });

  it('builds each exercise from the word: its meaning, its sound, its spelling', () => {
    const [meaning, listen, typed] = reviewSession(completed('everyday-a0-u1'), [greetings], aDayLater, first);

    expect(meaning.exercise).toMatchObject({
      type: 'choose_meaning',
      prompt: 'everyday-a0-u1-hello',
      answer: 'Xin chào',
    });
    expect(listen.exercise).toMatchObject({ type: 'listen_choose', audio: 'Goodbye', answer: 'Goodbye' });
    expect(typed.exercise).toEqual({
      id: 'everyday-a0-u1-thank-you',
      type: 'type_answer',
      prompt: 'Cảm ơn',
      answer: 'Thank you',
    });
  });

  it('offers up to 4 different options, the answer among them, the others from learned words of the same track', () => {
    const progress = completed('everyday-a0-u1', 'kids-a0-u1');
    const session = reviewSession(progress, [greetings, numbers, animals], aDayLater, Math.random);
    // Never a word of another track, nor of a unit not yet finished (everyday u2).
    const learned = {
      everyday: { choose_meaning: greetings.words.map((w) => w.vi), listen_choose: greetings.words.map((w) => w.en) },
      kids: { choose_meaning: animals.words.map((w) => w.vi), listen_choose: animals.words.map((w) => w.en) },
    };
    expect(session).toHaveLength(9);

    for (const { itemId, exercise } of session) {
      if (exercise.type === 'type_answer') continue;
      if (exercise.type !== 'choose_meaning' && exercise.type !== 'listen_choose') throw new Error(exercise.type);
      const track = itemId.startsWith('kids') ? 'kids' : 'everyday';
      const options = new Set(exercise.options);
      // Kids has learned only 3 words, so it offers all 3.
      expect(options.size).toBe(track === 'kids' ? 3 : 4);
      expect(options).toContain(exercise.answer);
      for (const option of options) expect(learned[track][exercise.type]).toContain(option);
    }
  });

  it('asks for the spelling when the track has too few learned words to offer a choice', () => {
    const lone = unit('work-a0-u1', [['Office', 'Văn phòng']]);

    const session = reviewSession(completed('work-a0-u1'), [lone], aDayLater, first);

    expect(session.map((item) => item.exercise.type)).toEqual(['type_answer']);
  });

  it('asks no word aloud unless the device can hear speech', () => {
    const session = reviewSession(completed('everyday-a0-u1'), [greetings], aDayLater, first);

    expect(session.some((item) => item.exercise.type === 'speak')).toBe(false);
  });

  it('asks the longest due phrase aloud, once per session, when the device can hear speech', () => {
    const session = reviewSession(completed('everyday-a0-u1'), [greetings], aDayLater, first, { speak: true });

    expect(session.map((item) => [item.itemId, item.exercise.type])).toEqual([
      ['everyday-a0-u1-hello', 'choose_meaning'],
      ['everyday-a0-u1-goodbye', 'listen_choose'],
      ['everyday-a0-u1-thank-you', 'speak'],
      ['everyday-a0-u1-sorry', 'choose_meaning'],
      ['everyday-a0-u1-yes', 'listen_choose'],
      ['everyday-a0-u1-no', 'type_answer'],
    ]);
    expect(session[2].exercise).toEqual({
      id: 'everyday-a0-u1-thank-you',
      type: 'speak',
      text: 'Thank you',
      vi: 'Cảm ơn',
    });
  });

  it('asks the only due word aloud when it is the whole session', () => {
    const lone = unit('work-a0-u1', [['Office', 'Văn phòng']]);

    const session = reviewSession(completed('work-a0-u1'), [lone], aDayLater, first, { speak: true });

    expect(session.map((item) => item.exercise.type)).toEqual(['speak']);
  });

  it('puts the answer where the random number says', () => {
    const progress = completed('everyday-a0-u1');
    const [atStart] = reviewSession(progress, [greetings], aDayLater, () => 0);
    const [atEnd] = reviewSession(progress, [greetings], aDayLater, () => 0.99);

    if (atStart.exercise.type !== 'choose_meaning' || atEnd.exercise.type !== 'choose_meaning') throw new Error();
    expect(atStart.exercise.options[0]).toBe('Xin chào');
    expect(atEnd.exercise.options[3]).toBe('Xin chào');
  });

  // A template such as "My name is ..." is not a sentence anyone can type or say as written.
  const templates = unit('work-a0-u2', [
    ["I'm a ... / I'm an ...", 'Tôi là (một) ...'],
    ['My name is ...', 'Tên tôi là ...'],
    ['Where is the ...?', '... ở đâu?'],
    ['Nice to meet you', 'Rất vui được gặp bạn'],
    ['Hi', 'Chào'],
    ['Job', 'Nghề'],
  ]);

  it('never asks a template to be typed or said, only recognised by meaning or sound', () => {
    const session = reviewSession(completed('work-a0-u2'), [templates], aDayLater, first, { speak: true });

    expect(session.map((item) => [item.itemId, item.exercise.type])).toEqual([
      ["work-a0-u2-i'm-a-...-/-i'm-an-...", 'choose_meaning'],
      ['work-a0-u2-my-name-is-...', 'listen_choose'],
      ['work-a0-u2-where-is-the-...?', 'choose_meaning'],
      ['work-a0-u2-nice-to-meet-you', 'speak'],
      ['work-a0-u2-hi', 'listen_choose'],
      ['work-a0-u2-job', 'type_answer'],
    ]);
  });

  it('asks nothing aloud when every due word is a template', () => {
    const onlyTemplates = unit('work-a0-u2', [
      ['My name is ...', 'Tên tôi là ...'],
      ['Where is the ...?', '... ở đâu?'],
    ]);

    const session = reviewSession(completed('work-a0-u2'), [onlyTemplates], aDayLater, first, { speak: true });

    expect(session.map((item) => item.exercise.type)).toEqual(['choose_meaning', 'listen_choose']);
  });

  it('asks a lone template by its meaning, even with no other word to choose from', () => {
    const lone = unit('work-a0-u3', [['Where is the ...?', '... ở đâu?']]);

    const [item] = reviewSession(completed('work-a0-u3'), [lone], aDayLater, first, { speak: true });

    expect(item.exercise).toEqual({
      id: 'work-a0-u3-where-is-the-...?',
      type: 'choose_meaning',
      prompt: 'work-a0-u3-where-is-the-...?',
      options: ['... ở đâu?'],
      answer: '... ở đâu?',
    });
  });

  it.each(readUnits(join(__dirname, '../../content')).map((u) => [u.id, u] as const))(
    'in %s, asks to type or say only complete English, never a template with "..."',
    (_id, real) => {
      const asked = [false, true].flatMap((speak) =>
        reviewSession(completed(real.id), [real], aDayLater, Math.random, { speak }).flatMap(({ exercise }) =>
          exercise.type === 'type_answer' ? [exercise.answer] : exercise.type === 'speak' ? [exercise.text] : []
        )
      );

      expect(asked.length).toBeGreaterThan(0);
      expect(asked.filter((text) => text.includes('...'))).toEqual([]);
    }
  );
});

describe('review session: phrases and sentences', () => {
  const cafe: Unit = {
    ...unit('everyday-a0-u5', [
      ['Coffee', 'Cà phê'],
      ['Tea', 'Trà'],
      ['Water', 'Nước'],
    ]),
    exercises: [
      {
        id: 'everyday-a0-u5-e04',
        type: 'build_sentence',
        prompt: 'Tôi thích trà.',
        tiles: ['tea', 'I', 'like', 'coffee'],
        answer: ['I', 'like', 'tea'],
        accepted: [['tea', 'I', 'like']],
      },
    ],
  };
  cafe.words[0] = { ...cafe.words[0], example: { en: 'A coffee, please.', vi: 'Cho tôi một cà phê.' } };
  cafe.words[1] = { ...cafe.words[1], example: { en: 'I really like green tea.', vi: 'Tôi rất thích trà xanh.' } };
  cafe.words[2] = { ...cafe.words[2], example: { en: 'Water, please.', vi: 'Cho tôi nước.' } };

  /** Each word answered right twice, so it is in box 3 and its phrase has come into review. */
  function phrasesLearned(): Progress {
    const progress = completed('everyday-a0-u5');
    const right = (days: number) => ({ at: new Date(Date.parse(COMPLETED) + days * DAY).toISOString(), correct: true });
    for (const word of cafe.words) progress.answers[word.id] = [right(0.5), right(0.6)];
    // The sentence is answered so it is not due at the same time.
    progress.answers['everyday-a0-u5-e04#sentence'] = [right(0.6)];
    return progress;
  }
  const phrasesDue = new Date(Date.parse(COMPLETED) + 0.6 * DAY + 10 * MINUTE);

  it('splits a phrase into tiles without commas and final punctuation', () => {
    expect(phraseTiles('A coffee, please.')).toEqual(['A', 'coffee', 'please']);
    expect(phraseTiles("I'm fine,  thank you!")).toEqual(["I'm", 'fine', 'thank', 'you']);
  });

  it('asks the due phrases in turn as build_sentence, listen_choose and choose_english', () => {
    const session = reviewSession(phrasesLearned(), [cafe], phrasesDue, first);

    expect(session.map((item) => [item.itemId, item.exercise.type])).toEqual([
      ['everyday-a0-u5-coffee#example', 'build_sentence'],
      ['everyday-a0-u5-tea#example', 'listen_choose'],
      ['everyday-a0-u5-water#example', 'choose_english'],
    ]);
    expect(session[0].exercise).toMatchObject({ prompt: 'Cho tôi một cà phê.', answer: ['A', 'coffee', 'please'] });
    expect(session[1].exercise).toMatchObject({ audio: 'I really like green tea.', answer: 'I really like green tea.' });
    expect(session[2].exercise).toMatchObject({ prompt: 'Cho tôi nước.', answer: 'Water, please.' });
  });

  it('offers other learned phrases of the track as options, the answer among them', () => {
    const [, listen, choose] = reviewSession(phrasesLearned(), [cafe], phrasesDue, Math.random);
    const phrases = cafe.words.map((word) => word.example?.en);

    for (const { exercise } of [listen, choose]) {
      if (exercise.type !== 'listen_choose' && exercise.type !== 'choose_english') throw new Error(exercise.type);
      expect(new Set(exercise.options).size).toBe(3);
      for (const option of exercise.options) expect(phrases).toContain(option);
    }
  });

  it('builds the tiles of a phrase in an order that is not already the answer', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const [build] = reviewSession(phrasesLearned(), [cafe], phrasesDue, () => (seed % 10) / 10);
      if (build.exercise.type !== 'build_sentence') throw new Error(build.exercise.type);
      expect([...build.exercise.tiles].sort()).toEqual([...build.exercise.answer].sort());
      expect(build.exercise.tiles).not.toEqual(build.exercise.answer);
    }
  });

  it('a phrase that is the only one learned is built, since there is nothing to choose from', () => {
    const progress = phrasesLearned();
    delete progress.answers['everyday-a0-u5-coffee'];
    delete progress.answers['everyday-a0-u5-water'];

    const session = reviewSession(progress, [cafe], phrasesDue, first);
    const phrase = session.find((item) => item.itemId === 'everyday-a0-u5-tea#example');

    expect(phrase?.exercise).toMatchObject({ type: 'build_sentence', answer: ['I', 'really', 'like', 'green', 'tea'] });
  });

  it('asks a due sentence as its build_sentence exercise again, its tiles reshuffled', () => {
    const [item] = reviewSession(completed('everyday-a0-u5'), [cafe], aDayLater, () => 0.99).filter(
      (entry) => entry.itemId === 'everyday-a0-u5-e04#sentence'
    );

    expect(item.exercise).toMatchObject({
      id: 'everyday-a0-u5-e04#sentence',
      type: 'build_sentence',
      prompt: 'Tôi thích trà.',
      answer: ['I', 'like', 'tea'],
      accepted: [['tea', 'I', 'like']],
    });
    if (item.exercise.type !== 'build_sentence') throw new Error();
    expect([...item.exercise.tiles].sort()).toEqual(['I', 'coffee', 'like', 'tea']);
  });

  it('gives each item its box now, for the review to save the box the answer leads to', () => {
    const session = reviewSession(phrasesLearned(), [cafe], new Date(Date.parse(COMPLETED) + 30 * DAY), first);

    expect(Object.fromEntries(session.map((item) => [item.itemId, item.box]))).toEqual({
      'everyday-a0-u5-coffee': 3,
      'everyday-a0-u5-tea': 3,
      'everyday-a0-u5-water': 3,
      'everyday-a0-u5-e04#sentence': 2,
      'everyday-a0-u5-coffee#example': 1,
      'everyday-a0-u5-tea#example': 1,
      'everyday-a0-u5-water#example': 1,
    });
  });

  it('asks the longest phrase aloud, as said in its example, when the device can hear speech', () => {
    const session = reviewSession(phrasesLearned(), [cafe], phrasesDue, first, { speak: true });

    expect(session[1].exercise).toEqual({
      id: 'everyday-a0-u5-tea#example',
      type: 'speak',
      text: 'I really like green tea.',
      vi: 'Tôi rất thích trà xanh.',
    });
    expect(session.filter((item) => item.exercise.type === 'speak')).toHaveLength(1);
  });

  it('ranks what is said aloud by the text spoken, not the text shown', () => {
    const shown = unit('work-a0-u4', [
      ['Hi', 'Chào'],
      ['OK', 'Được'],
    ]);
    shown.words[0] = { ...shown.words[0], audio: 'Hi there, everyone' };

    const session = reviewSession(completed('work-a0-u4'), [shown], aDayLater, first, { speak: true });

    expect(session[0].exercise).toMatchObject({ type: 'speak', text: 'Hi there, everyone' });
  });

  it('never offers a phrase that reads and sounds as the answer does, only its punctuation differing', () => {
    const counting: Unit = { ...unit('everyday-a0-u6', [
      ['Nine', 'Chín'],
      ['Ten', 'Mười'],
      ['Seven', 'Bảy'],
      ['Six', 'Sáu'],
    ]) };
    const examples = ['Eight, nine, ten.', 'Eight, nine, ten!', 'Seven, eight, nine.', 'Six, seven, eight.'];
    counting.words = counting.words.map((word, i) => ({ ...word, example: { en: examples[i], vi: examples[i] } }));
    const progress = completed('everyday-a0-u6');
    const right = (days: number) => ({ at: new Date(Date.parse(COMPLETED) + days * DAY).toISOString(), correct: true });
    for (const word of counting.words) progress.answers[word.id] = [right(0.5), right(0.6)];

    for (const pickAt of [0, 0.3, 0.6, 0.9]) {
      const session = reviewSession(progress, [counting], phrasesDue, () => pickAt);
      for (const { exercise } of session) {
        if (exercise.type !== 'listen_choose' && exercise.type !== 'choose_english') continue;
        const normal = (text: string) => text.replace(/[.!?]$/, '');
        const same = exercise.options.filter((option) => normal(option) === normal(exercise.answer));
        expect(same).toEqual([exercise.answer]);
      }
    }
  });
});
