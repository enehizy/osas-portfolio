import { error } from '@sveltejs/kit';
import { isPreviewKey } from '#lib/content.svelte.ts';
import { getSessionMember } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	if (!(await getSessionMember(event))) error(401, 'Please sign in.');
	const { key } = event.params;
	if (!isPreviewKey(key)) error(404, 'Not found');
	return { key };
};
