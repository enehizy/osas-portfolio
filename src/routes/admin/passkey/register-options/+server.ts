import { json } from '@sveltejs/kit';
import { adminEnv } from '#lib/server/config.ts';
import { fail, guard, safely, readJson, TOO_MANY } from '#lib/server/http.ts';
import { newMemberId, registrationOptions } from '#lib/server/passkeys.ts';
import { isRateLimited, recordFailure } from '#lib/server/ratelimit.ts';
import { getSessionMember, safeEqual } from '#lib/server/session.ts';
import { findOpenInvite, hashToken, readTeam } from '#lib/server/team.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

/** Step 1 of creating a passkey: first owner (setup), invited editor (join), or extra device. */
export const POST: RequestHandler = safely(async (event) => {
	const blocked = guard(event);
	if (blocked) return blocked;
	const body = await readJson(event.request);
	const ip = event.getClientAddress();

	if (body.mode === 'setup') {
		const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
		const code = typeof body.code === 'string' ? body.code.trim() : '';
		if (!name) return fail(400, 'Please enter your name.');
		if (!safeEqual(code, adminEnv()!.setupCode)) {
			recordFailure(ip);
			return isRateLimited(ip) ? fail(429, TOO_MANY) : fail(403, "That setup code isn't right.");
		}
		const { team } = await readTeam({ force: true });
		if (team.members.length > 0) {
			return fail(409, 'Setup has already been done. Please sign in instead.');
		}
		return json(await registrationOptions(event, 'setup', { id: newMemberId(), name }));
	}

	if (body.mode === 'join') {
		const token = typeof body.token === 'string' ? body.token : '';
		const inviteHash = hashToken(token);
		const { team } = await readTeam({ force: true });
		const invite = token ? findOpenInvite(team, inviteHash) : null;
		if (!invite) {
			recordFailure(ip);
			return fail(410, 'This invite link has already been used or has expired.');
		}
		return json(
			await registrationOptions(event, 'join', { id: newMemberId(), name: invite.name }, inviteHash)
		);
	}

	if (body.mode === 'device') {
		const member = await getSessionMember(event);
		if (!member) return fail(401, 'Please sign in again.');
		return json(await registrationOptions(event, 'device', member));
	}

	return fail(400, 'Something went wrong. Please reload the page and try again.');
});
