import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';

import { planOf } from './entitlements.ts';

export type User = { id: string; email: string };
export type Profile = { id: string; kind: 'owner' | 'child'; name: string; picture: string | null };
/** What a session may reach: the whole account (the parent), or one profile (a child's token). */
export type SessionScope = { kind: 'account' } | { kind: 'profile'; profileId: string };
export type AuthEnv = { Variables: { user: User; token: string; scope: SessionScope } };

/**
 * Which proxy, if any, sits in front of the server and says who the client is:
 * `cloudflare` reads CF-Connecting-IP, `x-forwarded-for` the last X-Forwarded-For entry
 * (the one the proxy added). Unset, only the socket peer counts and those headers are ignored,
 * since any client can send them.
 */
export type TrustProxy = 'cloudflare' | 'x-forwarded-for';
export type AccountOptions = {
  signupsPerAddress?: number;
  hash?: (password: string) => Promise<string>;
  trustProxy?: TrustProxy;
};
/** `device`: the device token the server gave this device before, when it sent a well-formed one. */
type Credentials = { email: string; password: string; device?: string };
type ErrorBody = { error: string; field?: 'email' | 'password' };

const SESSION_DAYS = 90;
/** A session is renewed when used with less than this left: at most once a day, so most reads stay reads. */
const RENEW_BELOW_DAYS = SESSION_DAYS - 1;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 256;
const MAX_EMAIL = 254;
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = 24 * 60 * 60 * 1000;
/** Failed sign-ins per email from one client address in `FAILURE_WINDOW`. */
const MAX_FAILURES = 10;
/**
 * Failed sign-ins for one email in `FAILURE_WINDOW` from all clients without a device token the
 * account knows, past which only devices the account knows may still try (guesses spread over
 * many addresses).
 */
export const MAX_FAILURES_PER_EMAIL = 20;
/** How long a device the account signed up or signed in on stays known. */
const DEVICE_DAYS = 180;
/** A device token as the server makes them: 32 random bytes, base64url. */
const DEVICE_SHAPE = /^[A-Za-z0-9_-]{43}$/;
const DEVICE_BUCKET = 'device:';
const FAILURE_WINDOW = 15 * 60 * 1000;
/** Sign-ups allowed per email, and by default per client address, in `SIGNUP_WINDOW`. */
export const MAX_SIGNUPS = 5;
/** Sign-ups per client address per window: higher than per email, because mobile networks in Vietnam put many people behind one address (CGNAT). */
export const MAX_SIGNUPS_PER_ADDRESS = 30;
const SIGNUP_WINDOW = 15 * 60 * 1000;

const unauthorized: ErrorBody = { error: 'unauthorized' };
const forbidden: ErrorBody = { error: 'forbidden' };
const invalidCredentials: ErrorBody = { error: 'invalid_credentials' };
const tooManySignups: ErrorBody = { error: 'too_many_signups' };

/**
 * Sign-up, sign-in, sign-out and `GET /api/me`, mounted at `/api`.
 * `now` is injected so tests can move the clock. `signupsPerAddress` caps sign-ups from one
 * client address per 15 minutes. `hash` hashes a new password (tests count its calls).
 * `trustProxy` says which forwarded header names the client address (see `TrustProxy`).
 */
export function accountRoutes(
  db: DatabaseSync,
  now: () => Date,
  { signupsPerAddress = MAX_SIGNUPS_PER_ADDRESS, hash = hashPassword, trustProxy }: AccountOptions = {},
) {
  const app = new Hono<AuthEnv>();
  const requireUser = requireUserMiddleware(db, now);
  const requireAccount = requireAccountMiddleware(db, now);
  app.use('/auth/*', bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json({ error: 'invalid_body' }, 413) }));

  app.post('/auth/signup', async (c) => {
    const address = clientAddress(c, trustProxy);
    if (!countSignup(db, 'address', address, signupsPerAddress, now())) return c.json(tooManySignups, 429);
    const input = await readCredentials(c);
    if ('error' in input) return c.json(input, 400);
    if (!countSignup(db, 'email', input.email, MAX_SIGNUPS, now())) return c.json(tooManySignups, 429);
    if (input.password.length < MIN_PASSWORD || input.password.length > MAX_PASSWORD) {
      return c.json({ error: 'weak_password', field: 'password' } satisfies ErrorBody, 400);
    }
    const passwordHash = await hash(input.password);
    const user = createUser(db, input.email, passwordHash, now());
    if (!user) return c.json({ error: 'email_taken', field: 'email' } satisfies ErrorBody, 409);
    return c.json({ ...signedIn(db, user, now()), device: rememberDevice(db, user.id, undefined, now()) }, 201);
  });

  app.post('/auth/signin', async (c) => {
    const input = await readCredentials(c);
    if ('error' in input) return c.json(invalidCredentials, 401);
    const row = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(input.email);
    const knownDevice =
      row !== undefined && input.device !== undefined && isKnownDevice(db, String(row.id), input.device, now());
    // A device the account knows counts on its own, whatever address it connects from.
    const device = knownDevice && input.device ? DEVICE_BUCKET + sha256(input.device) : undefined;
    const client = countAttempt(db, input.email, device, clientAddress(c, trustProxy), now());
    if (client === undefined) {
      return c.json({ error: 'too_many_attempts' } satisfies ErrorBody, 429);
    }
    // An unknown email still pays for one scrypt, so timing does not reveal which emails exist.
    const matches = await verifyPassword(input.password, row ? String(row.password_hash) : await dummyHash());
    if (!row || !matches) return c.json(invalidCredentials, 401);
    db.prepare('DELETE FROM signin_failures WHERE email = ? AND address = ?').run(input.email, client);
    const user = { id: String(row.id), email: String(row.email) };
    return c.json({ ...signedIn(db, user, now()), device: rememberDevice(db, user.id, knownDevice ? input.device : undefined, now()) });
  });

  app.post('/auth/signout', requireUser, (c) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(c.get('token')));
    return c.body(null, 204);
  });

  app.get('/me', requireAccount, (c) => {
    const user = c.get('user');
    return c.json({ user, profiles: profilesOf(db, user.id), plan: planOf(db, user.id, now()) });
  });

  // Any session, a child's too: a child's plan is its parent's, since its session belongs to the parent's user.
  app.get('/plan', requireUser, (c) => c.json({ plan: planOf(db, c.get('user').id, now()) }));

  return app;
}

/**
 * Sets `user`, `token` and `scope` from a valid `Authorization: Bearer` session token, or
 * answers 401. Any session passes, including a child's profile-scoped one.
 */
export function requireUserMiddleware(db: DatabaseSync, now: () => Date): MiddlewareHandler<AuthEnv> {
  return sessionMiddleware(db, now, { accountOnly: false });
}

/** Like `requireUserMiddleware`, but a child's profile-scoped session answers 403. */
export function requireAccountMiddleware(db: DatabaseSync, now: () => Date): MiddlewareHandler<AuthEnv> {
  return sessionMiddleware(db, now, { accountOnly: true });
}

function sessionMiddleware(db: DatabaseSync, now: () => Date, { accountOnly }: { accountOnly: boolean }) {
  const middleware: MiddlewareHandler<AuthEnv> = async (c, next) => {
    const token = /^Bearer ([A-Za-z0-9_-]+)$/.exec(c.req.header('authorization') ?? '')?.[1];
    const session = token === undefined ? undefined : sessionForToken(db, token, now());
    if (!token || !session) return c.json(unauthorized, 401);
    if (accountOnly && session.scope.kind !== 'account') return c.json(forbidden, 403);
    c.set('user', session.user);
    c.set('token', token);
    c.set('scope', session.scope);
    await next();
  };
  return middleware;
}

/** Starts a session that reaches only `profileId`, one of `user`'s child profiles. */
export function startProfileSession(db: DatabaseSync, user: User, profileId: string, at: Date): string {
  return insertSession(db, user.id, profileId, at);
}

async function readCredentials(c: Context): Promise<Credentials | ErrorBody> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return { error: 'invalid_body' };
  }
  if (typeof body !== 'object' || body === null) return { error: 'invalid_body' };
  const { email, password } = body as Record<string, unknown>;
  const normalised = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (normalised.length > MAX_EMAIL || !EMAIL_SHAPE.test(normalised)) {
    return { error: 'invalid_email', field: 'email' };
  }
  if (typeof password !== 'string') return { error: 'weak_password', field: 'password' };
  const { device } = body as Record<string, unknown>;
  // A missing or malformed device token is no token: the device gets a new one.
  return typeof device === 'string' && DEVICE_SHAPE.test(device)
    ? { email: normalised, password, device }
    : { email: normalised, password };
}

/** Inserts the user and their owner profile; undefined when the email is taken. */
function createUser(db: DatabaseSync, email: string, passwordHash: string, at: Date): User | undefined {
  const user = { id: randomUUID(), email };
  db.exec('BEGIN IMMEDIATE');
  try {
    const inserted = db
      .prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (email) DO NOTHING')
      .run(user.id, email, passwordHash, at.getTime());
    if (inserted.changes === 0) {
      db.exec('ROLLBACK');
      return undefined;
    }
    db.prepare("INSERT INTO profiles (id, user_id, kind, created_at) VALUES (?, ?, 'owner', ?)").run(
      randomUUID(),
      user.id,
      at.getTime(),
    );
    db.exec('COMMIT');
    return user;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function signedIn(db: DatabaseSync, user: User, at: Date) {
  const token = insertSession(db, user.id, null, at);
  return { token, user, profiles: profilesOf(db, user.id) };
}

/** Returns the new token; only its hash is stored. `profileId` null means the whole account. */
function insertSession(db: DatabaseSync, userId: string, profileId: string | null, at: Date): string {
  const token = randomBytes(32).toString('base64url');
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, profile_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
  ).run(sha256(token), userId, profileId, at.getTime(), at.getTime() + SESSION_DAYS * DAY);
  return token;
}

/** The live session for `token`, if any; its expiry slides to 90 days from `at` (no absolute maximum). */
function sessionForToken(db: DatabaseSync, token: string, at: Date): { user: User; scope: SessionScope } | undefined {
  const tokenHash = sha256(token);
  const row = db
    .prepare(
      `SELECT users.id, users.email, sessions.profile_id, sessions.expires_at FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
    )
    .get(tokenHash, at.getTime());
  if (!row) return undefined;
  if (Number(row.expires_at) - at.getTime() < RENEW_BELOW_DAYS * DAY) {
    db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(at.getTime() + SESSION_DAYS * DAY, tokenHash);
  }
  const scope: SessionScope =
    row.profile_id === null ? { kind: 'account' } : { kind: 'profile', profileId: String(row.profile_id) };
  return { user: { id: String(row.id), email: String(row.email) }, scope };
}

/**
 * Counts a sign-in attempt for `email` as a failure before its password is checked, so parallel
 * attempts cannot all pass the limit while scrypt runs (a right password clears the count for the
 * client it was counted under). Returns that client, or undefined when the attempt is refused.
 * - `device` (`device:<hash>`, for a device the account knows) is counted first: 10 failures per
 *   email in the last 15 minutes, which nobody else's failures count against, so someone who knows
 *   a learner's email cannot lock the learner out of a device they signed in on.
 * - Without one, or once the device has had its 10 (its token may have been read off a shared
 *   computer), the client address is counted: 10 for this email from this address, and 20 for this
 *   email from all addresses together.
 * Nothing counts failures per address over many emails, so a shared address (a carrier NAT) never
 * blocks the learners behind it. Older rows are deleted. Synchronous from check to insert, so no
 * other request runs in between.
 */
function countAttempt(db: DatabaseSync, email: string, device: string | undefined, address: string, at: Date): string | undefined {
  db.prepare('DELETE FROM signin_failures WHERE failed_at <= ?').run(at.getTime() - FAILURE_WINDOW);
  const failures = (client: string) =>
    Number(db.prepare('SELECT count(*) AS n FROM signin_failures WHERE email = ? AND address = ?').get(email, client)?.n);
  const record = (client: string) => {
    db.prepare('INSERT INTO signin_failures (email, address, failed_at) VALUES (?, ?, ?)').run(email, client, at.getTime());
    return client;
  };
  if (device !== undefined && failures(device) < MAX_FAILURES) return record(device);
  if (failures(address) >= MAX_FAILURES) return undefined;
  const all = db
    .prepare("SELECT count(*) AS n FROM signin_failures WHERE email = ? AND address NOT LIKE 'device:%'")
    .get(email);
  if (Number(all?.n) >= MAX_FAILURES_PER_EMAIL) return undefined;
  return record(address);
}

/** Whether `userId` signed up or signed in with `device` in the last 180 days. */
function isKnownDevice(db: DatabaseSync, userId: string, device: string, at: Date): boolean {
  const row = db
    .prepare('SELECT 1 FROM signin_devices WHERE user_id = ? AND device_hash = ? AND seen_at > ?')
    .get(userId, sha256(device), at.getTime() - DEVICE_DAYS * DAY);
  return row !== undefined;
}

/**
 * Called only after the right password: remembers the device for `userId` and returns its token:
 * `known`, a token the server already made for this account, or else a new one. A token the
 * client chose, or one made for another account, is never kept. Only the hash is stored.
 */
function rememberDevice(db: DatabaseSync, userId: string, known: string | undefined, at: Date): string {
  const token = known ?? randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM signin_devices WHERE seen_at <= ?').run(at.getTime() - DEVICE_DAYS * DAY);
  db.prepare(
    'INSERT INTO signin_devices (user_id, device_hash, seen_at) VALUES (?, ?, ?) ON CONFLICT (user_id, device_hash) DO UPDATE SET seen_at = excluded.seen_at',
  ).run(userId, sha256(token), at.getTime());
  return token;
}

/**
 * The client's address for the rate limits. Forwarded headers count only when `trustProxy`
 * names the proxy in front (the server must then be reachable only through it); otherwise,
 * or when the header is missing or blank, the socket peer.
 */
function clientAddress(c: Context, trustProxy: TrustProxy | undefined): string {
  const peer = getConnInfo(c).remote.address ?? 'unknown';
  let address = peer;
  if (trustProxy === 'cloudflare') address = c.req.header('cf-connecting-ip')?.trim() || peer;
  if (trustProxy === 'x-forwarded-for') address = c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() || peer;
  return clientKey(address);
}

/**
 * One key per client: an IPv4 address written inside IPv6 (mapped, translated or compatible) is
 * that IPv4 address, and an IPv6 address is its /64 (one home or phone gets a whole /64, so each
 * of its addresses is not a new client). Anything else is kept as written, trimmed and lowercased.
 */
export function clientKey(address: string): string {
  const text = address.trim().toLowerCase().replace(/^\[(.*)\]$/, '$1').replace(/%.*$/, '');
  if (!text.includes(':')) return text;
  const groups = expandIPv6(text);
  if (!groups) return text;
  const zero = (from: number, to: number) => groups.slice(from, to).every((group) => group === 0);
  const dotted = /\d+\.\d+\.\d+\.\d+$/.test(text);
  const mapped = zero(0, 5) && groups[5] === 0xffff;
  const translated = zero(0, 4) && groups[4] === 0xffff && groups[5] === 0;
  if (mapped || translated || (dotted && zero(0, 6))) {
    return [groups[6] >> 8, groups[6] & 0xff, groups[7] >> 8, groups[7] & 0xff].join('.');
  }
  return `${groups.slice(0, 4).map((group) => group.toString(16)).join(':')}::/64`;
}

/** The 8 groups of an IPv6 address (a final dotted IPv4 part is two groups), or undefined when it is not one. */
function expandIPv6(text: string): number[] | undefined {
  let rest = text;
  const tail: string[] = [];
  const ipv4 = /(?:^|:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text);
  if (ipv4) {
    const bytes = ipv4.slice(1).map(Number);
    if (bytes.some((byte) => byte > 255)) return undefined;
    // What is before the IPv4 part, keeping a "::" that ends it but not a single ":".
    rest = text.slice(0, text.length - ipv4[0].length + (ipv4[0].startsWith(':') ? 1 : 0));
    if (rest.endsWith(':') && !rest.endsWith('::')) rest = rest.slice(0, -1);
    tail.push(((bytes[0] << 8) | bytes[1]).toString(16), ((bytes[2] << 8) | bytes[3]).toString(16));
  }
  const halves = rest.split('::');
  if (halves.length > 2) return undefined;
  const part = (half: string) => (half === '' ? [] : half.split(':'));
  const head = part(halves[0]);
  const after = halves.length === 2 ? [...part(halves[1]), ...tail] : [];
  const before = halves.length === 2 ? head : [...head, ...tail];
  const missing = 8 - before.length - after.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return undefined;
  const groups = [...before, ...Array<string>(halves.length === 2 ? missing : 0).fill('0'), ...after];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return undefined;
  return groups.map((group) => parseInt(group, 16));
}

/**
 * Records a sign-up attempt for `value` before any password is hashed, whatever it answers,
 * so parallel attempts cannot all pass while scrypt runs. False, recording nothing, when
 * `limit` attempts in the last 15 minutes already did; older ones are deleted.
 * Synchronous from check to insert, so no other request runs in between.
 */
function countSignup(db: DatabaseSync, kind: 'email' | 'address', value: string, limit: number, at: Date): boolean {
  db.prepare('DELETE FROM signup_attempts WHERE attempted_at <= ?').run(at.getTime() - SIGNUP_WINDOW);
  const row = db.prepare('SELECT count(*) AS n FROM signup_attempts WHERE kind = ? AND value = ?').get(kind, value);
  if (Number(row?.n) >= limit) return false;
  db.prepare('INSERT INTO signup_attempts (kind, value, attempted_at) VALUES (?, ?, ?)').run(kind, value, at.getTime());
  return true;
}

export function profilesOf(db: DatabaseSync, userId: string): Profile[] {
  return db
    .prepare('SELECT id, kind, name, picture FROM profiles WHERE user_id = ? ORDER BY created_at, rowid')
    .all(userId)
    .map(toProfile);
}

/** One of `userId`'s profiles by id, or undefined (also for another user's profile). */
export function profileOf(db: DatabaseSync, userId: string, profileId: string): Profile | undefined {
  const row = db.prepare('SELECT id, kind, name, picture FROM profiles WHERE id = ? AND user_id = ?').get(profileId, userId);
  return row ? toProfile(row) : undefined;
}

function toProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    kind: row.kind === 'child' ? 'child' : 'owner',
    name: String(row.name),
    picture: row.picture === null ? null : String(row.picture),
  };
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

// scrypt with N=2^14, r=8, p=1 (the OWASP minimum), 16-byte salt, 64-byte key.
const SCRYPT = { N: 16384, r: 8, p: 1, keyLength: 64 };

function deriveKey(password: string, salt: Buffer, params = SCRYPT): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, params.keyLength, { N: params.N, r: params.r, p: params.p }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);
  const { N, r, p } = SCRYPT;
  return `scrypt$${N}$${r}$${p}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

let dummy: Promise<string> | undefined;
function dummyHash(): Promise<string> {
  dummy ??= hashPassword(randomBytes(16).toString('hex'));
  return dummy;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, N, r, p, salt, key] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !key) return false;
  const expected = Buffer.from(key, 'base64url');
  const params = { N: Number(N), r: Number(r), p: Number(p), keyLength: expected.length };
  const actual = await deriveKey(password, Buffer.from(salt, 'base64url'), params);
  return timingSafeEqual(actual, expected);
}
