/**
 * Passkey (WebAuthn) ceremonies. The relying party is this exact host, so passkeys only work on
 * this domain. Only public keys are stored (in the team file).
 */
import { randomBytes } from 'node:crypto';
import type { RequestEvent } from '@sveltejs/kit';
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type AuthenticatorTransport,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import { SITE_NAME } from './config.ts';
import { setChallenge, takeChallenge, type Challenge } from './session.ts';
import {
	findOpenInvite,
	readTeam,
	TeamError,
	updateTeam,
	type Member,
	type Passkey
} from './team.ts';

export class PasskeyError extends Error {
	constructor(
		message: string,
		public status = 400,
		/** Counts towards the per-IP failure limit. */
		public countsAsFailure = false
	) {
		super(message);
	}
}

const rp = (event: RequestEvent) => ({ rpID: event.url.hostname, origin: event.url.origin });

export const newMemberId = () => randomBytes(12).toString('hex');

// --- Registration ------------------------------------------------------------------------------

export async function registrationOptions(
	event: RequestEvent,
	ceremony: Extract<Challenge, { purpose: 'register' }>['mode'],
	member: { id: string; name: string; passkeys?: Passkey[] },
	inviteHash?: string
) {
	const options = await generateRegistrationOptions({
		rpName: `${SITE_NAME} content manager`,
		rpID: rp(event).rpID,
		userName: member.name,
		userDisplayName: member.name,
		userID: new TextEncoder().encode(member.id),
		attestationType: 'none',
		excludeCredentials: (member.passkeys ?? []).map((p) => ({
			id: p.id,
			transports: p.transports as AuthenticatorTransport[]
		})),
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
	});
	setChallenge(event, {
		purpose: 'register',
		challenge: options.challenge,
		mode: ceremony,
		memberId: member.id,
		name: member.name,
		inviteHash
	});
	return options;
}

/** Verify a new passkey and save it. Returns the member who is now signed in. */
export async function completeRegistration(
	event: RequestEvent,
	response: RegistrationResponseJSON,
	sessionMember: Member | null
): Promise<Member> {
	const challenge = takeChallenge(event);
	if (!challenge || challenge.purpose !== 'register') {
		throw new PasskeyError('That took too long. Please start again.');
	}

	let verification;
	try {
		verification = await verifyRegistrationResponse({
			response,
			expectedChallenge: challenge.challenge,
			expectedOrigin: rp(event).origin,
			expectedRPID: rp(event).rpID,
			requireUserVerification: true
		});
	} catch {
		throw new PasskeyError("We couldn't verify that passkey. Please try again.", 400, true);
	}
	if (!verification.verified) {
		throw new PasskeyError("We couldn't verify that passkey. Please try again.", 400, true);
	}

	const { credential } = verification.registrationInfo;
	const now = new Date().toISOString();
	const passkey: Passkey = {
		id: credential.id,
		publicKey: isoBase64URL.fromBuffer(credential.publicKey),
		counter: credential.counter,
		transports: credential.transports ?? [],
		createdAt: now,
		lastUsedAt: now
	};
	const keyInUse = (members: Member[]) =>
		members.some((m) => m.passkeys.some((p) => p.id === passkey.id));

	try {
		switch (challenge.mode) {
			case 'setup':
				return await updateTeam(`add owner ${challenge.name}`, (team) => {
					if (team.members.length > 0) {
						throw new TeamError('Setup has already been done. Please sign in instead.');
					}
					const owner: Member = {
						id: challenge.memberId,
						name: challenge.name,
						role: 'owner',
						createdAt: now,
						passkeys: [passkey]
					};
					team.members.push(owner);
					return owner;
				});

			case 'join':
				return await updateTeam(`add editor ${challenge.name}`, (team) => {
					const invite = challenge.inviteHash && findOpenInvite(team, challenge.inviteHash);
					if (!invite)
						throw new TeamError('This invite link has already been used or has expired.');
					if (keyInUse(team.members)) throw new TeamError('This passkey is already registered.');
					invite.usedAt = now;
					const editor: Member = {
						id: challenge.memberId,
						name: invite.name,
						role: 'editor',
						createdAt: now,
						passkeys: [passkey]
					};
					team.members.push(editor);
					return editor;
				});

			case 'device':
				if (!sessionMember || sessionMember.id !== challenge.memberId) {
					throw new PasskeyError('Please sign in again.', 401);
				}
				return await updateTeam(`add a device for ${sessionMember.name}`, (team) => {
					const member = team.members.find((m) => m.id === challenge.memberId);
					if (!member) throw new TeamError('Please sign in again.');
					if (keyInUse(team.members)) throw new TeamError('This device is already added.');
					member.passkeys.push(passkey);
					return member;
				});
		}
	} catch (error) {
		if (error instanceof TeamError) throw new PasskeyError(error.message, 409);
		throw error;
	}
}

// --- Authentication ----------------------------------------------------------------------------

export async function loginOptions(event: RequestEvent) {
	// No allowCredentials: discoverable passkeys, the device offers the right one.
	const options = await generateAuthenticationOptions({
		rpID: rp(event).rpID,
		userVerification: 'required'
	});
	setChallenge(event, { purpose: 'login', challenge: options.challenge });
	return options;
}

export async function completeLogin(
	event: RequestEvent,
	response: AuthenticationResponseJSON
): Promise<Member> {
	const challenge = takeChallenge(event);
	if (!challenge || challenge.purpose !== 'login') {
		throw new PasskeyError('That took too long. Please try again.');
	}

	const { team } = await readTeam({ force: true });
	const member = team.members.find((m) => m.passkeys.some((p) => p.id === response.id));
	const passkey = member?.passkeys.find((p) => p.id === response.id);
	if (!member || !passkey) {
		throw new PasskeyError(
			"This passkey isn't registered for this site. Ask the site owner for an invite.",
			401,
			true
		);
	}

	let verification;
	try {
		verification = await verifyAuthenticationResponse({
			response,
			expectedChallenge: challenge.challenge,
			expectedOrigin: rp(event).origin,
			expectedRPID: rp(event).rpID,
			credential: {
				id: passkey.id,
				publicKey: isoBase64URL.toBuffer(passkey.publicKey),
				counter: passkey.counter,
				transports: passkey.transports as AuthenticatorTransport[]
			},
			requireUserVerification: true
		});
	} catch {
		throw new PasskeyError("We couldn't verify that passkey. Please try again.", 401, true);
	}
	if (!verification.verified) {
		throw new PasskeyError("We couldn't verify that passkey. Please try again.", 401, true);
	}

	// Store the new signature counter. Synced passkeys (Apple, Google…) always report 0, so we only
	// write when it actually moved — otherwise every sign-in would make a commit.
	const { newCounter } = verification.authenticationInfo;
	if (newCounter > passkey.counter) {
		await updateTeam(`update passkey counter for ${member.name}`, (t) => {
			const p = t.members.flatMap((m) => m.passkeys).find((k) => k.id === passkey.id);
			if (p) {
				p.counter = newCounter;
				p.lastUsedAt = new Date().toISOString();
			}
		});
	}
	return member;
}
