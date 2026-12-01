import { json } from '@sveltejs/kit';
import { guard, safely } from '#lib/server/http.ts';
import { loginOptions } from '#lib/server/passkeys.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

export const POST: RequestHandler = safely(async (event) => {
	const blocked = guard(event);
	if (blocked) return blocked;
	return json(await loginOptions(event));
});
