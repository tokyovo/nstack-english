// A learner completes everyday A0 u1 on web, reloads, and sees it completed.
// Runs against the served web export (`npx expo export --platform web`); baseURL comes from the config.
import { expect, test, type Page } from '@playwright/test';

import { audioKey } from '../src/audio/key.ts';
import type { Exercise } from '../src/content/schema';
import {
  button,
  collectErrors,
  expectNoSeriousAxeViolations,
  expectSound,
  listen,
  loadUnit,
  rightHeading,
  watchPlayback,
  withoutSpeech,
  withoutSpeechRecognition,
} from './learner.ts';

const unit = loadUnit('everyday/a0/u1.json');

/** The English being taught is marked lang="en", so screen readers pronounce it as English on a vi page. */
async function expectEnglish(page: Page, text: string) {
  await expect(page.getByText(text, { exact: true }).first()).toHaveAttribute('lang', 'en');
}

/** Checks that the English on screen is marked as English and the Vietnamese is not. */
async function expectLanguagesMarked(page: Page, exercise: Exercise) {
  switch (exercise.type) {
    case 'choose_meaning':
      await expect(page.getByText(exercise.options[0], { exact: true })).not.toHaveAttribute('lang', 'en');
      return;
    case 'choose_english':
    case 'listen_choose':
      for (const option of exercise.options) await expectEnglish(page, option);
      return;
    case 'build_sentence':
      for (const tile of exercise.tiles) await expectEnglish(page, tile);
      return;
    case 'speak':
      await expectEnglish(page, exercise.text);
      await expect(page.getByText(exercise.vi, { exact: true })).not.toHaveAttribute('lang', 'en');
      return;
    case 'listen_dialogue':
      // The question and its answers are Vietnamese; the lines are heard, not shown.
      await expect(page.getByText(exercise.question, { exact: true })).not.toHaveAttribute('lang', 'en');
      for (const option of exercise.options) await expect(page.getByText(option, { exact: true })).not.toHaveAttribute('lang', 'en');
      return;
    case 'type_answer':
  }
}

/** Gives the page a browser voice list, as a browser with or without English voices has. */
async function fakeVoices(page: Page, languages: string[]) {
  await page.addInitScript((langs) => {
    const voices = langs.map((lang) => ({ lang, name: lang, voiceURI: lang, localService: true, default: false }));
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    window.speechSynthesis.getVoices = () => voices as unknown as SpeechSynthesisVoice[];
    window.speechSynthesis.speak = (utterance) => void spoken.push(utterance.text);
  }, languages);
}

function spoken(page: Page) {
  return page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);
}

/** Answers right with the keyboard where the exercise allows it, so touch and keys are both used. */
async function answerRight(page: Page, exercise: Exercise) {
  switch (exercise.type) {
    case 'choose_meaning':
    case 'choose_english':
    case 'listen_choose':
    case 'listen_dialogue': {
      const option = button(page, exercise.answer);
      await option.focus();
      await page.keyboard.press('Enter');
      return;
    }
    case 'build_sentence':
      for (const tile of exercise.answer) await button(page, tile).first().click();
      await button(page, 'Kiểm tra').click();
      return;
    case 'type_answer': {
      const input = page.getByLabel('Câu trả lời bằng tiếng Anh');
      await input.fill(` ${exercise.answer.toLowerCase()}. `);
      await input.press('Enter');
      return;
    }
    case 'speak':
      // Without speech recognition the learner says it aloud and marks themselves.
      await button(page, 'Tôi nói được rồi').click();
  }
}

/** Plays the lesson up to its first speak exercise, answering everything before it right. */
async function playToSpeak(page: Page): Promise<Extract<Exercise, { type: 'speak' }>> {
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  for (const exercise of unit.exercises) {
    if (exercise.type === 'speak') return exercise;
    await answerRight(page, exercise);
    await button(page, 'Tiếp tục').click();
  }
  throw new Error(`${unit.id} has no speak exercise`);
}

test('a learner completes everyday A0 u1, reloads, and sees it completed', async ({ page }) => {
  const errors = collectErrors(page);
  await withoutSpeechRecognition(page);
  // A browser with no voices, like headless or Linux Chromium: "Nghe" plays the generated recordings.
  await fakeVoices(page, []);

  await page.goto(`/lesson/${unit.id}`);
  await expect(page.getByRole('heading', { name: unit.title, level: 1 })).toBeVisible();
  await expect(page.getByText('Bạn đã học xong bài này.')).toHaveCount(0);
  await expectNoSeriousAxeViolations(page);
  await button(page, 'Bắt đầu học').click();

  for (const word of unit.words) {
    await expect(page.getByTestId('word-card')).toContainText(word.en);
    await expect(page.getByTestId('word-card').getByText(word.en, { exact: true })).toHaveAttribute('lang', 'en');
    if (word.example) await expectEnglish(page, word.example.en);
    await button(page, 'Tiếp tục').click();
  }

  const [first, ...rest] = unit.exercises;
  // The first answer is wrong on purpose: the feedback gives the right answer in Vietnamese.
  if (first.type !== 'choose_meaning') throw new Error('expected u1 to open with choose_meaning');
  await expectLanguagesMarked(page, first);
  await button(page, first.options.find((o) => o !== first.answer) ?? '').click();
  await expect(page.getByText('Chưa đúng.')).toBeVisible();
  await expect(page.getByText(`Đáp án đúng: ${first.answer}`)).toBeVisible();
  await expectNoSeriousAxeViolations(page);
  await button(page, 'Tiếp tục').click();

  for (const exercise of rest) {
    await expectLanguagesMarked(page, exercise);
    if (exercise.type === 'listen_choose') {
      await expect(page.getByTestId('listen-text')).toHaveCount(0);
      await expect(page.getByTestId('listen-exercise')).toBeVisible();
    }
    if (exercise.type === 'speak') {
      // No recogniser: the learner listens to the recording, repeats aloud and marks themselves.
      await expect(page.getByText('Bấm “Nghe” để nghe câu mẫu, nói to theo, rồi tự chấm.')).toBeVisible();
      await expect(page.getByTestId('listen-exercise')).toBeVisible();
    }
    await answerRight(page, exercise);
    await expect(page.getByText(rightHeading(exercise))).toBeVisible();
    await button(page, 'Tiếp tục').click();
  }

  const total = unit.exercises.length;
  await expect(page.getByRole('heading', { name: 'Xong bài học!' })).toBeVisible();
  await expect(page.getByText(`Bạn trả lời đúng ${total - 1}/${total} câu.`)).toBeVisible();
  await expectNoSeriousAxeViolations(page);

  await page.reload();
  await expect(page.getByText('Bạn đã học xong bài này.')).toBeVisible();
  await expect(button(page, 'Học lại')).toBeVisible();
  expect(errors).toEqual([]);
});

test('"Nghe" plays the recordings of a word, its example and a listening item, not the device voice', async ({ page }) => {
  const errors = collectErrors(page);
  await watchPlayback(page);
  await fakeVoices(page, ['vi-VN', 'en-US']);
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();

  const word = unit.words.find((w) => w.example);
  if (!word?.example) throw new Error('expected a word with an example in u1');
  for (const shown of unit.words.slice(0, unit.words.indexOf(word))) {
    await expect(page.getByTestId('word-card')).toContainText(shown.en);
    await button(page, 'Tiếp tục').click();
  }
  expect(await listen(page, page.getByTestId('listen-word'))).toBe(audioKey(word.audio ?? word.en));
  expect(await listen(page, page.getByTestId('listen-example'))).toBe(audioKey(word.example.en));
  for (let i = unit.words.indexOf(word); i < unit.words.length; i++) await button(page, 'Tiếp tục').click();

  const index = unit.exercises.findIndex((e) => e.type === 'listen_choose');
  const listening = unit.exercises[index];
  if (listening.type !== 'listen_choose') throw new Error('expected a listen_choose item in u1');
  for (const exercise of unit.exercises.slice(0, index)) {
    await answerRight(page, exercise);
    await button(page, 'Tiếp tục').click();
  }
  await expect(page.getByTestId('listen-text')).toHaveCount(0);
  expect(await listen(page, page.getByTestId('listen-exercise'))).toBe(audioKey(listening.audio));
  await answerRight(page, listening);
  await expect(page.getByText('Đúng rồi!')).toBeVisible();

  // The browser has an English voice, and the recordings were played instead.
  expect(await spoken(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('"Nghe chậm" plays the slow clips of an example and a listening sentence, and a single word has none', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await watchPlayback(page);
  await fakeVoices(page, ['vi-VN', 'en-US']);
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();

  const word = unit.words.find((w) => w.example);
  if (!word?.example) throw new Error('expected a word with an example in u1');
  for (const shown of unit.words.slice(0, unit.words.indexOf(word))) {
    await expect(page.getByTestId('word-card')).toContainText(shown.en);
    await button(page, 'Tiếp tục').click();
  }
  expect(await listen(page, page.getByTestId('listen-example-slow'))).toBe(`${audioKey(word.example.en)}-slow`);
  for (let i = unit.words.indexOf(word); i < unit.words.length; i++) await button(page, 'Tiếp tục').click();

  // "Hi" is a single word, with no slow clip; "How are you?" is a sentence, with one.
  const single = unit.exercises.findIndex((e) => e.type === 'listen_choose' && !e.audio.includes(' '));
  const sentence = unit.exercises.findIndex((e) => e.type === 'listen_choose' && e.audio.includes(' '));
  const listening = unit.exercises[sentence];
  if (single < 0 || single > sentence || listening.type !== 'listen_choose') {
    throw new Error('expected a single-word listen_choose before a sentence one in u1');
  }
  for (const [i, exercise] of unit.exercises.slice(0, sentence).entries()) {
    if (i === single) {
      await expect(page.getByTestId('listen-exercise')).toBeVisible();
      await expect(button(page, 'Nghe chậm')).toHaveCount(0);
    }
    await answerRight(page, exercise);
    await button(page, 'Tiếp tục').click();
  }
  expect(await listen(page, page.getByTestId('listen-exercise-slow'))).toBe(`${audioKey(listening.audio)}-slow`);

  // The slow clips were played, not the device voice at a lower rate.
  expect(await spoken(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('a learner leaves mid-lesson for the track list and keeps the answers given', async ({ page }) => {
  await page.goto(`/lesson/${unit.id}`);
  const leave = page.getByRole('link', { name: 'Rời bài học, quay lại chủ đề Đời sống' });
  await expect(leave).toHaveText('Rời bài học');
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  const [first, second] = unit.exercises;
  await answerRight(page, first);
  await button(page, 'Tiếp tục').click();
  await answerRight(page, second);
  await expect(page.getByText('Đúng rồi!')).toBeVisible();

  const box = await leave.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await leave.click();

  await expect(page).toHaveURL(/\/track\/everyday$/);
  await expect(page.getByRole('heading', { name: 'Đời sống', level: 1 })).toBeVisible();
  const saved = await page.evaluate(() => localStorage.getItem('hocenglish.progress.local'));
  const answers = (JSON.parse(saved ?? '{}') as { answers?: Record<string, unknown[]> }).answers ?? {};
  expect(Object.keys(answers).sort()).toEqual([first.id, second.id]);
});

test('a speak exercise falls back to self-check where the browser has no recogniser', async ({ page }) => {
  await withoutSpeechRecognition(page);
  const speak = await playToSpeak(page);

  await expect(page.getByText('Nói câu này bằng tiếng Anh')).toBeVisible();
  await expect(button(page, 'Nói')).toHaveCount(0);
  await expectNoSeriousAxeViolations(page);
  await button(page, 'Tôi chưa nói được').click();

  await expect(page.getByText('Bạn tự chấm: chưa được')).toBeVisible();
  await expect(page.getByText('Chưa đúng.')).toHaveCount(0);
  await expect(page.getByText(`Đáp án đúng: ${speak.text}`)).toBeVisible();
});

test('with the real speech API, "Nói" explains the microphone first and falls back when it hears nothing', async ({
  page,
}) => {
  await playToSpeak(page);

  await button(page, 'Nói').click();
  await expect(page.getByText(/ứng dụng cần dùng micrô/)).toBeVisible();
  await expectNoSeriousAxeViolations(page);
  await button(page, 'Cho phép dùng micrô').click();

  // Headless Chromium has no microphone: it listens until "Nói xong", then has heard nothing.
  await expect(page.getByText('Đang nghe... Bạn hãy nói câu ở trên.')).toBeVisible();
  await button(page, 'Nói xong').click();
  await expect(page.getByText(/Chưa nghe thấy bạn nói/)).toBeVisible();
  await button(page, 'Không dùng micrô, tự chấm').click();
  await button(page, 'Tôi nói được rồi').click();
  await expect(page.getByText('Bạn tự chấm: nói được')).toBeVisible();
});

test('an unknown lesson says so and links home', async ({ page }) => {
  await page.goto('/lesson/everyday-a0-u99');
  await expect(page.getByText('Không tìm thấy bài học này.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/');
});

test('the answer sheet is tinted for right and wrong, and its Continue is the same colour', async ({ page }) => {
  await withoutSpeech(page);
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  const [first, second] = unit.exercises;
  if (first.type !== 'choose_meaning') throw new Error('expected u1 to open with choose_meaning');

  await expect(page.getByTestId('feedback')).toHaveCount(0);
  await button(page, first.options.find((o) => o !== first.answer) ?? '').click();
  // danger-tint and danger-deep from design.md
  await expect(page.getByTestId('feedback')).toHaveCSS('background-color', 'rgb(253, 230, 230)');
  await expect(button(page, 'Tiếp tục')).toHaveCSS('background-color', 'rgb(168, 36, 36)');
  await button(page, 'Tiếp tục').click();

  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(unit.words.length + 1));
  await answerRight(page, second);
  // The bar grows as soon as the answer is right.
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(unit.words.length + 2));
  // success-tint and success-deep
  await expect(page.getByTestId('feedback')).toHaveCSS('background-color', 'rgb(226, 246, 234)');
  await expect(button(page, 'Tiếp tục')).toHaveCSS('background-color', 'rgb(21, 119, 63)');
  await expectNoSeriousAxeViolations(page);
});

test('a wrong and a right answer play their sounds; the result bursts, counts up the words and plays the rising sound', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await withoutSpeech(page);
  await watchPlayback(page);
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  const [first, ...rest] = unit.exercises;
  if (first.type !== 'choose_meaning') throw new Error('expected u1 to open with choose_meaning');

  await expectSound(page, 'wrong', () => button(page, first.options.find((o) => o !== first.answer) ?? '').click());
  await button(page, 'Tiếp tục').click();
  const [second, ...others] = rest;
  await expectSound(page, 'correct', () => answerRight(page, second));
  for (const exercise of others) {
    await button(page, 'Tiếp tục').click();
    await answerRight(page, exercise);
  }

  await expectSound(page, 'celebrate', () => button(page, 'Tiếp tục').click());
  await expect(page.getByRole('heading', { name: 'Xong bài học!' })).toBeVisible();
  await expect(page.getByText('từ mới đã học')).toBeVisible();
  // The burst lasts 1.6 s and the count-up ends at the unit's new words.
  await expect(page.getByTestId('burst')).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByTestId('words-count')).toHaveText(String(unit.words.length));
  await expectNoSeriousAxeViolations(page);
  expect(errors).toEqual([]);
});

test('a tap on the result cuts the burst and the count-up', async ({ page }) => {
  await withoutSpeech(page);
  await page.clock.install();
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  for (const [i, exercise] of unit.exercises.entries()) {
    await answerRight(page, exercise);
    if (i < unit.exercises.length - 1) await button(page, 'Tiếp tục').click();
  }
  // Time stands still before the result opens, so its burst cannot end before the tap, however
  // slow the runner (pausing after the result appeared let a 1.6 s stall end the burst first).
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  await button(page, 'Tiếp tục').click();
  await expect(page.getByRole('heading', { name: 'Xong bài học!' })).toBeVisible();
  // onLayout measures in a timer, so the burst mounts only once time moves: a millisecond a try,
  // a few at most, far from its 1.6 s.
  await expect(async () => {
    await page.clock.runFor(1);
    await expect(page.getByTestId('burst')).toHaveCount(1, { timeout: 0 });
  }).toPass({ timeout: 5000 });

  await page.getByTestId('celebration').click();

  // At once: with time stopped, nothing but the tap ends them.
  await expect(page.getByTestId('burst')).toHaveCount(0, { timeout: 500 });
  await expect(page.getByTestId('words-count')).toHaveText(String(unit.words.length), { timeout: 500 });
});

// Evidence for the design critique: every lesson state at both widths in light and dark.
// Runs only when SCREENS_DIR names a folder for the screenshots.
const screensDir = process.env.SCREENS_DIR;
for (const width of [1280, 390]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`lesson states at ${width} px, ${colorScheme}, for the critique`, async ({ page }) => {
      test.skip(!screensDir, 'set SCREENS_DIR to save the lesson screenshots');
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.emulateMedia({ colorScheme });
      await withoutSpeechRecognition(page);
      await fakeVoices(page, ['en-US']);
      await page.clock.install();
      const snap = (name: string) =>
        page.screenshot({ path: `${screensDir}/lesson-${name}-${width}-${colorScheme}.png`, fullPage: true });

      await page.goto(`/lesson/${unit.id}`);
      await expect(page.getByRole('heading', { name: unit.title, level: 1 })).toBeVisible();
      await snap('intro');
      await button(page, 'Bắt đầu học').click();
      await snap('word');
      for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();

      const [first, ...rest] = unit.exercises;
      if (first.type !== 'choose_meaning') throw new Error('expected u1 to open with choose_meaning');
      await snap('choices');
      await button(page, first.options.find((o) => o !== first.answer) ?? '').click();
      await expect(page.getByTestId('feedback')).toBeVisible();
      await snap('sheet-wrong');
      await button(page, 'Tiếp tục').click();
      for (const [i, exercise] of rest.entries()) {
        await answerRight(page, exercise);
        await expect(page.getByText(rightHeading(exercise))).toBeVisible();
        if (i === 0) await snap('sheet-right');
        // Time stands still from the last answer, so the burst is caught 600 ms in.
        if (i === rest.length - 1) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
        await button(page, 'Tiếp tục').click();
      }
      await expect(page.getByRole('heading', { name: 'Xong bài học!' })).toBeVisible();
      await page.clock.runFor(600);
      await snap('result-burst');
      await page.clock.resume();
      await expect(page.getByTestId('burst')).toHaveCount(0, { timeout: 5000 });
      await snap('result');
    });
  }
}
