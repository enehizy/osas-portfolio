import { randomBytes } from 'node:crypto';
import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { getSessionMember } from '#lib/server/session.ts';
import { hashToken, readTeam, TeamError, updateTeam, type Member } from '#lib/server/team.ts';
import type { Actions, PageServerLoad } from './$types';

const INVITE_HOURS = 24;

async function requireMember(event: RequestEvent) {
	const member = await getSessionMember(event);
	if (!member) redirect(303, '/admin/login');
	return member;
}

export const load: PageServerLoad = async (event) => {
	const me = await requireMember(event);
	const { team } = await readTeam({ force: true });
	const now = Date.now();
	const nameOf = (id: string) => team.members.find((m) => m.id === id)?.name ?? 'someone';
	return {
		me: { id: me.id, role: me.role },
		members: team.members.map((m) => ({
			id: m.id,
			name: m.name,
			role: m.role,
			devices: m.passkeys.length,
			createdAt: m.createdAt,
			lastUsedAt:
				m.passkeys
					.map((p) => p.lastUsedAt)
					.sort()
					.at(-1) ?? m.createdAt
		})),
		invites: team.invites
			.filter((i) => !i.usedAt && Date.parse(i.expiresAt) > now)
			.map((i) => ({
				id: i.tokenHash.slice(0, 16),
				name: i.name,
				expiresAt: i.expiresAt,
				createdBy: nameOf(i.createdBy)
			}))
	};
};

const ownerOnly = (me: Member) =>
	me.role === 'owner' ? null : fail(403, { error: 'Only the owner can change the team.' });

const run = async <T>(fn: () => Promise<T>) => {
	try {
		return await fn();
	} catch (e) {
		if (e instanceof TeamError) return fail(409, { error: e.message });
		console.error('Team update failed', e);
		return fail(500, { error: 'Something went wrong while saving. Please try again.' });
	}
};

export const actions: Actions = {
	invite: async (event) => {
		const me = await requireMember(event);
		const denied = ownerOnly(me);
		if (denied) return denied;
		const name = String((await event.request.formData()).get('name') ?? '')
			.trim()
			.slice(0, 60);
		if (!name) return fail(400, { error: "Please enter the person's name." });

		const token = randomBytes(24).toString('base64url');
		return run(async () => {
			await updateTeam(`invite ${name}`, (team) => {
				team.invites.push({
					tokenHash: hashToken(token),
					name,
					createdBy: me.id,
					expiresAt: new Date(Date.now() + INVITE_HOURS * 3600_000).toISOString()
				});
			});
			return { inviteLink: `${event.url.origin}/admin/join/${token}`, invitedName: name };
		});
	},

	cancel: async (event) => {
		const me = await requireMember(event);
		const denied = ownerOnly(me);
		if (denied) return denied;
		const id = String((await event.request.formData()).get('id') ?? '');
		if (!/^[0-9a-f]{16}$/.test(id)) return fail(400, { error: 'Invite not found.' });
		return run(async () => {
			await updateTeam('cancel an invite', (team) => {
				team.invites = team.invites.filter((i) => !i.tokenHash.startsWith(id));
			});
			return { message: 'Invite cancelled.' };
		});
	},

	remove: async (event) => {
		const me = await requireMember(event);
		const denied = ownerOnly(me);
		if (denied) return denied;
		const id = String((await event.request.formData()).get('id') ?? '');
		return run(async () => {
			const removed = await updateTeam('remove a member', (team) => {
				const member = team.members.find((m) => m.id === id);
				if (!member) throw new TeamError('That person is no longer on the team.');
				if (member.role === 'owner') throw new TeamError("The owner can't be removed.");
				team.members = team.members.filter((m) => m.id !== id);
				return member.name;
			});
			return { message: `${removed} was removed and is signed out.` };
		});
	}
};
