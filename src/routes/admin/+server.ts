import { redirect } from '@sveltejs/kit';
import { cmsPage, notConfiguredPage } from '#lib/server/cms/page.ts';
import { isAdminEnabled } from '#lib/server/config.ts';
import { getSessionMember } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

const html = (body: string, status = 200) =>
	new Response(body, {
		status,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
	});

export const GET: RequestHandler = async (event) => {
	if (!isAdminEnabled()) return html(notConfiguredPage(), 503);
	if (!(await getSessionMember(event))) redirect(303, '/admin/login');
	return html(cmsPage());
};
