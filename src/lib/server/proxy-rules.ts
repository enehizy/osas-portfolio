import { REPO_NAME, REPO_OWNER } from './repo.ts';

export const GITHUB_API = 'https://api.github.com';
const REPO_PATH = `/repos/${REPO_OWNER}/${REPO_NAME}`.toLowerCase();

export type ProxyTarget =
	| { kind: 'redirect'; location: string }
	| { kind: 'user' }
	| { kind: 'graphql'; url: string }
	| { kind: 'rest'; url: string; isRepoRoot: boolean }
	| { kind: 'forbidden' }
	| { kind: 'not-found' };

/** REST paths the CMS may use: this repository (and below) and the rate-limit status. */
function isAllowedRestPath(path: string): boolean {
	const p = path.toLowerCase();
	return p === REPO_PATH || p.startsWith(`${REPO_PATH}/`) || p === '/rate_limit';
}

/**
 * Decide where a proxied request goes. `path` is the RAW (still percent-encoded) path after
 * `/admin/github`, so encoded slashes or dots can't smuggle in another repository.
 */
export function resolveProxyTarget(path: string, search: string): ProxyTarget {
	if (/%2e|%2f|%5c|\\/i.test(path)) return { kind: 'forbidden' };
	// Anything outside the API is a "view on GitHub" link.
	if (!path.startsWith('/api/'))
		return { kind: 'redirect', location: `https://github.com${path}${search}` };
	if (path === '/api/graphql') return { kind: 'graphql', url: `${GITHUB_API}/graphql` };
	if (!path.startsWith('/api/v3/')) return { kind: 'not-found' };

	const restPath = path.slice('/api/v3'.length);
	if (restPath === '/user') return { kind: 'user' };
	const url = new URL(`${GITHUB_API}${restPath}${search}`);
	if (url.origin !== GITHUB_API || !isAllowedRestPath(url.pathname)) return { kind: 'forbidden' };
	return { kind: 'rest', url: url.href, isRepoRoot: url.pathname.toLowerCase() === REPO_PATH };
}
