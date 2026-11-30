// What a learner's browser session needs in more than one spec: content, buttons, axe, speech switched off.
import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseUnit, type Exercise, type Unit } from '../src/content/schema';

/** A unit from content/, checked by the same parser the app uses. */
export function loadUnit(path: string): Unit {
  const result = parseUnit(JSON.parse(readFileSync(join(import.meta.dirname, '..', 'content', path), 'utf8')));
  if (!result.ok) throw new Error(result.errors.join('\n'));
  return result.unit;
}

export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

/** The sheet's heading after `answerRight`: a speak step is self-marked, so it names the learner's own mark. */
export function rightHeading(exercise: Exercise): string {
  return exercise.type === 'speak' ? 'Bạn tự chấm: nói được' : 'Đúng rồi!';
}

/** Answers a lesson exercise right; a speak exercise by self-check, so pair it with withoutSpeech. */
export async function answerRight(page: Page, exercise: Exercise) {
  switch (exercise.type) {
    case 'choose_meaning':
    case 'choose_english':
    case 'listen_choose':
    case 'listen_dialogue':
      await button(page, exercise.answer).click();
      return;
    case 'build_sentence':
      for (const tile of exercise.answer) await button(page, tile).first().click();
      await button(page, 'Kiểm tra').click();
      return;
    case 'type_answer': {
      const input = page.getByLabel('Câu trả lời bằng tiếng Anh');
      await input.fill(exercise.answer);
      await input.press('Enter');
      return;
    }
    case 'speak':
      // withoutSpeech removes recognition, so the learner repeats aloud and marks themselves.
      await button(page, 'Tôi nói được rồi').click();
  }
}

export async function expectNoSeriousAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

/** Page errors and console errors from now on; the spec expects the list to stay empty. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/**
 * Headless Chromium has the Web Speech API but no working recogniser behind it. Taking it away, as in
 * a browser without recognition, makes a speak exercise run the same way every time.
 */
export async function withoutSpeechRecognition(page: Page) {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'SpeechRecognition');
    Reflect.deleteProperty(window, 'webkitSpeechRecognition');
  });
}

/** No device voice either: "Nghe" can only play the generated recordings. */
export async function withoutSpeech(page: Page) {
  await withoutSpeechRecognition(page);
  await page.addInitScript(() => {
    delete (window as { speechSynthesis?: unknown }).speechSynthesis;
  });
}

/** Records the source of each media element once it really starts playing. Call before goto. */
export async function watchPlayback(page: Page) {
  await page.addInitScript(() => {
    const started: string[] = [];
    Object.assign(window, { startedAudio: started });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      this.addEventListener('playing', () => started.push(this.currentSrc), { once: true });
      return play.call(this);
    };
  });
}

/**
 * Presses a "Nghe", waits for its recording to load and start playing (watchPlayback), and returns
 * the recording's key (src/audio/key.ts), with `-slow` after it for a slow clip ("Nghe chậm"). The
 * browser asks for a byte range, answered 206; the same file fetched whole answers 200 as audio/mpeg.
 */
export async function listen(page: Page, nghe: Locator): Promise<string> {
  const loading = page.waitForResponse((response) => /\.mp3(\?|$)/.test(response.url()));
  await nghe.click();
  const loaded = await loading;
  expect([200, 206]).toContain(loaded.status());
  const whole = await page.request.get(loaded.url());
  expect(whole.status()).toBe(200);
  expect(whole.headers()['content-type']).toBe('audio/mpeg');
  const key = /\/([0-9a-f]{16}(?:-slow)?)[^/]*\.mp3/.exec(loaded.url())?.[1];
  if (!key) throw new Error(`no audio key in ${loaded.url()}`);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { startedAudio: string[] }).startedAudio))
    .toContainEqual(expect.stringContaining(key));
  return key;
}

/**
 * Does what makes a feedback sound play (assets/sounds, `npm run sounds`), then checks that its file
 * answered (200 whole, or 206 for the range the browser asks for) and started playing (watchPlayback).
 */
export async function expectSound(page: Page, name: 'correct' | 'wrong' | 'celebrate', action: () => Promise<void>) {
  const file = new RegExp(`/sounds/${name}\\.[^/]*mp3(\\?|$)`);
  const loading = page.waitForResponse((response) => file.test(response.url()));
  await action();
  const loaded = await loading;
  expect([200, 206]).toContain(loaded.status());
  const whole = await page.request.get(loaded.url());
  expect(whole.status()).toBe(200);
  expect(whole.headers()['content-type']).toBe('audio/mpeg');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { startedAudio: string[] }).startedAudio))
    .toContainEqual(expect.stringMatching(file));
}
