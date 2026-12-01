import { json } from '@sveltejs/kit';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';
import { fail, guard, readJson } from '#lib/server/http.ts';
import { completeRegistration, PasskeyError } from '#lib/server/passkeys.ts';
import { recordFailure } from '#lib/server/ratelimit.ts';
import { getSessionMember, startSession } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

/** Step 2 of creating a passkey: verify it, save the public key, sign in. */
export const POST: RequestHandler = async (event) => {
	const blocked = guard(event);
	if (blocked) return blocked;
	const body = await readJson(event.request);
	if (!body.response || typeof body.response !== 'object') {
		return fail(400, 'Something went wrong. Please try again.');
	}
	try {
		const sessionMember = await getSessionMember(event);
		const member = await completeRegistration(
			event,
			body.response as RegistrationResponseJSON,
			sessionMember
		);
		startSession(event, member.id);
		return json({ ok: true });
	} catch (error) {
		if (error instanceof PasskeyError) {
			if (error.countsAsFailure) recordFailure(event.getClientAddress());
			return fail(error.status, error.message);
		}
		console.error('Passkey registration failed', error);
		return fail(500, 'Something went wrong on our side. Please try again in a minute.');
	}
};
