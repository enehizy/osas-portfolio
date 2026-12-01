import { ADMIN_SETUP_CODE, GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY } from '$app/env/private';

export { REPO_BRANCH, REPO_NAME, REPO_OWNER } from './repo.ts';

/** Team members and their passkey PUBLIC keys, committed to the repo (no database needed). */
export const TEAM_FILE = '.cms/team.json';

export const SITE_NAME = 'Osamudiame Enehizena';

export function adminEnv() {
	if (!ADMIN_SETUP_CODE || !GITHUB_APP_ID || !GITHUB_APP_PRIVATE_KEY) return null;
	return {
		setupCode: ADMIN_SETUP_CODE,
		appId: GITHUB_APP_ID,
		privateKey: GITHUB_APP_PRIVATE_KEY
	};
}

export const isAdminEnabled = () => adminEnv() !== null;
