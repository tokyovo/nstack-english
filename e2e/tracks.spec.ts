// Track picker and track screen, against the drive server (Playwright `baseURL`). Axe runs for every
// screen in a11y.spec.ts.
import { expect, test } from '@playwright/test';

import {
  answerRight,
  button,
  collectErrors,
  expectNoSeriousAxeViolations,
  loadUnit,
  rightHeading,
  withoutSpeech,
} from './learner.ts';

const PROGRESS_KEY = 'hocenglish.progress.local';

/** Saved progress in the store's version 1 shape, as the lesson player leaves it. */
const everydayUnit1Completed = {
  schemaVersion: 1,
  profileId: 'local',
  lessons: {
    'everyday-a0-u1': {
      firstCompletedAt: '2026-11-27T08:00:00.000Z',
      lastCompletedAt: '2026-11-27T08:00:00.000Z',
      bestCorrect: 10,
      total: 12,
      timesCompleted: 1,
    },
  },
  answers: {},
};


test('a learner picks a track and sees its units by level', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Học Tiếng Anh' })).toBeVisible();

  await page.getByRole('link', { name: /^Đời sống/ }).click();

  await expect(page).toHaveURL(/\/track\/everyday$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Đời sống' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Bắt đầu' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Bài 1: Chào hỏi. Chưa học' })).toHaveAttribute(
    'href',
    '/lesson/everyday-a0-u1'
  );
});

test('a completed lesson shows as completed after a reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [PROGRESS_KEY, JSON.stringify(everydayUnit1Completed)]
  );

  await page.goto('/track/everyday');

  await expect(page.getByRole('link', { name: 'Bài 1: Chào hỏi. Đã học xong' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Đời sống/ })).toContainText(/Đã học xong 1\/\d+ bài/);
});

test('the track picker can be used with the keyboard', async ({ page }) => {
  await page.goto('/');
  const everyday = page.getByRole('link', { name: /^Đời sống/ });
  await expect(everyday).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(everyday).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/track\/everyday$/);
});

test('after everyday A0 u1, "Học tiếp" on home opens u2', async ({ page }) => {
  const errors = collectErrors(page);
  await withoutSpeech(page);
  const unit = loadUnit('everyday/a0/u1.json');
  const next = loadUnit('everyday/a0/u2.json');

  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Đời sống/ })).toContainText(/Đã học xong 0\/\d+ bài/);
  await expect(page.getByRole('heading', { name: 'Học tiếp' })).toHaveCount(0);

  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  for (const exercise of unit.exercises) {
    await answerRight(page, exercise);
    await expect(page.getByText(rightHeading(exercise))).toBeVisible();
    await button(page, 'Tiếp tục').click();
  }
  await expect(page.getByRole('heading', { name: 'Xong bài học!' })).toBeVisible();

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'Học tiếp' })).toBeVisible();
  const card = page.getByRole('link', { name: `Học tiếp: Bài 2: ${next.title}. Đời sống` });
  await expect(card).toBeVisible();
  await expectNoSeriousAxeViolations(page);
  // First on home: the card comes before the track cards.
  await page.keyboard.press('Tab');
  await expect(card).toBeFocused();
  await card.click();

  await expect(page).toHaveURL(new RegExp(`/lesson/${next.id}$`));
  await expect(page.getByRole('heading', { level: 1, name: next.title })).toBeVisible();
  expect(errors).toEqual([]);
});

test('an answer today fills today on the week panel and starts a streak of one day, in local time', async ({
  browser,
}) => {
  // 23:30 UTC on Wednesday 25 November is 06:30 on Thursday 26 November in Hà Nội.
  const context = await browser.newContext({ timezoneId: 'Asia/Ho_Chi_Minh' });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await withoutSpeech(page);
  await page.clock.install({ time: new Date('2026-11-25T23:30:00.000Z') });
  const unit = loadUnit('everyday/a0/u1.json');

  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Đời sống/ })).toContainText(/Đã học xong 0\/\d+ bài/);
  await expect(page.getByTestId('week-panel')).toHaveCount(0);

  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  await answerRight(page, unit.exercises[0]);
  await expect(page.getByText('Đúng rồi!')).toBeVisible();

  await page.goto('/');
  const panel = page.getByTestId('week-panel');
  await expect(panel.getByRole('heading', { level: 2, name: 'Tuần này: 1 ngày' })).toBeVisible();
  await expect(panel.getByText('Chuỗi 1 ngày', { exact: true })).toBeVisible();
  await expect(panel.getByRole('img', { name: 'Hôm nay, Thứ Năm: đã học' })).toBeVisible();
  await expect(panel.getByRole('img', { name: 'Thứ Tư: chưa học' })).toBeVisible();
  await expect(panel.getByRole('img', { name: /: đã học$/ })).toHaveCount(1);
  await expectNoSeriousAxeViolations(page);
  expect(errors).toEqual([]);
  await context.close();
});
