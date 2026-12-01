/**
 * GitHub proxy for the CMS. The browser never sees a GitHub token: every request needs a valid
 * editor session, only this site's repository is reachable, and the server adds a short-lived,
 * repo-scoped GitHub App token.
 *
 * Sveltia CMS is configured with `api_root: <origin>/admin/github`, so it calls:
 *   /admin/github/api/v3/...      → https://api.github.com/...
 *   /admin/github/api/graphql     → https://api.github.com/graphql
 *   /admin/github/<owner>/<repo>… → "view on GitHub" links, redirected to github.com
 */
import { error, json, redirect } from '@sveltejs/kit';
import { installationToken } from '#lib/server/github.ts';
import { GITHUB_API, resolveProxyTarget } from '#lib/server/proxy-rules.ts';
import { REPO_OWNER } from '#lib/server/config.ts';
import { getSessionMember } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

const REQUEST_HEADERS = ['accept', 'content-type', 'if-none-match', 'if-modified-since'];
const RESPONSE_HEADERS = ['content-type', 'etag', 'last-modified', 'link', 'retry-after'];
const noStore = { 'cache-control': 'no-store' };

const handler: RequestHandler = async (event) => {
	const member = await getSessionMember(event);
	if (!member) return json({ message: 'Please sign in again.' }, { status: 401, headers: noStore });

	const target = resolveProxyTarget(
		event.url.pathname.slice('/admin/github'.length),
		event.url.search
	);
	switch (target.kind) {
		case 'redirect':
			redirect(302, target.location);
		// falls through (redirect throws)
		case 'forbidden':
			error(403, 'Not allowed');
		// falls through (error throws)
		case 'not-found':
			error(404, 'Not found');
		// falls through (error throws)
		case 'user':
			// No user behind an App token: answer with a stand-in for the signed-in editor.
			return json(
				{
					id: 0,
					login: 'cms-editor',
					name: member.name,
					email: null,
					avatar_url: '',
					html_url: `https://github.com/${REPO_OWNER}`
				},
				{ headers: noStore }
			);
	}

	const headers = new Headers({
		authorization: `Bearer ${await installationToken()}`,
		'user-agent': 'cms-proxy',
		'x-github-api-version': '2022-11-28'
	});
	for (const name of REQUEST_HEADERS) {
		const value = event.request.headers.get(name);
		if (value) headers.set(name, value);
	}

	const method = event.request.method;
	const upstream = await fetch(target.url, {
		method,
		headers,
		body: method === 'GET' || method === 'HEAD' ? undefined : await event.request.arrayBuffer()
	});

	const responseHeaders = new Headers(noStore);
	for (const name of RESPONSE_HEADERS) {
		const value = upstream.headers.get(name);
		if (value) responseHeaders.set(name, value);
	}
	for (const [name, value] of upstream.headers) {
		if (name.startsWith('x-ratelimit-')) responseHeaders.set(name, value);
	}
	const link = responseHeaders.get('link');
	if (link) {
		responseHeaders.set(
			'link',
			link.replaceAll(GITHUB_API, `${event.url.origin}/admin/github/api/v3`)
		);
	}

	// The App token can write, but GitHub reports `permissions` for a *user*. Tell the CMS it may push.
	if (method === 'GET' && target.kind === 'rest' && target.isRepoRoot && upstream.ok) {
		const repo = (await upstream.json()) as Record<string, unknown>;
		repo.permissions = { admin: false, maintain: false, push: true, triage: false, pull: true };
		responseHeaders.delete('etag');
		return json(repo, { status: upstream.status, headers: responseHeaders });
	}

	const body = upstream.status === 204 || upstream.status === 304 ? null : upstream.body;
	return new Response(body, { status: upstream.status, headers: responseHeaders });
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
