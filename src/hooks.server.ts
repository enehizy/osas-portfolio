import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { getSessionMember } from '#lib/server/session.ts';

/** Security headers and CSRF check for everything under /admin. */
export const handle: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;
	const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
	if (!isAdmin) return resolve(event);

	// Old links
	if (pathname === '/admin/index.html') redirect(308, '/admin');

	// The preview renders in the browser only (ssr = false), so check the session for the page itself.
	if (pathname.startsWith('/admin/preview/') && !(await getSessionMember(event))) {
		return new Response('Please sign in.', {
			status: 401,
			headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
		});
	}

	// JSON endpoints aren't covered by SvelteKit's form CSRF check: require same-origin requests.
	const method = event.request.method;
	if (method !== 'GET' && method !== 'HEAD') {
		const origin = event.request.headers.get('origin');
		if (origin !== event.url.origin) {
			return new Response('Forbidden', { status: 403, headers: { 'cache-control': 'no-store' } });
		}
	}

	const response = await resolve(event);
	response.headers.set('x-robots-tag', 'noindex, nofollow');
	response.headers.set('cache-control', 'no-store');
	response.headers.set('content-security-policy', "frame-ancestors 'self'");
	response.headers.set('referrer-policy', 'same-origin');
	return response;
};
