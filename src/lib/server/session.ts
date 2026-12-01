/**
 * Signed cookies: the 12-hour editor session and the 5-minute, read-once WebAuthn challenge.
 * Format: `<payload>.<expiresUnix>.<HMAC-SHA256>`, keyed from server secrets so rotating
 * ADMIN_SETUP_CODE or the GitHub App key signs everyone out.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { adminEnv } from './config.ts';
import { findMember, type Member } from './team.ts';

const SESSION_COOKIE = 'cms_session';
const CHALLENGE_COOKIE = 'cms_challenge';
const SESSION_SECONDS = 12 * 60 * 60;
const CHALLENGE_SECONDS = 5 * 60;

function signingKey(): Buffer {
	const env = adminEnv();
	if (!env) throw new Error('The content manager is not configured.');
	return createHash('sha256')
		.update(`cms-cookie-key\0${env.setupCode}\0${env.privateKey}`)
		.digest();
}

const hmac = (purpose: string, data: string) =>
	createHmac('sha256', signingKey()).update(`${purpose}\0${data}`).digest('base64url');

/** Constant-time compare: hash both sides to fixed-length digests first (hides length too). */
export function safeEqual(a: string, b: string): boolean {
	const da = createHash('sha256').update(a).digest();
	const db = createHash('sha256').update(b).digest();
	return timingSafeEqual(da, db);
}

function seal(purpose: string, payload: string, seconds: number): string {
	const expires = Math.floor(Date.now() / 1000) + seconds;
	return `${payload}.${expires}.${hmac(purpose, `${payload}.${expires}`)}`;
}

function unseal(purpose: string, value: string | undefined): string | null {
	if (!value) return null;
	const parts = value.split('.');
	if (parts.length !== 3) return null;
	const [payload, expires, signature] = parts;
	if (!safeEqual(signature, hmac(purpose, `${payload}.${expires}`))) return null;
	if (!(Number(expires) > Date.now() / 1000)) return null;
	return payload;
}

const cookieOptions = (event: RequestEvent, maxAge: number) => ({
	path: '/admin',
	httpOnly: true,
	secure: event.url.protocol === 'https:',
	sameSite: 'strict' as const,
	maxAge
});

// --- Session -------------------------------------------------------------------------------

export function startSession(event: RequestEvent, memberId: string) {
	event.cookies.set(
		SESSION_COOKIE,
		seal('session', memberId, SESSION_SECONDS),
		cookieOptions(event, SESSION_SECONDS)
	);
}

export function endSession(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/admin' });
}

/**
 * The signed-in member, or null. Always looked up in the team store, so removing someone signs
 * them out on their next request.
 */
export async function getSessionMember(event: RequestEvent): Promise<Member | null> {
	if (!adminEnv()) return null;
	const memberId = unseal('session', event.cookies.get(SESSION_COOKIE));
	if (!memberId) return null;
	return findMember(memberId);
}

// --- WebAuthn challenge ----------------------------------------------------------------------

export type Challenge =
	| { purpose: 'login'; challenge: string }
	| {
			purpose: 'register';
			challenge: string;
			mode: 'setup' | 'join' | 'device';
			memberId: string;
			name: string;
			inviteHash?: string;
	  };

export function setChallenge(event: RequestEvent, challenge: Challenge) {
	const payload = Buffer.from(JSON.stringify(challenge)).toString('base64url');
	event.cookies.set(
		CHALLENGE_COOKIE,
		seal('challenge', payload, CHALLENGE_SECONDS),
		cookieOptions(event, CHALLENGE_SECONDS)
	);
}

/** Read and delete the challenge (read-once). */
export function takeChallenge(event: RequestEvent): Challenge | null {
	const value = event.cookies.get(CHALLENGE_COOKIE);
	event.cookies.delete(CHALLENGE_COOKIE, { path: '/admin' });
	const payload = unseal('challenge', value);
	if (!payload) return null;
	try {
		return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Challenge;
	} catch {
		return null;
	}
}
