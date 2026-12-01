import { redirect } from '@sveltejs/kit';
import { isAdminEnabled } from '#lib/server/config.ts';
import { getSessionMember } from '#lib/server/session.ts';
import { readTeam } from '#lib/server/team.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	if (!isAdminEnabled()) return { enabled: false, needsSetup: false };
	if (await getSessionMember(event)) redirect(303, '/admin');
	let needsSetup = false;
	try {
		needsSetup = (await readTeam()).team.members.length === 0;
	} catch {
		// GitHub unreachable: still show the sign-in button
	}
	return { enabled: true, needsSetup };
};
