// Progress follows the account: two browsers stand for two devices of one learner.
import { expect, test, type Page } from '@playwright/test';

import { answerRight, button, collectErrors, expectNoSeriousAxeViolations, loadUnit, withoutSpeech } from './learner';

const unit = loadUnit('everyday/a0/u1.json');
const offlineNotice = 'Đang ngoại tuyến, tiến độ sẽ được đồng bộ sau';
const completedRow = /^Bài 1: .*\. Đã học xong$/;

async function completeUnit(page: Page) {
  await page.goto(`/lesson/${unit.id}`);
  await button(page, 'Bắt đầu học').click();
  for (let i = 0; i < unit.words.length; i++) await button(page, 'Tiếp tục').click();
  for (const exercise of unit.exercises) {
    await answerRight(page, exercise);
    await button(page, 'Tiếp tục').click();
  }
  await expect(page.getByRole('heading', { name: 'Xong bài học!' })).toBeVisible();
}

async function fillIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
}

type SavedProgress = { lessons: Record<string, unknown>; days: string[] };

/** The account's progress as the server has it, read with the session this browser saved. */
async function accountProgress(page: Page): Promise<SavedProgress> {
  const session = JSON.parse((await page.evaluate(() => localStorage.getItem('hocenglish.session'))) ?? '{}') as {
    token: string;
    profiles: { id: string }[];
  };
  const response = await page.request.get(`/api/profiles/${session.profiles[0].id}/progress`, {
    headers: { authorization: `Bearer ${session.token}` },
  });
  return (await response.json()) as SavedProgress;
}

async function accountLessons(page: Page): Promise<string[]> {
  return Object.keys((await accountProgress(page)).lessons);
}

async function accountDays(page: Page): Promise<string[]> {
  return (await accountProgress(page)).days;
}

/** The practised days in this browser's own copy of the learner's progress. */
async function deviceDays(page: Page): Promise<string[] | undefined> {
  const saved = await page.evaluate(() => localStorage.getItem('hocenglish.progress.local'));
  return saved === null ? undefined : (JSON.parse(saved) as SavedProgress).days;
}

test('a lesson completed on one device shows as completed after signing in on another', async ({ browser }) => {
  const email = `sync-${Date.now()}@example.com`;
  const password = 'a-long-password';

  const deviceA = await browser.newContext();
  const a = await deviceA.newPage();
  const errorsA = collectErrors(a);
  await withoutSpeech(a);
  await a.goto('/account');
  await button(a, 'Chưa có tài khoản? Tạo tài khoản mới').click();
  await fillIn(a, email, password);
  await button(a, 'Tạo tài khoản').click();
  await expect(a.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();
  await completeUnit(a);
  await expect.poll(() => accountLessons(a)).toEqual([unit.id]);

  const deviceB = await browser.newContext();
  const b = await deviceB.newPage();
  const errorsB = collectErrors(b);
  await b.goto('/track/everyday');
  await expect(b.getByRole('link', { name: /^Bài 1: .*\. Chưa học$/ })).toBeVisible();
  await b.goto('/account');
  await fillIn(b, email, password);
  await button(b, 'Đăng nhập').click();
  await expect(b.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();
  await b.getByRole('link', { name: 'Về trang chủ' }).click();
  await b.getByRole('link', { name: /^Đời sống\./ }).click();
  await expect(b.getByRole('link', { name: completedRow })).toBeVisible();
  await expect(b.getByText(offlineNotice)).toHaveCount(0);

  expect(errorsA).toEqual([]);
  expect(errorsB).toEqual([]);
  await deviceA.close();
  await deviceB.close();
});

test('the day a learner practised, in their own time zone, reaches the account and their other device', async ({
  browser,
}) => {
  const email = `days-${Date.now()}@example.com`;
  const password = 'a-long-password';
  // 18:30 UTC on 20 November is 01:30 on 21 November in Hà Nội.
  const timezoneId = 'Asia/Ho_Chi_Minh';

  const deviceA = await browser.newContext({ timezoneId });
  const a = await deviceA.newPage();
  await withoutSpeech(a);
  await a.clock.install({ time: new Date('2026-11-20T18:30:00.000Z') });
  await a.goto('/account');
  await button(a, 'Chưa có tài khoản? Tạo tài khoản mới').click();
  await fillIn(a, email, password);
  await button(a, 'Tạo tài khoản').click();
  await expect(a.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();
  await completeUnit(a);
  await expect.poll(() => accountDays(a)).toEqual(['2026-11-21']);

  const deviceB = await browser.newContext({ timezoneId });
  const b = await deviceB.newPage();
  await b.goto('/account');
  await fillIn(b, email, password);
  await button(b, 'Đăng nhập').click();
  await expect(b.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();
  await expect.poll(() => deviceDays(b)).toEqual(['2026-11-21']);

  await deviceA.close();
  await deviceB.close();
});

test('a signed-in learner offline is told progress will sync later', async ({ page, context }) => {
  const email = `offline-${Date.now()}@example.com`;
  await page.goto('/account');
  await button(page, 'Chưa có tài khoản? Tạo tài khoản mới').click();
  await fillIn(page, email, 'a-long-password');
  await button(page, 'Tạo tài khoản').click();
  await expect(page.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();
  // Open home and a track while online, so the web app has every screen this test visits.
  await page.getByRole('link', { name: 'Về trang chủ' }).click();
  await page.getByRole('link', { name: /^Đời sống\./ }).click();
  await expect(page.getByRole('heading', { name: 'Đời sống', level: 1 })).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('link', { name: 'Về danh sách chủ đề' }).click();
  await expect(page.getByRole('status').getByText(offlineNotice)).toBeVisible();
  await page.getByRole('link', { name: /^Đời sống\./ }).click();
  await expect(page.getByRole('heading', { name: 'Đời sống', level: 1 })).toBeVisible();
  await expect(page.getByText(offlineNotice)).toBeVisible();

  await context.setOffline(false);
  await page.getByRole('link', { name: 'Về danh sách chủ đề' }).click();
  await expect(page.getByText(offlineNotice)).toHaveCount(0);
});

test('after A signs out on a shared device, B signs in and has none of A lessons', async ({ page, request }) => {
  const password = 'a-long-password';
  const learnerB = `shared-b-${Date.now()}@example.com`;
  expect((await request.post('/api/auth/signup', { data: { email: learnerB, password } })).status()).toBe(201);
  const errors = collectErrors(page);
  await withoutSpeech(page);

  await page.goto('/account');
  await button(page, 'Chưa có tài khoản? Tạo tài khoản mới').click();
  await fillIn(page, `shared-a-${Date.now()}@example.com`, password);
  await button(page, 'Tạo tài khoản').click();
  await expect(page.getByText('Khi đăng xuất, tiến độ được lưu vào tài khoản rồi xoá khỏi thiết bị này.')).toBeVisible();
  await completeUnit(page);
  await expect.poll(() => accountLessons(page)).toEqual([unit.id]);
  await page.goto('/account');
  await button(page, 'Đăng xuất').click();
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await page.goto('/track/everyday');
  await expect(page.getByRole('link', { name: /^Bài 1: .*\. Chưa học$/ })).toBeVisible();

  await page.goto('/account');
  await fillIn(page, learnerB, password);
  await button(page, 'Đăng nhập').click();
  await expect(page.getByText(`Bạn đã đăng nhập bằng ${learnerB}.`)).toBeVisible();
  await page.getByRole('link', { name: 'Về trang chủ' }).click();
  await page.getByRole('link', { name: /^Đời sống\./ }).click();
  await expect(page.getByRole('link', { name: /^Bài 1: .*\. Chưa học$/ })).toBeVisible();
  await expect.poll(() => accountLessons(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('offline, signing out asks first; staying keeps the learner signed in', async ({ page, context }) => {
  const email = `offline-out-${Date.now()}@example.com`;
  await page.goto('/account');
  await button(page, 'Chưa có tài khoản? Tạo tài khoản mới').click();
  await fillIn(page, email, 'a-long-password');
  await button(page, 'Tạo tài khoản').click();
  await expect(page.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();

  await context.setOffline(true);
  await button(page, 'Đăng xuất').click();
  await expect(page.getByRole('alert')).toHaveText(/^Đang ngoại tuyến nên chưa lưu được tiến độ vào tài khoản\./);
  await expectNoSeriousAxeViolations(page);
  await button(page, 'Ở lại, lưu tiến độ sau').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText(`Bạn đã đăng nhập bằng ${email}.`)).toBeVisible();

  await button(page, 'Đăng xuất').click();
  await button(page, 'Vẫn đăng xuất và xoá tiến độ chưa lưu').click();
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await context.setOffline(false);
});
