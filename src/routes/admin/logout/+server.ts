import { redirect } from '@sveltejs/kit';
import { endSession } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

export const prerender = false;

export const GET: RequestHandler = ({ cookies }) => {
	endSession(cookies);
	redirect(303, '/admin/login');
};
