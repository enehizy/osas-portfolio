/**
 * Team store: members, their passkey PUBLIC keys, and open invites, kept in a JSON file in this
 * repository and read/written through the GitHub App. Public keys can't be used to sign in, and
 * invite tokens are stored only as SHA-256 hashes, so the file is safe in a public repo.
 */
import { createHash } from 'node:crypto';
import { github } from './github.ts';
import { REPO_BRANCH, REPO_NAME, REPO_OWNER, TEAM_FILE } from './config.ts';

export interface Passkey {
	id: string;
	/** base64url-encoded COSE public key */
	publicKey: string;
	counter: number;
	transports: string[];
	createdAt: string;
	lastUsedAt: string;
}

export interface Member {
	id: string;
	name: string;
	role: 'owner' | 'editor';
	createdAt: string;
	passkeys: Passkey[];
}

export interface Invite {
	/** SHA-256 (hex) of the invite token; the token itself is only ever shown once. */
	tokenHash: string;
	name: string;
	createdBy: string;
	expiresAt: string;
	usedAt?: string;
}

export interface Team {
	members: Member[];
	invites: Invite[];
}

export class TeamError extends Error {}

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const CONTENTS_PATH = `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${TEAM_FILE}`;
const FRESH_FOR_MS = 5_000;

let cache: { team: Team; sha: string | null; etag: string | null; checkedAt: number } | null = null;

function parseTeam(json: unknown): Team {
	const t = (json ?? {}) as Partial<Team>;
	return {
		members: Array.isArray(t.members) ? t.members : [],
		invites: Array.isArray(t.invites) ? t.invites : []
	};
}

/**
 * Current team. Revalidated with GitHub (conditional request, so a 304 costs no rate limit)
 * whenever the cached copy is older than a few seconds, so removals apply almost immediately.
 */
export async function readTeam({ force = false } = {}): Promise<{
	team: Team;
	sha: string | null;
}> {
	if (!force && cache && Date.now() - cache.checkedAt < FRESH_FOR_MS) return cache;

	const headers: Record<string, string> = {};
	if (cache?.etag && !force) headers['if-none-match'] = cache.etag;
	const res = await github(`${CONTENTS_PATH}?ref=${REPO_BRANCH}`, { headers });

	if (res.status === 304 && cache) {
		cache.checkedAt = Date.now();
		return cache;
	}
	if (res.status === 404) {
		cache = { team: parseTeam(null), sha: null, etag: null, checkedAt: Date.now() };
		return cache;
	}
	if (!res.ok) throw new Error(`Could not read the team file (${res.status})`);

	const body = (await res.json()) as { content: string; sha: string };
	const team = parseTeam(JSON.parse(Buffer.from(body.content, 'base64').toString('utf8')));
	cache = { team, sha: body.sha, etag: res.headers.get('etag'), checkedAt: Date.now() };
	return cache;
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Change the team and commit it. Writes are serialised in this process, and GitHub's `sha`
 * check makes them atomic across processes: if someone else wrote first, we re-read and re-apply
 * `change` (which re-validates, e.g. that an invite is still unused).
 */
export function updateTeam<T>(message: string, change: (team: Team) => T): Promise<T> {
	const run = async (): Promise<T> => {
		for (let attempt = 0; attempt < 3; attempt++) {
			const { team: current, sha } = await readTeam({ force: true });
			const team: Team = structuredClone(current);
			const result = change(team);
			const now = Date.now();
			team.invites = team.invites.filter((i) => !i.usedAt && Date.parse(i.expiresAt) > now);

			const res = await github(CONTENTS_PATH, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					// [skip ci]: team changes don't affect the site, so hosts needn't rebuild
					message: `CMS team: ${message} [skip ci]`,
					content: Buffer.from(JSON.stringify(team, null, '\t') + '\n').toString('base64'),
					branch: REPO_BRANCH,
					...(sha ? { sha } : {})
				})
			});
			if (res.status === 409 || res.status === 422) continue; // someone else wrote first
			if (!res.ok) throw new Error(`Could not save the team file (${res.status})`);

			const saved = (await res.json()) as { content: { sha: string } };
			cache = { team, sha: saved.content.sha, etag: null, checkedAt: Date.now() };
			return result;
		}
		throw new TeamError('Someone else changed the team at the same time. Please try again.');
	};
	const result = queue.then(run, run);
	queue = result.catch(() => {});
	return result;
}

export async function findMember(id: string): Promise<Member | null> {
	const { team } = await readTeam();
	return team.members.find((m) => m.id === id) ?? null;
}

/** Unused, unexpired invite with this token hash (see `hashToken`). */
export function findOpenInvite(team: Team, tokenHash: string): Invite | null {
	const invite = team.invites.find((i) => i.tokenHash === tokenHash);
	if (!invite || invite.usedAt || Date.parse(invite.expiresAt) <= Date.now()) return null;
	return invite;
}
