import { json, type RequestEvent } from '@sveltejs/kit';
import { isAdminEnabled } from './config.ts';
import { isRateLimited } from './ratelimit.ts';

/** JSON error with a plain-language message (never internals). */
export const fail = (status: number, message: string) => json({ message }, { status });

export const TOO_MANY = 'Too many attempts. Please wait 15 minutes and try again.';
export const NOT_SET_UP =
	"Sign-in for the content manager isn't switched on yet. Ask the site owner to finish the setup.";

/** Common guards for the passkey endpoints. Returns a Response to send, or null to continue. */
export function guard(event: RequestEvent): Response | null {
	if (!isAdminEnabled()) return fail(503, NOT_SET_UP);
	if (isRateLimited(event.getClientAddress())) return fail(429, TOO_MANY);
	return null;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
	try {
		const body = await request.json();
		return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
	} catch {
		return {};
	}
}

/** Wrap a JSON endpoint so unexpected failures (e.g. GitHub unreachable) get a plain message. */
export function safely<E extends RequestEvent>(handler: (event: E) => Promise<Response>) {
	return async (event: E): Promise<Response> => {
		try {
			return await handler(event);
		} catch (error) {
			// SvelteKit redirects/errors are thrown objects with a status; let them through
			if (error && typeof error === 'object' && 'status' in error) throw error;
			console.error(`Admin endpoint ${event.url.pathname} failed`, error);
			return fail(
				503,
				"We couldn't reach the content store just now. Please try again in a minute."
			);
		}
	};
}
