import { isAdminEnabled } from '#lib/server/config.ts';
import { findOpenInvite, hashToken, readTeam } from '#lib/server/team.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!isAdminEnabled()) return { invite: null };
	const { team } = await readTeam({ force: true });
	const invite = findOpenInvite(team, hashToken(params.token));
	return { invite: invite ? { name: invite.name } : null };
};
