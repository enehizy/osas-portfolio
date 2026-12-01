/** Browser side of the passkey flows used by the admin pages. */
import {
	browserSupportsWebAuthn,
	startAuthentication,
	startRegistration,
	WebAuthnError
} from '@simplewebauthn/browser';

export { browserSupportsWebAuthn };

async function post(path: string, body: unknown) {
	const res = await fetch(`/admin/passkey/${path}`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok) throw new Error(data.message ?? 'Something went wrong. Please try again.');
	return data;
}

/** Turn browser/WebAuthn errors into plain language. */
function friendly(error: unknown): Error {
	if (
		error instanceof WebAuthnError ||
		(error instanceof Error && error.name === 'NotAllowedError')
	) {
		if (
			error.name === 'InvalidStateError' ||
			(error as WebAuthnError).code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED'
		) {
			return new Error('This device already has a passkey for your account.');
		}
		return new Error('The passkey prompt was closed or timed out. Please try again.');
	}
	return error instanceof Error ? error : new Error('Something went wrong. Please try again.');
}

export type RegisterRequest =
	| { mode: 'setup'; name: string; code: string }
	| { mode: 'join'; token: string }
	| { mode: 'device' };

export async function createPasskey(request: RegisterRequest) {
	try {
		const optionsJSON = await post('register-options', request);
		const response = await startRegistration({ optionsJSON });
		await post('register', { response });
	} catch (error) {
		throw friendly(error);
	}
}

export async function signInWithPasskey() {
	try {
		const optionsJSON = await post('login-options', {});
		const response = await startAuthentication({ optionsJSON });
		await post('login', { response });
	} catch (error) {
		throw friendly(error);
	}
}
