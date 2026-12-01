import { defineEnvVars } from '@sveltejs/kit/env';

/** Treat unset or blank values as "not configured" so the public site runs without them. */
const optional = (value: string | undefined) => value?.trim() || undefined;

/**
 * Server-only secrets for the content manager at /admin (import from `$app/env/private`).
 * All optional: without them the site still builds and runs, and /admin explains that sign-in
 * isn't switched on yet. See .env.example.
 */
export const variables = defineEnvVars({
	ADMIN_SETUP_CODE: {
		schema: optional,
		description:
			'One-time code to create the first owner at /admin/setup. Also part of the session signing key.'
	},
	GITHUB_APP_ID: {
		schema: optional,
		description: 'ID of the GitHub App that saves CMS edits to the repo.'
	},
	GITHUB_APP_PRIVATE_KEY: {
		schema: optional,
		description: 'Private key of the GitHub App (PEM with \\n line breaks, or base64).'
	}
});
