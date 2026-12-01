import { createPrivateKey, sign, type KeyObject } from 'node:crypto';
import { adminEnv, REPO_NAME, REPO_OWNER } from './config.ts';

import { GITHUB_API } from './proxy-rules.ts';

export { GITHUB_API };

const baseHeaders = {
	accept: 'application/vnd.github+json',
	'user-agent': 'cms-proxy',
	'x-github-api-version': '2022-11-28'
};

let cachedKey: { source: string; key: KeyObject } | null = null;

/** Accept the App's private key as PEM (with `\n` escapes) or as base64-encoded PEM. */
function privateKey(): KeyObject {
	const env = adminEnv();
	if (!env) throw new Error('The content manager is not configured.');
	if (cachedKey?.source === env.privateKey) return cachedKey.key;
	let pem = env.privateKey.trim();
	if (!pem.includes('-----BEGIN')) pem = Buffer.from(pem, 'base64').toString('utf8');
	pem = pem.replace(/\\n/g, '\n');
	cachedKey = { source: env.privateKey, key: createPrivateKey(pem) };
	return cachedKey.key;
}

const b64url = (input: string | Buffer) => Buffer.from(input).toString('base64url');

/** Short-lived JWT that authenticates as the GitHub App itself (RS256, max 10 min). */
function appJwt(): string {
	const env = adminEnv()!;
	const now = Math.floor(Date.now() / 1000);
	const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
	const payload = b64url(JSON.stringify({ iat: now - 60, exp: now + 9 * 60, iss: env.appId }));
	const signature = sign('sha256', Buffer.from(`${header}.${payload}`), privateKey());
	return `${header}.${payload}.${b64url(signature)}`;
}

let cachedToken: { token: string; expiresAt: number } | null = null;
let pendingToken: Promise<string> | null = null;

async function mintInstallationToken(): Promise<string> {
	const jwt = appJwt();
	const auth = { ...baseHeaders, authorization: `Bearer ${jwt}` };

	const install = await fetch(`${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/installation`, {
		headers: auth
	});
	if (!install.ok) {
		throw new Error(
			`GitHub App is not installed on ${REPO_OWNER}/${REPO_NAME} (${install.status})`
		);
	}
	const { id } = (await install.json()) as { id: number };

	const res = await fetch(`${GITHUB_API}/app/installations/${id}/access_tokens`, {
		method: 'POST',
		headers: { ...auth, 'content-type': 'application/json' },
		body: JSON.stringify({ repositories: [REPO_NAME], permissions: { contents: 'write' } })
	});
	if (!res.ok) throw new Error(`Could not create a GitHub installation token (${res.status})`);
	const { token, expires_at } = (await res.json()) as { token: string; expires_at: string };
	cachedToken = { token, expiresAt: Date.parse(expires_at) };
	return token;
}

/**
 * Installation token scoped to this one repository with Contents: write only. Cached until
 * 5 minutes before it expires. Never sent to the browser.
 */
export async function installationToken(): Promise<string> {
	if (cachedToken && cachedToken.expiresAt - 5 * 60_000 > Date.now()) return cachedToken.token;
	pendingToken ??= mintInstallationToken().finally(() => (pendingToken = null));
	return pendingToken;
}

/** Call the GitHub REST API as the App installation. `path` starts with `/`. */
export async function github(path: string, init: RequestInit = {}): Promise<Response> {
	const token = await installationToken();
	const headers = new Headers(init.headers);
	for (const [k, v] of Object.entries(baseHeaders)) if (!headers.has(k)) headers.set(k, v);
	headers.set('authorization', `Bearer ${token}`);
	return fetch(`${GITHUB_API}${path}`, { ...init, headers });
}
