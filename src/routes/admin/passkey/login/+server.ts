import { json } from '@sveltejs/kit';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { fail, guard, readJson } from '#lib/server/http.ts';
import { completeLogin, PasskeyError } from '#lib/server/passkeys.ts';
import { recordFailure } from '#lib/server/ratelimit.ts';
import { startSession } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

export const POST: RequestHandler = async (event) => {
	const blocked = guard(event);
	if (blocked) return blocked;
	const body = await readJson(event.request);
	if (!body.response || typeof body.response !== 'object') {
		return fail(400, 'Something went wrong. Please try again.');
	}
	try {
		const member = await completeLogin(event, body.response as AuthenticationResponseJSON);
		startSession(event, member.id);
		return json({ ok: true });
	} catch (error) {
		if (error instanceof PasskeyError) {
			if (error.countsAsFailure) recordFailure(event.getClientAddress());
			return fail(error.status, error.message);
		}
		console.error('Passkey sign-in failed', error);
		return fail(500, 'Something went wrong on our side. Please try again in a minute.');
	}
};
