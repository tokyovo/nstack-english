import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, beforeEach, describe, test } from 'node:test';

import { MAX_FAILURES_PER_EMAIL, MAX_SIGNUPS, MAX_SIGNUPS_PER_ADDRESS, clientKey, hashPassword } from './accounts.ts';
import { startServer, type RunningServer, type ServerConfig } from './server.ts';

/** The body of a signup, signin or /api/me answer. */
type AccountBody = {
  token: string;
  user: { id: string; email: string };
  profiles: { id: string; kind: string; name: string }[];
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;


describe('accounts', () => {
  let dir: string;
  let dbPath: string;
  let server: RunningServer;
  let clock = Date.parse('2026-11-28T09:00:00Z');
  let emailCounter = 0;

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), 'accounts-test-'));
    dbPath = join(dir, 'app.sqlite');
    // Every test here signs up from 127.0.0.1; the per-address limit has its own suite below.
    server = await startServer({ port: 0, dbPath, now: () => new Date(clock), signupsPerAddress: 1000 });
  });

  after(async () => {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  });

  function freshEmail() {
    emailCounter += 1;
    return `learner${emailCounter}@example.com`;
  }

  function post(path: string, body: unknown, token?: string) {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    return fetch(`${server.url}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  }

  function me(token?: string) {
    return fetch(`${server.url}/api/me`, token ? { headers: { authorization: `Bearer ${token}` } } : {});
  }

  async function signUp(email = freshEmail(), password = 'correct horse') {
    const response = await post('/api/auth/signup', { email, password });
    assert.equal(response.status, 201);
    const body = (await response.json()) as AccountBody;
    return { email, password, token: body.token, body };
  }

  function countRows(table: string): number {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      return Number(db.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n);
    } finally {
      db.close();
    }
  }

  function countAttempts(email: string): number {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      return Number(db.prepare('SELECT count(*) AS n FROM signin_failures WHERE email = ?').get(email)?.n);
    } finally {
      db.close();
    }
  }

  describe('POST /api/auth/signup', () => {
    test('creates the user with one owner profile and returns a session token', async () => {
      const { body, email } = await signUp();

      assert.match(body.token, /^[A-Za-z0-9_-]{43}$/);
      assert.equal(body.user.email, email);
      assert.equal(body.profiles.length, 1);
      assert.equal(body.profiles[0].kind, 'owner');
    });

    test('the token signs the new user in for GET /api/me', async () => {
      const { token, email, body } = await signUp();

      const response = await me(token);

      assert.equal(response.status, 200);
      const account = (await response.json()) as AccountBody;
      assert.equal(account.user.email, email);
      assert.deepEqual(account.profiles, body.profiles);
    });

    test('stores the email trimmed and lowercased', async () => {
      const { body } = await signUp('  Lan.Nguyen@Example.COM ');

      assert.equal(body.user.email, 'lan.nguyen@example.com');
    });

    test('stores the password hashed, never as written, and the token only hashed', async () => {
      const { email, token } = await signUp(freshEmail(), 'plain-text-password');

      const db = new DatabaseSync(dbPath, { readOnly: true });
      try {
        const user = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(email);
        assert.match(String(user?.password_hash), /^scrypt\$/);
        assert.doesNotMatch(String(user?.password_hash), /plain-text-password/);
        const raw = db.prepare('SELECT count(*) AS n FROM sessions WHERE token_hash = ?').get(token);
        assert.equal(raw?.n, 0);
      } finally {
        db.close();
      }
    });

    test('a duplicate email answers 409, whatever its case, and creates nothing', async () => {
      const { email } = await signUp();
      const usersBefore = countRows('users');

      const response = await post('/api/auth/signup', { email: email.toUpperCase(), password: 'another password' });

      assert.equal(response.status, 409);
      assert.deepEqual(await response.json(), { error: 'email_taken', field: 'email' });
      assert.equal(countRows('users'), usersBefore);
    });

    test('a password under 8 characters answers 400 and creates nothing', async () => {
      const usersBefore = countRows('users');

      const response = await post('/api/auth/signup', { email: freshEmail(), password: '1234567' });

      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: 'weak_password', field: 'password' });
      assert.equal(countRows('users'), usersBefore);
    });

    test('a password of exactly 8 characters is accepted', async () => {
      await signUp(freshEmail(), '12345678');
    });

    test('an email that is not an address answers 400', async () => {
      for (const email of ['', 'lan', 'lan@', '@example.com', 'lan @example.com', 42]) {
        const response = await post('/api/auth/signup', { email, password: 'correct horse' });
        assert.equal(response.status, 400, JSON.stringify(email));
        assert.deepEqual(await response.json(), { error: 'invalid_email', field: 'email' });
      }
    });

    test('a body that is not JSON answers 400', async () => {
      const response = await fetch(`${server.url}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not json',
      });

      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: 'invalid_body' });
    });
  });

  describe('POST /api/auth/signin', () => {
    test('the right password returns a new token that signs in', async () => {
      const { email, password, token: signupToken } = await signUp();

      const response = await post('/api/auth/signin', { email: ` ${email.toUpperCase()} `, password });

      assert.equal(response.status, 200);
      const body = (await response.json()) as AccountBody;
      assert.equal(body.user.email, email);
      assert.notEqual(body.token, signupToken);
      assert.equal((await me(body.token)).status, 200);
    });

    test('a wrong password answers 401 with the same body as an unknown email', async () => {
      const { email } = await signUp();

      const wrong = await post('/api/auth/signin', { email, password: 'not the password' });
      const unknown = await post('/api/auth/signin', { email: freshEmail(), password: 'not the password' });

      assert.equal(wrong.status, 401);
      assert.equal(unknown.status, 401);
      const wrongBody = await wrong.json();
      assert.deepEqual(wrongBody, { error: 'invalid_credentials' });
      assert.deepEqual(await unknown.json(), wrongBody);
    });

    test('a failed sign-in creates no session', async () => {
      const { email } = await signUp();
      const sessionsBefore = countRows('sessions');

      await post('/api/auth/signin', { email, password: 'not the password' });

      assert.equal(countRows('sessions'), sessionsBefore);
    });
  });

  describe('sign-in rate limit', () => {
    async function failSignIn(email: string, times: number) {
      for (let i = 0; i < times; i += 1) {
        const response = await post('/api/auth/signin', { email, password: 'not the password' });
        assert.equal(response.status, 401, `failure ${i + 1}`);
      }
    }

    test('after 10 failures for an email, even the right password answers 429', async () => {
      const { email, password } = await signUp();
      await failSignIn(email, 10);

      const response = await post('/api/auth/signin', { email, password });

      assert.equal(response.status, 429);
      assert.deepEqual(await response.json(), { error: 'too_many_attempts' });
    });

    test('counts failures per email, whatever its case', async () => {
      const limited = await signUp();
      const other = await signUp();
      await failSignIn(limited.email.toUpperCase(), 10);

      assert.equal((await post('/api/auth/signin', { email: limited.email, password: limited.password })).status, 429);
      assert.equal((await post('/api/auth/signin', { email: other.email, password: other.password })).status, 200);
    });

    test('counts failures for unknown emails too', async () => {
      const email = freshEmail();
      await failSignIn(email, 10);

      assert.equal((await post('/api/auth/signin', { email, password: 'anything at all' })).status, 429);
    });

    test('9 failures still allow the right password, which clears the count', async () => {
      const { email, password } = await signUp();
      await failSignIn(email, 9);
      assert.equal((await post('/api/auth/signin', { email, password })).status, 200);

      await failSignIn(email, 9);

      assert.equal((await post('/api/auth/signin', { email, password })).status, 200);
    });

    test('60 wrong passwords at once: at most 10 are checked, the rest answer 429', async () => {
      const { email } = await signUp();

      const responses = await Promise.all(
        Array.from({ length: 60 }, () => post('/api/auth/signin', { email, password: 'not the password' })),
      );

      const statuses = responses.map((response) => response.status);
      assert.equal(statuses.filter((status) => status === 401).length, 10);
      assert.equal(statuses.filter((status) => status === 429).length, 50);
    });

    test('the right password inside a flood, after 10 attempts are counted, answers 429', async () => {
      const { email, password } = await signUp();
      const flood = Array.from({ length: 59 }, () => post('/api/auth/signin', { email, password: 'not the password' }));
      while (countAttempts(email) < 10) await new Promise((resolve) => setImmediate(resolve));

      const response = await post('/api/auth/signin', { email, password });
      await Promise.all(flood);

      assert.equal(response.status, 429);
    });

    test('failures older than 15 minutes no longer count', async () => {
      const { email, password } = await signUp();
      await failSignIn(email, 10);
      clock += 15 * MINUTE - 1;
      assert.equal((await post('/api/auth/signin', { email, password })).status, 429);

      clock += 1;

      assert.equal((await post('/api/auth/signin', { email, password })).status, 200);
    });
  });

  describe('sign-up rate limit per email', () => {
    test('20 sign-ups for one email at once: 5 are counted (one account, four 409), the rest answer 429', async () => {
      const email = freshEmail();

      const responses = await Promise.all(
        Array.from({ length: 20 }, () => post('/api/auth/signup', { email, password: 'correct horse' })),
      );

      const statuses = responses.map((response) => response.status);
      assert.equal(statuses.filter((status) => status === 201).length, 1);
      assert.equal(statuses.filter((status) => status === 409).length, 4);
      assert.equal(statuses.filter((status) => status === 429).length, 15);
      const limited = responses[statuses.indexOf(429)];
      assert.deepEqual(await limited?.json(), { error: 'too_many_signups' });
    });

    test('attempts that fail validation count too, whatever the email case', async () => {
      const email = freshEmail();
      const usersBefore = countRows('users');
      for (let i = 0; i < 5; i += 1) {
        const response = await post('/api/auth/signup', { email: email.toUpperCase(), password: 'short' });
        assert.equal(response.status, 400, `attempt ${i + 1}`);
      }

      const response = await post('/api/auth/signup', { email, password: 'correct horse' });

      assert.equal(response.status, 429);
      assert.equal(countRows('users'), usersBefore);
    });

    test('attempts older than 15 minutes no longer count', async () => {
      const email = freshEmail();
      for (let i = 0; i < 5; i += 1) await post('/api/auth/signup', { email, password: 'short' });
      clock += 15 * MINUTE - 1;
      assert.equal((await post('/api/auth/signup', { email, password: 'correct horse' })).status, 429);

      clock += 1;

      assert.equal((await post('/api/auth/signup', { email, password: 'correct horse' })).status, 201);
    });
  });

  describe('POST /api/auth/signout', () => {
    test('ends that session only, and answers 204', async () => {
      const { email, password, token } = await signUp();
      const other = (await (await post('/api/auth/signin', { email, password })).json()) as AccountBody;

      const response = await post('/api/auth/signout', {}, token);

      assert.equal(response.status, 204);
      assert.equal((await me(token)).status, 401);
      assert.equal((await me(other.token)).status, 200);
    });

    test('signed out answers 401', async () => {
      const response = await post('/api/auth/signout', {});

      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'unauthorized' });
    });
  });

  describe('GET /api/me', () => {
    test('signed out answers 401', async () => {
      const response = await me();

      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'unauthorized' });
    });

    test('an unknown token answers 401', async () => {
      const response = await me('not-a-real-token-at-all-not-a-real-token-xx');

      assert.equal(response.status, 401);
    });

    test('a malformed Authorization header answers 401', async () => {
      const { token } = await signUp();

      const response = await fetch(`${server.url}/api/me`, { headers: { authorization: `Basic ${token}` } });

      assert.equal(response.status, 401);
    });
  });

  describe('session expiry', () => {
    async function childToken(parentToken: string): Promise<string> {
      const added = await post('/api/profiles', { name: 'Bé Na', picture: '🐱' }, parentToken);
      assert.equal(added.status, 201);
      const { profile } = (await added.json()) as { profile: { id: string } };
      const started = await post(`/api/profiles/${profile.id}/session`, {}, parentToken);
      assert.equal(started.status, 201);
      return ((await started.json()) as { token: string }).token;
    }

    function plan(token: string) {
      return fetch(`${server.url}/api/plan`, { headers: { authorization: `Bearer ${token}` } });
    }

    test('an unused session works until 90 days and answers 401 from then on', async () => {
      const { token: kept } = await signUp();
      const { token: unused } = await signUp();
      const start = clock;

      clock = start + 90 * DAY - 1;
      assert.equal((await me(kept)).status, 200);
      clock = start + 90 * DAY;

      assert.equal((await me(unused)).status, 401);
    });

    test('a session used on day 60 lasts until day 150', async () => {
      const { token: kept } = await signUp();
      const { token: left } = await signUp();
      const start = clock;
      clock = start + 60 * DAY;
      assert.equal((await me(kept)).status, 200);
      assert.equal((await me(left)).status, 200);

      clock = start + 150 * DAY - 1;
      assert.equal((await me(kept)).status, 200);
      clock = start + 150 * DAY;

      assert.equal((await me(left)).status, 401);
    });

    test('use within a day of the last renewal does not move the expiry', async () => {
      const { token } = await signUp();
      const start = clock;
      clock = start + DAY;
      assert.equal((await me(token)).status, 200);

      clock = start + 90 * DAY;

      assert.equal((await me(token)).status, 401);
    });

    test('use more than a day after the last renewal moves the expiry', async () => {
      const { token } = await signUp();
      const start = clock;
      clock = start + DAY + 1;
      assert.equal((await me(token)).status, 200);

      clock = start + 91 * DAY;

      assert.equal((await me(token)).status, 200);
    });

    test("a child's session slides the same way", async () => {
      const { token: parent } = await signUp();
      const child = await childToken(parent);
      const start = clock;
      clock = start + 60 * DAY;
      assert.equal((await plan(child)).status, 200);

      clock = start + 150 * DAY - 1;
      assert.equal((await plan(child)).status, 200);
    });
  });
});

describe('sign-up rate limit per client address', () => {
  const LIMIT = MAX_SIGNUPS_PER_ADDRESS;
  let dir: string;
  let server: RunningServer;
  let clock = Date.parse('2026-11-28T09:00:00Z');
  let emailCounter = 0;

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), 'signup-limit-test-'));
    server = await startServer({ port: 0, dbPath: join(dir, 'app.sqlite'), now: () => new Date(clock) });
  });

  after(async () => {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  });

  // Each test starts in a fresh 15-minute window.
  beforeEach(() => {
    clock += 16 * MINUTE;
  });

  function signUp(body: string) {
    return fetch(`${server.url}/api/auth/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
  }

  function freshSignUp() {
    emailCounter += 1;
    return signUp(JSON.stringify({ email: `newcomer${emailCounter}@example.com`, password: 'correct horse' }));
  }

  test('more sign-ups than the address limit at once, each a new email: the limit is reached, the rest answer 429', async () => {
    const responses = await Promise.all(Array.from({ length: LIMIT + 15 }, () => freshSignUp()));

    const statuses = responses.map((response) => response.status);
    assert.equal(statuses.filter((status) => status === 201).length, LIMIT);
    assert.equal(statuses.filter((status) => status === 429).length, 15);
  });

  test('bodies that are not JSON count too', async () => {
    for (let i = 0; i < LIMIT; i += 1) assert.equal((await signUp('{not json')).status, 400, `attempt ${i + 1}`);

    assert.equal((await freshSignUp()).status, 429);
  });

  test('after 15 minutes the address may sign up again', async () => {
    for (let i = 0; i < LIMIT; i += 1) assert.equal((await freshSignUp()).status, 201, `sign-up ${i + 1}`);
    clock += 15 * MINUTE - 1;
    assert.equal((await freshSignUp()).status, 429);

    clock += 1;

    assert.equal((await freshSignUp()).status, 201);
  });
});

describe('sign-up rate limit before hashing', () => {
  let dir: string;
  let server: RunningServer;
  let hashes = 0;

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), 'signup-hash-test-'));
    const countingHash = (password: string) => {
      hashes += 1;
      return hashPassword(password);
    };
    server = await startServer({ port: 0, dbPath: join(dir, 'app.sqlite'), hashPassword: countingHash });
  });

  after(async () => {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  });

  test('a sign-up over the per-email limit answers 429 without hashing its password', async () => {
    const email = 'limited@example.com';
    const statuses: number[] = [];
    for (let i = 0; i < MAX_SIGNUPS + 1; i += 1) {
      const response = await fetch(`${server.url}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password: 'correct horse' }),
      });
      statuses.push(response.status);
    }

    assert.deepEqual(statuses, [201, 409, 409, 409, 409, 429]);
    assert.equal(hashes, 5);
  });
});

/** A server on a fresh database; `clock` is read on every request. */
async function testServer(prefix: string, config: Partial<ServerConfig>, clock: () => number) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  const server = await startServer({ port: 0, dbPath: join(dir, 'app.sqlite'), now: () => new Date(clock()), ...config });
  return {
    server,
    close: async () => {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

function postFrom(server: RunningServer, path: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(`${server.url}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('sign-in limit per email and client address (behind a proxy)', () => {
  let clock = Date.parse('2026-11-28T09:00:00Z');
  let running: Awaited<ReturnType<typeof testServer>>;
  let emailCounter = 0;

  before(async () => {
    running = await testServer('signin-address-test-', { trustProxy: 'x-forwarded-for', signupsPerAddress: 1000 }, () => clock);
  });

  after(() => running.close());

  beforeEach(() => {
    clock += 16 * MINUTE;
  });

  const from = (address: string) => ({ 'x-forwarded-for': address });

  async function account() {
    emailCounter += 1;
    const email = `owner${emailCounter}@example.com`;
    const password = 'correct horse';
    const response = await postFrom(running.server, '/api/auth/signup', { email, password }, from('198.51.100.200'));
    assert.equal(response.status, 201);
    const { device } = (await response.json()) as { device: string };
    return { email, password, device };
  }

  async function failFrom(address: string, email: string, times: number, device?: string) {
    for (let i = 0; i < times; i += 1) {
      const body = { email, password: 'not the password', ...(device ? { device } : {}) };
      const response = await postFrom(running.server, '/api/auth/signin', body, from(address));
      assert.equal(response.status, 401, `failure ${i + 1} from ${address}`);
    }
  }

  function signIn(address: string, email: string, password: string, device?: string) {
    return postFrom(running.server, '/api/auth/signin', { email, password, ...(device ? { device } : {}) }, from(address));
  }

  /** Failures for `email` from enough new clients to reach the limit for devices it does not know. */
  async function guessFromMany(email: string, prefix = '203.0.113') {
    for (let i = 0; i < MAX_FAILURES_PER_EMAIL / 10; i += 1) {
      for (let j = 0; j < 10; j += 1) {
        const response = await postFrom(running.server, '/api/auth/signin', { email, password: 'guess' }, from(`${prefix}.${i}`));
        // 429 once earlier failures in the test already reached the limit.
        assert.ok([401, 429].includes(response.status), `guess from ${prefix}.${i}: ${response.status}`);
      }
    }
  }

  test('sign-up and sign-in give the device a token, the same one back when the device sends it', async () => {
    const { email, password, device } = await account();
    assert.match(device, /^[A-Za-z0-9_-]{43}$/);

    const again = await signIn('198.51.100.7', email, password, device);
    assert.equal(((await again.json()) as { device: string }).device, device);
    const fresh = await signIn('198.51.100.7', email, password);
    assert.notEqual(((await fresh.json()) as { device: string }).device, device);
  });

  test('a token the server did not make for this account is replaced, never kept', async () => {
    const chosen = 'A'.repeat(43);
    const a = await postFrom(running.server, '/api/auth/signup', { email: 'chooser@example.com', password: 'correct horse', device: chosen }, from('198.51.100.9'));
    const aDevice = ((await a.json()) as { device: string }).device;
    assert.notEqual(aDevice, chosen);
    const other = await account();

    const signedIn = await signIn('198.51.100.9', other.email, other.password, aDevice);

    assert.notEqual(((await signedIn.json()) as { device: string }).device, aDevice, "another account's token is not shared");
  });

  test('a known device that used up its own 10 still signs in with the right password as any other client would', async () => {
    const { email, password, device } = await account();
    // Someone who read the token off a shared computer uses up its count.
    await failFrom('9.9.9.9', email, 10, device);

    assert.equal((await signIn('1.1.1.1', email, password, device)).status, 200);
  });

  test("someone who knows a learner's email cannot lock the learner out from another address", async () => {
    const { email, password } = await account();
    await failFrom('203.0.113.66', email, 10);
    assert.equal((await signIn('203.0.113.66', email, password)).status, 429, 'the guesser is locked out');

    assert.equal((await signIn('198.51.100.7', email, password)).status, 200, 'the learner still signs in');
  });

  test('each address has its own 10 failures for an email', async () => {
    const { email, password } = await account();
    await failFrom('203.0.113.66', email, 10);

    await failFrom('203.0.113.67', email, 9);

    assert.equal((await signIn('203.0.113.67', email, password)).status, 200);
  });

  test('a right password clears only its own address', async () => {
    const { email, password } = await account();
    await failFrom('203.0.113.66', email, 10);
    await failFrom('198.51.100.7', email, 9);
    assert.equal((await signIn('198.51.100.7', email, password)).status, 200);

    assert.equal((await signIn('203.0.113.66', email, password)).status, 429);
    await failFrom('198.51.100.7', email, 9);
    assert.equal((await signIn('198.51.100.7', email, password)).status, 200);
  });

  test('guesses spread over many addresses are stopped for that email on devices it does not know', async () => {
    const { email, password } = await account();
    await guessFromMany(email);

    assert.equal((await signIn('192.0.2.50', email, password)).status, 429);
  });

  test('a device the learner signed in on stays open wherever it connects from, while others guess the email', async () => {
    const { email, password, device } = await account();
    await guessFromMany(email);
    // Mobile data: a new carrier address after every reconnect, and the guesser's own address too.
    for (const address of ['192.0.2.77', '2402:800:aaaa:100::5', '203.0.113.0']) {
      assert.equal((await signIn(address, email, password, device)).status, 200, address);
    }
  });

  test("a device's own failures are its own: 10 for an email, and nobody else's count against it", async () => {
    const { email, password, device } = await account();
    await failFrom('113.161.0.1', email, 10);
    await guessFromMany(email);
    assert.equal((await signIn('113.161.0.1', email, password, device)).status, 200, 'same address as the guesser');

    await failFrom('113.161.0.1', email, 10, device);
    assert.equal((await signIn('113.161.0.1', email, password, device)).status, 429);
  });

  test("a device token of another account, or made up, counts as no token", async () => {
    const victim = await account();
    const other = await account();
    await guessFromMany(victim.email);

    assert.equal((await signIn('192.0.2.60', victim.email, victim.password, other.device)).status, 429);
    assert.equal((await signIn('192.0.2.61', victim.email, victim.password, 'A'.repeat(43))).status, 429);
  });

  test('a wrong password never makes a device known', async () => {
    const { email, password } = await account();
    const stranger = await signIn('203.0.113.9', 'nobody@example.com', 'whatever');
    assert.equal(stranger.status, 401);
    const failed = await postFrom(running.server, '/api/auth/signin', { email, password: 'wrong', device: 'B'.repeat(43) }, from('203.0.113.9'));
    assert.equal(failed.status, 401);
    await guessFromMany(email, '198.18.0');

    assert.equal((await signIn('203.0.113.9', email, password, 'B'.repeat(43))).status, 429);
  });

  test('failures for made-up emails from a shared address never block a learner on that address', async () => {
    const { email, password } = await account();
    for (let i = 0; i < 150; i += 1) {
      const response = await postFrom(running.server, '/api/auth/signin', { email: `junk${i}@example.com`, password: 'x' }, from('203.0.113.99'));
      assert.equal(response.status, 401, `junk ${i + 1}`);
    }

    assert.equal((await signIn('203.0.113.99', email, password)).status, 200);
  });

  test('the addresses of one IPv6 /64 count as one client', async () => {
    const { email, password } = await account();
    for (let i = 0; i < 10; i += 1) {
      const response = await postFrom(running.server, '/api/auth/signin', { email, password: 'wrong' }, from(`2001:db8:1:2::${i.toString(16)}`));
      assert.equal(response.status, 401);
    }

    assert.equal((await signIn('2001:0db8:0001:0002:ffff::1', email, password)).status, 429);
    assert.equal((await signIn('2001:db8:1:3::1', email, password)).status, 200);
  });

  test('an IPv4 address written IPv4-mapped is the same client', async () => {
    const { email, password } = await account();
    await failFrom('203.0.113.70', email, 10);

    assert.equal((await signIn('::ffff:203.0.113.70', email, password)).status, 429);
  });

  test('the per-email limit resets after 15 minutes', async () => {
    const { email, password } = await account();
    await guessFromMany(email);
    clock += 15 * MINUTE;

    assert.equal((await signIn('192.0.2.51', email, password)).status, 200);
  });
});

describe('client address for the limits', () => {
  let clock = Date.parse('2026-11-28T09:00:00Z');
  let emailCounter = 0;
  const signUpBody = () => {
    emailCounter += 1;
    return { email: `addr${emailCounter}@example.com`, password: 'correct horse' };
  };

  test('without TRUST_PROXY, forwarded headers are ignored: a forged X-Forwarded-For does not escape the sign-up limit', async () => {
    const running = await testServer('no-proxy-test-', { signupsPerAddress: 2 }, () => clock);
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 3; i += 1) {
        const forged = { 'x-forwarded-for': `203.0.113.${i}`, 'cf-connecting-ip': `198.51.100.${i}` };
        statuses.push((await postFrom(running.server, '/api/auth/signup', signUpBody(), forged)).status);
      }
      assert.deepEqual(statuses, [201, 201, 429]);
    } finally {
      await running.close();
    }
  });

  test('without TRUST_PROXY, a forged X-Forwarded-For does not escape the sign-in limit', async () => {
    const running = await testServer('no-proxy-signin-test-', {}, () => clock);
    try {
      for (let i = 0; i < 10; i += 1) {
        const response = await postFrom(running.server, '/api/auth/signin', { email: 'someone@example.com', password: 'x' }, { 'x-forwarded-for': `203.0.113.${i}` });
        assert.equal(response.status, 401);
      }
      const next = await postFrom(running.server, '/api/auth/signin', { email: 'someone@example.com', password: 'x' }, { 'x-forwarded-for': '203.0.113.200' });
      assert.equal(next.status, 429);
    } finally {
      await running.close();
    }
  });

  test('TRUST_PROXY=x-forwarded-for counts the last address, the one the proxy added', async () => {
    const running = await testServer('xff-test-', { trustProxy: 'x-forwarded-for', signupsPerAddress: 2 }, () => clock);
    try {
      const statuses: number[] = [];
      // The client controls everything before the proxy's own entry, so a changing first entry is the same client.
      for (let i = 0; i < 3; i += 1) {
        const headers = { 'x-forwarded-for': `10.0.0.${i}, 203.0.113.5` };
        statuses.push((await postFrom(running.server, '/api/auth/signup', signUpBody(), headers)).status);
      }
      const other = await postFrom(running.server, '/api/auth/signup', signUpBody(), { 'x-forwarded-for': '203.0.113.6' });
      assert.deepEqual(statuses, [201, 201, 429]);
      assert.equal(other.status, 201);
    } finally {
      await running.close();
    }
  });

  test('TRUST_PROXY=cloudflare counts CF-Connecting-IP and ignores X-Forwarded-For', async () => {
    const running = await testServer('cf-test-', { trustProxy: 'cloudflare', signupsPerAddress: 2 }, () => clock);
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 3; i += 1) {
        const headers = { 'cf-connecting-ip': '203.0.113.5', 'x-forwarded-for': `203.0.113.${100 + i}` };
        statuses.push((await postFrom(running.server, '/api/auth/signup', signUpBody(), headers)).status);
      }
      const other = await postFrom(running.server, '/api/auth/signup', signUpBody(), { 'cf-connecting-ip': '203.0.113.6' });
      assert.deepEqual(statuses, [201, 201, 429]);
      assert.equal(other.status, 201);
    } finally {
      await running.close();
    }
  });

  test('with TRUST_PROXY but no header, the socket peer is counted', async () => {
    const running = await testServer('proxy-missing-header-test-', { trustProxy: 'cloudflare', signupsPerAddress: 1 }, () => clock);
    try {
      assert.equal((await postFrom(running.server, '/api/auth/signup', signUpBody())).status, 201);
      assert.equal((await postFrom(running.server, '/api/auth/signup', signUpBody())).status, 429);
    } finally {
      await running.close();
    }
  });
});

describe('clientKey', () => {
  test('keeps IPv4 as it is and unwraps IPv4-mapped IPv6', () => {
    assert.equal(clientKey('203.0.113.5'), '203.0.113.5');
    assert.equal(clientKey('::ffff:203.0.113.5'), '203.0.113.5');
    assert.equal(clientKey('::FFFF:203.0.113.5'), '203.0.113.5');
    assert.equal(clientKey('0:0:0:0:0:ffff:203.0.113.5'), '203.0.113.5');
  });

  test('cuts IPv6 to its /64, however it is written', () => {
    const key = '2001:db8:1:2::/64';
    for (const address of ['2001:db8:1:2::1', '2001:0DB8:0001:0002:abcd:0:0:9', '2001:db8:1:2:ffff:ffff:ffff:ffff', 'fe80::1%eth0'.replace('fe80::1', '2001:db8:1:2::7')]) {
      assert.equal(clientKey(address), key, address);
    }
    assert.equal(clientKey('::1'), '0:0:0:0::/64');
    assert.notEqual(clientKey('2001:db8:1:3::1'), key);
  });

  test('keeps text that is not an address as written, lowercased', () => {
    assert.equal(clientKey('unknown'), 'unknown');
    assert.equal(clientKey('1:2:3'), '1:2:3');
    assert.equal(clientKey('1::2::3'), '1::2::3');
  });

  test('reads IPv4 written inside IPv6, brackets and spaces', () => {
    assert.equal(clientKey('::1.2.3.4'), '1.2.3.4');
    assert.equal(clientKey('::ffff:0102:0304'), '1.2.3.4');
    assert.equal(clientKey('::ffff:0:1.2.3.4'), '1.2.3.4');
    assert.equal(clientKey('2001:db8:1:2::1.2.3.4'), '2001:db8:1:2::/64');
    assert.equal(clientKey('[2001:db8:1:2::1]'), '2001:db8:1:2::/64');
    assert.equal(clientKey(' 1.2.3.4 '), '1.2.3.4');
  });
});
