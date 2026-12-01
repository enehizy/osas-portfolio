import { error } from '@sveltejs/kit';
import { parseDocument } from 'yaml';
import { getSessionMember } from '#lib/server/session.ts';
import source from '#lib/server/cms/config.yml?raw';
import type { RequestHandler } from './$types';

export const prerender = false;

/** CMS config, for signed-in editors only. Points the CMS at our GitHub proxy. */
export const GET: RequestHandler = async (event) => {
	if (!(await getSessionMember(event))) error(401, 'Please sign in.');
	const doc = parseDocument(source);
	doc.setIn(['backend', 'api_root'], `${event.url.origin}/admin/github`);
	return new Response(doc.toString(), {
		headers: { 'content-type': 'application/yaml; charset=utf-8', 'cache-control': 'no-store' }
	});
};
