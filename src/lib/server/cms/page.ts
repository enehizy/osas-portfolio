import { SITE_NAME } from '../config.ts';

/** Pinned Sveltia CMS build. When upgrading, update the integrity hash too:
 *  curl -sL <url> | openssl dgst -sha384 -binary | openssl base64 -A */
export const ADMIN_CMS_VERSION = '0.273.1';
const CMS_URL = `https://unpkg.com/@sveltia/cms@${ADMIN_CMS_VERSION}/dist/sveltia-cms.js`;
const CMS_INTEGRITY = 'sha384-GnFsclhF3iSzkeCNslxUI0s069ES1710IkicWiKZpJCPiVJ8RH8frS1OmXGXSrFV';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The /admin page: branded loading screen, then Sveltia CMS talking to our GitHub proxy. */
export function cmsPage(): string {
	const site = escapeHtml(SITE_NAME);
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<meta name="robots" content="noindex" />
	<title>Content manager · ${site}</title>
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<link href="/admin/config.yml" type="application/yaml" rel="cms-config-url" />
	<link rel="stylesheet" href="/admin/cms.css" />
	<script>
		// Sign Sveltia in with a placeholder token: the server proxy adds the real GitHub token.
		(function () {
			var KEY = 'sveltia-cms.user';
			try {
				localStorage.setItem(KEY, JSON.stringify({ backendName: 'github', token: 'server-proxy' }));
			} catch (e) {}
			// When Sveltia signs out it clears that key: end our session too.
			var proto = Storage.prototype;
			var setItem = proto.setItem, removeItem = proto.removeItem, clear = proto.clear;
			var leaving = false;
			function logout() {
				if (leaving) return;
				leaving = true;
				location.href = '/admin/logout';
			}
			proto.setItem = function (k, v) {
				setItem.apply(this, arguments);
				if (this === window.localStorage && k === KEY && (v == null || v === 'null')) logout();
			};
			proto.removeItem = function (k) {
				removeItem.apply(this, arguments);
				if (this === window.localStorage && k === KEY) logout();
			};
			proto.clear = function () {
				clear.apply(this, arguments);
				if (this === window.localStorage) logout();
			};
		})();
	</script>
</head>
<body>
	<div id="cms-loading" role="status" aria-live="polite">
		<div class="cms-loading-card">
			<span class="cms-loading-dot" aria-hidden="true"></span>
			<p class="cms-loading-name">${site}</p>
			<div class="cms-loading-spinner" aria-hidden="true"></div>
			<p class="cms-loading-text">Opening the content manager…</p>
		</div>
	</div>
	<script src="${CMS_URL}" integrity="${CMS_INTEGRITY}" crossorigin="anonymous"></script>
	<script src="/admin/cms.js"></script>
</body>
</html>`;
}

/** Shown at /admin when the environment variables aren't set. */
export function notConfiguredPage(): string {
	return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" /><title>Content manager</title>
<style>body{font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px;background:#f5f5f5;color:#000}
@media (prefers-color-scheme:dark){body{background:#020617;color:#fff}}main{max-width:32rem}</style></head>
<body><main><h1>Content manager</h1><p>Sign-in isn't switched on yet. The site owner needs to add the
environment variables described in the README (ADMIN_SETUP_CODE, GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY) and redeploy.</p></main></body></html>`;
}
