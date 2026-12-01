import { isAdminEnabled } from '#lib/server/config.ts';
import { readTeam } from '#lib/server/team.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!isAdminEnabled()) return { enabled: false, setupDone: false };
	const { team } = await readTeam({ force: true });
	return { enabled: true, setupDone: team.members.length > 0 };
};
